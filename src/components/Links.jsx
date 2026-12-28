/** Link buttons. Empty links are left out. */
export default function Links({ items }) {
  const ready = items.filter(([, url]) => url)
  if (!ready.length) return null
  return (
    <p className="links">
      {ready.map(([label, url]) => (
        <a key={label} className="outline" href={url} target={url.startsWith('mailto:') ? undefined : '_blank'} rel="noreferrer">
          {label}
        </a>
      ))}
    </p>
  )
}
