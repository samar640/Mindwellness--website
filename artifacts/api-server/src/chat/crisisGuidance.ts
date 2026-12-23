/**
 * Non-clinical crisis-oriented guidance when severe distress is perceived.
 * Always encourage professional / emergency help — Lumi is not a therapist or emergency service.
 */
import type { PerceivedState } from "./types.js";

export function buildCrisisPrefix(state: PerceivedState): string | undefined {
  if (!state.safetyAttention) return undefined;

  return [
    "**Your safety matters.** If you might act on thoughts of harming yourself, please contact **local emergency services** right away.",
    "In the United States you can call or text **988** (Suicide & Crisis Lifeline). If you’re elsewhere, contact your **local crisis line** or go to the nearest **emergency department**.",
    "You deserve real-time human support — this chat can listen, but **cannot replace professional care**.",
    "",
  ].join("\n");
}
