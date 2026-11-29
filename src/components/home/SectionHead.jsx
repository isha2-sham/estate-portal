import { Link } from 'react-router-dom'

export default function SectionHead({ id, title, subtitle, to, linkLabel, children }) {
  return (
    <div className="section-head">
      <div>
        <h2 id={id}>{title}</h2>
        {subtitle && <p className="muted">{subtitle}</p>}
      </div>
      {children}
      {to && <Link to={to} className="see-all">{linkLabel || 'View all'} <span aria-hidden="true">→</span></Link>}
    </div>
  )
}
