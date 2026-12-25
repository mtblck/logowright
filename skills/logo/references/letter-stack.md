# Letter stack

The name set in two to four lines, each sized so all are one width, into a solid block of type. It makes a long or many-word name into one shape, with a poster's voice.

## When it fits

Long or multi-word names, food and drink, events, shops, editorial brands. From weirdness 1 (a quiet block in a condensed grotesque) to 3 (a display face, lines in two weights).

## How to build it

`stack(font, lines, { width, gap })` in `scripts/styles.mjs` sets each line to the same width and returns the block (`d`), each line's size and baseline, and `ratio`, the largest size over the smallest. Set the lines in capitals: the gap is measured from the cap height, so descenders would run into the next line.

```js
const s = stack(await loadFont('Oswald', 600), ['NORTH', 'SIDE', 'BAKERY'], { width: 200, tracking: 0.02 })
if (s.ratio > 3) throw new Error('lines too different in size: ' + s.ratio)
```

`text()` lays glyphs one by one with no shaping, so the stack is for scripts whose letters don't join (Latin, Greek, Cyrillic); for Arabic or Devanagari, set the name another way.

## Rules

- **Two to four lines, all the same width**, by size (tracking adjusts at most 0.05 em to finish the fit).
- **Sizes within about 3:1** (`ratio`): a very short line set huge dwarfs the rest.
- **One face**, condensed or bold; two weights of it at most.
- **Line gaps of 0.1 to 0.15 of the cap height**, the same between every line.
- **Break at word ends**, never inside a word, and keep the name's reading order.

## How it fails

- A one-letter or very short line blown up to fill the width.
- Uneven gaps, or a light weight that turns the block grey.
- Three faces "for interest".

## Small sizes

A block of type dies under 48 px. Give it a small form: the initials stacked (N / S / B), or the first line alone, and use that for the favicon and app icon (`responsive.md`).

## Checks

- Every line is the same width (`stack()` measures the letters' outlines, so check again after any hand change).
- `ratio` is 3 or under.
- The small form reads at 16 px.

## Example

`examples/styles/draw.mjs`, cell 8: Northside Bakery in Oswald 600.
