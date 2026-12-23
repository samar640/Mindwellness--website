/**
 * Sentiment detection — lexicon-based (runs offline). Not clinical assessment.
 */
import type { SentimentResult, SentimentLabel } from "./types.js";

const DISTRESS: string[] = [
  "hopeless",
  "worthless",
  "empty",
  "helpless",
  "broken",
  "exhausted",
  "numb",
  "panic",
  "terrified",
  "desperate",
  "alone",
  "suicide",
  "die",
  "hurt myself",
  "end it",
];

const NEGATIVE: string[] = [
  "sad",
  "anxious",
  "worried",
  "scared",
  "angry",
  "guilty",
  "ashamed",
  "stressed",
  "tired",
  "miserable",
  "awful",
  "terrible",
  "hate",
  "failure",
];

const POSITIVE: string[] = [
  "grateful",
  "hopeful",
  "okay",
  "better",
  "calm",
  "peace",
  "love",
  "happy",
  "thanks",
  "thank you",
];

function containsWord(haystack: string, word: string): boolean {
  const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`\\b${escaped}\\b`, "i").test(haystack);
}

export function detectSentiment(text: string): SentimentResult {
  const lower = text.toLowerCase();
  const markers: string[] = [];
  let distressLevel = 0;

  for (const w of DISTRESS) {
    if (lower.includes(w)) {
      markers.push(`distress:${w}`);
      distressLevel += 1;
    }
  }

  let neg = 0;
  for (const w of NEGATIVE) {
    if (containsWord(lower, w) || lower.includes(w)) {
      markers.push(`neg:${w}`);
      neg += 1;
    }
  }

  let pos = 0;
  for (const w of POSITIVE) {
    if (containsWord(lower, w)) {
      markers.push(`pos:${w}`);
      pos += 1;
    }
  }

  distressLevel = Math.min(3, Math.ceil(distressLevel / 2) + (neg > 2 ? 1 : 0));

  let label: SentimentLabel = "neutral";
  let score = 0;

  if (distressLevel >= 2 || markers.some((m) => m.startsWith("distress:"))) {
    label = "distressed";
    score = -0.85;
  } else if (neg > pos && neg >= 2) {
    label = "negative";
    score = -0.45;
  } else if (neg > pos) {
    label = "negative";
    score = -0.2;
  } else if (pos > neg) {
    label = "positive";
    score = 0.35;
  }

  return {
    label,
    score,
    distressLevel,
    markers: [...new Set(markers)].slice(0, 12),
  };
}
