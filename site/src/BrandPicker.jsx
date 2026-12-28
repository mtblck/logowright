import { useEffect, useId, useRef, useState } from 'react'

/**
 * The brand choice on phones, where four tabs would wrap: a button that opens
 * a list of brands (the listbox pattern). Arrow keys move through the list,
 * Enter or Space picks, Escape or a click outside closes it and returns focus.
 */
export function BrandPicker({ brands, active, onPick }) {
  const [open, setOpen] = useState(false)
  const [focus, setFocus] = useState(0)
  const box = useRef(null)
  const button = useRef(null)
  const list = useRef(null)
  const id = useId()
  const current = brands.find((b) => b.key === active)

  useEffect(() => {
    if (!open) return undefined
    list.current?.focus()
    const onOutside = (e) => !box.current.contains(e.target) && setOpen(false)
    document.addEventListener('pointerdown', onOutside)
    return () => document.removeEventListener('pointerdown', onOutside)
  }, [open])

  const show = () => {
    setFocus(brands.findIndex((b) => b.key === active))
    setOpen(true)
  }
  const close = () => {
    setOpen(false)
    button.current.focus()
  }
  const choose = (key) => {
    onPick(key)
    close()
  }
  const onButtonKey = (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      show()
    }
  }
  const onListKey = (e) => {
    const last = brands.length - 1
    const move = { ArrowDown: focus + 1, ArrowUp: focus - 1, Home: 0, End: last }[e.key]
    if (move !== undefined) {
      e.preventDefault()
      setFocus(Math.min(last, Math.max(0, move)))
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      choose(brands[focus].key)
    } else if (e.key === 'Escape' || e.key === 'Tab') {
      if (e.key === 'Escape') e.preventDefault()
      close()
    }
  }

  return (
    <div className="lw-picker" ref={box}>
      <span id={`${id}-label`} className="lw-picker-label">
        Brand
      </span>
      <button
        ref={button}
        type="button"
        className="lw-picker-button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-labelledby={`${id}-label ${id}-value`}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={onButtonKey}
      >
        <span id={`${id}-value`}>{current.name}</span>
        <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
          <path d="M2 5l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="1.6" />
        </svg>
      </button>
      {open && (
        <ul
          ref={list}
          id={`${id}-list`}
          className="lw-picker-list"
          role="listbox"
          tabIndex={-1}
          aria-labelledby={`${id}-label`}
          aria-activedescendant={`${id}-${brands[focus].key}`}
          onKeyDown={onListKey}
        >
          {brands.map((b, i) => (
            <li
              key={b.key}
              id={`${id}-${b.key}`}
              role="option"
              aria-selected={b.key === active}
              data-focus={i === focus || undefined}
              onPointerEnter={() => setFocus(i)}
              onClick={() => choose(b.key)}
            >
              <span>{b.name}</span>
              <span className="lw-picker-rounds">
                {b.rounds.length ? `${b.rounds.length} ${b.rounds.length === 1 ? 'round' : 'rounds'}` : 'issued kit'}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
