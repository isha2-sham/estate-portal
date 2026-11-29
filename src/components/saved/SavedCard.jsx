import { useState } from 'react'
import { Link } from 'react-router-dom'
import { formatPrice } from '../../data/properties.js'
import { useApp } from '../../context/AppContext.jsx'

export default function SavedCard({ property: p }) {
  const { toggleFavorite, compareList, toggleCompare, MAX_COMPARE, notes, setNote } = useApp()
  const note = notes[p.id] || ''
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(note)
  const inCompare = compareList.includes(p.id)
  const full = !inCompare && compareList.length >= MAX_COMPARE

  const save = () => { setNote(p.id, draft); setEditing(false) }

  return (
    <article className="saved-card">
      <Link to={`/properties/${p.id}`} className="saved-img"><img src={p.images[0]} alt={p.title} loading="lazy" /></Link>

      <div className="saved-body">
        <div className="saved-top">
          <p className="card-price">{formatPrice(p.price, p.listingType)}</p>
          <span className="tag tag-soft">{p.listingType === 'Buy' ? 'For sale' : 'For rent'}</span>
        </div>
        <h3 className="card-title"><Link to={`/properties/${p.id}`}>{p.title}</Link></h3>
        <p className="card-loc">{p.locality}, {p.location}</p>
        <ul className="specs">
          <li>{p.bhk > 0 ? `${p.bhk} Bed` : p.category}</li>
          {p.bathrooms > 0 && <li>{p.bathrooms} Bath</li>}
          <li>{p.area.toLocaleString('en-IN')} sq ft</li>
          <li>{p.availability}</li>
        </ul>

        <div className="note-box">
          {editing ? (
            <>
              <label htmlFor={`note-${p.id}`} className="sr-only">Note for {p.title}</label>
              <textarea id={`note-${p.id}`} rows="2" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="e.g. Good light, ask about parking" maxLength={200} autoFocus />
              <div className="note-actions">
                <button type="button" className="btn btn-sm" onClick={save}>Save note</button>
                <button type="button" className="link-btn small" onClick={() => { setDraft(note); setEditing(false) }}>Cancel</button>
              </div>
            </>
          ) : note ? (
            <p className="note-text"><strong>Note:</strong> {note} <button type="button" className="link-btn small" onClick={() => { setDraft(note); setEditing(true) }}>Edit</button></p>
          ) : (
            <button type="button" className="link-btn small" onClick={() => { setDraft(''); setEditing(true) }}>+ Add a note</button>
          )}
        </div>

        <div className="saved-actions">
          <Link to={`/inquiry/${p.id}`} className="btn btn-sm">Inquire</Link>
          <Link to={`/inquiry/${p.id}?tab=visit`} className="btn btn-sm btn-outline">Book visit</Link>
          <button type="button" className={'btn btn-sm btn-outline' + (inCompare ? ' is-on' : '')} aria-pressed={inCompare} disabled={full} title={full ? `You can compare up to ${MAX_COMPARE} properties` : ''} onClick={() => toggleCompare(p.id)}>
            {inCompare ? '✓ Comparing' : '+ Compare'}
          </button>
          <button type="button" className="link-btn small remove" onClick={() => toggleFavorite(p)}>Remove</button>
        </div>
      </div>
    </article>
  )
}
