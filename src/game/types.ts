import type * as THREE from 'three';

export type GameMode = 'MENU' | 'PLAYING' | 'PAUSED' | 'GAMEOVER';

export type KeyControlName = 'left' | 'right' | 'gas' | 'boost' | 'brake';

export type VehicleKind =
  | 'rickshaw'
  | 'moto'
  | 'cng'
  | 'car'
  | 'vip_car'
  | 'truck'
  | 'bus_local'
  | 'bus_blue'
  | 'bus_dd';

export type EngineSoundProfile = 'electric' | 'moto' | 'cng' | 'car' | 'diesel';

export interface DrivableVehicle {
  id: string;
  kind: VehicleKind;
  soundProfile: EngineSoundProfile;
  name: string;
  mesh: THREE.Group;
  x: number;
  z: number;
  heading: number;
  maxSpeed: number;
  maxReverse: number;
  accel: number;
  brakeForce: number;
  drag: number;
  turnRate: number;
  steerSpeed: number;
  grip: number;
  mass: number;
  pitchFactor: number;
  rollFactor: number;
  suspStiffness: number;
  suspDamping: number;
  wheelRadius: number;
  halfW: number;
  halfL: number;
  camY: number;
  camDist: number;
  driverCamY: number;
  isHeavy: boolean;
  usesBattery: boolean;
  damageLevel: number;
  frontDamage: number;
  smokeTimer: number;
  passengerCount: number;
}

export interface TrafficEntity {
  type: 'moto' | 'cng' | 'car' | 'local_bus' | 'bus' | 'truck';
  isVip?: boolean;
  mesh: THREE.Group;
  label: string;
  value: number;
  halfW: number;
  halfL: number;
  lethal: boolean;
  speed: number; // base cruising speed
  currentSpeed: number; // actual AI-controlled speed
  targetX: number; // lane/gap target X
  mass: number;
  isWrongLane: boolean;
  x: number;
  z: number;
  y: number;
  heading: number;
  damaged: boolean;
  scored: boolean;
  damageLevel: number;
  hitCooldown: number;
  smokeTimer: number;
  hitLocalX: number;
  hitLocalZ: number;
  nearMissed: boolean;
  stopTimer: number;
  pickupCooldown: number;
  passengerCount: number;
  passengersDisembarked: boolean;
  vx: number;
  vy: number;
  vz: number;
  yawVel: number;
  tiltZ: number;
  targetTiltZ: number;
}

export interface SpecialPad {
  mesh: THREE.Group;
  kind: 'charge' | 'bribe';
  x: number;
  z: number;
  used: boolean;
}

export interface DebrisParticle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  rotX: number;
  rotY: number;
  rotZ: number;
  life: number;
  maxLife: number;
  isSmoke?: boolean;
  isSpark?: boolean;
  isGlass?: boolean;
  settled?: boolean;
}

export interface WaitingPassenger {
  mesh: THREE.Group;
  x: number;
  z: number;
  side: -1 | 1;
  state: 'waiting' | 'boarding';
  walkPhase: number;
  targetBus: TrafficEntity | 'player' | null;
}

export interface ChaserAgent {
  mesh: THREE.Group;
  x: number;
  z: number;
  y: number;
  speed: number;
  walkPhase: number;
  life: number;
}

export interface EnterableCandidate {
  source: 'world' | 'traffic';
  vehicle?: DrivableVehicle;
  entity?: TrafficEntity;
  index?: number;
  name: string;
}

export type TimeOfDayPhase = 'day' | 'dusk' | 'night' | 'dawn';

export type WeatherState = 'clear' | 'rain' | 'storm';

export interface SeatOffset {
  x: number;
  y: number;
  z: number;
}

export interface HudSnapshot {
  mode: GameMode;
  loss: number;
  bestLoss: number;
  combo: number;
  wrongWay: boolean;
  battery: number;
  crowdChase: number;
  speedKmh: number;
  isReverse: boolean;
  inVehicle: boolean;
  activeVehicleName: string | null;
  nearbyVehicleName: string | null;
  guidanceText: string | null;
  camMode: number;
  soundEnabled: boolean;
  gameOverReason: 'bus' | 'battery' | 'crowd' | null;
  timePhase: TimeOfDayPhase;
  timeLabel: string;
  weather: WeatherState;
  weatherLabel: string;
  visibilityPct: number;
  seatOffset: SeatOffset;
}

export interface ToastMessage {
  id: number;
  text: string;
  color: string;
}

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onToast: (text: string, color: string) => void;
  onContextLost?: (lost: boolean) => void;
}
