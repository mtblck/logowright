/**
 * Colour maths for the website palette: sRGB ⇄ OKLab/OKLCH (Björn Ottosson's method)
 * and the APCA lightness contrast (the WCAG 3 draft method). WCAG 2 contrast is color.mjs.
 */
import { linear as lin } from './color.mjs'

const gam = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055)

export function hexToRgb(hex) {
  let h = String(hex).trim().replace('#', '')
  if (h.length === 3) h = [...h].map((c) => c + c).join('')
  if (!/^[0-9a-f]{6}$/i.test(h)) throw new Error(`not a hex colour: ${hex}`)
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
}
export function rgbToHex(rgb) {
  return '#' + rgb.map((v) => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, '0')).join('')
}
export function toOklch(hex) {
  const [r, g, b] = hexToRgb(hex).map(lin)
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
  const C = Math.hypot(A, B)
  const H = C < 1e-4 ? 0 : ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360
  return { l: L, c: C, h: H }
}
/** OKLCH → gamma-encoded sRGB channels (may fall outside 0–1). */
function oklchToRgb({ l: L, c: C, h: H }) {
  const a = C * Math.cos((H * Math.PI) / 180), b = C * Math.sin((H * Math.PI) / 180)
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ].map(gam)
}
const inGamut = (rgb) => rgb.every((v) => v >= -1e-4 && v <= 1 + 1e-4)
/** Into sRGB by lowering chroma only, so lightness and hue stay where they were put. */
export function fromOklch(o) {
  let rgb = oklchToRgb(o)
  if (inGamut(rgb)) return rgbToHex(rgb)
  let lo = 0, hi = o.c
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2
    if (inGamut(oklchToRgb({ ...o, c: mid }))) lo = mid
    else hi = mid
  }
  return rgbToHex(oklchToRgb({ ...o, c: lo }))
}
export const oklchCss = (hex) => {
  const { l, c, h } = toOklch(hex)
  return `oklch(${(l * 100).toFixed(2)}% ${c.toFixed(4)} ${c < 1e-4 ? 0 : h.toFixed(2)})`
}

/** APCA-W3 0.0.98G lightness contrast Lc of text on a background (signed; use its size). */
export function apca(text, bg) {
  const Y = (hex) => {
    const [r, g, b] = hexToRgb(hex).map((v) => v ** 2.4)
    const y = 0.2126729 * r + 0.7151522 * g + 0.072175 * b
    return y < 0.022 ? y + (0.022 - y) ** 1.414 : y
  }
  const yt = Y(text), yb = Y(bg)
  if (Math.abs(yb - yt) < 0.0005) return 0
  if (yb > yt) {
    const s = (yb ** 0.56 - yt ** 0.57) * 1.14
    return s < 0.1 ? 0 : (s - 0.027) * 100
  }
  const s = (yb ** 0.65 - yt ** 0.62) * 1.14
  return s > -0.1 ? 0 : (s + 0.027) * 100
}
