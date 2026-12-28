import { Head, Shell } from './Shell.jsx'
import { DIAL, NOTES, STEPS } from './data.js'

export function How() {
  return (
    <Shell current="how">
      <Head
        level={1}
        kicker="How it works"
        title="Six steps, two of them yours."
        lead="You answer the direction questions and steer the rounds. Everything else is drawn, checked and exported by the skill."
      />
      <ol className="lw-steps">
        {STEPS.map((s) => (
          <li key={s.title}>
            <h2>{s.title}</h2>
            <p className="lw-small">{s.text}</p>
          </li>
        ))}
      </ol>
      <section className="lw-section lw-stack" aria-labelledby="dial-title">
        <Head kicker="The weirdness dial" title="How strange to go, from 1 to 5." id="dial-title" />
        <ol className="lw-dial">
          {DIAL.map(([n, t, d]) => (
            <li key={n}>
              <b aria-hidden="true">{n}</b>
              <h3>
                <span className="lw-sr">{n}, </span>
                {t}
              </h3>
              <p className="lw-small">{d}</p>
            </li>
          ))}
        </ol>
      </section>
      <section id="notes" className="lw-section lw-stack" aria-labelledby="notes-title">
        <Head kicker="Notes" title="Why it works this way" id="notes-title" />
        <div className="lw-cols">
          {NOTES.map((n) => (
            <div key={n.title}>
              <h3>{n.title}</h3>
              <p className="lw-small">{n.text}</p>
            </div>
          ))}
        </div>
      </section>
    </Shell>
  )
}
