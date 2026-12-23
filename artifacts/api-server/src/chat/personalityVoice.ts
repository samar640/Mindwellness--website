/**
 * Custom personality — Lumi voice modifiers by communication style + sentiment (deterministic).
 */
import type { SentimentLabel } from "./types.js";

export type CommunicationStyle = "direct" | "gentle" | "detailed" | "concise";

export interface VoiceProfile {
  traitLine: string;
  reflectionLead: string;
  strategyLead: string;
  clarityLead: string;
}

export function voiceFor(style: CommunicationStyle, sentiment: SentimentLabel): VoiceProfile {
  const warmth =
    sentiment === "distressed"
      ? "We’ll move slowly and prioritize safety and grounding."
      : sentiment === "negative"
        ? "We’ll stay compassionate and practical."
        : "We’ll stay clear and steady.";

  const base: Record<CommunicationStyle, Omit<VoiceProfile, "traitLine">> = {
    direct: {
      reflectionLead: "What’s true:",
      strategyLead: "Next moves:",
      clarityLead: "Frame:",
    },
    gentle: {
      reflectionLead: "What I’m hearing:",
      strategyLead: "Gentle steps:",
      clarityLead: "A wider view:",
    },
    detailed: {
      reflectionLead: "Reflection (specific):",
      strategyLead: "Plan (stepwise):",
      clarityLead: "Perspective:",
    },
    concise: {
      reflectionLead: "Core:",
      strategyLead: "Do:",
      clarityLead: "Note:",
    },
  };

  const b = base[style];
  return {
    traitLine: `Lumi • ${style} tone • ${warmth}`,
    ...b,
  };
}
