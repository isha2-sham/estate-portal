import { env } from './config/env.js'
import { connectDB, disconnectDB } from './config/db.js'
import { createApp } from './app.js'

async function main() {
  if (env.NODE_ENV === 'production' && env.ADMIN_API_KEY === 'change-me-admin-key') {
    console.warn('WARNING: ADMIN_API_KEY is still the default. Set a strong value in .env.')
  }
  await connectDB(env.MONGODB_URI)
  const app = createApp()
  const server = app.listen(env.PORT, () => console.log(`NestFinder API listening on http://localhost:${env.PORT}/api  (${env.NODE_ENV})`))

  const shutdown = async (signal) => {
    console.log(`\n${signal} received, shutting down...`)
    server.close(async () => { await disconnectDB(); process.exit(0) })
  }
  process.on('SIGINT', () => shutdown('SIGINT'))
  process.on('SIGTERM', () => shutdown('SIGTERM'))
}

main().catch(() => process.exit(1))
