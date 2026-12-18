import { getDreadLevel } from '../core/time';
import type { TickCue } from '../core/types';
import melodyLenore from '../data/audio/melody_lenore.json';

/**
 * Procedural Web Audio API soundscape & horological synth for Meridian.
 * Generates warm melancholic drones, a rhythmic pocket-watch tick that accelerates
 * and turns dissonant toward 18:00, and tactile UI chimes — zero external assets.
 */
class AudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private droneGain: GainNode | null = null;
  private droneOscA: OscillatorNode | null = null;
  private droneOscB: OscillatorNode | null = null;
  private tickTimerId: number | null = null;
  private currentMinutes = 360;
  private isMuted = false;
  private volume = 0.45;
  private initialized = false;
  private isTickPhaseOdd = false;
  private clockTickEnabled = true;

  public unlockAndStart(): void {
    if (typeof window === 'undefined') return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.isMuted ? 0 : this.volume;
      this.masterGain.connect(this.ctx.destination);
      this.startAmbientDrone();
      this.scheduleNextTick();
      this.initialized = true;
    }
    const audioState = this.ctx.state as string;
    if (audioState === 'suspended' || audioState === 'interrupted') {
      void this.ctx.resume();
    }
  }

  public setSettings(volume: number, muted: boolean): void {
    this.volume = Math.max(0, Math.min(1, volume));
    this.isMuted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : this.volume, this.ctx.currentTime, 0.05);
    }
  }

  public updateTime(minutesOfDay: number): void {
    this.currentMinutes = minutesOfDay;
    if (!this.ctx || !this.droneOscB) return;
    const dread = getDreadLevel(minutesOfDay);
    // Subtle detune / dissonance shift as 18:00 approaches
    const baseFreqB = 164.81; // E3
    const dissonantFreq = baseFreqB - dread * 7.5; // pulls toward minor second tension
    this.droneOscB.frequency.setTargetAtTime(dissonantFreq, this.ctx.currentTime, 0.5);
  }

  private startAmbientDrone(): void {
    if (!this.ctx || !this.masterGain) return;
    this.droneGain = this.ctx.createGain();
    this.droneGain.gain.value = 0.07;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 340;

    this.droneOscA = this.ctx.createOscillator();
    this.droneOscA.type = 'triangle';
    this.droneOscA.frequency.value = 110; // A2

    this.droneOscB = this.ctx.createOscillator();
    this.droneOscB.type = 'sine';
    this.droneOscB.frequency.value = 164.81; // E3

    this.droneOscA.connect(filter);
    this.droneOscB.connect(filter);
    filter.connect(this.droneGain);
    this.droneGain.connect(this.masterGain);

    this.droneOscA.start();
    this.droneOscB.start();
  }

  private scheduleNextTick(): void {
    if (typeof window === 'undefined') return;
    if (this.tickTimerId !== null) {
      window.clearTimeout(this.tickTimerId);
    }
    const dread = getDreadLevel(this.currentMinutes);
    const intervalMs = Math.round(1200 - dread * 650); // 1200ms -> 550ms
    this.tickTimerId = window.setTimeout(() => {
      this.playWatchTick(dread);
      this.scheduleNextTick();
    }, intervalMs);
  }

  public setClockTickEnabled(enabled: boolean): void {
    this.clockTickEnabled = enabled;
    if (this.droneGain && this.ctx) {
      this.droneGain.gain.setTargetAtTime(enabled ? 0.07 : 0.015, this.ctx.currentTime, 0.35);
    }
  }

  private playWatchTick(dread: number): void {
    if (
      !this.clockTickEnabled ||
      !this.ctx ||
      !this.masterGain ||
      this.isMuted ||
      this.ctx.state !== 'running'
    ) {
      return;
    }
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    this.isTickPhaseOdd = !this.isTickPhaseOdd;
    const baseFreq = this.isTickPhaseOdd ? 1280 : 980;
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(baseFreq + dread * 220, now);

    const peak = 0.028 + dread * 0.032;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.05);
  }

  public playClueChime(): void {
    this.playToneSequence([523.25, 659.25, 783.99], 0.09, 0.11, 'sine');
  }

  public playDeductionChord(): void {
    this.playToneSequence([440, 554.37, 659.25, 880], 0.12, 0.16, 'triangle');
  }

  public playAnchorSeal(): void {
    this.playToneSequence([329.63, 493.88, 659.25], 0.11, 0.18, 'sine');
  }

  public playCatastropheBell(): void {
    if (!this.ctx || !this.masterGain || this.isMuted) return;
    const now = this.ctx.currentTime;
    const freqs = [110, 116.54, 220, 311.13];
    for (const f of freqs) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, now);

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(900, now);
      filter.frequency.exponentialRampToValueAtTime(140, now + 2.4);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.14, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.6);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 2.7);
    }
  }

  public playTickWhistle(cue: TickCue): void {
    if (cue === 'melodie') {
      this.playLenoreMelody(true);
      return;
    }
    if (cue === 'kurz') {
      this.playToneSequence([1318.5, 1567.98], 0.08, 0.1, 'sine');
      return;
    }
    if (cue === 'lang') {
      this.playToneSequence([880, 783.99, 659.25], 0.18, 0.28, 'sine');
      return;
    }
    // schnell
    this.playToneSequence([1396.91, 1567.98, 1760, 1975.53], 0.06, 0.08, 'triangle');
  }

  /**
   * Plays a gentle note from Lenore's melody scale when hovering/dragging across dial marks.
   */
  public playMenuNote(markIndex: number): void {
    this.unlockAndStart();
    // Scale anchored in D minor / Dorian from melody_lenore.json: D4, E4, F4, G4, A4, D5
    const scaleHz = [293.66, 329.63, 349.23, 392.0, 440.0, 587.33];
    const freq = scaleHz[((markIndex % scaleHz.length) + scaleHz.length) % scaleHz.length];
    this.playToneSequence([freq], 0.04, 0.22, 'triangle');
  }

  public playPocketWatchOpen(): void {
    this.unlockAndStart();
    this.playToneSequence([783.99, 1046.5], 0.045, 0.12, 'sine');
  }

  public playLenoreMelody(fragmentOnly = false): void {
    if (!this.ctx || !this.masterGain || this.isMuted) return;
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    const beatSec = 60 / melodyLenore.tempoBpm;
    const notes = fragmentOnly ? melodyLenore.notes.slice(0, 4) : melodyLenore.notes;
    let cursor = this.ctx.currentTime + 0.04;

    for (const note of notes) {
      const dur = note.beats * beatSec;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = fragmentOnly ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(note.freqHz, cursor);
      gain.gain.setValueAtTime(0.0001, cursor);
      gain.gain.exponentialRampToValueAtTime(0.07, cursor + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, cursor + Math.max(0.08, dur * 0.92));
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(cursor);
      osc.stop(cursor + dur);
      cursor += dur;
    }
  }

  public playTinnitusCut(): void {
    if (!this.ctx || !this.masterGain || this.isMuted) return;
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(3400, now);
    osc.frequency.exponentialRampToValueAtTime(2200, now + 1.4);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.055, now + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.5);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 1.55);
  }

  private playToneSequence(
    freqs: number[],
    stepSec: number,
    durationSec: number,
    type: OscillatorType,
  ): void {
    if (!this.ctx || !this.masterGain || this.isMuted) return;
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    const now = this.ctx.currentTime;
    freqs.forEach((freq, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const start = now + idx * stepSec;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.08, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + durationSec);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(start);
      osc.stop(start + durationSec + 0.02);
    });
  }

  public isReady(): boolean {
    return this.initialized;
  }
}

export const audioEngine = new AudioEngine();
