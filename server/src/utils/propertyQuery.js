import { LISTING_TYPES, PROPERTY_TYPES, CATEGORIES, FURNISHING, AVAILABILITY } from '../models/constants.js'

const str = (v) => (typeof v === 'string' && v.trim() ? v.trim() : undefined) // ignores arrays/objects (blocks query-operator injection)
const num = (v) => {
  if (typeof v !== 'string' || v === '') return undefined
  const n = Number(v)
  return Number.isFinite(n) && n >= 0 ? n : undefined
}
const oneOf = (v, allowed) => (typeof v === 'string' && allowed.includes(v) ? v : undefined)
const list = (v, allowed) => {
  const items = str(v)?.split(',').map((s) => s.trim()).filter(Boolean)
  const kept = allowed ? items?.filter((i) => allowed.includes(i)) : items
  return kept?.length ? kept : undefined
}
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

const SORTS = {
  relevance: { featured: -1, postedAt: -1, id: 1 },
  newest: { postedAt: -1, id: 1 },
  priceAsc: { price: 1, id: 1 },
  priceDesc: { price: -1, id: 1 },
  areaDesc: { area: -1, id: 1 },
  rating: { rating: -1, id: 1 },
}

// Turns the URL query string of GET /api/properties into a MongoDB filter, sort and paging.
export function parseListQuery(qs) {
  const filter = {}

  const ids = list(qs.ids)?.map(Number).filter((n) => Number.isInteger(n))
  if (ids?.length) filter.id = { $in: ids }

  const listingType = oneOf(qs.listingType, LISTING_TYPES)
  if (listingType) filter.listingType = listingType
  const type = oneOf(qs.type, PROPERTY_TYPES)
  if (type) filter.type = type
  const category = oneOf(qs.category, CATEGORIES)
  if (category) filter.category = category
  const location = str(qs.location)
  if (location) filter.location = location
  if (qs.featured === 'true') filter.featured = true

  const q = str(qs.q)
  if (q) {
    const rx = new RegExp(escapeRegex(q.slice(0, 60)), 'i')
    filter.$or = [{ title: rx }, { locality: rx }, { location: rx }, { category: rx }]
  }

  const bhk = num(qs.bhk)
  if (bhk !== undefined) filter.bhk = bhk >= 4 ? { $gte: 4 } : bhk
  const bath = num(qs.bath)
  if (bath !== undefined) filter.bathrooms = { $gte: bath }

  const range = (field, min, max) => {
    if (min === undefined && max === undefined) return
    filter[field] = {}
    if (min !== undefined) filter[field].$gte = min
    if (max !== undefined) filter[field].$lte = max
  }
  range('price', num(qs.minPrice), num(qs.maxPrice))
  range('area', num(qs.minArea), num(qs.maxArea))

  const furnishing = list(qs.furnishing, FURNISHING)
  if (furnishing) filter.furnishing = { $in: furnishing }
  const availability = list(qs.availability, AVAILABILITY)
  if (availability) filter.availability = { $in: availability }

  const sort = SORTS[qs.sort] || SORTS.relevance
  const page = Math.max(1, Math.floor(num(qs.page) || 1))
  const limit = Math.min(50, Math.max(1, Math.floor(num(qs.limit) || 12)))
  return { filter, sort, page, limit, ids: ids?.length ? ids : null }
}
