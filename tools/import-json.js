// Importa recetas desde un JSON (el que genera ChatGPT) directamente a la base de datos.
// Uso:  node tools/import-json.js recetas.json [--dry-run] [--fotos ./carpeta-fotos]
const fs = require('fs'), path = require('path');
const { db, DATA_DIR } = require('../db');
const MEALS = ['desayuno', 'comida', 'cena', 'snack'], num = (v) => (v === '' || v == null || isNaN(Number(v)) ? null : Math.round(Number(v)));
const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();

function importFile(file, { dry = false, fotos = null, quiet = false } = {}) {
  const say = (m) => { if (!quiet) console.log(m); };
  let data = JSON.parse(fs.readFileSync(file, 'utf8')); if (!Array.isArray(data)) data = data.recetas || data.recipes || [data];
  const ins = db.prepare(`INSERT INTO recipes (title,section,meal,description,image,emoji,ingredients,steps,kcal,protein,carbs,fat,time_min,servings,source_url,fit_alt_id)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`);
  let ok = 0, skip = 0; const errs = [];
  data.forEach((r, i) => {
  const t = String(r.title || r.titulo || '').trim(), tag = `#${i + 1} ${t || '(sin título)'}`;
  const ing = (r.ingredients || r.ingredientes || []).map((x) => ({ name: String(x.name || x.nombre || '').trim(), qty: num(x.qty ?? x.cantidad), unit: String(x.unit || x.unidad || '').trim() })).filter((x) => x.name);
  const steps = (r.steps || r.pasos || []).map((s) => String(s).trim()).filter(Boolean);
  if (t.length < 3 || !ing.length) { errs.push(`${tag}: faltan título o ingredientes`); return; }
  const url = r.source_url || r.url || null;
  if (db.prepare('SELECT 1 FROM recipes WHERE title=?').get(t)) { skip++; say(`= ya existe: ${tag}`); return; }
  const section = /cheat|cheet/.test(norm(r.section || r.seccion)) ? 'cheat' : 'fit';
  const meal = MEALS.includes(norm(r.meal || r.comida_del_dia)) ? norm(r.meal || r.comida_del_dia) : 'comida';
  let image = null;
  if (r.image_file && fotos) { const src = path.join(fotos, r.image_file);
    if (fs.existsSync(src)) { image = '/uploads/' + Date.now() + '-' + path.basename(src).replace(/[^\w.-]/g, '_'); if (!dry) { fs.mkdirSync(path.join(DATA_DIR, 'uploads'), { recursive: true }); fs.copyFileSync(src, path.join(DATA_DIR, image)); } }
    else errs.push(`${tag}: no encuentro la foto ${r.image_file}`); }
  let alt = null; if (section === 'cheat' && r.fit_alt_title) alt = db.prepare("SELECT id FROM recipes WHERE section='fit' AND title=?").get(r.fit_alt_title)?.id || null;
  if (!dry) ins.run(t, section, meal, String(r.description || r.descripcion || '').slice(0, 600), image, r.emoji || (section === 'fit' ? '🥗' : '🍔'),
    JSON.stringify(ing), JSON.stringify(steps), num(r.kcal), num(r.protein ?? r.proteina), num(r.carbs ?? r.carbohidratos), num(r.fat ?? r.grasas), num(r.time_min ?? r.tiempo_min), Math.max(1, num(r.servings ?? r.raciones) || 1), url, alt);
  ok++; say(`+ ${dry ? '(simulado) ' : ''}${tag} [${section}/${meal}]`);
});
say(`\n${ok} importadas, ${skip} repetidas, ${errs.length} con problemas`); errs.forEach((e) => say('  ! ' + e));
  return { ok, skip, errs };
}

module.exports = importFile;
if (require.main === module) {
  const args = process.argv.slice(2), fi = args.indexOf('--fotos'), file = args.find((a, i) => !a.startsWith('--') && !(fi >= 0 && i === fi + 1));
  if (!file) { console.log('Uso: node tools/import-json.js recetas.json [--dry-run] [--fotos carpeta]'); process.exit(1); }
  importFile(file, { dry: args.includes('--dry-run'), fotos: fi >= 0 ? args[fi + 1] : null });
}
