import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { usePropertiesByIds } from '../hooks/useApi.js'
import { useApp } from '../context/AppContext.jsx'
import { isActive, todayISO } from '../utils/schedule.js'
import SavedCard from '../components/saved/SavedCard.jsx'
import InquiryCard from '../components/saved/InquiryCard.jsx'
import '../styles/inquiry.css'

const SORTS = [['recent', 'Recently saved'], ['priceAsc', 'Price: low to high'], ['priceDesc', 'Price: high to low']]
const KIND_FILTERS = [['all', 'All'], ['inquiry', 'Inquiries'], ['visit', 'Site visits'], ['callback', 'Callbacks']]

export default function Saved() {
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') === 'inquiries' ? 'inquiries' : 'saved'
  const { favorites, clearFavorites, compareList, inquiries, cancelInquiry, removeInquiry, status } = useApp()
  const { map, loading: loadingProps } = usePropertiesByIds(favorites)
  const [listing, setListing] = useState('All')
  const [sort, setSort] = useState('recent')
  const [kind, setKind] = useState('all')

  const saved = useMemo(() => {
    let list = [...favorites].reverse().map((id) => map[id]).filter(Boolean)
    if (listing !== 'All') list = list.filter((p) => p.listingType === listing)
    if (sort === 'priceAsc') list.sort((a, b) => a.price - b.price)
    if (sort === 'priceDesc') list.sort((a, b) => b.price - a.price)
    return list
  }, [favorites, map, listing, sort])

  const today = todayISO()
  const stats = {
    inquiries: inquiries.filter((i) => i.kind === 'inquiry').length,
    visits: inquiries.filter((i) => i.kind === 'visit' && isActive(i) && i.visit.date >= today).length,
    callbacks: inquiries.filter((i) => i.kind === 'callback' && isActive(i)).length,
  }
  const shownInquiries = inquiries.filter((i) => kind === 'all' || i.kind === kind)

  const confirmClear = () => { if (window.confirm('Remove all saved properties?')) clearFavorites() }
  const setTab = (t) => setParams(t === 'saved' ? {} : { tab: t }, { replace: true })

  return (
    <div className="container page saved-page">
      <div className="compare-top">
        <div>
          <h1>My saved properties</h1>
          <p className="muted">Keep track of the homes you like, your notes, inquiries and site visits.</p>
        </div>
        {compareList.length > 0 && <Link to="/compare" className="btn btn-outline btn-sm">Compare ({compareList.length})</Link>}
      </div>

      <div className="tabs" role="tablist" aria-label="Saved sections">
        <button type="button" role="tab" aria-selected={tab === 'saved'} className={tab === 'saved' ? 'on' : ''} onClick={() => setTab('saved')}>Saved properties <span className="count">{favorites.length}</span></button>
        <button type="button" role="tab" aria-selected={tab === 'inquiries'} className={tab === 'inquiries' ? 'on' : ''} onClick={() => setTab('inquiries')}>Inquiries and visits <span className="count">{inquiries.length}</span></button>
      </div>

      {tab === 'saved' && (
        <section aria-label="Saved properties">
          {favorites.length === 0 && status === 'loading' ? (
            <p className="muted" aria-live="polite">Loading…</p>
          ) : favorites.length === 0 ? (
            <div className="empty">
              <h2>No saved properties yet</h2>
              <p className="muted">Tap the ♥ on any property to keep it here.</p>
              <Link to="/properties" className="btn">Browse properties</Link>
            </div>
          ) : (
            <>
              <div className="saved-toolbar">
                <div className="chips" role="group" aria-label="Filter by listing type">
                  {['All', 'Buy', 'Rent'].map((t) => <button key={t} type="button" className={'chip' + (listing === t ? ' on' : '')} aria-pressed={listing === t} onClick={() => setListing(t)}>{t === 'Buy' ? 'For sale' : t === 'Rent' ? 'For rent' : 'All'}</button>)}
                </div>
                <label className="sort"><span>Sort by</span>
                  <select value={sort} onChange={(e) => setSort(e.target.value)}>{SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
                </label>
                <button type="button" className="link-btn small remove" onClick={confirmClear}>Remove all</button>
              </div>
              {saved.length === 0 && loadingProps ? (
                <p className="muted" aria-live="polite">Loading your saved properties…</p>
              ) : saved.length === 0 ? (
                <p className="muted">No saved properties match this filter.</p>
              ) : (
                <div className="saved-list">{saved.map((p) => <SavedCard key={p.id} property={p} />)}</div>
              )}
            </>
          )}
        </section>
      )}

      {tab === 'inquiries' && (
        <section aria-label="Inquiries and visits">
          <ul className="stat-row">
            <li><strong>{stats.inquiries}</strong><span>Inquiries sent</span></li>
            <li><strong>{stats.visits}</strong><span>Upcoming visits</span></li>
            <li><strong>{stats.callbacks}</strong><span>Callbacks requested</span></li>
          </ul>

          {inquiries.length === 0 ? (
            <div className="empty">
              <h2>No inquiries yet</h2>
              <p className="muted">When you send an inquiry or book a site visit, it will be tracked here.</p>
              <Link to="/properties" className="btn">Find a property</Link>
            </div>
          ) : (
            <>
              <div className="chips" role="group" aria-label="Filter by type" style={{ marginBottom: '1rem' }}>
                {KIND_FILTERS.map(([k, l]) => <button key={k} type="button" className={'chip' + (kind === k ? ' on' : '')} aria-pressed={kind === k} onClick={() => setKind(k)}>{l}</button>)}
              </div>
              {shownInquiries.length === 0 ? (
                <p className="muted">Nothing in this category yet.</p>
              ) : (
                <ul className="inq-list">
                  {shownInquiries.map((i) => (
                    <InquiryCard key={i.id} entry={i} onCancel={cancelInquiry} onRemove={removeInquiry} />
                  ))}
                </ul>
              )}
            </>
          )}
        </section>
      )}
    </div>
  )
}
