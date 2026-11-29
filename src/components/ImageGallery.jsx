import { useCallback, useEffect, useState } from 'react'

export default function ImageGallery({ images, title }) {
  const [index, setIndex] = useState(0)
  const [open, setOpen] = useState(false)
  const count = images.length

  const prev = useCallback(() => setIndex((i) => (i - 1 + count) % count), [count])
  const next = useCallback(() => setIndex((i) => (i + 1) % count), [count])

  useEffect(() => { setIndex(0); setOpen(false) }, [images])

  useEffect(() => {
    if (!open) return
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false)
      if (e.key === 'ArrowLeft') prev()
      if (e.key === 'ArrowRight') next()
    }
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open, prev, next])

  return (
    <div className="gallery">
      <div className="gallery-main">
        <img src={images[index]} alt={`${title}, photo ${index + 1} of ${count}`} />
        {count > 1 && (
          <>
            <button type="button" className="g-arrow g-prev" onClick={prev} aria-label="Previous photo">‹</button>
            <button type="button" className="g-arrow g-next" onClick={next} aria-label="Next photo">›</button>
          </>
        )}
        <span className="g-count">{index + 1} / {count}</span>
        <button type="button" className="g-expand" onClick={() => setOpen(true)}>View full size</button>
      </div>

      <ul className="gallery-thumbs" aria-label="Photo thumbnails">
        {images.map((src, i) => (
          <li key={src}>
            <button type="button" className={i === index ? 'on' : ''} onClick={() => setIndex(i)} aria-label={`Show photo ${i + 1}`} aria-current={i === index}>
              <img src={src} alt="" loading="lazy" />
            </button>
          </li>
        ))}
      </ul>

      {open && (
        <div className="lightbox" role="dialog" aria-modal="true" aria-label="Photo viewer" onClick={() => setOpen(false)}>
          <button type="button" className="lb-close" onClick={() => setOpen(false)} aria-label="Close photo viewer" autoFocus>×</button>
          <img src={images[index]} alt={`${title}, photo ${index + 1} of ${count}`} onClick={(e) => e.stopPropagation()} />
          {count > 1 && (
            <>
              <button type="button" className="g-arrow g-prev" onClick={(e) => { e.stopPropagation(); prev() }} aria-label="Previous photo">‹</button>
              <button type="button" className="g-arrow g-next" onClick={(e) => { e.stopPropagation(); next() }} aria-label="Next photo">›</button>
            </>
          )}
          <span className="lb-count">{index + 1} / {count}</span>
        </div>
      )}
    </div>
  )
}
