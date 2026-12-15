// Cálculo orientativo de calorías y macros (Mifflin-St Jeor). No es consejo médico.
const ACTIVITY = { sedentario: 1.2, ligero: 1.375, moderado: 1.55, alto: 1.725 };
const GOALS = ['perder grasa', 'mantener', 'ganar músculo'];
const range = (v, lo, hi) => { const n = Number(v); return Number.isFinite(n) && n >= lo && n <= hi ? n : null; };

function computeTargets(p) {
  const age = range(p.age, 0, 120), h = range(p.height_cm, 100, 250), w = range(p.weight_kg, 25, 300);
  if (!age || !h || !w || !['hombre', 'mujer'].includes(p.sex) || !ACTIVITY[p.activity]) return { error: 'Faltan datos para el cálculo' };
  if (age < 18) return { error: 'El cálculo de dietas es solo para personas de 18 años o más. Si tienes menos, habla con tu pediatra o médico de familia.', minor: true };
  if (age > 90 || h < 120 || w < 35) return { error: 'Revisa los datos: alguno parece fuera de rango' };
  const notes = [];
  let goal = GOALS.includes(p.goal) ? p.goal : 'mantener';
  const bmi = w / ((h / 100) ** 2);
  if (goal === 'perder grasa' && bmi < 20) { goal = 'mantener'; notes.push('Con tu peso y altura no es recomendable perder peso, así que hemos puesto el objetivo en "mantener". Si quieres cambiar tu composición corporal, consúltalo con un profesional.'); }
  const bmr = 10 * w + 6.25 * h - 5 * age + (p.sex === 'hombre' ? 5 : -161);
  const tdee = bmr * ACTIVITY[p.activity];
  let kcal = tdee * (goal === 'perder grasa' ? 0.82 : goal === 'ganar músculo' ? 1.1 : 1);
  const floor = p.sex === 'hombre' ? 1500 : 1200;
  if (kcal < floor) { kcal = floor; notes.push(`Hemos puesto un mínimo de ${floor} kcal al día: por debajo no es seguro sin supervisión médica.`); }
  kcal = Math.round(kcal / 10) * 10;
  const protein = Math.round(w * (goal === 'perder grasa' ? 2.0 : goal === 'ganar músculo' ? 1.9 : 1.6));
  const fat = Math.round(Math.max(w * 0.8, (kcal * 0.27) / 9));
  const carbs = Math.max(50, Math.round((kcal - protein * 4 - fat * 9) / 4));
  return { goal, bmr: Math.round(bmr), tdee: Math.round(tdee), kcal, protein, carbs, fat, bmi: Math.round(bmi * 10) / 10, notes };
}
module.exports = { ACTIVITY, GOALS, computeTargets };
