import DetailsFields from './DetailsFields.jsx'

export const QUICK_MESSAGES = [
  'Is the price negotiable?',
  'Can you share the legal documents and RERA details?',
  'What are the monthly maintenance charges?',
  'Which schools and hospitals are nearby?',
  'Is a home loan available for this property?',
]
export const CALLBACK_WINDOWS = ['Morning (9 AM to 12 PM)', 'Afternoon (12 PM to 4 PM)', 'Evening (4 PM to 8 PM)']

export default function ContactPanel({ agent, property, details, errors, onDetail, window: win, onWindow, onCallback, onQuickMessage, sending, serverError }) {
  const phone = agent.phone.replace(/\s/g, '')
  const wa = `https://wa.me/${agent.phone.replace(/\D/g, '')}?text=${encodeURIComponent(`Hi ${agent.name.split(' ')[0]}, I'm interested in "${property.title}" (ID NF-${String(property.id).padStart(5, '0')}).`)}`

  return (
    <div className="contact-panel">
      <div className="agent-big">
        <img src={agent.photo} alt="" width="64" height="64" />
        <div>
          <strong>{agent.name}</strong>
          <div className="muted small">★ {agent.rating} · {agent.deals} deals closed</div>
          <div className="muted small">Usually replies within 2 hours, 9 AM to 8 PM</div>
        </div>
      </div>

      <div className="contact-actions">
        <a className="btn" href={`tel:${phone}`}>Call {agent.phone}</a>
        <a className="btn btn-outline" href={wa} target="_blank" rel="noreferrer">WhatsApp</a>
        <a className="btn btn-outline" href={`mailto:${agent.email}?subject=${encodeURIComponent(`Enquiry: ${property.title}`)}`}>Email</a>
      </div>

      <h3>Quick questions</h3>
      <p className="muted small">Pick one to start your inquiry with it.</p>
      <div className="chips">
        {QUICK_MESSAGES.map((q) => <button key={q} type="button" className="chip" onClick={() => onQuickMessage(q)}>{q}</button>)}
      </div>

      <form className="callback" onSubmit={onCallback} noValidate>
        <h3>Request a callback</h3>
        <DetailsFields prefix="cb" values={details} errors={errors} onChange={onDetail} fields={['name', 'phone']} />
        <div className="field">
          <label htmlFor="cb-window">Best time to call</label>
          <select id="cb-window" value={win} onChange={(e) => onWindow(e.target.value)}>
            {CALLBACK_WINDOWS.map((w) => <option key={w}>{w}</option>)}
          </select>
        </div>
        {serverError && <p className="notice err" role="alert">{serverError}</p>}
        <button type="submit" className="btn" disabled={sending}>{sending ? 'Sending…' : 'Request callback'}</button>
      </form>
    </div>
  )
}
