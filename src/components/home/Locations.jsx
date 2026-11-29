import { Link } from 'react-router-dom'
import { useMeta } from '../../hooks/useApi.js'
import { buildSearchUrl } from '../../utils/filters.js'
import SectionHead from './SectionHead.jsx'

export default function Locations() {
  const cities = useMeta().cityStats.slice(0, 6)

  return (
    <section className="home-section alt" aria-labelledby="loc-h">
      <div className="container">
        <SectionHead id="loc-h" title="Popular locations" subtitle="Cities where buyers and renters are looking right now." to="/properties" linkLabel="All cities" />
        <ul className="location-grid">
          {cities.map((c) => (
            <li key={c.city}>
              <Link to={buildSearchUrl({ location: c.city })} className="loc-tile" style={{ '--img': `url(https://picsum.photos/seed/city-${encodeURIComponent(c.city)}/640/420)` }}>
                <span className="loc-name">{c.city}</span>
                <span className="loc-meta">{c.count} properties{c.avgPricePerSqft ? ` · avg ₹${c.avgPricePerSqft.toLocaleString('en-IN')}/sq ft` : ''}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
