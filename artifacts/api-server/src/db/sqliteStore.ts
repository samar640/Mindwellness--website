import { randomUUID } from "node:crypto";
import { db } from "./sqlite.js";

export type SqlUser = {
  id: string;
  email: string;
  passwordHash: string;
  resetToken?: string;
  resetTokenExpiresAt?: number;
  passwordResetHistory: number[];
  lockedUntil: number;
};

export const PASSWORD_RESET_LIMIT = 3;
export const PASSWORD_RESET_WINDOW_MS = 24 * 60 * 60 * 1000;
export const PASSWORD_RESET_LOCK_MS = 24 * 60 * 60 * 1000;

export type PasswordResetResult =
  | { status: "updated"; resetCount: number; lockedUntil: number }
  | { status: "locked"; lockedUntil: number }
  | { status: "invalid" };

export function findUserByEmail(email: string): SqlUser | null {
  const row = db.prepare("SELECT * FROM users WHERE email = ?").get(email) as any;
  return row ? mapUser(row) : null;
}

export function findUserById(id: string): SqlUser | null {
  const row = db.prepare("SELECT * FROM users WHERE id = ?").get(id) as any;
  return row ? mapUser(row) : null;
}

export function createUser(email: string, passwordHash: string): SqlUser {
  const id = randomUUID();
  db.prepare("INSERT INTO users (id, email, password_hash, created_at) VALUES (?, ?, ?, ?)")
    .run(id, email, passwordHash, Date.now());
  return {
    id,
    email,
    passwordHash,
    passwordResetHistory: [],
    lockedUntil: 0,
  };
}

export function setResetToken(email: string, token: string, expiresAt: number): boolean {
  const result = db.prepare("UPDATE users SET reset_token = ?, reset_token_expires_at = ? WHERE email = ?")
    .run(token, expiresAt, email);
  return result.changes > 0;
}

export function clearResetToken(email: string, token: string): void {
  db.prepare("UPDATE users SET reset_token = NULL, reset_token_expires_at = NULL WHERE email = ? AND reset_token = ?")
    .run(email, token);
}

export function findUserByResetToken(token: string): SqlUser | null {
  const row = db.prepare("SELECT * FROM users WHERE reset_token = ?").get(token) as any;
  return row ? mapUser(row) : null;
}

export function updateUserPassword(
  id: string,
  passwordHash: string,
  expectedResetToken: string,
  now = Date.now(),
): PasswordResetResult | null {
  return db.transaction((): PasswordResetResult | null => {
    const user = findUserById(id);
    if (!user) return null;
    if (user.lockedUntil > now) return { status: "locked", lockedUntil: user.lockedUntil };
    if (user.resetToken !== expectedResetToken || !user.resetTokenExpiresAt || user.resetTokenExpiresAt < now) {
      return { status: "invalid" };
    }

    const resetHistory = user.passwordResetHistory.filter(
      (timestamp) => timestamp <= now && now - timestamp < PASSWORD_RESET_WINDOW_MS,
    );
    const updatedHistory = [...resetHistory, now];
    const resetCount = updatedHistory.length;
    const lockedUntil = resetCount >= PASSWORD_RESET_LIMIT ? now + PASSWORD_RESET_LOCK_MS : 0;
    const result = db.prepare(`
      UPDATE users
      SET password_hash = ?,
          reset_token = NULL,
          reset_token_expires_at = NULL,
          password_reset_history = ?,
          locked_until = ?
      WHERE id = ? AND reset_token = ?
    `).run(passwordHash, JSON.stringify(updatedHistory), lockedUntil, id, expectedResetToken);

    return result.changes > 0
      ? { status: "updated", resetCount, lockedUntil }
      : { status: "invalid" };
  })();
}

function mapUser(row: any): SqlUser {
  const parsedHistory: unknown = JSON.parse(String(row.password_reset_history ?? "[]"));
  if (!Array.isArray(parsedHistory)) throw new Error("Invalid password reset history in database");
  const passwordResetHistory: number[] = [];
  for (const timestamp of parsedHistory) {
    if (typeof timestamp !== "number" || !Number.isFinite(timestamp)) {
      throw new Error("Invalid password reset history in database");
    }
    passwordResetHistory.push(timestamp);
  }

  return {
    id: row.id,
    email: row.email,
    passwordHash: row.password_hash,
    resetToken: row.reset_token ?? undefined,
    resetTokenExpiresAt: row.reset_token_expires_at ?? undefined,
    passwordResetHistory,
    lockedUntil: Number(row.locked_until ?? 0),
  };
}
