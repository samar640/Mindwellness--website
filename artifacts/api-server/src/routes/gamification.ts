import { Router, type Request, type Response } from "express";
import { z } from "zod";
import Gamification from "../models/Gamification.js";
import User from "../models/User.js";

const router = Router();

// ─── POINTS TABLE ─────────────────────────────────────────────────────────────
const ACTION_POINTS: Record<string, number> = {
  daily_login:                  10,
  mood_check_complete:          20,
  breathing_exercise_complete:  15,
  todays_plan_complete:         25,
  water_intake_logged:          30,
  todo_task_complete:           20,
  streak_7_bonus:               50,
  journey_30_bonus:            100,
  daily_challenge_complete:     40,
};

// ─── BADGES ───────────────────────────────────────────────────────────────────
const BADGES = [
  { key: "beginner",           label: "🌱 Beginner"          },
  { key: "hydration_hero",     label: "💧 Hydration Hero"    },
  { key: "zen_master",         label: "🧘 Zen Master"        },
  { key: "goal_crusher",       label: "🎯 Goal Crusher"      },
  { key: "mood_master",        label: "🌟 Mood Master"       },
  { key: "on_fire",            label: "🔥 On Fire"           },
  { key: "wellness_champion",  label: "👑 Wellness Champion" },
  { key: "diamond_mind",       label: "💎 Diamond Mind"      },
] as const;

// ─── VALIDATION ───────────────────────────────────────────────────────────────
const ActionBody = z.object({
  action: z.string().min(2),
  amount: z.number().int().min(1).max(500).optional(),
  meta:   z.record(z.any()).optional(),
});

// ─── HELPERS ──────────────────────────────────────────────────────────────────
const toDateKey = (d = new Date()) => d.toISOString().slice(0, 10);

function resolveLevel(points: number) {
  if (points <=   100) return { level: 1, name: "Seedling",        min: 0,    max: 100   };
  if (points <=   300) return { level: 2, name: "Sprout",          min: 101,  max: 300   };
  if (points <=   700) return { level: 3, name: "Sapling",         min: 301,  max: 700   };
  if (points <=  1500) return { level: 4, name: "Tree",            min: 701,  max: 1500  };
  if (points <=  3000) return { level: 5, name: "Oak",             min: 1501, max: 3000  };
  return               { level: 6, name: "Ancient Forest",         min: 3001, max: 10000 };
}

function buildChallenges(state: Record<string, any> = {}) {
  return [
    { key: "mood_3",     label: "Log your mood 3 times today",    progress: Number(state.moodLogs       ?? 0), target: 3 },
    { key: "breathe_5",  label: "Complete 5 breathing cycles",     progress: Number(state.breathingCycles ?? 0), target: 5 },
    { key: "water_8",    label: "Drink 8 glasses of water",        progress: Number(state.waterGlasses   ?? 0), target: 8 },
    { key: "todos_all",  label: "Complete all todos",              progress: state.allTodosDone ? 1 : 0,        target: 1 },
  ].map((c) => ({ ...c, done: c.progress >= c.target }));
}

// FIX: safe Map → plain-object access (works whether Mongoose stores it as Map or Object)
function getDailyActions(doc: any, dateKey: string): string[] {
  const da = doc.dailyActions;
  if (!da) return [];
  if (typeof da.get === "function") return da.get(dateKey) ?? [];   // Mongoose Map
  return (da as Record<string, string[]>)[dateKey] ?? [];            // plain Object
}

function setDailyActions(doc: any, dateKey: string, actions: string[]) {
  if (typeof doc.dailyActions?.set === "function") {
    doc.dailyActions.set(dateKey, actions);
  } else {
    if (!doc.dailyActions) doc.dailyActions = {};
    doc.dailyActions[dateKey] = actions;
  }
}

async function getOrCreateGamification(userId: string) {
  let doc = await Gamification.findOne({ userId });
  if (!doc) {
    doc = new Gamification({
      userId,
      points:         0,
      currentStreak:  0,
      longestStreak:  0,
      badges:         ["beginner"],
      counters:       { breathingSessions: 0, moodChecks: 0, todosCompleted: 0, waterLogDays: 0 },
      dailyActions:   {},
      pointsHistory:  [],
      challengeState: {},
      lastActiveDate: "",
    });
    await doc.save();
  }
  return doc;
}

function serialize(doc: any, leaderboard: any[] = []) {
  const level     = resolveLevel(doc.points ?? 0);
  const range     = level.max - level.min;
  const progress  = (doc.points ?? 0) - level.min;
  const progressPct = Math.max(0, Math.min(100, Math.round((progress / range) * 100)));

  return {
    points:        doc.points        ?? 0,
    currentStreak: doc.currentStreak ?? 0,
    longestStreak: doc.longestStreak ?? 0,
    badges:        doc.badges        ?? [],
    level:         { ...level, progressPct },
    challenges:    buildChallenges(doc.challengeState ?? {}),
    leaderboard,
  };
}

// ─── GET /me ──────────────────────────────────────────────────────────────────
router.get("/me", async (req: Request, res: Response) => {
  // FIX: optional chaining - won't crash if session is undefined
  const userId = req.session?.userId;
  if (!userId) return res.status(401).json({ error: "Not authenticated." });

  try {
    const doc   = await getOrCreateGamification(userId);
    const today = toDateKey();

    // Reset daily challenge state if it's a new day
    const cs = doc.challengeState as Record<string, any> ?? {};
    if (cs.date !== today) {
      doc.challengeState = {
        date:             today,
        moodLogs:         0,
        breathingCycles:  0,
        waterGlasses:     0,
        allTodosDone:     false,
        completed:        [],
      };
    }

    // Leaderboard: only top 5, only the fields we need
    const top   = await Gamification.find({}).sort({ points: -1 }).limit(5).lean();
    const uids  = top.map((t) => t.userId);
    const users = await User.find({ _id: { $in: uids } }).select("email").lean();

    const leaderboard = top.map((entry, i) => ({
      rank:     i + 1,
      username: users.find((u) => String(u._id) === String(entry.userId))
                  ?.email.split("@")[0] ?? "User",
      points:   entry.points,
    }));

    await doc.save();
    res.json({ gamification: serialize(doc, leaderboard) });
  } catch (err) {
    console.error("Gamification /me error:", err);
    res.status(500).json({ error: "Server error fetching rewards." });
  }
});

// ─── POST /action ─────────────────────────────────────────────────────────────
router.post("/action", async (req: Request, res: Response) => {
  // FIX: optional chaining - won't crash if session is undefined
  const userId = req.session?.userId;
  if (!userId) return res.status(401).json({ error: "Not authenticated." });

  const parsed = ActionBody.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Invalid action." });

  try {
    const { action, amount } = parsed.data;
    const doc        = await getOrCreateGamification(userId);
    const today      = toDateKey();
    const pointsGained = amount ?? ACTION_POINTS[action] ?? 0;

    // ── Streak logic ────────────────────────────────────────────────────────
    const lastActive = doc.lastActiveDate as string | undefined;
    if (lastActive && lastActive !== today) {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      if (lastActive === toDateKey(yesterday)) {
        doc.currentStreak = (doc.currentStreak ?? 0) + 1;
      } else {
        doc.currentStreak = 1;
      }
      doc.longestStreak = Math.max(doc.longestStreak ?? 0, doc.currentStreak);
    }
    doc.lastActiveDate = today;

    // ── Prevent double-claiming the same action in one day ──────────────────
    const actionsToday = getDailyActions(doc, today);
    if (actionsToday.includes(action) && action !== "todo_task_complete") {
      return res.json({ alreadyAwarded: true, gamification: serialize(doc) });
    }

    doc.points = (doc.points ?? 0) + pointsGained;
    actionsToday.push(action);
    setDailyActions(doc, today, actionsToday);

    // ── Badge unlocking ─────────────────────────────────────────────────────
    const badges: string[] = Array.isArray(doc.badges) ? doc.badges : [];
    if (doc.points >= 100  && !badges.includes("beginner"))          badges.push("beginner");
    if (doc.points >= 200  && !badges.includes("hydration_hero"))    badges.push("hydration_hero");
    if (doc.points >= 400  && !badges.includes("zen_master"))        badges.push("zen_master");
    if (doc.points >= 600  && !badges.includes("goal_crusher"))      badges.push("goal_crusher");
    if (doc.points >= 800  && !badges.includes("mood_master"))       badges.push("mood_master");
    if (doc.points >= 1000 && !badges.includes("on_fire"))           badges.push("on_fire");
    if (doc.points >= 2000 && !badges.includes("wellness_champion")) badges.push("wellness_champion");
    if (doc.points >= 5000 && !badges.includes("diamond_mind"))      badges.push("diamond_mind");
    doc.badges = badges;

    await (doc.constructor as any).findOneAndUpdate({_id: doc._id}, {$set: doc});
  } catch (err) {
    console.error("Gamification /action error:", err);
    res.status(500).json({ error: "Action failed." });
  }
});

export default router;