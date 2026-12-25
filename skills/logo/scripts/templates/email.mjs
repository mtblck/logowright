/** The email signature: signature.html, signature.txt, logo.png and preview.png in templates/email/. Called by templates.mjs with its shared context. */
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { png } from '../render.mjs'
import { esc, family } from '../util.mjs'

export async function email({ b, cfg, files, iconSvg, tile, scale, ink, fonts, t, accent, field, link, disp, body, ff, site, contact, written, previews, dir, rel, shoot }) {
  const d = dir('email')
  const k = scale >= 0.95 ? 0 : 0.2 // full-bleed art keeps square corners
  const logoPng = await png(b, iconSvg, join(d, 'logo.png'), { width: 128, height: 128, bg: tile, scale, radius: k })
  written.push(logoPng)
  const src = t.email?.logoUrl || 'logo.png'
  if (!t.email?.logoUrl) console.log('  email: no templates.email.logoUrl yet, so the signature points at logo.png beside it; host logo.png and set logoUrl, or the logo will not show in sent mail')
  const muted = '#5f6661'
  const line = (s, extra = '') => `<tr><td style="font-family:${ff(body)};font-size:13px;line-height:1.45;color:${ink};${extra}">${s}</td></tr>`
  const details = [
    contact.email && `<a href="mailto:${esc(contact.email)}" style="color:${link};text-decoration:none">${esc(contact.email)}</a>`,
    contact.phone && `<a href="tel:${esc(contact.phone.replace(/[^+\d]/g, ''))}" style="color:${ink};text-decoration:none">${esc(contact.phone)}</a>`,
  ].filter(Boolean).join(`<span style="color:${muted}">&nbsp;&nbsp;·&nbsp;&nbsp;</span>`)
  const sig = `<table cellpadding="0" cellspacing="0" border="0" role="presentation" style="border-collapse:collapse">
<tr>
<td style="vertical-align:top;padding:2px 16px 0 0">${site ? `<a href="https://${esc(site)}">` : ''}<img src="${esc(src)}" width="64" height="64" alt="${esc(cfg.name)}" border="0" style="display:block;width:64px;height:64px;border:0">${site ? '</a>' : ''}</td>
<td style="vertical-align:top;padding:0 0 0 16px;border-left:2px solid ${accent || field}">
<table cellpadding="0" cellspacing="0" border="0" role="presentation" style="border-collapse:collapse">
<tr><td style="font-family:${ff(disp)};font-size:15px;line-height:1.35;font-weight:700;color:${ink}">${esc(contact.name)}</td></tr>
${line(`${esc(contact.role)}${contact.role ? ', ' : ''}${esc(cfg.name)}`, `color:${muted}`)}
${details ? line(details, 'padding-top:6px') : ''}
${site ? line(`<a href="https://${esc(site)}" style="color:${link};text-decoration:none;font-weight:700">${esc(site)}</a>`) : ''}
</table>
</td>
</tr>
</table>`
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${esc(cfg.name)} email signature</title></head>
<body style="margin:24px;background:#ffffff">
<!-- Select everything below this line, copy it and paste it into your mail client's signature setting. -->
${sig}
</body></html>`
  writeFileSync(join(d, 'signature.html'), html)
  written.push(join(d, 'signature.html'))
  const txt = [contact.name, [contact.role, cfg.name].filter(Boolean).join(', '), [contact.email, contact.phone].filter(Boolean).join('  ·  '), site].filter(Boolean).join('\n') + '\n'
  writeFileSync(join(d, 'signature.txt'), `-- \n${txt}`)
  written.push(join(d, 'signature.txt'))
  // Preview: the signature under a short message, in a mail window, light and dark.
  const shown = sig.replace(esc(src), 'data:image/png;base64,' + readFileSync(logoPng).toString('base64'))
  // Dark mode as clients do it: text colours lightened, images left alone.
  const lighten = (hex) => '#' + hex.slice(1).match(/../g).map((h) => Math.round(parseInt(h, 16) + (255 - parseInt(h, 16)) * 0.6).toString(16).padStart(2, '0')).join('')
  const darkSig = shown.split(ink).join('#e8eae9').split(muted).join('#a3aaa6').split(link).join(lighten(link))
  const pane = (dark) => `<div class="m${dark ? ' d' : ''}"><div class="bar"><i></i><i></i><i></i><span>${dark ? 'Dark mode' : 'New message'}</span></div><div class="b"><p>Hi Sam,</p><p>Thanks for the call today. The files are attached.</p><p>Best,</p><div class="s">${dark ? darkSig : shown}</div></div></div>`
  previews.email = rel(await shoot(`<!doctype html><html><head>${fonts}<style>
body{margin:0;background:#eceeed;padding:28px;display:flex;gap:28px;font-family:Arial,Helvetica,sans-serif}
.m{width:520px;background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 1px 3px rgba(0,0,0,.12)}
.bar{display:flex;gap:6px;align-items:center;padding:10px 14px;background:#f4f4f4;font-size:12px;color:#777}.bar i{width:10px;height:10px;border-radius:50%;background:#d6d6d6}.bar span{margin-left:8px}
.b{padding:20px 24px 26px;font-size:14px;color:#222}.b p{margin:0 0 12px}.s{margin-top:18px}
.d{background:#1f1f1f}.d .bar{background:#2b2b2b;color:#aaa}.d .b{background:#1f1f1f;color:#e6e6e6}
</style></head><body>${pane(false)}${pane(true)}</body></html>`, join(d, 'preview.png'), 1124, 330, 2))
}
