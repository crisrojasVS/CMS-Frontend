import { posts } from '../lib/site';

// Indice de busqueda: permite encontrar guias por codigo de error, titulo, etiqueta o contenido.
export const GET = () =>
  new Response(
    JSON.stringify(
      posts.map((p) => ({
        slug: p.slug,
        text: [p.title, p.summary, p.tags.map((t) => t.name).join(' '), p.content_md].join(' ').toLowerCase(),
      })),
    ),
    { headers: { 'Content-Type': 'application/json' } },
  );
