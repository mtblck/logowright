// node --test skills/logo/scripts/config.test.mjs
import { after, test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { check, slugOf } from './config.mjs'
import { chosen, EXPORTS } from './exports.mjs'

const dir = mkdtempSync(join(tmpdir(), 'config-'))
after(() => rmSync(dir, { recursive: true, force: true }))
const SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><path d="M0 0h10v10z"/></svg>'
writeFileSync(join(dir, 'mark.svg'), SVG)
writeFileSync(join(dir, 'nobox.svg'), '<svg><path d="M0 0h1v1z"/></svg>')
mkdirSync(join(dir, 'dist'))
writeFileSync(join(dir, 'dist', 'mark.svg'), SVG)

const good = { name: 'Wren', colors: [{ name: 'Bark', hex: '#3d2b22', role: 'primary' }], logos: { mark: { file: 'mark.svg' } } }
const errors = (more, opts) => check({ ...good, ...more }, dir, opts).errors

test('a sound brand.json passes, and so do the examples', () => {
  assert.deepEqual(check(good, dir), { errors: [], warnings: [] })
  for (const name of ['harbor', 'wren']) {
    const file = fileURLToPath(new URL(`../examples/${name}/brand.json`, import.meta.url))
    assert.deepEqual(check(JSON.parse(readFileSync(file, 'utf8')), dirname(file)), { errors: [], warnings: [] })
  }
})

test('every problem is listed at once', () => {
  const e = check({ colors: [{ hex: 'navy' }], logos: { mark: { file: 'gone.svg' } } }, dir).errors
  assert.equal(e.length, 3)
  assert.match(e.join('\n'), /name is missing/)
  assert.match(e.join('\n'), /colors\[0\]\.hex must be a hex colour/)
  assert.match(e.join('\n'), /no file gone\.svg/)
})

test('a misspelt field is an error with a suggestion, an unknown one a warning', () => {
  assert.match(errors({ logos: { mark: { file: 'mark.svg', drak: 'mark.svg' } } })[0], /logos\.mark\.drak .*"dark"/)
  assert.match(errors({ clearspace: 0.5 })[0], /"clearSpace"/)
  assert.match(errors({ icons: { background: '#fff' } })[0], /"icon"/)
  const r = check({ ...good, notes: 'mine', direction: { anything: 1 } }, dir)
  assert.deepEqual(r.errors, [])
  assert.match(r.warnings[0], /^notes is not a field/)
})

test('a logo set with no mark needs icon.file', () => {
  assert.match(errors({ logos: { symbol: { file: 'mark.svg' } } })[0], /no mark/)
  assert.deepEqual(errors({ logos: { symbol: { file: 'mark.svg' } }, icon: { file: 'mark.svg' } }), [])
})

test('an SVG with no size is caught', () => assert.match(errors({ logos: { mark: { file: 'nobox.svg' } } })[0], /no viewBox/))

test('the output folder may not hold the sources', () => {
  for (const out of ['.', '..', './']) assert.match(errors({ out })[0], /write over your own files/)
  assert.match(errors({ icon: { file: 'dist/mark.svg' } })[0], /inside the output folder/)
  assert.deepEqual(errors({ out: '../dist' }), [])
})

test('wrong shapes are reported, not thrown', () => {
  for (const more of [{ colors: {} }, { colors: ['#fff'] }, { logos: [] }, { logos: { mark: 'mark.svg' } }, { type: 'Inter' }, { type: { display: {} } }, { icon: 'mark.svg' }, { out: 3 }, { pngWidths: 512 }, { exports: ['nope'] }])
    assert.ok(errors(more).length, JSON.stringify(more))
  for (const cfg of [null, [], 'x']) assert.equal(check(cfg, dir).errors.length, 1)
})

test('file names from the brand name', () => {
  assert.equal(slugOf({ name: 'Tést & Co' }), 'test-co')
  assert.equal(slugOf({ name: '東京' }), 'brand')
  assert.equal(slugOf({ name: '東京', slug: 'tokyo' }), 'tokyo')
  assert.match(check({ ...good, name: '東京' }, dir).warnings[0], /set "slug"/)
  assert.match(errors({ slug: 'My Brand' })[0], /slug must be/)
})

test('exports: an empty list is the core alone, no list is everything', () => {
  assert.equal(chosen({ exports: [] }).size, 0)
  assert.equal(chosen({}).size, EXPORTS.length)
  assert.equal(chosen({ exports: 'all' }).size, EXPORTS.length)
  assert.deepEqual([...chosen({ exports: [] }, 'icons')], ['icons'])
})
