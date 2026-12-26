/**
 * The printable brand guidelines: US Letter pages (8.5 × 11 in) as HTML, a PDF
 * and one PNG per page. Called by export.mjs; reads the same brand.json.
 *
 *   Page 1  cover: title, introduction, the logo and its versions
 *   Page 2  logo rules: construction, clear space and minimum size, one colour, misuse, icons
 *   Page 3  typography and colour
 *   Page 4  website colour: the palette's scales and roles in light and dark, and its contrast (when export made one)
 *   Then    the templates (when export made them)
 *
 * Optional brand.json fields used only here: "about" (a paragraph or two for the
 * introduction), "version" (default "1.0"), "construction" (a sentence on how the
 * mark is built), and per colour "usage" (one sentence on where it goes).
 */
import { writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { coverPage, rulesPage, typePage, templatePages, webPage } from './guide/pages.mjs'
import { rgb, contrast, holdContrast } from './color.mjs'
import { esc, family } from './util.mjs'

export { rgb, contrast, darkest, luminance as lum } from './color.mjs'
function saturation(hex) {
  const [r, g, b] = rgb(hex).map((v) => v / 255)
  const max = Math.max(r, g, b), min = Math.min(r, g, b)
  return max === 0 ? 0 : (max - min) / max
}

export async function guide({ b, cfg, files, out, colors, ink, paper, dark, accent, markVb, constructionVb, previews, pal, icons = true, social = true, fonts = '' }) {
  const type = cfg.type || {}
  const disp = type.display || type.text, body = type.text || type.display
  const ff = (t) => family(t?.family)
  // The highlight: the most saturated colour that still reads on paper (3:1), for titles and rules.
  const highlight = colors.map((c) => c.hex).filter((h) => contrast(h, '#ffffff') >= 3).sort((x, y) => saturation(y) - saturation(x))[0] || ink
  // Small text in the highlight (section titles) and the pill's ground are held to 4.5:1.
  const highlightText = holdContrast(highlight, '#ffffff')
  const pillBg = holdContrast(highlight, '#ffffff')
  const version = cfg.version || '1.0'
  const date = new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
  const hero = files.horizontal || files.wordmark || files.stacked || files.mark
  const mark = files.mark
  const markW = markVb ? markVb.w / markVb.h : 1
  const cs = cfg.clearSpace ?? 0.25
  const logos = Object.entries(cfg.logos || {})

  // Template pages appear only for the templates that were exported: email and card share
  // a page, slides and posts share the next. Page and section numbers follow what's there.
  const tp = previews || {}
  const hasP4 = !!(tp.email || tp.cardFront)
  const hasP5 = !!(tp.slides?.length || tp.social?.length)
  const total = 3 + (pal ? 1 : 0) + (hasP4 ? 1 : 0) + (hasP5 ? 1 : 0)
  const palPage = 4
  const p4Page = 4 + (pal ? 1 : 0)
  const p5Page = p4Page + (hasP4 ? 1 : 0)
  let nextSection = pal ? 6 : 5 // sections 1–4 are pages 1–3; the palette is section 5
  const sn = () => nextSection++
  const section = (n, title) => `<div class="sec"><h2>${title}</h2><span class="rule"></span><span class="pill">${String(n).padStart(2, '0')}</span></div>`
  const head = `<header class="top">${mark ? `<img src="${mark.svg}" alt="" class="tm">` : ''}<b>${esc(cfg.name)}</b><span>Brand guidelines</span><span class="r">Version ${esc(version)} · ${date}</span></header>`
  const foot = (n, total) => `<footer class="foot"><span>${esc(cfg.name)} · Brand guidelines</span><span>${n} / ${total}</span></footer>`
  const tile = (src, bg, label, h = 90, extra = '') => `<figure class="tile" style="background:${bg}${extra}"><img src="${src}" alt="" style="height:${h}px"><figcaption style="color:${contrast(bg, '#ffffff') >= contrast(bg, '#1a1a1a') ? '#ffffff' : '#1a1a1a'}">${label}</figcaption></figure>`

  const ctx = { b, cfg, files, out, colors, ink, paper, dark, accent, markVb, constructionVb, previews, pal, icons, social, fonts, type, disp, body, ff, highlight, highlightText, pillBg, version, date, hero, mark, markW, cs, logos, tp, hasP4, hasP5, total, palPage, p4Page, p5Page, sn, section, head, foot, tile }
  const p1 = coverPage(ctx)
  const p2 = rulesPage(ctx)
  const p3 = typePage(ctx)
  const { p4, p5 } = templatePages(ctx)
  const { pv, pPal } = webPage(ctx)

  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="script-src 'none'; object-src 'none'; frame-src 'none'"><title>${esc(cfg.name)} brand guidelines</title>
${fonts}<style>
@page{size:letter;margin:0}
*{box-sizing:border-box}html,body{margin:0;background:#d9d9d9}
body{font:11px/1.5 ${ff(body)};color:#222;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.page{width:8.5in;height:11in;padding:.55in .6in .5in;background:#fff;position:relative;overflow:hidden;margin:0 auto 24px;display:flex;flex-direction:column;gap:14px;page-break-after:always;break-after:page}
@media print{html,body{background:#fff}.page{margin:0}}
h1,h2,h3{font-family:${ff(disp)};margin:0;color:${ink}}
.top{display:flex;align-items:center;gap:8px;font-size:10px;color:#666;padding-bottom:10px;border-bottom:1px solid #e5e5e5}
.top b{color:${ink};font-family:${ff(disp)};font-size:12px}.top .tm{height:16px}.top .r{margin-left:auto}
.cover{display:flex;justify-content:space-between;align-items:center;margin-top:18px}
h1{font-size:68px;line-height:.98;font-weight:${disp?.weight || 700};letter-spacing:-.02em}
.bigmark{height:130px}
.intro{display:grid;grid-template-columns:1fr 1.4fr;gap:28px;align-items:start}
.lead{font-family:${ff(disp)};font-weight:${disp?.weight || 700};font-size:17px;line-height:1.3;color:${ink};margin:0}
.about p{margin:0 0 6px;color:#444}
.sec{display:flex;align-items:center;gap:12px;margin-top:10px}
.sec h2{font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:${highlightText}}
.sec .rule{flex:1;height:1.5px;background:${highlight};opacity:.5}
.pill{background:${pillBg};color:#ffffff;border-radius:20px;padding:1px 12px;font-size:10px;font-weight:700}
.hero{border-radius:14px;height:2.75in;display:grid;place-items:center}.hero img{max-height:62%;max-width:78%}
.tiles{display:grid;grid-template-columns:repeat(4,1fr);gap:12px}
.tile{margin:0;border-radius:12px;height:1.95in;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px}
.tile img{max-width:80%}.tile figcaption{font-size:9.5px;letter-spacing:.06em;text-transform:uppercase}
.note{color:#555;margin:0;font-size:10.5px}
h3{font-size:13px;margin:4px 0 8px}
.two{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:28px}
.grid{border-radius:12px;overflow:hidden;height:3in;display:grid;place-items:center;margin-bottom:8px;
  background-color:#fafafa;background-image:linear-gradient(#e9e9e9 1px,transparent 1px),linear-gradient(90deg,#e9e9e9 1px,transparent 1px);background-size:15px 15px}
.csbox{outline:1.5px dashed #d33;outline-offset:0;background:rgba(255,255,255,.6)}.csbox img{display:block}.cons{position:relative}.cons .overlay{position:absolute;max-width:none;opacity:.85}
.mins{display:flex;flex-wrap:wrap;align-items:flex-end;gap:14px 26px;margin-bottom:10px;padding:14px 16px;border-radius:12px;background:#fafafa}.min{margin:0;display:flex;flex-direction:column;gap:8px;font-size:9.5px;color:#555}.min div{display:flex;align-items:flex-end;min-height:20px}.min figcaption{line-height:1.3}
.row{display:flex;gap:10px}.mono{flex:1;min-width:0;height:.95in;margin:0;border-radius:10px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px}.mono img{max-width:78%;max-height:44%}.mono figcaption{font-size:9.5px}
.donts{display:grid;grid-template-columns:repeat(4,1fr);gap:12px}
.dont{margin:0}.dont div{height:1.15in;border-radius:10px;background:#f6f6f6;display:grid;place-items:center;overflow:hidden}.dont img{height:54px}
.dont figcaption{font-size:9.5px;color:#555;margin-top:5px;display:flex;gap:6px;align-items:center}.dont i{font-style:normal;color:#fff;background:#d33;border-radius:50%;width:14px;height:14px;display:grid;place-items:center;font-size:8px}
.icons{display:flex;align-items:flex-end;gap:22px}.icons figure{margin:0;display:flex;flex-direction:column;align-items:center;gap:6px;font-size:9.5px;color:#555}.icons .note{flex:1;align-self:center}
.spec{display:grid;grid-template-columns:2.1in 1fr;gap:20px;align-items:center}
.aa{font-size:118px;line-height:1;letter-spacing:-.03em}
.fam{font-size:15px;font-weight:700;color:${ink};margin:0 0 6px;font-family:${ff(disp)}}.fam span{font:500 10px ${ff(body)};color:#666;letter-spacing:.06em;text-transform:uppercase;margin-left:6px}
.wts{margin:10px 0 0;display:flex;gap:22px;font-size:20px;color:${ink}}.abc{margin:0;font-size:15px;line-height:1.45;color:#333;letter-spacing:.02em}
.sample{border-left:3px solid ${highlight};padding:4px 0 4px 16px}
.bar{display:flex;height:.85in;border-radius:12px;overflow:hidden}
.swatches{display:grid;grid-template-columns:repeat(3,1fr);gap:14px 18px}
.sw{display:flex;gap:10px;font-size:9.5px;line-height:1.45;color:#444}.sw i{flex:none;width:30px;height:30px;border-radius:50%}.sw b{color:#111;font-size:11px}.sw span{color:#666;text-transform:uppercase;letter-spacing:.05em;font-size:8.5px}
.foot{margin-top:auto;display:flex;justify-content:space-between;font-size:9px;color:#666;border-top:1px solid #e5e5e5;padding-top:8px}
code{font:10px ui-monospace,Menlo,monospace}
.shot{width:100%;border-radius:10px}
.cols{display:grid;grid-template-columns:1fr 1fr;gap:22px}
.cards{display:flex;gap:24px;justify-content:center;padding:22px;background:#f2f3f2;border-radius:12px}.cards figure,.slides figure,.posts figure,.banners figure{margin:0;display:flex;flex-direction:column;gap:6px;font-size:9.5px;color:#555}
.cards img{width:3.2in;border-radius:4px;box-shadow:0 1px 2px rgba(0,0,0,.12),0 6px 16px rgba(0,0,0,.1)}
.slides{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}.slides img{width:100%;border-radius:4px;box-shadow:0 0 0 1px #e3e3e3}
.posts{display:flex;gap:12px;align-items:flex-end}.posts img{height:1.55in;border-radius:4px;box-shadow:0 0 0 1px #e3e3e3}
.banners{display:flex;gap:12px}.banners figure{flex:1}.banners img{width:100%;border-radius:4px}
${pv ? pv.css : ''}
.ct{border-collapse:collapse;width:100%;font-size:9.5px;margin-bottom:6px}.ct td{padding:2px 4px;border-bottom:1px solid #eee}.ct td:nth-child(n+3){text-align:right;white-space:nowrap}
</style></head><body>${p1}${p2}${p3}${pPal}${p4}${p5}</body></html>`

  const file = join(out, 'brand-guidelines.html')
  writeFileSync(file, html)
  const page = await b.newPage({ viewport: { width: 816, height: 1056 }, deviceScaleFactor: 1.5 })
  await page.goto(pathToFileURL(resolve(file)).href, { waitUntil: 'networkidle' })
  await page.evaluate(() => document.fonts.ready)
  const written = [file]
  const pages = await page.locator('.page').all()
  for (const [i, el] of pages.entries()) {
    const png = join(out, `brand-guidelines-${i + 1}.png`)
    await el.screenshot({ path: png })
    written.push(png)
  }
  // Pages that overflow get clipped by .page's overflow:hidden; flag them so they get fixed.
  const overflow = await page.$$eval('.page', (els) => els.map((e, i) => (e.scrollHeight > e.clientHeight + 1 ? i + 1 : 0)).filter(Boolean))
  if (overflow.length) console.error(`brand-guidelines: page ${overflow.join(', ')} overflows Letter; shorten "about" or the colour list`)
  await page.emulateMedia({ media: 'print' })
  const pdf = join(out, 'brand-guidelines.pdf')
  await page.pdf({ path: pdf, preferCSSPageSize: true, printBackground: true, tagged: true })
  written.push(pdf)
  await page.close()
  return written
}

