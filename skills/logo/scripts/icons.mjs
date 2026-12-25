/**
 * The web and app icons in icons/: favicons (.ico, .svg, PNG), the Apple touch icon, PWA
 * icons and site.webmanifest, head.html, and the native app sets from appicons.mjs.
 * Returns every file written, so the caller can list them.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { png, viewBox } from './render.mjs'
import { appIcons } from './appicons.mjs'

export async function webIcons({ b, cfg, out, iconSvg, iconMono, favSrc, tile, scale }) {
  const icon = cfg.icon || {}
  const I = (f) => join(out, f)
  const written = []
  const wrote = (p) => written.push(p)
  mkdirSync(out, { recursive: true })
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
    id: '/',
    start_url: '/',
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
  for (const f of await appIcons({ b, out, iconSvg, monoSvg: iconMono, tile, scale, maskScale: icon.maskableScale ?? 0.5, roundScale: icon.roundScale })) wrote(f)
  return written
}

/** The art centred on a rounded tile, as one SVG (for favicon.svg). */
export function tileSvg(art, bg, k, r) {
  const vb = viewBox(art)
  const s = Math.max(vb.w, vb.h) / k
  const x = (s - vb.w) / 2, y = (s - vb.h) / 2
  const inner = art.replace(/<\?xml[^>]*>/, '').replace(/<svg\b/, `<svg x="${x}" y="${y}" width="${vb.w}" height="${vb.h}"`)
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${s} ${s}"><rect width="${s}" height="${s}" rx="${s * r}" fill="${bg}"/>${inner}</svg>\n`
}
/** A .ico holding PNG images (supported everywhere that matters since Vista). */
export function ico(parts) {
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
