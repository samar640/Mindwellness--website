import { useState, useRef, useEffect } from "react";
import { Music4, Play, Pause, Bird, Wind, Music } from "lucide-react";
import { PageShell } from "@/components/layout/PageShell";
import { Card } from "@/components/ui/card";

// ─── IMPORTANT ───────────────────────────────────────────────────────────────
// Your audio files MUST be in the PUBLIC folder, not inside src/pages.
// Move all .mp3 files to:  mindwellness/public/audio/
// That is the ONLY folder Vite serves as static files in the browser.
// ─────────────────────────────────────────────────────────────────────────────

const TRACKS = [
  { id: "Birds",    name: "Forest Birds",    file: "Birds.mp3",    icon: Bird  },
  { id: "BREEZE",   name: "Gentle Breeze",   file: "BREEZE.mp3",   icon: Wind  },
  { id: "Flute",    name: "Zen Flute",        file: "Flute.mp3",    icon: Music },
  { id: "Guitar",   name: "Acoustic Peace",   file: "Guitar.mp3",   icon: Music },
  { id: "Ukele",    name: "Happy Morning",    file: "Ukele.mp3",  icon: Music },
  { id: "NewFlute", name: "Celestial Flute",  file: "newflute.mp3", icon: Music },
  { id: "NewGuitar",name: "Midnight Strings", file: "newguitar.mp3",icon: Music },
  { id: "Piano",    name: "Morning Piano",    file: "piano.mp3",    icon: Music },
];

// Build a clean absolute URL for each track using Vite's BASE_URL.
// Result is always like:  /audio/Birds.mp3  (no double slashes)
function buildUrl(file: string): string {
  const base = (import.meta.env.BASE_URL ?? "/").replace(/\/$/, "");
  return `${base}/audio/${file}`;
}

export default function MusicPage() {
  const [activeId, setActiveId]   = useState<string>("");   // track ID, not URL
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);

  // Whenever activeId or isPlaying changes, command the audio element
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !activeId) return;

    const track = TRACKS.find((t) => t.id === activeId);
    if (!track) return;

    const url = buildUrl(track.file);

    // Only reload the src when the track actually changes
    if (audio.src !== window.location.origin + url && audio.getAttribute("src") !== url) {
      audio.src = url;
      audio.load();
    }

    if (isPlaying) {
      audio.play().catch(() => setIsPlaying(false));
    } else {
      audio.pause();
    }
  }, [activeId, isPlaying]);

  const handleToggle = (id: string) => {
    if (activeId === id) {
      // Same track → toggle play/pause
      setIsPlaying((prev) => !prev);
    } else {
      // New track → switch and auto-play
      setActiveId(id);
      setIsPlaying(true);
    }
  };

  return (
    <PageShell title="Music Therapy" icon={Music4}>
      <div className="max-w-5xl mx-auto px-4 grid grid-cols-1 md:grid-cols-3 gap-6 pb-20">
        {TRACKS.map((track) => {
          const isActive = activeId === track.id;
          const Icon = track.icon;

          return (
            <Card
              key={track.id}
              onClick={() => handleToggle(track.id)}
              className={`p-6 cursor-pointer border-2 transition-all duration-200 select-none ${
                isActive
                  ? "border-purple-500 bg-purple-50 shadow-lg"
                  : "border-slate-100 hover:border-purple-200 hover:bg-slate-50"
              }`}
            >
              <Icon className={`w-8 h-8 mb-2 ${isActive ? "text-purple-600" : "text-slate-400"}`} />
              <p className={`font-bold text-base ${isActive ? "text-purple-700" : "text-slate-700"}`}>
                {track.name}
              </p>
              <div className="mt-4 flex justify-end">
                {isActive && isPlaying
                  ? <Pause className="w-5 h-5 text-purple-600" />
                  : <Play  className="w-5 h-5 text-slate-400"  />
                }
              </div>
            </Card>
          );
        })}
      </div>

      {/* Single audio element — src is set imperatively in the effect above */}
      <audio ref={audioRef} loop className="hidden" />
    </PageShell>
  );
}