/**
 * styles.mjs: builders for the logo styles in references/styles.md. Each takes
 * plain numbers and returns path `d` strings (or a few of them), so a draw
 * script can still cut, join and place them with geometry.mjs.
 *
 *   Monoline     stroke(pts, w) one even line with round joins and ends;
 *                spline(pts) smooths a few points into many for it.
 *   Pixel grid   pixels(rows, cell) whole cells from a list of strings, with
 *                the cells that touch nothing (`lone`) reported.
 *   Overlap      overlap(a, b) splits two shapes into a, b and both; mix(c1, c2)
 *                works out the colour where they overlap (never opacity).
 *   Radial       radial(unit, n) n copies turned about a centre, joined.
 *   Isometric    iso(x, y, z) a grid point on the page; cubes(list) the top,
 *                left and right faces of a stack of unit cubes, hidden parts cut.
 *   Folded       layers([{ d, tone }…]) paints back to front and returns one
 *                path per tone; seams(pieces, gap) the one-colour version, with
 *                every piece parted from the next by a gap.
 *   Tile         tiles(draw, opts) lays a tile n × m times; edgesMatch(d, box)
 *                checks a tile's opposite edges meet; patternFile() writes the
 *                repeat for brand.json's `pattern`.
 *   Letter stack stack(font, lines, { width }) sets each line to one width.
 *
 * The rules each style must follow (sizes, counts, limits) are in its own
 * references file; these builders make the drawing exact, they don't decide it.
 */
import { circle, rect, poly, round, svg, text } from './brand.mjs'
import { union, subtract, intersect, transform, erode, area, crossings, solid } from './geometry.mjs'

// ── Monoline ─────────────────────────────────────────────────────────────────

/**
 * One even stroke `w` wide through [[x, y], …], with round joins and round
 * ends (a pen's line), as one outline. `closed: true` joins the last point to
 * the first. Unlike geometry.mjs `polyline()`, tight curves never spike, so a
 * curve can be passed as many points from spline().
 */
export function stroke(pts, w, { closed = false } = {}) {
  const r = w / 2
  const ps = closed ? [...pts, pts[0]] : pts
  const parts = ps.map(([x, y]) => circle(x, y, r))
  for (let i = 1; i < ps.length; i++) {
    const [x1, y1] = ps[i - 1], [x2, y2] = ps[i]
    const L = Math.hypot(x2 - x1, y2 - y1)
    if (!L) continue
    const nx = (-(y2 - y1) / L) * r, ny = ((x2 - x1) / L) * r
    parts.push(poly([[x1 + nx, y1 + ny], [x2 + nx, y2 + ny], [x2 - nx, y2 - ny], [x1 - nx, y1 - ny]]))
  }
  return union(...parts)
}

/**
 * A smooth curve through a few points, as `steps` points per span
 * (Catmull-Rom), for stroke(). `closed: true` for a loop.
 */
export function spline(pts, { steps = 12, closed = false } = {}) {
  const n = pts.length
  const at = (i) => (closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))])
  const out = []
  const spans = closed ? n : n - 1
  for (let i = 0; i < spans; i++) {
    const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2)
    for (let s = 0; s < steps; s++) {
      const t = s / steps, t2 = t * t, t3 = t2 * t
      out.push([0, 1].map((k) => round(0.5 * (2 * p1[k] + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3))))
    }
  }
  if (!closed) out.push(pts[n - 1])
  return out
}

// ── Pixel grid ───────────────────────────────────────────────────────────────

/**
 * Whole cells from rows of text: any character but space or `.` is a cell.
 * Returns { d, cols, rows, lone }: `lone` lists [col, row] cells with no
 * neighbour on any of their four sides (the rules allow one only on purpose).
 * `on` keeps only cells drawn with that character, for a second colour.
 */
export function pixels(rows, cell, { x = 0, y = 0, on } = {}) {
  const filled = (c, r) => {
    const ch = rows[r]?.[c]
    return ch !== undefined && ch !== ' ' && ch !== '.' && (on === undefined || ch === on)
  }
  const cells = [], lone = []
  rows.forEach((line, r) => {
    for (let c = 0; c < line.length; c++) {
      if (!filled(c, r)) continue
      cells.push(rect(x + c * cell, y + r * cell, cell, cell))
      if (!filled(c - 1, r) && !filled(c + 1, r) && !filled(c, r - 1) && !filled(c, r + 1)) lone.push([c, r])
    }
  })
  return { d: cells.length ? union(...cells) : '', cols: Math.max(...rows.map((l) => l.length)), rows: rows.length, lone }
}

// ── Overlap ──────────────────────────────────────────────────────────────────

/**
 * Two shapes cut into three pieces that tile them: `a` alone, `b` alone and
 * `both` (where they overlap), each drawn in its own flat colour. `share` is
 * the overlap's part of the whole mark; the rules want 0.2 or more.
 */
export function overlap(a, b) {
  const both = intersect(a, b)
  const whole = area(union(a, b))
  return { a: subtract(a, b), b: subtract(b, a), both, share: whole ? round(area(both) / whole, 3) : 0 }
}

const hex = (h) => { const n = parseInt(h.replace('#', ''), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => v / 255) }
const toHex = (c) => '#' + c.map((v) => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, '0')).join('')
const lin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
const gam = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055)
function oklab([r, g, b]) {
  const [R, G, B] = [r, g, b].map(lin)
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B)
  const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B)
  const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B)
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s]
}
function fromOklab([L, A, Bb]) {
  const l = (L + 0.3963377774 * A + 0.2158037573 * Bb) ** 3
  const m = (L - 0.1055613458 * A - 0.0638541728 * Bb) ** 3
  const s = (L - 0.0894841775 * A - 1.291485548 * Bb) ** 3
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s].map(gam)
}

/**
 * The flat colour where two colours overlap. `multiply` (the default) is two
 * inks printed over each other and always comes out darker; `mix` is the
 * halfway colour in OKLab, for overlaps meant to read as a blend; `darken`
 * is the mix taken 15 % darker, for two light colours.
 */
export function mix(c1, c2, how = 'multiply') {
  const a = hex(c1), b = hex(c2)
  if (how === 'multiply') return toHex(a.map((v, i) => v * b[i]))
  const p = oklab(a), q = oklab(b)
  const m = p.map((v, i) => (v + q[i]) / 2)
  if (how === 'darken') m[0] *= 0.85
  return toHex(fromOklab(m))
}

// ── Radial ───────────────────────────────────────────────────────────────────

/** `n` copies of `unit` turned evenly about `about`, joined into one path. */
export function radial(unit, n, { about = [128, 128], start = 0 } = {}) {
  return union(...Array.from({ length: n }, (_, i) => transform(unit, { rotate: start + (360 * i) / n, about })))
}

// ── Isometric ────────────────────────────────────────────────────────────────

const COS30 = Math.cos(Math.PI / 6)

/** A point of the isometric grid on the page: x runs down-right, y down-left, z up. */
export const iso = (x, y, z, { unit = 40, origin = [128, 128] } = {}) => [round(origin[0] + (x - y) * COS30 * unit), round(origin[1] + (x + y) * 0.5 * unit - z * unit)]

/**
 * Unit cubes at [x, y, z] grid positions, seen from the front corner. Returns
 * { top, left, right } as one path each, with every face hidden behind a nearer
 * cube cut away, ready for three tones (light top, mid right, dark left).
 */
export function cubes(list, opts = {}) {
  const P = (x, y, z) => iso(x, y, z, opts)
  const faces = []
  for (const [x, y, z] of [...list].sort((p, q) => p[0] + p[1] + p[2] - (q[0] + q[1] + q[2]))) {
    faces.push({ tone: 'top', d: poly([P(x, y, z + 1), P(x + 1, y, z + 1), P(x + 1, y + 1, z + 1), P(x, y + 1, z + 1)]) })
    faces.push({ tone: 'right', d: poly([P(x + 1, y, z), P(x + 1, y + 1, z), P(x + 1, y + 1, z + 1), P(x + 1, y, z + 1)]) })
    faces.push({ tone: 'left', d: poly([P(x, y + 1, z), P(x + 1, y + 1, z), P(x + 1, y + 1, z + 1), P(x, y + 1, z + 1)]) })
  }
  const { top = '', left = '', right = '' } = layers(faces)
  return { top, left, right }
}

// ── Folded, and any mark of stacked pieces ───────────────────────────────────

/**
 * Pieces painted back to front ([{ d, tone }…], first is furthest back). Each
 * piece hides what is under it, so the result is one clean path per tone with
 * no shape lying on another: { [tone]: d }. Use it for folds, cubes and any
 * mark whose one-colour version must not merge into a blob.
 */
export function layers(pieces) {
  const kept = []
  for (const p of pieces) {
    for (const k of kept) if (k.d) k.d = subtract(k.d, p.d)
    kept.push({ ...p })
  }
  const by = {}
  for (const k of kept) if (k.d) by[k.tone] = by[k.tone] ? union(by[k.tone], k.d) : k.d
  return by
}

/**
 * The one-colour version of a mark made of touching pieces: every piece shrunk
 * by half of `gap`, so neighbours are parted by a line `gap` wide, then joined.
 * Pass the paths layers() or cubes() returned (pieces of one tone that touch
 * stay joined, so pass faces one by one when each needs its own edge).
 */
export function seams(pieces, gap) {
  return union(...[pieces].flat().filter(Boolean).map((d) => erode(d, gap / 2)).filter(Boolean))
}

// ── Tile ─────────────────────────────────────────────────────────────────────

/**
 * `draw(col, row, x, y)` returns one tile's path for the cell at (x, y);
 * the tiles are laid `cols` × `rows` and joined. `size` is one tile's side.
 */
export function tiles(draw, { size, cols = 2, rows = cols, x = 0, y = 0 } = {}) {
  const out = []
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) out.push(draw(c, r, x + c * size, y + r * size))
  return union(...out)
}

/**
 * Whether a tile's shape at box { x, y, size } meets itself across its edges:
 * the left edge crosses the shape where the right edge does, and the top
 * where the bottom does. Returns { ok, left, right, top, bottom } (crossings
 * as distances along each edge, measured a hair inside it).
 */
export function edgesMatch(d, { x = 0, y = 0, size }) {
  const e = 0.01, s = size
  const left = crossings(d, [x + e, y], [x + e, y + s]), right = crossings(d, [x + s - e, y], [x + s - e, y + s])
  const top = crossings(d, [x, y + e], [x + s, y + e]), bottom = crossings(d, [x, y + s - e], [x + s, y + s - e])
  const same = (p, q) => p.length === q.length && p.every((v, i) => Math.abs(v - q[i]) < 0.5)
  return { ok: same(left, right) && same(top, bottom), left, right, top, bottom }
}

/**
 * The repeat as its own SVG: `tile` (a path in the box 0 0 size size) laid
 * `cols` × `rows` times in `fill` over `bg`. Point brand.json's `pattern.file`
 * at it and the export copies it to `svg/pattern.svg` and renders a PNG.
 */
export function patternFile({ tile, size, fill, bg, cols = 6, rows = 4, title = 'Pattern' }) {
  const body = tiles((c, r, x, y) => transform(tile, { x, y }), { size, cols, rows })
  return svg({ w: size * cols, h: size * rows, title, bg, body: `<path d="${body}" fill="${fill}"/>` })
}

// ── Letter stack ─────────────────────────────────────────────────────────────

/**
 * Lines of words set one above another, each scaled so all are `width` wide.
 * `gap` is the space between lines as a share of the first line's cap height
 * (0.1 to 0.15 per the rules). Returns { d, lines, height, ratio }: `lines`
 * has each line's { d, size, y }, `ratio` the largest size over the smallest
 * (the rules keep it near 3 or under). text() does no shaping, so the stack
 * is for scripts whose letters don't join (Latin, Greek, Cyrillic).
 */
export function stack(font, lines, { width = 200, x = 0, y = 0, gap = 0.12, tracking = 0 } = {}) {
  const sized = lines.map((str) => {
    const probe = text(font, str, { size: 100, tracking })
    return { str, size: (100 * width) / probe.bbox.w }
  })
  const capOf = (size) => text(font, 'H', { size }).capHeight
  const space = capOf(sized[0].size) * gap
  let top = y
  const out = sized.map(({ str, size }) => {
    const t = text(font, str, { size, tracking })
    const cap = t.capHeight
    const baseline = top + cap
    const placed = text(font, str, { size, tracking, x: x - t.bbox.x1, y: baseline })
    top = baseline + space
    return { d: solid(placed.d), size: round(size), y: round(baseline) }
  })
  const sizes = out.map((l) => l.size)
  return { d: union(...out.map((l) => l.d)), lines: out, height: round(top - space - y), ratio: round(Math.max(...sizes) / Math.min(...sizes), 2) }
}
