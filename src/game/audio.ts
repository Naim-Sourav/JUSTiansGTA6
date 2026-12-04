import * as Tone from 'tone';
import type { DrivableVehicle, VehicleKind } from './types';

const BUS_ENGINE_SOUND_URL = './assets/aistudio/bus-engine-looped-88729_5ccb86e6.mp3';

class SoundEngine {
  public enabled = true;
  private ready = false;
  private horn: Tone.Synth | null = null;
  private hornLow: Tone.Synth | null = null;
  private smash: Tone.NoiseSynth | null = null;
  private glassNoise: Tone.NoiseSynth | null = null;
  private skidFilter: Tone.Filter | null = null;
  private skidSynth: Tone.NoiseSynth | null = null;
  private airBrakeFilter: Tone.Filter | null = null;
  private airBrakeSynth: Tone.NoiseSynth | null = null;
  private chime: Tone.PolySynth | null = null;
  private buzz: Tone.MembraneSynth | null = null;

  // Real sampled looped bus diesel engine
  private busPlayer: Tone.Player | null = null;
  private busFilter: Tone.Filter | null = null;
  private busGain: Tone.Gain | null = null;
  private currentBusRate = 0.94;
  private lastBusActive = false;

  // Multi-layered procedural engine synth (supports electric, moto, cng, car, heavy diesel truck & fallback)
  private engineOsc: Tone.Oscillator | null = null;
  private engineSubOsc: Tone.Oscillator | null = null;
  private engineFilter: Tone.Filter | null = null;
  private engineGain: Tone.Gain | null = null;
  private engineSubGain: Tone.Gain | null = null;
  private dieselChugOsc: Tone.Oscillator | null = null;
  private dieselChugGain: Tone.Gain | null = null;
  private turboOsc: Tone.Oscillator | null = null;
  private turboGain: Tone.Gain | null = null;

  private rainNoise: Tone.Noise | null = null;
  private rainFilter: Tone.Filter | null = null;
  private rainGain: Tone.Gain | null = null;
  private lastTrafficHornAt = 0;
  private lastSkidAt = 0;
  private lastAirBrakeAt = 0;
  private lastEngineRampAt = 0;
  private lastEngineActive = false;
  private lastRainRampAt = 0;
  private lastRainVol = -1;
  private lastRainFreq = -1;

  public async init(): Promise<void> {
    if (this.ready) return;
    try {
      await Tone.start();
      this.horn = new Tone.Synth({
        oscillator: { type: 'sawtooth' },
        envelope: { attack: 0.01, decay: 0.12, sustain: 0.3, release: 0.1 },
      }).toDestination();
      this.horn.volume.value = -12;

      this.hornLow = new Tone.Synth({
        oscillator: { type: 'sawtooth' },
        envelope: { attack: 0.015, decay: 0.18, sustain: 0.45, release: 0.14 },
      }).toDestination();
      this.hornLow.volume.value = -10;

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

      this.skidFilter = new Tone.Filter(1650, 'bandpass').toDestination();
      this.skidFilter.Q.value = 3.2;
      this.skidSynth = new Tone.NoiseSynth({
        noise: { type: 'white' },
        envelope: { attack: 0.015, decay: 0.19, sustain: 0.04, release: 0.08 },
      }).connect(this.skidFilter);
      this.skidSynth.volume.value = -16;

      this.airBrakeFilter = new Tone.Filter(2300, 'bandpass').toDestination();
      this.airBrakeFilter.Q.value = 1.4;
      this.airBrakeSynth = new Tone.NoiseSynth({
        noise: { type: 'white' },
        envelope: { attack: 0.01, decay: 0.24, sustain: 0.02, release: 0.12 },
      }).connect(this.airBrakeFilter);
      this.airBrakeSynth.volume.value = -17;

      this.chime = new Tone.PolySynth(Tone.Synth, {
        oscillator: { type: 'triangle' },
        envelope: { attack: 0.01, decay: 0.14, sustain: 0.05, release: 0.2 },
      }).toDestination();
      this.chime.volume.value = -9;

      this.buzz = new Tone.MembraneSynth().toDestination();
      this.buzz.volume.value = -10;

      // Primary engine path
      this.engineGain = new Tone.Gain(0).toDestination();
      this.engineFilter = new Tone.Filter(180, 'lowpass').connect(this.engineGain);
      this.engineFilter.Q.value = 1.6;
      this.engineOsc = new Tone.Oscillator(42, 'sawtooth').connect(this.engineFilter).start();

      // Deep cylinder sub-harmonic path (gives diesel buses real chest thump & idle rumble)
      this.engineSubGain = new Tone.Gain(0).connect(this.engineFilter);
      this.engineSubOsc = new Tone.Oscillator(34, 'triangle').connect(this.engineSubGain).start();

      // Diesel combustion pulse LFO modulating filter cutoff for rhythmic bus idle chug
      this.dieselChugGain = new Tone.Gain(0).connect(this.engineFilter.frequency);
      this.dieselChugOsc = new Tone.Oscillator(9, 'sine').connect(this.dieselChugGain).start();

      // Subtle turbocharger spool whistle for heavy diesel buses & trucks under load
      this.turboGain = new Tone.Gain(0).toDestination();
      this.turboOsc = new Tone.Oscillator(360, 'sine').connect(this.turboGain).start();

      // Looped real bus diesel engine sample path
      this.busGain = new Tone.Gain(0).toDestination();
      this.busFilter = new Tone.Filter(1200, 'lowpass').connect(this.busGain);
      this.busFilter.Q.value = 0.7;
      this.busPlayer = new Tone.Player({
        url: BUS_ENGINE_SOUND_URL,
        loop: true,
        autostart: false,
        fadeIn: 0.04,
        fadeOut: 0.06,
        onerror: () => {
          // Keep procedural diesel synth as seamless fallback if sample fails to load
        },
      }).connect(this.busFilter);

      this.rainGain = new Tone.Gain(0).toDestination();
      this.rainFilter = new Tone.Filter(1250, 'bandpass').connect(this.rainGain);
      this.rainFilter.Q.value = 0.7;
      this.rainNoise = new Tone.Noise('pink').connect(this.rainFilter).start();

      this.ready = true;
    } catch {
      // Audio initialization may be blocked before user gesture
    }
  }

  private isBusVehicle(kind: VehicleKind): boolean {
    return kind === 'bus_local' || kind === 'bus_blue' || kind === 'bus_dd';
  }

  public updateEngine(
    absSpeed: number,
    vehicle: DrivableVehicle | null,
    active: boolean,
    rpmNorm?: number,
    throttleLoad = 0
  ): void {
    if (
      !this.ready ||
      !this.engineOsc ||
      !this.engineSubOsc ||
      !this.engineGain ||
      !this.engineSubGain ||
      !this.engineFilter ||
      !this.dieselChugOsc ||
      !this.dieselChugGain ||
      !this.turboOsc ||
      !this.turboGain
    ) {
      return;
    }
    try {
      const nowMs = performance.now();
      if (!this.enabled || !active || !vehicle) {
        if (!this.lastEngineActive) return;
        this.lastEngineActive = false;
        this.lastBusActive = false;
        this.lastEngineRampAt = nowMs;
        this.engineGain.gain.rampTo(0, 0.14);
        this.engineSubGain.gain.rampTo(0, 0.14);
        this.dieselChugGain.gain.rampTo(0, 0.12);
        this.turboGain.gain.rampTo(0, 0.12);
        this.busGain?.gain.rampTo(0, 0.14);
        return;
      }
      if (this.lastEngineActive && nowMs - this.lastEngineRampAt < 45) {
        return;
      }
      this.lastEngineActive = true;
      this.lastEngineRampAt = nowMs;

      const profile = vehicle.soundProfile;
      const speedRatio = Math.min(1.35, absSpeed / (vehicle.maxSpeed || 24));
      const normSpd =
        typeof rpmNorm === 'number'
          ? Math.min(1.35, speedRatio * 0.28 + rpmNorm * 0.88)
          : speedRatio;
      const load = Math.max(0, Math.min(1, throttleLoad));

      if (
        profile === 'diesel' &&
        this.isBusVehicle(vehicle.kind) &&
        this.busPlayer?.loaded &&
        this.busFilter &&
        this.busGain
      ) {
        if (!this.lastBusActive) {
          this.lastBusActive = true;
          this.engineGain.gain.rampTo(0, 0.12);
          this.engineSubGain.gain.rampTo(0, 0.12);
          this.dieselChugGain.gain.rampTo(0, 0.1);
          this.turboGain.gain.rampTo(0, 0.1);
        }
        if (this.busPlayer.state !== 'started') {
          this.busPlayer.start();
        }

        const isDoubleDecker = vehicle.kind === 'bus_dd';
        const isLocalBus = vehicle.kind === 'bus_local';
        const baseRate = isDoubleDecker ? 0.86 : isLocalBus ? 0.98 : 0.94;
        const rateSpan = isDoubleDecker ? 0.62 : isLocalBus ? 0.74 : 0.68;
        const cutoffBase = isDoubleDecker ? 920 : isLocalBus ? 1180 : 1050;
        const cutoffSpan = isDoubleDecker ? 1650 : isLocalBus ? 2100 : 1850;
        const idleVol = isDoubleDecker ? 0.24 : isLocalBus ? 0.23 : 0.22;
        const maxGainBoost = isDoubleDecker ? 0.24 : isLocalBus ? 0.24 : 0.23;

        const targetRate = Math.max(
          0.72,
          Math.min(2.05, baseRate + normSpd * rateSpan + load * 0.16)
        );
        this.currentBusRate += (targetRate - this.currentBusRate) * 0.35;
        this.busPlayer.playbackRate = this.currentBusRate;

        const targetCutoff = Math.min(4800, cutoffBase + normSpd * cutoffSpan + load * 650);
        const targetVol =
          absSpeed > 0.4 || load > 0.1
            ? idleVol + Math.min(1.2, normSpd) * maxGainBoost + load * 0.08
            : idleVol;

        this.busFilter.frequency.rampTo(targetCutoff, 0.09);
        this.busGain.gain.rampTo(targetVol, 0.09);
        return;
      }

      if (this.lastBusActive) {
        this.lastBusActive = false;
        this.busGain?.gain.rampTo(0, 0.12);
      }

      const targetType: Tone.ToneOscillatorType =
        profile === 'electric' || profile === 'car'
          ? 'triangle'
          : profile === 'cng'
            ? 'square'
            : 'sawtooth';

      if (this.engineOsc.type !== targetType) {
        this.engineOsc.type = targetType;
      }

      if (profile === 'diesel') {
        // Heavy Bangladeshi bus (fallback) / truck diesel engine:
        // Deep 36-78 Hz sub thump + 64-154 Hz combustion harmonics + rhythmic chug + soft turbo spool
        const isDoubleDecker = vehicle.kind === 'bus_dd';
        const isTruck = vehicle.kind === 'truck';
        const subBase = isDoubleDecker ? 31 : isTruck ? 33 : 35;
        const subSpan = isDoubleDecker ? 40 : 46;
        const mainBase = isDoubleDecker ? 62 : isTruck ? 65 : 68;
        const mainSpan = isDoubleDecker ? 82 : 94;

        const targetSubFreq = subBase + normSpd * subSpan;
        const targetFreq = mainBase + normSpd * mainSpan;
        const targetCutoff = 145 + normSpd * 270 + load * 125;
        const chugRate = 7.2 + normSpd * 17.5;
        const chugDepth = 26 + (1 - Math.min(1, normSpd * 0.7)) * 34 + load * 24;

        const idleVol = 0.044;
        const activeVol = idleVol + normSpd * 0.048 + load * 0.026;
        const targetVol = absSpeed > 0.4 || load > 0.1 ? activeVol : idleVol;
        const subLevel = 0.88 + load * 0.28;
        const turboFreq = 320 + normSpd * 720;
        const turboLevel = normSpd > 0.28 ? Math.max(0, (normSpd - 0.25) * 0.011 * (0.35 + load * 0.85)) : 0;

        this.engineOsc.frequency.rampTo(targetFreq, 0.09);
        this.engineSubOsc.frequency.rampTo(targetSubFreq, 0.09);
        this.engineSubGain.gain.rampTo(subLevel, 0.09);
        this.engineFilter.frequency.rampTo(targetCutoff, 0.09);
        this.engineGain.gain.rampTo(targetVol, 0.09);
        this.dieselChugOsc.frequency.rampTo(chugRate, 0.1);
        this.dieselChugGain.gain.rampTo(chugDepth, 0.1);
        this.turboOsc.frequency.rampTo(turboFreq, 0.12);
        this.turboGain.gain.rampTo(turboLevel, 0.12);
        return;
      }

      // Non-diesel profiles
      let baseFreq = 85;
      let freqSpan = 140;
      let cutoffBase = 240;
      let cutoffSpan = 480;
      let idleVol = 0.015;
      let maxVol = 0.06;
      let subLevel = 0.22;

      if (profile === 'moto') {
        baseFreq = 68;
        freqSpan = 160;
        cutoffBase = 280;
        cutoffSpan = 520;
        idleVol = 0.02;
        maxVol = 0.065;
        subLevel = 0.25;
      } else if (profile === 'cng') {
        baseFreq = 56;
        freqSpan = 110;
        cutoffBase = 210;
        cutoffSpan = 340;
        idleVol = 0.022;
        maxVol = 0.055;
        subLevel = 0.35;
      } else if (profile === 'car') {
        baseFreq = 48;
        freqSpan = 95;
        cutoffBase = 180;
        cutoffSpan = 320;
        idleVol = 0.015;
        maxVol = 0.05;
        subLevel = 0.42;
      } else {
        // electric Deshi Tesla
        baseFreq = 92;
        freqSpan = 155;
        cutoffBase = 260;
        cutoffSpan = 500;
        idleVol = 0.004;
        maxVol = 0.048;
        subLevel = 0.08;
      }

      const targetFreq = baseFreq + normSpd * freqSpan;
      const targetCutoff = cutoffBase + normSpd * cutoffSpan + load * 90;
      const targetVol = absSpeed > 0.4 ? idleVol + normSpd * maxVol + load * 0.012 : idleVol;

      this.engineOsc.frequency.rampTo(targetFreq, 0.08);
      this.engineSubOsc.frequency.rampTo(targetFreq * 0.5, 0.08);
      this.engineSubGain.gain.rampTo(subLevel, 0.08);
      this.engineFilter.frequency.rampTo(targetCutoff, 0.08);
      this.engineGain.gain.rampTo(targetVol, 0.08);
      this.dieselChugGain.gain.rampTo(0, 0.08);
      this.turboGain.gain.rampTo(0, 0.08);
    } catch {
      // Ignore transient audio ramp errors
    }
  }

  public playAirBrake(intensity = 0.8): void {
    if (!this.enabled || !this.ready || !this.airBrakeSynth || !this.airBrakeFilter) return;
    const nowMs = performance.now();
    if (nowMs - this.lastAirBrakeAt < 950) return;
    this.lastAirBrakeAt = nowMs;
    try {
      const clamped = Math.max(0.3, Math.min(1, intensity));
      this.airBrakeFilter.frequency.rampTo(2050 + clamped * 550, 0.03);
      this.airBrakeSynth.volume.value = -22 + clamped * 6;
      this.airBrakeSynth.triggerAttackRelease('8n');
    } catch {
      // ignore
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

  public playSoundBomb(kind?: VehicleKind | null): void {
    if (!this.enabled || !this.ready || !this.horn) return;
    try {
      const now = Tone.now();
      if (kind === 'bus_local' || kind === 'bus_blue' || kind === 'bus_dd' || kind === 'truck') {
        // Authentic Bangladeshi heavy bus/truck dual-tone air horn
        this.hornLow?.triggerAttackRelease('F#2', '8n', now);
        this.horn.triggerAttackRelease('A#2', '8n', now);
        this.hornLow?.triggerAttackRelease('F#2', '4n', now + 0.16);
        this.horn.triggerAttackRelease('A#2', '4n', now + 0.16);
      } else if (kind === 'car' || kind === 'vip_car') {
        this.chime?.triggerAttackRelease(['F4', 'A4'], '16n', now);
        this.chime?.triggerAttackRelease(['F4', 'A4'], '8n', now + 0.11);
      } else if (kind === 'cng' || kind === 'moto') {
        this.chime?.triggerAttackRelease('C5', '32n', now);
        this.chime?.triggerAttackRelease('C5', '32n', now + 0.08);
      } else {
        this.horn.triggerAttackRelease('G4', '16n', now);
        this.horn.triggerAttackRelease('B4', '16n', now + 0.09);
        this.horn.triggerAttackRelease('D5', '8n', now + 0.18);
      }
    } catch {
      // ignore
    }
  }

  public playTrafficHorn(kind: 'truck' | 'bus' | 'car' | 'cng' | 'moto' | 'vip'): void {
    if (!this.enabled || !this.ready || !this.horn || !this.chime) return;
    const nowMs = performance.now();
    if (nowMs - this.lastTrafficHornAt < 340) return;
    this.lastTrafficHornAt = nowMs;
    try {
      const now = Tone.now();
      if (kind === 'truck') {
        this.horn.triggerAttackRelease('F2', '8n', now);
        this.horn.triggerAttackRelease('G#2', '8n', now + 0.14);
      } else if (kind === 'bus') {
        this.horn.triggerAttackRelease('A2', '16n', now);
        this.horn.triggerAttackRelease('C#3', '8n', now + 0.09);
      } else if (kind === 'vip') {
        this.chime.triggerAttackRelease('A4', '32n', now);
        this.chime.triggerAttackRelease('D5', '16n', now + 0.08);
      } else if (kind === 'car') {
        this.chime.triggerAttackRelease('E4', '32n', now);
        this.chime.triggerAttackRelease('G#4', '32n', now + 0.07);
      } else {
        // cng or moto sharp double beep
        this.chime.triggerAttackRelease('B4', '64n', now);
        this.chime.triggerAttackRelease('B4', '64n', now + 0.07);
      }
    } catch {
      // ignore
    }
  }

  public playSkid(intensity = 0.8): void {
    if (!this.enabled || !this.ready || !this.skidSynth || !this.skidFilter) return;
    const nowMs = performance.now();
    const cooldownMs = intensity > 0.6 ? 210 : 380;
    if (nowMs - this.lastSkidAt < cooldownMs) return;
    this.lastSkidAt = nowMs;
    try {
      const clamped = Math.max(0.25, Math.min(1, intensity));
      this.skidFilter.frequency.rampTo(1350 + clamped * 680, 0.04);
      this.skidSynth.volume.value = -22 + clamped * 8;
      this.skidSynth.triggerAttackRelease('16n');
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

  public playDoor(isBus: boolean, opening: boolean): void {
    if (!this.enabled || !this.ready) return;
    try {
      const now = Tone.now();
      if (isBus) {
        // Pneumatic air release hiss + mechanical latch click
        if (this.skidFilter && this.skidSynth) {
          this.skidFilter.frequency.rampTo(opening ? 2200 : 1450, 0.03);
          this.skidSynth.volume.value = -19;
          this.skidSynth.triggerAttackRelease('16n', now);
        }
        this.buzz?.triggerAttackRelease(opening ? 'C2' : 'A1', '32n', now + 0.05);
      } else {
        // Heavy truck door latch + solid steel thump
        this.buzz?.triggerAttackRelease(opening ? 'D2' : 'G1', '16n', now);
        this.glassNoise?.triggerAttackRelease('64n', now + (opening ? 0.01 : 0.04));
      }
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
      const nowMs = performance.now();
      if (!this.enabled || !active || intensity <= 0.02) {
        if (this.lastRainVol !== 0) {
          this.lastRainVol = 0;
          this.lastRainRampAt = nowMs;
          this.rainGain.gain.rampTo(0, 0.25);
        }
        return;
      }
      const targetVol = Math.min(0.065, intensity * 0.065);
      const targetFreq = 950 + intensity * 650;
      if (
        nowMs - this.lastRainRampAt < 80 ||
        (Math.abs(targetVol - this.lastRainVol) < 0.002 &&
          Math.abs(targetFreq - this.lastRainFreq) < 15)
      ) {
        return;
      }
      this.lastRainRampAt = nowMs;
      this.lastRainVol = targetVol;
      this.lastRainFreq = targetFreq;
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
      if (this.busPlayer) {
        if (this.busPlayer.state === 'started') {
          this.busPlayer.stop();
        }
        this.busPlayer.dispose();
      }
      this.busFilter?.dispose();
      this.busGain?.dispose();
      this.engineOsc?.stop();
      this.engineOsc?.dispose();
      this.engineSubOsc?.stop();
      this.engineSubOsc?.dispose();
      this.dieselChugOsc?.stop();
      this.dieselChugOsc?.dispose();
      this.dieselChugGain?.dispose();
      this.turboOsc?.stop();
      this.turboOsc?.dispose();
      this.turboGain?.dispose();
      this.engineFilter?.dispose();
      this.engineSubGain?.dispose();
      this.engineGain?.dispose();
      this.rainNoise?.stop();
      this.rainNoise?.dispose();
      this.rainFilter?.dispose();
      this.rainGain?.dispose();
      this.horn?.dispose();
      this.hornLow?.dispose();
      this.smash?.dispose();
      this.glassNoise?.dispose();
      this.skidSynth?.dispose();
      this.skidFilter?.dispose();
      this.airBrakeSynth?.dispose();
      this.airBrakeFilter?.dispose();
      this.chime?.dispose();
      this.buzz?.dispose();
    } catch {
      // ignore
    }
    this.busPlayer = null;
    this.busFilter = null;
    this.busGain = null;
    this.lastBusActive = false;
    this.lastEngineActive = false;
    this.ready = false;
  }
}

export const AudioFX = new SoundEngine();
