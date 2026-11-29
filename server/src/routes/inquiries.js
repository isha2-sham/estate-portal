import { Router } from 'express'
import { Inquiry, serializeInquiry } from '../models/Inquiry.js'
import { Property } from '../models/Property.js'
import { recordActivity } from '../models/Activity.js'
import { requireVisitor } from '../middleware/visitor.js'
import { writeLimiter } from '../middleware/rateLimit.js'
import { asyncHandler, AppError, notFound } from '../utils/errors.js'
import { inquiryCreateSchema, cancelSchema } from '../utils/schemas.js'

const router = Router()
router.use(requireVisitor)

const ACTIVE = { $nin: ['Cancelled', 'Rescheduled'] }
const isoDay = (offsetDays) => new Date(Date.now() + offsetDays * 86400000).toISOString().slice(0, 10)

async function createWithUniqueRef(doc) {
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      return await Inquiry.create({ ...doc, ref: `NF-${Math.floor(100000 + Math.random() * 900000)}` })
    } catch (err) {
      if (err?.code !== 11000) throw err
    }
  }
  throw new AppError(500, 'Could not generate a reference number. Please try again.')
}

// GET /api/inquiries  – everything this visitor has sent, newest first
router.get('/', asyncHandler(async (req, res) => {
  const items = await Inquiry.find({ visitorId: req.visitorId }).sort({ createdAt: -1 }).limit(200).lean()
  res.json({ items: items.map(serializeInquiry) })
}))

// POST /api/inquiries  – send an inquiry, book a site visit, or request a callback
router.post('/', writeLimiter, asyncHandler(async (req, res) => {
  const data = inquiryCreateSchema.parse(req.body)
  const property = await Property.findOne({ id: data.propertyId }).lean()
  if (!property) throw notFound('Property not found')

  const doc = {
    visitorId: req.visitorId, kind: data.kind, propertyId: property.id,
    propertyTitle: property.title, propertyImage: property.images[0], location: property.location, category: property.category, listingType: property.listingType,
    name: data.name, email: data.email, phone: data.phone,
  }

  if (data.kind === 'inquiry') {
    Object.assign(doc, { status: 'Sent', message: data.message, contactMethod: data.contactMethod, loan: property.listingType === 'Buy' && data.loan })
  }

  if (data.kind === 'callback') {
    Object.assign(doc, { status: 'Sent', callbackWindow: data.callbackWindow, message: `Please call me back: ${data.callbackWindow}.`, contactMethod: 'Phone call' })
  }

  if (data.kind === 'visit') {
    const { date, slot, mode, visitors } = data.visit
    if (date < isoDay(-1) || date > isoDay(60)) throw new AppError(400, 'Please choose a visit date within the next 60 days.')
    const taken = await Inquiry.exists({ propertyId: property.id, kind: 'visit', 'visit.date': date, 'visit.slot': slot, status: ACTIVE, visitorId: { $ne: req.visitorId } })
    if (taken) throw new AppError(409, 'That time slot has just been booked. Please pick another time.')
    // Booking again replaces this visitor's earlier visit for the same property.
    await Inquiry.updateMany({ visitorId: req.visitorId, propertyId: property.id, kind: 'visit', status: ACTIVE }, { $set: { status: 'Rescheduled' } })
    Object.assign(doc, { status: 'Pending confirmation', message: data.message, contactMethod: 'Phone call', visit: { date, slot, mode, visitors } })
  }

  const created = await createWithUniqueRef(doc)
  await recordActivity(req.visitorId, { type: data.kind === 'visit' ? 'visit' : 'inquiry', propertyId: property.id, location: property.location, propertyType: property.category, listingType: property.listingType })
  res.status(201).json({ inquiry: serializeInquiry(created) })
}))

// PATCH /api/inquiries/:id  { "status": "Cancelled" }
router.patch('/:id', asyncHandler(async (req, res) => {
  cancelSchema.parse(req.body)
  const inq = await Inquiry.findOneAndUpdate({ _id: req.params.id, visitorId: req.visitorId, status: ACTIVE }, { $set: { status: 'Cancelled' } }, { new: true }).lean()
  if (!inq) throw notFound('Active inquiry not found')
  res.json({ inquiry: serializeInquiry(inq) })
}))

// DELETE /api/inquiries/:id
router.delete('/:id', asyncHandler(async (req, res) => {
  const gone = await Inquiry.findOneAndDelete({ _id: req.params.id, visitorId: req.visitorId })
  if (!gone) throw notFound('Inquiry not found')
  res.status(204).end()
}))

export default router
