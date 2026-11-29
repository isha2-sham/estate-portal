import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useMeta } from '../../hooks/useApi.js'
import { PRICE_OPTIONS, priceLabel, buildSearchUrl } from '../../utils/filters.js'

const POPULAR = [
  { label: 'Flats in Mumbai', params: { location: 'Mumbai', category: 'Apartment' } },
  { label: 'Villas in Bengaluru', params: { location: 'Bengaluru', category: 'Villa' } },
  { label: 'Rentals in Hyderabad', params: { location: 'Hyderabad', listingType: 'Rent' } },
  { label: 'Offices in Gurugram', params: { location: 'Gurugram', category: 'Office', listingType: 'Rent' } },
  { label: 'Plots in Jaipur', params: { location: 'Jaipur', category: 'Plot' } },
]

export default function SearchBanner() {
  const navigate = useNavigate()
  const meta = useMeta()
  const { locations } = meta
  const [mode, setMode] = useState('Buy')
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('')
  const [maxPrice, setMaxPrice] = useState('')

  const places = useMemo(() => [...new Set([...meta.locations, ...meta.localities])].sort(), [meta])
  const groups = useMemo(() => Object.entries(meta.categoriesByType), [meta])

  const submit = (e) => {
    e.preventDefault()
    const text = query.trim()
    const city = locations.find((l) => l.toLowerCase() === text.toLowerCase())
    navigate(buildSearchUrl({ listingType: mode === 'Rent' ? 'Rent' : '', location: city || '', q: city ? '' : text, category, maxPrice }))
  }

  return (
    <div className="search-card">
      <div className="segmented" role="group" aria-label="Buy or rent">
        {['Buy', 'Rent'].map((m) => (
          <button key={m} type="button" className={mode === m ? 'on' : ''} aria-pressed={mode === m} onClick={() => { setMode(m); setMaxPrice('') }}>{m === 'Buy' ? 'Buy' : 'Rent'}</button>
        ))}
      </div>

      <form className="search-form" onSubmit={submit} role="search">
        <div className="field grow">
          <label htmlFor="hs-q">City, locality or keyword</label>
          <input id="hs-q" type="search" list="place-options" placeholder="Try Powai, Jaipur or villa" value={query} onChange={(e) => setQuery(e.target.value)} autoComplete="off" />
          <datalist id="place-options">{places.map((p) => <option key={p} value={p} />)}</datalist>
        </div>
        <div className="field">
          <label htmlFor="hs-cat">Property type</label>
          <select id="hs-cat" value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">All types</option>
            {groups.map(([type, cats]) => (
              <optgroup key={type} label={type}>{cats.map((c) => <option key={c} value={c}>{c}</option>)}</optgroup>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="hs-budget">{mode === 'Rent' ? 'Max rent' : 'Max budget'}</label>
          <select id="hs-budget" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)}>
            <option value="">No limit</option>
            {PRICE_OPTIONS[mode].map((v) => <option key={v} value={v}>Up to {priceLabel(v, mode)}</option>)}
          </select>
        </div>
        <button type="submit" className="btn search-btn">Search</button>
      </form>

      <div className="popular-searches">
        <span>Popular:</span>
        {POPULAR.map((s) => <Link key={s.label} to={buildSearchUrl(s.params)}>{s.label}</Link>)}
      </div>
    </div>
  )
}
