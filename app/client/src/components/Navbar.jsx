// client/src/components/Navbar.jsx
// Fixed top navigation bar. Reads the current URL to highlight the active link.
// NAV_LINKS is defined outside the component so it doesn't get recreated on every render.

import { Link, useLocation } from 'react-router-dom'

// Centralized link definitions, adding a new page means adding one entry here
const NAV_LINKS = [
  { to: '/shop',     label: 'Shop'     },
  { to: '/magazine', label: 'Magazine' },
  { to: '/arcade',   label: 'Arcade'   },
  { to: '/about',    label: 'About'    }
]

export default function Navbar() {
  // useLocation gives us the current pathname so we can highlight the active link
  const { pathname } = useLocation()

  return (
    <nav style={{
      position: 'fixed', top: 0, left: 0, right: 0,
      height: 'var(--nav-height)',
      background: 'var(--cream)',
      borderBottom: '1px solid var(--dust)',
      display: 'flex', alignItems: 'center',
      justifyContent: 'space-between',
      padding: '0 24px', zIndex: 200
    }}>
      {/* Brand name links back to the home page */}
      <Link to="/" style={{
        fontFamily: 'var(--ff-display)',
        fontSize: '1.05rem', fontWeight: 700,
        color: 'var(--ink)', letterSpacing: '0.02em'
      }}>
        ArmadaMFG
      </Link>

      <div style={{ display: 'flex', gap: '28px', alignItems: 'center' }}>
        {NAV_LINKS.map(link => {
          // startsWith handles sub-routes, so /shop/fb-trucks still highlights Shop
          const active = pathname.startsWith(link.to)
          return (
            <Link key={link.to} to={link.to} style={{
              fontFamily: 'var(--ff-mono)',
              fontSize: '10px', letterSpacing: '0.13em',
              textTransform: 'uppercase',
              // Active link gets terra color at full opacity, inactive links are dimmed
              color: active ? 'var(--terra)' : 'var(--ink)',
              opacity: active ? 1 : 0.5,
              transition: 'opacity 0.2s, color 0.2s'
            }}>
              {link.label}
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
