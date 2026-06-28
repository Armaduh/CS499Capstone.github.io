const express = require('express')
const router = express.Router()
const articles = require('../data/articles.json')

router.get('/', (req, res) => {
  const { category } = req.query
  let results = [...articles]

  if (category && category !== 'all') {
    results = results.filter(a => a.category === category)
  }

  const listed = results.map(({ body, ...rest }) => rest)
  res.json(listed)
})

router.get('/:slug', (req, res) => {
  const slug = req.params.slug.replace(/[^a-z0-9-]/gi, '')
  const article = articles.find(a => a.slug === slug)
  if (!article) return res.status(404).json({ error: 'Article not found' })
  res.json(article)
})

module.exports = router
