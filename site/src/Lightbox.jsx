import { useEffect, useRef } from 'react'
import { Img } from './Shell.jsx'

/**
 * One part of the kit, large, in the browser's own modal <dialog>: focus is
 * kept inside it and Escape closes it. A click on the backdrop closes it too,
 * and the arrows (or the arrow keys) step through the parts.
 */
export function Lightbox({ items, index, onIndex, onClose }) {
  const ref = useRef(null)
  const item = index === null ? null : items[index]

  useEffect(() => {
    const dialog = ref.current
    if (item && !dialog.open) dialog.showModal()
    if (!item && dialog.open) dialog.close()
  }, [item])

  const step = (by) => onIndex((index + by + items.length) % items.length)
  const onKeyDown = (e) => {
    if (e.key === 'ArrowRight') step(1)
    else if (e.key === 'ArrowLeft') step(-1)
  }

  return (
    <dialog
      ref={ref}
      className="lw-lightbox"
      aria-labelledby="lw-lightbox-title"
      onClose={onClose}
      onKeyDown={onKeyDown}
      onClick={(e) => e.target === ref.current && ref.current.close()}
    >
      {item && (
        <div className="lw-lightbox-in">
          <div className="lw-lightbox-head">
            <div>
              <code>{item.files}</code>
              <h2 id="lw-lightbox-title">{item.title}</h2>
            </div>
            <button type="button" className="lw-lightbox-close" onClick={() => ref.current.close()}>
              Close
            </button>
          </div>
          <div className="lw-lightbox-pic">
            <Img src={item.src} w={item.w} h={item.h} alt={item.alt ?? item.title} eager />
          </div>
          <div className="lw-lightbox-foot">
            <p className="lw-small">{item.text}</p>
            <div className="lw-lightbox-nav">
              <button type="button" onClick={() => step(-1)} aria-label="Previous part">
                ←
              </button>
              {/* A status, so stepping with the arrows says which part is showing. */}
              <span role="status">
                <span className="lw-sr">{item.title}, </span>
                {index + 1} / {items.length}
              </span>
              <button type="button" onClick={() => step(1)} aria-label="Next part">
                →
              </button>
            </div>
          </div>
        </div>
      )}
    </dialog>
  )
}
