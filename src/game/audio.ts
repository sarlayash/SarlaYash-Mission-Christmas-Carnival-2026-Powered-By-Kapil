/**
 * Procedural Web Audio API sound & holiday music-box synthesizer.
 * Zero external audio files required — works offline and inside PWAs.
 */
class AudioEngine {
  private ctx: AudioContext | null = null;
  private soundEnabled = true;
  private musicEnabled = true;
  private musicTimer: number | null = null;
  private noteIndex = 0;

  // Gentle celesta / music-box holiday motif (frequencies in Hz)
  private readonly melody = [
    392.0, 523.25, 493.88, 523.25, 659.25, 587.33, 523.25, 440.0,
    392.0, 440.0, 523.25, 493.88, 392.0, 329.63, 392.0, 0,
    523.25, 659.25, 587.33, 659.25, 783.99, 659.25, 587.33, 523.25,
    493.88, 440.0, 493.88, 587.33, 523.25, 0, 0, 0,
  ];

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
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

  public unlock(): void {
    this.ensureContext();
    if (this.musicEnabled && this.soundEnabled) {
      this.startMusic();
    }
  }

  public setSoundEnabled(enabled: boolean): void {
    this.soundEnabled = enabled;
    if (!enabled) {
      this.stopMusic();
    } else if (this.musicEnabled) {
      this.startMusic();
    }
  }

  public setMusicEnabled(enabled: boolean): void {
    this.musicEnabled = enabled;
    if (!enabled) {
      this.stopMusic();
    } else if (this.soundEnabled) {
      this.startMusic();
    }
  }

  public startMusic(): void {
    if (typeof window === 'undefined') return;
    if (this.musicTimer !== null || !this.musicEnabled || !this.soundEnabled) return;
    this.musicTimer = window.setInterval(() => {
      if (!this.musicEnabled || !this.soundEnabled) return;
      const ctx = this.ctx;
      if (!ctx || ctx.state !== 'running') return;
      const freq = this.melody[this.noteIndex % this.melody.length];
      this.noteIndex++;
      if (freq > 0) {
        this.playTone(freq, 0.42, 'sine', 0.022);
        this.playTone(freq * 2, 0.18, 'triangle', 0.008);
      }
    }, 390);
  }

  public stopMusic(): void {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.08,
    endFreq?: number,
    delay = 0
  ): void {
    if (!this.soundEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playJump(isDouble = false): void {
    if (isDouble) {
      this.playTone(390, 0.12, 'triangle', 0.085, 760);
      this.playTone(620, 0.09, 'sine', 0.04, 920, 0.03);
    } else {
      this.playTone(250, 0.14, 'triangle', 0.08, 540);
    }
  }

  public playLand(): void {
    this.playTone(135, 0.08, 'sine', 0.05, 65);
  }

  public playStep(): void {
    this.playTone(165 + Math.random() * 45, 0.045, 'triangle', 0.018, 90);
  }

  public playCollect(isStar = false): void {
    if (isStar) {
      this.playTone(587.33, 0.18, 'triangle', 0.08, undefined, 0);
      this.playTone(783.99, 0.22, 'triangle', 0.08, undefined, 0.07);
      this.playTone(1046.5, 0.34, 'sine', 0.09, undefined, 0.14);
    } else {
      this.playTone(659.25, 0.11, 'sine', 0.075, undefined, 0);
      this.playTone(987.77, 0.2, 'sine', 0.07, undefined, 0.06);
    }
  }

  public playGreet(): void {
    this.playTone(440, 0.12, 'sine', 0.055, undefined, 0);
    this.playTone(554.37, 0.18, 'sine', 0.055, undefined, 0.08);
  }

  public playSuccess(): void {
    this.playTone(523.25, 0.18, 'triangle', 0.09, undefined, 0);
    this.playTone(659.25, 0.18, 'triangle', 0.09, undefined, 0.09);
    this.playTone(783.99, 0.22, 'triangle', 0.09, undefined, 0.18);
    this.playTone(1046.5, 0.45, 'sine', 0.1, undefined, 0.28);
  }

  public playError(): void {
    this.playTone(230, 0.14, 'sawtooth', 0.045, 175, 0);
    this.playTone(185, 0.18, 'sawtooth', 0.04, 130, 0.1);
  }

  public playSleighBells(): void {
    for (let i = 0; i < 6; i++) {
      this.playTone(1320 + (i % 3) * 240, 0.12, 'sine', 0.045, 1680 + i * 40, i * 0.06);
    }
  }

  public playWheelTick(): void {
    this.playTone(760 + Math.random() * 120, 0.032, 'triangle', 0.05, 320);
  }
}

export const audioEngine = new AudioEngine();
