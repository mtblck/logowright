// The eight styles in references/styles.md, one made-up brand each, drawn with
// the builders in scripts/styles.mjs so each file shows the style's code:
//   1  Monoline (monoline.md): Loop Coffee, a cup and its steam in one weight.
//   2  Pixel grid (pixel-grid.md): Bitfern, a fern on a 16 × 16 grid.
//   3  Overlap (overlap.md): Layerwise, two tiles and the colour where they cross.
//   4  Radial (radial.md): Rosette Bakery, eight petals turned about a hole.
//   5  Isometric (isometric.md): Blockyard, a step of five cubes.
//   6  Folded (folded.md): Northfold, an N folded from one strip.
//   7  Tile (tile.md): Tessel, four Truchet tiles making a ring, and its pattern.
//   8  Letter stack (letter-stack.md): Northside Bakery, three lines, one width.
// Marks 3, 5 and 6 also get the one-colour version their rules ask for
// (`-black.svg`), which brand.json's `black` field would point at.
//
//   node draw.mjs    (writes 1.svg … 8.svg, the -black files and pattern.svg
//                     beside this file, then docs/styles.png and docs/styles-one-colour.png)
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { execFileSync } from 'node:child_process'
import { loadFont, svg, write, circle, rect, poly } from '../../scripts/brand.mjs'
import { union, subtract, intersect, bounds, transform } from '../../scripts/geometry.mjs'
import { stroke, pixels, overlap, mix, radial, cubes, layers, seams, tiles, edgesMatch, patternFile, stack } from '../../scripts/styles.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const file = (f) => join(here, f)
const P = (d, fill) => `<path d="${d}" fill="${fill}"/>`
const mark = (name, title, body) => write(file(name), svg({ w: 256, h: 256, title, body }))
const check = (what, ok, detail = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}${detail ? ': ' + detail : ''}`); if (!ok) process.exitCode = 1 }

// 1  Monoline. One weight (16 on 256, the rules' least), round ends and joins.
//    The steam runs down into the rim, so the cup and steam are one line; the
//    handle is the second and last piece. A curve is many points (spline()
//    makes them from a few, or sample a function as here); stroke() keeps
//    every turn round.
{
  const w = 16, rad = (a) => (a * Math.PI) / 180
  const steam = Array.from({ length: 41 }, (_, i) => [120 + 12 * Math.sin((i / 40) * Math.PI * 2), 30 + i * 1.6])
  const cup = [[64, 94], [64, 140], ...Array.from({ length: 37 }, (_, i) => 180 - i * 5).map((a) => [128 + 64 * Math.cos(rad(a)), 140 + 64 * Math.sin(rad(a))]), [192, 94]]
  const handle = Array.from({ length: 21 }, (_, i) => -70 + i * 7).map((a) => [196 + 30 * Math.cos(rad(a)), 132 + 30 * Math.sin(rad(a))])
  const line = union(stroke([...steam, ...cup], w), stroke(handle, w))
  mark('1.svg', 'Loop Coffee', P(line, '#3b2a20'))
}

// 2  Pixel grid. 16 cells across so the mark is exact at 16 px; no lone pixel.
{
  const fern = pixels([
    '................',
    '.......#........',
    '......###.......',
    '...#..###..#....',
    '...##.###.##....',
    '....######......',
    '.#....###....#..',
    '.###..###..###..',
    '..##########....',
    '......###.......',
    '..#...###...#...',
    '..####.#.####...',
    '....#######.....',
    '.......#........',
    '.......#........',
    '................',
  ], 16)
  check('pixel grid: no lone cells', !fern.lone.length, JSON.stringify(fern.lone))
  mark('2.svg', 'Bitfern', P(fern.d, '#1f7a4a'))
}

// 3  Overlap. Two flat shapes; the overlap's colour is worked out (multiply), never opacity.
{
  const blue = '#3d8bff', pink = '#ff6fa3'
  const o = overlap(rect(42, 42, 128, 128, 28), rect(86, 86, 128, 128, 28))
  check('overlap: at least a fifth of the mark', o.share >= 0.2, String(o.share))
  mark('3.svg', 'Layerwise', P(o.a, blue) + P(o.b, pink) + P(o.both, mix(blue, pink)))
  // One colour: each piece parted from the others by a 7-unit cut (1/40 of 256 is 6.4).
  mark('3-black.svg', 'Layerwise', P(seams([o.a, o.b, o.both], 7), '#000'))
}

// 4  Radial. Eight lens petals (even n: a badge-like, upright figure) about a hole an eighth across.
{
  const petal = intersect(circle(98, 76, 52), circle(158, 76, 52))
  mark('4.svg', 'Rosette Bakery', P(subtract(radial(petal, 8), circle(128, 128, 16)), '#b23a48'))
}

// 5  Isometric. Five whole cubes on the 30° grid; light top, mid right, dark left.
{
  const c = cubes([[0, -1, 0], [0, -1, 1], [0, -1, 2], [1, -1, 0], [2, -1, 0]], { unit: 44, origin: [51.8, 172] })
  mark('5.svg', 'Blockyard', P(c.left, '#3d4a5c') + P(c.right, '#6f7f96') + P(c.top, '#c9d3e0'))
  mark('5-black.svg', 'Blockyard', P(seams([c.left, c.right, c.top], 7), '#000'))
}

// 6  Folded. One strip 48 wide: up the left stem, folded over to run down the
//    diagonal (its back showing, the darker tone), folded again up the right stem.
{
  const front = '#e0b44c', back = '#9c6f1e'
  const pieces = layers([
    { tone: 'back', d: poly([[52, 48], [100, 48], [204, 208], [156, 208]]) },
    { tone: 'front', d: rect(52, 48, 48, 160) },
    { tone: 'front', d: rect(156, 48, 48, 160) },
  ])
  mark('6.svg', 'Northfold', P(pieces.back, back) + P(pieces.front, front))
  // Pass each stem apart from the diagonal, so all three are parted.
  mark('6-black.svg', 'Northfold', P(seams([pieces.back, rect(52, 48, 48, 160), rect(156, 48, 48, 160)], 7), '#000'))
}

// 7  Tile. One Truchet tile (quarter rings on two opposite corners), turned so
//    four of them close a ring in the middle: the mark is a shape no tile has.
{
  const t = 96
  const truchet = (x, y, turn) => {
    const q = (cx, cy) => intersect(rect(x, y, t, t), subtract(circle(cx, cy, t * 0.7), circle(cx, cy, t * 0.3)))
    return turn ? union(q(x + t, y), q(x, y + t)) : union(q(x, y), q(x + t, y + t))
  }
  check('tile: edges meet', edgesMatch(truchet(0, 0, 0), { size: t }).ok)
  const block = (x, y) => tiles((c, r, tx, ty) => truchet(tx, ty, (c + r) % 2 === 0 ? 0 : 1), { size: t, cols: 2, rows: 2, x, y })
  check('tile: the 2 × 2 block repeats too', edgesMatch(block(0, 0), { size: 2 * t }).ok)
  mark('7.svg', 'Tessel', P(transform(block(0, 0), { x: 32, y: 32 }), '#0f6d75'))
  write(file('pattern.svg'), patternFile({ tile: block(0, 0), size: 2 * t, fill: '#0f6d75', bg: '#e8f1f0', cols: 4, rows: 2, title: 'Tessel pattern' }))
}

// 8  Letter stack. Three lines, one condensed bold face, each set to 200 wide.
{
  const s = stack(await loadFont('Oswald', 600), ['NORTH', 'SIDE', 'BAKERY'], { width: 200, tracking: 0.02 })
  check('letter stack: sizes within 3 : 1', s.ratio <= 3, String(s.ratio))
  const b = bounds(s.d)
  mark('8.svg', 'Northside Bakery', P(transform(s.d, { x: 128 - b.x - b.w / 2, y: 128 - b.y - b.h / 2 }), '#2a2522'))
}

// Contact sheets, as the concept round lays them out.
const docs = join(here, '..', '..', '..', '..', 'docs')
const render = join(here, '..', '..', 'scripts', 'render.mjs')
execFileSync('node', [render, ...'12345678'.split('').map((n) => file(`${n}.svg`)), '--sheet', join(docs, 'styles.png'),
  '--title', 'Logowright · eight styles · 1 monoline, 2 pixel grid, 3 overlap, 4 radial, 5 isometric, 6 folded, 7 tile, 8 letter stack'], { stdio: 'inherit' })
execFileSync('node', [render, file('3-black.svg'), file('5-black.svg'), file('6-black.svg'), '--sheet', join(docs, 'styles-one-colour.png'), '--mono',
  '--title', 'One-colour versions · overlap, isometric and folded keep their pieces apart with a cut'], { stdio: 'inherit' })
