// client/src/pages/Arcade.jsx
// Dedicated page for the fingerboard game, reachable at /arcade.
//
// REBUILD (final): The game used to be embedded directly on the Home page and
// loaded for every visitor whether they wanted it or not. Moving it to its own
// route makes it optional. The Home page links here instead of force mounting a
// Phaser canvas. That keeps the landing page light (the shop and magazine are
// the primary purpose of the site) while giving the game room to breathe as a
// real feature with instructions and its own framing.

import { Link } from 'react-router-dom'
import FingerboardGame from '../game/FingerboardGame'

export default function Arcade() {
  return (
    <div className="page">
      <section style={{ maxWidth: 'var(--max-width)', margin: '0 auto', padding: '56px 24px 28px' }}>
        <div className="mono-label" style={{ color: 'var(--terra)', marginBottom: '14px' }}>
          ArmadaMFG / Arcade
        </div>
        <h1 style={{ marginBottom: '14px' }}>Rail Rat</h1>
        <p style={{ fontSize: '16px', opacity: 0.65, maxWidth: '560px', marginBottom: '8px', lineHeight: 1.7 }}>
          An endless fingerboard runner. Time your ollie to clear the front edge
          of each rail and ledge, then land on top to grind for points. Stack a
          trick in and a trick out for a multiplier, but bail the landing and you
          lose the run. It speeds up the longer you survive.
        </p>
      </section>

      {/* Dark game frame matching the brand's loading screen aesthetic */}
      <section style={{ background: 'var(--ink)' }}>
        <div style={{ maxWidth: 'var(--max-width)', margin: '0 auto' }}>
          <FingerboardGame />
        </div>
      </section>

      <section style={{ maxWidth: 'var(--max-width)', margin: '0 auto', padding: '22px 24px 64px' }}>
        <div style={{ display: 'flex', gap: '28px', flexWrap: 'wrap', marginBottom: '28px' }}>
          <div>
            <div className="mono-label" style={{ color: 'var(--sage)', marginBottom: '6px' }}>Controls</div>
            <p style={{ fontSize: '14px', opacity: 0.6, margin: 0 }}>Space or tap to ollie. Tap again on a rail to pop off early with a trick out.</p>
          </div>
          <div>
            <div className="mono-label" style={{ color: 'var(--lavender)', marginBottom: '6px' }}>Scoring</div>
            <p style={{ fontSize: '14px', opacity: 0.6, margin: 0 }}>Grind points x trick in x trick out. Longer rails bank more. Crashing ends the run.</p>
          </div>
        </div>
        <Link to="/" className="btn-outline">← Back home</Link>
      </section>
    </div>
  )
}
