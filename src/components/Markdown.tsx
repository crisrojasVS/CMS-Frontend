import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

/** react-markdown no ejecuta HTML incrustado, así que el contenido de usuarios es seguro. */
export function Markdown({ text }: { text: string }) {
  return (
    <div className="markdown">
      <ReactMarkdown remarkPlugins={[remarkGfm]}>{text || '_Nada que mostrar todavía._'}</ReactMarkdown>
    </div>
  )
}
