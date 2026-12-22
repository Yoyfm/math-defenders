import { BiomeTheme, MonsterKind } from '../types';
import { getSpriteBank } from './spriteLoader';

export interface AmbientParticle {
  x: number; // 0..1 normalized
  y: number; // 0..1 normalized
  r: number;
  vx: number;
  vy: number;
  phase: number;
  alpha: number;
}

export interface BurstParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color: string;
  life: number;
  maxLife: number;
  gravity: number;
}

export interface Projectile {
  active: boolean;
  startX: number;
  startY: number;
  x: number;
  y: number;
  targetId: number;
  targetX: number;
  targetY: number;
  progress: number;
  speed: number;
  color: string;
  combo: number;
  trail: { x: number; y: number; r: number }[];
}

export interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  subText?: string;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
}

export interface MonsterEntity {
  id: number;
  kind: MonsterKind;
  isBoss: boolean;
  hp: number;
  maxHp: number;
  x: number; // normalized 0..1
  hpFlash: number; // 0..1 white hit flash
  dieTimer: number; // >0 while dying animation plays
  alive: boolean;
  targeted: boolean;
  seed: number;
  scale: number;
  spawnAnim: number; // 0..1 pop in
}

export interface ArenaRenderState {
  time: number;
  shakeTime: number;
  shakeMag: number;
  heroCastAnim: number; // 0..1 lean forward & cast
  heroHurtAnim: number; // 0..1 blink red & recoil
  monsters: MonsterEntity[];
  projectile: Projectile | null;
  bursts: BurstParticle[];
  floatingTexts: FloatingText[];
  ambient: AmbientParticle[];
  eliminated: boolean;
  combo: number;
}

let nextMonsterUid = 1;

export function createAmbientParticles(count = 24): AmbientParticle[] {
  const arr: AmbientParticle[] = [];
  for (let i = 0; i < count; i++) {
    arr.push({
      x: Math.random(),
      y: Math.random() * 0.78,
      r: 1.5 + Math.random() * 2.8,
      vx: (Math.random() - 0.5) * 0.015,
      vy: -0.008 - Math.random() * 0.018,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.35 + Math.random() * 0.55,
    });
  }
  return arr;
}

export function pickRandomMonsterKind(prev?: MonsterKind): Exclude<MonsterKind, 'boss'> {
  const kinds: Exclude<MonsterKind, 'boss'>[] = ['slime', 'goblin', 'golem', 'bat'];
  const filtered = prev && prev !== 'boss' ? kinds.filter((k) => k !== prev) : kinds;
  return filtered[Math.floor(Math.random() * filtered.length)];
}

export function createMonster(x: number, prevKind?: MonsterKind): MonsterEntity {
  const kind = pickRandomMonsterKind(prevKind);
  return {
    id: nextMonsterUid++,
    kind,
    isBoss: false,
    hp: 1,
    maxHp: 1,
    x,
    hpFlash: 0,
    dieTimer: 0,
    alive: true,
    targeted: false,
    seed: Math.random() * 25,
    scale: kind === 'golem' ? 1.06 : 0.96 + Math.random() * 0.08,
    spawnAnim: 0,
  };
}

export function createBossMonster(x = 0.94): MonsterEntity {
  return {
    id: nextMonsterUid++,
    kind: 'boss',
    isBoss: true,
    hp: 3,
    maxHp: 3,
    x,
    hpFlash: 0,
    dieTimer: 0,
    alive: true,
    targeted: false,
    seed: Math.random() * 10,
    scale: 1.72,
    spawnAnim: 0,
  };
}

export function createInitialMonsterQueue(count = 4): MonsterEntity[] {
  const list: MonsterEntity[] = [];
  let prev: MonsterKind | undefined;
  for (let i = 0; i < count; i++) {
    // Spawn monster 1 far on the right (0.88) so the fairy hero has plenty of runway!
    const m = createMonster(0.88 + i * 0.22, prev);
    m.spawnAnim = 1;
    prev = m.kind;
    list.push(m);
  }
  return list;
}

export function spawnExplosion(
  bursts: BurstParticle[],
  x: number,
  y: number,
  primaryColor: string,
  accentColor: string,
  count = 26
) {
  const palette = [primaryColor, accentColor, '#ffffff', '#fde047', '#38bdf8', '#f472b6'];
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 75 + Math.random() * 250;
    const maxLife = 0.35 + Math.random() * 0.45;
    bursts.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 60,
      r: 3 + Math.random() * 6,
      color: palette[Math.floor(Math.random() * palette.length)],
      life: maxLife,
      maxLife,
      gravity: 340,
    });
  }
}

export function spawnDamageBurst(bursts: BurstParticle[], x: number, y: number) {
  for (let i = 0; i < 18; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 60 + Math.random() * 160;
    const maxLife = 0.3 + Math.random() * 0.35;
    bursts.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 50,
      r: 2.5 + Math.random() * 5,
      color: i % 2 === 0 ? '#f87171' : '#fbbf24',
      life: maxLife,
      maxLife,
      gravity: 300,
    });
  }
}

function drawIllustratedBackground(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  theme: BiomeTheme,
  time: number
) {
  const bank = getSpriteBank();
  const bgImg = bank.backgrounds[theme.id] || bank.backgrounds[0];

  if (bgImg && bgImg.complete && bgImg.naturalWidth > 0) {
    // Cover fit with subtle living parallax drift
    const imgRatio = bgImg.naturalWidth / bgImg.naturalHeight;
    const boxRatio = w / h;
    let drawW = w;
    let drawH = h;
    if (boxRatio > imgRatio) {
      drawW = w * 1.04;
      drawH = drawW / imgRatio;
    } else {
      drawH = h * 1.04;
      drawW = drawH * imgRatio;
    }
    const driftX = Math.sin(time * 0.35 + theme.id) * 6;
    const dx = (w - drawW) / 2 + driftX;
    const dy = (h - drawH) / 2;
    ctx.drawImage(bgImg, dx, dy, drawW, drawH);
  } else {
    // Instant fallback gradient while SVG decodes on first frame
    const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
    skyGrad.addColorStop(0, theme.skyTop);
    skyGrad.addColorStop(0.55, theme.skyMid);
    skyGrad.addColorStop(1, theme.skyBottom);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, h);
  }
}

function drawHeroSprite(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  size: number,
  theme: BiomeTheme,
  state: ArenaRenderState
) {
  const bank = getSpriteBank();
  const img = bank.hero;
  const t = state.time;
  const cast = state.heroCastAnim;
  const hurt = state.heroHurtAnim;

  // Grounded heroic breathing stance + forward sword-slash lunge!
  const breathe = Math.sin(t * 3.8);
  const recoilX = -Math.sin(hurt * Math.PI) * size * 0.14;
  const lungeX = Math.sin(cast * Math.PI) * size * 0.16;
  const leanAngle = Math.sin(cast * Math.PI) * 0.14 - Math.sin(hurt * Math.PI) * 0.16;
  const scaleX = 1 + Math.sin(cast * Math.PI) * 0.09 - breathe * 0.018;
  const scaleY = 1 - Math.sin(cast * Math.PI) * 0.04 + breathe * 0.025;

  // Ground shadow right under boots
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.44)';
  ctx.beginPath();
  ctx.ellipse(x + recoilX + lungeX * 0.6, groundY + size * 0.03, size * 0.36, size * 0.09, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  // Anchor around boots so breathing scales cleanly upward from ground
  ctx.translate(x + recoilX + lungeX, groundY + size * 0.02);
  ctx.rotate(leanAngle);
  ctx.scale(scaleX, scaleY);

  // Electric golden-cyan sword aura when slashing or high combo
  if (cast > 0.05 || state.combo >= 3) {
    const auraR = size * (0.62 + cast * 0.28 + Math.sin(t * 8) * 0.04);
    const auraGrad = ctx.createRadialGradient(size * 0.25, -size * 0.45, 2, size * 0.25, -size * 0.45, auraR);
    auraGrad.addColorStop(0, '#fef08a');
    auraGrad.addColorStop(0.45, theme.heroMagic);
    auraGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = Math.max(cast * 0.78, state.combo >= 3 ? 0.32 : 0);
    ctx.fillStyle = auraGrad;
    ctx.beginPath();
    ctx.arc(size * 0.25, -size * 0.45, auraR, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  if (hurt > 0 && Math.floor(hurt * 14) % 2 === 0) {
    ctx.filter = 'brightness(1.6) saturate(2) hue-rotate(-30deg)';
  }

  if (img && img.complete && img.naturalWidth > 0) {
    ctx.drawImage(img, -size * 0.5, -size, size, size);
  }
  ctx.restore();
}

function drawMonsterSprite(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  baseSize: number,
  monster: MonsterEntity,
  time: number,
  isFrontTarget: boolean
) {
  if (!monster.alive && monster.dieTimer <= 0) return;

  const bank = getSpriteBank();
  const img = bank.monsters[monster.kind];
  const t = time + monster.seed;
  const spawnS = monster.spawnAnim;
  const dieProgress = monster.alive ? 0 : 1 - monster.dieTimer;
  const size = baseSize * monster.scale * (0.35 + 0.65 * Math.min(1, spawnS)) * (1 + dieProgress * 0.35);

  // Per-monster dynamic motion (hop, waddle, stomp, hover, boss float!)
  let bobY = 0;
  let stretchX = 1;
  let stretchY = 1;
  let tilt = 0;

  if (monster.kind === 'slime') {
    // Pocong bouncy hop!
    const hop = Math.abs(Math.sin(t * 4.6));
    bobY = -hop * size * 0.25;
    stretchY = 0.86 + hop * 0.24;
    stretchX = 1.14 - hop * 0.18;
    tilt = Math.sin(t * 4.6) * 0.08;
  } else if (monster.kind === 'goblin') {
    const stride = Math.sin(t * 8);
    bobY = -Math.abs(stride) * size * 0.08;
    tilt = stride * 0.07;
  } else if (monster.kind === 'golem') {
    const stomp = Math.sin(t * 4.5);
    bobY = -Math.abs(stomp) * size * 0.06;
    tilt = stomp * 0.04;
    stretchX = 1 + Math.abs(stomp) * 0.04;
  } else if (monster.kind === 'bat') {
    bobY = -size * 0.24 + Math.sin(t * 5.6) * size * 0.14;
    stretchY = 0.94 + Math.sin(t * 14) * 0.08;
  } else {
    // BOSS intimidating floating hover!
    bobY = -size * 0.08 + Math.sin(t * 3.2) * size * 0.08;
    stretchX = 1 + Math.sin(t * 3.2) * 0.03;
    stretchY = 1 - Math.sin(t * 3.2) * 0.03;
  }

  ctx.save();
  ctx.globalAlpha = monster.alive ? 1 : Math.max(0, 1 - dieProgress * 1.45);

  // Ground shadow
  ctx.fillStyle = monster.isBoss ? 'rgba(136,19,55,0.55)' : 'rgba(0,0,0,0.4)';
  ctx.beginPath();
  ctx.ellipse(x, groundY + baseSize * 0.04, size * 0.34, size * 0.085, 0, 0, Math.PI * 2);
  ctx.fill();

  // Yellow Target Ring under frontmost monster
  if (isFrontTarget && monster.alive) {
    ctx.save();
    ctx.strokeStyle = monster.isBoss ? '#f43f5e' : '#fde047';
    ctx.lineWidth = monster.isBoss ? 3.5 : 2.5;
    ctx.globalAlpha = 0.72 + 0.28 * Math.sin(time * 7);
    ctx.beginPath();
    ctx.ellipse(x, groundY + baseSize * 0.04, size * 0.42, size * 0.11, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Draw sprite with procedural squash-and-stretch & hit-flash!
  ctx.save();
  ctx.translate(x, groundY - size * 0.44 + bobY);
  ctx.rotate(tilt);
  ctx.scale(stretchX, stretchY);

  if (monster.hpFlash > 0.05) {
    ctx.filter = 'brightness(3.2) contrast(1.4)';
  }

  if (img && img.complete && img.naturalWidth > 0) {
    ctx.drawImage(img, -size / 2, -size / 2, size, size);
  }
  ctx.restore();

  // Floating Boss HP Bar above the Boss!
  if (monster.isBoss && monster.alive) {
    const barW = size * 0.72;
    const barH = Math.max(8, baseSize * 0.11);
    const bx = x - barW / 2;
    const by = groundY - size * 0.96 + bobY;

    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    ctx.strokeStyle = '#fb7185';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(bx - 2, by - 2, barW + 4, barH + 4, 6);
    ctx.fill();
    ctx.stroke();

    const hpPct = Math.max(0, monster.hp / monster.maxHp);
    const barGrad = ctx.createLinearGradient(bx, by, bx + barW, by);
    barGrad.addColorStop(0, '#f43f5e');
    barGrad.addColorStop(1, '#facc15');
    ctx.fillStyle = barGrad;
    ctx.beginPath();
    ctx.roundRect(bx, by, barW * hpPct, barH, 4);
    ctx.fill();
  }

  ctx.restore();
}

export function renderArena(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  theme: BiomeTheme,
  state: ArenaRenderState
) {
  ctx.save();

  // Micro screen shake
  if (state.shakeTime > 0) {
    const dx = (Math.random() * 2 - 1) * state.shakeMag;
    const dy = (Math.random() * 2 - 1) * state.shakeMag;
    ctx.translate(dx, dy);
  }

  // 1. Lush Illustrated SVG Background
  drawIllustratedBackground(ctx, w, h, theme, state.time);

  // 2. Ambient fireflies / magic dust
  for (const p of state.ambient) {
    const pulse = 0.4 + 0.6 * Math.sin(state.time * 2.5 + p.phase);
    ctx.save();
    ctx.globalAlpha = p.alpha * pulse;
    ctx.fillStyle = theme.particleColor;
    ctx.beginPath();
    ctx.arc(p.x * w, p.y * h, p.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const groundY = h * 0.84;
  const spriteSize = Math.max(58, Math.min(h * 0.39, w * 0.28));
  const heroX = w * 0.16;

  // 3. Hero Sprite (slightly larger so chibi teacher + lightning sword pops!)
  drawHeroSprite(ctx, heroX, groundY, spriteSize * 1.22, theme, state);

  // 4. Monster Queue + Boss (right-to-left draw order)
  const sorted = [...state.monsters].sort((a, b) => b.x - a.x);
  const frontAlive = state.monsters
    .filter((m) => m.alive)
    .sort((a, b) => a.x - b.x)[0];

  for (const m of sorted) {
    drawMonsterSprite(ctx, w * m.x, groundY, spriteSize, m, state.time, frontAlive?.id === m.id);
  }

  // 5. Blazing Lightning Beam ("Sinar Petir") shooting forward from the sword!
  if (state.projectile && state.projectile.active) {
    const pr = state.projectile;
    const swordX = heroX + spriteSize * 0.44;
    const swordY = groundY - spriteSize * 0.52;
    const headX = pr.x;
    const headY = pr.y;

    // Build jagged electric lightning points from sword tip to current bolt head
    const segments = 9;
    const pts: { x: number; y: number }[] = [{ x: swordX, y: swordY }];
    const dx = headX - swordX;
    const dy = headY - swordY;
    const jitterAmp = Math.min(18, Math.max(8, Math.hypot(dx, dy) * 0.08));

    for (let i = 1; i < segments; i++) {
      const f = i / segments;
      const jitter = (Math.random() * 2 - 1) * jitterAmp;
      pts.push({
        x: swordX + dx * f,
        y: swordY + dy * f + jitter,
      });
    }
    pts.push({ x: headX, y: headY });

    const strokePath = (points: { x: number; y: number }[]) => {
      ctx.beginPath();
      ctx.moveTo(points[0].x, points[0].y);
      for (let i = 1; i < points.length; i++) {
        ctx.lineTo(points[i].x, points[i].y);
      }
      ctx.stroke();
    };

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Outer golden-amber lightning glow
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.55)';
    ctx.lineWidth = Math.max(12, spriteSize * 0.18);
    ctx.shadowColor = '#facc15';
    ctx.shadowBlur = 18;
    strokePath(pts);

    // Secondary electric cyan branch arc
    const branchPts = pts.map((p, idx) =>
      idx === 0 || idx === pts.length - 1
        ? p
        : { x: p.x, y: p.y + (Math.random() * 2 - 1) * jitterAmp * 1.15 }
    );
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
    ctx.lineWidth = Math.max(4, spriteSize * 0.06);
    ctx.shadowColor = '#38bdf8';
    ctx.shadowBlur = 12;
    strokePath(branchPts);

    // Electric bright yellow main bolt
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = Math.max(6, spriteSize * 0.085);
    strokePath(pts);

    // White-hot core lightning
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = Math.max(2.5, spriteSize * 0.038);
    ctx.shadowBlur = 6;
    strokePath(pts);

    // Glowing electric spark orb at sword tip & bolt head
    for (const [ox, oy, rad] of [
      [swordX, swordY, spriteSize * 0.24],
      [headX, headY, spriteSize * 0.34],
    ] as [number, number, number][]) {
      const g = ctx.createRadialGradient(ox, oy, 1, ox, oy, rad);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.4, '#fde047');
      g.addColorStop(0.75, 'rgba(56, 189, 248, 0.65)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(ox, oy, rad, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 6. Burst particles
  for (const b of state.bursts) {
    const ratio = Math.max(0, b.life / b.maxLife);
    ctx.save();
    ctx.globalAlpha = ratio;
    ctx.fillStyle = b.color;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r * ratio, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 7. Floating Combat Text
  for (const ft of state.floatingTexts) {
    const ratio = Math.max(0, ft.life / ft.maxLife);
    ctx.save();
    ctx.globalAlpha = Math.min(1, ratio * 1.4);
    ctx.translate(ft.x, ft.y);
    ctx.scale(ft.scale, ft.scale);
    ctx.font = `900 ${Math.max(15, Math.round(spriteSize * 0.27))}px system-ui, -apple-system, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(0,0,0,0.82)';
    ctx.strokeText(ft.text, 0, 0);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, 0, 0);
    if (ft.subText) {
      ctx.font = `800 ${Math.max(11, Math.round(spriteSize * 0.17))}px system-ui, -apple-system, sans-serif`;
      ctx.strokeText(ft.subText, 0, spriteSize * 0.24);
      ctx.fillStyle = '#fef08a';
      ctx.fillText(ft.subText, 0, spriteSize * 0.24);
    }
    ctx.restore();
  }

  ctx.restore();
}
