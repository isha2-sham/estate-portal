import { useRef } from 'react'
import { Link } from 'react-router-dom'
import { formatPrice } from '../../data/properties.js'
import { api } from '../../api/client.js'
import { useAsync } from '../../hooks/useApi.js'
import SectionHead from './SectionHead.jsx'

const when = (d) => (d === 0 ? 'Listed today' : d === 1 ? 'Listed yesterday' : `Listed ${d} days ago`)

export default function NewListings() {
  const track = useRef(null)
  const { data, error } = useAsync(() => api.listProperties({ sort: 'newest', limit: 8 }), [])
  const newest = data?.items ?? []
  const scroll = (dir) => track.current?.scrollBy({ left: dir * Math.max(260, track.current.clientWidth * 0.8), behavior: 'smooth' })

  return (
    <section className="home-section" aria-labelledby="new-h">
      <div className="container">
        <SectionHead id="new-h" title="Newly listed" subtitle="Fresh on the market. Be among the first to enquire." to="/properties?sort=newest" linkLabel="See all new listings">
          <div className="carousel-btns">
            <button type="button" onClick={() => scroll(-1)} aria-label="Scroll left">‹</button>
            <button type="button" onClick={() => scroll(1)} aria-label="Scroll right">›</button>
          </div>
        </SectionHead>

        {error && !data && <p className="muted" role="alert">Could not load new listings.</p>}
        {!data && !error && <p className="muted">Loading new listings…</p>}
        <ul className="new-track" ref={track} tabIndex={0} aria-label="Newly listed properties">
          {newest.map((p) => (
            <li key={p.id} className="new-card">
              <Link to={`/properties/${p.id}`} className="new-img"><img src={p.images[0]} alt={p.title} loading="lazy" /><span className="tag tag-accent">{when(p.postedDaysAgo)}</span></Link>
              <div className="new-body">
                <p className="card-price">{formatPrice(p.price, p.listingType)}</p>
                <Link to={`/properties/${p.id}`} className="new-title">{p.title}</Link>
                <p className="muted small">{p.locality}, {p.location}</p>
                <p className="new-specs">{p.bhk > 0 ? `${p.bhk} Bed · ` : ''}{p.area.toLocaleString('en-IN')} sq ft · {p.listingType === 'Buy' ? 'Sale' : 'Rent'}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
