# Overlap

Two or three flat shapes overlap, and where they do the colour is a third flat colour, worked out as if the inks printed over each other. It says "these meet": two parties, layers, mixing, collaboration.

## When it fits

Collaboration tools, marketplaces, anything made of layers or two sides meeting, creative and colour brands. Works from weirdness 1.

## How to build it

`overlap(a, b)` in `scripts/styles.mjs` cuts two shapes into three that tile them: `a` alone, `b` alone and `both`, plus `share`, the overlap's part of the whole mark. `mix(c1, c2)` gives the overlap's colour: `'multiply'` (default, two inks, always darker), `'mix'` (the halfway colour in OKLab) or `'darken'` (that mix 15 % darker, for two light colours).

```js
const o = overlap(rect(42, 42, 128, 128, 28), rect(86, 86, 128, 128, 28))
const body = P(o.a, blue) + P(o.b, pink) + P(o.both, mix(blue, pink))
const black = P(seams([o.a, o.b, o.both], 7), '#000')
```

## Rules

- **The overlap colour is drawn, never transparency**: no `opacity`, `mix-blend-mode` or gradient, which change with the ground behind and fail in print.
- **Three shapes and three overlap colours at most.** Two is usually best.
- **The overlap is at least a fifth of the mark** (`share >= 0.2`), or it reads as a mistake.
- **Each colour is clearly apart**: the overlap colour differs from both shapes by at least 3:1 contrast with one of them, or the shapes merge at small sizes.
- **The one-colour version keeps the overlap as a cut**: `seams()` parts the pieces with a gap at least 1/40 of the mark, saved as the `black` file.

## How it fails

- The overlap is too small: a sliver of a third colour.
- Two colours whose multiply is mud (two mid greys, a red and a green). Try `mix` or change one colour.
- Generic circles: the Mastercard tell. Overlap shapes that come from the brand (two speech bubbles, two leaves, two letters).

## Small sizes

At 16 px three colours is a lot. Keep the shapes large and few; if the overlap is under a fifth, the favicon can drop the overlap colour and show the two shapes only, in their own colours.

## Checks

- `share` is 0.2 or more.
- The `-black.svg` in the export shows three pieces, not one blob.
- On the dark ground the overlap still separates from both shapes.

## Example

`examples/styles/draw.mjs`, cell 3: Layerwise, two rounded tiles and their multiply.
