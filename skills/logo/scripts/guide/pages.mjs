/**
 * The pages of the brand guidelines, each built from the context guide.mjs works out.
 * Section numbers come from ctx.sn(), so guide.mjs calls these in page order.
 */
import { preview } from '../palette.mjs'
import { rgb, contrast, luminance as lum } from '../color.mjs'
import { esc, family } from '../util.mjs'

/** Page 1: the cover, the introduction, the logo and its versions. */
export function coverPage({ cfg, files, ink, paper, dark, highlight, version, hero, mark, total, section, head, foot, tile }) {
  const p1 = `<section class="page">${head}
<div class="cover">
  <h1><span style="color:${ink}">Brand</span><br><span style="color:${highlight}">Guidelines</span></h1>
  ${mark ? `<img src="${mark.svg}" alt="" class="bigmark">` : ''}
</div>
<div class="intro">
  ${cfg.tagline ? `<p class="lead">${esc(cfg.tagline)}</p>` : ''}
  ${cfg.about ? `<div class="about">${String(cfg.about).split(/\n\n+/).map((p) => `<p>${esc(p)}</p>`).join('')}</div>` : ''}
</div>
${section(1, 'Logo')}
<div class="hero" style="background:${paper}">${hero ? `<img src="${hero.svg}" alt="${esc(cfg.name)} logo">` : ''}</div>
<div class="tiles">
  ${mark ? tile(mark.svg, '#ffffff', 'Mark', 84, ';border:1px solid #e3e3e3') : ''}
  ${mark ? tile(mark.dark || mark.white || mark.svg, dark, 'On dark', 84) : ''}
  ${mark?.white ? tile(mark.white, highlight, 'Reversed', 84) : ''}
  ${files.stacked ? tile(files.stacked.svg, '#ffffff', 'Stacked', 96, ';border:1px solid #e3e3e3') : ''}
</div>
<p class="note">Use the full logo wherever there is room, and the mark alone where space is small or square. On dark grounds use the dark version; where only one ink is available, use the one-colour logo in black or white.</p>
${foot(1, total)}</section>`
  return p1
}

/** Page 2: construction, clear space and minimum size, one colour, misuse and icons. */
export function rulesPage({ b, cfg, files, ink, markVb, constructionVb, icons, hero, mark, markW, cs, logos, total, section, head, foot }) {
  const minRows = logos.filter(([, l]) => l.minWidth).map(([k, l]) => {
    const f = files[k]
    return `<figure class="min"><div><img src="${f.svg}" alt="" style="width:${l.minWidth}px"></div><figcaption><b>${k}</b><br>${l.minWidth} px · ${(l.minWidth / 96).toFixed(2)} in</figcaption></figure>`
  }).join('')
  const misuse = hero ? [
    ['Don’t stretch or squash it', 'transform:scaleX(1.45)'],
    ['Don’t rotate it', 'transform:rotate(-14deg)'],
    ['Don’t recolour it', 'filter:hue-rotate(150deg) saturate(1.6)'],
    ['Don’t add effects', 'filter:drop-shadow(4px 6px 3px rgba(0,0,0,.45)) blur(.4px)'],
  ].map(([label, style]) => `<figure class="dont"><div><img src="${(files.mark || hero).svg}" alt="" style="${style}"></div><figcaption><i>✕</i>${label}</figcaption></figure>`).join('') : ''
  // A construction overlay (logos.mark.construction) shares the mark's coordinates,
  // so it is scaled and offset by the same factor as the mark's 150 px height.
  const overlay = mark?.construction && markVb && constructionVb ? (() => {
    const k = 150 / markVb.h
    return `<img src="${mark.construction}" alt="" class="overlay" style="left:${(constructionVb.x - markVb.x) * k}px;top:${(constructionVb.y - markVb.y) * k}px;width:${constructionVb.w * k}px;height:${constructionVb.h * k}px">`
  })() : ''
  const p2 = `<section class="page">${head}
${section(2, 'Logo rules')}
<div class="two">
  <div>
    <h3>Construction</h3>
    <div class="grid">${mark ? `<div class="csbox" style="padding:${cs * 150}px"><div class="cons"><img src="${mark.svg}" alt="" style="height:150px;width:${150 * markW}px">${overlay}</div></div>` : ''}</div>
    <p class="note">${esc(cfg.construction || 'The mark is drawn from simple geometry on a fixed grid; never redraw or trace it, use the master files.')} The dashed line is the clear space: ${Math.round(cs * 100)} % of the mark’s height on every side, kept free of text and other graphics.</p>
  </div>
  <div>
    <h3>Minimum size</h3>
    <div class="mins">${minRows}</div>
    <p class="note">Below its minimum width, step down to the mark; below 32 px use the favicon.</p>
    <h3>One colour</h3>
    <div class="row">
      ${(() => {
        const one = files.horizontal?.black ? files.horizontal : mark?.black ? mark : null
        if (!one) return ''
        const box = (src, bg, label, cap, edge = '') => `<figure class="mono" style="background:${bg}${edge}"><img src="${src}" alt=""><figcaption style="color:${cap}">${label}</figcaption></figure>`
        return box(one.black, '#fff', 'Black', '#1a1a1a', ';border:1px solid #e3e3e3') + box(one.white, ink, 'White', contrast(ink, '#ffffff') >= contrast(ink, '#1a1a1a') ? '#ffffff' : '#1a1a1a')
      })()}
    </div>
  </div>
</div>
<h3>Misuse</h3>
<div class="donts">${misuse}</div>
${icons ? `<h3>App and web icons</h3>
<div class="icons">
  <figure><img src="icons/app-icon-1024.png" alt="" style="width:96px;border-radius:21px"><figcaption>App icon</figcaption></figure>
  <figure><img src="icons/icon-maskable-512.png" alt="" style="width:96px;border-radius:50%"><figcaption>Android (masked)</figcaption></figure>
  <figure><img src="icons/favicon-48.png" alt="" style="width:32px;margin:32px"><figcaption>Favicon</figcaption></figure>
  <p class="note">Files in <code>icons/</code>. Platforms round or mask the corners themselves; supply the square art as it is.</p>
</div>` : ''}
${foot(2, total)}</section>`
  return p2
}

/** Page 3: typography and colour. */
export function typePage({ b, cfg, files, colors, ink, fonts, type, disp, body, ff, highlight, total, section, head, foot }) {
  const spec = (t, role) => t ? `<div class="spec">
  <div class="aa" style="font-family:${ff(t)};font-weight:${t.weight || 400};color:${role.startsWith('Display') ? highlight : ink}">Aa</div>
  <div><p class="fam">${esc(t.family)} <span>${role} · ${t.weight || 400}</span></p>
  <p class="abc" style="font-family:${ff(t)};font-weight:${t.weight || 400}">ABCDEFGHIJKLMNOPQRSTUVWXYZ<br>abcdefghijklmnopqrstuvwxyz<br>0123456789 !@#$%&amp;*()+-/?</p>
  ${weightsLine(t)}</div></div>` : ''
  // When one family does everything, show the weights in use instead of a second specimen.
  function weightsLine(t) {
    if (!(disp && body && disp.family === body.family) || t !== disp) return ''
    const names = { 300: 'Light', 400: 'Regular', 500: 'Medium', 600: 'Semibold', 700: 'Bold', 800: 'Extrabold', 900: 'Black' }
    return `<p class="wts">${[...new Set([body.weight || 400, disp.weight || 700])].sort((x, y) => y - x).map((w) => `<span style="font-family:${ff(t)};font-weight:${w}">${names[w] || w} ${w}</span>`).join('')}</p>`
  }
  const sameFace = disp && body && disp.family === body.family
  const p3 = `<section class="page">${head}
${section(3, 'Typography')}
${spec(disp, sameFace ? 'Display and text' : 'Display')}
${sameFace ? '' : spec(body, 'Text')}
<div class="sample">
  <p style="font:${disp?.weight || 700} 26px/1.15 ${ff(disp)};margin:0 0 8px;color:${ink}">${esc(cfg.tagline || `The ${cfg.name} type pairing, set as a headline`)}</p>
  <p style="font:${body?.weight || 400} 12.5px/1.6 ${ff(body)};margin:0;color:#333;max-width:64ch">Headings are set in ${esc(disp?.family || 'the display face')} at ${disp?.weight || 700} with slightly tight spacing; body copy in ${esc(body?.family || 'the text face')} at ${body?.weight || 400}, 16–18 px on screen and 10–12 pt in print, with a line height around 1.5. Keep lines to 60–75 characters. ${sameFace ? 'It is a free Google Font: load it' : 'Both are free Google Fonts: load them'} from fonts.google.com or self-host the files.</p>
</div>
${section(4, 'Colour')}
<div class="bar">${colors.map((c) => `<span style="flex:${roleWeight(c.role)};background:${c.hex}"></span>`).join('')}</div>
<div class="swatches">${colors.map((c) => `<div class="sw"><i style="background:${c.hex}${lum(c.hex) > 0.85 ? ';box-shadow:inset 0 0 0 1px #ddd' : ''}"></i><div><b>${esc(c.name)}</b>${c.role ? ` <span>${esc(c.role)}</span>` : ''}<br>HEX ${c.hex.toUpperCase()}<br>RGB ${rgb(c.hex).join(' ')}<br>CMYK ${cmyk(c.hex).join(' ')}<br>${contrast(c.hex, '#ffffff').toFixed(1)}:1 on white${c.usage ? `<br><em>${esc(c.usage)}</em>` : ''}</div></div>`).join('')}</div>
<p class="note">The bar shows roughly how much of each colour to use. Text needs 4.5:1 against its background (3:1 for large type and graphics). CMYK values are a starting point for print; ask for a proof.</p>
${foot(3, total)}</section>`
  return p3
}

/** The template pages, for the templates export made: email and card, then slides and posts. */
export function templatePages({ b, cfg, out, paper, dark, accent, previews, social, fonts, disp, body, version, mark, tp, hasP4, hasP5, total, p4Page, p5Page, sn, section, head, foot, tile }) {
  const site = String(cfg.contact?.website || cfg.website || '').replace(/^https?:\/\//, '').replace(/\/$/, '')
  const p4 = hasP4 ? `<section class="page">${head}
${tp.email ? `${section(sn(), 'Email signature')}
<img class="shot" src="${previews.email}" alt="">
<div class="cols">
  <p class="note">Files in <code>templates/email/</code>. Host <code>logo.png</code> (set <code>templates.email.logoUrl</code> and export again), open <code>signature.html</code> in a browser, select all, copy and paste it into the mail client’s signature setting. <code>signature.txt</code> is the plain-text version.</p>
  <p class="note">One table with inline styles, so Gmail and Outlook keep it. The logo is the app-icon art on its own tile so it survives dark mode, and the text falls back to Arial where ${esc(disp?.family || 'the brand face')} isn’t installed. Keep it to name, role, contact and site: no quotes, banners or icon rows.</p>
</div>` : ''}
${tp.cardFront ? `${section(sn(), 'Business card')}
<div class="cards"><figure><img src="${previews.cardFront}" alt=""><figcaption>Front</figcaption></figure><figure><img src="${previews.cardBack}" alt=""><figcaption>Back</figcaption></figure></div>
<div class="cols">
  <p class="note"><b>Size</b> 3.5 × 2 in trim (85 × 55 mm in Europe), with 0.125 in bleed on every side: <code>business-card.pdf</code> is 3.75 × 2.25 in, one page per side, fonts embedded and the logo in vector. Keep text 0.25 in inside the trim.</p>
  <p class="note"><b>Layout</b> The front carries only the logo, on the brand colour; the back carries the person: name in ${esc(disp?.family || 'the display face')} 10.5 pt, role and up to four contact lines at 7.5 pt, never under 6.5 pt. Order a proof: printers convert RGB to CMYK, so check the colour against the values on page 3.</p>
</div>` : ''}
${foot(p4Page, total)}</section>` : ''
  const sizeNames = { 'post-square': 'Square post · 1080 × 1080', 'post-portrait': 'Portrait post · 1080 × 1350', story: 'Story · 1080 × 1920', 'x-header': 'X header · 1500 × 500' }
  const socialFig = (p) => `<figure><img src="${p}" alt=""><figcaption>${sizeNames[p.split('/').pop().replace('.png', '')] || ''}</figcaption></figure>`
  const p5 = hasP5 ? `<section class="page">${head}
${tp.slides?.length ? `${section(sn(), 'Slides')}
<div class="slides">${previews.slides.map((p, i) => `<figure><img src="${p}" alt=""><figcaption>${['Title', 'Section', 'Content', 'Two columns', 'Statement', 'Closing'][i] || ''}</figcaption></figure>`).join('')}</div>
<p class="note">Files in <code>templates/slides/</code>: an editable <code>.pptx</code> (each layout is a slide master with placeholders; opens in PowerPoint, Keynote and Google Slides) and a PDF. 16:9 with 0.75 in margins; titles in ${esc(disp?.family || 'the display face')} 38 pt (54 on the title slide), body 22–24 pt and never under 18; six points at most. Brand colour on title, section and closing slides, paper behind content. The full logo opens and closes the deck; content slides carry only the small mark.</p>` : ''}
${tp.social?.length ? `${section(sn(), 'Social')}
<div class="posts">${tp.social.filter((p) => !/x-header/.test(p)).map(socialFig).join('')}${social ? `<figure><img src="social/og-image.png" alt=""><figcaption>Link preview · 1200 × 630</figcaption></figure>` : ''}</div>
<div class="banners">${tp.social.filter((p) => /x-header/.test(p)).map(socialFig).join('')}${tp.cover ? `<figure><img src="${tp.cover}" alt=""><figcaption>Portfolio and Ko-fi cover · 2400 × 800</figcaption></figure>` : ''}</div>
<p class="note">Files in <code>templates/social/</code>, each with a <code>-blank</code> version (field, logo and bar, no text) for designing posts in Canva or Figma. One headline of eight words or fewer per image, the dark logo small in the top corner, the ${accent ? 'accent' : 'brand'} bar along the bottom. Stories keep text out of the top 250 and bottom 300 px, and the X header’s lower left sits under the profile picture.${tp.cover ? ' The portfolio cover is art with no words, drawn for the project; it is in <code>portfolio/</code> with its phone version, icon and alt text.' : ''}</p>` : ''}
${foot(p5Page, total)}</section>` : ''
  return { p4, p5 }
}

/** The website colour page, when export made the palette, and its preview (whose CSS the page needs). */
export function webPage({ b, cfg, dark, pal, disp, body, ff, total, palPage, section, head, foot }) {
  const pv = pal ? preview(pal, { display: ff(disp), body: ff(body), name: cfg.name }) : null
  const KEY = [['text', 'bg'], ['text-muted', 'bg'], ['on-brand', 'brand'], ['border-strong', 'bg']]
  const keyChecks = pal ? pal.checks.filter((c) => KEY.some(([f, g]) => c.fg === f && c.bg === g)) : []
  const fails = pal ? pal.checks.filter((c) => !c.pass) : []
  const pPal = pal ? `<section class="page">${head}
${section(5, 'Website colour')}
<p class="note">Every colour a website needs, made from the brand colours in OKLCH so steps of equal lightness look equal. Each scale has twelve steps, each with one job: <b>1–2</b> page and panel backgrounds, <b>3–5</b> component fills (rest, hover, pressed), <b>6–8</b> borders, <b>9–10</b> solid fills and their hover, <b>11–12</b> text. The brand colours themselves are kept exactly where they read.</p>
${pv.html}
<div class="cols">
  <div><h3>Build with roles, not steps</h3><p class="note">Components use the named roles (<code>--bg</code>, <code>--surface</code>, <code>--text</code>, <code>--text-muted</code>, <code>--brand</code> with <code>--on-brand</code>, <code>--border</code>, <code>--danger-subtle</code> with <code>--danger-text</code> …). Each role has a light and a dark value, so dark mode follows the system on its own, or <code>data-theme</code> on the page forces either. Files in <code>web/</code>: <code>palette.css</code>, <code>palette.tailwind.css</code> for Tailwind v4, <code>tokens.json</code> (W3C Design Tokens) for Figma and Style Dictionary, and <code>palette.html</code> with every value.</p></div>
  <div><h3>Contrast</h3><table class="ct">${keyChecks.map((c) => `<tr><td>${c.mode}</td><td>${esc(c.label)}</td><td>${c.ratio}:1</td><td>Lc ${Math.round(c.lc)}</td></tr>`).join('')}</table><p class="note">${fails.length ? `${fails.length} pair${fails.length > 1 ? 's' : ''} below WCAG 2.2 AA; see <code>web/palette.html</code>.` : 'Every pair in <code>web/palette.html</code> passes WCAG 2.2 AA'} (4.5:1 for text, 3:1 for edges). Lc is the APCA score from the WCAG 3 draft: 75 for body text, 60 for other text.</p></div>
</div>
${foot(palPage, total)}</section>` : ''
  return { pv, pPal }
}

/** Naive device CMYK, good enough to brief a printer; real print needs a proof. */
function cmyk(hex) {
  const [r, g, b] = rgb(hex).map((v) => v / 255)
  const k = 1 - Math.max(r, g, b)
  if (k >= 1) return [0, 0, 0, 100]
  return [(1 - r - k) / (1 - k), (1 - g - k) / (1 - k), (1 - b - k) / (1 - k), k].map((v) => Math.round(v * 100))
}

/** Rough share of the palette each role gets in the colour bar. */
function roleWeight(role) {
  return { primary: 3, paper: 3, dark: 2, mat: 2, accent: 1.2 }[role] ?? 1
}
