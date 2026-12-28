import { total } from '../world/track.js'

/** The line along the bottom: how far you are, and a way to skip ahead. */
export default function Route({ ref, stops, current, onTravel }) {
  return (
    <nav className="route" ref={ref} aria-label="Stops" data-many={stops.length > 6}>
      <div className="route-stops">
      <div className="route-line" aria-hidden="true">
        <span className="route-done" />
        <span className="route-him" />
      </div>
      {stops.map((stop, i) => (
        <button
          type="button"
          key={stop.id}
          style={{ '--at': Math.min(stop.px / total, 1) }}
          aria-current={i === current ? 'step' : undefined}
          onClick={() => onTravel(stop.px)}
        >
          <span className="dot" />
          <span className="label">{stop.label}</span>
        </button>
      ))}
      </div>
    </nav>
  )
}
