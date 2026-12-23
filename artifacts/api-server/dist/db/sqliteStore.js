import { randomUUID } from "node:crypto";
import { db } from "./sqlite.js";
export const PASSWORD_RESET_LIMIT = 3;
export const PASSWORD_RESET_WINDOW_MS = 24 * 60 * 60 * 1000;
export const PASSWORD_RESET_LOCK_MS = 24 * 60 * 60 * 1000;
export function findUserByEmail(email) {
    const row = db.prepare("SELECT * FROM users WHERE email = ?").get(email);
    return row ? mapUser(row) : null;
}
export function findUserById(id) {
    const row = db.prepare("SELECT * FROM users WHERE id = ?").get(id);
    return row ? mapUser(row) : null;
}
export function createUser(email, passwordHash) {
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
export function setResetToken(email, token, expiresAt) {
    const result = db.prepare("UPDATE users SET reset_token = ?, reset_token_expires_at = ? WHERE email = ?")
        .run(token, expiresAt, email);
    return result.changes > 0;
}
export function clearResetToken(email, token) {
    db.prepare("UPDATE users SET reset_token = NULL, reset_token_expires_at = NULL WHERE email = ? AND reset_token = ?")
        .run(email, token);
}
export function findUserByResetToken(token) {
    const row = db.prepare("SELECT * FROM users WHERE reset_token = ?").get(token);
    return row ? mapUser(row) : null;
}
export function updateUserPassword(id, passwordHash, expectedResetToken, now = Date.now()) {
    return db.transaction(() => {
        const user = findUserById(id);
        if (!user)
            return null;
        if (user.lockedUntil > now)
            return { status: "locked", lockedUntil: user.lockedUntil };
        if (user.resetToken !== expectedResetToken || !user.resetTokenExpiresAt || user.resetTokenExpiresAt < now) {
            return { status: "invalid" };
        }
        const resetHistory = user.passwordResetHistory.filter((timestamp) => timestamp <= now && now - timestamp < PASSWORD_RESET_WINDOW_MS);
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
function mapUser(row) {
    const parsedHistory = JSON.parse(String(row.password_reset_history ?? "[]"));
    if (!Array.isArray(parsedHistory))
        throw new Error("Invalid password reset history in database");
    const passwordResetHistory = [];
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
