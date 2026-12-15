'use strict';
/* Meals · funciones añadidas: perfil nutricional, diario, logros, apariencia, instalación (PWA) y textos legales.
   Se carga después de app.js y comparte sus funciones (h, api, route, layout, openSheet…). */

/* ---------- apariencia (claro / oscuro / automático) ---------- */
const THEMES = [['auto', 'Automático', 'sun'], ['light', 'Claro', 'sun'], ['dark', 'Oscuro', 'moon']];
const getTheme = () => { try { return localStorage.getItem('meals-theme') || 'auto'; } catch { return 'auto'; } };
function setTheme(t) { try { localStorage.setItem('meals-theme', t); } catch {} window.applyTheme && window.applyTheme(); }

/* ---------- instalación y conexión ---------- */
let installEv = null;
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEv = e; });
window.addEventListener('appinstalled', () => { installEv = null; toast('¡App instalada!'); });
const isStandalone = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone;
const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent);
const offlineBar = () => { const b = $('#offline'); if (b) b.hidden = navigator.onLine; };
window.addEventListener('online', offlineBar); window.addEventListener('offline', offlineBar); offlineBar();
if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));

/* ---------- utilidades ---------- */
const pad2 = (n) => String(n).padStart(2, '0');
const ymd = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const parseYmd = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const shiftDay = (s, n) => { const d = parseYmd(s); d.setDate(d.getDate() + n); return ymd(d); };
const dayLabel = (s) => { const t = localToday(); if (s === t) return 'Hoy'; if (s === shiftDay(t, -1)) return 'Ayer'; if (s === shiftDay(t, 1)) return 'Mañana'; return cap(parseYmd(s).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'short' })); };
const MACROS = [['protein', 'Proteína', 'prot'], ['carbs', 'Hidratos', 'hidr'], ['fat', 'Grasa', 'grasa']];

/* ---------- onboarding: calcula tus calorías y macros ---------- */
const ACT = [['sedentario', 'Sedentario', 'Trabajo sentado, casi nada de ejercicio'], ['ligero', 'Ligero', 'Ejercicio 1-3 días a la semana'], ['moderado', 'Moderado', 'Ejercicio 3-5 días a la semana'], ['alto', 'Alto', 'Ejercicio intenso 6-7 días o trabajo físico']];
route(/^\/onboarding$/, async () => {
  const pr = S.user.profile || {};
  const f = { sex: pr.sex || '', age: pr.age || '', height_cm: pr.height_cm || '', weight_kg: pr.weight_kg || '', activity: pr.activity || '', goal: S.user.goal || 'mantener',
    diet: pr.diet || 'omnivora', allergens: [...(pr.allergens || [])], allergies: S.user.allergies || '' };
  let step = 0, result = null, consent = false;
  const STEPS = 4;
  const draw = () => {
    const dots = h`<div class="dots" aria-label="Paso ${step + 1} de ${STEPS}">${Array.from({ length: STEPS }, (_, i) => h`<i class="${i <= step ? 'on' : ''}"></i>`)}</div>`;
    let body = '';
    if (step === 0) body = h`<h2>Cuéntanos sobre ti</h2><p class="muted" style="margin:6px 0 16px">Con esto calculamos cuánto necesitas comer. Solo lo usamos para eso.</p>
      <div class="field"><label>Sexo (para la fórmula de cálculo)</label><div class="chips" role="group" aria-label="Sexo">${[['mujer', 'Mujer'], ['hombre', 'Hombre']].map(([k, l]) => h`<button type="button" class="chip" data-sex="${k}" aria-pressed="${f.sex === k}">${l}</button>`)}</div></div>
      <div class="row"><div class="field"><label for="ob-a">Edad</label><input id="ob-a" type="number" inputmode="numeric" min="18" max="90" value="${f.age}"></div>
      <div class="field"><label for="ob-h">Altura (cm)</label><input id="ob-h" type="number" inputmode="numeric" min="120" max="230" value="${f.height_cm}"></div>
      <div class="field"><label for="ob-w">Peso (kg)</label><input id="ob-w" type="number" inputmode="decimal" step="0.1" min="35" max="250" value="${f.weight_kg}"></div></div>`;
    if (step === 1) body = h`<h2>Tu día a día</h2><p class="muted" style="margin:6px 0 12px">Elige el nivel de actividad que mejor te describe.</p>
      ${ACT.map(([k, l, d]) => h`<button type="button" class="opt" data-act="${k}" aria-pressed="${f.activity === k}"><b>${l}</b><span class="small muted">${d}</span></button>`)}
      <h3 class="section-title">Tu objetivo</h3><div class="chips" style="flex-wrap:wrap" role="group" aria-label="Objetivo">${['perder grasa', 'mantener', 'ganar músculo'].map((g) => h`<button type="button" class="chip" data-goal="${g}" aria-pressed="${f.goal === g}">${cap(g)}</button>`)}</div>`;
    if (step === 2) body = h`<h2>Cómo comes</h2><p class="muted" style="margin:6px 0 12px">Te ocultaremos lo que no encaje.</p>
      <h3 class="section-title">Tipo de dieta</h3><div class="chips" style="flex-wrap:wrap" role="group" aria-label="Dieta">${Object.entries(DIET_LABEL).map(([k, l]) => h`<button type="button" class="chip" data-diet="${k}" aria-pressed="${f.diet === k}">${l}</button>`)}</div>
      <h3 class="section-title">Alergias e intolerancias</h3><div class="chips" style="flex-wrap:wrap" role="group" aria-label="Alergias">${ALLERGENS.map((a) => h`<button type="button" class="chip" data-al="${a}" aria-pressed="${f.allergens.includes(a)}">${cap(a)}</button>`)}</div>
      <div class="field" style="margin-top:10px"><label for="ob-o">Otros alimentos que evitas (separados por comas)</label><input id="ob-o" maxlength="200" value="${f.allergies}" placeholder="Ej.: cilantro, coliflor"></div>
      <p class="small muted">Clasificamos las recetas por sus ingredientes; es orientativo. Con una alergia grave, comprueba siempre las etiquetas.</p>`;
    if (step === 3) {
      body = result && result.error ? h`<div class="empty"><div class="em">💚</div><p>${result.error}</p></div>` : result ? h`<h2>Tu plan</h2><p class="muted" style="margin:6px 0 14px">Objetivo: <b>${result.goal}</b></p>
        <div class="level" style="cursor:default"><span class="small">CADA DÍA</span><div class="display">${result.kcal} kcal</div><span class="small">Gastas unas ${result.tdee} kcal con tu actividad</span></div>
        <div class="macros" style="grid-template-columns:repeat(3,1fr)">${[[result.protein, 'proteína (g)'], [result.carbs, 'hidratos (g)'], [result.fat, 'grasa (g)']].map(([v, l]) => h`<div class="macro"><b>${v}</b><span>${l}</span></div>`)}</div>
        ${result.notes.map((n) => h`<p class="banner warnb small">⚠️ ${n}</p>`)}
        <p class="small muted">Es una estimación (fórmula Mifflin-St Jeor) y no sustituye el consejo de un médico o dietista. Puedes ajustar las calorías cuando quieras en Mi cuenta.</p>
        <label class="check" style="align-items:flex-start"><input type="checkbox" id="ob-c" style="width:22px;height:22px;flex:none" ${consent ? raw('checked') : ''}><span class="small">Consiento que Meals trate mis datos de peso, altura, edad y alimentación para calcular y personalizar mi dieta. Puedo retirarlo borrando mi cuenta. <a href="#/legal/privacidad" style="text-decoration:underline">Más info</a></span></label>` : h`<div class="spinner"></div>`;
    }
    const last = step === STEPS - 1, failed = result && result.error;
    setApp(layout(h`${dots}<div id="err"></div>${body}
      <div class="row" style="margin-top:20px">${step > 0 ? h`<button class="btn" id="ob-b">Atrás</button>` : ''}${failed ? '' : h`<button class="btn primary" id="ob-n">${last ? 'Guardar y empezar' : 'Siguiente'}</button>`}</div>
      <p style="text-align:center;margin-top:14px"><a href="#/" class="small muted">Ahora no</a></p>`, { title: 'Tu perfil', tab: '/me' }));
    const err = (m) => { $('#err').innerHTML = `<div class="err" role="alert">${esc(m)}</div>`; window.scrollTo(0, 0); };
    $$('[data-sex]').forEach((b) => (b.onclick = () => { f.sex = b.dataset.sex; $$('[data-sex]').forEach((x) => x.setAttribute('aria-pressed', x === b)); }));
    $$('[data-act]').forEach((b) => (b.onclick = () => { f.activity = b.dataset.act; $$('[data-act]').forEach((x) => x.setAttribute('aria-pressed', x === b)); }));
    $$('[data-goal]').forEach((b) => (b.onclick = () => { f.goal = b.dataset.goal; $$('[data-goal]').forEach((x) => x.setAttribute('aria-pressed', x === b)); }));
    $$('[data-diet]').forEach((b) => (b.onclick = () => { f.diet = b.dataset.diet; $$('[data-diet]').forEach((x) => x.setAttribute('aria-pressed', x === b)); }));
    $$('[data-al]').forEach((b) => (b.onclick = () => { const a = b.dataset.al; f.allergens = f.allergens.includes(a) ? f.allergens.filter((x) => x !== a) : [...f.allergens, a]; b.setAttribute('aria-pressed', f.allergens.includes(a)); }));
    if ($('#ob-b')) $('#ob-b').onclick = () => { collect(); step--; draw(); };
    const collect = () => {
      if (step === 0) { f.age = $('#ob-a').value; f.height_cm = $('#ob-h').value; f.weight_kg = $('#ob-w').value; }
      if (step === 2) f.allergies = $('#ob-o').value;
      if (step === 3 && $('#ob-c')) consent = $('#ob-c').checked;
    };
    if ($('#ob-n')) $('#ob-n').onclick = async () => {
      collect();
      if (step === 0) { if (!f.sex) return err('Elige una opción de sexo'); if (+f.age < 18) return err('El cálculo de dietas es solo para mayores de 18 años. Si tienes menos, habla con tu médico o pediatra.'); if (!(+f.age <= 90 && +f.height_cm >= 120 && +f.height_cm <= 230 && +f.weight_kg >= 35 && +f.weight_kg <= 250)) return err('Revisa la edad, la altura y el peso: alguno parece fuera de rango'); }
      if (step === 1 && !f.activity) return err('Elige tu nivel de actividad');
      if (last) {
        if (!consent) return err('Para guardar tu perfil necesitamos tu consentimiento');
        try { const r = await api('POST', '/me/profile', f); S.user = r.user; toast('¡Perfil guardado!'); go('/'); } catch (e) { err(e.message); }
        return;
      }
      step++;
      if (step === STEPS - 1) { result = null; draw(); try { result = (await api('POST', '/me/profile/preview', f)).result; } catch (e) { result = { error: e.message }; } }
      draw();
    };
  };
  draw();
}, { auth: true, tab: '/me' });

/* ---------- diario de comidas ---------- */
const ring = (val, max, big, small) => {
  const R = 54, C = 2 * Math.PI * R, p = max ? Math.min(1, val / max) : 0, over = max && val > max * 1.05;
  return h`<div class="ring-wrap"><svg class="ring" viewBox="0 0 128 128" aria-hidden="true"><circle class="ring-bg" cx="64" cy="64" r="${R}"/><circle class="ring-fg ${over ? 'over' : ''}" cx="64" cy="64" r="${R}" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - p)}" transform="rotate(-90 64 64)"/></svg>
    <div class="ring-c"><b>${big}</b><span>${small}</span></div></div>`;
};
route(/^\/diary$/, async () => {
  const u = S.user, date = S.ui.diaryDate || localToday();
  const d = await api('GET', '/diary?date=' + date);
  const T = d.totals, tg = d.targets, kt = tg.kcal || 0;
  const left = kt - T.kcal;
  const weekMax = Math.max(kt, ...d.week.map((w) => w.kcal), 1);
  setApp(layout(h`
    <div class="datenav"><button class="icon-btn" id="dp" aria-label="Día anterior">${icon('back')}</button><button class="datelabel" id="dt" aria-label="Volver a hoy"><b>${dayLabel(date)}</b><span class="small muted">${parseYmd(date).toLocaleDateString('es-ES', { day: 'numeric', month: 'long' })}</span></button><button class="icon-btn" id="dn" aria-label="Día siguiente" ${date >= shiftDay(localToday(), 1) ? raw('disabled') : ''}>${icon('back', 'flip')}</button></div>
    ${d.streak.current ? h`<p class="streak" role="status">🔥 <b>${d.streak.current}</b> ${d.streak.current === 1 ? 'día' : 'días'} seguidos${d.streak.activeToday ? '' : ' · ¡registra algo hoy para no perderla!'}</p>` : ''}
    ${u.targets ? '' : h`<a class="banner" href="#/onboarding"><span style="font-size:30px" aria-hidden="true">🧬</span><span style="flex:1"><b>Calcula tus objetivos</b><br><span class="small">Dinos tus datos y te decimos tus calorías y macros.</span></span>${icon('back', 'flip')}</a>`}
    <div class="diary-top">${ring(T.kcal, kt, Math.abs(left), left >= 0 ? 'kcal restantes' : 'kcal de más')}
      <div class="diary-macros"><div class="small"><b>${T.kcal}</b> de ${kt} kcal</div>${MACROS.map(([k, l]) => { const t = tg[k === 'protein' ? 'protein' : k]; return h`<div class="mrow"><div class="small"><span>${l}</span><span><b>${T[k]}</b>${t ? ' / ' + t : ''} g</span></div><div class="mbar" role="progressbar" aria-label="${l}" aria-valuemin="0" aria-valuemax="${t || 100}" aria-valuenow="${T[k]}"><i class="${t && T[k] > t * 1.1 ? 'over' : ''}" style="width:${t ? Math.min(100, Math.round(T[k] / t * 100)) : 0}%"></i></div></div>`; })}</div></div>
    <div class="week" aria-label="Calorías de los últimos 7 días"><div class="wbars">${d.week.map((w) => h`<button class="wbar ${w.date === date ? 'sel' : ''}" data-wd="${w.date}" aria-label="${dayLabel(w.date)}: ${w.kcal} kcal"><span class="wb-track"><i style="height:${Math.round(w.kcal / weekMax * 100)}%"></i></span><span class="wb-l">${parseYmd(w.date).toLocaleDateString('es-ES', { weekday: 'narrow' })}</span></button>`)}<span class="wtarget" style="--tp:${kt / weekMax}" aria-hidden="true"></span></div></div>
    ${SLOTS.map((s) => { const es = d.entries.filter((e) => e.slot === s); return h`<section class="dslot"><header><h3>${cap(s)}</h3><span class="small muted">${es.reduce((a, e) => a + e.kcal, 0)} kcal</span><button class="btn sm" data-add="${s}" aria-label="Añadir a ${s}">${icon('plus')} Añadir</button></header>
      ${es.map((e) => h`<div class="entry"><span class="grow"><b>${e.name}</b>${e.servings !== 1 ? ` · ${e.servings} rac.` : ''}<br><span class="small muted">${e.kcal} kcal · P ${e.protein} · H ${e.carbs} · G ${e.fat}</span></span><button class="icon-btn" data-del="${e.id}" aria-label="Quitar ${e.name}">${icon('trash')}</button></div>`)}</section>`; })}
    <p class="small muted" style="margin-top:16px">Orientativo: no es consejo médico ni nutricional. <a href="#/legal/aviso-medico" style="text-decoration:underline">Aviso médico</a></p>`, { title: 'Mi diario', tab: '/diary' }));
  $('#dp').onclick = () => { S.ui.diaryDate = shiftDay(date, -1); dispatch(); };
  $('#dn').onclick = () => { S.ui.diaryDate = shiftDay(date, 1); dispatch(); };
  $('#dt').onclick = () => { S.ui.diaryDate = localToday(); dispatch(); };
  $$('[data-wd]').forEach((b) => (b.onclick = () => { S.ui.diaryDate = b.dataset.wd; dispatch(); }));
  $$('[data-add]').forEach((b) => (b.onclick = () => diaryAdd(date, b.dataset.add)));
  $$('[data-del]').forEach((b) => (b.onclick = async () => { try { await api('DELETE', '/diary/' + b.dataset.del); dispatch(); } catch (e) { fail(e); } }));
  $('.flip') && $$('.datenav .flip').forEach((x) => (x.style.transform = 'rotate(180deg)'));
}, { auth: true, tab: '/diary' });

function diaryAdd(date, slot) {
  openSheet(h`<h2>${cap(slot)}</h2>
    <div class="seg" role="tablist" style="margin:10px 0"><button role="tab" data-t="r" aria-selected="true">Receta</button><button role="tab" data-t="q" aria-selected="false">Rápido</button></div>
    <div id="tr"><div class="field"><label class="sr-only" for="dq">Buscar receta</label><input id="dq" type="search" placeholder="Buscar receta o ingrediente"></div><div id="dl"><div class="spinner"></div></div></div>
    <form id="tq" hidden><div class="field"><label for="qn">¿Qué has comido?</label><input id="qn" maxlength="80" required></div>
      <div class="row"><div class="field"><label for="qk">Kcal</label><input id="qk" type="number" min="0" max="5000" inputmode="numeric" required></div><div class="field"><label for="qp">Prot (g)</label><input id="qp" type="number" min="0" inputmode="numeric"></div></div>
      <div class="row"><div class="field"><label for="qc">Hidr (g)</label><input id="qc" type="number" min="0" inputmode="numeric"></div><div class="field"><label for="qf">Grasa (g)</label><input id="qf" type="number" min="0" inputmode="numeric"></div></div>
      <button class="btn primary block">Añadir</button></form>`, { mount: (el) => {
    const done = () => { closeSheet(); toast('Añadido a tu diario'); dispatch(); };
    $$('[data-t]', el).forEach((b) => (b.onclick = () => { $$('[data-t]', el).forEach((x) => x.setAttribute('aria-selected', x === b)); $('#tr', el).hidden = b.dataset.t !== 'r'; $('#tq', el).hidden = b.dataset.t !== 'q'; }));
    const load = async () => {
      const q = $('#dq', el).value.trim();
      try {
        const { recipes } = await api('GET', '/recipes?sort=rating' + (q ? '&q=' + encodeURIComponent(q) : '&meal=' + slot) + (S.user.profile.allergens.length || S.user.profile.diet !== 'omnivora' ? '&safe=1' : ''));
        $('#dl', el).innerHTML = recipes.slice(0, 40).map((r) => h`<button class="list-card" data-r="${r.id}"><span style="font-size:26px" aria-hidden="true">${r.emoji}</span><span class="grow"><b>${r.title}</b><br><span class="small muted">${r.kcal || '–'} kcal · ${r.protein || '–'} g prot</span></span></button>`.__raw).join('') || '<p class="muted">Sin resultados. Prueba con «Rápido».</p>';
        $$('[data-r]', el).forEach((b) => (b.onclick = () => { const r = recipes.find((x) => x.id === +b.dataset.r); servings(r); }));
      } catch (e) { $('#dl', el).innerHTML = `<p class="muted">${esc(e.message)}</p>`; }
    };
    const servings = (r) => {
      $('#tr', el).innerHTML = h`<p><b>${r.title}</b></p><div class="field" style="margin-top:10px"><label for="sv">Raciones</label><input id="sv" type="number" min="0.25" max="20" step="0.25" value="1" inputmode="decimal"></div><p class="small muted" id="sk"></p>
        <div class="row"><button class="btn" id="sb">Atrás</button><button class="btn primary" id="sa">Añadir</button></div>`.__raw;
      const upd = () => { $('#sk', el).textContent = r.kcal ? `≈ ${Math.round(r.kcal * (+$('#sv', el).value || 1))} kcal` : ''; }; $('#sv', el).oninput = upd; upd();
      $('#sb', el).onclick = () => { $('#tr', el).innerHTML = '<div class="field"><label class="sr-only" for="dq">Buscar receta</label><input id="dq" type="search" placeholder="Buscar receta o ingrediente"></div><div id="dl"></div>'; bindSearch(); load(); };
      $('#sa', el).onclick = async () => { try { await api('POST', '/diary', { date, slot, recipe_id: r.id, servings: +$('#sv', el).value || 1 }); done(); } catch (e) { fail(e); } };
    };
    let t; const bindSearch = () => { $('#dq', el).oninput = () => { clearTimeout(t); t = setTimeout(load, 250); }; };
    bindSearch(); load();
    $('#tq', el).onsubmit = async (e) => { e.preventDefault(); try { await api('POST', '/diary', { date, slot, name: $('#qn', el).value, kcal: $('#qk', el).value, protein: $('#qp', el).value, carbs: $('#qc', el).value, fat: $('#qf', el).value }); done(); } catch (er) { fail(er); } };
  } });
}

/* ---------- Mi cuenta: objetivos, racha, logros, apariencia, instalar, datos ---------- */
async function mountMeExtra(u) {
  const box = $('#me-extra'); if (!box) return;
  let prog = null; try { prog = await api('GET', '/me/progress'); } catch {}
  const t = u.targets, pr = u.profile, cur = getTheme();
  box.innerHTML = h`
    <h2 class="section-title">Mis objetivos</h2>
    ${t ? h`<div class="banner" style="display:block"><div class="macros" style="grid-template-columns:repeat(4,1fr);margin:0 0 10px">${[[t.kcal, 'kcal'], [t.protein, 'prot (g)'], [t.carbs, 'hidr (g)'], [t.fat, 'grasa (g)']].map(([v, l]) => h`<div class="macro"><b>${v ?? '–'}</b><span>${l}</span></div>`)}</div>
      <p class="small">${DIET_LABEL[pr.diet]}${pr.allergens.length ? ' · sin ' + pr.allergens.join(', ') : ''}</p><a class="btn sm block" href="#/onboarding" style="margin-top:10px">Recalcular o cambiar mi dieta</a></div>`
      : h`<a class="banner" href="#/onboarding"><span style="font-size:30px" aria-hidden="true">🧬</span><span style="flex:1"><b>Calcula tus calorías y macros</b><br><span class="small">Dos minutos y las recetas se adaptan a ti.</span></span>${icon('back', 'flip')}</a>`}
    ${prog ? h`<h2 class="section-title">Racha y logros</h2>
      <p class="streak">🔥 <b>${prog.streak.current}</b> ${prog.streak.current === 1 ? 'día' : 'días'} seguidos · mejor racha <b>${prog.streak.best}</b></p>
      <div class="achs">${prog.achievements.map((a) => h`<div class="ach ${a.unlocked ? 'on' : ''}" ${a.unlocked ? '' : raw('aria-label="Bloqueado"')}><span class="ach-e" aria-hidden="true">${a.emoji}</span><b>${a.name}</b><span class="small muted">${a.desc}</span>${a.unlocked ? h`<span class="small ach-ok">${icon('check')} Conseguido</span>` : h`<span class="xp mini" aria-hidden="true"><i style="width:${Math.round(a.have / a.need * 100)}%"></i></span><span class="small muted">${a.have}/${a.need}</span>`}</div>`)}</div>` : ''}
    <h2 class="section-title">Apariencia</h2>
    <div class="chips" role="group" aria-label="Tema">${THEMES.map(([k, l]) => h`<button type="button" class="chip" data-theme="${k}" aria-pressed="${cur === k}">${l}</button>`)}</div>
    <h2 class="section-title">App y datos</h2>
    ${isStandalone() ? '' : installEv ? h`<button class="btn block" id="inst" style="margin-bottom:8px">${icon('download')} Instalar Meals en este dispositivo</button>` : isIOS() ? h`<p class="banner small">📲 Para instalar en iPhone: pulsa <b>Compartir</b> y después <b>Añadir a pantalla de inicio</b>.</p>` : ''}
    <button class="btn block" id="exp" style="margin-bottom:8px">${icon('download')} Descargar mis datos</button>
    <p class="small" style="display:flex;gap:14px;flex-wrap:wrap;margin:6px 2px"><a href="#/legal/privacidad" style="text-decoration:underline">Privacidad</a><a href="#/legal/terminos" style="text-decoration:underline">Términos</a><a href="#/legal/aviso-medico" style="text-decoration:underline">Aviso médico</a></p>`.__raw;
  if (typeof mountTourSettings === 'function') mountTourSettings(box);
  $$('[data-theme]', box).forEach((b) => (b.onclick = () => { setTheme(b.dataset.theme); $$('[data-theme]', box).forEach((x) => x.setAttribute('aria-pressed', x === b)); }));
  const inst = $('#inst', box); if (inst) inst.onclick = async () => { installEv.prompt(); await installEv.userChoice.catch(() => {}); installEv = null; inst.remove(); };
  $('#exp', box).onclick = async () => { try { const r = await fetch('/api/me/export', { credentials: 'same-origin' }); if (!r.ok) throw new Error('No se pudo descargar'); const blob = await r.blob(); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'mis-datos-meals.json'; a.click(); URL.revokeObjectURL(a.href); } catch (e) { fail(e); } };
}

/* ---------- textos legales ---------- */
// IMPORTANTE: rellena estos datos con los del responsable real antes de lanzar y que lo revise un profesional.
const LEGAL = { draft: true, owner: 'el titular de Meals', email: 'contacto@tu-dominio.com', updated: '14 de diciembre de 2026' };
const LEGAL_PAGES = {
  terminos: { title: 'Términos de uso', body: [
    ['Qué es Meals', 'Meals es una aplicación de recetas, planificación semanal, lista de la compra y seguimiento de comidas. Al crear una cuenta aceptas estos términos.'],
    ['Tu cuenta', 'Debes dar datos reales y mantener tu contraseña en secreto. Eres responsable de lo que se haga con tu cuenta. El servicio está pensado para mayores de 18 años.'],
    ['Tu contenido', 'Las recetas, comentarios y fotos que subas siguen siendo tuyos. Nos das permiso para mostrarlos dentro de la app a otros usuarios mientras estén publicados. Puedes borrarlos cuando quieras. No subas contenido ilegal, ofensivo, que no sea tuyo o que infrinja derechos de terceros: podremos retirarlo.'],
    ['Información nutricional', 'Las calorías, los macros, los alérgenos y las sustituciones son orientativos y pueden contener errores. No sustituyen el consejo de un profesional sanitario (consulta el aviso médico).'],
    ['Versión PRO', 'Algunas funciones tienen límites en la versión gratuita. Las condiciones y precios de PRO se mostrarán antes de cualquier pago.'],
    ['Responsabilidad', 'Ofrecemos la app tal cual, sin garantía de que esté siempre disponible o libre de errores. En la medida que permita la ley, no respondemos de daños derivados de su uso, salvo dolo o negligencia grave.'],
    ['Cambios y ley aplicable', 'Podemos actualizar estos términos y te avisaremos de los cambios importantes. Se rigen por la ley española.'],
  ] },
  privacidad: { title: 'Política de privacidad', body: [
    ['Quién es el responsable', `El responsable del tratamiento es ${LEGAL.owner}. Puedes escribirnos a ${LEGAL.email}.`],
    ['Qué datos tratamos', 'Cuenta: usuario, email y contraseña (guardada cifrada, nunca en claro). Perfil nutricional (opcional): sexo, edad, altura, peso, actividad, objetivo, dieta y alergias. Uso de la app: recetas guardadas, valoraciones, planings, diario de comidas, recetas cocinadas, comentarios y fotos que subas.'],
    ['Para qué', 'Para darte el servicio: calcular tus calorías y macros, adaptar las recetas a tu dieta y tus alergias, y guardar tu actividad. No vendemos tus datos ni los usamos para publicidad.'],
    ['Datos de salud', 'El peso, la altura y las alergias pueden considerarse datos de salud. Solo los tratamos si nos das tu consentimiento explícito al completar tu perfil, y puedes retirarlo en cualquier momento borrando tu cuenta.'],
    ['Base legal', 'La ejecución del servicio que pides (cuenta y funciones) y tu consentimiento para el perfil nutricional.'],
    ['Con quién se comparten', 'No se ceden a terceros salvo obligación legal. Usamos proveedores técnicos (alojamiento y envío de emails) que tratan los datos por encargo nuestro. La tipografía se carga desde Google Fonts, lo que implica que Google recibe tu dirección IP.'],
    ['Cookies y almacenamiento', 'Usamos una cookie técnica imprescindible para mantener tu sesión y datos en tu dispositivo (tema, vista, lista de la compra marcada). Contamos visitas y acciones de la app solo como números agregados y anónimos, sin identificarte. No usamos cookies de publicidad ni de seguimiento.'],
    ['Cuánto tiempo', 'Mientras tengas cuenta. Al eliminarla borramos tus datos personales, recetas y comentarios.'],
    ['Tus derechos', 'Puedes acceder, rectificar, borrar, limitar, oponerte y llevarte tus datos. Desde Mi cuenta puedes descargar todo en un archivo y eliminar la cuenta. Si no te atendemos bien, puedes reclamar ante la Agencia Española de Protección de Datos (aepd.es).'],
  ] },
  'aviso-medico': { title: 'Aviso médico', body: [
    ['No es consejo médico', 'Meals ofrece información general sobre alimentación. No es un servicio médico, no diagnostica ni trata enfermedades y no sustituye a un médico, dietista-nutricionista o farmacéutico.'],
    ['Consulta antes de cambiar tu dieta', 'Habla con un profesional si estás embarazada o en lactancia, tienes diabetes, enfermedad renal o cardiaca, un trastorno de la conducta alimentaria, tomas medicación o tienes cualquier condición de salud.'],
    ['Solo para adultos', 'El cálculo de calorías y macros es solo para mayores de 18 años. Los menores deben seguir las indicaciones de su pediatra o médico.'],
    ['Cálculos orientativos', 'Las calorías y macros se estiman con una fórmula general (Mifflin-St Jeor) y varían de una persona a otra. Por seguridad, no proponemos objetivos por debajo de un mínimo diario.'],
    ['Alergias', 'La clasificación de alérgenos y dietas sale de los nombres de los ingredientes y puede fallar. Si tienes una alergia o intolerancia grave, comprueba siempre las etiquetas de los productos y consulta a tu alergólogo. En una reacción grave, llama al 112.'],
    ['Si no te encuentras bien con la comida', 'Si notas que te cuesta controlar lo que comes o te preocupa tu relación con la comida, pide ayuda a un profesional de salud.'],
  ] },
};
route(/^\/legal\/(terminos|privacidad|aviso-medico)$/, async (k) => {
  const p = LEGAL_PAGES[k];
  setApp(layout(h`${LEGAL.draft ? h`<p class="banner warnb small">⚠️ Borrador pendiente de revisión legal antes del lanzamiento.</p>` : ''}
    <p class="small muted">Última actualización: ${LEGAL.updated}</p>
    ${p.body.map(([t, x]) => h`<h2 class="section-title" style="font-size:20px">${t}</h2><p>${x}</p>`)}
    <p style="display:flex;gap:14px;flex-wrap:wrap;margin-top:22px" class="small">${Object.entries(LEGAL_PAGES).filter(([id]) => id !== k).map(([id, l]) => h`<a href="#/legal/${id}" style="text-decoration:underline">${l.title}</a>`)}</p>`, { title: p.title, back: true, tab: '/me' }));
});
