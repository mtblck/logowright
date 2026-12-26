// node --test skills/logo/scripts/palette.test.mjs
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { palette, toOklch, fromOklch, hexToRgb, rgbToHex, apca, css, tailwind, tokens, wcag } from './palette.mjs'

const BRANDS = [
  { colors: [{ hex: '#12324a', role: 'primary' }, { hex: '#f26b3a', role: 'accent' }] },
  { colors: [{ hex: '#ffcc00', role: 'primary' }] },
  { colors: [{ hex: '#7b2cbf', role: 'primary' }, { hex: '#f8f4ec', role: 'paper' }] },
  { colors: [{ hex: '#0a7d5a', role: 'primary' }, { hex: '#e63946', role: 'accent' }, { hex: '#111111', role: 'dark' }] },
]

test('hex and OKLCH go there and back', () => {
  for (const hex of ['#12324a', '#f26b3a', '#ffcc00', '#7b2cbf', '#808080', '#ffffff', '#000000']) {
    assert.equal(rgbToHex(hexToRgb(hex)), hex)
    assert.equal(fromOklch(toOklch(hex)), hex, hex)
  }
})

test('APCA scores dark on light higher than light on light', () => {
  assert.ok(Math.abs(apca('#000000', '#ffffff')) > 100)
  assert.ok(Math.abs(apca('#dddddd', '#ffffff')) < 20)
})

test('every scale has 12 steps, light and dark, in hex', () => {
  for (const cfg of BRANDS) {
    const pal = palette(cfg)
    for (const mode of ['light', 'dark']) {
      for (const [k, steps] of Object.entries(pal.scales[mode])) {
        assert.equal(steps.length, 12, `${mode} ${k}`)
        for (const s of steps) assert.match(s, /^#[0-9a-f]{6}$/, `${mode} ${k}`)
      }
    }
  }
})

test('the brand colour itself is kept where it reads as a solid fill', () => {
  const pal = palette(BRANDS[0])
  assert.ok(pal.scales.light.brand.includes('#12324a') || pal.roles.light.brand === '#12324a')
})

test('body and secondary text pass WCAG AA in both modes, for every brand', () => {
  for (const cfg of BRANDS) {
    const pal = palette(cfg)
    for (const mode of ['light', 'dark']) {
      for (const [fg, bg] of [['text', 'bg'], ['text', 'surface'], ['text-muted', 'bg'], ['on-brand', 'brand']]) {
        const r = wcag(pal.roles[mode][fg], pal.roles[mode][bg])
        assert.ok(r >= 4.5, `${cfg.colors[0].hex} ${mode} ${fg} on ${bg}: ${r.toFixed(2)}`)
      }
    }
  }
})

test('the checks agree with the roles they name', () => {
  const pal = palette(BRANDS[0])
  for (const c of pal.checks) assert.equal(c.ratio, +wcag(pal.roles[c.mode][c.fg], pal.roles[c.mode][c.bg]).toFixed(2), c.label)
})

test('palette: false and no colours make no palette', () => {
  assert.equal(palette({ colors: [{ hex: '#123456' }], palette: false }), null)
  assert.equal(palette({ colors: [] }), null)
})

test('the files hold every role', () => {
  const pal = palette(BRANDS[0])
  const text = css(pal)
  for (const k of Object.keys(pal.roles.light)) assert.ok(text.includes(`--${k}:`), k)
  assert.ok(text.includes('prefers-color-scheme: dark'))
  assert.ok(tailwind(pal).includes('@theme'))
  const t = JSON.parse(tokens(pal))
  assert.ok(t && typeof t === 'object')
})
