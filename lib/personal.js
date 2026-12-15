// Todo lo que depende del perfil del usuario: dieta, alérgenos, alimentos que evita y sustituciones.
const diet = require('./diet');
const subs = require('./substitutions');

const avoidTerms = (user) => String((user && user.allergies) || '').split(/[,;\n]/).map((x) => x.trim().toLowerCase()).filter((x) => x.length >= 3);

// Lo que choca de una receta (ya clasificada) con el perfil
function conflicts(user, rec) {
  if (!user) return null;
  const mine = diet.fromList(user.allergens);
  const al = (rec.allergens || []).filter((a) => mine.includes(a));
  const dietBad = !diet.dietFits(rec.diet || 'omnivora', user.diet);
  const hay = ((rec.ingredientNames || '') + ' ' + (rec.title || '')).toLowerCase();
  const avoid = avoidTerms(user).filter((t) => hay.includes(t));
  return al.length || dietBad || avoid.length ? { allergens: al, diet: dietBad ? user.diet : null, avoid } : null;
}
// Fila SQL de recetas → ¿es segura para este usuario?
function rowIsSafe(user, row) {
  const ings = (() => { try { return JSON.parse(row.ingredients || '[]'); } catch { return []; } })();
  return !conflicts(user, { allergens: diet.fromList(row.allergens), diet: row.diet, ingredientNames: ings.map((i) => i.name).join(' '), title: row.title });
}
// Alternativas para cada ingrediente, con las que resuelven TU problema primero
function substitutionsFor(user, ingredients) {
  const mine = user ? diet.fromList(user.allergens) : [];
  const out = {};
  ingredients.forEach((ing, idx) => {
    const flags = diet.ingredientAllergens(ing.name).filter((a) => mine.includes(a));
    const dietBad = user && !diet.dietFits(diet.ingredientDiet(ing.name), user.diet);
    const need = [...flags, ...(dietBad ? [user.diet] : [])];
    const alts = subs.forIngredient(ing.name).map((a) => ({ name: a.name, note: a.note, apt: need.length > 0 && need.every((n) => a.fixes.includes(n)) }));
    alts.sort((a, b) => Number(b.apt) - Number(a.apt));
    if (alts.length || flags.length || dietBad) out[idx] = { alts, flags, diet_conflict: !!dietBad };
  });
  return out;
}
module.exports = { conflicts, rowIsSafe, substitutionsFor, avoidTerms };
