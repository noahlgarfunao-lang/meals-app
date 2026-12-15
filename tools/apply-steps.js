// Rellena los pasos de las recetas que no los tienen, con tools/pasos-recetas.json ({ "Título": ["paso 1", ...] }).
// Solo toca recetas con la lista de pasos vacía: nunca pisa pasos que ya existan.
const fs = require('fs');
const path = require('path');
module.exports = (db) => {
  const f = path.join(__dirname, 'pasos-recetas.json');
  if (!fs.existsSync(f)) return 0;
  const data = JSON.parse(fs.readFileSync(f, 'utf8'));
  const sel = db.prepare("SELECT id FROM recipes WHERE title=? AND (steps IS NULL OR steps='[]' OR steps='')");
  const up = db.prepare('UPDATE recipes SET steps=?, step_meta=NULL WHERE id=?');
  let n = 0;
  for (const [title, steps] of Object.entries(data)) {
    const r = sel.get(title);
    if (r && Array.isArray(steps) && steps.length) { up.run(JSON.stringify(steps), r.id); n++; }
  }
  if (n) console.log('Pasos añadidos a recetas:', n);
  return n;
};
if (require.main === module) { const { db } = require('../db'); module.exports(db); }
