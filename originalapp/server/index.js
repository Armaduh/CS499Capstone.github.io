const express = require('express')
const cors = require('cors')
const helmet = require('helmet')
const rateLimit = require('express-rate-limit')
const productsRouter = require('./routes/products')
const articlesRouter = require('./routes/articles')

const app = express()
const PORT = 3001

app.use(helmet())

app.use(cors({
  origin: 'http://localhost:5173',
  methods: ['GET'],
  allowedHeaders: ['Content-Type']
}))

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests, slow down.' }
})
app.use(limiter)

app.use(express.json())

app.use('/api/products', productsRouter)
app.use('/api/articles', articlesRouter)

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
})

app.use((req, res) => {
  res.status(404).json({ error: 'Not found' })
})

app.listen(PORT, () => {
  console.log(`ArmadaMFG server running on http://localhost:${PORT}`)
})
