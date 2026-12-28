import { useEffect, useRef, useState } from 'react'
import { contact, moreProjects, moreWebsites, name, projects, skills } from '../content.js'
import Links from './Links.jsx'
import Picture from './Picture.jsx'

const all = [...projects, ...moreProjects, ...moreWebsites]

/** Dark writing on light colours, white on dark ones. */
function colours(hex) {
  if (!hex) return undefined
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
  return { '--panel': hex, '--on-panel': r * 0.3 + g * 0.6 + b * 0.1 > 150 ? '#14171f' : '#ffffff' }
}

/** Slides in when you click a sign or "See the project". */
export default function ProjectPanel({ id, onClose }) {
  const dialog = useRef(null)
  const [shown, setShown] = useState(id)
  // Keep the last content on screen while the panel closes.
  if (id && id !== shown) setShown(id)

  useEffect(() => {
    const el = dialog.current
    if (id && !el.open) el.showModal()
    if (!id && el.open) el.close()
  }, [id])

  const project = all.find((p) => p.id === shown)

  return (
    <dialog
      ref={dialog}
      className="panel"
      data-look={shown}
      style={colours(project?.color ?? project?.board)}
      aria-labelledby="panel-title"
      onClose={(e) => e.target === e.currentTarget && onClose()}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="panel-inside">
        <button type="button" className="close" onClick={onClose}>
          Close
        </button>
        {project ? <Project project={project} /> : <Contact />}
      </div>
    </dialog>
  )
}

export function Project({ project, as: Title = 'h2', titleId = 'panel-title' }) {
  return (
    <>
      <Title id={titleId}>{project.title}</Title>
      <p className="lead">
        {project.summary}
        {project.concept && ' This is a concept site.'}
      </p>
      {project.images.map((src, i) => (
        <Picture key={src} src={src} alt={`${project.title} website, picture ${i + 1} of ${project.images.length}`} />
      ))}
      {project.about?.map((text) => (
        <p key={text}>{text}</p>
      ))}
      {project.builtWith && (
        <p className="built">
          <strong>Built with</strong> {project.builtWith.join(', ')}
        </p>
      )}
    </>
  )
}

export function Contact({ as: Title = 'h2', titleId = 'panel-title' }) {
  return (
    <>
      <Title id={titleId}>Say hello</Title>
      <p className="lead">I'm {name}. I build websites, from flat and simple to ones you can walk through.</p>
      {contact.email && (
        <p>
          <a className="solid" href={`mailto:${contact.email}`}>
            {contact.email}
          </a>
        </p>
      )}
      <Links
        items={[
          ['GitHub', contact.github],
          ['Fiverr', contact.fiverr],
        ]}
      />
      <p className="built">
        <strong>I work with</strong> {skills.join(', ')}
      </p>
    </>
  )
}
