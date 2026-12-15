// Copia de seguridad en un repositorio PRIVADO de GitHub, para hostings sin disco permanente (p. ej. Render gratis).
// Variables: BACKUP_GITHUB_TOKEN (token con permiso Contents: lectura y escritura SOLO sobre ese repo) y BACKUP_REPO ("usuario/meals-data").
// Al arrancar se restaura (tools/restore.js); mientras corre se guarda si hubo cambios y al apagarse (SIGTERM).
const fs = require('fs');
const os = require('os');
const path = require('path');
const zlib = require('zlib');
const crypto = require('crypto');

const API = process.env.BACKUP_API || 'https://api.github.com';
const FILE = 'meals-backup.json.gz';
const clean = (v) => String(v || '').trim().replace(/^["']|["']$/g, '').trim();
const cfg = () => ({ token: clean(process.env.BACKUP_GITHUB_TOKEN), repo: clean(process.env.BACKUP_REPO).replace(/^https:\/\/github\.com\//, '').replace(/\.git$/, ''), branch: clean(process.env.BACKUP_BRANCH) || 'main' });
const enabled = () => { const c = cfg(); return !!(c.token && c.repo); };
const hdr = (c, extra = {}) => ({ Authorization: `Bearer ${c.token}`, 'User-Agent': 'meals-backup', 'X-GitHub-Api-Version': '2022-11-28', ...extra });
const MAX_UPLOADS_BYTES = 40 * 1024 * 1024;

async function assertPrivate(c) {
  const r = await fetch(`${API}/repos/${c.repo}`, { headers: hdr(c, { Accept: 'application/vnd.github+json' }) });
  if (!r.ok) throw new Error(`no se puede leer el repositorio de copias (${r.status})`);
  if (!(await r.json()).private) throw new Error('el repositorio de copias es PÚBLICO: no se usa (guarda contraseñas cifradas)');
}

function pack(dbFile, uploadsDir) {
  const uploads = {}; let total = 0;
  if (fs.existsSync(uploadsDir)) for (const f of fs.readdirSync(uploadsDir)) {
    const p = path.join(uploadsDir, f); const st = fs.statSync(p);
    if (!st.isFile() || total + st.size > MAX_UPLOADS_BYTES) continue;
    uploads[f] = fs.readFileSync(p).toString('base64'); total += st.size;
  }
  return zlib.gzipSync(JSON.stringify({ v: 1, at: new Date().toISOString(), db: fs.readFileSync(dbFile).toString('base64'), uploads }));
}

let lastHash = '', dirty = false, running = false;
const markDirty = () => { dirty = true; };

async function backupNow(db, dataDir) {
  if (!enabled() || running) return false;
  running = true;
  const snap = path.join(os.tmpdir(), `meals-snap-${process.pid}.db`);
  try {
    const c = cfg();
    await assertPrivate(c);
    try { fs.unlinkSync(snap); } catch {}
    db.exec(`VACUUM INTO '${snap.replace(/'/g, "''")}'`);
    const body = pack(snap, path.join(dataDir, 'uploads'));
    const hash = crypto.createHash('sha256').update(fs.readFileSync(snap)).digest('hex');
    if (hash === lastHash) { dirty = false; return false; }
    const url = `${API}/repos/${c.repo}/contents/${FILE}`;
    let sha;
    const cur = await fetch(`${url}?ref=${encodeURIComponent(c.branch)}`, { headers: hdr(c, { Accept: 'application/vnd.github+json' }) });
    if (cur.ok) sha = (await cur.json()).sha; else if (cur.status !== 404) throw new Error(`leer copia anterior: ${cur.status}`);
    const put = await fetch(url, { method: 'PUT', headers: hdr(c, { Accept: 'application/vnd.github+json', 'Content-Type': 'application/json' }),
      body: JSON.stringify({ message: `copia ${new Date().toISOString()}`, content: body.toString('base64'), branch: c.branch, ...(sha ? { sha } : {}) }) });
    if (!put.ok) throw new Error(`subir copia: ${put.status}`);
    lastHash = hash; dirty = false;
    console.log(`Copia de seguridad guardada (${Math.round(body.length / 1024)} KB)`);
    return true;
  } catch (e) { console.error('Copia de seguridad falló:', e.message); return false; }
  finally { running = false; try { fs.unlinkSync(snap); } catch {} }
}

// Se ejecuta ANTES de abrir la base de datos (tools/restore.js).
async function restore(dataDir) {
  if (!enabled()) return 'sin configurar';
  const dbFile = path.join(dataDir, 'leanmeals.db');
  if (fs.existsSync(dbFile)) return 'ya hay base de datos local';
  const c = cfg();
  await assertPrivate(c);
  const r = await fetch(`${API}/repos/${c.repo}/contents/${FILE}?ref=${encodeURIComponent(c.branch)}`, { headers: hdr(c, { Accept: 'application/vnd.github.raw+json' }) });
  if (r.status === 404) return 'todavía no hay copia';
  if (!r.ok) throw new Error(`descargar copia: ${r.status}`);
  const data = JSON.parse(zlib.gunzipSync(Buffer.from(await r.arrayBuffer())).toString());
  fs.mkdirSync(path.join(dataDir, 'uploads'), { recursive: true });
  for (const x of ['', '-wal', '-shm']) try { fs.unlinkSync(dbFile + x); } catch {}
  fs.writeFileSync(dbFile, Buffer.from(data.db, 'base64'));
  for (const [name, b64] of Object.entries(data.uploads || {})) if (/^[\w.-]+$/.test(name)) fs.writeFileSync(path.join(dataDir, 'uploads', name), Buffer.from(b64, 'base64'));
  return `restaurada la copia del ${data.at}`;
}

function schedule(db, dataDir, everyMs = 3 * 60 * 1000) {
  if (!enabled()) return;
  console.log('Copia de seguridad en GitHub activada');
  const t = setInterval(() => { if (dirty) backupNow(db, dataDir); }, everyMs); t.unref();
  setTimeout(() => backupNow(db, dataDir), 60 * 1000).unref(); // primera copia al minuto de arrancar
  process.on('SIGTERM', async () => { try { await backupNow(db, dataDir); } finally { process.exit(0); } });
}

module.exports = { enabled, markDirty, backupNow, restore, schedule };
