export function perceive(input) {
    const { nlu, sentiment } = input;
    let urgency = "low";
    let safetyAttention = false;
    if (nlu.intents.includes("suicidal_ideation") || nlu.intentScores.suicidal_ideation) {
        safetyAttention = true;
        urgency = "high";
    }
    else if (nlu.intents.includes("worthlessness") && (sentiment.distressLevel >= 2 || sentiment.label === "distressed")) {
        safetyAttention = true;
        urgency = "high";
    }
    else if (sentiment.distressLevel >= 2 || nlu.entities.severityHint === "high") {
        urgency = "high";
    }
    else if (sentiment.label === "negative" || nlu.entities.severityHint === "moderate") {
        urgency = "medium";
    }
    const topIntent = nlu.intents[0];
    const intentLabel = topIntent?.replace(/_/g, " ") ?? "general support";
    const ragTitles = input.ragTop.map((r) => r.title).join("; ") || "general grounding";
    const primaryNeed = safetyAttention
        ? "immediate safety support + human crisis resources"
        : topIntent === "physical_unwell"
            ? "body stabilization + gentle pacing"
            : `${intentLabel} — practical grounding and clarity`;
    const narrativeSummary = [
        `NLU focus: ${nlu.intents.slice(0, 3).join(", ") || "none"}.`,
        `Sentiment: ${sentiment.label} (distress ${sentiment.distressLevel}/3).`,
        `Knowledge anchors: ${ragTitles}.`,
    ].join(" ");
    return {
        urgency,
        safetyAttention,
        primaryNeed,
        narrativeSummary,
    };
}
