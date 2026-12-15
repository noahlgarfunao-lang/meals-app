'use strict';
/* Meals · SPA sin dependencias. Todo el contenido dinámico pasa por h`` (escapa HTML). */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const val = (v) => (Array.isArray(v) ? v.map(val).join('') : v && v.__raw !== undefined ? v.__raw : v === false || v == null ? '' : esc(v));
const h = (s, ...v) => ({ __raw: s.reduce((o, x, i) => o + x + (i < v.length ? val(v[i]) : ''), '') });
const raw = (s) => ({ __raw: s });

const ICONS = {
  diary: '<path d="M6 3h12v18H6z"/><path d="M9 8h6M9 12h6M9 16h3"/>',
  moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  swap: '<path d="M4 8h13l-3-3M20 16H7l3 3"/>',
  refresh: '<path d="M20 12a8 8 0 1 1-2.3-5.7M20 4v5h-5"/>',
  share: '<circle cx="6" cy="12" r="2.2"/><circle cx="18" cy="6" r="2.2"/><circle cx="18" cy="18" r="2.2"/><path d="m8 11 8-4M8 13l8 4"/>',
  filter: '<path d="M4 6h16M7 12h10M10 18h4"/>',
  download: '<path d="M12 4v11m-4-4 4 4 4-4M5 20h14"/>',
  lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  'v-grande': '<rect x="3" y="4" width="18" height="10" rx="2"/><path d="M3 18h13M3 21h8"/>',
  'v-cuadricula': '<rect x="4" y="4" width="6.5" height="6.5" rx="1.2"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.2"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.2"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.2"/>',
  'v-lista': '<rect x="3.5" y="5" width="4" height="4" rx="1"/><path d="M11 7h9.5"/><rect x="3.5" y="15" width="4" height="4" rx="1"/><path d="M11 17h9.5"/>',
  explore: '<circle cx="10" cy="10" r="6.5"/><path d="M6.6 9.6a3.6 3.6 0 0 1 3.2-3.2"/><path d="m14.7 16 3.9 3.9a1.6 1.6 0 0 0 2.3-2.3L17 13.7"/>',
  book: '<path d="M7 3v18M10 3v6M14 3c2 2 2 6 0 8v10M5 3h14v18H5z" transform="translate(0)"/>',
  utensils: '<path d="M7 3v8M4 3v5a3 3 0 0 0 6 0V3M7 11v10M17 21V3c-3 1-4 5-4 8h4"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  crown: '<path d="m3 8 4 4 5-7 5 7 4-4-2 11H5z"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>',
  bookmark: '<path d="M6 3h12v18l-6-4-6 4z"/>',
  star: '<path d="m12 3 2.8 5.8 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.3l1-6.2L3 9.7l6.2-.9z"/>',
  back: '<path d="m15 5-7 7 7 7"/>', search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/>',
  camera: '<path d="M4 8h3l2-3h6l2 3h3v12H4z"/><circle cx="12" cy="13" r="3.5"/>',
  check: '<path d="m5 12 5 5 9-10"/>', clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  folder: '<path d="M3 6h7l2 3h9v11H3z"/>', calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  cart: '<path d="M3 4h3l2 12h11l2-8H7"/><circle cx="9" cy="20" r="1.3"/><circle cx="18" cy="20" r="1.3"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>', undo: '<path d="M9 7 4 12l5 5"/><path d="M4 12h10a6 6 0 0 1 0 12h-2" transform="translate(0 -6)"/>',
  logout: '<path d="M10 4H4v16h6M15 8l4 4-4 4M19 12H9"/>', x: '<path d="m6 6 12 12M18 6 6 18"/>', flame: '<path d="M12 3c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-4 3-6 1 1 2 1 3-6z"/>',
};
const icon = (n, cls = '') => raw(`<svg class="icon ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n] || ''}</svg>`);

/* ---------- estado y API ---------- */
const VIEWS = [['cuadricula', 'Cuadrícula'], ['grande', 'Fotos grandes'], ['lista', 'Lista']];
const savedView = (() => { try { const v = localStorage.getItem('meals-view'); return VIEWS.some((x) => x[0] === v) ? v : 'cuadricula'; } catch (e) { return 'cuadricula'; } })();
const viewSwitch = () => h`<div class="viewsw" role="group" aria-label="Tipo de vista">${VIEWS.map(([k, l]) => h`<button type="button" data-view="${k}" aria-pressed="${S.ui.view === k}" aria-label="Vista ${l}" title="${l}">${icon('v-' + k)}</button>`)}</div>`;
const viewBar = () => h`<div class="viewbar">${viewSwitch()}</div>`;
document.addEventListener('click', (e) => { // un único manejador para todas las pantallas con selector de vista
  const b = e.target.closest('[data-view]'); if (!b) return;
  S.ui.view = b.dataset.view; try { localStorage.setItem('meals-view', S.ui.view); } catch (er) {}
  $$('[data-view]').forEach((x) => x.setAttribute('aria-pressed', x.dataset.view === S.ui.view));
  $$('.grid').forEach((g) => (g.className = 'grid v-' + S.ui.view));
});
const S = { user: null, ui: { section: 'fit', q: '', meal: '', sort: 'rating', view: savedView, safe: null, diet: '', sin: [] } };
const ALLERGENS = ['gluten', 'lactosa', 'huevo', 'pescado', 'marisco', 'frutos secos', 'cacahuete', 'soja', 'sésamo'];
const DIET_LABEL = { omnivora: 'Omnívora', pescetariana: 'Pescetariana', vegetariana: 'Vegetariana', vegana: 'Vegana' };
const cap = (t) => t[0].toUpperCase() + t.slice(1);
const localToday = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
async function api(method, url, body) {
  const opt = { method, headers: { 'x-today': localToday() }, credentials: 'same-origin' };
  if (body instanceof FormData) opt.body = body;
  else if (body) { opt.headers['content-type'] = 'application/json'; opt.body = JSON.stringify(body); }
  let r;
  try { r = await fetch('/api' + url, opt); } catch { const e = new Error('Sin conexión. Inténtalo de nuevo cuando vuelvas a estar online.'); e.offline = true; throw e; }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error(j.error || 'Algo ha fallado'); e.status = r.status; e.code = j.code; throw e; }
  if (j.new_achievements && j.new_achievements.length) setTimeout(() => toast(j.new_achievements.map((a) => `${a.emoji} ¡Logro! ${a.name}`).join(' · '), 4200), 400);
  return j;
}
function toast(msg, ms = 2600) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), ms); }
const fail = (e) => { if (e.status === 401) { go('/login'); } toast(e.message); };

/* ---------- router ---------- */
const go = (p) => { location.hash = '#' + p; };
const track = (n) => { try { navigator.sendBeacon('/api/event', new Blob([JSON.stringify({ name: n })], { type: 'application/json' })); } catch {} }; // contador anónimo del embudo
const routes = [];
const route = (re, fn, opts = {}) => routes.push({ re, fn, ...opts });
// Una sola navegación a la vez: si llega otra mientras se pinta, se ejecuta justo después (evita que una pantalla lenta pise a la nueva)
let navRunning = false, navPending = false;
async function dispatch() {
  if (navRunning) { navPending = true; return; }
  navRunning = true;
  try { do { navPending = false; await runRoute(); } while (navPending); } finally { navRunning = false; }
}
async function runRoute() {
  const path = location.hash.slice(1) || '/';
  closeSheet();
  for (const r of routes) {
    const m = path.split('?')[0].match(r.re);
    if (!m) continue;
    if (r.auth && !S.user) return go('/login?next=' + encodeURIComponent(path));
    setApp(h`<div class="shell"><div class="spinner" role="status" aria-label="Cargando"></div></div>`);
    try { await r.fn(...m.slice(1)); } catch (e) { setApp(layout(h`<div class="empty"><div class="em">😕</div><p>${e.message}</p><p style="margin-top:14px"><a class="btn" href="#/">Volver</a></p></div>`, { tab: r.tab })); }
    window.scrollTo(0, 0);
    if (typeof onRouted === 'function') onRouted(path);
    return;
  }
  go('/');
}
const setApp = (v) => { $('#app').innerHTML = v.__raw; };
window.addEventListener('hashchange', dispatch);

/* ---------- layout ---------- */
const TABS = [['/', 'explore', 'Explorar'], ['/saved', 'utensils', 'Mis recetas'], ['/diary', 'diary', 'Diario'], ['/pro', 'crown', 'PRO'], ['/me', 'user', 'Mi cuenta']];
const LV = ['starter', 'champ', 'star', 'legend'];
function layout(content, { title, back, tab, right } = {}) {
  document.documentElement.dataset.level = S.user ? LV[S.user.stats.levelIndex] || 'starter' : 'starter';
  return h`<div class="shell">
    <header class="topbar">
      ${back ? h`<button class="icon-btn" data-back aria-label="Atrás">${icon('back')}</button>` : ''}
      ${title ? h`<h2>${title}</h2>` : h`<a class="brand" href="#/" aria-label="Meals, inicio"><img src="/img/logo-wordmark.png" alt="Meals"></a>`}
      <span class="spacer"></span>${right || ''}
    </header>
    <main>${content}</main>
  </div>
  <div class="tabbar"><nav aria-label="Navegación principal">${TABS.map(([p, ic, l]) => h`<a href="#${p}" ${tab === p ? raw('aria-current="page"') : ''}>${icon(ic)}<span>${l}</span></a>`)}</nav></div>`;
}
document.addEventListener('click', (e) => { if (e.target.closest('[data-back]')) history.length > 1 ? history.back() : go('/'); });

/* ---------- sheets (modales) ---------- */
let sheetEl = null;
function openSheet(content, { center = false, mount } = {}) {
  closeSheet();
  sheetEl = document.createElement('div');
  sheetEl.className = 'sheet-bg';
  sheetEl.innerHTML = `<div class="sheet ${center ? 'center' : ''}" role="dialog" aria-modal="true">${content.__raw}</div>`;
  sheetEl.addEventListener('click', (e) => { if (e.target === sheetEl) closeSheet(); });
  document.body.appendChild(sheetEl);
  const first = $('input,button,select', sheetEl); if (first) first.focus();
  if (mount) mount($('.sheet', sheetEl));
  return $('.sheet', sheetEl);
}
function closeSheet() { if (sheetEl) { sheetEl.remove(); sheetEl = null; } }
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeSheet(); });
function confirmSheet(title, text, yes = 'Eliminar') {
  return new Promise((res) => {
    openSheet(h`<div class="trash">${icon('trash')}</div><h2>${title}</h2><p class="muted" style="margin:8px 0 18px">${text}</p>
      <button class="btn danger block" data-y>${yes}</button><button class="btn block" data-n style="margin-top:8px">Atrás</button>`, {
      center: true, mount: (el) => { $('[data-y]', el).onclick = () => { closeSheet(); res(true); }; $('[data-n]', el).onclick = () => { closeSheet(); res(false); }; } });
  });
}

/* ---------- componentes ---------- */
const stars = (n, count) => h`<span class="stars" aria-label="${n ? n + ' de 5' : 'Sin valoraciones'}">${icon('star', n ? 'on' : '')}<span class="small">${n ? n.toFixed(1) : '–'}${count ? ' (' + count + ')' : ''}</span></span>`;
const photo = (r, big) => (r.image ? h`<img src="${r.image}" alt="" loading="lazy">` : h`<span class="cover" aria-hidden="true"><span class="cv-em">${r.emoji}</span>${big ? h`<span class="cv-t">${r.title}</span>` : ''}</span>`);
const avatar = (u, size = 40) => h`<span class="avatar" style="width:${size}px;height:${size}px;font-size:${size * .45}px">${u && u.avatar ? h`<img src="${u.avatar}" alt="">` : (u ? (u.display_name || u.username || '?')[0].toUpperCase() : '?')}</span>`;
function recipeCard(r) {
  return h`<a class="card" href="#/recipe/${r.id}">
    <div class="ph">${photo(r)}<span class="tag ${r.section}">${r.section === 'fit' ? 'Fit' : 'Cheet Meal'}</span>
      ${r.customized ? h`<span class="tag mine">Tu versión</span>` : ''}<button class="save-btn ${r.saved ? 'on' : ''}" data-save="${r.id}" data-custom="${r.customized ? 1 : ''}" aria-label="${r.saved ? 'Quitar de guardadas' : 'Guardar receta'}" aria-pressed="${!!r.saved}">${icon('bookmark')}</button></div>
    <div class="body"><h3>${r.title}</h3><div class="meta">${stars(r.rating, r.rating_count)}${r.kcal ? h`<span>${r.kcal} kcal</span>` : ''}</div></div></a>`;
}
function bindSaves(root, onChange) {
  $$('[data-save]', root).forEach((b) => b.addEventListener('click', async (e) => {
    e.preventDefault(); e.stopPropagation();
    if (!S.user) return go('/login');
    const id = b.dataset.save;
    if (b.classList.contains('on')) {
      if (b.dataset.custom && !(await confirmSheet('¿Quitar de guardadas?', 'Tienes cambios personales en esta receta y se perderán. La receta original no se toca.', 'Quitar'))) return;
      try { await api('DELETE', `/recipes/${id}/save`); b.classList.remove('on'); toast('Quitada de guardadas'); onChange && onChange(); } catch (er) { fail(er); } }
    else pickCollection(id, () => { b.classList.add('on'); onChange && onChange(); });
  }));
}
async function pickCollection(recipeId, done) {
  const { collections } = await api('GET', '/collections');
  const byId = Object.fromEntries(collections.map((c) => [c.id, c]));
  const path = (c) => (c.parent_id && byId[c.parent_id] ? path(byId[c.parent_id]) + ' / ' : '') + c.name;
  openSheet(h`<h2>Guardar en…</h2>
    <button class="list-card" data-c="0" style="margin-top:12px">${icon('bookmark')}<span class="grow"><b>Sin carpeta</b></span></button>
    ${collections.map((c) => h`<button class="list-card" data-c="${c.id}">${icon('folder')}<span class="grow"><b>${path(c)}</b></span></button>`)}
    <form data-new style="display:flex;gap:8px;margin-top:6px"><input name="name" placeholder="Nueva colección" maxlength="40" aria-label="Nueva colección"><button class="btn dark">Crear</button></form>`, {
    mount: (el) => {
      const save = async (cid) => { try { await api('POST', `/recipes/${recipeId}/save`, { collection_id: cid || null }); closeSheet(); toast('Receta guardada'); done && done(); } catch (e) { fail(e); } };
      $$('[data-c]', el).forEach((b) => (b.onclick = () => save(+b.dataset.c)));
      $('[data-new]', el).onsubmit = async (e) => { e.preventDefault(); const n = e.target.name.value.trim(); if (!n) return; try { const { id } = await api('POST', '/collections', { name: n }); save(id); } catch (er) { fail(er); } };
    } });
}

/* ---------- Explorar ---------- */
route(/^\/$/, async () => {
  const u = S.ui;
  const draw = async () => {
    const prof = S.user && S.user.profile, hasProfile = !!(prof && (prof.allergens.length || prof.diet !== 'omnivora'));
    const safeOn = u.safe === null ? hasProfile : u.safe;
    const qs = new URLSearchParams({ section: u.section, sort: u.sort, ...(u.q ? { q: u.q } : {}), ...(u.meal ? { meal: u.meal } : {}), ...(safeOn && S.user ? { safe: 1 } : {}), ...(u.diet ? { diet: u.diet } : {}), ...(u.sin.length ? { sin: u.sin.join(',') } : {}) });
    const { recipes } = await api('GET', '/recipes?' + qs);
    $('#list').innerHTML = (recipes.length ? h`<div class="grid v-${u.view}">${recipes.map(recipeCard)}</div>` : h`<div class="empty"><div class="em">🔎</div><p>No hay recetas con esos filtros</p></div>`).__raw;
    if (recipes.length === 0 && S.user && safeOn) $('#list').insertAdjacentHTML('beforeend', '<p class="small muted" style="text-align:center">Prueba a quitar «Apto para mí» o a revisar tu dieta en Mi cuenta.</p>');
    bindSaves($('#list'));
  };
  setApp(layout(h`
    <div class="seg" role="tablist" aria-label="Sección">${[['fit', 'Fit'], ['cheat', 'Cheet Meal']].map(([k, l]) => h`<button role="tab" data-sec="${k}" aria-selected="${u.section === k}">${l}</button>`)}</div>
    ${S.user ? '' : h`<a class="banner" href="#/register" data-cta="cta_banner"><span style="font-size:30px" aria-hidden="true">🧬</span><span style="flex:1"><b>Calcula tus macros gratis</b><br><span class="small">Dos minutos y las recetas se adaptan a tu dieta y tus alérgenos.</span></span></a>`}
    <p class="muted small" style="margin:10px 2px" id="blurb">${u.section === 'fit' ? 'Recetas equilibradas para tu día a día.' : 'Los caprichos de la semana. Cada uno con su alternativa Fit.'}</p>
    <div class="searchrow"><div class="field" style="margin:0;flex:1;min-width:0"><label class="sr-only" for="q">Buscar</label><input id="q" type="search" placeholder="Buscar receta o ingrediente" value="${u.q}"></div>
      <div class="viewsw" role="group" aria-label="Tipo de vista">${VIEWS.map(([k, l]) => h`<button type="button" data-view="${k}" aria-pressed="${u.view === k}" aria-label="Vista ${l}" title="${l}">${icon('v-' + k)}</button>`)}</div></div>
    <div class="chips" role="group" aria-label="Momento del día">${[['', 'Todas'], ['desayuno', 'Desayuno'], ['comida', 'Comida'], ['cena', 'Cena'], ['snack', 'Snack']].map(([k, l]) => h`<button class="chip" data-meal="${k}" aria-pressed="${u.meal === k}">${l}</button>`)}</div>
    <div class="chips" role="group" aria-label="Filtros de dieta">${S.user ? h`<button class="chip" id="fsafe" aria-pressed="${u.safe === null ? !!(S.user.profile.allergens.length || S.user.profile.diet !== 'omnivora') : u.safe}" title="Oculta lo que no encaja con tu dieta y tus alergias">✓ Apto para mí</button>` : ''}<button class="chip" id="fopen" aria-haspopup="dialog">${icon('filter')} Filtros${u.diet || u.sin.length ? ' · ' + ((u.diet ? 1 : 0) + u.sin.length) : ''}</button></div>
    <div class="chips" role="group" aria-label="Ordenar">${[['rating', 'Mejor valoradas'], ['recent', 'Recientes'], ['kcal', 'Menos kcal'], ['protein', 'Más proteína']].map(([k, l]) => h`<button class="chip" data-sort="${k}" aria-pressed="${u.sort === k}">${l}</button>`)}</div>
    <div id="list"><div class="spinner"></div></div>`, { tab: '/' }));
  $$('[data-sec]').forEach((b) => (b.onclick = () => { u.section = b.dataset.sec; dispatch(); }));
  $$('[data-meal]').forEach((b) => (b.onclick = () => { u.meal = b.dataset.meal; dispatch(); }));
  $$('[data-sort]').forEach((b) => (b.onclick = () => { u.sort = b.dataset.sort; dispatch(); }));
  const fs = $('#fsafe'); if (fs) fs.onclick = () => { u.safe = fs.getAttribute('aria-pressed') !== 'true'; fs.setAttribute('aria-pressed', u.safe); draw(); };
  $('#fopen').onclick = () => openSheet(h`<h2>Filtros</h2>
    <h3 class="section-title">Tipo de dieta</h3><div class="chips" style="flex-wrap:wrap" role="group" aria-label="Dieta">${[['', 'Cualquiera'], ['pescetariana', 'Pescetariana'], ['vegetariana', 'Vegetariana'], ['vegana', 'Vegana']].map(([k, l]) => h`<button type="button" class="chip" data-d="${k}" aria-pressed="${u.diet === k}">${l}</button>`)}</div>
    <h3 class="section-title">Sin…</h3><div class="chips" style="flex-wrap:wrap" role="group" aria-label="Sin alérgenos">${ALLERGENS.map((a) => h`<button type="button" class="chip" data-a="${a}" aria-pressed="${u.sin.includes(a)}">Sin ${a}</button>`)}</div>
    <p class="small muted" style="margin-top:8px">La clasificación sale de los ingredientes y es orientativa. Si tienes una alergia grave, comprueba siempre las etiquetas.</p>
    <div class="row" style="margin-top:14px"><button class="btn" data-clear>Quitar filtros</button><button class="btn primary" data-ok>Ver recetas</button></div>`, { mount: (el) => {
      $$('[data-d]', el).forEach((b) => (b.onclick = () => { u.diet = b.dataset.d; $$('[data-d]', el).forEach((x) => x.setAttribute('aria-pressed', x === b)); }));
      $$('[data-a]', el).forEach((b) => (b.onclick = () => { const a = b.dataset.a; u.sin = u.sin.includes(a) ? u.sin.filter((x) => x !== a) : [...u.sin, a]; b.setAttribute('aria-pressed', u.sin.includes(a)); }));
      $('[data-clear]', el).onclick = () => { u.diet = ''; u.sin = []; closeSheet(); dispatch(); };
      $('[data-ok]', el).onclick = () => { closeSheet(); dispatch(); };
    } });
  let t; $('#q').oninput = (e) => { clearTimeout(t); t = setTimeout(() => { u.q = e.target.value; draw(); }, 250); };
  await draw();
}, { tab: '/' });


/* ---------- Modo "Preparar receta" (paso a paso a pantalla completa) ---------- */
const fmtN = (q) => String(Math.round(q * 10) / 10).replace('.', ',');
function stepChips(m) {
  const out = [];
  if (!m) return out;
  if (m.fire) out.push({ ic: 'flame', txt: 'Fuego ' + m.fire + (m.fire_guess ? ' (sugerido)' : '') });
  if (m.temp) out.push({ ic: 'flame', txt: m.temp + ' °C' });
  if (m.tool && m.tool !== 'sartén' && m.tool !== 'olla') out.push({ ic: 'utensils', txt: cap(m.tool) });
  if (m.min) out.push({ ic: 'clock', txt: fmtN(m.min) + (m.max ? '–' + fmtN(m.max) : '') + ' min' });
  return out;
}
function cookMode(r) {
  const steps = r.steps.slice(), total = steps.length + 1; // +1: pantalla final
  let i = 0, timer = null, wake = null;
  const root = document.createElement('div');
  root.className = 'cook'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', 'Preparar ' + r.title);
  const mk = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const ico = (n) => { const w = document.createElement('span'); w.innerHTML = icon(n).__raw; return w.firstChild; };
  const close = mk('button', 'cook-x'); close.type = 'button'; close.setAttribute('aria-label', 'Salir'); close.appendChild(ico('x'));
  const prog = mk('div', 'cook-prog'); prog.setAttribute('aria-hidden', 'true'); const bar = mk('i'); prog.appendChild(bar);
  const count = mk('div', 'cook-count');
  const body = mk('div', 'cook-body'); body.setAttribute('aria-live', 'polite');
  const prev = mk('button', 'cook-nav cook-prev'); prev.type = 'button'; prev.setAttribute('aria-label', 'Paso anterior'); prev.appendChild(ico('back'));
  const next = mk('button', 'cook-nav cook-next'); next.type = 'button';
  root.append(close, count, prog, body, prev, next);
  document.body.appendChild(root); document.body.style.overflow = 'hidden';
  try { navigator.wakeLock && navigator.wakeLock.request('screen').then((w) => (wake = w)).catch(() => {}); } catch (e) {}

  const stopTimer = () => { clearInterval(timer); timer = null; };
  const fmt = (s) => String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
  const finish = () => {
    body.append(mk('div', 'cook-emoji', '🍽️'), mk('h2', 'cook-text', '¡Que aproveche!'), mk('p', 'cook-sub', r.title));
    if (!S.user) { const a = mk('a', 'cook-timer', 'Inicia sesión para apuntar tus recetas cocinadas'); a.href = '#/login'; a.onclick = () => exit(); body.appendChild(a); return; }
    const box = mk('div', 'cook-done');
    const lab = mk('label', 'cook-check'); const cb = mk('input'); cb.type = 'checkbox'; cb.checked = true; lab.append(cb, ' Añadirla a mi diario de hoy'); 
    const sel = mk('select'); sel.setAttribute('aria-label', 'Momento del día'); SLOTS.forEach((s) => { const o = mk('option', null, cap(s)); o.value = s; if (s === r.meal) o.selected = true; sel.appendChild(o); });
    const btn = mk('button', 'cook-timer'); btn.type = 'button'; btn.appendChild(ico('check')); btn.append(' ¡La he cocinado!');
    btn.onclick = async () => {
      btn.disabled = true;
      try { await api('POST', `/recipes/${r.id}/cooked`, { log: cb.checked, slot: sel.value, servings: 1 }); toast(cb.checked ? '¡Cocinada y apuntada en tu diario!' : '¡Cocinada!'); exit(); }
      catch (e) { btn.disabled = false; fail(e); }
    };
    box.append(lab, sel, btn); body.appendChild(box);
  };
  const render = () => {
    stopTimer(); body.innerHTML = '';
    bar.style.width = ((i + 1) / total * 100) + '%';
    prev.style.visibility = i === 0 ? 'hidden' : 'visible';
    const last = i === steps.length;
    next.setAttribute('aria-label', last ? 'Cerrar' : 'Siguiente paso');
    next.innerHTML = ''; next.appendChild(ico(last ? 'check' : 'back'));
    if (!last) next.firstChild.style.transform = 'rotate(180deg)';
    if (last) { count.textContent = '¡Listo!'; finish(); return; }
    count.textContent = 'Paso ' + (i + 1) + ' de ' + steps.length;
    body.appendChild(mk('p', 'cook-text', steps[i]));
    const m = r.step_meta && r.step_meta[i], chips = stepChips(m);
    if (chips.length) { const row = mk('div', 'cook-chips'); chips.forEach((c) => { const ch = mk('span', 'cook-chip'); ch.appendChild(ico(c.ic)); ch.append(' ' + c.txt); row.appendChild(ch); }); body.appendChild(row); }
    const secs = m && m.min ? Math.round((m.max || m.min) * 60) : 0;
    if (secs) {
      let left = secs;
      const tb = mk('button', 'cook-timer'); tb.type = 'button';
      const label = () => { tb.textContent = ''; tb.appendChild(ico('clock')); tb.append(' ' + (timer ? fmt(left) : 'Iniciar temporizador ' + fmt(left))); };
      label();
      tb.onclick = () => {
        if (timer) { stopTimer(); left = secs; label(); return; }
        timer = setInterval(() => { left--; if (left <= 0) { stopTimer(); tb.textContent = '¡Tiempo!'; try { navigator.vibrate && navigator.vibrate([300, 150, 300]); } catch (e) {} } else label(); }, 1000);
        label();
      };
      body.appendChild(tb);
    }
  };
  const key = (e) => { if (e.target.closest && e.target.closest('select,input')) return; if (e.key === 'Escape') exit(); else if (e.key === 'ArrowRight') go1(1); else if (e.key === 'ArrowLeft') go1(-1); };
  const exit = () => { stopTimer(); try { wake && wake.release(); } catch (e) {} document.removeEventListener('keydown', key); root.remove(); document.body.style.overflow = ''; };
  const go1 = (d) => { const n = i + d; if (n < 0) return; if (n >= total) return exit(); i = n; render(); };
  document.addEventListener('keydown', key);
  close.onclick = exit; next.onclick = () => go1(1); prev.onclick = () => go1(-1);
  render(); next.focus();
}

/* ---------- Receta ---------- */
function addToDiarySheet(r, day) {
  if (!S.user) return go('/login');
  openSheet(h`<h2>Añadir al diario</h2><p class="muted small" style="margin:2px 0 12px">${r.title}</p>
    <form id="df"><div class="field"><label for="dsl">Momento</label><select id="dsl">${SLOTS.map((s) => h`<option value="${s}" ${s === r.meal ? raw('selected') : ''}>${cap(s)}</option>`)}</select></div>
    <div class="field"><label for="dsv">Raciones</label><input id="dsv" type="number" min="0.25" max="20" step="0.25" value="1" inputmode="decimal"></div>
    <p class="small muted" id="dk"></p><button class="btn primary block">Añadir</button></form>`, { mount: (el) => {
      const upd = () => { $('#dk', el).textContent = r.kcal ? `≈ ${Math.round(r.kcal * (+$('#dsv', el).value || 1))} kcal` : ''; };
      $('#dsv', el).oninput = upd; upd();
      $('#df', el).onsubmit = async (e) => { e.preventDefault(); try { await api('POST', '/diary', { date: day || localToday(), slot: $('#dsl', el).value, recipe_id: r.id, servings: +$('#dsv', el).value || 1 }); closeSheet(); toast('Añadida a tu diario'); } catch (er) { fail(er); } };
    } });
}
const timeAgo = (iso) => { const d = new Date(iso.replace(' ', 'T') + 'Z'), m = Math.round((Date.now() - d) / 60000); return m < 1 ? 'ahora' : m < 60 ? `hace ${m} min` : m < 1440 ? `hace ${Math.round(m / 60)} h` : d.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' }); };
route(/^\/recipe\/(\d+)$/, async (id) => {
  const { recipe: r } = await api('GET', '/recipes/' + id);
  const mine = S.user && r.author && r.author.id === S.user.id;
  const base = r.servings || 1; let n = base;
  const starRow = (k) => h`<div class="stars big" role="radiogroup" aria-label="Tu valoración">${[1, 2, 3, 4, 5].map((i) => h`<button role="radio" aria-checked="${k === i}" data-star="${i}" aria-label="${i} ${i === 1 ? 'estrella' : 'estrellas'}">${icon('star', i <= k ? 'on' : '')}</button>`)}</div>`;
  const ingList = () => r.ingredients.map((i, idx) => { const sb = r.subs && r.subs[idx], bad = sb && (sb.flags.length || sb.diet_conflict);
    return h`<li class="${bad ? 'warn' : ''}"><span>${bad ? '⚠️ ' : ''}${i.name}</span><span class="muted">${i.qty != null ? fmtN(i.qty * n / base) : ''} ${i.unit}</span>${sb && sb.alts.length ? h`<button class="sub-btn" data-sub="${idx}" aria-label="Ver alternativas a ${i.name}" title="Alternativas">${icon('swap')}</button>` : ''}</li>`; });
  const cf = r.conflicts;
  const cfMsg = cf ? [cf.allergens.length ? `contiene ${cf.allergens.join(', ')}, que tienes marcado en tu perfil` : '', cf.diet ? `no encaja con tu dieta (${DIET_LABEL[cf.diet].toLowerCase()})` : '', cf.avoid.length ? `lleva ${cf.avoid.join(', ')}, que evitas` : ''].filter(Boolean).join('; ') : '';
  setApp(layout(h`
    <div class="hero">${photo(r, true)}</div>
    <div class="row" style="align-items:center;flex:none"><span class="tag fit" style="position:static;flex:none;${r.section === 'cheat' ? 'background:#000;color:#fff' : ''}">${r.section === 'fit' ? 'Fit' : 'Cheet Meal'}</span><span class="muted small" style="text-transform:capitalize;flex:1">${r.meal}${r.time_min ? ' · ' + r.time_min + ' min' : ''}${r.servings > 1 ? ' · ' + r.servings + ' raciones' : ''}</span>
      <button class="btn sm ${r.saved ? 'dark' : ''}" id="save" style="flex:none">${icon('bookmark')} ${r.saved ? 'Guardada' : 'Guardar'}</button></div>
    <h1 style="margin:10px 0 6px">${r.title}</h1>
    <div class="meta" style="margin:0 0 8px">${stars(r.rating, r.rating_count)}${r.author ? h`<span>por @${r.author.username}</span>` : h`<span>Receta Meals</span>`}</div>
    ${cf ? h`<div class="banner warnb" role="alert"><span style="font-size:26px" aria-hidden="true">⚠️</span><span style="flex:1"><b>Ojo con esta receta</b><br><span class="small">Según tu perfil, ${cfMsg}. Mira las alternativas (⇄) en los ingredientes.</span></span></div>` : ''}
    <div class="chips" style="flex-wrap:wrap;padding-bottom:4px" aria-label="Dieta y alérgenos"><span class="chip static">${DIET_LABEL[r.diet] || 'Omnívora'}</span>${(r.allergens || []).map((a) => h`<span class="chip static allerg">Contiene ${a}</span>`)}</div>
    ${r.customized ? h`<div class="banner" style="margin-top:0"><span style="flex:1"><b>Esta es tu versión</b><br><span class="small">Editada el ${new Date(r.edited_at + 'Z').toLocaleDateString('es-ES')}. La original no ha cambiado.</span></span></div>` : ''}
    ${r.description ? h`<p>${r.description}</p>` : ''}
    ${r.saved ? h`<div class="row" style="margin-top:12px"><a class="btn sm" href="#/recipe/${r.id}/edit" style="flex:1">${icon('edit')} ${r.customized ? 'Seguir editando' : 'Editar mi versión'}</a>${r.customized ? h`<button class="btn sm" id="revert" style="flex:1">${icon('undo')} Revertir al original</button>` : ''}</div>` : ''}
    <div class="macros">${[['kcal', 'kcal'], ['protein', 'prot'], ['carbs', 'hidr'], ['fat', 'grasa']].map(([k, l]) => h`<div class="macro"><b>${r[k] ?? '–'}</b><span>${l}${k !== 'kcal' ? ' (g)' : ''}</span></div>`)}</div>
    ${S.user ? '' : h`<a class="banner" href="#/register" data-cta="cta_recipe" style="margin:8px 0"><span style="font-size:28px" aria-hidden="true">🧬</span><span style="flex:1"><b>Adapta esta receta a ti</b><br><span class="small">Crea tu cuenta gratis y calcula tus calorías y macros.</span></span></a>`}
    <p class="small muted" style="margin:-6px 0 4px">Valores por ración${r.macros_est ? h` <span class="macro-est" title="Calculado a partir de los ingredientes; puede variar">≈ estimado</span>` : ''} · clasificación de alérgenos orientativa</p>
    ${r.section === 'cheat' && r.fit_alt ? h`<a class="banner" href="#/recipe/${r.fit_alt.id}"><span style="font-size:34px">${r.fit_alt.emoji}</span><span style="flex:1"><b>¿Versión Fit?</b><br><span class="small">${r.fit_alt.title}${r.fit_alt.kcal ? ' · ' + r.fit_alt.kcal + ' kcal' : ''}</span></span>${icon('back', 'flip')}</a>` : ''}
    ${r.section === 'fit' && r.cheat_versions.length ? h`<div class="banner"><span style="flex:1"><b>¿Hoy toca capricho?</b>${r.cheat_versions.map((c) => h`<br><a class="small" href="#/recipe/${c.id}" style="text-decoration:underline">${c.emoji} ${c.title}</a>`)}</span></div>` : ''}
    <div class="ing-head"><h2 class="section-title" style="margin:22px 0 8px">Ingredientes</h2>
      <div class="stepper" role="group" aria-label="Raciones"><button type="button" id="sv-" aria-label="Menos raciones">−</button><span id="sv-n" aria-live="polite"><b>${n}</b> ${n === 1 ? 'ración' : 'raciones'}</span><button type="button" id="sv+" aria-label="Más raciones">+</button></div></div>
    <ul class="ing" id="ingl">${ingList()}</ul>
    <h2 class="section-title">Preparación</h2>
    ${r.steps.length ? h`<ol class="steps">${r.steps.map((s) => h`<li><span>${s}</span></li>`)}</ol>` : h`<p class="muted">Aún no tenemos los pasos de esta receta.${r.source_url ? ' Mira el vídeo original más abajo.' : ''}</p>`}
    ${r.steps.length ? h`<button class="btn primary block" id="cook" style="margin-top:14px">${icon('flame')} Preparar receta</button>` : ''}
    <button class="btn block" id="addlog" style="margin-top:8px">${icon('diary')} Añadir al diario</button>
    ${r.source_url ? h`<p class="small muted" style="margin-top:12px">Fuente original: <a href="${r.source_url}" rel="noopener noreferrer nofollow" target="_blank" style="text-decoration:underline">ver vídeo</a></p>` : ''}
    ${r.notes ? h`<h2 class="section-title">Mis notas</h2><p style="white-space:pre-wrap">${r.notes}</p>` : ''}
    ${r.original ? h`<details style="margin-top:18px"><summary style="cursor:pointer;font-weight:700">Ver la receta original</summary>
      <h3 class="section-title">${r.original.title}</h3><p class="small muted">${r.original.kcal ?? '–'} kcal · ${r.original.protein ?? '–'} g prot</p>
      <ul class="ing">${r.original.ingredients.map((i) => h`<li><span>${i.name}</span><span class="muted">${i.qty != null ? i.qty : ''} ${i.unit}</span></li>`)}</ul>
      <ol class="steps">${r.original.steps.map((x) => h`<li><span>${x}</span></li>`)}</ol></details>` : ''}
    <h2 class="section-title">Valórala</h2>
    <div id="rate">${mine ? h`<p class="muted">No puedes valorar tu propia receta.</p>` : S.user ? starRow(r.my_rating || 0) : h`<p class="muted"><a href="#/login" style="text-decoration:underline">Inicia sesión</a> para valorar.</p>`}</div>
    <h2 class="section-title">Comentarios y fotos</h2>
    ${S.user ? h`<form id="cmf" class="cm-form"><label class="sr-only" for="cmt">Tu comentario</label><textarea id="cmt" maxlength="600" rows="2" placeholder="¿Cómo te ha quedado? Cuéntalo o sube una foto"></textarea>
      <div class="row" style="align-items:center"><label class="btn sm" for="cmi" style="cursor:pointer;flex:none">${icon('camera')} Foto</label><input id="cmi" type="file" accept="image/jpeg,image/png,image/webp" class="sr-only"><span class="small muted" id="cmn" style="flex:1"></span><button class="btn sm primary" style="flex:none">Publicar</button></div></form>` : h`<p class="muted"><a href="#/login" style="text-decoration:underline">Inicia sesión</a> para comentar.</p>`}
    <div id="cml"><div class="spinner" role="status" aria-label="Cargando comentarios"></div></div>
    ${mine || (S.user && S.user.is_admin) ? h`<button class="btn block" id="del" style="margin-top:24px">${icon('trash')} Eliminar receta</button>` : ''}`, { back: true, tab: '/' }));
  $('.flip') && ($('.flip').style.transform = 'rotate(180deg)');
  // raciones y sustituciones
  const refresh = () => { $('#ingl').innerHTML = ingList().map((x) => x.__raw).join(''); $('#sv-n').innerHTML = `<b>${n}</b> ${n === 1 ? 'ración' : 'raciones'}`; };
  $('#sv-').onclick = () => { if (n > 1) { n--; refresh(); } };
  $('#sv\\+').onclick = () => { if (n < 20) { n++; refresh(); } };
  $('#ingl').onclick = (e) => {
    const b = e.target.closest('[data-sub]'); if (!b) return;
    const ing = r.ingredients[+b.dataset.sub], sb = r.subs[b.dataset.sub];
    openSheet(h`<h2>Alternativas</h2><p class="muted" style="margin:4px 0 12px">en lugar de <b>${ing.name}</b></p>
      ${sb.flags.length || sb.diet_conflict ? h`<p class="banner warnb small" style="margin-top:0">⚠️ ${sb.flags.length ? 'Contiene ' + sb.flags.join(', ') + ', que tienes en tu perfil.' : 'No encaja con tu dieta.'}</p>` : ''}
      ${sb.alts.length ? sb.alts.map((a) => h`<div class="list-card" style="cursor:default"><span style="font-size:22px" aria-hidden="true">${a.apt ? '✅' : '🔁'}</span><span class="grow"><b>${a.name}</b><br><span class="small muted">${a.note}${a.apt ? ' · encaja contigo' : ''}</span></span></div>`) : h`<p class="muted">No tenemos alternativas guardadas para este ingrediente.</p>`}
      <p class="small muted">Las equivalencias son orientativas: los macros pueden cambiar un poco.</p><button class="btn block" data-x>Cerrar</button>`, { mount: (el) => ($('[data-x]', el).onclick = closeSheet) });
  };
  const ck = $('#cook'); if (ck) ck.onclick = () => cookMode(r);
  $('#addlog').onclick = () => addToDiarySheet(r);
  $('#save').onclick = () => {
    if (!S.user) return go('/login');
    if (r.saved) (async () => { if (r.customized && !(await confirmSheet('¿Quitar de guardadas?', 'Tienes cambios personales en esta receta y se perderán. La receta original no se toca.', 'Quitar'))) return; api('DELETE', `/recipes/${r.id}/save`).then(() => { toast('Quitada de guardadas'); dispatch(); }).catch(fail); })();
    else pickCollection(r.id, dispatch);
  };
  $$('[data-star]').forEach((b) => (b.onclick = async () => {
    try { const { recipe } = await api('POST', `/recipes/${r.id}/rate`, { stars: +b.dataset.star }); toast('¡Gracias por valorar!'); r.my_rating = recipe.my_rating; dispatch(); } catch (e) { fail(e); }
  }));
  // comentarios
  const drawComments = async () => {
    try {
      const { comments } = await api('GET', `/recipes/${r.id}/comments`);
      $('#cml').innerHTML = comments.length ? comments.map((c) => h`<article class="cm"><div class="cm-h">${avatar(c.user, 32)}<span class="grow"><b>${c.user.display_name}</b> <span class="small muted">${timeAgo(c.created_at)}</span></span>${c.mine || (S.user && S.user.is_admin) ? h`<button class="icon-btn" data-dc="${c.id}" aria-label="Borrar comentario">${icon('trash')}</button>` : ''}</div>
        ${c.body ? h`<p>${c.body}</p>` : ''}${c.image ? h`<a href="${c.image}" target="_blank" rel="noopener"><img class="cm-img" src="${c.image}" alt="Foto de ${c.user.display_name}" loading="lazy"></a>` : ''}</article>`).map((x) => x.__raw).join('') : '<p class="muted small">Sé el primero en comentar y enseñar cómo te ha quedado.</p>';
      $$('[data-dc]').forEach((b) => (b.onclick = async () => { if (await confirmSheet('¿Borrar el comentario?', 'No se puede deshacer.')) { try { await api('DELETE', '/comments/' + b.dataset.dc); drawComments(); } catch (e) { fail(e); } } }));
    } catch (e) { $('#cml').innerHTML = `<p class="muted small">${esc(e.message)}</p>`; }
  };
  drawComments();
  const cmf = $('#cmf');
  if (cmf) {
    let blob = null;
    $('#cmi').onchange = async (e) => { const f = e.target.files[0]; if (!f) return; if (!['image/jpeg', 'image/png', 'image/webp'].includes(f.type)) { e.target.value = ''; return toast('Usa una imagen JPG, PNG o WebP'); } try { blob = await shrinkImage(f); $('#cmn').textContent = '📷 Foto lista'; } catch { toast('No se pudo leer esa imagen'); } };
    cmf.onsubmit = async (e) => {
      e.preventDefault();
      const fd = new FormData(); fd.append('body', $('#cmt').value); if (blob) fd.append('image', blob, 'foto.jpg');
      try { await api('POST', `/recipes/${r.id}/comments`, fd); $('#cmt').value = ''; blob = null; $('#cmn').textContent = ''; $('#cmi').value = ''; toast('Comentario publicado'); drawComments(); }
      catch (er) { if (er.code === 'unverified') verifySheet(); else fail(er); }
    };
  }
  const rv = $('#revert');
  if (rv) rv.onclick = async () => { if (await confirmSheet('¿Volver a la receta original?', 'Perderás tus cambios y tus notas. Tu lista de la compra y tus planings usarán la original.', 'Revertir')) { try { await api('DELETE', `/recipes/${r.id}/edit`); toast('Receta revertida al original'); dispatch(); } catch (e) { fail(e); } } };
  const del = $('#del');
  if (del) del.onclick = async () => { if (await confirmSheet('¿Seguro que quieres eliminarla?', `Se eliminará «${r.title}» para todos los usuarios.`)) { try { await api('DELETE', '/recipes/' + r.id); toast('Receta eliminada'); go('/saved'); } catch (e) { fail(e); } } };
}, { tab: '/' });

route(/^\/saved(?:\/(recetas|colecciones|planing))?(?:\/(\d+))?$/, async (tab = 'recetas', folder) => {
  const tabs = [['recetas', 'Recetas'], ['colecciones', 'Colecciones'], ['planing', 'Planing']];
  let inner;
  if (tab === 'recetas') {
    const { recipes } = await api('GET', '/saved');
    inner = recipes.length ? h`${viewBar()}<div class="grid v-${S.ui.view}">${recipes.map(recipeCard)}</div>` : h`<div class="empty"><div class="em">🔖</div><p>Aún no has guardado recetas.</p><p style="margin-top:14px"><a class="btn primary" href="#/">Explorar recetas</a></p></div>`;
  } else if (tab === 'colecciones') {
    const { collections } = await api('GET', '/collections');
    const cur = folder ? collections.find((c) => c.id === +folder) : null;
    const kids = collections.filter((c) => (cur ? c.parent_id === cur.id : !c.parent_id));
    const { recipes } = cur ? await api('GET', '/saved?collection_id=' + cur.id) : { recipes: [] };
    const crumbs = []; for (let c = cur; c; c = collections.find((x) => x.id === c.parent_id)) crumbs.unshift(c);
    inner = h`
      <p class="small muted" style="margin-bottom:10px"><a href="#/saved/colecciones" style="text-decoration:underline">Colecciones</a>${crumbs.map((c) => h` / <a href="#/saved/colecciones/${c.id}" style="text-decoration:underline">${c.name}</a>`)}</p>
      ${kids.map((c) => h`<a class="list-card" href="#/saved/colecciones/${c.id}">${icon('folder')}<span class="grow"><b>${c.name}</b><br><span class="small muted">${c.recipes} recetas · ${c.folders} carpetas</span></span></a>`)}
      ${cur && recipes.length ? h`${viewBar()}<div class="grid v-${S.ui.view}" style="margin-bottom:12px">${recipes.map(recipeCard)}</div>` : ''}
      ${!kids.length && !recipes.length ? h`<div class="empty"><div class="em">📁</div><p>${cur ? 'Carpeta vacía' : 'Crea tu primera colección'}</p></div>` : ''}
      <div class="row"><button class="btn primary" id="newc">${icon('plus')} Nueva carpeta</button>${cur ? h`<button class="btn" id="delc">${icon('trash')} Eliminar</button>` : ''}</div>`;
  } else {
    const { plans } = await api('GET', '/plans');
    inner = h`${plans.map((p) => h`<a class="list-card" href="#/plan/${p.id}">${icon('calendar')}<span class="grow"><b>${p.name}</b><br><span class="small muted">${{ user: 'Hecho por ti', algorithm: 'Algoritmo', ai: 'IA' }[p.mode]} · ${p.kcal_target} kcal/día</span></span></a>`)}
      ${!plans.length ? h`<div class="empty"><div class="em">🗓️</div><p>Crea tu primer planing semanal.</p></div>` : ''}
      <button class="btn primary block" id="newp">${icon('plus')} Nuevo planing</button>`;
  }
  setApp(layout(h`<div class="seg" role="tablist">${tabs.map(([k, l]) => h`<button role="tab" data-t="${k}" aria-selected="${tab === k}">${l}</button>`)}</div><div style="margin-top:16px">${inner}</div>`, { title: 'Mis recetas', tab: '/saved', right: h`<a class="btn sm primary" href="#/upload">${icon('plus')} Subir receta</a>` }));
  $$('[data-t]').forEach((b) => (b.onclick = () => go('/saved/' + b.dataset.t)));
  bindSaves($('main'), () => setTimeout(dispatch, 150));
  const nc = $('#newc');
  if (nc) nc.onclick = () => openSheet(h`<h2>Nueva carpeta</h2><form id="nf" style="margin-top:14px"><div class="field"><label for="nn">Nombre</label><input id="nn" maxlength="40" required></div><button class="btn primary block">Crear</button></form>`, {
    mount: (el) => ($('#nf', el).onsubmit = async (e) => { e.preventDefault(); try { await api('POST', '/collections', { name: $('#nn').value, parent_id: folder || null }); closeSheet(); dispatch(); } catch (er) { fail(er); } }) });
  const dc = $('#delc');
  if (dc) dc.onclick = async () => { if (await confirmSheet('¿Seguro que quieres eliminarla?', 'Se eliminará la colección y sus subcarpetas. Las recetas seguirán guardadas.')) { try { await api('DELETE', '/collections/' + folder); go('/saved/colecciones'); } catch (e) { fail(e); } } };
  const np = $('#newp');
  if (np) np.onclick = newPlanSheet;
}, { auth: true, tab: '/saved' });

function newPlanSheet() {
  openSheet(h`<h2>Nuevo planing</h2><form id="pf" style="margin-top:14px">
    <div class="field"><label for="pn">Nombre</label><input id="pn" maxlength="60" value="Semana ${new Date().toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })}"></div>
    <div class="field"><label>¿Quién lo organiza?</label><div class="chips" style="flex-wrap:wrap">${[['user', 'Yo mismo'], ['algorithm', 'Algoritmo'], ['ai', 'IA']].map(([k, l]) => h`<button type="button" class="chip" data-mode="${k}" aria-pressed="${k === 'algorithm'}">${l}</button>`)}</div></div>
    <div class="field"><label for="pk">Calorías por día</label><input id="pk" type="number" min="800" max="6000" value="${S.user.calories}"></div>
    <label class="check"><input type="checkbox" id="pc" style="width:auto"> Incluir un Cheet Meal el domingo</label>
    <button class="btn primary block" style="margin-top:10px">Crear planing</button></form>`, {
    mount: (el) => {
      let mode = 'algorithm';
      $$('[data-mode]', el).forEach((b) => (b.onclick = () => { mode = b.dataset.mode; $$('[data-mode]', el).forEach((x) => x.setAttribute('aria-pressed', x === b)); }));
      $('#pf', el).onsubmit = async (e) => {
        e.preventDefault();
        try { const r = await api('POST', '/plans', { name: $('#pn').value, mode, kcal: $('#pk').value, cheat: $('#pc').checked }); closeSheet(); if (r.ai_fallback) toast('IA no disponible: lo he organizado con el algoritmo'); go('/plan/' + r.id); }
        catch (er) { if (er.status === 402) { closeSheet(); proNudge(er.message); } else fail(er); }
      };
    } });
}
const proNudge = (msg) => openSheet(h`<h2>Pásate a PRO</h2><p class="muted" style="margin:8px 0 16px">${msg}</p><a class="btn pay block" href="#/pro">Ver PRO</a><button class="btn block" style="margin-top:8px" data-close>Ahora no</button>`, { center: true, mount: (el) => ($('[data-close]', el).onclick = closeSheet) });

/* ---------- Planing ---------- */
const DAYS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'], SLOTS = ['desayuno', 'comida', 'cena', 'snack'];
route(/^\/plan\/(\d+)$/, async (id) => {
  const { plan } = await api('GET', '/plans/' + id);
  const avg = Math.round(plan.days.reduce((s, d) => s + d.kcal, 0) / 7);
  setApp(layout(h`
    <p class="muted small" style="margin:-6px 0 12px">${{ user: 'Hecho por ti', algorithm: 'Organizado por algoritmo', ai: 'Organizado por IA' }[plan.mode]} · objetivo ${plan.kcal_target} kcal · media ${avg} kcal</p>
    <div class="row" style="margin-bottom:14px"><button class="btn primary" id="shop">${icon('cart')} Lista de la compra</button><button class="btn" id="delp">${icon('trash')} Eliminar</button></div>
    <div class="week">${plan.days.map((d) => h`<section class="day" aria-label="${DAYS[d.day]}"><header><h3>${DAYS[d.day]}</h3><span class="small muted">${d.kcal} kcal · ${d.protein} g prot</span></header>
      ${SLOTS.map((s) => { const it = d.items.find((i) => i.slot === s); return h`<div class="slotrow"><button class="slot" data-day="${d.day}" data-slot="${s}"><span class="lab">${s}</span>${it ? h`<span class="em">${it.emoji}</span><span style="flex:1"><b>${it.title}</b><br><span class="small muted">${it.kcal || '–'} kcal</span></span>` : h`<span class="add">+ Añadir</span>`}</button>${it ? h`<button class="regen" data-rd="${d.day}" data-rs="${s}" aria-label="Cambiar ${s} del ${DAYS[d.day]} por otra receta parecida" title="Cambiar por otra parecida">${icon('refresh')}</button>` : ''}</div>`; })}</section>`)}</div>`, { title: plan.name, back: true, tab: '/saved' }));
  $$('.slot').forEach((b) => (b.onclick = () => slotPicker(plan.id, +b.dataset.day, b.dataset.slot)));
  $$('[data-rd]').forEach((b) => (b.onclick = async () => { b.disabled = true; try { const r = await api('POST', `/plans/${plan.id}/regenerate`, { day: +b.dataset.rd, slot: b.dataset.rs }); toast('Ahora: ' + r.picked); dispatch(); } catch (e) { b.disabled = false; fail(e); } }));
  $('#delp').onclick = async () => { if (await confirmSheet('¿Seguro que quieres eliminarlo?', `Se eliminará «${plan.name}» y su lista de la compra.`)) { try { await api('DELETE', '/plans/' + plan.id); go('/saved/planing'); } catch (e) { fail(e); } } };
  $('#shop').onclick = () => shoppingSheet(plan);
}, { auth: true, tab: '/saved' });

async function slotPicker(planId, day, slot) {
  const { recipes } = await api('GET', '/recipes?meal=' + slot + '&sort=rating');
  const { recipes: saved } = await api('GET', '/saved');
  const ids = new Set(saved.map((r) => r.id));
  const list = [...recipes.filter((r) => ids.has(r.id)), ...recipes.filter((r) => !ids.has(r.id))];
  openSheet(h`<h2>${DAYS[day]} · ${slot}</h2><div id="pl" style="margin-top:12px">${list.map((r) => h`<button class="list-card" data-r="${r.id}"><span style="font-size:28px">${r.emoji}</span><span class="grow"><b>${r.title}</b><br><span class="small muted">${r.section === 'cheat' ? 'Cheet Meal · ' : ''}${r.kcal || '–'} kcal${ids.has(r.id) ? ' · guardada' : ''}</span></span></button>`)}
    ${!list.length ? h`<p class="muted">No hay recetas para este momento del día.</p>` : ''}</div>
    <button class="btn block" data-rm style="margin-top:8px">Dejar vacío</button>`, {
    mount: (el) => {
      const set = async (rid) => { try { await api('PUT', `/plans/${planId}/items`, { day, slot, recipe_id: rid }); closeSheet(); dispatch(); } catch (e) { fail(e); } };
      $$('[data-r]', el).forEach((b) => (b.onclick = () => set(+b.dataset.r)));
      $('[data-rm]', el).onclick = () => set(null);
    } });
}
const AISLE_ICON = { 'Frutas y verduras': '🥬', 'Carnes y pescados': '🥩', 'Huevos y lácteos': '🥛', 'Panadería y pasta': '🍞', Despensa: '🥫' };
async function shoppingSheet(plan) {
  const { groups, total } = await api('GET', `/plans/${plan.id}/shopping`);
  const key = 'lm-shop-' + plan.id;
  let done = {}, hideDone = false; try { done = JSON.parse(localStorage.getItem(key) || '{}'); } catch {}
  const names = Object.keys(groups);
  const line = (i) => `${i.qty != null ? i.qty + ' ' : ''}${i.unit ? i.unit + ' de ' : ''}${i.name}`;
  const text = () => `🛒 ${plan.name}\n\n` + names.map((g) => `${AISLE_ICON[g] || ''} ${g}\n` + groups[g].filter((i) => !done[i.name + i.unit]).map((i) => `- ${line(i)}`).join('\n')).filter((b) => b.includes('\n-')).join('\n\n');
  openSheet(h`<h2>Lista de la compra</h2><p class="muted small" id="sp" style="margin:4px 0 6px"></p>
    <div class="xp mini" aria-hidden="true" style="margin-bottom:6px"><i id="sbar" style="width:0%"></i></div>
    <label class="check small"><input type="checkbox" id="hd" style="width:18px;height:18px"> Ocultar lo que ya he comprado</label>
    ${total ? names.map((g) => h`<section data-aisle="${g}"><h3 class="section-title"><span aria-hidden="true">${AISLE_ICON[g] || ''}</span> ${g}</h3>${groups[g].map((i) => { const k = i.name + i.unit; return h`<label class="check shop-it" data-it="${k}"><input type="checkbox" style="width:22px;height:22px;flex:none" data-k="${k}" ${done[k] ? raw('checked') : ''}><span>${line(i)}</span></label>`; })}</section>`) : h`<p class="muted">Añade recetas al planing para generar la lista.</p>`}
    <div class="row" style="margin-top:16px"><button class="btn" data-cp>${icon('check')} Copiar</button><button class="btn primary" data-sh>${icon('share')} Compartir</button></div>`, {
    mount: (el) => {
      const refresh = () => {
        const n = Object.values(done).filter(Boolean).length, have = names.reduce((a, g) => a + groups[g].filter((i) => done[i.name + i.unit]).length, 0);
        $('#sp', el).textContent = `${have} de ${total} comprados · ${plan.name}`; $('#sbar', el).style.width = (total ? Math.round(have / total * 100) : 0) + '%';
        $$('.shop-it', el).forEach((l) => { l.hidden = hideDone && !!done[l.dataset.it]; l.classList.toggle('is-done', !!done[l.dataset.it]); });
        $$('[data-aisle]', el).forEach((sec) => (sec.hidden = $$('.shop-it', sec).every((l) => l.hidden)));
      };
      $$('[data-k]', el).forEach((c) => (c.onchange = () => { done[c.dataset.k] = c.checked; try { localStorage.setItem(key, JSON.stringify(done)); } catch {} refresh(); }));
      $('#hd', el).onchange = (e) => { hideDone = e.target.checked; refresh(); };
      $('[data-cp]', el).onclick = () => navigator.clipboard?.writeText(text()).then(() => toast('Lista copiada'), () => toast('No se pudo copiar'));
      $('[data-sh]', el).onclick = async () => {
        const t = text();
        if (navigator.share) { try { await navigator.share({ title: 'Lista de la compra', text: t }); } catch {} }
        else window.open('https://wa.me/?text=' + encodeURIComponent(t), '_blank', 'noopener');
      };
      refresh();
    } });
}

/* ---------- Formulario de receta (subir y editar mi versión) ---------- */
const ingRowHTML = (i = {}) => h`<div class="ing-row"><input name="in" placeholder="Ingrediente" aria-label="Ingrediente" maxlength="80" value="${i.name || ''}"><input name="iq" type="number" step="any" min="0" placeholder="Cant." aria-label="Cantidad" value="${i.qty ?? ''}"><input name="iu" placeholder="g, ml…" aria-label="Unidad" maxlength="20" value="${i.unit || ''}"><button type="button" class="icon-btn" data-rm aria-label="Quitar">${icon('x')}</button></div>`.__raw;
const FIRE_OPTS = ['', 'muy bajo', 'bajo', 'medio-bajo', 'medio', 'medio-alto', 'alto'];
const stepRowHTML = (t = '', m = {}) => h`<div class="step-row"><div class="step-main"><textarea name="st" rows="2" placeholder="Describe el paso" aria-label="Paso" maxlength="600">${t}</textarea>
  <div class="step-meta"><label>Fuego <select name="sf" aria-label="Nivel de fuego">${FIRE_OPTS.map((o) => h`<option value="${o}" ${(m && !m.fire_guess ? m.fire : '') === o ? raw('selected') : ''}>${o || 'Automático'}</option>`)}</select></label>
  <label>Minutos <input name="sm" type="number" min="0" max="1440" step="any" inputmode="decimal" aria-label="Minutos" value="${m && m.min && !m.max ? m.min : ''}" placeholder="auto"></label></div></div>
  <button type="button" class="icon-btn" data-rm aria-label="Quitar">${icon('x')}</button></div>`.__raw;
function bindRecipeRows(f) {
  const rm = (e) => { const b = e.target.closest('[data-rm]'); if (b) b.parentElement.remove(); };
  $('#ings', f).onclick = rm; $('#sts', f).onclick = rm;
  $('#addi', f).onclick = () => $('#ings', f).insertAdjacentHTML('beforeend', ingRowHTML());
  $('#adds', f).onclick = () => $('#sts', f).insertAdjacentHTML('beforeend', stepRowHTML());
}
function collectRecipe(f) {
  const data = Object.fromEntries(new FormData(f).entries()); delete data.image;
  data.ingredients = $$('.ing-row', f).map((r) => ({ name: $('[name=in]', r).value, qty: $('[name=iq]', r).value, unit: $('[name=iu]', r).value }));
  const rows = $$('.step-row', f).filter((r) => $('[name=st]', r).value.trim());
  data.steps = rows.map((r) => $('[name=st]', r).value);
  data.step_meta = rows.map((r) => ({ fire: $('[name=sf]', r).value || null, min: $('[name=sm]', r).value ? +$('[name=sm]', r).value : null }));
  delete data.sf; delete data.sm; delete data.st;
  return data;
}
const numFields = (r = {}) => h`<div class="row"><div class="field"><label for="k">Kcal</label><input id="k" name="kcal" type="number" min="0" value="${r.kcal ?? ''}"></div><div class="field"><label for="p">Prot (g)</label><input id="p" name="protein" type="number" min="0" value="${r.protein ?? ''}"></div></div>
  <div class="row"><div class="field"><label for="c">Hidr (g)</label><input id="c" name="carbs" type="number" min="0" value="${r.carbs ?? ''}"></div><div class="field"><label for="f">Grasa (g)</label><input id="f" name="fat" type="number" min="0" value="${r.fat ?? ''}"></div></div>
  <div class="row"><div class="field"><label for="tm">Minutos</label><input id="tm" name="time_min" type="number" min="0" value="${r.time_min ?? ''}"></div><div class="field"><label for="sv">Raciones</label><input id="sv" name="servings" type="number" min="1" value="${r.servings ?? 1}"></div></div>`;

route(/^\/recipe\/(\d+)\/edit$/, async (id) => {
  const { recipe: r } = await api('GET', '/recipes/' + id);
  if (!r.saved) { toast('Guarda la receta para poder editarla'); return go('/recipe/' + id); }
  setApp(layout(h`<p class="muted small" style="margin:-6px 0 14px">Los cambios solo los ves tú. La receta original no se modifica y puedes volver a ella cuando quieras.</p>
    <form id="rf" novalidate><div id="err"></div>
    <div class="field"><label for="t">Título</label><input id="t" name="title" maxlength="120" value="${r.title}" required></div>
    <div class="field"><label for="d">Descripción</label><textarea id="d" name="description" maxlength="600">${r.description}</textarea></div>
    ${numFields(r)}
    <h3 class="section-title">Ingredientes</h3><div id="ings">${raw(r.ingredients.map(ingRowHTML).join(''))}</div><button type="button" class="btn sm" id="addi">${icon('plus')} Ingrediente</button>
    <h3 class="section-title">Pasos</h3><div id="sts">${raw(r.steps.map((t, i) => stepRowHTML(t, r.step_meta && r.step_meta[i])).join(''))}</div><button type="button" class="btn sm" id="adds">${icon('plus')} Paso</button>
    <h3 class="section-title">Mis notas</h3><div class="field"><label class="sr-only" for="n">Notas</label><textarea id="n" name="notes" maxlength="1000" placeholder="Ej.: con la mitad de sal, a mi hijo le encanta con queso…">${r.notes}</textarea></div>
    <button class="btn primary block" style="margin-top:14px" id="go">Guardar mi versión</button>
    ${r.customized ? h`<button type="button" class="btn block" id="revert" style="margin-top:8px">${icon('undo')} Revertir al original</button>` : ''}</form>`, { title: 'Editar mi versión', back: true, tab: '/saved' }));
  const f = $('#rf'); bindRecipeRows(f);
  f.onsubmit = async (e) => {
    e.preventDefault(); $('#go').disabled = true;
    try { await api('PUT', `/recipes/${id}/edit`, { ...collectRecipe(f), section: r.section }); toast('Tu versión está guardada'); go('/recipe/' + id); }
    catch (er) { $('#go').disabled = false; $('#err').innerHTML = `<div class="err" role="alert">${esc(er.message)}</div>`; window.scrollTo(0, 0); }
  };
  const rv = $('#revert');
  if (rv) rv.onclick = async () => { if (await confirmSheet('¿Volver a la receta original?', 'Perderás tus cambios y tus notas.', 'Revertir')) { try { await api('DELETE', `/recipes/${id}/edit`); toast('Receta revertida al original'); go('/recipe/' + id); } catch (e) { fail(e); } } };
}, { auth: true, tab: '/saved' });

/* ---------- Subir receta ---------- */
function verifySheet() {
  openSheet(h`<h2>Verifica tu email</h2><p class="muted" style="margin:8px 0 16px">Te hemos enviado un enlace a <b>${S.user.email}</b>. Púlsalo y ya podrás subir recetas.</p>
    <button class="btn primary block" data-re>Reenviar email</button><button class="btn block" style="margin-top:8px" data-close>Cerrar</button>`, { center: true, mount: (el) => {
      $('[data-close]', el).onclick = closeSheet;
      $('[data-re]', el).onclick = async () => { try { await api('POST', '/auth/resend-verification'); toast('Email enviado'); closeSheet(); } catch (e) { fail(e); } };
    } });
}
async function shrinkImage(file, max = 1600) { // reduce la foto en el navegador: sube rápido y nunca pasa de 5 MB
  const url = URL.createObjectURL(file), img = new Image();
  await new Promise((ok, ko) => { img.onload = ok; img.onerror = ko; img.src = url; });
  const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas');
  c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
  return new Promise((res, ko) => c.toBlob((b) => (b ? res(b) : ko(new Error('blob'))), 'image/jpeg', .85));
}
route(/^\/upload$/, async () => {
  const { recipes: fits } = await api('GET', '/recipes?section=fit');
  setApp(layout(h`<form id="rf" novalidate><div id="err"></div>
    <div class="field"><span class="lbl" id="phl">Foto de la receta <span class="muted">(opcional)</span></span>
      <input id="ph" type="file" accept="image/jpeg,image/png,image/webp" class="sr-only" aria-labelledby="phl">
      <label for="ph" class="photo-drop" id="drop"><img id="pv" alt="Vista previa de tu foto" hidden><span class="pd-empty">${icon('camera')}<b>Añadir foto</b><small>Hazla ahora o elige una de tu galería · JPG, PNG o WebP</small></span></label>
      <div class="row" id="phbtns" hidden style="margin-top:8px"><label for="ph" class="btn sm" style="flex:1;cursor:pointer">${icon('camera')} Cambiar foto</label><button type="button" class="btn sm" id="phrm" style="flex:1">${icon('trash')} Quitar</button></div></div>
    <div class="field"><label for="t">Título</label><input id="t" name="title" maxlength="120" required></div>
    <div class="row"><div class="field"><label for="s">Sección</label><select id="s" name="section"><option value="fit">Fit</option><option value="cheat">Cheet Meal</option></select></div>
      <div class="field"><label for="m">Momento</label><select id="m" name="meal">${SLOTS.map((s) => h`<option value="${s}" ${s === 'comida' ? raw('selected') : ''}>${s[0].toUpperCase() + s.slice(1)}</option>`)}</select></div></div>
    <div class="field" id="altf" style="display:none"><label for="alt">Alternativa Fit (opcional)</label><select id="alt" name="fit_alt_id"><option value="">Ninguna</option>${fits.map((f) => h`<option value="${f.id}">${f.title}</option>`)}</select></div>
    <div class="field"><label for="d">Descripción</label><textarea id="d" name="description" maxlength="600"></textarea></div>
    ${numFields()}
    <h3 class="section-title">Ingredientes</h3><div id="ings">${raw(ingRowHTML() + ingRowHTML() + ingRowHTML())}</div><button type="button" class="btn sm" id="addi">${icon('plus')} Ingrediente</button>
    <h3 class="section-title">Pasos</h3><div id="sts">${raw(stepRowHTML() + stepRowHTML())}</div><button type="button" class="btn sm" id="adds">${icon('plus')} Paso</button>
    <button class="btn primary block" style="margin-top:22px" id="go">Publicar receta</button></form>`, { title: 'Subir receta', tab: '/upload' }));
  const f = $('#rf'); bindRecipeRows(f);
  $('#s').onchange = (e) => ($('#altf').style.display = e.target.value === 'cheat' ? '' : 'none');
  let photoBlob = null;
  const showPhoto = () => { const on = !!photoBlob; $('#pv').hidden = !on; $('#drop').classList.toggle('has', on); $('#phbtns').hidden = !on; };
  $('#phrm').onclick = () => { photoBlob = null; $('#ph').value = ''; $('#pv').removeAttribute('src'); showPhoto(); };
  $('#ph').onchange = async (e) => {
    const file = e.target.files[0]; if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) { e.target.value = ''; return toast('Usa una imagen JPG, PNG o WebP'); }
    try { photoBlob = await shrinkImage(file); $('#pv').src = URL.createObjectURL(photoBlob); showPhoto(); }
    catch (er) { e.target.value = ''; toast('No se pudo leer esa imagen'); }
  };
  f.onsubmit = async (e) => {
    e.preventDefault();
    const data = collectRecipe(f);
    const fd = new FormData(); fd.append('data', JSON.stringify(data));
    if (photoBlob) fd.append('image', photoBlob, 'receta.jpg');
    $('#go').disabled = true;
    try { const { id } = await api('POST', '/recipes', fd); toast('¡Receta publicada!'); go('/recipe/' + id); }
    catch (er) { $('#go').disabled = false; if (er.code === 'unverified') verifySheet(); else if (er.status === 402) proNudge(er.message); else { $('#err').innerHTML = `<div class="err" role="alert">${esc(er.message)}</div>`; window.scrollTo(0, 0); fail(er); } }
  };
}, { auth: true, tab: '/saved' });

/* ---------- PRO ---------- */
route(/^\/pro$/, async () => {
  const u = S.user; let plan = 'anual';
  const perks = ['Planings ilimitados', 'Sube todas las recetas que quieras', 'Lista de la compra con IA sin límite', 'Colecciones que se organizan solas', 'Sin anuncios y con novedades antes'];
  setApp(layout(h`<div style="text-align:center;margin:10px 0 18px"><h1>Cocina sin límites</h1><p style="color:var(--verde);font-family:var(--f-titulos);font-size:22px;text-transform:uppercase;margin-top:6px">1 semana gratis</p></div>
    <div class="card" style="padding:16px;margin-bottom:14px"><p><b>Todo lo de Meals, sin límites</b></p>${perks.map((p) => h`<div class="check">${icon('check')}<span>${p}</span></div>`)}</div>
    <div class="row" role="group" aria-label="Plan">${[['mensual', 'Mensual', '4,99 €'], ['anual', 'Anual', '29,99 €']].map(([k, l, p]) => h`<button class="price" data-p="${k}" aria-pressed="${k === 'anual'}"><span class="small muted">${l}</span><b>${p}</b></button>`)}</div>
    ${u && u.pro ? h`<p class="banner"><b>Eres PRO</b> · hasta el ${new Date(u.pro_until + 'Z').toLocaleDateString('es-ES')}</p>` : h`<button class="btn pay block" id="trial" style="margin-top:14px">Prueba por 0,00 €</button><p class="small muted" style="margin-top:8px;text-align:center">Precios de ejemplo. El cobro real se activará al conectar la pasarela de pago.</p>`}`, { title: 'PRO', tab: '/pro' }));
  $$('[data-p]').forEach((b) => (b.onclick = () => { plan = b.dataset.p; $$('[data-p]').forEach((x) => x.setAttribute('aria-pressed', x === b)); }));
  const t = $('#trial');
  if (t) t.onclick = async () => { if (!S.user) return go('/login'); try { const r = await api('POST', '/pro/trial'); S.user = r.user; toast('¡Semana PRO activada!'); dispatch(); } catch (e) { fail(e); } };
}, { tab: '/pro' });

/* ---------- Mi cuenta ---------- */
route(/^\/me$/, async () => {
  const { user: u } = await api('GET', '/me'); S.user = u;
  const { recipes: mine } = await api('GET', '/recipes?mine=1&sort=recent');
  const st = u.stats, nx = st.next;
  const frac = (v, a, b) => Math.max(0, Math.min(1, (v - a) / (b - a || 1)));
  const dayF = nx ? frac(st.days, st.base.days, nx.days) : 1, useF = nx ? frac(st.uses, st.base.uses, nx.uses) : 1;
  const pct = Math.round(Math.min(dayF, useF) * 100); // hacen falta las dos cosas: manda la que va más atrás
  setApp(layout(h`
    <div style="display:flex;flex-direction:column;align-items:center;margin:6px 0 10px;position:relative">
      <div style="position:relative">${avatar(u, 96)}<label class="icon-btn" style="position:absolute;right:-6px;bottom:-6px;background:var(--negro);color:#fff;cursor:pointer" aria-label="Cambiar foto">${icon('camera')}<input type="file" id="av" accept="image/jpeg,image/png,image/webp" class="sr-only"></label></div>
      <h2 style="margin-top:10px">${u.display_name}</h2><span class="muted small">@${u.username}</span>
      ${u.avatar ? h`<button class="small muted" id="rmav" style="text-decoration:underline;margin-top:4px">Quitar foto</button>` : ''}</div>
    ${u.email_verified ? '' : h`<div class="banner"><span style="flex:1"><b>Verifica tu email</b><br><span class="small">Hace falta para subir recetas.</span></span><button class="btn sm dark" id="vr">Reenviar</button></div>`}
    <button class="level" id="lvbox" aria-haspopup="dialog" aria-label="Nivel ${st.level}. Ver progreso hasta el siguiente nivel"><span class="small">NIVEL ${st.levelIndex + 1}${u.pro ? ' · PRO' : ''}</span><div class="display">${st.level}.</div>
      <div class="bar" aria-hidden="true"><i style="width:${pct}%"></i></div><span class="small">${nx ? 'Siguiente: ' + nx.name + ' · ' + pct + '%' : 'Nivel máximo'}</span><span class="level-go small" aria-hidden="true">Ver progreso ${icon('back', 'flip')}</span></button>
    <div class="stats">${[[st.saved, 'Recetas guardadas'], [st.uploaded, 'Recetas subidas'], [st.collections, 'Colecciones'], [st.plans, 'Planings'], [st.ratings, 'Valoraciones'], [st.days, 'Días en la app']].map(([n, l]) => h`<div class="stat"><b>${n}</b><span>${l}</span></div>`)}</div>
    <div id="me-extra"></div>
    <h2 class="section-title">Mis datos</h2>
    <form id="pf"><div class="chips" role="group" aria-label="Objetivo" style="flex-wrap:wrap">${['perder grasa', 'mantener', 'ganar músculo'].map((g) => h`<button type="button" class="chip" data-goal="${g}" aria-pressed="${u.goal === g}">${g[0].toUpperCase() + g.slice(1)}</button>`)}</div>
      <div class="field"><label for="dn">Nombre</label><input id="dn" value="${u.display_name}" maxlength="40"></div>
      <div class="field"><label for="cal">Calorías al día</label><input id="cal" type="number" min="800" max="6000" value="${u.calories}"></div>
      <div class="field"><label for="al">Otros alimentos que evitas (separados por comas)</label><input id="al" value="${u.allergies}" maxlength="200"></div>
      <button class="btn primary block">Guardar cambios</button></form>
    <h2 class="section-title">Mis recetas subidas</h2>
    ${mine.length ? h`${viewBar()}<div class="grid v-${S.ui.view}">${mine.map(recipeCard)}</div>` : h`<p class="muted">Aún no has subido ninguna. <a href="#/upload" style="text-decoration:underline">Sube la primera</a>.</p>`}
    <div style="margin-top:28px;display:grid;gap:8px"><button class="btn block" id="out">${icon('logout')} Cerrar sesión</button><button class="small muted" id="delacc" style="text-decoration:underline;padding:10px">Eliminar cuenta</button></div>`, { title: 'Mi cuenta', tab: '/me' }));
  bindSaves($('main'));
  if (typeof mountMeExtra === 'function') mountMeExtra(u);
  $('.level .flip') && ($('.level .flip').style.transform = 'rotate(180deg)');
  $('#lvbox').onclick = () => openSheet(h`<h2 id="lvt">Nivel ${st.level}</h2><p class="muted small" style="margin:2px 0 14px">${nx ? 'Para subir a ' + nx.name + ' necesitas cumplir las dos barras.' : 'Has llegado al nivel más alto. ¡Leyenda!'}</p>
    <div class="xp" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}" aria-label="Progreso hasta ${nx ? nx.name : 'el máximo'}"><i style="width:${pct}%"></i></div>
    <div class="xp-ends small"><span>${st.level}</span><b>${pct}%</b><span>${nx ? nx.name : '★'}</span></div>
    ${nx ? h`<div class="xp-sub">
      <div><div class="xp-sub-h"><span>Días en la app</span><b>${st.days} / ${nx.days}</b></div><div class="xp mini" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(dayF * 100)}" aria-label="Días"><i style="width:${Math.round(dayF * 100)}%"></i></div><span class="small muted">${st.days >= nx.days ? '¡Completado!' : 'Te faltan ' + (nx.days - st.days) + ' días'}</span></div>
      <div><div class="xp-sub-h"><span>Usos</span><b>${st.uses} / ${nx.uses}</b></div><div class="xp mini" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(useF * 100)}" aria-label="Usos"><i style="width:${Math.round(useF * 100)}%"></i></div><span class="small muted">${st.uses >= nx.uses ? '¡Completado!' : 'Te faltan ' + (nx.uses - st.uses) + ' usos'}</span></div>
    </div><p class="small muted" style="margin-top:12px">Cuentan como uso: guardar, subir o valorar recetas, crear colecciones y planings.</p>` : ''}
    <ol class="ladder" aria-label="Niveles">${st.levels.map((l, i) => h`<li class="${i < st.levelIndex ? 'done' : i === st.levelIndex ? 'now' : ''}" ${i === st.levelIndex ? raw('aria-current="step"') : ''}><span class="dot">${i < st.levelIndex ? icon('check') : i + 1}</span><span><b>${l.name}</b><br><span class="small muted">${i === 0 ? 'Al registrarte' : l.days + ' días y ' + l.uses + ' usos'}</span></span></li>`)}</ol>
    <button class="btn block" data-x style="margin-top:14px">Cerrar</button>`, { mount: (el) => { el.setAttribute('aria-labelledby', 'lvt'); $('[data-x]', el).onclick = closeSheet; } });
  const vr = $('#vr'); if (vr) vr.onclick = async () => { try { await api('POST', '/auth/resend-verification'); toast('Te lo hemos enviado de nuevo'); } catch (e) { fail(e); } };
  let goal = u.goal;
  $$('[data-goal]').forEach((b) => (b.onclick = () => { goal = b.dataset.goal; $$('[data-goal]').forEach((x) => x.setAttribute('aria-pressed', x === b)); }));
  $('#pf').onsubmit = async (e) => { e.preventDefault(); try { const r = await api('PATCH', '/me', { goal, display_name: $('#dn').value, calories: $('#cal').value, allergies: $('#al').value }); S.user = r.user; toast('Cambios guardados'); dispatch(); } catch (er) { fail(er); } };
  $('#av').onchange = async (e) => { const f = e.target.files[0]; if (!f) return; const fd = new FormData(); fd.append('avatar', f); try { const r = await api('POST', '/me/avatar', fd); S.user = r.user; toast('Foto actualizada'); dispatch(); } catch (er) { fail(er); } };
  const rmav = $('#rmav'); if (rmav) rmav.onclick = async () => { try { S.user = (await api('DELETE', '/me/avatar')).user; dispatch(); } catch (er) { fail(er); } };
  $('#out').onclick = async () => { await api('POST', '/auth/logout'); S.user = null; try { navigator.serviceWorker?.controller?.postMessage('clear-api'); } catch {} go('/'); toast('Sesión cerrada'); };
  $('#delacc').onclick = async () => {
    if (!(await confirmSheet('¿Seguro que quieres eliminar tu cuenta?', 'Se borrarán tu perfil, colecciones, planings y valoraciones. No se puede deshacer.'))) return;
    openSheet(h`<h2>Confirma tu contraseña</h2><form id="pw" style="margin-top:14px"><div class="field"><label for="pwi">Contraseña</label><input id="pwi" type="password" autocomplete="current-password" required></div><button class="btn danger block">Eliminar cuenta</button></form>`, {
      mount: (el) => ($('#pw', el).onsubmit = async (ev) => { ev.preventDefault(); try { await fetch('/api/me', { method: 'DELETE', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ password: $('#pwi').value }) }).then(async (r) => { if (!r.ok) throw new Error((await r.json()).error); }); S.user = null; closeSheet(); go('/'); toast('Cuenta eliminada'); } catch (er) { toast(er.message); } }) });
  };
}, { auth: true, tab: '/me' });

/* ---------- Login / registro ---------- */
const authView = (mode) => async () => {
  const reg = mode === 'register';
  const next = new URLSearchParams((location.hash.split('?')[1] || '')).get('next') || '/';
  setApp(h`<div class="shell"><div class="auth"><div class="brand"><img src="/img/logo-wordmark.png" alt="Meals"></div>
    <p class="muted" style="text-align:center;margin-bottom:22px">${reg ? 'Crea tu cuenta gratis · sin tarjeta · 2 minutos' : 'Inicia sesión para guardar y planificar'}</p>
    <form id="af" novalidate><div id="err"></div>
      ${reg ? h`<div class="field"><label for="u">Usuario</label><input id="u" autocomplete="username" maxlength="24" required></div>` : ''}
      <div class="field"><label for="e">${reg ? 'Email' : 'Email o usuario'}</label><input id="e" ${reg ? raw('type="email"') : ''} autocomplete="${reg ? 'email' : 'username'}" required></div>
      <div class="field"><label for="p">Contraseña</label><input id="p" type="password" autocomplete="${reg ? 'new-password' : 'current-password'}" ${reg ? raw('minlength="8"') : ''} required>${reg ? h`<span class="small muted">Mínimo 8 caracteres</span>` : ''}</div>
      ${reg ? h`<div class="legalbox" role="note" aria-label="Aviso legal"><b>Aviso legal</b><ul>
        <li><b>No es consejo médico.</b> Meals da información orientativa de nutrición; no sustituye a un médico ni a un dietista-nutricionista.</li>
        <li><b>Solo mayores de 18 años.</b> Si tienes una enfermedad, alergia grave o estás embarazada, consulta a un profesional antes de cambiar tu alimentación.</li>
        <li><b>Tus datos.</b> Usamos tu email y tus datos de perfil y salud solo para que la app funcione. Puedes descargarlos o borrar tu cuenta cuando quieras.</li>
        <li><b>Alérgenos.</b> Las etiquetas son una ayuda orientativa: comprueba siempre los ingredientes reales.</li></ul></div>` : ''}
      ${reg ? h`<label class="check" style="align-items:flex-start"><input type="checkbox" id="acc" style="width:22px;height:22px;flex:none;margin-top:1px"><span class="small">He leído y acepto los <a href="#/legal/terminos" style="text-decoration:underline">términos de uso</a>, la <a href="#/legal/privacidad" style="text-decoration:underline">política de privacidad</a> y el <a href="#/legal/aviso-medico" style="text-decoration:underline">aviso médico</a>.</span></label>` : ''}
      <button class="btn primary block" id="go" style="margin-top:8px">${reg ? 'Crear cuenta' : 'Entrar'}</button></form>
    ${reg ? '' : h`<p style="text-align:center;margin-top:14px" class="small"><a href="#/forgot" style="text-decoration:underline">¿Has olvidado la contraseña?</a></p>`}
    <p style="text-align:center;margin-top:18px" class="small">${reg ? h`¿Ya tienes cuenta? <a href="#/login" style="text-decoration:underline"><b>Entrar</b></a>` : h`¿Nuevo por aquí? <a href="#/register" style="text-decoration:underline"><b>Crear cuenta</b></a>`}</p>
    <p style="text-align:center;margin-top:10px" class="small"><a href="#/" class="muted">Seguir sin cuenta</a></p></div></div>`);
  let goal = 'mantener';
  if (reg) track('register_view');
  $('#p').closest('.field').insertAdjacentHTML('afterend', '<label class="check small" style="margin:-6px 0 12px"><input type="checkbox" id="showp" style="width:20px;height:20px;flex:none"> Mostrar contraseña</label>');
  $('#showp').onchange = (e) => { $('#p').type = e.target.checked ? 'text' : 'password'; };
  $$('[data-goal]').forEach((b) => (b.onclick = () => { goal = b.dataset.goal; $$('[data-goal]').forEach((x) => x.setAttribute('aria-pressed', x === b)); }));
  $('#af').onsubmit = async (e) => {
    e.preventDefault(); $('#go').disabled = true;
    try {
      if (reg) track('register_submit');
      if (reg && !$('#acc').checked) throw new Error('Para crear la cuenta tienes que aceptar los términos y la política de privacidad');
      const body = reg ? { username: $('#u').value, email: $('#e').value, password: $('#p').value, goal, accept: true } : { email: $('#e').value, password: $('#p').value };
      S.user = (await api('POST', reg ? '/auth/register' : '/auth/login', body)).user;
      toast(reg ? '¡Bienvenido a Meals!' : 'Hola de nuevo, ' + S.user.display_name);
      go(reg ? '/onboarding' : next.startsWith('/') ? next : '/');
    } catch (er) { $('#go').disabled = false; $('#err').innerHTML = `<div class="err" role="alert">${esc(er.message)}</div>`; }
  };
};
/* recuperar contraseña / verificar email */
const tokenParam = () => new URLSearchParams(location.hash.split('?')[1] || '').get('token') || '';
const plainPage = (inner) => setApp(h`<div class="shell"><div class="auth"><div class="brand"><a href="#/"><img src="/img/logo-wordmark.png" alt="Meals"></a></div>${inner}</div></div>`);
route(/^\/forgot$/, async () => {
  plainPage(h`<h2 style="text-align:center;margin-bottom:8px">Recuperar contraseña</h2><p class="muted" style="text-align:center;margin-bottom:22px">Escribe tu email y te enviamos un enlace para crear una nueva.</p>
    <form id="ff"><div id="err"></div><div class="field"><label for="e">Email</label><input id="e" type="email" autocomplete="email" required></div><button class="btn primary block" id="go">Enviar enlace</button></form>
    <p style="text-align:center;margin-top:18px" class="small"><a href="#/login" style="text-decoration:underline">Volver a entrar</a></p>`);
  $('#ff').onsubmit = async (e) => { e.preventDefault(); $('#go').disabled = true;
    try { await api('POST', '/auth/forgot', { email: $('#e').value }); $('#ff').innerHTML = '<p role="status" style="text-align:center">Si ese email tiene cuenta, te acabamos de enviar el enlace. Revisa también el spam.</p>'; }
    catch (er) { $('#go').disabled = false; $('#err').innerHTML = `<div class="err" role="alert">${esc(er.message)}</div>`; } };
});
route(/^\/reset$/, async () => {
  const token = tokenParam();
  plainPage(h`<h2 style="text-align:center;margin-bottom:8px">Nueva contraseña</h2><p class="muted" style="text-align:center;margin-bottom:22px">Elige una contraseña de al menos 8 caracteres.</p>
    <form id="rf2"><div id="err"></div><div class="field"><label for="p">Contraseña nueva</label><input id="p" type="password" autocomplete="new-password" minlength="8" required></div><button class="btn primary block" id="go">Guardar y entrar</button></form>`);
  $('#rf2').onsubmit = async (e) => { e.preventDefault(); $('#go').disabled = true;
    try { S.user = (await api('POST', '/auth/reset', { token, password: $('#p').value })).user; toast('Contraseña cambiada'); go('/'); }
    catch (er) { $('#go').disabled = false; $('#err').innerHTML = `<div class="err" role="alert">${esc(er.message)} <a href="#/forgot" style="text-decoration:underline">Pedir otro</a></div>`; } };
});
route(/^\/verify$/, async () => {
  try { await api('POST', '/auth/verify', { token: tokenParam() }); if (S.user) S.user.email_verified = true;
    plainPage(h`<div class="empty"><div class="em">✅</div><h2>Email verificado</h2><p style="margin:10px 0 18px">Ya puedes subir tus recetas.</p><a class="btn primary" href="#/upload">Subir una receta</a></div>`); }
  catch (er) { plainPage(h`<div class="empty"><div class="em">😕</div><p>${er.message}</p><p style="margin-top:14px"><a class="btn" href="#/me">Ir a mi cuenta</a></p></div>`); }
});
route(/^\/login$/, authView('login'));
route(/^\/register$/, authView('register'));

/* ---------- arranque ---------- */
(async () => {
  try { S.user = (await api('GET', '/me')).user; } catch {}
  dispatch();
})();
