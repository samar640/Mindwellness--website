export function derivePersonalization(p) {
    const greetingReuse = p.totalMessages > 4;
    let openerAdjustment = null;
    let pacingNote = null;
    if (p.communicationStyle === "direct") {
        openerAdjustment = "Grounded, concise framing.";
    }
    else if (p.communicationStyle === "gentle") {
        openerAdjustment = "Soft pacing and validation-first.";
    }
    else if (p.communicationStyle === "detailed") {
        openerAdjustment = "Structured steps with clear checkpoints.";
    }
    else {
        openerAdjustment = "Short sentences, minimal fluff.";
    }
    if (p.dominantTopics.length >= 2) {
        pacingNote = `You’ve touched on multiple themes (${p.dominantTopics.slice(0, 3).join(", ")}); we’ll stabilize one thread first.`;
    }
    return { greetingReuse, openerAdjustment, pacingNote };
}
