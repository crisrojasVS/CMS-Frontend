import { useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../../api'
import { useAuth } from '../../auth'
import { ConfirmDelete, ErrorNote, Icon, Pagination, StatusBadge, useToast } from '../../components/ui'
import { relativeDate } from '../../format'
import { useApi } from '../../hooks'
import type { Page, PostSummary } from '../../types'

const PAGE_SIZE = 10

export function MyPosts() {
  const { user } = useAuth()
  const [page, setPage] = useState(1)
  const [removing, setRemoving] = useState<PostSummary | null>(null)
  const posts = useApi<Page<PostSummary>>(`/me/posts?page=${page}&page_size=${PAGE_SIZE}`)
  const toast = useToast()

  const remove = async () => {
    if (!removing) return
    try {
      await api(`/me/posts/${removing.id}`, { method: 'DELETE' })
      toast({ title: 'Publicación eliminada' })
      if (posts.data?.items.length === 1 && page > 1) setPage(page - 1)
      else posts.reload()
    } catch (reason) {
      toast({ title: 'No se pudo eliminar', detail: (reason as Error).message, error: true })
    }
    setRemoving(null)
  }

  return (
    <div className="public-stack">
      <div className="card-header">
        <div>
          <h2>Mis publicaciones</h2>
          <p>{user?.role === 'admin' ? 'Las publicaciones que creaste.' : 'El administrador revisa cada publicación antes de mostrarla. Si la devuelve, queda como borrador.'}</p>
        </div>
      </div>
      <ErrorNote message={posts.error} />
      {posts.data?.total === 0 && (
        <p className="card empty">
          Todavía no has publicado nada.{' '}
          <Link className="cyan" to="/escribir">
            Escribe tu primera publicación
          </Link>
        </p>
      )}
      {posts.data?.items.map((post) => (
        <div key={post.id} className="card review">
          <div className="review-text">
            <div className="row">
              <StatusBadge status={post.status} />
              <small className="muted">{relativeDate(post.updated_at)}</small>
            </div>
            <h2>{post.title}</h2>
            <p>{post.summary}</p>
          </div>
          <div className="review-actions">
            {post.status === 'published' && (
              <Link to={`/guia/${post.slug}`} className="action" aria-label="Ver">
                <Icon name="eye" size={15} />
              </Link>
            )}
            <Link to={`/escribir/${post.id}`} className="action" aria-label="Editar">
              <Icon name="pen-action" size={15} />
            </Link>
            <button className="action danger" aria-label="Eliminar" onClick={() => setRemoving(post)}>
              <Icon name="trash-action" size={15} />
            </button>
          </div>
        </div>
      ))}
      {posts.data && posts.data.total > PAGE_SIZE && <Pagination page={page} pageSize={PAGE_SIZE} total={posts.data.total} noun="publicaciones" onChange={setPage} />}
      {removing && (
        <ConfirmDelete
          title="¿Eliminar esta publicación?"
          description="Esta acción es permanente y no se puede deshacer."
          itemName={removing.title}
          endpoint={`/api/me/posts/${removing.id}`}
          onCancel={() => setRemoving(null)}
          onConfirm={remove}
        />
      )}
    </div>
  )
}
