import { useEffect, useState, type ReactNode } from 'react'
import { useBlocker } from 'react-router-dom'
import { api } from '../api'
import { Topbar } from '../components/Layout'
import { SitePreview } from '../components/SitePreview'
import { ErrorNote, Icon, Toggle, useToast } from '../components/ui'
import { useApi } from '../hooks'
import type { Category, Landing, Page, PostSummary } from '../types'

interface FieldProps {
  label: string
  value: string
  max: number
  long?: boolean
  placeholder?: string
  onChange: (value: string) => void
}

function Field({ label, value, onChange, max, long, placeholder }: FieldProps) {
  return (
    <label className="form-field">
      <span className="eyebrow">{label}</span>
      {long ? (
        <textarea className="input" rows={4} value={value} maxLength={max} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <input className="input" value={value} maxLength={max} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
      )}
    </label>
  )
}

function Section({ title, visible, onToggle, children }: { title: string; visible?: boolean; onToggle?: (v: boolean) => void; children: ReactNode }) {
  return (
    <section className="card panel">
      <div className="label-row">
        <h2>{title}</h2>
        {onToggle && <Toggle checked={!!visible} onChange={onToggle} label="Visible" />}
      </div>
      {children}
    </section>
  )
}

type Block = 'hero' | 'latest' | 'featured' | 'categories' | 'about' | 'theme'

export function LandingEditor() {
  const loaded = useApi<Landing>('/admin/landing')
  const posts = useApi<Page<PostSummary>>('/posts?page_size=50')
  const categories = useApi<Category[]>('/categories')
  const [edited, setEdited] = useState<Landing | null>(null)
  const [dirty, setDirty] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const toast = useToast()
  const landing = edited ?? loaded.data

  const blocker = useBlocker(dirty)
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

  const update = (changes: Partial<Landing>) => {
    if (!landing) return
    setEdited({ ...landing, ...changes })
    setDirty(true)
  }
  const patch = <K extends Block>(key: K, changes: Partial<Landing[K]>) => landing && update({ [key]: { ...landing[key], ...changes } })
  const setLink = (index: number, changes: Partial<Landing['nav'][number]>) =>
    landing && update({ nav: landing.nav.map((link, i) => (i === index ? { ...link, ...changes } : link)) })

  const save = async () => {
    if (!landing) return
    setBusy(true)
    setError(null)
    const body = { ...landing }
    delete body.updated_at
    try {
      setEdited(await api<Landing>('/admin/landing', { method: 'PUT', body }))
      setDirty(false)
      toast({ title: 'Landing guardada', detail: 'Se verá en el sitio al generar y subir' })
    } catch (reason) {
      setError((reason as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <Topbar title="Landing" subtitle="Textos, imágenes, menú, colores y secciones de la portada">
        {dirty && (
          <span className="badge badge-draft state-pill">
            <span className="badge-dot" />
            Cambios sin guardar
          </span>
        )}
        <button className="button button-primary" onClick={save} disabled={!landing || busy}>
          <Icon name="globe-dark" />
          Guardar cambios
        </button>
      </Topbar>
      <div className="body publish">
        <div className="landing-form">
          <ErrorNote message={error ?? loaded.error} />
          {landing && (
            <>
              <Section title="General">
                <Field label="NOMBRE DEL SITIO" max={40} value={landing.site_name} onChange={(site_name) => update({ site_name })} />
                <Field label="PIE DE PÁGINA" max={200} value={landing.footer_text} onChange={(footer_text) => update({ footer_text })} />
                <div className="colors">
                  {(['primary_color', 'secondary_color'] as const).map((key) => (
                    <label key={key} className="color">
                      <input type="color" value={landing.theme[key]} onChange={(e) => patch('theme', { [key]: e.target.value })} />
                      {key === 'primary_color' ? 'Color principal' : 'Color secundario'}
                    </label>
                  ))}
                </div>
              </Section>
              <Section title="Menú">
                {landing.nav.map((link, i) => (
                  <div className="link-row" key={i}>
                    <input className="input" aria-label="Texto" value={link.label} maxLength={40} placeholder="Texto" onChange={(e) => setLink(i, { label: e.target.value })} />
                    <input className="input" aria-label="Enlace" value={link.url} maxLength={500} placeholder="/#seccion" onChange={(e) => setLink(i, { url: e.target.value })} />
                    <button className="action danger" aria-label="Quitar enlace" onClick={() => update({ nav: landing.nav.filter((_, n) => n !== i) })}>
                      <Icon name="trash-action" size={15} />
                    </button>
                  </div>
                ))}
                {landing.nav.length < 8 && (
                  <button className="button button-secondary compact" onClick={() => update({ nav: [...landing.nav, { label: 'Nuevo', url: '/' }] })}>
                    Añadir enlace
                  </button>
                )}
              </Section>
              <Section title="Portada" visible={landing.hero.visible} onToggle={(visible) => patch('hero', { visible })}>
                <Field label="ETIQUETA" max={60} value={landing.hero.badge} onChange={(badge) => patch('hero', { badge })} />
                <Field label="TÍTULO" max={150} value={landing.hero.title} onChange={(title) => patch('hero', { title })} />
                <Field label="SUBTÍTULO" max={300} value={landing.hero.subtitle} onChange={(subtitle) => patch('hero', { subtitle })} />
                <Field label="TEXTO DEL BUSCADOR" max={80} value={landing.hero.search_placeholder} onChange={(search_placeholder) => patch('hero', { search_placeholder })} />
                <Field label="IMAGEN (URL)" max={500} placeholder="https://…" value={landing.hero.image_url} onChange={(image_url) => patch('hero', { image_url })} />
              </Section>
              <Section title="Guías destacadas" visible={landing.featured.visible} onToggle={(visible) => patch('featured', { visible })}>
                <Field label="TÍTULO" max={80} value={landing.featured.title} onChange={(title) => patch('featured', { title })} />
                <div className="picker">
                  {posts.data?.items.map((post) => {
                    const ids = landing.featured.post_ids
                    const selected = ids.includes(post.id)
                    return (
                      <label key={post.id}>
                        <input
                          type="checkbox"
                          checked={selected}
                          disabled={!selected && ids.length >= 12}
                          onChange={() => patch('featured', { post_ids: selected ? ids.filter((n) => n !== post.id) : [...ids, post.id] })}
                        />
                        {post.title}
                      </label>
                    )
                  })}
                  {posts.data?.total === 0 && <p className="muted">Publica una guía para poder destacarla.</p>}
                </div>
              </Section>
              <Section title="Últimas guías" visible={landing.latest.visible} onToggle={(visible) => patch('latest', { visible })}>
                <Field label="TÍTULO" max={80} value={landing.latest.title} onChange={(title) => patch('latest', { title })} />
                <label className="form-field">
                  <span className="eyebrow">CUÁNTAS MOSTRAR (1 A 24)</span>
                  <input className="input" type="number" min={1} max={24} value={landing.latest.limit} onChange={(e) => patch('latest', { limit: Math.min(24, Math.max(1, Math.round(Number(e.target.value)) || 1)) })} />
                </label>
              </Section>
              <Section title="Categorías" visible={landing.categories.visible} onToggle={(visible) => patch('categories', { visible })}>
                <Field label="TÍTULO" max={80} value={landing.categories.title} onChange={(title) => patch('categories', { title })} />
              </Section>
              <Section title="Acerca de" visible={landing.about.visible} onToggle={(visible) => patch('about', { visible })}>
                <Field label="TÍTULO" max={80} value={landing.about.title} onChange={(title) => patch('about', { title })} />
                <Field label="TEXTO" long max={3000} value={landing.about.text} onChange={(text) => patch('about', { text })} />
                <Field label="IMAGEN (URL)" max={500} placeholder="https://…" value={landing.about.image_url} onChange={(image_url) => patch('about', { image_url })} />
              </Section>
            </>
          )}
        </div>
        <section className="card preview landing-preview">
          <p className="eyebrow">VISTA PREVIA APROXIMADA</p>
          <div className="preview-frame">{landing && <SitePreview landing={landing} posts={posts.data?.items ?? []} categories={categories.data ?? []} />}</div>
        </section>
      </div>
    </>
  )
}
