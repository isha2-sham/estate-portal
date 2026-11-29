// Run with: npm test   (needs MongoDB running; uses a separate "nestfinder_test" database)
process.env.NODE_ENV = 'test'
process.env.MONGODB_URI = process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27017/nestfinder_test'
process.env.ADMIN_API_KEY = 'test-admin-key-123'

import test, { before, after, describe } from 'node:test'
import assert from 'node:assert/strict'
import crypto from 'node:crypto'

const { connectDB, disconnectDB } = await import('../src/config/db.js')
const { createApp } = await import('../src/app.js')
const { runSeed } = await import('../src/seed/seed.js')
const { env } = await import('../src/config/env.js')

let server, base
const visitor = () => crypto.randomUUID()

async function call(method, path, { body, v, admin } = {}) {
  const headers = { 'Content-Type': 'application/json' }
  if (v) headers['x-visitor-id'] = v
  if (admin) headers['x-admin-key'] = admin
  const res = await fetch(base + path, { method, headers, body: body ? JSON.stringify(body) : undefined })
  const text = await res.text()
  return { status: res.status, data: text ? JSON.parse(text) : null }
}
const tomorrow = (n = 1) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10)
const person = { name: 'Isha Sharma', email: 'isha@example.com', phone: '+91 98765 43210' }

before(async () => {
  await connectDB(env.MONGODB_URI)
  await runSeed({ fresh: true })
  server = createApp().listen(0)
  base = `http://127.0.0.1:${server.address().port}/api`
})
after(async () => { server?.close(); await disconnectDB() })

describe('catalogue', () => {
  test('health reports a connected database', async () => {
    const r = await call('GET', '/health')
    assert.equal(r.status, 200); assert.equal(r.data.db, 'connected')
  })

  test('seeded 18 properties; default list is paginated', async () => {
    const r = await call('GET', '/properties?limit=50')
    assert.equal(r.data.total, 18)
    const p = await call('GET', '/properties?listingType=Buy&limit=6&page=2')
    assert.equal(p.data.total, 11); assert.equal(p.data.pages, 2); assert.equal(p.data.items.length, 5)
    assert.ok(p.data.items[0].agent.name, 'agent is populated')
    assert.equal(typeof p.data.items[0].postedDaysAgo, 'number')
    assert.equal(p.data.items[0]._id, undefined)
  })

  test('filters match the frontend rules', async () => {
    const q = async (s) => (await call('GET', `/properties?limit=50&${s}`)).data
    assert.equal((await q('listingType=Rent')).total, 7)
    assert.equal((await q('listingType=Buy&location=Jaipur')).total, 3)
    assert.equal((await q('listingType=Buy&bhk=3&minPrice=10000000&maxPrice=50000000')).total, 4)
    assert.equal((await q('listingType=Buy&bhk=4')).total, 2)
    assert.equal((await q('listingType=Rent&type=Commercial')).total, 3)
    assert.equal((await q('listingType=Buy&minArea=1000&maxArea=2000&bath=2')).total, 4)
    assert.equal((await q('listingType=Rent&q=powai')).total, 1)
    assert.equal((await q('listingType=Buy&furnishing=Fully Furnished,Semi-Furnished&availability=Ready to Move')).total, 7)
    assert.equal((await q('listingType=Buy&category=Plot')).total, 1)
    assert.equal((await q('featured=true')).total, 6)
  })

  test('sorting and invalid input', async () => {
    const asc = (await call('GET', '/properties?listingType=Buy&sort=priceAsc&limit=50')).data.items.map((p) => p.price)
    assert.deepEqual(asc, [...asc].sort((a, b) => a - b))
    const desc = (await call('GET', '/properties?listingType=Buy&sort=priceDesc&limit=50')).data.items.map((p) => p.price)
    assert.deepEqual(desc, [...desc].sort((a, b) => b - a))
    const newest = (await call('GET', '/properties?sort=newest&limit=3')).data.items
    assert.equal(newest[0].postedDaysAgo, 0)
    // garbage and operator-injection attempts are ignored, not executed
    assert.equal((await call('GET', '/properties?listingType=Buy&bhk=abc&minPrice=-5&limit=50')).data.total, 11)
    assert.equal((await call('GET', '/properties?location[$ne]=Mumbai&listingType=Buy&limit=50')).data.total, 11)
    assert.equal((await call('GET', '/properties?q=(((&limit=50')).status, 200)
  })

  test('ids parameter returns requested order', async () => {
    const r = await call('GET', '/properties?ids=7,2,13')
    assert.deepEqual(r.data.items.map((p) => p.id), [7, 2, 13])
  })

  test('detail page data, similar properties and 404s', async () => {
    const r = await call('GET', '/properties/7')
    assert.equal(r.status, 200)
    assert.equal(r.data.property.title, '3 BHK Independent House in Malviya Nagar')
    assert.deepEqual(r.data.similar.map((s) => s.id).sort((a, b) => a - b), [14, 17]) // same city, same sale type
    assert.ok(r.data.similar.every((s) => s.id !== 7 && s.listingType === 'Buy'))
    assert.equal((await call('GET', '/properties/9999')).status, 404)
    assert.equal((await call('GET', '/properties/abc')).status, 400)
    assert.equal((await call('GET', '/nope')).status, 404)
  })

  test('meta endpoint describes the catalogue', async () => {
    const m = (await call('GET', '/meta')).data
    assert.equal(m.locations.length, 7)
    assert.equal(m.totals.properties, 18); assert.equal(m.totals.agents, 4)
    assert.deepEqual(m.categoriesByType.Commercial, ['Office', 'Shop', 'Warehouse'])
    assert.equal(m.cityStats[0].count, 4)
    assert.ok(m.categoryStats.find((c) => c.category === 'Apartment').buy > 0)
  })
})

describe('reviews', () => {
  test('list, create, duplicate and validation', async () => {
    const before = (await call('GET', '/properties/4')).data.property
    const list = await call('GET', '/properties/4/reviews')
    assert.ok(list.data.items.length >= 3)
    const v = visitor()
    assert.equal((await call('POST', '/properties/4/reviews', { v, body: { name: 'A', rating: 9, text: 'short' } })).status, 400)
    assert.equal((await call('POST', '/properties/4/reviews', { body: { name: 'Ravi K', rating: 5, text: 'Really lovely place to live.' } })).status, 400) // no visitor id
    const ok = await call('POST', '/properties/4/reviews', { v, body: { name: 'Ravi K', rating: 5, text: 'Really lovely place to live.' } })
    assert.equal(ok.status, 201)
    assert.equal(ok.data.reviewCount, before.reviewCount + 1)
    assert.ok(ok.data.rating > before.rating)
    const dup = await call('POST', '/properties/4/reviews', { v, body: { name: 'Ravi K', rating: 4, text: 'Posting a second time.' } })
    assert.equal(dup.status, 409)
    assert.equal((await call('GET', '/properties/4/reviews')).data.items[0].name, 'Ravi K')
  })
})

describe('favorites', () => {
  test('save, note, list, remove, clear; isolated per visitor', async () => {
    const a = visitor(), b = visitor()
    assert.equal((await call('GET', '/favorites')).status, 400) // header required
    assert.equal((await call('PUT', '/favorites/3', { v: a })).status, 201)
    assert.equal((await call('PUT', '/favorites/3', { v: a })).status, 200) // idempotent
    await call('PUT', '/favorites/7', { v: a })
    assert.equal((await call('PUT', '/favorites/999', { v: a })).status, 404)
    const note = await call('PATCH', '/favorites/7', { v: a, body: { note: 'Ask about parking' } })
    assert.equal(note.data.favorite.note, 'Ask about parking')
    assert.equal((await call('PATCH', '/favorites/5', { v: a, body: { note: 'x' } })).status, 404)
    const list = (await call('GET', '/favorites', { v: a })).data.items
    assert.deepEqual(list.map((f) => f.propertyId), [3, 7])
    assert.equal((await call('GET', '/favorites', { v: b })).data.items.length, 0)
    assert.equal((await call('DELETE', '/favorites/3', { v: a })).status, 204)
    assert.equal((await call('GET', '/favorites', { v: a })).data.items.length, 1)
    await call('DELETE', '/favorites', { v: a })
    assert.equal((await call('GET', '/favorites', { v: a })).data.items.length, 0)
  })
})

describe('inquiries, visits and callbacks', () => {
  test('inquiry validation and creation', async () => {
    const v = visitor()
    const bad = await call('POST', '/inquiries', { v, body: { kind: 'inquiry', propertyId: 1, name: 'I', email: 'nope', phone: '123', message: 'hi' } })
    assert.equal(bad.status, 400)
    assert.ok(bad.data.error.details.length >= 3)
    assert.equal((await call('POST', '/inquiries', { v, body: { kind: 'inquiry', propertyId: 999, ...person, message: 'Please share more details.' } })).status, 404)
    const ok = await call('POST', '/inquiries', { v, body: { kind: 'inquiry', propertyId: 1, ...person, message: 'Please share more details.', contactMethod: 'WhatsApp', loan: true } })
    assert.equal(ok.status, 201)
    const inq = ok.data.inquiry
    assert.match(inq.ref, /^NF-\d{6}$/); assert.equal(inq.status, 'Sent'); assert.equal(inq.loan, true)
    assert.equal(inq.propertyTitle, '3 BHK Sea-view Apartment in Bandra West') // snapshot comes from the DB, not the client
    assert.ok(inq.propertyImage)
    const rentLoan = await call('POST', '/inquiries', { v, body: { kind: 'inquiry', propertyId: 2, ...person, message: 'Is it still available?', loan: true } })
    assert.equal(rentLoan.data.inquiry.loan, false) // loans only apply to purchases
  })

  test('site visits: slots, conflicts, rescheduling, cancel and delete', async () => {
    const v1 = visitor(), v2 = visitor()
    const date = tomorrow(2)
    const visit = (v, slot, d = date) => call('POST', '/inquiries', { v, body: { kind: 'visit', propertyId: 3, ...person, visit: { date: d, slot, mode: 'In person', visitors: 2 } } })

    assert.equal((await visit(v1, '9:00 PM')).status, 400)
    assert.equal((await visit(v1, '10:00 AM', '2001-01-01')).status, 400)
    assert.equal((await visit(v1, '10:00 AM', tomorrow(90))).status, 400)

    const first = await visit(v1, '10:00 AM')
    assert.equal(first.status, 201); assert.equal(first.data.inquiry.status, 'Pending confirmation')
    assert.deepEqual((await call('GET', `/properties/3/slots?date=${date}`)).data.booked, ['10:00 AM'])
    assert.equal((await visit(v2, '10:00 AM')).status, 409) // another visitor cannot take the same slot
    assert.equal((await visit(v2, '11:30 AM')).status, 201)

    const moved = await visit(v1, '03:00 PM') // same visitor books again => replaces the old visit
    assert.equal(moved.status, 201)
    const mine = (await call('GET', '/inquiries', { v: v1 })).data.items
    assert.deepEqual(mine.filter((i) => i.kind === 'visit').map((i) => i.status).sort(), ['Pending confirmation', 'Rescheduled'])
    const slots = (await call('GET', `/properties/3/slots?date=${date}`)).data.booked.sort()
    assert.deepEqual(slots, ['03:00 PM', '11:30 AM']) // the old 10:00 slot is free again

    const id = moved.data.inquiry.id
    assert.equal((await call('PATCH', `/inquiries/${id}`, { v: v2, body: { status: 'Cancelled' } })).status, 404) // not yours
    assert.equal((await call('PATCH', `/inquiries/${id}`, { v: v1, body: { status: 'Confirmed' } })).status, 400)
    const cancelled = await call('PATCH', `/inquiries/${id}`, { v: v1, body: { status: 'Cancelled' } })
    assert.equal(cancelled.data.inquiry.status, 'Cancelled')
    assert.equal((await call('PATCH', `/inquiries/${id}`, { v: v1, body: { status: 'Cancelled' } })).status, 404) // already cancelled
    assert.equal((await call('DELETE', `/inquiries/${id}`, { v: v2 })).status, 404)
    assert.equal((await call('DELETE', `/inquiries/${id}`, { v: v1 })).status, 204)
  })

  test('callback request', async () => {
    const v = visitor()
    const r = await call('POST', '/inquiries', { v, body: { kind: 'callback', propertyId: 5, name: person.name, phone: person.phone, callbackWindow: 'Evening (4 PM to 8 PM)' } })
    assert.equal(r.status, 201); assert.equal(r.data.inquiry.callbackWindow, 'Evening (4 PM to 8 PM)')
    assert.equal((await call('POST', '/inquiries', { v, body: { kind: 'callback', propertyId: 5, name: person.name, phone: person.phone, callbackWindow: 'Midnight' } })).status, 400)
  })
})

describe('activity and insights', () => {
  test('cold start recommends featured properties', async () => {
    const r = (await call('GET', '/insights', { v: visitor() })).data
    assert.equal(r.hasData, false); assert.equal(r.recommendations.length, 6)
    assert.ok(r.recommendations.every((x) => x.property.featured))
  })

  test('behaviour is analysed into preferences and recommendations', async () => {
    const v = visitor()
    const log = (body) => call('POST', '/activity', { v, body })
    assert.equal((await log({ type: 'bogus' })).status, 400)
    for (const id of [7, 7, 14, 17]) await log({ type: 'view', propertyId: id, location: 'Jaipur', propertyType: id === 14 ? 'Shop' : id === 17 ? 'Plot' : 'Independent House' })
    await log({ type: 'search', location: 'Jaipur' })
    await log({ type: 'filter', location: 'Jaipur', listingType: 'Buy', filters: ['Jaipur', '3 BHK'] })
    await log({ type: 'filter', listingType: 'Buy', filters: ['3 BHK'] })
    await log({ type: 'view', propertyId: 1, location: 'Mumbai', propertyType: 'Apartment' })
    await call('PUT', '/favorites/7', { v }) // server logs a "shortlist" event itself

    const r = (await call('GET', '/insights', { v })).data
    assert.equal(r.hasData, true)
    assert.equal(r.topLocations[0].name, 'Jaipur')
    assert.ok(r.topLocations[0].share > r.topLocations[1].share)
    assert.equal(r.topPropertyTypes[0].name, 'Independent House')
    assert.equal(r.listingPreference[0].name, 'Buy')
    assert.equal(r.engagement.shortlist, 1)
    assert.equal(r.topFilters[0].label, '3 BHK'); assert.equal(r.topFilters[0].count, 2)
    assert.equal(r.budget.listingType, 'Buy'); assert.ok(r.budget.min < r.budget.avg && r.budget.avg < r.budget.max)
    assert.equal(r.timeline.length, 7); assert.equal(r.timeline[6].count, r.totalEvents)
    assert.ok(r.recommendations.length > 0)
    assert.ok(!r.recommendations.some((x) => x.property.id === 7), 'already saved properties are not recommended')
    assert.equal(r.recommendations[0].property.location, 'Jaipur') // best match is in the preferred city
    assert.ok(r.recommendations[0].reasons.length > 0)
    const scores = r.recommendations.map((x) => x.matchScore)
    assert.deepEqual(scores, [...scores].sort((a, b) => b - a))

    assert.ok((await call('GET', '/activity', { v })).data.items.length >= 9)
    assert.equal((await call('DELETE', '/activity', { v })).status, 204)
    assert.equal((await call('GET', '/insights', { v })).data.hasData, false)
  })
})

describe('admin catalogue management & misc', () => {
  test('admin key is required, then full CRUD works', async () => {
    const meta = (await call('GET', '/properties/1')).data.property
    const body = {
      title: 'Test 2 BHK flat in Indore', type: 'Residential', category: 'Apartment', listingType: 'Buy', price: 4500000, bhk: 2, bathrooms: 2, area: 900,
      location: 'Indore', locality: 'Vijay Nagar', agent: (await call('GET', '/properties/1')).data.property.agent.id, images: ['https://picsum.photos/seed/x/900/600'], amenities: ['Lift'],
    }
    assert.equal((await call('POST', '/properties', { body })).status, 401)
    assert.equal((await call('POST', '/properties', { body, admin: 'wrong-key-12345' })).status, 401)
    assert.equal((await call('POST', '/properties', { body: { ...body, price: -1 }, admin: env.ADMIN_API_KEY })).status, 400)
    const created = await call('POST', '/properties', { body, admin: env.ADMIN_API_KEY })
    assert.equal(created.status, 201)
    const id = created.data.property.id
    assert.equal(id, 19) // numeric id continues after the seeded 18
    assert.equal(created.data.property.agent.name, meta.agent.name)
    assert.ok((await call('GET', '/meta')).data.locations.includes('Indore')) // cache invalidated
    const upd = await call('PATCH', `/properties/${id}`, { body: { price: 4300000, featured: true }, admin: env.ADMIN_API_KEY })
    assert.equal(upd.data.property.price, 4300000)
    assert.equal((await call('DELETE', `/properties/${id}`)).status, 401)
    assert.equal((await call('DELETE', `/properties/${id}`, { admin: env.ADMIN_API_KEY })).status, 204)
    assert.equal((await call('GET', `/properties/${id}`)).status, 404)
  })

  test('newsletter subscription', async () => {
    assert.equal((await call('POST', '/subscribers', { body: { email: 'bad' } })).status, 400)
    const a = await call('POST', '/subscribers', { body: { email: 'Fan@Example.com' } })
    assert.equal(a.status, 201)
    const b = await call('POST', '/subscribers', { body: { email: 'fan@example.com' } })
    assert.equal(b.status, 200); assert.equal(b.data.alreadySubscribed, true)
  })

  test('malformed JSON gives a clean 400', async () => {
    const res = await fetch(`${base}/subscribers`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{oops' })
    assert.equal(res.status, 400)
  })
})
