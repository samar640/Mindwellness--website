import { useCallback, useContext, useEffect, useMemo, useState } from "react";
import { applyGamificationAction, fetchGamification, loadGamificationBackup, type GamificationAction, type GamificationState } from "@/lib/gamification";
import { toast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { GamificationContext, type PointBurst } from "@/hooks/gamification-context";

export function GamificationProvider({ children }: { children: React.ReactNode }) {
  const { user, isLoading: authLoading } = useAuth();
  const [state, setState] = useState<GamificationState>(() => loadGamificationBackup());
  const [loading, setLoading] = useState(true);
  const [pointBursts, setPointBursts] = useState<PointBurst[]>([]);
  const [justUnlockedBadges, setJustUnlockedBadges] = useState<string[]>([]);

  const refresh = useCallback(async () => {
    if (authLoading) return;
    if (!user) {
      setLoading(false);
      return;
    }

    const next = await fetchGamification();
    if (next) setState(next);
    setLoading(false);
  }, [authLoading, user]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const award = useCallback(async (action: GamificationAction, meta?: Record<string, unknown>) => {
    if (authLoading || !user) return;

    const prevLevel = state.level.level;
    const result = await applyGamificationAction(action, meta);
    if (!result.state) return;

    setState(result.state);
    if (result.pointsAdded > 0) {
      const id = Date.now();
      setPointBursts((cur) => [...cur, { id, value: result.pointsAdded }]);
      window.setTimeout(() => {
        setPointBursts((cur) => cur.filter((x) => x.id !== id));
      }, 1400);
      toast({
        title: "Points earned",
        description: `+${result.pointsAdded} points added to your journey.`,
      });
    }
    if (result.unlockedBadges.length > 0) {
      setJustUnlockedBadges(result.unlockedBadges);
      toast({
        title: "Badge unlocked",
        description: result.unlockedBadges.join(", "),
      });
    }
    if (result.state.currentStreak === 7 || result.state.currentStreak === 30) {
      toast({
        title: "Streak milestone",
        description: `You're on a ${result.state.currentStreak}-day streak 🔥`,
      });
    }
    if (result.state.level.level > prevLevel) {
      toast({
        title: "Level up celebration",
        description: `You're now Level ${result.state.level.level} (${result.state.level.name})`,
      });
    }
    const justCompleted = result.state.challenges.filter((c) => c.done).length;
    if (justCompleted > 0 && action === "daily_challenge_progress") {
      toast({
        title: "Daily challenge completed",
        description: "Great job! You completed a daily challenge.",
      });
    }
  }, [authLoading, state.level.level, user]);

  const clearCelebrations = useCallback(() => {
    setJustUnlockedBadges([]);
  }, []);

  const value = useMemo(
    () => ({ state, loading, pointBursts, justUnlockedBadges, refresh, award, clearCelebrations }),
    [state, loading, pointBursts, justUnlockedBadges, refresh, award, clearCelebrations]
  );

  return <GamificationContext.Provider value={value}>{children}</GamificationContext.Provider>;
}

export function useGamification() {
  const context = useContext(GamificationContext);
  if (!context) throw new Error("useGamification must be used within GamificationProvider");
  return context;
}
