// server/tests/db.test.js
// Unit tests for the MongoDB data layer (Mongoose models + repositories).
// Run with: node server/tests/db.test.js
//
// These tests run entirely against an in memory MongoDB started by connectDB()
// (no MONGODB_URI is set in the test process), so they need no cloud connection
// and no local MongoDB install. The database is seeded from the JSON files, the
// repositories and schema validation are exercised, and a NoSQL injection
// attempt is fired at the search path to confirm it is handled safely.

const { connectDB, disconnectDB } = require('../db/connection')
const { seedDatabase } = require('../db/seed')
const Product = require('../db/models/Product')
const productsRepo = require('../db/productsRepo')
const articlesRepo = require('../db/articlesRepo')

let passed = 0
let failed = 0

function assert(description, condition) {
  if (condition) { console.log(`  PASS  ${description}`); passed++ }
  else { console.error(`  FAIL  ${description}`); failed++ }
}

async function run() {
  console.log('Connecting to in-memory MongoDB and seeding...\n')
  await connectDB()
  await seedDatabase()

  // -------------------------------------------------------------------------
  // Seed + schema
  // -------------------------------------------------------------------------
  console.log('Seed & schema')

  const allProducts = await productsRepo.getAllProducts()
  assert('seeded products are present', allProducts.length > 0)
  assert('each product has a tags array', allProducts.every(p => Array.isArray(p.tags)))
  assert('each product price is a number', allProducts.every(p => typeof p.price === 'number'))

  // Schema validation: an invalid document must be rejected on write.
  let rejectedBadCategory = false
  try {
    await Product.create({ id: 'bad-1', name: 'Bad', category: 'not-a-category', price: 5 })
  } catch {
    rejectedBadCategory = true
  }
  assert('schema rejects an invalid category enum value', rejectedBadCategory)

  let rejectedNegativePrice = false
  try {
    await Product.create({ id: 'bad-2', name: 'Bad', category: 'design', price: -10 })
  } catch {
    rejectedNegativePrice = true
  }
  assert('schema rejects a negative price', rejectedNegativePrice)

  let rejectedBadId = false
  try {
    await Product.create({ id: 'Bad ID With Spaces', name: 'Bad', category: 'design', price: 5 })
  } catch {
    rejectedBadId = true
  }
  assert('schema rejects a malformed id', rejectedBadId)

  // -------------------------------------------------------------------------
  // productsRepo reads
  // -------------------------------------------------------------------------
  console.log('\nproductsRepo reads')

  const fingerboarding = await productsRepo.getAllProducts({ category: 'fingerboarding' })
  assert('category filter returns only that category',
    fingerboarding.every(p => p.category === 'fingerboarding'))

  const featured = await productsRepo.getAllProducts({ featured: true })
  assert('featured filter returns only featured products',
    featured.length > 0 && featured.every(p => p.featured === true))

  const first = allProducts[0]
  const byId = await productsRepo.getProductById(first.id)
  assert('getProductById returns the right product', byId && byId.id === first.id)
  assert('getProductById returns null for unknown id',
    (await productsRepo.getProductById('does-not-exist')) === null)

  // -------------------------------------------------------------------------
  // Relevance search (Milestone 3 scorer over Mongo documents)
  // -------------------------------------------------------------------------
  console.log('\nproductsRepo.searchProducts (Milestone 3 scorer + MongoDB)')

  const truckResults = await productsRepo.searchProducts('trucks')
  assert('search returns results for a known term', truckResults.length > 0)
  assert('search results relate to the query',
    truckResults.every(p =>
      p.name.toLowerCase().includes('truck') ||
      p.tags.some(t => t.toLowerCase().includes('truck')) ||
      (p.description || '').toLowerCase().includes('truck')))

  const empty = await productsRepo.searchProducts('')
  assert('empty query returns full catalog', empty.length === allProducts.length)

  const nonsense = await productsRepo.searchProducts('zzzznonexistent')
  assert('nonsense query returns nothing', nonsense.length === 0)

  // NoSQL injection attempt: a query operator smuggled as a string must be
  // treated as a literal search term, not executed. Mongoose binds it as a
  // value, and the scorer just finds no match.
  let injectionThrew = false
  let stillIntact = false
  try {
    await productsRepo.searchProducts('{"$ne": null}')
    stillIntact = (await Product.estimatedDocumentCount()) === allProducts.length
  } catch {
    injectionThrew = true
  }
  assert('NoSQL injection string does not throw', !injectionThrew)
  assert('collection is intact after injection attempt', stillIntact)

  // -------------------------------------------------------------------------
  // Admin write path
  // -------------------------------------------------------------------------
  console.log('\nproductsRepo writes')

  const created = await productsRepo.createProduct({
    id: 'test-widget', name: 'Test Widget', category: 'design', price: 12.5, tags: ['test']
  })
  assert('createProduct inserts and returns the product', created.id === 'test-widget')

  const updated = await productsRepo.updateProduct('test-widget', { inStock: false })
  assert('updateProduct applies a partial update', updated.inStock === false)

  // -------------------------------------------------------------------------
  // articlesRepo
  // -------------------------------------------------------------------------
  console.log('\narticlesRepo')

  const allArticles = await articlesRepo.getAllArticles()
  assert('getAllArticles returns articles', allArticles.length > 0)
  assert('list items omit the body field', allArticles.every(a => a.body === undefined))

  const oneArticle = allArticles[0]
  const full = await articlesRepo.getArticleBySlug(oneArticle.slug)
  assert('getArticleBySlug returns the full body',
    typeof full.body === 'string' && full.body.length > 0)
  assert('getArticleBySlug returns null for unknown slug',
    (await articlesRepo.getArticleBySlug('does-not-exist')) === null)

  const cncArticles = await articlesRepo.searchArticles('cnc')
  assert('article search returns results for a known term', cncArticles.length > 0)

  // -------------------------------------------------------------------------
  console.log(`\n${'='.repeat(40)}`)
  console.log(`Results: ${passed} passed, ${failed} failed`)

  await disconnectDB()
  if (failed > 0) process.exit(1)
}

run().catch(err => {
  console.error('Test run crashed:', err)
  process.exit(1)
})
