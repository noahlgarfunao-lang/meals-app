/* Tutoriales por pestaña: se abren la primera vez que entras en cada apartado (con "Saltar") y se pueden repetir desde Mi cuenta. */
const TOURS = {
  explore: { name: 'Explorar', emoji: '🔍', steps: [
    ['🥗', 'Bienvenido a Meals', 'Aquí encuentras recetas <b>Fit</b> (para tu día a día) y <b>Cheet Meal</b> (para los caprichos), siempre con calorías y macros.'],
    ['🔎', 'Busca y filtra', 'Usa el buscador, las categorías y <b>Apto para mí</b> para ver solo recetas que encajan con tu dieta y tus alérgenos. En <b>Filtros</b> puedes afinar más.'],
    ['🖼️', 'Cambia la vista', 'Los tres iconos junto al buscador alternan entre cuadrícula, fotos grandes y lista. Elige la que te resulte más cómoda.'],
    ['👆', 'Abre una receta', 'Toca cualquiera para ver los ingredientes, los pasos y guardarla en tus recetas.'],
  ] },
  recipe: { name: 'Receta', emoji: '📖', steps: [
    ['👥', 'Ajusta las raciones', 'Cambia el número de raciones y las cantidades de los ingredientes se recalculan solas.'],
    ['🔄', 'Sustituye ingredientes', 'Si tienes una alergia o te falta algo, toca el botón de intercambio junto al ingrediente para ver alternativas.'],
    ['👨‍🍳', 'Preparar receta', 'Al final de los pasos, <b>Preparar receta</b> abre un paso a paso a pantalla completa con el fuego y el tiempo de cada paso.'],
    ['📓', 'Cocinada y diario', 'Cuando la hagas pulsa <b>¡La he cocinado!</b> o <b>Añadir al diario</b> para sumar sus calorías al día y subir de nivel.'],
  ] },
  saved: { name: 'Mis recetas', emoji: '🔖', steps: [
    ['🔖', 'Tus recetas guardadas', 'Todo lo que guardes con el marcador aparece aquí. Puedes cambiar la vista igual que en Explorar.'],
    ['🗂️', 'Colecciones', 'Agrupa tus recetas en carpetas (por ejemplo "Cenas rápidas") para encontrarlas al momento.'],
    ['📅', 'Planing semanal', 'Crea un planing y Meals lo rellena según tus calorías. Puedes regenerar cada comida por separado y generar la lista de la compra.'],
    ['➕', 'Sube tus recetas', 'Con el botón de arriba subes las tuyas, con foto propia, pasos, fuego y tiempos.'],
  ] },
  diary: { name: 'Diario', emoji: '📓', steps: [
    ['🎯', 'Tu objetivo del día', 'El círculo muestra las calorías que te quedan según tu perfil, y las barras tus proteínas, hidratos y grasas.'],
    ['➕', 'Añade lo que comes', 'En cada comida pulsa <b>Añadir</b>: elige una receta o usa la pestaña <b>Rápido</b> para apuntar kcal y macros a mano.'],
    ['📊', 'Mira tu semana', 'Las barras de arriba comparan tus últimos 7 días con tu objetivo. Toca un día para verlo.'],
    ['🔥', 'Rachas y logros', 'Apuntar tu día cada jornada mantiene tu racha y desbloquea logros.'],
  ] },
  pro: { name: 'PRO', emoji: '👑', steps: [
    ['👑', 'Meals PRO', 'Aquí ves lo que incluye el plan PRO frente al gratuito: más planings, más recetas propias y más herramientas.'],
    ['🧪', 'Elige con calma', 'Puedes usar toda la app gratis; PRO es opcional y puedes revisarlo cuando quieras.'],
  ] },
  me: { name: 'Mi cuenta', emoji: '👤', steps: [
    ['🧬', 'Tus objetivos', 'Aquí ves tus calorías y macros y puedes recalcularlos si cambia tu peso, tu actividad o tu dieta.'],
    ['🏆', 'Racha y logros', 'Consulta tu racha y los logros que llevas desbloqueados.'],
    ['🌙', 'Apariencia y datos', 'Elige tema claro u oscuro, instala la app en tu móvil y descarga tus datos cuando quieras.'],
    ['🎓', 'Tutoriales', 'Más abajo, en <b>Tutoriales</b>, puedes volver a ver cualquier guía.'],
  ] },
};
const tourKey = (path) => path === '/' ? 'explore' : /^\/recipe\/\d+$/.test(path) ? 'recipe' : /^\/saved/.test(path) ? 'saved' : path === '/diary' ? 'diary' : path === '/pro' ? 'pro' : path === '/me' ? 'me' : null;
const tourSeen = () => { try { return JSON.parse(localStorage.getItem('meals-tour') || '{}'); } catch { return {}; } };
const tourMark = (k) => { try { const s = tourSeen(); s[k] = 1; localStorage.setItem('meals-tour', JSON.stringify(s)); } catch {} };
const tourMarkAll = () => Object.keys(TOURS).forEach(tourMark);
const tourReset = () => { try { localStorage.removeItem('meals-tour'); } catch {} };
let tourOpen = false;
document.addEventListener('click', (e) => { const a = e.target.closest && e.target.closest('[data-cta]'); if (a) track(a.dataset.cta); });

function runTour(key, { force = false } = {}) {
  const t = TOURS[key]; if (!t || tourOpen) return;
  tourOpen = true;
  const opener = document.activeElement; let i = 0;
  const wrap = document.createElement('div');
  wrap.className = 'tour-back';
  wrap.innerHTML = '<div class="tour" role="dialog" aria-modal="true" aria-labelledby="tour-t"></div>';
  document.body.appendChild(wrap);
  const box = wrap.firstChild;
  const close = (skipped) => {
    track(skipped ? 'tour_skip' : 'tour_done'); tourMark(key); wrap.remove(); tourOpen = false; document.removeEventListener('keydown', onKey);
    if (opener && opener.focus) try { opener.focus(); } catch {}
    return skipped;
  };
  const draw = () => {
    const [em, title, text] = t.steps[i], last = i === t.steps.length - 1;
    box.innerHTML = `<div class="tour-top"><span class="tour-pill">${t.emoji} ${t.name} · ${i + 1}/${t.steps.length}</span><button class="tour-skip" id="tour-skip">Saltar</button></div>
      <div class="tour-em" aria-hidden="true">${em}</div><h2 id="tour-t">${title}</h2><p>${text}</p>
      <div class="tour-dots" aria-hidden="true">${t.steps.map((_, n) => `<i class="${n === i ? 'on' : ''}"></i>`).join('')}</div>
      <div class="tour-act">${i ? '<button class="btn" id="tour-prev">Atrás</button>' : ''}<button class="btn primary" id="tour-next">${last ? '¡Entendido!' : 'Siguiente'}</button></div>
      ${force ? '' : '<button class="tour-all" id="tour-all">No mostrar más tutoriales</button>'}`;
    box.querySelector('#tour-skip').onclick = () => close(true);
    box.querySelector('#tour-next').onclick = () => (last ? close() : (i++, draw()));
    const p = box.querySelector('#tour-prev'); if (p) p.onclick = () => { i--; draw(); };
    const a = box.querySelector('#tour-all'); if (a) a.onclick = () => { tourMarkAll(); track('tour_skip_all'); close(true); };
    box.querySelector('#tour-next').focus();
  };
  const onKey = (e) => { if (e.key === 'Escape') close(true); else if (e.key === 'ArrowRight') box.querySelector('#tour-next')?.click(); else if (e.key === 'ArrowLeft') box.querySelector('#tour-prev')?.click(); };
  document.addEventListener('keydown', onKey);
  draw();
}

/* Lo llama app.js al terminar de pintar cada ruta */
function onRouted(path) {
  const k = tourKey(path.split('?')[0]);
  if (k) track('view_' + k);
  if (!k || tourSeen()[k]) return;
  if (typeof S !== 'undefined' && S.justOnboarding) return;
  setTimeout(() => { if (tourKey((location.hash.slice(1) || '/').split('?')[0]) === k) runTour(k); }, 700);
}

/* Sección "Tutoriales" de Mi cuenta */
function mountTourSettings(box) {
  const seen = tourSeen();
  const sec = document.createElement('div');
  sec.innerHTML = `<h2 class="section-title">Tutoriales</h2>
    <p class="small muted" style="margin:0 2px 8px">¿Te saltaste alguno sin querer? Ábrelo otra vez cuando quieras.</p>
    <div class="tour-list">${Object.entries(TOURS).map(([k, t]) => `<button class="tour-item" data-tour="${k}"><span aria-hidden="true">${t.emoji}</span><span>${t.name}</span>${seen[k] ? '' : '<em>Nuevo</em>'}</button>`).join('')}</div>
    <button class="btn block" id="tour-reset" style="margin-top:8px">Volver a mostrar todos al entrar en cada pestaña</button>`;
  box.appendChild(sec);
  sec.querySelectorAll('[data-tour]').forEach((b) => (b.onclick = () => runTour(b.dataset.tour, { force: true })));
  sec.querySelector('#tour-reset').onclick = () => { tourReset(); toast('Los tutoriales volverán a aparecer'); };
}
