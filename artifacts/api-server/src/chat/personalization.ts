/**
 * Personalization — adapts phrasing using stored profile + dialogue stats (no PII required).
 */
export interface PersonalizationProfile {
  communicationStyle: "direct" | "gentle" | "detailed" | "concise";
  shortTermGoals: string[];
  dominantTopics: string[];
  totalMessages: number;
}

export interface PersonalizationHints {
  greetingReuse: boolean;
  openerAdjustment: string | null;
  pacingNote: string | null;
}

export function derivePersonalization(p: PersonalizationProfile): PersonalizationHints {
  const greetingReuse = p.totalMessages > 4;
  let openerAdjustment: string | null = null;
  let pacingNote: string | null = null;

  if (p.communicationStyle === "direct") {
    openerAdjustment = "Grounded, concise framing.";
  } else if (p.communicationStyle === "gentle") {
    openerAdjustment = "Soft pacing and validation-first.";
  } else if (p.communicationStyle === "detailed") {
    openerAdjustment = "Structured steps with clear checkpoints.";
  } else {
    openerAdjustment = "Short sentences, minimal fluff.";
  }

  if (p.dominantTopics.length >= 2) {
    pacingNote = `You’ve touched on multiple themes (${p.dominantTopics.slice(0, 3).join(", ")}); we’ll stabilize one thread first.`;
  }

  return { greetingReuse, openerAdjustment, pacingNote };
}
