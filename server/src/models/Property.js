import mongoose from 'mongoose'
import { LISTING_TYPES, PROPERTY_TYPES, CATEGORIES, FURNISHING, AVAILABILITY } from './constants.js'
import { serializeAgent } from './Agent.js'

const propertySchema = new mongoose.Schema(
  {
    // Public numeric id used in URLs (/properties/7). MongoDB's own _id is kept internally.
    id: { type: Number, required: true, unique: true },
    title: { type: String, required: true, trim: true, maxlength: 140 },
    type: { type: String, enum: PROPERTY_TYPES, required: true },
    category: { type: String, enum: CATEGORIES, required: true },
    listingType: { type: String, enum: LISTING_TYPES, required: true },
    price: { type: Number, required: true, min: 0 },
    bhk: { type: Number, min: 0, max: 20, default: 0 },
    bathrooms: { type: Number, min: 0, max: 20, default: 0 },
    area: { type: Number, required: true, min: 1 },
    location: { type: String, required: true, trim: true },
    locality: { type: String, required: true, trim: true },
    furnishing: { type: String, enum: FURNISHING, default: 'Unfurnished' },
    availability: { type: String, enum: AVAILABILITY, default: 'Ready to Move' },
    featured: { type: Boolean, default: false },
    postedAt: { type: Date, default: Date.now },
    rating: { type: Number, min: 0, max: 5, default: 0 },
    reviewCount: { type: Number, min: 0, default: 0 },
    lat: { type: Number, min: -90, max: 90 },
    lng: { type: Number, min: -180, max: 180 },
    agent: { type: mongoose.Schema.Types.ObjectId, ref: 'Agent', required: true },
    images: { type: [String], validate: [(v) => v.length > 0, 'At least one image is required'] },
    amenities: { type: [String], default: [] },
    description: { type: String, default: '', maxlength: 2000 },
  },
  { timestamps: true }
)

propertySchema.index({ listingType: 1, location: 1, price: 1 })
propertySchema.index({ listingType: 1, category: 1 })
propertySchema.index({ featured: -1, postedAt: -1 })

export const Property = mongoose.model('Property', propertySchema)

const DAY = 86400000
export function serializeProperty(p) {
  const { _id, __v, agent, createdAt, updatedAt, ...rest } = p
  return {
    ...rest,
    postedDaysAgo: Math.max(0, Math.floor((Date.now() - new Date(p.postedAt).getTime()) / DAY)),
    agent: agent && agent._id ? serializeAgent(agent) : null,
  }
}
