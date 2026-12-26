/**
 * The website colour palette: from the brand colours in brand.json to a full set
 * of UI colours for light and dark mode, checked for contrast. Called by
 * export.mjs; also runs alone:
 *
 *   node palette.mjs brand.json           prints the roles and the contrast report
 *
 * How it is built (see references/palette.md):
 *   - Every scale is made in OKLCH, so equal lightness steps look equal and hues
 *     at the same step pair up. Each scale has 12 steps, light and dark, and every
 *     step has one job (1–2 backgrounds, 3–5 fills, 6–8 borders, 9–10 solid,
 *     11–12 text), the convention Radix Colors made common.
 *   - Scales: brand (the primary colour), accent (when there is one), a neutral
 *     tinted toward the paper colour or the brand, and success, warning, danger
 *     and info, nudged a little toward the brand hue so they belong to it.
 *   - The exact brand colours are kept: the brand hex becomes step 9 when it sits
 *     in the solid range, and the `primary` role uses it whenever it reads.
 *   - Roles (bg, surface, text, brand, on-brand, border, …) point at steps,
 *     separately for light and dark. Text steps are pushed until they pass WCAG
 *     2.2 AA; every pair is also scored with APCA (the WCAG 3 draft method).
 *
 * brand.json "palette" (all optional; false skips it):
 *   { "brand": "#hex", "accent": "#hex" | false, "neutral": "#hex",
 *     "status": { "success": "#hex", "warning": "#hex", "danger": "#hex", "info": "#hex" },
 *     "harmonize": true }
 */
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { luminance, contrast as wcag } from './color.mjs'
import { hexToRgb, rgbToHex, toOklch, fromOklch, oklchCss, apca } from './oklch.mjs'

export { luminance, wcag }
export { hexToRgb, rgbToHex, toOklch, fromOklch, oklchCss, apca } from './oklch.mjs'
export { css, tailwind, tokens, preview, page, report } from './palettefiles.mjs'

// ── Scales ───────────────────────────────────────────────────────────────────
// OKLCH lightness and share of the seed's chroma for each of the 12 steps.
const STEPS = {
  light: {
    l: [0.993, 0.982, 0.958, 0.932, 0.903, 0.868, 0.818, 0.75, 0.62, 0.575, 0.5, 0.27],
    c: [0.06, 0.12, 0.22, 0.32, 0.42, 0.52, 0.64, 0.8, 1, 1, 0.92, 0.5],
  },
  dark: {
    l: [0.17, 0.2, 0.245, 0.275, 0.31, 0.35, 0.405, 0.48, 0.68, 0.72, 0.82, 0.95],
    c: [0.12, 0.18, 0.3, 0.4, 0.48, 0.56, 0.66, 0.8, 1, 1, 0.85, 0.35],
  },
}
// Status hues and seed chroma when brand.json doesn't give a colour.
const STATUS = {
  success: { l: 0.6, c: 0.15, h: 150 },
  warning: { l: 0.79, c: 0.16, h: 75 },
  danger: { l: 0.58, c: 0.2, h: 27 },
  info: { l: 0.6, c: 0.14, h: 245 },
}

/** A 12-step scale for one scheme. `pin` keeps the seed's exact hex as step 9 when it fits there. */
function scale(seed, mode, { pin = true, chroma = seed.c, hue = seed.h, l9, top } = {}) {
  const S = STEPS[mode]
  const ls = [...S.l]
  if (l9 !== undefined) {
    // Yellows and other light seeds: move the solid steps to the seed's own lightness.
    ls[8] = l9
    ls[9] = mode === 'light' ? l9 - 0.04 : l9 + 0.04
  }
  const steps = ls.map((l, i) => fromOklch({ l, c: chroma * S.c[i], h: hue }))
  if (top) {
    // A given page colour becomes step 1; the next steps keep stepping away from it so the scale stays in order.
    steps[0] = top
    const t = toOklch(top), dir = mode === 'light' ? -1 : 1
    for (let i = 1; i < 6; i++) {
      const prev = toOklch(steps[i - 1]).l, l = toOklch(steps[i]).l
      if (dir * (l - prev) < 0.018) steps[i] = fromOklch({ l: prev + dir * 0.022, c: Math.max(chroma * S.c[i], t.c), h: t.c > 0.004 ? t.h : hue })
    }
  }
  const labelled = seed.hex && Math.max(wcag('#ffffff', seed.hex), wcag('#111111', seed.hex)) >= 4.6
  const exact = pin && labelled && seed.l >= (mode === 'light' ? 0.4 : 0.45) && seed.l <= 0.9
  if (exact) {
    steps[8] = seed.hex.toLowerCase()
    steps[9] = fromOklch({ l: seed.l + (mode === 'light' ? -0.04 : 0.04), c: seed.c, h: seed.h })
  } else if (mode === 'light' && l9 === undefined) {
    // A generated solid in light mode darkens until a white label passes 4.5:1.
    let l = ls[8]
    while (wcag('#ffffff', steps[8]) < 4.5 && l > 0.42) {
      l -= 0.01
      steps[8] = fromOklch({ l, c: chroma, h: hue })
    }
    steps[9] = fromOklch({ l: l - 0.04, c: chroma, h: hue })
  }
  // Steps 11 and 12 carry text: push them until they pass on steps 2 and 1.
  const bgs = steps.slice(0, 4)
  const dir = mode === 'light' ? -1 : 1
  for (const [i, min] of [[10, 4.5], [11, 7]]) {
    let l = toOklch(steps[i]).l
    while (Math.min(...bgs.map((b) => wcag(steps[i], b))) < min && l > 0.05 && l < 0.99) {
      l += dir * 0.01
      steps[i] = fromOklch({ l, c: chroma * S.c[i], h: hue })
    }
  }
  return steps
}

/** Rotate a status hue up to `max` degrees toward the brand hue (half the gap at most). */
function harmonize(h, toward, max = 12) {
  const d = ((toward - h + 540) % 360) - 180
  return (h + Math.sign(d) * Math.min(Math.abs(d) / 2, max) + 360) % 360
}

const seedOf = (hex) => ({ hex: hex.toLowerCase(), ...toOklch(hex) })
/** The text colour for a solid: white when it passes 4.5:1, else the dark neutral, darkened if it has to be. */
function onColor(bg, darkText) {
  if (wcag('#ffffff', bg) >= 4.5) return '#ffffff'
  const o = toOklch(darkText)
  let t = darkText
  for (let l = o.l; wcag(t, bg) < 4.5 && l > 0.02; l -= 0.02) t = fromOklch({ ...o, l })
  return wcag(t, bg) >= wcag('#ffffff', bg) ? t : '#ffffff'
}
/** Seeds lighter than a usual solid keep their lightness at step 9 (yellows, limes, pastels) and take dark labels. */
const lightSeed = (seed) => (seed.l > 0.72 && seed.l <= 0.9 ? seed.l : undefined)

/**
 * Builds the palette from brand.json. Returns
 *   { seeds, scales: { light: {name: [12 hex]}, dark: {…} }, roles: { light: {role: hex}, dark: {…} }, checks }
 * or null when there's no brand colour to start from.
 */
export function palette(cfg) {
  const p = cfg.palette === false ? null : cfg.palette || {}
  if (!p) return null
  const colors = cfg.colors || []
  const byRole = (r) => colors.find((c) => c.role === r)?.hex
  const brandHex = p.brand || byRole('primary') || byRole('brand') || colors[0]?.hex
  if (!brandHex) return null
  const brand = seedOf(brandHex)
  const accentHex = p.accent === false ? null : p.accent || byRole('accent')
  const accent = accentHex ? seedOf(accentHex) : null
  // The neutral leans toward the paper colour when it has one (a warm or cool white), else the brand hue.
  const paperHex = byRole('paper')
  const paper = paperHex ? seedOf(paperHex) : null
  const nSrc = p.neutral ? seedOf(p.neutral) : paper && paper.c > 0.004 ? paper : brand
  const neutral = { h: nSrc.h, c: Math.min(nSrc.c > 0.004 ? nSrc.c : 0, nSrc === brand ? 0.016 : 0.022) }
  const darkHex = byRole('dark')

  const seeds = { brand, ...(accent && { accent }), neutral }
  const statusSeeds = {}
  for (const [k, d] of Object.entries(STATUS)) {
    const given = p.status?.[k]
    if (given) statusSeeds[k] = seedOf(given)
    else {
      const h = p.harmonize === false || brand.c < 0.03 ? d.h : harmonize(d.h, brand.h)
      statusSeeds[k] = { ...d, h, hex: fromOklch({ ...d, h }) }
    }
  }

  const scales = {}, roles = {}
  for (const mode of ['light', 'dark']) {
    // Keep the brand's own paper and night as the page background when they're light or dark enough.
    const top = mode === 'light' ? (paper && paper.l >= 0.94 ? paper.hex : undefined) : darkHex && toOklch(darkHex).l <= 0.24 ? darkHex.toLowerCase() : undefined
    // A brand "dark" colour sets the dark neutral's tint too, so night and its panels match.
    const nd = mode === 'dark' && top ? { h: toOklch(top).h, c: Math.min(toOklch(top).c, 0.022) } : neutral
    const n = scale({ ...nd, l: 0.5 }, mode, { pin: false, chroma: nd.c * 2.2, top })
    // Keep the brand's own paper and night as the page background when they're light or dark enough.
    const s = { brand: scale(brand, mode, { l9: lightSeed(brand) }), ...(accent && { accent: scale(accent, mode, { l9: lightSeed(accent) }) }), neutral: n }
    for (const [k, seed] of Object.entries(statusSeeds)) {
      s[k] = scale(seed, mode, { pin: !!p.status?.[k], l9: lightSeed(seed) })
    }
    scales[mode] = s
    roles[mode] = rolesFor(s, mode, { brand, accent })
  }
  return { seeds: { ...seeds, ...statusSeeds }, scales, roles, checks: checks(roles) }
}

/** A step pushed away from the backgrounds until it passes 3:1 on all of them (WCAG 1.4.11, for input edges). */
function uiEdge(hex, bgs, mode) {
  const o = toOklch(hex)
  let l = o.l
  while (Math.min(...bgs.map((b) => wcag(hex, b))) < 3 && l > 0.05 && l < 0.99) {
    l += mode === 'light' ? -0.01 : 0.01
    hex = fromOklch({ ...o, l })
  }
  return hex
}

/** Semantic roles for one scheme, from its scales. */
function rolesFor(s, mode, { brand, accent }) {
  const n = s.neutral
  const ink = n[11]
  const r = {
    bg: n[0],
    surface: n[1],
    'surface-raised': mode === 'light' ? '#ffffff' : n[2],
    'surface-hover': n[3],
    'surface-active': n[4],
    'border-subtle': n[5],
    border: n[6],
    'border-strong': uiEdge(n[7], [n[0], n[1]], mode),
    text: ink,
    'text-muted': n[10],
  }
  const darkText = mode === 'light' ? ink : n[0]
  const solid = (name, seed) => {
    const sc = s[name]
    // The exact brand colour wins whenever its label can pass and it doesn't vanish into the page.
    const exact = seed && wcag(seed.hex, n[0]) >= 2 && Math.max(wcag('#ffffff', seed.hex), wcag(darkText, seed.hex)) >= 4.5
    const base = exact ? seed.hex : sc[8]
    const on = onColor(base, darkText)
    // Hover moves away from the label, so the label only gains contrast.
    const o = toOklch(base)
    r[name] = base
    let hover = fromOklch({ ...o, l: o.l + (on === '#ffffff' ? -0.05 : 0.05) })
    if (hover === base) hover = fromOklch({ ...o, l: o.l + (on === '#ffffff' ? 0.2 : -0.07) }) // already black or white
    r[`${name}-hover`] = hover
    r[`on-${name}`] = on
    r[`${name}-subtle`] = sc[2]
    r[`${name}-subtle-hover`] = sc[3]
    r[`${name}-border`] = sc[6]
    r[`${name}-text`] = sc[10]
  }
  solid('brand', brand)
  if (accent) solid('accent', accent)
  for (const k of Object.keys(STATUS)) solid(k, null)
  // A near-black or grey brand leaves links to the accent, when there is one, so they still look like links.
  const linky = brand.c < 0.03 && accent ? 'accent-text' : 'brand-text'
  r.link = r[linky]
  r.focus = r[linky]
  return r
}

/**
 * The pairs that have to read, with WCAG 2 ratio and APCA Lc. `min` is the WCAG
 * 2.2 AA bar (4.5 text, 3 for UI parts); `lc` the APCA level to aim for.
 */
export const PAIRS = [
  ['text', 'bg', 4.5, 75, 'Body text'],
  ['text', 'surface', 4.5, 75, 'Body text on a panel'],
  ['text-muted', 'bg', 4.5, 60, 'Secondary text'],
  ['text-muted', 'surface', 4.5, 60, 'Secondary text on a panel'],
  ['text-muted', 'surface-hover', 4.5, 60, 'Secondary text on a hovered row'],
  ['link', 'bg', 4.5, 60, 'Links'],
  ['on-brand', 'brand', 4.5, 60, 'Primary button label'],
  ['on-brand', 'brand-hover', 4.5, 60, 'Primary button label, hovered'],
  ['brand-text', 'brand-subtle', 4.5, 60, 'Brand text on a tint'],
  ['on-accent', 'accent', 4.5, 60, 'Accent button label'],
  ['accent-text', 'bg', 4.5, 60, 'Accent text'],
  ['border-strong', 'bg', 3, 30, 'Input borders'],
  ['focus', 'bg', 3, 30, 'Focus ring'],
  ...['success', 'warning', 'danger', 'info'].flatMap((k) => [
    [`${k}-text`, `${k}-subtle`, 4.5, 60, `${k[0].toUpperCase() + k.slice(1)} message`],
    [`on-${k}`, k, 4.5, 60, `${k[0].toUpperCase() + k.slice(1)} button label`],
  ]),
]
function checks(roles) {
  const out = []
  for (const mode of ['light', 'dark']) {
    const r = roles[mode]
    for (const [fg, bg, min, lc, label] of PAIRS) {
      if (!r[fg] || !r[bg]) continue
      const ratio = wcag(r[fg], r[bg])
      const L = Math.abs(apca(r[fg], r[bg]))
      out.push({ mode, fg, bg, label, ratio: +ratio.toFixed(2), lc: +L.toFixed(1), min, lcTarget: lc, pass: ratio >= min, apcaPass: L >= lc })
    }
  }
  return out
}

// ── CLI ──────────────────────────────────────────────────────────────────────
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const file = process.argv[2]
  if (!file) {
    console.error('usage: node palette.mjs brand.json')
    process.exit(1)
  }
  const pal = palette(JSON.parse(readFileSync(file, 'utf8')))
  if (!pal) {
    console.error('brand.json has no colours (or "palette": false)')
    process.exit(1)
  }
  for (const mode of ['light', 'dark']) {
    console.log(`\n${mode}`)
    for (const [k, hex] of Object.entries(pal.roles[mode])) console.log(`  ${k.padEnd(22)} ${hex}  ${oklchCss(hex)}`)
  }
  console.log('\ncontrast (WCAG 2 ratio / APCA Lc)')
  for (const c of pal.checks) console.log(`  ${c.pass ? (c.apcaPass ? 'ok  ' : 'apca') : 'FAIL'} ${c.mode.padEnd(5)} ${c.label.padEnd(36)} ${String(c.ratio).padStart(5)}:1  Lc ${String(c.lc).padStart(5)}`)
}
