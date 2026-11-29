import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { formatPrice } from '../data/properties.js'
import { api } from '../api/client.js'
import { useAsync } from '../hooks/useApi.js'
import { getSpecs } from '../data/details.js'
import { useApp } from '../context/AppContext.jsx'
import ImageGallery from '../components/ImageGallery.jsx'
import FloorPlan from '../components/FloorPlan.jsx'
import VirtualTour from '../components/VirtualTour.jsx'
import MapView from '../components/MapView.jsx'
import Reviews, { Stars } from '../components/Reviews.jsx'
import PropertyCard from '../components/PropertyCard.jsx'
import '../styles/listings.css'
import '../styles/details.css'

const SECTIONS = [
  ['overview', 'Overview'], ['specs', 'Specifications'], ['amenities', 'Amenities'], ['floorplan', 'Floor plan'],
  ['tour', 'Virtual tour'], ['location', 'Location'], ['reviews', 'Reviews'],
]

export default function PropertyDetails() {
  const { id } = useParams()
  const { data, loading, error, reload } = useAsync(() => api.getProperty(id), [id])
  const p = data?.property && String(data.property.id) === String(id) ? data.property : null // ignore stale data while a new id loads
  const similar = p ? data.similar : []
  const { isFavorite, toggleFavorite, compareList, toggleCompare, MAX_COMPARE, logActivity } = useApp()
  const [showContact, setShowContact] = useState(false)
  const [copied, setCopied] = useState(false)
  const loggedId = useRef(null)

  useEffect(() => { window.scrollTo(0, 0); setShowContact(false) }, [id])

  // Record the view once per property for the AI behavior dashboard (Task 5).
  useEffect(() => {
    if (!p || loggedId.current === p.id) return
    loggedId.current = p.id
    logActivity({ type: 'view', propertyId: p.id, location: p.location, propertyType: p.category })
  }, [p, logActivity])

  if (!p) {
    if (error?.status === 404) {
      return (
        <div className="container page">
          <h1>Property not found</h1>
          <p className="muted">This listing may have been removed.</p>
          <Link to="/properties" className="btn">Browse properties</Link>
        </div>
      )
    }
    if (error) {
      return (
        <div className="container page" role="alert">
          <h1>We could not load this property</h1>
          <p className="muted">{error.message}</p>
          <button type="button" className="btn" onClick={reload}>Try again</button>
        </div>
      )
    }
    return <div className="container page"><p className="muted" aria-live="polite">Loading property…</p></div>
  }

  const agent = p.agent
  const saved = isFavorite(p.id)
  const comparing = compareList.includes(p.id)
  const compareFull = !comparing && compareList.length >= MAX_COMPARE

  const go = (sectionId) => document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' })

  const share = async () => {
    try { await navigator.clipboard.writeText(window.location.href); setCopied(true); setTimeout(() => setCopied(false), 2000) }
    catch { window.prompt('Copy this link', window.location.href) }
  }

  const quick = [
    p.bhk > 0 && ['Bedrooms', p.bhk],
    p.bathrooms > 0 && ['Bathrooms', p.bathrooms],
    ['Area', `${p.area.toLocaleString('en-IN')} sq ft`],
    p.category !== 'Plot' && ['Furnishing', p.furnishing],
    ['Status', p.availability],
  ].filter(Boolean)

  return (
    <div className="container details-page">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <Link to="/">Home</Link> / <Link to="/properties">Properties</Link> / <Link to={`/properties?location=${encodeURIComponent(p.location)}${p.listingType === 'Rent' ? '&listingType=Rent' : ''}`}>{p.location}</Link> / <span aria-current="page">{p.locality}</span>
      </nav>

      <header className="details-head">
        <div>
          <div className="head-tags">
            {p.featured && <span className="tag tag-accent">Featured</span>}
            <span className="tag tag-soft">{p.listingType === 'Buy' ? 'For sale' : 'For rent'}</span>
            <span className="tag tag-soft">{p.type}</span>
          </div>
          <h1>{p.title}</h1>
          <p className="muted">{p.locality}, {p.location} · <Stars value={p.rating} /> {p.rating} ({p.reviewCount} reviews)</p>
        </div>
        <div className="head-price">
          <strong>{formatPrice(p.price, p.listingType)}</strong>
          {p.listingType === 'Buy' && <span className="muted">₹{Math.round(p.price / p.area).toLocaleString('en-IN')} per sq ft</span>}
        </div>
      </header>

      <div className="detail-actions">
        <button type="button" className={'btn btn-outline' + (saved ? ' is-on' : '')} aria-pressed={saved} onClick={() => toggleFavorite(p)}>
          {saved ? '♥ Saved' : '♡ Save'}
        </button>
        <button type="button" className={'btn btn-outline' + (comparing ? ' is-on' : '')} aria-pressed={comparing} disabled={compareFull} onClick={() => toggleCompare(p.id)} title={compareFull ? 'You can compare up to 3 properties' : ''}>
          {comparing ? '✓ Added to compare' : '+ Compare'}
        </button>
        <button type="button" className="btn btn-outline" onClick={share}>{copied ? 'Link copied' : 'Share'}</button>
      </div>

      <div className="details-layout">
        <div className="details-main">
          <ImageGallery images={p.images} title={p.title} />

          <nav className="section-nav" aria-label="Page sections">
            {SECTIONS.map(([sid, label]) => <button key={sid} type="button" onClick={() => go(sid)}>{label}</button>)}
          </nav>

          <section id="overview" className="d-section">
            <h2>Overview</h2>
            <ul className="quick-specs">
              {quick.map(([label, value]) => <li key={label}><span>{label}</span><strong>{value}</strong></li>)}
            </ul>
            <p>{p.description}</p>
          </section>

          <section id="specs" className="d-section">
            <h2>Property specifications</h2>
            <dl className="spec-table">
              {getSpecs(p).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
            </dl>
          </section>

          <section id="amenities" className="d-section">
            <h2>Amenities</h2>
            <ul className="amenities">
              {p.amenities.map((a) => <li key={a}><span aria-hidden="true">✓</span> {a}</li>)}
            </ul>
          </section>

          <section id="floorplan" className="d-section">
            <h2>Floor plan</h2>
            <FloorPlan property={p} />
          </section>

          <section id="tour" className="d-section">
            <h2>Virtual tour</h2>
            <VirtualTour property={p} onStart={() => logActivity({ type: 'tour', propertyId: p.id, location: p.location, propertyType: p.category })} />
          </section>

          <section id="location" className="d-section">
            <h2>Location</h2>
            <MapView property={p} />
          </section>

          <section id="reviews" className="d-section">
            <h2>Reviews and ratings</h2>
            <Reviews key={p.id} property={p} />
          </section>
        </div>

        <aside className="details-side" aria-label="Contact and pricing">
          <div className="side-card">
            <p className="side-price">{formatPrice(p.price, p.listingType)}</p>
            <p className="muted small">{p.availability} · {p.furnishing}</p>
            <Link to={`/inquiry/${p.id}`} className="btn btn-block">Send inquiry</Link>
            <Link to={`/inquiry/${p.id}?tab=visit`} className="btn btn-outline btn-block">Schedule a site visit</Link>
          </div>

          <div className="side-card agent">
            <h2>Listed by</h2>
            <div className="agent-row">
              <img src={agent.photo} alt="" width="56" height="56" />
              <div>
                <strong>{agent.name}</strong>
                <div className="muted small">★ {agent.rating} · {agent.deals} deals closed</div>
              </div>
            </div>
            {showContact ? (
              <ul className="contact-list">
                <li><a href={`tel:${agent.phone.replace(/\s/g, '')}`}>{agent.phone}</a></li>
                <li><a href={`mailto:${agent.email}`}>{agent.email}</a></li>
              </ul>
            ) : (
              <button type="button" className="btn btn-outline btn-block" onClick={() => setShowContact(true)}>Contact agent</button>
            )}
          </div>
        </aside>
      </div>

      {similar.length > 0 && (
        <section className="similar" aria-labelledby="similar-h">
          <h2 id="similar-h">Similar properties</h2>
          <div className="card-grid">{similar.map((s) => <PropertyCard key={s.id} property={s} />)}</div>
        </section>
      )}

      <div className="mobile-cta">
        <strong>{formatPrice(p.price, p.listingType)}</strong>
        <Link to={`/inquiry/${p.id}`} className="btn btn-sm">Send inquiry</Link>
      </div>
    </div>
  )
}
