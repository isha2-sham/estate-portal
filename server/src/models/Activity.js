import mongoose from 'mongoose'
import { ACTIVITY_TYPES, LISTING_TYPES } from './constants.js'

const activitySchema = new mongoose.Schema(
  {
    visitorId: { type: String, required: true },
    type: { type: String, enum: ACTIVITY_TYPES, required: true },
    propertyId: Number,
    location: String,
    propertyType: String,
    listingType: { type: String, enum: LISTING_TYPES },
    filters: { type: [String], default: undefined },
    createdAt: { type: Date, default: Date.now },
  },
  { versionKey: false }
)
activitySchema.index({ visitorId: 1, createdAt: -1 })

export const Activity = mongoose.model('Activity', activitySchema)

const MAX_PER_VISITOR = 400
export async function recordActivity(visitorId, event) {
  const doc = await Activity.create({ visitorId, ...event })
  // Keep the collection small: trim the oldest events once a visitor passes the cap.
  if (Math.random() < 0.1) {
    const count = await Activity.countDocuments({ visitorId })
    if (count > MAX_PER_VISITOR) {
      const old = await Activity.find({ visitorId }).sort({ createdAt: 1 }).limit(count - MAX_PER_VISITOR).select('_id').lean()
      await Activity.deleteMany({ _id: { $in: old.map((o) => o._id) } })
    }
  }
  return doc
}
export const serializeActivity = (a) => ({ id: String(a._id), type: a.type, propertyId: a.propertyId, location: a.location, propertyType: a.propertyType, listingType: a.listingType, filters: a.filters || [], createdAt: a.createdAt })
