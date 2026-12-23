import { Router, type IRouter, type Request, type Response } from "express";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { db } from "../db/sqlite.js";
import { buildLumiReply, classifyMood, hasCrisisLanguage } from "../chat/lumiEngine.js";

const router: IRouter = Router();

const GuestKeySchema = z.string().trim().min(8).max(100);
const ConversationBody = z.object({ guestKey: GuestKeySchema.optional() });
const ChatBody = z.object({
  message: z.string().trim().min(1).max(4000),
  conversationId: z.string().trim().min(1).max(100),
  guestKey: GuestKeySchema.optional(),
});

type ConversationOwner =
  | { userId: string; guestOwnerKey: null }
  | { userId: null; guestOwnerKey: string };

function resolveOwner(req: Request, guestKey?: string): ConversationOwner | null {
  const userId = req.session?.userId;
  if (userId) return { userId, guestOwnerKey: null };
  const parsedGuestKey = GuestKeySchema.safeParse(guestKey);
  return parsedGuestKey.success
    ? { userId: null, guestOwnerKey: parsedGuestKey.data }
    : null;
}

function conversationForOwner(id: string, owner: ConversationOwner) {
  if (owner.userId) {
    return db.prepare(`
      SELECT id, user_id AS userId, guest_owner_key AS guestOwnerKey,
             title, created_at AS createdAt, updated_at AS updatedAt
      FROM chat_conversations WHERE id = ? AND user_id = ?
    `).get(id, owner.userId);
  }
  return db.prepare(`
    SELECT id, user_id AS userId, guest_owner_key AS guestOwnerKey,
           title, created_at AS createdAt, updated_at AS updatedAt
    FROM chat_conversations WHERE id = ? AND guest_owner_key = ?
  `).get(id, owner.guestOwnerKey);
}

function conversationTitle(message: string): string {
  const title = message.replace(/\s+/g, " ").trim().replace(/[.!?]+$/, "");
  if (title.length <= 56) return title || "New chat";
  return `${title.slice(0, 53).trimEnd()}…`;
}

function migrateLegacyConversations(owner: ConversationOwner): void {
  const legacyRows = owner.userId
    ? db.prepare(`
        SELECT session_key AS sessionKey
        FROM chat_messages WHERE user_id = ? GROUP BY session_key
      `).all(owner.userId) as { sessionKey: string }[]
    : db.prepare(`
        SELECT session_key AS sessionKey
        FROM chat_messages WHERE session_key = ? AND user_id IS NULL
        GROUP BY session_key
      `).all(owner.guestOwnerKey) as { sessionKey: string }[];

  for (const row of legacyRows) {
    if (conversationForOwner(row.sessionKey, owner)) continue;

    const firstMessage = owner.userId
      ? db.prepare(`
          SELECT message FROM chat_messages
          WHERE session_key = ? AND user_id = ? AND role = 'user'
          ORDER BY created_at ASC LIMIT 1
        `).get(row.sessionKey, owner.userId) as { message?: string } | undefined
      : db.prepare(`
          SELECT message FROM chat_messages
          WHERE session_key = ? AND user_id IS NULL AND role = 'user'
          ORDER BY created_at ASC LIMIT 1
        `).get(row.sessionKey) as { message?: string } | undefined;

    const id = randomUUID();
    const firstTimestamp = owner.userId
      ? db.prepare(`
          SELECT MIN(created_at) AS createdAt FROM chat_messages
          WHERE session_key = ? AND user_id = ?
        `).get(row.sessionKey, owner.userId) as { createdAt: number }
      : db.prepare(`
          SELECT MIN(created_at) AS createdAt FROM chat_messages
          WHERE session_key = ? AND user_id IS NULL
        `).get(row.sessionKey) as { createdAt: number };
    const title = firstMessage?.message
      ? conversationTitle(firstMessage.message)
      : "Earlier conversation";

    db.transaction(() => {
      db.prepare(`
        INSERT INTO chat_conversations
          (id, user_id, guest_owner_key, title, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(id, owner.userId, owner.guestOwnerKey, title, firstTimestamp.createdAt, firstTimestamp.createdAt);

      if (owner.userId) {
        db.prepare("UPDATE chat_messages SET session_key = ? WHERE session_key = ? AND user_id = ?")
          .run(id, row.sessionKey, owner.userId);
      } else {
        db.prepare("UPDATE chat_messages SET session_key = ? WHERE session_key = ? AND user_id IS NULL")
          .run(id, row.sessionKey);
      }
    })();
  }
}

router.get("/conversations", (req: Request, res: Response) => {
  const guestKey = String(req.query.guestKey ?? "");
  const owner = resolveOwner(req, guestKey);
  if (!owner) return res.status(400).json({ error: "A guest key is required." });

  migrateLegacyConversations(owner);
  const rows = owner.userId
    ? db.prepare(`
        SELECT id, title, created_at AS createdAt, updated_at AS updatedAt
        FROM chat_conversations WHERE user_id = ? ORDER BY updated_at DESC LIMIT 100
      `).all(owner.userId)
    : db.prepare(`
        SELECT id, title, created_at AS createdAt, updated_at AS updatedAt
        FROM chat_conversations WHERE guest_owner_key = ? ORDER BY updated_at DESC LIMIT 100
      `).all(owner.guestOwnerKey);
  res.json({ conversations: rows });
});

router.post("/conversations", (req: Request, res: Response) => {
  const parsed = ConversationBody.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "A valid guest key is required." });
  const owner = resolveOwner(req, parsed.data.guestKey);
  if (!owner) return res.status(400).json({ error: "A guest key is required." });

  const id = randomUUID();
  const timestamp = Date.now();
  db.prepare(`
    INSERT INTO chat_conversations
      (id, user_id, guest_owner_key, title, created_at, updated_at)
    VALUES (?, ?, ?, 'New chat', ?, ?)
  `).run(id, owner.userId, owner.guestOwnerKey, timestamp, timestamp);

  res.status(201).json({
    conversation: { id, title: "New chat", createdAt: timestamp, updatedAt: timestamp },
  });
});

router.delete("/conversations/:id", (req: Request, res: Response) => {
  const guestKey = String(req.query.guestKey ?? "");
  const owner = resolveOwner(req, guestKey);
  if (!owner) return res.status(400).json({ error: "A guest key is required." });

  const conversationId = String(req.params.id ?? "");
  if (!conversationForOwner(conversationId, owner)) {
    return res.status(404).json({ error: "Conversation not found." });
  }

  db.transaction(() => {
    db.prepare("DELETE FROM chat_messages WHERE session_key = ?").run(conversationId);
    db.prepare("DELETE FROM chat_conversations WHERE id = ?").run(conversationId);
  })();
  res.json({ success: true });
});

router.get("/history", (req: Request, res: Response) => {
  const guestKey = String(req.query.guestKey ?? "");
  const owner = resolveOwner(req, guestKey);
  if (!owner) return res.status(400).json({ error: "A guest key is required." });

  const conversationId = String(req.query.conversationId ?? "");
  if (!conversationId || !conversationForOwner(conversationId, owner)) {
    return res.status(404).json({ error: "Conversation not found." });
  }

  const rows = db.prepare(`
    SELECT id, role, message, mood, created_at AS createdAt
    FROM chat_messages WHERE session_key = ? ORDER BY created_at ASC LIMIT 500
  `).all(conversationId);
  res.json({ messages: rows });
});

const handleChatMessage = (req: Request, res: Response) => {
  const parsed = ChatBody.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Please write a message for Lumi." });

  const owner = resolveOwner(req, parsed.data.guestKey);
  if (!owner) return res.status(400).json({ error: "A guest key is required." });

  const conversation = conversationForOwner(parsed.data.conversationId, owner) as
    | { id: string; title: string; createdAt: number }
    | undefined;
  if (!conversation) return res.status(404).json({ error: "Conversation not found." });

  const userMessage = parsed.data.message;
  const now = Date.now();
  db.prepare(`INSERT INTO chat_messages (id, session_key, user_id, role, message, mood, created_at)
    VALUES (?, ?, ?, 'user', ?, NULL, ?)`)
    .run(randomUUID(), conversation.id, owner.userId, userMessage, now);

  const mood = classifyMood(userMessage);
  const conversationCount = (db.prepare(
    "SELECT COUNT(*) AS count FROM chat_messages WHERE session_key = ? AND role = 'user'",
  ).get(conversation.id) as { count: number }).count;

  const reply = buildLumiReply({
    message: userMessage,
    mood,
    sessionKey: conversation.id,
    conversationCount,
  });

  let finalText = reply.text;
  if (hasCrisisLanguage(userMessage)) {
    finalText = `**Your safety matters.** If you might act on these thoughts, contact local emergency services or a crisis line now. In the US/Canada, call or text **988**. Elsewhere, find your local crisis line or nearest emergency department. Please move near a trusted person and do not stay alone.\n\n${reply.text}`;
  }

  db.prepare(`INSERT INTO chat_messages (id, session_key, user_id, role, message, mood, created_at)
    VALUES (?, ?, ?, 'assistant', ?, ?, ?)`)
    .run(randomUUID(), conversation.id, owner.userId, finalText, mood, now + 1);

  const title = conversation.title === "New chat"
    ? conversationTitle(userMessage)
    : conversation.title;
  db.prepare("UPDATE chat_conversations SET title = ?, updated_at = ? WHERE id = ?")
    .run(title, now + 1, conversation.id);

  res.json({
    conversationId: conversation.id,
    conversation: { id: conversation.id, title, createdAt: conversation.createdAt, updatedAt: now + 1 },
    reply: { text: finalText, suggestions: reply.suggestions, quickReplies: reply.quickReplies },
    mood,
    quote: reply.quote,
  });
};

router.post("/", handleChatMessage);
router.post("/message", handleChatMessage);

export default router;
