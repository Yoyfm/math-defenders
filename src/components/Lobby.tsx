import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  ChevronsLeft,
  ChevronsRight,
  Crosshair,
  Infinity as InfinityIcon,
  Maximize2,
  Minimize2,
  Pencil,
  Play,
  Shield,
  Sparkles,
  Swords,
  Timer,
  Trophy,
  User,
  Users,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import { DifficultyLevel, GameConfig, GameMode, OperationType, PlayerCount } from '../types';
import { soundEngine } from '../utils/audio';

interface LobbyProps {
  config: GameConfig;
  isFullscreen: boolean;
  onChangeConfig: (partial: Partial<GameConfig>) => void;
  onToggleFullscreen: () => void;
  onStartGame: () => void;
}

const SCHOOL_STORAGE_KEY = 'math_defenders_school_name';
const DEFAULT_SCHOOL_NAME = 'SD Negeri 172/III Pesisir Bukit';

const OPS: { id: OperationType; symbol: string; label: string }[] = [
  { id: 'add', symbol: '+', label: 'Tambah' },
  { id: 'sub', symbol: '−', label: 'Kurang' },
  { id: 'mul', symbol: '×', label: 'Kali' },
  { id: 'div', symbol: '÷', label: 'Bagi' },
  { id: 'mixed', symbol: '✦', label: 'Campur' },
];

const DIFFS: {
  id: DifficultyLevel;
  label: string;
  desc: string;
  activeCardClass: string;
  idleTint: string;
  iconColor: string;
}[] = [
  {
    id: 'easy',
    label: 'Mudah',
    desc: 'Angka kecil • Santai',
    activeCardClass: 'cyber-card-emerald',
    idleTint: 'border-emerald-500/30',
    iconColor: 'text-emerald-400',
  },
  {
    id: 'medium',
    label: 'Sedang',
    desc: 'Tantangan pas • Lincah',
    activeCardClass: 'cyber-card-amber',
    idleTint: 'border-amber-500/35',
    iconColor: 'text-amber-400',
  },
  {
    id: 'hard',
    label: 'Sulit',
    desc: 'Angka besar • Cepat',
    activeCardClass: 'cyber-card-crimson',
    idleTint: 'border-rose-500/35',
    iconColor: 'text-rose-400',
  },
];

const MODES: { id: GameMode; label: string; desc: string; icon: React.ReactNode }[] = [
  {
    id: 'endless',
    label: 'Endless',
    desc: 'Bertahan selama mungkin',
    icon: <InfinityIcon className="w-6 h-6 xl:w-8 xl:h-8" />,
  },
  {
    id: 'timer',
    label: 'Timer 2 Menit',
    desc: 'Kills terbanyak dalam 120d',
    icon: <Timer className="w-6 h-6 xl:w-8 xl:h-8" />,
  },
  {
    id: 'target',
    label: 'Target 15 Kills',
    desc: 'Siapa tercepat jadi juara!',
    icon: <Trophy className="w-6 h-6 xl:w-8 xl:h-8" />,
  },
];

const CyberPanelHeader: React.FC<{
  icon: React.ReactNode;
  title: string;
}> = ({ icon, title }) => (
  <div className="flex items-center justify-between gap-2 mb-2.5 xl:mb-3 shrink-0">
    <div className="flex items-center gap-2 shrink-0">
      {icon}
      <h2 className="text-xs sm:text-sm xl:text-lg font-black tracking-wider text-white uppercase drop-shadow">
        {title}
      </h2>
    </div>
    <div className="flex-1 flex items-center gap-1.5 mx-2 opacity-45">
      <div className="h-[1.5px] flex-1 bg-gradient-to-r from-sky-400/80 via-sky-400/30 to-transparent" />
      <div className="w-2 h-2 rounded-full border border-sky-400/70" />
      <div className="h-[1.5px] w-6 sm:w-10 bg-sky-400/50" />
    </div>
    <Crosshair className="w-4 h-4 text-sky-400/50 shrink-0" />
  </div>
);

export const Lobby: React.FC<LobbyProps> = ({
  config,
  isFullscreen,
  onChangeConfig,
  onToggleFullscreen,
  onStartGame,
}) => {
  const [schoolName, setSchoolName] = useState<string>(() => {
    try {
      return localStorage.getItem(SCHOOL_STORAGE_KEY) || DEFAULT_SCHOOL_NAME;
    } catch {
      return DEFAULT_SCHOOL_NAME;
    }
  });
  const [editingSchool, setEditingSchool] = useState<boolean>(false);
  const [draftSchool, setDraftSchool] = useState<string>(schoolName);

  useEffect(() => {
    try {
      localStorage.setItem(SCHOOL_STORAGE_KEY, schoolName);
    } catch {
      // ignore storage errors
    }
  }, [schoolName]);

  const tap = () => {
    soundEngine.unlock();
    soundEngine.playTap();
  };

  const openSchoolEditor = () => {
    tap();
    setDraftSchool(schoolName);
    setEditingSchool(true);
  };

  const saveSchoolName = (e?: React.FormEvent) => {
    e?.preventDefault();
    const cleaned = draftSchool.trim();
    if (cleaned) {
      setSchoolName(cleaned);
    }
    soundEngine.playTap();
    setEditingSchool(false);
  };

  return (
    <div className="relative w-full h-full flex flex-col justify-between overflow-hidden cyber-bg safe-area-shell select-none">
      {/* Subtle Hex Grid + Floating Ambient Math Symbols Backdrop */}
      <div className="pointer-events-none absolute inset-0 cyber-hex-pattern opacity-80" />
      <div className="pointer-events-none absolute inset-0 overflow-hidden opacity-20 font-black text-sky-300">
        <span className="absolute top-[11%] left-[70%] text-2xl rotate-12">△</span>
        <span className="absolute top-[16%] left-[77%] text-xl -rotate-12">∑</span>
        <span className="absolute top-[18%] left-[84%] text-2xl rotate-6">×</span>
        <span className="absolute bottom-[10%] left-[84%] text-2xl">3</span>
        <span className="absolute bottom-[8%] left-[93%] text-3xl -rotate-6">π</span>
        <span className="absolute bottom-[6%] left-[80%] text-xl">≥</span>
        <span className="absolute bottom-[12%] left-[28%] text-xl rotate-12">÷</span>
      </div>

      {/* TOP HEADER BAR */}
      <header className="relative z-10 flex items-center justify-between gap-2 sm:gap-4 px-4 sm:px-5 xl:px-8 pt-3 xl:pt-5 pb-2 shrink-0">
        <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0">
          <div className="relative w-10 h-10 sm:w-12 sm:h-12 xl:w-14 xl:h-14 shrink-0 flex items-center justify-center">
            <div className="absolute inset-0 rounded-2xl bg-sky-400/25 blur-md" />
            <img
              src={`${import.meta.env.BASE_URL}icons/icon.svg`}
              alt="Math Defenders"
              className="relative w-10 h-10 sm:w-12 sm:h-12 xl:w-14 xl:h-14 drop-shadow-[0_0_12px_rgba(56,189,248,0.65)]"
            />
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl sm:text-2xl xl:text-4xl font-black tracking-tight leading-none truncate">
                <span className="bg-gradient-to-b from-cyan-200 via-sky-400 to-blue-500 bg-clip-text text-transparent drop-shadow-[0_0_14px_rgba(56,189,248,0.5)]">
                  MATH{' '}
                </span>
                <span className="bg-gradient-to-b from-amber-100 via-amber-300 to-orange-500 bg-clip-text text-transparent drop-shadow-[0_0_14px_rgba(251,191,36,0.45)]">
                  DEFENDERS
                </span>
              </h1>
              <span className="hidden sm:inline-block px-2.5 py-0.5 text-[10px] xl:text-xs font-black uppercase tracking-widest text-cyan-200 bg-cyan-950/70 border border-cyan-400/55 shadow-[0_0_12px_rgba(34,211,238,0.3)] rounded-md">
                SMARTBOARD & ANDROID
              </span>
            </div>
            <p className="text-[11px] sm:text-xs xl:text-sm text-slate-300/85 font-semibold mt-0.5 truncate">
              Arena Pertempuran Matematika • 100% Offline PWA
            </p>
          </div>
        </div>

        {/* Right Utility Buttons */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              const nextMuted = !config.muted;
              soundEngine.setMuted(nextMuted);
              if (!nextMuted) {
                soundEngine.unlock();
                soundEngine.playTap();
              }
              onChangeConfig({ muted: nextMuted });
            }}
            className="cyber-card px-3 sm:px-4 py-2 xl:py-2.5 flex items-center gap-2 text-slate-100 font-bold text-xs xl:text-sm hover:border-sky-400/60 active:scale-95"
            aria-label="Toggle suara"
          >
            {config.muted ? (
              <VolumeX className="w-4 h-4 xl:w-5 xl:h-5 text-rose-400" />
            ) : (
              <Volume2 className="w-4 h-4 xl:w-5 xl:h-5 text-cyan-300" />
            )}
            <span className="hidden md:inline">{config.muted ? 'Suara Mati' : 'Suara Aktif'}</span>
          </button>

          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              tap();
              onToggleFullscreen();
            }}
            className="cyber-card px-3 sm:px-4 py-2 xl:py-2.5 flex items-center gap-2 text-slate-100 font-bold text-xs xl:text-sm hover:border-sky-400/60 active:scale-95"
            aria-label="Toggle fullscreen"
          >
            {isFullscreen ? (
              <Minimize2 className="w-4 h-4 xl:w-5 xl:h-5 text-amber-300" />
            ) : (
              <Maximize2 className="w-4 h-4 xl:w-5 xl:h-5 text-cyan-300" />
            )}
            <span className="hidden md:inline">{isFullscreen ? 'Keluar' : 'Fullscreen'}</span>
          </button>
        </div>
      </header>

      {/* MAIN ADAPTIVE SETTINGS AREA: Scrollable vertical stack on Android phone, locked 2x2 HUD on Smartboard/Desktop (lg:) */}
      <main className="relative z-10 flex-1 min-h-0 lobby-scroll px-4 sm:px-5 xl:px-8 py-2 xl:py-3">
        <div className="w-full lg:h-full flex flex-col lg:grid lg:grid-cols-12 lg:grid-rows-2 gap-3 xl:gap-5">
          {/* TOP-LEFT: JUMLAH PEMAIN (1, 2, 3, 4) */}
          <section className="lg:col-span-7 cyber-panel p-3.5 xl:p-5 flex flex-col min-h-0">
            <CyberPanelHeader
              icon={<Users className="w-4 h-4 sm:w-5 sm:h-5 text-sky-400" />}
              title="Jumlah Pemain"
            />
            <div className="flex-1 grid grid-cols-2 sm:grid-cols-4 gap-2.5 xl:gap-3 min-h-0">
              {([1, 2, 3, 4] as PlayerCount[]).map((count) => {
                const active = config.playerCount === count;
                return (
                  <button
                    key={count}
                    type="button"
                    onPointerDown={(e) => {
                      e.preventDefault();
                      tap();
                      onChangeConfig({ playerCount: count });
                    }}
                    className={`cyber-card h-full px-2.5 py-3 lg:py-2 flex flex-col items-center justify-center gap-1 active:scale-95 ${
                      active ? 'cyber-card-cyan text-white' : 'text-slate-300 hover:border-sky-400/50'
                    }`}
                  >
                    {active && (
                      <span className="absolute top-1.5 right-1.5 w-4 h-4 sm:w-5 sm:h-5 rounded-full bg-cyan-300 text-slate-950 flex items-center justify-center shadow">
                        <Check className="w-3 h-3 sm:w-3.5 sm:h-3.5 stroke-[3]" />
                      </span>
                    )}
                    <div
                      className={`w-8 h-8 xl:w-10 xl:h-10 rounded-xl flex items-center justify-center font-black text-base xl:text-lg border ${
                        active
                          ? 'bg-cyan-400/25 border-cyan-200 text-cyan-100'
                          : 'bg-slate-800/70 border-white/15 text-slate-300'
                      }`}
                    >
                      {count === 1 ? (
                        <User className="w-5 h-5" />
                      ) : count === 4 ? (
                        '4'
                      ) : (
                        <Users className="w-5 h-5" />
                      )}
                    </div>
                    <span className="text-sm sm:text-base xl:text-lg font-black leading-tight">
                      {count === 1 ? '1 Pemain' : `${count} Pemain`}
                    </span>
                    <span className="text-[10px] xl:text-[11px] font-semibold opacity-80">
                      {count === 1 ? 'Mode HP / Solo' : `Split ${count} Kolom`}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* TOP-RIGHT: TINGKAT KESULITAN */}
          <section className="lg:col-span-5 cyber-panel p-3.5 xl:p-5 flex flex-col min-h-0">
            <CyberPanelHeader
              icon={<Swords className="w-4 h-4 sm:w-5 sm:h-5 text-amber-400" />}
              title="Tingkat Kesulitan"
            />
            <div className="flex-1 grid grid-cols-3 gap-2.5 xl:gap-3 min-h-0">
              {DIFFS.map((d) => {
                const active = config.difficulty === d.id;
                return (
                  <button
                    key={d.id}
                    type="button"
                    onPointerDown={(e) => {
                      e.preventDefault();
                      tap();
                      onChangeConfig({ difficulty: d.id });
                    }}
                    className={`cyber-card h-full px-2 py-3 lg:py-2 flex flex-col items-center justify-center text-center gap-1 active:scale-95 ${
                      active ? `${d.activeCardClass} text-white` : `${d.idleTint} text-slate-200 hover:border-white/40`
                    }`}
                  >
                    {active && (
                      <span className="absolute top-1.5 right-1.5 w-4 h-4 sm:w-5 sm:h-5 rounded-full bg-white/90 text-slate-950 flex items-center justify-center shadow">
                        <Check className="w-3 h-3 sm:w-3.5 sm:h-3.5 stroke-[3]" />
                      </span>
                    )}
                    <div className={`flex items-center justify-center ${d.iconColor}`}>
                      {d.id === 'easy' && <Shield className="w-6 h-6 xl:w-8 xl:h-8" />}
                      {d.id === 'medium' && <Shield className="w-6 h-6 xl:w-8 xl:h-8 fill-amber-400/20" />}
                      {d.id === 'hard' && (
                        <div className="flex items-center">
                          <AlertTriangle className="w-5 h-5 xl:w-7 xl:h-7" />
                          <Zap className="w-4 h-4 xl:w-6 xl:h-6 -ml-1" />
                        </div>
                      )}
                    </div>
                    <span className="text-sm sm:text-base xl:text-lg font-black leading-tight">{d.label}</span>
                    <span className="text-[10px] xl:text-[11px] font-semibold opacity-85 leading-tight">
                      {d.desc}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* BOTTOM-LEFT: JENIS OPERASI HITUNG */}
          <section className="lg:col-span-7 cyber-panel p-3.5 xl:p-5 flex flex-col min-h-0">
            <CyberPanelHeader
              icon={<Sparkles className="w-4 h-4 sm:w-5 sm:h-5 text-purple-400" />}
              title="Jenis Operasi Hitung"
            />
            <div className="flex-1 grid grid-cols-5 gap-2 xl:gap-3 min-h-0">
              {OPS.map((op) => {
                const active = config.operation === op.id;
                return (
                  <button
                    key={op.id}
                    type="button"
                    onPointerDown={(e) => {
                      e.preventDefault();
                      tap();
                      onChangeConfig({ operation: op.id });
                    }}
                    className={`cyber-card h-full px-1.5 py-3 lg:py-2 flex flex-col items-center justify-center gap-1 active:scale-95 ${
                      active ? 'cyber-card-cyan text-white' : 'text-slate-300 hover:border-sky-400/50'
                    }`}
                  >
                    <span
                      className={`text-2xl sm:text-3xl xl:text-5xl font-black leading-none ${
                        active ? 'text-cyan-200 drop-shadow-[0_0_10px_rgba(103,232,249,0.85)]' : 'text-slate-200'
                      }`}
                    >
                      {op.symbol}
                    </span>
                    <span className="text-[11px] sm:text-xs xl:text-sm font-extrabold">{op.label}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* BOTTOM-RIGHT: MODE PERMAINAN */}
          <section className="lg:col-span-5 cyber-panel p-3.5 xl:p-5 flex flex-col min-h-0">
            <CyberPanelHeader
              icon={<Trophy className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-400" />}
              title="Mode Permainan"
            />
            <div className="flex-1 grid grid-cols-3 gap-2.5 xl:gap-3 min-h-0">
              {MODES.map((m) => {
                const active = config.mode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onPointerDown={(e) => {
                      e.preventDefault();
                      tap();
                      onChangeConfig({ mode: m.id });
                    }}
                    className={`cyber-card h-full px-2 py-3 lg:py-2 flex flex-col items-center justify-center text-center gap-1 active:scale-95 ${
                      active ? 'cyber-card-violet text-white' : 'text-slate-300 hover:border-purple-400/50'
                    }`}
                  >
                    <div className={active ? 'text-purple-200 drop-shadow-[0_0_8px_rgba(216,180,254,0.8)]' : 'text-slate-300'}>
                      {m.icon}
                    </div>
                    <span className="text-xs sm:text-sm xl:text-base font-black leading-tight">{m.label}</span>
                    <span className="text-[9px] sm:text-[10px] font-semibold opacity-80 leading-tight">{m.desc}</span>
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      </main>

      {/* PINNED BOTTOM LAUNCH BAR (App-like sticky footer on Android, 3-col bar on Smartboard) */}
      <footer className="relative z-10 flex flex-col-reverse lg:grid lg:grid-cols-12 items-center lg:items-end gap-2 lg:gap-3 px-4 sm:px-5 xl:px-8 pt-2 pb-3 xl:pb-5 shrink-0 bg-gradient-to-t from-[#050b18] via-[#050b18]/90 to-transparent lg:bg-none">
        {/* Editable School Name + Credit */}
        <div className="lg:col-span-4 flex flex-wrap items-center justify-center lg:justify-start gap-1.5 text-[11px] sm:text-xs xl:text-sm text-slate-300/90 font-semibold">
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              openSchoolEditor();
            }}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-900/80 border border-sky-400/35 hover:border-sky-300 text-sky-100 font-bold active:scale-95 transition"
            title="Klik untuk ubah nama sekolah"
          >
            <span className="truncate max-w-[180px] sm:max-w-[230px] xl:max-w-[280px]">{schoolName}</span>
            <Pencil className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-cyan-300 shrink-0" />
          </button>
          <span className="text-slate-500">•</span>
          <span className="text-slate-300 font-bold whitespace-nowrap">Create by yoyi febra</span>
        </div>

        {/* Center: Glowing Cyber CTA Button */}
        <div className="lg:col-span-4 w-full lg:w-auto flex flex-col items-center justify-center">
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              soundEngine.unlock();
              soundEngine.playStart();
              onStartGame();
            }}
            className="cyber-cta w-full sm:w-auto px-7 xl:px-12 py-3 xl:py-3.5 text-white text-base sm:text-lg xl:text-2xl font-black tracking-wide uppercase flex items-center justify-center gap-2 whitespace-nowrap"
          >
            <ChevronsRight className="w-5 h-5 sm:w-6 sm:h-6 text-teal-100 opacity-85" />
            <Play className="w-5 h-5 xl:w-6 xl:h-6 fill-white" />
            <span>Mulai Pertempuran!</span>
            <ChevronsLeft className="w-5 h-5 sm:w-6 sm:h-6 text-teal-100 opacity-85" />
          </button>
          <span className="hidden sm:inline text-[11px] xl:text-xs text-slate-400 font-semibold mt-1">
            {config.playerCount === 1
              ? 'Mode Solo — Siap dimainkan di HP Android!'
              : 'Sentuh tombol secara bersamaan di Smartboard'}
          </span>
        </div>

        {/* Bottom-Right hint (Desktop/Smartboard only) */}
        <div className="hidden lg:block lg:col-span-4 text-right text-[11px] xl:text-xs text-slate-400/90 font-semibold">
          Ketuk nama sekolah di kiri untuk mengubah
        </div>
      </footer>

      {/* MODAL UBAH NAMA SEKOLAH */}
      {editingSchool && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={saveSchoolName}
            className="cyber-panel w-full max-w-md p-6 flex flex-col gap-4 animate-pop-in"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Pencil className="w-5 h-5 text-cyan-300" />
                <h3 className="text-lg font-black text-white uppercase tracking-wide">
                  Ubah Nama Sekolah
                </h3>
              </div>
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  setEditingSchool(false);
                }}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300"
                aria-label="Tutup"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <input
              type="text"
              value={draftSchool}
              onChange={(e) => setDraftSchool(e.target.value)}
              placeholder="Masukkan nama sekolah..."
              maxLength={60}
              autoFocus
              className="allow-select w-full px-4 py-3 rounded-xl bg-slate-950/90 border-2 border-cyan-400/50 focus:border-cyan-300 focus:outline-none text-white text-base font-bold"
            />

            <div className="flex items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  setEditingSchool(false);
                }}
                className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-bold"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-teal-500 text-slate-950 text-sm font-black uppercase tracking-wide shadow-lg"
              >
                Simpan
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
