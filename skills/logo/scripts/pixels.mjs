/** pixels.mjs: an SVG's rendered pixels, for checks that need to look rather than parse. */
import { viewBox } from './render.mjs'

/** Draws `svgText` on a canvas in a page of `b` and returns the PNG as a data URI, or the raw RGBA bytes. */
async function draw(b, svgText, { width = 256, height, bg }, as) {
  const vb = viewBox(svgText)
  const w = Math.max(1, Math.round(width)), h = Math.max(1, Math.round(height ?? (width * vb.h) / vb.w))
  const page = await b.newPage()
  try {
    const got = await page.evaluate(
      async ({ src, w, h, bg, as }) => {
        const img = new Image(w, h)
        img.src = src
        await img.decode()
        const c = Object.assign(document.createElement('canvas'), { width: w, height: h })
        const g = c.getContext('2d', { willReadFrequently: true })
        if (bg) {
          g.fillStyle = bg
          g.fillRect(0, 0, w, h)
        }
        g.drawImage(img, 0, 0, w, h)
        if (as === 'uri') return c.toDataURL()
        const d = g.getImageData(0, 0, w, h).data
        let s = ''
        for (let i = 0; i < d.length; i += 32768) s += String.fromCharCode(...d.subarray(i, i + 32768))
        return btoa(s)
      },
      { src: 'data:image/svg+xml;base64,' + Buffer.from(svgText).toString('base64'), w, h, bg, as }
    )
    return as === 'uri' ? got : { w, h, data: Buffer.from(got, 'base64') }
  } finally {
    await page.close()
  }
}

/**
 * `svgText` at `width` (height from its own shape), over `bg` or transparent:
 * { w, h, data }, data being RGBA bytes with colour not multiplied by alpha.
 */
export const pixels = (b, svgText, opts = {}) => draw(b, svgText, opts, 'bytes')

/** The same picture as a PNG data URI, for showing exact pixels enlarged. */
export const pixelUri = (b, svgText, opts = {}) => draw(b, svgText, opts, 'uri')

/**
 * The share of a logo's one-colour version that fills in what was background
 * in the colour version: a shape painted white, or in the paper colour, to
 * look like a hole. `color` and `black` are pixels() of the two, `paper` an
 * [r, g, b]. A logo that is light all over has no such hole, and gives 0.
 */
export function filledIn(color, black, paper) {
  const near = (i, c) => Math.max(Math.abs(color.data[i] - c[0]), Math.abs(color.data[i + 1] - c[1]), Math.abs(color.data[i + 2] - c[2])) < 24
  let solid = 0, light = 0, filled = 0
  for (let i = 0; i < color.data.length; i += 4) {
    if (color.data[i + 3] < 200) continue
    solid++
    if (!near(i, [255, 255, 255]) && !near(i, paper)) continue
    light++
    if (black.data[i + 3] > 127) filled++
  }
  return !solid || light / solid > 0.97 ? 0 : filled / solid
}
