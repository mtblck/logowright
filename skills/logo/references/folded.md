# Folded

A strip or sheet folded into a letter or shape, the back of the material showing in a darker tone where it turns. It says "made from one piece", precise and crafted.

## When it fits

Paper, print, packaging, logistics, maps, brands about care in making. Opens at weirdness 3. Folded letters (N, M, Z, S, L, V) work best; round letters fight it.

## How to build it

Draw each flat piece of the strip as a polygon, front pieces in one tone and the back of each fold in another, and pass them to `layers()` in `scripts/styles.mjs` back to front; it returns one clean path per tone. `seams()` makes the one-colour version, with every piece parted.

```js
const p = layers([
  { tone: 'back', d: poly([[52, 48], [100, 48], [204, 208], [156, 208]]) },
  { tone: 'front', d: rect(52, 48, 48, 160) },
  { tone: 'front', d: rect(156, 48, 48, 160) },
])
```

## Rules

- **One strip width** throughout, at least 1/6 of the mark.
- **Folds are straight lines**, and every fold shows the material's back (the darker tone) or turns cleanly over an edge.
- **Two tones, plus one shadow tone at most**; no gradient.
- **Physically possible**: a strip that couldn't be folded that way reads as wrong, not clever (unless the impossibility is the idea, at weirdness 4).
- **The one-colour version parts each piece** with a gap at least 1/40 of the mark, saved as the `black` file.

## How it fails

- Too many folds: past three it's origami, not a mark.
- The back tone too light: the fold reads as a stripe.
- A letter that needs a curve.

## Small sizes

At 16 px the fold's back must still be a clear shape, at least 1/6 of the mark across, or merge it into the front for the favicon and keep the silhouette.

## Checks

- One strip width, measured on each piece.
- The `-black.svg` shows each piece apart.
- Cover the back tone: the front pieces still read as the letter.

## Example

`examples/styles/draw.mjs`, cell 6: Northfold, an N from one strip.
