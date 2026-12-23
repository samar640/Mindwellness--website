import { useState, useEffect, useRef, useCallback } from "react";
import { motion } from "framer-motion";
import {
  Heart, Wind, Quote as QuoteIcon, Apple, FileText,
  Check, Flame, Sun
} from "lucide-react";
import { PageShell } from "@/components/layout/PageShell";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { upsertAlert } from "@/lib/alerts";

// ─── CONSTANTS ────────────────────────────────────────────────────────────────

const QUOTES = [
  { text: "You don't have to be positive all the time. It's perfectly okay to feel sad, angry, annoyed, frustrated, scared, or anxious.", author: "Lori Deschene" },
  { text: "There is hope, even when your brain tells you there isn't.", author: "John Green" },
  { text: "Mental health is not a destination, but a process. It's about how you drive, not where you're going.", author: "Noam Shpancer" },
  { text: "You are not your illness. You have an individual story to tell.", author: "Julian Seifter" },
  { text: "Happiness can be found even in the darkest of times, if one only remembers to turn on the light.", author: "Albus Dumbledore" },
  { text: "Self-care is not self-indulgence, it is self-preservation.", author: "Audre Lorde" },
  { text: "The greatest glory in living lies not in never falling, but in rising every time we fall.", author: "Nelson Mandela" },
  { text: "Take care of your body. It's the only place you have to live.", author: "Jim Rohn" },
  { text: "In the middle of difficulty lies opportunity.", author: "Albert Einstein" },
  { text: "You yourself, as much as anybody in the entire universe, deserve your love and affection.", author: "Buddha" },
];

const MEALS = [
  { name: "Oatmeal with Berries", benefit: "Boosts serotonin and stabilises mood." },
  { name: "Salmon & Greens",      benefit: "Omega-3s reduce anxiety and depression." },
  { name: "Greek Yogurt & Nuts",  benefit: "Probiotics support gut-brain connection." },
  { name: "Dark Chocolate",       benefit: "Releases endorphins, reduces stress." },
  { name: "Avocado Toast",        benefit: "Healthy fats support brain function." },
  { name: "Banana Smoothie",      benefit: "Tryptophan converts to mood-lifting serotonin." },
  { name: "Spinach Salad",        benefit: "Magnesium calms the nervous system." },
];

const EXERCISES = [
  { name: "5-Minute Walk",        benefit: "Clears the mind and lifts energy instantly." },
  { name: "10 Deep Stretches",    benefit: "Releases physical tension held in the body." },
  { name: "Jumping Jacks × 30",  benefit: "Quick cardio burst releases endorphins." },
  { name: "Yoga Sun Salutation",  benefit: "Combines movement and breath for calm focus." },
  { name: "Dance to One Song",    benefit: "Joy through movement — no rules required." },
  { name: "Wall Sit × 60s",       benefit: "Builds mental resilience through discomfort." },
];

// ─── TYPES ────────────────────────────────────────────────────────────────────

type DayState = {
  date:      string;
  mood?:     number;
  breathe?:  boolean;
  inspire?:  boolean;
  nourish?:  boolean;
  reflect?:  string;
};

// ─── HELPERS ─────────────────────────────────────────────────────────────────

const todayKey   = () => new Date().toISOString().slice(0, 10);
const STORAGE_KEY = "mw_journey_log";

const todayQuote = () => QUOTES[new Date().getDate() % QUOTES.length];
const todayMeal  = () => MEALS[new Date().getDate() % MEALS.length];
const todayMove  = () => EXERCISES[new Date().getDate() % EXERCISES.length];

// ─── COMPONENT ────────────────────────────────────────────────────────────────

export default function JourneyPage() {
  const [all,           setAll]           = useState<DayState[]>([]);
  const [today,         setToday]         = useState<DayState>({ date: todayKey() });
  const [reflectText,   setReflectText]   = useState("");
  const [breatheRunning,setBreatheRunning]= useState(false);
  const [breatheLeft,   setBreatheLeft]   = useState(60);
  const [phase,         setPhase]         = useState<"In" | "Hold" | "Out">("In");

  // FIX: ref always holds the latest 'today' so timer callbacks never read stale state
  const todayRef = useRef<DayState>(today);
  const allRef   = useRef<DayState[]>([]);

  useEffect(() => { todayRef.current = today; }, [today]);
  useEffect(() => { allRef.current   = all;   }, [all]);

  // Load from localStorage on mount
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const log: DayState[] = raw ? JSON.parse(raw) : [];
      setAll(log);
      const t = log.find((d) => d.date === todayKey()) ?? { date: todayKey() };
      setToday(t);
      if (t.reflect) setReflectText(t.reflect);
    } catch {
      console.error("Journey storage corrupted, resetting.");
      setAll([]);
    }
  }, []);

  // FIX: useCallback so persist is stable and never causes stale-closure bugs
  const persist = useCallback(async (next: DayState) => {
    setToday(next);
    const updated = [...allRef.current.filter((d) => d.date !== next.date), next];
    setAll(updated);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));

    // Silent fail — page never crashes even if backend is down
    try {
      await upsertAlert({
        entryKey:  `journey-update-${next.date}`,
        source:    "journey",
        title:     "Journey Step Updated",
        detail:    `Progress updated for ${next.date}`,
        route:     "/journey",
        entryDate: next.date,
        payload:   next,
      });
    } catch {
      console.warn("Backend sync failed, progress saved locally.");
    }
  }, []);

  // Breathing timer — FIX: uses todayRef.current, never stale
  useEffect(() => {
    if (!breatheRunning) return;

    if (breatheLeft <= 0) {
      setBreatheRunning(false);
      persist({ ...todayRef.current, breathe: true }); // ← FIX: ref not state
      return;
    }

    const id = setInterval(() => setBreatheLeft((s) => s - 1), 1000);
    const phases: ("In" | "Hold" | "Out")[] = ["In", "Hold", "Out", "Hold"];
    setPhase(phases[Math.floor(((60 - breatheLeft) % 16) / 4)]);
    return () => clearInterval(id);
  }, [breatheRunning, breatheLeft, persist]);

  const stepsDone = [
    today.mood,
    today.breathe,
    today.inspire,
    today.nourish,
    today.reflect,
  ].filter(Boolean).length;

  const quote = todayQuote();
  const meal  = todayMeal();
  const move  = todayMove();

  return (
    <PageShell
      title="Today's Journey"
      subtitle="Five tiny check-ins that add up to a cleaner mind."
      icon={Sun}
    >
      <div className="max-w-3xl mx-auto px-4 space-y-6 pb-20">

        {/* ── Progress Bar ───────────────────────────────────────────────── */}
        <Card className="border-0 shadow-xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white p-6">
          <div className="flex justify-between items-center">
            <div>
              <p className="text-xs uppercase tracking-widest opacity-80 mb-1">Your Progress</p>
              <p className="text-xl font-medium">{stepsDone} of 5 Steps Complete</p>
            </div>
            <div className="flex items-center gap-2 px-3 py-1 bg-white/20 rounded-full">
              <Flame className="w-4 h-4 text-amber-300" />
              <span className="text-sm font-bold">Journey Mode</span>
            </div>
          </div>
          <div className="mt-4 flex gap-1">
            {[1, 2, 3, 4, 5].map((i) => (
              <div
                key={i}
                className={`h-1.5 flex-1 rounded-full transition-all duration-500 ${
                  i <= stepsDone ? "bg-white" : "bg-white/20"
                }`}
              />
            ))}
          </div>
        </Card>

        {/* ── Step 1: Mood ───────────────────────────────────────────────── */}
        <Card className="p-6 border-0 shadow-lg bg-white">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center">
              <Heart className="w-4 h-4 text-blue-600" />
            </div>
            <h3 className="text-lg font-bold">How are you feeling?</h3>
            {today.mood && <Check className="w-4 h-4 text-emerald-500 ml-auto" />}
          </div>
          <div className="flex justify-between gap-2">
            {[1, 2, 3, 4, 5].map((score) => (
              <button
                key={score}
                onClick={() => persist({ ...todayRef.current, mood: score })}
                className={`flex-1 py-4 rounded-xl border-2 transition-all ${
                  today.mood === score
                    ? "border-blue-500 bg-blue-50 scale-105 shadow-sm"
                    : "border-slate-100 hover:border-blue-200"
                }`}
              >
                <span className="text-2xl block mb-1">
                  {["😢", "😕", "😐", "🙂", "😄"][score - 1]}
                </span>
                <span className="text-[10px] font-bold uppercase text-slate-500">
                  {["Awful", "Low", "Okay", "Good", "Great"][score - 1]}
                </span>
              </button>
            ))}
          </div>
        </Card>

        {/* ── Step 2: Breathe ────────────────────────────────────────────── */}
        <Card className="p-6 border-0 shadow-lg bg-white">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-8 h-8 rounded-lg bg-sky-100 flex items-center justify-center">
              <Wind className="w-4 h-4 text-sky-600" />
            </div>
            <h3 className="text-lg font-bold">One Minute Breath</h3>
            {today.breathe && <Check className="w-4 h-4 text-emerald-500 ml-auto" />}
          </div>

          {today.breathe ? (
            <div className="bg-emerald-50 text-emerald-700 p-4 rounded-xl flex items-center gap-3">
              <Check className="w-5 h-5" />
              <p className="font-medium">Breathwork complete. Well done.</p>
            </div>
          ) : breatheRunning ? (
            <div className="text-center py-4">
              <motion.div
                animate={{ scale: phase === "In" ? 1.25 : 1 }}
                transition={{ duration: 1, ease: "easeInOut" }}
                className="w-28 h-28 rounded-full bg-sky-500 mx-auto flex items-center justify-center text-white text-lg font-bold shadow-lg"
              >
                {phase}
              </motion.div>
              <p className="mt-4 text-slate-500 font-mono text-sm">{breatheLeft}s remaining</p>
            </div>
          ) : (
            <Button
              onClick={() => { setBreatheLeft(60); setBreatheRunning(true); }}
              className="w-full bg-sky-600 hover:bg-sky-700"
            >
              Start 60s Breathing
            </Button>
          )}
        </Card>

        {/* ── Step 3: Inspire ────────────────────────────────────────────── */}
        <Card className="p-6 border-0 shadow-lg bg-white">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-8 h-8 rounded-lg bg-violet-100 flex items-center justify-center">
              <QuoteIcon className="w-4 h-4 text-violet-600" />
            </div>
            <h3 className="text-lg font-bold">Today's Inspiration</h3>
            {today.inspire && <Check className="w-4 h-4 text-emerald-500 ml-auto" />}
          </div>

          <div className="bg-violet-50 rounded-xl p-5 mb-4">
            <p className="text-slate-700 text-base italic leading-relaxed">
              "{quote.text}"
            </p>
            <p className="text-violet-600 font-semibold mt-3 text-sm">— {quote.author}</p>
          </div>

          {today.inspire ? (
            <div className="bg-emerald-50 text-emerald-700 p-3 rounded-xl flex items-center gap-3">
              <Check className="w-5 h-5" />
              <p className="font-medium">Inspiration received.</p>
            </div>
          ) : (
            <Button
              onClick={() => persist({ ...todayRef.current, inspire: true })}
              className="w-full bg-violet-600 hover:bg-violet-700"
            >
              Mark as Read
            </Button>
          )}
        </Card>

        {/* ── Step 4: Nourish ────────────────────────────────────────────── */}
        <Card className="p-6 border-0 shadow-lg bg-white">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-8 h-8 rounded-lg bg-emerald-100 flex items-center justify-center">
              <Apple className="w-4 h-4 text-emerald-600" />
            </div>
            <h3 className="text-lg font-bold">Nourish Your Body</h3>
            {today.nourish && <Check className="w-4 h-4 text-emerald-500 ml-auto" />}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
            {/* Meal suggestion */}
            <div className="bg-emerald-50 rounded-xl p-4">
              <p className="text-xs font-bold uppercase text-emerald-600 mb-1">🥗 Eat This</p>
              <p className="font-semibold text-slate-800">{meal.name}</p>
              <p className="text-xs text-slate-500 mt-1">{meal.benefit}</p>
            </div>
            {/* Movement suggestion */}
            <div className="bg-orange-50 rounded-xl p-4">
              <p className="text-xs font-bold uppercase text-orange-600 mb-1">🏃 Move Like This</p>
              <p className="font-semibold text-slate-800">{move.name}</p>
              <p className="text-xs text-slate-500 mt-1">{move.benefit}</p>
            </div>
          </div>

          {today.nourish ? (
            <div className="bg-emerald-50 text-emerald-700 p-3 rounded-xl flex items-center gap-3">
              <Check className="w-5 h-5" />
              <p className="font-medium">Nourishment logged.</p>
            </div>
          ) : (
            <Button
              onClick={() => persist({ ...todayRef.current, nourish: true })}
              className="w-full bg-emerald-600 hover:bg-emerald-700"
            >
              I've Done This
            </Button>
          )}
        </Card>

        {/* ── Step 5: Reflect ────────────────────────────────────────────── */}
        <Card className="p-6 border-0 shadow-lg bg-white">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-8 h-8 rounded-lg bg-amber-100 flex items-center justify-center">
              <FileText className="w-4 h-4 text-amber-600" />
            </div>
            <h3 className="text-lg font-bold">End-of-Day Reflection</h3>
            {today.reflect && <Check className="w-4 h-4 text-emerald-500 ml-auto" />}
          </div>

          {today.reflect ? (
            <div className="bg-amber-50 rounded-xl p-4">
              <p className="text-slate-700 italic">"{today.reflect}"</p>
              <button
                onClick={() => setToday((t) => ({ ...t, reflect: undefined }))}
                className="text-xs text-amber-600 mt-2 underline"
              >
                Edit reflection
              </button>
            </div>
          ) : (
            <>
              <Textarea
                value={reflectText}
                onChange={(e) => setReflectText(e.target.value)}
                placeholder="What went well today? What are you grateful for?"
                className="min-h-[100px] resize-none border-slate-200 focus:border-amber-400 mb-3"
              />
              <Button
                disabled={reflectText.trim().length < 3}
                onClick={() => {
                  persist({ ...todayRef.current, reflect: reflectText.trim() });
                }}
                className="w-full bg-amber-500 hover:bg-amber-600 disabled:opacity-40"
              >
                Save Reflection
              </Button>
            </>
          )}
        </Card>

        {/* ── All Done Banner ────────────────────────────────────────────── */}
        {stepsDone === 5 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-gradient-to-br from-emerald-500 to-teal-600 text-white rounded-2xl p-6 text-center shadow-xl"
          >
            <p className="text-3xl mb-2">🎉</p>
            <h3 className="text-xl font-bold mb-1">Journey Complete!</h3>
            <p className="opacity-80 text-sm">You've completed all 5 steps today. Come back tomorrow.</p>
          </motion.div>
        )}

      </div>
    </PageShell>
  );
}