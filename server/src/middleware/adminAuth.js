import crypto from 'node:crypto'
import { env } from '../config/env.js'
import { AppError } from '../utils/errors.js'

export function requireAdmin(req, res, next) {
  const given = Buffer.from(String(req.header('x-admin-key') || ''))
  const expected = Buffer.from(env.ADMIN_API_KEY)
  const ok = given.length === expected.length && crypto.timingSafeEqual(given, expected)
  if (!ok) return next(new AppError(401, 'Admin key missing or incorrect.'))
  next()
}
