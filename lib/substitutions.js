// Sustituciones habituales. "fixes" = alérgenos/dieta que resuelve la alternativa (para ponerla primero si te afecta).
const S = [
  { re: /yogur griego|yogur natural|yogur\b/i, alts: [
    { name: 'Skyr natural', note: 'Más proteína, kcal parecidas', fixes: [] },
    { name: 'Yogur de soja sin azúcar', note: 'Sin lactosa y apto vegano', fixes: ['lactosa', 'vegana'] },
    { name: 'Yogur sin lactosa', note: 'Mismo sabor, sin lactosa', fixes: ['lactosa'] }] },
  { re: /leche\b(?! de)/i, alts: [
    { name: 'Bebida de avena sin azúcar', note: 'Sin lactosa y vegana (con gluten si no es certificada)', fixes: ['lactosa', 'vegana'] },
    { name: 'Bebida de soja sin azúcar', note: 'Sin lactosa, más proteína', fixes: ['lactosa', 'vegana'] },
    { name: 'Leche sin lactosa', note: 'Misma receta, sin lactosa', fixes: ['lactosa'] }] },
  { re: /queso|mozzarella|parmesano|cheddar|cottage|reques[oó]n/i, alts: [
    { name: 'Queso sin lactosa', note: 'Mismo uso, sin lactosa', fixes: ['lactosa'] },
    { name: 'Queso vegano (almendra o anacardo)', note: 'Apto vegano; revisa frutos secos', fixes: ['lactosa', 'vegana'] },
    { name: 'Levadura nutricional', note: 'Sabor a queso, casi sin grasa', fixes: ['lactosa', 'vegana'] }] },
  { re: /mantequilla/i, alts: [{ name: 'Aceite de oliva (¾ de la cantidad)', note: 'Sin lactosa y vegana', fixes: ['lactosa', 'vegana'] }] },
  { re: /nata\b/i, alts: [
    { name: 'Nata vegetal de avena o soja', note: 'Sin lactosa', fixes: ['lactosa', 'vegana'] },
    { name: 'Yogur griego', note: 'Menos grasa y más proteína', fixes: [] }] },
  { re: /huevo/i, alts: [
    { name: '1 cda de semillas de lino molidas + 3 cdas de agua (por huevo)', note: 'Sirve en horneados; apto vegano', fixes: ['huevo', 'vegana', 'vegetariana'] },
    { name: 'Tofu firme desmenuzado', note: 'Para revueltos', fixes: ['huevo', 'vegana'] }] },
  { re: /clara/i, alts: [{ name: 'Claras líquidas pasteurizadas', note: 'Más cómodas, mismo resultado', fixes: [] }, { name: 'Tofu sedoso', note: 'Sin huevo', fixes: ['huevo', 'vegana'] }] },
  { re: /harina de trigo|harina\b(?! de (avena|garbanzo|arroz|almendra))/i, alts: [
    { name: 'Harina de avena (sin gluten certificada)', note: 'Más fibra', fixes: ['gluten'] },
    { name: 'Harina de arroz', note: 'Sin gluten, textura más ligera', fixes: ['gluten'] },
    { name: 'Harina de garbanzo', note: 'Sin gluten y más proteína', fixes: ['gluten'] }] },
  { re: /avena/i, alts: [{ name: 'Copos de avena sin gluten certificados', note: 'Igual, apta celíacos', fixes: ['gluten'] }, { name: 'Copos de quinoa', note: 'Sin gluten', fixes: ['gluten'] }] },
  { re: /pasta|espagueti|macarron|fideos|tallarines/i, alts: [
    { name: 'Pasta de legumbres (lenteja o garbanzo)', note: 'Sin gluten y más proteína', fixes: ['gluten'] },
    { name: 'Pasta de arroz o maíz', note: 'Sin gluten', fixes: ['gluten'] },
    { name: 'Espaguetis de calabacín', note: 'Menos kcal', fixes: ['gluten'] }] },
  { re: /\bpan\b|wrap|tortilla de trigo|tortilla de harina/i, alts: [
    { name: 'Pan o wrap sin gluten', note: 'Apto celíacos', fixes: ['gluten'] },
    { name: 'Hoja de lechuga o col', note: 'Menos kcal y sin gluten', fixes: ['gluten'] }] },
  { re: /salsa de soja/i, alts: [{ name: 'Tamari sin gluten', note: 'Mismo sabor', fixes: ['gluten'] }, { name: 'Coco aminos', note: 'Sin soja', fixes: ['soja'] }] },
  { re: /tofu/i, alts: [{ name: 'Garbanzos o lentejas cocidas', note: 'Sin soja', fixes: ['soja'] }, { name: 'Pechuga de pollo', note: 'Más proteína (no vegana)', fixes: ['soja'] }] },
  { re: /pollo|pechuga/i, alts: [
    { name: 'Pavo', note: 'Muy parecido en macros', fixes: [] },
    { name: 'Tofu firme', note: 'Vegano', fixes: ['vegana', 'vegetariana', 'pescetariana'] },
    { name: 'Garbanzos', note: 'Vegano, más fibra', fixes: ['vegana', 'vegetariana', 'pescetariana'] }] },
  { re: /ternera|carne picada|cerdo/i, alts: [
    { name: 'Pavo picado', note: 'Menos grasa', fixes: [] },
    { name: 'Soja texturizada hidratada', note: 'Vegana, mucha proteína', fixes: ['vegana', 'vegetariana', 'pescetariana'] },
    { name: 'Lentejas cocidas', note: 'Vegana', fixes: ['vegana', 'vegetariana', 'pescetariana'] }] },
  { re: /at[uú]n|salm[oó]n|bacalao|merluza/i, alts: [
    { name: 'Caballa o sardinas en conserva', note: 'Más omega-3', fixes: [] },
    { name: 'Garbanzos', note: 'Sin pescado y vegano', fixes: ['pescado', 'vegana', 'vegetariana'] }] },
  { re: /gamba|langostino|calamar|sepia/i, alts: [{ name: 'Pollo troceado', note: 'Sin marisco', fixes: ['marisco'] }, { name: 'Champiñones laminados', note: 'Sin marisco y vegano', fixes: ['marisco', 'vegana', 'vegetariana', 'pescetariana'] }] },
  { re: /miel/i, alts: [{ name: 'Sirope de agave o de arce', note: 'Apto vegano', fixes: ['vegana'] }, { name: 'Edulcorante (stevia o eritritol)', note: 'Sin azúcar', fixes: [] }] },
  { re: /cacahuete/i, alts: [{ name: 'Crema de semillas de girasol', note: 'Sin cacahuete ni frutos secos', fixes: ['cacahuete', 'frutos secos'] }] },
  { re: /almendra|nuez|nueces|avellana|anacardo|pistacho/i, alts: [{ name: 'Semillas de calabaza o girasol', note: 'Sin frutos secos', fixes: ['frutos secos'] }] },
  { re: /prote[ií]na|whey/i, alts: [{ name: 'Proteína vegetal (guisante o arroz)', note: 'Sin lactosa y vegana', fixes: ['lactosa', 'vegana'] }] },
  { re: /mayonesa|alioli/i, alts: [{ name: 'Yogur griego con ajo y limón', note: 'Menos grasa, sin huevo', fixes: ['huevo'] }, { name: 'Mayonesa vegana', note: 'Sin huevo', fixes: ['huevo', 'vegana'] }] },
  { re: /hummus|tahini/i, alts: [{ name: 'Crema de aguacate', note: 'Sin sésamo', fixes: ['sésamo'] }] },
  { re: /az[uú]car\b/i, alts: [{ name: 'Eritritol o stevia', note: 'Sin calorías', fixes: [] }, { name: 'Plátano maduro machacado', note: 'Endulza y aporta fibra', fixes: [] }] },
];
function forIngredient(name) {
  const e = S.find((s) => s.re.test(name));
  return e ? e.alts : [];
}
module.exports = { forIngredient };
