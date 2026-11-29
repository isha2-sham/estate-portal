import { ZodError } from 'zod'
import { AppError } from '../utils/errors.js'

export function notFoundHandler(req, res) {
  res.status(404).json({ error: { message: `Route not found: ${req.method} ${req.originalUrl}` } })
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  if (err instanceof ZodError) {
    return res.status(400).json({
      error: { message: 'Validation failed', details: err.issues.map((i) => ({ field: i.path.join('.'), message: i.message })) },
    })
  }
  if (err instanceof AppError) return res.status(err.status).json({ error: { message: err.message, details: err.details } })
  if (err?.type === 'entity.parse.failed') return res.status(400).json({ error: { message: 'Request body is not valid JSON.' } })
  if (err?.name === 'CastError') return res.status(400).json({ error: { message: `Invalid value for "${err.path}".` } })
  if (err?.code === 11000) return res.status(409).json({ error: { message: 'That record already exists.' } })
  console.error(err)
  res.status(500).json({ error: { message: 'Something went wrong on the server.' } })
}
