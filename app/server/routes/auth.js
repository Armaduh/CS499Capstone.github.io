// server/routes/auth.js
// Authentication routes. Handles admin login and returns a signed JWT.
//
// POST /api/auth/login, accepts username + password, returns a JWT on success
// GET  /api/auth/verify, protected route that confirms a token is still valid
//
// In a production system, credentials would be stored in a database with
// bcrypt hashed passwords. Here we use a single hardcoded admin account
// as a proof of concept for the capstone, with bcrypt hashing still applied
// to demonstrate the correct pattern even against a static credential.

const express = require('express')
const bcrypt = require('bcryptjs')
const router = express.Router()
const { signToken, requireAuth } = require('../middleware/auth')
const { validateLogin } = require('../middleware/validate')

// Hardcoded admin credential for capstone demonstration purposes.
// The password hash below is the bcrypt hash of "armada2025!" at 12 salt rounds.
// In production: store users in a database, never hardcode credentials.
const ADMIN_USERS = [
  {
    id: 1,
    username: 'admin',
    // bcrypt hash of "armada2025!", generated with bcrypt.hashSync('armada2025!', 12)
    passwordHash: '$2b$12$QP8UlRXSB9Z5xHV8K8VEk.Dd5szLihWvSCANtox4RoO3On8Qswfey'
  }
]

// POST /api/auth/login
// Accepts { username, password } in the request body.
// Returns a signed JWT on success, 401 on bad credentials.
//
// A deliberate timin safe comparison is used via bcrypt.compare so that
// attackers cannot infer valid usernames from response timing differences.
router.post('/login', validateLogin, async (req, res, next) => {
  try {
    const { username, password } = req.body

    // Look up the user, case insensitive username match
    const user = ADMIN_USERS.find(u => u.username.toLowerCase() === username.toLowerCase())

    // bcrypt.compare returns false for unknown users when compared against a dummy hash,
    // preventing timing attacks that would reveal whether the username exists.
    // We run the comparison even for unknown users to keep response time consistent.
    const dummyHash = '$2a$12$aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa'
    const hashToCheck = user ? user.passwordHash : dummyHash
    const match = await bcrypt.compare(password, hashToCheck)

    if (!user || !match) {
      // Return the same error message for both wrong username and wrong password
      // to avoid leaking which field was incorrect (username enumeration)
      return res.status(401).json({ error: 'Invalid credentials' })
    }

    // Sign a token containing just the user id and username, minimum necessary payload
    const token = signToken({ id: user.id, username: user.username })

    res.json({
      token,
      user: { id: user.id, username: user.username },
      message: 'Login successful'
    })
  } catch (err) {
    next(err) // Forward unexpected errors to the centralized error handler
  }
})

// GET /api/auth/verify
// Protected endpoint that confirms a token is valid and not expired.
// Useful for the frontend to check on app load whether a stored token is still good.
router.get('/verify', requireAuth, (req, res) => {
  // requireAuth already validated the token and attached req.user
  res.json({ valid: true, user: req.user })
})

module.exports = router
