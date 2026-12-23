export function voiceFor(style, sentiment) {
    const warmth = sentiment === "distressed"
        ? "We’ll move slowly and prioritize safety and grounding."
        : sentiment === "negative"
            ? "We’ll stay compassionate and practical."
            : "We’ll stay clear and steady.";
    const base = {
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
