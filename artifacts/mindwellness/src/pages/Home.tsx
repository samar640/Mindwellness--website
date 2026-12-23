import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useLocation } from "wouter";
import {
  ArrowRight, MessageSquare, CheckCircle2, Circle, ChevronDown, ChevronUp
} from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { BottomDock } from "@/components/layout/BottomDock";
import { Button } from "@/components/ui/button";

// ─── 30-DAY PLAN DATA ─────────────────────────────────────────────────────────

type PlanDay = {
  day:       number;
  theme:     string;
  wake:      string;
  morning:   string;
  meal:      string;
  exercise:  string;
  evening:   string;
  sleep:     string;
  focus:     string; // one-line mental focus for the day
};

const PLAN: PlanDay[] = [
  // WEEK 1 — Foundation
  { day:1,  theme:"🌱 Begin",         wake:"6:30 AM", morning:"5 min stretch + glass of water",          meal:"Oatmeal with berries & honey",         exercise:"15 min walk outdoors",              evening:"Journaling — write 3 things you want to feel",    sleep:"10:00 PM", focus:"Start small. Show up." },
  { day:2,  theme:"💧 Hydrate",       wake:"6:30 AM", morning:"Drink 500ml water before phone",          meal:"Greek yogurt + banana + nuts",          exercise:"20 min walk",                       evening:"Read for 20 min, no screens after 9pm",           sleep:"10:00 PM", focus:"Water is the first medicine." },
  { day:3,  theme:"🌬️ Breathe",      wake:"6:30 AM", morning:"Box breathing — 4 rounds",                meal:"Eggs + whole grain toast + orange juice",exercise:"Yoga sun salutation × 5",            evening:"5 min meditation before sleep",                   sleep:"9:45 PM",  focus:"Your breath is always with you." },
  { day:4,  theme:"🎯 Focus",         wake:"6:15 AM", morning:"Write 3 priorities for the day",          meal:"Salmon + steamed greens + brown rice",  exercise:"30 min brisk walk",                 evening:"Review what you accomplished today",              sleep:"9:45 PM",  focus:"One thing done well beats ten done poorly." },
  { day:5,  theme:"🌿 Nourish",       wake:"6:15 AM", morning:"Herbal tea + 10 min quiet sitting",       meal:"Avocado toast + boiled eggs",           exercise:"20 min jog",                        evening:"Cook a healthy meal from scratch",                sleep:"9:30 PM",  focus:"Feed your body like it matters." },
  { day:6,  theme:"💪 Strength",      wake:"6:00 AM", morning:"10 push-ups + 10 squats + stretch",       meal:"Chicken + sweet potato + salad",        exercise:"30 min strength training",          evening:"Foam roll + legs up the wall pose",               sleep:"9:30 PM",  focus:"Build the body that holds your mind." },
  { day:7,  theme:"🛌 Rest",          wake:"7:00 AM", morning:"Sleep in — no alarm guilt",               meal:"Smoothie bowl + seeds + fruit",         exercise:"20 min gentle yoga",                evening:"Bath, candle, no phone — full rest night",        sleep:"9:00 PM",  focus:"Rest is productive." },

  // WEEK 2 — Build Momentum
  { day:8,  theme:"☀️ Routine",       wake:"6:15 AM", morning:"Same morning routine — consistency counts",meal:"Porridge + flaxseeds + berries",       exercise:"25 min walk + 10 min stretch",      evening:"Plan tomorrow the night before",                  sleep:"9:45 PM",  focus:"Routine removes resistance." },
  { day:9,  theme:"🧘 Stillness",     wake:"6:15 AM", morning:"10 min guided meditation",                meal:"Lentil soup + whole grain bread",       exercise:"30 min yoga flow",                  evening:"Write what's been worrying you — then let go",    sleep:"9:30 PM",  focus:"Stillness is not emptiness — it's clarity." },
  { day:10, theme:"🏃 Cardio",        wake:"6:00 AM", morning:"Dynamic warm-up 5 min",                   meal:"Tuna salad + quinoa + lemon",           exercise:"30 min run",                        evening:"Stretch 10 min + gratitude list",                 sleep:"9:30 PM",  focus:"Move the body, move the mood." },
  { day:11, theme:"📖 Learn",         wake:"6:15 AM", morning:"Read 10 pages of a good book",            meal:"Stir-fried vegetables + tofu + rice",  exercise:"20 min walk + bodyweight circuit",  evening:"Listen to a wellness podcast",                    sleep:"9:45 PM",  focus:"A mind fed well thinks well." },
  { day:12, theme:"🌊 Flow",          wake:"6:15 AM", morning:"Cold water face wash + deep breaths",     meal:"Buddha bowl — grains, greens, protein",exercise:"35 min jog",                        evening:"Free write — no rules, just thoughts",            sleep:"9:30 PM",  focus:"Let things move through you." },
  { day:13, theme:"🤝 Connect",       wake:"6:30 AM", morning:"Message someone you appreciate",          meal:"Home-cooked family meal",               exercise:"Walk with a friend or family",       evening:"Phone-free dinner + conversation",                sleep:"9:45 PM",  focus:"Connection is healing." },
  { day:14, theme:"🏆 Celebrate",     wake:"7:00 AM", morning:"Reflect on 2 weeks — write progress",    meal:"Your favourite healthy meal",           exercise:"Active rest — dance, swim, play",   evening:"Do something purely joyful",                      sleep:"9:30 PM",  focus:"Two weeks in. You are doing it." },

  // WEEK 3 — Deepen
  { day:15, theme:"🔥 Intensity",     wake:"6:00 AM", morning:"5 min jump rope or jumping jacks",        meal:"Protein-rich breakfast — eggs + beans", exercise:"40 min run or HIIT",                evening:"Ice bath or cold shower",                         sleep:"9:15 PM",  focus:"Push past the comfortable." },
  { day:16, theme:"🎨 Create",        wake:"6:15 AM", morning:"Draw, doodle, or write freely for 10 min",meal:"Colourful veggie omelette",             exercise:"30 min walk in nature",             evening:"Creative hobby — music, art, writing",            sleep:"9:30 PM",  focus:"Creativity heals what logic cannot." },
  { day:17, theme:"⚡ Energy",        wake:"6:00 AM", morning:"No caffeine before 9am — hydrate first",  meal:"Green smoothie + whole grain wrap",     exercise:"45 min cycling or brisk walk",      evening:"Magnesium supplement + chamomile tea",            sleep:"9:15 PM",  focus:"Energy is earned, not borrowed." },
  { day:18, theme:"🧠 Mental",        wake:"6:15 AM", morning:"Puzzles or brain exercise 10 min",        meal:"Walnuts + blueberries + oats",          exercise:"25 min jog + core workout",         evening:"Mindfulness app or breathing exercise",           sleep:"9:30 PM",  focus:"Train the mind like a muscle." },
  { day:19, theme:"🌙 Evening Ritual",wake:"6:15 AM", morning:"Set an intention for the day out loud",   meal:"Light soup + whole grain bread",        exercise:"Yoga nidra or yin yoga 30 min",     evening:"Gratitude journal + 4-7-8 breathing",             sleep:"9:00 PM",  focus:"How you end the day shapes tomorrow." },
  { day:20, theme:"💚 Self-Love",     wake:"6:30 AM", morning:"Positive affirmations in the mirror",     meal:"Treat yourself to a nourishing brunch", exercise:"Leisurely walk — no pace pressure", evening:"Skincare, self-care, full rest",                   sleep:"9:00 PM",  focus:"You deserve the care you give others." },
  { day:21, theme:"🌟 Review",        wake:"6:30 AM", morning:"Review your journey journal so far",      meal:"Smoothie packed with greens + protein", exercise:"30 min swim or active yoga",        evening:"Set goals for the final 9 days",                  sleep:"9:30 PM",  focus:"Progress, not perfection." },

  // WEEK 4 — Master
  { day:22, theme:"⏰ Discipline",    wake:"5:45 AM", morning:"Early rise — prove you can do it",        meal:"High-protein breakfast — chicken + eggs",exercise:"45 min full body workout",          evening:"Prepare tomorrow's meals tonight",                sleep:"9:15 PM",  focus:"Discipline is freedom in disguise." },
  { day:23, theme:"🌈 Gratitude",     wake:"6:00 AM", morning:"Write 10 things you are grateful for",   meal:"Rainbow salad — every colour",          exercise:"30 min run",                        evening:"Call someone and express gratitude",              sleep:"9:30 PM",  focus:"Gratitude turns what you have into enough." },
  { day:24, theme:"🏋️ Challenge",    wake:"5:45 AM", morning:"Cold shower — full 60 seconds",           meal:"Tuna + brown rice + steamed broccoli",  exercise:"Personal best attempt — run farther",evening:"Recovery stretch 15 min",                        sleep:"9:15 PM",  focus:"Your limit is further than you think." },
  { day:25, theme:"🌿 Detox",        wake:"6:15 AM", morning:"Warm lemon water + no sugar all day",     meal:"Clean eating — whole foods only",       exercise:"40 min walk + light yoga",          evening:"Digital detox after 7pm",                         sleep:"9:00 PM",  focus:"Clear the noise to hear yourself." },
  { day:26, theme:"💫 Vision",        wake:"6:15 AM", morning:"Visualise your ideal day for 5 min",     meal:"Brain food — salmon, greens, berries",  exercise:"35 min jog",                        evening:"Create a vision board or write your future self", sleep:"9:15 PM",  focus:"See it before you live it." },
  { day:27, theme:"🤲 Give",          wake:"6:30 AM", morning:"Do one kind thing before 9am",            meal:"Cook and share food with someone",      exercise:"Walk with someone who needs company",evening:"Volunteer or help a neighbour",                  sleep:"9:30 PM",  focus:"Giving is the fastest way to feel good." },
  { day:28, theme:"🧘 Integration",   wake:"6:15 AM", morning:"Meditate 15 min — longest yet",           meal:"Balanced plate — protein, carb, fat, greens",exercise:"Yoga flow 40 min",             evening:"Write everything you've learned this month",      sleep:"9:00 PM",  focus:"Let it all come together." },
  { day:29, theme:"🎯 Final Push",    wake:"5:45 AM", morning:"Your hardest workout of the month",       meal:"High-energy meal — your best fuel",     exercise:"45 min run or full-body HIIT",      evening:"Reflect on who you were on Day 1",                sleep:"9:00 PM",  focus:"The finish line is tomorrow." },
  { day:30, theme:"🏅 Complete",      wake:"6:00 AM", morning:"Sunrise watch — just be present",         meal:"Celebratory healthy feast",             exercise:"Joyful movement — whatever you love",evening:"Write a letter to your future self",             sleep:"9:30 PM",  focus:"You did it. Now make it your lifestyle." },
];

const WEEK_LABELS = ["Week 1 — Foundation", "Week 2 — Build Momentum", "Week 3 — Deepen", "Week 4 — Master"];

// ─── COMPONENT ────────────────────────────────────────────────────────────────

export default function Home() {
  const [, navigate]    = useLocation();
  const [expandedWeek,  setExpandedWeek]  = useState<number | null>(0);
  const [completedDays, setCompletedDays] = useState<number[]>(() => {
    try {
      return JSON.parse(localStorage.getItem("mw_plan_completed") || "[]");
    } catch { return []; }
  });

  useEffect(() => { window.scrollTo(0, 0); }, []);

  const toggleDay = (day: number) => {
    const updated = completedDays.includes(day)
      ? completedDays.filter((d) => d !== day)
      : [...completedDays, day];
    setCompletedDays(updated);
    localStorage.setItem("mw_plan_completed", JSON.stringify(updated));
  };

  const weekDays = (weekIndex: number) =>
    PLAN.slice(weekIndex * 7, weekIndex * 7 + 7);

  return (
    <main className="min-h-screen bg-background flex flex-col pb-52 relative">
      <Navbar />

      {/* ── Hero ───────────────────────────────────────────────────────────── */}
      <section className="relative pt-32 pb-10">
        <div className="max-w-5xl mx-auto px-4 text-center">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <h1 className="text-4xl md:text-6xl font-display font-medium mb-4">
              Cultivate a tranquil mind.
            </h1>
            <div className="flex gap-3 justify-center">
              <Button size="lg" onClick={() => navigate("/journey")}>
                Begin Journey <ArrowRight className="ml-2 w-4 h-4" />
              </Button>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ── 30-Day Wellness Plan ───────────────────────────────────────────── */}
      <section className="py-16 bg-white">
        <div className="max-w-4xl mx-auto px-4">

          {/* Header */}
          <div className="text-center mb-12">
            <span className="inline-block bg-emerald-100 text-emerald-700 text-xs font-bold uppercase tracking-widest px-4 py-1.5 rounded-full mb-4">
              Proven Wellness Protocol
            </span>
            <h2 className="text-4xl font-bold text-slate-800 mb-3">
              Your 30-Day Reliable Plan
            </h2>
            <p className="text-slate-500 text-lg max-w-xl mx-auto">
              A complete daily blueprint — wake-up, meals, exercise, evening routine and a mental focus.
              Built for real people, not perfect ones.
            </p>
            {/* Progress bar */}
            <div className="mt-6 max-w-sm mx-auto">
              <div className="flex justify-between text-sm text-slate-500 mb-1">
                <span>{completedDays.length} days completed</span>
                <span>30 days total</span>
              </div>
              <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                <motion.div
                  className="h-full bg-gradient-to-r from-emerald-400 to-teal-500 rounded-full"
                  animate={{ width: `${(completedDays.length / 30) * 100}%` }}
                  transition={{ duration: 0.5 }}
                />
              </div>
            </div>
          </div>

          {/* Weeks */}
          <div className="space-y-4">
            {WEEK_LABELS.map((label, weekIndex) => {
              const isOpen = expandedWeek === weekIndex;
              const days   = weekDays(weekIndex);
              const doneInWeek = days.filter((d) => completedDays.includes(d.day)).length;

              return (
                <div key={weekIndex} className="border border-slate-200 rounded-2xl overflow-hidden shadow-sm">

                  {/* Week header — click to expand */}
                  <button
                    onClick={() => setExpandedWeek(isOpen ? null : weekIndex)}
                    className="w-full flex items-center justify-between px-6 py-4 bg-slate-50 hover:bg-slate-100 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-lg font-bold text-slate-800">{label}</span>
                      <span className="text-xs bg-emerald-100 text-emerald-700 font-semibold px-2.5 py-0.5 rounded-full">
                        {doneInWeek}/7 done
                      </span>
                    </div>
                    {isOpen
                      ? <ChevronUp className="w-5 h-5 text-slate-400" />
                      : <ChevronDown className="w-5 h-5 text-slate-400" />
                    }
                  </button>

                  {/* Days */}
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.3, ease: "easeInOut" }}
                        className="overflow-hidden"
                      >
                        <div className="divide-y divide-slate-100">
                          {days.map((d) => {
                            const done = completedDays.includes(d.day);
                            return (
                              <div
                                key={d.day}
                                className={`px-6 py-5 transition-colors ${done ? "bg-emerald-50/60" : "bg-white hover:bg-slate-50"}`}
                              >
                                {/* Day header */}
                                <div className="flex items-start justify-between gap-4 mb-4">
                                  <div className="flex items-center gap-3">
                                    <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white text-sm font-bold flex items-center justify-center flex-shrink-0">
                                      {d.day}
                                    </span>
                                    <div>
                                      <p className="font-bold text-slate-800 text-base">{d.theme}</p>
                                      <p className="text-xs text-slate-400 italic mt-0.5">"{d.focus}"</p>
                                    </div>
                                  </div>
                                  <button
                                    onClick={() => toggleDay(d.day)}
                                    className="flex-shrink-0 mt-1"
                                    title={done ? "Mark incomplete" : "Mark complete"}
                                  >
                                    {done
                                      ? <CheckCircle2 className="w-6 h-6 text-emerald-500" />
                                      : <Circle className="w-6 h-6 text-slate-300 hover:text-emerald-400 transition-colors" />
                                    }
                                  </button>
                                </div>

                                {/* Day schedule grid */}
                                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                                  {[
                                    { emoji: "⏰", label: "Wake up",  value: d.wake      },
                                    { emoji: "🌅", label: "Morning",  value: d.morning   },
                                    { emoji: "🥗", label: "Meal",     value: d.meal      },
                                    { emoji: "🏃", label: "Exercise", value: d.exercise  },
                                    { emoji: "🌙", label: "Evening",  value: d.evening   },
                                    { emoji: "😴", label: "Sleep",    value: d.sleep     },
                                  ].map((item) => (
                                    <div key={item.label} className="bg-slate-50 rounded-xl p-3">
                                      <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400 mb-1">
                                        {item.emoji} {item.label}
                                      </p>
                                      <p className="text-xs text-slate-700 leading-snug font-medium">
                                        {item.value}
                                      </p>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>

          {/* Bottom CTA */}
          <div className="mt-10 text-center">
            <p className="text-slate-400 text-sm mb-4">
              Track each day by tapping the circle. Your progress saves automatically.
            </p>
            <Button
              size="lg"
              onClick={() => navigate("/journey")}
              className="bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white px-8"
            >
              Start Day 1 Now <ArrowRight className="ml-2 w-4 h-4" />
            </Button>
          </div>
        </div>
      </section>

      <BottomDock />

      {/* ── Chat entry ─────────────────────────────────────────────────────── */}
      <div className="fixed bottom-24 right-6 z-[60]">
        <Button
          size="icon"
          onClick={() => navigate("/chat")}
          className="w-14 h-14 rounded-full shadow-xl"
          aria-label="Open chat with Lumi"
        >
          <MessageSquare />
        </Button>
      </div>
    </main>
  );
}