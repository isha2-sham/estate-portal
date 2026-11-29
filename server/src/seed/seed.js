import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import mongoose from 'mongoose'
import { env } from '../config/env.js'
import { connectDB, disconnectDB } from '../config/db.js'
import { Agent } from '../models/Agent.js'
import { Property } from '../models/Property.js'
import { Review } from '../models/Review.js'
import { Counter } from '../models/Counter.js'
import { Favorite } from '../models/Favorite.js'
import { Inquiry } from '../models/Inquiry.js'
import { Activity } from '../models/Activity.js'
import { Subscriber } from '../models/Subscriber.js'

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), 'data')
const read = (name) => JSON.parse(fs.readFileSync(path.join(dir, name), 'utf8'))
const DAY = 86400000

/**
 * Loads the sample catalogue into MongoDB. Safe to run repeatedly:
 * agents and properties are upserted, and seeded reviews are replaced.
 * With { fresh: true } every collection (including visitor data) is wiped first.
 */
export async function runSeed({ fresh = false } = {}) {
  if (fresh) {
    await Promise.all([Agent, Property, Review, Counter, Favorite, Inquiry, Activity, Subscriber].map((m) => m.deleteMany({})))
  }
  const agents = read('agents.json')
  const props = read('properties.json')
  const reviews = read('reviews.json')

  const agentIds = {}
  for (const a of agents) {
    const { code, ...fields } = a
    const doc = await Agent.findOneAndUpdate({ code }, { $set: { code, ...fields } }, { upsert: true, new: true })
    agentIds[code] = doc._id
  }

  const now = Date.now()
  for (const p of props) {
    const { agentCode, postedDaysAgo, ...fields } = p
    const postedAt = new Date(now - postedDaysAgo * DAY - p.id * 60000)
    await Property.findOneAndUpdate({ id: p.id }, { $set: { ...fields, agent: agentIds[agentCode], postedAt } }, { upsert: true, new: true, runValidators: true })
  }
  await Counter.findOneAndUpdate({ _id: 'property' }, { $set: { seq: Math.max(...props.map((p) => p.id)) } }, { upsert: true })

  await Review.deleteMany({ seeded: true })
  await Review.insertMany(reviews.map(({ weeksAgo, ...r }) => ({ ...r, seeded: true, visitorId: null, createdAt: new Date(now - weeksAgo * 7 * DAY) })))

  return { agents: agents.length, properties: props.length, reviews: reviews.length }
}

// Run directly:  npm run seed   or   npm run seed:fresh
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const fresh = process.argv.includes('--fresh')
  try {
    await connectDB(env.MONGODB_URI)
    const r = await runSeed({ fresh })
    console.log(`${fresh ? 'Wiped the database and seeded' : 'Seeded'} ${r.agents} agents, ${r.properties} properties and ${r.reviews} reviews.`)
    await disconnectDB()
    process.exit(0)
  } catch {
    await mongoose.disconnect().catch(() => {})
    process.exit(1)
  }
}
