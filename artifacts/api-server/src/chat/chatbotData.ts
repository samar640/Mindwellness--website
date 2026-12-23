export type Domain =
  | "sadness" | "loneliness" | "heartbreak" | "anxiety" | "overthinking"
  | "self_doubt" | "financial_stress" | "career_confusion" | "new_job_stress"
  | "business_confusion" | "sleep_issues" | "discipline_issues" | "burnout"
  | "general_support" | "anger" | "procrastination" | "humiliation"
  | "frustration" | "happiness" | "physical_wellbeing" | "existential_distress"
  | "hopelessness_state";

export const DOMAIN_PATTERNS: Record<Domain, string[]> = {
  sadness: ["sad", "empty", "depressed", "low", "grief"],
  loneliness: ["lonely", "alone", "isolated", "nobody"],
  heartbreak: ["heartbreak", "breakup", "left me", "betrayed"],
  anxiety: ["anxious", "panic", "fear", "worried", "uneasy"],
  overthinking: ["overthinking", "can't stop thinking", "loop", "racing thoughts"],
  self_doubt: ["not enough", "not confident", "imposter", "doubt myself"],
  financial_stress: ["money", "debt", "rent", "broke", "budget", "expenses"],
  career_confusion: ["career", "job direction", "confused about work"],
  new_job_stress: ["new job", "manager", "first week", "probation"],
  business_confusion: ["business", "startup", "service", "clients", "entrepreneur"],
  sleep_issues: ["can't sleep", "insomnia", "sleep", "waking up tired"],
  discipline_issues: ["inconsistent", "discipline", "motivation"],
  procrastination: ["procrastinate", "putting it off", "lazy", "avoiding", "stalling"],
  anger: ["angry", "mad", "furious", "rage", "pissed", "hatred"],
  humiliation: ["humiliated", "embarrassed", "shame", "shamed", "belittled"],
  frustration: ["frustrated", "annoyed", "irritated", "fed up", "bothered"],
  happiness: ["happy", "great", "wonderful", "excited", "joy", "blessed"],
  burnout: ["burnout", "drained", "exhausted", "tired of trying"],
  general_support: [],
  physical_wellbeing: ["not feeling well", "unwell", "feel sick", "body aches", "fatigue"],
  existential_distress: ["not worthy to live", "want to die", "end my life", "better off dead"],
  hopelessness_state: ["no hope", "hopeless", "what's the point", "no point", "can't go on"],
};

export const ROOT_CAUSE_PATTERNS: Record<string, string[]> = {
  fear_of_failure: ["fear of failure", "what if i fail", "afraid to fail"],
  lack_of_clarity: ["unclear", "confused", "don't know", "stuck", "no direction"],
  low_self_trust: ["doubt myself", "not confident", "can't trust myself"],
  resource_pressure: ["no money", "budget", "rent", "debt", "expenses"],
  social_disconnection: ["alone", "lonely", "isolated", "nobody"],
  family_pressure: ["parents", "family pressure", "expectations"],
  perfectionism: ["perfect", "not ready", "not good enough yet"],
  workload_overload: ["too much work", "overloaded", "too many tasks"],
  sleep_deprivation: ["can't sleep", "insomnia", "waking up tired"],
};

export const DOMAIN_QUOTES: Record<Domain, { quote: string; author: string }[]> = {
  sadness: [{ quote: "The wound is the place where light enters you.", author: "Rumi" }],
  loneliness: [{ quote: "The opposite of love is not hate, it's indifference.", author: "Elie Wiesel" }],
  heartbreak: [{ quote: "Out of suffering have emerged the strongest souls.", author: "Khalil Gibran" }],
  anxiety: [{ quote: "We suffer more in imagination than in reality.", author: "Seneca" }],
  overthinking: [{ quote: "A man who suffers before it is necessary suffers more than needed.", author: "Seneca" }],
  self_doubt: [{ quote: "The privilege of a lifetime is to become who you truly are.", author: "Carl Jung" }],
  financial_stress: [{ quote: "Luck is what happens when preparation meets opportunity.", author: "Seneca" }],
  career_confusion: [{ quote: "Do not confuse motion and progress.", author: "Alfred A. Montapert" }],
  new_job_stress: [{ quote: "Courage is grace under pressure.", author: "Ernest Hemingway" }],
  business_confusion: [{ quote: "Done is better than perfect.", author: "Sheryl Sandberg" }],
  sleep_issues: [{ quote: "Rest and self-care are not luxuries.", author: "Audre Lorde" }],
  discipline_issues: [{ quote: "Excellence is a habit.", author: "Aristotle" }],
  procrastination: [{ quote: "The way to get started is to quit talking and begin doing.", author: "Walt Disney" }],
  anger: [{ quote: "For every minute you are angry you lose sixty seconds of happiness.", author: "Ralph Waldo Emerson" }],
  humiliation: [{ quote: "No one can make you feel inferior without your consent.", author: "Eleanor Roosevelt" }],
  frustration: [{ quote: "Expectation is the root of all heartache.", author: "William Shakespeare" }],
  happiness: [{ quote: "Happiness is not something ready made. It comes from your own actions.", author: "Dalai Lama" }],
  burnout: [{ quote: "You can’t pour from an empty cup.", author: "Norm Kelly" }],
  general_support: [{ quote: "A journey of a thousand miles begins with a single step.", author: "Lao Tzu" }],
  physical_wellbeing: [{ quote: "Take care of your body; it’s the only place you have to live.", author: "Jim Rohn" }],
  existential_distress: [{ quote: "You are not your worst thoughts.", author: "Lumi" }],
  hopelessness_state: [{ quote: "When everything feels stuck, shrink the horizon.", author: "Mindfulness proverb" }],
};

export const DOMAIN_OPENERS: Record<Domain, string[]> = {
  sadness: ["This sounds like emotional heaviness, not laziness.", "You are carrying real sadness right now."],
  loneliness: ["This feels like disconnection more than just being alone.", "You sound unseen, and that hurts."],
  heartbreak: ["This is heartbreak pain, not just a bad mood.", "Your system is grieving a bond, not failing."],
  anxiety: ["Your nervous system sounds overloaded right now.", "This reads like anxiety pressure, not weakness."],
  overthinking: ["Your mind is looping because this matters deeply.", "You are trapped in analysis mode right now."],
  self_doubt: ["Your confidence is under attack, not your actual ability.", "This sounds like self-doubt talking louder than evidence."],
  financial_stress: ["This is financial pressure, and it is practical, not imaginary.", "Money stress is distorting your sense of safety."],
  career_confusion: ["This is direction fog, not failure.", "You need clarity through action, not more guessing."],
  new_job_stress: ["This is early-stage job stress, very common and manageable.", "You are adapting under pressure, not falling behind."],
  business_confusion: ["This is business uncertainty, not incompetence.", "You need market feedback, not more internal pressure."],
  sleep_issues: ["This sounds like a sleep-regulation issue, not just discipline.", "Your rest system is dysregulated right now."],
  discipline_issues: ["This is a consistency design problem, not a character flaw.", "Your system needs smaller wins, not harsher self-talk."],
  procrastination: ["This isn't laziness; it's emotional avoidance of a task.", "You are stuck in the 'waiting' loop, but we can break it."],
  anger: ["Your anger is a valid signal that a boundary was crossed.", "I hear the fire in your words—let's use it constructively."],
  humiliation: ["This sense of shame is heavy, but it doesn't define your worth.", "You feel exposed right now, and that is a deeply painful state."],
  frustration: ["Things aren't moving as they should, and that friction is exhausting.", "You are hitting a wall, but walls can be dismantled."],
  happiness: ["It is wonderful to catch you in a moment of light!", "Let's honor this warmth you're feeling right now."],
  burnout: ["This is burnout signal, and your body is asking for recovery.", "You are depleted, and that must be respected."],
  general_support: ["Let's slow this down and make it workable.", "I hear you, and we can make this practical."],
  physical_wellbeing: ["Your body is signaling distress — this isn’t weakness.", "Physical unease and mood often ride together."],
  existential_distress: ["These thoughts sound unbearably heavy — they deserve real human support."],
  hopelessness_state: ["Hopelessness narrows what we can see — we’ll widen the view one notch."],
};

export const DOMAIN_CLOSINGS: Record<Domain, string[]> = {
  sadness: ["Be gentle tonight; your job is stability, not perfection.", "Today, reducing pain by 10% is enough."],
  loneliness: ["One meaningful reach-out is better than silent waiting.", "Connection grows through small repeated contact."],
  heartbreak: ["Protect your healing like a boundary, not a mood.", "Closure grows from distance plus structure."],
  anxiety: ["Calm first, decisions second.", "Ground your body before solving your life."],
  overthinking: ["Action will clear more fog than thinking.", "Choose movement over mental replay."],
  self_doubt: ["Build proof, don’t wait for confidence.", "Confidence follows evidence, not the other way around."],
  financial_stress: ["Stability first, ambition second.", "Predictable cash flow reduces emotional chaos."],
  career_confusion: ["Direction comes from experiments, not overplanning.", "Pick one path for 2 weeks and test it."],
  new_job_stress: ["Visibility and consistency beat perfection.", "Ask, align, execute, repeat."],
  business_confusion: ["Sell one simple thing before scaling complexity.", "Real customer feedback is your compass."],
  sleep_issues: ["Protect tonight’s wind-down like a meeting.", "Sleep rhythm is built by repetition."],
  discipline_issues: ["Make it smaller until it becomes automatic.", "Consistency beats intensity every time."],
  procrastination: ["Do the smallest version of the task now.", "Momentum is the only cure for stalling."],
  anger: ["Cool the system before you speak the fire.", "Energy is neutral; choose where you aim it."],
  humiliation: ["You are more than a single moment of embarrassment.", "Compassion is the antidote to shame."],
  frustration: ["Simplify the goal until the friction disappears.", "Take a breath; the world will wait for your reset."],
  happiness: ["Save this feeling as a reference point for harder days.", "Gratitude multiplies the joy you've found."],
  burnout: ["Recovery is the work right now.", "Protect energy before adding effort."],
  general_support: ["One small honest step is enough for now.", "Start simple and stay consistent."],
  physical_wellbeing: ["Hydrate, eat gently if you can, and consider medical triage if symptoms are acute."],
  existential_distress: ["Reach a trusted person or crisis line today — you shouldn’t hold this alone."],
  hopelessness_state: ["Pick one tiny reversible action for the next hour — momentum beats certainty."],
};

export const ADVICE_BANK: Record<Domain, string[]> = {
  sadness: [
    "Name the feeling and the unmet need in one line each.",
    "Pick one soft stabilizer: sunlight, warm shower, or 10-minute walk.",
  ],
  loneliness: [
    "Send one low-pressure message to someone safe.",
    "Join one recurring group where contact is predictable.",
  ],
  heartbreak: [
    "Use a strict 7-day no-contact rule to protect healing.",
    "Return to body regulation before meaning-making.",
  ],
  anxiety: [
    "Write facts vs fears in two columns and act only on facts.",
    "Do one 4-6 breathing cycle for 3 minutes before decisions.",
  ],
  overthinking: [
    "Set a 10-minute decision timer and choose the smallest reversible step.",
    "Move your body for 8 minutes before revisiting the thought loop.",
  ],
  self_doubt: [
    "Create an evidence log: 3 wins + 1 next courageous action.",
    "Replace 'Can I?' with 'What proof can I create this week?'",
  ],
  financial_stress: [
    "Create a 14-day cash survival plan: essentials, one cut, one income action.",
    "Audit recurring expenses and remove one low-value payment today.",
  ],
  career_confusion: [
    "Pick one role target, one skill gap, one weekly evidence action.",
    "Run 3 informational interviews with people in your target path.",
  ],
  new_job_stress: [
    "Clarify expectations with your manager in writing.",
    "Ask for one feedback point early and apply it quickly.",
  ],
  business_confusion: [
    "Start with one service offer deliverable in 7 days.",
    "Validate demand with 3 real customer conversations this week.",
  ],
  sleep_issues: [
    "Fix wake time first; bedtime follows naturally.",
    "No caffeine after lunch for 7 days.",
  ],
  discipline_issues: [
    "Define one non-negotiable 20-minute focus block daily.",
    "Track completion, not motivation.",
  ],
  procrastination: [
    "Use the 5-second rule: count 5-4-3-2-1 and move physically to the task.",
    "Write down the very first physical step.",
  ],
  anger: [
    "Step away and walk for 10 minutes to process the adrenaline.",
    "Try the 4-7-8 breathing technique to signal safety.",
  ],
  humiliation: [
    "Call a trusted person who knows your true character.",
    "Practice a 5-minute self-compassion meditation.",
  ],
  frustration: [
    "Drink a glass of water and change your physical environment.",
    "Take a 15-minute complete disconnect from the problem.",
  ],
  happiness: [
    "Journal three reasons why this moment felt so good.",
    "Reach out and share this positive energy.",
  ],
  burnout: [
    "Cut one nonessential commitment this week.",
    "Protect one recovery block daily with no negotiation.",
  ],
  general_support: [
    "Choose one hard thing and one kind thing to do today.",
    "Check sleep, food, movement before major conclusions.",
  ],
  physical_wellbeing: [
    "Do a 60-second body scan; notice pain vs tension.",
    "Stabilize basics like hydration before emotionally interpreting the day.",
  ],
  existential_distress: [
    "If you might act on harmful urges, contact emergency services immediately.",
    "Text someone safe: ‘I’m not okay — can you stay on the line?’",
  ],
  hopelessness_state: [
    "Write one sentence: ‘If today were 10% easier, what would be different?’",
    "Schedule one obligation you can cancel without guilt.",
  ],
};

export const QUICK_REPLIES_BY_DOMAIN: Record<Domain, string[]> = {
  sadness: ["Help me process this sadness", "Give me a 24-hour reset"],
  loneliness: ["How do I reconnect?", "Give me one social action"],
  heartbreak: ["Help me heal after breakup", "I want closure"],
  anxiety: ["Help me calm anxiety now", "Give me a grounding routine"],
  overthinking: ["Break my thought loop", "Help me decide quickly"],
  self_doubt: ["Build confidence practically", "Challenge my inner critic"],
  financial_stress: ["Make a 14-day money plan", "Reduce expenses"],
  career_confusion: ["Pick a career direction", "Plan next 30 days"],
  new_job_stress: ["Help with new job anxiety", "How to handle my manager?"],
  business_confusion: ["Suggest low-risk business model", "Get first client"],
  sleep_issues: ["Give sleep reset plan", "Night routine for overthinking"],
  discipline_issues: ["Build strict routine", "Beat procrastination"],
  procrastination: ["Help me start right now", "Why am I avoiding this?"],
  anger: ["Help me cool down", "Process my anger"],
  humiliation: ["How to handle shame?", "Help me recover my confidence"],
  frustration: ["Give me a frustration reset", "Help me simplify this"],
  happiness: ["How to stay this happy?", "Share my gratitude"],
  burnout: ["Recover from burnout", "Create recovery week plan"],
  general_support: ["Ask what matters most", "Give a clear next step"],
  physical_wellbeing: ["I’m not feeling well physically", "Body feels weak"],
  existential_distress: ["I don’t feel worthy to live", "Dark thoughts"],
  hopelessness_state: ["Everything feels pointless", "I want to give up"],
};