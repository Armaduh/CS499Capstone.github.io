// client/src/components/Footer.jsx
// Site footer with brand name, nav links, and a dynamic copyright year.

import { Link } from 'react-router-dom'

export default function Footer() {
  return (
    <footer style={{
      borderTop: '1px solid var(--dust)',
      padding: '48px 24px 36px',
      display: 'flex', flexDirection: 'column',
      alignItems: 'center', gap: '18px'
    }}>
      <div style={{
        fontFamily: 'var(--ff-display)',
        fontSize: '1.2rem', fontWeight: 700, color: 'var(--ink)'
      }}>
        ArmadaMFG
      </div>

      {/* Nav links mapped from parallel arrays, path and label share the same index */}
      <div style={{ display: 'flex', gap: '28px' }}>
        {['/shop', '/magazine', '/about'].map((path, i) => (
          <Link key={path} to={path} style={{
            fontFamily: 'var(--ff-mono)',
            fontSize: '9px', letterSpacing: '0.15em',
            textTransform: 'uppercase',
            color: 'var(--ink)', opacity: 0.4
          }}>
            {['Shop', 'Magazine', 'About'][i]}
          </Link>
        ))}
      </div>

      {/* Year is generated dynamically so it never needs a manual update */}
      <div style={{
        fontFamily: 'var(--ff-mono)',
        fontSize: '9px', letterSpacing: '0.1em',
        color: 'var(--ink)', opacity: 0.25
      }}>
        © {new Date().getFullYear()} ArmadaMFG. All rights reserved
      </div>
    </footer>
  )
}
