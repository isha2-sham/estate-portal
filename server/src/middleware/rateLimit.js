import rateLimit from 'express-rate-limit'
import { env } from '../config/env.js'

const off = env.RATE_LIMIT_DISABLED === 'true' || env.NODE_ENV === 'test'
const make = (max, message) =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    skip: () => off,
    message: { error: { message } },
  })

export const generalLimiter = make(600, 'Too many requests. Please try again in a few minutes.')
export const writeLimiter = make(60, 'Too many submissions. Please try again later.')
