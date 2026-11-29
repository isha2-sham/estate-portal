import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { formatPrice } from '../data/properties.js'
import { usePropertiesByIds } from '../hooks/useApi.js'
import { useApp } from '../context/AppContext.jsx'
import '../styles/compare.css'

const postedText = (d) => (d === 0 ? 'Today' : d === 1 ? 'Yesterday' : `${d} days ago`)
const dash = '—'

// "best" marks which direction wins for a row; only used when listings share the same buy/rent type.
const ROWS = [
  { label: 'Price', get: (p) => formatPrice(p.price, p.listingType), raw: (p) => p.price, best: 'min', badge: 'Lowest price', price: true },
  { label: 'Price per sq ft', get: (p) => (p.listingType === 'Buy' ? `₹${Math.round(p.price / p.area).toLocaleString('en-IN')}` : dash), raw: (p) => (p.listingType === 'Buy' ? p.price / p.area : null), best: 'min', badge: 'Best rate', price: true },
  { label: 'Location', get: (p) => `${p.locality}, ${p.location}` },
  { label: 'Category', get: (p) => p.type },
  { label: 'Property type', get: (p) => p.category },
  { label: 'Bedrooms', get: (p) => (p.bhk > 0 ? p.bhk : dash), raw: (p) => (p.bhk > 0 ? p.bhk : null), best: 'max', badge: 'Most' },
  { label: 'Bathrooms', get: (p) => (p.bathrooms > 0 ? p.bathrooms : dash), raw: (p) => (p.bathrooms > 0 ? p.bathrooms : null), best: 'max', badge: 'Most' },
  { label: 'Area', get: (p) => `${p.area.toLocaleString('en-IN')} sq ft`, raw: (p) => p.area, best: 'max', badge: 'Largest' },
  { label: 'Furnishing', get: (p) => p.furnishing },
  { label: 'Availability', get: (p) => p.availability },
  { label: 'Rating', get: (p) => `${p.rating} (${p.reviewCount} reviews)`, raw: (p) => p.rating, best: 'max', badge: 'Top rated' },
  { label: 'Posted', get: (p) => postedText(p.postedDaysAgo) },
  { label: 'Agent', get: (p) => p.agent?.name },
]

function bestIds(row, items, sameListing) {
  if (!row.best || items.length < 2 || (row.price && !sameListing)) return new Set()
  const vals = items.map((p) => [p.id, row.raw(p)]).filter(([, v]) => v !== null)
  if (vals.length < 2) return new Set()
  const nums = vals.map(([, v]) => v)
  const target = row.best === 'min' ? Math.min(...nums) : Math.max(...nums)
  if (nums.every((v) => v === target)) return new Set() // everyone ties, nothing to highlight
  return new Set(vals.filter(([, v]) => v === target).map(([id]) => id))
}

export default function Shortlist() {
  const { compareList, toggleCompare, clearCompare, favorites, toggleFavorite, isFavorite, MAX_COMPARE } = useApp()
  const [onlyDiff, setOnlyDiff] = useState(false)

  // One request loads every property this page shows (compared and saved).
  const ids = useMemo(() => [...new Set([...compareList, ...favorites])], [compareList, favorites])
  const { map, loading, error } = usePropertiesByIds(ids)
  const items = useMemo(() => compareList.map((id) => map[id]).filter(Boolean), [compareList, map])
  const shortlist = useMemo(() => favorites.map((id) => map[id]).filter(Boolean), [favorites, map])
  const sameListing = items.every((p) => p.listingType === items[0]?.listingType)

  const amenityList = useMemo(() => [...new Set(items.flatMap((p) => p.amenities))].sort(), [items])

  const rows = ROWS.map((row) => {
    const values = items.map((p) => String(row.get(p)))
    return { ...row, differs: new Set(values).size > 1, best: bestIds(row, items, sameListing), ids: row.best }
  }).filter((r) => !onlyDiff || r.differs)
  const visibleAmenities = amenityList.filter((a) => !onlyDiff || new Set(items.map((p) => p.amenities.includes(a))).size > 1)

  const canAddMore = items.length < MAX_COMPARE
  const cols = items.length + (canAddMore ? 1 : 0)

  return (
    <div className="container page compare-page">
      <div className="compare-top">
        <div>
          <h1>Compare properties</h1>
          <p className="muted">Compare up to {MAX_COMPARE} properties side by side. Highlighted cells show the strongest value in each row.</p>
        </div>
        {items.length > 0 && (
          <div className="compare-tools">
            <label className="check"><input type="checkbox" checked={onlyDiff} onChange={(e) => setOnlyDiff(e.target.checked)} /> Show only differences</label>
            <button type="button" className="btn btn-outline btn-sm" onClick={clearCompare}>Clear all</button>
          </div>
        )}
      </div>

      {error && ids.length > 0 && items.length === 0 ? (
        <div className="empty" role="alert">
          <h2>We could not load your properties</h2>
          <p className="muted">{error.message}</p>
        </div>
      ) : compareList.length > 0 && items.length === 0 && loading ? (
        <p className="muted" aria-live="polite">Loading your comparison…</p>
      ) : items.length === 0 ? (
        <div className="empty">
          <h2>Nothing to compare yet</h2>
          <p className="muted">Tick the Compare box on any property card, or pick from your shortlist below.</p>
          <Link to="/properties" className="btn">Browse properties</Link>
        </div>
      ) : (
        <>
          {!sameListing && <p className="notice" role="status">You are comparing sale and rent listings, so price highlights are turned off.</p>}
          {items.length === 1 && <p className="notice" role="status">Add at least one more property to start comparing.</p>}

          <div className="table-wrap" tabIndex={0} role="region" aria-label="Property comparison table">
            <table className="compare-table" style={{ '--cols': cols }}>
              <thead>
                <tr>
                  <th scope="col" className="corner"><span className="sr-only">Feature</span></th>
                  {items.map((p) => (
                    <th scope="col" key={p.id} className="prop-head">
                      <button type="button" className="remove-btn" onClick={() => toggleCompare(p.id)} aria-label={`Remove ${p.title} from comparison`}>×</button>
                      <Link to={`/properties/${p.id}`}><img src={p.images[0]} alt="" loading="lazy" /></Link>
                      <Link to={`/properties/${p.id}`} className="prop-title">{p.title}</Link>
                      <div className="head-actions">
                        <button type="button" className={'btn btn-sm btn-outline' + (isFavorite(p.id) ? ' is-on' : '')} aria-pressed={isFavorite(p.id)} onClick={() => toggleFavorite(p)}>
                          {isFavorite(p.id) ? '♥ Saved' : '♡ Save'}
                        </button>
                        <Link to={`/inquiry/${p.id}`} className="btn btn-sm">Inquire</Link>
                      </div>
                    </th>
                  ))}
                  {canAddMore && (
                    <th scope="col" className="prop-head add-slot">
                      <Link to="/properties" className="add-link"><span aria-hidden="true">+</span>Add another property</Link>
                    </th>
                  )}
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.label} className={row.differs ? 'differs' : ''}>
                    <th scope="row">{row.label}</th>
                    {items.map((p) => (
                      <td key={p.id} className={row.best.has(p.id) ? 'best' : ''}>
                        {row.get(p)}
                        {row.best.has(p.id) && <span className="best-badge">{row.badge}</span>}
                      </td>
                    ))}
                    {canAddMore && <td className="add-slot" />}
                  </tr>
                ))}
                {visibleAmenities.length > 0 && (
                  <tr className="group-row"><th scope="colgroup" colSpan={items.length + 1 + (canAddMore ? 1 : 0)}>Amenities</th></tr>
                )}
                {visibleAmenities.map((a) => (
                  <tr key={a}>
                    <th scope="row">{a}</th>
                    {items.map((p) => {
                      const has = p.amenities.includes(a)
                      return <td key={p.id} className={has ? 'yes' : 'no'}><span aria-hidden="true">{has ? '✓' : '—'}</span><span className="sr-only">{has ? 'Available' : 'Not available'}</span></td>
                    })}
                    {canAddMore && <td className="add-slot" />}
                  </tr>
                ))}
                {onlyDiff && rows.length === 0 && visibleAmenities.length === 0 && (
                  <tr><td colSpan={cols + 1} className="no-diff">These properties match on every compared detail.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}

      <section className="shortlist" aria-labelledby="shortlist-h">
        <div className="shortlist-head">
          <h2 id="shortlist-h">Your shortlist <span className="count">{shortlist.length}</span></h2>
          <Link to="/saved" className="link-btn">Manage saved properties</Link>
        </div>

        {shortlist.length === 0 ? (
          <p className="muted">Save properties with the ♥ button and they will appear here, ready to add to a comparison.</p>
        ) : (
          <ul className="shortlist-grid">
            {shortlist.map((p) => {
              const inCompare = compareList.includes(p.id)
              const full = !inCompare && !canAddMore
              return (
                <li key={p.id} className="mini-card">
                  <Link to={`/properties/${p.id}`}><img src={p.images[0]} alt="" loading="lazy" /></Link>
                  <div className="mini-body">
                    <strong>{formatPrice(p.price, p.listingType)}</strong>
                    <Link to={`/properties/${p.id}`} className="mini-title">{p.title}</Link>
                    <span className="muted small">{p.locality}, {p.location}</span>
                    <div className="mini-actions">
                      <button type="button" className={'btn btn-sm' + (inCompare ? ' btn-outline' : '')} disabled={full} title={full ? `You can compare up to ${MAX_COMPARE} properties` : ''} onClick={() => toggleCompare(p.id)}>
                        {inCompare ? '✓ In comparison' : '+ Compare'}
                      </button>
                      <button type="button" className="link-btn small" onClick={() => toggleFavorite(p)}>Remove</button>
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </div>
  )
}
