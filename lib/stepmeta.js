// Saca de cada paso (texto libre) el fuego, el tiempo, la temperatura y el aparato.
// Se guarda por paso en recipes.step_meta; el autor puede corregirlo al crear o editar la receta.
const FIRES = ['muy bajo', 'bajo', 'medio-bajo', 'medio', 'medio-alto', 'alto'];
function normFire(s) {
  s = s.toLowerCase().replace(/\s+/g, ' ');
  if (/muy bajo|suave|minimo|mínimo/.test(s)) return 'muy bajo';
  if (/medio[- ]alto/.test(s)) return 'medio-alto';
  if (/medio[- ]bajo/.test(s)) return 'medio-bajo';
  if (/medio/.test(s)) return 'medio';
  if (/alto|fuerte|m[aá]ximo/.test(s)) return 'alto';
  if (/bajo/.test(s)) return 'bajo';
  return null;
}
function parseStep(text) {
  const t = String(text || '').toLowerCase();
  const m = { fire: null, fire_guess: false, min: null, max: null, temp: null, tool: null };
  const f = t.match(/fuego\s+(muy\s+)?(bajo|suave|medio[- ]alto|medio[- ]bajo|medio|alto|fuerte|m[aá]ximo)/);
  if (f) m.fire = normFire(f[0]);
  if (/freidora de aire/.test(t)) m.tool = 'freidora de aire';
  else if (/horno|hornea|gratina/.test(t)) m.tool = 'horno';
  else if (/microondas/.test(t)) m.tool = 'microondas';
  else if (/(sart[eé]n|plancha|wok|saltea|salte[ao]|sofr[ií]e|dora |dorar|fr[ií]e |fre[ií]r)/.test(t)) m.tool = 'sartén';
  else if (/(olla|cazuela|hierve|hervir|cuece|cocer|cocina el arroz)/.test(t)) m.tool = 'olla';
  if (!m.fire && m.tool === 'sartén' && /(dora|fr[ií]e|fre[ií]r|sofr[ií]e|salte|plancha|cocina)/.test(t)) { m.fire = 'medio'; m.fire_guess = true; }
  if (!m.fire && m.tool === 'olla' && /(hierv|herv|cuece|cocer)/.test(t)) { m.fire = 'medio-alto'; m.fire_guess = true; }
  const deg = t.match(/(\d{2,3})\s*(?:°|º|grados)\s*c?/);
  if (deg) m.temp = +deg[1];
  const d = t.match(/(\d+)(?:\s*(?:-|–|a|o)\s*(\d+))?\s*(minutos?|min\b|segundos?|seg\b|horas?|h\b)/);
  if (d) {
    const k = d[3][0] === 'h' ? 60 : d[3][0] === 's' ? 1 / 60 : 1;
    const lo = Math.round(+d[1] * k * 10) / 10, hi = d[2] ? Math.round(+d[2] * k * 10) / 10 : null;
    m.min = hi ? lo : lo; m.max = hi;
  }
  return m;
}
const isEmpty = (m) => !m || (!m.fire && !m.min && !m.temp && !m.tool);
// Acepta lo que mande el cliente y lo deja limpio y con el mismo largo que los pasos
function cleanMeta(arr, steps) {
  return steps.map((s, i) => {
    const c = Array.isArray(arr) ? arr[i] : null;
    if (!c || typeof c !== 'object') return parseStep(s);
    const num = (v, lo, hi) => { const n = Number(v); return Number.isFinite(n) && n >= lo && n <= hi ? n : null; };
    const fire = FIRES.includes(c.fire) ? c.fire : null;
    const min = num(c.min, 0, 1440) || null;
    const base = parseStep(s);
    return { fire: fire || base.fire, fire_guess: fire ? false : base.fire_guess, min: min || base.min, max: min ? num(c.max, min, 1440) : base.max, temp: num(c.temp, 40, 300) || base.temp, tool: ['horno', 'freidora de aire', 'microondas', 'sartén', 'olla'].includes(c.tool) ? c.tool : base.tool };
  });
}
module.exports = { FIRES, parseStep, cleanMeta, isEmpty };
