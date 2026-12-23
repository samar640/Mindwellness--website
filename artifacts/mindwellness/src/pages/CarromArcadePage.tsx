import { useEffect, useRef, useState } from "react";
import { Bot, CircleDot, RotateCcw, Timer, Trophy, User } from "lucide-react";
import { PageShell } from "@/components/layout/PageShell";
import { Button } from "@/components/ui/button";

type Mode = "self" | "computer";
type Difficulty = "easy" | "medium" | "hard";
type Kind = "black" | "yellow" | "queen" | "striker";
type Piece = { id: string; kind: Kind; x: number; y: number; vx: number; vy: number; active: boolean };

const SIZE = 660;
const PIECE_R = 12;
const STRIKER_R = 17;
const HOLE_R = 25;
const HOLES = [{ x: 44, y: 44 }, { x: 616, y: 44 }, { x: 44, y: 616 }, { x: 616, y: 616 }];

function createBoard(): Piece[] {
  const pieces: Piece[] = [];
  for (let i = 0; i < 10; i++) {
    const angle = (Math.PI * 2 * i) / 10 - Math.PI / 2;
    pieces.push({ id: `b-${i}`, kind: "black", x: 330 + Math.cos(angle) * 68, y: 330 + Math.sin(angle) * 68, vx: 0, vy: 0, active: true });
    pieces.push({ id: `y-${i}`, kind: "yellow", x: 330 + Math.cos(angle + Math.PI / 10) * 92, y: 330 + Math.sin(angle + Math.PI / 10) * 92, vx: 0, vy: 0, active: true });
  }
  pieces.push({ id: "queen", kind: "queen", x: 330, y: 330, vx: 0, vy: 0, active: true });
  pieces.push({ id: "striker", kind: "striker", x: 330, y: 552, vx: 0, vy: 0, active: true });
  return pieces;
}

export default function CarromArcadePage() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const piecesRef = useRef<Piece[]>(createBoard());
  const frameRef = useRef(0);
  const dragRef = useRef<{ x: number; y: number } | null>(null);
  const shotLockRef = useRef(false);
  const lastTapRef = useRef<{ time: number; x: number; y: number } | null>(null);
  const recenterJustHandledRef = useRef(false);

  const [mode, setMode] = useState<Mode>("self");
  const [difficulty, setDifficulty] = useState<Difficulty>("medium");
  const [running, setRunning] = useState(false);
  const [timeLeft, setTimeLeft] = useState(120);
  const [turn, setTurn] = useState<"user" | "computer">("user");
  const [userScore, setUserScore] = useState(0);
  const [computerScore, setComputerScore] = useState(0);
  const [best, setBest] = useState(() => Number(localStorage.getItem("mw_carrom_best") || 0));
  const [pendingQueen, setPendingQueen] = useState(false);
  const pendingQueenRef = useRef(false);
  const [message, setMessage] = useState("Choose a mode, then start a new match.");
  const [resetCountdown, setResetCountdown] = useState(20);

  const isMoving = () => piecesRef.current.some((p) => p.active && (Math.abs(p.vx) + Math.abs(p.vy) > 0.018));

  const resetStriker = (computer = false) => {
    const striker = piecesRef.current.find((p) => p.kind === "striker");
    if (!striker) return;
    striker.active = true;
    striker.vx = 0;
    striker.vy = 0;
    striker.x = 330;
    striker.y = computer ? 108 : 552;
  };

  const startMatch = (nextMode = mode) => {
    piecesRef.current = createBoard();
    shotLockRef.current = false;
    pendingQueenRef.current = false;
    setPendingQueen(false);
    setUserScore(0);
    setComputerScore(0);
    setTimeLeft(120);
    setTurn("user");
    setRunning(true);
    setMode(nextMode);
    setMessage(nextMode === "self" ? "Two-minute challenge started. Pull back on the striker." : `${difficulty[0].toUpperCase() + difficulty.slice(1)} computer match started.`);
    setResetCountdown(20);
  };

  useEffect(() => {
    if (!running || mode !== "self") return;
    const timer = window.setInterval(() => {
      setTimeLeft((v) => {
        if (v <= 1) {
          window.clearInterval(timer);
          setRunning(false);
          setUserScore((score) => {
            if (score > best) { setBest(score); localStorage.setItem("mw_carrom_best", String(score)); }
            return score;
          });
          setMessage("Time complete. Your best score has been updated.");
          return 0;
        }
        return v - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [running, mode, best]);

  useEffect(() => {
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min((now - last) / 16.67, 2);
      last = now;
      updatePhysics(dt);
      drawBoard();
      frameRef.current = requestAnimationFrame(loop);
    };
    frameRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frameRef.current);
  }, [mode, running, turn, difficulty]);

  useEffect(() => {
    if (!running || mode !== "computer" || turn !== "computer" || isMoving()) return;
    const timer = window.setTimeout(computerShot, difficulty === "easy" ? 950 : difficulty === "medium" ? 650 : 380);
    return () => window.clearTimeout(timer);
  }, [turn, running, mode, difficulty]);

  useEffect(() => {
    if (!running || mode !== "self") return;
    const resetTimer = window.setInterval(() => {
      setResetCountdown((remaining) => {
        if (remaining <= 1) {
          resetStriker(false);
          shotLockRef.current = false;
          setMessage("20-second reset: striker returned to center.");
          return 20;
        }
        return remaining - 1;
      });
    }, 1000);
    return () => window.clearInterval(resetTimer);
  }, [running, mode]);

  const radius = (p: Piece) => p.kind === "striker" ? STRIKER_R : PIECE_R;

  const pocket = (p: Piece) => {
    if (!p.active) return;
    p.active = false;
    p.vx = 0; p.vy = 0;

    if (p.kind === "striker") {
      if (turn === "user") setUserScore((s) => Math.max(0, s - 10));
      else setComputerScore((s) => Math.max(0, s - 10));
      setMessage("Striker pocketed — 10 points deducted.");
      window.setTimeout(() => resetStriker(turn === "computer"), 300);
      return;
    }

    if (p.kind === "queen") {
      pendingQueenRef.current = true;
      setPendingQueen(true);
      setMessage("Queen pocketed. Pocket one more piece to cover it and earn 50.");
      return;
    }

    const points = p.kind === "yellow" ? 20 : 10;
    if (turn === "user") setUserScore((s) => s + points + (pendingQueenRef.current ? 50 : 0));
    else setComputerScore((s) => s + points + (pendingQueenRef.current ? 50 : 0));

    if (pendingQueenRef.current) {
      pendingQueenRef.current = false;
      setPendingQueen(false);
      setMessage(`Queen covered! ${points + 50} points awarded for this turn.`);
    } else setMessage(`${p.kind === "yellow" ? "Yellow" : "Black"} pocketed: +${points}.`);
  };

  const collide = (a: Piece, b: Piece) => {
    if (!a.active || !b.active) return;
    const dx = b.x - a.x, dy = b.y - a.y;
    const dist = Math.hypot(dx, dy) || 0.001;
    const min = radius(a) + radius(b);
    if (dist >= min) return;
    const nx = dx / dist, ny = dy / dist;
    const overlap = min - dist;
    a.x -= nx * overlap * 0.5; a.y -= ny * overlap * 0.5;
    b.x += nx * overlap * 0.5; b.y += ny * overlap * 0.5;
    const relative = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
    if (relative >= 0) return;
    const impulse = -relative * 0.92;
    a.vx -= impulse * nx; a.vy -= impulse * ny;
    b.vx += impulse * nx; b.vy += impulse * ny;
  };

  const updatePhysics = (dt: number) => {
    const pieces = piecesRef.current;
    for (const p of pieces) {
      if (!p.active) continue;
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.vx *= Math.pow(0.994, dt); p.vy *= Math.pow(0.994, dt);
      if (Math.abs(p.vx) < 0.012) p.vx = 0;
      if (Math.abs(p.vy) < 0.012) p.vy = 0;

      const r = radius(p);
      if (p.x - r < 34) { p.x = 34 + r; p.vx = Math.abs(p.vx) * 0.72; }
      if (p.x + r > 626) { p.x = 626 - r; p.vx = -Math.abs(p.vx) * 0.72; }
      if (p.y - r < 34) { p.y = 34 + r; p.vy = Math.abs(p.vy) * 0.72; }
      if (p.y + r > 626) { p.y = 626 - r; p.vy = -Math.abs(p.vy) * 0.72; }

      for (const h of HOLES) if (Math.hypot(p.x - h.x, p.y - h.y) < HOLE_R - 3) { pocket(p); break; }
    }
    for (let i = 0; i < pieces.length; i++) for (let j = i + 1; j < pieces.length; j++) collide(pieces[i], pieces[j]);

    if (running && shotLockRef.current && !isMoving()) {
      shotLockRef.current = false;
      resetStriker(turn === "computer");
      setMessage("Board ready — reposition along the baseline and strike.");
      if (mode === "computer") setTurn((t) => t === "user" ? "computer" : "user");
    }

    if (mode === "computer" && running && piecesRef.current.filter((p) => p.kind !== "striker" && p.active).length === 0) {
      setRunning(false); setMessage("Board complete. The match is finished.");
    }
  };

  const drawBoard = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d"); if (!ctx) return;
    ctx.clearRect(0, 0, SIZE, SIZE);

    const wood = ctx.createLinearGradient(0, 0, SIZE, SIZE);
    wood.addColorStop(0, "#e3b979"); wood.addColorStop(0.5, "#c9934e"); wood.addColorStop(1, "#a96d32");
    ctx.fillStyle = wood; ctx.fillRect(0, 0, SIZE, SIZE);

    ctx.fillStyle = "#5d351d"; ctx.fillRect(18, 18, 624, 624);
    ctx.fillStyle = "#d3a368"; ctx.fillRect(34, 34, 592, 592);
    ctx.strokeStyle = "#7a4a28"; ctx.lineWidth = 4; ctx.strokeRect(34, 34, 592, 592);

    ctx.strokeStyle = "#6e3f20"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(110, 82); ctx.lineTo(550, 82); ctx.moveTo(110, 578); ctx.lineTo(550, 578); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(82, 110); ctx.lineTo(82, 550); ctx.moveTo(578, 110); ctx.lineTo(578, 550); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(110, 552); ctx.lineTo(550, 552); ctx.moveTo(110, 108); ctx.lineTo(550, 108); ctx.strokeStyle = "rgba(73,45,28,.78)"; ctx.lineWidth = 3; ctx.stroke();

    ctx.strokeStyle = "#8a5a32"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(330, 330, 84, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(330, 330, 48, 0, Math.PI * 2); ctx.stroke();

    for (const h of HOLES) {
      ctx.beginPath(); ctx.arc(h.x, h.y, HOLE_R + 5, 0, Math.PI * 2); ctx.fillStyle = "#4a2c1a"; ctx.fill();
      ctx.beginPath(); ctx.arc(h.x, h.y, HOLE_R, 0, Math.PI * 2); ctx.fillStyle = "#090806"; ctx.fill();
      ctx.beginPath(); ctx.arc(h.x - 7, h.y - 7, 5, 0, Math.PI * 2); ctx.fillStyle = "rgba(255,255,255,.12)"; ctx.fill();
    }

    for (const p of piecesRef.current) {
      if (!p.active) continue;
      ctx.beginPath(); ctx.arc(p.x, p.y, radius(p), 0, Math.PI * 2);
      ctx.fillStyle = p.kind === "black" ? "#17191b" : p.kind === "yellow" ? "#edbc32" : p.kind === "queen" ? "#a21f49" : "#f7f4df";
      ctx.shadowColor = "rgba(0,0,0,.28)"; ctx.shadowBlur = 5; ctx.shadowOffsetY = 3; ctx.fill(); ctx.shadowColor = "transparent";
      ctx.strokeStyle = p.kind === "striker" ? "#83a9bf" : "#5d3b24"; ctx.lineWidth = 2; ctx.stroke();
      ctx.beginPath(); ctx.arc(p.x, p.y, p.kind === "striker" ? 7 : 4, 0, Math.PI * 2); ctx.fillStyle = p.kind === "striker" ? "#4c7185" : "rgba(255,255,255,.25)"; ctx.fill();
    }

    if (dragRef.current && turn === "user") {
      const striker = piecesRef.current.find((p) => p.kind === "striker");
      if (striker?.active) {
        ctx.beginPath(); ctx.moveTo(striker.x, striker.y); ctx.lineTo(dragRef.current.x, dragRef.current.y);
        ctx.strokeStyle = "rgba(190,30,45,.95)"; ctx.lineWidth = 4; ctx.setLineDash([10, 7]); ctx.stroke(); ctx.setLineDash([]);
      }
    }
  };

  const pointFromEvent = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    return { x: (event.clientX - rect.left) * SIZE / rect.width, y: (event.clientY - rect.top) * SIZE / rect.height };
  };

  const onPointerDown = (event: React.PointerEvent<HTMLCanvasElement>) => {
    handleInstantRecenter(event);
    if (recenterJustHandledRef.current) {
      recenterJustHandledRef.current = false;
      dragRef.current = null;
      return;
    }
    if (!running || shotLockRef.current || (mode === "computer" && turn !== "user") || isMoving()) return;
    const point = pointFromEvent(event);
    const striker = piecesRef.current.find((p) => p.kind === "striker");
    if (!striker?.active) return;

    if (mode === "self" && point.y > 520 && point.y < 590) {
      striker.x = Math.max(110, Math.min(550, point.x));
      striker.y = 552;
    } else if (mode === "computer" && turn === "user" && point.y > 520 && point.y < 590) {
      striker.x = Math.max(110, Math.min(550, point.x));
      striker.y = 552;
    } else if (Math.hypot(point.x - striker.x, point.y - striker.y) >= 55) {
      return;
    }

    dragRef.current = point;
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const onPointerMove = (event: React.PointerEvent<HTMLCanvasElement>) => { if (dragRef.current) dragRef.current = pointFromEvent(event); };

  const shoot = (striker: Piece, targetX: number, targetY: number, powerLimit = 17) => {
    const dx = striker.x - targetX, dy = striker.y - targetY;
    const dist = Math.hypot(dx, dy) || 1;
    if (dist < 8) return;
    const power = Math.max(7.5, Math.min(powerLimit, dist / 8));
    striker.vx = dx / dist * power; striker.vy = dy / dist * power;
    shotLockRef.current = true;
  };

  const onPointerUp = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragRef.current) return;
    const striker = piecesRef.current.find((p) => p.kind === "striker");
    if (striker?.active) shoot(striker, pointFromEvent(event).x, pointFromEvent(event).y);
    dragRef.current = null;
  };

  const recenterStriker = (messageText = "Striker centered instantly. Reposition or pull back to shoot.") => {
    if (shotLockRef.current || isMoving()) return false;
    const striker = piecesRef.current.find((p) => p.kind === "striker");
    if (!striker) return false;
    striker.active = true;
    striker.vx = 0;
    striker.vy = 0;
    striker.x = 330;
    striker.y = mode === "computer" && turn === "computer" ? 108 : 552;
    dragRef.current = null;
    setMessage(messageText);
    return true;
  };

  const handleInstantRecenter = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (!running || shotLockRef.current || isMoving()) return;
    const point = pointFromEvent(event);
    const now = performance.now();
    const previous = lastTapRef.current;

    const isDoubleTap = previous
      ? now - previous.time < 420
        && Math.hypot(point.x - previous.x, point.y - previous.y) < 100
      : false;

    if (isDoubleTap) {
      event.preventDefault();
      recenterStriker("Striker recentered to the middle instantly.");
      lastTapRef.current = null;
      recenterJustHandledRef.current = true;
      return;
    }

    lastTapRef.current = { time: now, x: point.x, y: point.y };
  };

  const computerShot = () => {
    if (!running || isMoving()) return;
    const striker = piecesRef.current.find((p) => p.kind === "striker");
    if (!striker) return;
    resetStriker(true);
    const targets = piecesRef.current.filter((p) => p.active && p.kind !== "striker");
    if (!targets.length) { setRunning(false); setMessage("Board complete."); return; }

    let target = targets.find((p) => p.kind === "queen") ?? targets.sort((a, b) => {
      const da = Math.hypot(a.x - striker.x, a.y - striker.y); const db = Math.hypot(b.x - striker.x, b.y - striker.y); return da - db;
    })[0];
    const spread = difficulty === "easy" ? 90 : difficulty === "medium" ? 45 : 16;
    shoot(striker, target.x + (Math.random() - 0.5) * spread, target.y + (Math.random() - 0.5) * spread, difficulty === "hard" ? 9 : difficulty === "medium" ? 8 : 7);
  };

  return (
    <PageShell title="Classic Carrom" subtitle="A polished two-player-style carrom challenge with realistic pocket physics." icon={CircleDot}>
      <main className="mx-auto max-w-6xl px-4 pb-24">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex flex-wrap gap-2">
            <Button variant={mode === "self" ? "default" : "outline"} onClick={() => { if (!running) setMode("self"); }} className="gap-2"><User className="h-4 w-4" />Self • 2 Minutes</Button>
            <Button variant={mode === "computer" ? "default" : "outline"} onClick={() => { if (!running) setMode("computer"); }} className="gap-2"><Bot className="h-4 w-4" />Vs Computer</Button>
            {mode === "computer" && (["easy", "medium", "hard"] as Difficulty[]).map((level) => (
              <Button key={level} size="sm" variant={difficulty === level ? "default" : "outline"} onClick={() => { if (!running) setDifficulty(level); }} className="capitalize">{level}</Button>
            ))}
          </div>
          <div className="flex items-center gap-4 text-sm">
            <span className="font-bold">You: {userScore}</span>
            {mode === "computer" && <span className="font-bold">Computer: {computerScore}</span>}
            <span className="flex items-center gap-1 text-amber-600"><Trophy className="h-4 w-4" />Best: {best}</span>
          </div>
        </div>

        <div className="grid gap-5 lg:grid-cols-[660px_280px]">
          <canvas ref={canvasRef} width={SIZE} height={SIZE} onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} className="mx-auto w-full max-w-[660px] touch-none rounded-2xl border-[10px] border-[#6f4022] shadow-2xl" />
          <aside className="space-y-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <p className="text-xs font-bold uppercase tracking-widest text-slate-400">{mode === "self" ? "Remaining Time" : "Turn"}</p>
              {mode === "self" ? <p className="mt-1 text-4xl font-black">0:{String(timeLeft).padStart(2, "0")}</p> : <p className="mt-1 text-xl font-black">{turn === "user" ? "Your shot" : "Computer shot"}</p>}
              <p className="mt-3 text-sm leading-relaxed text-slate-600">{message}</p>
              {pendingQueen && <p className="mt-3 rounded-xl bg-pink-50 p-3 text-sm font-bold text-pink-700">Queen requires one cover piece.</p>}
              {mode === "self" && <p className="mt-2 inline-flex rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800">Center reset in {resetCountdown}s</p>}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Legend color="bg-slate-950" label="Black" points="+10" />
              <Legend color="bg-yellow-400" label="Yellow" points="+20" />
            </div>
            <Legend color="bg-pink-700" label="Queen" points="+50 when covered" />
            <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800"><strong>Striker penalty:</strong> −10 points.</div>
            <div className="flex gap-2">
              <Button onClick={() => startMatch(mode)} className="flex-1 gap-2"><RotateCcw className="h-4 w-4" />New Match</Button>
              <Button variant="outline" onClick={() => setRunning(false)}>Pause</Button>
            </div>
          </aside>
        </div>
      </main>
    </PageShell>
  );
}

function Legend({ color, label, points }: { color: string; label: string; points: string }) {
  return <div className="rounded-2xl border border-slate-200 bg-white p-3 text-center"><div className={`mx-auto mb-2 h-5 w-5 rounded-full ${color}`} /><p className="text-xs font-bold">{label}</p><p className="text-sm font-black">{points}</p></div>;
}
