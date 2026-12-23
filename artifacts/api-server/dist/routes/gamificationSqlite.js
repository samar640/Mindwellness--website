import { Router } from "express";
import { z } from "zod";
import { db } from "../db/sqlite.js";
const router = Router();
const ACTION_POINTS = {
    daily_login: 10, mood_check_complete: 20, breathing_exercise_complete: 15,
    todays_plan_complete: 25, water_intake_logged: 30, todo_task_complete: 20,
    daily_challenge_progress: 10, sniper_game_complete: 25,
};
const ActionBody = z.object({ action: z.string().min(2), amount: z.number().int().min(1).max(500).optional(), meta: z.record(z.any()).optional() });
const toDateKey = (d = new Date()) => d.toISOString().slice(0, 10);
function resolveLevel(points) {
    if (points <= 100)
        return { level: 1, name: "Seedling", min: 0, max: 100 };
    if (points <= 300)
        return { level: 2, name: "Sprout", min: 101, max: 300 };
    if (points <= 700)
        return { level: 3, name: "Sapling", min: 301, max: 700 };
    if (points <= 1500)
        return { level: 4, name: "Tree", min: 701, max: 1500 };
    if (points <= 3000)
        return { level: 5, name: "Oak", min: 1501, max: 3000 };
    return { level: 6, name: "Ancient Forest", min: 3001, max: 10000 };
}
function ensureRow(userId) {
    db.prepare("INSERT OR IGNORE INTO gamification (user_id, badges) VALUES (?, ?)").run(userId, '["beginner"]');
    return db.prepare("SELECT * FROM gamification WHERE user_id = ?").get(userId);
}
function serialize(row, leaderboard = []) {
    const level = resolveLevel(row.points);
    const progress = row.points - level.min;
    const range = level.max - level.min;
    const challenges = [
        { key: "mood_3", label: "Log your mood 3 times today", progress: row.mood_logs, target: 3 },
        { key: "breathe_5", label: "Complete 5 breathing cycles", progress: row.breathing_cycles, target: 5 },
        { key: "water_8", label: "Drink 8 glasses of water", progress: row.water_glasses, target: 8 },
        { key: "todos_all", label: "Complete all todos", progress: row.all_todos_done ? 1 : 0, target: 1 },
    ].map(c => ({ ...c, done: c.progress >= c.target }));
    return {
        points: row.points, currentStreak: row.current_streak, longestStreak: row.longest_streak,
        badges: JSON.parse(row.badges || "[]"), counters: {
            breathingSessions: row.breathing_sessions, moodChecks: row.mood_checks,
            todosCompleted: row.todos_completed, waterLogDays: row.water_log_days,
        },
        level: { ...level, progressPct: Math.max(0, Math.min(100, Math.round(progress / range * 100))) },
        challenges, leaderboard,
    };
}
router.get("/me", (req, res) => {
    const userId = req.session?.userId;
    if (!userId)
        return res.status(401).json({ error: "Not authenticated." });
    const today = toDateKey();
    const row = ensureRow(userId);
    if (row.challenge_date !== today) {
        db.prepare("UPDATE gamification SET challenge_date=?,mood_logs=0,breathing_cycles=0,water_glasses=0,all_todos_done=0 WHERE user_id=?")
            .run(today, userId);
    }
    const top = db.prepare("SELECT g.user_id,g.points FROM gamification g ORDER BY g.points DESC LIMIT 5").all();
    const leaderboard = top.map((entry, i) => {
        const user = db.prepare("SELECT email FROM users WHERE id=?").get(entry.user_id);
        return { rank: i + 1, username: user?.email?.split("@")[0] ?? "User", points: entry.points, streak: 0, badges: [], weeklyPoints: entry.points };
    });
    res.json({ gamification: serialize(db.prepare("SELECT * FROM gamification WHERE user_id=?").get(userId), leaderboard) });
});
router.post("/action", (req, res) => {
    const userId = req.session?.userId;
    if (!userId)
        return res.status(401).json({ error: "Not authenticated." });
    const parsed = ActionBody.safeParse(req.body);
    if (!parsed.success)
        return res.status(400).json({ error: "Invalid action." });
    const { action, amount } = parsed.data;
    const today = toDateKey();
    let row = ensureRow(userId);
    if (row.challenge_date !== today) {
        db.prepare("UPDATE gamification SET challenge_date=?,mood_logs=0,breathing_cycles=0,water_glasses=0,all_todos_done=0 WHERE user_id=?").run(today, userId);
        row = ensureRow(userId);
    }
    const already = db.prepare("SELECT 1 FROM daily_actions WHERE user_id=? AND date_key=? AND action=?").get(userId, today, action);
    if (already && action !== "todo_task_complete") {
        return res.json({ alreadyAwarded: true, gamification: serialize(row) });
    }
    const gained = amount ?? ACTION_POINTS[action] ?? 0;
    let streak = row.current_streak;
    let longest = row.longest_streak;
    if (row.last_active_date && row.last_active_date !== today) {
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        streak = row.last_active_date === toDateKey(yesterday) ? streak + 1 : 1;
    }
    else if (!row.last_active_date)
        streak = 1;
    longest = Math.max(longest, streak);
    const updates = {};
    if (action === "breathing_exercise_complete")
        updates.breathing_sessions = row.breathing_sessions + 1;
    if (action === "mood_check_complete")
        updates.mood_checks = row.mood_checks + 1;
    if (action === "todo_task_complete")
        updates.todos_completed = row.todos_completed + 1;
    const sets = ["points=?", "current_streak=?", "longest_streak=?", "last_active_date=?"];
    const values = [row.points + gained, streak, longest, today];
    for (const [key, value] of Object.entries(updates)) {
        sets.push(`${key}=?`);
        values.push(value);
    }
    db.prepare(`UPDATE gamification SET ${sets.join(",")} WHERE user_id=?`).run(...values, userId);
    db.prepare("INSERT OR IGNORE INTO daily_actions (user_id,date_key,action) VALUES (?,?,?)").run(userId, today, action);
    row = ensureRow(userId);
    let badges = JSON.parse(row.badges || "[]");
    const thresholds = [[100, "beginner"], [200, "hydration_hero"], [400, "zen_master"], [600, "goal_crusher"], [800, "mood_master"], [1000, "on_fire"], [2000, "wellness_champion"], [5000, "diamond_mind"]];
    for (const [threshold, badge] of thresholds)
        if (row.points >= threshold && !badges.includes(badge))
            badges.push(badge);
    db.prepare("UPDATE gamification SET badges=? WHERE user_id=?").run(JSON.stringify(badges), userId);
    row = ensureRow(userId);
    res.json({ pointsAdded: gained, unlockedBadges: [], gamification: serialize(row) });
});
export default router;
