import { z } from 'zod'
import { CATEGORIES, PROPERTY_TYPES, LISTING_TYPES, FURNISHING, AVAILABILITY, ACTIVITY_TYPES, VISIT_MODES, CONTACT_METHODS, CALLBACK_WINDOWS, SLOTS } from '../models/constants.js'

const trimmed = (min, max, label) => z.string({ required_error: `${label} is required` }).trim().min(min, `${label} must be at least ${min} characters`).max(max, `${label} must be at most ${max} characters`)

export const emailSchema = z.string({ required_error: 'Email is required' }).trim().toLowerCase().email('Please enter a valid email address').max(120)

// Indian mobile numbers: 10 digits starting 6-9, optionally prefixed with +91.
export const phoneSchema = z.string({ required_error: 'Mobile number is required' }).trim().refine((v) => {
  const d = v.replace(/\D/g, '')
  const ten = d.length === 12 && d.startsWith('91') ? d.slice(2) : d
  return /^[6-9]\d{9}$/.test(ten)
}, 'Please enter a valid 10-digit mobile number')

const contact = { name: trimmed(2, 80, 'Name'), phone: phoneSchema }

const propertyRef = { propertyId: z.number({ required_error: 'propertyId is required' }).int().positive() }

export const inquiryCreateSchema = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('inquiry'), ...propertyRef, ...contact, email: emailSchema,
    message: trimmed(10, 1000, 'Message'),
    contactMethod: z.enum(CONTACT_METHODS).default('Phone call'),
    loan: z.boolean().default(false),
  }),
  z.object({
    kind: z.literal('visit'), ...propertyRef, ...contact, email: emailSchema,
    message: z.string().trim().max(500).default(''),
    visit: z.object({
      date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD'),
      slot: z.enum(SLOTS, { errorMap: () => ({ message: 'Please choose a valid time slot' }) }),
      mode: z.enum(VISIT_MODES).default('In person'),
      visitors: z.number().int().min(1).max(10).default(1),
    }),
  }),
  z.object({
    kind: z.literal('callback'), ...propertyRef, ...contact,
    email: emailSchema.optional(),
    callbackWindow: z.enum(CALLBACK_WINDOWS, { errorMap: () => ({ message: 'Please choose a valid call window' }) }),
  }),
])

export const reviewSchema = z.object({
  name: trimmed(2, 60, 'Name'),
  rating: z.number().int().min(1, 'Rating must be 1 to 5').max(5, 'Rating must be 1 to 5'),
  text: trimmed(10, 1000, 'Review'),
})

export const activitySchema = z.object({
  type: z.enum(ACTIVITY_TYPES),
  propertyId: z.number().int().positive().optional(),
  location: z.string().trim().max(60).optional(),
  propertyType: z.string().trim().max(40).optional(),
  listingType: z.enum(LISTING_TYPES).optional(),
  filters: z.array(z.string().trim().max(80)).max(12).optional(),
})

export const propertyWriteSchema = z.object({
  title: trimmed(5, 140, 'Title'),
  type: z.enum(PROPERTY_TYPES),
  category: z.enum(CATEGORIES),
  listingType: z.enum(LISTING_TYPES),
  price: z.number().positive(),
  bhk: z.number().int().min(0).max(20).default(0),
  bathrooms: z.number().int().min(0).max(20).default(0),
  area: z.number().positive(),
  location: trimmed(2, 60, 'Location'),
  locality: trimmed(2, 80, 'Locality'),
  furnishing: z.enum(FURNISHING).default('Unfurnished'),
  availability: z.enum(AVAILABILITY).default('Ready to Move'),
  featured: z.boolean().default(false),
  lat: z.number().min(-90).max(90).optional(),
  lng: z.number().min(-180).max(180).optional(),
  agent: z.string().regex(/^[0-9a-f]{24}$/i, 'agent must be an Agent id'),
  images: z.array(z.string().url()).min(1).max(12),
  amenities: z.array(z.string().trim().min(1).max(60)).max(30).default([]),
  description: z.string().trim().max(2000).default(''),
})

export const favoriteNoteSchema = z.object({ note: z.string().trim().max(200) })
export const subscriberSchema = z.object({ email: emailSchema })
export const cancelSchema = z.object({ status: z.literal('Cancelled') })
