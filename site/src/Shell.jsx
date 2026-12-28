import { AlsoBy, CommandPanel, PageLinks, ThemeToggle, useDismissableDetails, useSupportButton, useTheme } from 'site-kit'
import PAGES from './pages.json'
import starData from './stars.json'
import { DOCS, KOFI, REPO, SHEET_TITLES, VERSION, pathOf } from './data.js'

// The locked mark (logowright-brand/kit/mark.svg): a compass top whose arms
// make a W, with the gold north star below the hinge.
const COMPASS =
  'M54.67,51.02l41.86,72.86l19.56,-37.75c-3.14,-3.08 -5.09,-7.38 -5.09,-12.13c0,-7.65 5.05,-14.12 12,-16.25v-31.75h10v31.75c6.95,2.13 12,8.6 12,16.25c0,4.75 -1.95,9.04 -5.09,12.13l19.56,37.75l41.86,-72.86l17.34,9.96l-53.06,92.37c-2.61,-0.66 -5.08,-1.45 -7.42,-2.38c-0.93,-0.4 -1.84,-0.83 -2.73,-1.28l-4.31,-2.48c-0.75,-0.48 -1.47,-0.99 -2.18,-1.51c-0.46,-0.37 -0.92,-0.75 -1.37,-1.14l5.96,-10.37l-22.52,-43.46c-0.98,0.18 -2,0.27 -3.03,0.27c-1.04,0 -2.05,-0.09 -3.03,-0.27l-22.52,43.46l5.95,10.36c-0.45,0.39 -0.91,0.78 -1.38,1.15c-0.74,0.55 -1.49,1.07 -2.27,1.57l-4.12,2.36c-0.92,0.47 -1.87,0.91 -2.85,1.33c-2.33,0.93 -4.8,1.72 -7.4,2.37l-53.06,-92.36zM121,74c0,3.87 3.13,7 7,7c3.87,0 7,-3.13 7,-7c0,-1.91 -0.76,-3.64 -2,-4.9v0c-1.27,-1.3 -3.04,-2.1 -5,-2.1c-1.96,0 -3.73,0.8 -5,2.1v0c-1.24,1.26 -2,2.99 -2,4.9z'
const STAR = 'M128 120Q134.4 153.6 168 160Q134.4 166.4 128 200Q121.6 166.4 88 160Q121.6 153.6 128 120Z'

/** The mark's two paths, in its own coordinates (37.33, 26, 181.34 × 174). */
export function MarkPaths() {
  return (
    <>
      <path d={COMPASS} fill="currentColor" />
      <path d={STAR} fill="var(--lw-star)" />
    </>
  )
}

export function Mark({ size = 30 }) {
  return (
    <svg width={size} height={(size * 174) / 181.34} viewBox="37.33 26 181.34 174" aria-hidden="true">
      <MarkPaths />
    </svg>
  )
}

export const Img = ({ src, w, h, alt, className, eager = false }) => (
  <img
    src={src}
    width={w}
    height={h}
    alt={alt}
    className={className}
    loading={eager ? undefined : 'lazy'}
    decoding="async"
  />
)

/** A command or prompt with a Copy button. */
export const Cmd = (props) => (
  <CommandPanel {...props} className={props.code.includes('\n') ? 'lw-cmd lw-cmd-block' : 'lw-cmd'} srClass="lw-sr" />
)

/** The phone and tablet menu. */
function MobileMenu({ current }) {
  const ref = useDismissableDetails()
  return (
    <details ref={ref} className="lw-menu">
      <summary>Menu</summary>
      <nav aria-label="Logowright" className="lw-menu-panel">
        <PageLinks pages={PAGES} current={current} />
        <a className="lw-menu-install" href={`${pathOf('guide')}#install`}>
          Install
        </a>
      </nav>
    </details>
  )
}

function Header({ current, theme, onToggleTheme }) {
  return (
    <header className="lw-header">
      <div className="lw-wrap lw-bar">
        <a className="lw-brand" href={pathOf('home')} aria-label="Logowright, overview">
          <Mark />
          <span>Logowright</span>
        </a>
        <nav aria-label="Logowright" className="lw-nav">
          <PageLinks pages={PAGES} current={current} />
        </nav>
        <a className="lw-install" href={`${pathOf('guide')}#install`}>
          Install
        </a>
        <ThemeToggle theme={theme} onToggle={onToggleTheme} className="lw-theme" />
        <MobileMenu current={current} />
      </div>
    </header>
  )
}

function Footer() {
  return (
    <footer className="lw-footer">
      <div className="lw-wrap lw-footer-grid">
        <div className="lw-footer-about">
          <p className="lw-footer-name">
            <Mark size={24} />
            Logowright {VERSION}
          </p>
          <p>
            Logos drawn as code, and the whole brand kit that follows. A free Claude Code plugin; the code is MIT
            licensed, the name and logo are not.
          </p>
          <p>Every picture on these pages came out of the plugin.</p>
        </div>
        <nav aria-label="Pages" className="lw-footer-col">
          <h2>Sheets</h2>
          <PageLinks pages={PAGES} />
        </nav>
        <nav aria-label="Docs" className="lw-footer-col">
          <h2>Docs</h2>
          <ul>
            {DOCS.map((l) => (
              <li key={l.label}>
                <a href={l.href}>{l.label}</a>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-label="Project" className="lw-footer-col">
          <h2>Project</h2>
          <ul>
            <li>
              <a href={REPO}>Source on GitHub</a>
            </li>
            <li>
              <a href={`${REPO}/issues`}>Report an issue</a>
            </li>
            <li>
              <a href={KOFI}>Tip on Ko-fi</a>
            </li>
            <li>
              <a href="/privacy">Privacy</a>
            </li>
            <li>
              <a href={`${REPO}/blob/main/LICENSE`}>License (MIT)</a>
            </li>
          </ul>
        </nav>
      </div>
      <div className="lw-wrap">
        <p className="lw-footer-base">
          Made by Matt Black: <a href="/">see more of my work</a>. <AlsoBy slug="logowright" />.
        </p>
      </div>
    </footer>
  )
}

/**
 * The drafting sheet every page is drawn on: a ruled frame with grid letters
 * on its edge and a title block (sheet n of 5) in its corner.
 */
function Sheet({ current, children }) {
  const n = PAGES.findIndex((p) => p.key === current) + 1
  return (
    <div className="lw-sheet">
      <div className="lw-marks" aria-hidden="true">
        <i className="lw-m-a">A</i>
        <i className="lw-m-b">B</i>
        <i className="lw-m-c">C</i>
        <i className="lw-m-2">2</i>
      </div>
      {children}
      <dl className="lw-titleblock" aria-label="Sheet details">
        <div className="lw-tb-title">
          <dt className="lw-sr">Sheet title</dt>
          <dd>{SHEET_TITLES[current]}</dd>
        </div>
        <div>
          <dt>Sheet</dt>
          <dd>
            {n || 'None'} of {PAGES.length}
          </dd>
        </div>
        <div>
          <dt>Rev</dt>
          <dd>{VERSION}</dd>
        </div>
        <div>
          <dt>Scale</dt>
          <dd>1 : 1</dd>
        </div>
        <div>
          <dt>Drawn</dt>
          <dd>as code</dd>
        </div>
      </dl>
    </div>
  )
}

/** Every Logowright page: skip link, header, the page on its sheet, footer. */
export function Shell({ current, children }) {
  const [theme, toggleTheme] = useTheme()
  useSupportButton({ kofi: KOFI, stars: starData, className: 'lw-tipjar', footer: '.lw-footer' })
  return (
    <div className="lw">
      <a href="#main" className="lw-skip">
        Skip to the content
      </a>
      <Header current={current} theme={theme} onToggleTheme={toggleTheme} />
      <main id="main" className="lw-wrap">
        <Sheet current={current}>{children}</Sheet>
      </main>
      <Footer />
    </div>
  )
}

/** The kicker and heading that open a page or a section. */
export function Head({ kicker, title, level = 2, id, lead }) {
  const H = `h${level}`
  return (
    <div className="lw-stack">
      <p className="lw-kicker">{kicker}</p>
      <H id={id} className={level === 1 ? 'lw-h1' : undefined}>
        {title}
      </H>
      {lead && <p className="lw-lead">{lead}</p>}
    </div>
  )
}
