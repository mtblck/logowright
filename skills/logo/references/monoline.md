# Monoline

The whole mark is drawn with one line of one weight, with round ends and round turns, as if by one pen. It reads as friendly and honest, and an icon set drawn the same way matches it for free.

## When it fits

Cafés, tools, outdoor and hand-made brands, products with an icon set. Not for brands that want weight or authority: a monoline mark is light by nature.

## How to build it

`stroke(pts, w)` in `scripts/styles.mjs` draws an even line through points with round joins and ends. Give a curve as many points: sample a function (`Array.from({ length: 41 }, …)`), use arcs from `polar()`, or smooth a few points with `spline(pts)`. Join pieces with `union()`. Don't use `polyline()` from `geometry.mjs` for curves: its mitred corners spike at tight turns.

```js
import { stroke, spline } from './styles.mjs'
const line = union(stroke([...steam, ...cup], 16), stroke(handle, 16))
```

## Rules

- **One weight.** At least 1/16 of the mark's height (16 on the 256 grid); every part the same, no tapering.
- **One line where you can, two pieces at most.** Each piece ends in round ends; a piece that could join the next should.
- **No line within one stroke width of another** except where it truly crosses or meets; near misses fill in at small sizes.
- **Turns are curves or clear angles**, never a curve that kinks: round joins hide nothing at a tight turn.
- **Closed shapes stay closed**: a cup's rim meets its sides.

## How it fails

- Too many lines: past about five turns it's an illustration. Cut detail until the idea is one gesture.
- Too thin: a weight under 1/20 disappears at 32 px and looks like a wireframe.
- Two weights because one detail didn't fit: redraw the detail, don't thin it.

## Small sizes

At 16 to 32 px a monoline mark loses its gaps first. Draw `favicon.svg` with the line thickened to 1/10 of the height and any part under four stroke widths long removed.

## Checks

- At 32 px every gap between lines is still open.
- Reversed, the line doesn't look heavier than on light (it will a little; if it looks bold, thin it a step).
- The line count is one or two.

## Example

`examples/styles/draw.mjs`, cell 1: Loop Coffee, a cup whose steam runs down into its rim, with the handle as the second piece.
