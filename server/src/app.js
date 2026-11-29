import path from 'node:path'
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'
import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import morgan from 'morgan'
import { env, clientOrigins } from './config/env.js'
import { generalLimiter } from './middleware/rateLimit.js'
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js'
import propertyRoutes from './routes/properties.js'
import favoriteRoutes from './routes/favorites.js'
import inquiryRoutes from './routes/inquiries.js'
import activityRoutes from './routes/activity.js'
import miscRoutes from './routes/misc.js'

export function createApp() {
  const app = express()
  app.set('trust proxy', 1)
  app.disable('x-powered-by')
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' }, contentSecurityPolicy: false }))
  app.use(cors({ origin: clientOrigins, allowedHeaders: ['Content-Type', 'x-visitor-id', 'x-admin-key'] }))
  app.use(express.json({ limit: '100kb' }))
  if (env.NODE_ENV !== 'test') app.use(morgan(env.NODE_ENV === 'production' ? 'combined' : 'dev'))

  const api = express.Router()
  api.use(generalLimiter)
  api.use('/properties', propertyRoutes)
  api.use('/favorites', favoriteRoutes)
  api.use('/inquiries', inquiryRoutes)
  api.use(activityRoutes)
  api.use(miscRoutes)
  api.use(notFoundHandler)
  app.use('/api', api)

  // In production the server also serves the built React app (run "npm run build" in the project root first).
  const dist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../dist')
  if (env.NODE_ENV === 'production' && fs.existsSync(dist)) {
    app.use(express.static(dist))
    app.get('*', (req, res) => res.sendFile(path.join(dist, 'index.html')))
  }

  app.use(errorHandler)
  return app
}
