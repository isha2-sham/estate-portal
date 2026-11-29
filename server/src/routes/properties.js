import { Router } from 'express'
import { Property, serializeProperty } from '../models/Property.js'
import { Agent } from '../models/Agent.js'
import { Review, serializeReview } from '../models/Review.js'
import { Favorite } from '../models/Favorite.js'
import { Inquiry } from '../models/Inquiry.js'
import { nextSequence } from '../models/Counter.js'
import { SLOTS } from '../models/constants.js'
import { requireVisitor } from '../middleware/visitor.js'
import { requireAdmin } from '../middleware/adminAuth.js'
import { writeLimiter } from '../middleware/rateLimit.js'
import { asyncHandler, AppError, notFound } from '../utils/errors.js'
import { parseListQuery } from '../utils/propertyQuery.js'
import { propertyWriteSchema, reviewSchema } from '../utils/schemas.js'
import { invalidateMetaCache } from '../services/meta.js'

const router = Router()

const parseId = (raw) => {
  const id = Number(raw)
  if (!Number.isInteger(id) || id <= 0) throw new AppError(400, 'Property id must be a positive whole number.')
  return id
}
const findOr404 = async (id) => {
  const p = await Property.findOne({ id }).populate('agent').lean()
  if (!p) throw notFound('Property not found')
  return p
}

// GET /api/properties  – search, filter, sort and paginate
router.get('/', asyncHandler(async (req, res) => {
  const { filter, sort, page, limit, ids } = parseListQuery(req.query)
  const [docs, total] = await Promise.all([
    Property.find(filter).sort(sort).skip((page - 1) * limit).limit(limit).populate('agent').lean(),
    Property.countDocuments(filter),
  ])
  let items = docs.map(serializeProperty)
  if (ids) items = ids.map((id) => items.find((p) => p.id === id)).filter(Boolean) // keep the requested order
  res.json({ items, total, page, limit, pages: Math.max(1, Math.ceil(total / limit)) })
}))

// GET /api/properties/:id  – one property plus similar ones
router.get('/:id', asyncHandler(async (req, res) => {
  const p = await findOr404(parseId(req.params.id))
  const candidates = await Property.find({ id: { $ne: p.id }, listingType: p.listingType, $or: [{ location: p.location }, { category: p.category }] }).populate('agent').lean()
  const similar = candidates
    .map((c) => ({ c, score: (c.location === p.location ? 2 : 0) + (c.category === p.category ? 1 : 0) }))
    .sort((a, b) => b.score - a.score || a.c.id - b.c.id)
    .slice(0, 3)
    .map((s) => serializeProperty(s.c))
  res.json({ property: serializeProperty(p), similar })
}))

// GET /api/properties/:id/slots?date=YYYY-MM-DD  – time slots already taken for a site visit
router.get('/:id/slots', asyncHandler(async (req, res) => {
  const id = parseId(req.params.id)
  const date = String(req.query.date || '')
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new AppError(400, 'date must be YYYY-MM-DD.')
  if (!(await Property.exists({ id }))) throw notFound('Property not found')
  const taken = await Inquiry.find({ propertyId: id, kind: 'visit', 'visit.date': date, status: { $nin: ['Cancelled', 'Rescheduled'] } }).select('visit.slot').lean()
  res.json({ date, slots: SLOTS, booked: [...new Set(taken.map((t) => t.visit.slot))] })
}))

// Reviews
router.get('/:id/reviews', asyncHandler(async (req, res) => {
  const id = parseId(req.params.id)
  if (!(await Property.exists({ id }))) throw notFound('Property not found')
  const reviews = await Review.find({ propertyId: id }).sort({ createdAt: -1 }).limit(50).lean()
  res.json({ items: reviews.map(serializeReview) })
}))

router.post('/:id/reviews', requireVisitor, writeLimiter, asyncHandler(async (req, res) => {
  const id = parseId(req.params.id)
  const data = reviewSchema.parse(req.body)
  const property = await Property.findOne({ id }).lean()
  if (!property) throw notFound('Property not found')
  if (await Review.exists({ propertyId: id, visitorId: req.visitorId })) throw new AppError(409, 'You have already reviewed this property.')

  const review = await Review.create({ ...data, propertyId: id, visitorId: req.visitorId })
  // Keep the running average on the property up to date.
  const count = property.reviewCount + 1
  const rating = Number(((property.rating * property.reviewCount + data.rating) / count).toFixed(1))
  await Property.updateOne({ id }, { $set: { rating, reviewCount: count } })
  invalidateMetaCache()
  res.status(201).json({ review: serializeReview(review), rating, reviewCount: count })
}))

// ---- Admin-only catalogue management (send the x-admin-key header) ----
router.post('/', requireAdmin, asyncHandler(async (req, res) => {
  const data = propertyWriteSchema.parse(req.body)
  if (!(await Agent.exists({ _id: data.agent }))) throw new AppError(400, 'Unknown agent id.')
  const created = await Property.create({ ...data, id: await nextSequence('property'), postedAt: new Date() })
  invalidateMetaCache()
  res.status(201).json({ property: serializeProperty((await Property.findById(created._id).populate('agent').lean())) })
}))

router.patch('/:id', requireAdmin, asyncHandler(async (req, res) => {
  const id = parseId(req.params.id)
  const data = propertyWriteSchema.partial().parse(req.body)
  if (data.agent && !(await Agent.exists({ _id: data.agent }))) throw new AppError(400, 'Unknown agent id.')
  const updated = await Property.findOneAndUpdate({ id }, { $set: data }, { new: true, runValidators: true }).populate('agent').lean()
  if (!updated) throw notFound('Property not found')
  invalidateMetaCache()
  res.json({ property: serializeProperty(updated) })
}))

router.delete('/:id', requireAdmin, asyncHandler(async (req, res) => {
  const id = parseId(req.params.id)
  const gone = await Property.findOneAndDelete({ id })
  if (!gone) throw notFound('Property not found')
  await Promise.all([Review.deleteMany({ propertyId: id }), Favorite.deleteMany({ propertyId: id })])
  invalidateMetaCache()
  res.status(204).end()
}))

export default router
