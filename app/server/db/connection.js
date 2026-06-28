// server/db/connection.js
// MongoDB connection management via Mongoose.
//
// ENHANCEMENT (Milestone 4, Databases): Replaces the flat file JSON data store
// with a real MongoDB database accessed through the Mongoose ODM, matching the
// plan laid out in the code review video.
//
// CONNECTION STRATEGY, the connection string is never hardcoded. It is read
// from the MONGODB_URI environment variable (loaded from a .env file that is
// gitignored), which is the standard industry pattern: the same code runs
// against a local database, a free MongoDB Atlas cluster, or a self hosted
// production server, and the ONLY thing that changes between them is one line
// in .env. Nothing about this opens an inbound port on the host machine, the
// app dials OUT to the database, it does not listen for connections.
//
// DEV / TEST FALLBACK, if MONGODB_URI is not set, the server spins up an
// in memory MongoDB instance using mongodb memory server. This lets the app
// and the automated test suite run with zero cloud connection and zero local
// install, which is what keeps `npm test` self contained. The in memory data
// lives only for the lifetime of the process.

const mongoose = require('mongoose')

// Loaded lazily only when needed, so production installs that set MONGODB_URI
// never pay the cost of pulling in the in memory server package.
let memoryServer = null

/**
 * connectDB
 * Establishes the Mongoose connection. Uses MONGODB_URI if present, otherwise
 * boots an ephemeral in memory MongoDB for development and testing.
 *
 * @returns {Promise<string>} the connection URI actually used
 */
async function connectDB() {
  let uri = process.env.MONGODB_URI

  if (!uri) {
    // No connection string configured, fall back to an in memory database.
    // This branch runs in development and in the test suite.
    const { MongoMemoryServer } = require('mongodb-memory-server')
    memoryServer = await MongoMemoryServer.create()
    uri = memoryServer.getUri()
    console.log('No MONGODB_URI set, started in-memory MongoDB for development')
  }

  // Mongoose buffers commands until the connection is open, so a single await
  // here is enough; route handlers can assume the connection is live.
  await mongoose.connect(uri, {
    // serverSelectionTimeoutMS keeps a misconfigured URI from hanging forever
    // it fails fast with a clear error after 8 seconds instead.
    serverSelectionTimeoutMS: 8000
  })

  console.log('MongoDB connected')
  return uri
}

/**
 * disconnectDB
 * Cleanly closes the Mongoose connection and stops the in memory server if one
 * was started. Called by the test suite teardown so the process can exit.
 */
async function disconnectDB() {
  await mongoose.connection.close()
  if (memoryServer) {
    await memoryServer.stop()
    memoryServer = null
  }
}

module.exports = { connectDB, disconnectDB, mongoose }
