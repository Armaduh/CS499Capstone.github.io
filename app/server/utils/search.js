// server/utils/search.js
// Relevance-ranked search for products and articles.
//
// ENHANCEMENT (Milestone 3): Replaces the original flat substring filter that
// treated every match identically regardless of where the query appeared.
// The original returned results in insertion order with no way to distinguish
// "trucks" matching the product name versus matching a tag versus appearing
// once in a 200-word description. This module implements a multi factor
// scoring function that assigns numeric relevance scores and sorts results
// so the most relevant items appear first.
//
// RELATIONSHIP TO THE DATABASE (Milestone 4): This algorithm is deliberately
// kept after the MongoDB migration rather than replaced by Mongoose's built in
// $text search. MongoDB text search cannot express this exact weighting scheme
// (name vs tags vs description) or the AND with prefix bonus behavior, and the
// custom scoring was the core of the Milestone 3 enhancement. The repositories
// (productsRepo / articlesRepo) pull candidate documents from MongoDB and then
// hand them to this scorer, so the database does coarse retrieval and this
// module does fine grained relevance ranking. The two enhancements compose.
//
// Algorithm overview:
//   1. Tokenize the query string into individual terms.
//   2. For each candidate item, compute a score by summing weighted signal values.
//   3. Filter out items with score = 0 (no match at all).
//   4. Sort descending by score; items with equal scores preserve original order
//      (stable sort, provided by V8 since Node 11).
//
// Scoring signals (per term, accumulated):
//   Field weights:    name 40  |  tags 20  |  excerpt/description 8
//   Position bonus:  +15 if the field VALUE starts with the term (prefix match)
//   Exact match:     +20 if the full query (pre-tokenization) equals the field value
//   Multi-term:      each term scored independently; results require ALL terms to
//                    match at least one field (AND semantics)
//
// Time complexity: O(n * t * f)
//   n = number of candidate items scored
//   t = number of query terms (bounded by MAX_TERMS)
//   f = number of scored fields per item (constant: 3)
// Linear in the candidate set size.
//
// Space complexity: O(n) for the scored working array.

// Maximum number of terms extracted from a query.
// Caps computational work and prevents abuse via extremely long queries.
// The input is also capped at 100 chars upstream by the validation middleware,
// but this provides a second layer of defense.
const MAX_TERMS = 8

// Field weight constants.
// Higher weight = more influence on final ranking.
// Name is weighted 5x description because a query matching a product's
// name is almost always more relevant than a coincidental match in body text.
const WEIGHT_NAME        = 40
const WEIGHT_TAG         = 20
const WEIGHT_DESCRIPTION =  8

// Bonus added when a field value *starts with* the query term.
// Rewards prefix matches (e.g. "truck" matching "trucks") over buried matches.
const BONUS_PREFIX = 15

// Bonus added when the *entire normalized query* exactly equals a field value.
// Handles cases like searching "cnc" and having a tag value of exactly "cnc".
const BONUS_EXACT = 20

/**
 * tokenize
 * Splits a query string into lowercase tokens.
 * Strips punctuation, collapses whitespace, discards empty strings.
 * Limits to MAX_TERMS tokens to bound worst-case work.
 *
 * @param {string} query
 * @returns {string[]}
 */
function tokenize(query) {
  return query
    .toLowerCase()
    .replace(/[^\w\s]/g, ' ')   // Replace punctuation with spaces
    .split(/\s+/)               // Split on any whitespace
    .filter(Boolean)            // Remove empty strings
    .slice(0, MAX_TERMS)        // Cap at MAX_TERMS
}

/**
 * scoreField
 * Computes the relevance contribution of a single field for a single query term.
 *
 * @param {string} fieldValue   The text content of the field (e.g. product name)
 * @param {string} term         A single normalized query token
 * @param {number} weight       The base weight assigned to this field type
 * @returns {number}            Score contribution (0 if no match)
 */
function scoreField(fieldValue, term, weight) {
  if (!fieldValue) return 0
  const normalized = fieldValue.toLowerCase()

  if (!normalized.includes(term)) return 0   // No match at all

  let score = weight   // Base score for any match in this field

  // Prefix bonus: reward matches at the start of the field value
  if (normalized.startsWith(term)) {
    score += BONUS_PREFIX
  }

  return score
}

/**
 * scoreItem
 * Computes the total relevance score for one catalog item against a full query.
 * Uses AND semantics: every query term must match at least one field for the
 * item to receive a non-zero score. An item missing even one term scores 0
 * and will be filtered out.
 *
 * @param {Object}   item        A product or article object from the catalog
 * @param {string[]} terms       Tokenized query terms
 * @param {string}   rawQuery    Original normalized query (for exact-match bonus)
 * @param {string}   descField   Which field holds the long-form text ('description' or 'excerpt')
 * @returns {number}             Total relevance score
 */
function scoreItem(item, terms, rawQuery, descField = 'description') {
  let totalScore = 0

  for (const term of terms) {
    let termScore = 0

    // Score the name field
    termScore += scoreField(item.name || '', term, WEIGHT_NAME)

    // Score each tag independently; take the highest tag match for this term
    if (Array.isArray(item.tags)) {
      const tagScore = item.tags.reduce((best, tag) =>
        Math.max(best, scoreField(tag, term, WEIGHT_TAG)), 0)
      termScore += tagScore
    }

    // Score the long form text field (description for products, excerpt for articles)
    termScore += scoreField(item[descField] || '', term, WEIGHT_DESCRIPTION)

    // AND semantics: if this term matched nothing at all, the whole item scores 0
    if (termScore === 0) return 0

    totalScore += termScore
  }

  // Exact match bonus: full query equals the item name (case-insensitive)
  if (item.name && item.name.toLowerCase() === rawQuery) {
    totalScore += BONUS_EXACT
  }

  return totalScore
}

/**
 * searchProducts
 * Runs the relevance ranking algorithm over the product catalog.
 * Returns a ranked array of products with a _score property attached.
 * Items with score 0 are excluded.
 *
 * @param {Object[]} products   Full product catalog array
 * @param {string}   query      Raw search query string
 * @returns {Object[]}          Ranked results, descending by score
 */
function searchProducts(products, query) {
  const terms    = tokenize(query)
  const rawQuery = query.toLowerCase().trim()

  if (terms.length === 0) return products   // Empty query returns everything

  return products
    .map(product => ({
      ...product,
      _score: scoreItem(product, terms, rawQuery, 'description')
    }))
    .filter(p => p._score > 0)
    .sort((a, b) => b._score - a._score)
}

/**
 * searchArticles
 * Runs the relevance ranking algorithm over the article catalog.
 * Articles use 'excerpt' as their long form text field instead of 'description'.
 * The article title is treated as the name field.
 * Returns a ranked array; body text is not scored (kept for detail routes only).
 *
 * @param {Object[]} articles   Full article catalog array (without body)
 * @param {string}   query      Raw search query string
 * @returns {Object[]}          Ranked results, descending by score
 */
function searchArticles(articles, query) {
  const terms    = tokenize(query)
  const rawQuery = query.toLowerCase().trim()

  if (terms.length === 0) return articles

  // Articles use 'title' as the primary text field, map it to 'name' for scoreItem
  return articles
    .map(article => ({
      ...article,
      _score: scoreItem(
        { ...article, name: article.title },
        terms,
        rawQuery,
        'excerpt'
      )
    }))
    .filter(a => a._score > 0)
    .sort((a, b) => b._score - a._score)
}

module.exports = { searchProducts, searchArticles, tokenize, scoreItem, scoreField }
