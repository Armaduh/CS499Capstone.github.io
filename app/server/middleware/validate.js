// server/middleware/validate.js
// Reusable input validation chains built with express validator.
// Each exported array is a middleware chain: validators run first,
// then handleValidation checks the results and short circuits with 400
// before the route handler ever executes.
//
// Usage:
//   const { validateProductQuery } = require('../middleware/validate')
//   router.get('/', validateProductQuery, handler)

const { query, param, body, validationResult } = require('express-validator')

/**
 * handleValidation
 * Must be the last entry in every validation chain.
 * Collects any validation errors and returns a structured 400 response.
 * If there are no errors, it calls next() and the route handler runs.
 */
function handleValidation(req, res, next) {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    // Return all validation errors at once so the client can fix everything in one round trip
    return res.status(400).json({
      error: 'Invalid request parameters',
      details: errors.array().map(e => ({ field: e.path, message: e.msg }))
    })
  }
  next()
}

/**
 * validateProductQuery
 * Validates the query parameters accepted by GET /api/products
 *   ?category  must be one of the allowed category strings
 *   ?search    optional free text string, max 100 chars, stripped of leading/trailing whitespace
 */
const validateProductQuery = [
  query('category')
    .optional()
    .trim()
    .isIn(['all', 'fingerboarding', 'design'])
    .withMessage('category must be one of: all, fingerboarding, design'),

  query('search')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('search query cannot exceed 100 characters')
    .escape(), // HTML encode special characters to prevent stored XSS

  query('featured')
    .optional()
    .isBoolean()
    .withMessage('featured must be true or false'),

  handleValidation
]

/**
 * validateArticleQuery
 * Validates the query parameters accepted by GET /api/articles
 *   ?category  must be one of the allowed category strings
 */
const validateArticleQuery = [
  query('category')
    .optional()
    .trim()
    .isIn(['all', 'fabrication', 'car-audio', 'pc-hardware', 'fingerboarding', 'audio'])
    .withMessage('category must be one of: all, fabrication, car-audio, pc-hardware, fingerboarding, audio'),

  query('search')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('search query cannot exceed 100 characters')
    .escape(),

  query('featured')
    .optional()
    .isBoolean()
    .withMessage('featured must be true or false'),

  handleValidation
]

/**
 * validateSlugParam
 * Validates any route :slug or :id URL parameter.
 * Only alphanumeric characters and hyphens are permitted.
 * Rejects anything that looks like a path traversal or injection attempt.
 */
const validateSlugParam = [
  param('slug')
    .optional()
    .matches(/^[a-z0-9-]+$/)
    .withMessage('slug must contain only lowercase letters, numbers, and hyphens'),

  param('id')
    .optional()
    .matches(/^[a-z0-9-]+$/)
    .withMessage('id must contain only lowercase letters, numbers, and hyphens'),

  handleValidation
]

/**
 * validateLogin
 * Validates the request body for POST /api/auth/login
 *   username  required, string, max 64 chars
 *   password  required, string, min 8 chars, max 128 chars
 */
const validateLogin = [
  body('username')
    .trim()
    .notEmpty()
    .withMessage('username is required')
    .isLength({ max: 64 })
    .withMessage('username cannot exceed 64 characters'),

  body('password')
    .notEmpty()
    .withMessage('password is required')
    .isLength({ min: 8, max: 128 })
    .withMessage('password must be between 8 and 128 characters'),

  handleValidation
]

module.exports = {
  validateProductQuery,
  validateArticleQuery,
  validateSlugParam,
  validateLogin,
  handleValidation
}
