// Procedural sound engine: all effects and music are synthesized with the
// Web Audio API, so no audio files are needed.

type Wave = OscillatorType;

class SoundEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private musicTimer: number | null = null;
  private musicStep = 0;
  private currentMusic: 'menu' | 'game' | null = null;

  soundEnabled = true;
  musicEnabled = true;
  volume = 0.7;

  private ensure(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.volume;
      this.master.connect(this.ctx.destination);
      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.18;
      this.musicGain.connect(this.master);
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    return this.ctx;
  }

  unlock() {
    this.ensure();
  }

  applySettings(sound: boolean, music: boolean, volumePct: number) {
    this.soundEnabled = sound;
    this.musicEnabled = music;
    this.volume = volumePct / 100;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.05);
    }
    if (!music) this.stopMusic();
    else if (this.currentMusic) this.startMusic(this.currentMusic);
  }

  private tone(freq: number, dur: number, opts: { wave?: Wave; gain?: number; when?: number; slideTo?: number; dest?: AudioNode } = {}) {
    const ctx = this.ensure();
    if (!ctx || !this.master) return;
    const { wave = 'sine', gain = 0.25, when = 0, slideTo, dest } = opts;
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), t0 + dur);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(dest ?? this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  click() {
    if (!this.soundEnabled) return;
    this.tone(660, 0.06, { wave: 'triangle', gain: 0.15 });
  }

  flip() {
    if (!this.soundEnabled) return;
    this.tone(440, 0.09, { wave: 'triangle', gain: 0.18, slideTo: 620 });
  }

  match() {
    if (!this.soundEnabled) return;
    this.tone(523, 0.1, { wave: 'sine', gain: 0.2 });
    this.tone(659, 0.12, { wave: 'sine', gain: 0.2, when: 0.08 });
    this.tone(784, 0.16, { wave: 'sine', gain: 0.2, when: 0.16 });
  }

  correct() {
    if (!this.soundEnabled) return;
    this.tone(587, 0.09, { gain: 0.2 });
    this.tone(880, 0.14, { gain: 0.2, when: 0.09 });
  }

  wrong() {
    if (!this.soundEnabled) return;
    this.tone(220, 0.22, { wave: 'sawtooth', gain: 0.14, slideTo: 140 });
  }

  win() {
    if (!this.soundEnabled) return;
    const notes = [523, 659, 784, 1047];
    notes.forEach((n, i) => this.tone(n, 0.22, { wave: 'triangle', gain: 0.22, when: i * 0.12 }));
    this.tone(1319, 0.4, { wave: 'sine', gain: 0.18, when: 0.48 });
  }

  lose() {
    if (!this.soundEnabled) return;
    this.tone(330, 0.25, { wave: 'triangle', gain: 0.18 });
    this.tone(262, 0.3, { wave: 'triangle', gain: 0.18, when: 0.2 });
    this.tone(196, 0.45, { wave: 'triangle', gain: 0.18, when: 0.42 });
  }

  tick() {
    if (!this.soundEnabled) return;
    this.tone(1200, 0.03, { wave: 'square', gain: 0.05 });
  }

  tonePublic(freq: number) {
    if (!this.soundEnabled) return;
    this.tone(freq, 0.28, { wave: 'triangle', gain: 0.22 });
  }

  // ---- Background music: simple generative arpeggio loops ----

  startMusic(kind: 'menu' | 'game') {
    if (!this.musicEnabled) return;
    if (this.currentMusic === kind && this.musicTimer !== null) return;
    this.stopMusic();
    this.currentMusic = kind;
    const ctx = this.ensure();
    if (!ctx) return;
    this.scheduleLoop();
    this.musicTimer = window.setInterval(() => this.scheduleLoop(), 1600);
  }

  stopMusic() {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    this.currentMusic = null;
  }

  private scheduleLoop() {
    const ctx = this.ensure();
    if (!ctx || !this.musicGain || !this.musicEnabled) return;
    const scales: Record<string, number[]> = {
      menu: [220, 277.18, 329.63, 440, 329.63, 277.18],
      game: [261.63, 329.63, 392, 523.25, 392, 329.63],
    };
    const scale = scales[this.currentMusic ?? 'menu'];
    const step = this.musicStep % scale.length;
    this.musicStep++;
    const base = scale[step];
    this.tone(base, 1.4, { wave: 'sine', gain: 0.1, dest: this.musicGain });
    this.tone(base * 1.5, 1.0, { wave: 'sine', gain: 0.05, when: 0.4, dest: this.musicGain });
    this.tone(base / 2, 1.6, { wave: 'sine', gain: 0.07, dest: this.musicGain });
  }
}

export const sound = new SoundEngine();
