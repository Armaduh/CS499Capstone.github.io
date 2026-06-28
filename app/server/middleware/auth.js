// server/middleware/auth.js
// JWT verification middleware. Attach to any route that requires authentication.
//
// Usage:
//   const { requireAuth } = require('../middleware/auth')
//   router.post('/products', requireAuth, createProduct)
//
// The client must send the token in the Authorization header:
//   Authorization: Bearer <token>
//
// If the token is missing, malformed, or expired, a 401 is returned immediately
// and the route handler never executes.

const jwt = require('jsonwebtoken')

// In production this MUST come from an environment variable, never hardcoded.
// process.env.JWT_SECRET falls back to a dev only placeholder so the server
// starts without configuration during development.
const JWT_SECRET = process.env.JWT_SECRET || 'armadamfg-dev-secret-change-in-prod'
const JWT_EXPIRES_IN = '8h' // Tokens expire after 8 hours of inactivity

/**
 * requireAuth
 * Express middleware that validates a Bearer JWT on the incoming request.
 * Attaches the decoded payload to req.user so downstream handlers can read it.
 */
function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization

  // Authorization header must be present and start with "Bearer "
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authorization header missing or malformed' })
  }

  const token = authHeader.slice(7) // Strip the "Bearer " prefix

  try {
    // jwt.verify throws if the token is expired, tampered with, or signed with a different secret
    const decoded = jwt.verify(token, JWT_SECRET)
    req.user = decoded // Attach payload so route handlers can access user info
    next()
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Token expired, please log in again' })
    }
    return res.status(401).json({ error: 'Invalid token' })
  }
}

/**
 * signToken
 * Utility to create a signed JWT for a given payload.
 * Called by the auth route after successful login.
 */
function signToken(payload) {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN })
}

module.exports = { requireAuth, signToken, JWT_SECRET }
