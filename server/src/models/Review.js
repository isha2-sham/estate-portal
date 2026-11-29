import mongoose from 'mongoose'

const reviewSchema = new mongoose.Schema(
  {
    propertyId: { type: Number, required: true, index: true },
    visitorId: { type: String, default: null }, // null for seeded sample reviews
    name: { type: String, required: true, trim: true, maxlength: 60 },
    rating: { type: Number, required: true, min: 1, max: 5 },
    text: { type: String, required: true, trim: true, maxlength: 1000 },
    seeded: { type: Boolean, default: false },
    createdAt: { type: Date, default: Date.now },
  },
  { versionKey: false }
)
reviewSchema.index({ propertyId: 1, createdAt: -1 })

export const Review = mongoose.model('Review', reviewSchema)
export const serializeReview = (r) => ({ id: String(r._id), propertyId: r.propertyId, name: r.name, rating: r.rating, text: r.text, createdAt: r.createdAt })
