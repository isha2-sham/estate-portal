import { Router } from 'express'
import { Activity, recordActivity, serializeActivity } from '../models/Activity.js'
import { requireVisitor } from '../middleware/visitor.js'
import { asyncHandler } from '../utils/errors.js'
import { activitySchema } from '../utils/schemas.js'
import { buildInsights } from '../services/insights.js'

const router = Router()

// POST /api/activity  – record a browsing event (view, search, filter, tour, compare)
router.post('/activity', requireVisitor, asyncHandler(async (req, res) => {
  const event = activitySchema.parse(req.body)
  await recordActivity(req.visitorId, event)
  res.status(201).json({ ok: true })
}))

// GET /api/activity  – this visitor's latest events
router.get('/activity', requireVisitor, asyncHandler(async (req, res) => {
  const items = await Activity.find({ visitorId: req.visitorId }).sort({ createdAt: -1 }).limit(100).lean()
  res.json({ items: items.map(serializeActivity) })
}))

// DELETE /api/activity  – reset the visitor's history (and therefore their insights)
router.delete('/activity', requireVisitor, asyncHandler(async (req, res) => {
  await Activity.deleteMany({ visitorId: req.visitorId })
  res.status(204).end()
}))

// GET /api/insights  – buyer-behaviour analysis and personalised recommendations
router.get('/insights', requireVisitor, asyncHandler(async (req, res) => {
  res.json(await buildInsights(req.visitorId))
}))

export default router
