import { db } from "../db/sqlite.js";
import { retrieveKnowledge } from "./ragKnowledge.js";
export const MOOD_QUOTES = [
    { mood: "happiness", quote: "Joy is the simplest form of gratitude.", author: "Karl Barth", explanation: "Notice and appreciate this good moment; gratitude helps joy stay memorable." },
    { mood: "happiness", quote: "Happiness depends upon ourselves.", author: "Aristotle", explanation: "A small choice—connection, movement, or kindness—can gently shape a happier day." },
    { mood: "happiness", quote: "Where there is love there is life.", author: "Mahatma Gandhi", explanation: "Love and meaningful connection are renewable sources of warmth and purpose." },
    { mood: "sadness", quote: "The wound is the place where the light enters you.", author: "Rumi", explanation: "Sadness is painful, but it can reveal what mattered deeply and what needs care." },
    { mood: "sadness", quote: "Tears come from the heart and not from the brain.", author: "Leonardo da Vinci", explanation: "You do not need to argue with tears; give the feeling enough safety to pass." },
    { mood: "sadness", quote: "Heavy hearts, like heavy clouds in the sky, are best relieved by the letting of a little water.", author: "Antoine Rivarol", explanation: "A release—tears, writing, or talking—can make emotional pressure easier to carry." },
    { mood: "depression", quote: "Even the darkest night will end and the sun will rise.", author: "Victor Hugo", explanation: "This feeling can be overwhelming, yet it is not permanent; one supported hour is enough to begin." },
    { mood: "depression", quote: "No feeling is final.", author: "Rainer Maria Rilke", explanation: "Depression narrows the view of the future, but your present feelings are not a final judgment." },
    { mood: "depression", quote: "Small progress is still progress.", author: "Lumi", explanation: "A glass of water, a shower, or a one-minute journal entry all count as meaningful movement." },
    { mood: "angry", quote: "For every minute you remain angry, you give up sixty seconds of peace.", author: "Ralph Waldo Emerson", explanation: "Your anger carries information, but it can be separated from an impulsive reaction." },
    { mood: "angry", quote: "Speak when you are angry and you will make the best speech you will ever regret.", author: "Ambrose Bierce", explanation: "Pause and let your body settle before choosing words that protect, rather than deepen, the situation." },
    { mood: "angry", quote: "Anyone can become angry—that is easy. But to be angry with the right person and to the right degree—that is hard.", author: "Aristotle", explanation: "Name the crossed boundary clearly, then respond with measured action instead of raw intensity." },
    { mood: "lonely", quote: "No one is useless in this world who lightens the burdens of another.", author: "Charles Dickens", explanation: "Connection can begin through a small act of reaching out or helping someone safe and kind." },
    { mood: "lonely", quote: "The eternal quest of the individual human being is to shatter his loneliness.", author: "Norman Cousins", explanation: "Loneliness may feel permanent, but repeated low-pressure contact can create real connection." },
    { mood: "lonely", quote: "Connection is why we are here.", author: "Brené Brown", explanation: "A brief message or honest check-in is a real step toward being seen and understood." },
    { mood: "addiction", quote: "One day at a time.", author: "Anonymous recovery proverb", explanation: "Recovery becomes more manageable when you focus on staying safe for the next hour, not forever." },
    { mood: "addiction", quote: "Rock bottom became the solid foundation on which I rebuilt my life.", author: "J. K. Rowling", explanation: "A difficult pattern does not erase your ability to choose support and begin again." },
    { mood: "addiction", quote: "Fall seven times, stand up eight.", author: "Japanese proverb", explanation: "A setback can provide information for a stronger plan; it does not erase the progress already made." },
];
const SUPERVISED_PATTERNS = {
    happiness: ["happy", "joy", "great", "excited", "grateful", "blessed", "wonderful", "proud", "cheerful"],
    sadness: ["sad", "crying", "hurt", "grief", "heartbroken", "down", "tears", "loss", "disappointed"],
    depression: ["depressed", "depression", "worthless", "empty", "numb", "no hope", "no purpose", "can't go on", "give up"],
    angry: ["anger", "angry", "mad", "furious", "rage", "pissed", "hate", "unfair", "frustrated", "annoyed"],
    lonely: ["lonely", "alone", "isolation", "isolated", "nobody", "no friends", "unseen", "disconnected", "left out"],
    addiction: ["addiction", "addicted", "urge", "craving", "relapse", "withdrawal", "can't stop", "drinking", "smoking", "substance"],
};
const CRISIS_WORDS = ["kill myself", "suicide", "want to die", "end my life", "hurt myself", "can't go on", "better off dead"];
export function hasCrisisLanguage(text) {
    const lower = text.toLowerCase();
    return CRISIS_WORDS.some((word) => lower.includes(word));
}
export function classifyMood(text) {
    const lower = text.toLowerCase();
    const scores = { happiness: 0, sadness: 0, depression: 0, angry: 0, lonely: 0, addiction: 0 };
    for (const mood of Object.keys(SUPERVISED_PATTERNS)) {
        for (const word of SUPERVISED_PATTERNS[mood])
            if (lower.includes(word))
                scores[mood] += 1;
    }
    if (/(always|never|pointless|nothing matters|don't want to live)/.test(lower))
        scores.depression += 3;
    if (/i (?:am|feel) (?:alone|lonely)/.test(lower))
        scores.lonely += 2;
    if (/(just one more|one more time|craving|urge)/.test(lower))
        scores.addiction += 2;
    return Object.entries(scores).sort((a, b) => b[1] - a[1])[0]?.[0] || "sadness";
}
export function getQuote(mood, seed) {
    const pool = MOOD_QUOTES.filter((item) => item.mood === mood);
    return pool[Math.abs(seed) % pool.length] ?? pool[0];
}
export function unsupervisedRecentTheme(sessionKey) {
    const stop = new Set(["about", "because", "really", "feel", "feeling", "that", "this", "with", "have", "just", "what", "when", "today"]);
    const rows = db.prepare("SELECT message FROM chat_messages WHERE session_key = ? AND role = 'user' ORDER BY created_at DESC LIMIT 12")
        .all(sessionKey);
    const counts = new Map();
    for (const row of rows) {
        for (const token of row.message.toLowerCase().split(/[^a-z]+/).filter((w) => w.length > 3 && !stop.has(w))) {
            counts.set(token, (counts.get(token) || 0) + 1);
        }
    }
    const recurring = [...counts.entries()].filter(([, count]) => count >= 2).sort((a, b) => b[1] - a[1])[0];
    return recurring?.[0] ?? null;
}
export function askGuidedQuestions(mood, message) {
    if (/\b(why|what happened|how happened)\b/i.test(message)) {
        return "Before we solve it, can you tell me: **what happened first**, and **which part hurt or affected you most**?";
    }
    if (mood === "addiction")
        return "When did the urge begin, what happened just before it, and what need were you trying to meet—calm, escape, reward, or relief?";
    if (mood === "angry")
        return "What happened immediately before the anger started, and which boundary or expectation do you feel was crossed?";
    if (mood === "lonely")
        return "Was this loneliness triggered by a specific moment or person, or has it been growing over time? What kind of connection would feel safe today?";
    if (mood === "happiness")
        return "What specifically created this happiness, and how can you remember or repeat it in a healthy way?";
    if (mood === "depression")
        return "How long has this heavy feeling been present, and was there a particular event or change that made it harder this time?";
    return "What happened that brought this sadness into focus, and how did it affect you in the hours that followed?";
}
function buildMealReply(message) {
    const lowerMessage = message.toLowerCase();
    const wantsNonVegetarian = /\bnon[\s-]?veg(?:etarian)?\b|\b(?:meat|chicken|fish|seafood|eggs?)\b/.test(lowerMessage);
    const wantsVegetarian = /\b(?:veg|vegetarian|veggie|plant[\s-]?based)\b/.test(lowerMessage);
    const asksAboutFood = /\b(?:food|meal|breakfast|lunch|dinner|eat|eating|diet|snack|recipe|recipes)\b/.test(lowerMessage);
    if (!asksAboutFood && !wantsVegetarian && !wantsNonVegetarian)
        return null;
    const vegetarianMeals = [
        "**Breakfast — choose one:**",
        "1. Oats (40 g) with 200 ml milk, one medium banana, and 1 tbsp peanut butter — per serving: about 450 kcal, 17 g protein, 67 g carbohydrates, 8 g fiber, and 15 g fat.",
        "2. Peas-and-peanut poha (about 1.5 cups, with peas and 1 tbsp peanuts) — about 350 kcal, 9 g protein, 57 g carbohydrates, 6 g fiber, and 10 g fat.",
        "3. Two idlis with 1 cup sambar and 1 tbsp coconut chutney — about 330 kcal, 11 g protein, 55 g carbohydrates, 8 g fiber, and 7 g fat.",
        "",
        "**Lunch — choose one:**",
        "1. Lentil dal, brown rice, and vegetables (about 1 cup of each) — about 500 kcal, 22 g protein, 84 g carbohydrates, 17 g fiber, and 8 g fat.",
        "2. Chickpea salad bowl (1 cup chickpeas, vegetables, lemon, and 1 tsp olive oil) — about 390 kcal, 18 g protein, 55 g carbohydrates, 13 g fiber, and 10 g fat.",
        "3. Tofu (150 g), vegetables (1 cup), and two small whole-wheat rotis — about 480 kcal, 26 g protein, 58 g carbohydrates, 11 g fiber, and 17 g fat.",
        "",
        "**Dinner — choose one:**",
        "1. Moong-dal khichdi (about 1.5 cups) with 1/2 cup plain yogurt — about 420 kcal, 18 g protein, 65 g carbohydrates, 10 g fiber, and 9 g fat.",
        "2. Tofu (150 g) and vegetables (1.5 cups), stir-fried with 1 tsp oil and served with 3/4 cup cooked brown rice — about 460 kcal, 25 g protein, 55 g carbohydrates, 9 g fiber, and 16 g fat.",
        "3. Lentil soup (about 1.5 cups) with one slice of whole-grain toast — about 390 kcal, 22 g protein, 62 g carbohydrates, 15 g fiber, and 6 g fat.",
    ];
    const nonVegetarianMeals = [
        "**Breakfast:** Egg bhurji with roti; an omelette with whole-grain toast; or boiled eggs with oats and fruit.",
        "**Lunch:** Chicken with rice and vegetables; fish curry with rice; or a chicken wrap with salad.",
        "**Dinner:** Chicken soup with toast; fish with vegetables and rice; or egg curry with roti.",
    ];
    const meals = wantsNonVegetarian ? nonVegetarianMeals : vegetarianMeals;
    const preferenceNote = wantsNonVegetarian
        ? "Here are three straightforward non-vegetarian ideas for each meal. Choose what sounds good and suits your appetite."
        : wantsVegetarian
            ? "Absolutely—here are three vegetarian choices for breakfast, lunch, and dinner. Nutrition is estimated per serving; ingredients and portions can change the numbers."
            : "Of course—here are three vegetarian choices for each meal, with estimated nutrition per serving. If you prefer non-vegetarian options, just tell me and I’ll switch.";
    return {
        text: [preferenceNote, "", ...meals, "", "These are general estimates, not a medical meal plan. Adjust portions to your appetite and dietary needs."].join("\n"),
        quickReplies: wantsNonVegetarian
            ? ["Quick non-veg ideas", "Vegetarian options"]
            : ["Make a vegetarian shopping list", "Non-veg options"],
    };
}
function buildHydrationReply(message) {
    const asksAboutWater = /\b(?:water|hydration|fluids?)\b/i.test(message)
        && /\b(?:how much|how many|average|daily|per day|intake|need|enough|should|recommended|recommendation|drink)\b/i.test(message);
    if (!asksAboutWater)
        return null;
    return {
        text: [
            "A useful population-level reference for healthy adults is about **2.7 L (11 cups) of total water a day for women** and **3.7 L (about 16 cups) for men**. These National Academies estimates include water from food and all drinks—not just plain water—so they are not a target everyone needs to meet with drinking water.",
            "",
            "Your needs can change with body size, activity, hot weather, pregnancy or breastfeeding, and illness. Thirst and usually pale-yellow urine can be practical rough checks; avoid forcing large amounts quickly. If you have a heart or kidney condition, take medicines affecting fluids, or have been given a fluid limit, follow your clinician's advice.",
            "",
            "**Source:** [National Academies Dietary Reference Intakes for Water](https://nap.nationalacademies.org/catalog/10925/dietary-reference-intakes-for-water-potassium-sodium-chloride-and-sulfate)",
        ].join("\n"),
        quickReplies: ["Tips for drinking enough water", "Healthy snack ideas"],
    };
}
function buildEmotionalCopingReply(message) {
    const topics = [
        {
            label: "When you feel isolated",
            matches: /\b(?:isolation|isolated|lonely|loneliness|alone)\b/i.test(message),
            steps: [
                "Lower the pressure: send one safe person a specific, simple message such as, “Could we talk for ten minutes this week?”",
                "Create repeat contact instead of waiting to feel social—try a weekly class, a walk with someone, or a familiar community space.",
                "If reaching out feels too big, spend time somewhere comfortably around people and choose one small interaction, like saying hello.",
            ],
        },
        {
            label: "When sadness feels heavy",
            matches: /\b(?:sad|sadness|down|low mood|grief)\b/i.test(message),
            steps: [
                "Name what you are feeling without judging it, then ask what might help in the next hour—not for the rest of your life.",
                "Support the basics gently: drink something, eat a little if you can, get daylight, or take a short walk or shower.",
                "Tell someone you trust whether you want listening, company, or practical help; choose one small task and let that be enough for now.",
            ],
        },
        {
            label: "When anger is rising",
            matches: /\b(?:anger|angry|furious|rage|irritated)\b/i.test(message),
            steps: [
                "Pause the conversation and step away if possible. Give yourself time to cool down before texting, driving, or making a major decision.",
                "Try a comfortable slow breath—inhale gently for about 4 seconds and exhale for about 6, for one or two minutes. Stop if it feels uncomfortable.",
                "When calmer, identify what happened and what you need. A clear opener can be: “When X happened, I felt Y; next time, I need Z.”",
            ],
        },
    ].filter((topic) => topic.matches);
    if (topics.length === 0)
        return null;
    return {
        text: [
            "That can be hard to carry. You do not have to fix everything at once; here are a few gentle, practical starting points:",
            "",
            ...topics.flatMap((topic) => [
                `**${topic.label}:**`,
                ...topic.steps.map((step) => `- ${step}`),
                "",
            ]),
            "If these feelings keep interfering with daily life, consider talking with a mental-health professional or someone you trust. If you feel at immediate risk of harming yourself or someone else, move to a safer place and contact local emergency or crisis support.",
        ].join("\n"),
        quickReplies: ["Give me one small step for today", "Help me reach out to someone"],
    };
}
function buildScheduleReply(message) {
    if (!/\b(?:daily routine|daily schedule|time[\s-]?table|schedule|plan my day|plan for my day|routine for today)\b/i.test(message)) {
        return null;
    }
    return {
        text: [
            "Of course. Here’s a flexible sample day you can adjust around work, school, and the hours that suit you:",
            "",
            "**7:00 AM** — Wake up, get ready, and have breakfast.",
            "**8:00 AM–12:00 PM** — Focus on your main work or study tasks, with short breaks.",
            "**12:00 PM** — Have lunch and take a proper pause.",
            "**1:00–4:00 PM** — Continue with lighter tasks, errands, or study review.",
            "**4:00–6:00 PM** — Make space for personal tasks and time with people you care about.",
            "**6:30 PM** — Have dinner and begin easing out of the day’s responsibilities.",
            "**8:30 PM** — Do something relaxing and prepare what you need for tomorrow.",
            "**10:00 PM** — Aim for a calm bedtime routine; shift the times to fit your life.",
            "",
            "If you share your usual wake-up time and work or school hours, I can make this more personal.",
        ].join("\n"),
        quickReplies: ["Make me a student timetable", "Make me a workday timetable"],
    };
}
function buildExerciseReply(message) {
    const asksForPhysicalExercise = /\b(?:exercise|exercises|exercise tips|exercise routine|exercise plan|workout|fitness|physical activity|gym|strength training|cardio|yoga routine)\b/i.test(message)
        && !/\b(?:physics|math(?:ematics)?|practice problems?)\b/i.test(message);
    const asksOnlyForBreathing = /\b(?:breathing|breath|grounding|mindfulness)\s+exercises?\b/i.test(message)
        && !/\b(?:workout|fitness|physical activity|gym|strength training|cardio|yoga routine)\b/i.test(message);
    if (!asksForPhysicalExercise || asksOnlyForBreathing)
        return null;
    return {
        text: [
            "Sure—if you’re generally able to exercise and have no medical restrictions, here’s a gentle beginner-friendly option. Keep the effort comfortable and take breaks whenever you need them.",
            "",
            "**Try 15–20 minutes:**",
            "1. Walk or march gently in place for 3–5 minutes.",
            "2. Do 1–2 easy rounds of 8 chair squats, 8 wall push-ups, and 10 standing calf raises.",
            "3. Finish with a few minutes of relaxed walking and comfortable stretches.",
            "",
            "Stop if you feel pain, dizziness, or unusual shortness of breath. If you have an injury, health condition, or are unsure what is safe for you, check with a qualified health professional first.",
        ].join("\n"),
        quickReplies: ["Make this workout easier", "Suggest a no-equipment workout"],
    };
}
function buildKnowledgeReply(message, sessionKey) {
    const isFollowUp = /\b(?:tell me more|explain (?:it|that)|more about it|give me (?:an )?example|real-world example)\b/i.test(message);
    const previousMessages = isFollowUp
        ? db.prepare(`
        SELECT message FROM chat_messages
        WHERE session_key = ? AND role = 'user'
        ORDER BY created_at DESC LIMIT 5
      `).all(sessionKey)
        : [];
    const context = previousMessages.slice(1).map((item) => item.message).join(" ");
    const knowledge = retrieveKnowledge(`${context} ${message}`, 3);
    if (knowledge.length === 0)
        return null;
    const citedSources = [...new Map(knowledge
            .filter((item) => item.sourceUrl)
            .map((item) => [item.sourceLabel, `[${item.sourceLabel}](${item.sourceUrl})`])).values()];
    const citations = citedSources.length > 0
        ? `\n\n**Sources:**\n${citedSources.map((source) => `- ${source}`).join("\n")}`
        : "";
    const ideas = knowledge
        .map((item) => `**${item.title}:** ${item.excerpt}`)
        .join("\n\n");
    return {
        text: `Here are a few ideas connected to your question:\n\n${ideas}${citations}`,
        quickReplies: ["Can you explain that more simply?", "Give me a real-world example"],
    };
}
export function buildLumiReply(options) {
    const { message, mood, sessionKey, conversationCount } = options;
    const quote = getQuote(mood, conversationCount + message.length);
    const mealReply = buildMealReply(message);
    if (mealReply) {
        return {
            ...mealReply,
            mood,
            quote,
            suggestions: [],
        };
    }
    const hydrationReply = buildHydrationReply(message);
    if (hydrationReply) {
        return { ...hydrationReply, mood, quote, suggestions: [] };
    }
    const emotionalCopingReply = buildEmotionalCopingReply(message);
    if (emotionalCopingReply) {
        return { ...emotionalCopingReply, mood, quote, suggestions: [] };
    }
    const scheduleReply = buildScheduleReply(message);
    if (scheduleReply) {
        return { ...scheduleReply, mood, quote, suggestions: [] };
    }
    const exerciseReply = buildExerciseReply(message);
    if (exerciseReply) {
        return { ...exerciseReply, mood, quote, suggestions: [] };
    }
    const knowledgeReply = buildKnowledgeReply(message, sessionKey);
    if (knowledgeReply) {
        return { ...knowledgeReply, mood, quote, suggestions: [] };
    }
    const recurring = unsupervisedRecentTheme(sessionKey);
    const themeLine = recurring ? `I also notice **${recurring}** keeps appearing in what you've shared. It may be the thread worth understanding gently.` : "I'm with you; we can examine this without trying to solve your whole life at once.";
    const question = askGuidedQuestions(mood, message);
    const moodResponses = {
        happiness: "That is a beautiful light to notice. Let's protect this moment instead of rushing past it.",
        sadness: "I'm sorry you're carrying this sadness. It makes sense that a difficult experience could leave you feeling tender.",
        depression: "What you're describing sounds deeply heavy. It is not weakness, and it is not a permanent identity.",
        angry: "Anger can be a signal that an important need or boundary was not respected. We can cool the fire while still honoring the message.",
        lonely: "Feeling alone and feeling emotionally unseen can hurt very deeply. You do not have to disappear quietly just because you are struggling.",
        addiction: "An urge does not have to become an action. We can separate you from the next five minutes of pressure and find one safer choice.",
    };
    const actionByMood = {
        happiness: "Write one sentence about why this moment matters, then share it with someone you trust.",
        sadness: "Wash your face, drink some water, and write two lines in a notebook: 'What hurts?' and 'What do I need?'",
        depression: "Do one 5-minute task: open the curtains, eat or drink something small, and write the next honest action on paper.",
        angry: "Move to a quieter place, breathe out for 6 seconds and in for 4 seconds for 10 rounds, then describe the boundary in one sentence.",
        lonely: "Send one low-pressure message: 'I'm having a rough day—could we talk for a few minutes?'",
        addiction: "Delay the urge for 10 minutes, move away from the trigger, contact one safe person, and use the notebook prompt 'What am I trying to feel or escape?'",
    };
    const text = [
        moodResponses[mood],
        "",
        themeLine,
        "",
        `**Let's understand it clearly:** ${question}`,
        "",
        `**A situation step:** ${actionByMood[mood]}`,
        "",
        "**Remember:** this situation can improve. Small, safe action today can change the next hour, even if it cannot change every circumstance.",
        "",
        `**For you:** *“${quote.quote}”* — ${quote.author}`,
        quote.explanation,
    ].join("\n");
    const quickReplies = mood === "depression" || mood === "addiction"
        ? ["It feels overwhelming", "I will try one small step", "Tell me the next step"]
        : mood === "angry"
            ? ["Help me calm down", "I want to explain what happened", "What boundary should I set?"]
            : ["Tell me more", "Help me journal", "Suggest a grounding exercise"];
    const suggestions = [
        { label: "Start a breathing exercise", href: "#breathe", icon: "Wind" },
        { label: "Open my journal", href: "#journey", icon: "BookOpen" },
    ];
    return { text, mood, quote, quickReplies, suggestions };
}
