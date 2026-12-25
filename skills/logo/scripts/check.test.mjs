// node --test skills/logo/scripts/check.test.mjs   (the drawings need Playwright's Chromium and paper.js)
import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { checkLogo, distances, gaps, narrow, nearMisses } from './check.mjs'
import { browser } from './render.mjs'

const mask = (w, h, ink) => ({ w, h, on: Uint8Array.from({ length: w * h }, (_, i) => (ink(i % w, (i / w) | 0) ? 1 : 0)) })

test('distances are exact', () => {
  const at = new Uint8Array(35)
  at[2 * 7 + 1] = 1
  const d = distances({ w: 7, h: 5 }, at)
  for (let i = 0; i < 35; i++) assert.ok(Math.abs(d[i] - Math.hypot((i % 7) - 1, ((i / 7) | 0) - 2)) < 1e-9)
})

test('a thin bar is narrow; a block, its corners and a short point are not', () => {
  const block = (x, y) => x > 20 && x < 80 && y > 20 && y < 80
  assert.equal(narrow(mask(100, 100, block), 8).length, 0)
  const [bar] = narrow(mask(140, 100, (x, y) => block(x, y) || (y > 48 && y < 52 && x >= 80 && x < 130)), 8)
  assert.ok(bar.width >= 2 && bar.width <= 4 && bar.x > 80, JSON.stringify(bar))
  assert.equal(narrow(mask(100, 100, (x, y) => y > 20 && y < 80 && Math.abs(x - 50) < (y - 20) / 2), 8).length, 0)
})

test('a small dot by itself counts', () => assert.equal(narrow(mask(60, 60, (x, y) => Math.hypot(x - 30, y - 30) < 3), 10).length, 1))

test('a slit is a gap, the space round the art is not', () => {
  const two = (slit) => mask(100, 60, (x, y) => y < 60 && Math.abs(x - 50) >= slit / 2)
  assert.equal(gaps(two(4), 8).length, 1)
  assert.equal(gaps(two(20), 8).length, 0)
})

test('near misses, not equals or clear differences', () => assert.deepEqual(nearMisses([10, 10.05, 10.4, 20], 0.015, 0.06), [[10, 10.4]]))

// ── Whole drawings ──
let b, skip
try {
  execFileSync(process.execPath, ['--input-type=module', '-e', `(await (await import(${JSON.stringify(new URL('./render.mjs', import.meta.url).href)})).browser()).close()`], { stdio: 'ignore' })
} catch {
  skip = 'no browser here'
}
before(async () => { if (!skip) b = await browser() })
after(() => b?.close())
const svg = (body, box = '0 0 256 256') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}"><title>T</title>${body}</svg>`
const check = (body, opts, box) => checkLogo(b, svg(body, box), opts)
const good = '<path fill="#123" fill-rule="evenodd" d="M28 28h200v200h-200zM88 88h80v80h-80z"/>'
const some = (list, re) => assert.ok(list.some((t) => re.test(t)), `${re} not in ${JSON.stringify(list)}`)

test('a sound mark has nothing against it', { skip }, async () => {
  const r = await check(good)
  assert.deepEqual([r.fix, r.look, r.plain], [[], [], true])
})

test('what a logo file may not hold', { skip }, async () => {
  some((await check(`${good}<text x="9" y="9">a</text>`)).fix, /live <text>/)
  some((await check(`${good}<path d="M40 40h50" stroke="#123" stroke-width="9"/>`)).fix, /strokes/)
  some((await check(`<defs><linearGradient id="g"/></defs>${good}`)).fix, /gradient/)
  some((await checkLogo(b, '<svg><path d="M0 0h1v1z"/></svg>')).fix, /no viewBox/)
  some((await checkLogo(b, svg('<path'))).fix, /broken/)
  some((await check('')).fix, /nothing is painted/)
})

test('art past the edge and off centre', { skip }, async () => {
  const at = (x) => check(`<rect x="${x}" y="78" width="100" height="100" fill="#123"/>`)
  some((await at(180)).fix, /past the edge/)
  some((await at(120)).look, /right of the middle/)
  assert.deepEqual((await at(78)).look, [])
})

test('thin parts and closing gaps, with a place to ring', { skip }, async () => {
  const thin = await check('<path fill="#123" d="M28 28h200v90h-98v12h98v98h-200v-98h98v-12h-98z"/><rect x="28" y="244" width="200" height="4" fill="#123"/>')
  some(thin.look, /thinner than 1\/32/)
  assert.ok(thin.spots.length)
  some((await check('<path fill="#123" d="M28 28h98v200h-98zM130 28h98v200h-98z"/>')).look, /gap under 1\/32/)
  some((await check('<path fill="#123" d="M28 28h95v200h-95zM133 28h95v200h-95z"/>')).look, /simpler favicon/)
})

test('two colours that touch leave no gap', { skip }, async () => {
  const r = await check('<path fill="#123" d="M28 28h99.5v200h-99.5z"/><path fill="#a21" d="M127.5 28h100.5v200h-100.5z"/>')
  assert.deepEqual(r.look, [])
})

test('contrast, and a hole painted in the ground colour', { skip }, async () => {
  const pale = '<circle cx="128" cy="128" r="100" fill="#e0b34c"/>'
  some((await check(pale, { ground: '#ffffff' })).fix, /\d\.\d:1 on #ffffff/)
  assert.deepEqual((await check(pale)).fix, []) // the ground is only a guess
  some((await check(pale)).look, /\d\.\d:1 on #ffffff/)
  some((await check('<circle cx="128" cy="128" r="100" fill="#123"/><circle cx="128" cy="128" r="50" fill="#fff"/>')).look, /background's own colour/)
  const light = await check('<circle cx="128" cy="128" r="100" fill="#fff"/>')
  assert.deepEqual([light.fix, light.look, light.ground], [[], [], '#1d1d1f'])
})

test('a tile is the ground, not the art', { skip }, async () => {
  const r = await check('<rect width="256" height="256" rx="40" fill="#123"/><circle cx="128" cy="128" r="70" fill="#fff"/>')
  assert.deepEqual([r.fix, r.look, r.ground], [[], [], '#112233'])
})

test('nearly equal radii, angles and widths', { skip }, async () => {
  some((await check('<circle cx="78" cy="78" r="50" fill="#123"/><circle cx="176" cy="176" r="52" fill="#123"/>')).look, /radii 50 and 52/)
  some((await check('<path fill="#123" d="M28 28L228 32V228H28z"/>')).look, /off level/)
  some((await check('<path fill="#123" d="M40 28h40v200h-40zM170 28h42v200h-42z"/>')).look, /widths 40 and 42/)
  // A ring's two edges, and a word's letters, differ by design.
  assert.ok(!(await check('<path fill="#123" fill-rule="evenodd" d="M28 128a100 100 0 1 0 200 0a100 100 0 1 0 -200 0zM33 128a95 95 0 1 0 190 0a95 95 0 1 0 -190 0z"/>')).look.some((t) => /radii/.test(t)))
  assert.deepEqual((await check('<path fill="#123" d="M40 28h40v200h-40zM170 28h42v200h-42z"/>', { type: true })).look, [])
})

test('the command: exit codes and plain errors', { skip }, () => {
  const run = (...a) => {
    try {
      return { code: 0, out: execFileSync(process.execPath, [fileURLToPath(new URL('./check.mjs', import.meta.url)), ...a], { encoding: 'utf8', stdio: 'pipe' }) }
    } catch (e) {
      return { code: e.status, out: e.stdout + e.stderr }
    }
  }
  const harbor = fileURLToPath(new URL('../examples/harbor/', import.meta.url))
  const ok = run(`${harbor}brand.json`)
  assert.equal(ok.code, 0)
  assert.match(ok.out, /mark, dark version: nothing found[\s\S]*the white logo is too faint on Sand/)
  assert.match(run('gone.svg').out, /^there is no file gone\.svg\n$/)
  assert.match(run(`${harbor}mark.svg`, '--sheets', 'x.png').out, /--sheets is not an option/)
})
