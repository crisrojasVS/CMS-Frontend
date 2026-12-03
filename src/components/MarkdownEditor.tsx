import { useEffect, useRef, useState, type RefObject } from 'react'
import { Markdown } from './Markdown'
import { Icon } from './ui'

const TOOLS = [
  { label: 'Negrita', kind: 'bold', text: 'B', before: '**', after: '**' },
  { label: 'Cursiva', kind: 'italic', text: 'I', before: '_', after: '_' },
  { label: 'Código', kind: 'code', text: '</>', before: '`', after: '`' },
  { label: 'Enlace', kind: 'link', icon: 'link', before: '[', after: '](https://)' },
  { label: 'Lista', kind: 'list', icon: 'list', before: '\n- ', after: '' },
  { label: 'Imagen', kind: 'image', icon: 'image', before: '![', after: '](https://)' },
]

type View = 'split' | 'write' | 'preview'
const VIEWS: [View, string][] = [
  ['split', 'Dividido'],
  ['write', 'Markdown'],
  ['preview', 'Vista previa'],
]
function MarkdownSource({ textarea, value, onChange }: { textarea: RefObject<HTMLTextAreaElement | null>; value: string; onChange: (value: string) => void }) {
  const copy = useRef<HTMLPreElement>(null)
  const follow = () => {
    if (copy.current && textarea.current) copy.current.scrollTop = textarea.current.scrollTop
  }
  useEffect(follow, [value])
  return (
    <div className="markdown-source">
      <pre ref={copy} aria-hidden="true">
        {value.split('\n').map((line, i) => (/^#{1,6} /.test(line) ? <span key={i}>{line + '\n'}</span> : line + '\n'))}
      </pre>
      <textarea ref={textarea} className="markdown-input" aria-label="Contenido en Markdown" maxLength={100000} value={value} placeholder={'## Síntomas\n\n## Solución'} onChange={(e) => onChange(e.target.value)} onScroll={follow} />
    </div>
  )
}

export function MarkdownEditor({ value, onChange, initialView = 'split' }: { value: string; onChange: (value: string) => void; initialView?: View }) {
  const [view, setView] = useState<View>(initialView)
  const textarea = useRef<HTMLTextAreaElement>(null)

  const insert = (before: string, after: string) => {
    const area = textarea.current
    if (!area) return
    const { selectionStart: start, selectionEnd: end } = area
    const selected = value.slice(start, end)
    onChange(value.slice(0, start) + before + selected + after + value.slice(end))
    requestAnimationFrame(() => {
      area.focus()
      area.setSelectionRange(start + before.length, start + before.length + selected.length)
    })
  }

  return (
    <div className="card content-card">
      <div className="toolbar">
        {TOOLS.map((tool) => (
          <button key={tool.kind} type="button" className={`tool tool-${tool.kind}`} title={tool.label} aria-label={tool.label} disabled={view === 'preview'} onClick={() => insert(tool.before, tool.after)}>
            {tool.icon ? <Icon name={tool.icon} /> : tool.text}
          </button>
        ))}
        <span className="spacer" />
        <div className="tabs small">
          {VIEWS.map(([key, label]) => (
            <button key={key} type="button" className={view === key ? 'tab active' : 'tab'} onClick={() => setView(key)}>
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className="panes">
        {view !== 'preview' && <MarkdownSource textarea={textarea} value={value} onChange={onChange} />}
        {view !== 'write' && <Markdown text={value} />}
      </div>
    </div>
  )
}
