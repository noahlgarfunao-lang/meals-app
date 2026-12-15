// Estimación de calorías y macros a partir de los ingredientes (tabla de composición por 100 g/ml).
// Es una aproximación: sirve para las recetas que no traen macros y se marca como "estimado".
// [regex, kcal, proteína, hidratos, grasa, gramos por unidad (opcional)] — el primer patrón que encaje gana.
const F = [
  [/caldo|fumet|agua|hielo|caf[eé]|l[ií]quido de/, 3, 0.3, 0.3, 0.1],
  [/clara/, 52, 11, 0.7, 0.2, 33], [/yema/, 322, 16, 3.6, 27, 17], [/huevo/, 143, 12.6, 0.7, 9.5, 58],
  [/pollo (cocinado|asado|desmenuzado|en conserva|cocido)|pechuga de pollo cocida|tiras de pollo|pollo en conserva/, 165, 31, 0, 3.6, 120],
  [/muslo|contramuslo/, 190, 19, 0, 12, 150], [/pechuga|pollo/, 110, 23, 0, 1.5, 180], [/jam[oó]n (de pollo|cocido|york)|fiambre|taquitos de pavo|pavo|jam[oó]n de pavo/, 110, 19, 1, 3, 20],
  [/jam[oó]n|cecina/, 240, 30, 0, 13, 15], [/bacon|beicon|panceta|guanciale/, 400, 14, 0, 38, 15], [/chorizo|salchicha/, 380, 20, 2, 33, 40],
  [/carne picada.*(magra|93)|ternera magra/, 150, 21, 0, 7], [/carne picada de cerdo|carne picada mixta|secreto|cerdo/, 260, 17, 0, 21], [/pulled pork/, 220, 20, 4, 14],
  [/hamburguesa/, 230, 17, 0, 18, 120], [/carne picada|ternera|carne|rabo de toro/, 190, 19, 0, 12],
  [/at[uú]n|bonito en conserva/, 112, 25, 0, 1, 56], [/salm[oó]n/, 200, 20, 0, 13, 150], [/bacalao|merluza|rape|pescado/, 85, 18, 0, 1, 150],
  [/gamba|langostino|camar[oó]n/, 90, 19, 1, 1, 15], [/calamar|sepia|chipir[oó]n|mejill[oó]n|almeja|pulpo/, 85, 15, 3, 1.5, 100],
  [/leche (entera)/, 62, 3.2, 4.7, 3.3], [/leche (desnatada|baja en grasa)/, 35, 3.4, 5, 0.2], [/leche|bebida de avena|bebida vegetal|bebida de/, 45, 2.5, 5, 1.5],
  [/yogur (griego )?(natural )?0%|yogur 0|yogur proteico|queso fresco (batido|desnatado)|skyr/, 55, 10, 4, 0.3, 125], [/yogur griego (ligero)/, 70, 9, 4, 2, 125], [/yogur griego/, 97, 9, 4, 5, 125], [/yogur|k[eé]fir/, 60, 4, 5, 3, 125],
  [/cottage.*(bajo|ligero)|queso cottage bajo/, 72, 12, 3, 1.5], [/cottage|reques[oó]n/, 98, 11, 3.4, 4.3], [/ricotta/, 170, 11, 3, 13],
  [/queso crema (ligero|light)/, 160, 9, 6, 11], [/queso crema/, 340, 6, 4, 34], [/mozzarella (ligera|light)/, 180, 22, 2, 10, 125], [/mozzarella/, 280, 22, 2.2, 22, 125],
  [/queso (rallado )?ligero|queso duro bajo en grasa|havarti ligero/, 230, 29, 1.5, 12, 20], [/parmesano|queso rallado|queso para gratinar/, 360, 30, 1, 26, 20], [/cheddar|queso curado|queso de oveja|roquefort|provola|stracchino|arz[uú]a|queso en lonchas|queso/, 330, 22, 1.5, 26, 20],
  [/nata/, 340, 2, 3, 35], [/mantequilla/, 740, 0.8, 0.6, 82], [/prote[ií]na/, 380, 80, 6, 5, 30],
  [/patatas? cocida|puré de boniato|papas/, 86, 1.9, 20, 0.1, 150], [/patata/, 77, 2, 17, 0.1, 200], [/boniato/, 86, 1.6, 20, 0.1, 250], [/[ñn]oquis/, 150, 3.5, 32, 0.5],
  [/arroz|quinoa|cusc[uú]s/, 360, 7, 79, 0.6], [/pasta de (lentejas|garbanzo)|lentejas en seco/, 340, 25, 50, 3], [/pasta|farfalle|h[eé]lices|espagueti|macarron/, 355, 12, 72, 1.5],
  [/placas de lasa/, 350, 12, 72, 1.5, 20], [/pan rallado|panko/, 360, 12, 72, 4], [/tortilla.*(integral)/, 280, 9, 45, 7, 45], [/tortilla.*carb balance/, 190, 13, 17, 7, 40], [/tortilla/, 300, 8, 50, 7, 45],
  [/pan de molde/, 270, 8, 48, 4, 30], [/pan\b|pan de/, 255, 9, 48, 2.5, 30], [/hojaldre/, 550, 7, 42, 38, 100], [/base de pizza|masa fina de pizza|masa de pizza/, 270, 8, 52, 3, 200], [/bechamel/, 110, 3, 9, 7],
  [/galletas? (integrales|de espelta)/, 400, 8, 65, 12, 8], [/galleta/, 440, 7, 70, 15, 8], [/copos de avena|avena|harina de avena/, 370, 13, 60, 7], [/harina de almendra/, 590, 21, 10, 50], [/harina integral/, 340, 12, 65, 2], [/harina/, 350, 10, 73, 1],
  [/almid[oó]n/, 360, 0.3, 88, 0], [/copos de ma[ií]z|cereales/, 370, 7, 84, 1], [/garbanzos/, 135, 8, 20, 2.6], [/obleas de papel de arroz/, 340, 0, 80, 0, 8], [/psyllium/, 200, 2, 80, 0],
  [/ma[ií]z/, 85, 3, 19, 1],
  [/az[uú]car/, 400, 0, 100, 0], [/\bmiel/, 300, 0.3, 82, 0], [/sirope/, 20, 0, 5, 0], [/chocolate blanco/, 540, 6, 59, 32], [/chocolate negro (85|90)/, 590, 11, 17, 48, 10], [/chocolate negro 70|chocolate negro|chocolate|pepitas de chocolate/, 540, 6, 40, 33, 10],
  [/cacao/, 230, 20, 12, 14], [/crema de cacahuete/, 600, 25, 15, 50, 16], [/anacardo/, 570, 18, 30, 44], [/pistacho/, 560, 20, 28, 45], [/almendra/, 580, 21, 9, 50], [/nuez|nueces/, 650, 15, 7, 65],
  [/chía|ch[ií]a/, 490, 17, 8, 31], [/s[eé]samo/, 570, 18, 12, 50], [/coco rallado/, 650, 6, 7, 65], [/aceite de coco/, 900, 0, 0, 100],
  [/aceite en espray/, 5, 0, 0, 0.5], [/aceite/, 900, 0, 0, 100], [/mayonesa (ligera|light)/, 280, 1, 10, 27], [/mayonesa|alioli/, 680, 1, 1, 75],
  [/aguacate/, 160, 2, 2, 15, 150], [/aceitunas negras/, 115, 0.8, 4, 10, 4], [/aceituna/, 150, 1, 4, 15, 4],
  [/cebolla|chalota/, 40, 1.1, 9, 0.1, 110], [/ajo en polvo|cebolla en polvo/, 0, 0, 0, 0], [/ajet|ajo/, 150, 6.4, 33, 0.5, 4], [/puerro/, 61, 1.5, 14, 0.3, 150],
  [/tomate (frito|tamizado)|salsa de tomate/, 80, 1.5, 10, 4], [/tomate (triturado|en conserva|natural)/, 30, 1.3, 5, 0.3], [/tomate concentrado/, 80, 4, 15, 0.5], [/tomates? cherry/, 18, 0.9, 3.9, 0.2, 15], [/tomate/, 18, 0.9, 3.9, 0.2, 120],
  [/zanahoria/, 41, 0.9, 10, 0.2, 80], [/calabac[ií]n/, 17, 1.2, 3, 0.3, 200], [/berenjena/, 25, 1, 6, 0.2, 250], [/pimientos? del piquillo/, 30, 1, 6, 0.4, 20], [/pimiento/, 25, 1, 6, 0.3, 150],
  [/pepinillo/, 12, 0.5, 2, 0.2, 25], [/pepino/, 15, 0.7, 3.6, 0.1, 200], [/lechuga|r[uú]cula|can[oó]nigos/, 15, 1.4, 2, 0.2, 40], [/espinaca/, 23, 2.9, 3.6, 0.4], [/br[oó]coli/, 34, 2.8, 7, 0.4, 300], [/coliflor/, 25, 2, 5, 0.3, 400],
  [/apio/, 16, 0.7, 3, 0.2, 40], [/champi[ñn]ones|seta/, 22, 3, 3.3, 0.3, 20], [/calabaza/, 26, 1, 6.5, 0.1], [/jengibre/, 80, 1.8, 18, 0.8, 10],
  [/zumo de lim[oó]n|lim[oó]n para zumo|zumo de lima|lima para zumo/, 22, 0.4, 7, 0.2, 30], [/lim[oó]n|lima/, 29, 1.1, 9, 0.3, 70], [/pl[aá]tano/, 90, 1.1, 23, 0.3, 110], [/manzana/, 52, 0.3, 14, 0.2, 180],
  [/fresa/, 32, 0.7, 7.7, 0.3, 15], [/ar[aá]ndano|frutos rojos/, 50, 0.8, 12, 0.3], [/mango/, 60, 0.8, 15, 0.4, 200], [/kiwi/, 61, 1.1, 15, 0.5, 75], [/uvas/, 69, 0.7, 18, 0.2], [/fruta tropical/, 60, 0.8, 14, 0.3],
  [/vino/, 85, 0.1, 2.6, 0], [/salsa de soja/, 60, 8, 5, 0.1], [/k[eé]tchup/, 40, 1, 9, 0.1], [/barbacoa.*sin az/, 60, 1, 13, 0.3], [/barbacoa/, 130, 1, 30, 0.5],
  [/mostaza/, 66, 4, 6, 4], [/pesto/, 450, 5, 4, 46], [/sriracha/, 90, 2, 19, 1], [/worcestershire|vinagre/, 20, 0, 5, 0], [/hierba|cilantro|perejil|albahaca|cebollino|tomillo|romero|laurel/, 25, 2, 4, 0.5],
];
const SKIP = /\b(sal|pimienta|or[eé]gano|pimen?t[oó]n|comino|c[uú]rcuma|canela|nuez moscada|cayena|curry|clavo|azafr[aá]n|vainilla|especias?|sazonador|finas hierbas|hierbas (italianas|proven)|copos de chile|chile|aj[ií]|peperoncino|levadura|bicarbonato|edulcorante|eritritol|esencia|extracto|laurel|ñora|polvo de|sal en escamas|sal gruesa|cubito|pedro xim)(?![a-zà-ú])/i;
const OIL_FRY = /fre[ií]r|rebozar|pintar|sart[eé]n|espray/i;
const UNIT = { g: 1, kg: 1000, ml: 1, l: 1000, lb: 454, onza: 28, pizca: 0.5, 'puñado': 30, rebanada: 30, 'lámina': 20, rama: 40, rodaja: 20, tarro: 200, sobre: 10, paquete: 125, barrita: 30, hebra: 0, grano: 0 };
function gramsFor(name, qty, unit, entry) {
  const n = name.toLowerCase(), u = (unit || '').toLowerCase();
  if (qty == null) return null;
  if (u in UNIT) return qty * UNIT[u];
  if (u === 'cda' || u === 'cucharada') return qty * (/aceite/.test(n) ? 13 : /miel/.test(n) ? 21 : /harina|avena|cacao|prote[ií]na|copos|almid/.test(n) ? 8 : /parmesano|queso rallado/.test(n) ? 7 : /az[uú]car|edulcorante/.test(n) ? 12 : 15);
  if (u === 'cdta' || u === 'cucharadita') return qty * (/aceite/.test(n) ? 4.5 : 5);
  if (u === 'taza') return qty * (/arroz/.test(n) ? 185 : /avena/.test(n) ? 90 : /harina/.test(n) ? 120 : 240);
  if (u === 'diente') return qty * 4;
  if (u === 'lata') return qty * (/at[uú]n|bonito|pollo/.test(n) ? 56 : /tomate/.test(n) ? 400 : /garbanzo/.test(n) ? 240 : 100);
  if (u === 'bote') return qty * 125;
  if (u === 'loncha') return qty * (/jam[oó]n/.test(n) ? 15 : 20);
  if (u === 'cabeza') return qty * (/ajo/.test(n) ? 40 : 300);
  if (u === 'cubito') return 0;
  if (u === '' || u === 'ud' || u === 'unidad' || u === 'unidades' || u === 'parte') return entry && entry[5] ? qty * entry[5] * (/grande/.test(n) ? 1.4 : /peque/.test(n) ? 0.7 : 1) : null;
  return null;
}
// ingredientes = [{name, qty, unit}], raciones = nº de raciones de la receta. Devuelve null si no hay datos suficientes.
function estimate(ingredients, servings) {
  const t = { kcal: 0, protein: 0, carbs: 0, fat: 0 };
  let used = 0, missing = 0;
  for (const i of ingredients || []) {
    const name = String(i.name || ''), n = name.toLowerCase();
    if (SKIP.test(n) && !/aceite|crema|harina|salsa|jam[oó]n|queso|ajo\b/.test(n)) continue;
    const e = F.find((x) => x[0].test(n));
    if (!e) { if (i.qty != null && !/sal\b/.test(n)) missing++; continue; }
    if (e[1] === 0) continue;
    let g = gramsFor(n, i.qty, i.unit, e);
    if (g == null) { if (e[1] >= 90) missing++; continue; }
    if (/aceite/.test(n) && OIL_FRY.test(n)) g *= 0.25; // al freír, solo una parte se absorbe
    t.kcal += e[1] * g / 100; t.protein += e[2] * g / 100; t.carbs += e[3] * g / 100; t.fat += e[4] * g / 100; used++;
  }
  if (!used || missing > 1 || t.kcal < 60) return null;
  const s = Math.max(1, servings || 1);
  const out = { kcal: Math.round(t.kcal / s / 5) * 5, protein: Math.round(t.protein / s), carbs: Math.round(t.carbs / s), fat: Math.round(t.fat / s) };
  return out.kcal > 40 && out.kcal <= 1100 ? out : null; // fuera de lo razonable por ración: mejor no inventar
}
module.exports = { estimate };
