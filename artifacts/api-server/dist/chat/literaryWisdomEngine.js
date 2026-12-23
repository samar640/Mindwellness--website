const LITERARY_INSIGHTS = {
    meaning: [
        "True peace isn't the absence of chaos, but the presence of a 'why' that makes the chaos worth it.",
        "Small, repetitive acts of care are the architecture of a life well-lived."
    ],
    discipline: [
        "Every action you take is a vote for the type of person you wish to become.",
        "Focus is a sacred boundary; once breached, the quality of our presence begins to dissolve."
    ],
    ego: [
        "Comparison is the thief of the present; it forces us to live in a fictional version of someone else's life.",
        "The ego demands validation, but the soul only demands growth."
    ],
    stoic: [
        "We suffer more in the stories we tell ourselves than in the events that actually unfold.",
        "The obstacle is not blocking the path; the obstacle is the lesson the path requires."
    ],
    nostalgia: [
        "We cannot build a future while we are still trying to renovate a past that no longer exists.",
        "Some people spend years surrounded by noise while still feeling emotionally unseen."
    ]
};
export function getLiteraryReflection(domain) {
    let category = "meaning";
    if (["procrastination", "discipline_issues"].includes(domain))
        category = "discipline";
    if (["self_doubt", "humiliation"].includes(domain))
        category = "ego";
    if (["anger", "anxiety", "overthinking"].includes(domain))
        category = "stoic";
    if (["loneliness", "heartbreak"].includes(domain))
        category = "nostalgia";
    if (["burnout", "existential_distress"].includes(domain))
        category = "meaning";
    const choices = LITERARY_INSIGHTS[category] || LITERARY_INSIGHTS.meaning;
    return choices[Math.floor(Math.random() * choices.length)];
}
export function getPsychologicalObservation(domain) {
    // Original logic to provide deep interpretation
    if (domain === "anxiety")
        return "Your thoughts are trapped in a high-alert scan for a danger that hasn't arrived yet.";
    if (domain === "loneliness")
        return "There is a difference between physical isolation and the weight of being emotionally invisible.";
    if (domain === "burnout")
        return "When the mind is fragmented for too long, even the simplest effort feels like an emotional climb.";
    if (domain === "heartbreak")
        return "Your system is trying to process a rupture that feels more like a physical wound than a mood.";
    if (domain === "procrastination")
        return "You aren't avoiding the work; you are avoiding the feeling of potential inadequacy the work triggers.";
    if (domain === "anger")
        return "Anger is often the bodyguard for a part of you that feels profoundly disrespected.";
    return "Every emotional state is a messenger. We just need to decode what it's trying to protect.";
}
