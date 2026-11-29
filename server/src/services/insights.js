import { Activity } from '../models/Activity.js'
import { Property, serializeProperty } from '../models/Property.js'
import { Favorite } from '../models/Favorite.js'
import { Inquiry } from '../models/Inquiry.js'

// How strongly each kind of behaviour signals buying intent.
export const WEIGHTS = { view: 1, search: 2, filter: 1.5, compare: 2.5, tour: 3, shortlist: 4, inquiry: 6, visit: 8 }
const HALF_LIFE_DAYS = 14
const DAY = 86400000

const bump = (map, key, by) => { if (key) map.set(key, (map.get(key) || 0) + by) }
const ranked = (map, limit = 5) => {
  const total = [...map.values()].reduce((s, v) => s + v, 0) || 1
  return [...map.entries()].sort((a, b) => b[1] - a[1]).slice(0, limit).map(([name, score]) => ({ name, score: Number(score.toFixed(2)), share: Math.round((score / total) * 100) }))
}

export async function buildInsights(visitorId) {
  const [events, favorites, inquiries] = await Promise.all([
    Activity.find({ visitorId }).sort({ createdAt: -1 }).limit(400).lean(),
    Favorite.find({ visitorId }).lean(),
    Inquiry.find({ visitorId, status: { $nin: ['Cancelled', 'Rescheduled'] } }).select('propertyId').lean(),
  ])

  const ids = [...new Set(events.map((e) => e.propertyId).filter(Boolean))]
  const known = ids.length ? await Property.find({ id: { $in: ids } }).lean() : []
  const byId = new Map(known.map((p) => [p.id, p]))
  const now = Date.now()

  const locations = new Map(), types = new Map(), listing = new Map(), bhks = new Map(), filterCounts = new Map()
  const engagement = Object.fromEntries(Object.keys(WEIGHTS).map((k) => [k, 0]))
  const priceByListing = { Buy: [], Rent: [] } // [price, weight]
  const days = {}

  events.forEach((e) => {
    engagement[e.type] = (engagement[e.type] || 0) + 1
    const w = (WEIGHTS[e.type] || 1) * Math.pow(0.5, (now - new Date(e.createdAt).getTime()) / DAY / HALF_LIFE_DAYS)
    const p = e.propertyId ? byId.get(e.propertyId) : null
    bump(locations, e.location || p?.location, w)
    bump(types, e.propertyType || p?.category, w)
    bump(listing, e.listingType || p?.listingType, w)
    if (p) {
      priceByListing[p.listingType].push([p.price, w])
      if (p.bhk > 0) bump(bhks, p.bhk, w)
    }
    ;(e.filters || []).forEach((f) => bump(filterCounts, f, 1))
    const day = new Date(e.createdAt).toISOString().slice(0, 10)
    days[day] = (days[day] || 0) + 1
  })

  const timeline = Array.from({ length: 7 }, (_, i) => {
    const date = new Date(now - (6 - i) * DAY).toISOString().slice(0, 10)
    return { date, count: days[date] || 0 }
  })

  const topLocations = ranked(locations)
  const topTypes = ranked(types)
  const listingPref = ranked(listing, 2)
  const bestListing = listingPref[0]?.name || null

  // Budget band around the weighted average price of what the visitor engaged with (for their preferred listing type).
  let budget = null
  const pts = bestListing ? priceByListing[bestListing] : []
  if (pts.length) {
    const wsum = pts.reduce((s, [, w]) => s + w, 0)
    const avg = pts.reduce((s, [v, w]) => s + v * w, 0) / wsum
    budget = { listingType: bestListing, avg: Math.round(avg), min: Math.round(avg * 0.75), max: Math.round(avg * 1.25) }
  }
  const preferredBedrooms = ranked(bhks, 1)[0]?.name ?? null

  // Recommendations: score every property we have not already acted on.
  const locMax = Math.max(...locations.values(), 0) || 1
  const typeMax = Math.max(...types.values(), 0) || 1
  const exclude = new Set([...favorites.map((f) => f.propertyId), ...inquiries.map((i) => i.propertyId)])
  const all = await Property.find({}).populate('agent').lean()

  const scored = all.filter((p) => !exclude.has(p.id)).map((p) => {
    const loc = (locations.get(p.location) || 0) / locMax
    const typ = (types.get(p.category) || 0) / typeMax
    const lst = bestListing ? (p.listingType === bestListing ? 1 : 0) : 0
    let price = 0
    if (budget && p.listingType === budget.listingType) price = p.price >= budget.min && p.price <= budget.max ? 1 : Math.max(0, 1 - Math.abs(p.price - budget.avg) / budget.avg)
    const bed = preferredBedrooms !== null && p.bhk === preferredBedrooms ? 1 : 0
    const match = Math.min(100, Math.round(100 * (0.35 * loc + 0.3 * typ + 0.15 * lst + 0.15 * price) + 5 * bed + (p.featured ? 2 : 0)))
    const reasons = []
    if (loc >= 0.5) reasons.push(`You often look in ${p.location}`)
    if (typ >= 0.5) reasons.push(`You like ${p.category.toLowerCase()} listings`)
    if (price >= 0.9) reasons.push('Fits your usual budget')
    if (bed) reasons.push(`Matches your preferred ${p.bhk} BHK`)
    if (!reasons.length && p.featured) reasons.push('Featured and popular right now')
    return { property: serializeProperty(p), matchScore: match, reasons }
  })

  const hasData = events.length > 0
  const recommendations = scored
    .filter((r) => (hasData ? r.matchScore > 0 : r.property.featured))
    .sort((a, b) => b.matchScore - a.matchScore || a.property.id - b.property.id)
    .slice(0, 6)
    .map((r) => (hasData ? r : { ...r, matchScore: null, reasons: ['Featured and popular right now'] }))

  return {
    hasData,
    totalEvents: events.length,
    engagement,
    topLocations,
    topPropertyTypes: topTypes,
    listingPreference: listingPref,
    budget,
    preferredBedrooms,
    topFilters: [...filterCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([label, count]) => ({ label, count })),
    timeline,
    recommendations,
    generatedAt: new Date().toISOString(),
  }
}
