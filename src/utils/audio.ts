// Web Audio API procedural sound effects & dynamic BGM — 100% offline, zero external files.

export type BgmTrack = 'none' | 'lobby' | 'battle' | 'boss';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private currentTrack: BgmTrack = 'none';
  private bgmTimer: number | null = null;
  private bgmStep = 0;

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (muted) {
      this.stopBgmLoop();
    } else if (this.currentTrack !== 'none') {
      this.startBgmLoop();
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private getCtx(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock() {
    const ctx = this.getCtx();
    if (ctx && !this.muted && this.currentTrack !== 'none' && this.bgmTimer === null) {
      this.startBgmLoop();
    }
  }

  public setBgmTrack(track: BgmTrack) {
    if (this.currentTrack === track) return;
    this.currentTrack = track;
    this.bgmStep = 0;
    this.stopBgmLoop();
    if (track !== 'none' && !this.muted && this.ctx && this.ctx.state === 'running') {
      this.startBgmLoop();
    }
  }

  private stopBgmLoop() {
    if (this.bgmTimer !== null) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  private playBgmNote(
    ctx: AudioContext,
    freq: number,
    dur: number,
    type: OscillatorType,
    vol: number,
    filterFreq = 1800
  ) {
    if (freq <= 0) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(filterFreq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  private playBgmKick(ctx: AudioContext, vol = 0.075) {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.11);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  private playBgmHat(ctx: AudioContext, vol = 0.022, dur = 0.035) {
    const now = ctx.currentTime;
    const bufSize = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufSize);
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 5500;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(hp);
    hp.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
  }

  private startBgmLoop() {
    this.stopBgmLoop();
    if (this.muted || this.currentTrack === 'none') return;

    // Step interval in ms (8th notes): Lobby=250ms, Battle=195ms, Boss=135ms (high adrenaline!)
    const stepMs =
      this.currentTrack === 'boss' ? 135 : this.currentTrack === 'battle' ? 195 : 250;

    // Magical Fantasy Lobby (C major pentatonic arpeggios)
    const lobbyLead = [
      523.25, 0, 659.25, 783.99, 659.25, 0, 587.33, 659.25,
      523.25, 0, 783.99, 880.0, 783.99, 0, 659.25, 0,
    ];
    const lobbyBass = [
      130.81, 0, 0, 0, 196.0, 0, 0, 0,
      174.61, 0, 0, 0, 196.0, 0, 0, 0,
    ];

    // Cheerful Upbeat Battle Adventure (G major / E minor heroic)
    const battleLead = [
      523.25, 659.25, 783.99, 0, 880.0, 783.99, 659.25, 587.33,
      523.25, 587.33, 659.25, 783.99, 659.25, 0, 587.33, 0,
      659.25, 783.99, 1046.5, 0, 987.77, 880.0, 783.99, 659.25,
      587.33, 659.25, 783.99, 659.25, 523.25, 0, 0, 0,
    ];
    const battleBass = [
      130.81, 0, 196.0, 0, 146.83, 0, 220.0, 0,
      164.81, 0, 196.0, 0, 196.0, 0, 146.83, 0,
      174.61, 0, 220.0, 0, 196.0, 0, 246.94, 0,
      146.83, 0, 196.0, 0, 130.81, 0, 196.0, 0,
    ];

    // HIGH-ADRENALINE FINAL BOSS THEME (D minor / Phrygian driving urgency!)
    const bossLead = [
      587.33, 0, 622.25, 587.33, 698.46, 0, 659.25, 587.33,
      880.0, 0, 830.61, 783.99, 698.46, 659.25, 587.33, 0,
      587.33, 698.46, 880.0, 0, 932.33, 880.0, 783.99, 698.46,
      659.25, 587.33, 622.25, 698.46, 880.0, 0, 1174.66, 0,
    ];
    const bossBass = [
      146.83, 146.83, 220.0, 146.83, 155.56, 155.56, 233.08, 155.56,
      130.81, 130.81, 196.0, 130.81, 146.83, 146.83, 220.0, 130.81,
    ];

    const tick = () => {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const ctx = this.ctx;
      const s = this.bgmStep++;

      if (this.currentTrack === 'lobby') {
        const l = lobbyLead[s % lobbyLead.length];
        const b = lobbyBass[s % lobbyBass.length];
        this.playBgmNote(ctx, l, 0.24, 'triangle', 0.032, 1600);
        this.playBgmNote(ctx, b, 0.48, 'sine', 0.04, 600);
      } else if (this.currentTrack === 'battle') {
        const l = battleLead[s % battleLead.length];
        const b = battleBass[s % battleBass.length];
        this.playBgmNote(ctx, l, 0.17, 'triangle', 0.042, 2200);
        this.playBgmNote(ctx, b, 0.18, 'sine', 0.048, 700);
        if (s % 4 === 0) this.playBgmKick(ctx, 0.055);
        if (s % 2 === 1) this.playBgmHat(ctx, 0.015, 0.03);
      } else if (this.currentTrack === 'boss') {
        const l = bossLead[s % bossLead.length];
        const b = bossBass[s % bossBass.length];
        // Aggressive filtered sawtooth lead + driving double-time bass + intense percussion!
        this.playBgmNote(ctx, l, 0.13, 'sawtooth', 0.036, 1750);
        this.playBgmNote(ctx, b, 0.12, 'sawtooth', 0.042, 480);
        if (s % 2 === 0) this.playBgmKick(ctx, 0.085);
        if (s % 2 === 1) this.playBgmHat(ctx, 0.03, 0.045);
      }
    };

    tick();
    this.bgmTimer = window.setInterval(tick, stepMs);
  }

  public playTap() {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(280, now + 0.045);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  public playMagicShoot(combo = 1) {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const pitchBoost = Math.min(combo * 35, 220);

    // Electric lightning sword zap!
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(1400 + pitchBoost, now);
    osc.frequency.exponentialRampToValueAtTime(320, now + 0.16);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1800, now);
    bp.Q.value = 1.5;

    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(bp);
    bp.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.19);

    // Electric crackle burst
    const bufSize = Math.floor(ctx.sampleRate * 0.14);
    const buffer = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufSize, 1.5);
    }
    const crackle = ctx.createBufferSource();
    crackle.buffer = buffer;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 2600;
    const cGain = ctx.createGain();
    cGain.gain.setValueAtTime(0.11, now);
    cGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    crackle.connect(hp);
    hp.connect(cGain);
    cGain.connect(ctx.destination);
    crackle.start(now);
  }

  public playMonsterExplosion(combo = 1) {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Noise burst for pop/explosion
    const bufferSize = Math.floor(ctx.sampleRate * 0.22);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 2.2);
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(900, now);
    filter.frequency.exponentialRampToValueAtTime(180, now + 0.2);
    filter.Q.value = 1.4;

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.18, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    noise.start(now);

    // Sub punch
    const punch = ctx.createOscillator();
    const punchGain = ctx.createGain();
    punch.type = 'sine';
    punch.frequency.setValueAtTime(190, now);
    punch.frequency.exponentialRampToValueAtTime(52, now + 0.16);
    punchGain.gain.setValueAtTime(0.22, now);
    punchGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    punch.connect(punchGain);
    punchGain.connect(ctx.destination);
    punch.start(now);
    punch.stop(now + 0.19);

    // Reward chime
    const notes = combo >= 3 ? [523.25, 659.25, 783.99, 1046.5] : [523.25, 783.99];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + idx * 0.045;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.08, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.24);
    });
  }

  public playWrong() {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [220, 165].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      const t = now + idx * 0.09;
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.85, t + 0.1);
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 650;
      gain.gain.setValueAtTime(0.09, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.13);
    });
  }

  public playDamage() {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.28);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(900, now);
    filter.frequency.exponentialRampToValueAtTime(180, now + 0.28);

    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.32);
  }

  public playVictory() {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const melody = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
    const times = [0, 0.1, 0.2, 0.32, 0.48, 0.6];
    const durs = [0.16, 0.16, 0.16, 0.22, 0.14, 0.55];

    melody.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + times[i];
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.14, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + durs[i]);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + durs[i] + 0.02);
    });
  }

  public playStart() {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [392, 523.25, 659.25].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + i * 0.08;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.12, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.27);
    });
  }

  public playBossWarning() {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [130.81, 123.47, 130.81, 98.0].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 520;
      const t = now + i * 0.14;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.14, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.26);
    });
  }

  public playBossDefeat() {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.07;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.15, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.37);
    });
  }
}

export const soundEngine = new SoundEngine();
