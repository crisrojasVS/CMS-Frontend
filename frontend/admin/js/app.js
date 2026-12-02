/* Arranque: acceso con X-Admin-Key, estructura del panel y enrutado por hash. */
const app = $('#app');
const ROUTES = {
  dashboard: { label: 'Dashboard', icon: 'dash', view: viewDashboard },
  posts: { label: 'Publicaciones', icon: 'doc', view: viewPosts },
  editor: { label: 'Editor', icon: 'edit', view: viewEditor },
  build: { label: 'Generar y subir', icon: 'rocket', view: viewBuild },
};
let cleanup = null;

function renderLogin(message = '') {
  app.innerHTML = `
    <div class="login">
      <div class="login-hero">
        <div class="brand"><span class="logo">&gt;_</span><div><b>SolusBlog</b><small>CMS · ADMIN</small></div></div>
        <h1>Errores de Windows 11, <span>resueltos y publicados.</span></h1>
        <p class="mute" style="font-size:17px;line-height:1.6;margin:0">Panel de administración del CMS: crea borradores, publica soluciones, genera el sitio con Astro y revisa las métricas, todo desde un solo lugar.</p>
        <div class="flow" aria-label="Flujo del sistema"><span>Interfaz</span><span class="on">CMS</span><span>Builder</span><span>Astro</span><span>Vercel</span></div>
      </div>
      <form class="login-card" id="lf">
        <span class="logo" style="width:44px;height:44px;border-radius:12px">${icon('key')}</span>
        <div><h2 style="font-size:26px">Acceso de administrador</h2><p class="mute" style="margin:6px 0 0;font-size:15px">Ingresa tu clave para administrar publicaciones, borradores y el sitio.</p></div>
        <div class="field"><label for="key">Clave de administrador</label>
          <div class="key-wrap"><input class="input" id="key" type="password" autocomplete="current-password" required placeholder="••••••••••••">
            <button type="button" class="icon-btn" id="eye" aria-label="Mostrar u ocultar la clave" style="border:0;background:none">${icon('eye')}</button></div>
          <small class="mute">Se envía en la cabecera X-Admin-Key</small></div>
        <div class="err" id="err" role="alert">${esc(message)}</div>
        <button class="btn btn-primary" id="go">Entrar al panel →</button>
        <div class="row" style="border-top:1px solid var(--line);padding-top:14px;font-size:13px"><span id="apist"><span class="dot"></span>Comprobando API…</span><span class="spacer"></span><span class="mono mute">${esc(location.host)}</span></div>
      </form>
    </div>`;
  fetch('/health').then((r) => r.json()).then(() => { $('#apist').innerHTML = '<span class="dot ok"></span>API conectada'; })
    .catch(() => { $('#apist').innerHTML = '<span class="dot bad"></span>API no disponible'; });
  $('#eye').onclick = () => { const k = $('#key'); k.type = k.type === 'password' ? 'text' : 'password'; };
  $('#lf').onsubmit = async (e) => {
    e.preventDefault();
    const key = $('#key').value.trim(); if (!key) return;
    $('#go').disabled = true; $('#err').textContent = '';
    try {
      await api('/api/admin/verify', { key });
      session.key = key; start();
    } catch (er) {
      $('#err').textContent = er.status === 401 ? 'Clave incorrecta. Revisa ADMIN_API_KEY en el .env.' : er.message;
      $('#go').disabled = false;
    }
  };
  $('#key').focus();
}

function renderShell() {
  app.innerHTML = `
    <div class="shell">
      <aside class="side">
        <div class="brand"><span class="logo">&gt;_</span><div><b>SolusBlog</b><small>CMS · ADMIN</small></div></div>
        <nav class="nav" aria-label="Menú principal">${Object.entries(ROUTES).map(([k, r]) => `<a href="#/${k}" data-nav="${k}">${icon(r.icon)}${r.label}</a>`).join('')}</nav>
        <div class="side-foot">
          <div class="conn" id="conn"><span><span class="dot"></span>Comprobando…</span></div>
          <button class="btn btn-outline" id="logout" style="min-height:40px">${icon('logout')} Salir</button>
        </div>
      </aside>
      <main class="main" id="view"></main>
    </div>`;
  $('#logout').onclick = logout;
  api('/api/admin/status').then((s) => {
    window.SB_SERVERLESS = !!s.serverless;
    const row = (name, ok) => `<span><span class="dot ${ok ? 'ok' : 'bad'}"></span>${name}</span>`;
    $('#conn').innerHTML = `${row('API conectada', true)}<span class="mono mute">${esc(location.host)}</span>
      ${row('Builder', s.builder.up)}${row('Métricas', s.metrics.up)}<span class="mute">X-Admin-Key activa</span>`;
  }).catch(() => { $('#conn').innerHTML = '<span><span class="dot bad"></span>API no disponible</span>'; });
}

async function route() {
  if (!session.key) return;
  const [name, ...params] = (location.hash.replace(/^#\/?/, '') || 'dashboard').split('/');
  const r = ROUTES[name] || ROUTES.dashboard;
  $$('[data-nav]').forEach((a) => a.classList.toggle('active', a.dataset.nav === (ROUTES[name] ? name : 'dashboard')));
  if (cleanup) { cleanup(); cleanup = null; }
  const view = $('#view');
  view.replaceWith(view.cloneNode(false));  // descarta listeners de la vista anterior
  const fresh = $('#view');
  cleanup = (await r.view(fresh, params)) || null;
  window.scrollTo(0, 0);
}

function logout() { session.key = ''; if (cleanup) cleanup(); cleanup = null; location.hash = ''; renderLogin(); }
function start() { renderShell(); route(); }

window.addEventListener('hashchange', route);
window.addEventListener('sb:unauthorized', () => { if (session.key) { logout(); renderLogin('La sesión expiró. Vuelve a ingresar la clave.'); } });

(async function init() {
  if (!session.key) return renderLogin();
  try { await api('/api/admin/verify'); start(); } catch { session.key = ''; renderLogin(); }
})();
