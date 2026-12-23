import { Router } from "express";
import authRouter         from "./auth.js";
import alertRouter        from "./alerts.js";
import gamificationRouter from "./gamificationSqlite.js";
import chatbotRouter      from "./chatbot.js";

const router = Router();

router.get("/health", (_req, res) => res.json({ status: "ok", database: "sqlite" }));

// /api/auth/*         → login, register, me, logout
router.use("/auth",         authRouter);

// /api/alerts/*       → get, upsert, delete
router.use("/alerts",       alertRouter);

// /api/gamification/* → me, action  (fixes the 404s seen in console)
router.use("/gamification", gamificationRouter);

// /api/chat/*         → chatbot routes
router.use("/chat",         chatbotRouter);

export default router;