/** The business card: business-card.pdf (3.75 × 2.25 in with bleed), front.png, back.png and preview.png in templates/business-card/. Called by templates.mjs with its shared context. */
import { readFileSync, writeFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { png } from '../render.mjs'
import { esc, dataUri } from '../util.mjs'

export async function card({ b, cfg, files, ink, paper, fonts, accent, field, disp, body, ff, site, contact, read, lock, svgOf, written, previews, dir, rel, shoot }) {
  const d = dir('business-card')
  const IN = 96, bleed = 0.125, W = 3.5, H = 2, m = 0.25
  const front = svgOf(lock, true)
  const markSvg = files.mark ? read(files.mark.svg) : null
  const lines = [contact.email, contact.phone, site].filter(Boolean)
  const card = (side) => side === 'front'
    ? `<section class="c" style="background:${field}"><img src="${dataUri(front)}" alt="${esc(cfg.name)}" style="width:${(lock === files.mark ? 0.7 : W * 0.5) * IN}px;position:absolute;left:50%;top:50%;transform:translate(-50%,-52%)"></section>`
    : `<section class="c" style="background:${paper}">
<div style="position:absolute;left:${(bleed + m) * IN}px;top:${(bleed + m) * IN}px">
<div style="font:${disp.weight || 700} ${10.5 * IN / 72}px/1.2 ${ff(disp)};color:${ink}">${esc(contact.name)}</div>
<div style="font:400 ${7.5 * IN / 72}px/1.4 ${ff(body)};color:${ink};opacity:.72;margin-top:2px">${esc(contact.role)}</div></div>
<div style="position:absolute;left:${(bleed + m) * IN}px;bottom:${(bleed + m) * IN}px;font:400 ${7.5 * IN / 72}px/1.55 ${ff(body)};color:${ink}">${lines.map(esc).join('<br>')}</div>
${markSvg ? `<img src="${dataUri(markSvg)}" alt="" style="position:absolute;right:${(bleed + m) * IN}px;top:${(bleed + m) * IN}px;height:${0.42 * IN}px">` : ''}
${accent ? `<span style="position:absolute;right:${(bleed + m) * IN}px;bottom:${(bleed + m) * IN}px;width:${0.42 * IN}px;height:${0.04 * IN}px;background:${accent}"></span>` : ''}</section>`
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8">${fonts}<style>
@page{size:${W + 2 * bleed}in ${H + 2 * bleed}in;margin:0}
html,body{margin:0}body{-webkit-print-color-adjust:exact;print-color-adjust:exact}
.c{position:relative;width:${(W + 2 * bleed) * IN}px;height:${(H + 2 * bleed) * IN}px;overflow:hidden;break-after:page}
</style></head><body>${card('front')}${card('back')}</body></html>`
  writeFileSync(join(d, 'business-card.html'), html)
  const page = await b.newPage({ viewport: { width: (W + 2 * bleed) * IN, height: (H + 2 * bleed) * IN * 2 }, deviceScaleFactor: 3 })
  await page.setContent(html, { waitUntil: 'networkidle' })
  await page.evaluate(() => document.fonts.ready)
  const shots = []
  for (const [i, side] of ['front', 'back'].entries()) {
    const f = join(d, `${side}.png`)
    await page.screenshot({ path: f, clip: { x: bleed * IN, y: (i * (H + 2 * bleed) + bleed) * IN, width: W * IN, height: H * IN } })
    written.push(f)
    shots.push(f)
  }
  await page.emulateMedia({ media: 'print' })
  await page.pdf({ path: join(d, 'business-card.pdf'), preferCSSPageSize: true, printBackground: true, tagged: true })
  await page.close()
  rmSync(join(d, 'business-card.html'))
  written.push(join(d, 'business-card.pdf'))
  previews.cardFront = rel(shots[0])
  previews.cardBack = rel(shots[1])
  const b64 = (f) => 'data:image/png;base64,' + readFileSync(f).toString('base64')
  previews.card = rel(await shoot(`<!doctype html><body style="margin:0;background:#e9ebea;display:flex;gap:40px;padding:44px;align-items:center">${shots.map((f) => `<img src="${b64(f)}" style="width:336px;height:192px;border-radius:5px;box-shadow:0 2px 3px rgba(0,0,0,.12),0 10px 24px rgba(0,0,0,.12)">`).join('')}</body>`, join(d, 'preview.png'), 800, 280, 2))
}
