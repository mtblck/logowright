// node --test skills/logo/scripts/fonts.test.mjs
import { after, test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fontCss } from './fonts.mjs'
import { text } from './brand.mjs'

const dir = mkdtempSync(join(tmpdir(), 'fonts-'))
after(() => rmSync(dir, { recursive: true, force: true }))
const file = join(dir, 'a.ttf')
writeFileSync(file, 'font')
const has = (...weights) => async (family, w) => {
  if (weights.includes(w)) return file
  throw Object.assign(new Error('no such weight'), { status: 400 })
}

test('the fonts go into the CSS, with no link to another site', async () => {
  const { css, warnings } = await fontCss({ display: { family: 'Inter', weight: 700 }, text: { family: 'Inter', weight: 400 } }, dir, has(400, 600, 700))
  assert.equal(css.match(/@font-face/g).length, 3)
  assert.match(css, /font-weight:700;src:url\(data:font\/ttf;base64,Zm9udA==\)/)
  assert.doesNotMatch(css, /https?:/)
  assert.deepEqual(warnings, [])
})

test('a family with one weight works, with no warning', async () => {
  const { css, warnings } = await fontCss({ display: { family: 'Bebas Neue', weight: 400 } }, dir, has(400))
  assert.equal(css.match(/@font-face/g).length, 1)
  assert.deepEqual(warnings, [])
})

test('a face that can\'t be had stops the export and says why', async () => {
  const offline = async () => { throw new Error('couldn\'t reach fonts.googleapis.com (ENOTFOUND)') }
  await assert.rejects(fontCss({ text: { family: 'Inter' } }, dir, offline), /couldn't get the typeface Inter 400: .*ENOTFOUND[\s\S]*--exports icons/)
})

test('a font file of your own is used as it is', async () => {
  const never = async () => assert.fail('asked Google Fonts')
  assert.match((await fontCss({ display: { family: 'Mine', weight: 500, file: 'a.ttf' } }, dir, never)).css, /'Mine'.*font-weight:500/)
})

test('text() refuses scripts it can\'t set, before touching the font', () => {
  for (const word of ['مرحبا', 'שלום', 'नमस्ते', 'สวัสดี', 'q̃']) assert.throws(() => text({}, word), /can't set/)
})
