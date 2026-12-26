// node --test skills/logo/scripts/package.test.mjs
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { inflateRawSync } from 'node:zlib'
import { zip, readZip } from './package.mjs'

/** Every entry of a zip, read from its local headers (stored, so the data follows the name). */
function entries(file) {
  const z = readFileSync(file)
  const out = {}
  for (let at = 0; z.readUInt32LE(at) === 0x04034b50; ) {
    const method = z.readUInt16LE(at + 8), size = z.readUInt32LE(at + 18), len = z.readUInt16LE(at + 26), extra = z.readUInt16LE(at + 28)
    const name = z.toString('utf8', at + 30, at + 30 + len)
    const data = z.subarray(at + 30 + len + extra, at + 30 + len + extra + size)
    out[name] = method === 8 ? inflateRawSync(data) : Buffer.from(data)
    at += 30 + len + extra + size
  }
  return out
}

test('the zip holds each file once, under the kit folder, byte for byte', () => {
  const out = mkdtempSync(join(tmpdir(), 'zip-'))
  try {
    mkdirSync(join(out, 'svg'))
    writeFileSync(join(out, 'README.md'), '# Kit\n')
    writeFileSync(join(out, 'svg', 'mark.svg'), '<svg/>')
    writeFileSync(join(out, 'svg', 'é.svg'), Buffer.from([0, 1, 2, 255]))
    const file = zip({ out, name: 'harbor-brand-kit', files: ['svg/mark.svg', 'README.md', 'svg/mark.svg', 'svg/é.svg'] })
    const read = readZip(file)
    assert.equal(read.ours, true)
    assert.deepEqual(read.files.sort(), ['README.md', 'svg/mark.svg', 'svg/é.svg'])
    const got = entries(file)
    assert.equal(got['harbor-brand-kit/README.md'].toString(), '# Kit\n')
    assert.equal(got['harbor-brand-kit/svg/mark.svg'].toString(), '<svg/>')
    assert.deepEqual([...got['harbor-brand-kit/svg/é.svg']], [0, 1, 2, 255])
  } finally {
    rmSync(out, { recursive: true, force: true })
  }
})

test('readZip says when a zip is not one the export made', () => {
  const out = mkdtempSync(join(tmpdir(), 'zip-'))
  try {
    writeFileSync(join(out, 'not.zip'), 'hello')
    assert.equal(readZip(join(out, 'not.zip')), null)
  } finally {
    rmSync(out, { recursive: true, force: true })
  }
})
