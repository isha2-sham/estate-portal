export default function Pagination({ page, totalPages, onChange }) {
  if (totalPages <= 1) return null

  const pages = []
  for (let i = 1; i <= totalPages; i++) {
    if (i === 1 || i === totalPages || Math.abs(i - page) <= 1) pages.push(i)
    else if (pages[pages.length - 1] !== '…') pages.push('…')
  }

  return (
    <nav className="pagination" aria-label="Pagination">
      <button type="button" className="page-btn" disabled={page === 1} onClick={() => onChange(page - 1)}>Previous</button>
      {pages.map((p, i) =>
        p === '…' ? (
          <span key={`gap-${i}`} className="page-gap" aria-hidden="true">…</span>
        ) : (
          <button
            key={p}
            type="button"
            className={'page-btn' + (p === page ? ' current' : '')}
            aria-current={p === page ? 'page' : undefined}
            aria-label={`Page ${p}`}
            onClick={() => onChange(p)}
          >
            {p}
          </button>
        )
      )}
      <button type="button" className="page-btn" disabled={page === totalPages} onClick={() => onChange(page + 1)}>Next</button>
    </nav>
  )
}
