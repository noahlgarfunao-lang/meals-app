// Recetas iniciales. Se pueden añadir más con tools/tiktok_import.py o desde la app.
const { db } = require('./db');

const I = (name, qty, unit = '') => ({ name, qty, unit });

const FIT = [
  { key: 'avena', title: 'Overnight oats de proteína y frutos rojos', meal: 'desayuno', emoji: '🥣', kcal: 380, protein: 28, carbs: 46, fat: 9, time: 5,
    desc: 'Se prepara la noche anterior y no necesitas cocinar nada. Saciante y con proteína.',
    ing: [I('Copos de avena', 50, 'g'), I('Yogur griego 0%', 150, 'g'), I('Leche semidesnatada', 100, 'ml'), I('Proteína whey vainilla', 20, 'g'), I('Frutos rojos', 80, 'g'), I('Semillas de chía', 5, 'g')],
    steps: ['Mezcla en un bote la avena, la leche, el yogur, la proteína y la chía.', 'Remueve bien hasta que no queden grumos.', 'Tapa y deja en la nevera mínimo 6 horas.', 'Por la mañana añade los frutos rojos por encima.'] },
  { key: 'tortita', title: 'Tortitas de avena y plátano', meal: 'desayuno', emoji: '🥞', kcal: 340, protein: 20, carbs: 44, fat: 9, time: 15,
    desc: 'Solo cuatro ingredientes y sin azúcar añadido.',
    ing: [I('Plátano maduro', 1, ''), I('Huevos', 2, ''), I('Copos de avena', 40, 'g'), I('Canela', 1, 'cdta'), I('Aceite de oliva', 1, 'cdta')],
    steps: ['Tritura el plátano, los huevos, la avena y la canela hasta obtener una masa fina.', 'Calienta una sartén antiadherente con unas gotas de aceite.', 'Vierte porciones pequeñas y cocina 2 minutos por cada lado.', 'Sirve con fruta fresca.'] },
  { key: 'pollo', title: 'Bowl de pollo, arroz integral y aguacate', meal: 'comida', emoji: '🍗', kcal: 560, protein: 46, carbs: 52, fat: 17, time: 25,
    desc: 'El clásico del tupper: equilibrado y fácil de repetir toda la semana.',
    ing: [I('Pechuga de pollo', 150, 'g'), I('Arroz integral cocido', 150, 'g'), I('Aguacate', 0.5, ''), I('Tomates cherry', 80, 'g'), I('Maíz', 40, 'g'), I('Lima', 0.5, ''), I('Aceite de oliva', 1, 'cdta')],
    steps: ['Corta el pollo en tiras, salpimienta y dóralo en la plancha 6-7 minutos.', 'Monta el bowl con el arroz en la base.', 'Añade el pollo, el aguacate en láminas, los tomates y el maíz.', 'Aliña con lima y aceite.'] },
  { key: 'salmon', title: 'Salmón al horno con verduras', meal: 'cena', emoji: '🐟', kcal: 480, protein: 38, carbs: 22, fat: 26, time: 25,
    desc: 'Una bandeja, cero complicaciones. Rico en omega 3.',
    ing: [I('Lomo de salmón', 150, 'g'), I('Calabacín', 1, ''), I('Pimiento rojo', 1, ''), I('Cebolla', 0.5, ''), I('Aceite de oliva', 1, 'cdta'), I('Limón', 0.5, '')],
    steps: ['Precalienta el horno a 200 °C.', 'Corta las verduras en tiras y ponlas en una bandeja con aceite y sal.', 'Hornea las verduras 10 minutos.', 'Añade el salmón con limón y hornea 12 minutos más.'] },
  { key: 'wrap', title: 'Wrap de pavo, hummus y espinacas', meal: 'comida', emoji: '🌯', kcal: 420, protein: 31, carbs: 38, fat: 14, time: 10,
    desc: 'Listo en 10 minutos, perfecto para llevar.',
    ing: [I('Tortilla integral', 1, ''), I('Pechuga de pavo', 80, 'g'), I('Hummus', 30, 'g'), I('Espinacas', 30, 'g'), I('Tomate', 0.5, '')],
    steps: ['Unta la tortilla con el hummus.', 'Añade el pavo, las espinacas y el tomate en rodajas.', 'Enrolla apretando bien y corta por la mitad.'] },
  { key: 'tortilla', title: 'Tortilla francesa de claras con champiñones', meal: 'cena', emoji: '🍳', kcal: 260, protein: 30, carbs: 6, fat: 12, time: 10,
    desc: 'Cena ligera y alta en proteína.',
    ing: [I('Huevo', 1, ''), I('Claras de huevo', 150, 'ml'), I('Champiñones', 120, 'g'), I('Ajo', 1, 'diente'), I('Aceite de oliva', 1, 'cdta')],
    steps: ['Saltea los champiñones laminados con el ajo 4 minutos.', 'Bate el huevo con las claras y sal.', 'Vierte sobre la sartén y cuaja a fuego medio.', 'Rellena con los champiñones y dobla.'] },
  { key: 'ensalada', title: 'Ensalada de garbanzos, atún y pepino', meal: 'comida', emoji: '🥗', kcal: 430, protein: 33, carbs: 40, fat: 14, time: 10,
    desc: 'Fresca, saciante y sin cocinar.',
    ing: [I('Garbanzos cocidos', 150, 'g'), I('Atún al natural', 1, 'lata'), I('Pepino', 0.5, ''), I('Tomate', 1, ''), I('Cebolla morada', 0.25, ''), I('Aceite de oliva', 1, 'cdta')],
    steps: ['Escurre los garbanzos y el atún.', 'Pica el pepino, el tomate y la cebolla.', 'Mezcla todo y aliña con aceite, sal y vinagre.'] },
  { key: 'yogur', title: 'Yogur griego con nueces y miel', meal: 'snack', emoji: '🍯', kcal: 220, protein: 17, carbs: 18, fat: 9, time: 2,
    desc: 'El snack que salva la tarde.',
    ing: [I('Yogur griego 0%', 170, 'g'), I('Nueces', 15, 'g'), I('Miel', 1, 'cdta')],
    steps: ['Pon el yogur en un bol.', 'Añade las nueces troceadas y la miel.'] },
  { key: 'pasta', title: 'Pasta integral con pavo y tomate', meal: 'comida', emoji: '🍝', kcal: 520, protein: 40, carbs: 62, fat: 11, time: 20,
    desc: 'Pasta de siempre en versión alta en proteína.',
    ing: [I('Pasta integral', 70, 'g'), I('Pavo picado', 120, 'g'), I('Tomate triturado', 150, 'g'), I('Cebolla', 0.5, ''), I('Ajo', 1, 'diente'), I('Albahaca', 3, 'hojas')],
    steps: ['Cuece la pasta según el paquete.', 'Sofríe la cebolla y el ajo, añade el pavo y dóralo.', 'Agrega el tomate y cocina 8 minutos.', 'Mezcla con la pasta y termina con albahaca.'] },
  { key: 'crema', title: 'Crema de calabaza y zanahoria', meal: 'cena', emoji: '🎃', kcal: 190, protein: 5, carbs: 28, fat: 6, time: 25,
    desc: 'Ligera y reconfortante.',
    ing: [I('Calabaza', 250, 'g'), I('Zanahoria', 2, ''), I('Cebolla', 0.5, ''), I('Caldo de verduras', 300, 'ml'), I('Aceite de oliva', 1, 'cdta')],
    steps: ['Trocea las verduras y sofríe la cebolla.', 'Añade el resto con el caldo y cuece 20 minutos.', 'Tritura hasta que quede cremosa.'] },
  { key: 'proteico', title: 'Batido verde de proteína', meal: 'snack', emoji: '🥤', kcal: 240, protein: 27, carbs: 24, fat: 4, time: 3,
    desc: 'Post-entreno rápido.',
    ing: [I('Leche semidesnatada', 250, 'ml'), I('Proteína whey vainilla', 25, 'g'), I('Espinacas', 30, 'g'), I('Plátano', 0.5, '')],
    steps: ['Mete todo en la batidora.', 'Tritura 30 segundos y bebe frío.'] },
  { key: 'tostada', title: 'Tostada de aguacate y huevo poché', meal: 'desayuno', emoji: '🥑', kcal: 360, protein: 18, carbs: 28, fat: 20, time: 10,
    desc: 'Desayuno de brunch en casa.',
    ing: [I('Pan integral', 2, 'rebanadas'), I('Aguacate', 0.5, ''), I('Huevo', 2, ''), I('Limón', 0.25, '')],
    steps: ['Tuesta el pan y aplasta el aguacate con limón y sal.', 'Cuece los huevos en agua con un chorrito de vinagre 3 minutos.', 'Monta las tostadas con aguacate y huevo.'] },
];

const CHEAT = [
  { title: 'Hamburguesa doble con queso y bacon', alt: 'pollo', meal: 'comida', emoji: '🍔', kcal: 980, protein: 52, carbs: 62, fat: 56, time: 25,
    desc: 'La de los domingos de cheet meal. Jugosa y sin remordimientos.',
    ing: [I('Carne de ternera picada', 200, 'g'), I('Pan de hamburguesa', 1, ''), I('Queso cheddar', 2, 'lonchas'), I('Bacon', 3, 'lonchas'), I('Lechuga', 2, 'hojas'), I('Tomate', 2, 'rodajas'), I('Salsa especial', 1, 'cda')],
    steps: ['Forma dos tortitas finas con la carne y salpimienta.', 'Dóralas en plancha muy caliente 2 minutos por lado con el queso encima.', 'Tuesta el pan y haz crujiente el bacon.', 'Monta: salsa, lechuga, tomate, carne, bacon.'] },
  { title: 'Pizza casera cuatro quesos', alt: 'wrap', meal: 'cena', emoji: '🍕', kcal: 880, protein: 38, carbs: 92, fat: 38, time: 35,
    desc: 'Masa casera y mucho queso.',
    ing: [I('Masa de pizza', 250, 'g'), I('Mozzarella', 100, 'g'), I('Gorgonzola', 40, 'g'), I('Parmesano', 30, 'g'), I('Queso de cabra', 40, 'g'), I('Tomate triturado', 60, 'g')],
    steps: ['Precalienta el horno al máximo.', 'Estira la masa y reparte el tomate.', 'Añade los cuatro quesos.', 'Hornea 10-12 minutos hasta que burbujee.'] },
  { title: 'Tarta de queso cremosa al horno', alt: 'yogur', meal: 'snack', emoji: '🍰', kcal: 520, protein: 9, carbs: 38, fat: 36, time: 60,
    desc: 'Cremosa por dentro, tostada por fuera.',
    ing: [I('Queso crema', 400, 'g'), I('Nata para montar', 200, 'ml'), I('Huevos', 4, ''), I('Azúcar', 120, 'g'), I('Maicena', 1, 'cda'), I('Galletas', 100, 'g')],
    steps: ['Tritura las galletas con mantequilla y forra el molde.', 'Bate el resto de ingredientes y vierte.', 'Hornea a 180 °C unos 40 minutos.', 'Deja enfriar y reposar en nevera 4 horas.'] },
  { title: 'Tacos de carne con queso fundido', alt: 'ensalada', meal: 'cena', emoji: '🌮', kcal: 760, protein: 40, carbs: 58, fat: 38, time: 25,
    desc: 'Tacos crujientes para compartir.',
    ing: [I('Tortillas de maíz', 4, ''), I('Ternera picada', 200, 'g'), I('Queso rallado', 60, 'g'), I('Cebolla', 0.5, ''), I('Cilantro', 5, 'g'), I('Lima', 1, '')],
    steps: ['Dora la ternera con especias para tacos.', 'Calienta las tortillas y rellénalas con carne y queso.', 'Gratina 2 minutos y sirve con cebolla, cilantro y lima.'] },
  { title: 'Brownie de chocolate con helado', alt: 'proteico', meal: 'snack', emoji: '🍫', kcal: 640, protein: 8, carbs: 72, fat: 36, time: 40,
    desc: 'Húmedo, intenso y con bola de helado.',
    ing: [I('Chocolate negro', 150, 'g'), I('Mantequilla', 100, 'g'), I('Huevos', 2, ''), I('Azúcar', 100, 'g'), I('Harina', 60, 'g'), I('Helado de vainilla', 1, 'bola')],
    steps: ['Funde el chocolate con la mantequilla.', 'Bate los huevos con el azúcar y mezcla.', 'Añade la harina y hornea 20 minutos a 175 °C.', 'Sirve templado con helado.'] },
  { title: 'Carbonara auténtica', alt: 'pasta', meal: 'comida', emoji: '🍝', kcal: 850, protein: 36, carbs: 84, fat: 38, time: 20,
    desc: 'Sin nata, como manda Roma.',
    ing: [I('Espaguetis', 120, 'g'), I('Guanciale', 60, 'g'), I('Yemas de huevo', 2, ''), I('Pecorino', 40, 'g'), I('Pimienta negra', 1, 'cdta')],
    steps: ['Cuece la pasta al dente.', 'Dora el guanciale hasta que suelte la grasa.', 'Mezcla yemas con pecorino y pimienta.', 'Une todo fuera del fuego con un poco de agua de cocción.'] },
  { title: 'Tortitas americanas con sirope', alt: 'tortita', meal: 'desayuno', emoji: '🥞', kcal: 720, protein: 14, carbs: 98, fat: 29, time: 20,
    desc: 'Torre de tortitas esponjosas.',
    ing: [I('Harina', 150, 'g'), I('Leche', 200, 'ml'), I('Huevo', 1, ''), I('Mantequilla', 30, 'g'), I('Levadura', 1, 'cdta'), I('Sirope de arce', 3, 'cda')],
    steps: ['Mezcla secos y húmedos hasta masa ligera.', 'Cocina cucharones en sartén 2 minutos por lado.', 'Apila y baña con sirope.'] },
  { title: 'Nachos con guacamole y queso', alt: 'tostada', meal: 'snack', emoji: '🧀', kcal: 690, protein: 22, carbs: 64, fat: 38, time: 15,
    desc: 'Para ver la peli.',
    ing: [I('Nachos', 150, 'g'), I('Queso rallado', 100, 'g'), I('Aguacate', 1, ''), I('Tomate', 1, ''), I('Jalapeños', 20, 'g')],
    steps: ['Pon los nachos en una bandeja con el queso.', 'Gratina 5 minutos.', 'Sirve con guacamole, tomate y jalapeños.'] },
];

const exists = db.prepare('SELECT COUNT(*) c FROM recipes').get().c;
if (exists > 0 && !process.argv.includes('--force')) {
  console.log(`Ya hay ${exists} recetas. Usa "npm run seed -- --force" para duplicar.`);
  process.exit(0);
}

const ins = db.prepare(`INSERT INTO recipes (title,section,meal,description,emoji,ingredients,steps,kcal,protein,carbs,fat,time_min,servings,fit_alt_id)
  VALUES (@title,@section,@meal,@description,@emoji,@ingredients,@steps,@kcal,@protein,@carbs,@fat,@time_min,1,@fit_alt_id)`);

db.transaction(() => {
  const ids = {};
  for (const r of FIT) {
    ids[r.key] = ins.run({ title: r.title, section: 'fit', meal: r.meal, description: r.desc, emoji: r.emoji,
      ingredients: JSON.stringify(r.ing), steps: JSON.stringify(r.steps), kcal: r.kcal, protein: r.protein, carbs: r.carbs, fat: r.fat, time_min: r.time, fit_alt_id: null }).lastInsertRowid;
  }
  for (const r of CHEAT) {
    ins.run({ title: r.title, section: 'cheat', meal: r.meal, description: r.desc, emoji: r.emoji,
      ingredients: JSON.stringify(r.ing), steps: JSON.stringify(r.steps), kcal: r.kcal, protein: r.protein, carbs: r.carbs, fat: r.fat, time_min: r.time, fit_alt_id: ids[r.alt] || null });
  }
})();
require('./tools/apply-images')(db);
require('./lib/tag')(db);
console.log(`✓ ${FIT.length} recetas Fit + ${CHEAT.length} Cheet Meal insertadas`);
