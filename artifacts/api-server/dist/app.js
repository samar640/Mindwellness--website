import express from "express";
import cors from "cors";
import session from "express-session";
import router from "./routes/index.js";
import { findUserById } from "./db/sqliteStore.js";
const LOCK_BYPASS_PATHS = new Set([
    "/auth/login",
    "/auth/register",
    "/auth/forgot-password",
    "/auth/reset-password",
    "/auth/logout",
    "/auth/me",
]);
const ACCOUNT_LOCK_MESSAGE = "Your account is temporarily locked for 24 hours after three successful password resets within 24 hours.";
const app = express();
// Trust proxy is essential for sessions to work on platforms like Render or Vercel
if (process.env.NODE_ENV === "production") {
    app.set("trust proxy", 1);
}
// Ensure local development origins are always included to prevent CORS 404s
const allowedOrigins = [
    process.env.FRONTEND_URL,
    process.env.FRONTEND_URL_ALT,
    "http://localhost:5173",
    "http://127.0.0.1:5173",
].filter((origin) => Boolean(origin));
// CORS Configuration
app.use(cors({
    origin: (origin, callback) => {
        // Allow requests with no origin (like mobile apps or curl) or allowed origins
        if (!origin || allowedOrigins.includes(origin)) {
            callback(null, true);
        }
        else {
            console.warn(`CORS Blocked: Origin ${origin} is not in allowed list.`);
            callback(new Error("Not allowed by CORS"));
        }
    },
    credentials: true, // Required for session cookies to pass through
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
const sessionSecret = process.env.SESSION_SECRET || "dev-session-secret";
// Session middleware configuration
app.use(session({
    name: "mw.sid",
    secret: sessionSecret,
    resave: false,
    saveUninitialized: false,
    rolling: true,
    cookie: {
        httpOnly: true,
        // Must be secure in production for 'sameSite: none' to work
        secure: process.env.NODE_ENV === "production",
        maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
        sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
    },
}));
app.use("/api", (req, res, next) => {
    const requestPath = req.path.replace(/\/+$/, "") || "/";
    if (LOCK_BYPASS_PATHS.has(requestPath) || !req.session?.userId)
        return next();
    const user = findUserById(req.session.userId);
    if (!user || user.lockedUntil <= Date.now())
        return next();
    req.session.destroy((error) => {
        if (error) {
            console.error("[AUTH] Could not invalidate locked session:", error);
            return res.status(500).json({ error: "Could not end the locked account session." });
        }
        return res.clearCookie("mw.sid").status(423).json({
            error: ACCOUNT_LOCK_MESSAGE,
            lockedUntil: user.lockedUntil,
        });
    });
});
/**
 * Route Mounting
 * IMPORTANT: All routes are prefixed with /api
 * Example: The alert route is accessed via POST /api/alerts/upsert
 */
app.use("/api", router);
// Final fallback for unmatched routes to prevent generic HTML 404s
app.use((req, res) => {
    res.status(404).json({ error: `Route ${req.originalUrl} not found on this server.` });
});
export default app;
