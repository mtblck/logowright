// node --test skills/logo/scripts/exports.test.mjs
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { EXPORTS, chosen, menu, summary } from './exports.mjs'

const ALL = EXPORTS.map((e) => e.id)
const ids = (set) => [...set].sort()

test('nothing asked means everything', () => {
  assert.deepEqual(ids(chosen({})), [...ALL].sort())
  assert.deepEqual(ids(chosen({ exports: 'all' })), [...ALL].sort())
})

test('a list picks those parts, by id or by alias', () => {
  assert.deepEqual(ids(chosen({ exports: ['icons', 'palette'] })), ['icons', 'palette'])
  assert.deepEqual(ids(chosen({ exports: 'icons, deck business-card' })), ['card', 'icons', 'slides'])
  assert.deepEqual(ids(chosen({ exports: ['templates'] })), ['card', 'email', 'posts', 'slides'])
})

test('core alone, and core words in a list, make only the core', () => {
  assert.deepEqual(ids(chosen({ exports: 'none' })), [])
  assert.deepEqual(ids(chosen({ exports: [] })), [])
  assert.deepEqual(ids(chosen({ exports: ['logos', 'icons'] })), ['icons'])
})

test('--exports wins over brand.json', () => {
  assert.deepEqual(ids(chosen({ exports: 'all' }, 'palette')), ['palette'])
})

test('the older switches still work when no list is given', () => {
  const want = chosen({ templates: false, palette: false })
  for (const e of EXPORTS) assert.equal(want.has(e.id), !e.template && e.id !== 'palette', e.id)
  assert.ok(chosen({ templates: false, exports: 'all' }).has('slides'))
})

test('an unknown part is an error that lists the choices', () => {
  assert.throws(() => chosen({ exports: ['icons', 'stickers'] }), /unknown export "stickers".*icons/)
})

test('the menu numbers every part, and the summary names what was made', () => {
  const m = menu()
  EXPORTS.forEach((e, i) => assert.ok(m.includes(`${i + 1}. ${e.label}`), e.id))
  assert.equal(summary(new Set()), 'exports: core only')
  assert.equal(summary(new Set(['icons', 'palette'])), 'exports: core + icons, website palette')
})
