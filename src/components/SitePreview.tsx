import type { CSSProperties } from 'react'
import { shortDate } from '../format'
import type { Category, Landing, PostSummary } from '../types'
import { asset, Icon } from './ui'

const COVERS = [
  ['var(--site-primary)', '#3b82f6'],
  ['var(--site-secondary)', 'var(--site-primary)'],
  ['#3b82f6', 'var(--site-secondary)'],
]
const tint = (color: string, amount: number) => `color-mix(in srgb, ${color} ${amount}%, transparent)`

function Cards({ posts }: { posts: PostSummary[] }) {
  if (!posts.length) return <p className="site-empty">Todavía no hay guías publicadas.</p>
  return (
    <div className="site-cards">
      {posts.map((post, i) => {
        const [from, to] = COVERS[i % COVERS.length]
        return (
          <article key={post.id} className="site-card">
            <div className="site-cover" style={{ backgroundImage: `linear-gradient(147deg, ${tint(from, 55)}, ${tint(to, 55)})` }}>
              {post.cover_image_url ? <img className="site-cover-image" src={post.cover_image_url} alt="" /> : <Icon name="globe-card" size={26} />}
            </div>
            <div className="site-card-body">
              {post.category && <span className="site-chip">{post.category.name}</span>}
              <h4>{post.title}</h4>
              <small>{shortDate(post.published_at ?? post.updated_at)}</small>
            </div>
          </article>
        )
      })}
    </div>
  )
}

/** Vista aproximada de la landing. En la fase 4 se reemplaza por el resultado real de Astro. */
export function SitePreview({ landing, posts, categories }: { landing: Landing; posts: PostSummary[]; categories: Category[] }) {
  const style = { '--site-primary': landing.theme.primary_color, '--site-secondary': landing.theme.secondary_color } as CSSProperties
  const featured = landing.featured.post_ids.flatMap((id) => posts.find((p) => p.id === id) ?? [])
  return (
    <div className="site" style={style}>
      <div className="site-nav">
        <span className="site-mark">
          <img src={asset('zap-small')} width={15} height={15} alt="" />
        </span>
        <strong>{landing.site_name}</strong>
        <span className="spacer" />
        {landing.nav.map((link, i) => (
          <span key={i} className={i === 0 ? 'active' : ''}>
            {link.label}
          </span>
        ))}
      </div>
      {landing.hero.visible && (
        <div className="site-hero">
          {landing.hero.badge && <span className="site-pill">{landing.hero.badge}</span>}
          <h2>{landing.hero.title}</h2>
          <p>{landing.hero.subtitle}</p>
          <div className="site-search">
            <Icon name="search" />
            {landing.hero.search_placeholder}
          </div>
          {landing.hero.image_url && <img className="site-image" src={landing.hero.image_url} alt="" />}
        </div>
      )}
      {landing.featured.visible && (
        <section>
          <h3>{landing.featured.title}</h3>
          <Cards posts={featured} />
        </section>
      )}
      {landing.latest.visible && (
        <section>
          <h3>{landing.latest.title}</h3>
          <Cards posts={posts.slice(0, landing.latest.limit)} />
        </section>
      )}
      {landing.categories.visible && (
        <section>
          <h3>{landing.categories.title}</h3>
          <div className="site-categories">
            {categories.map((c) => (
              <span key={c.id} className="site-chip">
                {c.name}
              </span>
            ))}
          </div>
        </section>
      )}
      {landing.about.visible && (
        <section>
          <h3>{landing.about.title}</h3>
          <p className="site-about">{landing.about.text}</p>
          {landing.about.image_url && <img className="site-image" src={landing.about.image_url} alt="" />}
        </section>
      )}
      <footer>{landing.footer_text}</footer>
    </div>
  )
}
