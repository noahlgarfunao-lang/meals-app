// SEO: robots.txt, sitemap.xml, página pública /recetas y una página HTML real por receta (/receta/:id/:slug) con datos estructurados.
// La app (SPA) vive en "/#/..."; estas páginas son lo que leen Google y las redes al compartir un enlace.
const SITE_NAME = 'Meals';
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const slugify = (t) => String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);
const clean = (d) => String(d || '').replace(/\s*Ingredientes recuperados[^.]*\.?/i, '').replace(/\s*elaboración no disponible\.?/i, '').trim();
const MEAL = { desayuno: 'Desayuno', comida: 'Comida', cena: 'Cena', snack: 'Snack' };
const DIET_LD = { vegana: 'https://schema.org/VeganDiet', vegetariana: 'https://schema.org/VegetarianDiet' };
const j = (v, d) => { try { return JSON.parse(v) ?? d; } catch { return d; } };
const ingLine = (i) => [i.qty != null && i.qty !== '' ? i.qty : '', i.unit || '', i.name].filter((x) => x !== '').join(' ').replace(/\s+/g, ' ').trim();

module.exports = function seo(app, db, { siteUrl } = {}) {
  const base = (req) => (siteUrl || process.env.SITE_URL || `${req.protocol}://${req.get('host')}`).replace(/\/$/, '');
  const rows = () => db.prepare('SELECT * FROM recipes WHERE author_id IS NULL ORDER BY id').all();
  const url = (b, r) => `${b}/receta/${r.id}/${slugify(r.title)}`;
  const img = (b, r) => (r.image ? (r.image.startsWith('http') ? r.image : b + r.image) : `${b}/img/og.png`);

  const shell = ({ b, title, desc, canonical, image, ld, body, noindex }) => `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${esc(canonical)}">${noindex ? '<meta name="robots" content="noindex,follow">' : '<meta name="robots" content="index,follow,max-image-preview:large">'}
<meta property="og:type" content="${ld && ld['@type'] === 'Recipe' ? 'article' : 'website'}"><meta property="og:site_name" content="${SITE_NAME}"><meta property="og:locale" content="es_ES">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${esc(canonical)}"><meta property="og:image" content="${esc(image)}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(title)}"><meta name="twitter:description" content="${esc(desc)}"><meta name="twitter:image" content="${esc(image)}">
<meta name="theme-color" content="#34D17A"><link rel="icon" type="image/png" href="/img/favicon.png"><link rel="manifest" href="/manifest.webmanifest">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Anton&family=DM+Sans:wght@400;500;700&display=swap" rel="stylesheet">
${ld ? `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>` : ''}
<style>
:root{color-scheme:light dark;--g:#34D17A;--ink:#0b1f14;--bg:#fff;--soft:#e9f9f0;--mut:#4b5b52}
@media(prefers-color-scheme:dark){:root{--ink:#eaf5ee;--bg:#0f1512;--soft:#17261e;--mut:#a9bbb0}}
*{box-sizing:border-box}body{margin:0;font:16px/1.55 'DM Sans',system-ui,sans-serif;color:var(--ink);background:var(--bg)}
main,header,footer{max-width:760px;margin:0 auto;padding:16px}header{display:flex;align-items:center;justify-content:space-between}
header img{height:30px}a{color:inherit}h1,h2{font-family:Anton,Impact,sans-serif;font-weight:400;text-transform:uppercase;line-height:1.1;letter-spacing:.2px}
h1{font-size:clamp(30px,7vw,46px);margin:.4em 0 .2em}h2{font-size:24px;margin:1.4em 0 .5em}
.hero{width:100%;height:auto;aspect-ratio:4/3;object-fit:cover;border-radius:20px;background:var(--soft)}
.cta{display:inline-block;background:var(--g);color:#06210f;font-weight:700;padding:14px 22px;border-radius:14px;text-decoration:none;min-height:48px}
.cta.sec{background:var(--soft);color:var(--ink)}.macros{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:14px 0}
.macros div{background:var(--soft);border-radius:14px;padding:10px;text-align:center}.macros b{display:block;font-size:22px}.macros span{font-size:12px;color:var(--mut)}
.chips{display:flex;gap:8px;flex-wrap:wrap;margin:8px 0}.chips span{background:var(--soft);border-radius:99px;padding:4px 12px;font-size:13px;font-weight:700}
li{margin:.35em 0}.mut{color:var(--mut);font-size:14px}.grid{list-style:none;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(155px,1fr));gap:14px}
.grid a{text-decoration:none;display:block}.grid img{width:100%;height:auto;aspect-ratio:4/3;object-fit:cover;border-radius:14px;background:var(--soft)}.grid b{display:block;margin-top:6px}
footer{color:var(--mut);font-size:13px;border-top:1px solid var(--soft);margin-top:30px}
</style></head><body>
<header><a href="/" aria-label="Meals, inicio"><img src="/img/logo-wordmark.png" alt="Meals" width="110" height="30"></a><a class="cta" href="/#/register">Crear cuenta gratis</a></header>
<main>${body}</main>
<footer><p>Meals: recetas fit y cheat meal con calorías y macros. Información orientativa; no sustituye el consejo de un médico o dietista-nutricionista. Comprueba siempre los ingredientes si tienes alergias.</p>
<p><a href="/recetas">Todas las recetas</a> · <a href="/#/legal/privacidad">Privacidad</a> · <a href="/#/legal/terminos">Términos</a> · <a href="/#/legal/aviso-medico">Aviso médico</a></p></footer></body></html>`;

  // Portada: index.html con la URL del sitio inyectada (canonical y Open Graph necesitan URL absoluta)
  const fs = require('fs'), pth = require('path');
  const indexHtml = () => fs.readFileSync(pth.join(__dirname, 'public', 'index.html'), 'utf8');
  app.get(['/', '/index.html'], (req, res) => { res.set('Cache-Control', 'no-cache').type('html').send(indexHtml().replace(/%SITE%/g, base(req))); });

  app.get('/robots.txt', (req, res) => {
    res.type('text/plain').send(`User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /uploads/\n\nSitemap: ${base(req)}/sitemap.xml\n`);
  });

  app.get('/sitemap.xml', (req, res) => {
    const b = base(req), rs = rows();
    const u = [[`${b}/`, 1.0], [`${b}/recetas`, 0.9], ...rs.map((r) => [url(b, r), 0.7])];
    res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${u.map(([l, p]) => `<url><loc>${esc(l)}</loc><priority>${p}</priority></url>`).join('\n')}\n</urlset>`);
  });

  app.get('/recetas', (req, res) => {
    const b = base(req), rs = rows();
    const groups = [['fit', 'Recetas fit'], ['cheat', 'Cheat meal']];
    const body = `<h1>Recetas fit y cheat meal con macros</h1><p class="mut">${rs.length} recetas con calorías y macros por ración, pasos y lista de ingredientes. Filtra por tu dieta y alérgenos dentro de la app.</p>
<p><a class="cta" href="/">Abrir la app</a></p>` + groups.map(([k, t]) => `<h2>${t}</h2><ul class="grid">${rs.filter((r) => r.section === k).map((r) => `<li><a href="${esc(url('', r))}"><img src="${esc(r.image || '/img/og.png')}" alt="${esc(r.title)}" loading="lazy" width="400" height="300"><b>${esc(r.title)}</b><span class="mut">${esc(MEAL[r.meal] || '')}${r.kcal ? ' · ' + r.kcal + ' kcal' : ''}</span></a></li>`).join('')}</ul>`).join('');
    res.send(shell({ b, title: 'Recetas fit y cheat meal con calorías y macros | Meals', desc: `Más de ${Math.floor(rs.length / 10) * 10} recetas fit y cheat meal con calorías, macros y paso a paso. Adáptalas a tu dieta y alérgenos con Meals.`, canonical: `${b}/recetas`, image: `${b}/img/og.png`, body,
      ld: { '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'Recetas fit y cheat meal', url: `${b}/recetas`, hasPart: rs.slice(0, 50).map((r) => ({ '@type': 'Recipe', name: r.title, url: url(b, r) })) } }));
  });

  app.get(['/receta/:id', '/receta/:id/:slug'], (req, res) => {
    const r = db.prepare('SELECT * FROM recipes WHERE id=? AND author_id IS NULL').get(Number(req.params.id) || 0);
    if (!r) return res.status(404).send(shell({ b: base(req), title: 'Receta no encontrada | Meals', desc: 'Esta receta no existe.', canonical: base(req) + '/recetas', image: base(req) + '/img/og.png', noindex: true, body: '<h1>Receta no encontrada</h1><p><a class="cta" href="/recetas">Ver todas las recetas</a></p>' }));
    const b = base(req), canon = url(b, r);
    if (req.params.slug !== slugify(r.title)) return res.redirect(301, canon.replace(b, ''));
    const ings = j(r.ingredients, []), steps = j(r.steps, []), al = (r.allergens || '').split(',').filter(Boolean);
    const dietL = { omnivora: '', pescetariana: 'Pescetariana', vegetariana: 'Vegetariana', vegana: 'Vegana' }[r.diet] || '';
    const d0 = clean(r.description), tag = r.section === 'cheat' ? 'Cheat meal' : 'Receta fit';
    const desc = `${r.title}: ${tag.toLowerCase()} de ${(MEAL[r.meal] || 'comida').toLowerCase()}${r.kcal ? ` con ${r.kcal} kcal y ${r.protein} g de proteína por ración` : ''}${r.time_min ? `, lista en ${r.time_min} min` : ''}. ${d0}`.replace(/\s+/g, ' ').trim().slice(0, 158);
    const ld = { '@context': 'https://schema.org', '@type': 'Recipe', name: r.title, image: [img(b, r)], description: d0 || desc, url: canon, recipeCategory: MEAL[r.meal] || undefined, recipeCuisine: undefined,
      recipeYield: `${r.servings || 1} ración${(r.servings || 1) > 1 ? 'es' : ''}`, recipeIngredient: ings.map(ingLine).filter(Boolean),
      recipeInstructions: steps.map((t) => ({ '@type': 'HowToStep', text: t })), author: { '@type': 'Organization', name: SITE_NAME }, publisher: { '@type': 'Organization', name: SITE_NAME, logo: { '@type': 'ImageObject', url: `${b}/img/icon-512.png` } }, inLanguage: 'es' };
    if (r.time_min) ld.totalTime = `PT${r.time_min}M`;
    if (DIET_LD[r.diet]) ld.suitableForDiet = DIET_LD[r.diet];
    if (r.kcal) ld.nutrition = { '@type': 'NutritionInformation', calories: `${r.kcal} kcal`, proteinContent: `${r.protein} g`, carbohydrateContent: `${r.carbs} g`, fatContent: `${r.fat} g`, servingSize: '1 ración' };
    const body = `<nav class="mut" aria-label="Migas"><a href="/">Meals</a> › <a href="/recetas">Recetas</a> › ${esc(r.title)}</nav>
<img class="hero" src="${esc(r.image || '/img/og.png')}" alt="${esc(r.title)}" width="760" height="570" fetchpriority="high">
<h1>${esc(r.title)}</h1>
<div class="chips"><span>${tag}</span>${r.meal ? `<span>${esc(MEAL[r.meal])}</span>` : ''}${r.time_min ? `<span>${r.time_min} min</span>` : ''}${dietL ? `<span>${dietL}</span>` : ''}${al.length ? `<span>Contiene ${esc(al.join(', '))}</span>` : ''}</div>
${d0 ? `<p>${esc(d0)}</p>` : ''}
${r.kcal ? `<div class="macros"><div><b>${r.kcal}</b><span>kcal</span></div><div><b>${r.protein}</b><span>prot (g)</span></div><div><b>${r.carbs}</b><span>hidr (g)</span></div><div><b>${r.fat}</b><span>grasa (g)</span></div></div><p class="mut">Valores por ración${r.macros_est ? ' (estimados a partir de los ingredientes)' : ''}.</p>` : ''}
<p><a class="cta" href="/#/recipe/${r.id}">Abrir en la app: raciones, sustitutos y modo cocina</a></p>
<h2>Ingredientes</h2><ul>${ings.map((i) => `<li>${esc(ingLine(i))}</li>`).join('')}</ul>
${steps.length ? `<h2>Preparación</h2><ol>${steps.map((t) => `<li>${esc(t)}</li>`).join('')}</ol>` : ''}
<p><a class="cta sec" href="/#/register">Calcula tus calorías y adapta esta receta a ti</a></p>`;
    res.send(shell({ b, title: `${r.title}: receta con macros | Meals`.slice(0, 70), desc, canonical: canon, image: img(b, r), ld, body }));
  });
};
