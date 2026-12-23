/**
 * Composes user-facing reply text + compact architecture summary for the UI.
 */
import type { NLUResult, PerceivedState, RetrievedKnowledge, SentimentResult } from "./types.js";
import type { PersonalizationHints } from "./personalization.js";
import type { VoiceProfile } from "./personalityVoice.js";

export function buildLayerSummary(input: {
  nlu: NLUResult;
  sentiment: SentimentResult;
  perceived: PerceivedState;
  ragHits: RetrievedKnowledge[];
  contextSummary: string;
}): string {
  const ragIds = input.ragHits.map((r) => r.id).join(", ") || "none";
  return [
    `NLU: ${input.nlu.intents.slice(0, 5).join(", ") || "—"}`,
    `Sentiment: ${input.sentiment.label} · distress ${input.sentiment.distressLevel}/3`,
    `Perception: urgency ${input.perceived.urgency} · safety ${input.perceived.safetyAttention ? "yes" : "no"}`,
    `RAG chunks: ${ragIds}`,
    `Context: ${input.contextSummary.slice(0, 140)}${input.contextSummary.length > 140 ? "…" : ""}`,
  ].join(" · ");
}

export function buildUserFacingMessage(input: {
  crisisPrefix?: string;
  voice: VoiceProfile;
  personalization: PersonalizationHints;
  baseReply: string;
  ragHits: RetrievedKnowledge[];
}): string {
  const head: string[] = [];
  if (input.crisisPrefix) head.push(input.crisisPrefix.trim());
  head.push(`*${input.voice.traitLine}*`);
  if (input.personalization.pacingNote) head.push(input.personalization.pacingNote);
  else if (input.personalization.openerAdjustment) head.push(input.personalization.openerAdjustment);

  const rag = input.ragHits[0];
  const ragBlock =
    rag != null
      ? `\n\n---\n**Related insight:** ${rag.excerpt.slice(0, 320)}${rag.excerpt.length > 320 ? "…" : ""}\n*(${rag.sourceLabel} · on-device knowledge)*`
      : "";

  return `${head.join("\n")}\n\n${input.baseReply.trim()}${ragBlock}`;
}
