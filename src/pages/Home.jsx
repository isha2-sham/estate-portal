import { Link } from 'react-router-dom'
import { api } from '../api/client.js'
import { useAsync } from '../hooks/useApi.js'
import PropertyCard from '../components/PropertyCard.jsx'
import SearchBanner from '../components/home/SearchBanner.jsx'
import Categories from '../components/home/Categories.jsx'
import Locations from '../components/home/Locations.jsx'
import NewListings from '../components/home/NewListings.jsx'
import Promos from '../components/home/Promos.jsx'
import SectionHead from '../components/home/SectionHead.jsx'
import '../styles/listings.css'
import '../styles/home.css'

export default function Home() {
  const { data, error, reload } = useAsync(() => api.listProperties({ featured: true, limit: 6 }), [])
  const featured = data?.items ?? []

  return (
    <>
      <section className="hero">
        <div className="container hero-inner">
          <p className="hero-eyebrow">Buy · Rent · Commercial</p>
          <h1>Find a place you’ll be happy to call home</h1>
          <p className="hero-sub">Search verified homes, offices and plots across India. Compare, shortlist and book a site visit in a few clicks.</p>
          <SearchBanner />
        </div>
      </section>

      <Categories />

      <section className="home-section alt" aria-labelledby="feat-h">
        <div className="container">
          <SectionHead id="feat-h" title="Featured properties" subtitle="Hand-picked homes and spaces worth a closer look." to="/properties" linkLabel="View all properties" />
          {error && !data ? (
            <div className="empty" role="alert">
              <h3>Featured properties could not be loaded</h3>
              <p className="muted">{error.message}</p>
              <button type="button" className="btn" onClick={reload}>Try again</button>
            </div>
          ) : (
            <div className="card-grid">
              {!data
                ? Array.from({ length: 6 }, (_, i) => <div key={i} className="card skeleton" aria-hidden="true" />)
                : featured.map((p) => <PropertyCard key={p.id} property={p} />)}
            </div>
          )}
        </div>
      </section>

      <Locations />
      <NewListings />
      <Promos />

      <section className="cta-strip">
        <div className="container cta-inner">
          <div>
            <h2>Ready to see it in person?</h2>
            <p>Shortlist your favourites and schedule visits that fit your week.</p>
          </div>
          <div className="cta-actions">
            <Link to="/properties" className="btn btn-accent">Browse properties</Link>
            <Link to="/saved" className="btn btn-ghost">My saved homes</Link>
          </div>
        </div>
      </section>
    </>
  )
}
