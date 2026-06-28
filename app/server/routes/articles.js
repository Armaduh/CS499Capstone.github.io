// server/routes/articles.js
// REST routes for the magazine article catalog.
//
// ENHANCEMENT (Milestone 4, Databases): Now backed by MongoDB through
// articlesRepo.js (Mongoose) instead of articles.json held in memory. Repo
// calls are async. Supports ?category, ?search, and ?featured.

const express = require('express')
const router = express.Router()
const { validateArticleQuery, validateSlugParam } = require('../middleware/validate')
const { asyncHandler } = require('../middleware/errorHandler')
const { getAllArticles, getArticleBySlug, searchArticles } = require('../db/articlesRepo')

// GET /api/articles, lightweight list (no body), optional ?category, ?search, ?featured
router.get('/', validateArticleQuery, asyncHandler(async (req, res) => {
  const { category, search } = req.query
  const featured = req.query.featured === 'true'

  const results = search
    ? await searchArticles(search, category)
    : await getAllArticles({ category, featured })

  res.json(results)
}))

// GET /api/articles/:slug, full article including body
router.get('/:slug', validateSlugParam, asyncHandler(async (req, res) => {
  const article = await getArticleBySlug(req.params.slug)
  if (!article) return res.status(404).json({ error: 'Article not found' })
  res.json(article)
}))

module.exports = router
