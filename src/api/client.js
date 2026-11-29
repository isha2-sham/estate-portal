// Thin wrapper around fetch for the NestFinder REST API.
// In development "/api" is proxied to the Express server (see vite.config.js).
// For a separately hosted API set VITE_API_URL, e.g. https://api.example.com/api
const BASE = (import.meta.env?.VITE_API_URL || '/api').replace(/\/$/, '')
const VISITOR_KEY = 'nf_visitor'

const makeUuid = () =>
  globalThis.crypto?.randomUUID
    ? globalThis.crypto.randomUUID()
    : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
        const r = (Math.random() * 16) | 0
        return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16)
      })

// Visitors are anonymous: one random id per browser identifies their saved homes, inquiries and activity in MongoDB.
let memoryId = null
export function getVisitorId() {
  try {
    let id = localStorage.getItem(VISITOR_KEY)
    if (!id) { id = makeUuid(); localStorage.setItem(VISITOR_KEY, id) }
    return id
  } catch {
    return (memoryId ||= makeUuid())
  }
}

export class ApiError extends Error {
  constructor(message, status, details) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.details = details
  }
}

export const toQuery = (obj = {}) => {
  const sp = new URLSearchParams()
  Object.entries(obj).forEach(([k, v]) => {
    if (v === '' || v == null || (Array.isArray(v) && v.length === 0)) return
    sp.set(k, Array.isArray(v) ? v.join(',') : String(v))
  })
  const s = sp.toString()
  return s ? `?${s}` : ''
}

async function request(path, { method = 'GET', body } = {}) {
  let res
  try {
    res = await fetch(`${BASE}${path}`, {
      method,
      headers: { 'Content-Type': 'application/json', 'x-visitor-id': getVisitorId() },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new ApiError('Cannot reach the server. Is the backend running?', 0)
  }
  const data = res.status === 204 ? null : await res.json().catch(() => null)
  if (!res.ok) {
    const detail = data?.error?.details?.[0]?.message
    throw new ApiError(detail || data?.error?.message || `Request failed (${res.status})`, res.status, data?.error?.details)
  }
  return data
}

export const api = {
  health: () => request('/health'),
  meta: () => request('/meta'),

  listProperties: (params) => request(`/properties${toQuery(params)}`),
  getProperty: (id) => request(`/properties/${id}`),
  getProperties: (ids) => (ids.length ? request(`/properties${toQuery({ ids, limit: 50 })}`) : Promise.resolve({ items: [] })),
  getSlots: (id, date) => request(`/properties/${id}/slots${toQuery({ date })}`),
  getReviews: (id) => request(`/properties/${id}/reviews`),
  addReview: (id, body) => request(`/properties/${id}/reviews`, { method: 'POST', body }),

  getFavorites: () => request('/favorites'),
  addFavorite: (id) => request(`/favorites/${id}`, { method: 'PUT' }),
  removeFavorite: (id) => request(`/favorites/${id}`, { method: 'DELETE' }),
  clearFavorites: () => request('/favorites', { method: 'DELETE' }),
  setFavoriteNote: (id, note) => request(`/favorites/${id}`, { method: 'PATCH', body: { note } }),

  getInquiries: () => request('/inquiries'),
  createInquiry: (body) => request('/inquiries', { method: 'POST', body }),
  cancelInquiry: (id) => request(`/inquiries/${id}`, { method: 'PATCH', body: { status: 'Cancelled' } }),
  deleteInquiry: (id) => request(`/inquiries/${id}`, { method: 'DELETE' }),

  logActivity: (event) => request('/activity', { method: 'POST', body: event }),
  getInsights: () => request('/insights'),
  resetActivity: () => request('/activity', { method: 'DELETE' }),

  subscribe: (email) => request('/subscribers', { method: 'POST', body: { email } }),
}
