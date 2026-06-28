const express = require('express')
const router = express.Router()
const products = require('../data/products.json')

router.get('/', (req, res) => {
  const { search, category } = req.query
  let results = [...products]

  if (category && category !== 'all') {
    results = results.filter(p => p.category === category)
  }

  if (search) {
    const q = search.toLowerCase().trim().slice(0, 100)
    results = results.filter(p =>
      p.name.toLowerCase().includes(q) ||
      p.description.toLowerCase().includes(q) ||
      p.tags.some(t => t.toLowerCase().includes(q))
    )
  }

  res.json(results)
})

router.get('/:id', (req, res) => {
  const id = req.params.id.replace(/[^a-z0-9-]/gi, '')
  const product = products.find(p => p.id === id)
  if (!product) return res.status(404).json({ error: 'Product not found' })
  res.json(product)
})

module.exports = router
