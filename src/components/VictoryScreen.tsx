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
    { label: 'JUARA 1', bg: 'from-amber-400 via-yellow-400 to-amber-600', border: 'border-yellow-200', pct: 'h-[36%]', icon: <Crown className="w-7 h-7 xl:w-9 xl:h-9 text-yellow-200 drop-shadow" /> },
    { label: 'JUARA 2', bg: 'from-slate-300 via-slate-200 to-slate-500', border: 'border-white/70', pct: 'h-[27%]', icon: <Award className="w-6 h-6 xl:w-7 xl:h-7 text-slate-900" /> },
    { label: 'JUARA 3', bg: 'from-orange-500 via-amber-600 to-orange-800', border: 'border-orange-300', pct: 'h-[20%]', icon: <Award className="w-6 h-6 xl:w-7 xl:h-7 text-orange-100" /> },
    { label: 'JUARA 4', bg: 'from-indigo-500 via-slate-600 to-slate-800', border: 'border-slate-400/60', pct: 'h-[14%]', icon: <Sparkles className="w-5 h-5 xl:w-6 xl:h-6 text-sky-200" /> },
  ];

  // Visual podium ordering for dramatic effect
  const displayOrder = useMemo(() => {
    if (ranked.length === 1) return [ranked[0]];
    if (ranked.length === 2) return [ranked[0], ranked[1]];
    if (ranked.length === 3) return [ranked[1], ranked[0], ranked[2]];
    return [ranked[1], ranked[0], ranked[2], ranked[3]];
  }, [ranked]);

  const base = import.meta.env.BASE_URL;
  const heroWinSrc = `${base}assets/hero-win.png`;
  const heroLoseSrc = `${base}assets/hero-lose.png`;
  const heroIdleSrc = `${base}assets/hero.png`;

  return (
    <div className="relative w-full h-full flex flex-col items-center justify-between overflow-hidden bg-[radial-gradient(ellipse_at_top,_#1e1b4b_0%,_#0b1120_60%,_#050814_100%)] px-4 sm:px-6 py-3 xl:py-4 gap-2 safe-area-shell">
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
        <div className="inline-flex items-center gap-2 px-4 py-1 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-300 text-xs xl:text-sm font-black uppercase tracking-widest mb-1">
          <Crown className="w-4 h-4" />
          <span>{reasonText}</span>
        </div>
        <h1 className="text-2xl sm:text-3xl xl:text-5xl font-black tracking-tight bg-gradient-to-r from-amber-200 via-white to-sky-300 bg-clip-text text-transparent">
          PODIUM PEMENANG
        </h1>
        {ranked[0] && (
          <p className="text-xs sm:text-sm xl:text-lg font-bold text-slate-200 mt-0.5">
            {ranked.length === 1 && ranked[0].eliminated ? (
              <>Tetap semangat, <span className="text-sky-300 font-black">{ranked[0].name}</span>! Coba lagi pasti menang!</>
            ) : (
              <>Selamat kepada <span className="text-amber-300 font-black">{ranked[0].name}</span> ({ranked[0].biomeName})!</>
            )}
          </p>
        )}
      </div>

      {/* Podium Columns with LARGE Expressive Chibi Poses (Win / Sad / Cheer) */}
      <div className="relative z-10 flex-1 min-h-0 flex items-end justify-center gap-2.5 sm:gap-4 xl:gap-7 w-full max-w-6xl">
        {displayOrder.map((player) => {
          const rankIdx = ranked.findIndex((r) => r.id === player.id);
          const style = medalStyles[rankIdx] || medalStyles[3];
          const isWinner = rankIdx === 0 && !player.eliminated;
          const isSad =
            player.eliminated || (ranked.length >= 2 && rankIdx === ranked.length - 1 && !isWinner);
          const poseSrc = isWinner ? heroWinSrc : isSad ? heroLoseSrc : heroIdleSrc;

          const spriteSizeClass =
            ranked.length === 1
              ? 'w-44 h-44 sm:w-52 sm:h-52 xl:w-60 xl:h-60'
              : isWinner
              ? 'w-28 h-28 sm:w-36 sm:h-36 xl:w-48 xl:h-48'
              : 'w-24 h-24 sm:w-32 sm:h-32 xl:w-40 xl:h-40';

          return (
            <div
              key={player.id}
              className="flex flex-col items-center justify-end flex-1 max-w-[270px] h-full min-h-0 animate-pop-in"
              style={{ animationDelay: `${rankIdx * 90}ms` }}
            >
              {/* LARGE Expressive Chibi Hero Character above the player card */}
              <div className="relative shrink-0 mb-1 flex items-center justify-center">
                {isWinner && (
                  <div className="pointer-events-none absolute inset-0 rounded-full bg-amber-400/35 blur-2xl scale-110 animate-pulse" />
                )}

                {isWinner && (
                  <Crown className="absolute -top-3 left-1/2 -translate-x-1/2 w-7 h-7 xl:w-9 xl:h-9 text-yellow-300 fill-amber-400 drop-shadow-[0_0_10px_rgba(250,204,21,0.95)] animate-bounce z-20" />
                )}

                <img
                  src={poseSrc}
                  alt={player.name}
                  className={`relative z-10 ${spriteSizeClass} object-contain drop-shadow-[0_10px_16px_rgba(0,0,0,0.6)] ${
                    isWinner
                      ? 'animate-hero-cheer'
                      : isSad
                      ? 'animate-hero-sad'
                      : 'animate-float-slow'
                  }`}
                />

                {/* Cute Mood Pill */}
                <span
                  className={`absolute -bottom-1 left-1/2 -translate-x-1/2 z-20 px-2.5 py-0.5 rounded-full text-[9px] sm:text-[10px] xl:text-xs font-black uppercase tracking-wider whitespace-nowrap border shadow-md ${
                    isWinner
                      ? 'bg-amber-400 text-slate-950 border-yellow-100'
                      : isSad
                      ? 'bg-slate-800 text-sky-200 border-sky-400/50'
                      : 'bg-emerald-500 text-white border-emerald-200'
                  }`}
                >
                  {isWinner ? 'YEAY! JUARA!' : isSad ? 'HUHU.. COBA LAGI' : 'HEBAT!'}
                </span>
              </div>

              {/* Player Info Card */}
              <div
                className={`w-full shrink-0 rounded-2xl px-2.5 py-1.5 xl:px-3.5 xl:py-2.5 mb-1.5 border-2 text-center shadow-2xl backdrop-blur-sm ${
                  isWinner ? 'bg-slate-900/90 border-amber-300' : 'bg-slate-900/80 border-white/15'
                }`}
              >
                <div className="text-sm sm:text-base xl:text-xl font-black text-white leading-tight truncate">
                  {player.name}
                </div>
                <div
                  className="text-[10px] xl:text-xs font-bold mt-0.5 truncate"
                  style={{ color: player.accentColor }}
                >
                  {player.biomeName}
                </div>
                <div className="mt-1 pt-1 border-t border-white/10 flex items-center justify-center gap-2.5 text-[11px] xl:text-sm font-extrabold">
                  <span className="text-amber-300 flex items-center gap-1">
                    <Sparkles className="w-3 h-3 xl:w-3.5 xl:h-3.5" /> {player.kills}
                  </span>
                  <span className="text-orange-300 flex items-center gap-1">
                    <Flame className="w-3 h-3 xl:w-3.5 xl:h-3.5" /> x{player.maxCombo}
                  </span>
                </div>
              </div>

              {/* Podium Base */}
              <div
                className={`w-full ${style.pct} min-h-[44px] rounded-t-3xl bg-gradient-to-b ${style.bg} border-t-4 border-x-2 ${style.border} flex flex-col items-center justify-center shadow-2xl`}
              >
                <span className="text-lg sm:text-xl xl:text-3xl font-black text-slate-950/90 drop-shadow-sm leading-none">
                  #{rankIdx + 1}
                </span>
                <span className="text-[9px] xl:text-xs font-black uppercase tracking-wider text-slate-950/75 mt-0.5">
                  {style.label}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Action Buttons (always visible & shrink-0!) */}
      <div className="relative z-20 shrink-0 flex items-center justify-center gap-3 sm:gap-4 pt-1 pb-1">
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            soundEngine.unlock();
            soundEngine.playTap();
            onBackToMenu();
          }}
          className="numpad-btn px-6 xl:px-8 py-3 xl:py-3.5 rounded-2xl bg-gradient-to-b from-slate-600 to-slate-800 text-white text-sm sm:text-base xl:text-xl font-black flex items-center gap-2"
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
          className="numpad-btn px-7 xl:px-10 py-3 xl:py-3.5 rounded-2xl bg-gradient-to-b from-emerald-400 via-emerald-500 to-green-600 text-white text-sm sm:text-base xl:text-xl font-black flex items-center gap-2"
          style={{ ['--btn-shadow' as string]: '#065f46' }}
        >
          <RotateCcw className="w-5 h-5 xl:w-6 xl:h-6" />
          Main Lagi!
        </button>
      </div>
    </div>
  );
};
