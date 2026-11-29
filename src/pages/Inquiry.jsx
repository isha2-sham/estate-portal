import { useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { formatPrice } from '../data/properties.js'
import { api } from '../api/client.js'
import { useAsync } from '../hooks/useApi.js'
import { useApp } from '../context/AppContext.jsx'
import { validateDetails, loadProfile, saveProfile } from '../utils/validators.js'
import { formatVisit, isActive } from '../utils/schedule.js'
import DetailsFields from '../components/inquiry/DetailsFields.jsx'
import VisitPicker from '../components/inquiry/VisitPicker.jsx'
import ContactPanel, { CALLBACK_WINDOWS } from '../components/inquiry/ContactPanel.jsx'
import InquiryConfirmation from '../components/inquiry/InquiryConfirmation.jsx'
import '../styles/inquiry.css'

const TABS = [['inquiry', 'Send inquiry'], ['visit', 'Schedule site visit'], ['contact', 'Contact agent']]
const METHODS = ['Phone call', 'WhatsApp', 'Email']

export default function Inquiry() {
  const { id } = useParams()
  const { data, error, reload } = useAsync(() => api.getProperty(id), [id])
  const p = data?.property && String(data.property.id) === String(id) ? data.property : null

  if (!p) {
    if (error?.status === 404) {
      return (
        <div className="container page">
          <h1>Property not found</h1>
          <p className="muted">We could not find the property you want to enquire about.</p>
          <Link to="/properties" className="btn">Browse properties</Link>
        </div>
      )
    }
    if (error) {
      return (
        <div className="container page" role="alert">
          <h1>We could not load this property</h1>
          <p className="muted">{error.message}</p>
          <button type="button" className="btn" onClick={reload}>Try again</button>
        </div>
      )
    }
    return <div className="container page"><p className="muted" aria-live="polite">Loading…</p></div>
  }
  return <InquiryPage key={p.id} property={p} />
}

function InquiryPage({ property: p }) {
  const [params, setParams] = useSearchParams()
  const { inquiries, addInquiry } = useApp()
  const agent = p.agent
  const tab = TABS.some(([k]) => k === params.get('tab')) ? params.get('tab') : 'inquiry'

  const [details, setDetails] = useState(loadProfile)
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState(() =>
    `Hi ${agent.name.split(' ')[0]}, I'm interested in "${p.title}" (${formatPrice(p.price, p.listingType)}). Please share more details and the next available time to visit.`)
  const [method, setMethod] = useState('Phone call')
  const [loan, setLoan] = useState(false)
  const [consent, setConsent] = useState(false)
  const [visit, setVisit] = useState({ date: '', slot: '', mode: 'In person', visitors: 1, note: '' })
  const [callWindow, setCallWindow] = useState(CALLBACK_WINDOWS[0])
  const [submitted, setSubmitted] = useState(null)
  const [sending, setSending] = useState(false)
  const [serverError, setServerError] = useState('')
  const [slotsVersion, setSlotsVersion] = useState(0)

  const existingVisit = inquiries.find((i) => i.propertyId === p.id && i.kind === 'visit' && isActive(i))
  const setDetail = (key, value) => { setDetails((d) => ({ ...d, [key]: value })); setErrors((e) => ({ ...e, [key]: undefined })) }
  const switchTab = (t) => { setParams({ tab: t }, { replace: true }); setErrors({}); setServerError('') }

  const contact = () => ({ name: details.name.trim(), email: details.email.trim(), phone: details.phone.trim() })
  const stop = (errs) => { setErrors(errs); return Object.values(errs).some(Boolean) }

  // Sends the request to the API (MongoDB). The server validates again and returns a reference number.
  const send = async (payload) => {
    setSending(true); setServerError('')
    try {
      const entry = await addInquiry({ propertyId: p.id, ...payload })
      saveProfile(details)
      setSubmitted(entry)
    } catch (e) {
      setServerError(e.message)
      if (e.status === 409) { setVisit((v) => ({ ...v, slot: '' })); setSlotsVersion((n) => n + 1) } // slot was taken: refresh availability
    } finally {
      setSending(false)
    }
  }

  const submitInquiry = (e) => {
    e.preventDefault()
    const errs = validateDetails(details)
    if (message.trim().length < 10) errs.message = 'Please write a message of at least 10 characters.'
    if (!consent) errs.consent = 'Please confirm that the agent may contact you.'
    if (stop(errs)) return
    send({ kind: 'inquiry', ...contact(), message: message.trim(), contactMethod: method, loan: p.listingType === 'Buy' && loan })
  }

  const submitVisit = (e) => {
    e.preventDefault()
    const errs = validateDetails(details)
    if (!visit.date) errs.date = 'Please choose a date.'
    else if (!visit.slot) errs.slot = 'Please choose a time.'
    if (stop(errs)) return
    send({ kind: 'visit', ...contact(), message: visit.note.trim(), visit: { date: visit.date, slot: visit.slot, mode: visit.mode, visitors: visit.visitors } })
  }

  const submitCallback = (e) => {
    e.preventDefault()
    const { name, phone } = validateDetails(details)
    if (stop({ name, phone })) return
    const { name: n, phone: ph } = contact()
    send({ kind: 'callback', name: n, phone: ph, callbackWindow: callWindow })
  }

  const quickMessage = (text) => { setMessage(text); switchTab('inquiry') }
  const reset = () => { setSubmitted(null); setErrors({}); setConsent(false); setServerError('') }

  return (
    <div className="container inquiry-page">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <Link to="/">Home</Link> / <Link to="/properties">Properties</Link> / <Link to={`/properties/${p.id}`}>{p.locality}</Link> / <span aria-current="page">Inquiry</span>
      </nav>

      <div className="inquiry-layout">
        <div className="inquiry-main">
          {submitted ? (
            <InquiryConfirmation entry={submitted} onReset={reset} />
          ) : (
            <>
              <h1>Interested in this property?</h1>
              <div className="tabs" role="tablist" aria-label="Inquiry options">
                {TABS.map(([k, label]) => (
                  <button key={k} type="button" role="tab" id={`tab-${k}`} aria-selected={tab === k} aria-controls="tab-panel" className={tab === k ? 'on' : ''} onClick={() => switchTab(k)}>{label}</button>
                ))}
              </div>

              <div id="tab-panel" role="tabpanel" aria-labelledby={`tab-${tab}`} className="tab-panel">
                {tab === 'inquiry' && (
                  <form className="nf-form" onSubmit={submitInquiry} noValidate>
                    <DetailsFields prefix="iq" values={details} errors={errors} onChange={setDetail} />
                    <div className="field">
                      <label htmlFor="iq-message">Your message</label>
                      <textarea id="iq-message" rows="4" value={message} onChange={(e) => { setMessage(e.target.value); setErrors((x) => ({ ...x, message: undefined })) }} aria-invalid={errors.message ? 'true' : undefined} />
                      {errors.message && <p className="field-error" role="alert">{errors.message}</p>}
                    </div>
                    <fieldset className="field">
                      <legend>How should the agent reach you?</legend>
                      <div className="chips">
                        {METHODS.map((m) => <button key={m} type="button" className={'chip' + (method === m ? ' on' : '')} aria-pressed={method === m} onClick={() => setMethod(m)}>{m}</button>)}
                      </div>
                    </fieldset>
                    {p.listingType === 'Buy' && (
                      <label className="check"><input type="checkbox" checked={loan} onChange={(e) => setLoan(e.target.checked)} /> I would like home loan assistance</label>
                    )}
                    <div>
                      <label className="check"><input type="checkbox" checked={consent} onChange={(e) => { setConsent(e.target.checked); setErrors((x) => ({ ...x, consent: undefined })) }} /> I agree that the agent may contact me about this property.</label>
                      {errors.consent && <p className="field-error" role="alert">{errors.consent}</p>}
                    </div>
                    {serverError && <p className="notice err" role="alert">{serverError}</p>}
<button type="submit" className="btn" disabled={sending}>{sending ? 'Sending…' : 'Send inquiry'}</button>
                  </form>
                )}

                {tab === 'visit' && (
                  <form className="nf-form" onSubmit={submitVisit} noValidate>
                    {existingVisit && (
                      <p className="notice" role="status">
                        You already have a visit requested for {formatVisit(existingVisit.visit.date, existingVisit.visit.slot)}. Booking a new time will replace it.
                      </p>
                    )}
                    <VisitPicker propertyId={p.id} refreshKey={slotsVersion} value={visit} errors={errors} onChange={(patch) => { setVisit((v) => ({ ...v, ...patch })); setErrors((x) => ({ ...x, date: undefined, slot: undefined })) }} />
                    <h3>Your details</h3>
                    <DetailsFields prefix="sv" values={details} errors={errors} onChange={setDetail} />
                    {serverError && <p className="notice err" role="alert">{serverError}</p>}
<button type="submit" className="btn" disabled={sending}>{sending ? 'Booking…' : 'Request site visit'}</button>
                  </form>
                )}

                {tab === 'contact' && (
                  <ContactPanel
                    agent={agent}
                    property={p}
                    details={details}
                    errors={errors}
                    onDetail={setDetail}
                    window={callWindow}
                    onWindow={setCallWindow}
                    onCallback={submitCallback}
                    sending={sending}
                    serverError={serverError}
                    onQuickMessage={quickMessage}
                  />
                )}
              </div>
            </>
          )}
        </div>

        <aside className="inquiry-side" aria-label="Property summary">
          <div className="side-card prop-summary">
            <Link to={`/properties/${p.id}`}><img src={p.images[0]} alt="" /></Link>
            <p className="side-price">{formatPrice(p.price, p.listingType)}</p>
            <Link to={`/properties/${p.id}`} className="prop-title">{p.title}</Link>
            <p className="muted small">{p.locality}, {p.location}</p>
            <ul className="specs">
              {p.bhk > 0 && <li>{p.bhk} Bed</li>}
              {p.bathrooms > 0 && <li>{p.bathrooms} Bath</li>}
              <li>{p.area.toLocaleString('en-IN')} sq ft</li>
              <li>{p.availability}</li>
            </ul>
            <p className="small muted">Listed by <strong>{agent.name}</strong></p>
          </div>
        </aside>
      </div>
    </div>
  )
}
