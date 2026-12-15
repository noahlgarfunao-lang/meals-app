const express = require('express');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const cookieParser = require('cookie-parser');
const { db, DATA_DIR } = require('./db');
if (process.env.NODE_ENV !== 'test') try { // importa una sola vez cada tools/recetas-*.json
  db.exec('CREATE TABLE IF NOT EXISTS imports (file TEXT PRIMARY KEY, at TEXT DEFAULT CURRENT_TIMESTAMP)');
  for (const f of fs.readdirSync(path.join(__dirname, 'tools')).filter((x) => /^recetas-.*\.json$/.test(x))) {
    if (db.prepare('SELECT 1 FROM imports WHERE file=?').get(f)) continue;
    const r = require('./tools/import-json')(path.join(__dirname, 'tools', f), { quiet: true });
    db.prepare('INSERT INTO imports (file) VALUES (?)').run(f); console.log(`Recetas importadas de ${f}: ${r.ok}`);
  }
} catch (e) { console.error('import:', e.message); }
try { const n = require('./tools/apply-images')(db); if (n) console.log('Fotos de recetas asignadas:', n); } catch (e) { console.error('fotos:', e.message); }
const { sendMail, layout: mailLayout } = require('./mailer');
const diet = require('./lib/diet');
const stepmeta = require('./lib/stepmeta');
const nutrition = require('./lib/nutrition');
const personal = require('./lib/personal');
const progress = require('./lib/progress');
try { require('./tools/apply-steps')(db); } catch (e) { console.error('pasos:', e.message); }
const tagRecipes = () => require('./lib/tag')(db);
try { const n = tagRecipes(); if (n) console.log('Recetas clasificadas:', n); } catch (e) { console.error('clasificar:', e.message); }

const PORT = process.env.PORT || 3000;
const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || '').toLowerCase();
const ADMIN_TOKEN = process.env.ADMIN_TOKEN || '';
const PROD = process.env.NODE_ENV === 'production';
const APP_URL = (process.env.APP_URL || `http://localhost:${PORT}`).replace(/\/$/, '');

// Secreto de sesión persistente
const secretFile = path.join(DATA_DIR, '.secret');
if (!fs.existsSync(secretFile)) fs.writeFileSync(secretFile, crypto.randomBytes(48).toString('hex'), { mode: 0o600 });
const JWT_SECRET = process.env.JWT_SECRET || fs.readFileSync(secretFile, 'utf8');

const FREE_LIMITS = { plans: 2, uploads: 3 };
const SLOTS = ['desayuno', 'comida', 'cena', 'snack'];
const LEVELS = [ // días en la app + usos mínimos
  { name: 'Starter', days: 0, uses: 0 },
  { name: 'Champ', days: 8, uses: 20 },
  { name: 'Star', days: 31, uses: 100 },
  { name: 'Legend', days: 121, uses: 300 },
];

const app = express();
app.disable('x-powered-by');
if (PROD || process.env.TRUST_PROXY) app.set('trust proxy', 1); // detrás de Caddy/Nginx
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());
app.use((req, res, next) => {
  res.set('X-Content-Type-Options', 'nosniff');
  res.set('Referrer-Policy', 'same-origin');
  res.set('X-Frame-Options', 'DENY');
  res.set('Content-Security-Policy', "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; script-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'");
  if (PROD) res.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  next();
});

// ---------- uploads ----------
const UPLOADS = path.join(DATA_DIR, 'uploads');
const upload = multer({
  storage: multer.diskStorage({
    destination: UPLOADS,
    filename: (req, file, cb) => {
      const ext = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' }[file.mimetype];
      cb(null, crypto.randomBytes(12).toString('hex') + ext);
    },
  }),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => cb(null, ['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)),
});
const uploadSingle = (field) => (req, res, next) =>
  upload.single(field)(req, res, (err) => {
    if (err) return res.status(400).json({ error: err.code === 'LIMIT_FILE_SIZE' ? 'La imagen supera 5 MB' : 'Error al subir la imagen' });
    next();
  });
const removeUpload = (url) => {
  if (url && url.startsWith('/uploads/')) fs.unlink(path.join(UPLOADS, path.basename(url)), () => {});
};

// ---------- helpers ----------
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const bad = (res, msg, code = 400) => res.status(code).json({ error: msg });
const str = (v, max) => String(v ?? '').trim().slice(0, max);
const int = (v) => { const n = Math.round(Number(v)); return Number.isFinite(n) && n >= 0 ? n : null; };

const rate = new Map();
function limiter(max, windowMs) {
  return (req, res, next) => {
    const key = req.ip + req.path;
    const now = Date.now();
    const hit = (rate.get(key) || []).filter((t) => now - t < windowMs);
    if (hit.length >= max) return bad(res, 'Demasiados intentos, espera unos minutos', 429);
    hit.push(now); rate.set(key, hit);
    next();
  };
}

function signIn(res, user) {
  const token = jwt.sign({ uid: user.id, tv: user.token_version || 0 }, JWT_SECRET, { expiresIn: '30d' });
  res.cookie('lm_token', token, { httpOnly: true, sameSite: 'lax', secure: PROD, maxAge: 30 * 24 * 3600 * 1000 });
}
function auth(req, res, next) {
  const t = req.cookies.lm_token;
  if (t) {
    try {
      const { uid, tv } = jwt.verify(t, JWT_SECRET);
      const u = db.prepare('SELECT * FROM users WHERE id = ?').get(uid);
      req.user = u && (u.token_version || 0) === (tv || 0) ? u : null; // cambiar la contraseña invalida las sesiones antiguas
    } catch { req.user = null; }
  }
  next();
}
const need = (req, res, next) => (req.user ? next() : bad(res, 'Inicia sesión para continuar', 401));
const isPro = (u) => !!(u && u.pro_until && new Date(u.pro_until + 'Z') > new Date());
const adminOnly = (req, res, next) => {
  const tokenOk = ADMIN_TOKEN && crypto.timingSafeEqual(Buffer.from(String(req.get('x-admin-token') || '').padEnd(64)), Buffer.from(ADMIN_TOKEN.padEnd(64)));
  if (tokenOk || (req.user && req.user.is_admin)) return next();
  bad(res, 'Solo administradores', 403);
};

function userStats(u) {
  const c = (sql) => db.prepare(sql).get(u.id).c;
  const saved = c('SELECT COUNT(*) c FROM saves WHERE user_id=?');
  const uploaded = c('SELECT COUNT(*) c FROM recipes WHERE author_id=?');
  const ratings = c('SELECT COUNT(*) c FROM ratings WHERE user_id=?');
  const plans = c('SELECT COUNT(*) c FROM plans WHERE user_id=?');
  const collections = c('SELECT COUNT(*) c FROM collections WHERE user_id=?');
  const cooked = c('SELECT COUNT(*) c FROM cook_log WHERE user_id=?'), comments = c('SELECT COUNT(*) c FROM comments WHERE user_id=?');
  const diaryDays = c('SELECT COUNT(DISTINCT date) c FROM food_log WHERE user_id=?');
  const uses = saved + uploaded + ratings + plans + collections + cooked + comments + diaryDays;
  const days = Math.floor((Date.now() - new Date(u.created_at + 'Z').getTime()) / 86400000);
  let li = 0;
  LEVELS.forEach((l, i) => { if (days >= l.days && uses >= l.uses) li = i; });
  const next = LEVELS[li + 1] || null;
  return { saved, uploaded, ratings, plans, collections, cooked, comments, diaryDays, uses, days, level: LEVELS[li].name, levelIndex: li,
    base: { days: LEVELS[li].days, uses: LEVELS[li].uses },
    next: next && { name: next.name, days: next.days, uses: next.uses },
    levels: LEVELS.map((l) => ({ name: l.name, days: l.days, uses: l.uses })) };
}
function publicUser(u) {
  return { id: u.id, username: u.username, email: u.email, display_name: u.display_name || u.username, avatar: u.avatar,
    email_verified: !!u.email_verified, goal: u.goal, calories: u.calories, allergies: u.allergies,
    profile: { sex: u.sex, age: u.age, height_cm: u.height_cm, weight_kg: u.weight_kg, activity: u.activity, diet: u.diet || 'omnivora', allergens: diet.fromList(u.allergens), onboarded: !!u.onboarded },
    targets: u.onboarded ? { kcal: u.calories, protein: u.target_protein, carbs: u.target_carbs, fat: u.target_fat } : null, pro: isPro(u), pro_until: u.pro_until, is_admin: !!u.is_admin,
    created_at: u.created_at, stats: userStats(u), limits: FREE_LIMITS };
}

const EDIT_FIELDS = ['title', 'description', 'ingredients', 'steps', 'kcal', 'protein', 'carbs', 'fat', 'time_min', 'servings'];
const getEdit = (uid, rid) => {
  const e = db.prepare('SELECT data, updated_at FROM recipe_edits WHERE user_id=? AND recipe_id=?').get(uid, rid);
  return e ? { ...JSON.parse(e.data), updated_at: e.updated_at } : null;
};
// Receta tal y como la ve ese usuario: original + sus cambios personales
function effective(r, uid) {
  const e = uid ? getEdit(uid, r.id) : null;
  if (!e) return r;
  const o = { ...r, notes: e.notes || '', _edited: e.updated_at, _orig: r, _edit_meta: e.step_meta };
  for (const k of EDIT_FIELDS) if (e[k] !== undefined) o[k] = k === 'ingredients' || k === 'steps' ? JSON.stringify(e[k]) : e[k];
  return o;
}

const RECIPE_SELECT = `SELECT r.*, u.username AS author_name, u.avatar AS author_avatar,
  (SELECT ROUND(AVG(stars),1) FROM ratings WHERE recipe_id=r.id) AS rating,
  (SELECT COUNT(*) FROM ratings WHERE recipe_id=r.id) AS rating_count FROM recipes r LEFT JOIN users u ON u.id=r.author_id`;
function shape(r0, user, full) {
  const r = effective(r0, user && user.id);
  const out = { id: r.id, title: r.title, section: r.section, meal: r.meal, description: r.description, image: r.image, emoji: r.emoji,
    kcal: r.kcal, protein: r.protein, carbs: r.carbs, fat: r.fat, time_min: r.time_min, servings: r.servings,
    rating: r.rating, rating_count: r.rating_count, author: r.author_id ? { id: r.author_id, username: r.author_name, avatar: r.author_avatar } : null,
    fit_alt_id: r.fit_alt_id, source_url: r.source_url, customized: !!r._edited, notes: r.notes || '', macros_est: !!r.macros_est && !(r._edited && r._orig && r.kcal !== r._orig.kcal) };
  { // alérgenos y dieta: si el usuario editó los ingredientes se recalculan con su versión
    const ings = JSON.parse(r.ingredients || '[]');
    const c = r._edited ? diet.classify(ings, r.title) : { allergens: diet.fromList(r.allergens), diet: r.diet || 'omnivora' };
    out.allergens = c.allergens; out.diet = c.diet;
    if (user) out.conflicts = personal.conflicts(user, { allergens: c.allergens, diet: c.diet, ingredientNames: ings.map((i) => i.name).join(' '), title: r.title });
  }
  if (user) out.saved = !!db.prepare('SELECT 1 FROM saves WHERE user_id=? AND recipe_id=?').get(user.id, r.id);
  if (full) {
    out.ingredients = JSON.parse(r.ingredients); out.steps = JSON.parse(r.steps);
    { const stored = r._edited ? r._edit_meta : (() => { try { return JSON.parse(r.step_meta || 'null'); } catch { return null; } })();
      out.step_meta = stepmeta.cleanMeta(stored, out.steps); }
    out.subs = personal.substitutionsFor(user, out.ingredients);
    if (r._edited) {
      const o = r._orig;
      out.edited_at = r._edited;
      out.original = { title: o.title, description: o.description, ingredients: JSON.parse(o.ingredients), steps: JSON.parse(o.steps),
        kcal: o.kcal, protein: o.protein, carbs: o.carbs, fat: o.fat, time_min: o.time_min, servings: o.servings };
    }
    if (user) out.my_rating = (db.prepare('SELECT stars FROM ratings WHERE user_id=? AND recipe_id=?').get(user.id, r.id) || {}).stars || null;
    if (r.fit_alt_id) { const a = db.prepare(RECIPE_SELECT + ' WHERE r.id=?').get(r.fit_alt_id); if (a) out.fit_alt = shape(a, user, false); }
    out.cheat_versions = db.prepare(RECIPE_SELECT + ' WHERE r.fit_alt_id=?').all(r.id).map((x) => shape(x, user, false));
  }
  return out;
}

function parseRecipeBody(body) {
  let d = body.data;
  if (typeof d === 'string') { try { d = JSON.parse(d); } catch { return { error: 'Datos de receta no válidos' }; } }
  d = d || body;
  const title = str(d.title, 120);
  if (title.length < 3) return { error: 'El título es demasiado corto' };
  const section = d.section === 'cheat' ? 'cheat' : 'fit';
  const meal = SLOTS.includes(d.meal) ? d.meal : 'comida';
  const ingredients = (Array.isArray(d.ingredients) ? d.ingredients : []).slice(0, 60).map((i) => ({
    name: str(i.name, 80), qty: i.qty === '' || i.qty == null || isNaN(Number(i.qty)) ? null : Number(i.qty), unit: str(i.unit, 20) })).filter((i) => i.name);
  const steps = (Array.isArray(d.steps) ? d.steps : []).slice(0, 40).map((s) => str(s, 600)).filter(Boolean);
  if (!ingredients.length) return { error: 'Añade al menos un ingrediente' };
  if (!steps.length) return { error: 'Añade al menos un paso' };
  let alt = int(d.fit_alt_id);
  if (section !== 'cheat' || !alt || !db.prepare("SELECT 1 FROM recipes WHERE id=? AND section='fit'").get(alt)) alt = null;
  const cls = diet.classify(ingredients, title), meta = stepmeta.cleanMeta(d.step_meta, steps);
  return { value: { title, section, meal, description: str(d.description, 600), emoji: str(d.emoji, 8) || (section === 'fit' ? '🥗' : '🍔'),
    allergens: diet.toList(cls.allergens), diet: cls.diet, step_meta: JSON.stringify(meta),
    ingredients: JSON.stringify(ingredients), steps: JSON.stringify(steps), kcal: int(d.kcal), protein: int(d.protein), carbs: int(d.carbs), fat: int(d.fat),
    time_min: int(d.time_min), servings: Math.max(1, int(d.servings) || 1), source_url: str(d.source_url, 300) || null, fit_alt_id: alt } };
}

// ---------- AUTH ----------
const api = express.Router();
api.use(auth);
api.use((req, res, next) => { if (req.method !== 'GET' && req.path !== '/event') res.on('finish', () => { if (res.statusCode < 400) require('./lib/backup').markDirty(); }); next(); });
// ---- Medición del embudo (contadores anónimos por día; sin cookies ni identificadores) ----
db.exec('CREATE TABLE IF NOT EXISTS events (day TEXT NOT NULL, name TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (day, name))');
const countEvent = (name) => { try { db.prepare("INSERT INTO events (day,name,n) VALUES (date('now'),?,1) ON CONFLICT(day,name) DO UPDATE SET n=n+1").run(name); } catch {} };
const SERVER_EVENTS = [[/^\/auth\/register$/, 'register_ok'], [/^\/auth\/login$/, 'login_ok'], [/^\/me\/profile$/, 'onboarding_ok'], [/^\/diary$/, 'diary_add'], [/^\/recipes\/\d+\/cooked$/, 'cooked'], [/^\/plans$/, 'plan_created'], [/^\/recipes$/, 'recipe_uploaded']];
api.use((req, res, next) => { if (req.method === 'POST') res.on('finish', () => { if (res.statusCode < 400) { const e = SERVER_EVENTS.find((x) => x[0].test(req.path)); if (e) countEvent(e[1]); } }); next(); });
api.use((req, res, next) => { // tras cualquier acción, concede los logros que ya se cumplan y los añade a la respuesta
  if (req.method === 'GET') return next();
  const json = res.json.bind(res);
  res.json = (body) => {
    try { if (req.user && res.statusCode < 400 && body && typeof body === 'object' && !Array.isArray(body)) { const f = progress.grant(db, req.user, req.get('x-today')); if (f.length) body.new_achievements = f; } }
    catch (e) { console.error('logros:', e.message); }
    return json(body);
  };
  next();
});

api.post('/auth/register', limiter(10, 15 * 60000), wrap((req, res) => {
  const username = str(req.body.username, 24), email = str(req.body.email, 120).toLowerCase(), password = String(req.body.password || '');
  if (!/^[\p{L}0-9_.]{3,24}$/u.test(username)) return bad(res, 'Usuario: 3-24 caracteres (letras, números, _ o .)');
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return bad(res, 'Email no válido');
  if (password.length < 8) return bad(res, 'La contraseña debe tener al menos 8 caracteres');
  if (req.body.accept !== true) return bad(res, 'Para crear la cuenta tienes que aceptar los términos y la política de privacidad');
  if (db.prepare('SELECT 1 FROM users WHERE username=? OR email=?').get(username, email)) return bad(res, 'Ese usuario o email ya existe', 409);
  const goal = ['perder grasa', 'mantener', 'ganar músculo'].includes(req.body.goal) ? req.body.goal : 'mantener';
  const info = db.prepare('INSERT INTO users (username,email,password_hash,display_name,goal,is_admin,email_verified,terms_at) VALUES (?,?,?,?,?,?,?,datetime(\'now\'))')
    .run(username, email, bcrypt.hashSync(password, 11), username, goal, ADMIN_EMAIL && email === ADMIN_EMAIL ? 1 : 0, process.env.DEMO_AUTOVERIFY ? 1 : 0); // DEMO_AUTOVERIFY=1: para demos sin servidor de correo
  const user = db.prepare('SELECT * FROM users WHERE id=?').get(info.lastInsertRowid);
  sendVerification(user).catch((e) => console.error('mail:', e.message));
  signIn(res, user);
  res.status(201).json({ user: publicUser(user) });
}));

// Tokens de un solo uso (guardamos solo el hash)
const sha = (t) => crypto.createHash('sha256').update(t).digest('hex');
function issueToken(userId, kind, hours) {
  const token = crypto.randomBytes(32).toString('hex');
  db.prepare('DELETE FROM auth_tokens WHERE user_id=? AND kind=?').run(userId, kind);
  db.prepare("INSERT INTO auth_tokens (user_id,kind,token_hash,expires_at) VALUES (?,?,?,datetime('now', ?))").run(userId, kind, sha(token), `+${hours} hours`);
  return token;
}
function consumeToken(token, kind) {
  const row = db.prepare("SELECT * FROM auth_tokens WHERE token_hash=? AND kind=? AND expires_at > datetime('now')").get(sha(String(token || '')), kind);
  if (!row) return null;
  db.prepare('DELETE FROM auth_tokens WHERE id=?').run(row.id);
  return row.user_id;
}
async function sendVerification(user) {
  const url = `${APP_URL}/#/verify?token=${issueToken(user.id, 'verify', 48)}`;
  await sendMail({ to: user.email, subject: 'Verifica tu email · Meals',
    text: `Hola ${user.username}, confirma tu email para poder subir recetas:\n${url}\n\nEl enlace caduca en 48 horas.`,
    html: mailLayout('Confirma tu email', `Hola ${esc(user.username)}, pulsa el botón para verificar tu cuenta y poder subir recetas.`, 'Verificar email', url) });
}
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

api.post('/auth/verify', wrap((req, res) => {
  const uid = consumeToken(req.body.token, 'verify');
  if (!uid) return bad(res, 'El enlace no es válido o ha caducado. Pide uno nuevo desde tu cuenta.', 400);
  db.prepare('UPDATE users SET email_verified=1 WHERE id=?').run(uid);
  res.json({ ok: true });
}));
api.post('/auth/resend-verification', need, limiter(3, 10 * 60000), wrap(async (req, res) => {
  if (req.user.email_verified) return res.json({ ok: true });
  await sendVerification(req.user);
  res.json({ ok: true });
}));
api.post('/auth/forgot', limiter(5, 15 * 60000), wrap(async (req, res) => {
  const user = db.prepare('SELECT * FROM users WHERE email=?').get(str(req.body.email, 120));
  if (user) {
    const url = `${APP_URL}/#/reset?token=${issueToken(user.id, 'reset', 1)}`;
    sendMail({ to: user.email, subject: 'Recupera tu contraseña · Meals',
      text: `Hola ${user.username}, para crear una contraseña nueva entra aquí (caduca en 1 hora):\n${url}\n\nSi no lo has pedido tú, ignora este email.`,
      html: mailLayout('Nueva contraseña', 'Pulsa el botón para elegir una contraseña nueva. El enlace caduca en 1 hora. Si no lo has pedido tú, ignora este email.', 'Cambiar contraseña', url) })
      .catch((e) => console.error('mail:', e.message));
  }
  res.json({ ok: true }); // misma respuesta exista o no el email (no revela qué cuentas existen)
}));
api.post('/auth/reset', limiter(10, 15 * 60000), wrap((req, res) => {
  const password = String(req.body.password || '');
  if (password.length < 8) return bad(res, 'La contraseña debe tener al menos 8 caracteres');
  const uid = consumeToken(req.body.token, 'reset');
  if (!uid) return bad(res, 'El enlace no es válido o ha caducado. Pide uno nuevo.');
  db.prepare('UPDATE users SET password_hash=?, token_version=token_version+1, email_verified=1 WHERE id=?').run(bcrypt.hashSync(password, 11), uid); // llegar por email demuestra que es suyo
  db.prepare('DELETE FROM auth_tokens WHERE user_id=?').run(uid);
  const user = db.prepare('SELECT * FROM users WHERE id=?').get(uid);
  signIn(res, user);
  res.json({ user: publicUser(user) });
}));

api.post('/auth/login', limiter(10, 15 * 60000), wrap((req, res) => {
  const id = str(req.body.email, 120);
  const user = db.prepare('SELECT * FROM users WHERE email=? OR username=?').get(id, id);
  if (!user || !bcrypt.compareSync(String(req.body.password || ''), user.password_hash)) return bad(res, 'Email o contraseña incorrectos', 401);
  signIn(res, user);
  res.json({ user: publicUser(user) });
}));
api.post('/auth/logout', (req, res) => { res.clearCookie('lm_token'); res.json({ ok: true }); });

// ---------- PERFIL ----------
api.get('/me', (req, res) => res.json({ user: req.user ? publicUser(req.user) : null }));

api.patch('/me', need, wrap((req, res) => {
  const u = req.user, b = req.body;
  const display = b.display_name !== undefined ? str(b.display_name, 40) || u.username : u.display_name;
  const goal = ['perder grasa', 'mantener', 'ganar músculo'].includes(b.goal) ? b.goal : u.goal;
  const cal = b.calories !== undefined ? Math.min(6000, Math.max(800, int(b.calories) || u.calories)) : u.calories;
  const allergies = b.allergies !== undefined ? str(b.allergies, 200) : u.allergies;
  const dietV = diet.DIETS.includes(b.diet) ? b.diet : (u.diet || 'omnivora');
  const allergens = b.allergens !== undefined ? diet.toList((Array.isArray(b.allergens) ? b.allergens : diet.fromList(b.allergens)).filter((a) => diet.ALLERGENS.includes(a))) : (u.allergens || '');
  db.prepare('UPDATE users SET display_name=?, goal=?, calories=?, allergies=?, diet=?, allergens=? WHERE id=?').run(display, goal, cal, allergies, dietV, allergens, u.id);
  res.json({ user: publicUser(db.prepare('SELECT * FROM users WHERE id=?').get(u.id)) });
}));

api.post('/me/avatar', need, uploadSingle('avatar'), wrap((req, res) => {
  if (!req.file) return bad(res, 'Sube una imagen JPG, PNG o WebP');
  removeUpload(req.user.avatar);
  db.prepare('UPDATE users SET avatar=? WHERE id=?').run('/uploads/' + req.file.filename, req.user.id);
  res.json({ user: publicUser(db.prepare('SELECT * FROM users WHERE id=?').get(req.user.id)) });
}));
api.delete('/me/avatar', need, (req, res) => {
  removeUpload(req.user.avatar);
  db.prepare('UPDATE users SET avatar=NULL WHERE id=?').run(req.user.id);
  res.json({ user: publicUser(db.prepare('SELECT * FROM users WHERE id=?').get(req.user.id)) });
});

api.delete('/me', need, wrap((req, res) => {
  if (!bcrypt.compareSync(String(req.body.password || ''), req.user.password_hash)) return bad(res, 'Contraseña incorrecta', 401);
  removeUpload(req.user.avatar);
  db.prepare('DELETE FROM users WHERE id=?').run(req.user.id);
  res.clearCookie('lm_token'); res.json({ ok: true });
}));

api.post('/pro/trial', need, (req, res) => {
  // Aquí se conectaría Stripe. De momento: 7 días de prueba una sola vez.
  if (req.user.pro_until) return bad(res, 'Ya has usado la prueba gratuita', 409);
  db.prepare("UPDATE users SET pro_until=datetime('now','+7 days') WHERE id=?").run(req.user.id);
  res.json({ user: publicUser(db.prepare('SELECT * FROM users WHERE id=?').get(req.user.id)) });
});

// ---------- RECETAS ----------
api.get('/recipes', (req, res) => {
  const where = [], args = [];
  if (['fit', 'cheat'].includes(req.query.section)) { where.push('r.section=?'); args.push(req.query.section); }
  if (SLOTS.includes(req.query.meal)) { where.push('r.meal=?'); args.push(req.query.meal); }
  if (req.query.q) { where.push('(r.title LIKE ? OR r.ingredients LIKE ?)'); const q = `%${str(req.query.q, 60).replace(/[%_]/g, '')}%`; args.push(q, q); }
  if (req.query.mine && req.user) { where.push('r.author_id=?'); args.push(req.user.id); }
  const order = { rating: 'rating DESC, rating_count DESC', kcal: 'r.kcal ASC', protein: 'r.protein DESC', recent: 'r.id DESC' }[req.query.sort] || 'r.id DESC';
  let rows = db.prepare(`${RECIPE_SELECT} ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY ${order} LIMIT 600`).all(...args);
  // filtros de dieta y alérgenos: ?diet=vegetariana  ?sin=gluten,lactosa  ?safe=1 (tu perfil)
  const wantDiet = diet.DIETS.includes(req.query.diet) ? req.query.diet : null;
  const sin = diet.fromList(str(req.query.sin, 120)).filter((a) => diet.ALLERGENS.includes(a));
  if (wantDiet || sin.length) rows = rows.filter((r) => diet.dietFits(r.diet, wantDiet) && !sin.some((a) => diet.fromList(r.allergens).includes(a)));
  if (req.query.safe && req.user) rows = rows.filter((r) => personal.rowIsSafe(req.user, r));
  res.json({ recipes: rows.slice(0, 300).map((r) => shape(r, req.user)) });
});

api.get('/recipes/:id', (req, res) => {
  const r = db.prepare(RECIPE_SELECT + ' WHERE r.id=?').get(req.params.id);
  if (!r) return bad(res, 'Receta no encontrada', 404);
  res.json({ recipe: shape(r, req.user, true) });
});

api.post('/recipes', need, uploadSingle('image'), wrap((req, res) => {
  if (!req.user.email_verified) { if (req.file) removeUpload('/uploads/' + req.file.filename); return res.status(403).json({ error: 'Verifica tu email para subir recetas', code: 'unverified' }); }
  const p = parseRecipeBody(req.body);
  if (p.error) { if (req.file) removeUpload('/uploads/' + req.file.filename); return bad(res, p.error); }
  if (!isPro(req.user) && userStats(req.user).uploaded >= FREE_LIMITS.uploads) {
    if (req.file) removeUpload('/uploads/' + req.file.filename);
    return bad(res, `Has llegado al límite de ${FREE_LIMITS.uploads} recetas subidas. Pásate a PRO para subir sin límite.`, 402);
  }
  const v = { ...p.value, image: req.file ? '/uploads/' + req.file.filename : null, author_id: req.user.id };
  const info = db.prepare(`INSERT INTO recipes (title,section,meal,description,image,emoji,ingredients,steps,kcal,protein,carbs,fat,time_min,servings,author_id,source_url,fit_alt_id,allergens,diet,step_meta)
    VALUES (@title,@section,@meal,@description,@image,@emoji,@ingredients,@steps,@kcal,@protein,@carbs,@fat,@time_min,@servings,@author_id,@source_url,@fit_alt_id,@allergens,@diet,@step_meta)`).run(v);
  tagRecipes(); // si no trae macros, se estiman
  res.status(201).json({ id: info.lastInsertRowid });
}));

api.put('/recipes/:id', need, uploadSingle('image'), wrap((req, res) => {
  const r = db.prepare('SELECT * FROM recipes WHERE id=?').get(req.params.id);
  if (!r) return bad(res, 'Receta no encontrada', 404);
  if (r.author_id !== req.user.id && !req.user.is_admin) return bad(res, 'No es tu receta', 403);
  const p = parseRecipeBody(req.body);
  if (p.error) return bad(res, p.error);
  const image = req.file ? '/uploads/' + req.file.filename : r.image;
  if (req.file) removeUpload(r.image);
  db.prepare(`UPDATE recipes SET title=@title,section=@section,meal=@meal,description=@description,image=@image,emoji=@emoji,ingredients=@ingredients,steps=@steps,
    kcal=@kcal,protein=@protein,carbs=@carbs,fat=@fat,time_min=@time_min,servings=@servings,fit_alt_id=@fit_alt_id,allergens=@allergens,diet=@diet,step_meta=@step_meta,macros_est=CASE WHEN @kcal IS NULL THEN NULL ELSE 0 END WHERE id=@id`).run({ ...p.value, image, id: r.id });
  tagRecipes();
  res.json({ id: r.id });
}));

api.delete('/recipes/:id', need, (req, res) => {
  const r = db.prepare('SELECT * FROM recipes WHERE id=?').get(req.params.id);
  if (!r) return bad(res, 'Receta no encontrada', 404);
  if (r.author_id !== req.user.id && !req.user.is_admin) return bad(res, 'No es tu receta', 403);
  removeUpload(r.image);
  db.prepare('DELETE FROM recipes WHERE id=?').run(r.id);
  res.json({ ok: true });
});

api.post('/recipes/:id/rate', need, (req, res) => {
  const stars = int(req.body.stars);
  if (!stars || stars < 1 || stars > 5) return bad(res, 'La valoración va de 1 a 5 estrellas');
  const r = db.prepare('SELECT author_id FROM recipes WHERE id=?').get(req.params.id);
  if (!r) return bad(res, 'Receta no encontrada', 404);
  if (r.author_id === req.user.id) return bad(res, 'No puedes valorar tu propia receta');
  db.prepare(`INSERT INTO ratings (user_id,recipe_id,stars) VALUES (?,?,?) ON CONFLICT(user_id,recipe_id) DO UPDATE SET stars=excluded.stars`).run(req.user.id, req.params.id, stars);
  res.json({ recipe: shape(db.prepare(RECIPE_SELECT + ' WHERE r.id=?').get(req.params.id), req.user, true) });
});

// ---------- MI VERSIÓN DE UNA RECETA GUARDADA ----------
api.put('/recipes/:id/edit', need, wrap((req, res) => {
  const r = db.prepare('SELECT id FROM recipes WHERE id=?').get(req.params.id);
  if (!r) return bad(res, 'Receta no encontrada', 404);
  if (!db.prepare('SELECT 1 FROM saves WHERE user_id=? AND recipe_id=?').get(req.user.id, r.id)) return bad(res, 'Guarda la receta para poder editarla', 409);
  const p = parseRecipeBody(req.body);
  if (p.error) return bad(res, p.error);
  let d = req.body.data; if (typeof d === 'string') d = JSON.parse(d); d = d || req.body;
  const v = p.value;
  const data = { title: v.title, description: v.description, ingredients: JSON.parse(v.ingredients), steps: JSON.parse(v.steps), kcal: v.kcal, protein: v.protein,
    carbs: v.carbs, fat: v.fat, time_min: v.time_min, servings: v.servings, notes: str(d.notes, 1000), step_meta: JSON.parse(v.step_meta) };
  db.prepare(`INSERT INTO recipe_edits (user_id,recipe_id,data) VALUES (?,?,?) ON CONFLICT(user_id,recipe_id) DO UPDATE SET data=excluded.data, updated_at=datetime('now')`).run(req.user.id, r.id, JSON.stringify(data));
  res.json({ recipe: shape(db.prepare(RECIPE_SELECT + ' WHERE r.id=?').get(r.id), req.user, true) });
}));
api.delete('/recipes/:id/edit', need, (req, res) => { // revertir al original
  db.prepare('DELETE FROM recipe_edits WHERE user_id=? AND recipe_id=?').run(req.user.id, req.params.id);
  const r = db.prepare(RECIPE_SELECT + ' WHERE r.id=?').get(req.params.id);
  if (!r) return bad(res, 'Receta no encontrada', 404);
  res.json({ recipe: shape(r, req.user, true) });
});

// ---------- GUARDADOS Y COLECCIONES ----------
const ownCollection = (user, id) => db.prepare('SELECT * FROM collections WHERE id=? AND user_id=?').get(id, user.id);

api.post('/recipes/:id/save', need, (req, res) => {
  if (!db.prepare('SELECT 1 FROM recipes WHERE id=?').get(req.params.id)) return bad(res, 'Receta no encontrada', 404);
  let cid = int(req.body.collection_id);
  if (cid && !ownCollection(req.user, cid)) cid = null;
  db.prepare(`INSERT INTO saves (user_id,recipe_id,collection_id) VALUES (?,?,?) ON CONFLICT(user_id,recipe_id) DO UPDATE SET collection_id=excluded.collection_id`).run(req.user.id, req.params.id, cid || null);
  res.json({ saved: true });
});
api.delete('/recipes/:id/save', need, (req, res) => {
  db.prepare('DELETE FROM saves WHERE user_id=? AND recipe_id=?').run(req.user.id, req.params.id);
  db.prepare('DELETE FROM recipe_edits WHERE user_id=? AND recipe_id=?').run(req.user.id, req.params.id);
  res.json({ saved: false });
});
api.get('/saved', need, (req, res) => {
  const cid = req.query.collection_id === undefined ? undefined : int(req.query.collection_id);
  const rows = db.prepare(`${RECIPE_SELECT} JOIN saves s ON s.recipe_id=r.id WHERE s.user_id=? ${cid === undefined ? '' : cid === null || cid === 0 ? 'AND s.collection_id IS NULL' : 'AND s.collection_id=' + cid} ORDER BY s.created_at DESC`).all(req.user.id);
  res.json({ recipes: rows.map((r) => shape(r, req.user)) });
});

api.get('/collections', need, (req, res) => {
  const rows = db.prepare(`SELECT c.*, (SELECT COUNT(*) FROM saves s WHERE s.collection_id=c.id) AS recipes,
    (SELECT COUNT(*) FROM collections k WHERE k.parent_id=c.id) AS folders FROM collections c WHERE c.user_id=? ORDER BY c.name`).all(req.user.id);
  res.json({ collections: rows });
});
api.post('/collections', need, (req, res) => {
  const name = str(req.body.name, 40);
  if (!name) return bad(res, 'Ponle nombre a la colección');
  let parent = int(req.body.parent_id);
  if (parent && !ownCollection(req.user, parent)) parent = null;
  const info = db.prepare('INSERT INTO collections (user_id,parent_id,name) VALUES (?,?,?)').run(req.user.id, parent || null, name);
  res.status(201).json({ id: info.lastInsertRowid });
});
api.patch('/collections/:id', need, (req, res) => {
  const c = ownCollection(req.user, req.params.id);
  if (!c) return bad(res, 'Colección no encontrada', 404);
  const name = str(req.body.name, 40);
  if (!name) return bad(res, 'Ponle nombre a la colección');
  db.prepare('UPDATE collections SET name=? WHERE id=?').run(name, c.id);
  res.json({ ok: true });
});
api.delete('/collections/:id', need, (req, res) => {
  const c = ownCollection(req.user, req.params.id);
  if (!c) return bad(res, 'Colección no encontrada', 404);
  db.prepare('DELETE FROM collections WHERE id=?').run(c.id); // sub-carpetas en cascada; las recetas quedan guardadas sin carpeta
  res.json({ ok: true });
});

// ---------- PLANINGS ----------
const ownPlan = (user, id) => db.prepare('SELECT * FROM plans WHERE id=? AND user_id=?').get(id, user.id);
function planDetail(plan, user) {
  const items = db.prepare(`SELECT pi.day, pi.slot, r.id, r.title, r.emoji, r.image, r.section, r.kcal, r.protein, r.carbs, r.fat
    FROM plan_items pi JOIN recipes r ON r.id=pi.recipe_id WHERE pi.plan_id=?`).all(plan.id)
    .map((i) => { const e = effective({ ...i, ingredients: '[]', steps: '[]' }, user.id); return { ...i, title: e.title, kcal: e.kcal, protein: e.protein, carbs: e.carbs, fat: e.fat }; });
  const days = Array.from({ length: 7 }, (_, d) => {
    const its = items.filter((i) => i.day === d);
    return { day: d, items: its, kcal: its.reduce((s, i) => s + (i.kcal || 0), 0), protein: its.reduce((s, i) => s + (i.protein || 0), 0) };
  });
  return { ...plan, days };
}
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

function algorithmPlan(planId, kcalTarget, includeCheat, user) {
  const pools = {};
  const safe = (r) => !user || personal.rowIsSafe(user, r);
  for (const s of SLOTS) pools[s] = db.prepare("SELECT id,title,kcal,protein,allergens,diet,ingredients FROM recipes WHERE section='fit' AND meal=? AND kcal IS NOT NULL").all(s).filter(safe);
  const protTarget = user && user.target_protein ? user.target_protein : null;
  const ins = db.prepare('INSERT OR REPLACE INTO plan_items (plan_id,day,slot,recipe_id) VALUES (?,?,?,?)');
  const main = ['desayuno', 'comida', 'cena'];
  for (let d = 0; d < 7; d++) {
    let best = null;
    for (let t = 0; t < 120; t++) {
      const pick = {};
      for (const s of SLOTS) { const p = pools[s]; pick[s] = p.length ? p[Math.floor(Math.random() * p.length)] : null; }
      if (!main.every((s) => pick[s])) continue;
      const tot = SLOTS.reduce((a, s) => a + (pick[s] ? pick[s].kcal : 0), 0);
      const prot = SLOTS.reduce((a, s) => a + (pick[s] ? pick[s].protein || 0 : 0), 0);
      const score = Math.abs(tot - kcalTarget) + (protTarget ? 4 * Math.max(0, protTarget - prot) : 0); // se penaliza quedarse corto de proteína
      if (!best || score < best.score) best = { pick, score };
    }
    if (!best) continue;
    for (const s of SLOTS) if (best.pick[s]) ins.run(planId, d, s, best.pick[s].id);
  }
  if (includeCheat) { // un cheet meal el domingo en la cena
    const c = db.prepare("SELECT id,title,allergens,diet,ingredients FROM recipes WHERE section='cheat' AND meal IN ('cena','comida') ORDER BY RANDOM()").all().find(safe);
    if (c) ins.run(planId, 6, 'cena', c.id);
  }
}

async function aiPlan(planId, kcalTarget, user) {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return false;
  const recipes = db.prepare('SELECT id,title,section,meal,kcal,protein FROM recipes WHERE kcal IS NOT NULL').all();
  const prompt = `Eres nutricionista. Crea un planing semanal (7 días, slots desayuno/comida/cena/snack) usando SOLO estas recetas (JSON). Objetivo del usuario: ${user.goal}, ${kcalTarget} kcal/día, alergias: ${[user.allergens, user.allergies].filter(Boolean).join(' ') || 'ninguna'}, dieta: ${user.diet || 'omnívora'}. Usa como mucho 1 receta "cheat" en toda la semana. Responde SOLO con JSON: [{"day":0-6,"slot":"...","recipe_id":N}]\n${JSON.stringify(recipes)}`;
  const resp = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST',
    headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify({ model: process.env.ANTHROPIC_MODEL || 'claude-sonnet-4-5', max_tokens: 3000, messages: [{ role: 'user', content: prompt }] }) });
  if (!resp.ok) return false;
  const text = (await resp.json()).content?.[0]?.text || '';
  const arr = JSON.parse(text.slice(text.indexOf('['), text.lastIndexOf(']') + 1));
  const ids = new Set(recipes.map((r) => r.id));
  const ins = db.prepare('INSERT OR REPLACE INTO plan_items (plan_id,day,slot,recipe_id) VALUES (?,?,?,?)');
  let n = 0;
  for (const it of arr) if (ids.has(it.recipe_id) && SLOTS.includes(it.slot) && it.day >= 0 && it.day <= 6) { ins.run(planId, it.day, it.slot, it.recipe_id); n++; }
  return n > 0;
}

api.get('/plans', need, (req, res) => {
  const rows = db.prepare(`SELECT p.*, (SELECT COUNT(*) FROM plan_items WHERE plan_id=p.id) AS items FROM plans p WHERE user_id=? ORDER BY id DESC`).all(req.user.id);
  res.json({ plans: rows });
});
api.post('/plans', need, wrap(async (req, res) => {
  if (!isPro(req.user) && userStats(req.user).plans >= FREE_LIMITS.plans)
    return bad(res, `Has llegado al límite de ${FREE_LIMITS.plans} planings gratuitos. Pásate a PRO para crear planings ilimitados.`, 402);
  const name = str(req.body.name, 60) || 'Mi planing';
  const mode = ['user', 'algorithm', 'ai'].includes(req.body.mode) ? req.body.mode : 'user';
  const kcal = Math.min(6000, Math.max(800, int(req.body.kcal) || req.user.calories));
  const id = db.prepare('INSERT INTO plans (user_id,name,mode,kcal_target) VALUES (?,?,?,?)').run(req.user.id, name, mode, kcal).lastInsertRowid;
  let usedMode = mode;
  if (mode === 'ai') { let ok = false; try { ok = await aiPlan(id, kcal, req.user); } catch { ok = false; } if (!ok) { algorithmPlan(id, kcal, !!req.body.cheat, req.user); usedMode = 'algorithm'; } }
  else if (mode === 'algorithm') algorithmPlan(id, kcal, !!req.body.cheat, req.user);
  if (usedMode !== mode) db.prepare('UPDATE plans SET mode=? WHERE id=?').run(usedMode, id);
  res.status(201).json({ id, mode: usedMode, ai_fallback: usedMode !== mode });
}));
api.get('/plans/:id', need, (req, res) => {
  const p = ownPlan(req.user, req.params.id);
  if (!p) return bad(res, 'Planing no encontrado', 404);
  res.json({ plan: planDetail(p, req.user) });
});
api.patch('/plans/:id', need, (req, res) => {
  const p = ownPlan(req.user, req.params.id);
  if (!p) return bad(res, 'Planing no encontrado', 404);
  db.prepare('UPDATE plans SET name=? WHERE id=?').run(str(req.body.name, 60) || p.name, p.id);
  res.json({ ok: true });
});
api.put('/plans/:id/items', need, (req, res) => {
  const p = ownPlan(req.user, req.params.id);
  if (!p) return bad(res, 'Planing no encontrado', 404);
  const day = int(req.body.day), slot = req.body.slot;
  if (day === null || day > 6 || !SLOTS.includes(slot)) return bad(res, 'Día o momento no válido');
  if (req.body.recipe_id == null) db.prepare('DELETE FROM plan_items WHERE plan_id=? AND day=? AND slot=?').run(p.id, day, slot);
  else {
    if (!db.prepare('SELECT 1 FROM recipes WHERE id=?').get(req.body.recipe_id)) return bad(res, 'Receta no encontrada', 404);
    db.prepare('INSERT OR REPLACE INTO plan_items (plan_id,day,slot,recipe_id) VALUES (?,?,?,?)').run(p.id, day, slot, req.body.recipe_id);
  }
  res.json({ plan: planDetail(p, req.user) });
});
api.delete('/plans/:id', need, (req, res) => {
  const p = ownPlan(req.user, req.params.id);
  if (!p) return bad(res, 'Planing no encontrado', 404);
  db.prepare('DELETE FROM plans WHERE id=?').run(p.id);
  res.json({ ok: true });
});

// Lista de la compra: suma cantidades de los ingredientes de todas las recetas del planing
const GROUPS = [ // en el orden en que se recorre el súper
  ['Frutas y verduras', /pl[aá]tano|aguacate|tomate|cebolla|ajo\b|pimiento|calabac[ií]n|calabaza|zanahoria|espinaca|pepino|lechuga|champi|seta|lima|lim[oó]n|naranja|manzana|fresa|ar[aá]ndano|frutos rojos|mango|pi[ñn]a|boniato|patata|berenjena|br[oó]coli|coliflor|jud[ií]as verdes|r[uú]cula|cilantro|albahaca|perejil|jalape|puerro|apio|ma[ií]z dulce|esp[aá]rrago|remolacha|uva|pera|kiwi|melocot[oó]n/i],
  ['Carnes y pescados', /pollo|pavo|ternera|cerdo|bacon|beicon|panceta|guanciale|jam[oó]n|salm[oó]n|at[uú]n|bacalao|merluza|gamba|langostino|calamar|sepia|mejill|pescado|carne|salchicha|chorizo|lomo|pechuga|alb[oó]ndiga|rape\b|sardina|caballa/i],
  ['Huevos y lácteos', /huevo|clara|yema|yogur|leche|queso|mozzarella|parmesano|pecorino|gorgonzola|nata\b|mantequilla|skyr|cottage|reques[oó]n|k[eé]fir|helado/i],
  ['Panadería y pasta', /\bpan\b|wrap|tortilla|pasta|espagueti|macarron|fideos|harina|avena|cereal|galleta|masa|arroz|cusc[uú]s|quinoa|base de/i],
  ['Despensa', /./]];
api.get('/plans/:id/shopping', need, (req, res) => {
  const p = ownPlan(req.user, req.params.id);
  if (!p) return bad(res, 'Planing no encontrado', 404);
  const rows = db.prepare('SELECT r.id, r.ingredients FROM plan_items pi JOIN recipes r ON r.id=pi.recipe_id WHERE pi.plan_id=?').all(p.id)
    .map((r) => effective(r, req.user.id)); // usa TU versión de cada receta
  const map = new Map();
  for (const r of rows) for (const i of JSON.parse(r.ingredients)) {
    const key = i.name.toLowerCase() + '|' + (i.unit || '').toLowerCase();
    const cur = map.get(key) || { name: i.name, unit: i.unit || '', qty: i.qty == null ? null : 0 };
    if (i.qty != null && cur.qty != null) cur.qty += i.qty;
    map.set(key, cur);
  }
  const out = {};
  for (const it of map.values()) {
    const g = GROUPS.find(([, re]) => re.test(it.name))[0];
    (out[g] = out[g] || []).push({ ...it, qty: it.qty == null ? null : Math.round(it.qty * 10) / 10 });
  }
  for (const g in out) out[g].sort((a, b) => a.name.localeCompare(b.name, 'es'));
  const ordered = {}; for (const [g] of GROUPS) if (out[g]) ordered[g] = out[g];
  res.json({ groups: ordered, total: map.size });
});

// ---------- ADMIN (importador TikTok y similares) ----------
api.post('/admin/recipes', adminOnly, uploadSingle('image'), wrap((req, res) => {
  const p = parseRecipeBody(req.body);
  if (p.error) return bad(res, p.error);
  const dup = db.prepare('SELECT id FROM recipes WHERE (source_url IS NOT NULL AND source_url=?) OR title=?').get(p.value.source_url || '', p.value.title);
  if (dup) return res.status(409).json({ error: 'Receta ya importada', id: dup.id });
  const v = { ...p.value, image: req.file ? '/uploads/' + req.file.filename : null, author_id: null };
  const id = db.prepare(`INSERT INTO recipes (title,section,meal,description,image,emoji,ingredients,steps,kcal,protein,carbs,fat,time_min,servings,author_id,source_url,fit_alt_id,allergens,diet,step_meta)
    VALUES (@title,@section,@meal,@description,@image,@emoji,@ingredients,@steps,@kcal,@protein,@carbs,@fat,@time_min,@servings,@author_id,@source_url,@fit_alt_id,@allergens,@diet,@step_meta)`).run(v).lastInsertRowid;
  res.status(201).json({ id });
}));

const CLIENT_EVENTS = new Set(['view_explore', 'view_recipe', 'view_saved', 'view_diary', 'view_pro', 'view_me', 'register_view', 'register_submit', 'tour_skip', 'tour_done', 'tour_skip_all', 'install_click', 'cta_banner', 'cta_recipe']);
api.post('/event', (req, res) => { const n = String((req.body || {}).name || ''); if (CLIENT_EVENTS.has(n)) countEvent(n); res.status(204).end(); });
api.get('/admin/funnel', need, (req, res) => {
  if (!req.user.is_admin) return bad(res, 'No autorizado', 403);
  const days = Math.min(90, int(req.query.days) || 30);
  const t = {}; for (const r of db.prepare("SELECT name, SUM(n) n FROM events WHERE day >= date('now', ?) GROUP BY name").all(`-${days} days`)) t[r.name] = r.n;
  const g = (k) => t[k] || 0, pct = (a, b) => (b ? Math.round((a / b) * 1000) / 10 : null);
  res.json({ days, totals: t, rates: { visita_a_receta: pct(g('view_recipe'), g('view_explore')), receta_a_registro: pct(g('register_view'), g('view_recipe')), registro_form_a_cuenta: pct(g('register_ok'), g('register_view')), cuenta_a_onboarding: pct(g('onboarding_ok'), g('register_ok')), onboarding_a_diario: pct(g('diary_add'), g('onboarding_ok')), tutorial_saltado: pct(g('tour_skip') + g('tour_skip_all'), g('tour_skip') + g('tour_skip_all') + g('tour_done')) } });
});
require('./routes-extra')(api, { db, need, wrap, bad, str, int, isPro, publicUser, userStats, shape, effective, RECIPE_SELECT, SLOTS, uploadSingle, removeUpload, limiter, planDetail, ownPlan, personal, diet, nutrition, progress });
api.use((req, res) => bad(res, 'No encontrado', 404));
app.use('/api', api);

require('./routes-seo')(app, db);
app.get('/healthz', (req, res) => { db.prepare('SELECT 1').get(); res.send('ok'); });
app.use('/uploads', express.static(UPLOADS, { maxAge: '7d', setHeaders: (r) => r.set('Content-Disposition', 'inline') }));
app.get('/sw.js', (req, res) => { res.set('Cache-Control', 'no-cache'); res.set('Service-Worker-Allowed', '/'); res.type('application/javascript').sendFile(path.join(__dirname, 'public', 'sw.js')); });
app.use(express.static(path.join(__dirname, 'public'), { extensions: ['html'], setHeaders: (r, f) => { if (/\.(js|css|webmanifest)$/.test(f)) r.set('Cache-Control', 'no-cache'); else if (/\.(png|jpe?g|webp|svg|ico)$/.test(f)) r.set('Cache-Control', 'public, max-age=604800'); } }));
app.use((req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));

app.use((err, req, res, next) => { console.error(err); res.status(500).json({ error: 'Error del servidor' }); });

if (require.main === module) { app.listen(PORT, () => console.log(`Meals → http://localhost:${PORT}`)); require('./lib/backup').schedule(db, DATA_DIR); }
module.exports = app;
