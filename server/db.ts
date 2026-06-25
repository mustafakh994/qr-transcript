import Database from 'better-sqlite3';
import bcrypt from 'bcryptjs';
import { randomUUID } from 'crypto';
import { mkdirSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
import type { CourseCatalog } from './types.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const dataDir = process.env.DATA_DIR || join(__dirname, '..', 'data');
const dbPath = process.env.DATABASE_PATH || join(dataDir, 'app.db');

mkdirSync(dataDir, { recursive: true });

const db = new Database(dbPath);

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    username TEXT NOT NULL UNIQUE COLLATE NOCASE,
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS catalog (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    data TEXT NOT NULL
  );
`);

export interface DbUser {
  id: string;
  username: string;
  password_hash: string;
  created_at: string;
}

export interface PublicUser {
  id: string;
  username: string;
  createdAt: string;
}

function toPublicUser(row: DbUser): PublicUser {
  return {
    id: row.id,
    username: row.username,
    createdAt: row.created_at,
  };
}

const emptyCatalog: CourseCatalog = { faculties: [] };

export function ensureDefaultUser(): void {
  const count = db.prepare('SELECT COUNT(*) AS count FROM users').get() as {
    count: number;
  };
  if (count.count > 0) return;

  const username = process.env.AUTH_USERNAME || 'admin';
  const password = process.env.AUTH_PASSWORD || 'mpu2024';
  const passwordHash = bcrypt.hashSync(password, 10);

  db.prepare(
    'INSERT INTO users (id, username, password_hash, created_at) VALUES (?, ?, ?, ?)'
  ).run(randomUUID(), username, passwordHash, new Date().toISOString());
}

export function findUserByUsername(username: string): DbUser | undefined {
  return db
    .prepare('SELECT * FROM users WHERE username = ? COLLATE NOCASE')
    .get(username.trim()) as DbUser | undefined;
}

export function findUserById(id: string): DbUser | undefined {
  return db.prepare('SELECT * FROM users WHERE id = ?').get(id) as
    | DbUser
    | undefined;
}

export function verifyPassword(user: DbUser, password: string): boolean {
  return bcrypt.compareSync(password, user.password_hash);
}

export function listUsers(): PublicUser[] {
  const rows = db
    .prepare('SELECT * FROM users ORDER BY created_at ASC')
    .all() as DbUser[];
  return rows.map(toPublicUser);
}

export function createUser(
  username: string,
  password: string
): { ok: true; user: PublicUser } | { ok: false; error: string } {
  const trimmed = username.trim();
  if (!trimmed) return { ok: false, error: 'يرجى إدخال اسم المستخدم' };
  if (password.length < 4) {
    return { ok: false, error: 'كلمة المرور يجب أن تكون 4 أحرف على الأقل' };
  }

  const existing = findUserByUsername(trimmed);
  if (existing) return { ok: false, error: 'اسم المستخدم موجود مسبقاً' };

  const user: DbUser = {
    id: randomUUID(),
    username: trimmed,
    password_hash: bcrypt.hashSync(password, 10),
    created_at: new Date().toISOString(),
  };

  db.prepare(
    'INSERT INTO users (id, username, password_hash, created_at) VALUES (?, ?, ?, ?)'
  ).run(user.id, user.username, user.password_hash, user.created_at);

  return { ok: true, user: toPublicUser(user) };
}

export function deleteUser(
  userId: string
): { ok: true } | { ok: false; error: string } {
  const count = db.prepare('SELECT COUNT(*) AS count FROM users').get() as {
    count: number;
  };
  if (count.count <= 1) {
    return { ok: false, error: 'لا يمكن حذف آخر مستخدم في النظام' };
  }

  const result = db.prepare('DELETE FROM users WHERE id = ?').run(userId);
  if (result.changes === 0) {
    return { ok: false, error: 'المستخدم غير موجود' };
  }

  return { ok: true };
}

export function updateUserPassword(
  userId: string,
  newPassword: string
): { ok: true } | { ok: false; error: string } {
  if (newPassword.length < 4) {
    return { ok: false, error: 'كلمة المرور يجب أن تكون 4 أحرف على الأقل' };
  }

  const result = db
    .prepare('UPDATE users SET password_hash = ? WHERE id = ?')
    .run(bcrypt.hashSync(newPassword, 10), userId);

  if (result.changes === 0) {
    return { ok: false, error: 'المستخدم غير موجود' };
  }

  return { ok: true };
}

export function getCatalog(): CourseCatalog {
  const row = db.prepare('SELECT data FROM catalog WHERE id = 1').get() as
    | { data: string }
    | undefined;

  if (!row) {
    db.prepare('INSERT INTO catalog (id, data) VALUES (1, ?)').run(
      JSON.stringify(emptyCatalog)
    );
    return emptyCatalog;
  }

  try {
    const parsed = JSON.parse(row.data) as CourseCatalog;
    if (!Array.isArray(parsed.faculties)) return emptyCatalog;
    return parsed;
  } catch {
    return emptyCatalog;
  }
}

export function saveCatalog(catalog: CourseCatalog): CourseCatalog {
  const data = JSON.stringify(catalog);
  db.prepare(
    `
    INSERT INTO catalog (id, data) VALUES (1, ?)
    ON CONFLICT(id) DO UPDATE SET data = excluded.data
  `
  ).run(data);
  return catalog;
}

export { dbPath };
