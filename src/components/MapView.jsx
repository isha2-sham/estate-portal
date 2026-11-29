import { getNearby } from '../data/details.js'

export default function MapView({ property: p }) {
  const dLng = 0.012
  const dLat = 0.007
  const bbox = [p.lng - dLng, p.lat - dLat, p.lng + dLng, p.lat + dLat].join(',')
  const embed = `https://www.openstreetmap.org/export/embed.html?bbox=${encodeURIComponent(bbox)}&layer=mapnik&marker=${p.lat}%2C${p.lng}`
  const osm = `https://www.openstreetmap.org/?mlat=${p.lat}&mlon=${p.lng}#map=15/${p.lat}/${p.lng}`
  const google = `https://www.google.com/maps/search/?api=1&query=${p.lat},${p.lng}`

  return (
    <div className="location">
      <div className="map-frame">
        <iframe title={`Map showing ${p.locality}, ${p.location}`} src={embed} loading="lazy" referrerPolicy="no-referrer" />
      </div>
      <div className="location-side">
        <p className="loc-address"><strong>{p.locality}, {p.location}</strong><br /><span className="muted">Exact address is shared after your inquiry.</span></p>
        <h3>Nearby (approximate)</h3>
        <ul className="nearby">
          {getNearby(p).map((n) => (
            <li key={n.name}><span>{n.name}</span><strong>{n.distance}</strong></li>
          ))}
        </ul>
        <div className="loc-links">
          <a href={osm} target="_blank" rel="noreferrer">Larger map</a>
          <a href={google} target="_blank" rel="noreferrer">Open in Google Maps</a>
        </div>
      </div>
    </div>
  )
}
