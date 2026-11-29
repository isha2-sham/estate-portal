import mongoose from 'mongoose'

const agentSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, trim: true }, // stable key used by the seed data, e.g. "a1"
    name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    rating: { type: Number, min: 0, max: 5, default: 4.5 },
    deals: { type: Number, min: 0, default: 0 },
    photo: { type: String, default: '' },
  },
  { timestamps: true }
)

export const serializeAgent = (a) => ({ id: String(a._id), name: a.name, phone: a.phone, email: a.email, rating: a.rating, deals: a.deals, photo: a.photo })

export const Agent = mongoose.model('Agent', agentSchema)
