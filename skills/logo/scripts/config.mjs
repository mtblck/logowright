/**
 * config.mjs: reads brand.json and lists everything wrong with it before
 * export.mjs writes a file.
 *
 *   const { errors, warnings } = check(cfg, base)
 *
 * An error is something the export would crash on, skip without saying so, or
 * get wrong: a missing file, a colour that isn't a hex value, a misspelt field
 * ("drak" for "dark"). A field it doesn't know and that isn't close to one it
 * does is only a warning, so notes of your own can live in brand.json.
 */
import { existsSync, readFileSync, statSync } from 'node:fs'
import { isAbsolute, relative, resolve } from 'node:path'
import { chosen } from './exports.mjs'
import { viewBox } from './render.mjs'
import { FAMILY, cleanSvg } from './util.mjs'

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i

/** Every field the scripts read (references/brand-json.md). `null` means any value goes. */
const FACE = { family: null, weight: null, file: null }
const LOGO = { file: null, dark: null, black: null, white: null, mono: null, minWidth: null, construction: null }
const FIELDS = {
  name: null, shortName: null, slug: null, tagline: null, about: null, version: null, construction: null, website: null,
  type: { display: FACE, text: FACE },
  icon: { file: null, black: null, background: null, scale: null, maskableScale: null, roundScale: null, favicon: null, faviconBackground: null, faviconScale: null, themeColor: null },
  clearSpace: null, pngWidths: null,
  social: { background: null, avatarBackground: null, avatarScale: null },
  contact: { name: null, role: null, email: null, phone: null, website: null },
  exports: null,
  templates: { background: null, email: { logoUrl: null }, social: { headline: null, kicker: null } },
  palette: { brand: null, accent: null, neutral: null, status: { success: null, warning: null, danger: null, info: null }, harmonize: null },
  direction: null,
  legal: { owner: null, year: null, contact: null, codeLicense: null },
  pattern: { file: null },
  portfolio: { cover: null, mobile: null, alt: null, icon: null, background: null },
  out: null,
}
const COLOR = { name: null, hex: null, role: null, usage: null }

/** Edits between two words, a swap of neighbours counting as one. */
function distance(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)])
  for (let j = 0; j <= b.length; j++) d[0][j] = j
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1)
    }
  return d[a.length][b.length]
}

/** The known field a misspelt one was probably meant to be, or undefined. */
export function nearest(word, known) {
  const w = word.toLowerCase()
  const best = known.map((k) => [distance(w, k.toLowerCase()), k]).sort((a, b) => a[0] - b[0])[0]
  return best && best[0] <= (Math.min(w.length, best[1].length) <= 4 ? 1 : 2) ? best[1] : undefined
}

/** The name as it appears in file names: "Tést & Co" is "test-co". `slug` in brand.json overrides it. */
export function slugOf(cfg) {
  return cfg.slug || String(cfg.name || '').normalize('NFKD').replace(/\p{M}+/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'brand'
}

/** True when `dir` is `file`'s folder or one above it. */
export function holds(dir, file) {
  const r = relative(dir, file)
  return !r || (!r.startsWith('..') && !isAbsolute(r))
}

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v)

/** `base` is brand.json's folder; `asked` the --exports argument. Returns { errors, warnings }, each a list of sentences. */
export function check(cfg, base, { asked } = {}) {
  const errors = [], warnings = []
  if (!isObject(cfg)) return { errors: ['the file must hold one JSON object, { … }'], warnings }
  const err = (m) => errors.push(m)

  // ── Field names ──
  const names = (obj, known, where) => {
    if (!isObject(obj)) return err(`${where} must be an object, { … }`)
    for (const [k, v] of Object.entries(obj)) {
      const at = where ? `${where}.${k}` : k
      if (!(k in known)) {
        const meant = nearest(k, Object.keys(known).filter((x) => !(x in obj)))
        if (meant) err(`${at} is not a field; did you mean "${meant}"?`)
        else warnings.push(`${at} is not a field the export knows, so it does nothing`)
      } else if (known[k] && v !== false && v != null) names(v, known[k], at)
    }
  }
  names(cfg, { ...FIELDS, logos: null, colors: null }, '')

  // ── Values ──
  const get = (path) => path.split('.').reduce((o, k) => (isObject(o) ? o[k] : undefined), cfg)
  const svgFile = (path, file) => {
    if (typeof file !== 'string' || !file) return err(`${path} must be the path of an SVG file`)
    const full = resolve(base, file)
    if (!holds(base, full)) return err(`${path}: ${file} is outside the folder brand.json is in; keep the drawings in that folder or one inside it`)
    if (!existsSync(full) || !statSync(full).isFile()) return err(`${path}: there is no file ${file} next to brand.json`)
    const text = readFileSync(full, 'utf8')
    if (!/<svg\b/.test(text)) return err(`${path}: ${file} is not an SVG`)
    const { removed } = cleanSvg(text)
    if (removed.length) warnings.push(`${path}: ${file} holds ${removed.join(', ')}, which the export leaves out of every file it makes`)
    try {
      viewBox(text)
    } catch {
      err(`${path}: ${file} has no viewBox, so its size can't be known`)
    }
  }
  const hex = (path, v) => {
    if (v != null && !(typeof v === 'string' && HEX.test(v))) err(`${path} must be a hex colour such as #12324a, not ${JSON.stringify(v)}`)
  }
  const number = (path, v, lo, hi) => {
    if (v != null && !(typeof v === 'number' && v >= lo && v <= hi)) err(`${path} must be a number from ${lo} to ${hi}, not ${JSON.stringify(v)}`)
  }

  if (typeof cfg.name !== 'string' || !cfg.name.trim()) err('name is missing: the brand\'s name, as people read it')
  if (cfg.slug != null && !(typeof cfg.slug === 'string' && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(cfg.slug))) err(`slug must be small letters, digits and single hyphens, such as "harbor", not ${JSON.stringify(cfg.slug)}`)
  else if (typeof cfg.name === 'string' && cfg.name.trim() && !cfg.slug && slugOf({ ...cfg, slug: null }) === 'brand' && !/^brand$/i.test(cfg.name.trim()))
    warnings.push(`the name has no Latin letters or digits, so files are called "brand"; set "slug" to choose a name for them`)

  if (cfg.colors != null && !Array.isArray(cfg.colors)) err('colors must be a list, [ … ]')
  else for (const [i, c] of (cfg.colors || []).entries()) {
    const at = `colors[${i}]${c?.name ? ` (${c.name})` : ''}`
    names(c, COLOR, at)
    if (isObject(c)) c.hex == null ? err(`${at} has no hex`) : hex(`${at}.hex`, c.hex)
  }
  for (const p of ['icon.background', 'icon.faviconBackground', 'icon.themeColor', 'social.background', 'social.avatarBackground', 'templates.background', 'portfolio.background', 'palette.brand', 'palette.neutral', ...['success', 'warning', 'danger', 'info'].map((k) => `palette.status.${k}`)]) hex(p, get(p))
  if (get('palette.accent') !== false) hex('palette.accent', get('palette.accent'))

  if (cfg.logos != null && !isObject(cfg.logos)) err('logos must be an object, { "mark": { "file": "mark.svg" } }')
  else for (const [key, l] of Object.entries(cfg.logos || {})) {
    if (!/^[a-z0-9][a-z0-9_-]*$/i.test(key)) err(`logos."${key}": use letters, digits and hyphens, since it names the files`)
    names(l, LOGO, `logos.${key}`)
    if (!isObject(l)) continue
    if (l.file == null) err(`logos.${key} has no "file"`)
    for (const f of ['file', 'dark', 'black', 'white', 'construction']) if (l[f] != null) svgFile(`logos.${key}.${f}`, l[f])
    number(`logos.${key}.minWidth`, l.minWidth, 1, 2000)
  }
  if (!get('logos.mark') && !get('icon.file')) err('there is no mark: add logos.mark, or icon.file for a wordmark-only brand (the art for icons and avatars)')
  for (const p of ['icon.file', 'icon.black', 'icon.favicon', 'pattern.file', 'portfolio.icon', 'portfolio.cover', 'portfolio.mobile']) if (get(p) != null) svgFile(p, get(p))

  for (const p of ['icon.scale', 'icon.maskableScale', 'icon.roundScale', 'icon.faviconScale', 'social.avatarScale']) number(p, get(p), 0.05, 1)
  number('clearSpace', cfg.clearSpace, 0, 2)
  if (cfg.pngWidths != null && !(Array.isArray(cfg.pngWidths) && cfg.pngWidths.length && cfg.pngWidths.every((w) => Number.isInteger(w) && w >= 1 && w <= 8192))) err('pngWidths must be a list of whole pixel widths up to 8192, such as [256, 512, 1024]')
  for (const k of ['display', 'text']) {
    const f = get(`type.${k}`)
    if (!isObject(f)) continue
    if (typeof f.family !== 'string' || !f.family.trim()) err(`type.${k} has no "family"`)
    else if (!FAMILY.test(f.family.trim())) err(`type.${k}.family must be a typeface name of letters, digits, spaces and hyphens, as on fonts.google.com, not ${JSON.stringify(f.family)}`)
    number(`type.${k}.weight`, f.weight, 1, 1000)
    const fontFile = typeof f.file === 'string' && /\.(ttf|otf|woff2?)$/i.test(f.file) ? resolve(base, f.file) : null
    if (f.file != null && !(fontFile && holds(base, fontFile) && existsSync(fontFile))) err(`type.${k}.file must be a .ttf, .otf, .woff or .woff2 file next to brand.json; ${JSON.stringify(f.file)} isn't there`)
  }
  try {
    chosen(cfg, asked)
  } catch (e) {
    err(e.message)
  }

  // ── Output folder: never the source folder, one above it, or one holding a drawing ──
  if (cfg.out != null && (typeof cfg.out !== 'string' || !cfg.out.trim())) err('out must be a folder name, such as "dist"')
  else {
    const out = resolve(base, cfg.out || 'dist')
    const sources = [...Object.values(isObject(cfg.logos) ? cfg.logos : {}).flatMap((l) => (isObject(l) ? [l.file, l.dark, l.black, l.white, l.construction] : [])), get('icon.file'), get('icon.black'), get('icon.favicon'), get('pattern.file'), get('portfolio.cover'), get('portfolio.mobile'), get('portfolio.icon')]
    const inside = sources.find((f) => typeof f === 'string' && holds(out, resolve(base, f)))
    if (holds(out, base)) err(`out is ${JSON.stringify(cfg.out)}, the folder brand.json is in or one above it, so the export would write over your own files; use a folder of its own, such as "dist"`)
    else if (inside) err(`${inside} is inside the output folder, which the export writes over; keep the drawings outside ${cfg.out || 'dist'}/`)
  }
  return { errors, warnings }
}
