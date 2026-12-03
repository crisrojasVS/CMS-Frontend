import { useEffect, useState, type FormEvent } from 'react'
import { useBlocker, useNavigate, useParams } from 'react-router-dom'
import { api } from '../../api'
import { useAuth } from '../../auth'
import { MarkdownEditor } from '../../components/MarkdownEditor'
import { ErrorNote, useToast } from '../../components/ui'
import { useApi } from '../../hooks'
import type { Category, Post } from '../../types'

const EMPTY = { title: '', summary: '', content: '', cover: '', categoryId: '', tags: '' }

export function Write() {
  const { id } = useParams()
  return <WriteForm key={id ?? 'new'} id={id} />
}

/** Formulario del usuario: crear o editar una publicación propia. */
function WriteForm({ id }: { id?: string }) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const toast = useToast()
  const categories = useApi<Category[]>('/categories')
  const [form, setForm] = useState(EMPTY)
  const [loaded, setLoaded] = useState(!id)
  const [dirty, setDirty] = useState(false)
  const [saved, setSaved] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!id) return
    const controller = new AbortController()
    api<Post>(`/me/posts/${encodeURIComponent(id)}`, { signal: controller.signal })
      .then((post) => {
        setForm({
          title: post.title,
          summary: post.summary,
          content: post.content,
          cover: post.cover_image_url ?? '',
          categoryId: post.category ? String(post.category.id) : '',
          tags: post.tags.join(', '),
        })
        setLoaded(true)
      })
      .catch((reason) => !controller.signal.aborted && setError(reason.message))
    return () => controller.abort()
  }, [id])

  const blocker = useBlocker(dirty && !saved)
  useEffect(() => {
    if (blocker.state !== 'blocked') return
    if (window.confirm('Hay cambios sin guardar. ¿Salir de todos modos?')) blocker.proceed()
    else blocker.reset()
  }, [blocker])
  // Se navega después de guardar para que el aviso de cambios ya no bloquee.
  useEffect(() => {
    if (saved) navigate('/mis-publicaciones')
  }, [saved, navigate])

  const set = (changes: Partial<typeof EMPTY>) => {
    setForm((current) => ({ ...current, ...changes }))
    setDirty(true)
  }
  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setBusy(true)
    setError(null)
    try {
      const body = {
        title: form.title,
        summary: form.summary,
        content: form.content,
        cover_image_url: form.cover.trim() || null,
        category_id: form.categoryId ? Number(form.categoryId) : null,
        tags: form.tags.split(',').filter((tag) => tag.trim()),
      }
      await api(id ? `/me/posts/${encodeURIComponent(id)}` : '/me/posts', { method: id ? 'PUT' : 'POST', body })
      toast({ title: user?.role === 'admin' ? 'Publicación guardada' : 'Enviada a revisión' })
      setSaved(true)
    } catch (reason) {
      setError((reason as Error).message)
      setBusy(false)
    }
  }

  return (
    <form className="public-stack narrow" onSubmit={submit}>
      <div className="card-header">
        <div>
          <h2>{id ? 'Editar publicación' : 'Nueva publicación'}</h2>
          <p>{user?.role === 'admin' ? 'Se publica al guardar.' : 'Al enviarla, el administrador la revisa antes de publicarla.'}</p>
        </div>
      </div>
      <ErrorNote message={error} />
      <label className="form-field">
        <span className="eyebrow">TÍTULO</span>
        <input className="input" required minLength={3} maxLength={200} value={form.title} onChange={(e) => set({ title: e.target.value })} placeholder="¿Qué problema resuelves o tienes?" />
      </label>
      <label className="form-field">
        <span className="eyebrow">RESUMEN</span>
        <textarea className="input" rows={2} maxLength={500} value={form.summary} onChange={(e) => set({ summary: e.target.value })} />
      </label>
      <MarkdownEditor value={form.content} onChange={(content) => set({ content })} />
      <label className="form-field">
        <span className="eyebrow">CATEGORÍA</span>
        <select className="select full" value={form.categoryId} onChange={(e) => set({ categoryId: e.target.value })}>
          <option value="">Sin categoría</option>
          {categories.data?.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </label>
      <label className="form-field">
        <span className="eyebrow">ETIQUETAS (SEPARADAS POR COMA, MÁXIMO 10)</span>
        <input className="input" value={form.tags} onChange={(e) => set({ tags: e.target.value })} placeholder="permisos, actualización" />
      </label>
      <label className="form-field">
        <span className="eyebrow">IMAGEN DE PORTADA (URL, OPCIONAL)</span>
        <input className="input" type="url" maxLength={500} value={form.cover} onChange={(e) => set({ cover: e.target.value })} placeholder="https://…" />
      </label>
      <button className="button button-primary big" disabled={busy || !loaded}>
        {user?.role === 'admin' ? 'Guardar y publicar' : 'Enviar a revisión'}
      </button>
    </form>
  )
}
