// node --test skills/logo/scripts/export.test.mjs   (needs Playwright's Chromium; skipped without it)
import { after, test } from 'node:test'
import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { readZip, zip } from './package.mjs'

const made = []
after(() => made.forEach((d) => rmSync(d, { recursive: true, force: true })))
const svg = (body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${body}</svg>`
const DISC = svg('<circle cx="50" cy="50" r="40" fill="#124"/>')

function brand(cfg = {}, files = {}) {
  const top = mkdtempSync(join(tmpdir(), 'export-'))
  made.push(top)
  const dir = join(top, 'brand')
  mkdirSync(dir)
  for (const [f, s] of Object.entries({ 'mark.svg': DISC, ...files })) writeFileSync(join(dir, f), s)
  const save = (more) => writeFileSync(join(dir, 'brand.json'), JSON.stringify({ name: 'Dot', pngWidths: [64], exports: [], logos: { mark: { file: 'mark.svg' } }, ...cfg, ...more }))
  save()
  return { dir, save, dist: (f = '') => join(dir, 'dist', f) }
}
const run = (r, ...args) =>
  new Promise((done) => execFile(process.execPath, [fileURLToPath(new URL('./export.mjs', import.meta.url)), join(r.dir, 'brand.json'), ...args], (e, stdout, stderr) => done({ code: e?.code ?? 0, out: stdout + stderr })))

const probe = await run(brand())
const opts = { skip: probe.code === 2 && 'no browser here', concurrency: true }

test('zip and readZip agree', () => {
  const r = brand()
  zip({ out: r.dir, name: 'dot-brand-kit', files: ['mark.svg', 'brand.json'] })
  assert.deepEqual(readZip(join(r.dir, 'dot-brand-kit.zip')), { files: ['brand.json', 'mark.svg'], ours: true })
  assert.equal(readZip(join(r.dir, 'mark.svg')), null)
})

test('export', opts, async (t) => {
  await Promise.all([
    t.test('a renamed logo and brand leave nothing behind, and your own files stay', async () => {
      const r = brand({ logos: { mark: { file: 'mark.svg' }, old: { file: 'mark.svg' } } })
      assert.equal((await run(r)).code, 0)
      assert.ok(existsSync(r.dist('pdf/old-black.pdf')))
      writeFileSync(r.dist('svg/mine.svg'), 'mine')
      r.save({ name: 'Spot', logos: { mark: { file: 'mark.svg' }, fresh: { file: 'mark.svg' } } })
      assert.equal((await run(r)).code, 0)
      assert.deepEqual(readdirSync(r.dist('svg')), ['fresh-black.svg', 'fresh-white.svg', 'fresh.svg', 'mark-black.svg', 'mark-white.svg', 'mark.svg', 'mine.svg'])
      assert.deepEqual(readdirSync(r.dist()).filter((f) => f.endsWith('.zip')), ['spot-brand-kit.zip'])
      const { files } = readZip(r.dist('spot-brand-kit.zip'))
      assert.ok(!files.some((f) => /old|mine/.test(f)) && files.includes('pdf/fresh.pdf') && files.includes('LICENSE'))
    }),
    t.test('a run that fails leaves the last kit alone', async () => {
      const r = brand()
      await run(r)
      const before = readFileSync(r.dist('dot-brand-kit.zip'))
      r.save({ colors: [{ hex: 'red' }] })
      const bad = await run(r)
      assert.equal(bad.code, 1)
      assert.match(bad.out, /colors\[0\]\.hex must be a hex colour/)
      assert.doesNotMatch(bad.out, /at .*\.mjs/)
      assert.deepEqual(readFileSync(r.dist('dot-brand-kit.zip')), before)
      assert.deepEqual(readdirSync(r.dir).filter((f) => f.startsWith('.')), [])
    }),
    t.test('a hole painted white is called out, a real one is not', async () => {
      const painted = brand({}, { 'mark.svg': svg('<circle cx="50" cy="50" r="40" fill="#124"/><circle cx="50" cy="50" r="20" fill="#fff"/>') })
      assert.match((await run(painted)).out, /logos\.mark: 2\d % of the logo is white/)
      const cut = brand({}, { 'mark.svg': svg('<path fill="#124" fill-rule="evenodd" d="M10 10h80v80h-80zM30 30h40v40h-40z"/>') })
      assert.doesNotMatch((await run(cut)).out, /% of the logo/)
    }),
    t.test('mono: false exports without one-colour files', async () => {
      const r = brand({ logos: { mark: { file: 'mark.svg', mono: false } }, exports: ['guidelines'] })
      assert.equal((await run(r)).code, 0)
      for (const f of ['check.html', 'brand-guidelines.html']) assert.doesNotMatch(readFileSync(r.dist(f), 'utf8'), /src="undefined"/)
    }),
  ])
})
