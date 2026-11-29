import { useMeta } from '../hooks/useApi.js'
import { PRICE_OPTIONS, priceLabel } from '../utils/filters.js'

function Chip({ active, onClick, children }) {
  return (
    <button type="button" className={'chip' + (active ? ' on' : '')} aria-pressed={active} onClick={onClick}>
      {children}
    </button>
  )
}

export default function FilterPanel({ f, update, clearAll, resultCount, open, onClose, hasFilters }) {
  const meta = useMeta()
  const { locations, furnishingOptions, availabilityOptions } = meta
  const priceOpts = PRICE_OPTIONS[f.listingType]
  const categoryOptions = f.type ? meta.categoriesByType[f.type] || [] : [...new Set(Object.values(meta.categoriesByType).flat())].sort()

  const toggleIn = (key, value) => {
    const cur = f[key]
    update({ [key]: cur.includes(value) ? cur.filter((x) => x !== value) : [...cur, value] })
  }
  const pickType = (type) => update({ type, category: '' })

  return (
    <aside className={'filters' + (open ? ' open' : '')} aria-label="Property filters">
      <div className="filters-head">
        <h2>Filters</h2>
        <button type="button" className="link-btn" onClick={clearAll} disabled={!hasFilters}>Clear all</button>
        <button type="button" className="close-btn" onClick={onClose} aria-label="Close filters">×</button>
      </div>

      <div className="filters-scroll">
        <div className="field">
          <label htmlFor="f-q">Search</label>
          <input id="f-q" type="search" placeholder="Locality, city or keyword" value={f.q} onChange={(e) => update({ q: e.target.value })} />
        </div>

        <div className="field">
          <label htmlFor="f-loc">Location</label>
          <select id="f-loc" value={f.location} onChange={(e) => update({ location: e.target.value })}>
            <option value="">All cities</option>
            {locations.map((l) => <option key={l} value={l}>{l}</option>)}
          </select>
        </div>

        <fieldset className="field">
          <legend>Property category</legend>
          <div className="chips">
            <Chip active={f.type === ''} onClick={() => pickType('')}>All</Chip>
            <Chip active={f.type === 'Residential'} onClick={() => pickType('Residential')}>Residential</Chip>
            <Chip active={f.type === 'Commercial'} onClick={() => pickType('Commercial')}>Commercial</Chip>
          </div>
        </fieldset>

        <div className="field">
          <label htmlFor="f-cat">Property type</label>
          <select id="f-cat" value={f.category} onChange={(e) => update({ category: e.target.value })}>
            <option value="">Any type</option>
            {categoryOptions.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>

        <fieldset className="field">
          <legend>{f.listingType === 'Rent' ? 'Monthly rent' : 'Budget'}</legend>
          <div className="range-row">
            <select aria-label="Minimum price" value={f.minPrice} onChange={(e) => update({ minPrice: e.target.value })}>
              <option value="">Min</option>
              {priceOpts.filter((v) => f.maxPrice === '' || v < f.maxPrice).map((v) => <option key={v} value={v}>{priceLabel(v, f.listingType)}</option>)}
            </select>
            <span aria-hidden="true">to</span>
            <select aria-label="Maximum price" value={f.maxPrice} onChange={(e) => update({ maxPrice: e.target.value })}>
              <option value="">Max</option>
              {priceOpts.filter((v) => f.minPrice === '' || v > f.minPrice).map((v) => <option key={v} value={v}>{priceLabel(v, f.listingType)}</option>)}
            </select>
          </div>
        </fieldset>

        <fieldset className="field">
          <legend>Bedrooms</legend>
          <div className="chips">
            {[1, 2, 3, 4].map((n) => (
              <Chip key={n} active={f.bhk === n} onClick={() => update({ bhk: f.bhk === n ? '' : n })}>{n === 4 ? '4+' : n} BHK</Chip>
            ))}
          </div>
        </fieldset>

        <fieldset className="field">
          <legend>Bathrooms</legend>
          <div className="chips">
            {[1, 2, 3, 4].map((n) => (
              <Chip key={n} active={f.bath === n} onClick={() => update({ bath: f.bath === n ? '' : n })}>{n}+</Chip>
            ))}
          </div>
        </fieldset>

        <fieldset className="field">
          <legend>Area (sq ft)</legend>
          <div className="range-row">
            <input type="number" min="0" inputMode="numeric" aria-label="Minimum area" placeholder="Min" value={f.minArea} onChange={(e) => update({ minArea: e.target.value })} />
            <span aria-hidden="true">to</span>
            <input type="number" min="0" inputMode="numeric" aria-label="Maximum area" placeholder="Max" value={f.maxArea} onChange={(e) => update({ maxArea: e.target.value })} />
          </div>
        </fieldset>

        <fieldset className="field">
          <legend>Furnishing</legend>
          {furnishingOptions.map((o) => (
            <label key={o} className="check">
              <input type="checkbox" checked={f.furnishing.includes(o)} onChange={() => toggleIn('furnishing', o)} /> {o}
            </label>
          ))}
        </fieldset>

        <fieldset className="field">
          <legend>Availability</legend>
          {availabilityOptions.map((o) => (
            <label key={o} className="check">
              <input type="checkbox" checked={f.availability.includes(o)} onChange={() => toggleIn('availability', o)} /> {o}
            </label>
          ))}
        </fieldset>
      </div>

      <div className="filters-foot">
        <button type="button" className="btn" onClick={onClose}>
          Show {resultCount} {resultCount === 1 ? 'property' : 'properties'}
        </button>
      </div>
    </aside>
  )
}
