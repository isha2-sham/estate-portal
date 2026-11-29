import { useState } from 'react'
import { Link } from 'react-router-dom'
import { buildSearchUrl } from '../utils/filters.js'
import { useMeta } from '../hooks/useApi.js'
import { api } from '../api/client.js'

export default function Footer() {
  const [email, setEmail] = useState('')
  const [state, setState] = useState('idle') // idle | error | sending | done | failed
  const { locations } = useMeta()

  const subscribe = async (e) => {
    e.preventDefault()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) return setState('error')
    setState('sending')
    try { await api.subscribe(email.trim()); setState('done') } catch { setState('failed') }
  }

  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div className="footer-brand">
          <Link to="/" className="brand"><span className="brand-mark" aria-hidden="true">N</span>NestFinder</Link>
          <p>Discover homes, offices and plots across India. Compare, shortlist and book site visits in one place.</p>
          <form className="newsletter" onSubmit={subscribe} noValidate>
            <label htmlFor="nl-email">Get new listings in your inbox</label>
            <div className="nl-row">
              <input id="nl-email" type="email" placeholder="you@example.com" value={email} onChange={(e) => { setEmail(e.target.value); setState('idle') }} aria-invalid={state === 'error' ? 'true' : undefined} />
              <button type="submit" className="btn btn-sm" disabled={state === 'sending'}>{state === 'sending' ? 'Saving…' : 'Subscribe'}</button>
            </div>
            {state === 'error' && <p className="nl-msg err" role="alert">Please enter a valid email address.</p>}
            {state === 'failed' && <p className="nl-msg err" role="alert">Could not subscribe right now. Please try again.</p>}
            {state === 'done' && <p className="nl-msg ok" role="status">Thanks for subscribing! You are on the list.</p>}
          </form>
        </div>

        <nav aria-label="Buy properties">
          <h2>Buy</h2>
          <ul>
            <li><Link to={buildSearchUrl({ category: 'Apartment' })}>Apartments for sale</Link></li>
            <li><Link to={buildSearchUrl({ category: 'Villa' })}>Villas for sale</Link></li>
            <li><Link to={buildSearchUrl({ category: 'Independent House' })}>Independent houses</Link></li>
            <li><Link to={buildSearchUrl({ category: 'Plot' })}>Plots and land</Link></li>
            <li><Link to={buildSearchUrl({ type: 'Commercial' })}>Commercial for sale</Link></li>
          </ul>
        </nav>

        <nav aria-label="Rent properties">
          <h2>Rent</h2>
          <ul>
            <li><Link to={buildSearchUrl({ listingType: 'Rent', type: 'Residential' })}>Homes for rent</Link></li>
            <li><Link to={buildSearchUrl({ listingType: 'Rent', category: 'Office' })}>Offices for rent</Link></li>
            <li><Link to={buildSearchUrl({ listingType: 'Rent', category: 'Warehouse' })}>Warehouses</Link></li>
            <li><Link to={buildSearchUrl({ listingType: 'Rent', furnishing: 'Fully Furnished' })}>Fully furnished</Link></li>
          </ul>
        </nav>

        <nav aria-label="Popular cities">
          <h2>Cities</h2>
          <ul>
            {locations.map((c) => <li key={c}><Link to={buildSearchUrl({ location: c })}>Property in {c}</Link></li>)}
          </ul>
        </nav>

        <nav aria-label="Your account tools">
          <h2>Your space</h2>
          <ul>
            <li><Link to="/saved">Saved properties</Link></li>
            <li><Link to="/compare">Compare properties</Link></li>
            <li><Link to="/saved?tab=inquiries">Inquiries and visits</Link></li>
            <li><Link to="/insights">My insights</Link></li>
          </ul>
        </nav>
      </div>
      <div className="footer-bottom">
        <div className="container">
          <span>© {new Date().getFullYear()} NestFinder. A frontend demo project.</span>
          <span>All listings, prices, agents and reviews are sample data.</span>
        </div>
      </div>
    </footer>
  )
}
