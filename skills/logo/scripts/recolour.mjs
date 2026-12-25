/**
 * recolour.mjs: one colour for a whole logo, shared by export.mjs (the black
 * and white versions) and appicons.mjs (Android's themed icon layer).
 *
 * Every painted fill, stroke and gradient stop becomes `color`, whichever way
 * the file writes it (fill="…", fill='…', or style="fill:…"); "none" and
 * url(#…) paints are left alone, and an <svg> with no fill of its own gets one
 * (paths with no fill paint black by default). It recolours, it can't redraw:
 * a mark whose pieces only read apart by colour (overlaps, folds, the faces of
 * a cube, a shape knocked out in the background colour) becomes one blob, so
 * such a logo needs its own one-colour file (brand.json `logos.<key>.black`,
 * drawn with real gaps; styles.mjs `seams()` makes one).
 */
export function oneColour(svgText, color) {
  return svgText
    .replace(/\b(fill|stroke|stop-color)=(["'])(?!none\2|url\()[^"']*\2/g, `$1=$2${color}$2`)
    .replace(/\b(fill|stroke|stop-color)\s*:\s*(?!none\b|url\()[^;"'}]+/g, `$1:${color}`)
    .replace(/<svg\b(?![^>]*\bfill=)/, `<svg fill="${color}"`)
}
