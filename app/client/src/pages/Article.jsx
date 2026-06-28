// client/src/pages/Article.jsx
// Full article reader. Fetches a single article by its slug from the URL.
//
// The article body is stored as a plain text string with double newlines as
// paragraph separators. This component splits on that and maps each chunk
// to a paragraph element, a simple markdown free approach to body rendering.

import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import LoadingScreen from '../components/LoadingScreen'

export default function Article() {
  const { slug } = useParams() // Read :slug from the URL
  const [loading, setLoading]   = useState(true)
  const [article, setArticle]   = useState(null)
  const [notFound, setNotFound] = useState(false)

  // Fetch the full article including body text when the slug changes
  useEffect(() => {
    fetch(`/api/articles/${slug}`)
      .then(r => { if (!r.ok) throw new Error(); return r.json() })
      .then(setArticle)
      .catch(() => setNotFound(true))
  }, [slug])

  if (loading) return <LoadingScreen onDone={() => setLoading(false)} />

  // 404 state, shown when the slug doesn't match anything in the data
  if (notFound) return (
    <div className="page" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ textAlign: 'center' }}>
        <div className="mono-label" style={{ color: 'var(--dust)', marginBottom: '12px' }}>404</div>
        <h2 style={{ marginBottom: '16px' }}>Article not found</h2>
        <Link to="/magazine" className="btn-outline">Back to Magazine</Link>
      </div>
    </div>
  )

  // Null guard prevents a brief render with missing data before state is populated
  if (!article) return null

  return (
    <div className="page">
      <div className="container" style={{ paddingTop: '48px', paddingBottom: '80px' }}>

        <Link to="/magazine" className="mono-label" style={{ color: 'var(--dust)', display: 'inline-block', marginBottom: '40px', fontSize: '9px' }}>
          ← Magazine
        </Link>

        {/* Article header */}
        <div style={{ maxWidth: '680px', marginBottom: '48px' }}>
          <div style={{ display: 'flex', gap: '10px', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap' }}>
            <span className="tag tag-lavender">{article.category}</span>
            <span className="mono-label" style={{ fontSize: '9px', color: 'var(--dust)' }}>{article.date}</span>
            <span className="mono-label" style={{ fontSize: '9px', color: 'var(--dust)' }}>{article.readTime} min read</span>
          </div>

          <h1 style={{ marginBottom: '18px', lineHeight: 1.15 }}>{article.title}</h1>

          {/* Excerpt styled as a pull quote with a lavender left border */}
          <p style={{ fontSize: '17px', fontStyle: 'italic', opacity: 0.6, lineHeight: 1.7, borderLeft: '3px solid var(--lavender-mid)', paddingLeft: '18px' }}>
            {article.excerpt}
          </p>
        </div>

        <hr className="divider" style={{ maxWidth: '680px' }} />

        {/* Body */}
        <div style={{ maxWidth: '680px', marginTop: '40px' }}>
          {/* Split on double newlines and render each chunk as its own paragraph */}
          {article.body.split('\n\n').map((para, i) => (
            <p key={i} style={{ fontSize: '16px', lineHeight: 1.85, marginBottom: '1.5rem', opacity: 0.85 }}>
              {para}
            </p>
          ))}
        </div>

        {/* Tags */}
        <div style={{ maxWidth: '680px', marginTop: '48px', paddingTop: '24px', borderTop: '1px solid var(--dust)' }}>
          <div className="mono-label" style={{ fontSize: '9px', color: 'var(--dust)', marginBottom: '10px' }}>Tags</div>
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            {article.tags.map(tag => (
              <span key={tag} className="tag tag-lavender">{tag}</span>
            ))}
          </div>
        </div>

        <div style={{ maxWidth: '680px', marginTop: '48px' }}>
          <Link to="/magazine" className="btn-outline">← More Articles</Link>
        </div>
      </div>
    </div>
  )
}
