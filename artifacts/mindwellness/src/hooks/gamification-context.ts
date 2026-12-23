import { createContext } from "react";
import type { GamificationAction, GamificationState } from "@/lib/gamification";

export type PointBurst = { id: number; value: number };

export type GamificationContextValue = {
  state: GamificationState;
  loading: boolean;
  pointBursts: PointBurst[];
  justUnlockedBadges: string[];
  refresh: () => Promise<void>;
  award: (action: GamificationAction, meta?: Record<string, unknown>) => Promise<void>;
  clearCelebrations: () => void;
};

export const GamificationContext = createContext<GamificationContextValue | null>(null);
