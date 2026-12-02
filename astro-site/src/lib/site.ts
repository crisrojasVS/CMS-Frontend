import data from '../data/site.json';
import MarkdownIt from 'markdown-it';

export interface Post {
  id: number;
  title: string;
  slug: string;
  summary: string;
  content_md: string;
  cover_url: string | null;
  category: { name: string; slug: string } | null;
  tags: { name: string; slug: string }[];
  published_at: string | null;
  reading_minutes: number;
}

export const posts: Post[] = data.posts as Post[];
export const categories: { name: string; slug: string; count: number }[] = data.categories as any;
export const generatedAt: string | null = data.generated_at;

const base = import.meta.env.BASE_URL.replace(/\/$/, '');
export const url = (path: string) => `${base}${path}`;

export const fmtDate = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' }) : '';

const slug = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

const md = new MarkdownIt({ html: false, linkify: true });
const esc = md.utils.escapeHtml;

// Bloques de codigo con barra (lenguaje + boton Copiar)
md.renderer.rules.fence = (tokens, idx) => {
  const t = tokens[idx];
  const lang = (t.info || '').trim().split(/\s+/)[0] || 'texto';
  return `<div class="code"><div class="code-bar"><span>${esc(lang)}</span><button type="button" data-copy>Copiar</button></div><pre><code>${esc(t.content)}</code></pre></div>\n`;
};

/** Renderiza Markdown y devuelve ademas el indice de secciones (h2). */
export function renderMarkdown(src: string): { html: string; toc: { id: string; text: string }[] } {
  const env = {};
  const tokens = md.parse(src || '', env);
  const toc: { id: string; text: string }[] = [];
  tokens.forEach((t, i) => {
    if (t.type === 'heading_open' && t.tag === 'h2') {
      const text = tokens[i + 1].content;
      const id = slug(text) || `seccion-${toc.length + 1}`;
      t.attrSet('id', id);
      toc.push({ id, text });
    }
  });
  return { html: md.renderer.render(tokens, md.options, env), toc };
}

/** Primer bloque de codigo del articulo (para la tarjeta destacada). */
export function firstCode(src: string): string | null {
  const m = (src || '').match(/```[^\n]*\n([\s\S]*?)```/);
  return m ? m[1].trim() : null;
}

export const related = (p: Post, n = 3) =>
  posts.filter((x) => x.id !== p.id && p.category && x.category?.slug === p.category.slug).slice(0, n);
