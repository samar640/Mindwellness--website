/**
 * Context awareness — rolling dialogue signals from recent turns (session memory).
 */

export interface MinimalTurn {
  role: "user" | "assistant";
  content: string;
}

const STOP = new Set([
  "the",
  "and",
  "for",
  "you",
  "that",
  "this",
  "with",
  "have",
  "just",
  "your",
  "from",
  "what",
  "when",
  "about",
  "like",
  "feel",
  "really",
  "very",
  "much",
  "more",
  "some",
  "into",
  "them",
  "will",
  "would",
  "could",
  "should",
]);

function tokens(s: string): string[] {
  return s
    .toLowerCase()
    .split(/\W+/)
    .filter((w) => w.length > 3 && !STOP.has(w));
}

export function summarizeRecentDialogue(turns: MinimalTurn[], maxTurns = 8): string {
  const slice = turns.slice(-maxTurns);
  if (slice.length === 0) return "Opening exchange — no prior dialogue.";

  const freq = new Map<string, number>();
  for (const t of slice) {
    if (t.role !== "user") continue;
    for (const w of tokens(t.content)) {
      freq.set(w, (freq.get(w) || 0) + 1);
    }
  }

  const top = [...freq.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([w]) => w);

  const lastUser = [...slice].reverse().find((t) => t.role === "user");
  const preview = lastUser ? lastUser.content.slice(0, 120).replace(/\s+/g, " ").trim() : "";

  const themes = top.length ? ` Recurring words: ${top.join(", ")}.` : "";
  return `Recent thread (${slice.length} turns). Latest user focus: "${preview}".${themes}`;
}
