import { useEffect } from 'react'
import { Cmd, Head, Img, MarkPaths, Shell } from './Shell.jsx'
import { BRANDS, INSTALL, KIT, pathOf } from './data.js'

/** The single page this replaced linked to its sections; send those links to their new pages. */
const OLD_ANCHORS = {
  '#install': () => `${pathOf('guide')}#install`,
  '#how': () => pathOf('how'),
  '#kit': () => pathOf('kit'),
  '#notes': () => `${pathOf('how')}#notes`,
}

/** The mark with its construction: the axes, the circles it sits in, the W's three points and its width. */
function Construction() {
  return (
    <svg viewBox="0 0 400 400" role="img" aria-label="The Logowright mark with its construction lines">
      <g fill="none" stroke="var(--lw-rule)" strokeWidth="1">
        <path className="lw-con" d="M20 200H380M200 20V380" />
        <circle className="lw-con" cx="200" cy="200" r="150" />
        <circle className="lw-con" cx="200" cy="200" r="104" strokeDasharray="4 4" />
        <path className="lw-con" d="M60 62L200 306L340 62" />
      </g>
      <path d="M58 360H342M58 352V368M342 352V368" fill="none" stroke="var(--lw-gold)" strokeWidth="1" />
      <text x="200" y="384" textAnchor="middle" className="lw-dim" fill="var(--lw-gold)">
        181.34
      </text>
      <text x="372" y="196" textAnchor="end" className="lw-dim lw-dim-small" fill="var(--lw-ink-2)">
        HINGE ⌀ 14
      </text>
      <g transform="translate(58 52) scale(1.565) translate(-37.33 -26)">
        <MarkPaths />
      </g>
    </svg>
  )
}

export function Home() {
  useEffect(() => {
    const to = OLD_ANCHORS[window.location.hash]
    if (to) window.location.replace(to())
  }, [])
  const own = BRANDS[0]
  return (
    <Shell current="home">
      <section className="lw-hero" aria-labelledby="title">
        <div className="lw-stack lw-hero-text">
          <p className="lw-kicker">A Claude Code plugin</p>
          <h1 id="title" className="lw-h1 lw-h1-big">
            Logos drawn to the number.
          </h1>
          <p className="lw-lead">
            Logowright sketches marks in rounds you steer, draws the one you pick as code on a grid, checks it at 16 px,
            then hands over the whole brand kit: icons, guidelines, palette, templates.
          </p>
          <Cmd code={INSTALL} label="Copy the install command" />
          <p className="lw-row">
            <a className="lw-btn" href={pathOf('examples')}>
              See four brands, start to finish
            </a>
            <a className="lw-btn lw-ghost" href={pathOf('how')}>
              How it works
            </a>
          </p>
        </div>
        <div className="lw-draw">
          <Construction />
        </div>
      </section>

      <section className="lw-section lw-stack" aria-labelledby="revs-title">
        <Head
          kicker="Rev 1 → Rev 4 · this logo"
          title="Every logo is a sequence of revisions."
          id="revs-title"
          lead="Logowright drew its own mark over four rounds: nine sketches, a new direction (“wright” as in shipwright), a W made from the compass top, and a hinge fixed small."
        />
        <div className="lw-revs">
          {own.rounds.slice(0, 3).map((r) => (
            <figure key={r.n}>
              <figcaption>
                <span>Rev {r.n}</span>
                <span>{r.title.split(',')[0]}</span>
              </figcaption>
              <Img src={r.src} w={r.w} h={r.h} alt={`Round ${r.n}: ${r.title}`} />
            </figure>
          ))}
          <figure className="lw-revs-final">
            <figcaption>
              <span>Issued</span>
              <span>The mark</span>
            </figcaption>
            <Img src={own.extra[0].src} w={1200} h={630} alt="The finished Logowright link preview: the mark beside the wordmark" />
          </figure>
        </div>
        <a className="lw-btn lw-ghost lw-fit" href={pathOf('examples')}>
          All rounds, four brands
        </a>
      </section>

      <section className="lw-section lw-stack" aria-labelledby="parts-title">
        <Head kicker="Parts list" title="One prompt, the whole kit." id="parts-title" />
        <div className="lw-cols">
          {KIT.slice(0, 6).map((k, i) => (
            <div key={k.key}>
              <span className="lw-num">
                {String(i + 1).padStart(2, '0')} · {k.files}
              </span>
              <h3>{k.title}</h3>
              <p className="lw-small">{k.text}</p>
            </div>
          ))}
        </div>
        <a className="lw-btn lw-ghost lw-fit" href={pathOf('kit')}>
          All nine parts
        </a>
      </section>

    </Shell>
  )
}
