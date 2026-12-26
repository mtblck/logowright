// node --test skills/logo/scripts/color.test.mjs
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { rgb, linear, luminance, contrast, darkest, mix, holdContrast } from './color.mjs'

test('rgb reads short and long hex, with or without #', () => {
  assert.deepEqual(rgb('#fff'), [255, 255, 255])
  assert.deepEqual(rgb('12324a'), [18, 50, 74])
})

test('luminance and contrast match WCAG 2', () => {
  assert.equal(luminance('#000000'), 0)
  assert.equal(luminance('#ffffff'), 1)
  assert.equal(contrast('#000', '#fff'), 21)
  assert.equal(contrast('#fff', '#000'), 21)
  assert.equal(contrast('#777', '#777'), 1)
  assert.equal(contrast('#767676', '#fff').toFixed(2), '4.54') // the lightest grey that passes AA on white
  assert.equal(linear(0.04045), 0.04045 / 12.92)
})

test('darkest and mix', () => {
  assert.equal(darkest(['#ffffff', '#12324a', null, '#f26b3a']), '#12324a')
  assert.equal(mix('#000000', '#ffffff', 0.5), '#808080')
  assert.equal(mix('#123456', '#abcdef', 0), '#123456')
})

test('holdContrast darkens a colour only as far as it must', () => {
  assert.equal(holdContrast('#12324a', '#ffffff'), '#12324a')
  for (const c of ['#f26b3a', '#ffcc00', '#00c2a8', '#ff66cc']) {
    const held = holdContrast(c, '#ffffff')
    assert.ok(contrast(held, '#ffffff') >= 4.5, `${c} → ${held}`)
    assert.ok(contrast(held, '#ffffff') < 5.2, `${c} → ${held} went darker than it needed`)
  }
  assert.ok(contrast(holdContrast('#f26b3a', '#ffffff', 3), '#ffffff') >= 3)
})
