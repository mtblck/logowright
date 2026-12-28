import { Cmd, Head, Shell } from './Shell.jsx'
import { GUIDE } from './data.js'

const num = (i) => String(i + 1).padStart(2, '0')

export function Guide() {
  return (
    <Shell current="guide">
      <div className="lw-guide">
        <nav className="lw-toc" aria-label="On this page">
          <ul>
            {GUIDE.map((g, i) => (
              <li key={g.key}>
                <a href={`#${g.key}`}>
                  {num(i)} {g.title}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="lw-doc">
          <Head level={1} kicker="Usage guide" title="From install to a tweak a year later." />
          {GUIDE.map((g, i) => (
            <section key={g.key} id={g.key} aria-labelledby={`${g.key}-title`}>
              <h2 id={`${g.key}-title`}>
                <span aria-hidden="true">{num(i)}</span>
                {g.title}
              </h2>
              {g.body.map(([kind, text]) =>
                kind === 'code' ? <Cmd key={text} code={text} /> : <p key={text}>{text}</p>,
              )}
            </section>
          ))}
        </div>
      </div>
    </Shell>
  )
}
