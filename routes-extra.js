// Perfil nutricional, diario, cocinadas, logros, comentarios y cambio de comida en el planing.
module.exports = function (api, c) {
  const { db, need, wrap, bad, str, int, publicUser, shape, effective, RECIPE_SELECT, SLOTS, uploadSingle, removeUpload, limiter, planDetail, ownPlan, personal, diet, nutrition, progress } = c;
  const today = (req) => progress.todayOf(req.get('x-today'));
  const fresh = (req) => db.prepare('SELECT * FROM users WHERE id=?').get(req.user.id);
  const dateOf = (req, v) => { const d = String(v || ''); return progress.ok(d) && Math.abs(new Date(d) - new Date(today(req))) <= 400 * 86400000 && d <= progress.addDays(today(req), 1) ? d : null; };

  // ---------- Perfil nutricional ----------
  api.post('/me/profile', need, wrap((req, res) => {
    const b = req.body || {};
    const t = nutrition.computeTargets({ sex: b.sex, age: b.age, height_cm: b.height_cm, weight_kg: b.weight_kg, activity: b.activity, goal: b.goal });
    if (t.error) return bad(res, t.error);
    const allergens = diet.toList((Array.isArray(b.allergens) ? b.allergens : []).filter((a) => diet.ALLERGENS.includes(a)));
    const dietV = diet.DIETS.includes(b.diet) ? b.diet : 'omnivora';
    db.prepare(`UPDATE users SET sex=?, age=?, height_cm=?, weight_kg=?, activity=?, goal=?, calories=?, target_protein=?, target_carbs=?, target_fat=?,
      diet=?, allergens=?, allergies=?, onboarded=1 WHERE id=?`).run(b.sex, Math.round(b.age), Math.round(b.height_cm), Number(b.weight_kg), b.activity, t.goal, t.kcal, t.protein, t.carbs, t.fat,
      dietV, allergens, b.allergies !== undefined ? str(b.allergies, 200) : req.user.allergies, req.user.id);
    res.json({ user: publicUser(fresh(req)), result: t });
  }));
  // Vista previa del cálculo sin guardar nada
  api.post('/me/profile/preview', wrap((req, res) => {
    const b = req.body || {};
    const t = nutrition.computeTargets({ sex: b.sex, age: b.age, height_cm: b.height_cm, weight_kg: b.weight_kg, activity: b.activity, goal: b.goal });
    if (t.error) return bad(res, t.error);
    res.json({ result: t });
  }));

  // ---------- Rachas y logros ----------
  api.get('/me/progress', need, (req, res) => { const { streak, achievements } = progress.list(db, fresh(req), today(req)); res.json({ streak, achievements }); });

  // ---------- Mis datos (RGPD) ----------
  api.get('/me/export', need, (req, res) => {
    const u = fresh(req), q = (sql) => db.prepare(sql).all(u.id);
    const { password_hash, token_version, ...profile } = u;
    res.set('Content-Disposition', 'attachment; filename="mis-datos-meals.json"');
    res.json({ exportado: new Date().toISOString(), perfil: profile, recetas_subidas: q('SELECT * FROM recipes WHERE author_id=?'), guardadas: q('SELECT * FROM saves WHERE user_id=?'),
      colecciones: q('SELECT * FROM collections WHERE user_id=?'), valoraciones: q('SELECT * FROM ratings WHERE user_id=?'), planings: q('SELECT * FROM plans WHERE user_id=?'),
      diario: q('SELECT * FROM food_log WHERE user_id=?'), cocinadas: q('SELECT * FROM cook_log WHERE user_id=?'), comentarios: q('SELECT * FROM comments WHERE user_id=?'),
      versiones_personales: q('SELECT * FROM recipe_edits WHERE user_id=?'), logros: q('SELECT * FROM achievements WHERE user_id=?') });
  });

  // ---------- Diario de comidas ----------
  const totals = (rows) => rows.reduce((a, r) => ({ kcal: a.kcal + r.kcal, protein: a.protein + r.protein, carbs: a.carbs + r.carbs, fat: a.fat + r.fat }), { kcal: 0, protein: 0, carbs: 0, fat: 0 });
  api.get('/diary', need, (req, res) => {
    const date = dateOf(req, req.query.date) || today(req);
    const entries = db.prepare('SELECT * FROM food_log WHERE user_id=? AND date=? ORDER BY id').all(req.user.id, date);
    const week = [];
    for (let i = 6; i >= 0; i--) { const d = progress.addDays(date, -i); week.push({ date: d, kcal: db.prepare('SELECT COALESCE(SUM(kcal),0) k FROM food_log WHERE user_id=? AND date=?').get(req.user.id, d).k }); }
    const u = fresh(req);
    res.json({ date, entries, totals: totals(entries), week, targets: u.onboarded ? { kcal: u.calories, protein: u.target_protein, carbs: u.target_carbs, fat: u.target_fat } : { kcal: u.calories },
      streak: progress.list(db, u, today(req)).streak });
  });
  function addEntry(req, { date, slot, recipe_id, servings, name, kcal, protein, carbs, fat }) {
    let e = { name: str(name, 80), kcal: int(kcal) || 0, protein: int(protein) || 0, carbs: int(carbs) || 0, fat: int(fat) || 0, recipe_id: null };
    const sv = Math.min(20, Math.max(0.25, Number(servings) || 1));
    if (recipe_id) {
      const r = db.prepare(RECIPE_SELECT + ' WHERE r.id=?').get(recipe_id);
      if (!r) return { error: 'Receta no encontrada' };
      const sh = shape(r, req.user);
      e = { name: sh.title, kcal: Math.round((sh.kcal || 0) * sv), protein: Math.round((sh.protein || 0) * sv), carbs: Math.round((sh.carbs || 0) * sv), fat: Math.round((sh.fat || 0) * sv), recipe_id: r.id };
    } else if (!e.name) return { error: 'Escribe qué has comido' };
    else if (e.kcal > 5000) return { error: 'Esas calorías parecen demasiadas para una sola comida' };
    const id = db.prepare('INSERT INTO food_log (user_id,date,slot,recipe_id,name,servings,kcal,protein,carbs,fat) VALUES (?,?,?,?,?,?,?,?,?,?)')
      .run(req.user.id, date, slot, e.recipe_id, e.name, recipe_id ? sv : 1, e.kcal, e.protein, e.carbs, e.fat).lastInsertRowid;
    return { id };
  }
  api.post('/diary', need, wrap((req, res) => {
    const date = dateOf(req, req.body.date), slot = req.body.slot;
    if (!date) return bad(res, 'Fecha no válida');
    if (!SLOTS.includes(slot)) return bad(res, 'Elige desayuno, comida, cena o snack');
    const r = addEntry(req, { ...req.body, date, slot });
    if (r.error) return bad(res, r.error);
    res.status(201).json({ id: r.id });
  }));
  api.delete('/diary/:id', need, (req, res) => {
    const info = db.prepare('DELETE FROM food_log WHERE id=? AND user_id=?').run(req.params.id, req.user.id);
    if (!info.changes) return bad(res, 'Entrada no encontrada', 404);
    res.json({ ok: true });
  });

  // ---------- "¡Cocinada!" ----------
  api.post('/recipes/:id/cooked', need, wrap((req, res) => {
    const r = db.prepare('SELECT id FROM recipes WHERE id=?').get(req.params.id);
    if (!r) return bad(res, 'Receta no encontrada', 404);
    const date = dateOf(req, req.body.date) || today(req);
    db.prepare('INSERT INTO cook_log (user_id,recipe_id,date) VALUES (?,?,?)').run(req.user.id, r.id, date);
    let logged = false;
    if (req.body.log && SLOTS.includes(req.body.slot)) { const e = addEntry(req, { date, slot: req.body.slot, recipe_id: r.id, servings: req.body.servings }); logged = !e.error; }
    res.status(201).json({ ok: true, logged, cooked: db.prepare('SELECT COUNT(*) c FROM cook_log WHERE user_id=? AND recipe_id=?').get(req.user.id, r.id).c });
  }));

  // ---------- Comentarios y fotos "así me ha quedado" ----------
  const shapeComment = (row, user) => ({ id: row.id, body: row.body, image: row.image, created_at: row.created_at, mine: !!user && row.user_id === user.id,
    user: { id: row.user_id, username: row.username, display_name: row.display_name || row.username, avatar: row.avatar } });
  api.get('/recipes/:id/comments', (req, res) => {
    const rows = db.prepare(`SELECT c.*, u.username, u.display_name, u.avatar FROM comments c JOIN users u ON u.id=c.user_id WHERE c.recipe_id=? ORDER BY c.id DESC LIMIT 100`).all(req.params.id);
    res.json({ comments: rows.map((r) => shapeComment(r, req.user)) });
  });
  api.post('/recipes/:id/comments', need, limiter(12, 10 * 60000), uploadSingle('image'), wrap((req, res) => {
    const drop = () => req.file && removeUpload('/uploads/' + req.file.filename);
    if (!req.user.email_verified) { drop(); return res.status(403).json({ error: 'Verifica tu email para comentar', code: 'unverified' }); }
    if (!db.prepare('SELECT 1 FROM recipes WHERE id=?').get(req.params.id)) { drop(); return bad(res, 'Receta no encontrada', 404); }
    const body = str(req.body.body, 600);
    if (!body && !req.file) { drop(); return bad(res, 'Escribe algo o añade una foto'); }
    const id = db.prepare('INSERT INTO comments (recipe_id,user_id,body,image) VALUES (?,?,?,?)').run(req.params.id, req.user.id, body, req.file ? '/uploads/' + req.file.filename : null).lastInsertRowid;
    const row = db.prepare('SELECT c.*, u.username, u.display_name, u.avatar FROM comments c JOIN users u ON u.id=c.user_id WHERE c.id=?').get(id);
    res.status(201).json({ comment: shapeComment(row, req.user) });
  }));
  api.delete('/comments/:id', need, (req, res) => {
    const row = db.prepare('SELECT * FROM comments WHERE id=?').get(req.params.id);
    if (!row) return bad(res, 'Comentario no encontrado', 404);
    if (row.user_id !== req.user.id && !req.user.is_admin) return bad(res, 'No es tu comentario', 403);
    removeUpload(row.image);
    db.prepare('DELETE FROM comments WHERE id=?').run(row.id);
    res.json({ ok: true });
  });

  // ---------- Cambiar una comida del planing por otra parecida ----------
  api.post('/plans/:id/regenerate', need, wrap((req, res) => {
    const p = ownPlan(req.user, req.params.id);
    if (!p) return bad(res, 'Planing no encontrado', 404);
    const day = int(req.body.day), slot = req.body.slot;
    if (day === null || day > 6 || !SLOTS.includes(slot)) return bad(res, 'Día o momento no válido');
    const cur = db.prepare('SELECT r.id, r.kcal, r.section FROM plan_items pi JOIN recipes r ON r.id=pi.recipe_id WHERE pi.plan_id=? AND pi.day=? AND pi.slot=?').get(p.id, day, slot);
    const usedIds = new Set(db.prepare('SELECT recipe_id FROM plan_items WHERE plan_id=?').all(p.id).map((x) => x.recipe_id));
    const target = cur && cur.kcal ? cur.kcal : Math.round(p.kcal_target / 3.5);
    let pool = db.prepare("SELECT id,title,kcal,protein,allergens,diet,ingredients FROM recipes WHERE section=? AND meal=? AND kcal IS NOT NULL").all(cur ? cur.section : 'fit', slot)
      .filter((r) => (!cur || r.id !== cur.id) && personal.rowIsSafe(req.user, r));
    if (!pool.length) return bad(res, 'No hay otra receta que encaje con tu perfil para este momento');
    pool.sort((a, b) => (usedIds.has(a.id) - usedIds.has(b.id)) || Math.abs(a.kcal - target) - Math.abs(b.kcal - target));
    const top = pool.slice(0, 4), pick = top[Math.floor(Math.random() * top.length)];
    db.prepare('INSERT OR REPLACE INTO plan_items (plan_id,day,slot,recipe_id) VALUES (?,?,?,?)').run(p.id, day, slot, pick.id);
    res.json({ plan: planDetail(p, req.user), picked: pick.title });
  }));
};
