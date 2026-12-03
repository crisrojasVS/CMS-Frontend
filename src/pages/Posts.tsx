import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { api } from '../api'
import { Bell, NewPostButton, Topbar, useStats } from '../components/Layout'
import { ConfirmDelete, ErrorNote, Icon, Pagination, StatusBadge, useToast } from '../components/ui'
import { relativeDate } from '../format'
import { useApi, useDebounced } from '../hooks'
import type { Category, Page, PostSummary } from '../types'

const PAGE_SIZE = 7

export function Posts() {
  const [params] = useSearchParams()
  const [status, setStatus] = useState('')
  const [search, setSearch] = useState(params.get('q') ?? '')
  const [category, setCategory] = useState('')
  const [sort, setSort] = useState('recent')
  const [page, setPage] = useState(1)
  const [removing, setRemoving] = useState<PostSummary | null>(null)
  const q = useDebounced(search.trim())
  const { stats, reload: reloadStats } = useStats()
  const toast = useToast()

  const query = new URLSearchParams({ page: String(page), page_size: String(PAGE_SIZE), sort })
  if (status) query.set('status', status)
  if (category) query.set('category', category)
  if (q) query.set('q', q)
  const posts = useApi<Page<PostSummary>>(`/admin/posts?${query}`)
  const categories = useApi<Category[]>('/categories')

  useEffect(() => reloadStats(), [reloadStats])
  const filter = (apply: () => void) => {
    apply()
    setPage(1)
  }

  const remove = async () => {
    if (!removing) return
    try {
      await api(`/admin/posts/${removing.id}`, { method: 'DELETE' })
      toast({ title: 'Publicación eliminada', detail: 'Respuesta 204 · sin contenido' })
      if (posts.data?.items.length === 1 && page > 1) setPage(page - 1)
      else posts.reload()
      reloadStats()
    } catch (error) {
      toast({ title: 'No se pudo eliminar', detail: (error as Error).message, error: true })
    }
    setRemoving(null)
  }

  const tabs = [
    { value: '', label: 'Todas', count: stats?.total },
    { value: 'published', label: 'Publicadas', count: stats?.published },
    { value: 'draft', label: 'Borradores', count: stats?.drafts },
  ]

  return (
    <>
      <Topbar title="Publicaciones" subtitle="Gestiona las publicaciones y borradores del blog">
        <Bell />
        <NewPostButton />
      </Topbar>
      <div className="body">
        <ErrorNote message={posts.error} />
        <div className="card filters">
          <div className="tabs">
            {tabs.map((tab) => (
              <button key={tab.value} className={status === tab.value ? 'tab active' : 'tab'} onClick={() => filter(() => setStatus(tab.value))}>
                {tab.label}
                <b>{tab.count ?? '·'}</b>
              </button>
            ))}
          </div>
          <label className="search">
            <Icon name="search" />
            <input value={search} maxLength={100} onChange={(e) => filter(() => setSearch(e.target.value))} placeholder="Buscar por título, resumen o contenido…" />
          </label>
          <select className="select" value={category} onChange={(e) => filter(() => setCategory(e.target.value))} aria-label="Categoría">
            <option value="">Categoría: Todas</option>
            {categories.data?.map((c) => (
              <option key={c.id} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>
          <select className="select" value={sort} onChange={(e) => filter(() => setSort(e.target.value))} aria-label="Orden">
            <option value="recent">Más recientes</option>
            <option value="oldest">Más antiguas</option>
            <option value="title">Por título</option>
          </select>
        </div>

        <section className="card table posts-table">
          <div className="table-row table-head">
            <span className="cell-main">PUBLICACIÓN</span>
            <span className="cell w150">CATEGORÍA</span>
            <span className="cell w160">ETIQUETAS</span>
            <span className="cell w124">ESTADO</span>
            <span className="cell w100">ACTUALIZADA</span>
            <span className="cell w112">ACCIONES</span>
          </div>
          {posts.data?.items.map((post) => (
            <div className="table-row" key={post.id}>
              <span className="cell-main">
                <span className="file-tile">
                  <Icon name="file-text-blue" size={18} />
                </span>
                <Link to={`/editor/${post.id}`} className="post-title">
                  <strong>{post.title}</strong>
                  <code>/{post.slug}</code>
                </Link>
              </span>
              <span className="cell w150">{post.category && <span className="category">{post.category.name}</span>}</span>
              <span className="cell w160" title={post.tags.map((t) => `#${t}`).join(' ')}>
                {post.tags.slice(0, 2).map((tag) => (
                  <span className="tag" key={tag}>
                    #{tag}
                  </span>
                ))}
              </span>
              <span className="cell w124">
                <StatusBadge status={post.status} />
              </span>
              <span className="cell w100 date">{relativeDate(post.updated_at)}</span>
              <span className="cell w112 actions">
                <Link to={`/editor/${post.id}?vista=preview`} className="action" aria-label="Ver">
                  <Icon name="eye" size={15} />
                </Link>
                <Link to={`/editor/${post.id}`} className="action" aria-label="Editar">
                  <Icon name="pen-action" size={15} />
                </Link>
                <button className="action danger" onClick={() => setRemoving(post)} aria-label="Eliminar">
                  <Icon name="trash-action" size={15} />
                </button>
              </span>
            </div>
          ))}
          {posts.data?.total === 0 && <p className="empty">No hay publicaciones con estos filtros.</p>}
          <Pagination page={page} pageSize={PAGE_SIZE} total={posts.data?.total ?? 0} noun="publicaciones" onChange={setPage} />
        </section>
      </div>
      {removing && (
        <ConfirmDelete
          title="¿Eliminar esta publicación?"
          description="Esta acción es permanente y no se puede deshacer. La publicación dejará de estar disponible en el sitio."
          itemName={removing.title}
          endpoint={`/api/admin/posts/${removing.id}`}
          onCancel={() => setRemoving(null)}
          onConfirm={remove}
        />
      )}
    </>
  )
}
