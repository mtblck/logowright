/**
 * color.mjs: one implementation of the colour arithmetic the pages and checks share.
 * sRGB to linear uses the IEC 61966-2-1 threshold (0.04045), the one CSS Color 4 uses.
 */

/** [r, g, b], 0 to 255, from #rgb or #rrggbb. */
export function rgb(hex) {
  let h = String(hex).replace('#', '')
  if (h.length === 3) h = [...h].map((c) => c + c).join('')
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16))
}
/** One sRGB channel, 0 to 1, made linear. */
export const linear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
/** WCAG relative luminance, 0 to 1. */
export function luminance(hex) {
  const [r, g, b] = rgb(hex).map((v) => linear(v / 255))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
/** WCAG 2.x contrast ratio, 1 to 21. */
export function contrast(a, b) {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p)
  return (x + 0.05) / (y + 0.05)
}
/** The darkest of some colours. */
export const darkest = (hexes) => hexes.filter(Boolean).sort((a, b) => luminance(a) - luminance(b))[0]
/** `a` mixed toward `b` by share t (0 to 1), in sRGB, as #rrggbb. */
export function mix(a, b, t) {
  const [x, y] = [rgb(a), rgb(b)]
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('')
}
/**
 * `fg`, moved toward black or white (whichever `bg` is further from) until it reaches `ratio`
 * against `bg`. Colours that already do are returned as they are.
 */
export function holdContrast(fg, bg, ratio = 4.5) {
  if (contrast(fg, bg) >= ratio) return fg
  const toward = luminance(bg) > 0.18 ? '#000000' : '#ffffff'
  for (let t = 0.05; t <= 1; t += 0.05) {
    const c = mix(fg, toward, t)
    if (contrast(c, bg) >= ratio) return c
  }
  return toward
}
