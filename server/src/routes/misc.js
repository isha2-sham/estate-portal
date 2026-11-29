import { Router } from 'express'
import mongoose from 'mongoose'
import { Subscriber } from '../models/Subscriber.js'
import { writeLimiter } from '../middleware/rateLimit.js'
import { asyncHandler } from '../utils/errors.js'
import { subscriberSchema } from '../utils/schemas.js'
import { getMeta } from '../services/meta.js'

const router = Router()

router.get('/health', (req, res) => {
  const states = ['disconnected', 'connected', 'connecting', 'disconnecting']
  const db = states[mongoose.connection.readyState] || 'unknown'
  res.status(db === 'connected' ? 200 : 503).json({ status: db === 'connected' ? 'ok' : 'degraded', db, time: new Date().toISOString() })
})

router.get('/meta', asyncHandler(async (req, res) => res.json(await getMeta())))

router.post('/subscribers', writeLimiter, asyncHandler(async (req, res) => {
  const { email } = subscriberSchema.parse(req.body)
  if (await Subscriber.exists({ email })) return res.json({ subscribed: true, alreadySubscribed: true })
  await Subscriber.create({ email })
  res.status(201).json({ subscribed: true, alreadySubscribed: false })
}))

export default router
