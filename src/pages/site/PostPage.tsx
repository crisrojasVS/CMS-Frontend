import { useState, type FormEvent } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { api } from '../../api'
import { useAuth } from '../../auth'
import { Markdown } from '../../components/Markdown'
import { ConfirmDelete, ErrorNote, Icon, useToast } from '../../components/ui'
import { initials, relativeDate, shortDate } from '../../format'
import { useApi } from '../../hooks'
import type { Comment, Post } from '../../types'

export function PostPage() {
  const { slug = '' } = useParams()
  return <Guide key={slug} slug={slug} />
}

function Guide({ slug }: { slug: string }) {
  const path = `/posts/${encodeURIComponent(slug)}`
  const post = useApi<Post>(path)
  const back = (
    <Link to="/blog" className="cyan">
      ← Volver a las guías
    </Link>
  )

  if (post.error) {
    return (
      <div className="public-stack">
        <ErrorNote message={post.error} />
        {back}
      </div>
    )
  }
  if (!post.data) return <p className="muted">Cargando…</p>
  const { data } = post
  return (
    <article className="public-stack narrow">
      {back}
      <header className="guide-header">
        {data.category && <span className="category">{data.category.name}</span>}
        <h1>{data.title}</h1>
        {data.summary && <p>{data.summary}</p>}
        <small className="muted">
          {data.author.name} · {shortDate(data.published_at ?? data.updated_at)}
        </small>
        {data.tags.length > 0 && (
          <div className="row">
            {data.tags.map((tag) => (
              <span key={tag} className="tag">
                #{tag}
              </span>
            ))}
          </div>
        )}
      </header>
      {data.cover_image_url && <img className="guide-cover" src={data.cover_image_url} alt="" />}
      <div className="card guide-content">
        <Markdown text={data.content} />
      </div>
      <Comments path={path} />
    </article>
  )
}

function Comments({ path }: { path: string }) {
  const { user } = useAuth()
  const location = useLocation()
  const toast = useToast()
  const comments = useApi<Comment[]>(`${path}/comments`)
  const [body, setBody] = useState('')
  const [editing, setEditing] = useState<{ id: number; body: string } | null>(null)
  const [removing, setRemoving] = useState<Comment | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const run = async (action: () => Promise<unknown>) => {
    setBusy(true)
    setError(null)
    try {
      await action()
      comments.reload()
    } catch (reason) {
      setError((reason as Error).message)
    } finally {
      setBusy(false)
    }
  }
  const publish = (event: FormEvent) => {
    event.preventDefault()
    if (!body.trim()) return
    run(async () => {
      await api(`${path}/comments`, { method: 'POST', body: { body } })
      setBody('')
    })
  }
  const saveEdit = (event: FormEvent) => {
    event.preventDefault()
    if (!editing?.body.trim()) return
    run(async () => {
      await api(`/comments/${editing.id}`, { method: 'PUT', body: { body: editing.body } })
      setEditing(null)
    })
  }
  const remove = async () => {
    if (!removing) return
    await run(async () => {
      await api(`/comments/${removing.id}`, { method: 'DELETE' })
      toast({ title: 'Comentario eliminado' })
    })
    setRemoving(null)
  }

  return (
    <section className="public-stack" id="comentarios">
      <h2>Comentarios ({comments.data?.length ?? 0})</h2>
      <ErrorNote message={error ?? comments.error} />
      {user ? (
        <form className="card panel" onSubmit={publish}>
          <textarea className="input" aria-label="Tu comentario" rows={3} maxLength={2000} value={body} onChange={(e) => setBody(e.target.value)} placeholder="¿Te funcionó? Cuéntalo aquí" />
          <button className="button button-primary compact" disabled={busy || !body.trim()}>
            Comentar
          </button>
        </form>
      ) : (
        <p className="card empty">
          <Link className="cyan" to={`/entrar?volver=${encodeURIComponent(location.pathname)}`}>
            Inicia sesión
          </Link>{' '}
          para comentar.
        </p>
      )}
      {comments.data?.map((comment) => (
        <div key={comment.id} className="card comment">
          <div className="row">
            <div className="avatar">{initials(comment.author.name)}</div>
            <div className="user-text">
              <strong>{comment.author.name}</strong>
              <small>
                {relativeDate(comment.created_at)}
                {comment.updated_at ? ' · editado' : ''}
              </small>
            </div>
            <span className="spacer" />
            {user?.id === comment.author.id && editing?.id !== comment.id && (
              <button className="action" aria-label="Editar comentario" onClick={() => setEditing({ id: comment.id, body: comment.body })}>
                <Icon name="pen-action" size={15} />
              </button>
            )}
            {(user?.id === comment.author.id || user?.role === 'admin') && (
              <button className="action danger" aria-label="Eliminar comentario" onClick={() => setRemoving(comment)}>
                <Icon name="trash-action" size={15} />
              </button>
            )}
          </div>
          {editing?.id === comment.id ? (
            <form className="public-stack tight" onSubmit={saveEdit}>
              <textarea className="input" aria-label="Texto del comentario" rows={3} maxLength={2000} autoFocus onFocus={(e) => e.target.setSelectionRange(e.target.value.length, e.target.value.length)} value={editing.body} onChange={(e) => setEditing({ id: comment.id, body: e.target.value })} />
              <div className="row">
                <button className="button button-primary compact" disabled={busy || !editing.body.trim()}>
                  Guardar
                </button>
                <button type="button" className="button button-secondary compact" onClick={() => setEditing(null)}>
                  Cancelar
                </button>
              </div>
            </form>
          ) : (
            <p className="comment-body">{comment.body}</p>
          )}
        </div>
      ))}
      {removing && (
        <ConfirmDelete
          title="¿Eliminar este comentario?"
          description="Esta acción es permanente y no se puede deshacer."
          itemName={removing.body.slice(0, 80)}
          endpoint={`/api/comments/${removing.id}`}
          onCancel={() => setRemoving(null)}
          onConfirm={remove}
        />
      )}
    </section>
  )
}
