// client/src/components/ErrorBoundary.jsx
// React Error Boundary. Catches JavaScript errors anywhere in the component tree
// below it, logs them, and renders a fallback UI instead of crashing the whole app.
//
// ENHANCEMENT (Milestone 2): Previously, any uncaught runtime error in a React component
// would produce a blank white screen with no feedback to the user. This Error Boundary
// intercepts those failures and shows a styled recovery screen with a reload option.
//
// Error Boundaries have to be class components. React's getDerivedStateFromError and
// componentDidCatch lifecycle methods are not available as hooks (as of React 18).
// This is one of the few cases where a class component is still the right tool.

import { Component } from 'react'

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    // hasError drives which branch renders, the fallback or the normal children
    this.state = { hasError: false, error: null }
  }

  // getDerivedStateFromError is called during the render phase when a descendant throws.
  // Returning new state here causes the component to re render with hasError: true.
  static getDerivedStateFromError(error) {
    return { hasError: true, error }
  }

  // componentDidCatch is called during the commit phase with the error and a component stack.
  // This is where you'd send errors to an external logging service in production
  // (e.g. Sentry, Datadog). For now we just log to the console.
  componentDidCatch(error, info) {
    console.error('ErrorBoundary caught an error:', error)
    console.error('Component stack:', info.componentStack)
  }

  render() {
    if (this.state.hasError) {
      // Fallback UI: branded error screen matching the site's design language
      return (
        <div style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'var(--cream)',
          padding: '24px'
        }}>
          <div style={{ textAlign: 'center', maxWidth: '420px' }}>
            <div
              className="mono-label"
              style={{ color: 'var(--terra)', marginBottom: '16px', fontSize: '10px' }}
            >
              ArmadaMFG / Unexpected Error
            </div>
            <h2 style={{ marginBottom: '12px' }}>Something went wrong.</h2>
            <p style={{ opacity: 0.6, fontSize: '15px', lineHeight: 1.7, marginBottom: '28px' }}>
              An unexpected error occurred. This has been logged.
              Reload the page to continue.
            </p>
            {/* Only show the raw error message in non production environments */}
            {import.meta.env.DEV && this.state.error && (
              <pre style={{
                fontSize: '11px',
                background: '#f4f0e8',
                border: '1px solid var(--dust)',
                borderRadius: '4px',
                padding: '12px',
                textAlign: 'left',
                overflowX: 'auto',
                marginBottom: '24px',
                color: 'var(--ink)',
                opacity: 0.8
              }}>
                {this.state.error.message}
              </pre>
            )}
            <button
              className="btn-primary"
              onClick={() => window.location.reload()}
            >
              Reload Page
            </button>
          </div>
        </div>
      )
    }

    // Normal path: just render children transparently
    return this.props.children
  }
}
