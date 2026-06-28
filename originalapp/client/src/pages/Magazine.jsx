import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import LoadingScreen from '../components/LoadingScreen'

const CATS = ['all', 'fabrication', 'car audio', 'fingerboarding', 'pc hardware', 'audio']

export default function Magazine() {
  const [loading, setLoading]   = useState(true)
  const [articles, setArticles] = useState([])
  const [category, setCategory] = useState('all')

  useEffect(() => {
    const params = new URLSearchParams()
    if (category !== 'all') params.set('category', category)

    fetch(`/api/articles?${params}`)
      .then(r => r.json())
      .then(setArticles)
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
            Fabrication deep-dives, audio builds, fingerboard culture, and whatever else earns a proper write-up.
          </p>
        </div>

        {/* Category filter */}
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '48px' }}>
          {CATS.map(cat => (
            <button key={cat} onClick={() => setCategory(cat)} style={{
              fontFamily: 'var(--ff-mono)', fontSize: '9px',
              letterSpacing: '0.13em', textTransform: 'uppercase',
              padding: '6px 14px', borderRadius: '2px', border: '1px solid',
              borderColor: category === cat ? 'var(--lavender)' : 'var(--dust)',
              background:  category === cat ? 'var(--lavender-light)' : 'transparent',
              color:       category === cat ? 'var(--lavender)' : 'var(--ink)',
              opacity:     category === cat ? 1 : 0.6,
              transition: 'all 0.15s', cursor: 'pointer'
            }}>
              {cat}
            </button>
          ))}
        </div>

        {articles.length === 0 ? (
          <div className="mono-label" style={{ color: 'var(--dust)', padding: '40px 0' }}>No articles found</div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '40px' }}>
            {articles.map((a, i) => <ArticleCard key={a.id} article={a} large={i === 0 && category === 'all'} />)}
          </div>
        )}
      </div>
    </div>
  )
}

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

      <h3 style={{ fontSize: large ? '24px' : '18px', marginBottom: '10px', lineHeight: 1.25 }}>
        {article.title}
      </h3>

      <p style={{ fontSize: '14px', opacity: 0.58, lineHeight: 1.65 }}>{article.excerpt}</p>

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
