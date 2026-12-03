import type * as THREE from 'three';

export type GameMode = 'MENU' | 'PLAYING' | 'PAUSED' | 'GAMEOVER';

export type KeyControlName = 'left' | 'right' | 'gas' | 'boost' | 'brake';

export interface AnalogControls {
  steer: number;
  gas: number;
  brake: number;
  boost: boolean;
  footX?: number;
  footY?: number;
  footSprint?: boolean;
}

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

export interface SubHull {
  offsetX: number;
  offsetZ: number;
  halfW: number;
  halfL: number;
}

export interface WheelDamageInfo {
  bentCam: number;
  bentToe: number;
  wobbleAmp: number;
  phaseOffset: number;
}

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
  hulls?: SubHull[];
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

export type TrafficAIState =
  | 'CRUISE'
  | 'OVERTAKE'
  | 'YIELD_TO_PLAYER'
  | 'STOP_FOR_PASSENGER'
  | 'JAM_CREEP'
  | 'PANIC_SWERVE';

export interface TrafficEntity {
  type: 'moto' | 'cng' | 'car' | 'local_bus' | 'bus' | 'truck';
  isVip?: boolean;
  aiState: TrafficAIState;
  isCampusTurnBus?: boolean;
  isBrokenDown?: boolean;
  campusStopDone?: boolean;
  mesh: THREE.Group;
  label: string;
  value: number;
  halfW: number;
  halfL: number;
  hulls?: SubHull[];
  lethal: boolean;
  speed: number; // base cruising speed
  cruiseSpeed: number; // dynamically varying target cruise speed
  currentSpeed: number; // actual AI-controlled speed
  speedPhase: number;
  speedChangeTimer: number;
  targetX: number; // lane/gap target X
  steerAngle: number;
  pitch: number;
  roll: number;
  wheelRadius: number;
  stuckTimer: number;
  reverseTimer: number;
  reverseSteer: number;
  escapeTimer: number;
  reactionDelay: number;
  reactionTimer: number;
  lastBlockingRef: TrafficEntity | DrivableVehicle | 'player' | null;
  weavePhase: number;
  weaveAmp: number;
  frustration: number;
  hornCooldown: number;
  dipperTimer: number;
  hazardTimer: number;
  signalSide: -1 | 0 | 1;
  accordionDelay: number;
  wasStoppedBehind: boolean;
  uturnCooldown: number;
  sidewalkRideTimer: number;
  yieldTimer: number;
  panicTimer: number;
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

export interface FlyingPart {
  mesh: THREE.Object3D;
  vx: number;
  vy: number;
  vz: number;
  rotX: number;
  rotY: number;
  rotZ: number;
  life: number;
  maxLife: number;
  bounces: number;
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
  smokeExpand?: number;
  smokeStartOpacity?: number;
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

export type WeatherState =
  | 'sunny'
  | 'partly_cloudy'
  | 'overcast'
  | 'heatwave'
  | 'clear'
  | 'rain'
  | 'storm';

export interface SeatOffset {
  x: number;
  y: number;
  z: number;
}

export interface VehicleSeat {
  id: string;
  label: string;
  shortLabel: string;
  isDriver: boolean;
  eyeLocal: [number, number, number];
  lookLocal: [number, number, number];
  row?: number;
  col?: number;
}

export interface DoorSpec {
  pivot: THREE.Group;
  closedRotY: number;
  openRotY: number;
  pivot2?: THREE.Group;
  closedRotY2?: number;
  openRotY2?: number;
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
  activeVehicleKind: VehicleKind | null;
  nearbyVehicleName: string | null;
  guidanceText: string | null;
  camMode: number;
  soundEnabled: boolean;
  gameOverReason: 'bus' | 'battery' | 'crowd' | null;
  timePhase: TimeOfDayPhase;
  timeLabel: string;
  clockTime: string;
  weather: WeatherState;
  weatherLabel: string;
  visibilityPct: number;
  seatOffset: SeatOffset;
  seats: VehicleSeat[];
  activeSeatIndex: number;
  autoDriverEnabled: boolean;
  doorOpen: boolean;
  hasDoor: boolean;
  camAdjusted: boolean;
  headlightsOn: boolean;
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
