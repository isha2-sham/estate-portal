import mongoose from 'mongoose'

mongoose.set('strictQuery', true)

export async function connectDB(uri) {
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 })
    const { host, port, name } = mongoose.connection
    console.log(`MongoDB connected: ${host}:${port}/${name}`)
  } catch (err) {
    console.error('\nCould not connect to MongoDB.')
    console.error(`  URI: ${uri.replace(/\/\/([^:]+):([^@]+)@/, '//$1:****@')}`)
    console.error(`  Reason: ${err.message}`)
    console.error('  Is MongoDB running? Try:  docker compose up -d   (from the project root)\n')
    throw err
  }
}

export const disconnectDB = () => mongoose.disconnect()
