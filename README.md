# Logowright

A Claude Code plugin that designs a logo in SVG and exports the whole brand kit
around it: icons, brand guidelines, a website colour palette for light and dark
mode, an email signature, a business card, a slide template and social images,
all from one `brand.json`.

**See it at [mattblack.space/skills/logowright](https://mattblack.space/skills/logowright/)**,
built around the example brand Harbor.

![Harbor, the example brand](docs/harbor.png)

## Install

In Claude Code (2.1.275 or later):

```
/plugin install logowright --marketplace mtblck/logowright
```

Or add the marketplace first, which works on older versions too:

```
/plugin marketplace add mtblck/logowright
/plugin install logowright@logowright
```

To have it in every session on a repo (including Claude Code on the web), add
this to the repo's `.claude/settings.json`:

```json
{
  "extraKnownMarketplaces": {
    "logowright": { "source": { "source": "github", "repo": "mtblck/logowright" } }
  },
  "enabledPlugins": { "logowright@logowright": true }
}
```

It's also in [mtblck/claude-marketplace](https://github.com/mtblck/claude-marketplace)
as `logowright@mtblck`.

## Use

Ask for what you need: "design a logo for my bakery, Crumb", "make favicons
from this SVG", "add a slide template to our brand kit". The `logo` skill asks
for a short brief and five quick creative-direction questions, shows nine
unrefined sketches on a 3 × 3 grid (structures down, weirdness across) and a
typeface specimen, draws your one to three picks properly, and builds the kit
only once you've locked the logo.

![Wren, round 1: nine unrefined sketches on a 3 × 3 grid](docs/wren-round-1.png)

One of those questions is **weirdness**, from 1 (quiet and professional) to 5
(plain weird). It sets how far the ideas, type and colour may stray, never
whether the logo still works at 16 px and in one colour. Say it up front
("weirdness 4") or leave it out, and the first round shows one concept each at
2, 3 and 4 so you can pick by eye.

![Harbor at weirdness 1 to 5; the shipped logo is the 2](docs/harbor-weirdness.png)

Round and figurative marks can be built on a **circle grid**: every curve an
arc of one set of circles, drawn in code with path booleans, with the
construction drawing to show for it (and on the guidelines' construction page).

![Wren, a circle-grid mark: the circles over the shape, over the colour, and the clean mark](docs/wren-construction.png)

Names with two words or initials always get a **monogram** concept, with the
structure chosen from the letters: a shared stem, a stepped serif, a monoline in
a ring, a weave, a knockout tile.

![Marlow & Finch: M and F as a shared-stem serif, a monoline in a ring and a ligature in a tile](docs/monograms.png)

When the name points to a world (Logowright: wright, shipwright, navigation),
an **object letter** builds a letter from that world's objects: a drafting
compass whose arms make a W, with the north star in front. The concepts can
also take an **emblem** (the name set round a seal with `arcText`), a
**negative-space** mark, or a **pictorial wordmark**, and a logo with fine
detail gets a **responsive ladder** from the full logo down to the favicon.

![Pinewood Supply: an emblem, a negative-space mountain, a pictorial wordmark and the responsive ladder](docs/pinewood.png)

Any of these can be drawn in one of eight **styles**, each with its own rules
and builders: monoline, pixel grid, overlap (a drawn third colour, never
opacity), radial, isometric, folded, tile (with a seamless pattern in the kit)
and letter stack.

![Eight made-up brands, one per style: a monoline cup, a pixel fern, two overlapping tiles, an eight-petal rosette, an isometric step, a folded N, a ring of Truchet tiles and a stacked bakery name](docs/styles.png)

## What it does

- **`logo`** designs a logo in SVG. It works from a brief, writes concepts from
  different metaphors and structures, sets the name in many real Google Fonts
  on one numbered specimen sheet so the typeface is chosen by eye, draws the
  marks and lockups with scripts on a 256 grid, and exports everything from one
  `brand.json`.
- **`icons`** makes favicons, app icons and PWA icons from a logo that already
  exists (or a few matching UI icons), using the same export.

What one `node scripts/export.mjs brand.json` writes. The skill first asks which
parts you want, all of them by default: icons, guidelines, website palette,
social images, email signature, business card, slides, social posts and
portfolio art can each be left out (`brand.json`'s `exports`). The logo files, `check.png`, `README.md`,
`LICENSE`, `TRADEMARKS.md` and the zip are always made.

| Folder / file | Contents |
| --- | --- |
| `svg/` | every logo, its dark version, one-colour black and white versions |
| `png/` | every logo at 256–2048 px wide, transparent |
| `icons/` | `favicon.ico` (16/32/48), `favicon.svg`, `apple-touch-icon.png`, `icon-192/512.png`, `icon-maskable-192/512.png`, `app-icon-1024.png`, `site.webmanifest`, `head.html`; `ios/` (an Xcode `AppIcon.appiconset` with dark and tinted versions, and every legacy size from 20 pt to 1024) and `android/` (launcher icons for every density, round, adaptive foreground and themed monochrome layers with their XML, and the 512 Play Store icon) |
| `check.png` | size ramp from 16 px, light and dark, one-colour tests, favicon in browser tabs, app icon on a home screen and under Android's mask |
| `brand-guidelines.pdf` (+ `.html`, one PNG per page) | printable US Letter brand guidelines: cover and logo versions; construction, clear space, minimum size, one colour, misuse and icons; typography; colour with HEX, RGB, CMYK and contrast; website colour |
| `pdf/` | every logo as a vector PDF, for print shops |
| `social/` | `og-image.png` (1200 × 630 link preview: logo, tagline, accent bar) and `avatar.png` (800 × 800, circle-safe) |
| `web/` | the website palette: 12-step OKLCH scales (brand, accent, tinted neutral, success, warning, danger, info) and light and dark roles (`--bg`, `--text`, `--brand`, `--on-brand`, …) as `palette.css`, a Tailwind v4 theme and W3C design tokens, with `palette.html` showing every value and its WCAG 2.2 and APCA contrast |
| `templates/` | email signature (HTML + text), business card (print PDF with bleed), slide template (`.pptx` + PDF) and social posts (square, portrait, story, X header, each with a blank), with two pages about them in the guidelines |
| `portfolio/` | art for a case-study page and Ko-fi: `cover.webp` (2400 × 800) and `cover-mobile.webp` (1000 × 800), each also as lossless `.png` and its `.svg` source, one scene drawn for the project with no words and re-framed for phones, `icon.png` (512, square corners, from the logo), `alt.txt`, and `preview.png` showing them on a light and a dark page with the composition guides |
| `README.md` | which file to use for what |
| `<name>-brand-kit.zip` | all of the above in one download |

Scripts (in `skills/logo/scripts/`, Node 18+):

- `brand.mjs`: drawing kit. Fetches Google Fonts and outlines text with
  `opentype.js` (installed once into `~/.cache/brand-kit`, not the project), plus
  geometry helpers and `lockup()`.
- `geometry.mjs`: path booleans and circle-grid construction, on `paper.js`
  (installed the same way).
- `deps.mjs`: installs each pinned library once into its own folder of the cache,
  with install scripts turned off. `util.mjs` and `color.mjs` hold the shared escaping,
  font-name and contrast helpers.
- `fonts.mjs`: the `@font-face` CSS the rendered pages use, from the fonts the
  drawing kit fetched.
- `specimen.mjs`: the name in every face of the chosen typeface groups.
- `styles.mjs`: builders for the eight drawing styles (monoline, pixel grid, overlap, radial, isometric, folded, tile, letter stack).
- `recolour.mjs`: the one-colour versions of a logo (tests: `node --test skills/logo/scripts/recolour.test.mjs`).
- `render.mjs`: PNGs of any SVG, or a numbered concept comparison sheet.
- `check.mjs`: checks drawn logos against the rules that can be measured, and draws
  a sheet for the ones judged by eye: `node check.mjs mark.svg --sheet checks.png`.
- `palette.mjs`: the website palette (also runs alone: `node palette.mjs brand.json`).
- `legal.mjs`: the brand folder's `LICENSE` and `TRADEMARKS.md` (tests: `node --test skills/logo/scripts/legal.test.mjs`).
- `portfolio.mjs`: the portfolio covers, icon and alt text (also runs alone: `node portfolio.mjs brand.json`).
- `exports.mjs`: the menu of optional exports, and which ones `brand.json` asks for.
- `templates.mjs` (with one module a template in `templates/`): email signature,
  business card, slides and social posts. `guide.mjs` (pages in `guide/`): the brand
  guidelines. `package.mjs`: social images, PDFs, the kit README and the zip.
  `icons.mjs` and `appicons.mjs`: web and app icons. `checksheet.mjs`: `check.html`.
- `export.mjs`: everything above from `brand.json`, which `config.mjs` checks first.

Tests: `for f in skills/logo/scripts/*.test.mjs; do node --test "$f"; done` (pass each file; `node --test` on the folder doesn't find them).

Rendering uses Playwright's Chromium if it's installed (as in Claude's cloud
sessions) and never installs one. Fonts need network access to
`fonts.googleapis.com` and `fonts.gstatic.com`; the first run also needs the npm
registry for `opentype.js`, `paper.js`, `pptxgenjs` and `jszip`.

Privacy: fetching a font sends Google the family name and your IP address, as any
Google Fonts request does. Nothing about the brand itself (its name, colours or
drawings) leaves your machine. The exported kit embeds or outlines the fonts, so
the files you ship make no requests of their own.

`skills/logo/examples/harbor/` is a complete worked logo (a harbour arch with a beacon,
Space Grotesk wordmark), with portfolio covers of paper boats sailing into the arch:
`node draw.mjs && node portfolio/draw.mjs && node ../../scripts/export.mjs brand.json`.

`references/typefaces.json` lists about 130 Google Fonts that are free for
commercial logo use (SIL OFL or Apache 2.0), in nineteen voices, each with text
faces that pair with it and tagged with the weirdness level where it opens:
chunky, stencil, marker and odd serifs from 3, retro, pixel and blackletter from
4, and glitched, dripping and inflated experimental type at 5.

![The decorative voices, each with the name at full size and about 12 px tall](docs/type-voices.png)

![Page one of Harbor's brand guidelines](docs/harbor-guidelines-1.png)

![Harbor's website palette: OKLCH scales and a sample interface in light and dark](docs/harbor-palette.png)

The process and craft rules are original, informed by reading
[kaankiziltug/logo-design-skill](https://github.com/kaankiziltug/logo-design-skill)
(MIT), OpenData's [svg-design skill](https://github.com/tryopendata/skills) and
its write-up "Using Claude as a logo design agency", and the Logo Creator skill
on MCP Market. No text or code was copied from them; see THIRD_PARTY_NOTICES.md.

## Brand files get their own license

Everything the skills make for a project goes in a `brand/` folder with its own
`LICENSE` and `TRADEMARKS.md`, which `export.mjs` writes. The name, logos and
brand material are all rights reserved and excluded from the project's code
license by default, because a code license like MIT would otherwise let anyone
reuse the logo as freely as the code. `TRADEMARKS.md` is a short usage policy:
talking about the project, saying something works with it and linking with the
unmodified logo are fine; a fork or product under the name, changed logos and
implied endorsement are not. The skill also adds a line to the project's README
saying so. In a private or proprietary project (no open-source license found, or
`legal.codeLicense: "proprietary"`), the files don't call the code open source.
These are sensible defaults, not legal advice.

## License

MIT. See [LICENSE](LICENSE). The example logos in `skills/logo/examples/` are
made-up brands drawn to show the skill, and are MIT like the rest.

The code is MIT. The Logowright name and logos, everything in `brand/`
and the copies of the mark in `site/` are not, nor are the Blobscape and
Tinkerkit names and logos its website shows; see [`brand/LICENSE`](brand/LICENSE) and
[`brand/TRADEMARKS.md`](brand/TRADEMARKS.md).
