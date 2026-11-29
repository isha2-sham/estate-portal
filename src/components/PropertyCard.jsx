import { Link } from 'react-router-dom'
import { formatPrice } from '../data/properties.js'
import { useApp } from '../context/AppContext.jsx'

const postedText = (d) => (d === 0 ? 'Posted today' : d === 1 ? 'Posted yesterday' : `Posted ${d} days ago`)

export default function PropertyCard({ property: p }) {
  const { isFavorite, toggleFavorite, compareList, toggleCompare, MAX_COMPARE } = useApp()
  const saved = isFavorite(p.id)
  const comparing = compareList.includes(p.id)
  const compareFull = !comparing && compareList.length >= MAX_COMPARE
  const agent = p.agent

  return (
    <article className="card">
      <div className="card-media">
        <Link to={`/properties/${p.id}`} aria-label={`View ${p.title}`}>
          <img src={p.images[0]} alt={p.title} loading="lazy" />
        </Link>
        <div className="card-badges">
          {p.featured && <span className="tag tag-accent">Featured</span>}
          <span className="tag">{p.availability}</span>
        </div>
        <button
          type="button"
          className={'fav-btn' + (saved ? ' on' : '')}
          aria-pressed={saved}
          aria-label={saved ? 'Remove from saved' : 'Save property'}
          onClick={() => toggleFavorite(p)}
        >
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
          </svg>
        </button>
      </div>

      <div className="card-body">
        <p className="card-price">
          {formatPrice(p.price, p.listingType)}
          {p.listingType === 'Buy' && p.area > 0 && (
            <span className="per-sqft"> ₹{Math.round(p.price / p.area).toLocaleString('en-IN')}/sq ft</span>
          )}
        </p>
        <h3 className="card-title"><Link to={`/properties/${p.id}`}>{p.title}</Link></h3>
        <p className="card-loc">{p.locality}, {p.location}</p>

        <ul className="specs">
          <li>{p.bhk > 0 ? `${p.bhk} Bed` : p.category}</li>
          {p.bathrooms > 0 && <li>{p.bathrooms} Bath</li>}
          <li>{p.area.toLocaleString('en-IN')} sq ft</li>
          <li>{p.furnishing}</li>
        </ul>

        <p className="card-meta">
          <span>{postedText(p.postedDaysAgo)}</span>
          <span>Rated {p.rating} ({p.reviewCount})</span>
        </p>
        <p className="card-agent">Listed by {agent?.name}</p>
      </div>

      <div className="card-foot">
        <label className={'compare-check' + (compareFull ? ' disabled' : '')} title={compareFull ? 'You can compare up to 3 properties' : ''}>
          <input type="checkbox" checked={comparing} disabled={compareFull} onChange={() => toggleCompare(p.id)} />
          Compare
        </label>
        <Link to={`/properties/${p.id}`} className="btn btn-outline btn-sm">View details</Link>
      </div>
    </article>
  )
}
