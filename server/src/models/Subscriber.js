import mongoose from 'mongoose'

const subscriberSchema = new mongoose.Schema(
  { email: { type: String, required: true, unique: true, lowercase: true, trim: true }, createdAt: { type: Date, default: Date.now } },
  { versionKey: false }
)
export const Subscriber = mongoose.model('Subscriber', subscriberSchema)
