/**
 * util.mjs: small helpers every script shares, so there is one copy of each.
 */

/** Text made safe for HTML, in an element or inside a quoted attribute. */
export const esc = (s) =>
  String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')

/** An SVG as a data: URI, for <img src>. */
export const dataUri = (svgText) => 'data:image/svg+xml;base64,' + Buffer.from(svgText).toString('base64')

/**
 * What a typeface family may be called: letters, digits, spaces and hyphens, as every Google
 * Fonts family is. config.mjs holds brand.json to it; `family()` holds the pages to it again,
 * so nothing else can ever reach a stylesheet.
 */
export const FAMILY = /^[A-Za-z0-9][A-Za-z0-9 -]*$/
/** A family as a quoted CSS name with fallbacks, such as `'Inter', system-ui, sans-serif`. */
export const family = (name, fallback = 'system-ui, sans-serif') => {
  const clean = String(name ?? '').replace(/[^A-Za-z0-9 -]/g, '').trim()
  return clean ? `'${clean}', ${fallback}` : fallback
}

/** The Google Fonts css2 URL for one family and weight (`ital` for italics). */
export const googleFontUrl = (name, weight = 400, { italic = false } = {}) =>
  `https://fonts.googleapis.com/css2?family=${encodeURIComponent(name).replace(/%20/g, '+')}:ital,wght@${italic ? 1 : 0},${weight}`

/**
 * An SVG with anything that can run or reach out taken away: <script>, <foreignObject>,
 * on…= handlers, and href or xlink:href that point anywhere but inside the file or at a
 * data: image. Returns { svg, removed } with what went, so the caller can say so.
 */
export function cleanSvg(text) {
  const removed = new Set()
  let svg = String(text)
  const drop = (re, what) => {
    svg = svg.replace(re, () => (removed.add(what), ''))
  }
  drop(/<script\b[\s\S]*?<\/script\s*>/gi, '<script>')
  drop(/<script\b[^>]*\/>/gi, '<script>')
  drop(/<foreignObject\b[\s\S]*?<\/foreignObject\s*>/gi, '<foreignObject>')
  drop(/<foreignObject\b[^>]*\/>/gi, '<foreignObject>')
  drop(/\s+on[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, 'event handlers')
  svg = svg.replace(/\s+((?:xlink:)?href)\s*=\s*("([^"]*)"|'([^']*)')/gi, (all, name, _q, a, b) => {
    const v = (a ?? b ?? '').trim()
    if (v.startsWith('#') || /^data:image\/(png|jpe?g|gif|webp);/i.test(v)) return all
    removed.add('outside links')
    return ''
  })
  return { svg, removed: [...removed] }
}
