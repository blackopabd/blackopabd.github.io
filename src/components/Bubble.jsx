import { useImperativeHandle, useRef } from 'react'
import { contact } from '../content.js'

/** What he is saying. It follows his head around the screen. */
export default function Bubble({ ref, line, onOpen }) {
  const box = useRef(null)

  useImperativeHandle(ref, () => ({
    follow({ x, y, feet, narrow }) {
      const el = box.current
      if (!el) return
      const w = el.offsetWidth
      const h = el.offsetHeight
      const edge = narrow ? 14 : 24
      // Above him and to the left, so it never covers a sign.
      // On tall screens the signs fill the width, so it goes under his feet instead.
      const want = narrow ? x - 40 : x - w + 34
      const left = Math.min(Math.max(want, edge), window.innerWidth - w - edge)
      const top = narrow ? Math.min(feet + 16, window.innerHeight - h - 100) : Math.max(y - h - 14, 76)
      el.dataset.under = narrow
      el.style.transform = `translate(${left}px, ${top}px)`
      el.style.setProperty('--tail', `${Math.min(Math.max(x - left, 26), w - 26)}px`)
    },
  }))

  return (
    <div className="bubble-anchor" ref={box} aria-live="polite">
      {line && (
        <div className="bubble" key={line.text}>
          <p>{line.text}</p>
          {line.stop && (
            <button type="button" className="solid" onClick={() => onOpen(line.stop)}>
              {line.button}
            </button>
          )}
          {line.stop === 'contact' && contact.email && (
            <a className="outline" href={`mailto:${contact.email}`}>
              {contact.email}
            </a>
          )}
        </div>
      )}
    </div>
  )
}
