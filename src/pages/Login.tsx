import { useState, type FormEvent } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { API_HOST } from '../api'
import { useAuth } from '../auth'
import { ApiDot, asset, Dot, ErrorNote, Icon, Logo } from '../components/ui'
import { useApiStatus } from '../hooks'

const PIPELINE = ['Interfaz', 'CMS', 'Builder', 'Astro', 'Vercel']

export function Login({ mode = 'login' }: { mode?: 'login' | 'register' }) {
  const { login, register } = useAuth()
  const creating = mode === 'register'
  const { search } = useLocation()
  const [name, setName] = useState('')
  const online = useApiStatus()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [visible, setVisible] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await (creating ? register(name, email, password) : login(email, password))
    } catch (reason) {
      setError((reason as Error).message)
      setBusy(false)
    }
  }

  return (
    <div className="login">
      <div className="login-background" aria-hidden>
        <img className="glow glow-a" src={asset('glow-login-1')} alt="" />
        <img className="glow glow-b" src={asset('glow-login-2')} alt="" />
        <img className="glow glow-c" src={asset('glow-login-3')} alt="" />
      </div>
      <section className="login-hero">
        <Logo large />
        <div className="grow" />
        <h1>
          Errores de Windows 11,
          <span>resueltos y publicados.</span>
        </h1>
        <p className="lead">
          Panel de administración del CMS: crea borradores, publica soluciones, genera el sitio con Astro y revisa las métricas, todo desde un
          solo lugar.
        </p>
        <ul className="features">
          {['CRUD de publicaciones', 'Borradores privados', 'Build con Astro'].map((text) => (
            <li key={text}>
              <Icon name="check" size={14} />
              {text}
            </li>
          ))}
        </ul>
        <div className="grow" />
        <div className="pipeline-block">
          <p className="eyebrow">FLUJO DEL SISTEMA</p>
          <div className="pipeline">
            {PIPELINE.map((step) => (
              <div key={step} className={step === 'CMS' ? 'pipeline-chip active' : 'pipeline-chip'}>
                {step === 'CMS' ? <Dot name="dot-cyan-login" /> : <Dot name="dot-gray" bleed={0} />}
                {step}
              </div>
            ))}
          </div>
        </div>
      </section>

      <form className="login-card" onSubmit={submit}>
        <div className="key-badge">
          <Icon name="key-large" size={26} />
        </div>
        <div className="login-titles">
          <h2>{creating ? 'Crear cuenta' : 'Iniciar sesión'}</h2>
          <p>{creating ? 'Regístrate para publicar tus problemas y soluciones y comentar las guías.' : 'Ingresa con tu correo y contraseña para publicar, comentar o administrar el blog.'}</p>
        </div>
        {creating && (
          <div className="field">
            <label htmlFor="name">NOMBRE</label>
            <div className="login-input">
              <input id="name" required minLength={2} maxLength={80} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Tu nombre" />
            </div>
          </div>
        )}
        <div className="field">
          <label htmlFor="email">CORREO</label>
          <div className="login-input">
            <input id="email" type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="tu@correo.com" />
          </div>
        </div>
        <div className="field">
          <label htmlFor="password">CONTRASEÑA</label>
          <div className="login-input">
            <Icon name="key" size={18} />
            <input id="password" type={visible ? 'text' : 'password'} required autoComplete={creating ? 'new-password' : 'current-password'} minLength={creating ? 8 : undefined} value={password} onChange={(e) => setPassword(e.target.value)} />
            <button type="button" className="bare" onClick={() => setVisible(!visible)} aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}>
              <Icon name="eye-login" size={18} />
            </button>
          </div>
          <p className="hint">
            <Icon name="shield-login" size={13} />
            {creating ? 'Mínimo 8 caracteres' : 'La sesión se cierra sola al vencer'}
          </p>
        </div>
        <ErrorNote message={error} />
        <button className="button button-primary login-button" disabled={busy}>
          {busy ? 'Un momento…' : creating ? 'Crear cuenta' : 'Entrar'}
          <Icon name="arrow-right-dark" size={18} />
        </button>
        <div className="login-links">
          <Link to={`${creating ? '/entrar' : '/registro'}${search}`}>{creating ? '¿Ya tienes cuenta? Inicia sesión' : '¿No tienes cuenta? Regístrate'}</Link>
          <Link to="/blog">Ver las guías</Link>
        </div>
        <hr />
        <div className="login-api">
          <ApiDot online={online} />
          <span>{online === false ? 'API sin conexión' : online ? 'API conectada' : 'Conectando…'}</span>
          <code>{API_HOST}</code>
        </div>
      </form>
    </div>
  )
}
