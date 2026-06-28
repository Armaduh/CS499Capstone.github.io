// client/src/pages/Shop.jsx
// Product catalog with a live category filter and text search.
// Re fetches from the API whenever category or search state changes,
// passing them as query params so the filtering happens on the server.

import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import LoadingScreen from '../components/LoadingScreen'

// Category options, values must match what the server route expects
const CATS = [
  { value: 'all',           label: 'All'           },
  { value: 'fingerboarding', label: 'Fingerboarding' },
  { value: 'design',         label: 'Design & Audio' }
]

export default function Shop() {
  const [loading, setLoading]   = useState(true)   // Controls the initial LoadingScreen
  const [products, setProducts] = useState([])      // Current filtered product list
  const [category, setCategory] = useState('all')  // Active category filter
  const [search, setSearch]     = useState('')      // Live search input value
  const [busy, setBusy]         = useState(false)   // Shows inline loading text during re fetches

  // Runs whenever category or search changes, both are passed as URL query params
  useEffect(() => {
    setBusy(true)
    const params = new URLSearchParams()
    if (category !== 'all') params.set('category', category)
    if (search.trim()) params.set('search', search.trim())

    fetch(`/api/products?${params}`)
      .then(r => r.json())
      .then(data => { setProducts(data); setBusy(false) })
      .catch(err => { console.error(err); setBusy(false) })
  }, [category, search])

  if (loading) return <LoadingScreen onDone={() => setLoading(false)} />

  return (
    <div className="page">
      <div className="container" style={{ paddingTop: '48px', paddingBottom: '80px' }}>

        <div style={{ marginBottom: '40px' }}>
          <div className="mono-label" style={{ color: 'var(--terra)', marginBottom: '10px' }}>Shop</div>
          <h1>Hardware &amp; Design</h1>
        </div>

        {/* Filters */}
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center', marginBottom: '36px' }}>
          <div style={{ display: 'flex', gap: '6px' }}>
            {CATS.map(cat => (
              // Active category gets a filled ink background, inactive ones are outlined
              <button key={cat.value} onClick={() => setCategory(cat.value)} style={{
                fontFamily: 'var(--ff-mono)', fontSize: '10px',
                letterSpacing: '0.11em', textTransform: 'uppercase',
                padding: '7px 15px', borderRadius: '3px', border: '1px solid',
                borderColor: category === cat.value ? 'var(--ink)' : 'var(--dust)',
                background:  category === cat.value ? 'var(--ink)' : 'transparent',
                color:       category === cat.value ? 'var(--cream)' : 'var(--ink)',
                transition: 'all 0.15s'
              }}>
                {cat.label}
              </button>
            ))}
          </div>

          {/* Controlled input, every keystroke updates state and triggers a new fetch */}
          <input
            type="text" placeholder="Search products..."
            value={search} onChange={e => setSearch(e.target.value)}
            style={{
              fontFamily: 'var(--ff-mono)', fontSize: '11px', letterSpacing: '0.06em',
              padding: '7px 14px', border: '1px solid var(--dust)', borderRadius: '3px',
              background: 'transparent', color: 'var(--ink)', outline: 'none', minWidth: '200px'
            }}
          />
        </div>

        {/* Results area: spinner during fetch, empty state message, or the product grid */}
        {busy ? (
          <div className="mono-label" style={{ color: 'var(--dust)', padding: '40px 0' }}>Loading...</div>
        ) : products.length === 0 ? (
          <div style={{ padding: '60px 0', textAlign: 'center' }}>
            <div className="mono-label" style={{ color: 'var(--dust)' }}>No products found</div>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))', gap: '14px' }}>
            {products.map(p => <ShopCard key={p.id} product={p} />)}
          </div>
        )}
      </div>
    </div>
  )
}

// Individual product card for the shop grid
function ShopCard({ product }) {
  return (
    <Link
      to={`/shop/${product.id}`}
      style={{ display: 'block', border: '1px solid var(--dust)', borderRadius: '6px', overflow: 'hidden', background: '#fff', transition: 'border-color 0.18s' }}
      onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--ink)'}
      onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--dust)'}
    >
      <div style={{ height: '200px', background: product.category === 'fingerboarding' ? '#EAE4D8' : '#E8E2D8', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative' }}>
        {/* Sold out badge only renders when inStock is false */}
        {!product.inStock && (
          <div style={{ position: 'absolute', top: '10px', right: '10px', fontFamily: 'var(--ff-mono)', fontSize: '8px', letterSpacing: '0.1em', textTransform: 'uppercase', padding: '3px 8px', background: 'rgba(28,24,18,0.1)', borderRadius: '2px', color: 'var(--ink)' }}>
            Sold Out
          </div>
        )}
        <CardSVG cat={product.category} sub={product.subcategory} />
      </div>
      <div style={{ padding: '14px 16px' }}>
        <div className="mono-label" style={{ color: 'var(--sage)', marginBottom: '4px', fontSize: '9px' }}>{product.subcategory}</div>
        <div style={{ fontFamily: 'var(--ff-display)', fontSize: '15px', fontWeight: 600, marginBottom: '8px' }}>{product.name}</div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ fontFamily: 'var(--ff-mono)', fontSize: '14px', color: 'var(--terra)', fontWeight: 500 }}>${product.price.toFixed(2)}</div>
          {/* Filled dot for in stock, hollow dot for sold out */}
          <div className="mono-label" style={{ fontSize: '9px', color: product.inStock ? 'var(--sage)' : 'var(--dust)' }}>
            {product.inStock ? '● In Stock' : '○ Sold Out'}
          </div>
        </div>
      </div>
    </Link>
  )
}

// Inline SVG placeholder, switches on product category
function CardSVG({ cat, sub }) {
  if (cat === 'fingerboarding') return (
    <svg width="64" height="44" viewBox="0 0 64 44">
      <rect x="8" y="18" width="48" height="8" rx="2" fill="#7A9E80"/>
      <rect x="6" y="13" width="8" height="16" rx="2" fill="#B56A44"/>
      <rect x="50" y="13" width="8" height="16" rx="2" fill="#B56A44"/>
      <circle cx="10" cy="30" r="5" fill="#1C1812" opacity=".65"/>
      <circle cx="54" cy="30" r="5" fill="#1C1812" opacity=".65"/>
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
