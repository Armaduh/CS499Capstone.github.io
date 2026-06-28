// server/index.js
// Entry point for the ArmadaMFG Express API server.
// Runs on port 3001. The Vite dev client on port 5173 proxies all /api/* requests here.
//
// ENHANCEMENT (Milestone 2): JWT auth route and centralized error handling middleware.
// The errorHandler catches anything forwarded via next(err) and returns a consistent
// JSON structure, with stack traces gated to development only.
//
// ENHANCEMENT (Milestone 4, Databases): The server now connects to MongoDB through
// Mongoose on startup. The connection string comes from the MONGODB_URI environment
// variable; if it is unset, an in memory MongoDB is started for development so the app
// runs with zero external setup. On first boot, if the products collection is empty,
// the JSON catalog is seeded into MongoDB automatically, a fresh clone works with one
// `npm start` and no manual migration step.
//
// Startup is async because the database connection must be established before the
// server begins accepting requests. The whole boot sequence is wrapped in start().

// Load environment variables from .env before anything else reads them
require('dotenv').config()

const express = require('express')
const cors = require('cors')
const helmet = require('helmet')               // Secure HTTP response headers
const rateLimit = require('express-rate-limit') // Per IP request limiting
const productsRouter = require('./routes/products')
const articlesRouter = require('./routes/articles')
const authRouter = require('./routes/auth')
const { errorHandler } = require('./middleware/errorHandler')
const { connectDB } = require('./db/connection')
const { seedDatabase, isDatabaseEmpty } = require('./db/seed')

const PORT = 3001

function buildApp() {
  const app = express()

  // Helmet sets CSP, X Frame Options, and other security headers with safe defaults
  app.use(helmet())

  // CORS locked to the Vite dev origin. GET for reads, POST/PATCH for auth + admin writes.
  // In production this origin would come from an env var (process.env.CORS_ORIGIN).
  app.use(cors({
    origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
    methods: ['GET', 'POST', 'PATCH'],
    allowedHeaders: ['Content-Type', 'Authorization']
  }))

  // Global rate limit: 300 requests per IP per 15 minutes
  app.use(rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 300,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many requests, slow down.' }
  }))

  // Stricter limit on auth endpoints to blunt brute force attempts
  app.use('/api/auth', rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 10,
    message: { error: 'Too many login attempts, try again later.' }
  }))

  app.use(express.json())

  app.use('/api/products', productsRouter)
  app.use('/api/articles', articlesRouter)
  app.use('/api/auth', authRouter)

  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() })
  })

  // 404 before the error handler so unknown routes get a clean 404
  app.use((req, res) => res.status(404).json({ error: 'Not found' }))

  // Centralized error handler MUST be last
  app.use(errorHandler)

  return app
}

async function start() {
  // 1. Connect to MongoDB (or start the in memory fallback)
  await connectDB()

  // 2. Startup validation + auto seed: if the catalog is empty, load it from JSON
  if (await isDatabaseEmpty()) {
    console.log('Product collection is empty, seeding from JSON...')
    const result = await seedDatabase()
    console.log(`Seeded ${result.products} products and ${result.articles} articles`)
  }

  // 3. Only now start accepting HTTP requests
  const app = buildApp()
  app.listen(PORT, () => {
    console.log(`ArmadaMFG server running on http://localhost:${PORT}`)
  })
}

// buildApp is exported so the test suite can mount the app without start()'s
// listen call. start() only runs when this file is executed directly.
if (require.main === module) {
  start().catch(err => {
    console.error('Server failed to start:', err)
    process.exit(1)
  })
}

module.exports = { buildApp, start }
