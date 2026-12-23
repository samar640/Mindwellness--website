import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Leaf, Menu, X, Search, LogIn, UserPlus, LayoutDashboard,
  LogOut, User, Droplets, BookOpen, Wind, Activity, CheckSquare,
  Quote, Heart, ArrowRight, ChevronRight, Sparkles, Moon, Bell, Music4, Lightbulb, Trophy, Flame, PanelRightOpen, Camera, Crosshair, CircleDot
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { deleteAlert, fetchAlerts, type AlertRecord } from "@/lib/alerts";
import { useGamification } from "@/hooks/use-gamification";
import { Progress } from "@/components/ui/progress";

const navLinks = [
  { name: "Home", href: "/" },
  { name: "Today's Plan", href: "/dashboard" },
  { name: "Journey", href: "/journey" },
  { name: "Mood", href: "/wellness" },
  { name: "Healing", href: "/healing" },
  { name: "Music", href: "/music" },
  { name: "Inspiration", href: "/inspirations" },
];

type SearchItem = {
  label: string;
  desc: string;
  icon: React.ElementType;
  color: string;
  bg: string;
  href?: string;
  isRoute?: boolean;
  isSpecial?: "water" | "books" | "sleep";
};

type AlertItem = {
  id: string;
  ts: number;
  title: string;
  detail: string;
  source: "today" | "journey" | "mood" | "healing" | "music" | "inspirations" | "chatbot";
  href: string;
  goal?: string;
  entryDate?: string;
};

const ALERT_SEEN_KEY = "mw_seen_alert_ids";

const SEARCH_ITEMS: SearchItem[] = [
  { label: "Today's Plan", desc: "Mood-tailored meals, exercise, water & sleep for today", icon: Heart, color: "text-blue-700", bg: "bg-blue-50 border-blue-100", href: "/dashboard", isRoute: true },
  { label: "Today's Journey", desc: "Five tiny daily check-ins, one ritual", icon: Heart, color: "text-blue-700", bg: "bg-blue-50 border-blue-100", href: "/journey", isRoute: true },
  { label: "Mood Check-In", desc: "5-question daily wellness quiz", icon: Heart, color: "text-blue-600", bg: "bg-blue-50 border-blue-100", href: "/wellness", isRoute: true },
  { label: "Guided Healing", desc: "CBT thought records and journaling prompts", icon: Heart, color: "text-violet-600", bg: "bg-violet-50 border-violet-100", href: "/healing", isRoute: true },
  { label: "Music Therapy", desc: "Mood-based playlists for meditation, calmness and healing", icon: Music4, color: "text-purple-600", bg: "bg-purple-50 border-purple-100", href: "/music", isRoute: true },
  { label: "Inspirations", desc: "Quotes with simple meanings from global thinkers", icon: Lightbulb, color: "text-amber-600", bg: "bg-amber-50 border-amber-100", href: "/inspirations", isRoute: true },
  { label: "Breathe", desc: "Guided breathing for anxiety & anger", icon: Wind, color: "text-sky-600", bg: "bg-sky-50 border-sky-100", href: "/breathe", isRoute: true },
  { label: "Diet & Hydration", desc: "BMI calculator and daily water intake", icon: Activity, color: "text-rose-600", bg: "bg-rose-50 border-rose-100", href: "/diet", isRoute: true },
  { label: "Daily Water Intake", desc: "Personalised hydration recommendations", icon: Droplets, color: "text-blue-600", bg: "bg-blue-50 border-blue-100", href: "/diet", isRoute: true },
  { label: "Daily Sleep", desc: "Simple 4-step sleep check with a quick suggestion", icon: Moon, color: "text-indigo-600", bg: "bg-indigo-50 border-indigo-100", isSpecial: "sleep" as const },
  { label: "To-Do List", desc: "Manage and track your daily tasks", icon: CheckSquare, color: "text-teal-600", bg: "bg-teal-50 border-teal-100", href: "/todo", isRoute: true },
  { label: "Chat with Lumi", desc: "Explore ideas or talk things through", icon: Sparkles, color: "text-purple-600", bg: "bg-purple-50 border-purple-100", href: "/chat", isRoute: true },
  { label: "Sign Up", desc: "Create a MindWellness account", icon: UserPlus, color: "text-primary", bg: "bg-primary/5 border-primary/10", href: "/signup", isRoute: true },
  { label: "Log In", desc: "Sign in to your account", icon: LogIn, color: "text-muted-foreground", bg: "bg-secondary/50 border-border", href: "/login", isRoute: true },
  { label: "Visual Sanctuary", desc: "Curated images with mindful notes and reflections", icon: Camera, color: "text-blue-600", bg: "bg-blue-50 border-blue-100", href: "/images", isRoute: true },
  { label: "Moscow Sniper Mission", desc: "2-minute rooftop zombie and animal shooting game", icon: Crosshair, color: "text-slate-800", bg: "bg-slate-100 border-slate-200", href: "/sniper-game", isRoute: true },
  { label: "Carrom Board Game", desc: "Self 2-minute challenge or play Easy, Medium, or Hard computer", icon: CircleDot, color: "text-amber-700", bg: "bg-amber-50 border-amber-100", href: "/carrom-game", isRoute: true },
];

const mapSourceToHref = (source: string) => {
  if (source === "journey") return "/journey";
  if (source === "mood") return "/wellness";
  if (source === "healing") return "/healing";
  if (source === "music") return "/music";
  if (source === "inspirations") return "/inspirations";
  return "/dashboard";
};

// Water intake recommendation logic
function WaterPanel({ onClose }: { onClose: () => void }) {
  const [weight, setWeight] = useState("");
  const [activity, setActivity] = useState<"low" | "moderate" | "high">("moderate");
  const [result, setResult] = useState<number | null>(null);

  const calculate = () => {
    const kg = parseFloat(weight);
    if (!kg || kg <= 0) return;
    let base = kg * 0.033;
    if (activity === "moderate") base += 0.5;
    if (activity === "high") base += 1.0;
    setResult(Math.round(base * 10) / 10);
  };

  const glasses = result ? Math.round(result / 0.25) : null;

  return (
    <motion.div
      initial={{ opacity: 0, x: 10 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 10 }}
      className="p-4 bg-gradient-to-br from-blue-50 to-cyan-50 border-t border-blue-100"
    >
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Droplets className="w-4 h-4 text-blue-500" />
          <span className="text-sm font-semibold text-blue-800">Daily Water Intake</span>
        </div>
        <button onClick={onClose} className="text-blue-400 hover:text-blue-600">
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="space-y-3">
        <div>
          <label className="text-xs text-blue-700 font-medium mb-1 block">Your weight (kg)</label>
          <input
            type="number"
            value={weight}
            onChange={e => setWeight(e.target.value)}
            placeholder="e.g. 65"
            className="w-full px-3 py-2 rounded-xl text-sm border border-blue-200 bg-white/80 outline-none focus:border-blue-400 transition-colors"
          />
        </div>

        <div>
          <label className="text-xs text-blue-700 font-medium mb-1.5 block">Activity level</label>
          <div className="grid grid-cols-3 gap-1.5">
            {(["low", "moderate", "high"] as const).map(lvl => (
              <button
                key={lvl}
                onClick={() => setActivity(lvl)}
                className={`py-1.5 rounded-lg text-xs font-semibold capitalize transition-all ${
                  activity === lvl
                    ? "bg-blue-500 text-white shadow-sm"
                    : "bg-white/70 text-blue-700 border border-blue-200 hover:bg-blue-100"
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>
        </div>

        <button
          onClick={calculate}
          className="w-full py-2 rounded-xl bg-blue-500 hover:bg-blue-600 text-white text-sm font-semibold transition-colors"
        >
          Calculate
        </button>

        <AnimatePresence>
          {result !== null && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-xl p-3 border border-blue-200 text-center"
            >
              <p className="text-2xl font-bold text-blue-600">{result}L</p>
              <p className="text-xs text-blue-500 font-medium">≈ {glasses} glasses (250ml each)</p>
              <p className="text-xs text-muted-foreground mt-1">Recommended daily intake</p>
              <div className="flex justify-center gap-1 mt-2 flex-wrap">
                {Array.from({ length: Math.min(glasses || 0, 12) }).map((_, i) => (
                  <span key={i} className="text-base">💧</span>
                ))}
                {(glasses || 0) > 12 && <span className="text-xs text-blue-400 self-end">+{(glasses || 0) - 12}</span>}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}

const sleepQuestions = [
  {
    title: "How easy was it to fall asleep?",
    options: ["Very easy", "A bit slow", "I tossed and turned", "I couldn't sleep"],
  },
  {
    title: "How refreshed did you feel when you woke up?",
    options: ["Fully refreshed", "Mostly okay", "Still a bit tired", "Very groggy"],
  },
  {
    title: "How regular was your bedtime last night?",
    options: ["Same time as usual", "Within 30 minutes", "More than 1 hour later", "Very irregular"],
  },
  {
    title: "How calm was your bedroom while you slept?",
    options: ["Quiet and dark", "A little noisy", "Too warm or cold", "Distracting"],
  },
];

const sleepStepTips: Record<number, Record<string, { headline: string; tips: string[] }>> = {
  0: {
    "Very easy": { headline: "Great sleep onset", tips: ["Keep tonight's wind-down within **30 minutes** of last night's.", "Avoid caffeine after **2 PM** if you can — it lingers longer than it feels."] },
    "A bit slow": { headline: "Mild friction falling asleep", tips: ["Try **10 minutes** of dim-light stretching or slow breathing before bed.", "Park worries on paper: one line each — **'park until tomorrow'**."] },
    "I tossed and turned": { headline: "Body-on-edge at bedtime", tips: ["Schedule a **45‑minute** screen-free zone before lights-out.", "If awake **>20 minutes**, leave bed briefly, low light, then return — retrains the bed = sleep link."] },
    "I couldn't sleep": { headline: "Rough night getting to sleep", tips: ["Tomorrow: fixed **wake time** even if sleep was poor — anchors your rhythm.", "Tonight: try **4‑7‑8 breathing** (4 in, 7 hold, 8 out) for three rounds before bed."] },
  },
  1: {
    "Fully refreshed": { headline: "Recovery looks solid", tips: ["Note what you did yesterday (meal timing, movement) — repeat the wins.", "Morning **sunlight or bright light** within an hour of waking locks this in."] },
    "Mostly okay": { headline: "Okay mornings", tips: ["Hydrate **first thing** — dehydration mimics grogginess.", "Keep wake time within **±30 min** across weekends."] },
    "Still a bit tired": { headline: "Morning fog", tips: ["Check **late caffeine** or heavy late meals — both steal deep sleep.", "Try **5 minutes** of outdoor light before coffee."] },
    "Very groggy": { headline: "Heavy wake-up", tips: ["Prioritize **earlier consistent bedtime** over sleeping in.", "Rule out obvious disruptors: alcohol, late screens, hot room."] },
  },
  2: {
    "Same time as usual": { headline: "Rhythm is steady", tips: ["Protect this — irregular bedtimes are the #1 stealth drain on sleep.", "Set a **gentle alarm** for wind-down, not just wake-up."] },
    "Within 30 minutes": { headline: "Small drift", tips: ["Aim to tighten to **±15 minutes** this week.", "Pair bedtime with one cue: same playlist or tea nightly."] },
    "More than 1 hour later": { headline: "Clock shift hurt sleep pressure", tips: ["Tonight: pick a **realistic** lights-out time you can keep 5 nights.", "Avoid **sleeping in** more than ~1 hour — pays back rhythm faster."] },
    "Very irregular": { headline: "Schedule chaos", tips: ["Anchor **wake time** first; bedtime will follow within a few days.", "Use one calendar block labelled **'sleep runway'** — non-negotiable."] },
  },
  3: {
    "Quiet and dark": { headline: "Environment supports sleep", tips: ["Keep it up — consider **blackout** shades if summer light creeps in.", "Cool side of **65–68°F (~18–20°C)** works for many people."] },
    "A little noisy": { headline: "Noise leaks", tips: ["Try **steady brown noise** or earplugs — intermittent noise hurts deepest sleep.", "If street noise: fan or white-noise app **before** you're exhausted."] },
    "Too warm or cold": { headline: "Temperature mismatch", tips: ["Cool room + **warm blanket** beats hot room + thin sheet.", "Adjust **socks / layers** instead of cranking heat late at night."] },
    Distracting: { headline: "Sleep space competed for attention", tips: ["Charge phone **outside** the bedroom for one week as an experiment.", "Remove **work clutter** from sight line — brain reads it as 'on duty'."] },
  },
};

function SleepTrackerPanel({ onClose }: { onClose: () => void }) {
  const [, navigate] = useLocation();
  const [activeStep, setActiveStep] = useState(0);
  const [answers, setAnswers] = useState<string[]>(["", "", "", ""]);
  const [stepFeedback, setStepFeedback] = useState<{ headline: string; tips: string[] } | null>(null);
  const [pendingFinalAnswers, setPendingFinalAnswers] = useState<string[] | null>(null);
  const [finalSummary, setFinalSummary] = useState<string | null>(null);
  const [finalSuggestions, setFinalSuggestions] = useState<string[]>([]);
  const [sleepScore, setSleepScore] = useState<number | null>(null);

  const currentQuestion = sleepQuestions[activeStep];
  const awaitingContinue = stepFeedback !== null && finalSummary === null;

  const computeSleepScore = (ans: string[]) =>
    ans.reduce((total, answer, index) => {
      const map = [2, 1, 0, -1];
      const answerIndex = sleepQuestions[index].options.indexOf(answer);
      return total + (answerIndex >= 0 ? map[answerIndex] : 0);
    }, 0);

  const collectAllTips = (ans: string[]): string[] => {
    const out: string[] = [];
    for (let i = 0; i < ans.length; i++) {
      const pack = sleepStepTips[i]?.[ans[i]];
      if (pack) out.push(...pack.tips);
    }
    return [...new Set(out)];
  };

  const applyFinalPlan = (full: string[]) => {
    const score = computeSleepScore(full);
    setSleepScore(score);
    const merged = collectAllTips(full);
    let summary: string;
    if (score >= 5) summary = "Overall your sleep signals look **strong**. Keep protecting wind-down, timing, and environment — small slips are normal.";
    else if (score >= 2) summary = "Your sleep is **okay but improvable**. Focus on the suggestions below for **one week** — pick the easiest two first.";
    else summary = "Your answers suggest sleep is **strained right now**. Use the plan below; if this lasts weeks or affects safety, consider speaking with a **health professional**.";
    setFinalSuggestions(merged);
    setFinalSummary(summary);
    setStepFeedback(null);
    setPendingFinalAnswers(null);
  };

  const selectAnswer = (option: string) => {
    const nextAnswers = [...answers];
    nextAnswers[activeStep] = option;
    setAnswers(nextAnswers);
    const feedback = sleepStepTips[activeStep]?.[option] ?? { headline: "Thanks for checking in", tips: ["Stay consistent with bedtime and wind-down this week."] };
    setStepFeedback(feedback);
    const last = activeStep >= sleepQuestions.length - 1;
    if (!last) return;
    setPendingFinalAnswers(nextAnswers);
  };

  const goNextQuestion = () => { setStepFeedback(null); setActiveStep((s) => s + 1); };

  const restart = () => {
    setAnswers(["", "", "", ""]); setActiveStep(0); setStepFeedback(null);
    setPendingFinalAnswers(null); setFinalSummary(null); setFinalSuggestions([]); setSleepScore(null);
  };

  return (
    <motion.div initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 10 }}
      className="p-4 bg-gradient-to-br from-indigo-50 to-violet-50 border-t border-indigo-100 max-h-[min(72vh,540px)] overflow-y-auto">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2"><Moon className="w-4 h-4 text-indigo-600" /><span className="text-sm font-semibold text-indigo-900">Daily Sleep</span></div>
        <button type="button" onClick={onClose} className="text-indigo-400 hover:text-indigo-700"><X className="w-3.5 h-3.5" /></button>
      </div>
      <div className="space-y-3">
        {!finalSummary && (
          <>
            <div className="rounded-3xl border border-indigo-100 bg-white/80 p-3">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs uppercase tracking-[0.24em] text-indigo-500 font-semibold">Question {activeStep + 1} of 4</p>
                  <p className="mt-2 text-sm text-slate-700 font-medium">{currentQuestion.title}</p>
                </div>
                <div className="flex gap-1 shrink-0">
                  {sleepQuestions.map((_, idx) => (
                    <span key={idx} className={`w-2.5 h-2.5 rounded-full ${idx < activeStep ? "bg-indigo-400" : idx === activeStep ? "bg-indigo-600 scale-110" : "bg-indigo-200"}`} />
                  ))}
                </div>
              </div>
            </div>
            {!awaitingContinue && (
              <div className="grid grid-cols-1 gap-2">
                {currentQuestion.options.map((option) => (
                  <button key={option} type="button" onClick={() => selectAnswer(option)}
                    className="w-full rounded-2xl border px-4 py-3 text-left text-sm font-medium transition-all bg-white border-indigo-100 text-slate-700 hover:border-indigo-300 hover:bg-indigo-50">
                    {option}
                  </button>
                ))}
              </div>
            )}
            {stepFeedback && (
              <div className="rounded-3xl border border-emerald-200 bg-white p-4 space-y-3 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">Suggestions for your answer</p>
                <p className="text-sm font-semibold text-slate-800">{stepFeedback.headline}</p>
                <ul className="text-xs text-slate-600 space-y-2 list-disc pl-4">
                  {stepFeedback.tips.map((t, i) => <li key={i} dangerouslySetInnerHTML={{ __html: t.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>") }} />)}
                </ul>
                {activeStep < sleepQuestions.length - 1 ? (
                  <button type="button" onClick={goNextQuestion} className="w-full rounded-xl bg-indigo-600 py-2.5 text-xs font-semibold text-white hover:bg-indigo-700 transition-colors">Continue to next question</button>
                ) : (
                  <button type="button" onClick={() => pendingFinalAnswers && applyFinalPlan(pendingFinalAnswers)} disabled={!pendingFinalAnswers}
                    className="w-full rounded-xl bg-indigo-600 py-2.5 text-xs font-semibold text-white hover:bg-indigo-700 transition-colors disabled:opacity-40 disabled:pointer-events-none">
                    See my full sleep plan
                  </button>
                )}
              </div>
            )}
          </>
        )}
        {finalSummary && (
          <div className="rounded-3xl border border-indigo-200 bg-white p-4 text-sm text-slate-700 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold uppercase text-indigo-600 tracking-wide">Your sleep snapshot</p>
              {sleepScore !== null && <span className="text-[10px] font-mono bg-indigo-50 text-indigo-800 px-2 py-0.5 rounded-full">score {sleepScore}</span>}
            </div>
            <p className="text-sm leading-relaxed" dangerouslySetInnerHTML={{ __html: finalSummary.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>") }} />
            <div>
              <p className="text-xs font-semibold text-slate-800 mb-2">Tonight &amp; this week — try these</p>
              <ul className="space-y-2">
                {finalSuggestions.map((s, i) => (
                  <li key={i} className="flex gap-2 text-xs text-slate-600 leading-snug">
                    <span className="text-indigo-500 font-bold shrink-0">{i + 1}.</span>
                    <span dangerouslySetInnerHTML={{ __html: s.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>") }} />
                  </li>
                ))}
              </ul>
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              <button type="button" onClick={() => { onClose(); navigate("/breathe"); }} className="inline-flex items-center justify-center rounded-full bg-sky-600 px-3 py-2 text-[11px] font-semibold text-white hover:bg-sky-700">Breathing reset</button>
              <button type="button" onClick={() => { onClose(); navigate("/dashboard"); }} className="inline-flex items-center justify-center rounded-full bg-indigo-600 px-3 py-2 text-[11px] font-semibold text-white hover:bg-indigo-700">Today&apos;s plan</button>
            </div>
            <button type="button" onClick={restart} className="inline-flex w-full items-center justify-center rounded-full border border-indigo-200 bg-indigo-50 px-4 py-2 text-xs font-semibold text-indigo-800 hover:bg-indigo-100 transition-colors">Run Daily Sleep again</button>
          </div>
        )}
      </div>
    </motion.div>
  );
}

const itemVariants = {
  hidden: { opacity: 0, x: -12, scale: 0.97 },
  visible: (i: number) => ({ opacity: 1, x: 0, scale: 1, transition: { delay: i * 0.045, duration: 0.28, ease: [0.23, 1, 0.32, 1] } }),
  exit: { opacity: 0, x: 8, transition: { duration: 0.15 } },
};

// ─── POLLING CONSTANTS ────────────────────────────────────────────────────────
// When backend is reachable:  poll every 30 seconds (was 4s — way too aggressive)
// When backend is offline:    back off exponentially up to 5 minutes max
// This completely stops the console spam when the backend isn't running
const POLL_INTERVAL_OK  = 30_000;   // 30s — normal polling when backend is up
const POLL_BACKOFF_INIT =  5_000;   // 5s  — first retry after failure
const POLL_BACKOFF_MAX  = 300_000;  // 5min — maximum backoff ceiling

export function Navbar() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [waterOpen, setWaterOpen] = useState(false);
  const [sleepOpen, setSleepOpen] = useState(false);
  const [alertOpen, setAlertOpen] = useState(false);
  const [gamificationOpen, setGamificationOpen] = useState(false);
  const [alertFilter, setAlertFilter] = useState<"all" | AlertItem["source"]>("all");
  const [alertItems, setAlertItems] = useState<AlertItem[]>([]);
  const [seenAlertIds, setSeenAlertIds] = useState<string[]>([]);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [, navigate] = useLocation();
  const { user, isLoading: authLoading, checkAuth, logout } = useAuth();
  const { state: gamification, pointBursts, award } = useGamification();
  const searchRef = useRef<HTMLDivElement>(null);
  const alertRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const previousAlertCount = useRef(0);

  // ─── BACKOFF STATE ──────────────────────────────────────────────────────────
  // Tracks current retry delay so failed fetches slow down automatically
  const backoffDelay = useRef(POLL_BACKOFF_INIT);
  const pollTimer    = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(ALERT_SEEN_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) setSeenAlertIds(parsed.map(String));
    } catch {}
  }, []);

  useEffect(() => {
    try { localStorage.setItem(ALERT_SEEN_KEY, JSON.stringify(seenAlertIds.slice(-200))); } catch {}
  }, [seenAlertIds]);

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchOpen(false); setSearchQuery(""); setWaterOpen(false); setSleepOpen(false);
      }
      if (alertRef.current && !alertRef.current.contains(e.target as Node)) setAlertOpen(false);
    };
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  useEffect(() => {
    if (searchOpen) setTimeout(() => inputRef.current?.focus(), 80);
    else { setWaterOpen(false); setSleepOpen(false); setSearchQuery(""); }
  }, [searchOpen]);

  useEffect(() => {
    if (authLoading || !user) return;
    const key = new Date().toISOString().slice(0, 10);
    const storageKey = "mw_daily_login_award";
    try {
      if (localStorage.getItem(storageKey) === key) return;
      localStorage.setItem(storageKey, key);
      void award("daily_login", { eventKey: "daily" });
    } catch { void award("daily_login", { eventKey: "daily" }); }
  }, [authLoading, user, award]);

  // ─── ALERT POLLING WITH EXPONENTIAL BACKOFF ─────────────────────────────────
  // Key changes vs original:
  //   1. Interval changed from 4s → 30s (was hammering the server)
  //   2. On fetch failure → backoff doubles each time (5s → 10s → 20s … → 5min)
  //   3. On fetch success → backoff resets to normal 30s interval
  //   4. Uses setTimeout chain instead of setInterval so delay is dynamic
  //   5. Silent fail — no console.error spam when backend is offline
  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      setAlertItems([]);
      previousAlertCount.current = 0;
      return;
    }

    let cancelled = false;
    let requestPending = false;
    let lastFocusRefreshAt = 0;

    const scheduleNext = (delay: number) => {
      if (cancelled) return;
      pollTimer.current = setTimeout(() => runRefresh(), delay);
    };

    const runRefresh = async () => {
      if (cancelled || requestPending) return;
      if (document.visibilityState === "hidden") {
        scheduleNext(POLL_INTERVAL_OK);
        return;
      }
      requestPending = true;
      try {
        const result = await fetchAlerts(30);

        if (cancelled) return;
        if (result.status === "unauthorized") {
          setAlertItems([]);
          previousAlertCount.current = 0;
          void checkAuth();
          return;
        }
        if (result.status === "error") throw new Error(result.message);

        // Success → reset backoff, schedule next normal poll
        backoffDelay.current = POLL_BACKOFF_INIT;

        const mapped: AlertItem[] = result.alerts.map((row: AlertRecord, idx: number) => {
          return {
            id: String(row?._id || row?.entryKey || `alert-${idx}`),
            ts: Number(new Date(row?.updatedAt || row?.createdAt || Date.now())),
            title: String(row?.title || "Saved update"),
            detail: String(row?.detail || ""),
            source: (row?.source || "today") as AlertItem["source"],
            href: typeof row?.route === "string" && row.route ? row.route : mapSourceToHref(String(row?.source || "")),
            goal: typeof row?.goal === "string" ? row.goal : "",
            entryDate: typeof row?.entryDate === "string" ? row.entryDate : "",
          };
        });

        setAlertItems(mapped);
        if (mapped.length > previousAlertCount.current) {
          document.title = `(${mapped.length}) MindWellness Alerts`;
        }
        previousAlertCount.current = mapped.length;

        scheduleNext(POLL_INTERVAL_OK);
      } catch {
        // Failure (backend offline) → back off exponentially, no console spam
        if (cancelled) return;
        const nextDelay = Math.min(backoffDelay.current * 2, POLL_BACKOFF_MAX);
        backoffDelay.current = nextDelay;
        scheduleNext(nextDelay);
      } finally {
        requestPending = false;
      }
    };

    // Initial fetch on mount / user change
    void runRefresh();

    // Also refresh on window focus (instant, resets backoff)
    const onFocus = () => {
      if (document.visibilityState === "hidden") return;
      const now = Date.now();
      if (now - lastFocusRefreshAt < 15_000) return;
      lastFocusRefreshAt = now;
      if (pollTimer.current) clearTimeout(pollTimer.current);
      backoffDelay.current = POLL_BACKOFF_INIT;
      void runRefresh();
    };
    const onUpdated = () => {
      if (pollTimer.current) clearTimeout(pollTimer.current);
      void runRefresh();
    };

    window.addEventListener("focus", onFocus);
    window.addEventListener("mw-alert-updated", onUpdated as EventListener);

    return () => {
      cancelled = true;
      if (pollTimer.current) clearTimeout(pollTimer.current);
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("mw-alert-updated", onUpdated as EventListener);
    };
  }, [authLoading, checkAuth, user]);

  const formatDate = (value?: string) => {
    if (!value) return "";
    const d = new Date(`${value}T12:00:00`);
    if (Number.isNaN(d.getTime())) return value;
    return d.toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" });
  };

  const relativeTime = (ts: number) => {
    const diff = Math.max(1, Date.now() - ts);
    const min = Math.floor(diff / 60000);
    if (min < 1) return "just now";
    if (min < 60) return `${min}m ago`;
    const hr = Math.floor(min / 60);
    if (hr < 24) return `${hr}h ago`;
    return `${Math.floor(hr / 24)}d ago`;
  };

  const scrollTo = (href: string) => {
    const el = document.querySelector(href);
    if (el) { const top = el.getBoundingClientRect().top + window.pageYOffset - 80; window.scrollTo({ top, behavior: "smooth" }); }
  };

  const handleNavLink = (e: React.MouseEvent, href: string) => {
    e.preventDefault(); setIsMobileMenuOpen(false);
    if (href.startsWith("#")) scrollTo(href); else navigate(href);
  };

  const filtered = searchQuery
    ? SEARCH_ITEMS.filter(s => s.label.toLowerCase().includes(searchQuery.toLowerCase()) || s.desc.toLowerCase().includes(searchQuery.toLowerCase()))
    : SEARCH_ITEMS;

  const handleSelect = (item: SearchItem) => {
    setSearchOpen(false); setSearchQuery(""); setWaterOpen(false); setSleepOpen(false);
    if (item.isSpecial === "sleep") { setSearchOpen(true); setSleepOpen(true); return; }
    if (item.isRoute && item.href) navigate(item.href);
    else if (item.href) scrollTo(item.href);
  };

  const handleLogout = async () => { await logout(); navigate("/login"); };

  const filteredAlerts = alertItems.filter((item) => (alertFilter === "all" ? true : item.source === alertFilter));
  const unseenCount = alertItems.filter((item) => !seenAlertIds.includes(item.id)).length;
  const markAllSeen = () => setSeenAlertIds((cur) => [...new Set([...cur, ...alertItems.map((a) => a.id)])]);

  return (
    <header className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${isScrolled ? "py-3" : "py-5"}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className={`glass-panel rounded-full px-5 py-2.5 flex items-center justify-between transition-shadow duration-300 ${isScrolled ? "shadow-lg" : ""}`}>

          {/* Logo */}
          <a href="/" onClick={(e) => handleNavLink(e, "/")} className="flex items-center gap-2 group flex-shrink-0">
            <motion.div whileHover={{ rotate: 15 }} className="bg-primary/10 p-2 rounded-full group-hover:bg-primary/20 transition-colors">
              <Leaf className="w-4 h-4 text-primary" />
            </motion.div>
            <span className="font-display font-medium text-lg tracking-wide flex items-baseline">
              MindWellness <sup className="text-xs text-primary font-sans ml-1">(MW)</sup>
            </span>
          </a>

          {/* Desktop Nav */}
          <nav className="hidden lg:flex items-center gap-0.5">
            {navLinks.map((link) => (
              <a key={link.name} href={link.href} onClick={(e) => handleNavLink(e, link.href)}
                className="px-3 py-2 text-sm font-medium text-muted-foreground hover:text-foreground rounded-full hover:bg-secondary/50 transition-all">
                {link.name}
              </a>
            ))}
          </nav>

          {/* Right: Search + Auth */}
          <div className="hidden md:flex items-center gap-2">
            {user && (
              <div className="relative flex items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 mr-1">
                <Trophy className="w-3.5 h-3.5 text-amber-600" />
                <span className="text-xs font-semibold text-amber-800">{gamification.points} pts</span>
                <span className="text-xs text-orange-700">🔥 {gamification.currentStreak}</span>
                <div className="w-20"><Progress value={gamification.level.progressPct} className="h-1.5 bg-amber-100" /></div>
                {pointBursts.map((burst) => (
                  <motion.span key={burst.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: -18 }} exit={{ opacity: 0 }}
                    className="absolute -right-1 -top-2 text-xs font-bold text-emerald-600">+{burst.value}</motion.span>
                ))}
              </div>
            )}

            {/* Search */}
            <div ref={searchRef} className="relative">
              <motion.button whileHover={{ scale: 1.08 }} whileTap={{ scale: 0.93 }} onClick={() => setSearchOpen(!searchOpen)}
                className={`p-2 rounded-full transition-all ${searchOpen ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground hover:bg-secondary/50"}`} title="Search">
                <Search className="w-4 h-4" />
              </motion.button>

              <AnimatePresence>
                {searchOpen && (
                  <motion.div initial={{ opacity: 0, y: -10, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -10, scale: 0.95 }}
                    transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
                    className="absolute right-0 top-12 w-96 bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl border border-black/8 overflow-hidden z-50"
                    style={{ boxShadow: "0 20px 60px rgba(0,0,0,0.12), 0 0 0 1px rgba(0,0,0,0.05)" }}>
                    <div className="p-4 border-b border-black/5">
                      <div className="flex items-center gap-3 bg-secondary/60 rounded-2xl px-4 py-2.5 border border-black/5">
                        <motion.div animate={{ rotate: searchQuery ? 0 : [0, 10, -10, 0] }} transition={{ duration: 1.5, repeat: Infinity, repeatDelay: 3 }}>
                          <Search className="w-4 h-4 text-primary flex-shrink-0" />
                        </motion.div>
                        <input ref={inputRef} type="text" value={searchQuery} onChange={(e) => { setSearchQuery(e.target.value); setWaterOpen(false); }}
                          placeholder="Search sections, books, tools…" className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground text-foreground font-medium" />
                        <AnimatePresence>
                          {searchQuery && (
                            <motion.button initial={{ opacity: 0, scale: 0.7 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.7 }}
                              onClick={() => setSearchQuery("")} className="text-muted-foreground hover:text-foreground">
                              <X className="w-3.5 h-3.5" />
                            </motion.button>
                          )}
                        </AnimatePresence>
                      </div>
                      {!searchQuery && (
                        <div className="flex items-center gap-1.5 mt-2.5 px-1">
                          <Sparkles className="w-3 h-3 text-primary/60" />
                          <span className="text-xs text-muted-foreground">Quick access to all sections</span>
                        </div>
                      )}
                    </div>

                    <div className="max-h-80 overflow-y-auto py-2 px-2">
                      {filtered.length === 0 ? (
                        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="px-4 py-6 text-sm text-muted-foreground text-center">
                          No results for "{searchQuery}"
                        </motion.p>
                      ) : (
                        <AnimatePresence mode="sync">
                          {filtered.map((item, i) => {
                            const Icon = item.icon;
                            const isHovered = hoveredIdx === i;
                            const isWaterActive = item.isSpecial === "water" && waterOpen;
                            return (
                              <motion.button key={item.label} custom={i} variants={itemVariants} initial="hidden" animate="visible" exit="exit"
                                onClick={() => handleSelect(item)} onHoverStart={() => setHoveredIdx(i)} onHoverEnd={() => setHoveredIdx(null)}
                                className={`w-full text-left px-3 py-3 rounded-2xl transition-all duration-200 flex items-center gap-3 mb-1 relative overflow-hidden ${isWaterActive ? "bg-blue-50 border border-blue-200" : "hover:bg-secondary/50"}`}>
                                <AnimatePresence>
                                  {isHovered && !isWaterActive && (
                                    <motion.div className="absolute inset-0 bg-gradient-to-r from-primary/5 to-transparent rounded-2xl"
                                      initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }} />
                                  )}
                                </AnimatePresence>
                                <motion.div whileHover={{ scale: 1.15, rotate: 5 }} className={`w-9 h-9 rounded-xl flex items-center justify-center border flex-shrink-0 ${item.bg} relative z-10`}>
                                  <Icon className={`w-4 h-4 ${item.color}`} />
                                </motion.div>
                                <div className="flex-1 min-w-0 relative z-10">
                                  <p className={`text-sm font-semibold transition-colors ${isHovered ? "text-foreground" : "text-foreground/90"}`}>{item.label}</p>
                                  <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed truncate">{item.desc}</p>
                                </div>
                                <motion.div initial={{ opacity: 0, x: -4 }} animate={{ opacity: isHovered || isWaterActive ? 1 : 0, x: isHovered || isWaterActive ? 0 : -4 }} className="relative z-10">
                                  {item.isSpecial === "water" ? <ChevronRight className={`w-4 h-4 ${item.color}`} /> : <ArrowRight className={`w-4 h-4 ${item.color}`} />}
                                </motion.div>
                              </motion.button>
                            );
                          })}
                        </AnimatePresence>
                      )}
                    </div>

                    <AnimatePresence>
                      {waterOpen && <WaterPanel onClose={() => setWaterOpen(false)} />}
                      {sleepOpen && <SleepTrackerPanel onClose={() => setSleepOpen(false)} />}
                    </AnimatePresence>

                    {!waterOpen && !sleepOpen && (
                      <div className="px-4 py-2.5 border-t border-black/5 flex items-center justify-between">
                        <span className="text-xs text-muted-foreground">MindWellness <sup className="text-[9px]">(MW)</sup></span>
                        <span className="text-xs text-muted-foreground">{SEARCH_ITEMS.length} features</span>
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Alerts */}
            <div ref={alertRef} className="relative">
              <motion.button whileHover={{ scale: 1.08 }} whileTap={{ scale: 0.93 }} onClick={() => setAlertOpen((v) => !v)}
                className={`p-2 rounded-full transition-all relative ${alertOpen ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground hover:bg-secondary/50"}`} title="Alerts">
                <Bell className="w-4 h-4" />
                {unseenCount > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[10px] leading-4 font-semibold text-center">
                    {Math.min(unseenCount, 99)}
                  </span>
                )}
              </motion.button>
              <AnimatePresence>
                {alertOpen && (
                  <motion.div initial={{ opacity: 0, y: -8, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -8, scale: 0.95 }}
                    transition={{ duration: 0.2 }}
                    className="absolute right-0 top-12 w-[360px] bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl border border-black/8 overflow-hidden z-50">
                    <div className="px-4 py-3 border-b border-black/5 flex items-center justify-between">
                      <p className="text-sm font-semibold text-foreground">Saved plans & reflections</p>
                      <span className="text-xs text-muted-foreground">{unseenCount} new</span>
                    </div>
                    <div className="px-3 pt-2 pb-1 border-b border-black/5 flex items-center justify-between gap-2">
                      <div className="flex flex-wrap gap-1">
                        {(["all", "today", "mood", "music", "chatbot"] as const).map((source) => (
                          <button key={source} onClick={() => setAlertFilter(source)}
                            className={`px-2 py-1 rounded-full text-[10px] font-semibold border ${alertFilter === source ? "bg-primary text-white border-primary" : "bg-white text-slate-600 border-slate-200"}`}>
                            {source}
                          </button>
                        ))}
                      </div>
                      <button onClick={markAllSeen} className="text-[10px] text-primary font-semibold">Mark seen</button>
                    </div>
                    <div className="max-h-80 overflow-y-auto p-2">
                      {filteredAlerts.length === 0 ? (
                        <p className="text-sm text-muted-foreground text-center py-8">No saved activity yet.</p>
                      ) : (
                        filteredAlerts.slice(0, 14).map((item) => (
                          <div key={item.id} className={`w-full text-left px-3 py-3 rounded-2xl transition-colors mb-1 ${seenAlertIds.includes(item.id) ? "bg-white hover:bg-secondary/40" : "bg-rose-50/50 hover:bg-rose-50 border border-rose-100"}`}>
                            <div className="flex items-center justify-between gap-2">
                              <button onClick={() => { setAlertOpen(false); setSeenAlertIds((cur) => (cur.includes(item.id) ? cur : [...cur, item.id])); navigate(item.href); }}
                                className="text-sm font-semibold text-foreground text-left">{item.title}</button>
                              <div className="flex items-center gap-1.5">
                                <span className="text-[10px] text-muted-foreground uppercase tracking-wide">{item.source}</span>
                                <button onClick={async (e) => { e.stopPropagation(); await deleteAlert(item.id); setAlertItems((cur) => cur.filter((x) => x.id !== item.id)); setSeenAlertIds((cur) => cur.filter((x) => x !== item.id)); }}
                                  className="w-5 h-5 rounded-full bg-slate-100 hover:bg-rose-100 text-slate-500 hover:text-rose-600 flex items-center justify-center" aria-label="Remove alert">
                                  <X className="w-3 h-3" />
                                </button>
                              </div>
                            </div>
                            <p className="text-xs text-muted-foreground mt-1">{item.detail}</p>
                            <p className="text-[10px] text-slate-500 mt-1">{relativeTime(item.ts)}</p>
                            {item.goal && <p className="text-xs text-blue-700 mt-1 font-semibold">Saved Goal: {item.goal}</p>}
                            {item.entryDate && <p className="text-[11px] text-slate-500 mt-1">Date: {formatDate(item.entryDate)}</p>}
                          </div>
                        ))
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {user && (
              <motion.button whileHover={{ scale: 1.08 }} whileTap={{ scale: 0.93 }} onClick={() => setGamificationOpen(true)}
                className="p-2 rounded-full text-muted-foreground hover:text-foreground hover:bg-secondary/50 transition-all" title="Open gamification panel">
                <PanelRightOpen className="w-4 h-4" />
              </motion.button>
            )}

            {/* Auth */}
            {user ? (
              <div className="flex items-center gap-2">
                <button onClick={() => navigate("/account")} className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-secondary/50 rounded-full transition-all">
                  <User className="w-3.5 h-3.5" /><span className="max-w-[100px] truncate">{user.email.split("@")[0]}</span>
                </button>
                <Button onClick={() => navigate("/account")} size="sm" className="font-medium gap-1.5 text-xs h-8">
                  <LayoutDashboard className="w-3.5 h-3.5" /> Dashboard
                </Button>
                <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }} onClick={handleLogout} title="Log out"
                  className="p-2 text-muted-foreground hover:text-rose-500 hover:bg-rose-50 rounded-full transition-all">
                  <LogOut className="w-4 h-4" />
                </motion.button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <button onClick={() => navigate("/login")} className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-secondary/50 rounded-full transition-all">
                  <LogIn className="w-3.5 h-3.5" /> Log In
                </button>
                <Button onClick={() => navigate("/signup")} size="sm" className="font-medium gap-1.5 text-xs h-8">
                  <UserPlus className="w-3.5 h-3.5" /> Sign Up
                </Button>
              </div>
            )}
          </div>

          {/* Mobile icons */}
          <div className="md:hidden flex items-center gap-2">
            {user && (
              <div className="rounded-full bg-amber-50 border border-amber-200 px-2 py-1 text-[10px] font-semibold text-amber-800 flex items-center gap-1">
                <Trophy className="w-3 h-3" />{gamification.points}<Flame className="w-3 h-3 text-orange-600" />{gamification.currentStreak}
              </div>
            )}
            <button onClick={() => setAlertOpen((v) => !v)} className="p-2 text-muted-foreground hover:text-foreground rounded-full transition-all relative" aria-label="Alerts">
              <Bell className="w-5 h-5" />
              {unseenCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[10px] leading-4 font-semibold text-center">
                  {Math.min(unseenCount, 99)}
                </span>
              )}
            </button>
            <button onClick={() => setSearchOpen(!searchOpen)} className="p-2 text-muted-foreground hover:text-foreground rounded-full transition-all"><Search className="w-5 h-5" /></button>
            <button className="p-2 text-foreground" onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}>
              {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile search dropdown */}
        <AnimatePresence>
          {searchOpen && (
            <motion.div ref={searchRef} initial={{ opacity: 0, y: -10, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -10, scale: 0.97 }}
              transition={{ duration: 0.22 }} className="mt-2 bg-white rounded-3xl shadow-2xl border border-black/5 overflow-hidden md:hidden">
              <div className="p-3 border-b border-black/5">
                <div className="flex items-center gap-2 bg-secondary/50 rounded-xl px-3 py-2.5">
                  <Search className="w-4 h-4 text-primary" />
                  <input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Search sections, tools…"
                    className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground" />
                </div>
              </div>
              <div className="max-h-64 overflow-y-auto py-2 px-2">
                {filtered.map((item, i) => {
                  const Icon = item.icon;
                  return (
                    <motion.button key={item.label} custom={i} variants={itemVariants} initial="hidden" animate="visible"
                      onClick={() => { handleSelect(item); if (!item.isSpecial) setSearchOpen(false); }}
                      className="w-full text-left px-3 py-2.5 rounded-xl hover:bg-secondary/50 flex items-center gap-3 mb-0.5 transition-colors">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center border ${item.bg}`}><Icon className={`w-3.5 h-3.5 ${item.color}`} /></div>
                      <div><p className="text-sm font-semibold text-foreground">{item.label}</p><p className="text-xs text-muted-foreground">{item.desc}</p></div>
                    </motion.button>
                  );
                })}
              </div>
              <AnimatePresence>
                {waterOpen && <WaterPanel onClose={() => setWaterOpen(false)} />}
                {sleepOpen && <SleepTrackerPanel onClose={() => setSleepOpen(false)} />}
              </AnimatePresence>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Mobile alerts dropdown */}
        <AnimatePresence>
          {alertOpen && (
            <motion.div ref={alertRef} initial={{ opacity: 0, y: -10, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -10, scale: 0.97 }}
              transition={{ duration: 0.22 }} className="mt-2 bg-white rounded-3xl shadow-2xl border border-black/5 overflow-hidden md:hidden">
              <div className="px-4 py-3 border-b border-black/5 flex items-center justify-between">
                <p className="text-sm font-semibold text-foreground">Saved plans & reflections</p>
                <span className="text-xs text-muted-foreground">{alertItems.length} total</span>
              </div>
              <div className="max-h-64 overflow-y-auto p-2">
                {alertItems.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-8">No saved activity yet.</p>
                ) : (
                  alertItems.slice(0, 10).map((item) => (
                    <div key={item.id} className="w-full text-left px-3 py-2.5 rounded-xl hover:bg-secondary/50 transition-colors mb-0.5">
                      <div className="flex items-center justify-between gap-2">
                        <button onClick={() => { setAlertOpen(false); setIsMobileMenuOpen(false); navigate(item.href); }} className="text-sm font-semibold text-foreground text-left">{item.title}</button>
                        <button onClick={async (e) => { e.stopPropagation(); await deleteAlert(item.id); setAlertItems((cur) => cur.filter((x) => x.id !== item.id)); setSeenAlertIds((cur) => cur.filter((x) => x !== item.id)); }}
                          className="w-5 h-5 rounded-full bg-slate-100 hover:bg-rose-100 text-slate-500 hover:text-rose-600 flex items-center justify-center" aria-label="Remove alert">
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5">{item.detail}</p>
                      {item.goal && <p className="text-xs text-blue-700 mt-1 font-semibold">Saved Goal: {item.goal}</p>}
                      {item.entryDate && <p className="text-[11px] text-slate-500 mt-1">Date: {formatDate(item.entryDate)}</p>}
                    </div>
                  ))
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <AnimatePresence>
        {gamificationOpen && (
          <motion.aside initial={{ x: 360, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: 360, opacity: 0 }} transition={{ duration: 0.22 }}
            className="fixed right-4 top-20 z-[70] w-[340px] max-w-[calc(100vw-2rem)] max-h-[80vh] overflow-y-auto rounded-3xl border border-black/10 bg-white shadow-2xl p-4">
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm font-semibold text-slate-900">Gamification</p>
              <button onClick={() => setGamificationOpen(false)} className="text-slate-500 hover:text-slate-900"><X className="w-4 h-4" /></button>
            </div>
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-3 mb-3">
              <p className="text-xs text-slate-600">Level {gamification.level.level} · {gamification.level.name}</p>
              <p className="text-lg font-semibold text-slate-900 mt-0.5">{gamification.points} pts · 🔥 {gamification.currentStreak}</p>
              <Progress value={gamification.level.progressPct} className="h-2 mt-2 bg-amber-100" />
            </div>
            <div className="mb-3">
              <p className="text-xs font-semibold text-slate-700 mb-2">Challenges</p>
              <div className="space-y-2">
                {gamification.challenges.map((challenge) => (
                  <div key={challenge.key}>
                    <div className="flex items-center justify-between text-[11px] mb-1">
                      <span className="text-slate-700">{challenge.label}</span>
                      <span className="text-slate-500">{challenge.progress}/{challenge.target}</span>
                    </div>
                    <Progress value={Math.min(100, Math.round((challenge.progress / challenge.target) * 100))} className="h-1.5 bg-slate-100" />
                  </div>
                ))}
              </div>
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-700 mb-2">Top Performers</p>
              <div className="space-y-1.5">
                {gamification.leaderboard.slice(0, 5).map((row) => (
                  <div key={`${row.rank}-${row.user}`} className="rounded-lg bg-slate-50 px-2.5 py-2 text-xs flex items-center justify-between">
                    <span>#{row.rank} {row.user}</span><span className="font-semibold">{row.points} pts</span>
                  </div>
                ))}
              </div>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Mobile nav menu */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }}
            className="absolute top-full left-4 right-4 mt-2 p-4 glass-panel rounded-3xl flex flex-col gap-1 md:hidden shadow-xl">
            {navLinks.map((link) => (
              <a key={link.name} href={link.href} onClick={(e) => { handleNavLink(e, link.href); setIsMobileMenuOpen(false); }}
                className="px-4 py-3 text-base font-medium text-foreground hover:bg-secondary/50 rounded-xl transition-colors">{link.name}</a>
            ))}
            <div className="border-t border-black/5 mt-2 pt-3 flex flex-col gap-2">
              {user ? (
                <>
                  <Button onClick={() => { navigate("/account"); setIsMobileMenuOpen(false); }} className="w-full gap-2"><LayoutDashboard className="w-4 h-4" /> Dashboard</Button>
                  <button onClick={handleLogout} className="w-full text-sm text-rose-500 font-medium py-2 flex items-center justify-center gap-2 hover:bg-rose-50 rounded-xl transition-colors">
                    <LogOut className="w-4 h-4" /> Log Out
                  </button>
                </>
              ) : (
                <>
                  <Button onClick={() => { navigate("/signup"); setIsMobileMenuOpen(false); }} className="w-full gap-2"><UserPlus className="w-4 h-4" /> Sign Up</Button>
                  <button onClick={() => { navigate("/login"); setIsMobileMenuOpen(false); }} className="w-full text-sm font-medium text-muted-foreground py-2 flex items-center justify-center gap-2 hover:bg-secondary/40 rounded-xl transition-colors">
                    <LogIn className="w-4 h-4" /> Log In
                  </button>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}