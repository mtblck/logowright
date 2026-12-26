/** Social post templates in templates/social/: square, portrait, story and x-header, each with a -blank version. Called by templates.mjs with its shared context. */
import { join } from 'node:path'
import { png } from '../render.mjs'
import { esc, dataUri, family } from '../util.mjs'

export async function posts({ cfg, fonts, t, accent, field, onField, disp, body, site, lock, svgOf, previews, dir, rel, shoot }) {
  const d = dir('social')
  const logo = svgOf(lock, true)
  const headline = t.social?.headline || cfg.tagline || cfg.name
  const kicker = t.social?.kicker || site || ''
  const sizes = [
    { key: 'post-square', w: 1080, h: 1080 },
    { key: 'post-portrait', w: 1080, h: 1350 },
    { key: 'story', w: 1080, h: 1920, top: 250, bottom: 300 },
    { key: 'x-header', w: 1500, h: 500, banner: 'right' },
  ]
  const post = ({ w, h, top = 0, bottom = 0, banner }, blank) => {
    const u = Math.min(w, h) / 1080
    const bar = Math.max(10, Math.round(14 * (w / 1200)))
    const css = `body{margin:0;width:${w}px;height:${h}px;background:${field};position:relative;overflow:hidden;font-family:${family(body.family, 'sans-serif')}}
.bar{position:absolute;left:0;right:0;bottom:0;height:${bar}px;background:${accent || onField}}
h1{margin:0;font:${disp.weight || 700} ${Math.round(96 * u)}px/1.04 ${family(disp.family, 'sans-serif')};letter-spacing:-.02em;color:${onField}}
.k{font:700 ${Math.round(30 * u)}px/1.2 ${family(body.family, 'sans-serif')};letter-spacing:.06em;text-transform:uppercase;color:${accent || onField};margin-bottom:${Math.round(28 * u)}px}`
    if (banner) {
      const hh = h * (banner === 'center' ? 0.34 : 0.3)
      const box = banner === 'center' ? `left:50%;top:50%;transform:translate(-50%,-50%);align-items:center;text-align:center` : `right:${w * 0.08}px;top:50%;transform:translateY(-50%);align-items:flex-end;text-align:right;max-width:${w * 0.55}px`
      return `<!doctype html><html><head>${fonts}<style>${css}
.g{position:absolute;display:flex;flex-direction:column;gap:${h * 0.07}px;${box}}.g img{height:${hh}px}
.g p{margin:0;font:${disp.weight || 700} ${Math.round(h * 0.075)}px/1.2 ${family(disp.family, 'sans-serif')};color:${onField};max-width:${banner === 'center' ? 760 : w * 0.55}px}</style></head>
<body><div class="g"><img src="${dataUri(logo)}">${blank ? '' : `<p>${esc(headline)}</p>`}</div><div class="bar"></div></body></html>`
    }
    const pad = Math.round(84 * u)
    return `<!doctype html><html><head>${fonts}<style>${css}
.logo{position:absolute;left:${pad}px;top:${top + pad}px;height:${Math.round(64 * u)}px}
.t{position:absolute;left:${pad}px;right:${pad}px;bottom:${bottom + pad + bar}px}</style></head>
<body><img class="logo" src="${dataUri(logo)}">${blank ? '' : `<div class="t">${kicker ? `<div class="k">${esc(kicker)}</div>` : ''}<h1>${esc(headline)}</h1></div>`}<div class="bar"></div></body></html>`
  }
  previews.social = []
  for (const s of sizes) {
    previews.social.push(rel(await shoot(post(s, false), join(d, `${s.key}.png`), s.w, s.h)))
    await shoot(post(s, true), join(d, `${s.key}-blank.png`), s.w, s.h)
  }
}
