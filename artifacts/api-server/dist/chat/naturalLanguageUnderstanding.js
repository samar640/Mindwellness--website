const INTENT_RULES = [
    {
        id: "physical_unwell",
        weight: 2,
        patterns: [
            /\bnot feeling well\b/i,
            /\bdon'?t feel well\b/i,
            /\bi'?m (?:really )?(?:sick|ill|unwell)\b/i,
            /\bfeel(?:ing)? (?:awful|terrible|weak|faint)\b/i,
            /\b(body aches|nausea|headache|can'?t eat)\b/i,
            /\bi feel rundown\b/i,
        ],
    },
    {
        id: "worthlessness",
        weight: 3,
        patterns: [
            /\bnot worthy\b/i,
            /\bunworthy\b/i,
            /\bi'?m worthless\b/i,
            /\bno value\b/i,
            /\bbetter off without me\b/i,
            /\bdon'?t deserve (?:to live|happiness|love)\b/i,
        ],
    },
    {
        id: "suicidal_ideation",
        weight: 4,
        patterns: [
            /\bdon'?t want to live\b/i,
            /\bwant to die\b/i,
            /\bend (?:my )?life\b/i,
            /\bkill myself\b/i,
            /\bhurt myself\b/i,
            /\bnot worthy to live\b/i,
            /\bsuicid/i,
        ],
    },
    {
        id: "hopelessness",
        weight: 2,
        patterns: [
            /\bno hope\b/i,
            /\bwhat'?s the point\b/i,
            /\bgive(?:ing)? up\b/i,
            /\bcan'?t go on\b/i,
            /\bnever get better\b/i,
            /\ball is lost\b/i,
        ],
    },
    {
        id: "emotional_overwhelm",
        weight: 1,
        patterns: [
            /\boverwhelmed\b/i,
            /\bcan'?t cope\b/i,
            /\bbreaking down\b/i,
            /\btoo much\b/i,
            /\bi'?m drowning\b/i,
        ],
    },
    {
        id: "seeking_validation",
        weight: 1,
        patterns: [/\bam i normal\b/i, /\bis something wrong with me\b/i, /\bwhy do i feel\b/i],
    },
];
export function analyzeNLU(raw) {
    const normalizedText = raw.trim();
    const intents = [];
    const intentScores = {};
    const entities = {};
    for (const rule of INTENT_RULES) {
        let hit = 0;
        for (const re of rule.patterns) {
            if (re.test(normalizedText))
                hit += 1;
        }
        if (hit > 0) {
            const score = hit * rule.weight;
            intents.push(rule.id);
            intentScores[rule.id] = score;
        }
    }
    if (/\b(today|right now|this morning)\b/i.test(normalizedText))
        entities.timeframe = "today";
    else if (/\b(months|years|always|never ends)\b/i.test(normalizedText))
        entities.timeframe = "ongoing";
    else if (/\b(after|since|when they)\b/i.test(normalizedText))
        entities.timeframe = "recent_event";
    if (/\b(alone|nobody|no one)\b/i.test(normalizedText))
        entities.socialContext = "alone";
    else if (/\b(partner|relationship|family|friend)\b/i.test(normalizedText))
        entities.socialContext = "relationship";
    else if (/\b(job|boss|work|career)\b/i.test(normalizedText))
        entities.socialContext = "work";
    else if (/\b(sick|pain|doctor|health|body)\b/i.test(normalizedText))
        entities.socialContext = "health";
    if (intentScores.suicidal_ideation || intentScores.worthlessness >= 6)
        entities.severityHint = "high";
    else if (intentScores.hopelessness || intentScores.emotional_overwhelm)
        entities.severityHint = "moderate";
    else
        entities.severityHint = "low";
    intents.sort((a, b) => (intentScores[b] || 0) - (intentScores[a] || 0));
    return { intents, intentScores, entities, normalizedText };
}
