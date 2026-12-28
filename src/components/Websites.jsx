import { moreWebsites } from '../content.js'
import Picture from './Picture.jsx'

/** The other websites, for the simple version. In the 3D world they are the rooftop gallery. */
export default function Websites() {
  if (!moreWebsites.length) return null
  return (
    <section className="websites">
      <h2>More websites I've built</h2>
      <ul>
        {moreWebsites.map((site) => (
          <li key={site.id}>
            <Picture src={site.images[0]} alt={`${site.title} website`} />
            <h3>
              {site.title}
              {site.concept && <span> (concept)</span>}
            </h3>
            <p>{site.summary}</p>
          </li>
        ))}
      </ul>
    </section>
  )
}
