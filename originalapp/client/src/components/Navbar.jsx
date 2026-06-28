import { Link, useLocation } from 'react-router-dom'

const NAV_LINKS = [
  { to: '/shop',     label: 'Shop'     },
  { to: '/magazine', label: 'Magazine' },
  { to: '/about',    label: 'About'    }
]

export default function Navbar() {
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
      <Link to="/" style={{
        fontFamily: 'var(--ff-display)',
        fontSize: '1.05rem', fontWeight: 700,
        color: 'var(--ink)', letterSpacing: '0.02em'
      }}>
        ArmadaMFG
      </Link>

      <div style={{ display: 'flex', gap: '28px', alignItems: 'center' }}>
        {NAV_LINKS.map(link => {
          const active = pathname.startsWith(link.to)
          return (
            <Link key={link.to} to={link.to} style={{
              fontFamily: 'var(--ff-mono)',
              fontSize: '10px', letterSpacing: '0.13em',
              textTransform: 'uppercase',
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
