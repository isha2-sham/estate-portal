// Illustrative floor plan drawn as SVG from the property's bedroom/bath count and category.
function buildRooms(p) {
  const cat = p.category
  if (cat === 'Office') {
    return [
      ['Reception', 20, 20, 200, 110, 'public'], ['Cabin', 20, 130, 200, 115, 'private'], ['Conference', 20, 245, 200, 115, 'private'],
      ['Open workspace', 220, 20, 360, 230, 'public'], ['Pantry', 220, 250, 180, 110, 'service'], ['Washroom', 400, 250, 180, 110, 'service'],
    ]
  }
  if (cat === 'Warehouse') {
    return [
      ['Storage floor', 20, 20, 560, 230, 'public'], ['Loading dock', 20, 250, 280, 110, 'outdoor'], ['Office', 300, 250, 160, 110, 'private'], ['Washroom', 460, 250, 120, 110, 'service'],
    ]
  }
  if (cat === 'Shop') {
    return [['Retail floor', 20, 20, 560, 240, 'public'], ['Storage', 20, 260, 280, 100, 'private'], ['Washroom', 300, 260, 280, 100, 'service']]
  }
  const beds = Math.max(1, p.bhk)
  const h = beds === 1 ? 180 : beds === 2 ? 130 : Math.floor(340 / beds)
  const rooms = [['Living room', 20, 20, 240, 200, 'public'], ['Kitchen', 20, 220, 240, 140, 'service']]
  for (let i = 0; i < beds; i++) {
    rooms.push([beds > 1 ? `Bedroom ${i + 1}` : 'Bedroom', 260, 20 + i * h, 220, h, 'private'])
    rooms.push(i < p.bathrooms ? ['Bath', 480, 20 + i * h, 100, h, 'service'] : ['Balcony', 480, 20 + i * h, 100, h, 'outdoor'])
  }
  const used = beds * h
  if (340 - used >= 20) rooms.push(['Balcony / utility', 260, 20 + used, 320, 340 - used, 'outdoor'])
  return rooms
}

export default function FloorPlan({ property: p }) {
  const isPlot = p.category === 'Plot'
  const width = Math.round(Math.sqrt(p.area / 2))
  const depth = Math.round(p.area / width)
  const rooms = isPlot ? [] : buildRooms(p)

  return (
    <figure className="floorplan">
      <svg viewBox="0 0 600 380" role="img" aria-label={`Illustrative floor plan of ${p.title}`}>
        {isPlot ? (
          <>
            <rect x="160" y="40" width="280" height="220" className="room room-public plot-line" />
            <text x="300" y="150" className="room-label">Plot</text>
            <text x="300" y="172" className="room-sub">{p.area.toLocaleString('en-IN')} sq ft</text>
            <text x="300" y="32" className="room-sub">{width} ft</text>
            <text x="140" y="154" className="room-sub" textAnchor="end">{depth} ft</text>
            <rect x="20" y="290" width="560" height="50" className="room room-service" />
            <text x="300" y="320" className="room-label">Approach road</text>
            <rect x="270" y="254" width="60" height="12" className="gate" />
            <text x="300" y="282" className="room-sub">Entry</text>
          </>
        ) : (
          rooms.map(([name, x, y, w, h, kind]) => (
            <g key={`${name}-${x}-${y}`}>
              <rect x={x} y={y} width={w} height={h} className={`room room-${kind}`} />
              <text x={x + w / 2} y={y + h / 2 + 4} className={w < 130 || h < 70 ? 'room-label small' : 'room-label'}>{name}</text>
            </g>
          ))
        )}
        <g transform="translate(560 366)" className="compass" aria-hidden="true">
          <text x="0" y="0">N ↑</text>
        </g>
      </svg>
      <figcaption>
        Illustrative layout for visualisation only, not to scale. Final plans are shared by the agent.
        <span className="legend">
          <i className="sw room-public" /> Living and work
          <i className="sw room-private" /> Bedrooms and cabins
          <i className="sw room-service" /> Kitchen and bath
          <i className="sw room-outdoor" /> Outdoor
        </span>
      </figcaption>
    </figure>
  )
}
