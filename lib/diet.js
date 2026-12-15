// Clasifica una receta por alérgenos y tipo de dieta a partir de los nombres de sus ingredientes.
// Es una ayuda orientativa (palabras clave): la app lo avisa siempre y no sustituye leer la etiqueta.
const A = {
  gluten: /\b(trigo|harina(?! de (garbanzo|arroz|ma[ií]z|almendra|coco|sarraceno))|pan\b|pan de|panini|wrap|tortillas? de (trigo|harina)|tortillas? mexicana|burrito|pasta\b|espagueti|macarron|fideos|tallarines|lasa[ñn]a|canel[oó]n|cusc[uú]s|couscous|bulgur|seit[aá]n|cerveza|rebozad|empanad|pan rallado|picatostes|avena|cebada|centeno|masa de pizza|base de pizza|masa filo|hojaldre|galleta|bizcocho|brioche|nachos|tostada|cruasan|croissant|sémola|semola|gnocchi|soja texturizada)/i,
  lactosa: /\b(leche(?! de (coco|almendra|avena|soja|arroz))|yogur(?! (vegetal|de soja|de coco))|queso|mozzarella|parmesano|pecorino|cheddar|gorgonzola|roquefort|feta|burrata|mascarpone|ricotta|cottage|reques[oó]n|skyr|k[eé]fir|nata\b|crema agria|crema fresca|mantequilla(?! de (cacahuete|almendra))|helado|whey|case[ií]na|prote[ií]na(?! vegetal| de (guisante|soja|arroz))|suero)/i,
  huevo: /\b(huevo|clara|yema|mayonesa|alioli|merengue)/i,
  pescado: /\b(at[uú]n|salm[oó]n|bacalao|merluza|rape\b|anchoa|sardina|caballa|lubina|dorada|pescado|trucha|pez espada|bonito|surimi|palitos de cangrejo|lenguado|abadejo|boquer[oó]n)/i,
  marisco: /\b(gamba|langostino|calamar|sepia|pulpo|mejill[oó]n|almeja|marisco|cangrejo|vieira|berberecho|camar[oó]n|chipir[oó]n|zambur|navaja|surimi|palitos de cangrejo)/i,
  'frutos secos': /\b(almendra|nuez|nueces|avellana|pistacho|anacardo|pi[ñn]ones|frutos secos|praliné|turr[oó]n|nutella)/i,
  cacahuete: /\b(cacahuete|man[ií]|crema de cacahuete)/i,
  soja: /\b(soja|tofu|edamame|tempeh|miso|tamari)/i,
  sésamo: /\b(s[eé]samo|tahini|tahin|hummus|humus)/i,
};
const MEAT = /\b(pollo|pavo|ternera|cerdo|jam[oó]n|bacon|beicon|panceta|pancetta|guanciale|chorizo|salchicha|carne|cordero|pechuga|solomillo|lomo|hamburguesa|conejo|pato|costilla|alb[oó]ndiga|salami|pepperoni|mortadela|york|fiambre|foie|morcilla|cecina|vac[ií]no|picada)/i;
const DAIRY_EGG = /\b(huevo|clara|yema|mayonesa|alioli|leche(?! de (coco|almendra|avena|soja|arroz))|yogur(?! (vegetal|de soja|de coco))|queso|mozzarella|parmesano|pecorino|cheddar|gorgonzola|roquefort|feta|burrata|mascarpone|ricotta|cottage|reques[oó]n|skyr|k[eé]fir|nata\b|mantequilla(?! de (cacahuete|almendra))|helado|whey|case[ií]na|prote[ií]na(?! vegetal)|miel|gelatina|merengue)/i;
const FISH = new RegExp(A.pescado.source + '|' + A.marisco.source, 'i');

const ALLERGENS = Object.keys(A);
const DIETS = ['omnivora', 'pescetariana', 'vegetariana', 'vegana']; // de menos a más estricta

function classify(ingredients, title = '') {
  const names = (ingredients || []).map((i) => (typeof i === 'string' ? i : i.name || '')).join(' | ');
  const text = names + ' | ' + title;
  const allergens = ALLERGENS.filter((k) => A[k].test(names) || (k === 'gluten' && /\b(burrito|panini|pizza|wrap|lasa[ñn]a|canel[oó]n|pasta)\b/i.test(title) && !/sin gluten|de garbanzo|de coliflor|de aguacate/i.test(title)));
  let diet = 'vegana';
  if (MEAT.test(text)) diet = 'omnivora';
  else if (FISH.test(text)) diet = 'pescetariana';
  else if (DAIRY_EGG.test(text)) diet = 'vegetariana';
  return { allergens, diet };
}
const ingredientAllergens = (name) => ALLERGENS.filter((k) => A[k].test(name));
const ingredientDiet = (name) => (MEAT.test(name) ? 'omnivora' : FISH.test(name) ? 'pescetariana' : DAIRY_EGG.test(name) ? 'vegetariana' : 'vegana');
// ¿una receta de dieta `have` encaja con quien sigue la dieta `want`?
const dietFits = (have, want) => !want || want === 'omnivora' || DIETS.indexOf(have) >= DIETS.indexOf(want);
const toList = (a) => (a && a.length ? ',' + a.join(',') + ',' : '');
const fromList = (s) => String(s || '').split(',').map((x) => x.trim()).filter(Boolean);

module.exports = { ALLERGENS, DIETS, classify, ingredientAllergens, ingredientDiet, dietFits, toList, fromList };
