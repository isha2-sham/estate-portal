import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { api } from '../api/client.js'

const AppContext = createContext(null)
const MAX_COMPARE = 3

// The compare list is a temporary UI choice, so it stays in the browser.
function useLocalState(key, initial) {
  const [value, setValue] = useState(() => {
    try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : initial } catch { return initial }
  })
  useEffect(() => { try { localStorage.setItem(key, JSON.stringify(value)) } catch { /* ignore */ } }, [key, value])
  return [value, setValue]
}

export function AppProvider({ children }) {
  // Saved homes and inquiries come from MongoDB through the API.
  const [favorites, setFavorites] = useState([]) // property ids, oldest first
  const [notes, setNotes] = useState({}) // { [propertyId]: text }
  const [inquiries, setInquiries] = useState([])
  const [compareList, setCompareList] = useLocalState('nf_compare', [])
  const [status, setStatus] = useState('loading') // loading | ok | error
  const [actionError, setActionError] = useState('')
  const favRef = useRef([])
  favRef.current = favorites

  const load = useCallback(async () => {
    setStatus('loading')
    try {
      const [fav, inq] = await Promise.all([api.getFavorites(), api.getInquiries()])
      setFavorites(fav.items.map((f) => f.propertyId))
      setNotes(Object.fromEntries(fav.items.filter((f) => f.note).map((f) => [f.propertyId, f.note])))
      setInquiries(inq.items)
      setStatus('ok')
    } catch {
      setStatus('error')
    }
  }, [])
  useEffect(() => { load() }, [load])

  const fail = (e) => setActionError(e?.message || 'Something went wrong. Please try again.')

  // Browsing events (view, search, filter, tour, compare) feed the AI insights. Failures never interrupt the user.
  const logActivity = useCallback((event) => { api.logActivity(event).catch(() => {}) }, [])

  const toggleFavorite = async (property) => {
    const id = property.id
    const had = favRef.current.includes(id)
    setFavorites((prev) => (had ? prev.filter((x) => x !== id) : [...prev, id])) // optimistic
    try {
      if (had) { await api.removeFavorite(id); setNotes((n) => { const { [id]: _gone, ...rest } = n; return rest }) }
      else await api.addFavorite(id)
    } catch (e) {
      setFavorites((prev) => (had ? [...prev, id] : prev.filter((x) => x !== id)))
      fail(e)
    }
  }

  const clearFavorites = async () => {
    const before = { favorites, notes }
    setFavorites([]); setNotes({})
    try { await api.clearFavorites() } catch (e) { setFavorites(before.favorites); setNotes(before.notes); fail(e) }
  }

  const setNote = async (id, text) => {
    const prev = notes[id]
    const clean = (text || '').trim()
    setNotes((n) => { const next = { ...n }; if (clean) next[id] = clean; else delete next[id]; return next })
    try { await api.setFavoriteNote(id, clean) } catch (e) { setNotes((n) => ({ ...n, [id]: prev })); fail(e) }
  }

  const toggleCompare = (id) => {
    if (!compareList.includes(id) && compareList.length < MAX_COMPARE) logActivity({ type: 'compare', propertyId: id })
    setCompareList((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id)
      if (prev.length >= MAX_COMPARE) return prev
      return [...prev, id]
    })
  }

  // Inquiries, visits and callbacks. These throw on failure so the form can show the server's message.
  const addInquiry = async (payload) => {
    const { inquiry } = await api.createInquiry(payload)
    const fresh = await api.getInquiries() // a new visit can reschedule an older one, so reload the list
    setInquiries(fresh.items)
    return inquiry
  }
  const cancelInquiry = async (id) => {
    try {
      const { inquiry } = await api.cancelInquiry(id)
      setInquiries((prev) => prev.map((i) => (i.id === id ? inquiry : i)))
    } catch (e) { fail(e) }
  }
  const removeInquiry = async (id) => {
    try { await api.deleteInquiry(id); setInquiries((prev) => prev.filter((i) => i.id !== id)) } catch (e) { fail(e) }
  }

  const value = {
    status, reload: load, actionError, dismissError: () => setActionError(''),
    favorites, toggleFavorite, clearFavorites, isFavorite: (id) => favorites.includes(id),
    notes, setNote,
    compareList, toggleCompare, clearCompare: () => setCompareList([]), MAX_COMPARE,
    inquiries, addInquiry, cancelInquiry, removeInquiry,
    logActivity,
  }
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export const useApp = () => {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used inside <AppProvider>')
  return ctx
}
