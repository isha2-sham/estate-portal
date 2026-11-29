import mongoose from 'mongoose'
import { INQUIRY_KINDS, INQUIRY_STATUSES, LISTING_TYPES, VISIT_MODES } from './constants.js'

const inquirySchema = new mongoose.Schema(
  {
    visitorId: { type: String, required: true, index: true },
    ref: { type: String, required: true, unique: true },
    kind: { type: String, enum: INQUIRY_KINDS, required: true },
    status: { type: String, enum: INQUIRY_STATUSES, required: true },
    propertyId: { type: Number, required: true, index: true },
    // A snapshot of the property at the time of the request, so the list still reads well if the listing changes.
    propertyTitle: String,
    propertyImage: String,
    location: String,
    category: String,
    listingType: { type: String, enum: LISTING_TYPES },
    name: { type: String, required: true, trim: true },
    email: { type: String, trim: true, lowercase: true },
    phone: { type: String, required: true, trim: true },
    message: { type: String, default: '', maxlength: 1000 },
    contactMethod: String,
    loan: { type: Boolean, default: false },
    callbackWindow: String,
    visit: {
      date: String, // YYYY-MM-DD
      slot: String,
      mode: { type: String, enum: VISIT_MODES },
      visitors: Number,
    },
  },
  { timestamps: true, versionKey: false }
)
inquirySchema.index({ propertyId: 1, 'visit.date': 1, 'visit.slot': 1 })

export const Inquiry = mongoose.model('Inquiry', inquirySchema)

export function serializeInquiry(i) {
  const out = {
    id: String(i._id), ref: i.ref, kind: i.kind, status: i.status, propertyId: i.propertyId,
    propertyTitle: i.propertyTitle, propertyImage: i.propertyImage, location: i.location, category: i.category, listingType: i.listingType,
    name: i.name, email: i.email, phone: i.phone, message: i.message, contactMethod: i.contactMethod, loan: i.loan,
    createdAt: i.createdAt, updatedAt: i.updatedAt,
  }
  if (i.kind === 'visit' && i.visit) out.visit = { date: i.visit.date, slot: i.visit.slot, mode: i.visit.mode, visitors: i.visit.visitors }
  if (i.kind === 'callback') out.callbackWindow = i.callbackWindow
  return out
}
