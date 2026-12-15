const { DatabaseSync } = require('node:sqlite'); // SQLite integrado en Node: nada que compilar
const path = require('path');
const fs = require('fs');

const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
fs.mkdirSync(path.join(DATA_DIR, 'uploads'), { recursive: true });

const raw = new DatabaseSync(path.join(DATA_DIR, 'leanmeals.db'));
raw.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');

// Capa mínima con la misma forma de uso que better-sqlite3 (prepare/exec/pragma/transaction)
const db = {
  exec: (sql) => raw.exec(sql),
  prepare: (sql) => raw.prepare(sql),
  pragma: (sql) => raw.prepare('PRAGMA ' + sql).all(),
  transaction: (fn) => (...args) => {
    raw.exec('BEGIN');
    try { const r = fn(...args); raw.exec('COMMIT'); return r; } catch (e) { raw.exec('ROLLBACK'); throw e; }
  },
};

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL UNIQUE COLLATE NOCASE,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT NOT NULL,
  display_name TEXT,
  avatar TEXT,
  goal TEXT NOT NULL DEFAULT 'mantener',
  calories INTEGER NOT NULL DEFAULT 2000,
  allergies TEXT NOT NULL DEFAULT '',
  pro_until TEXT,
  is_admin INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS auth_tokens (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('verify','reset')),
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TEXT NOT NULL
);

-- Versión personal de una receta guardada (la original nunca se modifica)
CREATE TABLE IF NOT EXISTS recipe_edits (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  recipe_id INTEGER NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
  data TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (user_id, recipe_id)
);

CREATE TABLE IF NOT EXISTS recipes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  section TEXT NOT NULL CHECK (section IN ('fit','cheat')),
  meal TEXT NOT NULL DEFAULT 'comida' CHECK (meal IN ('desayuno','comida','cena','snack')),
  description TEXT NOT NULL DEFAULT '',
  image TEXT,
  emoji TEXT NOT NULL DEFAULT '🍽️',
  ingredients TEXT NOT NULL DEFAULT '[]',
  steps TEXT NOT NULL DEFAULT '[]',
  kcal INTEGER, protein INTEGER, carbs INTEGER, fat INTEGER,
  time_min INTEGER, servings INTEGER NOT NULL DEFAULT 1,
  author_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  source_url TEXT,
  fit_alt_id INTEGER REFERENCES recipes(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_recipes_section ON recipes(section);

CREATE TABLE IF NOT EXISTS ratings (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  recipe_id INTEGER NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
  stars INTEGER NOT NULL CHECK (stars BETWEEN 1 AND 5),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (user_id, recipe_id)
);

CREATE TABLE IF NOT EXISTS collections (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  parent_id INTEGER REFERENCES collections(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS saves (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  recipe_id INTEGER NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
  collection_id INTEGER REFERENCES collections(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (user_id, recipe_id)
);

CREATE TABLE IF NOT EXISTS plans (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  mode TEXT NOT NULL DEFAULT 'user' CHECK (mode IN ('user','algorithm','ai')),
  kcal_target INTEGER,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS plan_items (
  plan_id INTEGER NOT NULL REFERENCES plans(id) ON DELETE CASCADE,
  day INTEGER NOT NULL CHECK (day BETWEEN 0 AND 6),
  slot TEXT NOT NULL CHECK (slot IN ('desayuno','comida','cena','snack')),
  recipe_id INTEGER NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
  PRIMARY KEY (plan_id, day, slot)
);
`);

// Migraciones para bases de datos creadas con versiones anteriores
const cols = db.pragma('table_info(users)').map((c) => c.name);
if (!cols.includes('email_verified')) db.exec('ALTER TABLE users ADD COLUMN email_verified INTEGER NOT NULL DEFAULT 1'); // usuarios existentes: verificados
if (!cols.includes('token_version')) db.exec('ALTER TABLE users ADD COLUMN token_version INTEGER NOT NULL DEFAULT 0');

const addCol = (table, col, ddl) => { if (!db.pragma(`table_info(${table})`).some((c) => c.name === col)) db.exec(`ALTER TABLE ${table} ADD COLUMN ${col} ${ddl}`); };
// Perfil nutricional
for (const [c, d] of [['sex', 'TEXT'], ['age', 'INTEGER'], ['height_cm', 'INTEGER'], ['weight_kg', 'REAL'], ['activity', 'TEXT'],
  ['diet', "TEXT NOT NULL DEFAULT 'omnivora'"], ['allergens', "TEXT NOT NULL DEFAULT ''"], ['target_protein', 'INTEGER'], ['target_carbs', 'INTEGER'],
  ['target_fat', 'INTEGER'], ['onboarded', 'INTEGER NOT NULL DEFAULT 0'], ['terms_at', 'TEXT']]) addCol('users', c, d);
// Clasificación y metadatos de cada receta (se rellenan al arrancar si están vacíos)
for (const [c, d] of [['allergens', 'TEXT'], ['diet', 'TEXT'], ['step_meta', 'TEXT'], ['macros_est', 'INTEGER']]) addCol('recipes', c, d);

db.exec(`
CREATE TABLE IF NOT EXISTS food_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  date TEXT NOT NULL,
  slot TEXT NOT NULL CHECK (slot IN ('desayuno','comida','cena','snack')),
  recipe_id INTEGER REFERENCES recipes(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  servings REAL NOT NULL DEFAULT 1,
  kcal INTEGER NOT NULL DEFAULT 0, protein INTEGER NOT NULL DEFAULT 0, carbs INTEGER NOT NULL DEFAULT 0, fat INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_food_user_date ON food_log(user_id, date);
CREATE TABLE IF NOT EXISTS cook_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  recipe_id INTEGER NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
  date TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_cook_user ON cook_log(user_id, date);
CREATE TABLE IF NOT EXISTS comments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  recipe_id INTEGER NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  body TEXT NOT NULL DEFAULT '',
  image TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_comments_recipe ON comments(recipe_id);
CREATE TABLE IF NOT EXISTS achievements (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  key TEXT NOT NULL,
  at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (user_id, key)
);
`);

module.exports = { db, DATA_DIR };
