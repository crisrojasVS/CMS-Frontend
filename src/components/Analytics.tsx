import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { useApi } from '../hooks'
import type { DayMetrics, Metrics } from '../types'
import { ErrorNote, Icon } from './ui'

const DAYS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb']
const LONG_DAYS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']
// Las fechas llegan como día UTC ("2026-01-31").
const weekday = (date: string) => new Date(`${date}T00:00:00Z`).getUTCDay()
const number = (value: number) => value.toLocaleString('es-MX')
const duration = (seconds: number) => (seconds < 60 ? `${seconds} s` : `${Math.floor(seconds / 60)} min ${seconds % 60} s`)

const HEIGHT = 180
const TOP = 12
const BOTTOM = 8
const LEFT = 40
const RIGHT = 8

/** Curva suave que nunca pasa por debajo ni por encima de los datos (cúbica monótona). */
function smoothPath(points: [number, number][]) {
  const slopes = points.slice(1).map(([x, y], i) => (y - points[i][1]) / (x - points[i][0]))
  const tangents = points.map((_, i) => {
    const before = slopes[i - 1] ?? slopes[i]
    const after = slopes[i] ?? slopes[i - 1]
    return before * after <= 0 ? 0 : (2 * before * after) / (before + after)
  })
  return points.slice(1).reduce((path, [x, y], i) => {
    const [x0, y0] = points[i]
    const step = (x - x0) / 3
    return `${path} C ${x0 + step} ${y0 + tangents[i] * step}, ${x - step} ${y - tangents[i + 1] * step}, ${x} ${y}`
  }, `M ${points[0][0]} ${points[0][1]}`)
}

function Chart({ days }: { days: DayMetrics[] }) {
  const box = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(600)
  const [active, setActive] = useState<number | null>(null)

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(entry.contentRect.width, 240)))
    observer.observe(box.current!)
    return () => observer.disconnect()
  }, [])

  const highest = Math.max(...days.map((d) => d.visitas))
  const max = Math.max(4, Math.ceil(highest / 4) * 4)
  const x = (i: number) => LEFT + (i * (width - LEFT - RIGHT)) / Math.max(days.length - 1, 1)
  const y = (value: number) => TOP + (1 - value / max) * (HEIGHT - TOP - BOTTOM)
  const visits = smoothPath(days.map((d, i) => [x(i), y(d.visitas)]))
  const visitors = smoothPath(days.map((d, i) => [x(i), y(d.visitantes)]))

  const move = (event: PointerEvent) => {
    const position = event.clientX - box.current!.getBoundingClientRect().left
    const index = Math.round(((position - LEFT) / (width - LEFT - RIGHT)) * (days.length - 1))
    setActive(Math.min(Math.max(index, 0), days.length - 1))
  }
  const key = (event: KeyboardEvent) => {
    const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0
    if (!step) return
    event.preventDefault()
    setActive((current) => Math.min(Math.max((current ?? days.length - 1) + step, 0), days.length - 1))
  }
  const day = active === null ? null : days[active]

  return (
    <div className="chart">
      <div className="chart-legend">
        <span className="series-visits">Visitas</span>
        <span className="series-visitors">Visitantes únicos</span>
      </div>
      <div
        ref={box}
        className="chart-plot"
        tabIndex={0}
        role="group"
        aria-label="Visitas por día. Usa las flechas para recorrer los días."
        onPointerMove={move}
        onPointerLeave={() => setActive(null)}
        onFocus={() => setActive(days.length - 1)}
        onBlur={() => setActive(null)}
        onKeyDown={key}
      >
        <svg width={width} height={HEIGHT} aria-hidden>
          <defs>
            <linearGradient id="visits-area" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="var(--cyan)" stopOpacity="0.28" />
              <stop offset="1" stopColor="var(--cyan)" stopOpacity="0" />
            </linearGradient>
          </defs>
          {[0, 0.25, 0.5, 0.75, 1].map((part) => (
            <g key={part}>
              <line className="grid-line" x1={LEFT} x2={width - RIGHT} y1={y(max * part)} y2={y(max * part)} />
              {part % 0.5 === 0 && (
                <text className="axis-text" x={LEFT - 8} y={y(max * part) + 4} textAnchor="end">
                  {number(max * part)}
                </text>
              )}
            </g>
          ))}
          <path d={`${visits} L ${x(days.length - 1)} ${y(0)} L ${x(0)} ${y(0)} Z`} fill="url(#visits-area)" />
          <path className="line line-visitors" d={visitors} />
          <path className="line line-visits" d={visits} />
          {day && (
            <g>
              <line className="crosshair" x1={x(active!)} x2={x(active!)} y1={TOP} y2={y(0)} />
              <circle className="point point-visitors" cx={x(active!)} cy={y(day.visitantes)} r="5" />
              <circle className="point point-visits" cx={x(active!)} cy={y(day.visitas)} r="5" />
            </g>
          )}
        </svg>
        {day && (
          <div className="chart-tooltip" style={{ left: Math.min(Math.max(x(active!), 90), width - 90) }}>
            <strong>{number(day.visitas)} visitas</strong>
            <span>{number(day.visitantes)} visitantes únicos</span>
            <small>
              {LONG_DAYS[weekday(day.fecha)]} · {day.fecha.slice(8)}/{day.fecha.slice(5, 7)}
            </small>
          </div>
        )}
        {highest === 0 && <p className="chart-note">Aún no hay visitas en estos días.</p>}
      </div>
      <div className="chart-labels" style={{ paddingLeft: LEFT - 12 }}>
        {days.map((d) => (
          <span key={d.fecha}>{DAYS[weekday(d.fecha)]}</span>
        ))}
      </div>
      <table className="sr-only">
        <caption>Visitas por día</caption>
        <thead>
          <tr>
            <th>Fecha</th>
            <th>Visitas</th>
            <th>Visitantes únicos</th>
          </tr>
        </thead>
        <tbody>
          {days.map((d) => (
            <tr key={d.fecha}>
              <td>{d.fecha}</td>
              <td>{d.visitas}</td>
              <td>{d.visitantes}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function Kpi({ icon, tone, label, value, change }: { icon: string; tone: string; label: string; value: string; change?: number | null }) {
  return (
    <div className={`kpi stat-${tone}`}>
      <div className="tile large">
        <Icon name={icon} size={22} />
      </div>
      <div>
        <small>{label}</small>
        <strong>{value}</strong>
        {change != null && (
          <span className={change < 0 ? 'delta down' : 'delta'} title="Frente a los 7 días anteriores">
            {change < 0 ? '↘' : '↗'} {Math.abs(change)}%
          </span>
        )}
      </div>
    </div>
  )
}

export function useMetrics() {
  return useApi<Metrics>('/admin/metrics?days=7')
}

export function Analytics({ metrics, error }: { metrics: Metrics | null; error: string | null }) {
  const data = metrics?.online ? metrics : null
  return (
    <section className="card analytics">
      <div className="card-header">
        <div>
          <h2>Analíticas del blog</h2>
          <p>
            Últimos 7 días{data && ` · ${number(data.total_visitas)} visitas en total`}
          </p>
        </div>
        <span className="code-tag">GraphQL · metricas(blogId: 1)</span>
      </div>
      <ErrorNote message={error} />
      <div className="kpis">
        <Kpi icon="activity" tone="cyan" label="Visitas" value={data ? number(data.visitas) : '—'} change={data?.variacion_visitas} />
        <Kpi icon="users-violet" tone="violet" label="Visitantes únicos" value={data ? number(data.visitantes_unicos) : '—'} change={data?.variacion_visitantes} />
        <Kpi icon="clock" tone="cyan" label="Tiempo promedio por vista" value={data ? duration(data.tiempo_promedio) : '—'} />
      </div>
      {data ? (
        <Chart days={data.por_dia} />
      ) : (
        <div className="chart-empty">
          <p>{metrics ? 'La API de Métricas no responde.' : 'Cargando métricas…'}</p>
        </div>
      )}
    </section>
  )
}

export function TopPosts({ metrics }: { metrics: Metrics | null }) {
  const pages = metrics?.online ? metrics.mas_vistas : []
  return (
    <section className="card table recent">
      <div className="card-header">
        <div>
          <h2>Guías más vistas</h2>
          <p>Últimos 7 días</p>
        </div>
      </div>
      <div className="table-row table-head">
        <span className="cell-main">PUBLICACIÓN</span>
        <span className="cell w110">VISITAS</span>
        <span className="cell w110">USUARIOS</span>
        <span className="cell w130">TIEMPO PROM.</span>
      </div>
      {pages.map((page) => (
        <div className="table-row" key={page.slug}>
          <span className="cell-main">
            <span className="post-title">
              <strong>{page.titulo}</strong>
              <code>/{page.slug}</code>
            </span>
          </span>
          <span className="cell w110">{number(page.visitas)}</span>
          <span className="cell w110">{number(page.visitantes)}</span>
          <span className="cell w130">{duration(page.tiempo_promedio)}</span>
        </div>
      ))}
      {pages.length === 0 && <p className="empty">Todavía no hay visitas a las guías.</p>}
    </section>
  )
}
