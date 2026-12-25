/**
 * check.html: every logo and icon at real pixel size, on light and dark, in one colour,
 * in a browser tab and under app icon masks. `files` holds paths relative to the kit.
 */
import { viewBox } from './render.mjs'
import { esc } from './util.mjs'

export function checkSheet({ cfg, files, logos: shown, read, dark, ink, accent, icons }) {
  const markKey = files.mark ? 'mark' : null
  const markLight = markKey ? files.mark.svg : null
  const markDark = markKey ? files.mark.dark || files.mark.white || files.mark.svg : null
  const img = (src, w, extra = '') => `<img src="${src}" alt="" style="width:${w}px;height:auto;display:block" ${extra}>`
  const sizes = [16, 24, 32, 48, 64, 128]
  const ramp = (src, bg, fg) =>
    `<div class="ramp" style="background:${bg};color:${fg}">${sizes.map((s) => `<figure>${img(src, s)}<figcaption>${s}</figcaption></figure>`).join('')}</div>`
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="script-src 'none'; object-src 'none'; frame-src 'none'"><title>${esc(cfg.name)}: check sheet</title><style>
body{margin:0;padding:32px;font:13px/1.4 system-ui,sans-serif;background:#f3f2ef;color:#333;width:1216px;box-sizing:border-box}
h2{font-size:13px;text-transform:uppercase;letter-spacing:.08em;color:#595959;margin:28px 0 10px}
.row{display:flex;gap:16px;flex-wrap:wrap;align-items:stretch}
.ramp{display:flex;align-items:flex-end;gap:28px;padding:20px 24px;border-radius:10px}
figure{margin:0;display:flex;flex-direction:column;align-items:center;gap:6px}
figcaption{font-size:11px;opacity:.85}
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
${accent ? `<div class="panel" style="background:${accent}">${img(files.mark.white, 96)}</div>` : ''}
${files.horizontal?.black ? `<div class="panel" style="background:#fff">${img(files.horizontal.black, 240)}</div>` : ''}</div>` : ''}
${icons ? `<h2>Favicon in a browser tab (16 px), light and dark</h2><div class="row">
<div style="background:#dee1e6;padding:8px 8px 0;border-radius:10px 10px 0 0"><div class="tab" style="background:#fff;color:#333"><img src="icons/favicon-32.png" alt="">${esc(cfg.name)}</div></div>
<div style="background:#202124;padding:8px 8px 0;border-radius:10px 10px 0 0"><div class="tab" style="background:#35363a;color:#eee"><img src="icons/favicon-32.png" alt="">${esc(cfg.name)}</div></div>
<div class="ramp" style="background:#fff">${[16, 32, 48].map((s) => `<figure><img src="icons/favicon-${s}.png" alt="" style="width:${s}px"><figcaption>${s}</figcaption></figure>`).join('')}</div></div>
<h2>App icon: iOS home screen, Android circle mask, maskable safe zone</h2><div class="row">
<div class="home"><i></i><img src="icons/app-icon-1024.png" alt=""><i></i><i></i><i></i><i></i><i></i><i></i></div>
<div class="panel" style="background:#e9e9ef"><img class="circ" src="icons/icon-maskable-512.png" alt="" style="width:108px"><img class="circ" src="icons/icon-maskable-512.png" alt="" style="width:48px"><img src="icons/icon-512.png" alt="" style="width:96px"><img src="icons/apple-touch-icon.png" alt="" style="width:60px;border-radius:13.4px"></div>
</div>` : ''}</body></html>`
}
