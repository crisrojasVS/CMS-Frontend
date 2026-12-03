import '@fontsource/inter/400.css'
import '@fontsource/inter/500.css'
import '@fontsource/inter/600.css'
import '@fontsource/inter/700.css'
import '@fontsource/jetbrains-mono/400.css'
import '@fontsource/jetbrains-mono/500.css'
import '@fontsource/space-grotesk/700.css'
import { StrictMode, useMemo } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, Navigate, RouterProvider, useLocation, type RouteObject } from 'react-router-dom'
import { AuthProvider, useAuth } from './auth'
import { Layout } from './components/Layout'
import { ToastProvider } from './components/ui'
import { Comments } from './pages/Comments'
import { Dashboard } from './pages/Dashboard'
import { Editor } from './pages/Editor'
import { LandingEditor } from './pages/LandingEditor'
import { Login } from './pages/Login'
import { Pending } from './pages/Pending'
import { Posts } from './pages/Posts'
import { Publish } from './pages/Publish'
import { Home } from './pages/site/Home'
import { MyPosts } from './pages/site/MyPosts'
import { PostPage } from './pages/site/PostPage'
import { PublicLayout } from './pages/site/PublicLayout'
import { Write } from './pages/site/Write'
import { Users } from './pages/Users'
import type { Role } from './types'
import './styles.css'
import './pages.css'
import './site.css'

const publicRoutes: RouteObject[] = [
  { path: '/blog', element: <Home /> },
  { path: '/guia/:slug', element: <PostPage /> },
]
const sessionRoutes: RouteObject[] = [
  { path: '/mis-publicaciones', element: <MyPosts /> },
  { path: '/escribir/:id?', element: <Write /> },
]
const adminRoutes: RouteObject[] = [
  { path: '/', element: <Dashboard /> },
  { path: '/publicaciones', element: <Posts /> },
  { path: '/editor/:id?', element: <Editor /> },
  { path: '/publicar', element: <Publish /> },
  { path: '/pendientes', element: <Pending /> },
  { path: '/comentarios', element: <Comments /> },
  { path: '/usuarios', element: <Users /> },
  { path: '/landing', element: <LandingEditor /> },
]

/** Después de iniciar sesión vuelve a la página de donde se vino (solo rutas internas). */
function AfterLogin() {
  const back = new URLSearchParams(useLocation().search).get('volver')
  return <Navigate to={back && /^\/(?![\/\\])/.test(back) ? back : '/'} replace />
}

/** Un visitante que entra a una ruta privada va al inicio de sesión. */
function NeedLogin() {
  const { pathname } = useLocation()
  return <Navigate to={pathname === '/' ? '/blog' : `/entrar?volver=${encodeURIComponent(pathname)}`} replace />
}

function routesFor(role: Role | undefined): RouteObject[] {
  if (!role) {
    return [
      { element: <PublicLayout />, children: publicRoutes },
      { path: '/entrar', element: <Login key="login" /> },
      { path: '/registro', element: <Login key="register" mode="register" /> },
      { path: '*', element: <NeedLogin /> },
    ]
  }
  const signedIn: RouteObject[] = [
    { path: '/entrar', element: <AfterLogin /> },
    { path: '/registro', element: <AfterLogin /> },
  ]
  const common: RouteObject = { element: <PublicLayout />, children: [...publicRoutes, ...sessionRoutes] }
  if (role === 'admin') {
    return [{ element: <Layout />, children: adminRoutes }, common, ...signedIn, { path: '*', element: <Navigate to="/" replace /> }]
  }
  return [common, ...signedIn, { path: '*', element: <Navigate to="/blog" replace /> }]
}

function App() {
  const { user, loading } = useAuth()
  const role = user?.role
  // El enrutador se vuelve a crear cuando cambia la sesión.
  const router = useMemo(() => (loading ? null : createBrowserRouter(routesFor(role))), [role, loading])
  if (!router) return <p className="center-screen">Cargando…</p>
  return <RouterProvider key={role ?? 'guest'} router={router} />
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AuthProvider>
      <ToastProvider>
        <App />
      </ToastProvider>
    </AuthProvider>
  </StrictMode>,
)
