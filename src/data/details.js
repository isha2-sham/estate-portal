// Extra sample data for the property details page. Everything is derived from the property id so it stays stable between visits.
import { formatPrice } from './properties.js'

const FACING = ['East', 'North', 'West', 'South', 'North-East', 'South-East']
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n))

export function getSpecs(p) {
  const rows = [
    ['Listing type', p.listingType === 'Buy' ? 'For sale' : 'For rent'],
    ['Property type', p.category],
  ]
  if (p.bhk > 0) rows.push(['Bedrooms', p.bhk])
  if (p.bathrooms > 0) rows.push(['Bathrooms', p.bathrooms])
  rows.push([p.category === 'Plot' ? 'Plot area' : 'Built-up area', `${p.area.toLocaleString('en-IN')} sq ft`])
  if (p.listingType === 'Buy') rows.push(['Price per sq ft', `₹${Math.round(p.price / p.area).toLocaleString('en-IN')}`])
  if (p.category !== 'Plot') rows.push(['Furnishing', p.furnishing])
  rows.push(['Availability', p.availability])
  if (['Apartment', 'Penthouse', 'Office'].includes(p.category)) {
    const total = 8 + ((p.id * 5) % 20)
    rows.push(['Floor', `${1 + ((p.id * 3) % (total - 1))} of ${total}`])
  }
  rows.push(['Facing', FACING[p.id % FACING.length]])
  if (p.category !== 'Plot') {
    rows.push(['Property age', p.availability === 'Under Construction' ? 'Under construction' : p.id % 7 === 0 ? 'New construction' : `${(p.id % 8) + 1} years`])
    rows.push(['Covered parking', p.amenities.some((a) => /parking/i.test(a)) ? `${1 + (p.id % 2)} car` : 'Not available'])
  }
  rows.push(['Property ID', `NF-${String(p.id).padStart(5, '0')}`])
  return rows
}

export function getNearby(p) {
  const km = (i) => (((p.id * 7 + i * 5) % 18) + 3) / 4
  return [
    { name: 'Metro / railway station', distance: `${km(0).toFixed(1)} km` },
    { name: 'School', distance: `${km(1).toFixed(1)} km` },
    { name: 'Hospital', distance: `${km(2).toFixed(1)} km` },
    { name: 'Shopping mall', distance: `${km(3).toFixed(1)} km` },
    { name: 'Restaurants and cafés', distance: `${km(4).toFixed(1)} km` },
    { name: 'Airport', distance: `${6 + (p.id % 10)} km` },
  ]
}

export function getRatingBreakdown(p) {
  const offsets = [0.1, -0.1, 0.2, -0.2]
  return ['Location', 'Amenities', 'Value for money', 'Safety'].map((label, i) => ({
    label,
    value: clamp(Number((p.rating + offsets[(p.id + i) % 4]).toFixed(1)), 3, 5),
  }))
}

export const summarizePrice = (p) => formatPrice(p.price, p.listingType)
