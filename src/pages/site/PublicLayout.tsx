import { Link, NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../../auth'
import { Icon, Logo } from '../../components/ui'
import { useApi } from '../../hooks'
import type { Landing } from '../../types'
import { initials } from '../../format'

/** Estructura de las vistas públicas y del usuario normal. */
export function PublicLayout() {
  const { user, logout } = useAuth()
  const landing = useApi<Landing>('/landing')
  const linkClass = ({ isActive }: { isActive: boolean }) => (isActive ? 'public-link active' : 'public-link')

  return (
    <div className="public">
      <div className="backdrop" aria-hidden />
      <header className="public-header">
        <Link to="/blog">
          <Logo />
        </Link>
        <nav className="public-nav">
          <NavLink to="/blog" className={linkClass}>
            Guías
          </NavLink>
          {user && (
            <NavLink to="/mis-publicaciones" className={linkClass}>
              Mis publicaciones
            </NavLink>
          )}
          {user?.role === 'admin' && (
            <NavLink to="/" end className={linkClass}>
              Panel admin
            </NavLink>
          )}
        </nav>
        <span className="spacer" />
        {user ? (
          <div className="row">
            <Link to="/escribir" className="button button-primary">
              <Icon name="plus" />
              Publicar
            </Link>
            <div className="avatar" title={user.name}>
              {initials(user.name)}
            </div>
            <button className="button button-secondary" onClick={logout}>
              Salir
            </button>
          </div>
        ) : (
          <div className="row">
            <Link to="/entrar" className="button button-secondary">
              Iniciar sesión
            </Link>
            <Link to="/registro" className="button button-primary">
              Crear cuenta
            </Link>
          </div>
        )}
      </header>
      <main className="public-main">
        <Outlet />
      </main>
      <footer className="public-footer">{landing.data?.footer_text}</footer>
    </div>
  )
}
