/**
 * Maps NLU intents → domain scoring boosts for the existing domain classifier.
 */
import type { NLUResult, PerceivedState } from "./types.js";

export function boostsFromNLU(nlu: NLUResult, perceived: PerceivedState): Record<string, number> {
  const b: Record<string, number> = {};

  if (nlu.intents.includes("physical_unwell")) {
    b.physical_wellbeing = (b.physical_wellbeing || 0) + 5;
    b.burnout = (b.burnout || 0) + 1;
  }
  if (nlu.intents.includes("hopelessness")) {
    b.hopelessness_state = (b.hopelessness_state || 0) + 5;
    b.sadness = (b.sadness || 0) + 2;
  }
  if (nlu.intents.includes("worthlessness")) {
    b.existential_distress = (b.existential_distress || 0) + 4;
    b.self_doubt = (b.self_doubt || 0) + 2;
  }
  if (nlu.intents.includes("suicidal_ideation")) {
    b.existential_distress = 100;
  }
  if (nlu.intents.includes("emotional_overwhelm")) {
    b.anxiety = (b.anxiety || 0) + 2;
    b.overthinking = (b.overthinking || 0) + 1;
  }

  if (perceived.safetyAttention) {
    b.existential_distress = Math.max(b.existential_distress || 0, 50);
  }

  return b;
}
