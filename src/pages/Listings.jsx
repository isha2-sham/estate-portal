import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { api } from '../api/client.js'
import { useAsync } from '../hooks/useApi.js'
import { useApp } from '../context/AppContext.jsx'
import { parseFilters, toApiParams, activeChips, PAGE_SIZE, SORT_OPTIONS } from '../utils/filters.js'
import PropertyCard from '../components/PropertyCard.jsx'
import FilterPanel from '../components/FilterPanel.jsx'
import Pagination from '../components/Pagination.jsx'
import '../styles/listings.css'

export default function Listings() {
  const [searchParams, setSearchParams] = useSearchParams()
  const { compareList, logActivity } = useApp()
  const [drawerOpen, setDrawerOpen] = useState(false)

  const f = useMemo(() => parseFilters(searchParams), [searchParams])

  // Merge changes into the URL. Empty or default values are removed to keep links short.
  const update = useCallback((changes) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev)
      Object.entries(changes).forEach(([k, v]) => {
        const empty =
          v === '' || v == null || (Array.isArray(v) && v.length === 0) ||
          (k === 'sort' && v === 'relevance') || (k === 'listingType' && v === 'Buy') || (k === 'page' && v === 1)
        if (empty) next.delete(k)
        else next.set(k, Array.isArray(v) ? v.join(',') : String(v))
      })
      if (!('page' in changes)) next.delete('page') // any filter change goes back to page 1
      return next
    }, { replace: !('page' in changes) })
  }, [setSearchParams])

  const chips = activeChips(f)
  const hasFilters = chips.length > 0

  const clearAll = () => {
    const keep = {}
    if (f.listingType === 'Rent') keep.listingType = 'Rent'
    if (f.sort !== 'relevance') keep.sort = f.sort
    setSearchParams(keep, { replace: true })
  }

  // Filtering, sorting and paging run in MongoDB; the page just asks the API.
  const query = JSON.stringify(toApiParams(f))
  const { data, loading, error, reload } = useAsync(() => api.listProperties(JSON.parse(query)), [query])
  const visible = data?.items ?? []
  const total = data?.total ?? 0
  const totalPages = data?.pages ?? 1
  const page = data?.page ?? f.page

  // If the URL asks for a page that no longer exists (e.g. after filtering), jump to the last one.
  useEffect(() => {
    if (data && f.page > data.pages) update({ page: data.pages })
  }, [data, f.page, update])

  const goToPage = (n) => {
    update({ page: n })
    window.scrollTo({ top: 0 })
  }

  // Record searches and filter use for the AI behavior dashboard (Task 5).
  const signature = JSON.stringify([f.q, f.location, f.type, f.category, f.bhk, f.bath, f.minPrice, f.maxPrice, f.minArea, f.maxArea, f.furnishing, f.availability])
  useEffect(() => {
    if (!hasFilters) return
    const timer = setTimeout(() => {
      if (f.location) logActivity({ type: 'search', location: f.location })
      logActivity({
        type: 'filter',
        location: f.location || undefined,
        propertyType: f.category || f.type || undefined,
        listingType: f.listingType,
        filters: chips.map((c) => c.label),
      })
    }, 1200)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature])

  // Close the mobile filter drawer with Escape.
  useEffect(() => {
    if (!drawerOpen) return
    const onKey = (e) => e.key === 'Escape' && setDrawerOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [drawerOpen])

  const heading = `${f.listingType === 'Rent' ? 'Properties for rent' : 'Properties for sale'}${f.location ? ` in ${f.location}` : ''}`

  return (
    <div className="container listing-page">
      <div className="listing-top">
        <div>
          <h1>{heading}</h1>
          <p className="muted" aria-live="polite">
            {!data ? (error ? 'Could not load properties' : 'Loading properties…') : total === 0 ? 'No properties found' : `Showing ${(page - 1) * PAGE_SIZE + 1} to ${Math.min(page * PAGE_SIZE, total)} of ${total} properties`}
          </p>
        </div>

        <div className="listing-controls">
          <div className="segmented" role="group" aria-label="Buy or rent">
            {['Buy', 'Rent'].map((t) => (
              <button
                key={t}
                type="button"
                className={f.listingType === t ? 'on' : ''}
                aria-pressed={f.listingType === t}
                onClick={() => update({ listingType: t, minPrice: '', maxPrice: '' })}
              >
                {t}
              </button>
            ))}
          </div>
          <label className="sort">
            <span>Sort by</span>
            <select value={f.sort} onChange={(e) => update({ sort: e.target.value })}>
              {SORT_OPTIONS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </label>
          <button type="button" className="btn btn-outline filter-toggle" onClick={() => setDrawerOpen(true)}>
            Filters{hasFilters ? ` (${chips.length})` : ''}
          </button>
        </div>
      </div>

      <div className="listing-layout">
        {drawerOpen && <div className="drawer-overlay" onClick={() => setDrawerOpen(false)} />}
        <FilterPanel
          f={f}
          update={update}
          clearAll={clearAll}
          resultCount={total}
          open={drawerOpen}
          onClose={() => setDrawerOpen(false)}
          hasFilters={hasFilters}
        />

        <section className="results" aria-label="Search results" aria-busy={loading}>
          {hasFilters && (
            <ul className="active-chips" aria-label="Active filters">
              {chips.map((c, i) => (
                <li key={`${c.label}-${i}`}>
                  <button type="button" className="chip-remove" onClick={() => update(c.changes)} aria-label={`Remove filter ${c.label}`}>
                    {c.label} <span aria-hidden="true">×</span>
                  </button>
                </li>
              ))}
              <li><button type="button" className="link-btn" onClick={clearAll}>Clear all</button></li>
            </ul>
          )}

          {error && !data ? (
            <div className="empty" role="alert">
              <h2>We could not load properties</h2>
              <p className="muted">{error.message}</p>
              <button type="button" className="btn" onClick={reload}>Try again</button>
            </div>
          ) : !data ? (
            <div className="card-grid" aria-hidden="true">
              {Array.from({ length: PAGE_SIZE }, (_, i) => <div key={i} className="card skeleton" />)}
            </div>
          ) : visible.length > 0 ? (
            <div className="card-grid">
              {visible.map((p) => <PropertyCard key={p.id} property={p} />)}
            </div>
          ) : (
            <div className="empty">
              <h2>No properties match these filters</h2>
              <p className="muted">Try widening your budget or area, or remove a filter to see more homes.</p>
              <button type="button" className="btn" onClick={clearAll}>Clear all filters</button>
            </div>
          )}

          <Pagination page={page} totalPages={totalPages} onChange={goToPage} />
        </section>
      </div>

      {compareList.length > 0 && (
        <div className="compare-bar" role="status">
          <span>{compareList.length} selected to compare</span>
          <Link to="/compare" className="btn btn-sm">Compare now</Link>
        </div>
      )}
    </div>
  )
}
