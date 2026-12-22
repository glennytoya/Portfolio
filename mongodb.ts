import mongoose from 'mongoose'

const globalForMongoose = globalThis as typeof globalThis & {
  mongoosePromise?: Promise<typeof mongoose> | null
}

export async function connectDB() {
  // Checked here, not at import time, so a missing variable fails the request and not the whole build
  const uri = process.env.MONGODB_URI
  if (!uri) throw new Error('MONGODB_URI is not defined')

  // Reuse the connection across warm serverless invocations
  if (!globalForMongoose.mongoosePromise) {
    globalForMongoose.mongoosePromise = mongoose
      .connect(uri, { serverSelectionTimeoutMS: 8000, maxPoolSize: 10 })
      .catch(err => {
        // Never cache a failed attempt, otherwise every later request fails too
        globalForMongoose.mongoosePromise = null
        throw err
      })
  }

  return globalForMongoose.mongoosePromise
}
