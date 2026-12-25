// node --test skills/logo/scripts/icons.test.mjs
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ico, tileSvg } from './icons.mjs'

const fakePng = (n) => Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47]), Buffer.alloc(n, n)])

test('a .ico holds each PNG at its size, and reads back', () => {
  const parts = [[16, fakePng(10)], [32, fakePng(20)], [48, fakePng(30)], [256, fakePng(5)]]
  const buf = ico(parts)
  assert.equal(buf.readUInt16LE(0), 0)
  assert.equal(buf.readUInt16LE(2), 1)
  assert.equal(buf.readUInt16LE(4), parts.length)
  parts.forEach(([size, data], i) => {
    const e = 6 + 16 * i
    assert.equal(buf.readUInt8(e), size >= 256 ? 0 : size)
    assert.equal(buf.readUInt8(e + 1), size >= 256 ? 0 : size)
    const len = buf.readUInt32LE(e + 8), at = buf.readUInt32LE(e + 12)
    assert.equal(len, data.length)
    assert.deepEqual(buf.subarray(at, at + len), data)
  })
  assert.equal(buf.length, 6 + 16 * parts.length + parts.reduce((s, [, d]) => s + d.length, 0))
})

test('tileSvg centres the art on a rounded square', () => {
  const out = tileSvg('<?xml version="1.0"?><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 50"><path d="M0 0h100v50z"/></svg>', '#12324a', 0.5, 0.25)
  assert.ok(!out.includes('<?xml'))
  assert.match(out, /viewBox="0 0 200 200"/)
  assert.match(out, /<rect width="200" height="200" rx="50" fill="#12324a"\/>/)
  assert.match(out, /<svg x="50" y="75" width="100" height="50"/)
})
