import { useRef, useState } from 'react'
import { Head, Img, Shell } from './Shell.jsx'
import { Lightbox } from './Lightbox.jsx'
import { HARBOR_FILES, KIT, TREE } from './data.js'

export function Kit() {
  const [open, setOpen] = useState(null)
  // The button that opened the lightbox gets focus back when it closes.
  const opener = useRef(null)
  const show = (i, el) => {
    opener.current = el
    setOpen(i)
  }
  const close = () => {
    const at = open
    setOpen(null)
    ;(document.getElementById(`lw-part-${KIT[at]?.key}`) ?? opener.current)?.focus()
  }
  return (
    <Shell current="kit">
      <Head
        level={1}
        kicker="The kit"
        title="Nine parts, one folder."
        lead="Shown here: the real Harbor kit, the worked example that ships with the plugin. It asks which parts you want before exporting; the logos and the license always ship."
      />
      <ul className="lw-parts" aria-label="The parts of the kit">
        {KIT.map((k, i) => (
          <li key={k.key} className="lw-part">
            <button
              type="button"
              id={`lw-part-${k.key}`}
              className="lw-pic"
              aria-label={`Open ${k.title} larger`}
              onClick={(e) => show(i, e.currentTarget)}
            >
              <Img src={k.thumb ?? k.src} w={k.w} h={k.h} alt="" />
              <span className="lw-pic-zoom" aria-hidden="true">
                Enlarge
              </span>
            </button>
            <div className="lw-part-text">
              <code>{k.files}</code>
              <h2>{k.title}</h2>
              <p className="lw-small">{k.text}</p>
            </div>
          </li>
        ))}
      </ul>
      <section className="lw-section lw-stack" aria-labelledby="tree-title">
        <Head kicker="Folder" title="What lands in brand/" id="tree-title" />
        <pre className="lw-pre" tabIndex={0} aria-label="The files exported">
          {TREE}
        </pre>
      </section>
      <section className="lw-section lw-stack" aria-labelledby="files-title">
        <Head
          kicker="Specimens"
          title="Open Harbor’s real files."
          id="files-title"
          lead="Harbor is the worked example that ships with the plugin. These are its exports, untouched."
        />
        <ul className="lw-files">
          {HARBOR_FILES.map((f) => (
            <li key={f.href}>
              <a href={f.href} download>
                <span>{f.label}</span>
                <span className="lw-files-kind">{f.kind}</span>
              </a>
            </li>
          ))}
        </ul>
      </section>
      <Lightbox items={KIT} index={open} onIndex={setOpen} onClose={close} />
    </Shell>
  )
}
