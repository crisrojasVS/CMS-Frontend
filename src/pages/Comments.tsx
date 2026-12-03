import { useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api'
import { Topbar, useStats } from '../components/Layout'
import { ConfirmDelete, ErrorNote, Icon, Pagination, useToast } from '../components/ui'
import { relativeDate } from '../format'
import { useApi } from '../hooks'
import type { AdminComment, Page } from '../types'

export function Comments() {
  const [page, setPage] = useState(1)
  const comments = useApi<Page<AdminComment>>(`/admin/comments?page=${page}&page_size=8`)
  const [removing, setRemoving] = useState<AdminComment | null>(null)
  const { reload } = useStats()
  const toast = useToast()

  const remove = async () => {
    if (!removing) return
    try {
      await api(`/comments/${removing.id}`, { method: 'DELETE' })
      toast({ title: 'Comentario eliminado', detail: 'Respuesta 204 · sin contenido' })
      if (comments.data?.items.length === 1 && page > 1) setPage(page - 1)
      else comments.reload()
      reload()
    } catch (error) {
      toast({ title: 'No se pudo eliminar', detail: (error as Error).message, error: true })
    }
    setRemoving(null)
  }

  return (
    <>
      <Topbar title="Comentarios" subtitle="Modera lo que escriben los usuarios" />
      <div className="body">
        <ErrorNote message={comments.error} />
        <section className="card table">
          <div className="table-row table-head">
            <span className="cell-main">COMENTARIO</span>
            <span className="cell w260">PUBLICACIÓN</span>
            <span className="cell w130">AUTOR</span>
            <span className="cell w100">FECHA</span>
            <span className="cell w60">ACCIÓN</span>
          </div>
          {comments.data?.items.map((comment) => (
            <div className="table-row" key={comment.id}>
              <span className="cell-main comment-body">{comment.body}</span>
              <span className="cell w260">
                <Link to={`/editor/${comment.post_id}?vista=preview`} className="ellipsis">
                  {comment.post_title}
                </Link>
              </span>
              <span className="cell w130 date">{comment.author.name}</span>
              <span className="cell w100 date">{relativeDate(comment.created_at)}</span>
              <span className="cell w60">
                <button className="action danger" onClick={() => setRemoving(comment)} aria-label="Eliminar">
                  <Icon name="trash-action" size={15} />
                </button>
              </span>
            </div>
          ))}
          {comments.data?.total === 0 && <p className="empty">Todavía no hay comentarios.</p>}
          <Pagination page={page} pageSize={8} total={comments.data?.total ?? 0} noun="comentarios" onChange={setPage} />
        </section>
      </div>
      {removing && (
        <ConfirmDelete
          title="¿Eliminar este comentario?"
          description="Esta acción es permanente y no se puede deshacer."
          itemName={removing.body.slice(0, 50)}
          endpoint={`/api/comments/${removing.id}`}
          onCancel={() => setRemoving(null)}
          onConfirm={remove}
        />
      )}
    </>
  )
}
