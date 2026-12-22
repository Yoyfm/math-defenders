import React, { useMemo } from 'react';
import { Award, Crown, Flame, Home, RotateCcw, Sparkles } from 'lucide-react';
import { PlayerResult } from '../types';
import { soundEngine } from '../utils/audio';

interface VictoryScreenProps {
  results: PlayerResult[];
  reasonText: string;
  onPlayAgain: () => void;
  onBackToMenu: () => void;
}

const CONFETTI_COLORS = ['#38bdf8', '#34d399', '#c084fc', '#fb923c', '#facc15', '#f472b6', '#ffffff'];

export const VictoryScreen: React.FC<VictoryScreenProps> = ({
  results,
  reasonText,
  onPlayAgain,
  onBackToMenu,
}) => {
  const ranked = useMemo(() => {
    return [...results].sort((a, b) => {
      if (b.kills !== a.kills) return b.kills - a.kills;
      if (b.maxCombo !== a.maxCombo) return b.maxCombo - a.maxCombo;
      return b.hp - a.hp;
    });
  }, [results]);

  const confetti = useMemo(() => {
    return Array.from({ length: 42 }, (_, i) => ({
      id: i,
      left: `${(i * 2.4 + Math.random() * 2) % 100}%`,
      size: 7 + (i % 4) * 3,
      color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
      duration: `${2.8 + (i % 5) * 0.6}s`,
      delay: `${(i % 7) * 0.35}s`,
      isRound: i % 3 === 0,
    }));
  }, []);

  const medalStyles = [
    { label: 'JUARA 1', bg: 'from-amber-400 via-yellow-400 to-amber-600', border: 'border-yellow-200', pct: 'h-[58%]', icon: <Crown className="w-8 h-8 xl:w-10 xl:h-10 text-yellow-100 drop-shadow" /> },
    { label: 'JUARA 2', bg: 'from-slate-300 via-slate-200 to-slate-500', border: 'border-white/70', pct: 'h-[45%]', icon: <Award className="w-7 h-7 xl:w-8 xl:h-8 text-slate-900" /> },
    { label: 'JUARA 3', bg: 'from-orange-500 via-amber-600 to-orange-800', border: 'border-orange-300', pct: 'h-[35%]', icon: <Award className="w-7 h-7 xl:w-8 xl:h-8 text-orange-100" /> },
    { label: 'JUARA 4', bg: 'from-indigo-500 via-slate-600 to-slate-800', border: 'border-slate-400/60', pct: 'h-[26%]', icon: <Sparkles className="w-6 h-6 xl:w-7 xl:h-7 text-sky-200" /> },
  ];

  // Visual podium ordering for dramatic effect
  const displayOrder = useMemo(() => {
    if (ranked.length === 1) return [ranked[0]];
    if (ranked.length === 2) return [ranked[0], ranked[1]];
    if (ranked.length === 3) return [ranked[1], ranked[0], ranked[2]];
    return [ranked[1], ranked[0], ranked[2], ranked[3]];
  }, [ranked]);

  return (
    <div className="relative w-full h-full flex flex-col items-center justify-between overflow-hidden bg-[radial-gradient(ellipse_at_top,_#1e1b4b_0%,_#0b1120_60%,_#050814_100%)] px-4 sm:px-6 py-4 gap-3 safe-area-shell">
      {/* Confetti Layer */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {confetti.map((c) => (
          <div
            key={c.id}
            className="confetti-piece"
            style={{
              left: c.left,
              width: c.size,
              height: c.isRound ? c.size : c.size * 1.6,
              borderRadius: c.isRound ? '50%' : '3px',
              backgroundColor: c.color,
              animationDuration: c.duration,
              animationDelay: c.delay,
            }}
          />
        ))}
      </div>

      {/* Header */}
      <div className="relative z-10 shrink-0 text-center animate-pop-in">
        <div className="inline-flex items-center gap-2 px-4 py-1 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-300 text-xs xl:text-sm font-black uppercase tracking-widest mb-1.5">
          <Crown className="w-4 h-4" />
          <span>{reasonText}</span>
        </div>
        <h1 className="text-3xl xl:text-5xl font-black tracking-tight bg-gradient-to-r from-amber-200 via-white to-sky-300 bg-clip-text text-transparent">
          PODIUM PEMENANG
        </h1>
        {ranked[0] && (
          <p className="text-sm xl:text-lg font-bold text-slate-200 mt-0.5">
            Selamat kepada <span className="text-amber-300 font-black">{ranked[0].name}</span> ({ranked[0].biomeName})!
          </p>
        )}
      </div>

      {/* Podium Columns (flex-1 min-h-0 so buttons below never get pushed off-screen!) */}
      <div className="relative z-10 flex-1 min-h-0 flex items-end justify-center gap-4 xl:gap-7 w-full max-w-6xl">
        {displayOrder.map((player) => {
          const rankIdx = ranked.findIndex((r) => r.id === player.id);
          const style = medalStyles[rankIdx] || medalStyles[3];
          const isWinner = rankIdx === 0;

          return (
            <div
              key={player.id}
              className="flex flex-col items-center justify-end flex-1 max-w-[260px] h-full min-h-0 animate-pop-in"
              style={{ animationDelay: `${rankIdx * 90}ms` }}
            >
              {/* Player Card on Top of Podium */}
              <div
                className={`w-full shrink-0 rounded-2xl p-2.5 xl:p-4 mb-2 border-2 text-center shadow-2xl backdrop-blur-sm ${
                  isWinner ? 'bg-slate-900/90 border-amber-300 scale-[1.03]' : 'bg-slate-900/80 border-white/15'
                }`}
              >
                <div className="flex items-center justify-center mb-0.5">
                  {style.icon}
                </div>
                <div className="text-base xl:text-2xl font-black text-white leading-tight">
                  {player.name}
                </div>
                <div
                  className="text-[11px] xl:text-xs font-bold mt-0.5 truncate"
                  style={{ color: player.accentColor }}
                >
                  {player.biomeName}
                </div>
                <div className="mt-1.5 pt-1.5 border-t border-white/10 flex items-center justify-center gap-3 text-xs xl:text-sm font-extrabold">
                  <span className="text-amber-300 flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5" /> {player.kills} Kills
                  </span>
                  <span className="text-orange-300 flex items-center gap-1">
                    <Flame className="w-3.5 h-3.5" /> x{player.maxCombo}
                  </span>
                </div>
              </div>

              {/* Podium Base (scales proportionally to available height) */}
              <div
                className={`w-full ${style.pct} min-h-[54px] rounded-t-3xl bg-gradient-to-b ${style.bg} border-t-4 border-x-2 ${style.border} flex flex-col items-center justify-center shadow-2xl`}
              >
                <span className="text-xl xl:text-4xl font-black text-slate-950/90 drop-shadow-sm leading-none">
                  #{rankIdx + 1}
                </span>
                <span className="text-[10px] xl:text-sm font-black uppercase tracking-wider text-slate-950/75 mt-0.5">
                  {style.label}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Action Buttons (always visible & shrink-0!) */}
      <div className="relative z-20 shrink-0 flex items-center justify-center gap-4 pt-1 pb-1">
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            soundEngine.unlock();
            soundEngine.playTap();
            onBackToMenu();
          }}
          className="numpad-btn px-7 xl:px-8 py-3 xl:py-4 rounded-2xl bg-gradient-to-b from-slate-600 to-slate-800 text-white text-base xl:text-xl font-black flex items-center gap-2.5"
          style={{ ['--btn-shadow' as string]: '#0f172a' }}
        >
          <Home className="w-5 h-5 xl:w-6 xl:h-6" />
          Kembali ke Menu
        </button>

        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            soundEngine.unlock();
            soundEngine.playStart();
            onPlayAgain();
          }}
          className="numpad-btn px-8 xl:px-10 py-3 xl:py-4 rounded-2xl bg-gradient-to-b from-emerald-400 via-emerald-500 to-green-600 text-white text-base xl:text-xl font-black flex items-center gap-2.5"
          style={{ ['--btn-shadow' as string]: '#065f46' }}
        >
          <RotateCcw className="w-5 h-5 xl:w-6 xl:h-6" />
          Main Lagi!
        </button>
      </div>
    </div>
  );
};
