import { Property } from '../models/Property.js'
import { Agent } from '../models/Agent.js'
import { FURNISHING, AVAILABILITY } from '../models/constants.js'

let cache = null
const TTL = 30 * 1000
export const invalidateMetaCache = () => { cache = null }

// Everything the filter UI and the home page need to describe the catalogue, computed from MongoDB.
export async function getMeta() {
  if (cache && Date.now() - cache.at < TTL) return cache.data

  const [props, agentCount] = await Promise.all([
    Property.find({}).select('type category listingType location locality price area rating -_id').lean(),
    Agent.countDocuments({}),
  ])

  const categoriesByType = {}
  const categoryMap = {}
  const cityMap = {}
  props.forEach((p) => {
    ;(categoriesByType[p.type] ||= new Set()).add(p.category)
    const c = (categoryMap[p.category] ||= { category: p.category, type: p.type, buy: 0, rent: 0 })
    p.listingType === 'Buy' ? c.buy++ : c.rent++
    const city = (cityMap[p.location] ||= { city: p.location, count: 0, saleSqft: [] })
    city.count++
    if (p.listingType === 'Buy' && p.area > 0) city.saleSqft.push(p.price / p.area)
  })

  const data = {
    locations: Object.keys(cityMap).sort(),
    localities: [...new Set(props.map((p) => p.locality))].sort(),
    categoriesByType: Object.fromEntries(Object.entries(categoriesByType).map(([t, s]) => [t, [...s].sort()])),
    categoryStats: Object.values(categoryMap).sort((a, b) => a.category.localeCompare(b.category)),
    cityStats: Object.values(cityMap)
      .map((c) => ({ city: c.city, count: c.count, avgPricePerSqft: c.saleSqft.length ? Math.round(c.saleSqft.reduce((s, v) => s + v, 0) / c.saleSqft.length) : null }))
      .sort((a, b) => b.count - a.count || a.city.localeCompare(b.city)),
    furnishingOptions: FURNISHING,
    availabilityOptions: AVAILABILITY,
    totals: {
      properties: props.length,
      cities: Object.keys(cityMap).length,
      agents: agentCount,
      avgRating: props.length ? Number((props.reduce((s, p) => s + p.rating, 0) / props.length).toFixed(1)) : 0,
    },
  }
  cache = { at: Date.now(), data }
  return data
}
