// Rachas y logros. Las fechas son locales del usuario (el cliente manda su día en la cabecera x-today).
const ok = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s || '') && !isNaN(new Date(s + 'T00:00:00Z'));
const addDays = (s, n) => { const d = new Date(s + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const serverToday = () => new Date().toISOString().slice(0, 10);
const todayOf = (hdr) => (ok(hdr) && Math.abs(new Date(hdr) - new Date(serverToday())) <= 2 * 86400000 ? hdr : serverToday());

function streaks(dates, today) {
  const set = new Set(dates);
  let cur = 0, d = set.has(today) ? today : addDays(today, -1);
  while (set.has(d)) { cur++; d = addDays(d, -1); }
  let best = 0, run = 0, prev = null;
  for (const x of [...set].sort()) { run = prev && addDays(prev, 1) === x ? run + 1 : 1; best = Math.max(best, run); prev = x; }
  return { current: cur, best, activeToday: set.has(today) };
}

const DEFS = [
  { key: 'primera_cocinada', emoji: '🍳', name: 'Primera cocinada', desc: 'Termina tu primera receta en modo "Preparar receta"', val: (c) => c.cooked, need: 1 },
  { key: 'chef_10', emoji: '👨‍🍳', name: 'Chef de casa', desc: 'Cocina 10 recetas', val: (c) => c.cooked, need: 10 },
  { key: 'chef_50', emoji: '🏅', name: 'Chef de verdad', desc: 'Cocina 50 recetas', val: (c) => c.cooked, need: 50 },
  { key: 'racha_3', emoji: '🔥', name: 'Racha de 3', desc: '3 días seguidos usando la app', val: (c) => c.streak.best, need: 3 },
  { key: 'racha_7', emoji: '⚡', name: 'Semana perfecta', desc: '7 días seguidos', val: (c) => c.streak.best, need: 7 },
  { key: 'racha_30', emoji: '🏆', name: 'Imparable', desc: '30 días seguidos', val: (c) => c.streak.best, need: 30 },
  { key: 'diario_1', emoji: '📓', name: 'Primer registro', desc: 'Apunta tu primera comida en el diario', val: (c) => c.diaryEntries, need: 1 },
  { key: 'diario_7', emoji: '📅', name: 'Constante', desc: 'Registra 7 días distintos en el diario', val: (c) => c.diaryDays, need: 7 },
  { key: 'dia_perfecto', emoji: '🎯', name: 'Día perfecto', desc: 'Cumple tus calorías y tu proteína en un día', val: (c) => c.perfectDays, need: 1 },
  { key: 'perfil', emoji: '🧬', name: 'Perfil completo', desc: 'Calcula tus calorías y macros', val: (c) => (c.onboarded ? 1 : 0), need: 1 },
  { key: 'planificador', emoji: '🗓️', name: 'Planificador', desc: 'Crea tu primer planing semanal', val: (c) => c.plans, need: 1 },
  { key: 'coleccionista', emoji: '🔖', name: 'Coleccionista', desc: 'Guarda 10 recetas', val: (c) => c.saved, need: 10 },
  { key: 'critico', emoji: '⭐', name: 'Crítico', desc: 'Valora 5 recetas', val: (c) => c.ratings, need: 5 },
  { key: 'creador', emoji: '🧑‍🍳', name: 'Creador', desc: 'Sube tu primera receta', val: (c) => c.uploaded, need: 1 },
  { key: 'asi_me_quedo', emoji: '📸', name: 'Así me ha quedado', desc: 'Comparte una foto de un plato que hayas cocinado', val: (c) => c.photoComments, need: 1 },
];

function context(db, user, today) {
  const n = (sql, ...a) => db.prepare(sql).get(...a).c;
  const dates = [...db.prepare('SELECT DISTINCT date FROM food_log WHERE user_id=?').all(user.id), ...db.prepare('SELECT DISTINCT date FROM cook_log WHERE user_id=?').all(user.id)].map((r) => r.date);
  let perfect = 0;
  if (user.calories && user.target_protein) {
    perfect = db.prepare('SELECT date, SUM(kcal) k, SUM(protein) p FROM food_log WHERE user_id=? GROUP BY date').all(user.id)
      .filter((d) => d.k >= user.calories * 0.9 && d.k <= user.calories * 1.05 && d.p >= user.target_protein * 0.9).length;
  }
  return { streak: streaks(dates, today), cooked: n('SELECT COUNT(*) c FROM cook_log WHERE user_id=?', user.id),
    diaryEntries: n('SELECT COUNT(*) c FROM food_log WHERE user_id=?', user.id), diaryDays: n('SELECT COUNT(DISTINCT date) c FROM food_log WHERE user_id=?', user.id),
    perfectDays: perfect, onboarded: !!user.onboarded, plans: n('SELECT COUNT(*) c FROM plans WHERE user_id=?', user.id),
    saved: n('SELECT COUNT(*) c FROM saves WHERE user_id=?', user.id), ratings: n('SELECT COUNT(*) c FROM ratings WHERE user_id=?', user.id),
    uploaded: n('SELECT COUNT(*) c FROM recipes WHERE author_id=?', user.id), photoComments: n("SELECT COUNT(*) c FROM comments WHERE user_id=? AND image IS NOT NULL", user.id) };
}
function list(db, user, today) {
  const c = context(db, user, today);
  const got = new Map(db.prepare('SELECT key, at FROM achievements WHERE user_id=?').all(user.id).map((r) => [r.key, r.at]));
  return { streak: c.streak, achievements: DEFS.map((d) => ({ key: d.key, emoji: d.emoji, name: d.name, desc: d.desc, need: d.need, have: Math.min(d.val(c), d.need), unlocked: got.has(d.key) || d.val(c) >= d.need })), context: c };
}
// Concede los logros que ya se cumplen y devuelve los nuevos
function grant(db, user0, hdrToday) {
  const user = db.prepare('SELECT * FROM users WHERE id=?').get(user0.id);
  if (!user) return [];
  const c = context(db, user, todayOf(hdrToday));
  const have = new Set(db.prepare('SELECT key FROM achievements WHERE user_id=?').all(user.id).map((r) => r.key));
  const fresh = DEFS.filter((d) => !have.has(d.key) && d.val(c) >= d.need);
  for (const d of fresh) db.prepare('INSERT OR IGNORE INTO achievements (user_id,key) VALUES (?,?)').run(user.id, d.key);
  return fresh.map((d) => ({ key: d.key, emoji: d.emoji, name: d.name, desc: d.desc }));
}
module.exports = { ok, addDays, todayOf, streaks, list, grant, DEFS };
