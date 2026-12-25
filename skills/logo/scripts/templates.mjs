/**
 * Brand templates from brand.json, following references/templates.md:
 *
 *   templates/email/         signature.html (paste into a mail client), signature.txt,
 *                            logo.png (host it, then set templates.email.logoUrl), preview.png
 *   templates/business-card/ business-card.pdf (3.75 × 2.25 in with bleed, front and back),
 *                            front.png, back.png, preview.png
 *   templates/slides/        <slug>-slides.pptx (one slide master per layout, real placeholders),
 *                            slides.pdf, slide-N.png
 *   templates/social/        square, portrait, story and x-header posts, each
 *                            with a -blank version (field, logo and bar, no text)
 *
 * Each template is its own module in templates/; this file works out what they share.
 * The slides need pptxgenjs and jszip for the .pptx; deps.mjs installs each once into the cache.
 */
import { readFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { contrast } from './color.mjs'
import { family } from './util.mjs'
import { email } from './templates/email.mjs'
import { card } from './templates/card.mjs'
import { slides } from './templates/slides.mjs'
import { posts } from './templates/posts.mjs'

/**
 * Writes the templates in `want` (email, card, slides, posts; all by default) and
 * returns { written, previews }, where previews holds paths (relative to out) for
 * the brand guidelines' template pages, only for the templates it made.
 */
export async function templates({ b, cfg, out, files, iconSvg, tile, scale, colors, ink, paper, want = new Set(['email', 'card', 'slides', 'posts']), fonts = '' }) {
  const t = cfg.templates || {}
  const byRole = (role) => colors.find((c) => c.role === role)?.hex
  const accent = byRole('accent')
  const field = t.background || ink // ground for title slides, card fronts and posts
  const onField = contrast(paper, field) >= 4.5 ? paper : '#ffffff'
  const link = byRole('link') || (contrast(ink, '#ffffff') >= 4.5 ? ink : '#1a1a1a')
  const disp = cfg.type?.display || cfg.type?.text || { family: 'Arial', weight: 700 }
  const body = cfg.type?.text || cfg.type?.display || { family: 'Arial', weight: 400 }
  const ff = (f) => family(f.family, 'Arial, Helvetica, sans-serif')
  const site = String(cfg.contact?.website || cfg.website || '').replace(/^https?:\/\//, '').replace(/\/$/, '')
  const contact = {
    name: 'Your Name',
    role: 'Role',
    email: `you@${site || 'example.com'}`,
    phone: '',
    ...cfg.contact,
    website: site,
  }
  const read = (p) => readFileSync(join(out, p), 'utf8')
  const lock = files.horizontal || files.wordmark || files.stacked || files.mark
  const stack = files.stacked || lock
  const svgOf = (f, onDark) => (f ? read(onDark ? f.dark || f.white || f.svg : f.svg) : null)
  const written = [], previews = {}
  const dir = (d) => (mkdirSync(join(out, 'templates', d), { recursive: true }), join(out, 'templates', d))
  const rel = (p) => p.slice(out.length + 1)
  const shoot = async (html, file, w, h, scaleFactor = 1) => {
    const page = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: scaleFactor })
    await page.setContent(html, { waitUntil: 'networkidle' })
    await page.evaluate(() => document.fonts.ready)
    await page.screenshot({ path: file })
    await page.close()
    written.push(file)
    return file
  }

  const ctx = { b, cfg, out, files, iconSvg, tile, scale, colors, ink, paper, fonts, t, byRole, accent, field, onField, link, disp, body, ff, site, contact, read, lock, stack, svgOf, written, previews, dir, rel, shoot }
  if (want.has('email')) await email(ctx)
  if (want.has('card')) await card(ctx)
  if (want.has('slides')) await slides(ctx)
  if (want.has('posts')) await posts(ctx)
  return { written, previews }
}
