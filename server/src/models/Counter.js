import mongoose from 'mongoose'

// Hands out the next numeric property id.
const counterSchema = new mongoose.Schema({ _id: String, seq: { type: Number, default: 0 } })
export const Counter = mongoose.model('Counter', counterSchema)

export async function nextSequence(name) {
  const doc = await Counter.findOneAndUpdate({ _id: name }, { $inc: { seq: 1 } }, { new: true, upsert: true })
  return doc.seq
}
