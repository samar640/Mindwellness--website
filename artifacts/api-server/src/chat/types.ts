/**
 * Shared types for Lumi layered architecture (NLU → sentiment → perception → RAG → personality → reply).
 */

export type SentimentLabel = "positive" | "neutral" | "negative" | "distressed";

export interface SentimentResult {
  label: SentimentLabel;
  /** Rough polarity −1…1 */
  score: number;
  /** 0 = calm, 3 = acute distress signals in text */
  distressLevel: number;
  markers: string[];
}

export interface NLUResult {
  intents: string[];
  intentScores: Record<string, number>;
  entities: {
    severityHint?: "low" | "moderate" | "high";
    timeframe?: "today" | "ongoing" | "recent_event";
    socialContext?: "alone" | "relationship" | "work" | "health";
  };
  normalizedText: string;
}

export interface RetrievedKnowledge {
  id: string;
  title: string;
  excerpt: string;
  sourceLabel: string;
  sourceUrl?: string;
  score: number;
}

export interface PerceivedState {
  urgency: "low" | "medium" | "high";
  /** True when self-harm / suicide ideation phrases detected — triggers crisis guidance */
  safetyAttention: boolean;
  primaryNeed: string;
  /** Short fused narrative for logs / insight line */
  narrativeSummary: string;
}
