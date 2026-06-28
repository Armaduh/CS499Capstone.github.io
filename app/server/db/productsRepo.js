// server/db/productsRepo.js
// Data access layer for products, backed by MongoDB via the Mongoose model.
//
// ENHANCEMENT (Milestone 4): Replaces the in memory JSON array. Every read goes
// through Mongoose, which means category filtering and id lookup now run against
// indexed MongoDB queries instead of JavaScript Array.filter over a flat file.
//
// The Milestone 3 relevance search is preserved: searchProducts fetches the
// candidate set from MongoDB (optionally pre filtered by category) and then
// runs the weighted scorer from utils/search.js over those documents. The DB
// handles retrieval; the custom algorithm handles ranking.
//
// SECURITY NOTE: Mongoose queries here pass user input only as values in query
// objects (e.g. { category }), never as raw query operators built from strings.
// Combined with the express validator layer that constrains category to an
// allowlist and strips the search string, this closes off NoSQL injection, a
// user cannot smuggle a query operator like $where or $ne through these calls.

const Product = require('./models/Product')
const { searchProducts: scoreProducts } = require('../utils/search')

/**
 * toPlain
 * Converts a Mongoose document to a plain object shaped exactly like the old
 * JSON records, so the frontend sees an identical response contract and no
 * client code had to change in the migration. The Mongo _id and __v are dropped.
 */
function toPlain(doc) {
  return {
    id: doc.id,
    name: doc.name,
    category: doc.category,
    subcategory: doc.subcategory,
    price: doc.price,
    description: doc.description,
    tags: doc.tags,
    inStock: doc.inStock,
    featured: doc.featured
  }
}

/**
 * getAllProducts
 * Returns products, optionally filtered by category and/or featured flag.
 * The featured filter is applied in the DB query, this is the Milestone 3
 * fix for the home page, which previously fetched the whole catalog and
 * filtered client side.
 *
 * @param {Object} opts
 * @param {string|null} opts.category
 * @param {boolean} opts.featured
 * @returns {Promise<Object[]>}
 */
async function getAllProducts({ category = null, featured = false } = {}) {
  const query = {}
  if (category && category !== 'all') query.category = category
  if (featured) query.featured = true

  const docs = await Product.find(query).sort({ name: 1 }).lean()
  return docs.map(toPlain)
}

/**
 * getProductById
 * Single record lookup against the unique id index.
 * @param {string} id
 * @returns {Promise<Object|null>}
 */
async function getProductById(id) {
  const doc = await Product.findOne({ id }).lean()
  return doc ? toPlain(doc) : null
}

/**
 * searchProducts
 * Relevance ranked search. Pulls the candidate set from MongoDB (narrowed by
 * category when provided) and ranks it with the Milestone 3 weighted scorer.
 *
 * @param {string} queryStr   raw search string from the client
 * @param {string|null} category  optional category pre filter
 * @returns {Promise<Object[]>} products ordered by relevance
 */
async function searchProducts(queryStr, category = null) {
  // Fetch candidates from the database first. For this catalog size we score
  // the full (optionally category filtered) set; the comment in search.js
  // explains why the custom scorer is kept over Mongo's $text search.
  const candidates = await getAllProducts({ category })

  // scoreProducts is the pure Milestone 3 function, it takes an array and the
  // query string and returns the ranked, score filtered subset.
  return scoreProducts(candidates, queryStr)
}

/**
 * createProduct
 * Admin write path. Mongoose validates the document against the schema before
 * insert, so invalid data is rejected with a ValidationError.
 * @param {Object} data
 * @returns {Promise<Object>}
 */
async function createProduct(data) {
  const doc = await Product.create(data)
  return toPlain(doc)
}

/**
 * updateProduct
 * Admin write path for partial updates (e.g. toggling inStock). runValidators
 * ensures the update is checked against the schema, not just the initial insert.
 * @param {string} id
 * @param {Object} patch
 * @returns {Promise<Object|null>}
 */
async function updateProduct(id, patch) {
  const doc = await Product.findOneAndUpdate({ id }, patch, {
    new: true,            // return the updated document, not the original
    runValidators: true   // enforce schema rules on the patched fields
  }).lean()
  return doc ? toPlain(doc) : null
}

module.exports = {
  getAllProducts,
  getProductById,
  searchProducts,
  createProduct,
  updateProduct
}
