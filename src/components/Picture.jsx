import { useRef, useState } from 'react'

/** A website picture. Click it to see it full size. */
export default function Picture({ src, alt }) {
  const viewer = useRef(null)
  const [state, setState] = useState('loading')

  if (state === 'failed') return <p className="picture-missing">This picture didn't load.</p>

  return (
    <>
      <button
        type="button"
        className="picture"
        data-state={state}
        aria-busy={state === 'loading'}
        aria-label={`${alt}, see it full size`}
        onClick={() => viewer.current.showModal()}
      >
        <img src={src} alt="" onLoad={() => setState('ready')} onError={() => setState('failed')} />
      </button>
      <dialog
        ref={viewer}
        className="viewer"
        aria-label={alt}
        onClick={(e) => {
          e.stopPropagation()
          viewer.current.close()
        }}
      >
        <button type="button" className="chip">
          Close
        </button>
        <img src={src} alt={alt} loading="lazy" />
      </dialog>
    </>
  )
}
