// server/routes/products.js
// REST routes for the product catalog.
//
// ENHANCEMENT (Milestone 4, Databases): Routes now read from MongoDB via
// productsRepo.js (Mongoose) instead of the in memory products.json array.
// All repo calls are async, so each handler awaits its result. The relevance
// search from Milestone Three is preserved inside the repo, running over
// documents fetched from MongoDB.
//
// A ?featured=true query param is supported here, the Milestone Three fix for
// the home page, which previously downloaded the whole catalog and filtered
// client side. The DB now returns only featured records.
//
// The POST and PATCH routes are the admin write path promised in the code
// review. They are protected by requireAuth (JWT) so only an authenticated
// admin can create products or change stock, which the read only JSON store
// could never support.

const express = require('express')
const router = express.Router()
const { validateProductQuery, validateSlugParam } = require('../middleware/validate')
const { asyncHandler } = require('../middleware/errorHandler')
const { requireAuth } = require('../middleware/auth')
const {
  getAllProducts, getProductById, searchProducts,
  createProduct, updateProduct
} = require('../db/productsRepo')

// GET /api/products, list, with optional ?category, ?search, ?featured
router.get('/', validateProductQuery, asyncHandler(async (req, res) => {
  const { search, category } = req.query
  const featured = req.query.featured === 'true'

  const results = search
    ? await searchProducts(search, category)
    : await getAllProducts({ category, featured })

  res.json(results)
}))

// GET /api/products/:id, single product
router.get('/:id', validateSlugParam, asyncHandler(async (req, res) => {
  const product = await getProductById(req.params.id)
  if (!product) return res.status(404).json({ error: 'Product not found' })
  res.json(product)
}))

// POST /api/products, admin create (auth required)
// Mongoose schema validation rejects malformed bodies with a ValidationError,
// which the centralized error handler turns into a clean 400.
router.post('/', requireAuth, asyncHandler(async (req, res) => {
  const created = await createProduct(req.body)
  res.status(201).json(created)
}))

// PATCH /api/products/:id, admin partial update, e.g. toggle inStock (auth required)
router.patch('/:id', requireAuth, validateSlugParam, asyncHandler(async (req, res) => {
  const updated = await updateProduct(req.params.id, req.body)
  if (!updated) return res.status(404).json({ error: 'Product not found' })
  res.json(updated)
}))

module.exports = router
