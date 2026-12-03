import { createContext, useCallback, useContext, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import type { Status } from '../types'

const files = import.meta.glob('../assets/figma/*.svg', { eager: true, query: '?url', import: 'default' }) as Record<string, string>

export const asset = (name: string) => files[`../assets/figma/${name}.svg`]

/** Icono exportado de Figma, con sus colores originales. */
export function Icon({ name, size = 16 }: { name: string; size?: number }) {
  return <img className="icon" src={asset(name)} width={size} height={size} alt="" />
}

/** El mismo icono pintado con el color del texto (para pantallas que no están en Figma). */
export function MaskIcon({ name, size = 16 }: { name: string; size?: number }) {
  const style = { width: size, height: size, '--mask': `url("${asset(name)}")` } as CSSProperties
  return <span className="mask-icon" style={style} aria-hidden />
}

/** Punto con resplandor: el SVG sobresale de la caja igual que en Figma. */
export function Dot({ name = 'dot-green', size = 8, bleed = 100 }: { name?: string; size?: number; bleed?: number }) {
  const spread = `${100 + bleed * 2}%`
  return (
    <span className="dot" style={{ width: size, height: size }}>
      <img src={asset(name)} alt="" style={{ top: `-${bleed}%`, left: `-${bleed}%`, width: spread, height: spread }} />
    </span>
  )
}

export function ApiDot({ online }: { online: boolean | null }) {
  return online === false ? <span className="offline-dot" /> : <Dot />
}

export function Logo({ large = false, subtitle }: { large?: boolean; subtitle?: string }) {
  return (
    <div className={large ? 'logo logo-large' : 'logo'}>
      <div className="logo-mark">
        <Icon name={large ? 'zap-login' : 'zap'} size={large ? 24 : 22} />
      </div>
      <div className="logo-text">
        <strong>SolusBlog</strong>
        {subtitle && <small>{subtitle}</small>}
      </div>
      {large && <span className="version-pill">v0.2.0</span>}
    </div>
  )
}

const STATUS_LABEL: Record<Status, string> = { published: 'Publicada', draft: 'Borrador', pending: 'Pendiente' }

export function StatusBadge({ status }: { status: Status }) {
  return (
    <span className={`badge badge-${status}`}>
      {status === 'pending' ? <span className="badge-dot" /> : <Dot name={`dot-${status}`} size={7} bleed={0} />}
      {STATUS_LABEL[status]}
    </span>
  )
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (value: boolean) => void; label: string }) {
  return (
    <label className="toggle">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span aria-hidden />
      {label}
    </label>
  )
}

export function ErrorNote({ message }: { message: string | null }) {
  return message ? (
    <p className="error-note" role="alert">
      {message}
    </p>
  ) : null
}

// ---------- Avisos ----------
interface ToastData {
  title: string
  detail?: string
  error?: boolean
}
const ToastContext = createContext<(toast: ToastData) => void>(() => {})
export const useToast = () => useContext(ToastContext)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<ToastData | null>(null)
  const timer = useRef<number>(undefined)
  const show = useCallback((data: ToastData) => {
    window.clearTimeout(timer.current)
    setToast(data)
    timer.current = window.setTimeout(() => setToast(null), 4000)
  }, [])
  return (
    <ToastContext.Provider value={show}>
      {children}
      <div aria-live="polite">
        {toast && (
          <div className={toast.error ? 'toast toast-error' : 'toast'}>
            <span className="toast-icon">{toast.error ? '!' : <Icon name="check-toast" size={15} />}</span>
            <span>
              <strong>{toast.title}</strong>
              {toast.detail && <small>{toast.detail}</small>}
            </span>
          </div>
        )}
      </div>
    </ToastContext.Provider>
  )
}

// ---------- Confirmación de eliminación ----------
export function ConfirmDelete(props: {
  title: string
  description: string
  itemName: string
  endpoint: string
  onCancel: () => void
  onConfirm: () => Promise<void>
}) {
  const [busy, setBusy] = useState(false)
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current
    if (dialog && !dialog.open) dialog.showModal()
  }, [])
  const confirm = async () => {
    setBusy(true)
    await props.onConfirm().finally(() => setBusy(false))
  }
  return (
    <dialog
      ref={ref}
      className="modal"
      onCancel={(e) => {
        e.preventDefault()
        props.onCancel()
      }}
    >
      <div className="modal-head">
        <div className="modal-alert">
          <Icon name="alert" size={26} />
        </div>
        <button className="icon-button small" onClick={props.onCancel} aria-label="Cerrar">
          <Icon name="x" size={16} />
        </button>
      </div>
      <div className="modal-texts">
        <h2>{props.title}</h2>
        <p>{props.description}</p>
      </div>
      <div className="modal-item">
        <strong>{props.itemName}</strong>
        <code>DELETE {props.endpoint}</code>
      </div>
      <div className="modal-buttons">
        <button className="button button-secondary" onClick={props.onCancel} autoFocus>
          Cancelar
        </button>
        <button className="button button-delete" onClick={confirm} disabled={busy}>
          <Icon name="trash-white" size={16} />
          {busy ? 'Eliminando…' : 'Sí, eliminar'}
        </button>
      </div>
    </dialog>
  )
}

export function Pagination(props: { page: number; pageSize: number; total: number; noun: string; onChange: (page: number) => void }) {
  const { page, pageSize, total, noun, onChange } = props
  const pages = Math.max(1, Math.ceil(total / pageSize))
  const first = Math.max(1, Math.min(page - 2, pages - 3))
  const numbers = Array.from({ length: Math.min(4, pages) }, (_, i) => first + i)
  return (
    <div className="pagination">
      <span>
        Mostrando {total === 0 ? 0 : (page - 1) * pageSize + 1}–{Math.min(page * pageSize, total)} de {total} {noun}
      </span>
      <div>
        <button className="page-button" disabled={page <= 1} onClick={() => onChange(page - 1)} aria-label="Página anterior">
          <Icon name="chevron-left" />
        </button>
        {numbers.map((n) => (
          <button key={n} className={n === page ? 'page-button active' : 'page-button'} onClick={() => onChange(n)}>
            {n}
          </button>
        ))}
        <button className="page-button" disabled={page >= pages} onClick={() => onChange(page + 1)} aria-label="Página siguiente">
          <Icon name="chevron-right" />
        </button>
      </div>
    </div>
  )
}
