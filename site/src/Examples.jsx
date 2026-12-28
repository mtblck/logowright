import { useState, useSyncExternalStore } from 'react'
import { Head, Img, Shell } from './Shell.jsx'
import { BRANDS } from './data.js'
import { BrandPicker } from './BrandPicker.jsx'

/** One brand's run: the brief, each round with the feedback that moved it, then what was issued. */
function BrandPanel({ brand }) {
  return (
    <div className="lw-stack lw-brand-panel">
      <dl className="lw-brief">
        {brand.brief.map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
        <div>
          <dt>Dial</dt>
          <dd>{brand.dial}</dd>
        </div>
      </dl>
      {brand.rounds.length ? (
        <ol className="lw-rev-list" aria-label={`${brand.name}’s rounds`}>
          {brand.rounds.map((r) => (
            <li key={r.n} className="lw-rev">
              <span className="lw-tag">Rev {r.n}</span>
              <figure>
                <h2 className="lw-rev-title">{r.title}</h2>
                <Img src={r.src} w={r.w} h={r.h} alt={`${brand.name} round ${r.n}: ${r.title}`} />
              </figure>
              <p className="lw-redline">
                <b>Redline</b>
                {r.said}
              </p>
            </li>
          ))}
        </ol>
      ) : (
        <p className="lw-small">
          Harbor is the worked example that ships with the plugin, so its rounds live in the repo. Shown: what it issued.
        </p>
      )}
      <figure className="lw-issued">
        <span className="lw-stamp" aria-hidden="true">
          Issued for use
        </span>
        <Img src={brand.final.src} w={brand.final.w} h={brand.final.h} alt={`${brand.name}: ${brand.final.caption}`} />
        <figcaption className="lw-sr">Issued for use: {brand.final.caption}</figcaption>
      </figure>
      <div className="lw-extras">
        {brand.extra.map((e) => (
          <figure key={e.src}>
            <Img src={e.src} w={e.w} h={e.h} alt={`${brand.name}: ${e.caption}`} />
            <figcaption>{e.caption}</figcaption>
          </figure>
        ))}
      </div>
    </div>
  )
}

const noChange = () => () => {}
const readAsked = () => {
  const key = new URLSearchParams(window.location.search).get('brand')
  return BRANDS.some((b) => b.key === key) ? key : null
}

/** Tabs by brand, kept in the address as ?brand= so a run can be linked. */
export function Examples() {
  const [picked, setActive] = useState(null)
  // Before a pick, the address says which brand (?brand=). Read after hydrating,
  // so the prerendered page and the first render agree.
  const asked = useSyncExternalStore(noChange, readAsked, () => null)
  const active = picked ?? asked ?? BRANDS[0].key
  const pick = (key) => {
    setActive(key)
    const url = new URL(window.location.href)
    if (key === BRANDS[0].key) url.searchParams.delete('brand')
    else url.searchParams.set('brand', key)
    window.history.replaceState(null, '', url)
  }
  const onKeyDown = (event) => {
    const at = BRANDS.findIndex((b) => b.key === active)
    const i = { ArrowRight: at + 1, ArrowLeft: at - 1, Home: 0, End: BRANDS.length - 1 }[event.key]
    if (i === undefined) return
    event.preventDefault()
    const next = BRANDS[(i + BRANDS.length) % BRANDS.length].key
    pick(next)
    document.getElementById(`lw-brand-${next}`)?.focus()
  }
  const brand = BRANDS.find((b) => b.key === active)
  return (
    <Shell current="examples">
      <Head
        level={1}
        kicker="Examples"
        title="From first sketch to issued kit."
        lead="Real runs, with the feedback that moved each round. Pick a brand."
      />
      <div className="lw-tabs" role="tablist" aria-label="Brands" onKeyDown={onKeyDown}>
        {BRANDS.map((b) => (
          <button
            key={b.key}
            id={`lw-brand-${b.key}`}
            type="button"
            role="tab"
            aria-selected={b.key === active}
            aria-controls="lw-brand-panel"
            tabIndex={b.key === active ? 0 : -1}
            onClick={() => pick(b.key)}
          >
            {b.name}
          </button>
        ))}
      </div>
      <BrandPicker brands={BRANDS} active={active} onPick={pick} />
      <div id="lw-brand-panel" role="tabpanel" aria-label={brand.name} className="lw-panel">
        <BrandPanel brand={brand} />
      </div>
    </Shell>
  )
}
