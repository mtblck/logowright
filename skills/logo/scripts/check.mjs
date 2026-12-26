#!/usr/bin/env node
/**
 * Checks drawn logos against the rules in references/craft.md that can be
 * measured, and draws a sheet for the ones that have to be seen.
 *
 *   node check.mjs mark.svg [more.svg …] [--sheet checks.png] [--before DIR-or-file] [--title "…"]
 *   node check.mjs brand.json [--sheet checks.png]
 *
 * "fix" is a rule broken: live text, images, gradients, strokes, art past the
 * edge, a part that can't be seen on its background. "look" is something to
 * decide by eye: thin parts, gaps that close when small, nearly equal radii,
 * widths or angles, a shape painted like a hole, art off centre. Every "look"
 * can be right on purpose. Exits 1 if there is anything to fix, 2 with no
 * browser.
 *
 * The sheet has one row per logo: large, with a ring on each thin part or
 * closing gap; 32 and 16 px enlarged 8 times beside actual size; then blurred,
 * in silhouette, mirrored, upside down and among other app icons. --before
 * puts the last round's drawing beside each (a folder is matched by file
 * name). brand.json checks every logo in it, on the brand's own paper and dark.
 */
import { existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { basename, dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { browser, htmlShot, viewBox } from './render.mjs'
import { pixels, pixelUri } from './pixels.mjs'
import { contrast, darkest, lum } from './guide.mjs'
import { oneColour } from './recolour.mjs'
import { edges } from './geometry.mjs'
import { esc } from './brand.mjs'

const THIN = 32 // a part under 1/32 of the mark is under one pixel at 32 px
const SMALL = 16 // and a gap under 1/16 closes at 16 px
const pct = (n) => `${Math.round(n * 100)} %`

// ── Reading a drawing ────────────────────────────────────────────────────────

/**
 * What the browser makes of an SVG: every painted shape with its colour,
 * matrix and outline, a copy per colour with that colour black on white, and
 * one with a wider view for art past the edge.
 */
async function inspect(b, svgText) {
  const vb = viewBox(svgText)
  const page = await b.newPage()
  try {
    return await page.evaluate(
      ({ svgText, vb }) => {
        const doc = new DOMParser().parseFromString(svgText, 'image/svg+xml')
        if (doc.querySelector('parsererror')) return { broken: true }
        const root = document.body.appendChild(document.importNode(doc.documentElement, true))
        root.setAttribute('viewBox', `${vb.x} ${vb.y} ${vb.w} ${vb.h}`)
        root.setAttribute('width', vb.w)
        root.setAttribute('height', vb.h)
        const hex = (paint) => {
          const n = paint.match(/^rgba?\(([^)]+)\)/)?.[1].split(/[\s,/]+/).map(Number)
          return n && n[3] !== 0 ? '#' + n.slice(0, 3).map((v) => Math.round(v).toString(16).padStart(2, '0')).join('') : null
        }
        const back = root.getScreenCTM().inverse()
        const els = [...root.querySelectorAll('path,circle,ellipse,rect,polygon,polyline,line')].filter((e) => !e.closest('defs,clipPath,mask,pattern,symbol'))
        const shapes = els.map((e) => {
          const s = getComputedStyle(e), m = back.multiply(e.getScreenCTM()), box = e.getBBox()
          const n = (a) => e[a]?.baseVal.value ?? 0
          const ring = (cx, cy, rx, ry) => `M${cx - rx} ${cy}A${rx} ${ry} 0 1 0 ${cx + rx} ${cy}A${rx} ${ry} 0 1 0 ${cx - rx} ${cy}Z`
          const d = { path: () => e.getAttribute('d') || '', circle: () => ring(n('cx'), n('cy'), n('r'), n('r')), ellipse: () => ring(n('cx'), n('cy'), n('rx'), n('ry')), rect: () => (n('rx') ? '' : `M${n('x')} ${n('y')}h${n('width')}v${n('height')}h${-n('width')}Z`), polygon: () => `M${e.getAttribute('points') || '0 0'}Z` }[e.localName]?.() || ''
          const corner = m.a * m.d - m.b * m.c
          return { d, m: [m.a, m.b, m.c, m.d, m.e, m.f], fill: hex(s.fill), stroke: s.stroke !== 'none' && parseFloat(s.strokeWidth) > 0, box: { w: box.width * Math.abs(m.a), h: box.height * Math.abs(m.d) }, share: (box.width * box.height * Math.abs(corner)) / (vb.w * vb.h) }
        })
        const fills = [...new Set(shapes.map((s) => s.fill).filter(Boolean))]
        const text = () => new XMLSerializer().serializeToString(root)
        const copies = fills.slice(0, 8).map((c) => {
          els.forEach((e, i) => shapes[i].fill && e.style.setProperty('fill', shapes[i].fill === c ? '#000' : '#fff', 'important'))
          return { fill: c, svg: text() }
        })
        els.forEach((e, i) => shapes[i].fill && e.style.setProperty('fill', shapes[i].fill, 'important'))
        const px = vb.w * 0.1, py = vb.h * 0.1
        root.setAttribute('viewBox', `${vb.x - px} ${vb.y - py} ${vb.w + px * 2} ${vb.h + py * 2}`)
        root.setAttribute('width', vb.w + px * 2)
        root.setAttribute('height', vb.h + py * 2)
        return { shapes, fills, copies, wide: text(), titled: !!root.querySelector(':scope > title')?.textContent.trim() }
      },
      { svgText, vb }
    )
  } finally {
    await page.close()
  }
}

// ── Measuring a mask: { w, h, on } with on[i] = 1 where there is ink ──────────

/** Distance from every pixel to the nearest one where `at` is set (Felzenszwalb and Huttenlocher's exact transform). */
export function distances({ w, h }, at) {
  const f = new Float64Array(w * h)
  for (let i = 0; i < f.length; i++) f[i] = at[i] ? 0 : 1e12
  const n = Math.max(w, h), v = new Int32Array(n), z = new Float64Array(n + 1), row = new Float64Array(n)
  const pass = (start, step, len) => {
    for (let i = 0; i < len; i++) row[i] = f[start + i * step]
    let k = 0
    v[0] = 0
    z[0] = -Infinity
    z[1] = Infinity
    for (let q = 1; q < len; q++) {
      let s
      do s = (row[q] + q * q - row[v[k]] - v[k] * v[k]) / (2 * q - 2 * v[k])
      while (s <= z[k] && --k >= 0)
      v[++k] = q
      z[k] = s
      z[k + 1] = Infinity
    }
    for (let q = 0, j = 0; q < len; q++) {
      while (z[j + 1] < q) j++
      f[start + q * step] = (q - v[j]) ** 2 + row[v[j]]
    }
  }
  for (let x = 0; x < w; x++) pass(x, w, h)
  for (let y = 0; y < h; y++) pass(y * w, 1, w)
  return f.map(Math.sqrt)
}

/**
 * The places in a mask narrower than `d` pixels: { x, y, width, len } in
 * pixels, the longest first. A corner or a short taper is narrow at its tip
 * and doesn't count: a place counts when it runs on for three times `d`, or
 * is a whole piece by itself.
 */
export function narrow(mask, d) {
  const { w, h, on } = mask
  const off = on.map((v) => (v ? 0 : 1))
  const depth = distances(mask, off)
  const r = d / 2
  const core = distances(mask, depth.map((v) => (v > r ? 1 : 0)))
  const wide = new Uint8Array(w * h) // ink a disc `d` across can reach
  for (let i = 0; i < wide.length; i++) wide[i] = on[i] && core[i] <= r + 0.75 ? 1 : 0
  const seen = new Uint8Array(w * h), found = [], stack = []
  for (let s = 0; s < wide.length; s++) {
    if (!on[s] || wide[s] || seen[s]) continue
    let x0 = w, x1 = 0, y0 = h, y1 = 0, n = 0, deep = 0, spot = s, alone = true
    stack.push(s)
    seen[s] = 1
    while (stack.length) {
      const i = stack.pop(), x = i % w, y = (i / w) | 0
      n++
      if (depth[i] > deep) [deep, spot] = [depth[i], i]
      x0 = Math.min(x0, x), x1 = Math.max(x1, x), y0 = Math.min(y0, y), y1 = Math.max(y1, y)
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const X = x + dx, Y = y + dy, j = Y * w + X
          if (X < 0 || Y < 0 || X >= w || Y >= h || !on[j]) continue
          if (wide[j]) alone = false
          else if (!seen[j]) seen[j] = 1, stack.push(j)
        }
    }
    const len = Math.hypot(x1 - x0 + 1, y1 - y0 + 1)
    if (n > 6 && (alone || len > d * 3)) found.push({ x: spot % w, y: (spot / w) | 0, width: Math.max(1, 2 * deep - 1), len })
  }
  return found.sort((a, b) => b.len - a.len)
}

/** The gaps in a mask narrower than `d`: between parts, and holes. Space round the art doesn't count. */
export function gaps(mask, d) {
  const pad = Math.ceil(d) + 2, w = mask.w + pad * 2, h = mask.h + pad * 2
  const on = new Uint8Array(w * h).fill(1)
  for (let y = 0; y < mask.h; y++) for (let x = 0; x < mask.w; x++) if (mask.on[y * mask.w + x]) on[(y + pad) * w + x + pad] = 0
  return narrow({ w, h, on }, d).map((g) => ({ ...g, x: g.x - pad, y: g.y - pad }))
}

function box({ w, h, on }) {
  let x0 = w, x1 = -1, y0 = h, y1 = -1, n = 0, sx = 0, sy = 0
  for (let i = 0; i < on.length; i++) {
    if (!on[i]) continue
    const x = i % w, y = (i / w) | 0
    n++, sx += x, sy += y
    x0 = Math.min(x0, x), x1 = Math.max(x1, x), y0 = Math.min(y0, y), y1 = Math.max(y1, y)
  }
  return n ? { x0, y0, w: x1 - x0 + 1, h: y1 - y0 + 1, n, cx: sx / n, cy: sy / n } : null
}

/** Pairs of values that differ by a little (over `lo`, up to `hi`, as shares): [[a, b]…]. Values closer than `lo` are one. */
export function nearMisses(values, lo, hi) {
  const groups = []
  for (const v of [...values].sort((a, b) => a - b)) if (!groups.length || v / groups.at(-1) - 1 > lo) groups.push(v)
  return groups.slice(1).map((v, i) => [groups[i], v]).filter(([a, b]) => b / a - 1 <= hi)
}

/** Radii, bar widths and angles that are almost, but not quite, the same. `ref` is the mark's size in its own units. */
export function almost(shapes, ref) {
  const all = shapes.filter((s) => s.fill && s.d).map((s) => edges(s.d, s.m))
  const out = [], show = (n) => String(Math.round(n * 10) / 10)
  const arcs = all.flatMap((e) => e.arcs).filter((a) => a.len > ref * 0.08)
  for (const [a, b] of nearMisses(arcs.map((x) => x.r), 0.015, 0.06)) {
    const near = (r) => arcs.filter((x) => Math.abs(x.r / r - 1) <= 0.015)
    // Two edges of one ring share a centre, and are meant to differ.
    if (near(a).some((p) => near(b).some((q) => Math.hypot(p.cx - q.cx, p.cy - q.cy) < ref * 0.005))) continue
    out.push(`radii ${show(a)} and ${show(b)} are nearly the same: make them one, or clearly different`)
  }
  const long = all.flatMap((e) => e.straights).filter((s) => s.len > ref * 0.1)
  const turn = (a, b) => Math.min(Math.abs(a - b), 180 - Math.abs(a - b))
  const angles = [] // more than eight, and they are letters or a picture, not a construction
  for (const s of long) if (!angles.some((a) => turn(a, s.angle) < 0.8)) angles.push(s.angle)
  for (const [i, a] of angles.entries()) {
    const axis = [0, 90].find((x) => turn(a, x) >= 0.4 && turn(a, x) <= 2.5)
    if (axis != null) out.push(`an edge is ${show(turn(a, axis))}° off ${axis ? 'upright' : 'level'}: straighten it, or lean it on purpose`)
    else if (angles.length <= 8) {
      const nearlyStraight = (c) => [0, 90].some((x) => turn(c, x) <= 2.5)
      for (const c of angles.slice(i + 1)) {
        if (turn(a, c) <= 1.5 && !nearlyStraight(c)) out.push(`edges at ${show(a)}° and ${show(c)}° are nearly parallel: use one angle`)
      }
    }
  }
  // A bar's width: the distance from an edge to the nearest one facing it across ink, compared only
  // with bars that run the same way (a level bar is drawn a little thinner than an upright one).
  const bars = []
  for (const e of all)
    for (const s of e.straights.filter((x) => x.len > ref * 0.1)) {
      const ux = (s.x2 - s.x1) / s.len, uy = (s.y2 - s.y1) / s.len
      const across = e.straights
        .filter((o) => o !== s && o.len > ref * 0.1 && (o.x2 - o.x1) * ux + (o.y2 - o.y1) * uy < 0 && turn(o.angle, s.angle) < 0.3)
        .map((o) => {
          const along = [o.x1, o.x2].map((x, i) => (x - s.x1) * ux + ([o.y1, o.y2][i] - s.y1) * uy)
          return { w: (o.y1 - s.y1) * ux - (o.x1 - s.x1) * uy, shared: Math.min(s.len, Math.max(...along)) - Math.max(0, Math.min(...along)) }
        })
        .filter((o) => o.w > 0 && o.w < ref / 3 && o.shared > ref * 0.08)
        .sort((x, y) => x.w - y.w)[0]
      if (across) bars.push({ angle: s.angle, w: across.w })
    }
  const pairs = new Set()
  for (const a of angles) for (const [x, y] of nearMisses(bars.filter((k) => turn(k.angle, a) < 0.4).map((k) => k.w), 0.025, 0.08)) pairs.add(`${show(x)} and ${show(y)}`)
  for (const p of pairs) out.push(`widths ${p} run the same way and are nearly equal: use one`)
  return out
}

// ── The checks ───────────────────────────────────────────────────────────────

/**
 * Checks one drawing. `ground` is the colour it sits on; left out, it is white,
 * or near-black for light art. `type` says it holds a word, whose letters have
 * slightly different widths and angles by design. Returns { fix, look, spots, ground, plain }:
 * the findings, where to ring them (shares of the viewBox), and whether it is
 * one dark colour, which a sheet can simply reverse.
 */
export async function checkLogo(b, svgText, { ground, type = false } = {}) {
  const fix = [], look = [], spots = []
  const result = (more) => ({ fix, look, spots, ground: ground || '#ffffff', plain: false, tile: null, ...more })
  const has = (tag) => new RegExp(`<${tag}\\b`, 'i').test(svgText)
  if (has('text')) fix.push('live <text>: set it with text() in brand.mjs so it is outlines, or it changes font on other computers')
  if (has('image') || has('foreignObject')) fix.push('a picture or HTML is inside: a logo is paths only')
  if (/<(linear|radial)Gradient\b|<filter\b|<mask\b/i.test(svgText)) fix.push('a gradient, filter or mask: use flat colours and cut the shapes for real')
  if (has('script') || /\son\w+\s*=/i.test(svgText)) fix.push('a script is inside: take it out')
  let vb
  try {
    vb = viewBox(svgText)
  } catch {
    fix.push('no viewBox, so its size can\'t be known')
    return result()
  }
  const art = await inspect(b, svgText)
  if (art.broken) {
    fix.push('it can\'t be read as an SVG: the file is broken')
    return result()
  }
  if (art.shapes.some((s) => s.stroke)) fix.push('strokes: turn them into filled outlines (stroke() in styles.mjs), or they keep their width when the logo is scaled in some tools')
  if (!art.titled) look.push('no <title>: screen readers have nothing to say for it (svg() in brand.mjs adds one)')
  if (!art.fills.length) {
    if (!fix.length) fix.push('nothing is painted')
    return result()
  }
  if (/\b(fill-)?opacity\b\s*[=:]\s*["']?0?\.\d/.test(svgText)) look.push('opacity: work out the flat colour instead, since it changes with what is behind it')

  // One mask per colour, 512 px on the shorter side, and the art as a whole.
  const k = Math.min(512 / Math.min(vb.w, vb.h), 2400 / Math.max(vb.w, vb.h))
  const size = { width: vb.w * k }
  const masks = []
  for (const c of art.copies) {
    const p = await pixels(b, c.svg, { ...size, bg: '#fff' })
    const on = new Uint8Array(p.w * p.h)
    let n = 0
    for (let i = 0; i < on.length; i++) n += on[i] = p.data[i * 4] < 128 ? 1 : 0
    masks.push({ fill: c.fill, w: p.w, h: p.h, on, n })
  }
  // A square behind everything is the tile the art sits on, not part of it.
  const first = art.shapes.find((s) => s.fill)
  const tile = first.box.w > vb.w * 0.95 && first.box.h > vb.h * 0.95 && masks.reduce((a, m) => a + m.n, 0) > masks[0].on.length * 0.9 && art.fills.length > 1 ? first.fill : null
  const parts = masks.filter((m) => m.n && m.fill !== tile)
  if (!parts.length) {
    fix.push('nothing can be seen')
    return result()
  }
  const whole = { w: parts[0].w, h: parts[0].h, on: new Uint8Array(parts[0].on.length) }
  if (tile) {
    for (const m of parts) for (let i = 0; i < whole.on.length; i++) whole.on[i] |= m.on[i]
  } else {
    // From one picture, not the masks added up, which leave hairlines where two colours meet.
    const p = await pixels(b, svgText, { width: whole.w, height: whole.h })
    for (let i = 0; i < whole.on.length; i++) whole.on[i] = p.data[i * 4 + 3] > 127 ? 1 : 0
  }
  const ink = box(whole)
  const total = parts.reduce((a, m) => a + m.n, 0)
  const share = (m) => m.n / total
  const known = Boolean(tile || ground) // a guessed ground can't prove a colour wrong
  const light = parts.reduce((a, m) => a + share(m) * lum(m.fill), 0)
  ground = tile || ground || (light > 0.6 ? '#1d1d1f' : '#ffffff')

  // Past the edge, and off centre
  const wide = await pixels(b, art.wide, { width: 600 })
  const mx = Math.round(wide.w / 12), my = Math.round(wide.h / 12)
  let outside = 0
  for (let y = 0; y < wide.h; y++) for (let x = 0; x < wide.w; x++) if ((x < mx - 2 || y < my - 2 || x > wide.w - mx + 1 || y > wide.h - my + 1) && wide.data[(y * wide.w + x) * 4 + 3] > 127) outside++
  if (outside > 8) fix.push('the art runs past the edge of its viewBox, so it is cut off')
  const mark = ink.w <= ink.h * 1.6 && ink.h <= ink.w * 1.6
  if (mark) {
    // Off by both its outline and its visual weight: a mark moved for the eye is off by one only.
    const off = (from, len, weight, all) => {
      const byBox = (from + len / 2 - all / 2) / len, byWeight = (weight - all / 2) / len
      return Math.sign(byBox) === Math.sign(byWeight) ? Math.sign(byBox) * Math.min(Math.abs(byBox), Math.abs(byWeight)) : 0
    }
    const dx = off(ink.x0, ink.w, ink.cx, whole.w), dy = off(ink.y0, ink.h, ink.cy, whole.h)
    if (Math.abs(dx) > 0.05) look.push(`it sits ${pct(Math.abs(dx))} ${dx > 0 ? 'right' : 'left'} of the middle`)
    if (Math.abs(dy) > 0.05) look.push(`it sits ${pct(Math.abs(dy))} ${dy > 0 ? 'below' : 'above'} the middle`)
  }

  // Thin parts and closing gaps. A wide logo is measured by its height.
  const ref = mark ? Math.max(ink.w, ink.h) : ink.h
  const where = (s) => {
    const p = { x: s.x / whole.w, y: s.y / whole.h }
    if (!spots.some((q) => Math.hypot(q.x - p.x, q.y - p.y) < 0.03)) spots.push(p)
    return `${pct(p.x)} across, ${pct(p.y)} down`
  }
  const list = (found) => `${found.slice(0, 2).map(where).join('; ')}${found.length > 2 ? `; and ${found.length - 2} more` : ''}`
  const part = (s) => `1/${Math.round(ref / s.width)}`
  let thin = narrow(whole, ref / THIN)
  if (thin.length) look.push(`thinner than 1/${THIN} of the ${mark ? 'mark' : 'height'}, so gone at 32 px (${part(thin[0])}, at ${list(thin)})`)
  else if (parts.length > 1)
    for (const m of parts) {
      thin = narrow(m, ref / THIN)
      if (thin.length) look.push(`a ${m.fill} part is thinner than 1/${THIN} of the ${mark ? 'mark' : 'height'} (${part(thin[0])}, at ${list(thin)})`)
    }
  const closing = gaps(whole, ref / THIN)
  if (closing.length) look.push(`a gap under 1/${THIN} closes at 32 px (${part(closing[0])}, at ${list(closing)})`)
  else if (mark && !tile && !type) {
    const small = gaps(whole, ref / SMALL)
    if (small.length) look.push(`a gap under 1/${SMALL} closes at 16 px (${part(small[0])}, at ${list(small)}): draw a simpler favicon`)
  }

  // Colour against the ground
  for (const m of parts) {
    const c = contrast(m.fill, ground), s = share(m)
    if (c >= 3 || s < 0.01) continue
    if (c < 1.15 && parts.length > 1) look.push(`${m.fill} is the background's own colour (${pct(s)} of the art): if it stands for a hole, cut a real one, or it is solid in one colour`)
    else (s > 0.5 && known ? fix : s > 0.05 ? look : []).push(`${m.fill} has ${c.toFixed(1)}:1 on ${ground} (${pct(s)} of the art); parts that matter need 3:1`)
  }
  if (mark && !type) look.push(...almost(art.shapes.filter((s) => s.fill !== tile), ref / k).slice(0, 4))
  return result({ ground, tile, plain: !tile && parts.every((m) => lum(m.fill) < 0.05), mark })
}

// ── The sheet ────────────────────────────────────────────────────────────────

const uri = (t) => 'data:image/svg+xml;base64,' + Buffer.from(t).toString('base64')

/** Plain made-up neighbours for the app icon test. */
const NEIGHBOURS = [
  ['#2f6fed', '<circle cx="50" cy="50" r="24"/>'],
  ['#1f9d61', '<path d="M26 36h48v30H46L34 76V66h-8z"/>'],
  ['#f4f4f5', '<path fill="#e5484d" d="M50 24l26 48H24z"/>'],
  ['#18181b', '<path d="M28 30h44v8H28zM28 46h44v8H28zM28 62h28v8H28z"/>'],
  ['#f59e0b', '<path fill-rule="evenodd" d="M26 26h48v48H26zM38 38v24h24V38z"/>'],
].map(([bg, body]) => uri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="#fff"><rect width="100" height="100" fill="${bg}"/>${body}</svg>`))

/** One row of the sheet per item: { name, svg, dark, before, ground, plain, tile, mark, spots, fix, look }. */
async function sheet(b, items, file, title) {
  const row = async (it, i) => {
    const vb = viewBox(it.svg), wide = vb.w > vb.h * 1.6
    const night = lum(it.ground) < 0.2
    const img = (t, css) => `<img src="${uri(t)}" alt="" style="display:block;${css}">`
    const fit = (px) => (vb.w > vb.h ? `width:${px}px` : `height:${px}px`)
    const zoom = async (px, times) => {
      const w = wide || vb.w > vb.h ? px : (px * vb.w) / vb.h
      return `<figure><div style="background:${it.ground}"><img src="${await pixelUri(b, it.svg, { width: w, bg: it.ground })}" alt="" style="width:${Math.round(w) * times}px;image-rendering:pixelated;display:block"></div><figcaption>${px} px, ${times}×</figcaption></figure>`
    }
    const real = (t, css = '') => `<span style="${css}">${(wide ? [160, 96] : [64, 32, 16]).map((s) => img(t, fit(s))).join('')}</span>`
    const other = night ? '#ffffff' : '#1d1d1f'
    const flip = it.dark || (it.plain ? oneColour(it.svg, '#ffffff') : null)
    const big = `<figure><div class="big" style="background:${it.ground}"><div style="position:relative">${img(it.svg, wide ? 'width:270px' : fit(220))}${it.spots.map((s) => `<i style="left:${s.x * 100}%;top:${s.y * 100}%"></i>`).join('')}</div></div><figcaption>${it.spots.length ? 'rings: thin parts and closing gaps' : 'large'}</figcaption></figure>`
    const cell = (label, inner) => `<figure><div class="s" style="background:${it.ground}">${inner}</div><figcaption>${label}</figcaption></figure>`
    const one = it.tile ? it.svg : oneColour(it.svg, night ? '#ffffff' : '#000000')
    const at = fit(100)
    const icon = `<div class="icons">${[...NEIGHBOURS.slice(0, 3).map((n) => `<img src="${n}" alt="">`), `<span style="background:${it.ground}">${img(it.svg, it.tile ? 'width:56px' : fit(38))}</span>`, ...NEIGHBOURS.slice(3).map((n) => `<img src="${n}" alt="">`)].join('')}</div>`
    const notes = [...it.fix.map((t) => `<li class="fix"><b>Fix</b> ${esc(t)}</li>`), ...it.look.map((t) => `<li><b>Look</b> ${esc(t)}</li>`)].join('')
    return `<section><h2>${i + 1} · ${esc(it.name)}</h2><div class="r">
${it.before ? `<figure><div class="big" style="background:${it.ground}">${img(it.before, viewBox(it.before).w > viewBox(it.before).h * 1.6 ? 'width:270px' : 'height:220px;max-width:270px')}</div><figcaption>last round</figcaption></figure>` : ''}${big}
${wide ? await zoom(96, 4) : (await zoom(32, 8)) + (await zoom(16, 8))}
<figure><div class="real">${real(it.svg, `background:${it.ground}`)}${flip ? real(flip, `background:${other}`) : ''}</div><figcaption>actual size</figcaption></figure>
<div class="four">${cell('blurred', img(it.svg, `${at};filter:blur(5px)`))}${it.tile ? '' : cell('silhouette', img(one, at))}${cell('mirrored', img(it.svg, `${at};transform:scaleX(-1)`))}${cell('upside down', img(it.svg, `${at};transform:rotate(180deg)`))}</div>
${wide ? '' : `<figure>${icon}<figcaption>among other icons</figcaption></figure>`}
</div><ul>${notes || '<li><b>Nothing found</b></li>'}</ul></section>`
  }
  const rows = []
  for (const [i, it] of items.entries()) rows.push(await row(it, i))
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${esc(title)}</title><style>
body{margin:0;padding:24px;background:#eee;color:#222;font:14px/1.45 system-ui,sans-serif}h1{font-size:20px;margin:0 0 16px}
section{background:#fff;border-radius:10px;padding:16px 20px;margin-bottom:16px}h2{font-size:16px;margin:0 0 10px}
.r{display:flex;gap:18px;align-items:flex-start;flex-wrap:wrap}.four{display:grid;grid-template-columns:auto auto;gap:10px 14px}figure{margin:0}figcaption{color:#666;font-size:12px;margin-top:6px}
figure>div{border:1px solid #e3e3e3}.big{width:300px;height:256px;display:grid;place-items:center}.s{width:128px;height:128px;display:grid;place-items:center;overflow:hidden}
.big i{position:absolute;width:26px;height:26px;margin:-15px 0 0 -15px;border:2px solid #e5007a;border-radius:50%;box-shadow:0 0 0 1px #fff}
.real{border:0!important}.real span{display:flex;gap:14px;align-items:center;padding:14px;border:1px solid #e3e3e3}.real span+span{border-top:0}
.icons{display:grid;grid-template-columns:repeat(3,56px);gap:14px;padding:16px;background:#cfd8e3}.icons>*{width:56px;height:56px;border-radius:13px;overflow:hidden;display:grid;place-items:center}
ul{margin:12px 0 0;padding:0;list-style:none}li b{display:inline-block;min-width:38px;color:#666}.fix b{color:#b3123c}</style></head><body><h1>${esc(title)}</h1>${rows.join('\n')}</body></html>`
  mkdirSync(dirname(file), { recursive: true })
  const tmp = join(dirname(file), `.check-${process.pid}.html`)
  writeFileSync(tmp, html)
  try {
    await htmlShot(b, tmp, file, { width: 1640 })
  } finally {
    rmSync(tmp, { force: true })
  }
}

// ── Command line ─────────────────────────────────────────────────────────────

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2)
  const opts = {}, inputs = []
  const stop = (m) => {
    console.error(m)
    process.exit(1)
  }
  for (let i = 0; i < args.length; i++) {
    if (!args[i].startsWith('--')) inputs.push(args[i])
    else if (['--sheet', '--before', '--title'].includes(args[i]) && args[i + 1]) opts[args[i].slice(2)] = args[++i]
    else stop(`${args[i]} ${['--sheet', '--before', '--title'].includes(args[i]) ? 'needs a value' : 'is not an option'}`)
  }
  if (!inputs.length) stop('usage: node check.mjs mark.svg [more.svg …] | brand.json [--sheet checks.png] [--before DIR-or-file] [--title "…"]')
  const read = (f) => {
    try {
      return readFileSync(f, 'utf8')
    } catch {
      return stop(`there is no file ${f}`)
    }
  }
  const items = []
  let colors = []
  for (const f of inputs) {
    if (!f.endsWith('.json')) {
      items.push({ name: basename(f, '.svg'), file: f, svg: read(f) })
      continue
    }
    const { check } = await import('./config.mjs')
    const base = dirname(resolve(f))
    let cfg
    try {
      cfg = JSON.parse(read(f))
    } catch (e) {
      stop(`${f} can't be read as JSON (${e.message})`)
    }
    const { errors } = check(cfg, base)
    if (errors.length) stop(`${f}:\n${errors.map((e) => `  - ${e}`).join('\n')}`)
    colors = cfg.colors || []
    const role = (r) => colors.find((c) => c.role === r)?.hex
    const paper = role('paper') || '#ffffff', dark = role('dark') || role('ink') || darkest(colors.map((c) => c.hex)) || '#111111'
    const add = (name, file, ground, more) => items.push({ name, file, svg: read(resolve(base, file)), ground, ...more })
    for (const [key, l] of Object.entries(cfg.logos || {})) {
      const type = !/^(mark|symbol|icon|monogram)$/.test(key)
      add(key, l.file, paper, { type, ...(l.dark && { dark: read(resolve(base, l.dark)) }) })
      if (l.dark) add(`${key}, dark version`, l.dark, dark, { type, like: items.at(-1) })
    }
    if (cfg.icon?.file) add('icon', cfg.icon.file, cfg.icon.background || paper)
    if (cfg.icon?.favicon) add('favicon', cfg.icon.favicon, cfg.icon.faviconBackground || undefined)
  }
  if (opts.before) {
    if (!existsSync(opts.before)) stop(`there is no ${opts.before}`)
    const folder = statSync(opts.before).isDirectory()
    for (const [i, it] of items.entries()) {
      const f = folder ? join(opts.before, basename(it.file)) : i === 0 ? opts.before : null
      if (f && existsSync(f)) it.before = read(f)
    }
  }
  const b = await browser()
  try {
    // Side by side: each check waits on the browser most of the time.
    await Promise.all(items.map(async (it) => Object.assign(it, await checkLogo(b, it.svg, { ground: it.ground, type: it.type }))))
    // The same drawing in other colours: say what is wrong with its shape once.
    for (const it of items) if (it.like) it.look = it.look.filter((t) => !it.like.look.includes(t))
    for (const [i, it] of items.entries()) {
      console.log(`${i + 1} ${it.name}: ${it.fix.length || it.look.length ? `${it.fix.length} to fix, ${it.look.length} to look at` : 'nothing found'}`)
      for (const t of it.fix) console.log(`    fix   ${t}`)
      for (const t of it.look) console.log(`    look  ${t}`)
    }
    if (colors.length) {
      const on = colors.map((c) => ({ ...c, white: contrast('#ffffff', c.hex), black: contrast('#000000', c.hex) }))
      const no = on.filter((c) => c.white < 3)
      console.log(`the white logo ${no.length ? `is too faint on ${no.map((c) => `${c.name || c.hex} (${c.white.toFixed(1)}:1)`).join(', ')}: use the black one there` : 'holds on every brand colour'}`)
    }
    if (opts.sheet) {
      const drawable = items.filter((it) => !it.fix.some((t) => /no viewBox|broken/.test(t)))
      if (drawable.length) {
        await sheet(b, drawable, resolve(opts.sheet), opts.title || 'Logo checks')
        console.log(opts.sheet)
      }
    }
  } finally {
    await b.close()
  }
  process.exit(items.some((it) => it.fix.length) ? 1 : 0)
}
