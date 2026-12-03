import { useState } from 'react'
import { api } from '../api'
import { Topbar } from '../components/Layout'
import { ErrorNote, Pagination, useToast } from '../components/ui'
import { initials, shortDate } from '../format'
import { useApi } from '../hooks'
import type { Page, User } from '../types'

export function Users() {
  const [page, setPage] = useState(1)
  const users = useApi<Page<User>>(`/admin/users?page=${page}&page_size=8`)
  const toast = useToast()

  const toggle = async (user: User) => {
    try {
      await api(`/admin/users/${user.id}`, { method: 'PATCH', body: { is_active: !user.is_active } })
      toast({ title: user.is_active ? 'Usuario bloqueado' : 'Usuario reactivado' })
      users.reload()
    } catch (error) {
      toast({ title: 'No se pudo cambiar', detail: (error as Error).message, error: true })
    }
  }

  return (
    <>
      <Topbar title="Usuarios" subtitle="Cuentas registradas en el blog" />
      <div className="body">
        <ErrorNote message={users.error} />
        <section className="card table">
          <div className="table-row table-head">
            <span className="cell-main">USUARIO</span>
            <span className="cell w130">ROL</span>
            <span className="cell w100">REGISTRO</span>
            <span className="cell w124">ESTADO</span>
            <span className="cell w124">ACCIÓN</span>
          </div>
          {users.data?.items.map((user) => (
            <div className="table-row" key={user.id}>
              <span className="cell-main">
                <span className="avatar">{initials(user.name)}</span>
                <span className="post-title">
                  <strong>{user.name}</strong>
                  <code>{user.email}</code>
                </span>
              </span>
              <span className="cell w130">
                <span className="category">{user.role === 'admin' ? 'Administrador' : 'Usuario'}</span>
              </span>
              <span className="cell w100 date">{shortDate(user.created_at)}</span>
              <span className="cell w124">
                <span className={user.is_active ? 'badge badge-published' : 'badge badge-blocked'}>
                  <span className="badge-dot" />
                  {user.is_active ? 'Activo' : 'Bloqueado'}
                </span>
              </span>
              <span className="cell w124">
                {user.role !== 'admin' && (
                  <button className="button button-secondary compact" onClick={() => toggle(user)}>
                    {user.is_active ? 'Bloquear' : 'Reactivar'}
                  </button>
                )}
              </span>
            </div>
          ))}
          <Pagination page={page} pageSize={8} total={users.data?.total ?? 0} noun="usuarios" onChange={setPage} />
        </section>
      </div>
    </>
  )
}
