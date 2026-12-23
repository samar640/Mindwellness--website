import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { createHash, randomInt } from "node:crypto";
import { clearResetToken, createUser, findUserByEmail, findUserById, setResetToken, updateUserPassword, } from "../db/sqliteStore.js";
import { emailService } from "./emailService.js";
const router = Router();
const AuthSchema = z.object({
    email: z.string().email().toLowerCase().trim(),
    password: z.string().min(7).regex(/^(?=.*[A-Za-z])(?=.*\d)/, "Password must contain letters and numbers"),
});
const generateOtp = () => randomInt(0, 10_000).toString().padStart(4, "0");
const hashResetCode = (code) => createHash("sha256").update(code).digest("hex");
const PASSWORD_RESET_LOCK_MESSAGE = "Your account is temporarily locked for 24 hours after three successful password resets within 24 hours.";
router.post("/register", async (req, res) => {
    const result = AuthSchema.safeParse(req.body);
    if (!result.success)
        return res.status(400).json({ error: result.error.issues[0].message });
    try {
        const { email, password } = result.data;
        if (findUserByEmail(email))
            return res.status(409).json({ error: "Email already exists" });
        const passwordHash = await bcrypt.hash(password, 12);
        const user = createUser(email, passwordHash);
        req.session.regenerate((err) => {
            if (err)
                return res.status(500).json({ error: "Session failed" });
            req.session.userId = user.id;
            req.session.userEmail = user.email;
            res.status(201).json({ id: user.id, email: user.email });
        });
    }
    catch (err) {
        console.error("Register error:", err);
        res.status(500).json({ error: "Server error" });
    }
});
router.post("/login", async (req, res) => {
    try {
        const email = String(req.body.email ?? "").toLowerCase().trim();
        const user = findUserByEmail(email);
        if (!user || !(await bcrypt.compare(String(req.body.password ?? ""), user.passwordHash))) {
            return res.status(401).json({ error: "Invalid credentials" });
        }
        if (user.lockedUntil > Date.now()) {
            return res.status(423).json({ error: PASSWORD_RESET_LOCK_MESSAGE, lockedUntil: user.lockedUntil });
        }
        req.session.regenerate((err) => {
            if (err)
                return res.status(500).json({ error: "Login failed" });
            req.session.userId = user.id;
            req.session.userEmail = user.email;
            if (req.session.cookie)
                req.session.cookie.maxAge = req.body.rememberMe ? 2592000000 : 86400000;
            res.json({ id: user.id, email: user.email });
        });
    }
    catch (err) {
        console.error("Login error:", err);
        res.status(500).json({ error: "Server error" });
    }
});
router.get("/me", (req, res) => {
    if (!req.session?.userId)
        return res.json({ user: null });
    const user = findUserById(req.session.userId);
    if (user && user.lockedUntil > Date.now()) {
        delete req.session.userId;
        delete req.session.userEmail;
        return res.json({ user: null });
    }
    if (!user) {
        delete req.session.userId;
        delete req.session.userEmail;
    }
    res.json({ user: user ? { id: user.id, email: user.email } : null });
});
router.post("/forgot-password", async (req, res) => {
    try {
        const parsedEmail = z.string().email().safeParse(String(req.body.email ?? "").toLowerCase().trim());
        if (!parsedEmail.success)
            return res.status(400).json({ error: "Enter a valid email address." });
        const email = parsedEmail.data;
        const genericMessage = "If this account exists, a 4-digit reset code is ready.";
        if (!emailService.isConfigured && !emailService.developmentOtpPreviewEnabled) {
            return res.status(503).json({ error: "Password reset email is not configured on this server. Please contact support." });
        }
        const user = findUserByEmail(email);
        // Never reveal whether an account exists.
        if (!user)
            return res.json({ message: genericMessage });
        if (user.lockedUntil > Date.now()) {
            return res.status(423).json({ error: PASSWORD_RESET_LOCK_MESSAGE, lockedUntil: user.lockedUntil });
        }
        const otp = generateOtp();
        const tokenHash = hashResetCode(otp);
        if (!setResetToken(email, tokenHash, Date.now() + 15 * 60 * 1000)) {
            return res.status(500).json({ error: "Could not start the password reset. Please try again." });
        }
        const delivery = await emailService.sendOTPEmail(email, otp);
        if (!delivery.sent && !delivery.developmentCode) {
            clearResetToken(email, tokenHash);
            return res.status(503).json({ error: "We couldn't send the reset code right now. Please try again later." });
        }
        res.json({
            message: delivery.developmentCode
                ? "Development mode: no email was sent. Use the local reset code shown below."
                : genericMessage,
            ...(delivery.developmentCode ? { developmentCode: delivery.developmentCode } : {}),
        });
    }
    catch (error) {
        console.error("[AUTH] Password reset request failed:", error);
        return res.status(500).json({ error: "Could not start the password reset. Please try again." });
    }
});
router.post("/reset-password", async (req, res) => {
    try {
        const parsed = z.object({
            email: z.string().email().toLowerCase().trim(),
            otp: z.string().regex(/^\d{4}$/),
            newPassword: z.string().regex(/^(?=.*[A-Za-z])(?=.*\d)(?=.*[^A-Za-z0-9\s]).{9,}$/),
        }).safeParse(req.body);
        if (!parsed.success) {
            return res.status(400).json({
                error: "Enter a valid 4-digit code and a password of at least 9 characters with a letter, a number, and a special character.",
            });
        }
        const user = findUserByEmail(parsed.data.email);
        const tokenHash = hashResetCode(parsed.data.otp);
        if (user && user.lockedUntil > Date.now()) {
            return res.status(423).json({ error: PASSWORD_RESET_LOCK_MESSAGE, lockedUntil: user.lockedUntil });
        }
        const tokenMatches = user?.resetToken === tokenHash || user?.resetToken === parsed.data.otp;
        if (!user || !user.resetToken || !tokenMatches || !user.resetTokenExpiresAt || user.resetTokenExpiresAt < Date.now()) {
            return res.status(400).json({ error: "The 4-digit code is invalid or expired." });
        }
        const passwordHash = await bcrypt.hash(parsed.data.newPassword, 12);
        const resetResult = updateUserPassword(user.id, passwordHash, user.resetToken);
        if (!resetResult) {
            return res.status(500).json({ error: "Password reset failed. Please try again." });
        }
        if (resetResult.status === "locked") {
            return res.status(423).json({ error: PASSWORD_RESET_LOCK_MESSAGE, lockedUntil: resetResult.lockedUntil });
        }
        if (resetResult.status === "invalid") {
            return res.status(400).json({ error: "The 4-digit code is invalid or expired." });
        }
        const message = resetResult.lockedUntil > 0
            ? "Your password was updated, but sign-in and further password resets are locked for 24 hours."
            : "Password reset successful.";
        return res.json({
            message,
            ...(resetResult.lockedUntil > 0 ? { lockedUntil: resetResult.lockedUntil } : {}),
        });
    }
    catch (error) {
        console.error("[AUTH] Password reset failed:", error);
        return res.status(500).json({ error: "Password reset failed. Please try again." });
    }
});
router.post("/logout", (req, res) => {
    if (!req.session)
        return res.json({ message: "Already out" });
    req.session.destroy(() => res.clearCookie("mw.sid").json({ message: "Logged out" }));
});
export default router;
