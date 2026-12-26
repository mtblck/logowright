/**
 * The last steps of export.mjs: social images, vector PDF logos for print, the
 * kit's README and one zip of everything.
 *
 *   social/og-image.png  1200 × 630 link preview (Open Graph, X, Slack, iMessage)
 *   social/github-preview.png  1280 × 640 GitHub repo social preview (Settings > Social preview)
 *   social/avatar.png    800 × 800 profile picture (GitHub, X, Ko-fi, Bluesky)
 *   pdf/<logo>.pdf       each logo and its versions as a vector PDF, for print shops
 *   README.md            what each file is for, and that the brand has its own license
 *   <slug>-brand-kit.zip everything above plus svg/, png/, icons/ and the guidelines
 */
import { readFileSync, writeFileSync, readdirSync, statSync, mkdirSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { png, viewBox } from './render.mjs'

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;')
const dataUri = (svgText) => 'data:image/svg+xml;base64,' + Buffer.from(svgText).toString('base64')

/** Link preview and avatar. */
export async function social({ b, cfg, out, files, iconSvg, tile, scale, paper, ink, accent, fonts = '' }) {
  mkdirSync(join(out, 'social'), { recursive: true })
  const written = []
  const hero = files.horizontal || files.wordmark || files.stacked || files.mark
  const disp = cfg.type?.display
  const bg = cfg.social?.background || paper
  const heroSvg = hero ? readFileSync(join(out, hero.svg), 'utf8') : null
  // The same card at each size: 1200 × 630 for Open Graph, 1280 × 640 for a GitHub repo's social preview.
  for (const [file, w, h] of [['og-image.png', 1200, 630], ['github-preview.png', 1280, 640]]) {
    const k = h / 630
    const html = `<!doctype html><html><head><meta charset="utf-8">${fonts}<style>
body{margin:0;width:${w}px;height:${h}px;background:${bg};display:flex;flex-direction:column;align-items:center;justify-content:center;gap:${Math.round(34 * k)}px;position:relative;overflow:hidden}
img{max-width:${Math.round(680 * k)}px;max-height:${Math.round((cfg.tagline ? 190 : 240) * k)}px}
p{margin:0;font:${disp?.weight || 700} ${Math.round(34 * k)}px/1.25 ${disp ? `'${disp.family}',` : ''}system-ui,sans-serif;color:${ink};text-align:center;max-width:${Math.round(900 * k)}px;letter-spacing:-.01em}
${accent ? `body::after{content:'';position:absolute;left:0;right:0;bottom:0;height:${Math.round(14 * k)}px;background:${accent}}` : ''}
</style></head><body>${heroSvg ? `<img src="${dataUri(heroSvg)}" alt="">` : ''}${cfg.tagline ? `<p>${esc(cfg.tagline)}</p>` : ''}</body></html>`
    const page = await b.newPage({ viewport: { width: w, height: h } })
    await page.setContent(html, { waitUntil: 'networkidle' })
    await page.evaluate(() => document.fonts.ready)
    const shot = join(out, 'social', file)
    await page.screenshot({ path: shot })
    await page.close()
    written.push(shot)
  }
  written.push(await png(b, iconSvg, join(out, 'social', 'avatar.png'), { width: 800, height: 800, bg: cfg.social?.avatarBackground || tile, scale }))
  return written
}

/** Each SVG in svg/ as a vector PDF page sized to the art (1 SVG unit = 1 CSS px, at least 4 in wide). */
export async function pdfLogos({ b, out }) {
  mkdirSync(join(out, 'pdf'), { recursive: true })
  const written = []
  for (const f of readdirSync(join(out, 'svg')).filter((n) => n.endsWith('.svg'))) {
    const text = readFileSync(join(out, 'svg', f), 'utf8')
    const vb = viewBox(text)
    const k = Math.max(1, 384 / vb.w)
    const w = Math.round(vb.w * k), h = Math.round(vb.h * k)
    const page = await b.newPage()
    await page.setContent(`<!doctype html><style>@page{size:${w}px ${h}px;margin:0}html,body{margin:0;background:transparent}svg{display:block;width:${w}px;height:${h}px}</style>${text}`)
    const file = join(out, 'pdf', f.replace(/\.svg$/, '.pdf'))
    await page.pdf({ path: file, width: `${w}px`, height: `${h}px`, printBackground: true, pageRanges: '1' })
    await page.close()
    written.push(file)
  }
  return written
}

/** README.md for the kit: one line per file, in the order people need them. */
export function readme({ cfg, out, files }) {
  const has = (p) => {
    try {
      return statSync(join(out, p)).isFile() || statSync(join(out, p)).isDirectory()
    } catch {
      return false
    }
  }
  const logoKeys = Object.keys(files)
  const lines = [
    `# ${cfg.name} brand kit`,
    '',
    cfg.tagline ? `${cfg.tagline}\n` : '',
    has('brand-guidelines.pdf') ? 'Start with `brand-guidelines.pdf`: it shows the logo, how to use it, the typefaces and the colours.' : 'Start with `svg/` and `check.png`: the logo files, and the logo at real sizes on light and dark.',
    '',
    '## Which file to use',
    '',
    '| You need | Use |',
    '| --- | --- |',
    `| The logo on a website or in an app | \`svg/${logoKeys.includes('horizontal') ? 'horizontal' : logoKeys[0]}.svg\` (and \`-dark.svg\` on dark backgrounds) |`,
    '| The logo in a document, slide or email | `png/` at the width you need (transparent background) |',
    '| The logo for a printer, sign shop or merch | `pdf/` (vector), or `svg/` if they accept it |',
    '| Only one ink available (stamps, embroidery, engraving) | `svg/*-black.svg` or `svg/*-white.svg` |',
    has('svg/pattern.svg') ? '| A background pattern (packaging, a site header, merch) | `svg/pattern.svg` (it repeats edge to edge), or `png/pattern-2048.png` |' : null,
    has('icons') ? '| Favicons and app icons for a website | `icons/`: copy the files to the site root and paste `icons/head.html` into the page `<head>` |' : null,
    has('icons/ios') ? '| An iPhone or iPad app icon | `icons/ios/AppIcon.appiconset/`: drag it into the Xcode project\'s Assets (it has the dark and tinted versions); `icons/ios/sizes/` has every size for older projects |' : null,
    has('icons/android') ? '| An Android app icon | `icons/android/res/`: copy it over `app/src/main/res/` (every density, the adaptive and themed layers); the Play Store listing takes `icons/android/play-store-512.png` |' : null,
    has('icons/app-icon-1024.png') ? '| An App Store icon, or any square icon | `icons/app-icon-1024.png` (square, opaque; the store rounds the corners) |' : null,
    has('social') ? '| A link preview (Open Graph) image | `social/og-image.png` (1200 × 630) |' : null,
    has('social') ? '| A GitHub repo\'s social preview | `social/github-preview.png` (1280 × 640): upload it in the repo\'s Settings > General > Social preview |' : null,
    has('social') ? '| A profile picture | `social/avatar.png` (800 × 800) |' : null,
    has('templates/email') ? '| An email signature | `templates/email/`: host `logo.png`, open `signature.html` in a browser, copy it and paste it into the mail settings |' : null,
    has('templates/business-card') ? '| Business cards | `templates/business-card/business-card.pdf` (US 3.5 × 2 in, bleed included, front and back): send it to the printer as is |' : null,
    has('templates/slides') ? '| A presentation | `templates/slides/*.pptx` (PowerPoint, Keynote or Google Slides): add slides from its layouts |' : null,
    has('templates/social') ? '| A social post, story or X header | `templates/social/`: a sample of each, plus a `-blank` version to design on |' : null,
    has('portfolio/cover.webp') ? '| A case-study or portfolio page, or a Ko-fi cover | `portfolio/cover.webp` (2400 × 800, shown 1200 × 400) on wide screens, `portfolio/cover-mobile.webp` (1000 × 800) under 640 px (each also as `.png` and `.svg`), `portfolio/icon.png` (512, square corners), and `portfolio/alt.txt` as both covers\' alt text |' : null,
    !has('portfolio/cover.webp') && has('portfolio/icon.png') ? '| A portfolio or case-study icon | `portfolio/icon.png` (512 × 512, square corners; the site rounds them) |' : null,
    has('web/palette.css') ? '| Colours for a website or app, light and dark | `web/palette.css` (or `web/palette.tailwind.css` on Tailwind v4, `web/tokens.json` for Figma or Style Dictionary); open `web/palette.html` to see every value and its contrast |' : null,
    '',
    '## Contents',
    '',
    ...[
      ['brand-guidelines.pdf', 'printable guidelines, US Letter (also `brand-guidelines.html` and a PNG per page)'],
      ['svg/', 'every logo: main, `-dark`, `-black`, `-white`'],
      ['png/', 'every logo at several widths, transparent'],
      ['pdf/', 'every logo as a vector PDF'],
      ['icons/', '`favicon.ico`, `favicon.svg`, `apple-touch-icon.png`, PWA icons, `site.webmanifest`, `head.html`'],
      ['social/', 'link preview and avatar'],
      ['templates/', [['email', 'email signature'], ['business-card', 'business card'], ['slides', 'slide template'], ['social', 'social posts']].filter(([d]) => has(`templates/${d}`)).map(([, n]) => n).join(', ').replace(/, ([^,]*)$/, ' and $1')],
      ['portfolio/', 'art for a case-study page and Ko-fi: a wide and a phone cover (WebP), a square icon, the alt text and a preview of them on a light and a dark page'],
      ['web/', 'the website palette: 12-step OKLCH scales and light and dark roles as CSS, a Tailwind v4 theme and W3C design tokens, with a preview and contrast report'],
      ['check.png', `the logo at real pixel sizes, on light and dark${has('icons') ? ', in browser tabs and on a home screen' : ''}`],
      ['LICENSE', 'the license for everything here: all rights reserved, and not covered by any code license'],
      ['TRADEMARKS.md', 'what anyone may do with the name and logo without asking, and what not'],
    ]
      .filter(([p]) => has(p))
      .map(([p, d]) => `- \`${p}\`: ${d}`),
    '',
    has('LICENSE') ? `## Using the name and logo\n\nThe ${cfg.name || 'brand'} name, logos and everything in this kit are all rights reserved and are not covered by the license of any code they ship with. \`TRADEMARKS.md\` says what you may do without asking, such as linking to ${cfg.name || 'the brand'} or saying your project works with it. Anything else needs permission.\n` : '',
    cfg.type?.display ? `Typefaces: ${[...new Set([cfg.type.display?.family, cfg.type.text?.family].filter(Boolean))].join(' and ')}, free from fonts.google.com. The wordmark is already outlined, so the logo files don't need the font installed.` : '',
    '',
  ]
  const file = join(out, 'README.md')
  writeFileSync(file, lines.filter((l) => l != null).filter((l, i, a) => l !== '' || a[i - 1] !== '').join('\n'))
  return file
}

/** The comment in a kit's zip that says it lists only what the export made (2.4.0 on). */
const OURS = 'Made by Logowright: every file here was written by the export.'

/** Store-only zip of `files`, paths relative to `out` (no compression: PNGs and PDFs are already compressed). */
export function zip({ out, name, files }) {
  const root = resolve(out)
  const target = join(root, `${name}.zip`)
  const entries = [...new Set(files)].sort().map((f) => join(root, f))
  const parts = [], central = []
  let offset = 0
  const now = new Date()
  const dosTime = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1)
  const dosDate = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate()
  for (const p of entries) {
    const data = readFileSync(p)
    const fname = Buffer.from(`${name}/${relative(root, p).split('\\').join('/')}`)
    const crc = crc32(data)
    const local = Buffer.alloc(30)
    local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(20, 4); local.writeUInt16LE(0x0800, 6); local.writeUInt16LE(0, 8)
    local.writeUInt16LE(dosTime, 10); local.writeUInt16LE(dosDate, 12); local.writeUInt32LE(crc, 14)
    local.writeUInt32LE(data.length, 18); local.writeUInt32LE(data.length, 22); local.writeUInt16LE(fname.length, 26); local.writeUInt16LE(0, 28)
    parts.push(local, fname, data)
    const cen = Buffer.alloc(46)
    cen.writeUInt32LE(0x02014b50, 0); cen.writeUInt16LE(20, 4); cen.writeUInt16LE(20, 6); cen.writeUInt16LE(0x0800, 8); cen.writeUInt16LE(0, 10)
    cen.writeUInt16LE(dosTime, 12); cen.writeUInt16LE(dosDate, 14); cen.writeUInt32LE(crc, 16); cen.writeUInt32LE(data.length, 20); cen.writeUInt32LE(data.length, 24)
    cen.writeUInt16LE(fname.length, 28); cen.writeUInt32LE(offset, 42)
    central.push(cen, fname)
    offset += 30 + fname.length + data.length
  }
  const cdSize = central.reduce((s, x) => s + x.length, 0)
  const end = Buffer.alloc(22)
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(entries.length, 8); end.writeUInt16LE(entries.length, 10)
  end.writeUInt32LE(cdSize, 12); end.writeUInt32LE(offset, 16)
  const comment = Buffer.from(OURS)
  end.writeUInt16LE(comment.length, 20)
  writeFileSync(target, Buffer.concat([...parts, ...central, end, comment]))
  return target
}

/** What a kit's zip holds: { files, ours }, paths without the kit's own folder; null if it isn't a zip that can be read. */
export function readZip(file) {
  const z = readFileSync(file)
  const end = z.lastIndexOf(Buffer.from([0x50, 0x4b, 5, 6]))
  if (end < 0 || end + 22 > z.length) return null
  const files = []
  let at = z.readUInt32LE(end + 16)
  for (let n = z.readUInt16LE(end + 10); n > 0; n--) {
    if (at + 46 > z.length || z.readUInt32LE(at) !== 0x02014b50) return null
    const len = z.readUInt16LE(at + 28)
    const name = z.toString('utf8', at + 46, at + 46 + len)
    if (!name.endsWith('/')) files.push(name.slice(name.indexOf('/') + 1))
    at += 46 + len + z.readUInt16LE(at + 30) + z.readUInt16LE(at + 32)
  }
  return { files, ours: z.toString('utf8', end + 22) === OURS }
}

let table
function crc32(buf) {
  if (!table) table = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0 })
  let c = 0xffffffff
  for (const x of buf) c = table[(c ^ x) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}
