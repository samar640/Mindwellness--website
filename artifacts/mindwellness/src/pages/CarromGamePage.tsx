import { useEffect, useRef, useState } from "react";
import { CircleDot, RotateCcw, Timer, Trophy } from "lucide-react";
import { PageShell } from "@/components/layout/PageShell";
import { Button } from "@/components/ui/button";

type Mode = "self";
type PieceKind = "black" | "yellow" | "queen" | "striker";
type Piece = { id: string; kind: PieceKind; x: number; y: number; vx: number; vy: number; active: boolean };

const SIZE = 660;
const HOLE_RADIUS = 24;
const PIECE_RADIUS = 12;
const STRIKER_RADIUS = 16;
const HOLES = [{ x: 48, y: 48 }, { x: 612, y: 48 }, { x: 48, y: 612 }, { x: 612, y: 612 }];
const BEST_KEY = "mw_carrom_self_best";

function makePieces(): Piece[] {
  const pieces: Piece[] = [];
  const blackPositions = [
    [330, 235], [270, 270], [390, 270], [250, 330], [410, 330],
    [270, 390], [390, 390], [330, 425], [330, 280], [330, 380],
  ];
  blackPositions.forEach(([x, y], i) => pieces.push({ id: `b${i}`, kind: "black", x, y, vx: 0, vy: 0, active: true }));

  const yellowPositions = [
    [330, 280], [355, 292], [378, 315], [388, 340], [378, 365], [355, 388],
    [330, 400], [305, 388], [282, 365], [272, 340],
  ];
  yellowPositions.forEach(([x, y], i) => pieces.push({ id: `y${i}`, kind: "yellow", x, y, vx: 0, vy: 0, active: true }));

  for (let i = 0; i < 10; i++) {
    const angle = (Math.PI * 2 * i) / 10 - Math.PI / 2;
    const blackRadius = i % 2 === 0 ? 82 : 64;
    pieces.push({ id: `b${i}`, kind: "black", x: 330 + Math.cos(angle) * blackRadius, y: 330 + Math.sin(angle) * blackRadius, vx: 0, vy: 0, active: true });

    const yellowAngle = angle + Math.PI / 10;
    const yellowRadius = i % 2 === 0 ? 64 : 82;
    pieces.push({ id: `y${i}`, kind: "yellow", x: 330 + Math.cos(yellowAngle) * yellowRadius, y: 330 + Math.sin(yellowAngle) * yellowRadius, vx: 0, vy: 0, active: true });
  }

  pieces.push({ id: "queen", kind: "queen", x: 330, y: 330, vx: 0, vy: 0, active: true });
  return pieces;
}

export default function CarromGamePage() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const piecesRef = useRef<Piece[]>([]);
  const animationRef = useRef<number>(0);
  const dragRef = useRef<{ x: number; y: number } | null>(null);
  const [mode] = useState<Mode>("self");
  const [running, setRunning] = useState(false);
  const [timeLeft, setTimeLeft] = useState(120);
  const [userScore, setUserScore] = useState(0);
  const [best, setBest] = useState(() => Number(localStorage.getItem(BEST_KEY) || 0));
  const [pendingQueen, setPendingQueen] = useState(false);
  const pendingQueenRef = useRef(false);
  const [message, setMessage] = useState("Choose a mode and start the board.");
  const [shotLocked, setShotLocked] = useState(false);

  const resetStriker = (forComputer = false) => {
    const striker = piecesRef.current.find((p) => p.kind === "striker");
    if (striker) {
      striker.active = true;
      striker.vx = 0;
      striker.vy = 0;
      striker.x = forComputer ? 330 : 330;
      striker.y = forComputer ? 115 : 545;
    }
  };

  const resetGame = () => {
    const regularPieces = makePieces();
    piecesRef.current = [
      ...regularPieces,
      { id: "striker", kind: "striker", x: 330, y: 545, vx: 0, vy: 0, active: true },
    ];
    setUserScore(0);
    setTimeLeft(120);
    setPendingQueen(false);
    pendingQueenRef.current = false;
    setShotLocked(false);
    setRunning(true);
    setMessage("Two-minute challenge started. Pull back from the striker and release toward a piece.");
  };

  useEffect(() => {
    if (!running || mode !== "self") return;
    const timer = window.setInterval(() => {
      setTimeLeft((time) => {
        if (time <= 1) {
          window.clearInterval(timer);
          setRunning(false);
          setUserScore((score) => {
            if (score > best) {
              setBest(score);
              localStorage.setItem(BEST_KEY, String(score));
            }
            return score;
          });
          setMessage("Time complete! Final score saved.");
          return 0;
        }
        return time - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [running, mode, best]);

  useEffect(() => {
    let last = performance.now();
    const animate = (now: number) => {
      const dt = Math.min((now - last) / 16.67, 2);
      last = now;
      updatePhysics(dt);
      draw();
      animationRef.current = requestAnimationFrame(animate);
    };
    animationRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animationRef.current);
  }, [mode, running]);

  const pieceRadius = (piece: Piece) => piece.kind === "striker" ? STRIKER_RADIUS : PIECE_RADIUS;

  const updatePhysics = (dt: number) => {
    const pieces = piecesRef.current;

    for (const piece of pieces) {
      if (!piece.active) continue;
      piece.x += piece.vx * dt;
      piece.y += piece.vy * dt;
      piece.vx *= Math.pow(0.993, dt);
      piece.vy *= Math.pow(0.993, dt);
      if (Math.abs(piece.vx) < 0.025) piece.vx = 0;
      if (Math.abs(piece.vy) < 0.025) piece.vy = 0;

      const radius = pieceRadius(piece);
      if (piece.x - radius < 20) { piece.x = 20 + radius; piece.vx = Math.abs(piece.vx) * 0.72; }
      if (piece.x + radius > 640) { piece.x = 640 - radius; piece.vx = -Math.abs(piece.vx) * 0.72; }
      if (piece.y - radius < 20) { piece.y = 20 + radius; piece.vy = Math.abs(piece.vy) * 0.72; }
      if (piece.y + radius > 640) { piece.y = 640 - radius; piece.vy = -Math.abs(piece.vy) * 0.72; }

      for (const hole of HOLES) {
        if (Math.hypot(piece.x - hole.x, piece.y - hole.y) < HOLE_RADIUS) {
          pocketPiece(piece);
          break;
        }
      }
    }

    for (let i = 0; i < pieces.length; i++) {
      for (let j = i + 1; j < pieces.length; j++) {
        collide(pieces[i], pieces[j]);
      }
    }

    const moving = pieces.some((piece) => piece.active && (Math.abs(piece.vx) > 0.04 || Math.abs(piece.vy) > 0.04));
    void moving;
  };

  const pocketPiece = (piece: Piece) => {
    if (!piece.active) return;
    piece.active = false;
    piece.vx = 0;
    piece.vy = 0;

    if (piece.kind === "striker") {
      setUserScore((score) => Math.max(0, score - 10));
      setMessage("Striker pocketed: 10 points deducted.");
      window.setTimeout(() => resetStriker(false), 250);
      return;
    }

    if (piece.kind === "queen") {
      pendingQueenRef.current = true;
      setPendingQueen(true);
      setMessage("Queen pocketed! Pocket one piece next to cover the queen for +50.");
      return;
    }

    const points = piece.kind === "yellow" ? 20 : 10;
    setUserScore((score) => score + points + (pendingQueenRef.current ? 50 : 0));

    if (pendingQueenRef.current) {
      pendingQueenRef.current = false;
      setPendingQueen(false);
      setMessage(`Queen covered! +50 bonus. ${piece.kind} piece also scored +${points}.`);
    } else {
      setMessage(`${piece.kind === "yellow" ? "Yellow" : "Black"} piece pocketed: +${points}.`);
    }
  };

  const collide = (a: Piece, b: Piece) => {
    if (!a.active || !b.active) return;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const distance = Math.hypot(dx, dy) || 0.001;
    const minDistance = pieceRadius(a) + pieceRadius(b);
    if (distance >= minDistance) return;

    const nx = dx / distance;
    const ny = dy / distance;
    const overlap = minDistance - distance;
    a.x -= nx * overlap * 0.5;
    a.y -= ny * overlap * 0.5;
    b.x += nx * overlap * 0.5;
    b.y += ny * overlap * 0.5;

    const relativeVelocity = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
    if (relativeVelocity > 0) return;
    const impulse = -relativeVelocity * 0.94;
    a.vx -= impulse * nx;
    a.vy -= impulse * ny;
    b.vx += impulse * nx;
    b.vy += impulse * ny;
  };

  const draw = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.clearRect(0, 0, SIZE, SIZE);
    ctx.fillStyle = "#c99a62";
    ctx.fillRect(0, 0, SIZE, SIZE);
    ctx.strokeStyle = "#6e4428";
    ctx.lineWidth = 18;
    ctx.strokeRect(24, 24, 612, 612);
    ctx.strokeStyle = "#9d6a3a";
    ctx.lineWidth = 4;
    ctx.strokeRect(52, 52, 556, 556);

    ctx.strokeStyle = "#3f2518";
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(330, 330, 78, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(330, 330, 48, 0, Math.PI * 2); ctx.stroke();

    HOLES.forEach((hole) => {
      ctx.beginPath(); ctx.arc(hole.x, hole.y, HOLE_RADIUS, 0, Math.PI * 2);
      ctx.fillStyle = "#17130f"; ctx.fill();
      ctx.beginPath(); ctx.arc(hole.x, hole.y, HOLE_RADIUS - 7, 0, Math.PI * 2);
      ctx.fillStyle = "#050505"; ctx.fill();
    });

    ctx.strokeStyle = "#784a2b";
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(95, 105); ctx.lineTo(565, 105); ctx.moveTo(95, 555); ctx.lineTo(565, 555); ctx.stroke();

    piecesRef.current.forEach((piece) => {
      if (!piece.active) return;
      ctx.beginPath(); ctx.arc(piece.x, piece.y, pieceRadius(piece), 0, Math.PI * 2);
      if (piece.kind === "black") ctx.fillStyle = "#171717";
      else if (piece.kind === "yellow") ctx.fillStyle = "#f1c40f";
      else if (piece.kind === "queen") ctx.fillStyle = "#a12a62";
      else ctx.fillStyle = "#f7f4e8";
      ctx.fill(); ctx.strokeStyle = "#4d3524"; ctx.lineWidth = 2; ctx.stroke();
      if (piece.kind === "striker") { ctx.beginPath(); ctx.arc(piece.x, piece.y, 7, 0, Math.PI * 2); ctx.fillStyle = "#86a6c7"; ctx.fill(); }
    });

    const drag = dragRef.current;
    const striker = piecesRef.current.find((p) => p.kind === "striker");
    if (drag && striker?.active) {
      ctx.beginPath(); ctx.moveTo(striker.x, striker.y); ctx.lineTo(drag.x, drag.y);
      ctx.strokeStyle = "rgba(220,38,38,.9)"; ctx.lineWidth = 4; ctx.setLineDash([8, 7]); ctx.stroke(); ctx.setLineDash([]);
    }
  };

  const canvasPoint = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    return { x: (event.clientX - rect.left) * (SIZE / rect.width), y: (event.clientY - rect.top) * (SIZE / rect.height) };
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (!running || shotLocked) return;
    const point = canvasPoint(event);
    const striker = piecesRef.current.find((p) => p.kind === "striker");
    if (striker?.active && Math.hypot(point.x - striker.x, point.y - striker.y) < 55) {
      dragRef.current = point;
      event.currentTarget.setPointerCapture(event.pointerId);
    }
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (dragRef.current) dragRef.current = canvasPoint(event);
  };

  const handlePointerUp = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragRef.current) return;
    const point = canvasPoint(event);
    const striker = piecesRef.current.find((p) => p.kind === "striker");
    if (striker?.active) {
      const dx = striker.x - point.x;
      const dy = striker.y - point.y;
      const distance = Math.hypot(dx, dy) || 1;
      if (distance < 8) { dragRef.current = null; return; }
      const power = Math.max(3.2, Math.min(8.5, distance / 18));
      striker.vx = (dx / distance) * power;
      striker.vy = (dy / distance) * power;
      setShotLocked(true);
      setMessage("Shot released — board settling.");
      window.setTimeout(() => {
        const moving = piecesRef.current.some((piece) => piece.active && (Math.abs(piece.vx) > 0.04 || Math.abs(piece.vy) > 0.04));
        if (!moving) {
          setShotLocked(false);
          resetStriker(false);
          setMessage("Striker reset. Choose your next controlled shot.");
        }
      }, 2200);
    }
    dragRef.current = null;
  };

  const handleModeChange = (newMode: Mode) => {
    if (running) {
      setMessage("Finish the current game first.");
      return;
    }
    setMode(newMode);
    setBest(() => Number(localStorage.getItem(BEST_KEY) || 0));
    setMessage(newMode === "self" ? "Two-minute challenge." : "Select difficulty for computer.");
  };

  const handleNewGame = () => resetGame();

  const handleResume = () => {
    setRunning(true);
    setMessage("Game resumed.");
  };

  const handlePause = () => {
    setRunning(false);
    setMessage("Game paused.");
  };

  const handleStop = () => {
    setRunning(false);
    setShotLocked(false);
    setMessage("Game stopped.");
    setUserScore(0);
    setTimeLeft(120);
  };

  return (
    <PageShell title="MindWellness Carrom" subtitle="Pocket pieces, cover the queen, and avoid the striker." icon={CircleDot}>
      <main className="mx-auto max-w-6xl px-4 pb-24">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex flex-wrap gap-2">
            <span className="inline-flex items-center rounded-lg bg-slate-900 px-4 py-2 text-xs font-bold text-white"><Timer className="mr-2 h-4 w-4" />Self • 2 Minutes</span>
            <span className="inline-flex items-center rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-800"><CircleDot className="mr-2 h-4 w-4" />Classic Challenge</span>
          </div>
          <div className="flex items-center gap-4 text-sm">
            <span className="font-bold text-slate-700">You: {userScore}</span>
            <span className="flex items-center gap-1 text-amber-600"><Trophy className="h-4 w-4" />Best: {best}</span>
          </div>
        </div>

        {mode === "computer" && (
          <div className="mb-3 flex items-center justify-center gap-2 text-xs font-bold uppercase tracking-widest text-slate-500">
            <User className="h-4 w-4" />{turn === "user" ? "Your turn" : "Computer turn"}
          </div>
        )}

        <div className="grid gap-5 lg:grid-cols-[660px_280px]">
          <canvas
            ref={canvasRef}
            width={SIZE}
            height={SIZE}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            className="mx-auto w-full max-w-[660px] touch-none rounded-xl border-8 border-amber-950 shadow-2xl"
          />

          <aside className="space-y-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <p className="mb-2 text-xs font-bold uppercase tracking-widest text-slate-400">Remaining Time</p>
              <p className="text-4xl font-black text-slate-900">0:{String(timeLeft).padStart(2, "0")}</p>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <ScoreBox color="bg-slate-950" label="Black" points="10" count="10" />
              <ScoreBox color="bg-yellow-400" label="Yellow" points="20" count="10" />
            </div>
            <ScoreBox color="bg-pink-700" label="Queen" points="50 after cover" count="1" />
            <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800"><strong>Striker penalty:</strong> −10 points.</div>

            <div className="flex flex-wrap gap-2">
              <Button onClick={handleNewGame} className="flex-1 gap-2"><RotateCcw className="h-4 w-4" />New Game</Button>
              {!running ? <Button variant="outline" onClick={handleResume}>Resume</Button> : <Button variant="outline" onClick={handlePause}>Pause</Button>}
              <Button variant="outline" onClick={handleStop}>Stop</Button>
            </div>
          </aside>
        </div>
      </main>
    </PageShell>
  );
}

function ScoreBox({ color, label, points, count }: { color: string; label: string; points: string; count: string }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-3 text-center">
      <div className={`mx-auto mb-2 h-5 w-5 rounded-full ${color}`} />
      <p className="text-xs font-bold text-slate-700">{label}</p>
      <p className="text-sm font-black text-slate-950">+{points}</p>
      <p className="text-xs text-slate-400">{count} piece(s)</p>
    </div>
  );
}
