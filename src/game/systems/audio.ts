import type Phaser from 'phaser';

type MusicMode = 'menu' | 'run' | 'bonus';

interface ToneOptions {
  readonly waveform?: OscillatorType;
  readonly volume?: number;
  readonly attack?: number;
  readonly release?: number;
  readonly delay?: number;
}

class AudioSystem {
  private context: AudioContext | null = null;

  private masterGain: GainNode | null = null;

  private enabled = true;

  private beatIndex = 0;

  private musicTimer: ReturnType<typeof window.setInterval> | null = null;

  private activeMode: MusicMode = 'menu';

  configure(enabled: boolean): void {
    this.enabled = enabled;

    if (!enabled) {
      this.stopMusicLoop();
    }
  }

  isEnabled(): boolean {
    return this.enabled;
  }

  registerScene(scene: Phaser.Scene): void {
    const unlock = (): void => {
      void this.unlockFromInteraction();
    };

    scene.input.once('pointerdown', unlock);
    scene.input.keyboard?.once('keydown', unlock);
  }

  async unlockFromInteraction(): Promise<void> {
    const context = this.ensureContext();

    if (!context || context.state === 'running') {
      return;
    }

    await context.resume();
  }

  startMusicLoop(mode: MusicMode): void {
    this.activeMode = mode;

    if (!this.enabled) {
      return;
    }

    const context = this.ensureContext();
    if (!context) {
      return;
    }

    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }

    const intervalMs = mode === 'bonus' ? 320 : mode === 'run' ? 420 : 520;
    this.beatIndex = 0;

    this.musicTimer = window.setInterval(() => {
      this.tickMusic();
    }, intervalMs);

    this.tickMusic();
  }

  stopMusicLoop(): void {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  playUiTap(): void {
    this.playTone(460, 0.09, { waveform: 'square', volume: 0.03 });
    this.playTone(680, 0.08, { waveform: 'triangle', volume: 0.02, delay: 0.05 });
  }

  playDeny(): void {
    this.playTone(210, 0.14, { waveform: 'sawtooth', volume: 0.035 });
  }

  playServiceUse(): void {
    this.playTone(330, 0.08, { waveform: 'triangle', volume: 0.03 });
    this.playTone(520, 0.06, { waveform: 'triangle', volume: 0.02, delay: 0.04 });
  }

  playPurchase(success: boolean): void {
    if (success) {
      this.playTone(440, 0.1, { waveform: 'triangle', volume: 0.035 });
      this.playTone(660, 0.1, { waveform: 'triangle', volume: 0.03, delay: 0.06 });
      this.playTone(880, 0.08, { waveform: 'sine', volume: 0.02, delay: 0.12 });
      return;
    }

    this.playDeny();
  }

  playEncounterResult(points: number): void {
    if (points >= 120) {
      this.playTone(400, 0.09, { waveform: 'triangle', volume: 0.035 });
      this.playTone(560, 0.09, { waveform: 'triangle', volume: 0.03, delay: 0.06 });
      this.playTone(770, 0.1, { waveform: 'sine', volume: 0.02, delay: 0.12 });
      return;
    }

    if (points >= 40) {
      this.playTone(360, 0.08, { waveform: 'triangle', volume: 0.028 });
      this.playTone(520, 0.08, { waveform: 'triangle', volume: 0.024, delay: 0.05 });
      return;
    }

    this.playTone(260, 0.1, { waveform: 'sawtooth', volume: 0.03 });
  }

  playMinigameHit(): void {
    this.playTone(820, 0.06, { waveform: 'square', volume: 0.024 });
  }

  playMinigameMiss(): void {
    this.playTone(180, 0.08, { waveform: 'square', volume: 0.02 });
  }

  private tickMusic(): void {
    if (!this.enabled) {
      return;
    }

    const context = this.ensureContext();
    if (!context || context.state !== 'running') {
      return;
    }

    const menuRoots = [196, 220, 247, 165] as const;
    const runRoots = [185, 220, 262, 196, 233] as const;
    const bonusRoots = [294, 330, 370, 392] as const;

    const roots =
      this.activeMode === 'menu' ? menuRoots : this.activeMode === 'bonus' ? bonusRoots : runRoots;
    const root = roots[this.beatIndex % roots.length];

    this.playTone(root, 0.22, { waveform: 'triangle', volume: 0.024 });
    this.playTone(root * 1.5, 0.14, { waveform: 'sine', volume: 0.016, delay: 0.06 });

    if (this.beatIndex % 2 === 0) {
      this.playTone(root * 2, 0.09, { waveform: 'square', volume: 0.012, delay: 0.12 });
    }

    this.beatIndex += 1;
  }

  private playTone(frequency: number, duration: number, options: ToneOptions): void {
    if (!this.enabled) {
      return;
    }

    const context = this.ensureContext();
    if (!context || context.state !== 'running' || !this.masterGain) {
      return;
    }

    const waveform = options.waveform ?? 'sine';
    const volume = options.volume ?? 0.03;
    const attack = options.attack ?? 0.008;
    const release = options.release ?? 0.05;
    const delay = options.delay ?? 0;

    const oscillator = context.createOscillator();
    oscillator.type = waveform;
    oscillator.frequency.value = frequency;

    const gain = context.createGain();
    const startAt = context.currentTime + delay;
    const endAt = startAt + duration;

    gain.gain.setValueAtTime(0.00001, startAt);
    gain.gain.exponentialRampToValueAtTime(volume, startAt + attack);
    gain.gain.exponentialRampToValueAtTime(0.00001, Math.max(startAt + attack + 0.01, endAt - release));

    oscillator.connect(gain);
    gain.connect(this.masterGain);

    oscillator.start(startAt);
    oscillator.stop(endAt);
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') {
      return null;
    }

    if (!this.context) {
      this.context = new window.AudioContext();
      this.masterGain = this.context.createGain();
      this.masterGain.gain.value = 0.55;
      this.masterGain.connect(this.context.destination);
    }

    return this.context;
  }
}

export const audioSystem = new AudioSystem();