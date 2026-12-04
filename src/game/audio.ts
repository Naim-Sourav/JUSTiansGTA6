import * as Tone from 'tone';
import type { DrivableVehicle, VehicleKind } from './types';

const BUS_ENGINE_SOUND_URL = './assets/aistudio/bus-engine-looped-88729_5ccb86e6.mp3';
const TRUCK_ENGINE_SOUND_URL =
  './assets/aistudio/freesound_community-hyundai-hd1000-tractor-truck-engine-sound-42636_205606cd.mp3';
const CNG_HORN_SOUND_URL = './assets/aistudio/mixkit-small-car-horn-717_c3da5856.wav';
const CAR_HORN_SOUND_URL = './assets/aistudio/mixkit-car-horn-718_dd0e61ef.wav';
const CAR_DOUBLE_HORN_SOUND_URL = './assets/aistudio/mixkit-car-double-horn-719_15c38365.wav';
const FIRE_TRUCK_HORN_SOUND_URL =
  './assets/aistudio/Blastwave_FX_FireTruckHorn_AP1.1059_c99e4e5e.mp3';
const SEMI_TRUCK_HORN_SOUND_URL =
  './assets/aistudio/Blastwave_FX_SemiTruckHornHonk_BW.20322_bfd2a01e.mp3';
const CRASH_HEADON_SOUND_URL =
  './assets/aistudio/zapsplat_impacts_car_crash_smash_head_on_23549_c6b4cda9.mp3';
const CRASH_AUTO_SOUND_URL =
  './assets/aistudio/Blastwave_FX_CrashAuto_S08IM.3_a326cda6.mp3';
const AIR_BRAKE_SOUND_URL =
  './assets/aistudio/freesound_community-air_brakes_loud_fade_out-96993_b566beac.mp3';
const TRUCK_JAKE_BRAKE_SOUND_URL =
  './assets/aistudio/freesound_community-diesel-truck-jake-brake-and-air-brake-63219_c7982ac9.mp3';
const RAIN_LOOP_SOUND_URL =
  './assets/aistudio/dragon-studio-gentle-rain-07-437321_4bbeffc7.mp3';
const THUNDER_LOUD_SOUND_URL =
  './assets/aistudio/universfield-loud-thunder-192165_24da8f85.mp3';
const THUNDER_STRIKE_SOUND_URL =
  './assets/aistudio/universfield-thunder-strike-124463_50c22a0d.mp3';
const THUNDER_CLAP_SOUND_URL =
  './assets/aistudio/freesound_community-big-thunder-clap-99753_3f97c7ca.mp3';
const TIRE_SCREECH_1_SOUND_URL =
  './assets/aistudio/floraphonic-rubber-tire-screech-7-202580_701dceb0.mp3';
const TIRE_SCREECH_2_SOUND_URL =
  './assets/aistudio/floraphonic-rubber-tire-screech-11-202583_9e6d2255.mp3';
const GRAVEL_SKID_SOUND_URL =
  './assets/aistudio/freesound_community-braking-on-gravel-bike-14691_ee7446f8.mp3';
const FOOTSTEP_ASPHALT_SOUND_URL =
  './assets/aistudio/yarzur_ofc-st3-footstep-sfx-323056_6b7c9489.mp3';
const FOOTSTEP_GRAVEL_SOUND_URL =
  './assets/aistudio/dragon-studio-footsteps-on-gravel-2-397986_421d9c46.mp3';

// Cropped, normalized & crossfade-looped vehicle, pass-by, wind & street ambience assets
const CAR_ENGINE_SOUND_URL = './assets/audio/car_engine_loop.mp3';
const CNG_ENGINE_SOUND_URL = './assets/audio/cng_engine_loop.mp3';
const MOTO_ENGINE_SOUND_URL = './assets/audio/moto_engine_loop.mp3';
const ENGINE_RUMBLE_SOUND_URL = './assets/audio/engine_rumble_loop.mp3';
const ENGINE_START_SOUND_URL = './assets/audio/engine_start.mp3';
const MOTO_REV_SOUND_URL = './assets/audio/moto_rev.mp3';

const PASS_CAR_1_SOUND_URL = './assets/audio/pass_car_1.mp3';
const PASS_CAR_2_SOUND_URL = './assets/audio/pass_car_2.mp3';
const PASS_CAR_3_SOUND_URL = './assets/audio/pass_car_3.mp3';
const PASS_TRUCK_1_SOUND_URL = './assets/audio/pass_truck_1.mp3';
const PASS_TRUCK_2_SOUND_URL = './assets/audio/pass_truck_2.mp3';

const AMBIENCE_SUBURBAN_SOUND_URL = './assets/audio/ambience_suburban_loop.mp3';
const AMBIENCE_CITY_SOUND_URL = './assets/audio/ambience_city_loop.mp3';
const WIND_SPEED_SOUND_URL = './assets/audio/wind_speed_loop.mp3';
const WIND_NIGHT_SOUND_URL = './assets/audio/wind_night_loop.mp3';

const GRAVEL_STEP_SLICES: ReadonlyArray<readonly [number, number]> = [
  [0.12, 0.25],
  [0.65, 0.27],
  [1.43, 0.32],
  [2.05, 0.28],
];

export type AiTrafficAudioClass = 'bus' | 'truck' | 'car' | 'cng' | 'moto';

export interface SpatialAudioCue {
  distanceM?: number;
  pan?: number;
  fwdRatio?: number;
}

export interface AiTrafficEngineEntry {
  distanceM: number;
  pan: number;
  speedMps: number;
  fwdRatio: number;
  isStopped: boolean;
}

interface AiEngineSlot {
  player: Tone.Player;
  filter: Tone.Filter;
  panner: Tone.Panner;
  gain: Tone.Gain;
  active: boolean;
  rate: number;
  maxVol: number;
  idleVol: number;
  baseRate: number;
  rateSpan: number;
  maxSpeedRef: number;
  maxCutoff: number;
}

class SoundEngine {
  public enabled = true;
  private ready = false;
  private initPromise: Promise<void> | null = null;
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

  // Real sampled looped bus & truck diesel engines
  private busPlayer: Tone.Player | null = null;
  private busFilter: Tone.Filter | null = null;
  private busGain: Tone.Gain | null = null;
  private currentBusRate = 0.94;
  private lastBusActive = false;

  private truckPlayer: Tone.Player | null = null;
  private truckFilter: Tone.Filter | null = null;
  private truckGain: Tone.Gain | null = null;
  private currentTruckRate = 0.9;
  private lastTruckActive = false;

  // Real sampled looped car, CNG, motorcycle & cabin/road rumble paths
  private carPlayer: Tone.Player | null = null;
  private carFilter: Tone.Filter | null = null;
  private carGain: Tone.Gain | null = null;
  private currentCarRate = 0.88;
  private lastCarActive = false;

  private cngPlayer: Tone.Player | null = null;
  private cngFilter: Tone.Filter | null = null;
  private cngGain: Tone.Gain | null = null;
  private currentCngRate = 0.94;
  private lastCngActive = false;

  private motoPlayer: Tone.Player | null = null;
  private motoFilter: Tone.Filter | null = null;
  private motoGain: Tone.Gain | null = null;
  private currentMotoRate = 0.78;
  private lastMotoActive = false;

  private rumblePlayer: Tone.Player | null = null;
  private rumbleFilter: Tone.Filter | null = null;
  private rumbleGain: Tone.Gain | null = null;
  private lastRumbleActive = false;

  // Engine ignition start & bike rev one-shots
  private engineStartPlayer: Tone.Player | null = null;
  private motoRevPlayer: Tone.Player | null = null;

  // Real sampled horns — separate warm player horn path & spatialized AI traffic horn path
  private playerHornFilter: Tone.Filter | null = null;
  private cngHornPlayer: Tone.Player | null = null;
  private carHornPlayer: Tone.Player | null = null;
  private carDoubleHornPlayer: Tone.Player | null = null;
  private fireTruckHornPlayer: Tone.Player | null = null;
  private semiTruckHornPlayer: Tone.Player | null = null;
  private carHornToggle = false;

  private trafficHornFilter: Tone.Filter | null = null;
  private trafficHornPanner: Tone.Panner | null = null;
  private trafficCngHornPlayer: Tone.Player | null = null;
  private trafficCarHornPlayer: Tone.Player | null = null;
  private trafficCarDoubleHornPlayer: Tone.Player | null = null;
  private trafficFireTruckHornPlayer: Tone.Player | null = null;
  private trafficSemiTruckHornPlayer: Tone.Player | null = null;
  private trafficHornSynth: Tone.Synth | null = null;
  private trafficChimeSynth: Tone.PolySynth | null = null;

  // Real-time spatialized AI traffic engine slots (nearest bus, truck, car, cng, moto)
  private aiTrafficSlots: Partial<Record<AiTrafficAudioClass, AiEngineSlot>> = {};
  private lastAiTrafficRampAt = 0;
  private lastAiTrafficActive = false;

  // Spatialized traffic Doppler pass-by players
  private passFilter: Tone.Filter | null = null;
  private passPanner: Tone.Panner | null = null;
  private passCar1Player: Tone.Player | null = null;
  private passCar2Player: Tone.Player | null = null;
  private passCar3Player: Tone.Player | null = null;
  private passTruck1Player: Tone.Player | null = null;
  private passTruck2Player: Tone.Player | null = null;
  private passCarIndex = 0;
  private passTruckToggle = false;
  private lastPassByAt = 0;

  // Continuous surrounding street ambience & speed/night wind loops
  private suburbanAmbPlayer: Tone.Player | null = null;
  private suburbanAmbFilter: Tone.Filter | null = null;
  private suburbanAmbGain: Tone.Gain | null = null;

  private cityAmbPlayer: Tone.Player | null = null;
  private cityAmbFilter: Tone.Filter | null = null;
  private cityAmbGain: Tone.Gain | null = null;

  private speedWindPlayer: Tone.Player | null = null;
  private speedWindFilter: Tone.Filter | null = null;
  private speedWindGain: Tone.Gain | null = null;

  private nightWindPlayer: Tone.Player | null = null;
  private nightWindFilter: Tone.Filter | null = null;
  private nightWindGain: Tone.Gain | null = null;

  private lastAmbienceActive = false;
  private lastAmbienceRampAt = 0;

  // Spatialized crashes, air brakes, skids, rain, thunder & footsteps
  private crashFilter: Tone.Filter | null = null;
  private crashPanner: Tone.Panner | null = null;
  private crashHeadOnPlayer: Tone.Player | null = null;
  private crashAutoPlayer: Tone.Player | null = null;
  private crashToggle = false;

  private airBrakePlayer: Tone.Player | null = null;
  private truckJakeBrakePlayer: Tone.Player | null = null;

  private skidOutFilter: Tone.Filter | null = null;
  private skidOutPanner: Tone.Panner | null = null;
  private tireScreech1Player: Tone.Player | null = null;
  private tireScreech2Player: Tone.Player | null = null;
  private gravelSkidPlayer: Tone.Player | null = null;
  private screechToggle = false;

  private rainPlayer: Tone.Player | null = null;
  private rainSampleFilter: Tone.Filter | null = null;
  private rainSampleGain: Tone.Gain | null = null;

  private thunderLoudPlayer: Tone.Player | null = null;
  private thunderStrikePlayer: Tone.Player | null = null;
  private thunderClapPlayer: Tone.Player | null = null;

  private asphaltFootstepPlayer: Tone.Player | null = null;
  private gravelFootstepPlayer: Tone.Player | null = null;
  private gravelStepIndex = 0;

  private lastPlayerStart = new Map<Tone.Player, number>();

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
  private lastSmashAt = 0;
  private lastSkidAt = 0;
  private lastAirBrakeAt = 0;
  private lastFootstepAt = 0;
  private lastEngineRampAt = 0;
  private lastEngineActive = false;
  private lastRainRampAt = 0;
  private lastRainVol = -1;
  private lastRainFreq = -1;

  public async init(): Promise<void> {
    if (this.ready) return;
    if (this.initPromise) return this.initPromise;
    this.initPromise = (async () => {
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

      // Looped real bus & truck diesel engine sample paths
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

      this.truckGain = new Tone.Gain(0).toDestination();
      this.truckFilter = new Tone.Filter(1050, 'lowpass').connect(this.truckGain);
      this.truckFilter.Q.value = 0.7;
      this.truckPlayer = new Tone.Player({
        url: TRUCK_ENGINE_SOUND_URL,
        loop: true,
        autostart: false,
        fadeIn: 0.05,
        fadeOut: 0.08,
        onerror: () => {},
      }).connect(this.truckFilter);

      // Car, CNG, motorcycle & low-end engine/road rumble loop paths
      this.carGain = new Tone.Gain(0).toDestination();
      this.carFilter = new Tone.Filter(1200, 'lowpass').connect(this.carGain);
      this.carFilter.Q.value = 0.7;
      this.carPlayer = new Tone.Player({
        url: CAR_ENGINE_SOUND_URL,
        loop: true,
        autostart: false,
        fadeIn: 0.06,
        fadeOut: 0.08,
        onerror: () => {},
      }).connect(this.carFilter);

      this.cngGain = new Tone.Gain(0).toDestination();
      this.cngFilter = new Tone.Filter(1500, 'lowpass').connect(this.cngGain);
      this.cngFilter.Q.value = 0.85;
      this.cngPlayer = new Tone.Player({
        url: CNG_ENGINE_SOUND_URL,
        loop: true,
        autostart: false,
        fadeIn: 0.05,
        fadeOut: 0.07,
        onerror: () => {},
      }).connect(this.cngFilter);

      this.motoGain = new Tone.Gain(0).toDestination();
      this.motoFilter = new Tone.Filter(1600, 'lowpass').connect(this.motoGain);
      this.motoFilter.Q.value = 0.8;
      this.motoPlayer = new Tone.Player({
        url: MOTO_ENGINE_SOUND_URL,
        loop: true,
        autostart: false,
        fadeIn: 0.05,
        fadeOut: 0.07,
        onerror: () => {},
      }).connect(this.motoFilter);

      this.rumbleGain = new Tone.Gain(0).toDestination();
      this.rumbleFilter = new Tone.Filter(240, 'lowpass').connect(this.rumbleGain);
      this.rumbleFilter.Q.value = 0.65;
      this.rumblePlayer = new Tone.Player({
        url: ENGINE_RUMBLE_SOUND_URL,
        loop: true,
        autostart: false,
        fadeIn: 0.08,
        fadeOut: 0.1,
        onerror: () => {},
      }).connect(this.rumbleFilter);

      const createOneShot = (url: string, fadeOut = 0.03): Tone.Player =>
        new Tone.Player({
          url,
          loop: false,
          autostart: false,
          fadeOut,
          onerror: () => {},
        }).toDestination();

      // Engine ignition crank & bike rev one-shots
      this.engineStartPlayer = createOneShot(ENGINE_START_SOUND_URL, 0.08);
      this.motoRevPlayer = createOneShot(MOTO_REV_SOUND_URL, 0.05);

      // Spatialized traffic Doppler pass-by players (distance lowpass -> stereo panner)
      this.passPanner = new Tone.Panner(0).toDestination();
      this.passFilter = new Tone.Filter(2800, 'lowpass').connect(this.passPanner);
      const createPassShot = (url: string): Tone.Player =>
        new Tone.Player({
          url,
          loop: false,
          autostart: false,
          fadeIn: 0.03,
          fadeOut: 0.08,
          onerror: () => {},
        }).connect(this.passFilter!);

      this.passCar1Player = createPassShot(PASS_CAR_1_SOUND_URL);
      this.passCar2Player = createPassShot(PASS_CAR_2_SOUND_URL);
      this.passCar3Player = createPassShot(PASS_CAR_3_SOUND_URL);
      this.passTruck1Player = createPassShot(PASS_TRUCK_1_SOUND_URL);
      this.passTruck2Player = createPassShot(PASS_TRUCK_2_SOUND_URL);

      // Warm lowpass-smoothed player horns (prevents piercing high-mid ringing)
      this.playerHornFilter = new Tone.Filter(2400, 'lowpass').toDestination();
      const createPlayerHorn = (url: string, fadeOut: number): Tone.Player =>
        new Tone.Player({
          url,
          loop: false,
          autostart: false,
          fadeOut,
          onerror: () => {},
        }).connect(this.playerHornFilter!);

      this.cngHornPlayer = createPlayerHorn(CNG_HORN_SOUND_URL, 0.03);
      this.carHornPlayer = createPlayerHorn(CAR_HORN_SOUND_URL, 0.03);
      this.carDoubleHornPlayer = createPlayerHorn(CAR_DOUBLE_HORN_SOUND_URL, 0.03);
      this.fireTruckHornPlayer = createPlayerHorn(FIRE_TRUCK_HORN_SOUND_URL, 0.05);
      this.semiTruckHornPlayer = createPlayerHorn(SEMI_TRUCK_HORN_SOUND_URL, 0.06);

      // Separate spatialized AI traffic horns (distance lowpass -> stereo panner)
      this.trafficHornPanner = new Tone.Panner(0).toDestination();
      this.trafficHornFilter = new Tone.Filter(1800, 'lowpass').connect(
        this.trafficHornPanner
      );
      const createTrafficHorn = (url: string, fadeOut: number): Tone.Player =>
        new Tone.Player({
          url,
          loop: false,
          autostart: false,
          fadeOut,
          onerror: () => {},
        }).connect(this.trafficHornFilter!);

      this.trafficCngHornPlayer = createTrafficHorn(CNG_HORN_SOUND_URL, 0.03);
      this.trafficCarHornPlayer = createTrafficHorn(CAR_HORN_SOUND_URL, 0.03);
      this.trafficCarDoubleHornPlayer = createTrafficHorn(CAR_DOUBLE_HORN_SOUND_URL, 0.03);
      this.trafficFireTruckHornPlayer = createTrafficHorn(FIRE_TRUCK_HORN_SOUND_URL, 0.05);
      this.trafficSemiTruckHornPlayer = createTrafficHorn(SEMI_TRUCK_HORN_SOUND_URL, 0.06);

      this.trafficHornSynth = new Tone.Synth({
        oscillator: { type: 'sawtooth' },
        envelope: { attack: 0.015, decay: 0.12, sustain: 0.25, release: 0.1 },
      }).connect(this.trafficHornFilter);
      this.trafficHornSynth.volume.value = -19;

      this.trafficChimeSynth = new Tone.PolySynth(Tone.Synth, {
        oscillator: { type: 'triangle' },
        envelope: { attack: 0.01, decay: 0.12, sustain: 0.04, release: 0.16 },
      }).connect(this.trafficHornFilter);
      this.trafficChimeSynth.volume.value = -18;

      // 5 spatialized AI traffic engine slots (nearest bus, truck, car, cng, moto)
      const createAiSlot = (
        url: string,
        cfg: {
          maxVol: number;
          idleVol: number;
          baseRate: number;
          rateSpan: number;
          maxSpeedRef: number;
          maxCutoff: number;
        }
      ): AiEngineSlot => {
        const gain = new Tone.Gain(0).toDestination();
        const panner = new Tone.Panner(0).connect(gain);
        const filter = new Tone.Filter(900, 'lowpass').connect(panner);
        filter.Q.value = 0.65;
        const player = new Tone.Player({
          url,
          loop: true,
          autostart: false,
          fadeIn: 0.08,
          fadeOut: 0.1,
          onerror: () => {},
        }).connect(filter);
        return {
          player,
          filter,
          panner,
          gain,
          active: false,
          rate: cfg.baseRate,
          ...cfg,
        };
      };

      this.aiTrafficSlots = {
        bus: createAiSlot(BUS_ENGINE_SOUND_URL, {
          maxVol: 0.16,
          idleVol: 0.085,
          baseRate: 0.82,
          rateSpan: 0.56,
          maxSpeedRef: 22,
          maxCutoff: 2150,
        }),
        truck: createAiSlot(TRUCK_ENGINE_SOUND_URL, {
          maxVol: 0.14,
          idleVol: 0.075,
          baseRate: 0.78,
          rateSpan: 0.5,
          maxSpeedRef: 19,
          maxCutoff: 1950,
        }),
        car: createAiSlot(CAR_ENGINE_SOUND_URL, {
          maxVol: 0.11,
          idleVol: 0.045,
          baseRate: 0.84,
          rateSpan: 0.64,
          maxSpeedRef: 24,
          maxCutoff: 2100,
        }),
        cng: createAiSlot(CNG_ENGINE_SOUND_URL, {
          maxVol: 0.11,
          idleVol: 0.05,
          baseRate: 0.9,
          rateSpan: 0.72,
          maxSpeedRef: 18,
          maxCutoff: 2350,
        }),
        moto: createAiSlot(MOTO_ENGINE_SOUND_URL, {
          maxVol: 0.1,
          idleVol: 0.04,
          baseRate: 0.76,
          rateSpan: 0.74,
          maxSpeedRef: 24,
          maxCutoff: 2450,
        }),
      };

      // Spatialized crashes, air brakes, soft-filtered skids, thunder & footsteps
      this.crashPanner = new Tone.Panner(0).toDestination();
      this.crashFilter = new Tone.Filter(3400, 'lowpass').connect(this.crashPanner);
      const createCrashShot = (url: string, fadeOut: number): Tone.Player =>
        new Tone.Player({
          url,
          loop: false,
          autostart: false,
          fadeOut,
          onerror: () => {},
        }).connect(this.crashFilter!);

      this.crashHeadOnPlayer = createCrashShot(CRASH_HEADON_SOUND_URL, 0.06);
      this.crashAutoPlayer = createCrashShot(CRASH_AUTO_SOUND_URL, 0.08);
      this.airBrakePlayer = createOneShot(AIR_BRAKE_SOUND_URL, 0.08);
      this.truckJakeBrakePlayer = new Tone.Player({
        url: TRUCK_JAKE_BRAKE_SOUND_URL,
        loop: false,
        autostart: false,
        fadeIn: 0.06,
        fadeOut: 0.14,
        onerror: () => {},
      }).toDestination();

      this.skidOutPanner = new Tone.Panner(0).toDestination();
      this.skidOutFilter = new Tone.Filter(2100, 'lowpass').connect(this.skidOutPanner);
      const createSkidShot = (url: string, fadeOut: number): Tone.Player =>
        new Tone.Player({
          url,
          loop: false,
          autostart: false,
          fadeIn: 0.02,
          fadeOut,
          onerror: () => {},
        }).connect(this.skidOutFilter!);

      this.tireScreech1Player = createSkidShot(TIRE_SCREECH_1_SOUND_URL, 0.07);
      this.tireScreech2Player = createSkidShot(TIRE_SCREECH_2_SOUND_URL, 0.07);
      this.gravelSkidPlayer = createSkidShot(GRAVEL_SKID_SOUND_URL, 0.08);
      this.thunderLoudPlayer = createOneShot(THUNDER_LOUD_SOUND_URL, 0.12);
      this.thunderStrikePlayer = createOneShot(THUNDER_STRIKE_SOUND_URL, 0.14);
      this.thunderClapPlayer = createOneShot(THUNDER_CLAP_SOUND_URL, 0.15);
      this.asphaltFootstepPlayer = createOneShot(FOOTSTEP_ASPHALT_SOUND_URL, 0.02);
      this.gravelFootstepPlayer = createOneShot(FOOTSTEP_GRAVEL_SOUND_URL, 0.03);

      // Continuous street ambience & wind loops
      this.suburbanAmbGain = new Tone.Gain(0).toDestination();
      this.suburbanAmbFilter = new Tone.Filter(2600, 'lowpass').connect(this.suburbanAmbGain);
      this.suburbanAmbPlayer = new Tone.Player({
        url: AMBIENCE_SUBURBAN_SOUND_URL,
        loop: true,
        autostart: false,
        fadeIn: 0.35,
        fadeOut: 0.35,
        onerror: () => {},
      }).connect(this.suburbanAmbFilter);

      this.cityAmbGain = new Tone.Gain(0).toDestination();
      this.cityAmbFilter = new Tone.Filter(2100, 'lowpass').connect(this.cityAmbGain);
      this.cityAmbPlayer = new Tone.Player({
        url: AMBIENCE_CITY_SOUND_URL,
        loop: true,
        autostart: false,
        fadeIn: 0.35,
        fadeOut: 0.35,
        onerror: () => {},
      }).connect(this.cityAmbFilter);

      this.speedWindGain = new Tone.Gain(0).toDestination();
      this.speedWindFilter = new Tone.Filter(950, 'lowpass').connect(this.speedWindGain);
      this.speedWindPlayer = new Tone.Player({
        url: WIND_SPEED_SOUND_URL,
        loop: true,
        autostart: false,
        fadeIn: 0.25,
        fadeOut: 0.25,
        onerror: () => {},
      }).connect(this.speedWindFilter);

      this.nightWindGain = new Tone.Gain(0).toDestination();
      this.nightWindFilter = new Tone.Filter(900, 'lowpass').connect(this.nightWindGain);
      this.nightWindPlayer = new Tone.Player({
        url: WIND_NIGHT_SOUND_URL,
        loop: true,
        autostart: false,
        fadeIn: 0.35,
        fadeOut: 0.35,
        onerror: () => {},
      }).connect(this.nightWindFilter);

      // Real sampled gentle rain loop + pink-noise fallback
      this.rainSampleGain = new Tone.Gain(0).toDestination();
      this.rainSampleFilter = new Tone.Filter(2000, 'lowpass').connect(this.rainSampleGain);
      this.rainPlayer = new Tone.Player({
        url: RAIN_LOOP_SOUND_URL,
        loop: true,
        autostart: false,
        fadeIn: 0.25,
        fadeOut: 0.25,
        onerror: () => {},
      }).connect(this.rainSampleFilter);

      this.rainGain = new Tone.Gain(0).toDestination();
      this.rainFilter = new Tone.Filter(1250, 'bandpass').connect(this.rainGain);
      this.rainFilter.Q.value = 0.7;
      this.rainNoise = new Tone.Noise('pink').connect(this.rainFilter).start();

      this.ready = true;
      } catch {
        // Audio initialization may be blocked before user gesture
      } finally {
        this.initPromise = null;
      }
    })();
    return this.initPromise;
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
      const deactivateSampleEngines = (
        except?: 'bus' | 'truck' | 'car' | 'cng' | 'moto'
      ) => {
        if (except !== 'bus' && this.lastBusActive) {
          this.lastBusActive = false;
          this.busGain?.gain.rampTo(0, 0.12);
        }
        if (except !== 'truck' && this.lastTruckActive) {
          this.lastTruckActive = false;
          this.truckGain?.gain.rampTo(0, 0.12);
        }
        if (except !== 'car' && this.lastCarActive) {
          this.lastCarActive = false;
          this.carGain?.gain.rampTo(0, 0.12);
        }
        if (except !== 'cng' && this.lastCngActive) {
          this.lastCngActive = false;
          this.cngGain?.gain.rampTo(0, 0.12);
        }
        if (except !== 'moto' && this.lastMotoActive) {
          this.lastMotoActive = false;
          this.motoGain?.gain.rampTo(0, 0.12);
        }
      };

      const updateCabinRumble = (activeRumble: boolean, heavy: boolean) => {
        if (!this.rumblePlayer?.loaded || !this.rumbleGain || !this.rumbleFilter) return;
        const wantRumble =
          activeRumble && (heavy || normSpd > 0.34 || load > 0.45);
        if (!wantRumble) {
          if (this.lastRumbleActive) {
            this.lastRumbleActive = false;
            this.rumbleGain.gain.rampTo(0, 0.14);
          }
          return;
        }
        this.lastRumbleActive = true;
        if (this.rumblePlayer.state !== 'started') {
          this.rumblePlayer.start();
        }
        const spdFactor = Math.min(1.2, normSpd);
        this.rumblePlayer.playbackRate = heavy
          ? 0.84 + spdFactor * 0.32
          : 0.94 + spdFactor * 0.44;
        const rumbleCutoff = heavy ? 220 + spdFactor * 160 : 185 + spdFactor * 190;
        const rumbleVol = heavy
          ? 0.045 + spdFactor * 0.065 + load * 0.02
          : Math.max(0, (spdFactor - 0.3) * 0.07 + load * 0.025);
        this.rumbleFilter.frequency.rampTo(rumbleCutoff, 0.1);
        this.rumbleGain.gain.rampTo(Math.min(0.14, rumbleVol), 0.1);
      };

      if (!this.enabled || !active || !vehicle) {
        if (!this.lastEngineActive) return;
        this.lastEngineActive = false;
        deactivateSampleEngines();
        this.lastRumbleActive = false;
        this.lastEngineRampAt = nowMs;
        this.engineGain.gain.rampTo(0, 0.14);
        this.engineSubGain.gain.rampTo(0, 0.14);
        this.dieselChugGain.gain.rampTo(0, 0.12);
        this.turboGain.gain.rampTo(0, 0.12);
        this.busGain?.gain.rampTo(0, 0.14);
        this.truckGain?.gain.rampTo(0, 0.14);
        this.carGain?.gain.rampTo(0, 0.14);
        this.cngGain?.gain.rampTo(0, 0.14);
        this.motoGain?.gain.rampTo(0, 0.14);
        this.rumbleGain?.gain.rampTo(0, 0.14);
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
          deactivateSampleEngines('bus');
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
        updateCabinRumble(true, true);
        return;
      }

      if (
        profile === 'diesel' &&
        vehicle.kind === 'truck' &&
        this.truckPlayer?.loaded &&
        this.truckFilter &&
        this.truckGain
      ) {
        if (!this.lastTruckActive) {
          this.lastTruckActive = true;
          deactivateSampleEngines('truck');
          this.engineGain.gain.rampTo(0, 0.12);
          this.engineSubGain.gain.rampTo(0, 0.12);
          this.dieselChugGain.gain.rampTo(0, 0.1);
          this.turboGain.gain.rampTo(0, 0.1);
        }
        if (this.truckPlayer.state !== 'started') {
          this.truckPlayer.start();
        }

        const targetRate = Math.max(
          0.74,
          Math.min(1.9, 0.88 + normSpd * 0.62 + load * 0.14)
        );
        this.currentTruckRate += (targetRate - this.currentTruckRate) * 0.35;
        this.truckPlayer.playbackRate = this.currentTruckRate;

        const targetCutoff = Math.min(4200, 920 + normSpd * 1700 + load * 550);
        const idleVol = 0.15;
        const targetVol =
          absSpeed > 0.4 || load > 0.1
            ? idleVol + Math.min(1.2, normSpd) * 0.16 + load * 0.05
            : idleVol;

        this.truckFilter.frequency.rampTo(targetCutoff, 0.09);
        this.truckGain.gain.rampTo(targetVol, 0.09);
        updateCabinRumble(true, true);
        return;
      }

      if (
        profile === 'car' &&
        this.carPlayer?.loaded &&
        this.carFilter &&
        this.carGain
      ) {
        if (!this.lastCarActive) {
          this.lastCarActive = true;
          deactivateSampleEngines('car');
          this.engineGain.gain.rampTo(0, 0.12);
          this.engineSubGain.gain.rampTo(0, 0.12);
          this.dieselChugGain.gain.rampTo(0, 0.1);
          this.turboGain.gain.rampTo(0, 0.1);
        }
        if (this.carPlayer.state !== 'started') {
          this.carPlayer.start();
        }

        const isVip = vehicle.kind === 'vip_car';
        const baseRate = isVip ? 0.82 : 0.88;
        const rateSpan = isVip ? 0.66 : 0.72;
        const targetRate = Math.max(
          0.72,
          Math.min(1.95, baseRate + normSpd * rateSpan + load * 0.15)
        );
        this.currentCarRate += (targetRate - this.currentCarRate) * 0.35;
        this.carPlayer.playbackRate = this.currentCarRate;

        const targetCutoff = Math.min(
          4200,
          (isVip ? 860 : 980) + normSpd * 2050 + load * 520
        );
        const idleVol = isVip ? 0.14 : 0.13;
        const targetVol =
          absSpeed > 0.4 || load > 0.1
            ? idleVol + Math.min(1.2, normSpd) * 0.19 + load * 0.05
            : idleVol;

        this.carFilter.frequency.rampTo(targetCutoff, 0.09);
        this.carGain.gain.rampTo(targetVol, 0.09);
        updateCabinRumble(true, false);
        return;
      }

      if (
        profile === 'cng' &&
        this.cngPlayer?.loaded &&
        this.cngFilter &&
        this.cngGain
      ) {
        if (!this.lastCngActive) {
          this.lastCngActive = true;
          deactivateSampleEngines('cng');
          this.engineGain.gain.rampTo(0, 0.12);
          this.engineSubGain.gain.rampTo(0, 0.12);
          this.dieselChugGain.gain.rampTo(0, 0.1);
          this.turboGain.gain.rampTo(0, 0.1);
        }
        if (this.cngPlayer.state !== 'started') {
          this.cngPlayer.start();
        }

        const targetRate = Math.max(
          0.8,
          Math.min(2.1, 0.94 + normSpd * 0.82 + load * 0.16)
        );
        this.currentCngRate += (targetRate - this.currentCngRate) * 0.35;
        this.cngPlayer.playbackRate = this.currentCngRate;

        const targetCutoff = Math.min(4600, 1180 + normSpd * 2200 + load * 550);
        const idleVol = 0.13;
        const targetVol =
          absSpeed > 0.4 || load > 0.1
            ? idleVol + Math.min(1.2, normSpd) * 0.17 + load * 0.05
            : idleVol;

        this.cngFilter.frequency.rampTo(targetCutoff, 0.09);
        this.cngGain.gain.rampTo(targetVol, 0.09);
        updateCabinRumble(false, false);
        return;
      }

      if (
        profile === 'moto' &&
        this.motoPlayer?.loaded &&
        this.motoFilter &&
        this.motoGain
      ) {
        if (!this.lastMotoActive) {
          this.lastMotoActive = true;
          deactivateSampleEngines('moto');
          this.engineGain.gain.rampTo(0, 0.12);
          this.engineSubGain.gain.rampTo(0, 0.12);
          this.dieselChugGain.gain.rampTo(0, 0.1);
          this.turboGain.gain.rampTo(0, 0.1);
        }
        if (this.motoPlayer.state !== 'started') {
          this.motoPlayer.start();
        }

        const targetRate = Math.max(
          0.7,
          Math.min(2.05, 0.78 + normSpd * 0.82 + load * 0.18)
        );
        this.currentMotoRate += (targetRate - this.currentMotoRate) * 0.38;
        this.motoPlayer.playbackRate = this.currentMotoRate;

        const targetCutoff = Math.min(4800, 1150 + normSpd * 2500 + load * 600);
        const idleVol = 0.14;
        const targetVol =
          absSpeed > 0.4 || load > 0.1
            ? idleVol + Math.min(1.2, normSpd) * 0.18 + load * 0.06
            : idleVol;

        this.motoFilter.frequency.rampTo(targetCutoff, 0.08);
        this.motoGain.gain.rampTo(targetVol, 0.08);
        updateCabinRumble(false, false);
        return;
      }

      deactivateSampleEngines();
      updateCabinRumble(profile === 'electric' && normSpd > 0.55, false);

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

  private startOneShot(
    player: Tone.Player | null,
    volumeDb: number,
    playbackRate = 1,
    offset?: number,
    duration?: number
  ): boolean {
    if (!player?.loaded) return false;
    try {
      player.volume.value = volumeDb;
      player.playbackRate = playbackRate;
      const prev = this.lastPlayerStart.get(player) ?? 0;
      const when = Math.max(Tone.now() + 0.005, prev + 0.02);
      this.lastPlayerStart.set(player, when);
      if (typeof offset === 'number' && typeof duration === 'number') {
        player.start(when, offset, duration);
      } else if (typeof offset === 'number') {
        player.start(when, offset);
      } else {
        player.start(when);
      }
      return true;
    } catch {
      return false;
    }
  }

  public playAirBrake(intensity = 0.8, isTruck = false): void {
    if (!this.enabled || !this.ready) return;
    const nowMs = performance.now();
    if (nowMs - this.lastAirBrakeAt < 950) return;
    this.lastAirBrakeAt = nowMs;
    try {
      const clamped = Math.max(0.3, Math.min(1, intensity));
      if (isTruck) {
        this.startOneShot(
          this.truckJakeBrakePlayer,
          -10 + clamped * 3,
          0.96 + Math.random() * 0.08,
          13.8,
          1.25
        );
      }
      if (
        this.startOneShot(
          this.airBrakePlayer,
          -5 + clamped * 4,
          0.95 + Math.random() * 0.1,
          0,
          1.9
        )
      ) {
        return;
      }
      if (!this.airBrakeSynth || !this.airBrakeFilter) return;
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

  public playSmash(intensity = 0.8, spatial?: SpatialAudioCue): void {
    if (!this.enabled || !this.ready) return;
    const distanceM = spatial?.distanceM ?? 0;
    if (distanceM > 52) return;
    const nowMs = performance.now();
    if (nowMs - this.lastSmashAt < 140) return;
    this.lastSmashAt = nowMs;
    try {
      const clamped = Math.max(0.25, Math.min(1, intensity));
      const distRatio = Math.max(0, Math.min(1, 1 - distanceM / 52));
      const distAttenDb = distanceM > 3 ? -(1 - distRatio * distRatio) * 16 : 0;
      const pan = Math.max(-0.88, Math.min(0.88, spatial?.pan ?? 0));
      if (this.crashPanner) {
        this.crashPanner.pan.rampTo(pan, 0.02);
      }
      if (this.crashFilter) {
        const cutoff =
          (900 + distRatio * distRatio * 2700) * ((spatial?.fwdRatio ?? 1) < 0 ? 0.82 : 1);
        this.crashFilter.frequency.rampTo(cutoff, 0.02);
      }

      this.crashToggle = !this.crashToggle;
      const preferAuto = clamped >= 0.68 || this.crashToggle;
      const primary = preferAuto ? this.crashAutoPlayer : this.crashHeadOnPlayer;
      const secondary = preferAuto ? this.crashHeadOnPlayer : this.crashAutoPlayer;
      const primaryDb =
        (primary === this.crashAutoPlayer ? -11.5 + clamped * 3.5 : -7.5 + clamped * 3.5) +
        distAttenDb;
      const secondaryDb =
        (secondary === this.crashAutoPlayer ? -11.5 + clamped * 3.5 : -7.5 + clamped * 3.5) +
        distAttenDb;
      const rate = 0.94 + Math.random() * 0.12;
      if (
        this.startOneShot(primary, primaryDb, rate) ||
        this.startOneShot(secondary, secondaryDb, rate)
      ) {
        return;
      }
      this.smash?.triggerAttackRelease('16n');
      this.buzz?.triggerAttackRelease('C2', '16n');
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
      if (kind === 'truck') {
        this.playerHornFilter?.frequency.rampTo(2250, 0.02);
        if (
          !this.startOneShot(this.semiTruckHornPlayer, -10.5, 0.95) &&
          !this.startOneShot(this.fireTruckHornPlayer, -10.5, 0.9)
        ) {
          this.hornLow?.triggerAttackRelease('F#2', '8n', now);
          this.horn.triggerAttackRelease('A#2', '8n', now);
          this.hornLow?.triggerAttackRelease('F#2', '4n', now + 0.16);
          this.horn.triggerAttackRelease('A#2', '4n', now + 0.16);
        }
      } else if (kind === 'bus_local' || kind === 'bus_blue' || kind === 'bus_dd') {
        this.playerHornFilter?.frequency.rampTo(2350, 0.02);
        const rate = kind === 'bus_dd' ? 0.88 : kind === 'bus_local' ? 1.01 : 0.95;
        if (
          !this.startOneShot(this.fireTruckHornPlayer, -11, rate) &&
          !this.startOneShot(this.semiTruckHornPlayer, -11, rate)
        ) {
          this.hornLow?.triggerAttackRelease('F#2', '8n', now);
          this.horn.triggerAttackRelease('A#2', '8n', now);
          this.hornLow?.triggerAttackRelease('F#2', '4n', now + 0.16);
          this.horn.triggerAttackRelease('A#2', '4n', now + 0.16);
        }
      } else if (kind === 'car' || kind === 'vip_car') {
        this.playerHornFilter?.frequency.rampTo(2700, 0.02);
        this.carHornToggle = !this.carHornToggle;
        const primary =
          kind === 'vip_car' || this.carHornToggle
            ? this.carDoubleHornPlayer
            : this.carHornPlayer;
        const secondary =
          primary === this.carDoubleHornPlayer ? this.carHornPlayer : this.carDoubleHornPlayer;
        const rate = kind === 'vip_car' ? 0.96 : 1;
        if (
          !this.startOneShot(primary, -10.5, rate) &&
          !this.startOneShot(secondary, -10.5, rate)
        ) {
          this.chime?.triggerAttackRelease(['F4', 'A4'], '16n', now);
          this.chime?.triggerAttackRelease(['F4', 'A4'], '8n', now + 0.11);
        }
      } else if (kind === 'cng') {
        this.playerHornFilter?.frequency.rampTo(2650, 0.02);
        if (!this.startOneShot(this.cngHornPlayer, -11.5, 1)) {
          this.chime?.triggerAttackRelease('C5', '32n', now);
          this.chime?.triggerAttackRelease('C5', '32n', now + 0.08);
        }
      } else if (kind === 'moto') {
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

  public playTrafficHorn(
    kind: 'truck' | 'bus' | 'car' | 'cng' | 'moto' | 'vip',
    distanceM = 14,
    pan = 0,
    fwdRatio = 1
  ): void {
    if (!this.enabled || !this.ready || !this.horn || !this.chime) return;
    if (distanceM > 56) return;
    const nowMs = performance.now();
    const minCooldown = distanceM < 18 ? 1350 : 2200;
    if (nowMs - this.lastTrafficHornAt < minCooldown) return;
    this.lastTrafficHornAt = nowMs;

    const distRatio = Math.max(0, Math.min(1, 1 - distanceM / 56));
    const distAttenDb = -Math.min(22, (1 - distRatio * distRatio) * 19 + Math.max(0, distanceM - 6) * 0.12);
    const clampedPan = Math.max(-0.88, Math.min(0.88, pan));
    const frontMult = fwdRatio < 0 ? 0.78 : 1.0;
    const warmCutoff = (520 + distRatio * distRatio * 1750) * frontMult;

    try {
      if (this.trafficHornPanner) {
        this.trafficHornPanner.pan.rampTo(clampedPan, 0.02);
      }
      if (this.trafficHornFilter) {
        this.trafficHornFilter.frequency.rampTo(warmCutoff, 0.02);
      }
      const now = Tone.now();
      const tHorn = this.trafficHornSynth ?? this.horn;
      const tChime = this.trafficChimeSynth ?? this.chime;

      if (kind === 'truck') {
        const rate = 0.94 + Math.random() * 0.1;
        if (
          !this.startOneShot(this.trafficSemiTruckHornPlayer, -17 + distAttenDb, rate) &&
          !this.startOneShot(this.trafficFireTruckHornPlayer, -17 + distAttenDb, rate)
        ) {
          tHorn.triggerAttackRelease('F2', '8n', now);
          tHorn.triggerAttackRelease('G#2', '8n', now + 0.14);
        }
      } else if (kind === 'bus') {
        const rate = 0.92 + Math.random() * 0.14;
        if (
          !this.startOneShot(this.trafficFireTruckHornPlayer, -17.5 + distAttenDb, rate) &&
          !this.startOneShot(this.trafficSemiTruckHornPlayer, -17.5 + distAttenDb, rate)
        ) {
          tHorn.triggerAttackRelease('A2', '16n', now);
          tHorn.triggerAttackRelease('C#3', '8n', now + 0.09);
        }
      } else if (kind === 'vip') {
        if (
          !this.startOneShot(this.trafficCarDoubleHornPlayer, -16.5 + distAttenDb, 0.96) &&
          !this.startOneShot(this.trafficCarHornPlayer, -16.5 + distAttenDb, 0.96)
        ) {
          tChime.triggerAttackRelease('A4', '32n', now);
          tChime.triggerAttackRelease('D5', '16n', now + 0.08);
        }
      } else if (kind === 'car') {
        const useDouble = Math.random() < 0.3;
        const primary = useDouble
          ? this.trafficCarDoubleHornPlayer
          : this.trafficCarHornPlayer;
        const secondary = useDouble
          ? this.trafficCarHornPlayer
          : this.trafficCarDoubleHornPlayer;
        const rate = 0.96 + Math.random() * 0.08;
        if (
          !this.startOneShot(primary, -17.5 + distAttenDb, rate) &&
          !this.startOneShot(secondary, -17.5 + distAttenDb, rate)
        ) {
          tChime.triggerAttackRelease('E4', '32n', now);
          tChime.triggerAttackRelease('G#4', '32n', now + 0.07);
        }
      } else if (kind === 'cng') {
        const rate = 0.96 + Math.random() * 0.08;
        if (!this.startOneShot(this.trafficCngHornPlayer, -18 + distAttenDb, rate)) {
          tChime.triggerAttackRelease('B4', '64n', now);
          tChime.triggerAttackRelease('B4', '64n', now + 0.07);
        }
      } else {
        // moto soft double beep
        if (this.trafficChimeSynth) {
          this.trafficChimeSynth.volume.value = -21 + distAttenDb * 0.7;
        }
        tChime.triggerAttackRelease('B4', '64n', now);
        tChime.triggerAttackRelease('B4', '64n', now + 0.07);
      }
    } catch {
      // ignore
    }
  }

  public playSkid(
    intensity = 0.8,
    onGravel = false,
    spatial?: SpatialAudioCue
  ): void {
    if (!this.enabled || !this.ready) return;
    const distanceM = spatial?.distanceM ?? 0;
    if (distanceM > 32) return;
    const nowMs = performance.now();
    const cooldownMs = onGravel ? 700 : 950;
    if (nowMs - this.lastSkidAt < cooldownMs) return;
    this.lastSkidAt = nowMs;
    try {
      const clamped = Math.max(0.25, Math.min(1, intensity));
      const distRatio = Math.max(0, Math.min(1, 1 - distanceM / 32));
      const distAttenDb = distanceM > 2 ? -(1 - distRatio * distRatio) * 15 : 0;
      const pan = Math.max(-0.85, Math.min(0.85, spatial?.pan ?? 0));
      if (this.skidOutPanner) {
        this.skidOutPanner.pan.rampTo(pan, 0.02);
      }
      if (this.skidOutFilter) {
        this.skidOutFilter.frequency.rampTo(720 + distRatio * 1450, 0.02);
      }

      if (onGravel) {
        if (
          this.startOneShot(
            this.gravelSkidPlayer,
            -9 + clamped * 3.5 + distAttenDb,
            0.94 + Math.random() * 0.12,
            0,
            1.1
          )
        ) {
          return;
        }
      } else {
        this.screechToggle = !this.screechToggle;
        const primary = this.screechToggle ? this.tireScreech1Player : this.tireScreech2Player;
        const secondary = this.screechToggle ? this.tireScreech2Player : this.tireScreech1Player;
        const rate = 0.95 + Math.random() * 0.1;
        const db = -15.5 + clamped * 3.5 + distAttenDb;
        if (this.startOneShot(primary, db, rate) || this.startOneShot(secondary, db, rate)) {
          return;
        }
      }
      if (!this.skidSynth || !this.skidFilter) return;
      this.skidFilter.frequency.rampTo((onGravel ? 850 : 1150) + clamped * 520, 0.04);
      this.skidSynth.volume.value = -24 + clamped * 5 + distAttenDb;
      this.skidSynth.triggerAttackRelease('16n');
    } catch {
      // ignore
    }
  }

  public playFootstep(onGravel = false, sprinting = false): void {
    if (!this.enabled || !this.ready) return;
    const nowMs = performance.now();
    if (nowMs - this.lastFootstepAt < 120) return;
    this.lastFootstepAt = nowMs;
    try {
      const volDb = sprinting ? -1.5 : -4.5;
      const rate = (sprinting ? 1.04 : 0.96) + Math.random() * 0.12;
      if (onGravel && this.gravelFootstepPlayer?.loaded) {
        const [offset, duration] =
          GRAVEL_STEP_SLICES[this.gravelStepIndex % GRAVEL_STEP_SLICES.length];
        this.gravelStepIndex = (this.gravelStepIndex + 1) % GRAVEL_STEP_SLICES.length;
        if (this.startOneShot(this.gravelFootstepPlayer, volDb, rate, offset, duration)) {
          return;
        }
      }
      if (this.startOneShot(this.asphaltFootstepPlayer, volDb, rate)) {
        return;
      }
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
        const playedSample = this.startOneShot(
          this.airBrakePlayer,
          -12,
          opening ? 1.14 : 0.92,
          0.02,
          0.42
        );
        if (!playedSample && this.skidFilter && this.skidSynth) {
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
    if (!this.enabled || !this.ready || !this.horn) return;
    try {
      const now = Tone.now();
      if (
        !this.startOneShot(this.crashAutoPlayer, -7, 0.96) &&
        !this.startOneShot(this.crashHeadOnPlayer, -5, 0.96)
      ) {
        this.smash?.triggerAttackRelease('4n', now);
      }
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
          this.rainSampleGain?.gain.rampTo(0, 0.25);
        }
        return;
      }

      if (this.rainPlayer?.loaded && this.rainSampleGain && this.rainSampleFilter) {
        if (this.rainPlayer.state !== 'started') {
          this.rainPlayer.start();
        }
        const targetVol = Math.min(0.54, 0.14 + intensity * 0.4);
        const targetFreq = 1200 + intensity * 2600;
        if (
          nowMs - this.lastRainRampAt < 80 ||
          (Math.abs(targetVol - this.lastRainVol) < 0.005 &&
            Math.abs(targetFreq - this.lastRainFreq) < 25)
        ) {
          return;
        }
        this.lastRainRampAt = nowMs;
        this.lastRainVol = targetVol;
        this.lastRainFreq = targetFreq;
        this.rainGain.gain.rampTo(0, 0.2);
        this.rainSampleFilter.frequency.rampTo(targetFreq, 0.25);
        this.rainSampleGain.gain.rampTo(targetVol, 0.25);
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

  public playEngineStart(kind: VehicleKind): void {
    if (!this.enabled || !this.ready) return;
    try {
      if (kind === 'moto') {
        if (this.startOneShot(this.motoRevPlayer, -7.5, 0.96 + Math.random() * 0.08)) {
          return;
        }
      } else if (kind !== 'rickshaw') {
        const rate =
          kind === 'truck' || this.isBusVehicle(kind)
            ? 0.86
            : kind === 'cng'
              ? 1.12
              : kind === 'vip_car'
                ? 0.95
                : 1.0;
        const db = kind === 'cng' ? -9.5 : -7.5;
        if (this.startOneShot(this.engineStartPlayer, db, rate)) {
          return;
        }
      }
      this.playBribe();
    } catch {
      // ignore
    }
  }

  public playPassBy(
    kind: 'truck' | 'bus' | 'local_bus' | 'car' | 'cng' | 'moto',
    relSpeed: number,
    pan: number,
    distanceM: number
  ): void {
    if (!this.enabled || !this.ready) return;
    const nowMs = performance.now();
    if (nowMs - this.lastPassByAt < 800) return;
    if (distanceM > 12.0 || relSpeed < 9.0) return;
    this.lastPassByAt = nowMs;
    try {
      const clampedPan = Math.max(-0.85, Math.min(0.85, pan));
      const distRatio = Math.max(0, Math.min(1, 1 - distanceM / 12.0));
      if (this.passPanner) {
        this.passPanner.pan.rampTo(clampedPan, 0.03);
      }
      if (this.passFilter) {
        this.passFilter.frequency.rampTo(1100 + distRatio * 2300, 0.03);
      }
      const isHeavy = kind === 'truck' || kind === 'bus' || kind === 'local_bus';
      const spdNorm = Math.max(0, Math.min(1, (relSpeed - 9.0) / 26));
      const distAttenDb = -(1 - distRatio * distRatio) * 11;
      const rate = 0.9 + spdNorm * 0.24 + (Math.random() - 0.5) * 0.06;

      if (isHeavy) {
        this.passTruckToggle = !this.passTruckToggle;
        const primary = this.passTruckToggle ? this.passTruck1Player : this.passTruck2Player;
        const secondary = this.passTruckToggle ? this.passTruck2Player : this.passTruck1Player;
        const db = -11.5 + spdNorm * 3.8 + distAttenDb;
        if (!this.startOneShot(primary, db, rate)) {
          this.startOneShot(secondary, db, rate);
        }
      } else {
        const list = [this.passCar1Player, this.passCar2Player, this.passCar3Player];
        const idx = this.passCarIndex % list.length;
        this.passCarIndex = (this.passCarIndex + 1) % list.length;
        const lightTrim = kind === 'moto' ? -3.0 : kind === 'cng' ? -2.0 : 0;
        const lightRate = kind === 'moto' ? rate * 1.14 : kind === 'cng' ? rate * 1.07 : rate;
        const db = -13 + spdNorm * 3.8 + distAttenDb + lightTrim;
        if (!this.startOneShot(list[idx], db, lightRate)) {
          const fallback = list.find((p) => p?.loaded);
          if (fallback) this.startOneShot(fallback, db, lightRate);
        }
      }
    } catch {
      // ignore
    }
  }

  public updateTrafficEngines(opts: {
    active: boolean;
    inQuietOrOpenVehicle: boolean;
    entries: Partial<Record<AiTrafficAudioClass, AiTrafficEngineEntry>>;
  }): void {
    if (!this.ready) return;
    try {
      const nowMs = performance.now();
      const classes: AiTrafficAudioClass[] = ['bus', 'truck', 'car', 'cng', 'moto'];
      if (!this.enabled || !opts.active) {
        if (!this.lastAiTrafficActive) return;
        this.lastAiTrafficActive = false;
        this.lastAiTrafficRampAt = nowMs;
        for (const cls of classes) {
          const slot = this.aiTrafficSlots[cls];
          if (slot && slot.active) {
            slot.active = false;
            slot.gain.gain.rampTo(0, 0.16);
          }
        }
        return;
      }

      if (this.lastAiTrafficActive && nowMs - this.lastAiTrafficRampAt < 55) {
        return;
      }
      this.lastAiTrafficActive = true;
      this.lastAiTrafficRampAt = nowMs;

      const cabinScale = opts.inQuietOrOpenVehicle ? 1.0 : 0.62;
      for (const cls of classes) {
        const slot = this.aiTrafficSlots[cls];
        if (!slot) continue;
        const entry = opts.entries[cls];
        if (!entry || entry.distanceM >= 54 || !slot.player.loaded) {
          if (slot.active) {
            slot.active = false;
            slot.gain.gain.rampTo(0, 0.16);
          }
          continue;
        }

        if (slot.player.state !== 'started') {
          slot.player.start();
        }
        slot.active = true;

        const distRatio = Math.max(0, Math.min(1, 1 - entry.distanceM / 54));
        const atten = distRatio * distRatio;
        const spdNorm = entry.isStopped
          ? 0
          : Math.max(0, Math.min(1.15, entry.speedMps / slot.maxSpeedRef));
        const targetRate = slot.baseRate + spdNorm * slot.rateSpan;
        slot.rate += (targetRate - slot.rate) * 0.28;
        slot.player.playbackRate = Math.max(0.68, Math.min(1.85, slot.rate));

        const baseVol = entry.isStopped
          ? slot.idleVol
          : slot.idleVol + (slot.maxVol - slot.idleVol) * Math.min(1, spdNorm);
        const targetVol = baseVol * atten * cabinScale;
        const frontMult = entry.fwdRatio < 0 ? 0.78 : 1.0;
        const targetCutoff = (250 + atten * slot.maxCutoff) * frontMult;
        const targetPan = Math.max(-0.88, Math.min(0.88, entry.pan));

        slot.panner.pan.rampTo(targetPan, 0.08);
        slot.filter.frequency.rampTo(targetCutoff, 0.09);
        slot.gain.gain.rampTo(targetVol, 0.09);
      }
    } catch {
      // ignore
    }
  }

  public updateAmbience(opts: {
    active: boolean;
    absSpeed: number;
    insideCampus: boolean;
    nightFactor: number;
    loadShedding: boolean;
    weatherState?: string;
    inVehicle: boolean;
    isOpenVehicle?: boolean;
  }): void {
    if (!this.ready) return;
    try {
      const nowMs = performance.now();
      if (!this.enabled || !opts.active) {
        if (!this.lastAmbienceActive) return;
        this.lastAmbienceActive = false;
        this.lastAmbienceRampAt = nowMs;
        this.suburbanAmbGain?.gain.rampTo(0, 0.3);
        this.cityAmbGain?.gain.rampTo(0, 0.3);
        this.speedWindGain?.gain.rampTo(0, 0.25);
        this.nightWindGain?.gain.rampTo(0, 0.35);
        return;
      }

      if (this.lastAmbienceActive && nowMs - this.lastAmbienceRampAt < 75) {
        return;
      }
      this.lastAmbienceActive = true;
      this.lastAmbienceRampAt = nowMs;

      const speedFactor = Math.min(1, opts.absSpeed / 26);
      const quietTimeFactor = 1 - opts.nightFactor * 0.28;
      const enclosedDuck = opts.inVehicle && !opts.isOpenVehicle ? 0.68 : 1.0;

      if (this.suburbanAmbPlayer?.loaded && this.suburbanAmbGain && this.suburbanAmbFilter) {
        if (this.suburbanAmbPlayer.state !== 'started') {
          this.suburbanAmbPlayer.start();
        }
        const campusBoost = opts.insideCampus ? 1.25 : 0.88;
        const speedDuck = 1 - speedFactor * 0.42;
        const subVol = Math.min(
          0.26,
          0.16 * campusBoost * speedDuck * enclosedDuck * quietTimeFactor
        );
        const subCutoff = opts.inVehicle && !opts.isOpenVehicle ? 1650 : 2800;
        this.suburbanAmbFilter.frequency.rampTo(subCutoff, 0.25);
        this.suburbanAmbGain.gain.rampTo(subVol, 0.25);
      }

      if (this.cityAmbPlayer?.loaded && this.cityAmbGain && this.cityAmbFilter) {
        if (this.cityAmbPlayer.state !== 'started') {
          this.cityAmbPlayer.start();
        }
        const highwayFactor = opts.insideCampus ? 0.45 : 1.0;
        const cityVol = Math.min(
          0.24,
          (0.14 + speedFactor * 0.04) * highwayFactor * enclosedDuck * quietTimeFactor
        );
        const cityCutoff = opts.inVehicle && !opts.isOpenVehicle ? 1450 : 2250;
        this.cityAmbFilter.frequency.rampTo(cityCutoff, 0.25);
        this.cityAmbGain.gain.rampTo(cityVol, 0.25);
      }

      if (this.speedWindPlayer?.loaded && this.speedWindGain && this.speedWindFilter) {
        if (this.speedWindPlayer.state !== 'started') {
          this.speedWindPlayer.start();
        }
        const windOnset = opts.isOpenVehicle || !opts.inVehicle ? 5.5 : 8.5;
        const windIntensity = Math.max(0, Math.min(1, (opts.absSpeed - windOnset) / 22));
        const exposure = opts.isOpenVehicle || !opts.inVehicle ? 1.0 : 0.58;
        const windVol = windIntensity * 0.24 * exposure;
        const windFreq = 580 + windIntensity * 2200;
        this.speedWindFilter.frequency.rampTo(windFreq, 0.16);
        this.speedWindGain.gain.rampTo(windVol, 0.16);
      }

      if (this.nightWindPlayer?.loaded && this.nightWindGain && this.nightWindFilter) {
        if (this.nightWindPlayer.state !== 'started') {
          this.nightWindPlayer.start();
        }
        const overcastBoost =
          opts.weatherState === 'overcast' || opts.weatherState === 'storm' ? 0.35 : 0;
        const nightPresence = Math.max(
          0,
          Math.min(1, Math.max(opts.nightFactor - 0.25, 0) * 1.15 + (opts.loadShedding ? 0.28 : 0) + overcastBoost)
        );
        const nightVol = nightPresence * 0.14 * enclosedDuck;
        this.nightWindFilter.frequency.rampTo(opts.insideCampus ? 820 : 980, 0.3);
        this.nightWindGain.gain.rampTo(nightVol, 0.3);
      }
    } catch {
      // ignore
    }
  }

  public playThunder(): void {
    if (!this.enabled || !this.ready) return;
    try {
      const candidates = [
        this.thunderLoudPlayer,
        this.thunderStrikePlayer,
        this.thunderClapPlayer,
      ].filter((p): p is Tone.Player => Boolean(p?.loaded));
      if (candidates.length > 0) {
        const picked = candidates[Math.floor(Math.random() * candidates.length)];
        if (this.startOneShot(picked, -2.5, 0.94 + Math.random() * 0.12)) {
          return;
        }
      }
      if (!this.buzz || !this.smash) return;
      const now = Tone.now();
      this.buzz.triggerAttackRelease('C1', '2n', now);
      this.smash.triggerAttackRelease('4n', now + 0.06);
    } catch {
      // ignore
    }
  }

  public dispose(): void {
    try {
      const players = [
        this.busPlayer,
        this.truckPlayer,
        this.carPlayer,
        this.cngPlayer,
        this.motoPlayer,
        this.rumblePlayer,
        this.engineStartPlayer,
        this.motoRevPlayer,
        this.passCar1Player,
        this.passCar2Player,
        this.passCar3Player,
        this.passTruck1Player,
        this.passTruck2Player,
        this.cngHornPlayer,
        this.carHornPlayer,
        this.carDoubleHornPlayer,
        this.fireTruckHornPlayer,
        this.semiTruckHornPlayer,
        this.trafficCngHornPlayer,
        this.trafficCarHornPlayer,
        this.trafficCarDoubleHornPlayer,
        this.trafficFireTruckHornPlayer,
        this.trafficSemiTruckHornPlayer,
        this.crashHeadOnPlayer,
        this.crashAutoPlayer,
        this.airBrakePlayer,
        this.truckJakeBrakePlayer,
        this.tireScreech1Player,
        this.tireScreech2Player,
        this.gravelSkidPlayer,
        this.suburbanAmbPlayer,
        this.cityAmbPlayer,
        this.speedWindPlayer,
        this.nightWindPlayer,
        this.rainPlayer,
        this.thunderLoudPlayer,
        this.thunderStrikePlayer,
        this.thunderClapPlayer,
        this.asphaltFootstepPlayer,
        this.gravelFootstepPlayer,
      ];
      for (const player of players) {
        if (player) {
          if (player.state === 'started') {
            player.stop();
          }
          player.dispose();
        }
      }
      for (const slot of Object.values(this.aiTrafficSlots)) {
        if (!slot) continue;
        if (slot.player.state === 'started') {
          slot.player.stop();
        }
        slot.player.dispose();
        slot.filter.dispose();
        slot.panner.dispose();
        slot.gain.dispose();
      }
      this.busFilter?.dispose();
      this.busGain?.dispose();
      this.truckFilter?.dispose();
      this.truckGain?.dispose();
      this.carFilter?.dispose();
      this.carGain?.dispose();
      this.cngFilter?.dispose();
      this.cngGain?.dispose();
      this.motoFilter?.dispose();
      this.motoGain?.dispose();
      this.rumbleFilter?.dispose();
      this.rumbleGain?.dispose();
      this.passFilter?.dispose();
      this.passPanner?.dispose();
      this.playerHornFilter?.dispose();
      this.trafficHornSynth?.dispose();
      this.trafficChimeSynth?.dispose();
      this.trafficHornFilter?.dispose();
      this.trafficHornPanner?.dispose();
      this.crashFilter?.dispose();
      this.crashPanner?.dispose();
      this.skidOutFilter?.dispose();
      this.skidOutPanner?.dispose();
      this.suburbanAmbFilter?.dispose();
      this.suburbanAmbGain?.dispose();
      this.cityAmbFilter?.dispose();
      this.cityAmbGain?.dispose();
      this.speedWindFilter?.dispose();
      this.speedWindGain?.dispose();
      this.nightWindFilter?.dispose();
      this.nightWindGain?.dispose();
      this.rainSampleFilter?.dispose();
      this.rainSampleGain?.dispose();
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
    this.aiTrafficSlots = {};
    this.busPlayer = null;
    this.busFilter = null;
    this.busGain = null;
    this.truckPlayer = null;
    this.truckFilter = null;
    this.truckGain = null;
    this.carPlayer = null;
    this.carFilter = null;
    this.carGain = null;
    this.cngPlayer = null;
    this.cngFilter = null;
    this.cngGain = null;
    this.motoPlayer = null;
    this.motoFilter = null;
    this.motoGain = null;
    this.rumblePlayer = null;
    this.rumbleFilter = null;
    this.rumbleGain = null;
    this.engineStartPlayer = null;
    this.motoRevPlayer = null;
    this.passFilter = null;
    this.passPanner = null;
    this.passCar1Player = null;
    this.passCar2Player = null;
    this.passCar3Player = null;
    this.passTruck1Player = null;
    this.passTruck2Player = null;
    this.playerHornFilter = null;
    this.cngHornPlayer = null;
    this.carHornPlayer = null;
    this.carDoubleHornPlayer = null;
    this.fireTruckHornPlayer = null;
    this.semiTruckHornPlayer = null;
    this.trafficHornFilter = null;
    this.trafficHornPanner = null;
    this.trafficCngHornPlayer = null;
    this.trafficCarHornPlayer = null;
    this.trafficCarDoubleHornPlayer = null;
    this.trafficFireTruckHornPlayer = null;
    this.trafficSemiTruckHornPlayer = null;
    this.trafficHornSynth = null;
    this.trafficChimeSynth = null;
    this.crashFilter = null;
    this.crashPanner = null;
    this.crashHeadOnPlayer = null;
    this.crashAutoPlayer = null;
    this.airBrakePlayer = null;
    this.truckJakeBrakePlayer = null;
    this.skidOutFilter = null;
    this.skidOutPanner = null;
    this.tireScreech1Player = null;
    this.tireScreech2Player = null;
    this.gravelSkidPlayer = null;
    this.suburbanAmbPlayer = null;
    this.suburbanAmbFilter = null;
    this.suburbanAmbGain = null;
    this.cityAmbPlayer = null;
    this.cityAmbFilter = null;
    this.cityAmbGain = null;
    this.speedWindPlayer = null;
    this.speedWindFilter = null;
    this.speedWindGain = null;
    this.nightWindPlayer = null;
    this.nightWindFilter = null;
    this.nightWindGain = null;
    this.rainPlayer = null;
    this.rainSampleFilter = null;
    this.rainSampleGain = null;
    this.thunderLoudPlayer = null;
    this.thunderStrikePlayer = null;
    this.thunderClapPlayer = null;
    this.asphaltFootstepPlayer = null;
    this.gravelFootstepPlayer = null;
    this.lastPlayerStart.clear();
    this.lastBusActive = false;
    this.lastTruckActive = false;
    this.lastCarActive = false;
    this.lastCngActive = false;
    this.lastMotoActive = false;
    this.lastRumbleActive = false;
    this.lastAmbienceActive = false;
    this.lastAiTrafficActive = false;
    this.lastEngineActive = false;
    this.initPromise = null;
    this.ready = false;
  }
}

export const AudioFX = new SoundEngine();
