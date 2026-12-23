export type GamificationAction =
  | "daily_login"
  | "mood_check_complete"
  | "breathing_exercise_complete"
  | "todays_plan_complete"
  | "water_intake_logged"
  | "todo_task_complete"
  | "daily_challenge_progress"
  | "sniper_game_complete";

export type Challenge = {
  key: string;
  label: string;
  progress: number;
  target: number;
  done: boolean;
};

export type GamificationState = {
  points: number;
  currentStreak: number;
  longestStreak: number;
  badges: string[];
  counters: {
    breathingSessions: number;
    moodChecks: number;
    todosCompleted: number;
    waterLogDays: number;
  };
  level: {
    level: number;
    name: string;
    min: number;
    max: number;
    progressPct: number;
    currentInLevel: number;
    totalInLevel: number;
  };
  challenges: Challenge[];
  leaderboard: Array<{
    rank: number;
    user: string;
    points: number;
    streak: number;
    badges: string[];
    weeklyPoints: number;
  }>;
};

const API_BASE = import.meta.env.VITE_API_URL
  ? `${import.meta.env.VITE_API_URL.replace(/\/$/, "")}/api`
  : "/api";

const STORAGE_KEY = "mw_gamification_backup";

const fallbackState: GamificationState = {
  points: 0,
  currentStreak: 0,
  longestStreak: 0,
  badges: [],
  counters: { breathingSessions: 0, moodChecks: 0, todosCompleted: 0, waterLogDays: 0 },
  level: { level: 1, name: "Seedling", min: 0, max: 100, progressPct: 0, currentInLevel: 0, totalInLevel: 101 },
  challenges: [],
  leaderboard: [],
};

function saveBackup(state: GamificationState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {}
}

export function loadGamificationBackup(): GamificationState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallbackState;
    return { ...fallbackState, ...JSON.parse(raw) };
  } catch {
    return fallbackState;
  }
}

export async function fetchGamification(): Promise<GamificationState | null> {
  try {
    const res = await fetch(`${API_BASE}/gamification/me`, { credentials: "include" });
    if (!res.ok) return null;
    const data = await res.json();
    const state = (data?.gamification || fallbackState) as GamificationState;
    saveBackup(state);
    return state;
  } catch {
    return null;
  }
}

export async function applyGamificationAction(
  action: GamificationAction,
  meta?: Record<string, unknown>
): Promise<{ pointsAdded: number; unlockedBadges: string[]; state: GamificationState | null }> {
  try {
    const res = await fetch(`${API_BASE}/gamification/action`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, meta }),
    });
    if (!res.ok) {
      return { pointsAdded: 0, unlockedBadges: [], state: null };
    }
    const data = await res.json();
    const state = (data?.gamification || null) as GamificationState | null;
    if (state) saveBackup(state);
    return {
      pointsAdded: Number(data?.pointsAdded || 0),
      unlockedBadges: Array.isArray(data?.unlockedBadges) ? data.unlockedBadges : [],
      state,
    };
  } catch {
    return { pointsAdded: 0, unlockedBadges: [], state: null };
  }
}
