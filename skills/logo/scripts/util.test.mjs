// node --test skills/logo/scripts/util.test.mjs
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { esc, dataUri, FAMILY, family, googleFontUrl, cleanSvg } from './util.mjs'

test('esc makes text safe in elements and in either kind of quoted attribute', () => {
  assert.equal(esc(`<a href="x" title='y'>&</a>`), '&lt;a href=&quot;x&quot; title=&#39;y&#39;&gt;&amp;&lt;/a&gt;')
  assert.equal(esc(null), '')
  assert.equal(esc(3), '3')
})

test('dataUri holds the SVG as base64', () => {
  const svg = '<svg xmlns="http://www.w3.org/2000/svg"/>'
  const uri = dataUri(svg)
  assert.ok(uri.startsWith('data:image/svg+xml;base64,'))
  assert.equal(Buffer.from(uri.split(',')[1], 'base64').toString(), svg)
})

test('FAMILY takes Google Fonts names and nothing that could leave a CSS string', () => {
  for (const ok of ['Inter', 'Space Grotesk', 'IBM Plex Sans', 'M PLUS 1p', 'Noto Sans JP']) assert.ok(FAMILY.test(ok), ok)
  for (const bad of ["Inter'", 'Inter;', 'a}b', 'x</style>', ' Inter', '', 'url(x)', 'Inter\\']) assert.ok(!FAMILY.test(bad), bad)
})

test('family quotes a clean name and drops anything else', () => {
  assert.equal(family('Space Grotesk'), "'Space Grotesk', system-ui, sans-serif")
  assert.equal(family('Inter', 'sans-serif'), "'Inter', sans-serif")
  assert.equal(family("Bad'}</style><x>"), "'Badstylex', system-ui, sans-serif")
  assert.equal(family(undefined), 'system-ui, sans-serif')
  assert.equal(family("'';"), 'system-ui, sans-serif')
})

test('googleFontUrl asks for one family, weight and style', () => {
  assert.equal(googleFontUrl('Space Grotesk', 700), 'https://fonts.googleapis.com/css2?family=Space+Grotesk:ital,wght@0,700')
  assert.equal(googleFontUrl('Inter', 400, { italic: true }), 'https://fonts.googleapis.com/css2?family=Inter:ital,wght@1,400')
})

test('cleanSvg keeps drawing and inside links, and drops what can run or reach out', () => {
  const kept = '<svg><defs><linearGradient id="g"/></defs><use href="#a"/><path fill="url(#g)" d="M0 0h1"/><image href="data:image/png;base64,AA"/></svg>'
  assert.deepEqual(cleanSvg(kept), { svg: kept, removed: [] })
  const { svg, removed } = cleanSvg(
    '<svg onload="x()"><script>x()</script><script src="a.js"/><foreignObject><p>x</p></foreignObject>' +
      '<image href="https://example.com/a.png"/><use xlink:href=\'file:///a.svg\'/><a href="javascript:x()"><path/></a></svg>'
  )
  assert.equal(svg, '<svg><image/><use/><a><path/></a></svg>')
  assert.deepEqual(removed.sort(), ['<foreignObject>', '<script>', 'event handlers', 'outside links'])
})
