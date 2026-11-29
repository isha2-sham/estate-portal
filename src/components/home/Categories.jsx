import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useMeta } from '../../hooks/useApi.js'
import { buildSearchUrl } from '../../utils/filters.js'
import SectionHead from './SectionHead.jsx'

const KINDS = ['Residential', 'Commercial']

// Pick the buy/rent side that has more listings, so the link and the count agree.
const side = (buy, rent) => ({ listingType: buy >= rent ? 'Buy' : 'Rent', count: Math.max(buy, rent) })

export default function Categories() {
  const [kind, setKind] = useState('Residential')
  const { categoryStats } = useMeta()

  const inKind = (k) => categoryStats.filter((c) => c.type === k)
  const total = (k) => inKind(k).reduce((s, c) => s + c.buy + c.rent, 0)
  const kindSide = side(inKind(kind).reduce((s, c) => s + c.buy, 0), inKind(kind).reduce((s, c) => s + c.rent, 0))

  return (
    <section className="home-section" aria-labelledby="cat-h">
      <div className="container">
        <SectionHead id="cat-h" title="Explore by property type" subtitle="Homes to live in, spaces to work from." to={buildSearchUrl({ type: kind, listingType: kindSide.listingType === 'Rent' ? 'Rent' : '' })} linkLabel={`All ${kind.toLowerCase()}`} />

        <div className="segmented kind-toggle" role="group" aria-label="Property category">
          {KINDS.map((k) => (
            <button key={k} type="button" className={kind === k ? 'on' : ''} aria-pressed={kind === k} onClick={() => setKind(k)}>
              {k} <span className="kind-count">{total(k)}</span>
            </button>
          ))}
        </div>

        <ul className="category-grid">
          {inKind(kind).map((c) => {
            const s = side(c.buy, c.rent)
            return (
              <li key={c.category}>
                <Link to={buildSearchUrl({ category: c.category, listingType: s.listingType === 'Rent' ? 'Rent' : '' })} className="cat-tile" style={{ '--img': `url(https://picsum.photos/seed/cat-${encodeURIComponent(c.category)}/520/340)` }}>
                  <span className="cat-name">{c.category}</span>
                  <span className="cat-count">{s.count} for {s.listingType === 'Buy' ? 'sale' : 'rent'}</span>
                </Link>
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}
