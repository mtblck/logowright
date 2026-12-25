# Isometric

A solid drawn on the 30° isometric grid, in three flat tones: light top, mid right, dark left. It reads as built, stacked or stored, and as a game piece.

## When it fits

Building, storage, logistics, infrastructure, developer platforms, games. Opens at weirdness 3; an impossible figure (a Penrose step, a block that is two places at once) at 4.

## How to build it

Give `cubes(list, { unit, origin })` in `scripts/styles.mjs` the grid positions `[x, y, z]` of unit cubes; it paints them back to front and returns `{ top, left, right }`, one path per face, with every hidden part cut. `iso(x, y, z)` gives any grid point on the page, for shapes that aren't cubes (a ramp, a roof). For anything drawn by hand, `layers()` does the back-to-front painting.

```js
const c = cubes([[0, 0, 0], [0, 0, 1], [1, 0, 0]], { unit: 44, origin: [118, 166] })
const body = P(c.left, dark) + P(c.right, mid) + P(c.top, light)
const black = P(seams([c.left, c.right, c.top], 7), '#000')
```

## Rules

- **Lines run at 30°, 90° and 150° only**; no perspective, no other angle.
- **Three tones from one colour**: top lightest, right middle, left darkest, the steps even in lightness (the palette's scale helps). The light never changes side within a mark.
- **Whole cubes on the grid**; a half cube or a cube off the grid looks like a drawing error.
- **Few blocks**: five to nine. The outline is the mark; the faces are detail.
- **The one-colour version parts the faces** with a gap at least 1/40 of the mark (`seams()`), saved as the `black` file.

## How it fails

- A generic cube: every storage startup. Make the figure say something (a step, a letter, a path).
- Tones too close: the solid flattens into a hexagon at 32 px.
- Mixed angles from drawing by eye.

## Small sizes

The outline must read without the faces: check it in one colour at 32 px. For the favicon, drop to the outline in one tone with only the top face lighter.

## Checks

- Only 30/90/150° lines (draw with `iso()`, never by hand).
- The three tones are distinct on light and dark.
- The `-black.svg` keeps the faces apart.

## Example

`examples/styles/draw.mjs`, cell 5: Blockyard, a step of five cubes.
