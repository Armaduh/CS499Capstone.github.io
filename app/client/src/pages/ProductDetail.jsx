// client/src/pages/ProductDetail.jsx
// Full product detail view. Reads the product id from the URL, fetches it,
// then fires a second fetch to load related products in the same category.
//
// Render states in order:
//   LoadingScreen  initial branded overlay
//   404 view       shown when the API returns a non-OK response for this id
//   null guard     prevents a flash while product state is still being set
//   Product view   the full layout with add to cart and related products
//
// ENHANCEMENT (Milestone 2): Add to Cart now dispatches to CartContext instead of
// just toggling a local boolean. The cart persists across page navigation for the
// full session, and the button label reflects the item's current cart quantity.

import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import LoadingScreen from '../components/LoadingScreen'
import { useCart } from '../context/CartContext'

export default function ProductDetail() {
  const { id } = useParams() // Read :id from the URL, e.g. "fb-trucks-lowpro"
  const [loading, setLoading]   = useState(true)
  const [product, setProduct]   = useState(null)
  const [related, setRelated]   = useState([])
  const [notFound, setNotFound] = useState(false)
  const [added, setAdded]       = useState(false) // Drives the "Added ✓" button feedback
  const { addItem, items }      = useCart()        // Cart context, dispatches the add action

  // How many of this product are already in the cart
  const cartQty = items.find(i => i.id === id)?.quantity ?? 0

  // Fetch the product, then chain a second fetch for related products in the same category.
  // The two fetches are sequential because the category from the first response
  // is needed to build the second request URL.
  useEffect(() => {
    fetch(`/api/products/${id}`)
      .then(r => { if (!r.ok) throw new Error('not found'); return r.json() })
      .then(data => {
        setProduct(data)
        return fetch(`/api/products?category=${data.category}`)
      })
      .then(r => r.json())
      .then(all => setRelated(all.filter(p => p.id !== id).slice(0, 3))) // Exclude current product, cap at 3
      .catch(() => setNotFound(true))
  }, [id]) // Re runs if the user navigates directly between product pages

  if (loading) return <LoadingScreen onDone={() => setLoading(false)} />

  if (notFound) return (
    <div className="page" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ textAlign: 'center' }}>
        <div className="mono-label" style={{ color: 'var(--dust)', marginBottom: '12px' }}>404</div>
        <h2 style={{ marginBottom: '16px' }}>Product not found</h2>
        <Link to="/shop" className="btn-outline">Back to Shop</Link>
      </div>
    </div>
  )

  if (!product) return null

  return (
    <div className="page">
      <div className="container" style={{ paddingTop: '48px', paddingBottom: '80px' }}>

        <Link to="/shop" className="mono-label" style={{ color: 'var(--dust)', display: 'inline-block', marginBottom: '36px', fontSize: '9px' }}>
          ← Back to Shop
        </Link>

        {/* Two column layout: image on the left, product info on the right */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '60px', marginBottom: '72px' }}>

          {/* Image */}
          <div style={{ background: product.category === 'fingerboarding' ? '#EAE4D8' : '#E8E2D8', borderRadius: '8px', minHeight: '400px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <DetailSVG sub={product.subcategory} />
          </div>

          {/* Info */}
          <div>
            <div className="mono-label" style={{ color: 'var(--sage)', marginBottom: '10px' }}>
              {product.category} / {product.subcategory}
            </div>
            {/* clamp() scales the heading down gracefully on narrow viewports */}
            <h1 style={{ marginBottom: '8px', fontSize: 'clamp(1.6rem, 3vw, 2.5rem)' }}>{product.name}</h1>
            <div style={{ fontFamily: 'var(--ff-mono)', fontSize: '1.5rem', color: 'var(--terra)', marginBottom: '24px' }}>
              ${product.price.toFixed(2)}
            </div>

            <p style={{ fontSize: '15px', lineHeight: 1.75, opacity: 0.72, marginBottom: '28px' }}>
              {product.description}
            </p>

            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '32px' }}>
              {product.tags.map(tag => (
                <span key={tag} className="tag tag-sage">{tag}</span>
              ))}
            </div>

            <div style={{ display: 'flex', gap: '10px', alignItems: 'center', marginBottom: '16px' }}>
              {/* Button is disabled when out of stock, shows "Added ✓" for 2 seconds on click */}
              {/* ENHANCEMENT: onClick now calls addItem from CartContext.
                  The button shows the current cart quantity when > 0 so the
                  user gets confirmation without needing a separate cart panel. */}
              <button
                onClick={() => {
                  addItem({ id: product.id, name: product.name, price: product.price, category: product.category })
                  setAdded(true)
                  setTimeout(() => setAdded(false), 2000)
                }}
                disabled={!product.inStock}
                className="btn-primary"
                style={{ opacity: product.inStock ? 1 : 0.4, cursor: product.inStock ? 'pointer' : 'not-allowed', minWidth: '160px' }}
              >
                {!product.inStock
                  ? 'Sold Out'
                  : added
                    ? 'Added ✓'
                    : cartQty > 0
                      ? `In Cart (${cartQty})`
                      : 'Add to Cart'}
              </button>
            </div>

            <div className="mono-label" style={{ fontSize: '9px', color: product.inStock ? 'var(--sage)' : 'var(--dust)' }}>
              {product.inStock ? '● In Stock. Ships in 3 to 5 days' : '○ Currently out of stock'}
            </div>
          </div>
        </div>

        {/* Related products section, only renders if the second fetch returned results */}
        {related.length > 0 && (
          <div>
            <h3 style={{ marginBottom: '24px' }}>More in {product.category}</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '12px' }}>
              {related.map(p => (
                <Link key={p.id} to={`/shop/${p.id}`}
                  style={{ border: '1px solid var(--dust)', borderRadius: '6px', overflow: 'hidden', background: '#fff', display: 'block', transition: 'border-color 0.18s' }}
                  onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--ink)'}
                  onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--dust)'}
                >
                  <div style={{ height: '130px', background: '#EAE4D8', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {/* small prop scales the SVG down for these smaller cards */}
                    <DetailSVG sub={p.subcategory} small />
                  </div>
                  <div style={{ padding: '10px 12px' }}>
                    <div style={{ fontFamily: 'var(--ff-display)', fontSize: '13px', fontWeight: 600, marginBottom: '4px' }}>{p.name}</div>
                    <div style={{ fontFamily: 'var(--ff-mono)', fontSize: '12px', color: 'var(--terra)' }}>${p.price.toFixed(2)}</div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

// Larger SVG illustrations for the detail view.
// The small prop scales everything down by 0.65x for use in related product cards.
function DetailSVG({ sub, small }) {
  const s = small ? 0.65 : 1
  if (sub === 'trucks') return (
    <svg width={96*s} height={64*s} viewBox="0 0 96 64">
      <rect x="8" y="26" width="80" height="12" rx="3" fill="#7A9E80"/>
      <rect x="6" y="19" width="14" height="26" rx="3" fill="#B56A44"/>
      <rect x="76" y="19" width="14" height="26" rx="3" fill="#B56A44"/>
      <circle cx="13" cy="47" r="8" fill="#1C1812" opacity=".7"/>
      <circle cx="83" cy="47" r="8" fill="#1C1812" opacity=".7"/>
    </svg>
  )
  if (sub === 'wheels') return (
    <svg width={96*s} height={56*s} viewBox="0 0 96 56">
      <circle cx="24" cy="28" r="18" fill="none" stroke="#7A9E80" strokeWidth="2.5"/>
      <circle cx="24" cy="28" r="8" fill="#7A9E80" opacity=".35"/>
      <circle cx="72" cy="28" r="18" fill="none" stroke="#7A9E80" strokeWidth="2.5"/>
      <circle cx="72" cy="28" r="8" fill="#7A9E80" opacity=".35"/>
    </svg>
  )
  if (sub === 'decks') return (
    <svg width={120*s} height={44*s} viewBox="0 0 120 44">
      <path d="M8 22 Q8 6 20 6 L100 6 Q112 6 112 22 Q112 38 100 38 L20 38 Q8 38 8 22Z" fill="#C4956A"/>
      <line x1="8" y1="22" x2="112" y2="22" stroke="#AD7A50" strokeWidth="1"/>
    </svg>
  )
  return (
    <svg width={72*s} height={72*s} viewBox="0 0 72 72">
      <rect x="8" y="8" width="56" height="56" rx="6" fill="none" stroke="#9B94B5" strokeWidth="2"/>
      <circle cx="36" cy="36" r="14" fill="none" stroke="#9B94B5" strokeWidth="2"/>
      <circle cx="36" cy="36" r="5" fill="#9B94B5"/>
    </svg>
  )
}
