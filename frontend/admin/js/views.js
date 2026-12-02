/* Vistas del panel. Cada una recibe el contenedor y puede devolver una funcion de limpieza. */
const md = window.markdownit({ html: false, linkify: true, breaks: false });

const head = (title, sub, actions = '') =>
  `<div class="head"><div><h1>${esc(title)}</h1><p>${esc(sub)}</p></div><div class="row wrap">${actions}</div></div>`;
const newPostBtn = `<a class="btn btn-primary" href="#/editor">${icon('plus')} Nueva publicación</a>`;
const fail = (root, e) => { root.innerHTML = `<div class="card"><h2>No se pudo cargar</h2><p class="mute">${esc(e.message)}</p></div>`; };

/* ======================= DASHBOARD ======================= */
function chartSvg(series) {
  const W = 640, H = 200, pad = 30;
  const max = Math.max(1, ...series.map((p) => Math.max(p.visits, p.sessions)));
  const x = (i) => pad + (i * (W - pad * 2)) / Math.max(1, series.length - 1);
  const y = (v) => 160 - (v / max) * 120;
  const line = (key) => series.map((p, i) => `${x(i)},${y(p[key])}`).join(' ');
  const top = series.reduce((m, p, i) => (p.visits > series[m].visits ? i : m), 0);
  const labels = series.map((p, i) => {
    const d = new Date(p.date + 'T12:00:00');
    return `<text x="${x(i)}" y="188">${d.toLocaleDateString('es-MX', { weekday: 'short' }).replace('.', '')}</text>`;
  }).join('');
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Visitas diarias; el día más alto tuvo ${series[top].visits} visitas" style="width:100%;height:auto">
    <g stroke="#232c40"><line x1="0" y1="40" x2="${W}" y2="40"/><line x1="0" y1="100" x2="${W}" y2="100"/><line x1="0" y1="160" x2="${W}" y2="160"/></g>
    <polyline points="${line('sessions')}" fill="none" stroke="#3ddbb0" stroke-width="2" stroke-dasharray="5 4" stroke-linejoin="round"/>
    <polyline points="${line('visits')}" fill="none" stroke="#7b92ff" stroke-width="2.5" stroke-linejoin="round"/>
    <circle cx="${x(top)}" cy="${y(series[top].visits)}" r="5" fill="#7b92ff"/>
    <text x="${x(top)}" y="${y(series[top].visits) - 12}" text-anchor="middle" font-size="11" fill="#e7ebf5" font-family="JetBrains Mono, monospace">${series[top].visits}</text>
    <g font-family="JetBrains Mono, monospace" font-size="11" fill="#9aa6bf" text-anchor="middle">${labels}</g></svg>`;
}
const delta = (v) => (v == null ? '' : `<span class="d ${v >= 0 ? 'up' : 'down'}">${v >= 0 ? '▲' : '▼'} ${Math.abs(v)} %</span>`);

async function viewDashboard(root) {
  root.innerHTML = head('Dashboard', 'Resumen de publicaciones y rendimiento del blog', newPostBtn) + '<p class="loading">Cargando…</p>';
  try {
    const [st, an, list, build, deploy] = await Promise.all([
      api('/api/admin/posts/stats'), api('/api/admin/analytics?days=7'),
      api('/api/admin/posts?size=4'), api('/api/admin/build/latest'), api('/api/admin/deploy/latest'),
    ]);
    const buildOk = build && build.status === 'done';
    const pkg = deploy.package;
    const step = (ok, t, s) => `<li class="${ok ? 'done' : ''}"><span class="ic">${ok ? '✓' : '•'}</span><span>${t}<small>${s}</small></span></li>`;
    const last = st.last_published_at ? new Date(st.last_published_at) : null;
    root.innerHTML = head('Dashboard', 'Resumen de publicaciones y rendimiento del blog', newPostBtn) + `
      <div class="grid4">
        <div class="stat"><span class="mute">Total</span><span class="v">${st.total}</span><small>Publicaciones en el CMS</small></div>
        <div class="stat"><span class="mute">Publicadas</span><span class="v up">${st.published}</span><small>Visibles en el sitio</small></div>
        <div class="stat"><span class="mute">Borradores</span><span class="v" style="color:var(--amber)">${st.drafts}</span><small>Solo visibles para el admin</small></div>
        <div class="stat"><span class="mute">Última publicación</span><span class="v">${last ? last.toLocaleDateString('es-MX', { day: 'numeric', month: 'short' }) : '—'}</span><small class="mono">${last ? last.toLocaleString('es-MX') : 'Aún sin publicar'}</small></div>
      </div>
      <div class="cols">
        <section class="card a">
          <div class="row wrap"><div><h2>Analíticas del blog</h2><small class="mute">Últimos 7 días</small></div><span class="spacer"></span><span class="chip">GraphQL · trafico(sitioSlug)</span></div>
          ${an.observable ? `
            <div class="kpis">
              <div class="kpi"><div class="mute" style="font-size:13px">Visitas</div><span class="v">${an.visits.toLocaleString('es-MX')}</span>${delta(an.visits_delta_pct)}</div>
              <div class="kpi"><div class="mute" style="font-size:13px">Visitantes únicos</div><span class="v">${an.unique_visitors.toLocaleString('es-MX')}</span>${delta(an.unique_delta_pct)}</div>
            </div>${chartSvg(an.series)}
            <div class="row mute" style="font-size:13px;gap:20px"><span><b style="color:#7b92ff">—</b> Visitas</span><span><b style="color:#3ddbb0">- -</b> Sesiones</span></div>`
          : `<div class="note">${icon('alert')}<span>Las analíticas no están disponibles: ${esc(an.reason || 'sin datos')}</span></div>`}
        </section>
        <section class="card b">
          <div><h2>Estado del sitio</h2><small class="mono mute">CMS → Builder → Astro → Vercel</small></div>
          <ul class="steps">
            ${step(true, 'Contenido guardado', 'CMS · PostgreSQL')}
            ${step(buildOk, 'Build con Astro', 'POST /api/admin/build')}
            ${step(buildOk, 'Vista previa lista', buildOk ? `/preview/ · ${build.pages} páginas` : 'Aún sin generar')}
            ${step(!!pkg, 'Paquete para Vercel', pkg ? pkg.zip : 'Pendiente de Subir')}
          </ul>
          <a class="btn btn-outline" href="#/build" style="margin-top:auto">${icon('rocket')} Generar y subir</a>
        </section>
      </div>
      <section class="card">
        <div class="row"><h2>Últimas publicaciones</h2><span class="spacer"></span><a href="#/posts" style="color:var(--accent);font-weight:700;font-size:14px">Ver todas →</a></div>
        ${list.items.length ? `<div class="tablewrap" style="border:0"><table><thead><tr><th>Publicación</th><th>Categoría</th><th>Estado</th><th>Actualizada</th></tr></thead><tbody>
          ${list.items.map((p) => `<tr><td><a class="title" href="#/editor/${p.id}">${esc(p.title)}</a><span class="slug">/${esc(p.slug)}</span></td>
            <td>${p.category ? `<span class="cat">${esc(p.category.name)}</span>` : '—'}</td><td>${statusPill(p.status)}</td><td class="mute">${relTime(p.updated_at)}</td></tr>`).join('')}
        </tbody></table></div>` : '<p class="empty">Aún no hay publicaciones. Crea la primera.</p>'}
      </section>`;
  } catch (e) { fail(root, e); }
}

/* ======================= PUBLICACIONES ======================= */
const pstate = { status: '', q: '', category_id: '', tag: '', sort: 'recent', page: 1 };

async function viewPosts(root) {
  root.innerHTML = head('Publicaciones', 'Gestiona las publicaciones y borradores del blog', newPostBtn) + '<p class="loading">Cargando…</p>';
  let cats = [];
  try { cats = await api('/api/categories'); } catch (e) { return fail(root, e); }
  root.innerHTML = head('Publicaciones', 'Gestiona las publicaciones y borradores del blog', newPostBtn) + `
    <div class="toolbar">
      <div class="tabs" id="tabs"></div>
      <div class="spacer" style="min-width:200px;flex:1 1 220px;position:relative">
        <input class="input" id="q" type="search" placeholder="Buscar por título, resumen o contenido…" value="${esc(pstate.q)}" aria-label="Buscar publicaciones">
      </div>
      <select class="input" id="cat" style="width:auto" aria-label="Categoría"><option value="">Categoría: Todas</option>${cats.map((c) => `<option value="${c.id}" ${String(c.id) === String(pstate.category_id) ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select>
      <select class="input" id="sort" style="width:auto" aria-label="Orden">
        ${[['recent', 'Más recientes'], ['oldest', 'Más antiguas'], ['published', 'Por publicación'], ['title', 'Título A–Z']].map(([v, l]) => `<option value="${v}" ${pstate.sort === v ? 'selected' : ''}>${l}</option>`).join('')}</select>
      <span id="tagf"></span>
    </div>
    <div class="tablewrap" id="tbl"></div>`;
  const load = async () => {
    const qs = new URLSearchParams({ page: pstate.page, size: 8, sort: pstate.sort });
    ['status', 'q', 'category_id', 'tag'].forEach((k) => pstate[k] && qs.set(k, pstate[k]));
    try {
      const [data, st] = await Promise.all([api('/api/admin/posts?' + qs), api('/api/admin/posts/stats')]);
      $('#tabs', root).innerHTML = [['', 'Todas', st.total], ['published', 'Publicadas', st.published], ['draft', 'Borradores', st.drafts]]
        .map(([v, l, n]) => `<button data-s="${v}" class="${pstate.status === v ? 'on' : ''}">${l}<span class="n">${n}</span></button>`).join('');
      $('#tagf', root).innerHTML = pstate.tag ? `<button class="chip" id="cleartag" title="Quitar filtro">#${esc(pstate.tag)} ✕</button>` : '';
      renderTable(data);
    } catch (e) { $('#tbl', root).innerHTML = `<p class="empty">${esc(e.message)}</p>`; }
  };
  const renderTable = (d) => {
    const from = d.total ? (d.page - 1) * d.size + 1 : 0, to = Math.min(d.total, d.page * d.size);
    $('#tbl', root).innerHTML = d.items.length ? `<table><thead><tr><th>Publicación</th><th>Categoría</th><th>Etiquetas</th><th>Estado</th><th>Actualizada</th><th>Acciones</th></tr></thead><tbody>
      ${d.items.map((p) => `<tr data-id="${p.id}">
        <td><a class="title" href="#/editor/${p.id}">${esc(p.title)}</a><span class="slug">/${esc(p.slug)}</span></td>
        <td>${p.category ? `<span class="cat">${esc(p.category.name)}</span>` : '<span class="mute">—</span>'}</td>
        <td><div class="row wrap" style="gap:4px">${p.tags.map((t) => `<button class="chip" data-tag="${esc(t.slug)}">#${esc(t.name)}</button>`).join('')}</div></td>
        <td>${statusPill(p.status)}</td><td class="mute">${relTime(p.updated_at)}</td>
        <td><div class="actions">
          ${p.status === 'published' ? `<a class="icon-btn" href="${window.SB_SERVERLESS ? '' : '/preview'}/guias/${esc(p.slug)}/" target="_blank" rel="noopener" aria-label="Ver en la vista previa" title="Ver en la vista previa">${icon('eye')}</a>` : ''}
          <a class="icon-btn" href="#/editor/${p.id}" aria-label="Editar" title="Editar">${icon('edit')}</a>
          <button class="icon-btn danger" data-del="${p.id}" aria-label="Eliminar" title="Eliminar">${icon('trash')}</button></div></td></tr>`).join('')}
      </tbody></table>
      <div class="pager"><span>Mostrando ${from}–${to} de ${d.total} publicaciones</span><div class="pg">
        <button data-p="${d.page - 1}" ${d.page <= 1 ? 'disabled' : ''} aria-label="Anterior">‹</button>
        ${Array.from({ length: d.pages }, (_, i) => i + 1).map((n) => `<button data-p="${n}" class="${n === d.page ? 'on' : ''}">${n}</button>`).join('')}
        <button data-p="${d.page + 1}" ${d.page >= d.pages ? 'disabled' : ''} aria-label="Siguiente">›</button></div></div>`
      : '<p class="empty">No hay publicaciones con estos filtros.</p>';
    $$('[data-p]', root).forEach((b) => (b.onclick = () => { pstate.page = +b.dataset.p; load(); }));
    $$('[data-tag]', root).forEach((b) => (b.onclick = () => { pstate.tag = b.dataset.tag; pstate.page = 1; load(); }));
    $$('[data-del]', root).forEach((b) => (b.onclick = () => {
      const p = d.items.find((x) => x.id === +b.dataset.del);
      removePost(p, load);
    }));
  };
  root.addEventListener('click', (e) => {
    const t = e.target.closest('#tabs button'); if (t) { pstate.status = t.dataset.s; pstate.page = 1; load(); }
    if (e.target.closest('#cleartag')) { pstate.tag = ''; pstate.page = 1; load(); }
  });
  $('#q', root).oninput = debounce((e) => { pstate.q = e.target.value.trim(); pstate.page = 1; load(); });
  $('#cat', root).onchange = (e) => { pstate.category_id = e.target.value; pstate.page = 1; load(); };
  $('#sort', root).onchange = (e) => { pstate.sort = e.target.value; load(); };
  load();
}

async function removePost(p, after) {
  const ok = await confirmDelete({ title: '¿Eliminar esta publicación?', target: p.title, sub: `DELETE /api/admin/posts/${p.id}` });
  if (!ok) return;
  try { await api(`/api/admin/posts/${p.id}`, { method: 'DELETE' }); toast('Publicación eliminada', 'Respuesta 204 · sin contenido'); after(); }
  catch (e) { toast('No se pudo eliminar', e.message, true); }
}

/* ======================= EDITOR ======================= */
async function viewEditor(root, params) {
  const id = params[0] ? +params[0] : null;
  root.innerHTML = '<p class="loading">Cargando…</p>';
  let cats, post = { title: '', slug: '', summary: '', content_md: '', cover_url: '', status: 'draft', category: null, tags: [], created_at: null, updated_at: null, published_at: null };
  try {
    cats = await api('/api/categories');
    if (id) post = await api(`/api/admin/posts/${id}`);
  } catch (e) { return fail(root, e); }

  const s = { title: post.title, slug: post.slug, summary: post.summary, content_md: post.content_md, cover_url: post.cover_url || '',
    status: post.status, category_id: post.category ? post.category.id : '', tags: post.tags.map((t) => t.name) };
  let slugAuto = !id, dirty = false, view = 'split';

  root.innerHTML = `
    <div class="head"><div><div class="crumb">PUBLICACIONES / <b>${id ? 'EDITAR' : 'NUEVA'}</b></div><h1 style="margin-top:6px">Editor de publicación</h1></div>
      <div class="row wrap"><span class="unsaved saved" id="flag">${id ? 'Guardado' : 'Nueva · sin guardar'}</span>
        <button class="btn btn-outline" id="save-draft">Guardar borrador</button>
        <button class="btn btn-primary" id="publish">${icon('rocket')} Publicar</button></div></div>
    <div class="editor">
      <div class="ed-main">
        <div class="card"><div class="row"><label class="label" for="title">Título</label><span class="spacer"></span><span class="counter" id="c-title"></span></div>
          <input class="input ed-title" id="title" maxlength="200" placeholder="Título de la guía"></div>
        <div class="card"><div class="row"><label class="label" for="slug">Slug (URL)</label><span class="spacer"></span><span class="badge-auto" id="auto"></span></div>
          <div class="slug-wrap"><span class="mono mute">/</span><input class="input" id="slug" maxlength="220" placeholder="se-genera-desde-el-titulo"></div></div>
        <div class="card"><div class="row"><label class="label" for="summary">Resumen</label><span class="spacer"></span><span class="counter" id="c-sum"></span></div>
          <textarea class="input" id="summary" rows="2" maxlength="500" placeholder="Una o dos frases que describan el problema y la solución"></textarea></div>
        <div class="card" style="padding:0;overflow:hidden">
          <div class="md-bar"><div class="md-tools" id="tools">
            <button data-md="bold" title="Negrita" aria-label="Negrita">B</button><button data-md="italic" title="Cursiva" aria-label="Cursiva"><i>I</i></button>
            <button data-md="code" title="Código" aria-label="Código">&lt;/&gt;</button><button data-md="link" title="Enlace" aria-label="Enlace">↗</button>
            <button data-md="list" title="Lista" aria-label="Lista">•</button><button data-md="image" title="Imagen" aria-label="Imagen">▣</button></div>
            <div class="seg" id="seg"><button data-v="split" class="on">Dividido</button><button data-v="md">Markdown</button><button data-v="prev">Vista previa</button></div></div>
          <div class="md-body" id="mdbody"><textarea class="md-src" id="src" spellcheck="false" aria-label="Contenido en Markdown" placeholder="## Síntomas&#10;&#10;## Solución&#10;1. Abre PowerShell como administrador."></textarea>
            <div class="md-prev prose" id="prev"></div></div></div>
      </div>
      <aside class="ed-side">
        <div class="card"><span class="label">Estado</span>
          <div class="seg2" id="st"><button data-st="draft">Borrador</button><button data-st="published">Publicada</button></div>
          <div class="dates"><div><span>created_at</span><span>${fmtLong(post.created_at)}</span></div><div><span>updated_at</span><span>${fmtLong(post.updated_at)}</span></div><div><span>published_at</span><span>${fmtLong(post.published_at)}</span></div></div></div>
        <div class="card"><label class="label" for="cat">Categoría</label>
          <select class="input" id="cat"><option value="">Sin categoría</option>${cats.map((c) => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}</select></div>
        <div class="card"><div class="row"><label class="label" for="tagin">Etiquetas</label><span class="spacer"></span><span class="counter" id="c-tags"></span></div>
          <div class="tagbox" id="tags"></div><input class="input" id="tagin" placeholder="Añadir etiqueta y presionar Enter"></div>
        <div class="card"><label class="label" for="cover">Imagen de portada</label><div class="cover" id="coverprev">Vista previa de portada</div>
          <input class="input mono" id="cover" placeholder="https://…/portada.png"></div>
        ${id ? `<button class="btn btn-danger" id="del">${icon('trash')} Eliminar publicación</button>` : ''}
      </aside></div>`;

  const $r = (q) => $(q, root);
  const mark = () => { dirty = true; const f = $r('#flag'); f.textContent = 'Cambios sin guardar'; f.classList.remove('saved'); };
  const refresh = () => {
    $r('#c-title').textContent = `${s.title.length} / 200`; $r('#c-sum').textContent = `${s.summary.length} / 500`;
    $r('#c-tags').textContent = `${s.tags.length} / 10`;
    $r('#auto').textContent = slugAuto ? '✦ Auto' : 'Manual';
    $r('#prev').innerHTML = s.content_md.trim() ? md.render(s.content_md) : '<p class="mute">La vista previa aparece aquí.</p>';
    $$('#st button', root).forEach((b) => (b.className = b.dataset.st === s.status ? `on ${s.status}` : ''));
    $r('#tags').innerHTML = s.tags.map((t, i) => `<span class="chip">#${esc(t)} <button data-rm="${i}" aria-label="Quitar ${esc(t)}">✕</button></span>`).join('');
    const cp = $r('#coverprev');
    cp.style.backgroundImage = s.cover_url ? `url("${s.cover_url.replace(/"/g, '%22')}")` : ''; cp.textContent = s.cover_url ? '' : 'Vista previa de portada';
    $$('[data-rm]', root).forEach((b) => (b.onclick = () => { s.tags.splice(+b.dataset.rm, 1); mark(); refresh(); }));
  };
  $r('#title').value = s.title; $r('#slug').value = s.slug; $r('#summary').value = s.summary; $r('#src').value = s.content_md;
  $r('#cover').value = s.cover_url; $r('#cat').value = s.category_id;
  $r('#title').oninput = (e) => { s.title = e.target.value; if (slugAuto) { s.slug = slugify(s.title); $r('#slug').value = s.slug; } mark(); refresh(); };
  $r('#slug').oninput = (e) => { slugAuto = false; s.slug = slugify(e.target.value); mark(); refresh(); };
  $r('#slug').onblur = () => { $r('#slug').value = s.slug; };
  $r('#summary').oninput = (e) => { s.summary = e.target.value; mark(); refresh(); };
  $r('#src').oninput = (e) => { s.content_md = e.target.value; mark(); $r('#prev').innerHTML = md.render(s.content_md); };
  $r('#cover').oninput = (e) => { s.cover_url = e.target.value.trim(); mark(); refresh(); };
  $r('#cat').onchange = (e) => { s.category_id = e.target.value; mark(); };
  $r('#tagin').onkeydown = (e) => {
    if (e.key !== 'Enter') return; e.preventDefault();
    const t = e.target.value.trim().replace(/^#/, '').toLowerCase();
    if (t && !s.tags.includes(t) && s.tags.length < 10) { s.tags.push(t); mark(); refresh(); }
    e.target.value = '';
  };
  $$('#st button', root).forEach((b) => (b.onclick = () => { s.status = b.dataset.st; mark(); refresh(); }));
  $$('#seg button', root).forEach((b) => (b.onclick = () => {
    view = b.dataset.v; $$('#seg button', root).forEach((x) => x.classList.toggle('on', x === b));
    $r('#mdbody').className = 'md-body' + (view === 'md' ? ' only-md' : view === 'prev' ? ' only-prev' : '');
  }));
  const wrap = (before, after, ph) => {
    const t = $r('#src'), a = t.selectionStart, z = t.selectionEnd, sel = t.value.slice(a, z) || ph;
    t.setRangeText(before + sel + after, a, z, 'select'); t.focus(); t.dispatchEvent(new Event('input'));
  };
  const TOOLS = { bold: () => wrap('**', '**', 'negrita'), italic: () => wrap('*', '*', 'cursiva'), code: () => wrap('`', '`', 'comando'),
    link: () => wrap('[', '](https://)', 'texto'), list: () => wrap('\n- ', '', 'elemento'), image: () => wrap('![', '](https://)', 'descripción') };
  $$('#tools button', root).forEach((b) => (b.onclick = () => TOOLS[b.dataset.md]()));

  const save = async (status) => {
    if (s.title.trim().length < 3) { toast('Falta el título', 'Escribe al menos 3 caracteres', true); return; }
    s.status = status;
    const body = { title: s.title.trim(), slug: s.slug || null, summary: s.summary, content_md: s.content_md, cover_url: s.cover_url || null,
      status, category_id: s.category_id ? +s.category_id : null, tags: s.tags };
    try {
      const saved = id ? await api(`/api/admin/posts/${id}`, { method: 'PUT', body }) : await api('/api/admin/posts', { method: 'POST', body });
      toast(status === 'published' ? 'Publicación publicada' : 'Borrador guardado', `${id ? 'PUT' : 'POST'} /api/admin/posts · slug /${saved.slug}`);
      dirty = false;
      if (!id) location.hash = `#/editor/${saved.id}`; else viewEditor(root, params);
    } catch (e) { toast('No se pudo guardar', e.message, true); }
  };
  $r('#save-draft').onclick = () => save('draft');
  $r('#publish').onclick = () => save('published');
  if (id) $r('#del').onclick = () => removePost(post, () => { location.hash = '#/posts'; });
  refresh();
}

/* ======================= GENERAR Y SUBIR ======================= */
function logHtml(lines) {
  return lines.map((l) => {
    const c = /^\[ok\]|✓|completado/.test(l) ? 'ok' : /^\[error\]|error/i.test(l) ? 'er' : /^\$/.test(l) ? 'cmd' : '';
    return `<div class="${c}">${esc(l)}</div>`;
  }).join('') || '<div class="mute">Aún no hay registros.</div>';
}

async function viewBuild(root) {
  root.innerHTML = head('Generar y subir', 'Construye el sitio con Astro y empaquétalo para Vercel') + '<p class="loading">Cargando…</p>';
  try {
    const st = await api('/api/admin/status');
    if (st.can_build === false) {
      root.innerHTML = head('Generar y subir', 'Construye el sitio con Astro y empaquétalo para Vercel') + `
        <section class="card"><h2>Disponible solo en el CMS local</h2>
          <p class="sub">Este panel corre en Vercel (sin servidor). Generar el sitio necesita Node y escribir archivos, así que
          esos dos pasos se hacen desde tu equipo con <span class="mono">start-all.ps1</span>, apuntando a la misma base de datos.
          Aquí sí puedes crear, editar y publicar guías, y moderar comentarios.</p>
          <div class="note">${icon('alert')}<span>Las guías nuevas aparecen en el sitio público después de generar y volver a desplegar.</span></div></section>`;
      return;
    }
  } catch (e) { return fail(root, e); }
  let timer = null, job = null, deployJob = null, pkg = null, stats = null, running = false;
  const stepsOf = (j, defs) => (j ? j.steps : defs).map((st) =>
    `<li class="${st.status}"><span class="ic">${st.status === 'done' ? '✓' : st.status === 'error' ? '!' : st.status === 'running' ? '…' : '•'}</span><span>${esc(st.label)}</span></li>`).join('');
  const GEN = ['La interfaz pide generar', 'CMS exporta el contenido', 'Builder recibe las publicaciones', 'Astro ejecuta astro build', 'Resultado a la vista previa'].map((label) => ({ label, status: 'pending' }));

  const draw = () => {
    const genOk = job && job.status === 'done';
    const busy = running || (job && job.status === 'running') || (deployJob && deployJob.status === 'running');
    const logJob = deployJob && (deployJob.status === 'running' || !job || deployJob.started_at > job.started_at) ? deployJob : job;
    root.innerHTML = head('Generar y subir', 'Construye el sitio con Astro y empaquétalo para Vercel',
      genOk ? `<span class="pill published">Build listo · ${relTime(job.finished_at)}</span>` : '') + `
      <div class="gen">
        <div class="gen-left"><div class="browser">
          <div class="browser-bar"><span class="lights"><i></i><i></i><i></i></span><span class="urlbox">vista-previa · /preview/</span>
            <span class="chip">${genOk ? `${job.pages} páginas` : 'sin generar'}</span>
            <a class="icon-btn" href="/preview/" target="_blank" rel="noopener" aria-label="Abrir vista previa en una pestaña">${icon('external')}</a></div>
          <iframe id="frame" title="Vista previa del sitio generado" src="${genOk || stats?.hasPreview ? '/preview/?t=' + Date.now() : 'about:blank'}"></iframe></div></div>
        <div class="gen-right">
          <section class="card"><div><h2>1 · Generar sitio</h2><small class="mono mute">POST /api/admin/build</small></div>
            <ul class="steps">${stepsOf(job, GEN)}</ul>
            <button class="btn btn-outline" id="gen" ${busy ? 'disabled' : ''}>${icon(genOk ? 'refresh' : 'rocket')} ${genOk ? 'Generar sitio de nuevo' : 'Generar sitio'}</button></section>
          <section class="card" style="border-color:var(--line2)"><div><h2>2 · Subir a Vercel</h2></div>
            <p class="sub">Solo al presionar Subir se construye la versión de producción y se arma el paquete. Generar y publicar son pasos separados.</p>
            <div class="note">${icon('doc')}<span>Se incluyen <b>${stats?.published ?? 0}</b> publicadas · ${stats?.drafts ?? 0} borradores quedan fuera</span></div>
            ${deployJob ? `<ul class="steps">${stepsOf(deployJob, [])}</ul>` : ''}
            <button class="btn btn-primary" id="deploy" ${busy || !genOk ? 'disabled' : ''}>${icon('rocket')} Subir a Vercel</button>
            ${!genOk ? '<p class="sub">Genera el sitio primero para poder subirlo.</p>' : ''}
            ${pkg ? `<div class="note" style="flex-wrap:wrap">${icon('download')}<span class="mono" style="font-size:13px">${esc(pkg.zip)}</span><span class="spacer"></span>
              <button class="btn btn-outline" data-dl="public" style="min-height:36px">Descargar ZIP</button></div>
              <p class="sub">Descomprímelo y, dentro de la carpeta, ejecuta <span class="mono">vercel deploy --prod</span> (CLI de <a href="https://vercel.com/docs/cli" target="_blank" rel="noopener" style="color:var(--accent)">Vercel</a>). Incluye el sitio, el panel y la API. El ZIP trae un LEEME con los pasos.</p>` : ''}</section>
          <section class="card"><span class="label">Registro de build</span><div class="logbox" id="log">${logHtml(logJob ? logJob.logs : [])}</div></section>
        </div></div>`;
    const lb = $('#log', root); if (lb) lb.scrollTop = lb.scrollHeight;
    $('#gen', root).onclick = () => start('/api/admin/build');
    $('#deploy', root).onclick = () => start('/api/admin/deploy');
    $$('[data-dl]', root).forEach((btn) => (btn.onclick = async () => {
      const kind = btn.dataset.dl, name = pkg.zip;
      try {
        const r = await fetch(`/api/admin/deploy/download?kind=${kind}`, { headers: { 'X-Admin-Key': session.key } });
        if (!r.ok) throw new Error('Descarga no disponible');
        const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(await r.blob()), download: name });
        a.click(); URL.revokeObjectURL(a.href);
      } catch (e) { toast('No se pudo descargar', e.message, true); }
    }));
  };

  const load = async () => {
    const [b, d, st] = await Promise.all([api('/api/admin/build/latest'), api('/api/admin/deploy/latest'), api('/api/admin/posts/stats')]);
    job = b; deployJob = d.job; pkg = d.package; stats = st;
    stats.hasPreview = !!(b && b.status === 'done');
  };
  const poll = (id, isDeploy) => {
    clearInterval(timer);
    timer = setInterval(async () => {
      try {
        const j = await api(`/api/admin/build/${id}`);
        if (isDeploy) deployJob = j; else job = j;
        if (j.status !== 'running') {
          clearInterval(timer); running = false; await load();
          toast(j.status === 'done' ? (isDeploy ? 'Paquete listo' : 'Sitio generado') : 'Falló la operación', j.error || `${j.pages} páginas · ${j.duration_s} s`, j.status !== 'done');
        }
        draw();
      } catch { clearInterval(timer); running = false; }
    }, 1000);
  };
  const start = async (path) => {
    try {
      running = true;
      const { job_id } = await api(path, { method: 'POST' });
      const isDeploy = path.endsWith('deploy');
      const j = await api(`/api/admin/build/${job_id}`);
      if (isDeploy) deployJob = j; else job = j;
      draw(); poll(job_id, isDeploy);
    } catch (e) { running = false; toast('No se pudo iniciar', e.message, true); draw(); }
  };
  try { await load(); } catch (e) { return fail(root, e); }
  draw();
  const active = [job, deployJob].find((j) => j && j.status === 'running');
  if (active) { running = true; poll(active.id, active.kind === 'package'); }
  return () => clearInterval(timer);
}
