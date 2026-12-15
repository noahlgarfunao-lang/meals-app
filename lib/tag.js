// Clasifica (alérgenos, dieta), saca fuegos/tiempos y estima macros de las recetas que aún no lo tienen.
const diet = require('./diet');
const stepmeta = require('./stepmeta');
const macros = require('./macros');
module.exports = function tagRecipes(db) {
  const rows = db.prepare('SELECT id, title, ingredients, steps FROM recipes WHERE allergens IS NULL OR diet IS NULL OR step_meta IS NULL').all();
  const up = db.prepare('UPDATE recipes SET allergens=?, diet=?, step_meta=? WHERE id=?');
  for (const r of rows) {
    const ings = JSON.parse(r.ingredients || '[]'), steps = JSON.parse(r.steps || '[]'), c = diet.classify(ings, r.title);
    up.run(diet.toList(c.allergens), c.diet, JSON.stringify(stepmeta.cleanMeta(null, steps)), r.id);
  }
  // Recetas sin macros: se estiman a partir de los ingredientes (macros_est=1). Si no se puede, macros_est=0 y se dejan vacías.
  const nomac = db.prepare('SELECT id, ingredients, servings FROM recipes WHERE kcal IS NULL AND macros_est IS NULL').all();
  const setM = db.prepare('UPDATE recipes SET kcal=?, protein=?, carbs=?, fat=?, macros_est=1 WHERE id=?'), skip = db.prepare('UPDATE recipes SET macros_est=0 WHERE id=?');
  let est = 0;
  for (const r of nomac) {
    const e = macros.estimate(JSON.parse(r.ingredients || '[]'), r.servings);
    if (e) { setM.run(e.kcal, e.protein, e.carbs, e.fat, r.id); est++; } else skip.run(r.id);
  }
  return rows.length + est;
};
