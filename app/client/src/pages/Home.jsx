// client/src/pages/Home.jsx
// Landing page. Fetches featured products and articles on mount, then renders
// a hero section, the Phaser game strip, a featured products grid, and a
// featured articles grid.

import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import LoadingScreen from '../components/LoadingScreen'

export default function Home() {
  const [loading, setLoading] = useState(true)
  const [featuredProducts, setFeaturedProducts] = useState([])
  const [featuredArticles, setFeaturedArticles] = useState([])

  // Both endpoints are fetched in parallel on mount.
  // Featured filtering and slicing happens client side after the response arrives.
  useEffect(() => {
    fetch('/api/products')
      .then(r => r.json())
      .then(data => setFeaturedProducts(data.filter(p => p.featured).slice(0, 4)))
      .catch(console.error)

    fetch('/api/articles')
      .then(r => r.json())
      .then(data => setFeaturedArticles(data.filter(a => a.featured).slice(0, 3)))
      .catch(console.error)
  }, [])

  // Show the branded loading overlay first, onDone transitions us to the page
  if (loading) return <LoadingScreen onDone={() => setLoading(false)} />

  return (
    <div className="page">

      {/* Hero */}
      <section style={{ padding: '72px 24px 56px', maxWidth: 'var(--max-width)', margin: '0 auto' }}>
        <div style={{ maxWidth: '560px' }}>
          <div className="mono-label" style={{ color: 'var(--terra)', marginBottom: '16px' }}>
            ArmadaMFG / Design & Fabrication
          </div>
          <h1 style={{ marginBottom: '18px' }}>Parts for the things you love.</h1>
          <p style={{ fontSize: '17px', opacity: 0.62, marginBottom: '32px', lineHeight: 1.75 }}>
            CNC machined products, high end audio solutions, furniture for obsessives, and more...
          </p>
          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            <Link to="/shop" className="btn-primary">Shop</Link>
            <Link to="/magazine" className="btn-outline">Read the Mag/zine</Link>
          </div>
        </div>
      </section>

      {/* Game teaser, links to the dedicated /arcade page instead of mounting
          the full Phaser canvas on the landing page. Keeps Home lightweight. */}
      <section style={{ background: 'var(--ink)' }}>
        <div style={{ maxWidth: 'var(--max-width)', margin: '0 auto', padding: '40px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '24px', flexWrap: 'wrap' }}>
          <div>
            <div className="mono-label" style={{ color: 'var(--load-accent)', marginBottom: '10px', opacity: 0.8 }}>
              Arcade
            </div>
            <div style={{ fontFamily: 'var(--ff-display)', fontSize: '1.6rem', fontWeight: 700, color: 'var(--cream)', marginBottom: '8px' }}>
              Rail Rat
            </div>
            <p style={{ color: 'rgba(243,237,224,0.5)', fontSize: '14px', margin: 0, maxWidth: '420px', lineHeight: 1.6 }}>
              An endless fingerboard runner. Flip onto the rails, land the grinds, stack your multiplier. Collision ends your run.
            </p>
          </div>
          <Link to="/arcade" style={{
            fontFamily: 'var(--ff-mono)', fontSize: '11px', letterSpacing: '0.12em', textTransform: 'uppercase',
            padding: '12px 24px', borderRadius: '3px', border: '1px solid var(--load-accent)',
            color: 'var(--sage-light)', background: 'rgba(122,158,128,0.12)', whiteSpace: 'nowrap'
          }}>
            Play Now →
          </Link>
        </div>
      </section>

      {/* Featured products, only renders if the API returned anything with featured: true */}
      {featuredProducts.length > 0 && (
        <section style={{ padding: '72px 24px', maxWidth: 'var(--max-width)', margin: '0 auto' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '36px' }}>
            <h2>New &amp; Notable</h2>
            <Link to="/shop" className="mono-label" style={{ color: 'var(--terra)', opacity: 0.8, fontSize: '9px' }}>
              View All →
            </Link>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))', gap: '14px' }}>
            {featuredProducts.map(p => <ProductCard key={p.id} product={p} />)}
          </div>
        </section>
      )}

      {/* Featured articles, only renders if the API returned anything with featured: true */}
      {featuredArticles.length > 0 && (
        <section style={{ padding: '0 24px 72px', maxWidth: 'var(--max-width)', margin: '0 auto' }}>
          <hr className="divider" />
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '36px', marginTop: '2rem' }}>
            <h2>From the Magazine</h2>
            <Link to="/magazine" className="mono-label" style={{ color: 'var(--lavender)', opacity: 0.85, fontSize: '9px' }}>
              Read More →
            </Link>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '28px' }}>
            {featuredArticles.map(a => <ArticleCard key={a.id} article={a} />)}
          </div>
        </section>
      )}
    </div>
  )
}

// Small product card used in the home page featured grid
function ProductCard({ product }) {
  return (
    <Link
      to={`/shop/${product.id}`}
      style={{ display: 'block', border: '1px solid var(--dust)', borderRadius: '6px', overflow: 'hidden', background: '#fff', transition: 'border-color 0.18s' }}
      onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--ink)'}
      onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--dust)'}
    >
      {/* Background tint varies by category, SVG is used as a product image placeholder */}
      <div style={{ height: '180px', background: product.category === 'fingerboarding' ? '#EAE4D8' : '#E8E2D8', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <ProductSVG sub={product.subcategory} />
      </div>
      <div style={{ padding: '14px 16px' }}>
        <div className="mono-label" style={{ color: 'var(--sage)', marginBottom: '4px', fontSize: '9px' }}>{product.subcategory}</div>
        <div style={{ fontFamily: 'var(--ff-display)', fontSize: '15px', fontWeight: 600, marginBottom: '8px' }}>{product.name}</div>
        {/* toFixed(2) makes sure the price always shows two decimal places */}
        <div style={{ fontFamily: 'var(--ff-mono)', fontSize: '13px', color: 'var(--terra)' }}>${product.price.toFixed(2)}</div>
      </div>
    </Link>
  )
}

// Small article preview card used in the home page featured grid
function ArticleCard({ article }) {
  return (
    <Link
      to={`/magazine/${article.slug}`}
      style={{ display: 'block', borderTop: '2px solid var(--lavender)', paddingTop: '16px', transition: 'opacity 0.2s' }}
      onMouseEnter={e => e.currentTarget.style.opacity = '0.72'}
      onMouseLeave={e => e.currentTarget.style.opacity = '1'}
    >
      <span className="tag tag-lavender" style={{ marginBottom: '10px' }}>{article.category}</span>
      <h3 style={{ fontSize: '17px', marginBottom: '8px', lineHeight: 1.3 }}>{article.title}</h3>
      <p style={{ fontSize: '14px', opacity: 0.58, lineHeight: 1.65 }}>{article.excerpt}</p>
      <div className="mono-label" style={{ marginTop: '12px', color: 'var(--lavender)', fontSize: '9px' }}>
        {article.readTime} min read
      </div>
    </Link>
  )
}

// Inline SVG placeholder illustration, switches on subcategory
function ProductSVG({ sub }) {
  if (sub === 'trucks') return (
    <svg width="64" height="44" viewBox="0 0 64 44">
      <rect x="8" y="18" width="48" height="8" rx="2" fill="#7A9E80"/>
      <rect x="6" y="13" width="8" height="16" rx="2" fill="#B56A44"/>
      <rect x="50" y="13" width="8" height="16" rx="2" fill="#B56A44"/>
      <circle cx="10" cy="30" r="5" fill="#1C1812" opacity=".7"/>
      <circle cx="54" cy="30" r="5" fill="#1C1812" opacity=".7"/>
    </svg>
  )
  if (sub === 'wheels') return (
    <svg width="64" height="44" viewBox="0 0 64 44">
      <circle cx="19" cy="22" r="12" fill="none" stroke="#7A9E80" strokeWidth="2"/>
      <circle cx="19" cy="22" r="5" fill="#7A9E80" opacity=".4"/>
      <circle cx="45" cy="22" r="12" fill="none" stroke="#7A9E80" strokeWidth="2"/>
      <circle cx="45" cy="22" r="5" fill="#7A9E80" opacity=".4"/>
    </svg>
  )
  if (sub === 'parks' || sub === 'furniture') return (
    <svg width="64" height="44" viewBox="0 0 64 44">
      <rect x="8" y="14" width="48" height="16" rx="3" fill="none" stroke="#B56A44" strokeWidth="1.5"/>
      <rect x="16" y="30" width="6" height="10" rx="1" fill="#B56A44" opacity=".5"/>
      <rect x="42" y="30" width="6" height="10" rx="1" fill="#B56A44" opacity=".5"/>
    </svg>
  )
  return (
    <svg width="52" height="52" viewBox="0 0 52 52">
      <rect x="8" y="8" width="36" height="36" rx="4" fill="none" stroke="#9B94B5" strokeWidth="1.5"/>
      <circle cx="26" cy="26" r="9" fill="none" stroke="#9B94B5" strokeWidth="1.5"/>
      <circle cx="26" cy="26" r="3" fill="#9B94B5"/>
    </svg>
  )
}
