# Pixel grid

Every edge of the mark sits on a coarse grid of whole square cells, so at its own size it is pixel-perfect and above it reads as deliberately digital. The grid is the style: pick it from the size the mark must be exact at.

## When it fits

Games, developer tools, hardware, anything retro or playful-digital, and marks that must be crisp at 16 px. Opens at weirdness 3; a grid that breaks on purpose (one cell out of place, a gradient of cell sizes) at 4.

## How to build it

Write the mark as rows of text and let `pixels(rows, cell)` in `scripts/styles.mjs` turn every filled character into a cell and join them. It also returns `lone`, the cells with nothing on any of their four sides. For a second colour draw the rows with another character and call it again with `on: 'o'`.

```js
const fern = pixels(['..#..', '.###.', '#####'], 16)
if (fern.lone.length) throw new Error('lone pixels at ' + JSON.stringify(fern.lone))
```

## Rules

- **Grid of 12, 16 or 24 cells across**, chosen from the favicon: 16 for a mark exact at 16 and 32 px, 12 for a bolder mark, 24 at most (finer is just a jagged vector).
- **Whole cells only**: no half cells, no rounded corners, no anti-aliased edges.
- **Diagonals step 1:1 or 1:2** and keep the same step along their length; mixed steps look broken.
- **No lone pixel** unless it is the idea (an eye, a spark); `lone` lists them.
- **The face follows**: a pixel or mono face from `typefaces.json` (weirdness 4) or a clean geometric sans set at a weight that matches the cell; never a smooth display face beside a pixel mark at levels 1 to 3.

## How it fails

- A smooth drawing traced onto cells: curves become stairs that don't read. Design on the grid from the start.
- Too many cells: a 32 × 32 picture is an illustration, not a mark.
- Pixel style for a brand with nothing digital about it.

## Small sizes

Export the favicon at exactly the grid's size or a whole multiple (16, 32, 48) so every cell lands on whole pixels; at other sizes edges blur. If the grid is 12 or 24, draw the favicon on 16.

## Checks

- `lone` is empty, or holds only what's meant.
- At 16 px (on a 16 grid) no cell is blurred.
- It still reads at 32 px when the cells are invisible.

## Example

`examples/styles/draw.mjs`, cell 2: Bitfern, a fern on 16 × 16.
