/** The slide template: <slug>-slides.pptx (a slide master per layout, real placeholders), slides.pdf and slide-N.png in templates/slides/. Called by templates.mjs with its shared context. */
import { writeFileSync, mkdtempSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { png } from '../render.mjs'
import { need } from '../deps.mjs'
import { esc, dataUri, family } from '../util.mjs'
import { slugOf } from '../config.mjs'

const PPTXGEN = 'pptxgenjs@4.0.1'
const JSZIP = 'jszip@3.10.2'
const FIT_LEAST = 0.6 // slide samples shrink to no less than this share of their size (and 18 pt)

export async function slides({ b, cfg, out, files, scale, ink, paper, fonts, accent, field, onField, disp, body, site, read, lock, stack, svgOf, written, previews, dir, rel }) {
  const d = dir('slides')
  const tmp = mkdtempSync(join(tmpdir(), 'brand-kit-'))
  const W = 13.333, H = 7.5, M = 0.75
  const assets = {}
  const asset = async (name, svgText, h) => {
    if (!svgText) return null
    const f = join(tmp, `${name}.png`)
    const vb = svgText.match(/viewBox="([^"]+)"/)[1].split(/[\s,]+/).map(Number)
    await png(b, svgText, f, { width: Math.round((vb[2] / vb[3]) * h * 300) })
    return (assets[name] = { path: f, w: (vb[2] / vb[3]) * h, h, svg: svgText, alt: `${cfg.name} ${name.startsWith('mark') ? 'mark' : 'logo'}` })
  }
  const lockDark = await asset('lockup-dark', svgOf(lock, true), 0.6)
  const stackDark = await asset('stacked-dark', svgOf(stack, true), stack === lock ? 0.9 : 2.1)
  const smallMark = await asset('mark', files.mark ? read(files.mark.svg) : null, 0.4)
  const hex = (c) => c.replace('#', '').toUpperCase()
  const dispBold = (disp.weight || 700) >= 600
  // One spec drives both the .pptx masters and the HTML previews.
  const foot = (color) => [
    { text: cfg.name, x: M, y: H - 0.6, w: 6, h: 0.3, size: 11, color, font: body },
  ]
  const layouts = [
    { name: 'TITLE', bg: field, items: [
      lockDark && { img: lockDark, x: M, y: M },
      accent && { rect: accent, x: M, y: 3.55, w: 0.9, h: 0.09 },
      { ph: 'title', type: 'title', x: M, y: 3.85, w: 10.8, h: 1.6, size: 54, color: onField, font: disp, bold: dispBold },
      { ph: 'sub', type: 'body', x: M, y: 5.85, w: 10.8, h: 0.7, size: 22, color: onField, font: body },
    ], sample: { title: cfg.tagline || 'Presentation title', sub: `${cfg.name} · ${new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}` } },
    { name: 'SECTION', bg: field, items: [
      { ph: 'num', type: 'body', x: M, y: 2.3, w: 4, h: 1.3, size: 72, color: accent || onField, font: disp, bold: dispBold },
      { ph: 'title', type: 'title', x: M, y: 3.7, w: 10.8, h: 1.4, size: 48, color: onField, font: disp, bold: dispBold },
      smallMark && files.mark?.dark && { img: { ...(await asset('mark-dark', read(files.mark.dark), 0.4)) }, x: W - M - 0.4, y: H - M - 0.4 },
    ].filter(Boolean), sample: { num: '01', title: 'Section title' } },
    { name: 'CONTENT', bg: paper, slideNumber: true, items: [
      { ph: 'title', type: 'title', x: M, y: M, w: 10.6, h: 1.0, size: 38, color: ink, font: disp, bold: dispBold },
      { ph: 'body', type: 'body', x: M, y: 2.0, w: 10.6, h: 4.4, size: 24, color: ink, font: body, bullets: true },
      smallMark && { img: smallMark, x: W - M - smallMark.w, y: M + 0.15 },
      ...foot(ink),
    ], sample: { title: 'A slide with a few points', body: [`Titles in ${disp.family}, sentence case`, `Body in ${body.family} at 24 pt, never under 18`, 'Six points at most, two lines each', 'One accent per slide, if any'] } },
    { name: 'TWO_COLUMN', bg: paper, slideNumber: true, items: [
      { ph: 'title', type: 'title', x: M, y: M, w: 10.6, h: 1.0, size: 38, color: ink, font: disp, bold: dispBold },
      { ph: 'left', type: 'body', x: M, y: 2.0, w: 5.6, h: 4.4, size: 22, color: ink, font: body, bullets: true },
      { ph: 'right', type: 'body', x: M + 6.1, y: 2.0, w: 5.6, h: 4.4, size: 22, color: ink, font: body, bullets: true },
      smallMark && { img: smallMark, x: W - M - smallMark.w, y: M + 0.15 },
      ...foot(ink),
    ], sample: { title: 'Two columns', left: ['Before', 'Compare two things side by side'], right: ['After', 'Or a point and its picture'] } },
    { name: 'STATEMENT', bg: paper, slideNumber: true, items: [
      accent && { rect: accent, x: M, y: 2.2, w: 0.09, h: 2.6 },
      { ph: 'title', type: 'title', x: M + 0.45, y: 2.1, w: 10.6, h: 2.8, size: 44, color: ink, font: disp, bold: dispBold },
      { ph: 'by', type: 'body', x: M + 0.45, y: 5.05, w: 10, h: 0.6, size: 18, color: ink, font: body },
      ...foot(ink),
    ], sample: { title: String(cfg.about || 'One big idea per slide, said in a sentence.').split(/(?<=\.)\s/)[0], by: cfg.name } },
    { name: 'CLOSING', bg: field, items: [
      stackDark && { img: stackDark, x: (W - stackDark.w) / 2, y: 2.15 },
      { ph: 'title', type: 'body', x: M, y: 5.35, w: W - 2 * M, h: 0.7, size: 22, color: onField, font: body, align: 'center' },
    ].filter(Boolean), sample: { title: site || 'Thank you' } },
  ].map((l) => ({ ...l, items: l.items.filter(Boolean) }))

  // HTML previews of the same spec → slides.pdf and slide-N.png
  const PX = 144, pt = PX / 72
  const el = (it, l) => {
    const box = `position:absolute;left:${it.x * PX}px;top:${it.y * PX}px`
    if (it.img) return `<img src="${dataUri(it.img.svg)}" alt="${esc(it.img.alt)}" style="${box};width:${it.img.w * PX}px;height:${it.img.h * PX}px">`
    if (it.rect) return `<div style="${box};width:${it.w * PX}px;height:${it.h * PX}px;background:${it.rect}"></div>`
    const v = it.ph ? l.sample[it.ph] : it.text
    if (v == null) return ''
    const fit = it.ph ? ` data-fit="${l.name} ${it.ph} ${it.size}"` : ''
    const style = `${box};width:${it.w * PX}px;height:${it.h * PX}px;font:${it.bold ? disp.weight || 700 : it.font.weight || 400} ${it.size * pt}px/1.12 ${family(it.font.family, 'sans-serif')};color:${it.color};text-align:${it.align || 'left'};${it.type === 'title' ? 'letter-spacing:-.01em;' : ''}margin:0`
    if (!Array.isArray(v)) return `<div${fit} style="${style}">${esc(v)}</div>`
    return `<div${fit} style="${style}">${v.map((x, i) => l.name === 'TWO_COLUMN' && i === 0 ? `<p style="margin:0 0 ${10 * pt}px;font-weight:700">${esc(x)}</p>` : `<p style="margin:0 0 ${10 * pt}px;padding-left:${22 * pt}px;text-indent:-${22 * pt}px;line-height:1.2">•&nbsp;&nbsp;${esc(x)}</p>`).join('')}</div>`
  }
  const slideHtml = layouts.map((l, i) => `<section class="s" style="background:${l.bg}">${l.items.map((it) => el(it, l)).join('')}${l.slideNumber ? `<div style="position:absolute;right:${M * PX}px;top:${(H - 0.6) * PX}px;font:400 ${11 * pt}px ${family(body.family, 'sans-serif')};color:${ink}">${i + 1}</div>` : ''}</section>`).join('')
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8">${fonts}<style>
@page{size:${W}in ${H}in;margin:0}html,body{margin:0}body{-webkit-print-color-adjust:exact;print-color-adjust:exact}
.s{position:relative;width:${W * PX}px;height:${H * PX}px;overflow:hidden;break-after:page}
</style></head><body>${slideHtml}</body></html>`
  const page = await b.newPage({ viewport: { width: Math.round(W * PX), height: H * PX }, deviceScaleFactor: 1 })
  await page.setContent(html, { waitUntil: 'networkidle' })
  await page.evaluate(() => document.fonts.ready)
  // Sample text that overflows its box (a long tagline or quote) runs into
  // whatever sits under it, so shrink it a point at a time, to no less than
  // FIT_LEAST of its size, and past that cut it at a word with an ellipsis.
  // The .pptx gets the same size and words; its placeholders also shrink on
  // overflow in PowerPoint, for text the person types in later.
  const fitted = {}
  for (const f of await page.evaluate(({ pt, least }) => {
    const over = (e) => e.scrollHeight > e.clientHeight + 1 || e.scrollWidth > e.clientWidth + 1
    const out = []
    for (const e of document.querySelectorAll('[data-fit]')) {
      const [layout, ph, base] = e.dataset.fit.split(' ')
      if (!over(e)) continue
      let size = Number(base)
      const floor = Math.max(Math.ceil(size * least), Math.min(size, 18)) // body text never under 18 pt
      const scale = (n) => {
        e.style.fontSize = `${n * pt}px`
        for (const p of e.querySelectorAll('p')) p.style.marginBottom = `${(10 * pt * n) / Number(base)}px`
      }
      while (over(e) && size > floor) scale(--size)
      let text = null
      if (over(e) && !e.querySelector('p')) {
        const words = e.textContent.split(/\s+/)
        while (over(e) && words.length > 1) {
          words.pop()
          e.textContent = `${words.join(' ').replace(/[\s,;:.!?—–-]+$/, '')}…`
        }
        text = e.textContent
      }
      out.push({ layout, ph, size, text })
    }
    return out
  }, { pt, least: FIT_LEAST })) {
    ;(fitted[f.layout] ??= {})[f.ph] = { size: f.size, ...(f.text ? { text: f.text } : {}) }
    console.log(`  slides: ${f.layout.toLowerCase()} ${f.ph} sample set at ${f.size} pt${f.text ? ' and shortened' : ''} to fit its box`)
  }
  previews.slides = []
  for (const [i, s] of (await page.locator('.s').all()).entries()) {
    const f = join(d, `slide-${i + 1}.png`)
    await s.screenshot({ path: f })
    written.push(f)
    previews.slides.push(rel(f))
  }
  await page.emulateMedia({ media: 'print' })
  // Print at 1 px = 1/144 in so the 1920 px slide fills a 13.333 in page.
  await page.pdf({ path: join(d, 'slides.pdf'), preferCSSPageSize: true, printBackground: true, scale: 96 / PX, tagged: true })
  written.push(join(d, 'slides.pdf'))
  await page.close()

  // .pptx
  const PptxGenJS = need(PPTXGEN)
  const pptx = new PptxGenJS()
  pptx.layout = 'LAYOUT_WIDE'
  pptx.title = `${cfg.name} slides`
  pptx.theme = { headFontFace: disp.family, bodyFontFace: body.family }
  for (const l of layouts) {
    const objects = l.items.map((it) =>
      it.img ? { image: { x: it.x, y: it.y, w: it.img.w, h: it.img.h, path: it.img.path, altText: it.img.alt } }
        : it.rect ? { rect: { x: it.x, y: it.y, w: it.w, h: it.h, fill: { color: hex(it.rect) }, line: { type: 'none' } } }
          : it.ph ? { placeholder: { options: { name: it.ph, type: it.type, x: it.x, y: it.y, w: it.w, h: it.h, fontFace: it.font.family, fontSize: it.size, color: hex(it.color), bold: !!it.bold, valign: 'top', align: it.align || 'left', margin: 0, lineSpacingMultiple: 1.05, fit: 'shrink' }, text: '' } }
            : { text: { text: it.text, options: { x: it.x, y: it.y, w: it.w, h: it.h, fontFace: it.font.family, fontSize: it.size, color: hex(it.color), margin: 0 } } })
    pptx.defineSlideMaster({
      title: l.name,
      background: { color: hex(l.bg) },
      objects,
      ...(l.slideNumber ? { slideNumber: { x: W - M - 1, y: H - 0.6, w: 1, h: 0.3, fontFace: body.family, fontSize: 11, color: hex(ink), align: 'right' } } : {}),
    })
    const s = pptx.addSlide({ masterName: l.name })
    for (const it of l.items.filter((i) => i.ph)) {
      const v = fitted[l.name]?.[it.ph]?.text ?? l.sample[it.ph]
      if (v == null) continue
      const size = fitted[l.name]?.[it.ph]?.size
      if (Array.isArray(v)) s.addText(v.map((x, i) => ({ text: x, options: { bullet: it.bullets && !(l.name === 'TWO_COLUMN' && i === 0) ? { indent: 22 } : false, bold: l.name === 'TWO_COLUMN' && i === 0, breakLine: true, paraSpaceAfter: size ? Math.round((10 * size) / it.size) : 10, ...(size ? { fontSize: size } : {}) } })), { placeholder: it.ph })
      // A size goes on the run: pptxgenjs lays the placeholder's own options over the call's.
      else s.addText(size ? [{ text: v, options: { fontSize: size } }] : v, { placeholder: it.ph })
    }
  }
  const pptxFile = join(d, `${slugOf(cfg)}-slides.pptx`)
  // pptxgenjs leaves the layouts' placeholders without autofit, so text typed
  // into a new slide would run past its box: mark them shrink on overflow.
  const JSZip = need(JSZIP)
  const zip = await JSZip.loadAsync(await pptx.write({ outputType: 'nodebuffer' }))
  for (const name of Object.keys(zip.files).filter((n) => /^ppt\/slideLayouts\/slideLayout\d+\.xml$/.test(n))) {
    const xml = await zip.file(name).async('string')
    zip.file(name, xml.replace(/<p:sp>[\s\S]*?<\/p:sp>/g, (sp) => /type="(title|body)"/.test(sp) && !sp.includes('Autofit')
      ? sp.replace(/<a:bodyPr\b([^>]*?)\s*(\/?)>/, (_, attrs, closed) => `<a:bodyPr${attrs}><a:normAutofit/>${closed ? '</a:bodyPr>' : ''}`)
      : sp))
  }
  writeFileSync(pptxFile, await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' }))
  written.push(pptxFile)
  rmSync(tmp, { recursive: true, force: true })
}
