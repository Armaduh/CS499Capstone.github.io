// server/db/models/Product.js
// Mongoose schema and model for products.
//
// ENHANCEMENT (Milestone 4): This schema is what the flat file JSON store never
// had, real field level validation enforced by the database layer. The code
// review flagged that a malformed JSON record (missing tags, price stored as a
// string) would only blow up at request time, deep in a route handler or even
// in the browser. Mongoose moves that validation to write time: a document that
// violates the schema is rejected before it is ever persisted, so bad data
// cannot enter the collection in the first place.

const { mongoose } = require('../connection')

const productSchema = new mongoose.Schema({
  // `id` is the human readable slug used in URLs (e.g. "fb-trucks-lowpro").
  // It is kept distinct from MongoDB's own _id and is uniquely indexed so
  // lookups by id are O(log n) against the index rather than a collection scan.
  id: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    match: [/^[a-z0-9-]+$/, 'id must be lowercase alphanumeric with hyphens only']
  },
  name: { type: String, required: true, trim: true },
  category: {
    type: String,
    required: true,
    // enum restricts category to known values at the database level, so an
    // invalid category can never be written even through the admin API.
    enum: ['fingerboarding', 'design']
  },
  subcategory: { type: String, trim: true, default: null },
  price: {
    type: Number,
    required: true,
    // min guards against negative prices, and the Number type guarantees
    // product.price.toFixed(2) on the client can never throw on a string.
    min: [0, 'price cannot be negative']
  },
  description: { type: String, default: '' },
  // Tags are a typed array of strings. Mongoose guarantees this is always an
  // array, so the search code never has to null check before iterating.
  tags: { type: [String], default: [] },
  inStock: { type: Boolean, default: true },
  featured: { type: Boolean, default: false }
}, {
  // Adds createdAt / updatedAt timestamps automatically, useful for an
  // admin surface and for sorting newest first later.
  timestamps: true
})

// Compound text capable index on the fields the catalog filters by most.
// category is indexed because every shop request can filter on it.
productSchema.index({ category: 1 })

module.exports = mongoose.model('Product', productSchema)
