import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { formatVisit } from '../../utils/schedule.js'

const TITLES = { inquiry: 'Inquiry sent', visit: 'Site visit requested', callback: 'Callback requested' }
const NEXT = {
  inquiry: ['The agent receives your message right away.', 'Expect a reply by your preferred contact method within 24 hours.', 'You can track this under Saved, then Inquiries and visits.'],
  visit: ['The agent will confirm your slot by phone or email.', 'You can reschedule or cancel from Inquiries and visits.', 'Carry a photo ID for in-person visits.'],
  callback: ['The agent will call you in your chosen time window.', 'Keep your phone handy.', 'You can track this under Inquiries and visits.'],
}

export default function InquiryConfirmation({ entry, onReset }) {
  const head = useRef(null)
  useEffect(() => { head.current?.focus(); window.scrollTo(0, 0) }, [])

  const rows = [
    ['Reference', entry.ref],
    ['Property', entry.propertyTitle],
    ['Status', entry.status],
    entry.kind === 'visit' && ['Visit', `${formatVisit(entry.visit.date, entry.visit.slot)} · ${entry.visit.mode} · ${entry.visit.visitors} ${entry.visit.visitors === 1 ? 'person' : 'people'}`],
    entry.kind === 'callback' && ['Call window', entry.callbackWindow],
    ['Name', entry.name],
    entry.email && ['Email', entry.email],
    ['Mobile', entry.phone],
    entry.contactMethod && ['Preferred contact', entry.contactMethod],
    entry.message && [entry.kind === 'visit' ? 'Note' : 'Message', entry.message],
  ].filter(Boolean)

  return (
    <div className="confirmation">
      <div className="check-badge" aria-hidden="true">✓</div>
      <h2 ref={head} tabIndex={-1}>{TITLES[entry.kind]}</h2>
      <p className="muted">Reference <strong>{entry.ref}</strong>. We have saved a copy for you.</p>

      <dl className="summary-list">
        {rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
      </dl>

      <h3>What happens next</h3>
      <ul className="next-steps">{NEXT[entry.kind].map((s) => <li key={s}>{s}</li>)}</ul>

      <div className="confirm-actions">
        <Link to="/saved?tab=inquiries" className="btn">View my inquiries</Link>
        <Link to={`/properties/${entry.propertyId}`} className="btn btn-outline">Back to property</Link>
        <button type="button" className="link-btn" onClick={onReset}>Send another request</button>
      </div>
    </div>
  )
}
