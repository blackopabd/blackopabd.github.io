import { moreProjects, name, projects } from '../content.js'
import { Contact, Project } from './ProjectPanel.jsx'
import Websites from './Websites.jsx'

/** Everything on one ordinary page: for old devices, or anyone in a hurry. */
export default function SimpleVersion({ onLeave }) {
  return (
    <main className="simple">
      <header>
        <h1>{name}</h1>
        {!onLeave && <p>This browser can't show the 3D version, so here is everything on one page.</p>}
        {onLeave && (
          <button type="button" className="solid" onClick={onLeave}>
            Open the 3D version
          </button>
        )}
      </header>
      {[...projects, ...moreProjects].map((project) => (
        <article key={project.id} data-look={project.id} style={project.color ? { '--panel': project.color } : undefined}>
          <Project project={project} titleId={undefined} />
        </article>
      ))}
      <Websites />
      <article data-look="contact">
        <Contact titleId={undefined} />
      </article>
    </main>
  )
}
