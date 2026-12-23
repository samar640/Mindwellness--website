/**
 * Lightweight RAG — lexical overlap scoring over curated corpus (no vector DB; localhost-safe).
 */
import { KNOWLEDGE_CORPUS } from "./knowledgeCorpus.js";
const STOP = new Set([
    "the",
    "and",
    "for",
    "you",
    "that",
    "this",
    "with",
    "have",
    "your",
    "from",
    "what",
    "when",
    "about",
    "feel",
    "really",
    "very",
    "much",
    "into",
    "them",
    "will",
    "would",
    "could",
    "should",
    "dont",
    "cant",
    "im",
    "please",
    "tell",
    "explain",
    "share",
    "something",
    "fascinating",
    "interesting",
    "fact",
    "concept",
    "ideas",
    "idea",
    "information",
    "give",
    "does",
    "mean",
    "like",
]);
const DOMAINS = new Set(["physics", "psychology", "astronomy"]);
function tokens(text) {
    return text
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, " ")
        .split(/[\s-]+/)
        .filter((w) => w.length > 2 && !STOP.has(w));
}
export function retrieveKnowledge(query, topK = 3) {
    const qt = new Set(tokens(query));
    if (qt.size === 0)
        return [];
    const specificTerms = [...qt].filter((term) => !DOMAINS.has(term));
    const matchingTerms = specificTerms.length > 0 ? specificTerms : [...qt];
    const scored = KNOWLEDGE_CORPUS.map((chunk) => {
        const titleTokens = new Set(tokens(chunk.title));
        const tagTokens = new Set(tokens(chunk.tags.join(" ")));
        const textTokens = new Set(tokens(chunk.text));
        let score = 0;
        for (const term of matchingTerms) {
            if (titleTokens.has(term))
                score += 4;
            if (tagTokens.has(term))
                score += 3;
            if (textTokens.has(term))
                score += 1;
        }
        if (specificTerms.length === 0 && [...qt].some((term) => tagTokens.has(term)))
            score += 1;
        return {
            id: chunk.id,
            title: chunk.title,
            excerpt: chunk.text.length > 480 ? `${chunk.text.slice(0, 477)}…` : chunk.text,
            sourceLabel: chunk.sourceLabel,
            sourceUrl: chunk.sourceUrl,
            score,
        };
    })
        .filter((s) => s.score > 0 && (specificTerms.length > 0 || s.score > 1))
        .sort((a, b) => b.score - a.score)
        .slice(0, topK);
    return scored;
}
