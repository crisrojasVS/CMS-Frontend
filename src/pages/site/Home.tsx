import { useEffect, useState, type CSSProperties } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ErrorNote, Icon, Pagination } from '../../components/ui'
import { shortDate } from '../../format'
import { useApi, useDebounced } from '../../hooks'
import type { Category, Landing, Page, PostSummary } from '../../types'

const PAGE_SIZE = 9

/** Portada y buscador de problemas. */
export function Home() {
  const [params, setParams] = useSearchParams()
  const [search, setSearch] = useState(params.get('q') ?? '')
  const q = useDebounced(search.trim())
  const applied = params.get('q') ?? ''
  const category = params.get('categoria') ?? ''
  const page = Math.max(1, Number(params.get('pagina')) || 1)

  const change = (values: Record<string, string>) => {
    setParams(
      (current) => {
        const next = new URLSearchParams(current)
        for (const [key, value] of Object.entries(values)) {
          if (value) next.set(key, value)
          else next.delete(key)
        }
        return next
      },
      { replace: true },
    )
  }
  useEffect(() => {
    if (q !== applied) change({ q, pagina: '' })
  }, [q])

  const query = new URLSearchParams({ page: String(page), page_size: String(PAGE_SIZE) })
  if (applied) query.set('q', applied)
  if (category) query.set('category', category)
  const posts = useApi<Page<PostSummary>>(`/posts?${query}`)
  const categories = useApi<Category[]>('/categories')
  const landing = useApi<Landing>('/landing').data
  const theme = landing ? ({ '--site-primary': landing.theme.primary_color, '--site-secondary': landing.theme.secondary_color } as CSSProperties) : undefined

  return (
    <div style={theme} className="public-stack">
      <section className="card public-hero">
        {landing?.hero.badge && <span className="code-tag">{landing.hero.badge}</span>}
        <h1>{landing?.hero.title ?? 'Busca tu problema de Windows 11'}</h1>
        {landing?.hero.subtitle && <p>{landing.hero.subtitle}</p>}
        <label className="search public-search">
          <Icon name="search" />
          <input type="search" aria-label="Buscar un problema" maxLength={100} value={search} onChange={(e) => setSearch(e.target.value)} placeholder={landing?.hero.search_placeholder ?? 'Buscar un error'} />
        </label>
      </section>

      <div className="row" role="group" aria-label="Categorías">
        <button className={category ? 'tab' : 'tab active'} onClick={() => change({ categoria: '', pagina: '' })}>
          Todas
        </button>
        {categories.data?.map((c) => (
          <button key={c.id} className={category === c.slug ? 'tab active' : 'tab'} onClick={() => change({ categoria: c.slug, pagina: '' })}>
            {c.name}
          </button>
        ))}
      </div>

      <ErrorNote message={posts.error} />
      {posts.data?.total === 0 && <p className="card empty">No encontramos guías con esa búsqueda.</p>}
      <div className="guide-grid">
        {posts.data?.items.map((post) => (
          <Link key={post.id} to={`/guia/${post.slug}`} className="card guide-card">
            {post.cover_image_url && <img src={post.cover_image_url} alt="" />}
            <div>
              {post.category && <span className="category">{post.category.name}</span>}
              <h2>{post.title}</h2>
              <p>{post.summary}</p>
              <small className="muted">
                {post.author.name} · {shortDate(post.published_at ?? post.updated_at)}
              </small>
            </div>
          </Link>
        ))}
      </div>
      {posts.data && posts.data.total > PAGE_SIZE && (
        <Pagination page={page} pageSize={PAGE_SIZE} total={posts.data.total} noun="guías" onChange={(n) => change({ pagina: String(n) })} />
      )}
    </div>
  )
}
