/**
 * The website palette's files: palette.css, palette.tailwind.css, tokens.json, and the
 * preview and page HTML. Each takes the palette palette.mjs builds.
 */
import { oklchCss, toOklch } from './oklch.mjs'
import { esc as escH } from './util.mjs'

const SCALE_NOTE = '1–2 backgrounds · 3–5 component fills (rest, hover, pressed) · 6–8 borders · 9–10 solid fills (rest, hover) · 11 low-contrast text · 12 high-contrast text'

/** palette.css: scales and roles as custom properties, light by default, dark by media query or data-theme. */
export function css(pal, name = 'Brand') {
  const block = (mode) => {
    const lines = []
    for (const [k, steps] of Object.entries(pal.scales[mode])) steps.forEach((hex, i) => lines.push(`  --${k}-${i + 1}: ${oklchCss(hex)};`))
    lines.push('')
    for (const [k, hex] of Object.entries(pal.roles[mode])) lines.push(`  --${k}: ${oklchCss(hex)};`)
    return lines.join('\n')
  }
  return `/* ${name} website palette, made by Logowright from brand.json.
 * Scales: ${SCALE_NOTE}.
 * Use the roles (--bg, --text, --brand, --on-brand, …) in components and the numbered steps only for one-offs.
 * Light is the default; dark follows the system, and data-theme="light" or "dark" on <html> forces either. */
:root {
  color-scheme: light;
${block('light')}
}
@media (prefers-color-scheme: dark) {
  :root:not([data-theme='light']) {
    color-scheme: dark;
${block('dark').replace(/^ {2}/gm, '    ')}
  }
}
:root[data-theme='dark'] {
  color-scheme: dark;
${block('dark')}
}
`
}

/** palette.tailwind.css: a Tailwind v4 theme that points at palette.css (bg-brand, text-muted, border-brand-7, …). */
export function tailwind(pal) {
  const lines = []
  for (const [k, steps] of Object.entries(pal.scales.light)) steps.forEach((_, i) => lines.push(`  --color-${k}-${i + 1}: var(--${k}-${i + 1});`))
  lines.push('')
  for (const k of Object.keys(pal.roles.light)) lines.push(`  --color-${k}: var(--${k});`)
  return `/* Tailwind v4: import after tailwindcss and palette.css, e.g.
 *   @import "tailwindcss";
 *   @import "./palette.css";
 *   @import "./palette.tailwind.css";
 * Utilities follow the page's light or dark scheme: bg-bg, bg-surface, text-text, text-text-muted,
 * bg-brand hover:bg-brand-hover text-on-brand, border-border, bg-danger-subtle text-danger-text, bg-brand-3 … */
@theme inline {
${lines.join('\n')}
}
`
}

/** tokens.json in the W3C Design Tokens format (2025.10): scales and roles per scheme. */
export function tokens(pal) {
  const color = (hex) => {
    const { l, c, h } = toOklch(hex)
    return { $type: 'color', $value: { colorSpace: 'oklch', components: [+l.toFixed(4), +c.toFixed(4), c < 1e-4 ? 0 : +h.toFixed(2)], hex } }
  }
  const t = { $description: `Made by Logowright. Scale steps: ${SCALE_NOTE}.` }
  for (const mode of ['light', 'dark']) {
    t[mode] = { scale: {}, role: {} }
    for (const [k, steps] of Object.entries(pal.scales[mode])) t[mode].scale[k] = Object.fromEntries(steps.map((hex, i) => [i + 1, color(hex)]))
    for (const [k, hex] of Object.entries(pal.roles[mode])) t[mode].role[k] = color(hex)
  }
  return JSON.stringify(t, null, 2) + '\n'
}

const LABELS = { brand: 'Brand', accent: 'Accent', neutral: 'Neutral', success: 'Success', warning: 'Warning', danger: 'Danger', info: 'Info' }

/**
 * The palette drawn as HTML: for each scheme, every scale as 12 chips and a
 * small sample UI painted only with the roles. Returns { css, html } scoped
 * under .pv, so it can sit inside the guidelines or its own page.
 */
export function preview(pal, { display = 'system-ui, sans-serif', body = 'system-ui, sans-serif', name = 'Brand' } = {}) {
  const vars = (mode) => Object.entries(pal.roles[mode]).map(([k, v]) => `--${k}:${v}`).join(';')
  const css = `
.pv{display:grid;grid-template-columns:1fr 1fr;gap:14px;font-family:${body}}
.pv-mode{background:var(--bg);color:var(--text);border-radius:12px;padding:14px;border:1px solid var(--border-subtle)}
.pv-light{${vars('light')}}.pv-dark{${vars('dark')}}
.pv-h{font:600 9px/1 ${body};letter-spacing:.1em;text-transform:uppercase;color:var(--text-muted);margin:0 0 8px}
.pv-scales{display:grid;grid-template-columns:auto repeat(12,1fr);gap:2px 2px;align-items:center;font-size:8px;color:var(--text-muted);margin-bottom:12px}
.pv-scales i{display:block;height:15px;border-radius:3px}.pv-scales b{font-weight:500;padding-right:6px}
.pv-scales .pv-n{text-align:center}
.pv-ui{background:var(--surface-raised);border:1px solid var(--border);border-radius:10px;padding:12px;display:flex;flex-direction:column;gap:8px}
.pv-ui h4{font:700 14px/1.2 ${display};margin:0;color:var(--text)}
.pv-ui p{margin:0;font-size:10px;line-height:1.45;color:var(--text-muted)}.pv-ui a{color:var(--link);text-decoration:underline}
.pv-row{display:flex;gap:6px;flex-wrap:wrap;align-items:center}
.pv-btn{font:600 10px/1 ${body};padding:7px 11px;border-radius:7px;border:1px solid transparent}
.pv-primary{background:var(--brand);color:var(--on-brand)}.pv-accent{background:var(--accent);color:var(--on-accent)}
.pv-secondary{background:var(--surface-raised);color:var(--text);border-color:var(--border-strong)}
.pv-ghost{background:var(--brand-subtle);color:var(--brand-text)}
.pv-input{flex:1;min-width:90px;font-size:10px;padding:6px 8px;border-radius:7px;border:1px solid var(--border-strong);background:var(--bg);color:var(--text-muted)}
.pv-focus{outline:2px solid var(--focus);outline-offset:2px}
.pv-alerts{display:grid;grid-template-columns:1fr 1fr;gap:5px}
.pv-alert{font-size:9.5px;padding:6px 8px;border-radius:7px;border:1px solid}
.pv-panel{background:var(--surface);border-radius:8px;padding:8px;font-size:10px}
`
  const mode = (m) => {
    const chips = Object.entries(pal.scales[m])
      .map(([k, steps]) => `<b>${LABELS[k] || k}</b>${steps.map((h) => `<i style="background:${h}" title="${h}"></i>`).join('')}`)
      .join('')
    const nums = `<span></span>${Array.from({ length: 12 }, (_, i) => `<span class="pv-n">${i + 1}</span>`).join('')}`
    const alert = (k, text) => `<div class="pv-alert" style="background:var(--${k}-subtle);border-color:var(--${k}-border);color:var(--${k}-text)">${text}</div>`
    return `<div class="pv-mode pv-${m}">
<p class="pv-h">${m === 'light' ? 'Light' : 'Dark'}</p>
<div class="pv-scales">${chips}${nums}</div>
<div class="pv-ui">
  <h4>${escH(name)} on the web</h4>
  <p>Body text sits on the page in the text colour; this line is the muted one. <a>Links</a> use the brand.</p>
  <div class="pv-row"><span class="pv-btn pv-primary">Primary</span>${pal.roles[m].accent ? '<span class="pv-btn pv-accent">Accent</span>' : ''}<span class="pv-btn pv-secondary">Secondary</span><span class="pv-btn pv-ghost">Subtle</span></div>
  <div class="pv-row"><span class="pv-input">Email address</span><span class="pv-input pv-focus">Focused field</span></div>
  <div class="pv-panel">A panel on the surface colour, for sidebars and grouped content.</div>
  <div class="pv-alerts">${alert('success', 'Saved.')}${alert('warning', 'Almost full.')}${alert('danger', 'Couldn’t send.')}${alert('info', 'New version.')}</div>
</div>
</div>`
  }
  return { css, html: `<div class="pv">${mode('light')}${mode('dark')}</div>` }
}

/** palette.html: the preview on its own, with every role's value and the contrast report. */
export function page(pal, fonts = {}) {
  const { css: pvCss, html } = preview(pal, fonts)
  const rows = Object.keys(pal.roles.light)
    .map((k) => `<tr><td><code>--${k}</code></td>${['light', 'dark'].map((m) => `<td><i style="background:${pal.roles[m][k]}"></i><code>${pal.roles[m][k]}</code></td>`).join('')}</tr>`)
    .join('')
  const checks = pal.checks
    .map((c) => `<tr class="${c.pass ? '' : 'fail'}"><td>${c.mode}</td><td>${escH(c.label)}</td><td><code>${c.fg}</code> on <code>${c.bg}</code></td><td>${c.ratio}:1 ${c.pass ? '✓' : '✕'} <small>(${c.min})</small></td><td>Lc ${c.lc} ${c.apcaPass ? '✓' : '·'} <small>(${c.lcTarget})</small></td></tr>`)
    .join('')
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escH(fonts.name || 'Brand')} web palette</title>
${fonts.link || ''}<style>
*{box-sizing:border-box}body{margin:0;padding:28px;background:#f4f4f4;color:#1b1b1b;font:13px/1.5 ${fonts.body || 'system-ui, sans-serif'}}
main{max-width:1100px;margin:0 auto;display:flex;flex-direction:column;gap:22px}
h1{font:700 26px/1.2 ${fonts.display || 'system-ui, sans-serif'};margin:0}h2{font-size:15px;margin:0 0 8px}
p{margin:0;max-width:75ch}
table{border-collapse:collapse;width:100%;background:#fff;border-radius:10px;overflow:hidden;font-size:12px}
td{padding:5px 10px;border-bottom:1px solid #eee;vertical-align:middle}td i{display:inline-block;width:14px;height:14px;border-radius:4px;vertical-align:-3px;margin-right:6px;box-shadow:inset 0 0 0 1px rgba(0,0,0,.12)}
tr.fail td{background:#fff0f0}small{color:#666}code{font:11.5px ui-monospace,Menlo,monospace}
.cols{display:grid;grid-template-columns:1fr 1fr;gap:22px}
@media (max-width:800px){.cols,.pv{grid-template-columns:1fr !important}body{padding:16px}}
${pvCss}
.pv-scales i{height:22px}.pv-scales{font-size:10px}.pv-ui h4{font-size:18px}.pv-ui p,.pv-btn,.pv-input,.pv-panel{font-size:12.5px}.pv-alert{font-size:12px}
</style></head><body><main>
<h1>${escH(fonts.name || 'Brand')} web palette</h1>
<p>Made from the brand colours in <code>brand.json</code>. Use <code>palette.css</code> (or <code>palette.tailwind.css</code> on Tailwind v4, or <code>tokens.json</code> for Figma and Style Dictionary). Build components from the roles below, never from the numbered steps directly, and dark mode comes for free.</p>
${html}
<div class="cols">
<div><h2>Roles</h2><table><tr><td></td><td><b>Light</b></td><td><b>Dark</b></td></tr>${rows}</table></div>
<div><h2>Contrast</h2><p style="margin-bottom:8px">WCAG 2.2 AA is the bar (4.5:1 for text, 3:1 for UI edges). APCA Lc is the WCAG 3 draft score: aim for 75 for body text, 60 for other text, 45 for large or bold text, 30 for edges.</p><table>${checks}</table></div>
</div>
</main></body></html>
`
}

/** One-line summary of what failed, for the export log. */
export function report(pal) {
  const fails = pal.checks.filter((c) => !c.pass)
  return fails.length ? `palette: ${fails.map((f) => `${f.mode} ${f.fg} on ${f.bg} ${f.ratio}:1 (needs ${f.min})`).join('; ')}` : ''
}
