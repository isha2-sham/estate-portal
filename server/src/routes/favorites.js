import { Router } from 'express'
import { Favorite, serializeFavorite } from '../models/Favorite.js'
import { Property } from '../models/Property.js'
import { recordActivity } from '../models/Activity.js'
import { requireVisitor } from '../middleware/visitor.js'
import { asyncHandler, AppError, notFound } from '../utils/errors.js'
import { favoriteNoteSchema } from '../utils/schemas.js'

const router = Router()
router.use(requireVisitor)

const pid = (raw) => {
  const n = Number(raw)
  if (!Number.isInteger(n) || n <= 0) throw new AppError(400, 'Property id must be a positive whole number.')
  return n
}

// GET /api/favorites  – the visitor's saved properties, oldest first
router.get('/', asyncHandler(async (req, res) => {
  const items = await Favorite.find({ visitorId: req.visitorId }).sort({ createdAt: 1 }).lean()
  res.json({ items: items.map(serializeFavorite) })
}))

// PUT /api/favorites/:propertyId  – save (idempotent)
router.put('/:propertyId', asyncHandler(async (req, res) => {
  const propertyId = pid(req.params.propertyId)
  const property = await Property.findOne({ id: propertyId }).lean()
  if (!property) throw notFound('Property not found')
  const existing = await Favorite.findOne({ visitorId: req.visitorId, propertyId }).lean()
  if (existing) return res.json({ favorite: serializeFavorite(existing) })
  const fav = await Favorite.create({ visitorId: req.visitorId, propertyId })
  await recordActivity(req.visitorId, { type: 'shortlist', propertyId, location: property.location, propertyType: property.category, listingType: property.listingType })
  res.status(201).json({ favorite: serializeFavorite(fav) })
}))

// PATCH /api/favorites/:propertyId  – edit the personal note
router.patch('/:propertyId', asyncHandler(async (req, res) => {
  const propertyId = pid(req.params.propertyId)
  const { note } = favoriteNoteSchema.parse(req.body)
  const fav = await Favorite.findOneAndUpdate({ visitorId: req.visitorId, propertyId }, { $set: { note } }, { new: true }).lean()
  if (!fav) throw notFound('This property is not in your saved list')
  res.json({ favorite: serializeFavorite(fav) })
}))

// DELETE /api/favorites/:propertyId  and  DELETE /api/favorites (remove all)
router.delete('/:propertyId', asyncHandler(async (req, res) => {
  await Favorite.deleteOne({ visitorId: req.visitorId, propertyId: pid(req.params.propertyId) })
  res.status(204).end()
}))
router.delete('/', asyncHandler(async (req, res) => {
  await Favorite.deleteMany({ visitorId: req.visitorId })
  res.status(204).end()
}))

export default router
