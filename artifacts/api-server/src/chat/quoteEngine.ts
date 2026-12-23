import { Domain } from "./chatbotData.js";

const MATURE_QUOTES: Record<string, { q: string; a: string }[]> = {
  calm: [
    { q: "He who has a why to live can bear almost any how.", a: "Viktor Frankl" },
    { q: "The soul becomes dyed with the color of its thoughts.", a: "Marcus Aurelius" }
  ],
  reflective: [
    { q: "The wound is the place where the Light enters you.", a: "Rumi" },
    { q: "Life can only be understood backwards; but it must be lived forwards.", a: "Søren Kierkegaard" }
  ],
  firm: [
    { q: "Excellence is not an act, but a habit.", a: "Aristotle" },
    { q: "You have power over your mind - not outside events.", a: "Marcus Aurelius" }
  ],
  gentle: [
    { q: "Be patient toward all that is unsolved in your heart.", a: "Rainer Maria Rilke" },
    { q: "Everything that slows us down and forces patience... is a help.", a: "Hermann Hesse" }
  ]
};

export function getClosingQuote(domain: Domain): string {
  let type = "reflective";
  
  if (["anger", "anxiety", "discipline_issues"].includes(domain)) type = "firm";
  if (["heartbreak", "loneliness", "sadness"].includes(domain)) type = "gentle";
  if (["burnout", "existential_distress"].includes(domain)) type = "calm";
  
  const pool = MATURE_QUOTES[type] || MATURE_QUOTES.reflective;
  const pick = pool[Math.floor(Math.random() * pool.length)];
  
  return `*"${pick.q}"* — ${pick.a}`;
}
