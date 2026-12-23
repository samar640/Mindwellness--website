import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";

const sqlitePath = process.env.SQLITE_DB_PATH?.trim()
  ? path.resolve(process.env.SQLITE_DB_PATH)
  : path.resolve(process.cwd(), "data/mindful-space.sqlite");

fs.mkdirSync(path.dirname(sqlitePath), { recursive: true });

export const db = new Database(sqlitePath);
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    reset_token TEXT,
    reset_token_expires_at INTEGER,
    password_reset_history TEXT NOT NULL DEFAULT '[]',
    locked_until INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS alerts (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    entry_key TEXT NOT NULL,
    source TEXT NOT NULL,
    title TEXT NOT NULL,
    detail TEXT NOT NULL,
    route TEXT NOT NULL,
    entry_date TEXT NOT NULL,
    choice TEXT NOT NULL DEFAULT '',
    goal TEXT NOT NULL DEFAULT '',
    reflection TEXT NOT NULL DEFAULT '',
    payload TEXT NOT NULL DEFAULT '{}',
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL,
    UNIQUE(user_id, entry_key),
    FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS gamification (
    user_id TEXT PRIMARY KEY,
    points INTEGER NOT NULL DEFAULT 0,
    current_streak INTEGER NOT NULL DEFAULT 0,
    longest_streak INTEGER NOT NULL DEFAULT 0,
    last_active_date TEXT NOT NULL DEFAULT '',
    badges TEXT NOT NULL DEFAULT '[]',
    breathing_sessions INTEGER NOT NULL DEFAULT 0,
    mood_checks INTEGER NOT NULL DEFAULT 0,
    todos_completed INTEGER NOT NULL DEFAULT 0,
    water_log_days INTEGER NOT NULL DEFAULT 0,
    challenge_date TEXT NOT NULL DEFAULT '',
    mood_logs INTEGER NOT NULL DEFAULT 0,
    breathing_cycles INTEGER NOT NULL DEFAULT 0,
    water_glasses INTEGER NOT NULL DEFAULT 0,
    all_todos_done INTEGER NOT NULL DEFAULT 0,
    FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS daily_actions (
    user_id TEXT NOT NULL,
    date_key TEXT NOT NULL,
    action TEXT NOT NULL,
    PRIMARY KEY(user_id, date_key, action),
    FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS chat_messages (
    id TEXT PRIMARY KEY,
    session_key TEXT NOT NULL,
    user_id TEXT,
    role TEXT NOT NULL CHECK(role IN ('user', 'assistant')),
    message TEXT NOT NULL,
    mood TEXT,
    created_at INTEGER NOT NULL,
    FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS chat_conversations (
    id TEXT PRIMARY KEY,
    user_id TEXT,
    guest_owner_key TEXT,
    title TEXT NOT NULL DEFAULT 'New chat',
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL,
    CHECK (
      (user_id IS NOT NULL AND guest_owner_key IS NULL)
      OR (user_id IS NULL AND guest_owner_key IS NOT NULL)
    ),
    FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_chat_session_created ON chat_messages(session_key, created_at DESC);
  CREATE INDEX IF NOT EXISTS idx_chat_conversations_user_updated ON chat_conversations(user_id, updated_at DESC);
  CREATE INDEX IF NOT EXISTS idx_chat_conversations_guest_updated ON chat_conversations(guest_owner_key, updated_at DESC);
  CREATE INDEX IF NOT EXISTS idx_alerts_user_updated ON alerts(user_id, updated_at DESC);
`);

const userColumns = new Set(
  (db.prepare("PRAGMA table_info(users)").all() as { name: string }[]).map((column) => column.name),
);
if (!userColumns.has("password_reset_history")) {
  db.exec("ALTER TABLE users ADD COLUMN password_reset_history TEXT NOT NULL DEFAULT '[]'");
}
if (!userColumns.has("locked_until")) {
  db.exec("ALTER TABLE users ADD COLUMN locked_until INTEGER NOT NULL DEFAULT 0");
}

export function connectSQLite(): void {
  console.log(`SQLite database ready: ${sqlitePath}`);
}
