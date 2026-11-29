import { useEffect, useMemo, useState } from 'react'
import { api } from '../../api/client.js'
import { SLOTS, getNextDays, formatVisit } from '../../utils/schedule.js'

export default function VisitPicker({ propertyId, value, onChange, errors, refreshKey = 0 }) {
  const days = useMemo(() => getNextDays(7), [])
  const [booked, setBooked] = useState([])
  const [checking, setChecking] = useState(false)

  // Ask the server which slots other visitors have already taken for the chosen date.
  useEffect(() => {
    if (!value.date) { setBooked([]); return }
    let live = true
    setChecking(true)
    api.getSlots(propertyId, value.date)
      .then((r) => { if (live) { setBooked(r.booked); if (value.slot && r.booked.includes(value.slot)) onChange({ slot: '' }) } })
      .catch(() => { if (live) setBooked([]) })
      .finally(() => { if (live) setChecking(false) })
    return () => { live = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [propertyId, value.date, refreshKey])

  return (
    <div className="visit-picker">
      <fieldset className="field">
        <legend>1. Choose a date</legend>
        <div className="date-grid">
          {days.map((d) => (
            <button key={d.iso} type="button" className={'date-btn' + (value.date === d.iso ? ' on' : '')} aria-pressed={value.date === d.iso} onClick={() => onChange({ date: d.iso })}>
              <span>{d.weekday}</span><strong>{d.day}</strong><span>{d.month}</span>
            </button>
          ))}
        </div>
        {errors.date && <p className="field-error" role="alert">{errors.date}</p>}
      </fieldset>

      <fieldset className="field">
        <legend>2. Choose a time</legend>
        {value.date ? (
          <div className="slot-grid" aria-busy={checking}>
            {SLOTS.map((s) => {
              const taken = booked.includes(s)
              return (
                <button key={s} type="button" className={'slot-btn' + (value.slot === s ? ' on' : '')} disabled={taken || checking} aria-pressed={value.slot === s} onClick={() => onChange({ slot: s })}>
                  {s}{taken && <small>Booked</small>}
                </button>
              )
            })}
          </div>
        ) : (
          <p className="muted small">Pick a date to see available times.</p>
        )}
        {errors.slot && <p className="field-error" role="alert">{errors.slot}</p>}
      </fieldset>

      <div className="form-row">
        <fieldset className="field">
          <legend>3. Visit type</legend>
          <div className="chips">
            {['In person', 'Video call'].map((m) => (
              <button key={m} type="button" className={'chip' + (value.mode === m ? ' on' : '')} aria-pressed={value.mode === m} onClick={() => onChange({ mode: m })}>{m}</button>
            ))}
          </div>
        </fieldset>
        <div className="field">
          <label htmlFor="visit-people">People visiting</label>
          <select id="visit-people" value={value.visitors} onChange={(e) => onChange({ visitors: Number(e.target.value) })}>
            {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
        </div>
      </div>

      <div className="field">
        <label htmlFor="visit-note">Anything the agent should know? (optional)</label>
        <textarea id="visit-note" rows="2" value={value.note} onChange={(e) => onChange({ note: e.target.value })} placeholder="e.g. I would like to see the parking area too." />
      </div>

      {value.date && value.slot && (
        <p className="selection-summary" role="status">
          Selected: <strong>{formatVisit(value.date, value.slot)}</strong> · {value.mode} · {value.visitors} {value.visitors === 1 ? 'person' : 'people'}
        </p>
      )}
    </div>
  )
}
