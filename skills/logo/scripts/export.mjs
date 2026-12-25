#!/usr/bin/env node
/**
 * Turns a finished logo into everything that ships, from one brand.json.
 *
 *   node export.mjs path/to/brand.json [--exports icons,palette] [--only icons]
 *
 * Writes into brand.json's "out" folder (default: dist/ next to it):
 *   svg/     every logo, its dark version, and generated one-colour black/white versions
 *   png/     every logo at each width in "pngWidths", transparent
 *   icons/   favicon.ico (16/32/48), favicon.svg, favicon-*.png, apple-touch-icon.png,
 *            icon-192/512.png, icon-maskable-192/512.png, app-icon-1024.png,
 *            site.webmanifest and head.html (the <link> tags to paste),
 *            ios/ (Xcode AppIcon.appiconset and every legacy size) and
 *            android/ (mipmap densities, adaptive and themed layers, Play Store icon)  (appicons.mjs)
 *   check.html + check.png              small-size, dark, one-colour and icon-mask tests
 *   brand-guidelines.html / .pdf / -N.png  printable US Letter brand guidelines (guide.mjs)
 *   social/  og-image.png (1200 × 630 link preview), github-preview.png (1280 × 640) and avatar.png (800 × 800)   (package.mjs)
 *   templates/  email signature, business card, slides (.pptx + PDF) and social posts (templates.mjs)
 *   web/     the website palette: palette.css, palette.tailwind.css, tokens.json, palette.html/.png (palette.mjs)
 *   portfolio/  cover.webp (2400 × 800), cover-mobile.webp (1000 × 800), the same as .png and .svg,
 *            icon.png (512), alt.txt
 *            and preview.png: art for a case-study page and Ko-fi (portfolio.mjs)
 *   pdf/     every logo in svg/ as a vector PDF, for print
 *   README.md                which file to use for what
 *   LICENSE, TRADEMARKS.md   the brand's own license (not the code's) and usage policy (legal.mjs),
 *                            also written at the top of the brand/ folder when missing
 *   <name>-brand-kit.zip     everything above in one download
 * --only icons skips the logos, guidelines, social images, PDFs and zip (for the icons skill).
 *
 * Which of the optional parts are made (icons, guidelines, palette, social, email, card,
 * slides, posts, portfolio) comes from brand.json's "exports" (default "all"), or --exports for one run;
 * see exports.mjs. The logo files, check sheet, README, LICENSE, TRADEMARKS.md and zip are
 * always made.
 *
 * brand.json is checked first (config.mjs) and every problem listed at once. The kit is then
 * made in a temporary folder beside "out" and moved in when it is finished, so a run that
 * fails leaves the last kit as it was. The zip holds what this run made and nothing else, and
 * files an earlier run made that this one didn't (a renamed logo, a part left out) are removed.
 *
 * brand.json (paths relative to it; see references/brand-json.md):
 * {
 *   "name": "Harbor",
 *   "colors": [{ "name": "Deep Water", "hex": "#12324a", "role": "primary" }, …],
 *   "type": { "display": { "family": "Space Grotesk", "weight": 700 }, "text": { "family": "Inter", "weight": 400 } },
 *   "logos": { "mark": { "file": "mark.svg", "dark": "mark-dark.svg", "minWidth": 16 }, "horizontal": { … } },
 *   "icon": { "file": "mark-dark.svg", "background": "#12324a", "favicon": "favicon.svg" },
 *   "clearSpace": 0.25
 * }
 */
import { readFileSync, writeFileSync, mkdirSync, mkdtempSync, readdirSync, renameSync, rmSync, rmdirSync, existsSync } from 'node:fs'
import { join, resolve, dirname, relative, sep } from 'node:path'
import { browser, png, htmlShot, viewBox } from './render.mjs'
import { guide, darkest, rgb } from './guide.mjs'
import { check as checkConfig, holds, slugOf } from './config.mjs'
import { fontCss } from './fonts.mjs'
import { pixels, filledIn } from './pixels.mjs'
import { social, pdfLogos, readme, zip, readZip } from './package.mjs'
import { templates } from './templates.mjs'
import { writeLegal } from './legal.mjs'
import { portfolio } from './portfolio.mjs'
import { appIcons } from './appicons.mjs'
import { oneColour } from './recolour.mjs'
import { chosen, summary, EXPORTS } from './exports.mjs'
import * as web from './palette.mjs'

const args = process.argv.slice(2)
const cfgPath = args.find((a) => a.endsWith('.json'))
if (!cfgPath) {
  console.error('usage: node export.mjs brand.json [--exports icons,palette] [--only icons]')
  process.exit(1)
}
const onlyIcons = args.includes('--only') && args[args.indexOf('--only') + 1] === 'icons'
const base = dirname(resolve(cfgPath))
const stop = (lines) => {
  console.error(lines.length === 1 ? `${cfgPath}: ${lines[0]}` : `${cfgPath} has ${lines.length} problems, and nothing was exported:\n${lines.map((l) => `  - ${l}`).join('\n')}`)
  process.exit(1)
}
let cfg
try {
  cfg = JSON.parse(readFileSync(cfgPath, 'utf8'))
} catch (e) {
  stop([e.code === 'ENOENT' ? 'there is no such file' : `can't be read as JSON (${e.message})`])
}
const askedAt = args.indexOf('--exports')
const asked = onlyIcons ? 'icons' : askedAt >= 0 ? args[askedAt + 1] ?? '' : undefined
const found = checkConfig(cfg, base, { asked })
for (const w of found.warnings) console.warn(`warning: ${w}`)
if (found.errors.length) stop(found.errors)
const want = chosen(cfg, asked)
const slug = slugOf(cfg)
const dest = resolve(base, cfg.out || 'dist')
const at = (p) => resolve(base, p)
const read = (p) => readFileSync(at(p), 'utf8')
const colors = cfg.colors || []
const byRole = (role) => colors.find((c) => c.role === role)?.hex
const ink = byRole('primary') || byRole('ink') || '#111111'
const paper = byRole('paper') || '#ffffff'
const dark = byRole('dark') || darkest(colors.map((c) => c.hex)) || '#111111'
const logos = Object.entries(cfg.logos || {})
const icon = cfg.icon || {}
const iconFile = icon.file || cfg.logos?.mark?.file
// The typefaces, for the parts that set text. Got now, so a font that can't be had stops the run before it starts.
const setsText = ['guidelines', 'palette', 'email', 'card', 'slides', 'posts'].some((id) => want.has(id)) || (want.has('social') && cfg.tagline)
let fonts = ''
if (setsText && cfg.type) {
  try {
    const r = await fontCss(cfg.type, base)
    for (const w of r.warnings) console.warn(`warning: ${w}`)
    if (r.css) fonts = `<style>${r.css}</style>`
  } catch (e) {
    stop([e.message])
  }
}
const b = await browser()
if (!onlyIcons) console.log(summary(want))
// Everything is written to `out`, a temporary folder beside `dest`, and moved there at the end.
mkdirSync(dirname(dest), { recursive: true })
const out = mkdtempSync(join(dirname(dest), '.logowright-'))
process.on('exit', () => rmSync(out, { recursive: true, force: true }))
for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => process.exit(1))
for (const d of onlyIcons ? [] : ['svg', 'png']) mkdirSync(join(out, d), { recursive: true })
const made = [] // what this run wrote, relative to out
const wrote = (p) => {
  if (holds(out, p)) made.push(relative(out, p))
  const shown = holds(out, p) ? join(dest, relative(out, p)) : p
  const r = relative(process.cwd(), shown)
  console.log(!r || r.startsWith('..') ? shown : r)
}

// ── Logos: SVG copies, one-colour versions, PNGs ────────────────────────────
const files = {} // key → { svg, dark, black, white } as paths relative to out
if (!onlyIcons) {
  const widths = cfg.pngWidths || [256, 512, 1024, 2048]
  for (const [key, l] of logos) {
    const entry = (files[key] = {})
    const variants = [['', l.file], ['-dark', l.dark]]
    // One-colour versions: drawn ones (l.black / l.white) win; otherwise recolour the main file.
    const flat = l.black || l.white ? read(l.black || l.white) : read(l.file)
    if (l.mono !== false) variants.push(['-black', oneColour(flat, '#000000')], ['-white', oneColour(flat, '#ffffff')])
    for (const [suffix, src] of variants) {
      if (!src) continue
      const text = src.startsWith('<') ? src : read(src)
      const svgOut = join(out, 'svg', `${key}${suffix}.svg`)
      writeFileSync(svgOut, text)
      wrote(svgOut)
      entry[suffix.slice(1) || 'svg'] = `svg/${key}${suffix}.svg`
      for (const w of suffix === '' || suffix === '-dark' ? widths : [1024]) {
        wrote(await png(b, text, join(out, 'png', `${key}${suffix}-${w}.png`), { width: w }))
      }
    }
    // The construction drawing (circles or grid lines alone, in the mark's coordinates),
    // laid over the mark on the guidelines' construction panel.
    if (l.construction) {
      const c = join(out, 'svg', `${key}-construction.svg`)
      writeFileSync(c, read(l.construction))
      wrote(c)
      entry.construction = `svg/${key}-construction.svg`
    }
    // A shape painted in the background colour to look like a hole is solid ink in one colour.
    if (l.mono !== false) {
      const [color, black] = [await pixels(b, read(l.file)), await pixels(b, variants.at(-2)[1])]
      const filled = filledIn(color, black, rgb(paper))
      if (filled > 0.02) console.warn(`warning: logos.${key}: ${Math.round(filled * 100)} % of the logo is white or paper-coloured, and is solid ink in the one-colour versions. Cut those shapes out as real holes, or draw a one-colour file and set logos.${key}.black`)
    }
  }
}

// A tile style's repeat (references/tile.md): copied as svg/pattern.svg, with a PNG for documents.
if (!onlyIcons && cfg.pattern?.file) {
  const text = read(cfg.pattern.file)
  const svgOut = join(out, 'svg', 'pattern.svg')
  writeFileSync(svgOut, text)
  wrote(svgOut)
  wrote(await png(b, text, join(out, 'png', 'pattern-2048.png'), { width: 2048 }))
}

// ── Icons ────────────────────────────────────────────────────────────────────
const iconSvg = read(iconFile)
// The one-colour icon (Android's themed layer): icon.black, or the mark's own black file when the icon is the mark.
const iconMono = icon.black ? read(icon.black) : !icon.file && cfg.logos?.mark?.black ? read(cfg.logos.mark.black) : undefined
const tile = icon.background || paper
const scale = icon.scale ?? 0.62
const I = (f) => join(out, 'icons', f)
if (want.has('icons')) {
  mkdirSync(join(out, 'icons'), { recursive: true })
  const favSrc = icon.favicon ? read(icon.favicon) : iconSvg
  const favTile = icon.faviconBackground // optional: favicon drawn on a rounded tile
  const fav = (size, file) =>
    png(b, favSrc, file, favTile ? { width: size, height: size, bg: favTile, scale: icon.faviconScale ?? 0.78, radius: 0.22 } : { width: size, height: size })
  const icoParts = []
  for (const s of [16, 32, 48]) {
    wrote(await fav(s, I(`favicon-${s}.png`)))
    icoParts.push([s, readFileSync(I(`favicon-${s}.png`))])
  }
  writeFileSync(I('favicon.ico'), ico(icoParts))
  wrote(I('favicon.ico'))
  writeFileSync(I('favicon.svg'), favTile ? tileSvg(favSrc, favTile, icon.faviconScale ?? 0.78, 0.22) : favSrc)
  wrote(I('favicon.svg'))
  // Apple and app stores want an opaque square; the OS rounds the corners itself.
  wrote(await png(b, iconSvg, I('apple-touch-icon.png'), { width: 180, height: 180, bg: tile, scale }))
  wrote(await png(b, iconSvg, I('app-icon-1024.png'), { width: 1024, height: 1024, bg: tile, scale }))
  // PWA "any" icons: rounded tile. "maskable": full bleed, art inside the 80 % safe circle.
  wrote(await png(b, iconSvg, I('icon-192.png'), { width: 192, height: 192, bg: tile, scale, radius: 0.2 }))
  wrote(await png(b, iconSvg, I('icon-512.png'), { width: 512, height: 512, bg: tile, scale, radius: 0.2 }))
  wrote(await png(b, iconSvg, I('icon-maskable-192.png'), { width: 192, height: 192, bg: tile, scale: icon.maskableScale ?? 0.5 }))
  wrote(await png(b, iconSvg, I('icon-maskable-512.png'), { width: 512, height: 512, bg: tile, scale: icon.maskableScale ?? 0.5 }))
  const manifest = {
    name: cfg.name,
    short_name: cfg.shortName || cfg.name,
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icon-maskable-192.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' },
      { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    theme_color: icon.themeColor || tile,
    background_color: icon.themeColor || tile,
    display: 'standalone',
  }
  writeFileSync(I('site.webmanifest'), JSON.stringify(manifest, null, 2) + '\n')
  wrote(I('site.webmanifest'))
  writeFileSync(
    I('head.html'),
    `<!-- Copy icons/ to the site root (public/), then paste into <head>. -->
<link rel="icon" href="/favicon.ico" sizes="32x32">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">
<meta name="theme-color" content="${icon.themeColor || tile}">
`
  )
  wrote(I('head.html'))
  // Native apps: iOS asset catalog and sizes, Android mipmaps and adaptive layers.
  for (const f of await appIcons({ b, out: join(out, 'icons'), iconSvg, monoSvg: iconMono, tile, scale, maskScale: icon.maskableScale ?? 0.5, roundScale: icon.roundScale })) wrote(f)
}
const hasIcons = want.has('icons')

// ── Check sheet ──────────────────────────────────────────────────────────────
const shown = onlyIcons ? [] : logos
const markKey = files.mark ? 'mark' : null
const markLight = markKey ? files.mark.svg : null
const markDark = markKey ? files.mark.dark || files.mark.white || files.mark.svg : null
const img = (src, w, extra = '') => `<img src="${src}" style="width:${w}px;height:auto;display:block" ${extra}>`
const sizes = [16, 24, 32, 48, 64, 128]
const ramp = (src, bg, fg) =>
  `<div class="ramp" style="background:${bg};color:${fg}">${sizes.map((s) => `<figure>${img(src, s)}<figcaption>${s}</figcaption></figure>`).join('')}</div>`
const check = `<!doctype html><html><head><meta charset="utf-8"><title>${esc(cfg.name)}: check sheet</title><style>
body{margin:0;padding:32px;font:13px/1.4 system-ui,sans-serif;background:#f3f2ef;color:#333;width:1216px;box-sizing:border-box}
h2{font-size:13px;text-transform:uppercase;letter-spacing:.08em;color:#777;margin:28px 0 10px}
.row{display:flex;gap:16px;flex-wrap:wrap;align-items:stretch}
.ramp{display:flex;align-items:flex-end;gap:28px;padding:20px 24px;border-radius:10px}
figure{margin:0;display:flex;flex-direction:column;align-items:center;gap:6px}
figcaption{font-size:11px;opacity:.6}
.panel{padding:28px;border-radius:10px;display:flex;align-items:center;justify-content:center;gap:28px}
.tab{display:flex;align-items:center;gap:8px;padding:8px 14px;border-radius:8px 8px 0 0;width:200px;font-size:12px}
.tab img{width:16px;height:16px}
.home{display:grid;grid-template-columns:repeat(4,60px);gap:18px;padding:24px;border-radius:10px;background:linear-gradient(160deg,#7a8ca8,#3b4660)}
.home i{width:60px;height:60px;border-radius:13.4px;background:rgba(255,255,255,.35)}
.home img{width:60px;height:60px;border-radius:13.4px}
.circ{border-radius:50%;overflow:hidden}
</style></head><body>
<h1 style="font-size:20px;margin:0">${esc(cfg.name)}: check sheet</h1>
<p>Everything at real pixel size. Read it at 100 %: if a detail is gone at 16 or 32, simplify the favicon.</p>
${markKey ? `<h2>Mark size ramp (light, dark)</h2><div class="row">${ramp(markLight, '#ffffff', '#333')}${ramp(markDark, dark, '#ddd')}</div>` : ''}
${shown.filter(([k]) => k !== 'mark').length ? `<h2>Logos on light and dark, at display size and at minimum width</h2>` : ''}
${shown
  .filter(([k]) => k !== 'mark')
  .map(([k, l]) => {
    const f = files[k]
    const vb = viewBox(read(l.file))
    const w = Math.round(Math.min(480, (140 * vb.w) / vb.h))
    return `<div class="row" style="margin-bottom:16px"><div class="panel" style="background:#fff;flex:1">${img(f.svg, w)}${img(f.svg, l.minWidth || 96)}</div><div class="panel" style="background:${dark};flex:1">${img(f.dark || f.white || f.svg, w)}${img(f.dark || f.white || f.svg, l.minWidth || 96)}</div></div>`
  })
  .join('')}
${files.mark?.black ? `<h2>One colour: black, white on ink, white on accent</h2><div class="row">
<div class="panel" style="background:#fff">${img(files.mark.black, 96)}</div>
<div class="panel" style="background:${ink}">${img(files.mark.white, 96)}</div>
${byRole('accent') ? `<div class="panel" style="background:${byRole('accent')}">${img(files.mark.white, 96)}</div>` : ''}
${files.horizontal?.black ? `<div class="panel" style="background:#fff">${img(files.horizontal.black, 240)}</div>` : ''}</div>` : ''}
${hasIcons ? `<h2>Favicon in a browser tab (16 px), light and dark</h2><div class="row">
<div style="background:#dee1e6;padding:8px 8px 0;border-radius:10px 10px 0 0"><div class="tab" style="background:#fff;color:#333"><img src="icons/favicon-32.png">${esc(cfg.name)}</div></div>
<div style="background:#202124;padding:8px 8px 0;border-radius:10px 10px 0 0"><div class="tab" style="background:#35363a;color:#eee"><img src="icons/favicon-32.png">${esc(cfg.name)}</div></div>
<div class="ramp" style="background:#fff">${[16, 32, 48].map((s) => `<figure><img src="icons/favicon-${s}.png" style="width:${s}px"><figcaption>${s}</figcaption></figure>`).join('')}</div></div>
<h2>App icon: iOS home screen, Android circle mask, maskable safe zone</h2><div class="row">
<div class="home"><i></i><img src="icons/app-icon-1024.png"><i></i><i></i><i></i><i></i><i></i><i></i></div>
<div class="panel" style="background:#e9e9ef"><img class="circ" src="icons/icon-maskable-512.png" style="width:108px"><img class="circ" src="icons/icon-maskable-512.png" style="width:48px"><img src="icons/icon-512.png" style="width:96px"><img src="icons/apple-touch-icon.png" style="width:60px;border-radius:13.4px"></div>
</div>` : ''}</body></html>`
writeFileSync(join(out, 'check.html'), check)
wrote(await htmlShot(b, join(out, 'check.html'), join(out, 'check.png'), { width: 1216 }))

// ── The brand's own license and usage policy (also with --only icons) ────────
const legal = writeLegal({ cfg, base, out })
for (const f of legal.written) wrote(f)
for (const w of legal.warnings) console.warn(`warning: ${w}`)

// ── Brand guidelines (US Letter pages: HTML, PDF, PNG per page) ────────────
if (!onlyIcons) {
  // ── Social images and templates first: the guidelines show them ────────────
  const accent = byRole('accent')
  if (want.has('social')) for (const f of await social({ b, cfg, out, files, iconSvg, tile, scale: cfg.social?.avatarScale ?? icon.maskableScale ?? Math.min(scale, 0.6), paper, ink, accent, fonts })) wrote(f)
  let previews = null
  if (['email', 'card', 'slides', 'posts'].some((id) => want.has(id))) {
    const t = await templates({ b, cfg, out, files, iconSvg, tile, scale, colors, ink, paper, want, fonts })
    t.written.forEach(wrote)
    previews = t.previews
  }
  // ── Portfolio art: the covers drawn for the project, its icon and alt text ──
  if (want.has('portfolio')) {
    const r = await portfolio({ b, cfg, base, out, iconSvg, tile, scale, paper, dark })
    r.written.forEach(wrote)
    for (const w of r.warnings) console.warn(`warning: ${w}`)
    if (previews && existsSync(join(out, 'portfolio', 'cover.webp'))) previews.cover = 'portfolio/cover.webp'
  }
  // ── Website palette: OKLCH scales and light/dark roles, checked for contrast ─
  const pal = want.has('palette') ? web.palette(cfg) : null
  if (pal) {
    mkdirSync(join(out, 'web'), { recursive: true })
    const W = (f, text) => (writeFileSync(join(out, 'web', f), text), wrote(join(out, 'web', f)))
    W('palette.css', web.css(pal, cfg.name))
    W('palette.tailwind.css', web.tailwind(pal))
    W('tokens.json', web.tokens(pal))
    const t = cfg.type || {}
    const fam = (x) => (x ? `'${x.family}', system-ui, sans-serif` : undefined)
    W('palette.html', web.page(pal, { name: cfg.name, display: fam(t.display || t.text), body: fam(t.text || t.display), link: fonts }))
    wrote(await htmlShot(b, join(out, 'web', 'palette.html'), join(out, 'web', 'palette.png'), { width: 1160 }))
    const msg = web.report(pal)
    if (msg) console.error(msg)
  }
  const markVb = cfg.logos?.mark ? viewBox(read(cfg.logos.mark.file)) : null
  const constructionVb = cfg.logos?.mark?.construction ? viewBox(read(cfg.logos.mark.construction)) : null
  if (want.has('guidelines')) for (const f of await guide({ b, cfg, files, out, colors, ink, paper, dark, accent, markVb, constructionVb, previews, pal, icons: hasIcons, social: want.has('social'), fonts })) wrote(f)

  // ── Print PDFs, README and the zip ──────────────────────────────────────────
  for (const f of await pdfLogos({ b, out })) wrote(f)
  wrote(readme({ cfg, out, files }))
  wrote(zip({ out, name: `${slug}-brand-kit`, files: made }))
}
await b.close()
if (!onlyIcons) clearEarlier()
for (const f of [...made, 'check.html']) {
  mkdirSync(dirname(join(dest, f)), { recursive: true })
  renameSync(join(out, f), join(dest, f))
}

/**
 * Removes what an earlier export made and this one didn't. The earlier kit's zip is the list of
 * what it made. Zips from before 2.4.0 took in everything in the folder, so of those only the
 * parts now left out go, and anything else that would once have shipped is named instead.
 */
function clearEarlier() {
  const now = new Set(made.map((f) => f.split(sep).join('/')))
  const leftOut = EXPORTS.filter((e) => !want.has(e.id)).flatMap((e) => e.paths)
  const isLeftOut = (f) => leftOut.some((p) => (typeof p === 'string' ? f === p || f.startsWith(`${p}/`) : p.test(f)))
  const old = new Set()
  for (const name of existsSync(dest) ? readdirSync(dest).filter((n) => n.endsWith('-brand-kit.zip')) : []) {
    const kit = readZip(join(dest, name))
    if (!kit) continue
    const stale = [...kit.files, ...(kit.ours ? [name] : [])].filter((f) => !now.has(f) && holds(dest, join(dest, f)) && existsSync(join(dest, f)))
    for (const f of stale) {
      if (kit.ours || isLeftOut(f) || /^brand-guidelines-\d+\.png$/.test(f)) {
        rmSync(join(dest, f), { force: true })
        console.log(`removed ${f} (from an earlier export)`)
        // Its folder too, once nothing is left in it.
        for (let d = dirname(join(dest, f)); d !== dest && !readdirSync(d).length; d = dirname(d)) rmdirSync(d)
      } else old.add(f)
    }
  }
  if (old.size) console.warn(`warning: ${old.size} file${old.size > 1 ? 's' : ''} in ${relative(process.cwd(), dest) || dest} from an earlier export or of your own ${old.size > 1 ? 'are' : 'is'} not part of this kit or its zip; delete ${old.size > 1 ? 'them' : 'it'} if not needed: ${[...old].slice(0, 12).join(', ')}${old.size > 12 ? ', …' : ''}`)
}

// ── helpers ─────────────────────────────────────────────────────────────────
function esc(s) {
  return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;')
}
/** The art centred on a rounded tile, as one SVG (for favicon.svg). */
function tileSvg(art, bg, k, r) {
  const vb = viewBox(art)
  const s = Math.max(vb.w, vb.h) / k
  const x = (s - vb.w) / 2, y = (s - vb.h) / 2
  const inner = art.replace(/<\?xml[^>]*>/, '').replace(/<svg\b/, `<svg x="${x}" y="${y}" width="${vb.w}" height="${vb.h}"`)
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${s} ${s}"><rect width="${s}" height="${s}" rx="${s * r}" fill="${bg}"/>${inner}</svg>\n`
}
/** A .ico holding PNG images (supported everywhere that matters since Vista). */
function ico(parts) {
  const head = Buffer.alloc(6 + 16 * parts.length)
  head.writeUInt16LE(0, 0)
  head.writeUInt16LE(1, 2)
  head.writeUInt16LE(parts.length, 4)
  let offset = head.length
  parts.forEach(([size, data], i) => {
    const e = 6 + 16 * i
    head.writeUInt8(size >= 256 ? 0 : size, e)
    head.writeUInt8(size >= 256 ? 0 : size, e + 1)
    head.writeUInt16LE(1, e + 4)
    head.writeUInt16LE(32, e + 6)
    head.writeUInt32LE(data.length, e + 8)
    head.writeUInt32LE(offset, e + 12)
    offset += data.length
  })
  return Buffer.concat([head, ...parts.map(([, d]) => d)])
}
