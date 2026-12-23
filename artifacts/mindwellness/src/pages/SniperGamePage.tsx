import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Crosshair, RotateCcw, Timer, Trophy, Target, ShieldAlert } from "lucide-react";
import { PageShell } from "@/components/layout/PageShell";
import { Button } from "@/components/ui/button";
import { useGamification } from "@/hooks/use-gamification";

type TargetKind = "zombie10" | "zombie15" | "animal20";
type GameTarget = { id: number; kind: TargetKind; x: number; y: number; scale: number };

const POINTS: Record<TargetKind, number> = { zombie10: 10, zombie15: 15, animal20: 20 };
const BEST_KEY = "mw_sniper_best_score";

function makeTargets(): GameTarget[] {
  const kinds: TargetKind[] = [
    ...Array<TargetKind>(10).fill("zombie10"),
    ...Array<TargetKind>(5).fill("zombie15"),
    ...Array<TargetKind>(5).fill("animal20"),
  ];
  return kinds.map((kind, id) => ({
    id,
    kind,
    x: 8 + Math.random() * 84,
    y: 22 + Math.random() * 58,
    scale: 0.82 + Math.random() * 0.28,
  })).sort(() => Math.random() - 0.5);
}

export default function SniperGamePage() {
  const [targets, setTargets] = useState<GameTarget[]>([]);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(120);
  const [running, setRunning] = useState(false);
  const [finished, setFinished] = useState(false);
  const [best, setBest] = useState(() => Number(localStorage.getItem(BEST_KEY) || 0));
  const { award } = useGamification();
  const rewardedRef = useRef(false);

  const startGame = () => {
    setTargets(makeTargets());
    setScore(0);
    setTimeLeft(120);
    setFinished(false);
    rewardedRef.current = false;
    setRunning(true);
  };

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => {
      setTimeLeft((value) => {
        if (value <= 1) {
          window.clearInterval(timer);
          setRunning(false);
          setFinished(true);
          return 0;
        }
        return value - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [running]);

  useEffect(() => {
    if (!running) return;
    const movement = window.setInterval(() => {
      setTargets((current) => current.map((target) => ({
        ...target,
        x: 8 + Math.random() * 84,
        y: 22 + Math.random() * 58,
      })));
    }, 850);
    return () => window.clearInterval(movement);
  }, [running]);

  useEffect(() => {
    if (!finished || rewardedRef.current) return;
    rewardedRef.current = true;

    if (score > best) {
      setBest(score);
      localStorage.setItem(BEST_KEY, String(score));
    }
    void award("sniper_game_complete", {
      score,
      eventKey: `sniper-${Date.now()}`,
    });
  }, [finished, score, award, best]);

  const shoot = (target: GameTarget) => {
    if (!running) return;
    setScore((value) => value + POINTS[target.kind]);
    setTargets((current) => current.filter((item) => item.id !== target.id));
  };

  const eliminated = 20 - targets.length;

  return (
    <PageShell title="Moscow Rooftop" icon={Crosshair}>
      <main className="mx-auto max-w-6xl px-4 pb-24">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex flex-wrap items-center gap-5">
            <Stat icon={<Timer className="h-4 w-4" />} label="Time" value={`0:${String(timeLeft).padStart(2, "0")}`} danger={timeLeft <= 20} />
            <Stat icon={<Target className="h-4 w-4" />} label="Score" value={String(score)} />
            <Stat icon={<Trophy className="h-4 w-4" />} label="Best" value={String(best)} />
            <Stat icon={<ShieldAlert className="h-4 w-4" />} label="Targets" value={`${eliminated}/20`} />
          </div>
          <Button onClick={startGame} className="gap-2 rounded-xl">
            <RotateCcw className="h-4 w-4" /> {running ? "Restart" : finished ? "Play Again" : "Start Mission"}
          </Button>
        </div>

        <div
          className="game-range relative h-[560px] overflow-hidden rounded-3xl border-4 border-slate-800 bg-slate-900 shadow-2xl"
          onContextMenu={(event) => event.preventDefault()}
        >
          <div className="absolute inset-0 bg-[linear-gradient(180deg,#8ba6be_0%,#c9d3dc_38%,#5a6874_39%,#303941_100%)]" />
          <div className="absolute left-0 right-0 top-[39%] h-[61%] bg-[linear-gradient(90deg,#26343d_0%,#3a4a55_20%,#252f36_20%,#252f36_41%,#495961_41%,#495961_62%,#26343d_62%,#26343d_82%,#4c5d65_82%)] opacity-95" />
          <div className="absolute left-[5%] top-[43%] h-28 w-[18%] border-4 border-slate-700 bg-slate-600">
            {Array.from({ length: 8 }).map((_, i) => <span key={i} className="m-2 inline-block h-5 w-5 bg-amber-100/50" />)}
          </div>
          <div className="absolute right-[8%] top-[42%] h-36 w-[22%] border-4 border-slate-700 bg-slate-500">
            {Array.from({ length: 12 }).map((_, i) => <span key={i} className="m-2 inline-block h-5 w-6 bg-sky-100/40" />)}
          </div>
          <div className="absolute bottom-0 left-0 right-0 h-[20%] border-t-8 border-slate-950 bg-[repeating-linear-gradient(90deg,#1d262b_0px,#1d262b_70px,#33454d_70px,#33454d_140px)]" />
          <div className="absolute left-[44%] top-[34%] text-[9px] font-bold uppercase tracking-[0.5em] text-white/70">Moscow • Emergency Zone</div>

          <div className="absolute bottom-6 left-1/2 h-32 w-20 -translate-x-1/2">
            <div className="absolute bottom-0 left-1/2 h-20 w-3 -translate-x-1/2 bg-slate-950" />
            <div className="absolute bottom-14 left-1/2 h-12 w-12 -translate-x-1/2 rounded-full bg-slate-950" />
            <div className="absolute bottom-20 left-1/2 h-2 w-24 -translate-x-1/2 rotate-[-8deg] rounded bg-slate-950" />
            <div className="absolute bottom-12 left-[58%] h-3 w-16 rotate-[-8deg] bg-slate-950" />
          </div>

          {targets.map((target) => (
            <motion.button
              key={target.id}
              aria-label={target.kind.startsWith("zombie") ? `Zombie worth ${POINTS[target.kind]} points` : `Wild animal worth ${POINTS[target.kind]} points`}
              animate={{ left: `${target.x}%`, top: `${target.y}%`, scale: target.scale }}
              transition={{ type: "spring", stiffness: 100, damping: 16 }}
              onClick={() => shoot(target)}
              className="absolute z-20 h-14 w-12 -translate-x-1/2 -translate-y-1/2 cursor-crosshair focus:outline-none"
            >
              {target.kind === "animal20" ? <AnimalTarget /> : <ZombieTarget premium={target.kind === "zombie15"} />}
            </motion.button>
          ))}

          {!running && !finished && (
            <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm">
              <div className="max-w-md rounded-3xl border border-white/10 bg-slate-950/90 p-8 text-center text-white shadow-2xl">
                <Crosshair className="mx-auto mb-4 h-12 w-12 text-cyan-300" />
                <h2 className="mb-2 text-3xl font-bold">Moscow Rooftop Mission</h2>
                <p className="mb-5 text-sm leading-relaxed text-slate-300">Eliminate 10 common zombies (+10), 5 elite zombies (+15), and 5 blue-black wild animals (+20) before two minutes end.</p>
                <Button onClick={startGame} size="lg" className="rounded-xl bg-cyan-500 text-slate-950 hover:bg-cyan-400">Start 2-Minute Game</Button>
              </div>
            </div>
          )}

          {finished && (
            <div className="absolute inset-0 z-40 flex items-center justify-center bg-slate-950/75 backdrop-blur-sm">
              <div className="rounded-3xl border border-white/10 bg-slate-950 p-8 text-center text-white shadow-2xl">
                <Trophy className="mx-auto mb-3 h-12 w-12 text-amber-300" />
                <h2 className="text-3xl font-bold">Mission Complete</h2>
                <p className="mt-2 text-slate-300">Final score: <strong className="text-white">{score}</strong></p>
                <p className="mb-5 text-sm text-cyan-300">Best score: {Math.max(best, score)}</p>
                <Button onClick={startGame} className="gap-2 rounded-xl"><RotateCcw className="h-4 w-4" /> Play Again</Button>
              </div>
            </div>
          )}
        </div>

        <div className="mt-4 grid grid-cols-3 gap-3 text-center">
          <ScoreCard color="bg-blue-950" title="Common Zombie" points="+10" count="10" />
          <ScoreCard color="bg-black" title="Elite Zombie" points="+15" count="5" />
          <ScoreCard color="bg-slate-700" title="Wild Animal" points="+20" count="5" />
        </div>
      </main>
    </PageShell>
  );
}

function Stat({ icon, label, value, danger = false }: { icon: React.ReactNode; label: string; value: string; danger?: boolean }) {
  return <div className="flex items-center gap-2"><span className={danger ? "text-rose-600" : "text-slate-500"}>{icon}</span><span className="text-xs font-bold uppercase tracking-wider text-slate-400">{label}</span><strong className={danger ? "text-rose-600" : "text-slate-900"}>{value}</strong></div>;
}

function ZombieTarget({ premium }: { premium: boolean }) {
  return <div className="relative h-full w-full drop-shadow-[0_5px_5px_rgba(0,0,0,.8)]"><div className={`absolute left-1/2 top-0 h-6 w-7 -translate-x-1/2 rounded-full ${premium ? "bg-black" : "bg-slate-950"}`} /><div className="absolute left-1/2 top-5 h-9 w-8 -translate-x-1/2 rounded-t-lg bg-blue-950" /><div className="absolute left-2 top-3 h-1.5 w-1.5 rounded-full bg-cyan-300" /><div className="absolute right-2 top-3 h-1.5 w-1.5 rounded-full bg-cyan-300" /><div className="absolute left-1/2 top-8 h-1 w-5 -translate-x-1/2 bg-slate-950" /><span className="absolute -right-3 -top-3 h-5 w-5 rounded-full border-2 border-cyan-300 text-[9px] font-black leading-4 text-cyan-300">{premium ? "15" : "10"}</span></div>;
}

function AnimalTarget() {
  return <div className="relative h-full w-full drop-shadow-[0_5px_5px_rgba(0,0,0,.8)]"><div className="absolute left-1/2 top-3 h-8 w-11 -translate-x-1/2 rounded-[50%] bg-slate-800" /><div className="absolute right-0 top-0 h-7 w-7 rounded-full bg-slate-950" /><div className="absolute right-1 top-1 h-2 w-2 rounded-full bg-cyan-300" /><div className="absolute left-2 top-7 h-2 w-2 rotate-[-35deg] rounded bg-slate-950" /><div className="absolute right-2 top-7 h-2 w-2 rotate-[35deg] rounded bg-slate-950" /><span className="absolute -right-3 -top-3 h-5 w-5 rounded-full border-2 border-cyan-300 text-[9px] font-black leading-4 text-cyan-300">20</span></div>;
}

function ScoreCard({ color, title, points, count }: { color: string; title: string; points: string; count: string }) {
  return <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm"><div className={`mx-auto mb-2 h-3 w-8 rounded-full ${color}`} /><p className="text-xs font-bold text-slate-700">{title}</p><p className="text-sm font-black text-slate-950">{points} points <span className="text-slate-400">• {count}</span></p></div>;
}
