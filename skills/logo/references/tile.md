# Tile

A square tile drawn so it repeats without seams, and the mark is one small block of the repeat, chosen so it makes a shape no single tile has. The brand gets a pattern for free: packaging, a site header, textiles, wrapping paper.

## When it fits

Brands that live on surfaces: food packaging, interiors, fashion, stationery, spaces. Opens at weirdness 3. Truchet tiles (quarter arcs on two corners), triangles and quarter circles are good starts.

## How to build it

Draw one tile in a square box, check it with `edgesMatch(d, { size })` in `scripts/styles.mjs` (the left edge must meet the shape where the right does, and the top where the bottom does), lay out the mark with `tiles(draw, { size, cols, rows })`, and write the repeat with `patternFile({ tile, size, fill, bg })`. Point `brand.json`'s `pattern.file` at it; the export copies it to `svg/pattern.svg` and renders `png/pattern-2048.png`.

```js
if (!edgesMatch(truchet(0, 0, 0), { size: 96 }).ok) throw new Error('the tile has a seam')
const mark = tiles((c, r, x, y) => truchet(x, y, (c + r) % 2), { size: 96, cols: 2, rows: 2 })
write('pattern.svg', patternFile({ tile: mark, size: 192, fill: teal, bg: paper }))
```

## Rules

- **Edges match on all four sides** (`edgesMatch(...).ok`), for the tile and for the block the pattern repeats.
- **The mark is 1, 4 or 9 tiles**, and must make a shape no single tile has (a ring, a flower, a letter); a plain crop of the pattern is not a mark.
- **One colour on a ground**, or two; the pattern uses the mark's colours.
- **Shapes reach the edges** at the same places on every side, at least the fine weight (1/20 of a tile) wide where they cross.

## How it fails

- The mark is just pattern: nothing to recognise when it's alone.
- Shapes cut in half by the mark's edge look broken: choose the block so the edges cut through solid parts.
- A pattern too busy to sit behind text: keep the shapes large.

## Small sizes

For the favicon use one tile, or the mark with its outer part-shapes removed so only the closed shape in the middle is left.

## Checks

- `edgesMatch` is ok for the tile and for the repeated block.
- `svg/pattern.svg` looks seamless at 2048 px.
- The mark reads alone at 32 px.

## Example

`examples/styles/draw.mjs`, cell 7: Tessel, four Truchet tiles closing a ring, with `pattern.svg`.
