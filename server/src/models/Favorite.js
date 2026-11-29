import mongoose from 'mongoose'

const favoriteSchema = new mongoose.Schema(
  {
    visitorId: { type: String, required: true, index: true },
    propertyId: { type: Number, required: true },
    note: { type: String, default: '', maxlength: 200 },
    createdAt: { type: Date, default: Date.now },
  },
  { versionKey: false }
)
favoriteSchema.index({ visitorId: 1, propertyId: 1 }, { unique: true })

export const Favorite = mongoose.model('Favorite', favoriteSchema)
export const serializeFavorite = (f) => ({ propertyId: f.propertyId, note: f.note || '', createdAt: f.createdAt })
