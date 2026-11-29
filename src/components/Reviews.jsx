import { useState } from 'react'
import { api } from '../api/client.js'
import { useAsync } from '../hooks/useApi.js'
import { getRatingBreakdown } from '../data/details.js'

export const Stars = ({ value }) => (
  <span className="stars" role="img" aria-label={`${value} out of 5`}>
    {'★'.repeat(Math.round(value))}<span className="off">{'★'.repeat(5 - Math.round(value))}</span>
  </span>
)

const timeAgo = (iso) => {
  const mins = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000))
  if (mins < 2) return 'Just now'
  if (mins < 60) return `${mins} minutes ago`
  const hrs = Math.round(mins / 60)
  if (hrs < 24) return `${hrs} hour${hrs > 1 ? 's' : ''} ago`
  const days = Math.round(hrs / 24)
  if (days < 14) return `${days} day${days > 1 ? 's' : ''} ago`
  const weeks = Math.round(days / 7)
  return weeks < 9 ? `${weeks} weeks ago` : new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

export default function Reviews({ property: p }) {
  const { data, error: loadError, reload } = useAsync(() => api.getReviews(p.id), [p.id])
  const [added, setAdded] = useState([]) // reviews posted in this session, shown immediately
  const [summary, setSummary] = useState({ rating: p.rating, reviewCount: p.reviewCount })
  const [form, setForm] = useState({ name: '', rating: 5, text: '' })
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)
  const [sending, setSending] = useState(false)
  const breakdown = getRatingBreakdown({ ...p, rating: summary.rating })
  const list = [...added, ...(data?.items || []).filter((r) => !added.some((a) => a.id === r.id))]

  const submit = async (e) => {
    e.preventDefault()
    if (form.name.trim().length < 2) return setError('Please enter your name.')
    if (form.text.trim().length < 10) return setError('Please write at least 10 characters.')
    setSending(true); setError('')
    try {
      const res = await api.addReview(p.id, { name: form.name.trim(), rating: Number(form.rating), text: form.text.trim() })
      setAdded((a) => [res.review, ...a])
      setSummary({ rating: res.rating, reviewCount: res.reviewCount })
      setForm({ name: '', rating: 5, text: '' })
      setDone(true)
    } catch (err) {
      setError(err.message)
    } finally {
      setSending(false)
    }
  }
  const set = (k) => (e) => { setForm({ ...form, [k]: e.target.value }); setDone(false) }

  return (
    <div className="reviews">
      <div className="rating-summary">
        <div className="rating-big">
          <strong>{summary.rating.toFixed(1)}</strong>
          <Stars value={summary.rating} />
          <span className="muted">{summary.reviewCount} reviews</span>
        </div>
        <ul className="rating-bars">
          {breakdown.map((b) => (
            <li key={b.label}>
              <span>{b.label}</span>
              <div className="bar" aria-hidden="true"><i style={{ width: `${(b.value / 5) * 100}%` }} /></div>
              <strong>{b.value.toFixed(1)}</strong>
            </li>
          ))}
        </ul>
      </div>

      {loadError && !data && (
        <p className="form-error" role="alert">Could not load reviews. <button type="button" className="link-btn" onClick={reload}>Try again</button></p>
      )}
      <ul className="review-list">
        {list.map((r) => (
          <li key={r.id} className="review">
            <div className="review-head">
              <span className="avatar" aria-hidden="true">{r.name[0]}</span>
              <div>
                <strong>{r.name}</strong>
                <div className="muted small">{timeAgo(r.createdAt)}</div>
              </div>
              <Stars value={r.rating} />
            </div>
            <p>{r.text}</p>
          </li>
        ))}
      </ul>
      {data && list.length === 0 && <p className="muted">No reviews yet. Be the first to share your experience.</p>}

      <form className="review-form" onSubmit={submit} noValidate>
        <h3>Write a review</h3>
        <div className="form-row">
          <div className="field">
            <label htmlFor="rv-name">Your name</label>
            <input id="rv-name" type="text" value={form.name} onChange={set('name')} />
          </div>
          <div className="field">
            <label htmlFor="rv-rating">Rating</label>
            <select id="rv-rating" value={form.rating} onChange={set('rating')}>
              {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} star{n > 1 ? 's' : ''}</option>)}
            </select>
          </div>
        </div>
        <div className="field">
          <label htmlFor="rv-text">Your experience</label>
          <textarea id="rv-text" rows="3" value={form.text} onChange={set('text')} />
        </div>
        {error && <p className="form-error" role="alert">{error}</p>}
        {done && <p className="form-ok" role="status">Thanks, your review was saved.</p>}
        <button type="submit" className="btn" disabled={sending}>{sending ? 'Submitting…' : 'Submit review'}</button>
      </form>
    </div>
  )
}
