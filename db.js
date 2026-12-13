// Storage: Postgres when DATABASE_URL is set (production), a JSON file otherwise (local dev).
import fs from "node:fs";
import crypto from "node:crypto";

const useDb = !!process.env.DATABASE_URL;
let pool;
const FILE = process.env.DATA_FILE || "./data.json";

export async function init() {
  if (useDb) {
    const { default: pg } = await import("pg");
    pool = new pg.Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.DATABASE_URL.includes("localhost") ? false : { rejectUnauthorized: false },
    });
    await pool.query(`CREATE TABLE IF NOT EXISTS quotes (
      id TEXT PRIMARY KEY,
      data JSONB NOT NULL,
      created_at TIMESTAMPTZ DEFAULT now()
    )`);
  } else if (!fs.existsSync(FILE)) {
    fs.writeFileSync(FILE, "[]");
  }
}

function readFile() { return JSON.parse(fs.readFileSync(FILE, "utf8")); }
function writeFile(rows) { fs.writeFileSync(FILE, JSON.stringify(rows, null, 2)); }

export async function all() {
  if (useDb) {
    const r = await pool.query("SELECT data FROM quotes ORDER BY created_at DESC");
    return r.rows.map((x) => x.data);
  }
  return readFile().sort((a, b) => b.created_at.localeCompare(a.created_at));
}

export async function get(id) {
  if (useDb) {
    const r = await pool.query("SELECT data FROM quotes WHERE id=$1", [id]);
    return r.rows[0]?.data || null;
  }
  return readFile().find((q) => q.id === id) || null;
}

export async function getByPublic(publicId) {
  if (useDb) {
    const r = await pool.query("SELECT data FROM quotes WHERE data->>'public_id'=$1", [publicId]);
    return r.rows[0]?.data || null;
  }
  return readFile().find((q) => q.public_id === publicId) || null;
}

export async function save(q) {
  q.updated_at = new Date().toISOString();
  if (useDb) {
    await pool.query(
      "INSERT INTO quotes (id, data) VALUES ($1,$2) ON CONFLICT (id) DO UPDATE SET data=EXCLUDED.data",
      [q.id, q]
    );
    return q;
  }
  const rows = readFile();
  const i = rows.findIndex((x) => x.id === q.id);
  if (i >= 0) rows[i] = q; else rows.push(q);
  writeFile(rows);
  return q;
}

export async function remove(id) {
  if (useDb) { await pool.query("DELETE FROM quotes WHERE id=$1", [id]); return; }
  writeFile(readFile().filter((q) => q.id !== id));
}

export async function nextNumber() {
  const rows = await all();
  const max = rows.reduce((m, q) => Math.max(m, parseInt(String(q.number).replace(/\D/g, "")) || 0), 1000);
  return `Q-${max + 1}`;
}

export const newId = () => crypto.randomBytes(6).toString("hex");
export const newPublicId = () => crypto.randomBytes(12).toString("base64url");
