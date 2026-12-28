import { useCallback, useEffect, useRef, useState } from 'react'
import { moreWebsites, name } from './content.js'
import { getLine, stops, total } from './world/track.js'
import { World } from './world/World.js'
import Bubble from './components/Bubble.jsx'
import ProjectPanel from './components/ProjectPanel.jsx'
import Route from './components/Route.jsx'
import SimpleVersion from './components/SimpleVersion.jsx'

function canDraw3D() {
  try {
    return Boolean(document.createElement('canvas').getContext('webgl2'))
  } catch {
    return false
  }
}

export default function App() {
  const [has3D] = useState(canDraw3D)
  const [simple, setSimple] = useState(!has3D)
  const [open, setOpen] = useState(null)
  const show = useCallback((plain) => {
    window.scrollTo(0, 0)
    if (!plain) window.loader.show()
    setSimple(plain)
  }, [])
  const goSimple = useCallback(() => show(true), [show])

  useEffect(() => {
    window.loader.onSkip(goSimple)
    if (simple) window.loader.done()
  }, [simple, goSimple])

  return (
    <>
      {simple ? (
        <SimpleVersion onLeave={has3D ? () => show(false) : null} />
      ) : (
        <Walk onOpen={setOpen} onSimple={goSimple} onFail={goSimple} paused={open !== null} />
      )}
      <ProjectPanel id={open} onClose={() => setOpen(null)} />
    </>
  )
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const nextPaint = () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))

const websitesAt = stops.find((stop) => stop.id === 'websites')?.px

function Walk({ onOpen, onSimple, onFail, paused }) {
  const canvas = useRef(null)
  const bubble = useRef(null)
  const route = useRef(null)
  const [now, setNow] = useState({ line: 0, stop: 0, chalk: false })
  const [moved, setMoved] = useState(false)
  const travel = useTravel()

  useEffect(() => {
    window.history.scrollRestoration = 'manual'
    let world
    let left = false

    const arrive = async () => {
      // Let the loading screen draw before the heavy work starts.
      await nextPaint()
      if (left) return
      world = new World(canvas.current, {
        frame({ px, ...spot }) {
          bubble.current?.follow(spot)
          route.current?.style.setProperty('--progress', px / total)
          if (px > 60) setMoved(true)
        },
        change: setNow,
        open: onOpen,
      })
      if (import.meta.env.DEV) window.world = world
      window.loader.to(0.95)
      // Wait for the pictures and fonts, but not for ever. Late ones just appear when they come.
      await Promise.race([Promise.all([world.pictures, document.fonts.ready]), wait(9000)])
      if (left) return
      world.prepare()
      await nextPaint()
      if (left) return
      world.start()
      window.loader.done()
    }

    arrive().catch((error) => {
      console.error(error)
      if (!left) onFail()
    })
    return () => {
      left = true
      world?.dispose()
    }
  }, [onOpen, onFail])

  useSidewaysInput(paused)

  const line = now.line >= 0 ? getLine(now.line) : null

  return (
    <main className="walk" data-chalk={now.chalk} style={{ '--length': `${total}px` }}>
      <canvas ref={canvas} className="stage" aria-hidden="true" />
      <header className="top">
        <button type="button" className="chip wordmark" data-gone={now.stop === 0} onClick={() => travel(0)}>
          {name}
        </button>
        <span className="top-links">
          {moreWebsites.length > 0 && (
            <button type="button" className="chip" onClick={() => travel(websitesAt)}>
              More websites
            </button>
          )}
          <button type="button" className="chip" onClick={onSimple}>
            Simple version
          </button>
        </span>
      </header>
      <h1 className="unseen">{name}</h1>
      <Bubble ref={bubble} line={line} onOpen={onOpen} />
      <p className="hint" data-gone={moved}>
        <span className="for-mouse">Scroll down to walk, or hold the right arrow key</span>
        <span className="for-touch">Swipe up to walk</span>
      </p>
      <Route ref={route} stops={stops} current={now.stop} onTravel={travel} />
    </main>
  )
}

/** Run to a stop on the route instead of teleporting there. */
function useTravel() {
  const running = useRef(0)
  useEffect(() => {
    const cancel = () => cancelAnimationFrame(running.current)
    addEventListener('wheel', cancel, { passive: true })
    addEventListener('touchstart', cancel, { passive: true })
    return () => {
      cancel()
      removeEventListener('wheel', cancel)
      removeEventListener('touchstart', cancel)
    }
  }, [])
  return useCallback((to) => {
    cancelAnimationFrame(running.current)
    const from = window.scrollY
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      window.scrollTo(0, to)
      return
    }
    const time = Math.min(900 + Math.abs(to - from) * 0.32, 3200)
    const start = performance.now()
    const step = (t) => {
      const k = Math.min((t - start) / time, 1)
      window.scrollTo(0, from + (to - from) * (k * k * (3 - 2 * k)))
      if (k < 1) running.current = requestAnimationFrame(step)
    }
    running.current = requestAnimationFrame(step)
  }, [])
}

/** The world moves sideways, so sideways keys, trackpads and swipes should work too. */
function useSidewaysInput(paused) {
  useEffect(() => {
    if (paused) return
    const held = new Set()
    let raf = 0
    let last = 0
    const run = (t) => {
      const dt = Math.min(t - last, 50)
      last = t
      const way = (held.has('ArrowRight') ? 1 : 0) - (held.has('ArrowLeft') ? 1 : 0)
      if (!way) {
        raf = 0
        return
      }
      window.scrollBy(0, way * dt * 0.5)
      raf = requestAnimationFrame(run)
    }
    const down = (e) => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
      if (e.altKey || e.metaKey || e.ctrlKey) return
      e.preventDefault()
      held.add(e.key)
      if (!raf) {
        last = performance.now()
        raf = requestAnimationFrame(run)
      }
    }
    const up = (e) => held.delete(e.key)
    const clear = () => held.clear()
    const wheel = (e) => {
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) window.scrollBy(0, e.deltaX)
    }
    let touch = null
    const touchStart = (e) => (touch = e.touches[0])
    const touchMove = (e) => {
      const t = e.touches[0]
      const dx = t.clientX - touch.clientX
      if (Math.abs(dx) > Math.abs(t.clientY - touch.clientY)) window.scrollBy(0, -dx * 2)
      touch = t
    }
    addEventListener('keydown', down)
    addEventListener('keyup', up)
    addEventListener('blur', clear)
    addEventListener('wheel', wheel, { passive: true })
    addEventListener('touchstart', touchStart, { passive: true })
    addEventListener('touchmove', touchMove, { passive: true })
    return () => {
      cancelAnimationFrame(raf)
      removeEventListener('keydown', down)
      removeEventListener('keyup', up)
      removeEventListener('blur', clear)
      removeEventListener('wheel', wheel)
      removeEventListener('touchstart', touchStart)
      removeEventListener('touchmove', touchMove)
    }
  }, [paused])
}
