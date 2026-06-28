// client/src/pages/Magazine.jsx
// Article catalog with category filter tabs. Mirrors the Shop page structure.
// The first article in the unfiltered "all" view spans two columns to lead the page.

import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import LoadingScreen from '../components/LoadingScreen'

// Filter options for the category tabs. Each entry is a value the API actually
// accepts paired with a friendly label for the button. Keeping them split is
// what fixes the old bug: the buttons used to send "car audio" and "pc hardware"
// with spaces, plus a stray "audio" tab, none of which matched the API's
// hyphenated category set, so those filters came back empty. The values here now
// line up exactly with the Article model enum and the validation layer.
const CATS = [
  { value: 'all',            label: 'All'            },
  { value: 'fabrication',    label: 'Fabrication'    },
  { value: 'car-audio',      label: 'Car Audio'      },
  { value: 'audio',          label: 'Audio'          },
  { value: 'pc-hardware',    label: 'PC Hardware'    },
  { value: 'fingerboarding', label: 'Fingerboarding' }
]

export default function Magazine() {
  const [loading, setLoading]   = useState(true)
  const [articles, setArticles] = useState([])
  const [category, setCategory] = useState('all')

  // Re-fetches whenever the category changes
  useEffect(() => {
    const params = new URLSearchParams()
    if (category !== 'all') params.set('category', category)

    fetch(`/api/articles?${params}`)
      .then(r => r.json())
      .then(setArticles) // shorthand for .then(data => setArticles(data))
      .catch(console.error)
  }, [category])

  if (loading) return <LoadingScreen onDone={() => setLoading(false)} />

  return (
    <div className="page">
      <div className="container" style={{ paddingTop: '48px', paddingBottom: '80px' }}>

        {/* Header */}
        <div style={{ maxWidth: '540px', marginBottom: '52px' }}>
          <div className="mono-label" style={{ color: 'var(--lavender)', marginBottom: '12px' }}>Magazine</div>
          <h1 style={{ marginBottom: '14px' }}>The things worth reading about.</h1>
          <p style={{ fontSize: '15px', opacity: 0.6, lineHeight: 1.75 }}>
            Fabrication deep dives, audio builds, fingerboard culture, and anything in the shop worth covering at length. Curated with our favorite creators.
          </p>
        </div>

        {/* Category filter, lavender color scheme to differentiate from the shop */}
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '48px' }}>
          {CATS.map(cat => (
            // Compare against cat.value (the API value); show cat.label to the user
            <button key={cat.value} onClick={() => setCategory(cat.value)} style={{
              fontFamily: 'var(--ff-mono)', fontSize: '9px',
              letterSpacing: '0.13em', textTransform: 'uppercase',
              padding: '6px 14px', borderRadius: '2px', border: '1px solid',
              borderColor: category === cat.value ? 'var(--lavender)' : 'var(--dust)',
              background:  category === cat.value ? 'var(--lavender-light)' : 'transparent',
              color:       category === cat.value ? 'var(--lavender)' : 'var(--ink)',
              opacity:     category === cat.value ? 1 : 0.6,
              transition: 'all 0.15s', cursor: 'pointer'
            }}>
              {cat.label}
            </button>
          ))}
        </div>

        {articles.length === 0 ? (
          <div className="mono-label" style={{ color: 'var(--dust)', padding: '40px 0' }}>No articles found</div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '40px' }}>
            {/* large is only true for the first card when showing all categories */}
            {articles.map((a, i) => <ArticleCard key={a.id} article={a} large={i === 0 && category === 'all'} />)}
          </div>
        )}
      </div>
    </div>
  )
}

// Article preview card. The large prop makes it span two columns with a bigger heading.
function ArticleCard({ article, large }) {
  return (
    <Link
      to={`/magazine/${article.slug}`}
      style={{ display: 'block', transition: 'opacity 0.2s', gridColumn: large ? 'span 2' : 'span 1' }}
      onMouseEnter={e => e.currentTarget.style.opacity = '0.72'}
      onMouseLeave={e => e.currentTarget.style.opacity = '1'}
    >
      {/* Lavender accent line */}
      <div style={{ height: '3px', background: 'var(--lavender-mid)', borderRadius: '2px', marginBottom: '18px' }} />

      <div style={{ display: 'flex', gap: '10px', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap' }}>
        <span className="tag tag-lavender">{article.category}</span>
        <span className="mono-label" style={{ fontSize: '9px', color: 'var(--dust)' }}>{article.date}</span>
        <span className="mono-label" style={{ fontSize: '9px', color: 'var(--dust)' }}>{article.readTime} min read</span>
      </div>

      {/* Heading is larger for the featured lead card */}
      <h3 style={{ fontSize: large ? '24px' : '18px', marginBottom: '10px', lineHeight: 1.25 }}>
        {article.title}
      </h3>

      <p style={{ fontSize: '14px', opacity: 0.58, lineHeight: 1.65 }}>{article.excerpt}</p>

      {/* First three tags rendered as small outlined chips */}
      <div style={{ display: 'flex', gap: '6px', marginTop: '14px', flexWrap: 'wrap' }}>
        {article.tags.slice(0, 3).map(tag => (
          <span key={tag} className="tag" style={{ background: 'transparent', border: '1px solid var(--lavender-light)', color: 'var(--lavender)', fontSize: '8px', letterSpacing: '0.1em', textTransform: 'uppercase', padding: '2px 7px', borderRadius: '2px' }}>
            {tag}
          </span>
        ))}
      </div>
    </Link>
  )
}
