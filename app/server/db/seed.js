// server/db/seed.js
// Seeds the MongoDB database from the existing JSON files.
//
// ENHANCEMENT (Milestone 4): This is the migration bridge promised in the code
// review, it reads the original products.json and articles.json (the v1 data
// store) and inserts them into MongoDB, so the existing content is preserved
// while moving to the new data layer. It is idempotent: it clears each
// collection before inserting, so running it repeatedly never creates
// duplicates.
//
// Can be run directly with `node server/db/seed.js` against whatever MONGODB_URI
// is configured, and is also invoked automatically by index.js on startup when
// the database is empty so a fresh clone works with no manual seeding step.

const fs = require('fs')
const path = require('path')
const Product = require('./models/Product')
const Article = require('./models/Article')

const PRODUCTS_PATH = path.join(__dirname, '..', 'data', 'products.json')
const ARTICLES_PATH = path.join(__dirname, '..', 'data', 'articles.json')

/**
 * seedDatabase
 * Wipes and repopulates both collections from the JSON source files.
 * Assumes a live Mongoose connection already exists (connectDB was awaited).
 *
 * @returns {Promise<{products: number, articles: number}>} counts inserted
 */
async function seedDatabase() {
  const products = JSON.parse(fs.readFileSync(PRODUCTS_PATH, 'utf-8'))
  const articles = JSON.parse(fs.readFileSync(ARTICLES_PATH, 'utf-8'))

  // Clear existing documents so re running never duplicates data
  await Product.deleteMany({})
  await Article.deleteMany({})

  // insertMany runs all documents through schema validation. If any record
  // violates the schema, the whole insert throws, which is the point: bad
  // seed data fails loudly here instead of silently corrupting the catalog.
  await Product.insertMany(products)
  await Article.insertMany(articles)

  return { products: products.length, articles: articles.length }
}

/**
 * isDatabaseEmpty
 * Returns true if the products collection has no documents, used by index.js
 * to decide whether to auto seed on startup.
 */
async function isDatabaseEmpty() {
  const count = await Product.estimatedDocumentCount()
  return count === 0
}

// Allow `node server/db/seed.js` to run the seed standalone.
if (require.main === module) {
  const { connectDB, disconnectDB } = require('./connection')
  ;(async () => {
    await connectDB()
    const result = await seedDatabase()
    console.log(`Seeded ${result.products} products and ${result.articles} articles`)
    await disconnectDB()
    process.exit(0)
  })().catch(err => {
    console.error('Seed failed:', err)
    process.exit(1)
  })
}

module.exports = { seedDatabase, isDatabaseEmpty }
