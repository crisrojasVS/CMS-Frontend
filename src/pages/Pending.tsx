import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api'
import { Topbar, useStats } from '../components/Layout'
import { ConfirmDelete, ErrorNote, Icon, Pagination, StatusBadge, useToast } from '../components/ui'
import { relativeDate } from '../format'
import { useApi } from '../hooks'
import type { Page, PostSummary } from '../types'

export function Pending() {
  const [page, setPage] = useState(1)
  const posts = useApi<Page<PostSummary>>(`/admin/posts?status=pending&sort=oldest&page_size=7&page=${page}`)
  const [removing, setRemoving] = useState<PostSummary | null>(null)
  const [busy, setBusy] = useState(false)
  const { reload } = useStats()
  const toast = useToast()
  useEffect(() => reload(), [reload])

  const run = async (path: string, method: string, message: string) => {
    setBusy(true)
    try {
      await api(path, { method })
      toast({ title: message })
      if (posts.data?.items.length === 1 && page > 1) setPage(page - 1)
      else posts.reload()
      reload()
    } catch (error) {
      toast({ title: 'No se pudo completar', detail: (error as Error).message, error: true })
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <Topbar title="Pendientes" subtitle="Publicaciones de usuarios que esperan tu aprobación" />
      <div className="body">
        <ErrorNote message={posts.error} />
        {posts.data?.items.map((post) => (
          <article className="card review" key={post.id}>
            <div className="review-text">
              <div className="row">
                <StatusBadge status="pending" />
                {post.category && <span className="category">{post.category.name}</span>}
                <small className="muted">
                  {post.author.name} · {relativeDate(post.updated_at)}
                </small>
              </div>
              <h2>{post.title}</h2>
              <p>{post.summary || 'Sin resumen.'}</p>
            </div>
            <div className="review-actions">
              <Link className="button button-secondary" to={`/editor/${post.id}?vista=preview`}>
                <Icon name="eye" size={15} />
                Revisar
              </Link>
              <button className="button button-primary" disabled={busy} onClick={() => run(`/admin/posts/${post.id}/approve`, 'POST', 'Publicación aprobada')}>
                Aprobar
              </button>
              <button className="button button-secondary" disabled={busy} onClick={() => run(`/admin/posts/${post.id}/reject`, 'POST', 'Devuelta a borrador')}>
                Rechazar
              </button>
              <button className="action danger" onClick={() => setRemoving(post)} aria-label="Eliminar">
                <Icon name="trash-action" size={15} />
              </button>
            </div>
          </article>
        ))}
        {posts.data?.total === 0 && <p className="card empty">No hay publicaciones pendientes.</p>}
        {!!posts.data?.total && (
          <div className="card table">
            <Pagination page={page} pageSize={7} total={posts.data.total} noun="pendientes" onChange={setPage} />
          </div>
        )}
      </div>
      {removing && (
        <ConfirmDelete
          title="¿Eliminar esta publicación?"
          description="Esta acción es permanente y no se puede deshacer."
          itemName={removing.title}
          endpoint={`/api/admin/posts/${removing.id}`}
          onCancel={() => setRemoving(null)}
          onConfirm={async () => {
            await run(`/admin/posts/${removing.id}`, 'DELETE', 'Publicación eliminada')
            setRemoving(null)
          }}
        />
      )}
    </>
  )
}
