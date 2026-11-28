import * as Tone from 'tone';
import type { DrivableVehicle } from './types';

class SoundEngine {
  public enabled = true;
  private ready = false;
  private horn: Tone.Synth | null = null;
  private smash: Tone.NoiseSynth | null = null;
  private glassNoise: Tone.NoiseSynth | null = null;
  private chime: Tone.PolySynth | null = null;
  private buzz: Tone.MembraneSynth | null = null;
  private engineOsc: Tone.Oscillator | null = null;
  private engineFilter: Tone.Filter | null = null;
  private engineGain: Tone.Gain | null = null;
  private rainNoise: Tone.Noise | null = null;
  private rainFilter: Tone.Filter | null = null;
  private rainGain: Tone.Gain | null = null;

  public async init(): Promise<void> {
    if (this.ready) return;
    try {
      await Tone.start();
      this.horn = new Tone.Synth({
        oscillator: { type: 'sawtooth' },
        envelope: { attack: 0.01, decay: 0.12, sustain: 0.3, release: 0.1 },
      }).toDestination();
      this.horn.volume.value = -12;

      this.smash = new Tone.NoiseSynth({
        noise: { type: 'white' },
        envelope: { attack: 0.005, decay: 0.18, sustain: 0 },
      }).toDestination();
      this.smash.volume.value = -8;

      this.glassNoise = new Tone.NoiseSynth({
        noise: { type: 'pink' },
        envelope: { attack: 0.002, decay: 0.14, sustain: 0 },
      }).toDestination();
      this.glassNoise.volume.value = -11;

      this.chime = new Tone.PolySynth(Tone.Synth, {
        oscillator: { type: 'triangle' },
        envelope: { attack: 0.01, decay: 0.14, sustain: 0.05, release: 0.2 },
      }).toDestination();
      this.chime.volume.value = -9;

      this.buzz = new Tone.MembraneSynth().toDestination();
      this.buzz.volume.value = -10;

      this.engineGain = new Tone.Gain(0).toDestination();
      this.engineFilter = new Tone.Filter(180, 'lowpass').connect(this.engineGain);
      this.engineOsc = new Tone.Oscillator(42, 'sawtooth').connect(this.engineFilter).start();

      this.rainGain = new Tone.Gain(0).toDestination();
      this.rainFilter = new Tone.Filter(1250, 'bandpass').connect(this.rainGain);
      this.rainFilter.Q.value = 0.7;
      this.rainNoise = new Tone.Noise('pink').connect(this.rainFilter).start();

      this.ready = true;
    } catch {
      // Audio initialization may be blocked before user gesture
    }
  }

  public updateEngine(absSpeed: number, vehicle: DrivableVehicle | null, active: boolean): void {
    if (!this.ready || !this.engineOsc || !this.engineGain || !this.engineFilter) return;
    try {
      if (!this.enabled || !active || !vehicle) {
        this.engineGain.gain.rampTo(0, 0.12);
        return;
      }

      const profile = vehicle.soundProfile;
      const targetType: Tone.ToneOscillatorType =
        profile === 'electric' || profile === 'car'
          ? 'triangle'
          : profile === 'cng'
            ? 'square'
            : 'sawtooth';

      if (this.engineOsc.type !== targetType) {
        this.engineOsc.type = targetType;
      }

      const normSpd = Math.min(1.4, absSpeed / (vehicle.maxSpeed || 24));
      let baseFreq = 85;
      let freqSpan = 140;
      let cutoffBase = 240;
      let cutoffSpan = 480;
      let idleVol = 0.015;
      let maxVol = 0.06;

      if (profile === 'diesel') {
        baseFreq = 34;
        freqSpan = 58;
        cutoffBase = 135;
        cutoffSpan = 210;
        idleVol = 0.038;
        maxVol = 0.085;
      } else if (profile === 'moto') {
        baseFreq = 68;
        freqSpan = 160;
        cutoffBase = 280;
        cutoffSpan = 520;
        idleVol = 0.02;
        maxVol = 0.065;
      } else if (profile === 'cng') {
        baseFreq = 56;
        freqSpan = 110;
        cutoffBase = 210;
        cutoffSpan = 340;
        idleVol = 0.022;
        maxVol = 0.055;
      } else if (profile === 'car') {
        baseFreq = 48;
        freqSpan = 95;
        cutoffBase = 180;
        cutoffSpan = 320;
        idleVol = 0.015;
        maxVol = 0.05;
      } else {
        // electric Deshi Tesla
        baseFreq = 92;
        freqSpan = 155;
        cutoffBase = 260;
        cutoffSpan = 500;
        idleVol = 0.004;
        maxVol = 0.048;
      }

      const targetFreq = baseFreq + normSpd * freqSpan;
      const targetCutoff = cutoffBase + normSpd * cutoffSpan;
      const targetVol = absSpeed > 0.4 ? idleVol + normSpd * maxVol : idleVol;

      this.engineOsc.frequency.rampTo(targetFreq, 0.08);
      this.engineFilter.frequency.rampTo(targetCutoff, 0.08);
      this.engineGain.gain.rampTo(targetVol, 0.08);
    } catch {
      // Ignore transient audio ramp errors
    }
  }

  public playCurbThud(): void {
    if (!this.enabled || !this.ready || !this.buzz) return;
    try {
      this.buzz.triggerAttackRelease('G1', '32n');
    } catch {
      // ignore
    }
  }

  public playSmash(): void {
    if (!this.enabled || !this.ready || !this.smash || !this.buzz) return;
    try {
      this.smash.triggerAttackRelease('16n');
      this.buzz.triggerAttackRelease('C2', '16n');
    } catch {
      // ignore
    }
  }

  public playGlassShatter(): void {
    if (!this.enabled || !this.ready) return;
    try {
      this.glassNoise?.triggerAttackRelease('16n');
      const now = Tone.now();
      this.chime?.triggerAttackRelease(['E6', 'B6'], '64n', now);
      this.chime?.triggerAttackRelease(['G#6'], '64n', now + 0.04);
    } catch {
      // ignore
    }
  }

  public playSoundBomb(): void {
    if (!this.enabled || !this.ready || !this.horn) return;
    try {
      const now = Tone.now();
      this.horn.triggerAttackRelease('G4', '16n', now);
      this.horn.triggerAttackRelease('B4', '16n', now + 0.09);
      this.horn.triggerAttackRelease('D5', '8n', now + 0.18);
    } catch {
      // ignore
    }
  }

  public playCharge(): void {
    if (!this.enabled || !this.ready || !this.chime) return;
    try {
      this.chime.triggerAttackRelease(['E5', 'G#5'], '32n');
    } catch {
      // ignore
    }
  }

  public playBribe(): void {
    if (!this.enabled || !this.ready || !this.chime) return;
    try {
      const now = Tone.now();
      this.chime.triggerAttackRelease('C5', '16n', now);
      this.chime.triggerAttackRelease('E5', '16n', now + 0.08);
      this.chime.triggerAttackRelease('G5', '8n', now + 0.16);
    } catch {
      // ignore
    }
  }

  public playGameOver(): void {
    if (!this.enabled || !this.ready || !this.smash || !this.horn) return;
    try {
      const now = Tone.now();
      this.smash.triggerAttackRelease('4n', now);
      this.horn.triggerAttackRelease('C3', '4n', now + 0.05);
      this.horn.triggerAttackRelease('A2', '2n', now + 0.28);
    } catch {
      // ignore
    }
  }

  public updateRain(intensity: number, active: boolean): void {
    if (!this.ready || !this.rainGain || !this.rainFilter) return;
    try {
      if (!this.enabled || !active || intensity <= 0.02) {
        this.rainGain.gain.rampTo(0, 0.25);
        return;
      }
      const targetVol = Math.min(0.065, intensity * 0.065);
      const targetFreq = 950 + intensity * 650;
      this.rainFilter.frequency.rampTo(targetFreq, 0.25);
      this.rainGain.gain.rampTo(targetVol, 0.25);
    } catch {
      // ignore
    }
  }

  public playThunder(): void {
    if (!this.enabled || !this.ready || !this.buzz || !this.smash) return;
    try {
      const now = Tone.now();
      this.buzz.triggerAttackRelease('C1', '2n', now);
      this.smash.triggerAttackRelease('4n', now + 0.06);
    } catch {
      // ignore
    }
  }

  public dispose(): void {
    try {
      this.engineOsc?.stop();
      this.engineOsc?.dispose();
      this.engineFilter?.dispose();
      this.engineGain?.dispose();
      this.rainNoise?.stop();
      this.rainNoise?.dispose();
      this.rainFilter?.dispose();
      this.rainGain?.dispose();
      this.horn?.dispose();
      this.smash?.dispose();
      this.glassNoise?.dispose();
      this.chime?.dispose();
      this.buzz?.dispose();
    } catch {
      // ignore
    }
    this.ready = false;
  }
}

export const AudioFX = new SoundEngine();
