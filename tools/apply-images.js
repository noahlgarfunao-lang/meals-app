// Asigna las fotos de public/img/recipes/credits.json a las recetas con ese título (solo si aún no tienen foto).
const fs = require('fs'), path = require('path');
module.exports = function applyImages(db) {
  const list = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'public', 'img', 'recipes', 'credits.json'), 'utf8'));
  const up = db.prepare("UPDATE recipes SET image=? WHERE title=? AND (image IS NULL OR image='')");
  let n = 0; for (const r of list) n += Number(up.run(r.file, r.title).changes);
  return n;
};
if (require.main === module) { const db = require('../db').db; console.log(`✓ ${module.exports(db)} fotos asignadas`); }
