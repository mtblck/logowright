/**
 * fonts.mjs: the brand's typefaces as @font-face rules with the font files
 * inside, for every page the export draws or ships (guidelines, palette,
 * templates, social images).
 *
 * The pages used to link to Google Fonts. When that couldn't be reached the
 * export went on in a system font, under the real one's name; and a shipped
 * page told Google about everyone who opened it. Now a typeface that can't be
 * had stops the export, and a finished page asks no other site for anything.
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fontFile } from './brand.mjs'

const MIME = { ttf: 'font/ttf', otf: 'font/otf', woff: 'font/woff', woff2: 'font/woff2' }

const rule = (family, weight, file) =>
  `@font-face{font-family:'${family.replace(/['\\]/g, '\\$&')}';font-style:normal;font-weight:${weight};src:url(data:${MIME[file.split('.').pop().toLowerCase()]};base64,${readFileSync(file).toString('base64')})}`

/**
 * CSS for `type` (brand.json's `type`: { display, text }). Each face needs its
 * own weight; 400, 600 and 700 come along where the family has them, for the
 * regular and bold text around it. `get` is fontFile() (tests pass their own).
 * Throws, saying what to do, when a face can't be had. Returns { css, warnings }.
 */
export async function fontCss(type = {}, base = '.', get = fontFile) {
  const rules = new Map(), warnings = []
  for (const face of [type.display, type.text].filter(Boolean)) {
    const { family, weight } = face
    if (face.file) {
      rules.set(`${family}|${weight || 400}`, rule(family, weight || 400, resolve(base, face.file)))
      continue
    }
    const main = weight || 400
    try {
      rules.set(`${family}|${main}`, rule(family, main, await get(family, main)))
    } catch (e) {
      throw new Error(
        `couldn't get the typeface ${family} ${main}: ${e.message}\n` +
          `Without it these pages would show another typeface under its name. Check the family and weight, or the connection to fonts.googleapis.com and fonts.gstatic.com; ` +
          `for a font that isn't on Google Fonts set type.<face>.file; or make only what needs no typeface: --exports icons,portfolio`
      )
    }
    const lost = []
    for (const w of [400, 600, 700]) {
      if (rules.has(`${family}|${w}`)) continue
      try {
        rules.set(`${family}|${w}`, rule(family, w, await get(family, w)))
      } catch (e) {
        if (e.status !== 400) lost.push(w) // 400: the family has no such weight, which is fine
      }
    }
    if (lost.length) warnings.push(`couldn't download ${family} at ${lost.join(', ')}; the pages use its nearest weight there`)
  }
  return { css: [...rules.values()].join('\n'), warnings }
}
