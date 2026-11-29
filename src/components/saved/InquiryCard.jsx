import { Link } from 'react-router-dom'
import { formatVisit, isActive } from '../../utils/schedule.js'

const KIND = { inquiry: 'Inquiry', visit: 'Site visit', callback: 'Callback' }
const statusClass = (s) => (s === 'Cancelled' || s === 'Rescheduled' ? 'st-off' : s === 'Pending confirmation' ? 'st-wait' : 'st-ok')

export default function InquiryCard({ entry, onCancel, onRemove }) {
  const active = isActive(entry)
  const when = new Date(entry.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })

  return (
    <li className={'inq-card' + (active ? '' : ' inactive')}>
      {entry.propertyImage && <Link to={`/properties/${entry.propertyId}`}><img src={entry.propertyImage} alt="" loading="lazy" /></Link>}
      <div className="inq-body">
        <div className="inq-top">
          <span className="tag tag-soft">{KIND[entry.kind]}</span>
          <span className={'status ' + statusClass(entry.status)}>{entry.status}</span>
          <span className="muted small inq-ref">{entry.ref} · {when}</span>
        </div>
        <h3><Link to={`/properties/${entry.propertyId}`}>{entry.propertyTitle}</Link></h3>

        {entry.kind === 'visit' && (
          <p className="inq-visit">
            <strong>{formatVisit(entry.visit.date, entry.visit.slot)}</strong> · {entry.visit.mode} · {entry.visit.visitors} {entry.visit.visitors === 1 ? 'person' : 'people'}
          </p>
        )}
        {entry.kind === 'callback' && <p className="inq-visit"><strong>Call window:</strong> {entry.callbackWindow}</p>}
        {entry.message && entry.kind === 'inquiry' && <p className="inq-msg">“{entry.message.length > 140 ? `${entry.message.slice(0, 140)}…` : entry.message}”</p>}

        <div className="saved-actions">
          <Link to={`/properties/${entry.propertyId}`} className="btn btn-sm btn-outline">View property</Link>
          {entry.kind === 'visit' && active && <Link to={`/inquiry/${entry.propertyId}?tab=visit`} className="btn btn-sm btn-outline">Reschedule</Link>}
          {active && entry.kind !== 'inquiry' && <button type="button" className="link-btn small remove" onClick={() => onCancel(entry.id)}>Cancel</button>}
          {!active && <button type="button" className="link-btn small remove" onClick={() => onRemove(entry.id)}>Delete from list</button>}
        </div>
      </div>
    </li>
  )
}
