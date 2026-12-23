import { Domain } from "./chatbotData.js";
import { THERAPEUTIC_DATA } from "./therapeuticResponseData.js";
import { getLiteraryReflection, getPsychologicalObservation } from "./literaryWisdomEngine.js";
import { getClosingQuote } from "./quoteEngine.js";

export interface ResponseParts {
  intro: string;
  observation: string;
  reflection: string;
  intervention: string;
  closing: string;
  quote: string;
}

export function buildAdaptiveResponse(domain: Domain, userName: string, patternDetected: boolean): string {
  const data = THERAPEUTIC_DATA[domain] || THERAPEUTIC_DATA.general_support;
  
  const observation = getPsychologicalObservation(domain);
  const reflection = getLiteraryReflection(domain);
  const intervention = data.interventions[Math.floor(Math.random() * data.interventions.length)];
  const quote = getClosingQuote(domain);
  
  const patternLine = patternDetected 
    ? "I've noticed this theme appearing in our recent talks. It's okay that it feels persistent; healing is often a spiral, not a straight line." 
    : "";

  // DYNAMIC STRUCTURING
  // We vary the "flow" based on domain pacing
  
  if (data.pacing === "slow") {
    // Pacing: Spacious, poetic, less bullet points
    return [
      `Hello ${userName}.`,
      "",
      observation,
      "",
      reflection,
      "",
      patternLine,
      `Perhaps for the next hour, you could ${intervention.toLowerCase()}`,
      "",
      quote
    ].filter(Boolean).join("\n");
  }

  if (data.pacing === "direct") {
    // Pacing: Fast, grounding, actionable
    return [
      `**Perspective:** ${observation}`,
      "",
      `**Micro-Action:** ${intervention}`,
      `*${reflection}*`,
      "",
      patternLine,
      "",
      `---`,
      quote
    ].filter(Boolean).join("\n");
  }

  // DEFAULT STRUCTURE (Analytical/Rhythmic)
  return [
    `*${observation}*`,
    "",
    reflection,
    "",
    `**A grounding path forward:**`,
    `• ${intervention}`,
    "",
    patternLine,
    "",
    `---`,
    quote
  ].filter(Boolean).join("\n");
}
