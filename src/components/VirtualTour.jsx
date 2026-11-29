import { useRef, useState } from 'react'

const ROOMS = {
  Plot: ['Plot view', 'Surroundings', 'Approach road'],
  Office: ['Reception', 'Workspace', 'Pantry'],
  Warehouse: ['Storage floor', 'Loading dock', 'Office'],
  Shop: ['Showroom', 'Entrance', 'Storage'],
}
const DEFAULT_ROOMS = ['Living room', 'Bedroom', 'Kitchen', 'Balcony']
const clamp = (n) => Math.min(1, Math.max(0, n))

export default function VirtualTour({ property: p, onStart }) {
  const rooms = ROOMS[p.category] || DEFAULT_ROOMS
  const [started, setStarted] = useState(false)
  const [room, setRoom] = useState(0)
  const [pos, setPos] = useState(0.5)
  const stage = useRef(null)
  const drag = useRef(null)

  const start = () => { setStarted(true); onStart?.() }
  const pick = (i) => { setRoom(i); setPos(0.5) }

  const down = (e) => {
    drag.current = { x: e.clientX, start: pos }
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const move = (e) => {
    if (!drag.current || !stage.current) return
    const w = stage.current.clientWidth || 1
    setPos(clamp(drag.current.start - (e.clientX - drag.current.x) / (w * 1.2)))
  }
  const up = () => { drag.current = null }
  const key = (e) => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); setPos((v) => clamp(v - 0.08)) }
    if (e.key === 'ArrowRight') { e.preventDefault(); setPos((v) => clamp(v + 0.08)) }
  }

  if (!started) {
    return (
      <div className="tour-poster" style={{ backgroundImage: `url(${p.images[0]})` }}>
        <div className="tour-poster-inner">
          <button type="button" className="tour-play" onClick={start} aria-label="Start virtual tour">▶</button>
          <p className="tour-title">360° virtual tour</p>
          <p className="tour-sub">Preview with sample imagery. A real tour would be provided by the agent.</p>
        </div>
      </div>
    )
  }

  const src = `https://picsum.photos/seed/tour-${p.id}-${room}/1800/600`

  return (
    <div className="tour">
      <div
        ref={stage}
        className="tour-stage"
        tabIndex={0}
        role="group"
        aria-label={`${rooms[room]} 360 degree preview. Drag, or use the left and right arrow keys, to look around.`}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onKeyDown={key}
      >
        <img src={src} alt={`${rooms[room]} panorama`} draggable="false" style={{ transform: `translateX(-${pos * (120 / 220) * 100}%)` }} />
        <span className="tour-hint">Drag to look around</span>
        <span className="tour-room">{rooms[room]}</span>
      </div>
      <div className="tour-controls">
        <div className="chips" role="group" aria-label="Rooms">
          {rooms.map((r, i) => (
            <button key={r} type="button" className={'chip' + (i === room ? ' on' : '')} aria-pressed={i === room} onClick={() => pick(i)}>{r}</button>
          ))}
        </div>
        <button type="button" className="link-btn" onClick={() => setStarted(false)}>Exit tour</button>
      </div>
    </div>
  )
}
