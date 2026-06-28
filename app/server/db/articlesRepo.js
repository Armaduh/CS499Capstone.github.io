// server/db/articlesRepo.js
// Data access layer for articles, backed by MongoDB via the Mongoose model.
// Mirrors productsRepo. The list path omits the body field to keep list
// responses lightweight, matching the original API contract; the single article
// path returns the full body.

const Article = require('./models/Article')
const { searchArticles: scoreArticles } = require('../utils/search')

// List shape: everything except the full body.
function toListItem(doc) {
  return {
    id: doc.slug,
    slug: doc.slug,
    title: doc.title,
    category: doc.category,
    tags: doc.tags,
    date: doc.date,
    readTime: doc.readTime,
    excerpt: doc.excerpt,
    featured: doc.featured
  }
}

// Full shape: list fields plus body.
function toFull(doc) {
  return { ...toListItem(doc), body: doc.body }
}

/**
 * getAllArticles
 * Lightweight article list, optionally filtered by category and/or featured.
 * Sorted newest first by date. body is never included here.
 */
async function getAllArticles({ category = null, featured = false } = {}) {
  const query = {}
  if (category && category !== 'all') query.category = category
  if (featured) query.featured = true

  // Projection excludes body at the database level so it never leaves Mongo
  // for list requests, more efficient than fetching then stripping in JS.
  const docs = await Article.find(query, { body: 0 }).sort({ date: -1 }).lean()
  return docs.map(toListItem)
}

/**
 * getArticleBySlug
 * Full single article including body, looked up against the unique slug index.
 */
async function getArticleBySlug(slug) {
  const doc = await Article.findOne({ slug }).lean()
  return doc ? toFull(doc) : null
}

/**
 * searchArticles
 * Relevance ranked article search using the Milestone 3 scorer over candidates
 * pulled from MongoDB. body is excluded from scoring (same reasoning as
 * Milestone 3, scoring full bodies lets an incidental mention outrank a title).
 */
async function searchArticles(queryStr, category = null) {
  const candidates = await getAllArticles({ category })
  return scoreArticles(candidates, queryStr)
}

module.exports = { getAllArticles, getArticleBySlug, searchArticles }
