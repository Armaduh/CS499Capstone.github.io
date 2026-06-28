// server/middleware/errorHandler.js
// Centralized Express error handling middleware.
// Must be registered LAST in index.js, after all routes, because Express
// identifies error handlers by their four argument signature (err, req, res, next).
//
// Any route or middleware can trigger this handler by calling next(err):
//   next(new Error('Something broke'))
// Or by throwing inside an async route wrapped with a try/catch that calls next(err).
//
// This prevents unhandled errors from crashing the server or leaking stack traces
// to the client, both of which are common security and reliability problems.

/**
 * errorHandler
 * Catches errors forwarded via next(err) and returns a consistent JSON error response.
 * Stack traces are only included when NODE_ENV is 'development' to avoid
 * exposing internal implementation details in production.
 */
function errorHandler(err, req, res, next) { // eslint-disable-line no-unused-vars
  // Log the full error server-side regardless of environment
  console.error(`[${new Date().toISOString()}] ${req.method} ${req.path} | ${err.message}`)
  if (process.env.NODE_ENV !== 'production') {
    console.error(err.stack)
  }

  // Use the error's status code if it was set explicitly, otherwise default to 500
  const status = err.status || err.statusCode || 500

  const response = {
    error: err.message || 'Internal server error'
  }

  // Only expose stack traces in development so production responses stay clean
  if (process.env.NODE_ENV === 'development') {
    response.stack = err.stack
  }

  res.status(status).json(response)
}

/**
 * asyncHandler
 * Wraps an async route handler so any thrown error is automatically forwarded
 * to the Express error pipeline instead of causing an unhandled promise rejection.
 *
 * Usage:
 *   router.get('/route', asyncHandler(async (req, res) => {
 *     const data = await someAsyncOperation()
 *     res.json(data)
 *   }))
 */
function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next)
  }
}

module.exports = { errorHandler, asyncHandler }
