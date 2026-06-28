// client/src/components/LoadingScreen.jsx
// Full viewport loading overlay shown on every page before data is ready.
// Picks a random brand quote, shows an animated progress bar, then fades out.
//
// Props:
//   onDone {function}  called after the fade completes, roughly 1800ms after mount
//
// Timer breakdown:
//   1300ms  fade out begins (500ms CSS transition)
//   1800ms  onDone fires, parent removes this component

import { useEffect, useState } from 'react'

// One of these gets picked at random on each mount
const QUOTES = [
  "Made by hand. Engineered by obsession.",
  "The intersection of machine and culture.",
  "From lathe to landing page.",
  "Fingerboards, speakers, metal, and words.",
  "Precision parts for the things you love.",
  "Built different. On purpose.",
  "CNC, DSP, and everything in between.",
  "Maker culture, properly done."
]

export default function LoadingScreen({ onDone }) {
  // Lazy initializer runs once on mount and never re picks on re-render
  const [quote] = useState(() => QUOTES[Math.floor(Math.random() * QUOTES.length)])
  // Toggling this to true triggers the CSS opacity transition
  const [fading, setFading] = useState(false)

  useEffect(() => {
    const fadeTimer = setTimeout(() => setFading(true), 1300)
    const doneTimer = setTimeout(() => onDone(), 1800)
    // Cleanup cancels both timers if the component unmounts before they fire
    return () => { clearTimeout(fadeTimer); clearTimeout(doneTimer) }
  }, [onDone])

  return (
    <div style={{
      position: 'fixed', inset: 0,
      background: 'var(--load-bg)',
      display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center',
      zIndex: 9999,
      opacity: fading ? 0 : 1,
      transition: 'opacity 0.5s ease',
      pointerEvents: fading ? 'none' : 'all' // Lets clicks through to the page during fade
    }}>
      {/* Subtle grid pattern layered behind everything using CSS gradients */}
      <div style={{
        position: 'absolute', inset: 0,
        backgroundImage: 'linear-gradient(rgba(74,122,82,0.07) 1px, transparent 1px), linear-gradient(90deg, rgba(74,122,82,0.07) 1px, transparent 1px)',
        backgroundSize: '40px 40px'
      }} />

      <div style={{ position: 'relative', textAlign: 'center', padding: '0 32px', maxWidth: '420px' }}>
        <div style={{
          fontFamily: 'var(--ff-display)',
          fontSize: '2rem', fontWeight: 700,
          color: 'var(--cream)', letterSpacing: '0.04em',
          marginBottom: '6px'
        }}>
          ArmadaMFG
        </div>

        <div style={{
          fontFamily: 'var(--ff-mono)',
          fontSize: '9px', letterSpacing: '0.2em',
          textTransform: 'uppercase',
          color: 'var(--load-accent)',
          marginBottom: '2.25rem'
        }}>
          Design · Fabrication · Culture
        </div>

        {/* Randomly selected quote from the array above */}
        <div style={{
          fontFamily: 'var(--ff-body)',
          fontStyle: 'italic', fontSize: '14px',
          color: 'rgba(243,237,224,0.45)',
          lineHeight: 1.65,
          marginBottom: '1.75rem'
        }}>
          "{quote}"
        </div>

        {/* Progress bar track, the fill is driven by the loadBar keyframe below */}
        <div style={{
          width: '160px', height: '2px',
          background: 'rgba(255,255,255,0.07)',
          borderRadius: '2px', overflow: 'hidden',
          margin: '0 auto'
        }}>
          <div style={{
            height: '100%',
            background: 'var(--load-accent)',
            borderRadius: '2px',
            animation: 'loadBar 1.3s ease-out forwards' // Matches the fadeTimer duration
          }} />
        </div>
      </div>

      {/* Keyframe eases out to simulate a realistic loading feel */}
      <style>{`
        @keyframes loadBar {
          0%   { width: 0%; }
          55%  { width: 65%; }
          100% { width: 100%; }
        }
      `}</style>
    </div>
  )
}
