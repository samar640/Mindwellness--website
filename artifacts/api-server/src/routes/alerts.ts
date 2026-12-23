import { Router, type Request, type Response } from "express";
import { z } from "zod";
import { randomUUID } from "node:crypto";
import { db } from "../db/sqlite.js";

const router = Router();
const AlertBody = z.object({
  entryKey: z.string().min(2),
  source: z.enum(["today", "journey", "mood", "healing", "music", "inspirations", "chatbot", "images", "gamification"]),
  title: z.string().min(2), detail: z.string().min(2), route: z.string().min(1), entryDate: z.string().min(8),
  choice: z.string().optional().default(""), goal: z.string().optional().default(""), reflection: z.string().optional().default(""),
  payload: z.record(z.any()).optional().default({}),
});
const DeleteAlertBody = z.object({ id: z.string().min(2) });

// ─── GET /alerts ──────────────────────────────────────────────────────────────
router.get("/", (req: Request, res: Response) => {
  if (!req.session?.userId) return res.status(401).json({ error: "Not authenticated." });
  const rawLimit = Number(req.query.limit ?? 20);
  const limit = Number.isFinite(rawLimit) ? Math.max(1, Math.min(rawLimit, 100)) : 20;
  const rows = db.prepare("SELECT * FROM alerts WHERE user_id = ? ORDER BY updated_at DESC LIMIT ?")
    .all(req.session.userId, limit) as any[];
  res.json({ alerts: rows.map(mapAlert) });
});

// ─── POST /alerts/upsert ──────────────────────────────────────────────────────
router.post("/upsert", (req: Request, res: Response) => {
  if (!req.session?.userId) return res.status(401).json({ error: "Not authenticated." });
  const parsed = AlertBody.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Invalid alert payload." });
  const data = parsed.data;
  const now = Date.now();
  const existing = db.prepare("SELECT id FROM alerts WHERE user_id = ? AND entry_key = ?")
    .get(req.session.userId, data.entryKey) as { id: string } | undefined;
  const id = existing?.id ?? randomUUID();
  db.prepare(`INSERT INTO alerts
    (id,user_id,entry_key,source,title,detail,route,entry_date,choice,goal,reflection,payload,created_at,updated_at)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)
    ON CONFLICT(user_id,entry_key) DO UPDATE SET
      source=excluded.source,title=excluded.title,detail=excluded.detail,route=excluded.route,
      entry_date=excluded.entry_date,choice=excluded.choice,goal=excluded.goal,
      reflection=excluded.reflection,payload=excluded.payload,updated_at=excluded.updated_at`)
    .run(id, req.session.userId, data.entryKey, data.source, data.title, data.detail, data.route,
      data.entryDate, data.choice, data.goal, data.reflection, JSON.stringify(data.payload), now, now);
  const row = db.prepare("SELECT * FROM alerts WHERE id = ?").get(id) as any;
  res.status(201).json({ alert: mapAlert(row) });
});

// ─── POST /alerts/delete ──────────────────────────────────────────────────────
router.post("/delete", (req: Request, res: Response) => {
  if (!req.session?.userId) return res.status(401).json({ error: "Not authenticated." });
  const parsed = DeleteAlertBody.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Invalid delete request." });
  const result = db.prepare("DELETE FROM alerts WHERE id = ? AND user_id = ?")
    .run(parsed.data.id, req.session.userId);
  res.json({ deleted: result.changes > 0 });
});

function mapAlert(row: any) {
  return {
    id: row.id, userId: row.user_id, entryKey: row.entry_key, source: row.source,
    title: row.title, detail: row.detail, route: row.route, entryDate: row.entry_date,
    choice: row.choice, goal: row.goal, reflection: row.reflection,
    payload: JSON.parse(row.payload || "{}"), createdAt: row.created_at, updatedAt: row.updated_at,
  };
}

export default router;