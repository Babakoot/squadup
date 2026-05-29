// db.js — Unified async database adapter
// PostgreSQL en production (DATABASE_URL) · JSON fichier en local

require('dotenv').config();

// ══════════════════════════════════════════════
//  POSTGRESQL
// ══════════════════════════════════════════════
if (process.env.DATABASE_URL) {
  const { Pool } = require('pg');
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false },
    max: 10
  });

  // Schema auto-migration
  pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id            SERIAL PRIMARY KEY,
      username      VARCHAR(50)  UNIQUE NOT NULL,
      email         VARCHAR(255) UNIQUE NOT NULL,
      password      VARCHAR(255) NOT NULL,
      game          VARCHAR(100) DEFAULT 'Valorant',
      rank          VARCHAR(50)  DEFAULT 'Gold 1',
      style         INTEGER      DEFAULT 50,
      availability  VARCHAR(100) DEFAULT 'Soir',
      reliability   INTEGER      DEFAULT 70,
      city          VARCHAR(100) DEFAULT '',
      bio           TEXT         DEFAULT '',
      squads_played INTEGER      DEFAULT 0,
      created_at    TIMESTAMPTZ  DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS squads (
      id          SERIAL PRIMARY KEY,
      name        VARCHAR(100) NOT NULL,
      game        VARCHAR(100) NOT NULL,
      captain_id  INTEGER      REFERENCES users(id)  ON DELETE CASCADE,
      max_members INTEGER      DEFAULT 5,
      session     VARCHAR(100) DEFAULT '',
      created_at  TIMESTAMPTZ  DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS members (
      id         SERIAL PRIMARY KEY,
      squad_id   INTEGER REFERENCES squads(id) ON DELETE CASCADE,
      user_id    INTEGER REFERENCES users(id)  ON DELETE CASCADE,
      role       VARCHAR(50) DEFAULT 'Membre',
      created_at TIMESTAMPTZ DEFAULT NOW(),
      UNIQUE(squad_id, user_id)
    );
    CREATE TABLE IF NOT EXISTS invitations (
      id           SERIAL PRIMARY KEY,
      from_user_id INTEGER REFERENCES users(id)  ON DELETE CASCADE,
      to_user_id   INTEGER REFERENCES users(id)  ON DELETE CASCADE,
      squad_id     INTEGER REFERENCES squads(id) ON DELETE SET NULL,
      status       VARCHAR(20) DEFAULT 'pending',
      created_at   TIMESTAMPTZ DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS notifications (
      id         SERIAL PRIMARY KEY,
      user_id    INTEGER REFERENCES users(id) ON DELETE CASCADE,
      type       VARCHAR(50) NOT NULL,
      message    TEXT        NOT NULL,
      read       BOOLEAN     DEFAULT FALSE,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS ratings (
      id           SERIAL PRIMARY KEY,
      from_user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
      to_user_id   INTEGER REFERENCES users(id) ON DELETE CASCADE,
      score        INTEGER NOT NULL CHECK (score BETWEEN 1 AND 5),
      created_at   TIMESTAMPTZ DEFAULT NOW()
    );
  `).catch(e => console.error('⚠️  Schema error:', e.message));

  function buildWhere(cond) {
    if (!cond) return { sql: '', vals: [], n: 0 };
    const keys = Object.keys(cond).filter(k => cond[k] !== undefined);
    if (!keys.length) return { sql: '', vals: [], n: 0 };
    const sql  = 'WHERE ' + keys.map((k, i) => `"${k}" = $${i + 1}`).join(' AND ');
    return { sql, vals: keys.map(k => cond[k]), n: keys.length };
  }

  async function insert(table, data) {
    const keys = Object.keys(data);
    const vals = keys.map(k => data[k]);
    const ph   = keys.map((_, i) => `$${i + 1}`).join(', ');
    const { rows } = await pool.query(
      `INSERT INTO "${table}" (${keys.map(k => `"${k}"`).join(', ')}) VALUES (${ph}) RETURNING *`, vals
    );
    return rows[0];
  }

  async function findOne(table, cond) {
    const w = buildWhere(cond);
    const { rows } = await pool.query(`SELECT * FROM "${table}" ${w.sql} LIMIT 1`, w.vals);
    return rows[0] || null;
  }

  async function find(table, cond, opts = {}) {
    const w     = buildWhere(cond);
    const order = opts.order ? `ORDER BY ${opts.order}` : '';
    const lim   = opts.limit ? `LIMIT ${opts.limit}` : '';
    const { rows } = await pool.query(`SELECT * FROM "${table}" ${w.sql} ${order} ${lim}`, w.vals);
    return rows;
  }

  async function update(table, cond, patch) {
    const pKeys = Object.keys(patch);
    const setSQL = pKeys.map((k, i) => `"${k}" = $${i + 1}`).join(', ');
    const w = buildWhere(cond);
    const wSQL = w.sql.replace(/\$(\d+)/g, (_, n) => `$${parseInt(n) + pKeys.length}`);
    await pool.query(
      `UPDATE "${table}" SET ${setSQL} ${wSQL}`,
      [...pKeys.map(k => patch[k]), ...w.vals]
    );
  }

  async function remove(table, cond) {
    const w = buildWhere(cond);
    if (!w.sql) throw new Error('remove() sans conditions refusé');
    await pool.query(`DELETE FROM "${table}" ${w.sql}`, w.vals);
  }

  async function count(table, cond) {
    const w = buildWhere(cond);
    const { rows } = await pool.query(`SELECT COUNT(*)::int AS n FROM "${table}" ${w.sql}`, w.vals);
    return rows[0].n;
  }

  module.exports = { insert, findOne, find, update, remove, count };

// ══════════════════════════════════════════════
//  JSON FILE (développement local)
// ══════════════════════════════════════════════
} else {
  const fs   = require('fs');
  const path = require('path');
  const FILE = path.join(__dirname, 'data.json');

  const INIT = {
    users:[], squads:[], members:[], invitations:[], notifications:[], ratings:[],
    _id: { users:0, squads:0, members:0, invitations:0, notifications:0, ratings:0 }
  };

  let data;
  try { data = JSON.parse(fs.readFileSync(FILE, 'utf8')); }
  catch { data = JSON.parse(JSON.stringify(INIT)); }

  function save() { fs.writeFileSync(FILE, JSON.stringify(data, null, 2)); }

  function ok(rec, cond) {
    if (!cond) return true;
    return Object.entries(cond).every(([k, v]) => v === undefined || rec[k] == v);
  }

  async function insert(table, rec) {
    if (data._id[table] === undefined) data._id[table] = 0;
    data._id[table]++;
    const item = { id: data._id[table], ...rec, created_at: new Date().toISOString() };
    (data[table] = data[table] || []).push(item);
    save();
    return item;
  }

  async function findOne(table, cond) {
    return (data[table] || []).find(r => ok(r, cond)) || null;
  }

  async function find(table, cond, opts = {}) {
    let res = (data[table] || []).filter(r => ok(r, cond));
    if (opts.order) {
      const [col, dir = 'ASC'] = opts.order.split(' ');
      res.sort((a, b) => dir === 'DESC' ? (b[col] > a[col] ? 1 : -1) : (a[col] > b[col] ? 1 : -1));
    }
    if (opts.limit) res = res.slice(0, opts.limit);
    return res;
  }

  async function update(table, cond, patch) {
    data[table] = (data[table] || []).map(r => ok(r, cond) ? { ...r, ...patch } : r);
    save();
  }

  async function remove(table, cond) {
    data[table] = (data[table] || []).filter(r => !ok(r, cond));
    save();
  }

  async function count(table, cond) {
    return (data[table] || []).filter(r => ok(r, cond)).length;
  }

  module.exports = { insert, findOne, find, update, remove, count };
}
