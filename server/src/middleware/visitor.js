import { AppError } from '../utils/errors.js'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// Visitors are anonymous. The browser creates a random id once and sends it with each request,
// so favorites, inquiries and activity are stored per visitor in MongoDB.
export function requireVisitor(req, res, next) {
  const id = req.header('x-visitor-id')
  if (!id || !UUID.test(id)) return next(new AppError(400, 'A valid x-visitor-id header is required.'))
  req.visitorId = id.toLowerCase()
  next()
}
