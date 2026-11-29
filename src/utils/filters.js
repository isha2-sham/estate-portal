import { formatPrice } from '../data/properties.js'

export const PAGE_SIZE = 6

export const SORT_OPTIONS = [
  { value: 'relevance', label: 'Featured first' },
  { value: 'newest', label: 'Newest first' },
  { value: 'priceAsc', label: 'Price: low to high' },
  { value: 'priceDesc', label: 'Price: high to low' },
  { value: 'areaDesc', label: 'Area: large to small' },
  { value: 'rating', label: 'Top rated' },
]

// Budget choices differ for buying and renting.
export const PRICE_OPTIONS = {
  Buy: [500000, 1000000, 2500000, 5000000, 10000000, 20000000, 50000000],
  Rent: [10000, 20000, 35000, 50000, 100000, 200000, 400000],
}
export const priceLabel = (value, listingType) => formatPrice(value, listingType)

const num = (v) => {
  if (v === null || v === '' || v === undefined) return ''
  const n = Number(v)
  return Number.isFinite(n) && n >= 0 ? n : ''
}
const list = (v) => (v ? v.split(',').filter(Boolean) : [])

// The URL is the single source of truth, so filters survive refresh and can be linked from the home page.
export function parseFilters(sp) {
  return {
    listingType: sp.get('listingType') === 'Rent' ? 'Rent' : 'Buy',
    q: sp.get('q') || '',
    location: sp.get('location') || '',
    type: sp.get('type') || '',
    category: sp.get('category') || '',
    bhk: num(sp.get('bhk')),
    bath: num(sp.get('bath')),
    minPrice: num(sp.get('minPrice')),
    maxPrice: num(sp.get('maxPrice')),
    minArea: num(sp.get('minArea')),
    maxArea: num(sp.get('maxArea')),
    furnishing: list(sp.get('furnishing')),
    availability: list(sp.get('availability')),
    sort: SORT_OPTIONS.some((s) => s.value === sp.get('sort')) ? sp.get('sort') : 'relevance',
    page: Math.max(1, Math.floor(num(sp.get('page')) || 1)),
  }
}

// Query parameters for GET /api/properties. Filtering, sorting and paging all happen in MongoDB.
export function toApiParams(f) {
  return {
    listingType: f.listingType, q: f.q.trim(), location: f.location, type: f.type, category: f.category,
    bhk: f.bhk, bath: f.bath, minPrice: f.minPrice, maxPrice: f.maxPrice, minArea: f.minArea, maxArea: f.maxArea,
    furnishing: f.furnishing, availability: f.availability, sort: f.sort, page: f.page, limit: PAGE_SIZE,
  }
}

// Removable "chips" that describe every active filter.
export function activeChips(f) {
  const chips = []
  if (f.q) chips.push({ label: `"${f.q}"`, changes: { q: '' } })
  if (f.location) chips.push({ label: f.location, changes: { location: '' } })
  if (f.type) chips.push({ label: f.type, changes: { type: '', category: '' } })
  if (f.category) chips.push({ label: f.category, changes: { category: '' } })
  if (f.bhk !== '') chips.push({ label: f.bhk >= 4 ? '4+ BHK' : `${f.bhk} BHK`, changes: { bhk: '' } })
  if (f.bath !== '') chips.push({ label: `${f.bath}+ bathrooms`, changes: { bath: '' } })
  if (f.minPrice !== '' || f.maxPrice !== '') {
    const lo = f.minPrice !== '' ? priceLabel(f.minPrice, f.listingType) : 'Any'
    const hi = f.maxPrice !== '' ? priceLabel(f.maxPrice, f.listingType) : 'Any'
    chips.push({ label: `Budget ${lo} to ${hi}`, changes: { minPrice: '', maxPrice: '' } })
  }
  if (f.minArea !== '' || f.maxArea !== '') {
    chips.push({ label: `Area ${f.minArea !== '' ? f.minArea : 'Any'} to ${f.maxArea !== '' ? f.maxArea : 'Any'} sq ft`, changes: { minArea: '', maxArea: '' } })
  }
  f.furnishing.forEach((v) => chips.push({ label: v, changes: { furnishing: f.furnishing.filter((x) => x !== v) } }))
  f.availability.forEach((v) => chips.push({ label: v, changes: { availability: f.availability.filter((x) => x !== v) } }))
  return chips
}

// Build a link to the listing page, e.g. from the home-page search banner.
export function buildSearchUrl(params = {}) {
  const sp = new URLSearchParams()
  Object.entries(params).forEach(([k, v]) => {
    if (v !== '' && v != null && !(Array.isArray(v) && v.length === 0)) sp.set(k, Array.isArray(v) ? v.join(',') : String(v))
  })
  const s = sp.toString()
  return s ? `/properties?${s}` : '/properties'
}
