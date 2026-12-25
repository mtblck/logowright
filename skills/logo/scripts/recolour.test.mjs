// node --test skills/logo/scripts/recolour.test.mjs
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { oneColour } from './recolour.mjs'

test('double and single quoted paints both change', () => {
  const out = oneColour(`<svg><path fill="#f00"/><path fill='#0f0' stroke='#00f'/></svg>`, '#000')
  assert.equal(out, `<svg fill="#000"><path fill="#000"/><path fill='#000' stroke='#000'/></svg>`)
})

test('none and url() paints stay', () => {
  const out = oneColour(`<svg fill="red"><path fill="none" stroke="url(#g)"/><path fill='none'/></svg>`, '#fff')
  assert.equal(out, `<svg fill="#fff"><path fill="none" stroke="url(#g)"/><path fill='none'/></svg>`)
})

test('style attributes and gradient stops change', () => {
  const out = oneColour(`<svg fill="#123"><stop stop-color="#abc"/><path style="fill: #f00; stroke:none"/></svg>`, '#000')
  assert.equal(out, `<svg fill="#000"><stop stop-color="#000"/><path style="fill:#000; stroke:none"/></svg>`)
})

test('a one-colour file has one paint left, and doing it twice changes nothing more', () => {
  const art = `<svg viewBox="0 0 10 10"><g fill="#12324a"><path d="M0 0h5v5z"/><circle cx="7" cy="7" r="2" fill='#f26b3a' stroke="rgb(1,2,3)"/></g><path fill="none" stroke="#abc" d="M0 9h9"/></svg>`
  const once = oneColour(art, '#000')
  const paints = new Set([...once.matchAll(/(?:fill|stroke)=["']([^"']+)["']/g)].map((m) => m[1]).filter((p) => p !== 'none'))
  assert.deepEqual([...paints], ['#000'])
  assert.equal(oneColour(once, '#000'), once)
})
