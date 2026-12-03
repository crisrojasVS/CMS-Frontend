import { createContext, useContext, type ReactNode } from 'react'
import { Link, NavLink, Outlet } from 'react-router-dom'
import { API_HOST } from '../api'
import { useAuth } from '../auth'
import { initials } from '../format'
import { useApi, useApiStatus } from '../hooks'
import type { Stats } from '../types'
import { ApiDot, Dot, Icon, Logo, MaskIcon } from './ui'

const StatsContext = createContext<{ stats: Stats | null; reload: () => void }>({ stats: null, reload: () => {} })
export const useStats = () => useContext(StatsContext)

const MAIN = [
  { to: '/', label: 'Dashboard', icon: 'dashboard', active: 'dashboard-active' },
  { to: '/publicaciones', label: 'Publicaciones', icon: 'file-text', active: 'file-text-cyan' },
  { to: '/editor', label: 'Editor', icon: 'pen', active: 'pen-active' },
  { to: '/publicar', label: 'Generar y subir', icon: 'rocket', active: 'rocket-active' },
]
// Pantallas que no están en Figma, con el mismo estilo.
const MANAGE = [
  { to: '/pendientes', label: 'Pendientes', icon: 'clock' },
  { to: '/comentarios', label: 'Comentarios', icon: 'list' },
  { to: '/usuarios', label: 'Usuarios', icon: 'users-violet' },
  { to: '/landing', label: 'Landing', icon: 'globe-card' },
]

export function Layout() {
  const { user, logout } = useAuth()
  const online = useApiStatus()
  const { data: stats, reload } = useApi<Stats>('/admin/stats')

  return (
    <StatsContext.Provider value={{ stats, reload }}>
      <div className="backdrop" aria-hidden />
      <div className="shell">
        <aside className="sidebar">
          <Link to="/">
            <Logo subtitle="CMS · ADMIN" />
          </Link>
          <nav className="menu">
            <p className="eyebrow">MENÚ</p>
            {MAIN.map((item) => (
              <NavLink key={item.to} to={item.to} end={item.to === '/'} className="nav-item">
                {({ isActive }) => (
                  <>
                    <Icon name={isActive ? item.active : item.icon} size={20} />
                    <span className="nav-label">{item.label}</span>
                    {isActive && <Dot name="dot-nav" size={6} bleed={133.33} />}
                  </>
                )}
              </NavLink>
            ))}
            <p className="eyebrow menu-group">GESTIÓN</p>
            {MANAGE.map((item) => (
              <NavLink key={item.to} to={item.to} className="nav-item">
                {({ isActive }) => (
                  <>
                    <MaskIcon name={item.icon} size={20} />
                    <span className="nav-label">{item.label}</span>
                    {item.to === '/pendientes' && !!stats?.pending && <b className="nav-count">{stats.pending}</b>}
                    {isActive && <Dot name="dot-nav" size={6} bleed={133.33} />}
                  </>
                )}
              </NavLink>
            ))}
          </nav>
          <div className="api-card">
            <div className="row">
              <ApiDot online={online} />
              <strong>{online === false ? 'API sin conexión' : online ? 'API conectada' : 'Conectando…'}</strong>
            </div>
            <code>{API_HOST}</code>
            <div className="row muted">
              <Icon name="shield" size={14} />
              <span>Sesión segura activa</span>
            </div>
          </div>
          <div className="user-card">
            <div className="avatar">{initials(user?.name ?? '?')}</div>
            <div className="user-text">
              <strong>{user?.name}</strong>
              <small>Administrador</small>
            </div>
            <button className="link-button" onClick={logout}>
              Salir
            </button>
          </div>
        </aside>
        <main className="main">
          <Outlet />
        </main>
      </div>
    </StatsContext.Provider>
  )
}

export function Topbar({ title, subtitle, eyebrow, children }: { title: string; subtitle?: string; eyebrow?: string; children?: ReactNode }) {
  return (
    <header className="topbar">
      <div className="titles">
        {eyebrow && <p className="breadcrumb">{eyebrow}</p>}
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      <div className="topbar-actions">{children}</div>
    </header>
  )
}

export function Bell() {
  const { stats } = useStats()
  const label = stats?.pending ? `${stats.pending} publicaciones pendientes` : 'Sin pendientes'
  return (
    <Link to="/pendientes" className="icon-button" aria-label={label} title={label}>
      <Icon name="bell" size={18} />
      {!!stats?.pending && <span className="bell-dot" />}
    </Link>
  )
}

export function NewPostButton() {
  return (
    <Link to="/editor" className="button button-primary">
      <Icon name="plus" />
      Nueva publicación
    </Link>
  )
}
