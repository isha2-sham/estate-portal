import 'dotenv/config'
import { connectDB } from '../src/config/db.js'
import { env } from '../src/config/env.js'
import { createApp } from '../src/app.js'

const app = createApp()
let ready = null

export default async function handler(req, res) {
  if (!ready) {
    ready = connectDB(env.MONGODB_URI)
  }
  await ready
  return app(req, res)
}
