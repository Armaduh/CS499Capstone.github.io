// client/src/pages/About.jsx
// The about page. This one is pure content, no data fetching, so it is the
// simplest page in the app. It tells the ArmadaMFG story, lists what the shop
// can actually build, and points people back toward the shop and the magazine.
//
// The only moving part is the loading overlay. Every page in the site opens
// with the same branded LoadingScreen for a consistent feel, so this page
// holds a `loading` flag and shows the overlay until it finishes, then swaps
// in the real content.

import { useState } from 'react'
import { Link } from 'react-router-dom'
import LoadingScreen from '../components/LoadingScreen'

// The capability tiles rendered in the grid further down. Keeping them in one
// array up here means adding or editing a capability is a one line change and
// the layout code below never has to be touched. Each entry is just a short
// label and a one line detail describing what is behind it.
const CAPABILITIES = [
  { label: 'CNC Machining',        detail: '3 axis milling, aluminum & steel, tolerances to 0.05mm' },
  { label: '3D Modeling',          detail: 'Fusion 360, 7+ years of parametric design experience'    },
  { label: 'Urethane Casting',     detail: 'Smooth-On Task series, custom mold design and CNC milling'   },
  { label: 'Electronics & DSP',    detail: 'ADAU1701 DSP design, amplifier builds, car audio systems'    },
  { label: 'Software Engineering', detail: 'Full stack web, REST APIs, React, Node.js, PostgreSQL'       },
  { label: 'Full Stack Web',       detail: 'React frontends, Node/Express APIs, deployed on Linux VPS'   }
]

export default function About() {
  // Start in the loading state. LoadingScreen calls onDone when its animation
  // finishes, which flips this to false and lets the real page render.
  const [loading, setLoading] = useState(true)

  // While loading is true we show nothing but the overlay. This early return
  // keeps the rest of the component from rendering until the intro is done.
  if (loading) return <LoadingScreen onDone={() => setLoading(false)} />

  return (
    <div className="page">
      <div className="container" style={{ paddingTop: '64px', paddingBottom: '80px' }}>

        {/* Header */}
        <div style={{ maxWidth: '600px', marginBottom: '72px' }}>
          <div className="mono-label" style={{ color: 'var(--terra)', marginBottom: '14px' }}>About</div>
          <h1 style={{ marginBottom: '20px' }}>Built from obsession, not a brief.</h1>
          <p style={{ fontSize: '16px', lineHeight: 1.8, opacity: 0.68 }}>
            ArmadaMFG is a one person design and fabrication operation. Everything starts in Fusion 360 or Tinkercad, gets cut on a CNC, and ends up as something you can actually use. Fingerboard hardware, audio enclosures, furniture, and whatever else is worth the bench time.
          </p>
        </div>

        <hr className="divider" />

        {/* Story */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '60px', margin: '56px 0' }}>
          <div>
            <div className="mono-label" style={{ color: 'var(--sage)', marginBottom: '16px' }}>The Work</div>
            <p style={{ fontSize: '15px', lineHeight: 1.8, opacity: 0.7, marginBottom: '1rem' }}>
              The fingerboard hardware came first. Trucks and wheels, because the ones you can buy weren't good enough. CNC machined 7075 aluminum trucks with an opposed drilled axle channel for precision fit. Urethane wheels poured and milled from Smooth-On Task 11 casting compound.
            </p>
            <p style={{ fontSize: '15px', lineHeight: 1.8, opacity: 0.7 }}>
              The audio enclosures and furniture came from the same place: wanting objects that were worth making. DSP enclosures for ADAU1701 boards, speaker stands, cable management for desks that deserve better than zip ties.
            </p>
          </div>
          <div>
            <div className="mono-label" style={{ color: 'var(--lavender)', marginBottom: '16px' }}>The Magazine</div>
            <p style={{ fontSize: '15px', lineHeight: 1.8, opacity: 0.7, marginBottom: '1rem' }}>
              The magazine exists because the builds deserve documentation. Car audio DSP systems, CNC fabrication process writeups, fingerboard culture, anything worth a proper read instead of a caption.
            </p>
            <p style={{ fontSize: '15px', lineHeight: 1.8, opacity: 0.7 }}>
              It's not a product catalog dressed up as editorial. It's the stuff I'd want to read.
            </p>
          </div>
        </div>

        <hr className="divider" />

        {/* Capabilities */}
        <div style={{ margin: '56px 0' }}>
          <div className="mono-label" style={{ color: 'var(--terra)', marginBottom: '28px' }}>Capabilities</div>
          {/* The 1px gap over a dust colored background is a small trick to get
              hairline divider lines between tiles without drawing borders on
              each one. Every tile sits on a cream square and the background
              bleeds through the gaps. */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1px', background: 'var(--dust)', border: '1px solid var(--dust)', borderRadius: '6px', overflow: 'hidden' }}>
            {/* One tile per capability, pulled straight from the array up top */}
            {CAPABILITIES.map(cap => (
              <div key={cap.label} style={{ background: 'var(--cream)', padding: '20px 22px' }}>
                <div style={{ fontFamily: 'var(--ff-display)', fontSize: '15px', fontWeight: 600, marginBottom: '6px' }}>{cap.label}</div>
                <div className="mono-label" style={{ fontSize: '9px', color: 'var(--dust)', lineHeight: 1.6, textTransform: 'none', letterSpacing: '0.04em' }}>{cap.detail}</div>
              </div>
            ))}
          </div>
        </div>

        <hr className="divider" />

        {/* CTA */}
        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', marginTop: '48px' }}>
          <Link to="/shop" className="btn-primary">Browse the Shop</Link>
          <Link to="/magazine" className="btn-outline">Read the Magazine</Link>
        </div>
      </div>
    </div>
  )
}
