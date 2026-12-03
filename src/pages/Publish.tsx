import { useEffect, useState } from 'react'
import { api, API_URL } from '../api'
import { Bell, Topbar, useStats } from '../components/Layout'
import { SitePreview } from '../components/SitePreview'
import { asset, ErrorNote, Icon, useToast } from '../components/ui'
import { fullDate, relativeDate } from '../format'
import { useApi } from '../hooks'
import type { Build, Category, Landing, Page, PostSummary, SiteState } from '../types'

type Work = 'build' | 'deploy' | null

export function Publish() {
  const { stats, reload: reloadStats } = useStats()
  const site = useApi<SiteState>('/admin/site')
  const landing = useApi<Landing>('/admin/landing')
  const posts = useApi<Page<PostSummary>>('/posts?page_size=50')
  const categories = useApi<Category[]>('/categories')
  const [work, setWork] = useState<Work>(null)
  const [error, setError] = useState<string | null>(null)
  const [failedLog, setFailedLog] = useState<string | null>(null)
  const toast = useToast()
  useEffect(() => reloadStats(), [reloadStats])

  const state = site.data
  const build = state?.build ?? null
  const published = stats?.published ?? 0
  const deployed = state?.last_deploy ?? null
  const uploaded = Boolean(build?.deployed_at)

  const generate = async () => {
    setWork('build')
    setError(null)
    setFailedLog(null)
    try {
      const result = await api<Build>('/admin/build', { method: 'POST' })
      toast({ title: 'Sitio generado', detail: `${result.pages} páginas · ${result.seconds} s` })
      site.reload()
    } catch (reason) {
      setError('No se pudo generar el sitio')
      setFailedLog((reason as Error).message)
    } finally {
      setWork(null)
    }
  }
  const deploy = async () => {
    if (!build) return
    if (!window.confirm('Se publicará en Vercel el sitio que ves en la vista previa. ¿Continuar?')) return
    setWork('deploy')
    setError(null)
    try {
      const result = await api<Build>('/admin/deploy', { method: 'POST', body: { build_id: build.build_id } })
      toast({ title: result.deploy_state === 'READY' ? 'Sitio subido a Vercel' : 'Vercel sigue procesando el sitio', detail: result.deploy_url ?? undefined })
      site.reload()
    } catch (reason) {
      setError((reason as Error).message)
    } finally {
      setWork(null)
    }
  }

  const done = Boolean(build) && work !== 'build'
  const steps = [
    ['La interfaz pide generar', 'POST /api/admin/build'],
    ['CMS envía el contenido', `${done ? build!.posts_count : published} publicaciones`],
    ['Builder ejecuta astro build', done ? `${build!.seconds} s` : work === 'build' ? 'en proceso…' : '—'],
    ['Astro genera el sitio', done ? `${build!.pages} páginas` : 'dist/'],
    ['Resultado a la vista previa', done ? 'Sitio generado' : 'Pendiente'],
  ]
  const pill = !state
    ? ['draft', 'Consultando…']
    : !state.builder_online
      ? ['blocked', 'Builder sin conexión']
      : work === 'build'
        ? ['draft', 'Generando…']
        : !build
          ? ['draft', 'Sin generar']
          : state.outdated
            ? ['draft', 'Hay cambios sin generar']
            : ['published', `Build listo · ${relativeDate(build.created_at).toLowerCase()}`]
  const log = failedLog ?? build?.log

  return (
    <>
      <Topbar title="Generar y subir" subtitle="Construye el sitio con Astro y publícalo en Vercel">
        <span className={`badge badge-${pill[0]} state-pill`}>
          <span className="badge-dot" />
          {pill[1]}
        </span>
        <Bell />
      </Topbar>
      <div className="body publish">
        <section className="card preview">
          <div className="browser-bar">
            <img src={asset('window-dots')} width={42} height={10} alt="" />
            <div className="input with-icon mono">
              <Icon name="lock" size={13} />
              <span>{build ? 'vista-previa · sitio generado por Astro' : 'vista-previa · contenido actual del CMS'}</span>
            </div>
            <span className="code-tag">{build ? `dist/ · ${build.pages} páginas` : 'vista aproximada'}</span>
          </div>
          <ErrorNote message={site.error ?? landing.error ?? posts.error} />
          {build ? (
            // Sin "allow-same-origin": la página generada no puede leer la sesión del panel.
            <iframe key={build.build_id} className="preview-frame preview-site" title="Vista previa del sitio generado" src={`${API_URL}/api/preview/${build.build_id}/`} sandbox="allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox" />
          ) : (
            <div className="preview-frame">{landing.data && <SitePreview landing={landing.data} posts={posts.data?.items ?? []} categories={categories.data ?? []} />}</div>
          )}
        </section>
        <div className="publish-right">
          <section className="card publish-card">
            <div>
              <h2>1 · Generar sitio</h2>
              <code className="subline cyan">POST /api/admin/build</code>
            </div>
            <ol className="steps compact">
              {steps.map(([title, detail], i) => (
                <li className={done ? 'step done' : 'step idle'} key={title}>
                  <span className="step-circle">{done ? <Icon name="check" size={14} /> : i + 1}</span>
                  <div>
                    <strong>{title}</strong>
                    <code>{detail}</code>
                  </div>
                </li>
              ))}
            </ol>
            <button className="button button-outline" onClick={generate} disabled={!state?.builder_online || work !== null}>
              <Icon name="zap-cyan" />
              {work === 'build' ? 'Generando…' : build ? 'Generar sitio de nuevo' : 'Generar sitio'}
            </button>
            {state && !state.builder_online && <small className="muted">Enciende la API Builder para poder generar.</small>}
          </section>
          <section className="card publish-card highlight">
            <div>
              <h2>2 · Subir a Vercel</h2>
              <p className="subline">Solo al presionar Subir se despliega el sitio. Generar y publicar son pasos separados.</p>
            </div>
            <div className="info">
              <Icon name="info" size={15} />
              Se incluyen {build?.posts_count ?? published} publicadas · {(stats?.drafts ?? 0) + (stats?.pending ?? 0)} sin publicar quedan fuera
            </div>
            <ErrorNote message={error} />
            <button className="button button-primary big" onClick={deploy} disabled={!build || !state?.builder_online || !state.vercel_configured || work !== null}>
              <Icon name="rocket-dark" size={20} />
              {work === 'deploy' ? 'Subiendo…' : 'Subir a Vercel'}
            </button>
            {state?.builder_online && !state.vercel_configured && <small className="muted">Falta VERCEL_TOKEN en el .env del Builder.</small>}
            {state?.outdated && <small className="muted">Cambiaste contenido después de generar: genera de nuevo para incluirlo.</small>}
            {deployed ? (
              <small className="muted">
                Último despliegue: {fullDate(deployed.deployed_at)}
                {uploaded ? ' (este sitio)' : ''} ·{' '}
                <a className="cyan" href={deployed.deploy_url ?? '#'} target="_blank" rel="noopener noreferrer">
                  abrir sitio
                </a>
              </small>
            ) : (
              <small className="muted">Todavía no hay despliegues</small>
            )}
          </section>
          <section className="card publish-card">
            <div className="row">
              <Icon name="terminal" size={15} />
              <p className="eyebrow">REGISTRO DE BUILD</p>
            </div>
            <pre className="terminal">{work === 'build' ? '$ astro build\n▸ generando…' : log ? `$ astro build\n${log}` : '$ astro build\n▸ todavía no se ha generado'}</pre>
          </section>
        </div>
      </div>
    </>
  )
}
