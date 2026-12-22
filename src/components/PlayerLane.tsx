import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Flame, Heart, Skull, Sparkles } from 'lucide-react';
import { BiomeTheme, GameConfig, MathQuestion, PlayerResult } from '../types';
import { generateQuestion, getMonsterSpeed } from '../utils/mathGenerator';
import { soundEngine } from '../utils/audio';
import {
  ArenaRenderState,
  createAmbientParticles,
  createBossMonster,
  createInitialMonsterQueue,
  createMonster,
  renderArena,
  spawnDamageBurst,
  spawnExplosion,
} from '../game/canvasRenderer';

interface PlayerLaneProps {
  playerId: number;
  theme: BiomeTheme;
  config: GameConfig;
  gameActive: boolean;
  playerCount: number;
  onStatsChange: (playerId: number, stats: PlayerResult) => void;
  onTargetReached: (playerId: number) => void;
  onBossStateChange: (playerId: number, active: boolean) => void;
}

const MAX_HP = 3;
const QUEUE_SIZE = 4;
const MONSTER_SPACING = 0.22;
const BOSS_EVERY_KILLS = 5;
const NUMPAD_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', 'GO'] as const;

export const PlayerLane: React.FC<PlayerLaneProps> = ({
  playerId,
  theme,
  config,
  gameActive,
  playerCount,
  onStatsChange,
  onTargetReached,
  onBossStateChange,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const arenaContainerRef = useRef<HTMLDivElement | null>(null);

  const [question, setQuestion] = useState<MathQuestion>(() =>
    generateQuestion(config.operation, config.difficulty)
  );
  const [input, setInput] = useState<string>('');
  const [hp, setHp] = useState<number>(MAX_HP);
  const [shatteringHeart, setShatteringHeart] = useState<number | null>(null);
  const [kills, setKills] = useState<number>(0);
  const [combo, setCombo] = useState<number>(0);
  const [maxCombo, setMaxCombo] = useState<number>(0);
  const [correctCount, setCorrectCount] = useState<number>(0);
  const [wrongCount, setWrongCount] = useState<number>(0);
  const [eliminated, setEliminated] = useState<boolean>(false);
  const [isWrongShake, setIsWrongShake] = useState<boolean>(false);
  const [isCorrectFlash, setIsCorrectFlash] = useState<boolean>(false);
  const [damageFlashKey, setDamageFlashKey] = useState<number>(0);
  const [pressedKey, setPressedKey] = useState<string | null>(null);
  const [bossBanner, setBossBanner] = useState<boolean>(false);
  const [bossActive, setBossActive] = useState<boolean>(false);

  // Refs synced for 60fps Canvas loop
  const questionRef = useRef<MathQuestion>(question);
  const inputRef = useRef<string>('');
  const hpRef = useRef<number>(MAX_HP);
  const killsRef = useRef<number>(0);
  const nextBossThresholdRef = useRef<number>(BOSS_EVERY_KILLS);
  const comboRef = useRef<number>(0);
  const maxComboRef = useRef<number>(0);
  const correctRef = useRef<number>(0);
  const wrongRef = useRef<number>(0);
  const eliminatedRef = useRef<boolean>(false);
  const gameActiveRef = useRef<boolean>(gameActive);
  const shakeTimerRef = useRef<number | null>(null);
  const correctTimerRef = useRef<number | null>(null);
  const pressTimerRef = useRef<number | null>(null);
  const bossBannerTimerRef = useRef<number | null>(null);

  questionRef.current = question;
  inputRef.current = input;
  hpRef.current = hp;
  killsRef.current = kills;
  comboRef.current = combo;
  maxComboRef.current = maxCombo;
  correctRef.current = correctCount;
  wrongRef.current = wrongCount;
  eliminatedRef.current = eliminated;
  gameActiveRef.current = gameActive;

  const renderStateRef = useRef<ArenaRenderState>({
    time: playerId * 1.7,
    shakeTime: 0,
    shakeMag: 0,
    heroCastAnim: 0,
    heroHurtAnim: 0,
    monsters: createInitialMonsterQueue(QUEUE_SIZE),
    projectile: null,
    bursts: [],
    floatingTexts: [],
    ambient: createAmbientParticles(22),
    eliminated: false,
    combo: 0,
  });

  const emitStats = useCallback(() => {
    onStatsChange(playerId, {
      id: playerId,
      name: `Pemain ${playerId + 1}`,
      biomeName: theme.name,
      accentColor: theme.accent,
      kills: killsRef.current,
      maxCombo: maxComboRef.current,
      correctCount: correctRef.current,
      wrongCount: wrongRef.current,
      hp: hpRef.current,
      eliminated: eliminatedRef.current,
    });
  }, [onStatsChange, playerId, theme.accent, theme.name]);

  useEffect(() => {
    emitStats();
  }, [emitStats]);

  // Notify parent whenever Boss active state changes so BGM shifts into Adrenaline Boss Mode!
  useEffect(() => {
    onBossStateChange(playerId, bossActive);
    return () => {
      onBossStateChange(playerId, false);
    };
  }, [bossActive, onBossStateChange, playerId]);

  // Spawn Final Boss Wave!
  const triggerBossWave = useCallback((state: ArenaRenderState) => {
    // Push any regular minions away and summon the Boss far right!
    state.monsters = [createBossMonster(0.94)];
    state.shakeTime = 0.4;
    state.shakeMag = 7;
    setBossActive(true);
    setBossBanner(true);
    soundEngine.playBossWarning();
    if (bossBannerTimerRef.current) window.clearTimeout(bossBannerTimerRef.current);
    bossBannerTimerRef.current = window.setTimeout(() => setBossBanner(false), 2100);
  }, []);

  const refillQueue = useCallback((state: ArenaRenderState) => {
    const hasBoss = state.monsters.some((m) => m.alive && m.isBoss);
    if (hasBoss) return;

    const alive = state.monsters.filter((m) => m.alive);
    while (alive.length < QUEUE_SIZE) {
      const rightmost = state.monsters.reduce((max, m) => Math.max(max, m.x), 0.84);
      const lastMonster = state.monsters[state.monsters.length - 1];
      const spawnX = Math.max(1.02, rightmost + MONSTER_SPACING);
      const created = createMonster(spawnX, lastMonster?.kind);
      state.monsters.push(created);
      alive.push(created);
    }
  }, []);

  // Main 60fps Canvas Loop (devicePixelRatio aware for 4K crispness)
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = arenaContainerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 1;
    let height = 1;

    const resize = () => {
      const rect = container.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    let rafId = 0;
    let lastTime = performance.now();

    const loop = (now: number) => {
      const rawDt = (now - lastTime) / 1000;
      const dt = Math.min(rawDt, 0.05);
      lastTime = now;

      const st = renderStateRef.current;
      st.time += dt;
      st.eliminated = eliminatedRef.current;
      st.combo = comboRef.current;

      for (const p of st.ambient) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.y < 0.02) {
          p.y = 0.78;
          p.x = Math.random();
        }
        if (p.x < 0) p.x = 1;
        if (p.x > 1) p.x = 0;
      }

      if (st.shakeTime > 0) st.shakeTime = Math.max(0, st.shakeTime - dt);
      if (st.heroCastAnim > 0) st.heroCastAnim = Math.max(0, st.heroCastAnim - dt * 2.8);
      if (st.heroHurtAnim > 0) st.heroHurtAnim = Math.max(0, st.heroHurtAnim - dt * 1.9);

      for (let i = st.bursts.length - 1; i >= 0; i--) {
        const b = st.bursts[i];
        b.life -= dt;
        if (b.life <= 0) {
          st.bursts.splice(i, 1);
          continue;
        }
        b.vy += b.gravity * dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
      }

      for (let i = st.floatingTexts.length - 1; i >= 0; i--) {
        const ft = st.floatingTexts[i];
        ft.life -= dt;
        if (ft.life <= 0) {
          st.floatingTexts.splice(i, 1);
          continue;
        }
        ft.y += ft.vy * dt;
        ft.vy *= 0.94;
      }

      for (let i = st.monsters.length - 1; i >= 0; i--) {
        const m = st.monsters[i];
        if (m.hpFlash > 0) m.hpFlash = Math.max(0, m.hpFlash - dt * 5);
        if (m.spawnAnim < 1) m.spawnAnim = Math.min(1, m.spawnAnim + dt * 3.8);
        if (!m.alive) {
          m.dieTimer -= dt;
          if (m.dieTimer <= 0) {
            st.monsters.splice(i, 1);
          }
        }
      }

      if (gameActiveRef.current && !eliminatedRef.current) {
        const baseSpeed = getMonsterSpeed(config.difficulty, killsRef.current);
        const aliveSorted = st.monsters.filter((m) => m.alive).sort((a, b) => a.x - b.x);

        for (let i = 0; i < aliveSorted.length; i++) {
          const m = aliveSorted[i];
          const moveSpeed = m.isBoss ? baseSpeed * 0.68 : baseSpeed;
          const minX = i === 0 ? 0.25 : aliveSorted[i - 1].x + MONSTER_SPACING * 0.88;
          m.x = Math.max(minX, m.x - moveSpeed * dt);
        }

        const front = aliveSorted[0];
        if (front && front.x <= 0.27 && !front.targeted) {
          const nextHp = Math.max(0, hpRef.current - 1);
          const brokenIndex = nextHp;
          hpRef.current = nextHp;
          comboRef.current = 0;

          setHp(nextHp);
          setCombo(0);
          setShatteringHeart(brokenIndex);
          setDamageFlashKey((k) => k + 1);
          window.setTimeout(() => setShatteringHeart(null), 460);

          st.heroHurtAnim = 1;
          st.shakeTime = 0.3;
          st.shakeMag = 9;
          spawnDamageBurst(st.bursts, width * 0.18, height * 0.62);
          st.floatingTexts.push({
            x: width * 0.22,
            y: height * 0.44,
            vy: -55,
            text: '-1 HP!',
            color: '#f87171',
            life: 0.9,
            maxLife: 0.9,
            scale: 1.05,
          });
          soundEngine.playDamage();

          if (front.isBoss) {
            // Boss knocks back far so player can keep fighting it
            front.x = 0.78;
          } else {
            front.alive = false;
            front.dieTimer = 0.2;
            for (let i = 1; i < aliveSorted.length; i++) {
              aliveSorted[i].x = Math.min(1.2, aliveSorted[i].x + 0.12);
            }
          }

          if (nextHp <= 0) {
            eliminatedRef.current = true;
            setEliminated(true);
            setBossActive(false);
          } else if (!front.isBoss) {
            refillQueue(st);
          }
          emitStats();
        }
      }

      // Update magic projectile
      if (st.projectile && st.projectile.active) {
        const pr = st.projectile;
        pr.progress += pr.speed * dt;
        const t = Math.min(1, pr.progress);
        const target =
          st.monsters.find((m) => m.id === pr.targetId) ||
          st.monsters.filter((m) => m.alive).sort((a, b) => a.x - b.x)[0];

        if (target) {
          pr.targetX = width * target.x;
          pr.targetY = target.kind === 'bat' ? height * 0.56 : height * 0.64;
        }
        const arcY = -Math.sin(t * Math.PI) * Math.min(34, height * 0.13);
        pr.x = pr.startX + (pr.targetX - pr.startX) * t;
        pr.y = pr.startY + (pr.targetY - pr.startY) * t + arcY;
        pr.trail.push({ x: pr.x, y: pr.y, r: 9 + Math.min(pr.combo, 5) * 1.5 });
        if (pr.trail.length > 10) pr.trail.shift();

        if (t >= 1) {
          pr.active = false;
          if (target) {
            target.hpFlash = 1;
            target.targeted = false;
            target.hp -= 1;

            if (target.isBoss && target.hp > 0) {
              // Boss takes damage & knocks back!
              target.x = Math.min(0.88, target.x + 0.14);
              st.shakeTime = 0.22;
              st.shakeMag = 7;
              spawnExplosion(st.bursts, pr.x, pr.y, '#f43f5e', '#fde047', 22);
              soundEngine.playMonsterExplosion(pr.combo);
              st.floatingTexts.push({
                x: pr.x,
                y: pr.y - 28,
                vy: -72,
                text: `BOSS HIT! (${target.hp}/${target.maxHp})`,
                color: '#fde047',
                life: 0.9,
                maxLife: 0.9,
                scale: 1.05,
              });
            } else {
              // Defeated (minion OR boss!)
              const wasBoss = target.isBoss;
              target.alive = false;
              target.dieTimer = wasBoss ? 0.36 : 0.24;

              if (wasBoss) {
                setBossActive(false);
                // Bonus +2 kills + heal 1 HP on Boss Defeat!
                const bonusKills = killsRef.current + 2;
                killsRef.current = bonusKills;
                setKills(bonusKills);
                if (hpRef.current < MAX_HP) {
                  hpRef.current += 1;
                  setHp(hpRef.current);
                }
                nextBossThresholdRef.current = bonusKills + BOSS_EVERY_KILLS;

                st.shakeTime = 0.42;
                st.shakeMag = 11;
                spawnExplosion(st.bursts, pr.x, pr.y, '#fde047', '#f43f5e', 52);
                soundEngine.playBossDefeat();
                st.floatingTexts.push({
                  x: pr.x,
                  y: pr.y - 30,
                  vy: -85,
                  text: 'BOSS TUMBANG!',
                  subText: '+2 KILLS & +1 HP!',
                  color: '#fde047',
                  life: 1.35,
                  maxLife: 1.35,
                  scale: 1.22,
                });
                refillQueue(st);
                emitStats();
                if (config.mode === 'target' && bonusKills >= config.targetKills) {
                  onTargetReached(playerId);
                }
              } else {
                // Regular minion defeated
                const nextKills = killsRef.current + 1;
                killsRef.current = nextKills;
                setKills(nextKills);
                emitStats();

                st.shakeTime = 0.22;
                st.shakeMag = pr.combo >= 3 ? 8 : 5;
                spawnExplosion(st.bursts, pr.x, pr.y, pr.color, theme.accentGlow, pr.combo >= 3 ? 34 : 24);
                soundEngine.playMonsterExplosion(pr.combo);

                const isCrit = pr.combo >= 3;
                st.floatingTexts.push({
                  x: pr.x,
                  y: pr.y - 24,
                  vy: -78,
                  text: isCrit ? 'CRITICAL!' : 'BOM!',
                  subText: pr.combo >= 2 ? `COMBO x${pr.combo}!` : undefined,
                  color: isCrit ? '#fde047' : '#ffffff',
                  life: 0.95,
                  maxLife: 0.95,
                  scale: isCrit ? 1.18 : 1.0,
                });

                if (config.mode === 'target' && nextKills >= config.targetKills) {
                  onTargetReached(playerId);
                } else if (nextKills >= nextBossThresholdRef.current) {
                  // Summon Final Boss!
                  triggerBossWave(st);
                } else {
                  refillQueue(st);
                }
              }
            }
          }
        }
      }

      renderArena(ctx, width, height, theme, st);

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [config.difficulty, config.mode, config.targetKills, emitStats, onTargetReached, playerId, refillQueue, theme, triggerBossWave]);

  const submitAnswer = useCallback(() => {
    if (!gameActiveRef.current || eliminatedRef.current) return;
    const raw = inputRef.current;
    if (!raw) return;

    const numeric = parseInt(raw, 10);
    if (numeric === questionRef.current.answer) {
      const nextCombo = comboRef.current + 1;
      const nextMaxCombo = Math.max(maxComboRef.current, nextCombo);
      const nextCorrect = correctRef.current + 1;

      comboRef.current = nextCombo;
      maxComboRef.current = nextMaxCombo;
      correctRef.current = nextCorrect;

      setCombo(nextCombo);
      setMaxCombo(nextMaxCombo);
      setCorrectCount(nextCorrect);
      setInput('');
      setIsCorrectFlash(true);
      if (correctTimerRef.current) window.clearTimeout(correctTimerRef.current);
      correctTimerRef.current = window.setTimeout(() => setIsCorrectFlash(false), 320);

      setQuestion(generateQuestion(config.operation, config.difficulty));

      const canvas = arenaContainerRef.current;
      const w = canvas ? canvas.clientWidth : 400;
      const h = canvas ? canvas.clientHeight : 250;
      const st = renderStateRef.current;
      st.heroCastAnim = 1;

      const target =
        st.monsters.filter((m) => m.alive && !m.targeted).sort((a, b) => a.x - b.x)[0] ||
        st.monsters.filter((m) => m.alive).sort((a, b) => a.x - b.x)[0];

      if (target && !target.isBoss) {
        target.targeted = true;
      }

      const startX = w * 0.24;
      const startY = h * 0.58;
      const targetX = target ? w * target.x : w * 0.7;
      const targetY = target && target.kind === 'bat' ? h * 0.56 : h * 0.64;

      st.projectile = {
        active: true,
        startX,
        startY,
        x: startX,
        y: startY,
        targetId: target ? target.id : -1,
        targetX,
        targetY,
        progress: 0,
        speed: 4.8,
        color: theme.heroMagic,
        combo: nextCombo,
        trail: [],
      };

      soundEngine.playMagicShoot(nextCombo);
      emitStats();
    } else {
      wrongRef.current += 1;
      comboRef.current = 0;
      setWrongCount(wrongRef.current);
      setCombo(0);
      setInput('');
      setIsWrongShake(true);
      if (shakeTimerRef.current) window.clearTimeout(shakeTimerRef.current);
      shakeTimerRef.current = window.setTimeout(() => setIsWrongShake(false), 400);
      soundEngine.playWrong();
      emitStats();
    }
  }, [config.difficulty, config.operation, emitStats, theme.heroMagic]);

  const handleKeyPointerDown = useCallback(
    (e: React.PointerEvent<HTMLButtonElement>, key: string) => {
      e.preventDefault();
      e.stopPropagation();
      soundEngine.unlock();

      if (!gameActiveRef.current || eliminatedRef.current) return;

      setPressedKey(key);
      if (pressTimerRef.current) window.clearTimeout(pressTimerRef.current);
      pressTimerRef.current = window.setTimeout(() => setPressedKey(null), 95);

      if (key === 'C') {
        soundEngine.playTap();
        setInput('');
        return;
      }

      if (key === 'GO') {
        submitAnswer();
        return;
      }

      soundEngine.playTap();
      setInput((prev) => (prev.length >= 4 ? prev : prev + key));
    },
    [submitAnswer]
  );

  const isCompact = playerCount === 4;
  const isMedium = playerCount === 3;

  return (
    <div
      className="relative w-full h-full flex flex-col overflow-hidden"
      style={{
        background: theme.panelBg,
        borderColor: theme.panelBorder,
      }}
    >
      {/* Damage red vignette overlay */}
      {damageFlashKey > 0 && (
        <div
          key={damageFlashKey}
          className="pointer-events-none absolute inset-0 z-30 border-4 border-rose-500 bg-rose-500/25 animate-damage-vignette"
        />
      )}

      {/* Full-Column "KALAH!" Waiting Card */}
      {eliminated && (
        <div className="absolute inset-0 z-40 bg-slate-950/92 backdrop-blur-sm flex flex-col items-center justify-center p-5 text-center animate-pop-in">
          <h2 className="text-4xl xl:text-5xl font-black text-rose-500 tracking-wide drop-shadow-[0_0_16px_rgba(244,63,94,0.5)]">
            KALAH!
          </h2>
          <p className="text-sm xl:text-base font-bold text-slate-200 mt-2">
            Semangat! Silahkan dicoba lagi!
          </p>

          <div className="w-full max-w-[260px] mt-5 rounded-2xl bg-slate-900/90 border border-white/15 divide-y divide-white/10 shadow-xl overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 text-sm xl:text-base font-extrabold">
              <span className="text-slate-300">Musuh Tumbang:</span>
              <span className="text-amber-300 tabular-nums">{kills}</span>
            </div>
            <div className="flex items-center justify-between px-4 py-3 text-sm xl:text-base font-extrabold">
              <span className="text-slate-300">Sisa Nyawa:</span>
              <span className="text-rose-400 tabular-nums">0</span>
            </div>
          </div>

          <p className="mt-5 text-xs xl:text-sm font-semibold text-slate-400 animate-pulse">
            Menunggu pemain lain...
          </p>
        </div>
      )}

      {/* TOP 45%: Battle Arena Canvas + Floating HUD */}
      <div
        ref={arenaContainerRef}
        className="relative w-full overflow-hidden shrink-0"
        style={{ height: '45%' }}
      >
        <canvas ref={canvasRef} className="block w-full h-full" />

        {/* BOSS WARNING BANNER */}
        {bossBanner && (
          <div className="pointer-events-none absolute inset-x-3 top-1/2 -translate-y-1/2 z-20 flex flex-col items-center justify-center py-2 px-3 rounded-2xl bg-gradient-to-r from-rose-700/95 via-red-600/95 to-rose-700/95 border-2 border-amber-300 shadow-[0_0_25px_rgba(244,63,94,0.85)] animate-pop-in">
            <div className="flex items-center gap-1.5 text-amber-200 text-sm xl:text-lg font-black uppercase tracking-wider">
              <Skull className="w-5 h-5 animate-bounce" />
              <span>FINAL BOSS!</span>
            </div>
            <div className="text-[10px] xl:text-xs font-extrabold text-white/95">
              Jawab 3× Benar untuk Mengalahkan!
            </div>
          </div>
        )}

        {/* Floating HUD: Hearts (Left) & Kills/Combo/Boss Badge (Right) */}
        <div className="pointer-events-none absolute top-2 left-2 right-2 flex items-start justify-between gap-2 z-10">
          <div className="flex flex-col gap-1">
            <div
              className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-black tracking-wide uppercase shadow-md border border-white/20 w-fit"
              style={{ backgroundColor: `${theme.accentDark}dd`, color: '#fff' }}
            >
              <span>{theme.shortName}</span>
              <span className="opacity-80 hidden xl:inline">• {theme.heroName}</span>
            </div>

            <div className="flex items-center gap-1 bg-slate-950/55 backdrop-blur-sm px-2 py-1 rounded-full border border-white/15 shadow-lg">
              {[0, 1, 2].map((idx) => {
                const filled = idx < hp;
                const shattering = shatteringHeart === idx;
                return (
                  <div key={idx} className="relative flex items-center justify-center">
                    <Heart
                      className={`${isCompact ? 'w-5 h-5' : 'w-6 h-6'} transition-transform ${
                        filled
                          ? 'text-rose-500 fill-rose-500 drop-shadow-[0_0_6px_rgba(244,63,94,0.85)]'
                          : shattering
                          ? 'text-rose-400 fill-rose-400 animate-heart-shatter'
                          : 'text-slate-600 fill-slate-800/80'
                      }`}
                    />
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col items-end gap-1">
            <div className="flex items-center gap-1.5 bg-slate-950/60 backdrop-blur-sm px-2.5 py-1 rounded-full border border-white/15 shadow-lg whitespace-nowrap">
              <Sparkles className={`${isCompact ? 'w-3.5 h-3.5' : 'w-4 h-4'} text-amber-300 shrink-0`} />
              <span className={`${isCompact ? 'text-xs' : 'text-sm'} font-black text-white tabular-nums`}>
                {kills}
                {config.mode === 'target' ? `/${config.targetKills}` : ''}{' '}
                <span className="text-[10px] font-bold text-slate-300 uppercase">Kills</span>
              </span>
            </div>

            {bossActive && (
              <div className="flex items-center gap-1 px-2.5 py-0.5 rounded-full font-black text-[10px] uppercase shadow-lg bg-rose-600 border border-amber-300 text-white animate-pulse">
                <Skull className="w-3 h-3" />
                <span>BOSS</span>
              </div>
            )}

            {combo >= 2 && (
              <div
                className={`flex items-center gap-1 px-2.5 py-0.5 rounded-full font-black text-[11px] uppercase shadow-lg border border-amber-300/70 animate-combo-pulse ${
                  combo >= 5
                    ? 'bg-gradient-to-r from-rose-500 to-amber-500 text-white'
                    : 'bg-gradient-to-r from-amber-500 to-yellow-500 text-slate-950'
                }`}
              >
                <Flame className="w-3.5 h-3.5" />
                <span>x{combo}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Subtle glowing divider */}
      <div
        className="w-full h-[3px] shrink-0"
        style={{
          background: `linear-gradient(90deg, transparent 0%, ${theme.accent} 50%, transparent 100%)`,
          opacity: 0.85,
        }}
      />

      {/* BOTTOM 55%: Gold Question Box + Green/Red Flash Answer Bar + 3x4 Tactile Numpad */}
      <div
        className={`flex-1 flex flex-col justify-between p-2.5 xl:p-3 gap-2 min-h-0 w-full ${
          playerCount === 1 ? 'max-w-[560px] mx-auto' : ''
        }`}
        style={{ height: '55%' }}
      >
        <div className="flex flex-col gap-1.5 shrink-0">
          <div
            className="w-full rounded-2xl border-2 px-3 py-2 xl:py-2.5 flex items-center justify-center shadow-inner relative overflow-hidden"
            style={{
              backgroundColor: 'rgba(15, 23, 42, 0.92)',
              borderColor: `${theme.accent}75`,
              boxShadow: `0 0 18px ${theme.accent}22, inset 0 2px 8px rgba(0,0,0,0.45)`,
            }}
          >
            <span
              className="font-black tracking-wide text-amber-300 drop-shadow leading-none tabular-nums whitespace-nowrap"
              style={{
                fontSize: isCompact
                  ? 'clamp(1.15rem, 2.3vw, 2.9rem)'
                  : isMedium
                  ? 'clamp(1.4rem, 3vw, 3.4rem)'
                  : 'clamp(1.8rem, 4vw, 4rem)',
              }}
            >
              {question.text}
            </span>
          </div>

          <div
            className={`w-full rounded-xl border-2 px-3 py-1.5 flex items-center justify-center min-h-[44px] xl:min-h-[54px] transition-colors duration-150 ${
              isCorrectFlash
                ? 'bg-emerald-500 border-emerald-200 shadow-[0_0_20px_rgba(16,185,129,0.7)]'
                : isWrongShake
                ? 'bg-rose-950/90 border-rose-500 animate-input-shake'
                : 'bg-slate-950/85 border-white/20'
            }`}
          >
            {input ? (
              <span
                className={`font-black tracking-widest leading-none tabular-nums ${
                  isCorrectFlash ? 'text-white' : isWrongShake ? 'text-rose-300' : 'text-emerald-300'
                } ${isCompact ? 'text-2xl xl:text-3xl' : 'text-3xl xl:text-4xl'}`}
              >
                {input}
              </span>
            ) : (
              <span
                className={`font-black tracking-wider uppercase ${
                  isCorrectFlash
                    ? 'text-white'
                    : isWrongShake
                    ? 'text-rose-300'
                    : 'text-slate-500/80'
                } ${isCompact ? 'text-sm xl:text-base' : 'text-base xl:text-lg'}`}
              >
                {isCorrectFlash ? 'BENAR! ✓' : isWrongShake ? 'SALAH! Coba Lagi' : 'Ketik Jawaban'}
              </span>
            )}
          </div>
        </div>

        {/* 3x4 Tactile Numpad */}
        <div className="flex-1 grid grid-cols-3 grid-rows-4 gap-2 xl:gap-2.5 min-h-0">
          {NUMPAD_KEYS.map((key) => {
            const isClear = key === 'C';
            const isGo = key === 'GO';
            const isPressed = pressedKey === key;

            let bg = theme.numpadBg;
            let shadow = theme.numpadShadow;
            const textColor = 'text-white';

            if (isClear) {
              bg = 'linear-gradient(180deg, #f43f5e 0%, #be123c 100%)';
              shadow = '#881337';
            } else if (isGo) {
              bg = 'linear-gradient(180deg, #34d399 0%, #059669 100%)';
              shadow = '#064e3b';
            }

            return (
              <button
                key={key}
                type="button"
                disabled={eliminated}
                onPointerDown={(e) => handleKeyPointerDown(e, key)}
                className={`numpad-btn w-full h-full ${textColor} ${
                  isPressed ? 'is-pressed' : ''
                } ${eliminated ? 'opacity-40 pointer-events-none' : ''}`}
                style={{
                  background: bg,
                  ['--btn-shadow' as string]: shadow,
                  fontSize: isGo
                    ? isCompact
                      ? '1.35rem'
                      : '1.7rem'
                    : isCompact
                    ? '1.6rem'
                    : '2.1rem',
                }}
              >
                {key}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
