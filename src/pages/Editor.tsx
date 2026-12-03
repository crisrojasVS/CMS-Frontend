import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { useBlocker, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { api } from '../api'
import { Topbar, useStats } from '../components/Layout'
import { MarkdownEditor } from '../components/MarkdownEditor'
import { ConfirmDelete, Dot, ErrorNote, Icon, useToast } from '../components/ui'
import { fullDate, slugify } from '../format'
import { useApi } from '../hooks'
import type { Category, Post, Status } from '../types'

interface Form {
  title: string
  slug: string
  autoSlug: boolean
  summary: string
  content: string
  cover: string
  categoryId: string
  tags: string[]
  status: Status
}

const EMPTY: Form = { title: '', slug: '', autoSlug: true, summary: '', content: '', cover: '', categoryId: '', tags: [], status: 'draft' }

const toForm = (post: Post): Form => ({
  title: post.title,
  slug: post.slug,
  autoSlug: false,
  summary: post.summary,
  content: post.content,
  cover: post.cover_image_url ?? '',
  categoryId: post.category ? String(post.category.id) : '',
  tags: post.tags,
  status: post.status,
})

const PILL: Record<Status, string> = { draft: 'Borrador', pending: 'Pendiente de aprobación', published: 'Publicada' }

/** Cada publicación (o "nueva") monta un editor limpio. */
export function Editor() {
  const { id } = useParams()
  return <EditorForm key={id ?? 'new'} id={id} />
}

function EditorForm({ id }: { id?: string }) {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const toast = useToast()
  const { reload: reloadStats } = useStats()
  const categories = useApi<Category[]>('/categories')

  const [post, setPost] = useState<Post | null>(null)
  const [form, setForm] = useState<Form>(EMPTY)
  const [dirty, setDirty] = useState(false)
  const [tag, setTag] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [removing, setRemoving] = useState(false)
  const leaving = useRef(false)

  useEffect(() => {
    if (!id) return
    const controller = new AbortController()
    api<Post>(`/admin/posts/${id}`, { signal: controller.signal })
      .then((loaded) => {
        setPost(loaded)
        setForm(toForm(loaded))
      })
      .catch((reason) => !controller.signal.aborted && setError(reason.message))
    return () => controller.abort()
  }, [id])

  const blocker = useBlocker(({ currentLocation, nextLocation }) => dirty && !leaving.current && currentLocation.pathname !== nextLocation.pathname)
  useEffect(() => {
    if (blocker.state !== 'blocked') return
    if (window.confirm('Hay cambios sin guardar. ¿Salir de todos modos?')) blocker.proceed()
    else blocker.reset()
  }, [blocker])
  useEffect(() => {
    if (!dirty) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  const set = (changes: Partial<Form>) => {
    setForm((current) => ({ ...current, ...changes }))
    setDirty(true)
  }
  const slug = form.autoSlug ? slugify(form.title) : form.slug

  const addTag = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== 'Enter') return
    event.preventDefault()
    const value = tag.trim().replace(/^#+/, '').toLowerCase()
    if (value && !form.tags.includes(value) && form.tags.length < 10) set({ tags: [...form.tags, value] })
    setTag('')
  }

  const save = async (status: Status) => {
    if (form.title.trim().length < 3) {
      setError('El título necesita al menos 3 caracteres')
      return
    }
    setBusy(true)
    setError(null)
    try {
      const body = {
        title: form.title,
        // En una publicación nueva el servidor genera el slug y evita repetidos.
        slug: form.autoSlug ? (post ? slug : null) : form.slug || null,
        summary: form.summary,
        content: form.content,
        cover_image_url: form.cover.trim() || null,
        category_id: form.categoryId ? Number(form.categoryId) : null,
        tags: form.tags,
        status,
      }
      const saved = await api<Post>(post ? `/admin/posts/${post.id}` : '/admin/posts', { method: post ? 'PUT' : 'POST', body })
      setPost(saved)
      setForm(toForm(saved))
      setDirty(false)
      reloadStats()
      toast({ title: status === 'published' && post?.status !== 'published' ? 'Publicación publicada' : 'Cambios guardados' })
      if (!post) {
        leaving.current = true
        navigate(`/editor/${saved.id}`, { replace: true })
      }
    } catch (reason) {
      setError((reason as Error).message)
    } finally {
      setBusy(false)
    }
  }

  const remove = async () => {
    if (!post) return
    try {
      await api(`/admin/posts/${post.id}`, { method: 'DELETE' })
      leaving.current = true
      toast({ title: 'Publicación eliminada', detail: 'Respuesta 204 · sin contenido' })
      reloadStats()
      navigate('/publicaciones')
    } catch (reason) {
      toast({ title: 'No se pudo eliminar', detail: (reason as Error).message, error: true })
      setRemoving(false)
    }
  }

  const pillStatus = post?.status ?? 'draft'
  const notReady = busy || (Boolean(id) && !post)

  return (
    <>
      <Topbar title="Editor de publicación" eyebrow={`PUBLICACIONES  /  ${id ? 'EDITAR' : 'NUEVA'}`}>
        <span className={`badge badge-${pillStatus} state-pill`}>
          <span className="badge-dot" />
          {PILL[pillStatus]} · {dirty ? 'cambios sin guardar' : post ? 'guardado' : 'nueva'}
        </span>
        <button className="button button-secondary" onClick={() => save(form.status)} disabled={notReady}>
          <Icon name="save" />
          {form.status === 'draft' ? 'Guardar borrador' : 'Guardar cambios'}
        </button>
        <button className="button button-primary" onClick={() => save('published')} disabled={notReady}>
          <Icon name="globe-dark" />
          {post?.status === 'pending' ? 'Aprobar y publicar' : 'Publicar'}
        </button>
      </Topbar>
      <div className="body editor">
        <div className="editor-left">
          <ErrorNote message={error} />
          <div className="card panel">
            <div className="label-row">
              <label className="eyebrow" htmlFor="title">TÍTULO</label>
              <code>{form.title.length} / 200</code>
            </div>
            <textarea id="title" className="title-input" rows={1} maxLength={200} value={form.title} placeholder="Título de la publicación" onChange={(e) => set({ title: e.target.value.replace(/\n/g, ' ') })} />
          </div>
          <div className="card panel">
            <div className="label-row">
              <label className="eyebrow" htmlFor="slug">SLUG (URL)</label>
              <button className={form.autoSlug ? 'auto-pill' : 'auto-pill off'} aria-pressed={form.autoSlug} onClick={() => set({ autoSlug: !form.autoSlug, slug })} title="Generar a partir del título">
                <Icon name="sparkles" size={12} />
                Auto
              </button>
            </div>
            <div className="input slug-input">
              <span>/</span>
              <input id="slug" value={slug} maxLength={200} onChange={(e) => set({ slug: e.target.value, autoSlug: false })} onBlur={() => !form.autoSlug && setForm((f) => ({ ...f, slug: slugify(f.slug) }))} />
            </div>
          </div>
          <div className="card panel">
            <div className="label-row">
              <label className="eyebrow" htmlFor="summary">RESUMEN</label>
              <code>{form.summary.length} / 500</code>
            </div>
            <textarea id="summary" className="input" rows={2} maxLength={500} value={form.summary} onChange={(e) => set({ summary: e.target.value })} />
          </div>
          <MarkdownEditor value={form.content} onChange={(content) => set({ content })} initialView={params.get('vista') === 'preview' ? 'preview' : 'split'} />
        </div>

        <div className="editor-right">
          <div className="card panel">
            <p className="eyebrow">ESTADO</p>
            <div className="segmented">
              {(['draft', 'published'] as const).map((value) => (
                <button key={value} className={form.status === value ? `segment active ${value}` : 'segment'} aria-pressed={form.status === value} onClick={() => set({ status: value })}>
                  <Dot name={form.status !== value ? 'dot-muted' : `dot-${value}`} size={7} bleed={0} />
                  {value === 'draft' ? 'Borrador' : 'Publicada'}
                </button>
              ))}
            </div>
            <dl className="meta">
              {(['created_at', 'updated_at', 'published_at'] as const).map((key) => (
                <div key={key}>
                  <dt>{key}</dt>
                  <dd>{fullDate(post?.[key])}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="card panel">
            <label className="eyebrow" htmlFor="category">CATEGORÍA</label>
            <select id="category" className="select full" value={form.categoryId} onChange={(e) => set({ categoryId: e.target.value })}>
              <option value="">Sin categoría</option>
              {categories.data?.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div className="card panel">
            <div className="label-row">
              <label className="eyebrow" htmlFor="tag">ETIQUETAS</label>
              <code>{form.tags.length} / 10</code>
            </div>
            {form.tags.length > 0 && (
              <div className="chips">
                {form.tags.map((value) => (
                  <button key={value} className="chip" onClick={() => set({ tags: form.tags.filter((t) => t !== value) })} aria-label={`Quitar ${value}`}>
                    #{value}
                    <Icon name="x-violet" size={12} />
                  </button>
                ))}
              </div>
            )}
            <div className="input with-icon">
              <Icon name="tag" size={14} />
              <input id="tag" value={tag} maxLength={30} disabled={form.tags.length >= 10} onChange={(e) => setTag(e.target.value)} onKeyDown={addTag} placeholder="Añadir etiqueta y presionar Enter" />
            </div>
          </div>
          <div className="card panel">
            <label className="eyebrow" htmlFor="cover">IMAGEN DE PORTADA</label>
            <div className="cover-preview">
              {/^https?:\/\//i.test(form.cover) ? (
                <img src={form.cover} alt="Portada" />
              ) : (
                <>
                  <Icon name="image-large" size={30} />
                  <span>Vista previa de portada</span>
                </>
              )}
            </div>
            <div className="input with-icon mono">
              <Icon name="link-muted" size={14} />
              <input id="cover" type="url" value={form.cover} maxLength={500} onChange={(e) => set({ cover: e.target.value })} placeholder="https://…/portada.png" />
            </div>
          </div>
          {post && (
            <button className="button button-danger" onClick={() => setRemoving(true)}>
              <Icon name="trash-red" />
              Eliminar publicación
            </button>
          )}
        </div>
      </div>
      {removing && post && (
        <ConfirmDelete
          title="¿Eliminar esta publicación?"
          description="Esta acción es permanente y no se puede deshacer. La publicación dejará de estar disponible en el sitio."
          itemName={post.title}
          endpoint={`/api/admin/posts/${post.id}`}
          onCancel={() => setRemoving(false)}
          onConfirm={remove}
        />
      )}
    </>
  )
}
