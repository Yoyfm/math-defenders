import { useCallback, useEffect, useRef, useState } from 'react';
import { Home, Maximize2, Minimize2, Timer, Trophy, Volume2, VolumeX } from 'lucide-react';
import { GameConfig, PlayerResult, ScreenState } from './types';
import { BIOME_THEMES } from './game/biomes';
import { Lobby } from './components/Lobby';
import { PlayerLane } from './components/PlayerLane';
import { VictoryScreen } from './components/VictoryScreen';
import { soundEngine } from './utils/audio';

const getInitialConfig = (): GameConfig => {
  const isPhone = typeof window !== 'undefined' && window.innerWidth < 640;
  return {
    playerCount: isPhone ? 1 : 4,
    operation: 'add',
    difficulty: 'easy',
    mode: 'timer',
    targetKills: 15,
    timerSeconds: 120,
    muted: false,
  };
};

function formatTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export function App() {
  const [screen, setScreen] = useState<ScreenState>('lobby');
  const [config, setConfig] = useState<GameConfig>(getInitialConfig);
  const [matchId, setMatchId] = useState<number>(0);
  const [timeLeft, setTimeLeft] = useState<number>(120);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [victoryReason, setVictoryReason] = useState<string>('Pertempuran Selesai');
  const [finalResults, setFinalResults] = useState<PlayerResult[]>([]);

  const statsMapRef = useRef<Map<number, PlayerResult>>(new Map());
  const gameOverTriggeredRef = useRef<boolean>(false);
  const activeBossesRef = useRef<Set<number>>(new Set());
  const [hasActiveBoss, setHasActiveBoss] = useState<boolean>(false);

  // Sync fullscreen status
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Prevent browser pinch-zoom or context menu on Smartboard
  useEffect(() => {
    const preventDefault = (e: Event) => e.preventDefault();
    document.addEventListener('contextmenu', preventDefault);
    document.addEventListener('gesturestart', preventDefault);
    return () => {
      document.removeEventListener('contextmenu', preventDefault);
      document.removeEventListener('gesturestart', preventDefault);
    };
  }, []);

  const toggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }, []);

  const updateConfig = useCallback((partial: Partial<GameConfig>) => {
    setConfig((prev) => ({ ...prev, ...partial }));
  }, []);

  const finishGame = useCallback((reason: string) => {
    if (gameOverTriggeredRef.current) return;
    gameOverTriggeredRef.current = true;
    setVictoryReason(reason);
    const snapshot: PlayerResult[] = [];
    for (let i = 0; i < config.playerCount; i++) {
      const existing = statsMapRef.current.get(i);
      if (existing) {
        snapshot.push(existing);
      } else {
        snapshot.push({
          id: i,
          name: `Pemain ${i + 1}`,
          biomeName: BIOME_THEMES[i].name,
          accentColor: BIOME_THEMES[i].accent,
          kills: 0,
          maxCombo: 0,
          correctCount: 0,
          wrongCount: 0,
          hp: 3,
          eliminated: false,
        });
      }
    }
    setFinalResults(snapshot);
    setScreen('victory');
    soundEngine.playVictory();
  }, [config.playerCount]);

  const startGame = useCallback(() => {
    statsMapRef.current.clear();
    activeBossesRef.current.clear();
    setHasActiveBoss(false);
    gameOverTriggeredRef.current = false;
    setTimeLeft(config.timerSeconds);
    setMatchId((m) => m + 1);
    setScreen('playing');
  }, [config.timerSeconds]);

  const handleBossStateChange = useCallback((playerId: number, active: boolean) => {
    if (active) {
      activeBossesRef.current.add(playerId);
    } else {
      activeBossesRef.current.delete(playerId);
    }
    setHasActiveBoss(activeBossesRef.current.size > 0);
  }, []);

  // Dynamically switch BGM: Lobby -> Battle -> High-Adrenaline Boss -> Off on Victory
  useEffect(() => {
    if (screen === 'lobby') {
      soundEngine.setBgmTrack('lobby');
    } else if (screen === 'playing') {
      soundEngine.setBgmTrack(hasActiveBoss ? 'boss' : 'battle');
    } else {
      soundEngine.setBgmTrack('none');
    }
  }, [hasActiveBoss, screen]);

  const handleStatsChange = useCallback(
    (playerId: number, stats: PlayerResult) => {
      statsMapRef.current.set(playerId, stats);

      // End game automatically when ALL players are eliminated
      if (screen === 'playing' && statsMapRef.current.size >= config.playerCount) {
        let allOut = true;
        for (let i = 0; i < config.playerCount; i++) {
          const p = statsMapRef.current.get(i);
          if (!p || !p.eliminated) {
            allOut = false;
            break;
          }
        }
        if (allOut) {
          window.setTimeout(() => finishGame('Semua Pemain Terkalahkan'), 350);
        }
      }
    },
    [config.playerCount, finishGame, screen]
  );

  const handleTargetReached = useCallback(
    (winnerId: number) => {
      finishGame(`Pemain ${winnerId + 1} Mencapai ${config.targetKills} Kills!`);
    },
    [config.targetKills, finishGame]
  );

  // Global timer for Timer Mode (120 seconds)
  useEffect(() => {
    if (screen !== 'playing' || config.mode !== 'timer') return;
    const id = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          finishGame('Waktu 2 Menit Habis!');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [config.mode, finishGame, screen]);

  if (screen === 'lobby') {
    return (
      <Lobby
        config={config}
        isFullscreen={isFullscreen}
        onChangeConfig={updateConfig}
        onToggleFullscreen={toggleFullscreen}
        onStartGame={startGame}
      />
    );
  }

  if (screen === 'victory') {
    return (
      <VictoryScreen
        results={finalResults}
        reasonText={victoryReason}
        onPlayAgain={startGame}
        onBackToMenu={() => setScreen('lobby')}
      />
    );
  }

  const gridColsClass =
    config.playerCount === 1
      ? 'grid-cols-1'
      : config.playerCount === 2
      ? 'grid-cols-1 grid-rows-2 md:grid-cols-2 md:grid-rows-1 divide-y-[3px] md:divide-y-0 md:divide-x-[3px]'
      : config.playerCount === 3
      ? 'grid-cols-3 divide-x-[3px]'
      : 'grid-cols-4 divide-x-[3px]';

  return (
    <div className="relative w-full h-full flex flex-col bg-slate-950 overflow-hidden safe-area-shell">
      {/* Ultra-slim dedicated Top Control Bar (never overlaps player HUDs) */}
      <div className="shrink-0 h-10 px-3 flex items-center justify-between bg-slate-950 border-b border-white/10 z-40">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              soundEngine.playTap();
              setScreen('lobby');
            }}
            className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-extrabold active:scale-95 transition border border-white/10"
            title="Kembali ke Menu"
          >
            <Home className="w-3.5 h-3.5" />
            <span>Menu</span>
          </button>
          <span className="hidden md:inline text-[11px] font-black tracking-wider uppercase text-slate-400">
            Math Defenders
          </span>
        </div>

        <div className="flex items-center gap-2">
          {config.mode === 'timer' && (
            <div
              className={`flex items-center gap-1.5 px-3.5 py-1 rounded-full text-sm font-black tabular-nums border ${
                timeLeft <= 15
                  ? 'bg-rose-600/90 border-rose-300 text-white animate-pulse'
                  : 'bg-indigo-600/85 border-indigo-300/60 text-white'
              }`}
            >
              <Timer className="w-4 h-4" />
              <span>{formatTime(timeLeft)}</span>
            </div>
          )}

          {config.mode === 'target' && (
            <div className="flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-black bg-amber-500/90 border border-amber-200 text-slate-950">
              <Trophy className="w-3.5 h-3.5" />
              <span>Target {config.targetKills} Kills</span>
            </div>
          )}

          {config.mode === 'endless' && (
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                finishGame('Pertandingan Diakhiri Guru');
              }}
              className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/90 hover:bg-amber-400 text-slate-950 text-xs font-black active:scale-95 transition"
            >
              <Trophy className="w-3.5 h-3.5" />
              <span>Selesai</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              const nextMuted = !config.muted;
              soundEngine.setMuted(nextMuted);
              if (!nextMuted) soundEngine.playTap();
              updateConfig({ muted: nextMuted });
            }}
            className="p-1.5 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-100 active:scale-95 transition border border-white/10"
            aria-label="Toggle suara"
          >
            {config.muted ? <VolumeX className="w-3.5 h-3.5 text-rose-400" /> : <Volume2 className="w-3.5 h-3.5 text-emerald-400" />}
          </button>

          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              soundEngine.playTap();
              toggleFullscreen();
            }}
            className="p-1.5 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-100 active:scale-95 transition border border-white/10"
            aria-label="Toggle fullscreen"
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5 text-amber-300" /> : <Maximize2 className="w-3.5 h-3.5 text-sky-300" />}
          </button>
        </div>
      </div>

      {/* Vertical Split-Screen Grid (1 Solo, 2, 3, or 4 Columns) */}
      <div className={`flex-1 min-h-0 w-full grid ${gridColsClass} divide-slate-950/90`}>
        {Array.from({ length: config.playerCount }, (_, idx) => (
          <PlayerLane
            key={`${matchId}-${idx}`}
            playerId={idx}
            theme={BIOME_THEMES[idx]}
            config={config}
            gameActive={screen === 'playing'}
            playerCount={config.playerCount}
            onStatsChange={handleStatsChange}
            onTargetReached={handleTargetReached}
            onBossStateChange={handleBossStateChange}
          />
        ))}
      </div>
    </div>
  );
}

export default App;
