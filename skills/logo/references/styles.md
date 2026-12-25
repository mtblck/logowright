# Logo styles

A style is how a mark is drawn, beside its structure (symbol, lettermark, wordmark, monogram: `craft.md`). Any structure can take a style: a monoline lettermark, an isometric symbol, a letter stack wordmark. Each style below has its own file with the same headings (when it fits, how to build it, rules, how it fails, small sizes, checks) and its builders in `scripts/styles.mjs`. `examples/styles/draw.mjs` draws all eight (`docs/styles.png`).

| Style | What it is | Fits | File |
|---|---|---|---|
| **Monoline** | The whole mark in one even line with round ends | Cafés, tools, friendly products; icon sets that must match | `monoline.md` |
| **Pixel grid** | Every edge on a coarse grid of whole cells | Games, dev tools, anything retro or exact at 16 px | `pixel-grid.md` |
| **Overlap** | Flat shapes whose overlap is a third flat colour | Collaboration, layers, mixing, two parties | `overlap.md` |
| **Radial** | One unit turned evenly about a centre | Food, crafts, botanicals, anything that grows or gathers | `radial.md` |
| **Isometric** | A solid on the 30° grid, three tones for its faces | Building, storage, infrastructure, games | `isometric.md` |
| **Folded** | A strip or sheet folded into a letter or shape, its back showing | Paper, print, logistics, origami-clean brands | `folded.md` |
| **Tile** | A tile that repeats without seams; the mark is one block of it | Brands that need a pattern (packaging, textiles, interiors) | `tile.md` |
| **Letter stack** | The name in two to four lines of one width | Long or multi-word names, posters, food and drink | `letter-stack.md` |

## Choosing one

- **Pick the style from the idea, not the other way round.** Overlap says "two things meet"; radial says "it grows or gathers"; folded says "made from one piece". A style with nothing to say about the brand is decoration.
- **One style per mark.** An isometric mark drawn in monoline is two styles; choose.
- **In the concept round**, a style can fill one cell of the 3 × 3 grid (any row) and should come with a different metaphor from its neighbours. At weirdness 1 and 2, monoline, radial, overlap and letter stack fit; pixel grid, isometric, folded and tile open at 3; impossible figures (isometric) and broken grids (pixel) at 4.
- **Every style still passes the review checklist in `SKILL.md`**, and its own small-size step.

## One-colour versions

The export makes the black and white versions by recolouring the main file (`scripts/recolour.mjs`). That is right for a mark of one colour, but overlap, isometric and folded marks only read apart by colour, so recoloured they become one blob. Draw their one-colour file with real gaps (`seams()` in `styles.mjs`) and point `logos.<key>.black` at it in `brand.json`; the export recolours that to white too, and uses the mark's for Android's themed icon (or `icon.black`).
