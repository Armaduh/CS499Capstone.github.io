// server/db/models/Article.js
// Mongoose schema and model for magazine articles.
//
// ENHANCEMENT (Milestone 4): Same validation rationale as Product. The code
// review specifically called out that Article.jsx calls article.body.split()
// with no null check, here `body` is a typed String with a default, so it can
// never be null coming out of the database, and the slug is format validated.

const { mongoose } = require('../connection')

const articleSchema = new mongoose.Schema({
  // slug is the URL identifier (e.g. "why-i-cnc-my-own-parts"), uniquely indexed.
  slug: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    match: [/^[a-z0-9-]+$/, 'slug must be lowercase alphanumeric with hyphens only']
  },
  title: { type: String, required: true, trim: true },
  category: {
    type: String,
    required: true,
    // The canonical category set. These are the URL safe values used everywhere:
    // the data, the validation layer, and the magazine filter buttons all agree
    // on exactly this list, so a category written here can always be filtered on.
    enum: ['fabrication', 'car-audio', 'pc-hardware', 'fingerboarding', 'audio']
  },
  tags: { type: [String], default: [] },
  // Stored as an ISO date string to preserve the exact format the frontend
  // already renders, rather than converting to a Date object and back.
  date: { type: String, required: true },
  readTime: { type: Number, default: null },
  excerpt: { type: String, default: '' },
  // body has a default of empty string so the client split() can never throw.
  body: { type: String, default: '' },
  featured: { type: Boolean, default: false }
}, {
  timestamps: true
})

articleSchema.index({ category: 1 })

module.exports = mongoose.model('Article', articleSchema)
