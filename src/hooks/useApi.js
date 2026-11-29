import { useEffect, useMemo, useState } from 'react'
import { api } from '../api/client.js'
import { furnishingOptions, availabilityOptions } from '../data/properties.js'

// Runs an async function whenever `deps` change. Keeps the previous data on screen while reloading.
export function useAsync(fn, deps) {
  const [state, setState] = useState({ data: null, loading: true, error: null })
  const [nonce, setNonce] = useState(0)

  useEffect(() => {
    let cancelled = false
    setState((s) => ({ ...s, loading: true, error: null }))
    fn()
      .then((data) => { if (!cancelled) setState({ data, loading: false, error: null }) })
      .catch((error) => { if (!cancelled) setState((s) => ({ data: s.data, loading: false, error })) })
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, nonce])

  return { ...state, reload: () => setNonce((n) => n + 1) }
}

const EMPTY_META = {
  locations: [], localities: [], categoriesByType: {}, categoryStats: [], cityStats: [],
  furnishingOptions, availabilityOptions,
  totals: { properties: 0, cities: 0, agents: 0, avgRating: 0 },
}
let metaCache = null
let metaPromise = null

// Catalogue facts (cities, categories, counts) from GET /api/meta, fetched once and shared.
export function useMeta() {
  const [meta, setMeta] = useState(metaCache)
  useEffect(() => {
    if (metaCache) return
    let live = true
    metaPromise ||= api.meta().then((m) => (metaCache = m)).finally(() => { metaPromise = null })
    metaPromise.then((m) => live && setMeta(m)).catch(() => {})
    return () => { live = false }
  }, [])
  return meta || EMPTY_META
}
export const resetMetaCache = () => { metaCache = null }

// Loads several properties by id in one request and returns them as { [id]: property }.
export function usePropertiesByIds(ids) {
  const key = ids.join(',')
  const { data, loading, error } = useAsync(() => api.getProperties(ids), [key])
  const map = useMemo(() => Object.fromEntries((data?.items || []).map((p) => [p.id, p])), [data])
  return { map, loading, error }
}
