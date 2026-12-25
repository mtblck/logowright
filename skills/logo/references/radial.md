# Radial

One unit turned evenly about a centre: petals, rays, spokes, letters. A good unit reads alone; turned, it becomes a flower, a sun, a wheel or a seal. It says "grows", "gathers" or "complete".

## When it fits

Food and drink, bakeries, botanicals, crafts, communities, anything that grows or brings things together. From weirdness 1 (an even flower) to 4 (a unit that is a strange object, turned).

## How to build it

Draw one unit pointing up from the centre, then `radial(unit, n, { about })` in `scripts/styles.mjs` turns `n` copies and joins them. Cut the centre after with `subtract()`.

```js
const petal = intersect(circle(98, 76, 52), circle(158, 76, 52))
const mark = subtract(radial(petal, 8, { about: [128, 128] }), circle(128, 128, 16))
```

## Rules

- **Between 3 and 12 copies.** Over 12 it reads as texture, not a mark.
- **The unit reads alone** and carries the idea (a leaf, a spoon, a letter); a plain wedge is a pie chart.
- **Even gaps**, at least the fine weight (1/20 of the mark) where units come closest, unless they're meant to touch all the way.
- **The centre is solid or a clear hole** at least 1/8 of the mark across; a pinhole fills in.
- **Odd counts turn, even counts stand**: an odd n looks like it spins, an even n like a badge. Choose for the brand.

## How it fails

- It looks like a gear, a virus, a burst or a known flower logo (BP, Starbucks' old star). Draw it and look for each before it goes on a sheet.
- Too many thin units: lace at 64 px, a dot at 16.
- A unit that only works turned: test it alone.

## Small sizes

For the favicon, halve the count (8 to 4) or merge each unit into a heavier one, and open the centre hole. Keep the outline's rhythm.

## Checks

- The count is 3 to 12, and the gaps are even.
- At 32 px the units are still separate.
- No resemblance to a gear, virus or existing mark.

## Example

`examples/styles/draw.mjs`, cell 4: Rosette Bakery, eight lens petals round a hole.
