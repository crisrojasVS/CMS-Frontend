import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Analytics, TopPosts, useMetrics } from '../components/Analytics'
import { Bell, NewPostButton, Topbar, useStats } from '../components/Layout'
import { ErrorNote, Icon, StatusBadge } from '../components/ui'
import { relativeDate, utcParts } from '../format'
import { useApi } from '../hooks'
import type { Page, PostSummary, SiteState } from '../types'

function StatCard({ tone, icon, label, value, note }: { tone: string; icon: string; label: string; value: string | number; note: string }) {
  return (
    <div className={`card stat stat-${tone}`}>
      <div className="stat-top">
        <div className="tile">
          <Icon name={icon} size={20} />
        </div>
        <span>{label}</span>
      </div>
      <strong>{value}</strong>
      <small>{note}</small>
    </div>
  )
}

function Step({ done, title, detail }: { done?: boolean; title: string; detail: string }) {
  return (
    <li className={done ? 'step done' : 'step waiting'}>
      <span className="step-circle">
        <Icon name={done ? 'check' : 'clock'} size={14} />
      </span>
      <div>
        <strong>{title}</strong>
        <code>{detail}</code>
      </div>
    </li>
  )
}

export function Dashboard() {
  const { stats, reload } = useStats()
  const recent = useApi<Page<PostSummary>>('/admin/posts?page_size=4')
  const site = useApi<SiteState>('/admin/site').data
  const build = site?.build
  const metrics = useMetrics()
  const fresh = Boolean(build) && !site?.outdated
  const uploaded = fresh && build?.deploy_state === 'READY'
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const searchRef = useRef<HTMLInputElement>(null)

  useEffect(() => reload(), [reload])
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === '/' && !(event.target instanceof HTMLInputElement)) {
        event.preventDefault()
        searchRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const submit = (event: FormEvent) => {
    event.preventDefault()
    navigate(`/publicaciones?q=${encodeURIComponent(search)}`)
  }
  const last = stats?.last_published_at ? utcParts(stats.last_published_at) : null

  return (
    <>
      <Topbar title="Dashboard" subtitle="Resumen de publicaciones y rendimiento del blog">
        <form className="search top-search" onSubmit={submit}>
          <Icon name="search" />
          <input ref={searchRef} value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar publicaciones…" maxLength={100} />
          <kbd>/</kbd>
        </form>
        <Bell />
        <NewPostButton />
      </Topbar>
      <div className="body">
        <ErrorNote message={recent.error} />
        <div className="stats">
          <StatCard tone="cyan" icon="file-text-cyan" label="Total" value={stats?.total ?? '—'} note="Publicaciones en el CMS" />
          <StatCard tone="green" icon="globe-green" label="Publicadas" value={stats?.published ?? '—'} note="Visibles en el sitio" />
          <StatCard tone="yellow" icon="pen-yellow" label="Borradores" value={stats?.drafts ?? '—'} note="Solo visibles para el admin" />
          <StatCard tone="violet" icon="rocket-violet" label="Última publicación" value={last?.day ?? '—'} note={last?.detail ?? 'Aún no hay publicadas'} />
        </div>

        <div className="dashboard-row">
          <Analytics metrics={metrics.data} error={metrics.error} />

          <section className="card site-state">
            <div className="card-header">
              <div>
                <h2>Estado del sitio</h2>
                <p>CMS → Builder → Astro → Vercel</p>
              </div>
            </div>
            <ol className="steps">
              <Step done title="Contenido guardado" detail="CMS · PostgreSQL" />
              <Step done={fresh} title="Build con Astro" detail={site?.outdated ? 'Hay cambios sin generar' : site && !site.builder_online ? 'Builder sin conexión' : 'POST /api/admin/build'} />
              <Step done={fresh} title="Vista previa lista" detail={build ? `${build.pages} páginas generadas` : 'Pendiente de Generar'} />
              <Step done={uploaded} title="Subir a Vercel" detail={uploaded ? 'Publicado' : 'Pendiente de Subir'} />
            </ol>
            <Link to="/publicar" className="button button-outline">
              <Icon name="rocket-cyan" />
              Generar y subir
            </Link>
          </section>
        </div>

        <TopPosts metrics={metrics.data} />

        <section className="card table recent">
          <div className="card-header">
            <h2>Últimas publicaciones</h2>
            <Link to="/publicaciones" className="see-all">
              Ver todas
              <Icon name="arrow-right-cyan" size={14} />
            </Link>
          </div>
          <div className="table-row table-head">
            <span className="cell-main">PUBLICACIÓN</span>
            <span className="cell w170">CATEGORÍA</span>
            <span className="cell w130">ESTADO</span>
            <span className="cell w110">ACTUALIZADA</span>
            <span className="cell w28" />
          </div>
          {recent.data?.items.map((post) => (
            <Link to={`/editor/${post.id}`} className="table-row" key={post.id}>
              <span className="cell-main">
                <span className="file-tile">
                  <Icon name="file-text-blue" size={18} />
                </span>
                <span className="post-title">
                  <strong>{post.title}</strong>
                  <code>/{post.slug}</code>
                </span>
              </span>
              <span className="cell w170">{post.category && <span className="category">{post.category.name}</span>}</span>
              <span className="cell w130">
                <StatusBadge status={post.status} />
              </span>
              <span className="cell w110 date">{relativeDate(post.updated_at)}</span>
              <span className="cell w28">
                <Icon name="more" size={18} />
              </span>
            </Link>
          ))}
          {recent.data?.total === 0 && <p className="empty">Aún no hay publicaciones.</p>}
        </section>
      </div>
    </>
  )
}
