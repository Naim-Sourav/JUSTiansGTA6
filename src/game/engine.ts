import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  AudioFX,
  type AiTrafficAudioClass,
  type AiTrafficEngineEntry,
} from './audio';
import { CockpitManager } from './cockpit';
import {
  animateVehicleDamagedParts,
  applyLocalVehicleDent,
  applyWheelDamageRotation,
  computeImpactDamage,
  computeVehicleHandlingEffects,
  createCockpitDamageSnapshot,
  createHandlingEffects,
  extractCockpitDamageSnapshot,
  getVehicleStrength,
  ImpactDamageResult,
  pickDamageToast,
  resetVehicleDamage,
  spawnFlyingPartsFromResult,
  updateFlyingParts,
} from './damage';
import {
  animateHumanLocomotion,
  AvatarLimbs,
  buildBangladeshiTreeMesh,
  buildCar,
  buildCNG,
  buildJustBlueBus,
  buildJustDoubleDeckerBus,
  buildJustUniversityGate,
  buildLocalBus,
  buildMotorcycle,
  buildPedestrianMesh,
  buildPlayerAvatar,
  buildPlayerRickshaw,
  buildRoadsideBuildingMesh,
  buildTruck,
  buildUtilityPoleMesh,
  ROAD_HALF_W,
  updateNightAtmosphere,
  updateVehicleDoors,
} from './models';
import {
  createSkySystem,
  formatClockTime,
  getTimePhaseInfo,
  type SkyWeatherInputs,
} from './sky';
import {
  createBrickFootpathTexture,
  createHeadlightConeTexture,
  createHeadlightGroundTexture,
  createPatchedAsphaltTexture,
  createRadialLightPoolTexture,
  getPaintScrapeTexture,
  getSolidWhiteAlphaMap,
  prewarmDamageTextures,
  setTextureAnisotropy,
} from './textures';
import type {
  AnalogControls,
  ChaserAgent,
  DebrisParticle,
  DrivableVehicle,
  EngineCallbacks,
  EngineSoundProfile,
  EnterableCandidate,
  FlyingPart,
  GameMode,
  HudSnapshot,
  KeyControlName,
  SeatOffset,
  SpecialPad,
  SubHull,
  TrafficEntity,
  VehicleKind,
  VehicleSeat,
  WaitingPassenger,
  WeatherState,
} from './types';

// Zero-GC first-person cockpit camera helpers
const _fpEye = new THREE.Vector3();
const _fpLook = new THREE.Vector3();
const _fpRelLook = new THREE.Vector3();
const _fpEuler = new THREE.Euler(0, 0, 0, 'YXZ');
const _fpQuat = new THREE.Quaternion();
const _fpLookQuat = new THREE.Quaternion();
const _fpLookEuler = new THREE.Euler(0, 0, 0, 'YXZ');
const _fpSeatVec = new THREE.Vector3();
const _fpUp = new THREE.Vector3(0, 1, 0);
const _cockpitDmg = createCockpitDamageSnapshot();

const SOUND_BOMB_LINES = [
  '📢 রাস্তা কি তোর বাপের?!',
  '⚡ দেশি টেসলা, নো ব্রেক!',
  '📢 সাইড দে মামা, যবিপ্রবি ক্লাস আছে!',
  '🔥 উল্টো দিকই আসল রাস্তা!',
  '📢 হর্ন শুনিস না ক্যান?!',
  '😎 লাইসেন্স নাই, কনফিডেন্স আছে!',
];

/**
 * Fixed camera presets for previewing the campus, e.g. `?view=campus-aerial`.
 * World coordinates: the road runs along z, the JUST campus group sits east
 * of it (x > 10) with the main gate near z = -34 at rest.
 */
const PREVIEW_VIEWS: Record<
  string,
  { pos: [number, number, number]; look: [number, number, number] }
> = {
  'campus-aerial': { pos: [-92, 132, -128], look: [72, 0, -52] },
  academic: { pos: [-16, 27, -2], look: [42, 15, -17] },
  'library-admin': { pos: [24, 19, -52], look: [94, 12, -77] },
  'mosque-halls': { pos: [-24, 22, -122], look: [58, 10, -94] },
  halls: { pos: [28, 27, 60], look: [52, 10, 14] },
  gate: { pos: [-8, 10, -80], look: [20, 7, -27] },
  // Roadside strip outside campus, gate -> Ambottola (আম্বটতলা).
  // North shops sit at world x ~= -11, gate at z = -34, Ambottola
  // junction near z = -574 in the compressed playable world.
  'roadside-gate': { pos: [-1, 7.5, 8], look: [-14, 5, -98] },
  'roadside-mid': { pos: [-72, 58, -318], look: [10, 0, -438] },
  'roadside-ambottola': { pos: [-47, 31, -490], look: [6, 2, -602] },
  'roadside-aerial': { pos: [-255, 265, -292], look: [4, 0, -322] },
};

function getPreviewView(): (typeof PREVIEW_VIEWS)[string] | null {
  if (typeof window === 'undefined') return null;
  const view = new URLSearchParams(window.location.search).get('view');
  return view ? (PREVIEW_VIEWS[view] ?? null) : null;
}

const STORAGE_KEY = 'baper_rasta_jashore_best_loss';
const SEAT_STORAGE_KEY = 'baper_rasta_seat_offset';
// Bangladesh Left-Hand Traffic (বামে চলুন):
// Forward (-Z, heading 0) drives on LEFT (-X); Opposite (+Z, heading π) drives on RIGHT (+X).
const LANES_FORWARD = [-2.8];
const LANES_ONCOMING = [2.8];

interface ObstacleBox {
  x: number;
  z: number;
  halfW: number;
  halfL: number;
  heading: number;
  speed: number;
  dir: number; // +1 for +Z, -1 for -Z, 0 for stopped
  ref: TrafficEntity | DrivableVehicle | 'player';
}

interface SatHitResult {
  hit: boolean;
  nx: number;
  nz: number;
  pen: number;
  contactX: number;
  contactZ: number;
}

const _satHit: SatHitResult = { hit: false, nx: 0, nz: 0, pen: 0, contactX: 0, contactZ: 0 };
const _fallbackHullsA: SubHull[] = [{ offsetX: 0, offsetZ: 0, halfW: 1, halfL: 1 }];
const _fallbackHullsB: SubHull[] = [{ offsetX: 0, offsetZ: 0, halfW: 1, halfL: 1 }];
const _clampTmp = { x: 0, z: 0 };
const _clampTmp2 = { x: 0, z: 0 };

function clampPointToOBB(
  px: number,
  pz: number,
  cx: number,
  cz: number,
  c: number,
  s: number,
  halfW: number,
  halfL: number,
  out: { x: number; z: number }
): void {
  const dx = px - cx;
  const dz = pz - cz;
  let lx = dx * c - dz * s;
  let lz = dx * s + dz * c;
  if (lx < -halfW) lx = -halfW;
  else if (lx > halfW) lx = halfW;
  if (lz < -halfL) lz = -halfL;
  else if (lz > halfL) lz = halfL;
  out.x = cx + lx * c + lz * s;
  out.z = cz - lx * s + lz * c;
}

function collideCompoundOBB(
  ax: number,
  az: number,
  aH: number,
  aHalfW: number,
  aHalfL: number,
  aHulls: SubHull[] | undefined,
  bx: number,
  bz: number,
  bH: number,
  bHalfW: number,
  bHalfL: number,
  bHulls: SubHull[] | undefined,
  out: SatHitResult
): boolean {
  out.hit = false;
  let hullsA = aHulls;
  if (!hullsA || hullsA.length === 0) {
    _fallbackHullsA[0].offsetX = 0;
    _fallbackHullsA[0].offsetZ = 0;
    _fallbackHullsA[0].halfW = aHalfW;
    _fallbackHullsA[0].halfL = aHalfL;
    hullsA = _fallbackHullsA;
  }
  let hullsB = bHulls;
  if (!hullsB || hullsB.length === 0) {
    _fallbackHullsB[0].offsetX = 0;
    _fallbackHullsB[0].offsetZ = 0;
    _fallbackHullsB[0].halfW = bHalfW;
    _fallbackHullsB[0].halfL = bHalfL;
    hullsB = _fallbackHullsB;
  }

  const aC = Math.cos(aH);
  const aS = Math.sin(aH);
  const bC = Math.cos(bH);
  const bS = Math.sin(bH);

  let bestPen = 0;

  for (let ia = 0; ia < hullsA.length; ia++) {
    const ha = hullsA[ia];
    const cax = ax + ha.offsetX * aC + ha.offsetZ * aS;
    const caz = az - ha.offsetX * aS + ha.offsetZ * aC;

    for (let ib = 0; ib < hullsB.length; ib++) {
      const hb = hullsB[ib];
      const cbx = bx + hb.offsetX * bC + hb.offsetZ * bS;
      const cbz = bz - hb.offsetX * bS + hb.offsetZ * bC;

      const dx = cax - cbx;
      const dz = caz - cbz;

      let minPen = Infinity;
      let minNx = 0;
      let minNz = 0;
      let separated = false;

      for (let axisIdx = 0; axisIdx < 4; axisIdx++) {
        let ux: number;
        let uz: number;
        if (axisIdx === 0) {
          ux = aC;
          uz = -aS;
        } else if (axisIdx === 1) {
          ux = aS;
          uz = aC;
        } else if (axisIdx === 2) {
          ux = bC;
          uz = -bS;
        } else {
          ux = bS;
          uz = bC;
        }

        const projA =
          ha.halfW * Math.abs(aC * ux - aS * uz) +
          ha.halfL * Math.abs(aS * ux + aC * uz);
        const projB =
          hb.halfW * Math.abs(bC * ux - bS * uz) +
          hb.halfL * Math.abs(bS * ux + bC * uz);
        const dist = dx * ux + dz * uz;
        const absDist = dist < 0 ? -dist : dist;
        const overlap = projA + projB - absDist;

        if (overlap <= 0) {
          separated = true;
          break;
        }
        if (overlap < minPen) {
          minPen = overlap;
          if (dist < 0) {
            minNx = -ux;
            minNz = -uz;
          } else {
            minNx = ux;
            minNz = uz;
          }
        }
      }

      if (!separated && minPen > bestPen) {
        bestPen = minPen;
        out.hit = true;
        out.pen = minPen;
        out.nx = minNx;
        out.nz = minNz;

        const aBigger = ha.halfW * ha.halfL >= hb.halfW * hb.halfL;
        if (aBigger) {
          clampPointToOBB(cbx, cbz, cax, caz, aC, aS, ha.halfW, ha.halfL, _clampTmp);
          if (Math.hypot(_clampTmp.x - cbx, _clampTmp.z - cbz) < 0.01) {
            clampPointToOBB(cax, caz, cbx, cbz, bC, bS, hb.halfW, hb.halfL, _clampTmp2);
            clampPointToOBB(_clampTmp2.x, _clampTmp2.z, cax, caz, aC, aS, ha.halfW, ha.halfL, _clampTmp);
          } else {
            clampPointToOBB(_clampTmp.x, _clampTmp.z, cbx, cbz, bC, bS, hb.halfW, hb.halfL, _clampTmp2);
          }
        } else {
          clampPointToOBB(cax, caz, cbx, cbz, bC, bS, hb.halfW, hb.halfL, _clampTmp2);
          if (Math.hypot(_clampTmp2.x - cax, _clampTmp2.z - caz) < 0.01) {
            clampPointToOBB(cbx, cbz, cax, caz, aC, aS, ha.halfW, ha.halfL, _clampTmp);
            clampPointToOBB(_clampTmp.x, _clampTmp.z, cbx, cbz, bC, bS, hb.halfW, hb.halfL, _clampTmp2);
          } else {
            clampPointToOBB(_clampTmp2.x, _clampTmp2.z, cax, caz, aC, aS, ha.halfW, ha.halfL, _clampTmp);
          }
        }
        out.contactX = (_clampTmp.x + _clampTmp2.x) * 0.5;
        out.contactZ = (_clampTmp.z + _clampTmp2.z) * 0.5;
      }
    }
  }

  return out.hit;
}

function worldToLocalXZ(
  wx: number,
  wz: number,
  vx: number,
  vz: number,
  heading: number,
  out: { x: number; z: number }
): void {
  const c = Math.cos(heading);
  const s = Math.sin(heading);
  const dx = wx - vx;
  const dz = wz - vz;
  out.x = dx * c - dz * s;
  out.z = dx * s + dz * c;
}

function worldDirToLocalXZ(
  dirX: number,
  dirZ: number,
  heading: number,
  out: { x: number; z: number }
): void {
  const c = Math.cos(heading);
  const s = Math.sin(heading);
  out.x = dirX * c - dirZ * s;
  out.z = dirX * s + dirZ * c;
}

function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export interface BaperRastaEngine {
  startGame: () => void;
  togglePause: () => void;
  toggleEnterExitVehicle: () => void;
  triggerSoundBomb: () => void;
  cycleCameraMode: () => void;
  resetCameraView: () => void;
  setLookBack: (active: boolean) => void;
  cycleTimeWeather: () => void;
  toggleSound: () => void;
  setKeyControl: (key: KeyControlName, pressed: boolean) => void;
  setAnalogControl: (patch: Partial<AnalogControls>) => void;
  setSeatOffset: (patch: Partial<SeatOffset>) => void;
  resetSeatOffset: () => void;
  setActiveSeat: (index: number) => void;
  toggleAutoDriver: () => void;
  toggleVehicleDoor: () => void;
  toggleHeadlights: () => void;
  dispose: () => void;
}

export function createBaperRastaEngine(
  mountEl: HTMLElement,
  callbacks: EngineCallbacks
): BaperRastaEngine {
  let savedBest = 0;
  let savedSeat: SeatOffset = { x: 0, y: 0, z: 0 };
  try {
    savedBest = Number(localStorage.getItem(STORAGE_KEY) || 0);
    const rawSeat = localStorage.getItem(SEAT_STORAGE_KEY);
    if (rawSeat) {
      const parsed = JSON.parse(rawSeat) as Partial<SeatOffset>;
      savedSeat = {
        x: Math.max(-0.28, Math.min(0.28, Number(parsed.x) || 0)),
        y: Math.max(-0.18, Math.min(0.22, Number(parsed.y) || 0)),
        z: Math.max(-0.25, Math.min(0.25, Number(parsed.z) || 0)),
      };
    }
  } catch {
    savedBest = 0;
  }

  const state = {
    mode: 'MENU' as GameMode,
    loss: 0,
    bestLoss: savedBest,
    combo: 1,
    comboTimer: 0,
    battery: 100,
    crowdChase: 0,
    speed: 0,
    playerX: -2.8,
    playerHeading: 0,
    camHeading: 0,
    steerAngle: 0,
    velX: 0,
    velZ: 0,
    smoothGas: 0,
    smoothBrake: 0,
    wasHeavyBraking: false,
    pitch: 0,
    pitchVel: 0,
    roll: 0,
    rollVel: 0,
    heave: 0,
    heaveVel: 0,
    yawVel: 0,
    wallScrapeCooldown: 0,
    wasOnFootpath: false,
    exhaustTimer: 0,
    tireSlipTimer: 0,
    slipIntensity: 0,
    hadPrevSkidPos: false,
    prevSkidLX: 0,
    prevSkidLZ: 0,
    prevSkidRX: 0,
    prevSkidRZ: 0,
    camLag: 0,
    activeVehicle: null as DrivableVehicle | null,
    nearbyVehicle: null as EnterableCandidate | null,
    walkCycle: 0,
    distance: 0,
    trafficSpawnTimer: 0.9,
    padSpawnTimer: 6.5,
    passengerSpawnTimer: 3.0,
    roadEventTimer: 12.0,
    bombCooldown: 0,
    loadSheddingTimer: 0,
    dayTime: 0.47, // 24h clock: 0.00 = midnight, 0.25 = 6 AM, 0.50 = noon, 0.75 = 6 PM
    lastDayTime: 0.47,
    dayCount: 1,
    nightCount: -1,
    wasInNight: false,
    weather: 'partly_cloudy' as WeatherState,
    dailyForecast: 'mixed' as 'mixed' | 'sunny_day' | 'cloudy_day' | 'heat_day',
    weatherTimer: 22,
    sunOcclusion: 0,
    weatherToastCooldown: 0,
    rainIntensity: 0,
    windGust: -1.2,
    lightningFlash: 0,
    lightningTimer: 5,
    rainSplashTimer: 0,
    shakeTimer: 0,
    shakeAmp: 0,
    damageToastCooldown: 0,
    camMode: 0,
    fpHeadYaw: 0,
    fpHeadSway: 0,
    fpImpactX: 0,
    fpImpactY: 0,
    fpImpactZ: 0,
    fpImpactVelX: 0,
    fpImpactVelY: 0,
    fpImpactVelZ: 0,
    orbitDragging: false,
    orbitPointerId: null as number | null,
    orbitYaw: 0,
    orbitPitch: 0,
    smoothOrbitYaw: 0,
    smoothOrbitPitch: 0,
    camZoom: 1,
    smoothCamZoom: 1,
    fpZoom: 1,
    smoothFpZoom: 1,
    lookBackHeld: false,
    smoothLookBackYaw: 0,
    lastCamInputTime: 0,
    lastMouseX: 0,
    lastMouseY: 0,
    dragTotalDist: 0,
    gameOverReason: null as 'bus' | 'battery' | 'crowd' | null,
    seatOffset: savedSeat,
    activeSeatIndex: 0,
    autoDriverEnabled: false,
    doorManualOpen: false,
    headlightsOn: false,
    boardingAnim: null as {
      phase: 'opening_enter' | 'opening_exit';
      timer: number;
      targetVehicle: DrivableVehicle;
      isBus: boolean;
      wasMovingTraffic: boolean;
    } | null,
    keys: {
      left: false,
      right: false,
      gas: false,
      boost: false,
      brake: false,
    },
    analog: {
      steer: 0,
      gas: 0,
      brake: 0,
      boost: false,
      footX: 0,
      footY: 0,
      footSprint: false,
    },
  };

  const isSoftwareGl = detectSoftwareWebGL();
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xc8dff2);
  scene.fog = new THREE.FogExp2(0xc8dff2, 0.0058);

  const initW = mountEl.clientWidth || window.innerWidth;
  const initH = mountEl.clientHeight || window.innerHeight;
  const previewView = getPreviewView();
  const camera = new THREE.PerspectiveCamera(
    60,
    initW / Math.max(1, initH),
    0.1,
    previewView ? 2600 : 235
  );
  if (previewView) {
    scene.fog = new THREE.FogExp2(0xc8dff2, 0.0011);
    camera.position.set(...previewView.pos);
    camera.lookAt(...previewView.look);
  }

  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl,
    powerPreference: 'high-performance',
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = !isSoftwareGl;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const calcTargetPixelRatio = (w: number, h: number): number => {
    const rawDpr = window.devicePixelRatio || 1;
    if (isSoftwareGl) return 1;
    const maxCap = w > h && h < 500 ? 2.5 : 2.0;
    const areaBudgetCap = Math.sqrt(1_950_000 / Math.max(1, w * h));
    return Math.max(1, Math.min(rawDpr, maxCap, areaBudgetCap));
  };

  renderer.setPixelRatio(calcTargetPixelRatio(initW, initH));
  renderer.setSize(initW, initH, false);
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  mountEl.innerHTML = '';
  mountEl.appendChild(renderer.domElement);

  setTextureAnisotropy(renderer.capabilities.getMaxAnisotropy());

  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = envTarget.texture;
  scene.environmentIntensity = 0.56;
  pmremGenerator.dispose();

  const skySystem = createSkySystem(isSoftwareGl);
  scene.add(skySystem.mesh);

  const hemiLight = new THREE.HemisphereLight(0xd8ecff, 0x545d68, 0.66);
  scene.add(hemiLight);

  const dirLight = new THREE.DirectionalLight(0xfff6dc, 1.5);
  dirLight.position.set(12, 42, -38);
  dirLight.target.position.set(0, 0, -18);
  dirLight.castShadow = !isSoftwareGl;
  dirLight.shadow.mapSize.set(1024, 1024);
  dirLight.shadow.camera.near = 2;
  dirLight.shadow.camera.far = 115;
  dirLight.shadow.camera.left = -30;
  dirLight.shadow.camera.right = 30;
  dirLight.shadow.camera.top = 56;
  dirLight.shadow.camera.bottom = -22;
  dirLight.shadow.bias = -0.0007;
  dirLight.shadow.normalBias = 0.035;
  scene.add(dirLight);
  scene.add(dirLight.target);

  const playerHeadlightSpot = new THREE.SpotLight(0xfff1c4, 0, 62, Math.PI * 0.25, 0.68, 1.0);
  playerHeadlightSpot.position.set(0, 1.0, -1.5);
  playerHeadlightSpot.target.position.set(0, 0, -16);
  scene.add(playerHeadlightSpot);
  scene.add(playerHeadlightSpot.target);

  const streetPointLightA = new THREE.PointLight(0xffca6b, 0, 22, 1.25);
  const streetPointLightB = new THREE.PointLight(0xffca6b, 0, 22, 1.25);
  scene.add(streetPointLightA, streetPointLightB);

  let roadAsphaltTex: THREE.CanvasTexture | null = null;
  let brickFootpathTex: THREE.CanvasTexture | null = null;
  let brickFootpathTexR: THREE.CanvasTexture | null = null;
  let roadMeshMat: THREE.MeshLambertMaterial | null = null;
  const streetLampMats: THREE.MeshBasicMaterial[] = [];
  let lastLampHex = -1;
  const streetPoles: THREE.Group[] = [];
  const footpathWalkers: THREE.Group[] = [];
  const roadsideBuildings: THREE.Group[] = [];
  const roadsideTrees: THREE.Group[] = [];
  let justCampusGroup: THREE.Group | null = null;

  const SHOULDER_Y = -0.10;
  function getSurfaceY(x: number): number {
    if (Math.abs(x) <= ROAD_HALF_W) return 0;
    if (x > ROAD_HALF_W + 3.8 && justCampusGroup) {
      const relZ = justCampusGroup.position.z;
      if (relZ > -140 && relZ < 110) return 0.19;
    }
    return SHOULDER_Y;
  }

  let playerGroup: THREE.Group;
  let playerDriverGroup: THREE.Group;
  let playerWheels: THREE.Group[] = [];
  let headlightBeam: THREE.Mesh;
  let activeVehicleBeam: THREE.Mesh;
  let activeRoadLightPool: THREE.Mesh;
  let currentNightFactor = 0;

  interface CachedHeadlightEntry {
    mesh: THREE.Mesh;
    mat: THREE.MeshBasicMaterial;
    hasMap: boolean;
    lx: number;
    ly: number;
    lz: number;
  }

  interface NpcHeadlightSlot {
    poolMesh: THREE.Mesh;
    poolMat: THREE.MeshBasicMaterial;
    flareA: THREE.Sprite;
    flareAMat: THREE.SpriteMaterial;
    flareB: THREE.Sprite;
    flareBMat: THREE.SpriteMaterial;
  }

  const MAX_NPC_BEAMS = 14;
  const npcHeadlightPool: NpcHeadlightSlot[] = [];
  let npcPoolGeo: THREE.PlaneGeometry;
  let playerFlareA: THREE.Sprite;
  let playerFlareAMat: THREE.SpriteMaterial;
  let playerFlareB: THREE.Sprite;
  let playerFlareBMat: THREE.SpriteMaterial;
  const _hlInvMat = new THREE.Matrix4();
  const _hlTmpVec = new THREE.Vector3();

  let playerAvatar: THREE.Group;
  let avatarLimbs: AvatarLimbs;

  const RAIN_COUNT = 200;
  const RAIN_BOX_W = 54;
  const RAIN_BOX_H = 22;
  const RAIN_BOX_D = 68;
  const rainDrops: Array<{ x: number; y: number; z: number; speed: number; len: number }> = [];
  let rainPositions: Float32Array;
  let rainGeo: THREE.BufferGeometry;
  let rainMat: THREE.LineBasicMaterial;
  let rainLines: THREE.LineSegments;

  let drivableVehicles: DrivableVehicle[] = [];
  let trafficEntities: TrafficEntity[] = [];
  let specialPads: SpecialPad[] = [];
  let waitingPassengers: WaitingPassenger[] = [];
  let chaserAgents: ChaserAgent[] = [];
  let debrisParticles: DebrisParticle[] = [];
  let flyingParts: FlyingPart[] = [];

  const SHIRT_COLS = [0x2563eb, 0xdc2626, 0x16a34a, 0xd97706, 0x7c3aed, 0x0f766e];

  function syncCampusOverlapVisibility(): void {
    if (!justCampusGroup) return;
    const campusZ = justCampusGroup.position.z;
    justCampusGroup.visible = campusZ > -280 && campusZ < 680;
    for (let i = 0; i < roadsideBuildings.length; i++) {
      const b = roadsideBuildings[i];
      const relLx = b.position.z - campusZ;
      b.visible =
        b.userData.side === 1 ? relLx < -524 || relLx > 222 : relLx < -524 || relLx > 206;
    }
    for (let i = 0; i < roadsideTrees.length; i++) {
      const t = roadsideTrees[i];
      const relLx = t.position.z - campusZ;
      t.visible =
        t.userData.side === 1 ? relLx < -520 || relLx > 222 : relLx < -520 || relLx > 206;
    }
    for (let i = 0; i < streetPoles.length; i++) {
      const p = streetPoles[i];
      const relLx = p.position.z - campusZ;
      if (p.userData.side === 1) {
        p.visible =
          Math.abs(relLx) > 10.5 &&
          (relLx < -522 || (relLx > -215 && relLx < 36) || relLx > 222);
      } else {
        p.visible = relLx < -522 || (relLx > -215 && relLx < 9) || relLx > 206;
      }
    }
  }

  function configureShadowProps(
    obj: THREE.Object3D,
    cast: boolean,
    receive: boolean,
    skipLowCampusMeshes = false
  ): void {
    if (isSoftwareGl) return;
    obj.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return;
      if (child.material instanceof THREE.MeshBasicMaterial) return;
      if (child.userData?.isHeadlight || child.userData?.isTaillight) return;
      if (child.geometry instanceof THREE.RingGeometry) return;
      if (receive) child.receiveShadow = true;
      if (cast) {
        if (child.geometry instanceof THREE.PlaneGeometry) return;
        if (skipLowCampusMeshes && child.position.y <= 0.25) return;
        child.castShadow = true;
      }
    });
  }

  function buildEnvironment(): void {
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(460, 460),
      new THREE.MeshLambertMaterial({ color: 0x596b43 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.22;
    ground.receiveShadow = !isSoftwareGl;
    scene.add(ground);

    roadAsphaltTex = createPatchedAsphaltTexture();
    roadMeshMat = new THREE.MeshLambertMaterial({ map: roadAsphaltTex });
    const roadMesh = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_HALF_W * 2, 420), roadMeshMat);
    roadMesh.rotation.x = -Math.PI / 2;
    roadMesh.position.y = 0.01;
    roadMesh.receiveShadow = !isSoftwareGl;
    scene.add(roadMesh);

    // Gently sloped dusty-gravel edge berms blending asphalt seamlessly into the lower sandy shoulders
    const roadBermMat = new THREE.MeshLambertMaterial({ color: 0xb5a488 });
    ([-1, 1] as const).forEach((side) => {
      const berm = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.04, 420), roadBermMat);
      berm.position.set(side * (ROAD_HALF_W + 0.43), -0.056, 0);
      berm.rotation.z = -side * 0.12;
      berm.receiveShadow = !isSoftwareGl;
      scene.add(berm);
    });

    brickFootpathTex = createBrickFootpathTexture(0);
    brickFootpathTexR = createBrickFootpathTexture(1);
    const footpathMatL = new THREE.MeshLambertMaterial({ map: brickFootpathTex });
    const footpathMatR = new THREE.MeshLambertMaterial({ map: brickFootpathTexR });
    ([-1, 1] as const).forEach((side) => {
      const fp = new THREE.Mesh(
        new THREE.BoxGeometry(5.8, 0.12, 420),
        side === -1 ? footpathMatL : footpathMatR
      );
      fp.position.set(side * (ROAD_HALF_W + 2.9), SHOULDER_Y - 0.06, 0);
      fp.receiveShadow = !isSoftwareGl;
      scene.add(fp);
    });

    // Shadhinota Shorok sandy shoulders sit slightly lower than the paved asphalt crown;
    // faded white edge stripes are painted directly onto roadAsphaltTex along the road edge.

    // Bangladeshi concrete electric poles with poster wraps, telecom coils & sagging catenary wires
    for (let i = 0; i < 12; i++) {
      const z = -212 + i * 20;
      ([-1, 1] as const).forEach((side) => {
        const { group: pGrp, lampMat: pLampMat } = buildUtilityPoleMesh(
          side,
          i * 2 + (side === 1 ? 1 : 0),
          i % 3 === 0,
          20
        );
        pGrp.position.set(side * (ROAD_HALF_W + 1.35), SHOULDER_Y, z);
        pGrp.userData.side = side;
        configureShadowProps(pGrp, true, false);
        scene.add(pGrp);
        streetPoles.push(pGrp);
        streetLampMats.push(pLampMat);
      });
    }

    // Footpath pedestrians (diverse Bangladeshi walkers with articulated stride & outfits!)
    for (let i = 0; i < 12; i++) {
      const z = -188 + i * 18;
      const side = i % 2 === 0 ? -1 : 1;
      const col = SHIRT_COLS[i % SHIRT_COLS.length];
      const isStudent = i % 5 === 0;
      const wGrp = buildPedestrianMesh(col, false, isStudent, i * 97 + 13);
      wGrp.position.set(side * (ROAD_HALF_W + 2.2 + (i % 3) * 0.45), SHOULDER_Y, z);
      wGrp.userData.shirtColor = col;
      wGrp.userData.walkSpeed = 1.08 + ((i * 7) % 6) * 0.28;
      wGrp.userData.walkPhase = (i * 1.37) % (Math.PI * 2);
      wGrp.userData.walkDir = i % 2 === 0 ? -1 : 1;
      wGrp.rotation.y = wGrp.userData.walkDir > 0 ? Math.PI : 0;
      configureShadowProps(wGrp, true, false);
      scene.add(wGrp);
      footpathWalkers.push(wGrp);
    }

    // Authentic Jashore roadside multi-story commercial buildings & tin stalls
    for (let i = 0; i < 14; i++) {
      const z = -208 + i * 17;
      ([-1, 1] as const).forEach((side, sIdx) => {
        const bGrp = buildRoadsideBuildingMesh(i + sIdx * 2, side);
        bGrp.position.set(side * (ROAD_HALF_W + 8.2), SHOULDER_Y, z);
        bGrp.userData.side = side;
        configureShadowProps(bGrp, true, true);
        scene.add(bGrp);
        roadsideBuildings.push(bGrp);
      });
    }

    // Roadside Krishnochura, Rain Trees & Palms outside the JUST gate/opposite row zone
    const treeVariants = ['krishnochura', 'raintree', 'palm'] as const;
    for (let i = 0; i < 10; i++) {
      const z = -210 + i * 24;
      ([-1, 1] as const).forEach((side, sIdx) => {
        const variant = treeVariants[(i + sIdx) % treeVariants.length];
        const tMesh = buildBangladeshiTreeMesh(variant, 0.95 + ((i + sIdx) % 3) * 0.1);
        tMesh.position.set(side * (ROAD_HALF_W + 4.4), SHOULDER_Y, z + (side === 1 ? 6 : 0));
        tMesh.userData.side = side;
        configureShadowProps(tMesh, true, false);
        scene.add(tMesh);
        roadsideTrees.push(tMesh);
      });
    }

    justCampusGroup = buildJustUniversityGate(scene);
    configureShadowProps(justCampusGroup, true, true, true);
    syncCampusOverlapVisibility();
  }

  function createDrivableVehicles(): void {
    drivableVehicles.forEach((v) => {
      if (v.mesh !== playerGroup) scene.remove(v.mesh);
    });
    drivableVehicles = [];
    resetVehicleDamage(playerGroup, headlightBeam);

    // 1. Player's Deshi Tesla (realistic ~40 km/h city rickshaw speed in true m/s)
    const tesla: DrivableVehicle = {
      id: 'tesla',
      kind: 'rickshaw',
      soundProfile: 'electric',
      name: 'দেশি টেসলা',
      mesh: playerGroup,
      x: -2.8,
      z: 0,
      heading: 0,
      maxSpeed: 11.2,
      maxReverse: -4.2,
      accel: 3.4,
      brakeForce: 9.2,
      drag: 0.42,
      turnRate: 2.35,
      steerSpeed: 9.5,
      grip: 9.2,
      mass: 1.0,
      pitchFactor: 0.0026,
      rollFactor: 0.0085,
      suspStiffness: 42,
      suspDamping: 7.2,
      wheelRadius: 0.44,
      halfW: 0.76,
      halfL: 1.24,
      hulls: playerGroup.userData.hulls as SubHull[],
      camY: 4.6,
      camDist: 8.4,
      driverCamY: 2.15,
      isHeavy: false,
      usesBattery: true,
      damageLevel: 0,
      frontDamage: 0,
      smokeTimer: 0,
      passengerCount: 0,
    };
    playerGroup.userData.vehicleMaterialKey = 'rickshaw';
    drivableVehicles.push(tesla);

    // 2. JUST Blue Viking Bus ("টগর") parked inside JUST Main Gate
    const blueBusMesh = buildJustBlueBus('টগর');
    blueBusMesh.userData.vehicleMaterialKey = 'bus_blue';
    const blueX = ROAD_HALF_W + 20.5;
    const blueZ = -36.5;
    const blueHeading = Math.PI * 0.46;
    blueBusMesh.position.set(blueX, 0.19, blueZ);
    blueBusMesh.rotation.y = blueHeading;
    scene.add(blueBusMesh);

    drivableVehicles.push({
      id: 'just_blue_bus',
      kind: 'bus_blue',
      soundProfile: 'diesel',
      name: 'যবিপ্রবি নীল বাস (টগর)',
      mesh: blueBusMesh,
      x: blueX,
      z: blueZ,
      heading: blueHeading,
      maxSpeed: 23.8,
      maxReverse: -7.0,
      accel: 2.5,
      brakeForce: 9.2,
      drag: 0.28,
      turnRate: 1.38,
      steerSpeed: 7.2,
      grip: 6.2,
      mass: 4.2,
      pitchFactor: 0.0034,
      rollFactor: 0.0115,
      suspStiffness: 26,
      suspDamping: 5.2,
      wheelRadius: 0.55,
      halfW: 1.33,
      halfL: 4.30,
      hulls: blueBusMesh.userData.hulls as SubHull[],
      camY: 6.4,
      camDist: 14.5,
      driverCamY: 2.75,
      isHeavy: true,
      usesBattery: false,
      damageLevel: 0,
      frontDamage: 0,
      smokeTimer: 0,
      passengerCount: 4,
    });

    // 3. JUST Red BRTC Double-Decker Bus ("সূর্যমুখী") parked near Cafeteria
    const ddBusMesh = buildJustDoubleDeckerBus('সূর্যমুখী');
    ddBusMesh.userData.vehicleMaterialKey = 'bus_dd';
    const ddX = ROAD_HALF_W + 33.5;
    const ddZ = -27.5;
    const ddHeading = -Math.PI * 0.48;
    ddBusMesh.position.set(ddX, 0.19, ddZ);
    ddBusMesh.rotation.y = ddHeading;
    scene.add(ddBusMesh);

    drivableVehicles.push({
      id: 'just_dd_bus',
      kind: 'bus_dd',
      soundProfile: 'diesel',
      name: 'যবিপ্রবি দোতলা বাস (সূর্যমুখী)',
      mesh: ddBusMesh,
      x: ddX,
      z: ddZ,
      heading: ddHeading,
      maxSpeed: 20.0,
      maxReverse: -6.0,
      accel: 1.9,
      brakeForce: 7.8,
      drag: 0.26,
      turnRate: 1.15,
      steerSpeed: 6.5,
      grip: 5.4,
      mass: 6.5,
      pitchFactor: 0.0042,
      rollFactor: 0.0165,
      suspStiffness: 20,
      suspDamping: 4.4,
      wheelRadius: 0.56,
      halfW: 1.38,
      halfL: 4.45,
      hulls: ddBusMesh.userData.hulls as SubHull[],
      camY: 7.8,
      camDist: 16.8,
      driverCamY: 4.1,
      isHeavy: true,
      usesBattery: false,
      damageLevel: 0,
      frontDamage: 0,
      smokeTimer: 0,
      passengerCount: 6,
    });

    state.activeVehicle = tesla;
    playerDriverGroup.visible = true;
    playerAvatar.visible = false;
    drivableVehicles.forEach((dv) => {
      syncVehicleHeadlightLenses(dv, false);
      configureShadowProps(dv.mesh, true, false);
    });
  }

  buildEnvironment();
  const rickshawRefs = buildPlayerRickshaw(scene, state.playerX);
  playerGroup = rickshawRefs.playerGroup;
  playerDriverGroup = rickshawRefs.playerDriverGroup;
  playerWheels = rickshawRefs.playerWheels;
  headlightBeam = rickshawRefs.headlightBeam;

  const avatarRefs = buildPlayerAvatar(scene);
  playerAvatar = avatarRefs.avatar;
  avatarLimbs = avatarRefs.limbs;

  const hlGroundSingleTex = createHeadlightGroundTexture(false);
  const hlGroundDualTex = createHeadlightGroundTexture(true);
  const hlConeTex = createHeadlightConeTexture();

  // Short downward-tilted volumetric flare bridging vehicle headlamps down to the asphalt
  activeVehicleBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 1.15, 3.4, 14, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xfff4c2,
      map: hlConeTex,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      side: THREE.FrontSide,
      depthWrite: false,
    })
  );
  activeVehicleBeam.visible = false;
  scene.add(activeVehicleBeam);

  // Ground-hugging additive road illumination pool ahead of the vehicle
  activeRoadLightPool = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({
      color: 0xfff5d1,
      map: hlGroundSingleTex,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    })
  );
  activeRoadLightPool.visible = false;
  scene.add(activeRoadLightPool);

  // Zero-GC pool of road light beams & front headlamp glare sprites for nighttime traffic vehicles
  const bulbGlowTex = createRadialLightPoolTexture('bulb');
  npcPoolGeo = new THREE.PlaneGeometry(1, 1);
  for (let i = 0; i < MAX_NPC_BEAMS; i++) {
    const poolMat = new THREE.MeshBasicMaterial({
      color: 0xfff5d1,
      map: hlGroundDualTex,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const poolMesh = new THREE.Mesh(npcPoolGeo, poolMat);
    poolMesh.visible = false;
    poolMesh.frustumCulled = false;
    scene.add(poolMesh);

    const flareAMat = new THREE.SpriteMaterial({
      map: bulbGlowTex,
      color: 0xfff7cf,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      depthTest: true,
    });
    const flareA = new THREE.Sprite(flareAMat);
    flareA.visible = false;
    scene.add(flareA);

    const flareBMat = new THREE.SpriteMaterial({
      map: bulbGlowTex,
      color: 0xfff7cf,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      depthTest: true,
    });
    const flareB = new THREE.Sprite(flareBMat);
    flareB.visible = false;
    scene.add(flareB);

    npcHeadlightPool.push({ poolMesh, poolMat, flareA, flareAMat, flareB, flareBMat });
  }

  playerFlareAMat = new THREE.SpriteMaterial({
    map: bulbGlowTex,
    color: 0xfff7cf,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    depthTest: true,
  });
  playerFlareA = new THREE.Sprite(playerFlareAMat);
  playerFlareA.visible = false;
  scene.add(playerFlareA);

  playerFlareBMat = new THREE.SpriteMaterial({
    map: bulbGlowTex,
    color: 0xfff7cf,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    depthTest: true,
  });
  playerFlareB = new THREE.Sprite(playerFlareBMat);
  playerFlareB.visible = false;
  scene.add(playerFlareB);

  // Zero-GC 3D Rain Squall Buffer (single LineSegments draw call)
  rainPositions = new Float32Array(RAIN_COUNT * 6);
  for (let i = 0; i < RAIN_COUNT; i++) {
    rainDrops.push({
      x: (Math.random() - 0.5) * RAIN_BOX_W,
      y: Math.random() * RAIN_BOX_H,
      z: (Math.random() - 0.5) * RAIN_BOX_D - 14,
      speed: 28 + Math.random() * 14,
      len: 1.3 + Math.random() * 0.9,
    });
  }
  rainGeo = new THREE.BufferGeometry();
  const rainPosAttr = new THREE.BufferAttribute(rainPositions, 3);
  rainPosAttr.setUsage(THREE.DynamicDrawUsage);
  rainGeo.setAttribute('position', rainPosAttr);
  rainMat = new THREE.LineBasicMaterial({
    color: 0xcbe3ff,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  rainLines = new THREE.LineSegments(rainGeo, rainMat);
  rainLines.frustumCulled = false;
  rainLines.visible = false;
  scene.add(rainLines);

  const cockpitManager = new CockpitManager(scene);

  createDrivableVehicles();
  if (state.activeVehicle) {
    syncVehicleHeadlightLenses(state.activeVehicle, false);
  }
  prewarmDamageTextures();

  if (!isSoftwareGl) {
    // Compile alphaMap + decal shader permutations upfront so first crash never stalls WebGL
    const prewarmGeo = new THREE.PlaneGeometry(0.1, 0.1);
    const prewarmAlpha = getSolidWhiteAlphaMap();
    const prewarmLambMat = new THREE.MeshLambertMaterial({
      color: 0xffffff,
      transparent: true,
      alphaMap: prewarmAlpha,
      side: THREE.DoubleSide,
    });
    const prewarmPhongMat = new THREE.MeshPhongMaterial({
      color: 0xffffff,
      transparent: true,
      alphaMap: prewarmAlpha,
      side: THREE.DoubleSide,
    });
    const prewarmScrapeMat = new THREE.MeshBasicMaterial({
      map: getPaintScrapeTexture(0),
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const prewarmGrp = new THREE.Group();
    prewarmGrp.position.set(0, -120, 0);
    prewarmGrp.add(
      new THREE.Mesh(prewarmGeo, prewarmLambMat),
      new THREE.Mesh(prewarmGeo, prewarmPhongMat),
      new THREE.Mesh(prewarmGeo, prewarmScrapeMat)
    );
    scene.add(prewarmGrp);

    cockpitManager.setPrewarmVisible(true);
    renderer.compile(scene, camera);
    cockpitManager.setPrewarmVisible(false);

    scene.remove(prewarmGrp);
    prewarmGeo.dispose();
    prewarmLambMat.dispose();
    prewarmPhongMat.dispose();
    prewarmScrapeMat.dispose();
  }

  // -------------------------------------------------------------------------
  // PARTICLES: DEBRIS, EXHAUST SMOKE, SPARKS & SCATTERED SHATTERED GLASS
  // -------------------------------------------------------------------------
  const sharedDebrisGeo = new THREE.BoxGeometry(1, 1, 1);
  const sharedDebrisMats = new Map<number, THREE.MeshLambertMaterial>();
  const sharedShardGeo = new THREE.PlaneGeometry(1, 1);
  const sharedShardMats = [0xcffafe, 0xe0f2fe, 0xbae6fd, 0xf0f9ff].map(
    (c) =>
      new THREE.MeshBasicMaterial({
        color: c,
        transparent: true,
        opacity: 0.88,
        side: THREE.DoubleSide,
      })
  );
  const sharedSparkGeo = new THREE.BoxGeometry(0.08, 0.08, 0.24);
  const sharedSparkMats = [0xfef08a, 0xf97316, 0xfbbf24, 0xffffff].map(
    (c) => new THREE.MeshBasicMaterial({ color: c })
  );

  function spawnDebris(x: number, y: number, z: number, color: number): void {
    if (debrisParticles.length >= 96) return;
    let mat = sharedDebrisMats.get(color);
    if (!mat) {
      mat = new THREE.MeshLambertMaterial({ color });
      sharedDebrisMats.set(color, mat);
    }
    for (let i = 0; i < 6; i++) {
      if (debrisParticles.length >= 96) break;
      const sz = 0.14 + Math.random() * 0.22;
      const m = new THREE.Mesh(sharedDebrisGeo, mat);
      m.scale.setScalar(sz);
      m.userData.sharedGeo = true;
      m.userData.sharedMat = true;
      m.position.set(x, y, z);
      scene.add(m);
      debrisParticles.push({
        mesh: m,
        vx: (Math.random() - 0.5) * 14,
        vy: 5 + Math.random() * 7,
        vz: (Math.random() - 0.5) * 14,
        rotX: 5,
        rotY: 6,
        rotZ: 4,
        life: 0.9 + Math.random() * 0.4,
        maxLife: 1.3,
      });
    }
  }

  function spawnGlassShards(x: number, y: number, z: number, count = 12): void {
    if (debrisParticles.length >= 96) return;
    const maxSpawn = Math.min(count, 96 - debrisParticles.length);
    for (let i = 0; i < maxSpawn; i++) {
      const w = 0.11 + Math.random() * 0.16;
      const h = 0.08 + Math.random() * 0.14;
      const m = new THREE.Mesh(sharedShardGeo, sharedShardMats[i % sharedShardMats.length]);
      m.scale.set(w, h, 1);
      m.userData.sharedGeo = true;
      m.userData.sharedMat = true;
      m.position.set(x + (Math.random() - 0.5) * 0.9, y + Math.random() * 0.4, z + (Math.random() - 0.5) * 0.9);
      m.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
      scene.add(m);
      debrisParticles.push({
        mesh: m,
        vx: (Math.random() - 0.5) * 13,
        vy: 2.5 + Math.random() * 5.5,
        vz: (Math.random() - 0.5) * 13,
        rotX: (Math.random() - 0.5) * 14,
        rotY: (Math.random() - 0.5) * 14,
        rotZ: (Math.random() - 0.5) * 14,
        life: 6.5 + Math.random() * 2.0,
        maxLife: 8.5,
        isGlass: true,
        settled: false,
      });
    }
  }

  const sharedSmokeGeo = new THREE.DodecahedronGeometry(1, 0);

  interface SmokeSlot {
    mesh: THREE.Mesh;
    mat: THREE.MeshBasicMaterial;
    vx: number;
    vy: number;
    vz: number;
    rotX: number;
    rotY: number;
    rotZ: number;
    life: number;
    maxLife: number;
    expand: number;
    startOpacity: number;
  }
  const SMOKE_POOL_SIZE = 72;
  const smokePool: SmokeSlot[] = [];
  let smokeCursor = 0;
  for (let i = 0; i < SMOKE_POOL_SIZE; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: 0xe2e8f0,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(sharedSmokeGeo, mat);
    mesh.visible = false;
    scene.add(mesh);
    smokePool.push({
      mesh,
      mat,
      vx: 0,
      vy: 0,
      vz: 0,
      rotX: 0,
      rotY: 0,
      rotZ: 0,
      life: 0,
      maxLife: 0.9,
      expand: 1.8,
      startOpacity: 0.5,
    });
  }

  interface SkidSlot {
    mesh: THREE.Mesh;
    mat: THREE.MeshBasicMaterial;
    life: number;
    maxLife: number;
    baseOpacity: number;
  }
  const SKID_POOL_SIZE = 160;
  const skidGeo = new THREE.PlaneGeometry(1, 1);
  skidGeo.rotateX(-Math.PI / 2);
  const skidPool: SkidSlot[] = [];
  let skidCursor = 0;
  for (let i = 0; i < SKID_POOL_SIZE; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: 0x0f172a,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const mesh = new THREE.Mesh(skidGeo, mat);
    mesh.visible = false;
    scene.add(mesh);
    skidPool.push({ mesh, mat, life: 0, maxLife: 3.2, baseOpacity: 0 });
  }

  function placeSkidSegment(
    x1: number,
    z1: number,
    x2: number,
    z2: number,
    y: number,
    width: number,
    colorHex: number,
    opacity: number
  ): boolean {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    if (len < 0.14) return false;
    if (len > 4.5) return true; // skip giant jump, reset prev point

    const slot = skidPool[skidCursor];
    skidCursor = (skidCursor + 1) % SKID_POOL_SIZE;
    slot.mat.color.setHex(colorHex);
    slot.baseOpacity = opacity;
    slot.mat.opacity = opacity;
    slot.maxLife = 3.2;
    slot.life = 3.2;
    slot.mesh.position.set((x1 + x2) * 0.5, y + 0.024, (z1 + z2) * 0.5);
    slot.mesh.rotation.set(0, Math.atan2(dx, dz), 0);
    slot.mesh.scale.set(width, 1, len + 0.07);
    slot.mesh.visible = true;
    return true;
  }

  function spawnExhaustOrDust(x: number, y: number, z: number, color: number, size = 0.28): void {
    const slot = smokePool[smokeCursor];
    smokeCursor = (smokeCursor + 1) % SMOKE_POOL_SIZE;
    slot.mat.color.setHex(color);
    slot.startOpacity = 0.5;
    slot.mat.opacity = 0.5;
    slot.mesh.scale.setScalar(size);
    slot.mesh.position.set(x, y, z);
    slot.mesh.rotation.set(0, 0, 0);
    slot.vx = (Math.random() - 0.5) * 1.4;
    slot.vy = 1.4 + Math.random() * 1.3;
    slot.vz = (Math.random() - 0.5) * 1.4;
    slot.rotX = 0;
    slot.rotY = 0;
    slot.rotZ = 0;
    slot.life = 0.52 + Math.random() * 0.32;
    slot.maxLife = 0.85;
    slot.expand = 1.8;
    slot.mesh.visible = true;
  }

  function spawnTireSmoke(
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    color: number,
    size: number,
    opacity: number,
    life: number
  ): void {
    const slot = smokePool[smokeCursor];
    smokeCursor = (smokeCursor + 1) % SMOKE_POOL_SIZE;
    slot.mat.color.setHex(color);
    slot.startOpacity = opacity;
    slot.mat.opacity = opacity;
    slot.mesh.scale.setScalar(size);
    slot.mesh.position.set(x, y, z);
    slot.mesh.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
    slot.vx = vx;
    slot.vy = vy;
    slot.vz = vz;
    slot.rotX = (Math.random() - 0.5) * 3.5;
    slot.rotY = (Math.random() - 0.5) * 3.5;
    slot.rotZ = (Math.random() - 0.5) * 3.5;
    slot.life = life;
    slot.maxLife = life;
    slot.expand = 2.4;
    slot.mesh.visible = true;
  }

  function spawnSparks(x: number, y: number, z: number, count = 10): void {
    if (debrisParticles.length >= 96) return;
    const maxSpawn = Math.min(count, 96 - debrisParticles.length);
    for (let i = 0; i < maxSpawn; i++) {
      const m = new THREE.Mesh(sharedSparkGeo, sharedSparkMats[i % sharedSparkMats.length]);
      m.userData.sharedGeo = true;
      m.userData.sharedMat = true;
      m.position.set(x, y, z);
      scene.add(m);
      debrisParticles.push({
        mesh: m,
        vx: (Math.random() - 0.5) * 18,
        vy: 2.5 + Math.random() * 7.5,
        vz: (Math.random() - 0.5) * 18,
        rotX: 4,
        rotY: 4,
        rotZ: 4,
        life: 0.28 + Math.random() * 0.25,
        maxLife: 0.53,
        isSpark: true,
      });
    }
  }

  const _handlingEffects = createHandlingEffects();
  let lastHapticMs = 0;

  function pulseHaptic(ms: number): void {
    const now = performance.now();
    if (now - lastHapticMs < 180) return;
    lastHapticMs = now;
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(ms);
      }
    } catch {
      // ignore unsupported environments
    }
  }

  function handleImpactDamageResult(
    res: ImpactDamageResult,
    vx: number,
    vy: number,
    vz: number,
    heading: number,
    baseVelX: number,
    baseVelZ: number,
    isPlayerInvolved: boolean,
    showPartToast = false
  ): void {
    const c = Math.cos(heading);
    const s = Math.sin(heading);

    if (res.detachedParts.length > 0) {
      spawnFlyingPartsFromResult(scene, flyingParts, res, vx, vy, vz, heading, baseVelX, baseVelZ);
    }

    if (res.glassBreakPoints.length > 0) {
      const burstLimit = Math.min(3, res.glassBreakPoints.length);
      for (let i = 0; i < burstLimit; i++) {
        const gp = res.glassBreakPoints[i];
        const gx = vx + gp.x * c + gp.z * s;
        const gy = vy + gp.y;
        const gz = vz - gp.x * s + gp.z * c;
        if (isPlayerInvolved || Math.abs(gz) < 44) {
          spawnGlassShards(gx, gy, gz, 4);
        }
      }
      if (isPlayerInvolved || Math.abs(vz) < 42) {
        AudioFX.playGlassShatter();
      }
    }

    if (showPartToast && res.events.length > 0 && state.damageToastCooldown <= 0) {
      const toastInfo = pickDamageToast(res.events);
      if (toastInfo) {
        callbacks.onToast(toastInfo[0], toastInfo[1]);
        state.damageToastCooldown = 1.15;
      }
    }
  }

  // -------------------------------------------------------------------------
  // WITNESSES, DISEMBARKING PASSENGERS & WAITING PASSENGERS
  // -------------------------------------------------------------------------
  function triggerAccidentWitnessesAndPassengers(
    e: TrafficEntity,
    crashX: number,
    crashZ: number
  ): void {
    // Crowd chasing temporarily disabled per user request
    void e;
    void crashX;
    void crashZ;
    return;
  }

  function spawnWaitingPassenger(forceZ?: number): void {
    if (waitingPassengers.length >= 6) return;
    const facingForward = Math.cos(state.playerHeading) >= 0;
    const pz = forceZ ?? (facingForward ? -95 - Math.random() * 50 : 95 + Math.random() * 50);
    const side: -1 | 1 = Math.random() < 0.5 ? -1 : 1;
    const px = side * (ROAD_HALF_W + 0.55);

    const variantSeed = Math.floor(Math.random() * 100000);
    const isStudent = Math.random() < 0.24;
    const mesh = buildPedestrianMesh(
      SHIRT_COLS[Math.floor(Math.random() * SHIRT_COLS.length)],
      false,
      isStudent,
      variantSeed
    );
    mesh.position.set(px, getSurfaceY(px), pz);
    mesh.rotation.y = side === 1 ? Math.PI / 2 : -Math.PI / 2;
    scene.add(mesh);

    waitingPassengers.push({
      mesh,
      x: px,
      z: pz,
      side,
      state: 'waiting',
      walkPhase: Math.random() * Math.PI * 2,
      targetBus: null,
    });
  }

  function spawnSpecialPad(): void {
    const needCharge = state.battery < 65 || state.crowdChase < 30;
    const kind = needCharge ? 'charge' : 'bribe';
    const padX = kind === 'charge' ? -(ROAD_HALF_W - 1.55) : ROAD_HALF_W - 1.55;
    const facingForward = Math.cos(state.playerHeading) >= 0;
    const padZ = facingForward ? -135 : 135;

    const pGrp = new THREE.Group();
    const padCol = kind === 'charge' ? 0xfacc15 : 0xff2e93;
    const padBase = new THREE.Mesh(
      new THREE.PlaneGeometry(2.6, 6.2),
      new THREE.MeshBasicMaterial({ color: padCol, transparent: true, opacity: 0.65, side: THREE.DoubleSide })
    );
    padBase.rotation.x = -Math.PI / 2;
    padBase.position.y = 0.06;
    pGrp.add(padBase);

    const beacon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.18, 3.6, 8),
      new THREE.MeshBasicMaterial({ color: padCol })
    );
    beacon.position.set(kind === 'charge' ? -1.4 : 1.4, 1.8, 0);
    pGrp.add(beacon);

    pGrp.position.set(padX, 0, padZ);
    scene.add(pGrp);
    specialPads.push({ mesh: pGrp, kind, x: padX, z: padZ, used: false });
  }

  function ensureHeadlightEntries(root: THREE.Group): CachedHeadlightEntry[] {
    const existing = root.userData.headlightEntries as CachedHeadlightEntry[] | undefined;
    if (existing) return existing;

    const entries: CachedHeadlightEntry[] = [];
    const prevX = root.position.x;
    const prevY = root.position.y;
    const prevZ = root.position.z;
    const prevRx = root.rotation.x;
    const prevRy = root.rotation.y;
    const prevRz = root.rotation.z;
    root.position.set(0, 0, 0);
    root.rotation.set(0, 0, 0);
    root.updateMatrixWorld(true);
    _hlInvMat.copy(root.matrixWorld).invert();

    root.traverse((child) => {
      if (!(child instanceof THREE.Mesh) || !child.userData?.isHeadlight) return;
      const mat = child.material;
      if (!(mat instanceof THREE.MeshBasicMaterial)) return;
      child.getWorldPosition(_hlTmpVec).applyMatrix4(_hlInvMat);
      entries.push({
        mesh: child,
        mat,
        hasMap: Boolean(mat.map),
        lx: _hlTmpVec.x,
        ly: _hlTmpVec.y,
        lz: _hlTmpVec.z,
      });
    });

    root.position.set(prevX, prevY, prevZ);
    root.rotation.set(prevRx, prevRy, prevRz);
    root.updateMatrixWorld(true);

    root.userData.headlightEntries = entries;
    return entries;
  }

  function attachTrafficLightRig(mesh: THREE.Group, halfW: number, halfL: number): void {
    const strobeR: THREE.MeshBasicMaterial[] = [];
    const strobeB: THREE.MeshBasicMaterial[] = [];

    const hlEntries = ensureHeadlightEntries(mesh);
    mesh.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return;
      const mat = child.material;
      if (!(mat instanceof THREE.MeshBasicMaterial)) return;
      if (child.userData?.isStrobeR) {
        strobeR.push(mat);
      } else if (child.userData?.isStrobeB) {
        strobeB.push(mat);
      }
    });

    // Sync initial lens state to current time of day so newly spawned cars match day/night immediately
    const initLit = Math.max(0, Math.min(1, (currentNightFactor - 0.14) / 0.36)) > 0.08;
    for (let i = 0; i < hlEntries.length; i++) {
      const h = hlEntries[i];
      h.mat.color.setHex(
        initLit ? (h.hasMap ? 0xffffff : 0xfff6bf) : h.hasMap ? 0x8a95a5 : 0x7c8796
      );
    }

    const sigLeft: THREE.Mesh[] = [];
    const sigRight: THREE.Mesh[] = [];
    const pipY = halfW > 1.1 ? 0.85 : 0.62;
    const pipX = Math.max(0.24, halfW - 0.14);
    const pipZ = halfL - 0.04;
    const pipGeo = new THREE.BoxGeometry(0.12, 0.09, 0.07);

    ([-1, 1] as const).forEach((sx) => {
      ([-1, 1] as const).forEach((sz) => {
        const pipMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
        const pip = new THREE.Mesh(pipGeo, pipMat);
        pip.position.set(sx * pipX, pipY, sz * pipZ);
        pip.visible = false;
        mesh.add(pip);
        if (sx < 0) sigLeft.push(pip);
        else sigRight.push(pip);
      });
    });

    mesh.userData.strobeR = strobeR;
    mesh.userData.strobeB = strobeB;
    mesh.userData.sigLeft = sigLeft;
    mesh.userData.sigRight = sigRight;
  }

  function updateTrafficLightEffects(
    e: TrafficEntity,
    dt: number,
    nowSec = performance.now() * 0.001
  ): void {
    if (e.dipperTimer > 0) e.dipperTimer = Math.max(0, e.dipperTimer - dt);
    if (e.hazardTimer > 0 && !e.isBrokenDown && !e.damaged) {
      e.hazardTimer = Math.max(0, e.hazardTimer - dt);
    }

    const hlEntries = e.mesh.userData.headlightEntries as CachedHeadlightEntry[] | undefined;
    if (hlEntries && hlEntries.length > 0) {
      const trafficHlFactor = Math.max(0, Math.min(1, (currentNightFactor - 0.14) / 0.36));
      const hlHealth =
        typeof e.mesh.userData.headlightHealth === 'number'
          ? (e.mesh.userData.headlightHealth as number)
          : 1;
      const lightsWorking =
        !e.isBrokenDown && !(e.damaged && e.damageLevel > 0.72) && hlHealth > 0.08;
      const dipFlash = e.dipperTimer > 0 && Math.floor(nowSec * 14) % 2 === 0;
      const isLit = (lightsWorking && trafficHlFactor > 0.08) || (lightsWorking && dipFlash);

      for (let i = 0; i < hlEntries.length; i++) {
        const h = hlEntries[i];
        if (h.mesh.userData.broken) continue;
        const targetHex = dipFlash
          ? 0xffffff
          : isLit
            ? h.hasMap
              ? 0xffffff
              : 0xfff6bf
            : h.hasMap
              ? 0x8a95a5
              : 0x7c8796;
        if (h.mat.color.getHex() !== targetHex) h.mat.color.setHex(targetHex);
      }
    }

    if (e.isVip) {
      const sR = e.mesh.userData.strobeR as THREE.MeshBasicMaterial[] | undefined;
      const sB = e.mesh.userData.strobeB as THREE.MeshBasicMaterial[] | undefined;
      const phase = Math.floor(nowSec * 12) % 2 === 0;
      if (sR) sR.forEach((m) => m.color.setHex(phase ? 0xff1e42 : 0x450a0a));
      if (sB) sB.forEach((m) => m.color.setHex(phase ? 0x1e3a8a : 0x38bdf8));
    }

    const sigL = e.mesh.userData.sigLeft as THREE.Mesh[] | undefined;
    const sigR = e.mesh.userData.sigRight as THREE.Mesh[] | undefined;
    if (sigL && sigR) {
      const blinkOn = Math.floor(nowSec * 6.5) % 2 === 0;
      const hazardActive = Boolean(e.isBrokenDown || e.damaged || e.hazardTimer > 0);
      const showLeft = blinkOn && (hazardActive || e.signalSide === -1);
      const showRight = blinkOn && (hazardActive || e.signalSide === 1);
      for (const p of sigL) p.visible = showLeft;
      for (const p of sigR) p.visible = showRight;
    }
  }

  function hideAllNpcHeadlightBeams(): void {
    for (let i = 0; i < npcHeadlightPool.length; i++) {
      const slot = npcHeadlightPool[i];
      slot.poolMesh.visible = false;
      slot.flareA.visible = false;
      slot.flareB.visible = false;
    }
    playerFlareA.visible = false;
    playerFlareB.visible = false;
  }

  function placeHeadlampFlare(
    sprite: THREE.Sprite,
    spriteMat: THREE.SpriteMaterial,
    wx: number,
    wy: number,
    wz: number,
    fX: number,
    fZ: number,
    baseScale: number,
    opacityScale: number
  ): void {
    const toCamX = camera.position.x - wx;
    const toCamY = camera.position.y - wy;
    const toCamZ = camera.position.z - wz;
    const dist = Math.hypot(toCamX, toCamY, toCamZ) || 1;
    const facing = (toCamX * fX + toCamZ * fZ) / dist;
    if (facing <= 0.06 || opacityScale <= 0.02) {
      sprite.visible = false;
      return;
    }
    const glare = Math.pow(Math.min(1, facing), 0.72);
    const distScale = Math.min(1.55, 0.88 + dist * 0.0085);
    const finalScale = baseScale * distScale;
    sprite.position.set(wx + fX * 0.1, wy, wz + fZ * 0.1);
    sprite.scale.set(finalScale, finalScale, 1);
    spriteMat.opacity = Math.min(0.92, opacityScale * glare);
    sprite.visible = spriteMat.opacity > 0.02;
  }

  function updateTrafficHeadlightBeams(nightFactor: number, nowSec: number): void {
    const trafficHlFactor = Math.max(0, Math.min(1, (nightFactor - 0.14) / 0.36));
    const camX = camera.position.x;
    const camZ = camera.position.z;

    let slotIdx = 0;
    if (trafficHlFactor > 0.02) {
      for (let i = 0; i < trafficEntities.length && slotIdx < MAX_NPC_BEAMS; i++) {
        const e = trafficEntities[i];
        if (e.isBrokenDown || (e.damaged && e.damageLevel > 0.72)) continue;
        if (Math.abs(e.x - camX) > 75 || Math.abs(e.z - camZ) > 115) continue;

        const hlHealth =
          typeof e.mesh.userData.headlightHealth === 'number'
            ? (e.mesh.userData.headlightHealth as number)
            : 1;
        if (hlHealth <= 0.08) continue;

        const slot = npcHeadlightPool[slotIdx++];
        const isSingle = e.type === 'moto' || e.type === 'cng';
        const isHeavy = e.mass > 3.5;
        const dipFlash = e.dipperTimer > 0 && Math.floor(nowSec * 14) % 2 === 0;
        const fX = -Math.sin(e.heading);
        const fZ = -Math.cos(e.heading);
        const surfaceY = getSurfaceY(e.x);

        const desiredMap = isSingle ? hlGroundSingleTex : hlGroundDualTex;
        if (slot.poolMat.map !== desiredMap) {
          slot.poolMat.map = desiredMap;
          slot.poolMat.needsUpdate = true;
        }

        const poolLen = isHeavy ? 22.5 : e.type === 'moto' ? 13.0 : e.type === 'cng' ? 15.0 : 19.0;
        const poolWidth = isHeavy ? 7.4 : e.type === 'moto' ? 4.1 : e.type === 'cng' ? 4.8 : 6.1;
        const centerDist = e.halfL + poolLen * 0.5 - 0.3;

        slot.poolMat.opacity = Math.min(
          0.56,
          (0.32 + (dipFlash ? 0.18 : 0)) * trafficHlFactor * hlHealth
        );
        slot.poolMesh.visible = slot.poolMat.opacity > 0.02;
        slot.poolMesh.position.set(
          e.x + fX * centerDist,
          surfaceY + 0.036,
          e.z + fZ * centerDist
        );
        slot.poolMesh.rotation.set(-Math.PI / 2, e.heading, 0, 'YXZ');
        slot.poolMesh.scale.set(poolWidth, poolLen, 1);

        const hlEntries = e.mesh.userData.headlightEntries as CachedHeadlightEntry[] | undefined;
        const flareOpacity = (0.48 + (dipFlash ? 0.34 : 0)) * trafficHlFactor * hlHealth;
        const flareBaseScale = isHeavy ? 1.15 : isSingle ? 0.78 : 0.92;
        const cosH = Math.cos(e.heading);
        const sinH = Math.sin(e.heading);

        let fPlaced = 0;
        if (hlEntries) {
          for (let hi = 0; hi < hlEntries.length && fPlaced < 2; hi++) {
            const h = hlEntries[hi];
            if (h.mesh.userData.broken) continue;
            const wx = e.x + h.lx * cosH + h.lz * sinH;
            const wy = e.y + h.ly;
            const wz = e.z - h.lx * sinH + h.lz * cosH;
            const spr = fPlaced === 0 ? slot.flareA : slot.flareB;
            const sprMat = fPlaced === 0 ? slot.flareAMat : slot.flareBMat;
            placeHeadlampFlare(spr, sprMat, wx, wy, wz, fX, fZ, flareBaseScale, flareOpacity);
            fPlaced++;
          }
        }
        if (fPlaced < 1) slot.flareA.visible = false;
        if (fPlaced < 2) slot.flareB.visible = false;
      }
    }

    for (let i = slotIdx; i < npcHeadlightPool.length; i++) {
      const slot = npcHeadlightPool[i];
      slot.poolMesh.visible = false;
      slot.flareA.visible = false;
      slot.flareB.visible = false;
    }

    // Also render front-angle headlamp flares on player's active vehicle in 3rd-person view
    const v = state.activeVehicle;
    if (v && state.headlightsOn && state.camMode !== 2) {
      const hlEntries = ensureHeadlightEntries(v.mesh);
      const hlHealth =
        typeof v.mesh.userData.headlightHealth === 'number'
          ? (v.mesh.userData.headlightHealth as number)
          : 1;
      const fX = -Math.sin(state.playerHeading);
      const fZ = -Math.cos(state.playerHeading);
      const cosH = Math.cos(state.playerHeading);
      const sinH = Math.sin(state.playerHeading);
      const vy = v.mesh.position.y;
      const flareScale = v.isHeavy ? 1.18 : v.kind === 'moto' || v.kind === 'rickshaw' ? 0.78 : 0.94;
      const flareOpacity = (0.35 + nightFactor * 0.45) * hlHealth;
      let pPlaced = 0;
      for (let hi = 0; hi < hlEntries.length && pPlaced < 2; hi++) {
        const h = hlEntries[hi];
        if (h.mesh.userData.broken) continue;
        const wx = state.playerX + h.lx * cosH + h.lz * sinH;
        const wy = vy + h.ly;
        const wz = -h.lx * sinH + h.lz * cosH;
        const spr = pPlaced === 0 ? playerFlareA : playerFlareB;
        const sprMat = pPlaced === 0 ? playerFlareAMat : playerFlareBMat;
        placeHeadlampFlare(spr, sprMat, wx, wy, wz, fX, fZ, flareScale, flareOpacity);
        pPlaced++;
      }
      if (pPlaced < 1) playerFlareA.visible = false;
      if (pPlaced < 2) playerFlareB.visible = false;
    } else {
      playerFlareA.visible = false;
      playerFlareB.visible = false;
    }
  }

  function getTrafficMaterialKey(e: TrafficEntity): string {
    if (e.isVip) return 'vip_car';
    if (e.type === 'bus') return e.mass > 5.5 ? 'bus_dd' : 'bus_blue';
    return e.type;
  }

  function spawnTraffic(eventMode?: 'alley' | 'breakdown'): void {
    if (trafficEntities.length >= 13) return;
    const facingForward = Math.cos(state.playerHeading) >= 0;
    const isAlleyEvent = eventMode === 'alley';
    const isWrongLane = isAlleyEvent ? Math.random() < 0.45 : Math.random() < 0.5;
    const dir = isWrongLane ? 1 : -1;
    const laneSign = isWrongLane ? 1 : -1;

    let spawnZ = facingForward ? -168 : 168;
    if (isAlleyEvent) {
      spawnZ = facingForward ? -58 - Math.random() * 20 : 58 + Math.random() * 20;
    } else if (eventMode === 'breakdown') {
      spawnZ = facingForward ? -115 - Math.random() * 35 : 115 + Math.random() * 35;
    }

    let x = isWrongLane ? LANES_ONCOMING[0] : LANES_FORWARD[0];
    if (isAlleyEvent) {
      x = laneSign * (ROAD_HALF_W + 1.25);
    }

    // Maintain healthy headway at spawn so vehicles never appear on top of slower cars
    const blockedSpawn = trafficEntities.some(
      (other) =>
        Math.abs(other.z - spawnZ) < (isAlleyEvent ? 15 : other.halfW > 1.2 ? 36 : 26) &&
        Math.abs(other.x - x) < 3.0
    );
    if (blockedSpawn) return;

    const heavyNearSpawn = trafficEntities.filter(
      (other) => Math.abs(other.z - spawnZ) < 46 && other.halfW > 1.2
    ).length;
    const totalHeavy = trafficEntities.filter((other) => other.halfW > 1.2).length;
    const blockHeavySpawn = heavyNearSpawn >= 1 || totalHeavy >= 4;

    const roll = Math.random();
    let type: TrafficEntity['type'];
    let isVip = false;
    let isCampusTurnBus = false;
    const isBrokenDown = eventMode === 'breakdown';
    let mesh: THREE.Group;
    let label: string;
    let value: number;
    let halfW: number;
    let halfL: number;
    let lethal: boolean;
    let speed: number;
    let mass: number;
    let wheelRadius: number;
    let passengerCount = 1;

    if (isAlleyEvent) {
      if (Math.random() < 0.55) {
        type = 'moto';
        mesh = buildMotorcycle();
        label = 'গলি থেকে বেরোনো বাইক';
        value = 3500;
        halfW = 0.27;
        halfL = 0.90;
        lethal = false;
        speed = 13 + Math.random() * 3.5;
        mass = 0.35;
        wheelRadius = 0.34;
        passengerCount = 1;
      } else {
        type = 'cng';
        mesh = buildCNG();
        label = 'গলি থেকে বেরোনো সিএনজি';
        value = 5000;
        halfW = 0.71;
        halfL = 1.25;
        lethal = false;
        speed = 10.5 + Math.random() * 2.8;
        mass = 0.9;
        wheelRadius = 0.28;
        passengerCount = 2;
      }
    } else if (isBrokenDown) {
      if (Math.random() < 0.65) {
        type = 'car';
        mesh = buildCar(false);
        label = 'নষ্ট প্রাইভেট কার';
        value = 7500;
        halfW = (mesh.userData.halfW as number) || 0.88;
        halfL = (mesh.userData.halfL as number) || 2.08;
        lethal = false;
        speed = 14;
        mass = 2.0;
        wheelRadius = (mesh.userData.wheelRadius as number) || 0.33;
        passengerCount = 1;
      } else {
        type = 'cng';
        mesh = buildCNG();
        label = 'নষ্ট সিএনজি';
        value = 5000;
        halfW = 0.71;
        halfL = 1.25;
        lethal = false;
        speed = 11;
        mass = 0.9;
        wheelRadius = 0.28;
        passengerCount = 1;
      }
      x = laneSign * (ROAD_HALF_W - halfW - 0.32);
    } else if (roll < 0.2) {
      type = 'moto';
      mesh = buildMotorcycle();
      label = 'মোটরসাইকেল';
      value = 3500;
      halfW = 0.27;
      halfL = 0.90;
      lethal = false;
      speed = 14 + Math.random() * 4.5;
      mass = 0.35;
      wheelRadius = 0.34;
      passengerCount = 1;
    } else if (roll < 0.38) {
      type = 'cng';
      mesh = buildCNG();
      label = 'সিএনজি';
      value = 5000;
      halfW = 0.71;
      halfL = 1.25;
      lethal = false;
      speed = 10.5 + Math.random() * 3.2;
      mass = 0.9;
      wheelRadius = 0.28;
      passengerCount = 2;
    } else if (roll < 0.58 || blockHeavySpawn) {
      type = 'car';
      isVip = Math.random() < 0.3;
      mesh = buildCar(isVip);
      label = (mesh.userData.carLabel as string) || (isVip ? 'ভিআইপি গাড়ি' : 'প্রাইভেট কার');
      value = isVip ? 12000 : 7500;
      halfW = (mesh.userData.halfW as number) || (isVip ? 0.94 : 0.88);
      halfL = (mesh.userData.halfL as number) || (isVip ? 2.18 : 2.08);
      lethal = false;
      speed = isVip ? 17.5 + Math.random() * 4.5 : 14.5 + Math.random() * 3.8;
      mass = isVip ? 2.8 : 2.0;
      wheelRadius = (mesh.userData.wheelRadius as number) || (isVip ? 0.35 : 0.33);
      passengerCount = 2;
    } else if (roll < 0.76) {
      type = 'local_bus';
      const localNames = ['গড়াই (A.S.B)', 'গড়াই (SUHAIL)', 'গড়াই (Sundarban)', 'গড়াই স্পেশাল'];
      const lName = localNames[Math.floor(Math.random() * localNames.length)];
      mesh = buildLocalBus(lName);
      label = `গড়াই পরিবহন (${lName.replace('গড়াই ', '')})`;
      value = 13500;
      halfW = 1.29;
      halfL = 4.10;
      lethal = true;
      speed = 12.5 + Math.random() * 3.0;
      mass = 4.4;
      wheelRadius = 0.52;
      passengerCount = 3 + Math.floor(Math.random() * 3);
    } else if (roll < 0.89) {
      type = 'bus';
      const isDD = Math.random() < 0.45;
      const blueNames = ['টগর', 'কপোতাক্ষ', 'ভৈরব'];
      const ddNames = ['সূর্যমুখী', 'রজনীগন্ধা'];
      const bName = isDD
        ? ddNames[Math.floor(Math.random() * ddNames.length)]
        : blueNames[Math.floor(Math.random() * blueNames.length)];
      mesh = isDD ? buildJustDoubleDeckerBus(bName) : buildJustBlueBus(bName);
      label = isDD ? `যবিপ্রবি দোতলা বাস (${bName})` : `যবিপ্রবি নীল বাস (${bName})`;
      value = 15000;
      halfW = isDD ? 1.38 : 1.33;
      halfL = isDD ? 4.45 : 4.30;
      lethal = true;
      speed = isDD ? 11.2 + Math.random() * 2.0 : 13.0 + Math.random() * 2.5;
      mass = isDD ? 6.5 : 4.5;
      wheelRadius = isDD ? 0.56 : 0.55;
      passengerCount = 4;
      isCampusTurnBus = Math.random() < (isWrongLane ? 0.42 : 0.55);
    } else {
      type = 'truck';
      mesh = buildTruck();
      label = 'দেশি ট্রাক';
      value = 14000;
      halfW = 1.22;
      halfL = 3.85;
      lethal = true;
      speed = 10.0 + Math.random() * 2.4;
      mass = 5.4;
      wheelRadius = 0.52;
      passengerCount = 2;
    }

    if (lethal) {
      const dangerRing = new THREE.Mesh(
        new THREE.RingGeometry(halfW * 1.15, halfW * 1.48, 24),
        new THREE.MeshBasicMaterial({
          color: 0xff2a4b,
          transparent: true,
          opacity: 0.72,
          side: THREE.DoubleSide,
        })
      );
      dangerRing.rotation.x = -Math.PI / 2;
      dangerRing.position.y = 0.05;
      mesh.add(dangerRing);
    }

    mesh.userData.vehicleMaterialKey = isVip
      ? 'vip_car'
      : type === 'bus'
        ? mass > 5.5
          ? 'bus_dd'
          : 'bus_blue'
        : type;
    attachTrafficLightRig(mesh, halfW, halfL);
    configureShadowProps(mesh, true, false);

    const initHeading = isAlleyEvent
      ? (isWrongLane ? Math.PI : 0) - 0.42
      : isWrongLane
        ? Math.PI
        : 0;
    const initY = getSurfaceY(x);
    mesh.position.set(x, initY, spawnZ);
    mesh.rotation.order = 'YXZ';
    mesh.rotation.y = initHeading;
    scene.add(mesh);

    let initCruise = isBrokenDown ? 0 : speed * (0.85 + Math.random() * 0.22);
    if (!isBrokenDown && !isAlleyEvent) {
      for (const other of trafficEntities) {
        if (Math.abs(other.x - x) < halfW + other.halfW + 0.6) {
          const ahead = (other.z - spawnZ) * dir;
          if (ahead > 0 && ahead < 45) {
            initCruise = Math.min(initCruise, other.damaged || other.isBrokenDown ? 6 : other.currentSpeed);
          }
        }
      }
    }

    const initTargetX = isAlleyEvent ? laneSign * 2.9 : x;
    const initSpeed = isBrokenDown ? 0 : isAlleyEvent ? 6.5 : initCruise;

    trafficEntities.push({
      type,
      isVip,
      aiState: isBrokenDown ? 'JAM_CREEP' : 'CRUISE',
      isCampusTurnBus,
      isBrokenDown,
      campusStopDone: false,
      mesh,
      label,
      value,
      halfW,
      halfL,
      hulls: (mesh.userData.hulls as SubHull[] | undefined) || undefined,
      lethal,
      speed,
      cruiseSpeed: initCruise || speed,
      currentSpeed: initSpeed,
      speedPhase: Math.random() * Math.PI * 2,
      speedChangeTimer: 1.5 + Math.random() * 3.0,
      targetX: initTargetX,
      steerAngle: 0,
      pitch: 0,
      roll: 0,
      wheelRadius,
      stuckTimer: 0,
      reverseTimer: 0,
      reverseSteer: 0,
      escapeTimer: 0,
      reactionDelay:
        type === 'moto' || type === 'car'
          ? 0.25 + Math.random() * 0.2
          : type === 'truck' || type === 'bus'
            ? 0.42 + Math.random() * 0.23
            : 0.3 + Math.random() * 0.25,
      reactionTimer: 0,
      lastBlockingRef: null,
      weavePhase: Math.random() * Math.PI * 2,
      weaveAmp: type === 'bus' || type === 'truck' ? 0.06 : type === 'local_bus' ? 0.1 : 0.17,
      frustration: 0,
      hornCooldown: Math.random() * 1.5,
      dipperTimer: 0,
      hazardTimer: isBrokenDown ? 999 : 0,
      signalSide: 0,
      accordionDelay: 0,
      wasStoppedBehind: false,
      uturnCooldown: 4 + Math.random() * 6,
      sidewalkRideTimer: 0,
      yieldTimer: 0,
      panicTimer: 0,
      mass,
      isWrongLane,
      x,
      z: spawnZ,
      y: initY,
      heading: initHeading,
      damaged: false,
      scored: false,
      damageLevel: 0,
      hitCooldown: 0,
      smokeTimer: 0,
      hitLocalX: 0,
      hitLocalZ: 0,
      nearMissed: false,
      stopTimer: 0,
      pickupCooldown: 0,
      passengerCount,
      passengersDisembarked: false,
      vx: 0,
      vy: 0,
      vz: 0,
      yawVel: 0,
      tiltZ: 0,
      targetTiltZ: 0,
    });
  }

  // -------------------------------------------------------------------------
  // SMART TRAFFIC AI: ACCIDENT AVOIDANCE, JAM STOPPING, GAP SQUEEZING & PICKUP
  // -------------------------------------------------------------------------
  const _obstaclesScratch: ObstacleBox[] = [];

  function buildObstacleList(): ObstacleBox[] {
    _obstaclesScratch.length = 0;
    for (let i = 0; i < trafficEntities.length; i++) {
      const te = trafficEntities[i];
      _obstaclesScratch.push({
        x: te.x,
        z: te.z,
        halfW: te.halfW,
        halfL: te.halfL,
        heading: te.heading,
        speed: te.damaged ? Math.hypot(te.vx, te.vz) : te.currentSpeed,
        dir: te.damaged ? 0 : te.isWrongLane ? 1 : -1,
        ref: te,
      });
    }
    for (let i = 0; i < drivableVehicles.length; i++) {
      const dv = drivableVehicles[i];
      if (dv === state.activeVehicle) continue;
      if (Math.abs(dv.x) <= ROAD_HALF_W + 2.5) {
        _obstaclesScratch.push({
          x: dv.x,
          z: dv.z,
          halfW: dv.halfW,
          halfL: dv.halfL,
          heading: dv.heading,
          speed: 0,
          dir: 0,
          ref: dv,
        });
      }
    }
    const pv = state.activeVehicle;
    if (Math.abs(state.playerX) <= ROAD_HALF_W + 2.5) {
      _obstaclesScratch.push({
        x: state.playerX,
        z: 0,
        halfW: pv ? pv.halfW : 0.45,
        halfL: pv ? pv.halfL : 0.45,
        heading: pv ? state.playerHeading : 0,
        speed: Math.abs(state.speed),
        dir: Math.abs(state.speed) < 0.8 ? 0 : state.velZ >= 0 ? 1 : -1,
        ref: 'player',
      });
    }
    return _obstaclesScratch;
  }

  function rayVsObbDistance(
    ox: number,
    oz: number,
    dx: number,
    dz: number,
    maxDist: number,
    boxX: number,
    boxZ: number,
    boxHeading: number,
    halfW: number,
    halfL: number
  ): number | null {
    // Transform ray into obstacle's local frame (where -Z is box forward, +X is box right)
    const c = Math.cos(boxHeading);
    const s = Math.sin(boxHeading);
    const relX = ox - boxX;
    const relZ = oz - boxZ;
    // Rotate by -boxHeading around Y:
    const lx = relX * c - relZ * s;
    const lz = relX * s + relZ * c;
    const ldx = dx * c - dz * s;
    const ldz = dx * s + dz * c;

    let tMin = 0;
    let tMax = maxDist;

    if (Math.abs(ldx) < 1e-6) {
      if (lx < -halfW || lx > halfW) return null;
    } else {
      const invX = 1 / ldx;
      let t1 = (-halfW - lx) * invX;
      let t2 = (halfW - lx) * invX;
      if (t1 > t2) {
        const tmp = t1;
        t1 = t2;
        t2 = tmp;
      }
      tMin = Math.max(tMin, t1);
      tMax = Math.min(tMax, t2);
      if (tMin > tMax) return null;
    }

    if (Math.abs(ldz) < 1e-6) {
      if (lz < -halfL || lz > halfL) return null;
    } else {
      const invZ = 1 / ldz;
      let t1 = (-halfL - lz) * invZ;
      let t2 = (halfL - lz) * invZ;
      if (t1 > t2) {
        const tmp = t1;
        t1 = t2;
        t2 = tmp;
      }
      tMin = Math.max(tMin, t1);
      tMax = Math.min(tMax, t2);
      if (tMin > tMax) return null;
    }

    return tMin;
  }

  function senseForwardPath(
    e: TrafficEntity,
    dir: number,
    obstacles: ObstacleBox[],
    lookDist: number
  ): {
    minGap: number;
    bumperGap: number;
    blocking: ObstacleBox | null;
    bumperObs: ObstacleBox | null;
  } {
    const fwdX = -Math.sin(e.heading);
    const fwdZ = -Math.cos(e.heading);
    const rightX = -fwdZ;
    const rightZ = fwdX;
    const steeringOut = Math.abs(e.targetX - e.x) > 0.55;
    const latMargin = e.halfW < 0.65 ? 0.22 : 0.28;

    let minGap = 999;
    let bumperGap = 999;
    let blocking: ObstacleBox | null = null;
    let bumperObs: ObstacleBox | null = null;

    for (const o of obstacles) {
      if (o.ref === e) continue;

      const oC = Math.cos(o.heading);
      const oS = Math.sin(o.heading);
      const oEffW = Math.abs(oC) * o.halfW + Math.abs(oS) * o.halfL;
      const oEffL = Math.abs(oS) * o.halfW + Math.abs(oC) * o.halfL;

      // 1. Straight-lane corridor ahead (protects against cars directly in lane)
      const relAhead = (o.z - e.z) * dir;
      if (relAhead > 0 && relAhead < e.halfL + oEffL + lookDist) {
        const latDirect = Math.abs(o.x - e.x);
        if (latDirect < e.halfW + oEffW + latMargin) {
          const gap = relAhead - (e.halfL + oEffL);
          if (gap < bumperGap) {
            bumperGap = gap;
            bumperObs = o;
          }
          // When actively steering out into a verified lane, let the exact nose-cone below decide
          // unless the bumper is right up against the obstacle
          if ((!steeringOut || gap < 1.1) && gap < minGap) {
            minGap = gap;
            blocking = o;
          }
        }
      }

      // 2. Exact nose-frame swept OBB sensing (zero bounding-box bloat when turning past buses!)
      const oFwdX = -oS;
      const oFwdZ = -oC;
      const oRightX = -oFwdZ;
      const oRightZ = oFwdX;

      let obsSweptGap = 999;

      // 2a. Test our 3 front bumper points as forward rays against obstacle's exact OBB
      const frontLatOffsets = [-e.halfW - 0.14, 0, e.halfW + 0.14];
      for (const latOff of frontLatOffsets) {
        const rx = e.x + rightX * latOff + fwdX * e.halfL;
        const rz = e.z + rightZ * latOff + fwdZ * e.halfL;
        const hitDist = rayVsObbDistance(
          rx,
          rz,
          fwdX,
          fwdZ,
          lookDist,
          o.x,
          o.z,
          o.heading,
          o.halfW + 0.14,
          o.halfL + 0.14
        );
        if (hitDist !== null && hitDist < obsSweptGap) {
          obsSweptGap = hitDist;
        }
      }

      // 2b. Test obstacle's rotated perimeter points inside our swept forward corridor
      const lenSteps = o.halfL > 2.2 ? [-1, -0.35, 0.35, 1] : [-1, 0, 1];
      for (const ls of lenSteps) {
        for (const ws of [-1, 0, 1]) {
          if (ls !== -1 && ls !== 1 && ws === 0) continue;
          const px = o.x + oRightX * (ws * o.halfW) + oFwdX * (ls * o.halfL);
          const pz = o.z + oRightZ * (ws * o.halfW) + oFwdZ * (ls * o.halfL);
          const dx = px - e.x;
          const dz = pz - e.z;
          // 2b. Check obstacle's rotated perimeter points at or ahead of our front bumper (never side-by-side mirrors)
          const localFwd = dx * fwdX + dz * fwdZ;
          if (localFwd >= e.halfL - 0.35 && localFwd < e.halfL + lookDist) {
            const localLat = Math.abs(dx * rightX + dz * rightZ);
            if (localLat < e.halfW + latMargin) {
              const gap = localFwd - e.halfL;
              if (gap < obsSweptGap) {
                obsSweptGap = gap;
              }
            }
          }
        }
      }

      if (obsSweptGap < minGap) {
        minGap = obsSweptGap;
        blocking = o;
      }
    }

    return { minGap, bumperGap, blocking, bumperObs };
  }

  function getStopStandOff(e: TrafficEntity): number {
    if (e.type === 'moto') return 2.3;
    if (e.type === 'cng') return 2.9;
    if (e.mass > 3.5) return 5.2;
    return 3.8;
  }

  function getMinTurnClearance(e: TrafficEntity): number {
    if (e.type === 'moto') return 0.95;
    if (e.type === 'cng') return 1.3;
    if (e.mass > 3.5) return 2.55;
    return 1.75;
  }

  function evaluateSafeReverse(
    self: TrafficEntity,
    dir: number,
    obstacles: ObstacleBox[]
  ): { safe: boolean; rearGap: number } {
    const isHeavy = self.mass > 3.5;
    let rearGap = 36;
    for (const o of obstacles) {
      if (o.ref === self) continue;
      const oC = Math.cos(o.heading);
      const oS = Math.sin(o.heading);
      const oEffW = Math.abs(oC) * o.halfW + Math.abs(oS) * o.halfL;
      const oEffL = Math.abs(oS) * o.halfW + Math.abs(oC) * o.halfL;
      if (Math.abs(o.x - self.x) >= self.halfW + oEffW + 0.85) continue;

      const relBehind = (self.z - o.z) * dir;
      if (relBehind <= 0) continue;
      const gap = relBehind - (self.halfL + oEffL);
      if (gap < -0.5) continue;

      // Never reverse into an approaching vehicle closing from behind!
      if (o.dir === dir && o.speed > 2.8 && gap < 8.5 + o.speed * 1.15) {
        return { safe: false, rearGap: Math.min(rearGap, gap) };
      }
      if (o.dir !== 0 && o.dir !== dir && gap < 12.0) {
        return { safe: false, rearGap: Math.min(rearGap, gap) };
      }
      if (gap < rearGap) {
        rearGap = gap;
      }
    }
    const minReq = isHeavy ? 1.85 : 1.35;
    return { safe: rearGap >= minReq, rearGap };
  }

  interface MergeObstacle {
    obs: ObstacleBox;
    oEffW: number;
    oEffL: number;
    relAhead: number;
  }

  const _mergeListScratch: MergeObstacle[] = [];

  function buildMergeObstacles(
    e: TrafficEntity,
    dir: number,
    obstacles: ObstacleBox[]
  ): MergeObstacle[] {
    _mergeListScratch.length = 0;
    for (let i = 0; i < obstacles.length; i++) {
      const o = obstacles[i];
      if (o.ref === e) continue;
      const oC = Math.cos(o.heading);
      const oS = Math.sin(o.heading);
      const oEffW = Math.abs(oC) * o.halfW + Math.abs(oS) * o.halfL;
      const oEffL = Math.abs(oS) * o.halfW + Math.abs(oC) * o.halfL;
      const relAhead = (o.z - e.z) * dir;
      if (relAhead > -28 && relAhead < 122) {
        _mergeListScratch.push({ obs: o, oEffW, oEffL, relAhead });
      }
    }
    return _mergeListScratch;
  }

  function getMergeLatBuf(e: TrafficEntity): number {
    if (e.type === 'moto') return 0.18;
    if (e.type === 'cng') return 0.24;
    if (e.mass > 3.5) return 0.36;
    return 0.28;
  }

  function evaluateSafeMergeCandidate(
    e: TrafficEntity,
    candX: number,
    dir: number,
    homeLaneX: number,
    obstacles: ObstacleBox[],
    allowCrossCenter: boolean,
    ignoreFrontBumperObs: ObstacleBox | null,
    precomputed?: MergeObstacle[],
    frontGapEstimate = 16,
    ignoreSecondaryObs: ObstacleBox | null = null
  ): { safe: boolean; forwardClear: number; score: number } {
    const crossesCenter = (candX >= 0) !== (homeLaneX >= 0);
    if (crossesCenter && !allowCrossCenter) {
      return { safe: false, forwardClear: 0, score: -999 };
    }

    const isHeavy = e.mass > 3.5;
    const latBuf = getMergeLatBuf(e);
    const isSmall = e.halfW < 0.9;
    const minTurnRoom = getMinTurnClearance(e);
    const sweepMinX = Math.min(e.x, candX);
    const sweepMaxX = Math.max(e.x, candX);
    const mergeList = precomputed || buildMergeObstacles(e, dir, obstacles);
    let forwardClear = 68;
    let flowBonus = 0;

    for (const item of mergeList) {
      const o = item.obs;
      const oEffW = item.oEffW;
      const oEffL = item.oEffL;
      const relAhead = item.relAhead;
      const sumL = e.halfL + oEffL;

      // 1. Check lateral sweep ahead & directly alongside (never reject for vehicles stopped behind us in our own lane!)
      const oMinX = o.x - (e.halfW + oEffW + latBuf);
      const oMaxX = o.x + (e.halfW + oEffW + latBuf);
      const overlapsSweep = sweepMaxX >= oMinX && sweepMinX <= oMaxX;

      if (overlapsSweep) {
        const gap = relAhead - sumL;
        if (o === ignoreFrontBumperObs || o === ignoreSecondaryObs) {
          // Only swing past the obstacle right ahead if we have minimum forward nose clearance
          const effectiveMinTurn = Math.max(0.85, minTurnRoom * 0.72);
          if (gap < effectiveMinTurn) {
            return { safe: false, forwardClear: 0, score: -999 };
          }
        } else {
          const frontSwingClear = isHeavy ? 2.4 : 1.1;
          if (relAhead > -(sumL + 0.35) && relAhead < sumL + frontSwingClear) {
            return { safe: false, forwardClear: 0, score: -999 };
          }
        }
      }

      // 2. Check target lane candX ahead and behind
      if (Math.abs(o.x - candX) < e.halfW + oEffW + latBuf) {
        const gap = relAhead - sumL;
        if (gap < 0) {
          const behindSafety = isHeavy ? 4.2 : 2.6;
          if (relAhead > -(sumL + behindSafety)) {
            return { safe: false, forwardClear: 0, score: -999 };
          }
          // Reject pulling out in front of an approaching vehicle in target lane!
          const gapBehind = -relAhead - sumL;
          if (o.dir === dir && o.speed > e.currentSpeed - 1.2) {
            const closing = Math.max(1.5, o.speed - e.currentSpeed);
            const reqBehindClear = (isHeavy ? 7.5 : 5.5) + closing * (isHeavy ? 1.35 : 1.15);
            if (gapBehind < reqBehindClear) {
              return { safe: false, forwardClear: 0, score: -999 };
            }
          }
        }

        if (gap >= 0) {
          const isOncoming = o.dir !== 0 && o.dir !== dir && o.speed > 1.5;
          if (isOncoming) {
            // Compute overtaking pass time vs oncoming closing speed
            const ourPassSpeed = Math.max(10.5, Math.max(Math.abs(e.currentSpeed), e.speed * 0.85));
            const passDist = Math.max(12, Math.min(24, frontGapEstimate + 10 + e.halfL));
            const passTime = passDist / ourPassSpeed + (isHeavy ? 1.15 : 0.75);
            const alreadyCommitted = e.aiState === 'OVERTAKE' && Math.abs(candX - e.targetX) < 0.75;
            const commitScale = alreadyCommitted ? 0.78 : 1.0;
            const reqOncomingGap =
              Math.min(
                isHeavy ? 105 : 80,
                Math.max(isHeavy ? 62 : 46, (ourPassSpeed + o.speed) * passTime + 12)
              ) * commitScale;
            if (gap < reqOncomingGap) {
              return { safe: false, forwardClear: 0, score: -999 };
            }
            forwardClear = Math.min(forwardClear, gap * 0.82);
          } else if (o.dir === dir && o.speed > 4.5) {
            const closing = Math.max(0, e.currentSpeed - o.speed);
            const baseMovingGap =
              e.type === 'moto'
                ? 4.0
                : e.type === 'cng'
                  ? 4.8
                  : isSmall
                    ? 5.4
                    : isHeavy
                      ? 10.5
                      : 7.0;
            const reqMovingGap = baseMovingGap + closing * (isHeavy ? 0.5 : 0.35);
            if (gap < reqMovingGap) {
              return { safe: false, forwardClear: 0, score: -999 };
            }
            const effectiveGap = gap + Math.max(0, o.speed - e.currentSpeed) * 0.45;
            forwardClear = Math.min(forwardClear, effectiveGap);
            if (gap < 28 && o.speed > e.currentSpeed + 2) {
              flowBonus = Math.max(flowBonus, Math.min(5.0, (o.speed - e.currentSpeed) * 0.35));
            }
          } else {
            const reqStoppedGap =
              e.type === 'moto'
                ? 4.8
                : e.type === 'cng'
                  ? 5.6
                  : isSmall
                    ? 6.2
                    : isHeavy
                      ? 12.5
                      : 8.8;
            if (gap < reqStoppedGap) {
              return { safe: false, forwardClear: 0, score: -999 };
            }
            forwardClear = Math.min(forwardClear, gap);
          }
        }
      }
    }

    // If crossing centerline to pass, ensure enough clear forward room to complete pass & tuck back in
    if (crossesCenter && forwardClear < Math.max(isHeavy ? 20 : 14, Math.min(34, frontGapEstimate + 10))) {
      return { safe: false, forwardClear: 0, score: -999 };
    }

    const wrongSidePenalty = crossesCenter ? (isHeavy ? 14.0 : 9.5) : 0;
    const currentlyWrongSide = (e.x >= 0) !== (homeLaneX >= 0);
    const returnBonus = currentlyWrongSide && !crossesCenter ? 11.0 : 0;
    const commitBonus = e.aiState === 'OVERTAKE' && Math.abs(candX - e.targetX) < 0.7 ? 3.2 : 0;
    const movePenalty = Math.abs(candX - e.x) * (isHeavy ? 0.52 : 0.34);
    const homeBias = Math.abs(candX - homeLaneX) * 0.18;
    const score =
      Math.min(44, forwardClear) +
      flowBonus +
      returnBonus +
      commitBonus -
      wrongSidePenalty -
      movePenalty -
      homeBias;
    return { safe: true, forwardClear, score };
  }

  const _candidatesScratch: number[] = [];

  function findSafestPassLane(
    e: TrafficEntity,
    dir: number,
    homeLaneX: number,
    obstacles: ObstacleBox[],
    allowCrossCenter: boolean,
    ignoreFrontBumperObs: ObstacleBox | null,
    frontGapEstimate = 16,
    ignoreSecondaryObs: ObstacleBox | null = null
  ): { x: number; gap: number } | null {
    const minCand = -ROAD_HALF_W + e.halfW + 0.16;
    const maxCand = ROAD_HALF_W - e.halfW - 0.16;
    const latBuf = getMergeLatBuf(e);
    const mergeList = buildMergeObstacles(e, dir, obstacles);

    // Combine a fine 0.28m sweep with exact tangent-edge bypass candidates beside nearby vehicles
    const candidates = _candidatesScratch;
    candidates.length = 0;
    for (let cx = minCand; cx <= maxCand + 0.01; cx += 0.28) {
      candidates.push(Math.max(minCand, Math.min(maxCand, cx)));
    }
    candidates.push(
      Math.max(minCand, Math.min(maxCand, homeLaneX)),
      Math.max(minCand, Math.min(maxCand, -homeLaneX)),
      minCand,
      maxCand
    );
    for (let i = 0; i < mergeList.length; i++) {
      const item = mergeList[i];
      if (item.relAhead > -4 && item.relAhead < 55) {
        const edgeOffset = e.halfW + item.oEffW + latBuf + 0.08;
        const leftEdge = item.obs.x - edgeOffset;
        const rightEdge = item.obs.x + edgeOffset;
        if (leftEdge >= minCand && leftEdge <= maxCand) candidates.push(leftEdge);
        if (rightEdge >= minCand && rightEdge <= maxCand) candidates.push(rightEdge);
      }
    }

    candidates.sort((a, b) => a - b);
    let best: { x: number; gap: number; score: number } | null = null;
    let lastChecked = -999;

    for (const cand of candidates) {
      if (cand - lastChecked < 0.1) continue;
      lastChecked = cand;
      if (Math.abs(cand - e.x) < 0.35) continue;
      const res = evaluateSafeMergeCandidate(
        e,
        cand,
        dir,
        homeLaneX,
        obstacles,
        allowCrossCenter,
        ignoreFrontBumperObs,
        mergeList,
        frontGapEstimate,
        ignoreSecondaryObs
      );
      if (res.safe && (!best || res.score > best.score)) {
        best = { x: cand, gap: res.forwardClear, score: res.score };
      }
    }
    return best ? { x: best.x, gap: best.gap } : null;
  }

  function getSpatialAudio(worldX: number, worldZ: number): {
    distanceM: number;
    pan: number;
    fwdRatio: number;
  } {
    const dx = worldX - state.playerX;
    const dz = worldZ;
    const distanceM = Math.hypot(dx, dz);
    const lookBackYaw = state.camMode === 2 ? 0 : state.smoothLookBackYaw;
    const viewYaw = state.camHeading + state.smoothOrbitYaw + lookBackYaw;
    const cosY = Math.cos(viewYaw);
    const sinY = Math.sin(viewYaw);
    const rightDist = dx * cosY - dz * sinY;
    const fwdDist = -dx * sinY - dz * cosY;
    const pan = Math.max(-0.88, Math.min(0.88, rightDist / Math.max(7.5, distanceM * 0.65)));
    const fwdRatio = distanceM > 0.2 ? fwdDist / distanceM : 1;
    return { distanceM, pan, fwdRatio };
  }

  function updateTrafficAI(
    e: TrafficEntity,
    dt: number,
    scrollZ: number,
    obstacles: ObstacleBox[],
    nowSec: number
  ): void {
    const dir = e.isWrongLane ? 1 : -1; // +1 moves +Z, -1 moves -Z
    const laneSign = e.isWrongLane ? 1 : -1;
    const homeLaneX =
      e.type === 'moto'
        ? laneSign * (e.speed > 16.5 ? 1.55 : 3.75)
        : e.type === 'cng'
          ? laneSign * 3.35
          : e.type === 'car'
            ? laneSign * 2.55
            : laneSign * 2.75;

    if (e.pickupCooldown > 0) e.pickupCooldown -= dt;
    if (e.escapeTimer > 0) e.escapeTimer -= dt;
    if (e.hornCooldown > 0) e.hornCooldown -= dt;
    if (e.yieldTimer > 0) e.yieldTimer -= dt;
    if (e.panicTimer > 0) e.panicTimer -= dt;
    if (e.accordionDelay > 0) e.accordionDelay -= dt;
    if (e.reactionTimer > 0) e.reactionTimer -= dt;
    if (e.sidewalkRideTimer > 0) e.sidewalkRideTimer -= dt;
    e.weavePhase += dt * (e.type === 'moto' ? 2.1 : 1.15);
    e.signalSide = 0;

    // Broken-down roadside vehicle event: stay parked with hazard lights blinking & hood smoke
    if (e.isBrokenDown) {
      e.aiState = 'JAM_CREEP';
      e.currentSpeed = 0;
      e.hazardTimer = 1;
      e.z += scrollZ;
      e.smokeTimer -= dt;
      if (e.smokeTimer <= 0) {
        e.smokeTimer = 0.28 + Math.random() * 0.25;
        spawnExhaustOrDust(e.x, e.y + 0.95, e.z - dir * e.halfL * 0.55, 0x94a3b8, 0.22);
      }
      e.mesh.position.set(e.x, getSurfaceY(e.x), e.z);
      updateTrafficLightEffects(e, dt, nowSec);
      return;
    }

    // Gentle, realistic cruising speed modulation
    e.speedPhase += dt * (e.mass < 1.5 ? 0.55 : 0.38);
    e.speedChangeTimer -= dt;
    if (e.speedChangeTimer <= 0) {
      e.speedChangeTimer = 2.5 + Math.random() * 3.5;
      const mult = e.mass > 3.5 ? 0.8 + Math.random() * 0.28 : 0.78 + Math.random() * 0.36;
      e.cruiseSpeed = e.speed * mult;
    }

    // 1. Personality: Local Bus ("রাস্তার রাজা") & JUST Campus Bus Gate Stop/Turn
    let busStoppingForPassenger = false;
    let busTurningIntoCampus = false;

    if (e.type === 'local_bus') {
      if (e.stopTimer > 0) {
        e.stopTimer -= dt;
        e.currentSpeed = Math.max(0, e.currentSpeed - 22 * dt);
        e.signalSide = -1;
        busStoppingForPassenger = true;
        if (e.stopTimer <= 0) {
          e.pickupCooldown = 9.0;
        }
      } else if (e.pickupCooldown <= 0) {
        const busSide: -1 | 1 = laneSign;
        const busPickupSideX = busSide * (ROAD_HALF_W - e.halfW - 0.35);
        let bestWp: WaitingPassenger | null = null;
        let bestAhead = 28;

        for (const wp of waitingPassengers) {
          if (wp.state !== 'waiting' || wp.side !== busSide) continue;
          const relAhead = (wp.z - e.z) * dir;
          const alreadyCurbSide = Math.abs(e.x - busPickupSideX) < 0.9;
          const minApproach = alreadyCurbSide ? -1.0 : 8.5;
          if (relAhead <= minApproach || relAhead >= bestAhead) continue;

          const otherBusAtStop = trafficEntities.some(
            (other) => other !== e && other.halfW > 1.2 && Math.abs(other.z - wp.z) < 20
          );
          if (otherBusAtStop) continue;

          bestAhead = relAhead;
          bestWp = wp;
        }

        if (bestWp) {
          const canPullIn =
            Math.abs(busPickupSideX - e.x) < 0.7 ||
            evaluateSafeMergeCandidate(e, busPickupSideX, dir, homeLaneX, obstacles, false, null).safe;
          if (canPullIn) {
            e.targetX = busPickupSideX;
            e.signalSide = -1;
            busStoppingForPassenger = true;
            if (Math.abs(bestAhead) < 4.8 && Math.abs(e.x - busPickupSideX) < 1.35) {
              e.stopTimer = 2.1;
              e.currentSpeed = Math.max(0, e.currentSpeed - 24 * dt);
              bestWp.state = 'boarding';
              bestWp.targetBus = e;
            }
          }
        }
      }
    } else if (e.type === 'bus' && justCampusGroup && !e.campusStopDone) {
      const gateZ = justCampusGroup.position.z - 4.5;
      const relGateAhead = (gateZ - e.z) * dir;
      if (relGateAhead > -4 && relGateAhead < 32) {
        if (e.isCampusTurnBus && relGateAhead < 7.5) {
          e.signalSide = e.isWrongLane ? -1 : 1;
          busTurningIntoCampus = true;
          e.targetX = ROAD_HALF_W + 12.5;
          busStoppingForPassenger = true;
          if (e.x > ROAD_HALF_W + 8.5) {
            e.stopTimer = 6.0;
            e.campusStopDone = true;
          }
        } else {
          e.signalSide = -1;
          e.targetX = laneSign * (ROAD_HALF_W - e.halfW - 0.2);
          busStoppingForPassenger = true;
          if (Math.abs(relGateAhead) < 3.2 && e.stopTimer <= 0) {
            e.stopTimer = 2.4;
            e.campusStopDone = true;
          }
        }
      }
    }

    if (e.type === 'bus' && e.stopTimer > 0) {
      e.stopTimer -= dt;
      e.currentSpeed = Math.max(0, e.currentSpeed - 18 * dt);
      busStoppingForPassenger = true;
    }

    // 2. Long-Range Forward Sensing (Spots obstacles 66-105m away so drivers react early!)
    const lookDist = Math.max(66, Math.abs(e.currentSpeed) * 3.2 + 24);
    const sense = senseForwardPath(e, dir, obstacles, lookDist);
    const minSafeGap = sense.minGap;
    const blocking = sense.blocking;
    const stopStandOff = getStopStandOff(e);
    const minTurnRoom = getMinTurnClearance(e);

    // Human Reaction Time Delay (only when gap still allows comfortable stopping & merging)
    if (blocking && blocking.ref !== e.lastBlockingRef && minSafeGap < 46 && minSafeGap > stopStandOff + 7.5) {
      e.reactionTimer = Math.min(0.4, e.reactionDelay);
      e.lastBlockingRef = blocking.ref;
    } else if (!blocking || minSafeGap > 52) {
      e.lastBlockingRef = null;
    }

    // Rubbernecking Effect: slow down curiously when passing a wrecked/broken-down vehicle nearby
    let rubberneckFactor = 1.0;
    for (const other of trafficEntities) {
      if (other === e || (!other.damaged && !other.isBrokenDown)) continue;
      if (Math.abs(other.z - e.z) < 15 && Math.abs(other.x - e.x) < 7.5) {
        rubberneckFactor = 0.58;
        break;
      }
    }

    const paceMod = 1 + Math.sin(e.speedPhase) * 0.065;
    const weatherFactor = 1 - state.rainIntensity * 0.18;
    const baseCruise = e.cruiseSpeed * paceMod * weatherFactor * rubberneckFactor;
    let desiredSpeed = busStoppingForPassenger
      ? busTurningIntoCampus
        ? 8.5
        : Math.min(baseCruise * 0.45, 8.5)
      : baseCruise;
    if (e.stopTimer > 0) desiredSpeed = 0;

    // 3. Player Interactions: Wrong-Way Dipper/Horn, Panic Swerve & VIP Escort Aura
    const relPlayerAhead = (0 - e.z) * dir;
    const pFwdZ = -Math.cos(state.playerHeading);
    const playerHeadingOpposite = pFwdZ * dir < -0.35;
    const playerInLane = Math.abs(state.playerX - e.x) < e.halfW + 1.85;
    const playerApproachingHeadOn =
      relPlayerAhead > 0 &&
      relPlayerAhead < 48 &&
      playerInLane &&
      (playerHeadingOpposite || isDrivingWrongWay());

    if (playerApproachingHeadOn && e.stopTimer <= 0) {
      e.dipperTimer = 0.35;
      const spHead = getSpatialAudio(e.x, e.z);
      if (e.hornCooldown <= 0 && relPlayerAhead > 10 && spHead.distanceM < 54) {
        e.hornCooldown = 3.2 + Math.random() * 2.0;
        AudioFX.playTrafficHorn(
          e.isVip ? 'vip' : e.type === 'bus' || e.type === 'local_bus' ? 'bus' : e.type,
          spHead.distanceM,
          spHead.pan,
          spHead.fwdRatio
        );
      }
      const closingSpd = Math.abs(e.currentSpeed) + Math.abs(state.speed);
      if (relPlayerAhead < 17 && closingSpd > 11.5 && e.mass < 3.5 && e.panicTimer <= 0) {
        e.panicTimer = 0.9;
        e.hazardTimer = 1.2;
        const escapeSign = state.playerX >= e.x ? -1 : 1;
        e.targetX = Math.max(
          -ROAD_HALF_W + e.halfW + 0.12,
          Math.min(ROAD_HALF_W - e.halfW - 0.12, e.x + escapeSign * 2.5)
        );
        if (spHead.distanceM < 28) {
          AudioFX.playSkid(0.62, false, spHead);
        }
      } else if (e.type === 'car' && !e.isVip && relPlayerAhead < 30 && e.yieldTimer <= 0) {
        e.yieldTimer = 1.4;
        const yieldSign = state.playerX >= e.x ? -1 : 1;
        e.targetX = Math.max(
          -ROAD_HALF_W + e.halfW + 0.2,
          Math.min(ROAD_HALF_W - e.halfW - 0.2, e.x + yieldSign * 1.9)
        );
      }
    }

    // VIP Escort Aura: flashers, horn, and clearing small cars ahead
    if (e.isVip && minSafeGap < 34 && e.stopTimer <= 0) {
      e.dipperTimer = 0.3;
      if (e.hornCooldown <= 0) {
        e.hornCooldown = 3.8 + Math.random() * 2.2;
        const spVip = getSpatialAudio(e.x, e.z);
        if (spVip.distanceM < 54) {
          AudioFX.playTrafficHorn('vip', spVip.distanceM, spVip.pan, spVip.fwdRatio);
        }
        for (const other of trafficEntities) {
          if (other === e || other.damaged || other.lethal || other.isVip) continue;
          const relOther = (other.z - e.z) * dir;
          if (relOther > 2 && relOther < 32 && Math.abs(other.x - e.x) < 2.6) {
            const otherSideSign = other.isWrongLane ? 1 : -1;
            other.yieldTimer = 1.6;
            other.targetX = otherSideSign * (ROAD_HALF_W - other.halfW - 0.25);
          }
        }
      }
    }

    // Truck distant air-horn warning
    if (
      e.type === 'truck' &&
      blocking &&
      minSafeGap < 34 &&
      e.hornCooldown <= 0 &&
      e.stopTimer <= 0 &&
      Math.abs(e.z) < 54
    ) {
      e.hornCooldown = 5.5 + Math.random() * 3.0;
      e.dipperTimer = 0.35;
      const spTruck = getSpatialAudio(e.x, e.z);
      AudioFX.playTrafficHorn('truck', spTruck.distanceM, spTruck.pan, spTruck.fwdRatio);
    }

    // Local bus bullying small vehicles ahead with horn
    if (
      e.type === 'local_bus' &&
      blocking &&
      blocking.halfW < 0.95 &&
      minSafeGap < 18 &&
      e.hornCooldown <= 0 &&
      e.stopTimer <= 0 &&
      Math.abs(e.z) < 50
    ) {
      e.hornCooldown = 4.2 + Math.random() * 2.4;
      e.dipperTimer = 0.25;
      const spBus = getSpatialAudio(e.x, e.z);
      AudioFX.playTrafficHorn('bus', spBus.distanceM, spBus.pan, spBus.fwdRatio);
    }

    // 4. Accordion Wave Startup & Jam Frustration System
    if (e.stopTimer <= 0 && Math.abs(e.currentSpeed) < 0.85 && minSafeGap < stopStandOff + 2.4) {
      e.wasStoppedBehind = true;
    } else if (e.wasStoppedBehind && minSafeGap >= stopStandOff + 2.8) {
      e.wasStoppedBehind = false;
      e.accordionDelay = 0.34 + Math.random() * 0.16;
    }

    if (
      e.stopTimer <= 0 &&
      Math.abs(e.currentSpeed) < 1.5 &&
      (minSafeGap < stopStandOff + 3.0 || sense.bumperGap < stopStandOff + 3.0) &&
      e.reverseTimer <= 0
    ) {
      e.frustration += dt;
      if (e.frustration > 6.8 && e.hornCooldown <= 0 && Math.abs(e.z) < 48) {
        e.hornCooldown = 5.4 + Math.random() * 4.0;
        e.dipperTimer = 0.42;
        if (Math.random() < 0.4) {
          const spJam = getSpatialAudio(e.x, e.z);
          AudioFX.playTrafficHorn(
            e.isVip ? 'vip' : e.type === 'local_bus' ? 'bus' : e.type,
            spJam.distanceM,
            spJam.pan,
            spJam.fwdRatio
          );
        }
      }
    } else if (e.currentSpeed > 4.0) {
      e.frustration = Math.max(0, e.frustration - dt * 1.8);
    }

    // 5. Motorcycle Sidewalk Bypass in Heavy Jams & CNG Erratic Weaving
    if (
      e.type === 'moto' &&
      e.frustration > 2.6 &&
      minSafeGap < 5.0 &&
      e.sidewalkRideTimer <= 0 &&
      Math.abs(e.x) > 1.4 &&
      Math.random() < 0.025
    ) {
      e.sidewalkRideTimer = 2.6 + Math.random() * 1.2;
      e.targetX = (e.x >= 0 ? 1 : -1) * (ROAD_HALF_W + 1.05);
    }

    if (e.type === 'cng' && !blocking && e.stopTimer <= 0 && e.yieldTimer <= 0) {
      e.uturnCooldown -= dt;
      if (e.uturnCooldown <= 0) {
        e.uturnCooldown = 4.5 + Math.random() * 5.0;
        const nextSubX = laneSign * (1.45 + Math.random() * 2.55);
        const check = evaluateSafeMergeCandidate(e, nextSubX, dir, homeLaneX, obstacles, false, null);
        if (check.safe) {
          e.targetX = nextSubX;
        }
      }
    }

    // 6. Realistic Driving Management: Early Overtaking, Waiting With Turn Room & Rear-Checked Reversing
    const isHeavyVehicle = e.mass > 3.5;
    const hardMinNose = isHeavyVehicle ? 1.55 : 0.95;
    const tooCloseToTurn = minSafeGap < minTurnRoom || sense.bumperGap < minTurnRoom;
    const stoppedWaitingBehind = minSafeGap < stopStandOff + 1.8 || sense.bumperGap < stopStandOff + 1.8;
    if (
      e.stopTimer <= 0 &&
      Math.abs(e.currentSpeed) < 0.85 &&
      stoppedWaitingBehind &&
      e.reverseTimer <= 0
    ) {
      e.stuckTimer += dt;
    } else if (!stoppedWaitingBehind || e.currentSpeed > 2.4) {
      e.stuckTimer = !stoppedWaitingBehind ? 0 : Math.max(0, e.stuckTimer - dt * 3.0);
    }

    if (e.stopTimer > 0 || busStoppingForPassenger) {
      e.aiState = 'STOP_FOR_PASSENGER';
    } else if (e.panicTimer > 0) {
      e.aiState = 'PANIC_SWERVE';
      desiredSpeed = Math.min(desiredSpeed, 4.5);
    } else if (e.yieldTimer > 0) {
      e.aiState = 'YIELD_TO_PLAYER';
    } else if (e.reverseTimer > 0) {
      // Continuously check rear traffic & obstacles while reversing!
      e.aiState = 'JAM_CREEP';
      e.reverseTimer -= dt;
      e.hazardTimer = 0.4;
      const revCheck = evaluateSafeReverse(e, dir, obstacles);
      const enoughTurnRoomNow = minSafeGap >= stopStandOff - 0.4 && sense.bumperGap >= stopStandOff - 0.5;
      if (revCheck.rearGap < 0.85 || !revCheck.safe || enoughTurnRoomNow || e.reverseTimer <= 0) {
        e.reverseTimer = 0;
        e.escapeTimer = 1.6;
        desiredSpeed = 0;
      } else {
        desiredSpeed = -3.4;
      }
    } else if (e.currentSpeed < -0.08) {
      // Come to a complete stop after reversing before shifting into Drive
      e.aiState = 'JAM_CREEP';
      desiredSpeed = 0;
    } else if (tooCloseToTurn && e.stuckTimer > 0.55) {
      // Too close to turn easily: check rear clearance to reverse; if pinned behind too, steer forward if a clear lane fits!
      const headOnThreat = Boolean(blocking && blocking.dir !== 0 && blocking.dir !== dir);
      const allowCross = !isHeavyVehicle || !blocking || blocking.dir === 0 || blocking.speed < 5.0 || headOnThreat;
      const prospectiveLane = findSafestPassLane(
        e,
        dir,
        homeLaneX,
        obstacles,
        allowCross,
        sense.bumperObs,
        stopStandOff,
        blocking
      );
      const revCheck = evaluateSafeReverse(e, dir, obstacles);

      if (revCheck.safe && e.escapeTimer <= 0 && (prospectiveLane || headOnThreat || sense.bumperGap < minTurnRoom)) {
        const escDir = prospectiveLane
          ? prospectiveLane.x >= e.x
            ? 1
            : -1
          : e.x >= 0
            ? -1
            : 1;
        e.aiState = 'JAM_CREEP';
        e.reverseTimer = isHeavyVehicle ? 1.35 : 1.05;
        e.reverseSteer = isHeavyVehicle ? 0 : -escDir * dir * 0.72;
        e.stuckTimer = 0.15;
        e.hazardTimer = 1.2;
        if (prospectiveLane) {
          e.targetX = prospectiveLane.x;
        }
        desiredSpeed = -3.4;
      } else if (prospectiveLane && minSafeGap >= hardMinNose && sense.bumperGap >= hardMinNose) {
        // Rear is blocked, but front still has enough nose swing clearance to pull cleanly into verified open lane!
        e.targetX = prospectiveLane.x;
        e.signalSide = prospectiveLane.x < e.x ? -1 : 1;
        e.aiState = 'OVERTAKE';
        desiredSpeed = Math.min(desiredSpeed, isHeavyVehicle ? 7.5 : 9.5);
      } else {
        e.aiState = 'JAM_CREEP';
        if (!busStoppingForPassenger && !busTurningIntoCampus) {
          e.targetX = e.x;
        }
        desiredSpeed = 0;
      }
    } else if (blocking) {
      const headOnThreat = blocking.dir !== 0 && blocking.dir !== dir;
      const obsStoppedOrVerySlow =
        blocking.dir === 0 ||
        blocking.speed < Math.min(isHeavyVehicle ? 11.5 : 18.0, baseCruise * (isHeavyVehicle ? 0.72 : 0.84));

      // Heavy buses/trucks cross centerline for stopped/crawling obstacles or head-on threats when oncoming sight is clear
      const heavyCanCross = !isHeavyVehicle || blocking.dir === 0 || blocking.speed < 5.0 || headOnThreat;
      const committedToPass = e.aiState === 'OVERTAKE' && Math.abs(e.targetX - e.x) > 0.55;
      const hasSwingRoom =
        (sense.bumperGap >= minTurnRoom && minSafeGap >= minTurnRoom) ||
        (committedToPass && minSafeGap >= hardMinNose && sense.bumperGap >= hardMinNose);
      const overtakeHorizon = isHeavyVehicle
        ? Math.max(46, Math.abs(e.currentSpeed) * 2.4)
        : Math.max(44, Math.min(68, Math.abs(e.currentSpeed) * 2.2 + 18));

      // Proactive early lane-change evaluation (restricted within 115m so far-away vehicles avoid full candidate sweeps)
      const wantsOvertake =
        Math.abs(e.z) < 115 &&
        (obsStoppedOrVerySlow || headOnThreat) &&
        hasSwingRoom &&
        minSafeGap < overtakeHorizon &&
        e.escapeTimer <= 0 &&
        e.sidewalkRideTimer <= 0;

      // Verify if we're currently mid-lane-change and whether the target lane is still open!
      const currentlyChangingLanes = Math.abs(e.targetX - e.x) > 0.65;
      if (currentlyChangingLanes) {
        const stillSafe = evaluateSafeMergeCandidate(
          e,
          e.targetX,
          dir,
          homeLaneX,
          obstacles,
          heavyCanCross && (headOnThreat || blocking.dir === 0 || blocking.speed < 6.5),
          sense.bumperObs,
          undefined,
          minSafeGap,
          blocking
        );
        if (!stillSafe.safe) {
          // Abort unsafe merge before blocking the other lane — hold current lane & wait!
          e.targetX = Math.abs(e.x - homeLaneX) < 1.3 ? homeLaneX : e.x;
        }
      }

      if (wantsOvertake) {
        const allowCross =
          (headOnThreat || blocking.dir === 0 || blocking.speed < 6.5) && heavyCanCross;
        const safePass = findSafestPassLane(
          e,
          dir,
          homeLaneX,
          obstacles,
          allowCross,
          sense.bumperObs,
          minSafeGap,
          blocking
        );
        const reqGain = isHeavyVehicle ? 5.2 : e.halfW < 0.9 ? 2.4 : 3.4;
        const minPassForward = isHeavyVehicle ? 14 : 10;

        if (
          safePass &&
          safePass.gap > minSafeGap + reqGain &&
          safePass.gap >= minPassForward
        ) {
          // Adjacent lane is verified clear both ahead & behind — smoothly change lane!
          e.targetX = safePass.x;
          e.signalSide = safePass.x < e.x ? -1 : 1;
          e.aiState = 'OVERTAKE';
        } else if (committedToPass) {
          // Keep current target lane if still verified safe above
          e.signalSide = e.targetX < e.x ? -1 : 1;
          e.aiState = 'OVERTAKE';
        } else {
          // Adjacent lane is busy/unsafe: WAIT cleanly inside our own lane!
          if (!busStoppingForPassenger && !busTurningIntoCampus) {
            e.targetX = Math.abs(e.x - homeLaneX) < 1.25 && !isHeavyVehicle ? homeLaneX : e.x;
          }
          e.aiState = Math.abs(e.currentSpeed) < 2.5 ? 'JAM_CREEP' : 'CRUISE';
        }
      } else {
        if (
          isHeavyVehicle &&
          !busStoppingForPassenger &&
          !busTurningIntoCampus &&
          !hasSwingRoom
        ) {
          e.targetX = e.x;
        }
        e.aiState = Math.abs(e.currentSpeed) < 2.5 ? 'JAM_CREEP' : 'CRUISE';
      }

      // Smooth comfortable deceleration so vehicle stops WITH turning room (stopStandOff), never inches from bumper!
      const activelySteeringOut =
        (e.aiState === 'OVERTAKE' || Math.abs(e.targetX - e.x) > 0.65) && hasSwingRoom;
      const targetGapFloor = activelySteeringOut ? Math.max(0.95, minTurnRoom * 0.52) : stopStandOff;
      const followDist =
        targetGapFloor +
        Math.max(0, e.currentSpeed) * (isHeavyVehicle ? 0.56 : 0.44);

      if (e.reactionTimer > 0 && minSafeGap > stopStandOff + 6.0) {
        desiredSpeed = Math.min(desiredSpeed, Math.max(e.currentSpeed, baseCruise * 0.85));
      } else if (minSafeGap <= targetGapFloor) {
        if (e.currentSpeed > 12.5 && minSafeGap < targetGapFloor - 0.8) {
          const spSkid = getSpatialAudio(e.x, e.z);
          if (spSkid.distanceM < 28) {
            AudioFX.playSkid(0.55, false, spSkid);
          }
        }
        desiredSpeed = 0;
      } else if (minSafeGap < followDist + 8.5) {
        const isSameDir = blocking.dir === dir && !headOnThreat;
        const targetLeadSpeed = isSameDir ? Math.max(0, blocking.speed * 0.94) : 0;
        const span = Math.max(2.0, followDist + 8.5 - targetGapFloor);
        const ratio = Math.max(0, Math.min(1, (minSafeGap - targetGapFloor) / span));
        // Smooth concave braking curve for comfortable standoff arrival
        const smoothRatio = Math.sqrt(ratio);
        desiredSpeed = Math.min(desiredSpeed, targetLeadSpeed + (baseCruise - targetLeadSpeed) * smoothRatio);
      }
    } else {
      e.aiState = 'CRUISE';
      if (!busStoppingForPassenger && e.escapeTimer <= 0 && e.sidewalkRideTimer <= 0) {
        if (Math.abs(e.targetX - homeLaneX) > 0.35) {
          const backCheck = evaluateSafeMergeCandidate(
            e,
            homeLaneX,
            dir,
            homeLaneX,
            obstacles,
            true,
            null
          );
          if (backCheck.safe && backCheck.forwardClear >= 16) {
            e.targetX = homeLaneX;
          }
        }
      }
    }

    // Accordion Wave Delay: briefly hold before rolling out after jam clears
    if (e.accordionDelay > 0 && e.reverseTimer <= 0) {
      desiredSpeed = Math.min(desiredSpeed, 0.4);
    }

    // Sidewalk bypass speed cap for agile motorcycles
    if (e.sidewalkRideTimer > 0) {
      desiredSpeed = Math.min(desiredSpeed, 12.5);
    }

    // Keep vehicles cleanly on the asphalt road (unless bike sidewalk bypass or campus turning bus)
    const allowFootpath = e.sidewalkRideTimer > 0;
    const minLaneX = allowFootpath ? -(ROAD_HALF_W + 1.35) : -ROAD_HALF_W + e.halfW + 0.16;
    const maxLaneX = busTurningIntoCampus
      ? ROAD_HALF_W + 16.0
      : allowFootpath
        ? ROAD_HALF_W + 1.35
        : ROAD_HALF_W - e.halfW - 0.16;
    e.targetX = Math.max(minLaneX, Math.min(maxLaneX, e.targetX));

    // Natural Human Lane Weaving during CRUISE
    let wovenTargetX = e.targetX;
    if (e.aiState === 'CRUISE' && !busStoppingForPassenger) {
      wovenTargetX += Math.sin(e.weavePhase) * e.weaveAmp;
      wovenTargetX = Math.max(minLaneX, Math.min(maxLaneX, wovenTargetX));
    }

    // Side-by-side blind-spot safety guard
    let safeTargetX = wovenTargetX;
    for (const o of obstacles) {
      if (o.ref === e) continue;
      if (Math.abs(o.z - e.z) < e.halfL + o.halfL + 1.2) {
        const minClear = e.halfW + o.halfW + (e.type === 'moto' ? 0.18 : 0.3);
        const movingCloser =
          Math.abs(safeTargetX - o.x) < Math.abs(e.x - o.x) && Math.abs(o.x - safeTargetX) < minClear;
        if (movingCloser) {
          safeTargetX = e.x;
          break;
        }
      }
    }

    // 7. Smooth acceleration, personality braking & deceleration
    const prevSpeed = e.currentSpeed;
    const accelRate =
      e.reverseTimer > 0
        ? 10
        : e.currentSpeed < 0
          ? 14
          : e.type === 'truck'
            ? 4.4
            : e.mass > 3.5
              ? 5.4
              : e.mass < 1.0
                ? 11.0
                : 8.2;
    if (e.currentSpeed < desiredSpeed) {
      e.currentSpeed = Math.min(desiredSpeed, e.currentSpeed + accelRate * dt);
    } else if (e.currentSpeed > desiredSpeed) {
      const urgentBrake = minSafeGap < stopStandOff + 2.5 || e.aiState === 'PANIC_SWERVE';
      const brakeRate =
        e.reverseTimer > 0
          ? 16
          : e.type === 'truck'
            ? urgentBrake
              ? 17
              : 9.5
            : urgentBrake
              ? e.mass > 3.5
                ? 24
                : 32
              : e.mass > 3.5
                ? 12.5
                : 17.5;
      e.currentSpeed = Math.max(desiredSpeed, e.currentSpeed - brakeRate * dt);
    }
    const longAccel = (e.currentSpeed - prevSpeed) / Math.max(0.005, dt);

    // 8. Smooth Ackermann Heading-Projected Turning
    const isHeavySteer = e.mass > 3.5 && !busTurningIntoCampus;
    const dxToTarget = safeTargetX - e.x;
    const laneChanging = Math.abs(dxToTarget) > 0.65;
    const closeHeavyTurn = isHeavySteer && laneChanging && Math.abs(e.currentSpeed) < 9.5;
    const lookAheadZ = isHeavySteer
      ? laneChanging
        ? closeHeavyTurn
          ? Math.max(7.2, 6.2 + Math.abs(e.currentSpeed) * 0.48)
          : Math.max(12.0, 10.5 + Math.abs(e.currentSpeed) * 0.42)
        : Math.max(11.0, 8.5 + Math.abs(e.currentSpeed) * 0.35)
      : laneChanging
        ? e.escapeTimer > 0
          ? Math.max(3.4, 2.8 + Math.abs(e.currentSpeed) * 0.25)
          : Math.max(5.0, Math.min(10.5, 4.2 + Math.abs(e.currentSpeed) * 0.35))
        : Math.max(7.0, 5.2 + Math.abs(e.currentSpeed) * 0.32);
    const dzToTarget = dir * lookAheadZ;
    let desiredHeading = Math.atan2(-dxToTarget, -dzToTarget);

    if (isHeavySteer) {
      // Heavy buses/trucks keep gentle angles at highway speed, but can turn up to ±0.44 rad at low speed to swing out smoothly
      const baseLaneHeading = dir === 1 ? Math.PI : 0;
      let laneDev = desiredHeading - baseLaneHeading;
      while (laneDev > Math.PI) laneDev -= Math.PI * 2;
      while (laneDev < -Math.PI) laneDev += Math.PI * 2;
      const maxBusAngle = laneChanging
        ? Math.abs(e.currentSpeed) < 7.5
          ? 0.44
          : 0.28
        : 0.14;
      laneDev = Math.max(-maxBusAngle, Math.min(maxBusAngle, laneDev));
      desiredHeading = baseLaneHeading + laneDev;
    }

    let headingErr = desiredHeading - e.heading;
    while (headingErr > Math.PI) headingErr -= Math.PI * 2;
    while (headingErr < -Math.PI) headingErr += Math.PI * 2;

    let targetSteer: number;
    if (e.reverseTimer > 0) {
      // If reverseSteer is near zero (heavy bus backing straight), hold straight lane alignment; otherwise angle tail smoothly
      const baseLaneHeading = dir === 1 ? Math.PI : 0;
      const revAngleOffset =
        Math.abs(e.reverseSteer) < 0.05 ? 0 : Math.sign(e.reverseSteer) * 0.34;
      const revTargetHeading = baseLaneHeading - revAngleOffset;
      let revErr = revTargetHeading - e.heading;
      while (revErr > Math.PI) revErr -= Math.PI * 2;
      while (revErr < -Math.PI) revErr += Math.PI * 2;
      targetSteer = Math.max(-0.9, Math.min(0.9, -revErr * 2.6));
    } else if (e.currentSpeed < -0.05) {
      // Hold wheels straight while braking from reverse so backward momentum never turns nose back into obstacle
      targetSteer = 0;
    } else {
      targetSteer = Math.max(-1, Math.min(1, headingErr * 2.4));
    }
    const steerRate = e.mass > 3.5 ? 4.8 : e.type === 'moto' ? 7.2 : 6.8;
    e.steerAngle += (targetSteer - e.steerAngle) * Math.min(1, steerRate * dt);

    const speedMag = Math.abs(e.currentSpeed);
    const speedRatio = Math.min(1, speedMag / 5.5);
    const lowSpeedFactor =
      speedMag > 0.06
        ? (laneChanging ? 0.56 : 0.34) + (laneChanging ? 0.44 : 0.66) * speedRatio
        : 0;
    const maxYawRate = e.type === 'moto' ? 2.25 : e.mass > 3.5 ? 1.28 : 1.65;
    const moveSign = e.currentSpeed >= -0.05 ? 1 : -1;
    const yawRate = e.steerAngle * maxYawRate * moveSign * lowSpeedFactor;

    e.heading += yawRate * dt;
    while (e.heading > Math.PI) e.heading -= Math.PI * 2;
    while (e.heading < -Math.PI) e.heading += Math.PI * 2;

    // Move strictly along vehicle heading vector (-sin(h), -cos(h))
    const fwdX = -Math.sin(e.heading);
    const fwdZ = -Math.cos(e.heading);
    e.x += fwdX * e.currentSpeed * dt;
    e.z += scrollZ + fwdZ * e.currentSpeed * dt;

    // Keep firmly inside allowed lateral bounds
    const hardMinX = allowFootpath ? -(ROAD_HALF_W + 1.5) : -ROAD_HALF_W + e.halfW + 0.08;
    const hardMaxX = busTurningIntoCampus
      ? ROAD_HALF_W + 18.0
      : allowFootpath
        ? ROAD_HALF_W + 1.5
        : ROAD_HALF_W - e.halfW - 0.08;
    if (e.x < hardMinX) {
      e.x = hardMinX;
    } else if (e.x > hardMaxX) {
      e.x = hardMaxX;
    }

    // 9. Realistic pitch (accel/brake dive) & body roll (cornering lean)
    const latAccel = yawRate * e.currentSpeed;
    const pitchScale = e.type === 'moto' ? 0.0038 : e.mass > 3.5 ? 0.0022 : 0.0014;
    const rollSign = e.type === 'moto' ? 1 : -1;
    const rollScale = e.type === 'moto' ? 0.022 : e.mass > 3.5 ? 0.0055 : 0.0042;
    const maxRoll = e.type === 'moto' ? 0.42 : e.mass > 3.5 ? 0.075 : 0.055;
    const maxPitch = e.type === 'moto' ? 0.08 : 0.045;
    const targetPitch = Math.max(-maxPitch, Math.min(maxPitch, longAccel * pitchScale));
    const targetRoll = Math.max(-maxRoll, Math.min(maxRoll, rollSign * latAccel * rollScale));

    e.pitch += (targetPitch - e.pitch) * Math.min(1, 8.5 * dt);
    e.roll += (targetRoll - e.roll) * Math.min(1, 8.5 * dt);

    const groundY = getSurfaceY(e.x);
    const rollLift = e.type === 'moto' ? 0 : Math.abs(Math.sin(e.roll)) * (e.halfW * 0.25);
    e.y = groundY + rollLift;

    e.mesh.position.set(e.x, e.y, e.z);
    e.mesh.rotation.order = 'YXZ';
    e.mesh.rotation.set(e.pitch, e.heading, e.roll);

    if (e.type === 'moto' && e.mesh.userData?.motoSteerAssembly instanceof THREE.Object3D) {
      e.mesh.userData.motoSteerAssembly.rotation.y = e.steerAngle * 0.34;
    }

    // 10. Front wheel steering, ground-speed wheel rotation (with bent/wobble support), dangling parts & lights
    if (Array.isArray(e.mesh.userData?.wheels)) {
      const wheelList = e.mesh.userData.wheels as THREE.Group[];
      const frontCount = wheelList.length <= 3 ? 1 : 2;
      const wSpin = (e.currentSpeed * dt) / (e.wheelRadius || 0.42);
      const steerRad = e.steerAngle * 0.34;
      for (let wi = 0; wi < wheelList.length; wi++) {
        applyWheelDamageRotation(wheelList[wi], wi, frontCount, wSpin, steerRad);
      }
    }

    animateVehicleDamagedParts(e.mesh, e.currentSpeed, nowSec);
    updateTrafficLightEffects(e, dt, nowSec);
    if (e.mesh.userData?.doors) {
      const hasBoardingPax = waitingPassengers.some(
        (wp) => wp.state === 'boarding' && wp.targetBus === e
      );
      const wantDoorOpen = e.stopTimer > 0 || hasBoardingPax ? 1 : 0;
      updateVehicleDoors(e.mesh, wantDoorOpen, dt);
    }
  }

  const _locA = { x: 0, z: 0 };
  const _locB = { x: 0, z: 0 };
  const _inA = { x: 0, z: 0 };
  const _inB = { x: 0, z: 0 };

  function resolveSolidVehicleCollisions(
    playerVehicle: DrivableVehicle | null,
    scrollZ: number
  ): void {
    // 1. Traffic vs Traffic solid separation (Compound SAT OBB — matches exact visible silhouette!)
    for (let i = 0; i < trafficEntities.length; i++) {
      const a = trafficEntities[i];

      for (let j = i + 1; j < trafficEntities.length; j++) {
        const b = trafficEntities[j];
        if (Math.abs(a.y - b.y) > 2.2) continue;

        if (
          collideCompoundOBB(
            a.x,
            a.z,
            a.heading,
            a.halfW,
            a.halfL,
            a.hulls,
            b.x,
            b.z,
            b.heading,
            b.halfW,
            b.halfL,
            b.hulls,
            _satHit
          )
        ) {
          const nx = _satHit.nx;
          const nz = _satHit.nz;
          const pen = _satHit.pen;
          const contactX = _satHit.contactX;
          const contactZ = _satHit.contactZ;

          const mA = a.mass || 1.5;
          const mB = b.mass || 1.5;
          const invSum = 1 / mA + 1 / mB;
          const ratioA = (1 / mA) / invSum;
          const ratioB = (1 / mB) / invSum;

          a.x += nx * pen * ratioA;
          a.z += nz * pen * ratioA;
          b.x -= nx * pen * ratioB;
          b.z -= nz * pen * ratioB;

          const vAx = a.damaged ? a.vx : -Math.sin(a.heading) * a.currentSpeed;
          const vAz = a.damaged ? a.vz : -Math.cos(a.heading) * a.currentSpeed;
          const vBx = b.damaged ? b.vx : -Math.sin(b.heading) * b.currentSpeed;
          const vBz = b.damaged ? b.vz : -Math.cos(b.heading) * b.currentSpeed;

          const relVx = vAx - vBx;
          const relVz = vAz - vBz;
          const relVn = relVx * nx + relVz * nz;
          const impactSpeed = Math.hypot(relVx, relVz);
          const tangentialSpeed = Math.max(0, impactSpeed - Math.abs(relVn));

          if (relVn < -0.25 || tangentialSpeed >= 2.0) {
            const assessA = computeImpactDamage({
              relVx,
              relVz,
              nx,
              nz,
              hitterMass: mB,
              targetMass: mA,
              targetStrength: getVehicleStrength(getTrafficMaterialKey(a)),
              hitterIsHeavy: b.mass > 3.5,
              targetIsHeavy: a.mass > 3.5,
              targetExistingDamage: a.damageLevel,
            });
            const assessB = computeImpactDamage({
              relVx: -relVx,
              relVz: -relVz,
              nx: -nx,
              nz: -nz,
              hitterMass: mA,
              targetMass: mB,
              targetStrength: getVehicleStrength(getTrafficMaterialKey(b)),
              hitterIsHeavy: a.mass > 3.5,
              targetIsHeavy: b.mass > 3.5,
              targetExistingDamage: b.damageLevel,
            });

            if (relVn < -0.25 && impactSpeed > 6.2 && (a.damaged || b.damaged) && (assessA.shouldWreckAI || assessB.shouldWreckAI)) {
              // Real secondary pileup crash with exact localized impact damage!
              const jImp = (-(1 + 0.35) * relVn) / invSum;
              const nVxA = vAx + (jImp / mA) * nx;
              const nVzA = vAz + (jImp / mA) * nz;
              const nVxB = vBx - (jImp / mB) * nx;
              const nVzB = vBz - (jImp / mB) * nz;

              if (assessA.shouldWreckAI || a.damaged) {
                a.damaged = true;
                a.vx = nVxA;
                a.vz = nVzA;
              } else {
                a.currentSpeed *= 0.65;
              }
              if (assessB.shouldWreckAI || b.damaged) {
                b.damaged = true;
                b.vx = nVxB;
                b.vz = nVzB;
              } else {
                b.currentSpeed *= 0.65;
              }

              a.damageLevel = Math.min(1, a.damageLevel + assessA.severity * 0.45);
              b.damageLevel = Math.min(1, b.damageLevel + assessB.severity * 0.45);

              if (a.hitCooldown <= 0 && (assessA.shouldScuff || assessA.shouldDent)) {
                a.hitCooldown = 0.28;
                worldToLocalXZ(contactX, contactZ, a.x, a.z, a.heading, _locA);
                worldDirToLocalXZ(nx, nz, a.heading, _inA);
                a.hitLocalX = _locA.x;
                a.hitLocalZ = _locA.z;
                const resA = applyLocalVehicleDent(
                  a.mesh,
                  _locA.x,
                  _locA.z,
                  assessA.severity,
                  a.halfW,
                  a.halfL,
                  false,
                  null,
                  null,
                  _inA.x,
                  _inA.z,
                  assessA.scrapeSeverity
                );
                handleImpactDamageResult(resA, a.x, a.y, a.z, a.heading, a.vx, a.vz, false);
              }
              if (b.hitCooldown <= 0 && (assessB.shouldScuff || assessB.shouldDent)) {
                b.hitCooldown = 0.28;
                worldToLocalXZ(contactX, contactZ, b.x, b.z, b.heading, _locB);
                worldDirToLocalXZ(-nx, -nz, b.heading, _inB);
                b.hitLocalX = _locB.x;
                b.hitLocalZ = _locB.z;
                const resB = applyLocalVehicleDent(
                  b.mesh,
                  _locB.x,
                  _locB.z,
                  assessB.severity,
                  b.halfW,
                  b.halfL,
                  false,
                  null,
                  null,
                  _inB.x,
                  _inB.z,
                  assessB.scrapeSeverity
                );
                handleImpactDamageResult(resB, b.x, b.y, b.z, b.heading, b.vx, b.vz, false);
              }

              if (Math.abs(contactZ) < 48 && (assessA.shouldDent || assessB.shouldDent)) {
                spawnSparks(contactX, 0.85, contactZ, 6);
                AudioFX.playSmash(
                  Math.max(assessA.severity, assessB.severity),
                  getSpatialAudio(contactX, contactZ)
                );
              }
            } else {
              // Gentle traffic rub / side-swipe scrape: peel paint along contact flanks & yield cleanly
              if (a.hitCooldown <= 0 && assessA.shouldScuff) {
                a.hitCooldown = 0.16;
                worldToLocalXZ(contactX, contactZ, a.x, a.z, a.heading, _locA);
                worldDirToLocalXZ(nx, nz, a.heading, _inA);
                const resA = applyLocalVehicleDent(
                  a.mesh,
                  _locA.x,
                  _locA.z,
                  Math.min(0.14, assessA.severity),
                  a.halfW,
                  a.halfL,
                  false,
                  null,
                  null,
                  _inA.x,
                  _inA.z,
                  assessA.scrapeSeverity
                );
                handleImpactDamageResult(resA, a.x, a.y, a.z, a.heading, vAx, vAz, false, false);
              }
              if (b.hitCooldown <= 0 && assessB.shouldScuff) {
                b.hitCooldown = 0.16;
                worldToLocalXZ(contactX, contactZ, b.x, b.z, b.heading, _locB);
                worldDirToLocalXZ(-nx, -nz, b.heading, _inB);
                const resB = applyLocalVehicleDent(
                  b.mesh,
                  _locB.x,
                  _locB.z,
                  Math.min(0.14, assessB.severity),
                  b.halfW,
                  b.halfL,
                  false,
                  null,
                  null,
                  _inB.x,
                  _inB.z,
                  assessB.scrapeSeverity
                );
                handleImpactDamageResult(resB, b.x, b.y, b.z, b.heading, vBx, vBz, false, false);
              }
              if (Math.abs(contactZ) < 42 && tangentialSpeed >= 2.5 && (assessA.scrapeSeverity >= 0.12 || assessB.scrapeSeverity >= 0.12)) {
                spawnSparks(contactX, 0.82, contactZ, 2);
              }

              if (relVn < -0.25) {
                if (a.damaged) {
                  a.vx -= relVx * ratioA * 0.85;
                  a.vz -= relVz * ratioA * 0.85;
                } else {
                  const fwdAx = -Math.sin(a.heading);
                  const fwdAz = -Math.cos(a.heading);
                  const dotA = nx * fwdAx + nz * fwdAz;
                  if (a.currentSpeed >= 0 && dotA < -0.35) {
                    a.currentSpeed = Math.min(a.currentSpeed, b.damaged ? 0 : Math.max(0, b.currentSpeed * 0.9));
                  } else if (a.currentSpeed < 0 && dotA > 0.35) {
                    a.currentSpeed = 0;
                  }
                }
                if (b.damaged) {
                  b.vx += relVx * ratioB * 0.85;
                  b.vz += relVz * ratioB * 0.85;
                } else {
                  const fwdBx = -Math.sin(b.heading);
                  const fwdBz = -Math.cos(b.heading);
                  const dotB = -nx * fwdBx - nz * fwdBz;
                  if (b.currentSpeed >= 0 && dotB < -0.35) {
                    b.currentSpeed = Math.min(b.currentSpeed, a.damaged ? 0 : Math.max(0, a.currentSpeed * 0.9));
                  } else if (b.currentSpeed < 0 && dotB > 0.35) {
                    b.currentSpeed = 0;
                  }
                }
              }
            }
          }

          a.mesh.position.set(a.x, a.y, a.z);
          b.mesh.position.set(b.x, b.y, b.z);
        }
      }
    }

    // 2. Traffic vs Parked Drivable Vehicles (excluding active player vehicle)
    for (const a of trafficEntities) {
      for (const dv of drivableVehicles) {
        if (dv === playerVehicle) continue;

        if (
          collideCompoundOBB(
            a.x,
            a.z,
            a.heading,
            a.halfW,
            a.halfL,
            a.hulls,
            dv.x,
            dv.z,
            dv.heading,
            dv.halfW,
            dv.halfL,
            dv.hulls,
            _satHit
          )
        ) {
          const nx = _satHit.nx;
          const nz = _satHit.nz;
          const pen = _satHit.pen;
          const contactX = _satHit.contactX;
          const contactZ = _satHit.contactZ;

          const mA = a.mass || 1.5;
          const mD = dv.mass || 1.5;
          const totalM = mA + mD;
          const ratioA = mD / totalM;
          const ratioD = mA / totalM;

          a.x += nx * pen * ratioA;
          a.z += nz * pen * ratioA;
          dv.x -= nx * pen * ratioD * 0.7;
          dv.z -= nz * pen * ratioD * 0.7;

          const vAx = a.damaged ? a.vx : -Math.sin(a.heading) * a.currentSpeed;
          const vAz = a.damaged ? a.vz : -Math.cos(a.heading) * a.currentSpeed;
          const impact = Math.hypot(vAx, vAz);
          const relVn = vAx * nx + vAz * nz;
          const tangentialSpeed = Math.max(0, impact - Math.abs(relVn));

          if (relVn < -0.3 || (impact > 2.2 && tangentialSpeed >= 2.0)) {
            const assessA = computeImpactDamage({
              relVx: vAx,
              relVz: vAz,
              nx,
              nz,
              hitterMass: mD,
              targetMass: mA,
              targetStrength: getVehicleStrength(getTrafficMaterialKey(a)),
              hitterIsHeavy: dv.isHeavy,
              targetIsHeavy: a.mass > 3.5,
              targetExistingDamage: a.damageLevel,
            });
            const assessD = computeImpactDamage({
              relVx: -vAx,
              relVz: -vAz,
              nx: -nx,
              nz: -nz,
              hitterMass: mA,
              targetMass: mD,
              targetStrength: getVehicleStrength(dv.kind),
              hitterIsHeavy: a.mass > 3.5,
              targetIsHeavy: dv.isHeavy,
              targetExistingDamage: dv.damageLevel,
            });

            if (a.damaged && impact > 5.0 && relVn < -0.3) {
              a.vx *= 0.45;
              a.vz *= 0.45;
              a.vx += nx * impact * 0.35;
              a.vz += nz * impact * 0.35;

              if (a.hitCooldown <= 0) {
                a.hitCooldown = 0.28;
                if (assessA.shouldScuff || assessA.shouldDent) {
                  worldToLocalXZ(contactX, contactZ, a.x, a.z, a.heading, _locA);
                  worldDirToLocalXZ(nx, nz, a.heading, _inA);
                  const resA = applyLocalVehicleDent(
                    a.mesh,
                    _locA.x,
                    _locA.z,
                    assessA.severity,
                    a.halfW,
                    a.halfL,
                    false,
                    null,
                    null,
                    _inA.x,
                    _inA.z,
                    assessA.scrapeSeverity
                  );
                  handleImpactDamageResult(resA, a.x, a.y, a.z, a.heading, a.vx, a.vz, false);
                }

                if (assessD.shouldScuff || assessD.shouldDent) {
                  worldToLocalXZ(contactX, contactZ, dv.x, dv.z, dv.heading, _locB);
                  worldDirToLocalXZ(-nx, -nz, dv.heading, _inB);
                  const dvY = getSurfaceY(dv.x);
                  dv.damageLevel = Math.min(1, (dv.damageLevel || 0) + assessD.severity * 0.35);
                  const resD = applyLocalVehicleDent(
                    dv.mesh,
                    _locB.x,
                    _locB.z,
                    assessD.severity,
                    dv.halfW,
                    dv.halfL,
                    false,
                    null,
                    null,
                    _inB.x,
                    _inB.z,
                    assessD.scrapeSeverity
                  );
                  handleImpactDamageResult(resD, dv.x, dvY, dv.z, dv.heading, 0, 0, false);
                }
              }

              if (Math.abs(a.z) < 42 && (assessA.shouldDent || assessD.shouldDent)) {
                spawnSparks(contactX, 0.8, contactZ, 5);
                AudioFX.playSmash();
              }
            } else {
              if (a.hitCooldown <= 0 && (assessA.shouldScuff || assessD.shouldScuff)) {
                a.hitCooldown = 0.16;
                if (assessA.shouldScuff) {
                  worldToLocalXZ(contactX, contactZ, a.x, a.z, a.heading, _locA);
                  worldDirToLocalXZ(nx, nz, a.heading, _inA);
                  const resA = applyLocalVehicleDent(
                    a.mesh,
                    _locA.x,
                    _locA.z,
                    Math.min(0.14, assessA.severity),
                    a.halfW,
                    a.halfL,
                    false,
                    null,
                    null,
                    _inA.x,
                    _inA.z,
                    assessA.scrapeSeverity
                  );
                  handleImpactDamageResult(resA, a.x, a.y, a.z, a.heading, vAx, vAz, false, false);
                }
                if (assessD.shouldScuff) {
                  worldToLocalXZ(contactX, contactZ, dv.x, dv.z, dv.heading, _locB);
                  worldDirToLocalXZ(-nx, -nz, dv.heading, _inB);
                  const dvY = getSurfaceY(dv.x);
                  const resD = applyLocalVehicleDent(
                    dv.mesh,
                    _locB.x,
                    _locB.z,
                    Math.min(0.14, assessD.severity),
                    dv.halfW,
                    dv.halfL,
                    false,
                    null,
                    null,
                    _inB.x,
                    _inB.z,
                    assessD.scrapeSeverity
                  );
                  handleImpactDamageResult(resD, dv.x, dvY, dv.z, dv.heading, 0, 0, false, false);
                }
              }
              if (!a.damaged && relVn < -0.3) {
                a.currentSpeed = Math.min(a.currentSpeed, 1.5);
              }
            }
          }

          a.mesh.position.set(a.x, a.y, a.z);
          const dvLayLift = Math.abs(Math.sin(dv.mesh.rotation.z)) * (dv.halfW * 0.88);
          dv.mesh.position.set(dv.x, getSurfaceY(dv.x) + dvLayLift, dv.z);
        }
      }
    }

    // 3. Player (vehicle or on-foot) vs Parked Drivable Vehicles (excluding active vehicle)
    const pHalfW = playerVehicle ? playerVehicle.halfW : 0.42;
    const pHalfL = playerVehicle ? playerVehicle.halfL : 0.42;
    const pHulls = playerVehicle ? playerVehicle.hulls : undefined;
    const nowMs = performance.now();

    for (const dv of drivableVehicles) {
      if (dv === playerVehicle) continue;

      if (
        collideCompoundOBB(
          state.playerX,
          0,
          state.playerHeading,
          pHalfW,
          pHalfL,
          pHulls,
          dv.x,
          dv.z,
          dv.heading,
          dv.halfW,
          dv.halfL,
          dv.hulls,
          _satHit
        )
      ) {
        let motoCrashSide = 0;
        const nx = _satHit.nx;
        const nz = _satHit.nz;
        const pen = _satHit.pen;
        const contactX = _satHit.contactX;
        const contactZ = _satHit.contactZ;

        const pMass = playerVehicle ? playerVehicle.mass : 0.25;
        const dMass = dv.mass || 1.5;
        const totalM = pMass + dMass;
        const pShare = dMass / totalM;
        const dShare = pMass / totalM;

        state.playerX += nx * pen * pShare;
        dv.x -= nx * pen * dShare;

        const zPushPlayer = Math.max(-0.55, Math.min(0.55, nz * pen * pShare));
        const zPushDv = nz * pen * dShare + (nz * pen * pShare - zPushPlayer);
        if (Math.abs(zPushPlayer) > 0.001) {
          shiftWorldZ(-zPushPlayer, playerVehicle);
        }
        dv.z -= zPushDv;

        const preImpactVx = state.velX;
        const preImpactVz = state.velZ;
        const impactSpeed = Math.hypot(preImpactVx, preImpactVz);
        const vn = preImpactVx * nx + preImpactVz * nz;
        const tangentialSpeed = Math.max(0, impactSpeed - Math.abs(vn));
        const tx = -nz;
        const tz = nx;
        const vt = preImpactVx * tx + preImpactVz * tz;

        if (vn < 0 || (playerVehicle && impactSpeed > 2.0 && tangentialSpeed >= 2.0)) {
          if (vn < 0) {
            const bounce = playerVehicle ? 0.34 : 0.05;
            const recoil = (1 + bounce) * pShare;
            const jx = -vn * nx * recoil;
            const jz = -vn * nz * recoil;
            state.velX += jx;
            state.velZ += jz;
            if (Math.abs(vt) > 0.5) {
              const scrapeDrag = Math.min(0.18, 0.06 * pShare);
              state.velX -= vt * tx * scrapeDrag;
              state.velZ -= vt * tz * scrapeDrag;
            }
            const fwdX = -Math.sin(state.playerHeading);
            const fwdZ = -Math.cos(state.playerHeading);
            state.speed = state.velX * fwdX + state.velZ * fwdZ;

            if (playerVehicle) {
              const rx = contactX - state.playerX;
              const rz = contactZ;
              const torqueY = rz * jx - rx * jz;
              const inertiaY = Math.max(
                0.6,
                pMass * (pHalfW * pHalfW + pHalfL * pHalfL) * 0.42
              );
              state.yawVel += Math.max(-3.6, Math.min(3.6, (torqueY * pMass) / inertiaY));
            }
          } else if (playerVehicle) {
            const scrapeDrag = Math.min(0.05, 0.025 * pShare);
            state.velX -= vt * tx * scrapeDrag;
            state.velZ -= vt * tz * scrapeDrag;
            const fwdX = -Math.sin(state.playerHeading);
            const fwdZ = -Math.cos(state.playerHeading);
            state.speed = state.velX * fwdX + state.velZ * fwdZ;
          }

          if (playerVehicle && impactSpeed > 2.0) {
            const assessD = computeImpactDamage({
              relVx: preImpactVx,
              relVz: preImpactVz,
              nx: -nx,
              nz: -nz,
              hitterMass: pMass,
              targetMass: dMass,
              targetStrength: getVehicleStrength(dv.kind),
              hitterIsHeavy: playerVehicle.isHeavy,
              targetIsHeavy: dv.isHeavy,
              targetExistingDamage: dv.damageLevel,
            });
            const assessP = computeImpactDamage({
              relVx: -preImpactVx,
              relVz: -preImpactVz,
              nx,
              nz,
              hitterMass: dMass,
              targetMass: pMass,
              targetStrength: getVehicleStrength(playerVehicle.kind),
              hitterIsHeavy: dv.isHeavy,
              targetIsHeavy: playerVehicle.isHeavy,
              targetExistingDamage: playerVehicle.damageLevel,
            });
            const maxSev = Math.max(assessD.severity, assessP.severity);
            const maxScrape = Math.max(assessD.scrapeSeverity, assessP.scrapeSeverity);

            worldToLocalXZ(contactX, contactZ, state.playerX, 0, state.playerHeading, _locA);
            worldDirToLocalXZ(nx, nz, state.playerHeading, _inA);

            if (vn < -0.4) {
              const kick = pShare * Math.min(1.05, 0.14 + Math.abs(vn) * 0.044);
              state.pitchVel += (-_inA.z * 1.15 - 0.3) * kick;
              state.rollVel += _inA.x * 1.2 * kick;
              state.heaveVel -= Math.min(0.75, 0.12 + kick * 0.58);

              const headKick = Math.min(1.35, (0.24 + assessP.severity * 1.05) * (0.45 + pShare * 0.85));
              state.fpImpactVelX += Math.max(-1.6, Math.min(1.6, -_inA.x * headKick * 1.35));
              state.fpImpactVelZ += Math.max(-1.8, Math.min(1.8, -_inA.z * headKick * 1.55));
              state.fpImpactVelY += Math.max(-1.0, Math.min(1.0, -headKick * 0.5));
            }

            const lastHitMs = (dv.mesh.userData.lastHitMs as number) || 0;
            const lastScrapeMs = (dv.mesh.userData.lastScrapeMs as number) || 0;
            const isHardHit = maxSev >= 0.22;
            const canApplyHardHit = isHardHit && nowMs - lastHitMs >= 280;
            const canApplyScrape = !isHardHit && nowMs - lastScrapeMs >= 180;

            if ((canApplyHardHit || canApplyScrape) && (assessD.shouldScuff || assessD.shouldDent || assessP.shouldScuff || assessP.shouldDent)) {
              if (canApplyHardHit) dv.mesh.userData.lastHitMs = nowMs;
              dv.mesh.userData.lastScrapeMs = nowMs;

              if (assessD.shouldScuff || assessD.shouldDent) {
                worldToLocalXZ(contactX, contactZ, dv.x, dv.z, dv.heading, _locB);
                worldDirToLocalXZ(-nx, -nz, dv.heading, _inB);
                if (assessD.severity >= 0.10) {
                  dv.damageLevel = Math.min(1, (dv.damageLevel || 0) + assessD.severity * 0.32);
                }
                const dvY = getSurfaceY(dv.x);
                const resD = applyLocalVehicleDent(
                  dv.mesh,
                  _locB.x,
                  _locB.z,
                  assessD.severity,
                  dv.halfW,
                  dv.halfL,
                  false,
                  null,
                  null,
                  _inB.x,
                  _inB.z,
                  assessD.scrapeSeverity
                );
                handleImpactDamageResult(resD, dv.x, dvY, dv.z, dv.heading, 0, 0, true, false);
              }

              if (assessP.shouldScuff || assessP.shouldDent) {
                if (assessP.severity >= 0.10) {
                  playerVehicle.damageLevel = Math.min(
                    1,
                    (playerVehicle.damageLevel || 0) + assessP.severity * 0.48
                  );
                }
                const pY = getSurfaceY(state.playerX);
                const resP = applyLocalVehicleDent(
                  playerVehicle.mesh,
                  _locA.x,
                  _locA.z,
                  assessP.severity,
                  playerVehicle.halfW,
                  playerVehicle.halfL,
                  true,
                  playerGroup,
                  headlightBeam,
                  _inA.x,
                  _inA.z,
                  assessP.scrapeSeverity
                );
                handleImpactDamageResult(
                  resP,
                  state.playerX,
                  pY,
                  0,
                  state.playerHeading,
                  state.velX,
                  state.velZ,
                  true,
                  true
                );
              }

              if (maxSev >= 0.22) {
                spawnSparks(contactX, 0.85, contactZ, Math.round(3 + maxSev * 8));
                state.shakeTimer = 0.1 + maxSev * 0.14;
                state.shakeAmp = Math.min(0.4, 0.06 + maxSev * 0.28);
                AudioFX.playSmash(maxSev, getSpatialAudio(contactX, contactZ));
              } else if (maxScrape >= 0.06) {
                spawnSparks(contactX, 0.82, contactZ, 2);
                AudioFX.playCurbThud();
              }
            } else if (Math.abs(vn) > 1.5) {
              AudioFX.playCurbThud();
            }

            if (playerVehicle.kind === 'moto' && assessP.severity >= 0.48 && !state.boardingAnim) {
              motoCrashSide = _inA.x >= 0 ? -1 : 1;
            }
          }
        }

        if (playerVehicle) {
          playerVehicle.x = state.playerX;
          playerVehicle.mesh.position.x = state.playerX;
        } else {
          playerAvatar.position.x = state.playerX;
        }
        const dvLayLift = Math.abs(Math.sin(dv.mesh.rotation.z)) * (dv.halfW * 0.88);
        dv.mesh.position.set(dv.x, getSurfaceY(dv.x) + dvLayLift, dv.z);
        if (playerVehicle && motoCrashSide !== 0) {
          finishExitVehicle(playerVehicle, false, motoCrashSide);
          break;
        }
        void scrollZ;
      }
    }
  }

  // -------------------------------------------------------------------------
  // WORLD SHIFT & GTA ENTER/EXIT ANY VEHICLE
  // -------------------------------------------------------------------------
  function shiftWorldZ(dz: number, excludeVehicle: DrivableVehicle | null): void {
    if (roadAsphaltTex) roadAsphaltTex.offset.y += dz * (24 / 420);
    if (brickFootpathTex) brickFootpathTex.offset.y += dz * (5 / 420);
    if (brickFootpathTexR) brickFootpathTexR.offset.y += dz * (5 / 420);
    streetPoles.forEach((p) => {
      p.position.z += dz;
      if (p.position.z > 28) p.position.z -= 240;
      else if (p.position.z < -212) p.position.z += 240;
    });
    footpathWalkers.forEach((w) => {
      w.position.z += dz;
      if (w.position.z > 28) w.position.z -= 216;
      else if (w.position.z < -188) w.position.z += 216;
    });
    roadsideBuildings.forEach((b) => {
      b.position.z += dz;
      if (b.position.z > 30) b.position.z -= 238;
      else if (b.position.z < -208) b.position.z += 238;
    });
    roadsideTrees.forEach((t) => {
      t.position.z += dz;
      if (t.position.z > 30) t.position.z -= 240;
      else if (t.position.z < -210) t.position.z += 240;
    });
    if (justCampusGroup) {
      justCampusGroup.position.z += dz;
    }
    syncCampusOverlapVisibility();
    trafficEntities.forEach((e) => {
      e.z += dz;
      e.mesh.position.z += dz;
    });
    specialPads.forEach((p) => {
      p.z += dz;
      p.mesh.position.z = p.z;
    });
    waitingPassengers.forEach((wp) => {
      wp.z += dz;
      wp.mesh.position.z = wp.z;
    });
    chaserAgents.forEach((ca) => {
      ca.z += dz;
      ca.mesh.position.z = ca.z;
    });
    debrisParticles.forEach((d) => {
      d.mesh.position.z += dz;
    });
    flyingParts.forEach((fp) => {
      fp.mesh.position.z += dz;
    });
    skidPool.forEach((s) => {
      if (s.mesh.visible) s.mesh.position.z += dz;
    });
    state.hadPrevSkidPos = false;
    drivableVehicles.forEach((v) => {
      if (v !== excludeVehicle) {
        v.z += dz;
        v.mesh.position.z = v.z;
      }
    });
  }

  function convertTrafficToDrivable(e: TrafficEntity): DrivableVehicle {
    // Strip red danger ring & turn off AI blinkers/dipper if it had them
    for (let c = e.mesh.children.length - 1; c >= 0; c--) {
      const ch = e.mesh.children[c];
      if (ch instanceof THREE.Mesh && ch.geometry?.type === 'RingGeometry') {
        e.mesh.remove(ch);
      }
    }
    e.dipperTimer = 0;
    e.hazardTimer = 0;
    e.signalSide = 0;
    e.isBrokenDown = false;
    e.damaged = false;
    updateTrafficLightEffects(e, 0, performance.now() * 0.001);

    let kind: VehicleKind = 'car';
    let soundProfile: EngineSoundProfile = 'car';
    let maxSpeed = 31;
    let maxReverse = -11;
    let accel = 18;
    let brakeForce = 36;
    let drag = 6.5;
    let turnRate = 1.95;
    let steerSpeed = 4.8;
    let grip = 8.0;
    let pitchFactor = 0.0028;
    let rollFactor = 0.0095;
    let suspStiffness = 34;
    let suspDamping = 6.4;
    let wheelRadius = 0.36;
    let camY = 4.6;
    let camDist = 9.0;
    let driverCamY = 1.65;
    let isHeavy = false;

    if (e.type === 'moto') {
      kind = 'moto';
      soundProfile = 'moto';
      maxSpeed = 31.0;
      maxReverse = -4.0;
      accel = 6.4;
      brakeForce = 15.0;
      drag = 0.42;
      turnRate = 2.75;
      steerSpeed = 12.5;
      grip = 10.2;
      pitchFactor = 0.0052;
      rollFactor = 0.0195;
      suspStiffness = 40;
      suspDamping = 8.2;
      wheelRadius = 0.34;
      camY = 3.8;
      camDist = 6.8;
      driverCamY = 1.75;
      // Show rider on the bike when player drives it
      e.mesh.children.forEach((c) => {
        if (c.userData?.isRider) c.visible = true;
      });
    } else if (e.type === 'cng') {
      kind = 'cng';
      soundProfile = 'cng';
      maxSpeed = 16.8;
      maxReverse = -5.5;
      accel = 3.9;
      brakeForce = 10.2;
      drag = 0.48;
      turnRate = 2.3;
      steerSpeed = 10.5;
      grip = 8.8;
      wheelRadius = 0.3;
      camY = 4.4;
      camDist = 8.0;
      driverCamY = 1.7;
    } else if (e.type === 'car') {
      kind = e.isVip ? 'vip_car' : 'car';
      soundProfile = 'car';
      maxSpeed = e.isVip ? 36.5 : 31.5;
      maxReverse = e.isVip ? -9.0 : -8.0;
      accel = e.isVip ? 5.8 : 4.9;
      brakeForce = e.isVip ? 15.5 : 14.0;
      drag = 0.36;
      turnRate = 1.95;
      steerSpeed = 10.5;
      grip = 8.6;
      wheelRadius = (e.mesh.userData.wheelRadius as number) || (e.isVip ? 0.35 : 0.33);
      camY = 4.7;
      camDist = 9.4;
      driverCamY = 1.55;
    } else if (e.type === 'local_bus') {
      kind = 'bus_local';
      soundProfile = 'diesel';
      maxSpeed = 21.5;
      maxReverse = -6.5;
      accel = 2.2;
      brakeForce = 8.6;
      drag = 0.28;
      turnRate = 1.32;
      steerSpeed = 7.0;
      grip = 6.0;
      pitchFactor = 0.0036;
      rollFactor = 0.0125;
      suspStiffness = 24;
      suspDamping = 5.0;
      wheelRadius = 0.52;
      camY = 6.4;
      camDist = 14.5;
      driverCamY = 2.7;
      isHeavy = true;
    } else if (e.type === 'bus') {
      const isDD = e.label.includes('দোতলা');
      kind = isDD ? 'bus_dd' : 'bus_blue';
      soundProfile = 'diesel';
      maxSpeed = isDD ? 20.0 : 23.8;
      maxReverse = isDD ? -6.0 : -7.0;
      accel = isDD ? 1.9 : 2.5;
      brakeForce = isDD ? 7.8 : 9.2;
      drag = isDD ? 0.26 : 0.28;
      turnRate = isDD ? 1.15 : 1.38;
      steerSpeed = isDD ? 6.5 : 7.2;
      grip = isDD ? 5.4 : 6.2;
      pitchFactor = isDD ? 0.0042 : 0.0034;
      rollFactor = isDD ? 0.0165 : 0.0115;
      suspStiffness = isDD ? 20 : 26;
      suspDamping = isDD ? 4.4 : 5.2;
      wheelRadius = isDD ? 0.56 : 0.55;
      camY = isDD ? 7.8 : 6.4;
      camDist = isDD ? 16.8 : 14.5;
      driverCamY = isDD ? 4.1 : 2.75;
      isHeavy = true;
    } else if (e.type === 'truck') {
      kind = 'truck';
      soundProfile = 'diesel';
      maxSpeed = 19.2;
      maxReverse = -6.0;
      accel = 2.0;
      brakeForce = 8.0;
      drag = 0.27;
      turnRate = 1.25;
      steerSpeed = 6.8;
      grip = 5.8;
      pitchFactor = 0.0038;
      rollFactor = 0.0135;
      suspStiffness = 22;
      suspDamping = 4.8;
      wheelRadius = 0.52;
      camY = 6.2;
      camDist = 13.8;
      driverCamY = 2.55;
      isHeavy = true;
    }

    e.mesh.userData.vehicleMaterialKey = kind;
    return {
      id: `hijacked_${e.type}_${Date.now()}`,
      kind,
      soundProfile,
      name: e.label,
      mesh: e.mesh,
      x: e.x,
      z: e.z,
      heading: e.heading,
      maxSpeed,
      maxReverse,
      accel,
      brakeForce,
      drag,
      turnRate,
      steerSpeed,
      grip,
      mass: e.mass,
      pitchFactor,
      rollFactor,
      suspStiffness,
      suspDamping,
      wheelRadius,
      halfW: e.halfW,
      halfL: e.halfL,
      hulls: e.hulls,
      camY,
      camDist,
      driverCamY,
      isHeavy,
      usesBattery: false,
      damageLevel: e.damageLevel || 0,
      frontDamage: 0,
      smokeTimer: 0,
      passengerCount: e.passengerCount || 0,
    };
  }

  function findNearestEnterableVehicle(): EnterableCandidate | null {
    let best: EnterableCandidate | null = null;
    let bestDist = 6.5;

    drivableVehicles.forEach((v) => {
      const d = Math.hypot(v.x - state.playerX, v.z);
      if (d < bestDist) {
        bestDist = d;
        best = { source: 'world', vehicle: v, name: v.name };
      }
    });

    // ANY traffic vehicle (moto, CNG, car, local bus, JUST bus, truck) is drivable!
    trafficEntities.forEach((e, idx) => {
      if (Math.abs(e.tiltZ) > 0.65) return; // Don't enter completely flipped wrecks
      const d = Math.hypot(e.x - state.playerX, e.z);
      const reach = e.halfL > 3 ? bestDist + 1.5 : bestDist;
      if (d < reach) {
        bestDist = d;
        best = { source: 'traffic', entity: e, index: idx, name: e.label };
      }
    });

    return best;
  }

  function isDrivingWrongWay(): boolean {
    if (state.playerX > ROAD_HALF_W + 1.5) return false;
    const facingForward = Math.cos(state.playerHeading) >= 0;
    return facingForward ? state.playerX > 0.5 : state.playerX < -0.5;
  }

  function computeGuidanceText(): string | null {
    if (!state.activeVehicle && state.nearbyVehicle) {
      return `🚪 [F] বা "উঠুন!" চাপুন: ${state.nearbyVehicle.name} চালাতে!`;
    }
    if (state.activeVehicle && state.activeVehicle.usesBattery && state.battery < 32) {
      return '⚡ ব্যাটারি লো! বামের হলুদ দাগে অবৈধ চার্জ দিন!';
    }
    if (state.crowdChase > 55) {
      return '🏃 পাবলিক ধাওয়া দিচ্ছে! দ্রুত পালান বা ডানের গোলাপি দাগে মামলা ক্লোজ করুন!';
    }
    if (state.playerX > ROAD_HALF_W + 4.2 && justCampusGroup) {
      const lx = -justCampusGroup.position.z;
      const lz = -(state.playerX - justCampusGroup.position.x);
      let areaName = 'যবিপ্রবি ক্যাম্পাস রোড (JUST Campus Rd)';
      if (lx > 36 && lz < -60) areaName = '🐟 ফিশারিজ ব্রুড রিয়ারিং পন্ড';
      else if (lx > 34) areaName = '🏢 শহীদ মসিউর রহমান হল (SMR Hall)';
      else if (lx > 6 && lz > -24) areaName = '☕ যবিপ্রবি ক্যাফেটেরিয়া';
      else if (lx > 8 && lz > -60) areaName = '🏛️ একাডেমিক ভবন';
      else if (lx > 6 && lz <= -60) areaName = '💧 গবেষণা পুকুর';
      else if (lx < -105) areaName = '🌳 বার্লিন রোড ও আরণ্যক পার্ক';
      else if (lx < -80 && lz < -88) areaName = '🏙️ কপোতাক্ষ টাওয়ার';
      else if (lx < -58 && lz < -78) areaName = '🏢 বীরপ্রতীক তারামন বিবি হল';
      else if (lx < -32 && lz < -64) areaName = '📚 সেন্ট্রাল লাইব্রেরি ও প্রশাসনিক ভবন';
      else if (lx < -4 && lz < -102) areaName = '🏥 ডাঃ এম আর খান মেডিক্যাল সেন্টার';
      else if (lx < -10 && lz < -62) areaName = '🗿 অদম্য একাত্তর (Adomo Ekattor)';
      else if (lx < -8 && lz > -58) areaName = '⚽ যবিপ্রবি খেলার মাঠ (JUST Playground)';
      return `📍 ${areaName}`;
    }
    if (justCampusGroup && justCampusGroup.position.z > -85 && justCampusGroup.position.z < 12) {
      return '🏛️ ডান পাশে যবিপ্রবি গেট খোলা আছে — ডানে ঘুরে ভেতরে ঢুকুন!';
    }
    if (justCampusGroup) {
      // East distance from the main gate along the roadside strip
      // (gate -> Ambottola); campus group scrolls +z as the player drives east.
      const eastFromGate = -(justCampusGroup.position.z + 34);
      if (eastFromGate > 500) return '🏪 আম্বটতলা বাজার মোড় (Ambottola Bazar Mor)';
      if (eastFromGate > 400) return '🕌 আম্বটতলা ঈদগাহ ময়দান · মেস এলাকা';
      if (eastFromGate > 290) return '🐟 ফিশারিজ গবেষণা পুকুর · স্বপ্নবিলাস রেস্তোরাঁ';
      if (eastFromGate > 190) return '🏠 ছাত্রাবাস / মেস এলাকা · ধানক্ষেত';
      if (eastFromGate > 60) return '☕ Plan-B · Breaktime · স্বাধীনতা সড়ক';
    }
    return null;
  }

  const WEATHER_PROFILES: Record<
    'sunny' | 'partly_cloudy' | 'overcast' | 'heatwave',
    SkyWeatherInputs
  > = {
    sunny: {
      cloudThreshold: 0.56,
      cloudOpacity: 0.6,
      overcastMix: 0,
      heatMix: 0,
      windSpeedX: 0.012,
      windSpeedZ: 0.0045,
    },
    partly_cloudy: {
      cloudThreshold: 0.42,
      cloudOpacity: 0.92,
      overcastMix: 0.08,
      heatMix: 0,
      windSpeedX: 0.028,
      windSpeedZ: 0.011,
    },
    overcast: {
      cloudThreshold: 0.27,
      cloudOpacity: 0.96,
      overcastMix: 0.92,
      heatMix: 0,
      windSpeedX: 0.018,
      windSpeedZ: 0.007,
    },
    heatwave: {
      cloudThreshold: 0.68,
      cloudOpacity: 0.28,
      overcastMix: 0,
      heatMix: 1.0,
      windSpeedX: 0.007,
      windSpeedZ: 0.0025,
    },
  };

  const liveWeatherInputs: SkyWeatherInputs = { ...WEATHER_PROFILES.partly_cloudy };

  function pickDailyForecast(): 'mixed' | 'sunny_day' | 'cloudy_day' | 'heat_day' {
    const r = Math.random();
    if (r < 0.34) return 'mixed';
    if (r < 0.58) return 'cloudy_day';
    if (r < 0.82) return 'heat_day';
    return 'sunny_day';
  }

  function pickNextWeatherForTime(
    t: number,
    forecast: 'mixed' | 'sunny_day' | 'cloudy_day' | 'heat_day'
  ): WeatherState {
    const hours = (((t % 1) + 1) % 1) * 24;
    const isNight = hours < 5.5 || hours >= 19.0;
    const isMidday = hours >= 10.5 && hours <= 15.5;

    if (isNight) {
      if (forecast === 'cloudy_day') return Math.random() < 0.8 ? 'overcast' : 'partly_cloudy';
      return Math.random() < 0.45 ? 'partly_cloudy' : 'sunny';
    }
    if (forecast === 'cloudy_day') {
      return Math.random() < 0.82 ? 'overcast' : 'partly_cloudy';
    }
    if (forecast === 'heat_day') {
      if (isMidday) return Math.random() < 0.78 ? 'heatwave' : 'sunny';
      return Math.random() < 0.72 ? 'sunny' : 'partly_cloudy';
    }
    if (forecast === 'sunny_day') {
      if (isMidday && Math.random() < 0.25) return 'heatwave';
      return Math.random() < 0.7 ? 'sunny' : 'partly_cloudy';
    }
    // 'mixed' day: sun peeking through passing clouds, occasional midday heat or brief overcast
    const r = Math.random();
    if (isMidday && r < 0.22) return 'heatwave';
    if (r < 0.56) return 'partly_cloudy';
    if (r < 0.84) return 'sunny';
    return 'overcast';
  }

  function snapWeatherInputs(w: WeatherState): void {
    const key =
      w === 'overcast' || w === 'heatwave' || w === 'sunny' || w === 'partly_cloudy'
        ? w
        : 'sunny';
    const target = WEATHER_PROFILES[key];
    liveWeatherInputs.cloudThreshold = target.cloudThreshold;
    liveWeatherInputs.cloudOpacity = target.cloudOpacity;
    liveWeatherInputs.overcastMix = target.overcastMix;
    liveWeatherInputs.heatMix = target.heatMix;
    liveWeatherInputs.windSpeedX = target.windSpeedX;
    liveWeatherInputs.windSpeedZ = target.windSpeedZ;
  }

  function updateIntelligentWeather(dt: number, showToastOnShift = true): void {
    if (state.weatherToastCooldown > 0) {
      state.weatherToastCooldown = Math.max(0, state.weatherToastCooldown - dt);
    }

    // Detect midnight day rollover and choose that day's overall weather character
    if (state.dayTime < state.lastDayTime - 0.5) {
      state.dayCount += 1;
      state.dailyForecast = pickDailyForecast();
      const nextW = pickNextWeatherForTime(state.dayTime, state.dailyForecast);
      state.weather = nextW;
      state.weatherTimer = 24 + Math.random() * 18;
    }
    state.lastDayTime = state.dayTime;

    const hours = (((state.dayTime % 1) + 1) % 1) * 24;
    if ((hours < 5.5 || hours >= 19.0) && state.weather === 'heatwave') {
      state.weather = 'sunny';
    }

    state.weatherTimer -= dt;
    if (state.weatherTimer <= 0) {
      const prevWeather = state.weather;
      const nextWeather = pickNextWeatherForTime(state.dayTime, state.dailyForecast);
      state.weather = nextWeather;
      state.weatherTimer = nextWeather === 'overcast' ? 28 + Math.random() * 20 : 20 + Math.random() * 18;

      if (showToastOnShift && nextWeather !== prevWeather && state.weatherToastCooldown <= 0) {
        if (nextWeather === 'heatwave') {
          callbacks.onToast('🔆 সূর্য প্রখর তাপ দিচ্ছে — তীব্র রোদ!', '#fbbf24');
          state.weatherToastCooldown = 20;
        } else if (nextWeather === 'overcast') {
          callbacks.onToast('☁️ আকাশ মেঘে ঢেকে গেছে — মেঘলা দিন', '#cbd5e1');
          state.weatherToastCooldown = 20;
        } else if (prevWeather === 'overcast' && (nextWeather === 'sunny' || nextWeather === 'partly_cloudy')) {
          callbacks.onToast('⛅ মেঘ সরে রোদ উঠছে!', '#fde047');
          state.weatherToastCooldown = 20;
        }
      }
    }

    const key =
      state.weather === 'overcast' ||
      state.weather === 'heatwave' ||
      state.weather === 'sunny' ||
      state.weather === 'partly_cloudy'
        ? state.weather
        : 'sunny';
    const target = WEATHER_PROFILES[key];
    const blend = Math.min(1, dt * 0.22);
    liveWeatherInputs.cloudThreshold += (target.cloudThreshold - liveWeatherInputs.cloudThreshold) * blend;
    liveWeatherInputs.cloudOpacity += (target.cloudOpacity - liveWeatherInputs.cloudOpacity) * blend;
    liveWeatherInputs.overcastMix += (target.overcastMix - liveWeatherInputs.overcastMix) * blend;
    liveWeatherInputs.heatMix += (target.heatMix - liveWeatherInputs.heatMix) * blend;
    liveWeatherInputs.windSpeedX += (target.windSpeedX - liveWeatherInputs.windSpeedX) * blend;
    liveWeatherInputs.windSpeedZ += (target.windSpeedZ - liveWeatherInputs.windSpeedZ) * blend;
  }

  function getTimeInfo(t: number) {
    return getTimePhaseInfo(t);
  }

  function applySkyAndLighting(nowSec: number, dt = 0.016): number {
    const loadActive = state.loadSheddingTimer > 0;
    const inNightNow = state.dayTime >= 0.77 || state.dayTime < 0.23;
    if (inNightNow && !state.wasInNight) {
      state.nightCount += 1;
    }
    state.wasInNight = inNightNow;

    const cycleIdx = state.nightCount < 0 ? 0 : ((state.nightCount % 3) + 3) % 3;
    // Cycle across nights: 0 = bright gibbous moon, 1 = crescent moon, 2 = dark moonless night
    const moonVisibility = cycleIdx === 2 ? 0 : cycleIdx === 1 ? 0.92 : 1.0;
    const moonPhaseBias = cycleIdx === 1 ? -0.18 : 0.72;
    const skyOut = skySystem.update(
      state.dayTime,
      nowSec,
      dt,
      loadActive,
      moonVisibility,
      moonPhaseBias,
      liveWeatherInputs
    );
    currentNightFactor = skyOut.nightFactor;
    state.sunOcclusion = skyOut.sunOcclusion;

    (scene.background as THREE.Color).copy(skyOut.fogColor);
    if (scene.fog instanceof THREE.FogExp2) {
      scene.fog.color.copy(skyOut.fogColor);
      scene.fog.density = skyOut.fogDensity;
    }

    dirLight.target.position.set(state.playerX * 0.4, 0, -18);
    dirLight.target.updateMatrixWorld();
    dirLight.position.copy(skyOut.dirPos).add(dirLight.target.position);
    dirLight.color.copy(skyOut.dirColor);
    dirLight.intensity = skyOut.dirIntensity;
    dirLight.castShadow = !isSoftwareGl && skyOut.sunShadowActive;

    hemiLight.color.copy(skyOut.hemiSky);
    hemiLight.groundColor.copy(skyOut.hemiGround);
    hemiLight.intensity = skyOut.hemiIntensity;

    scene.environmentIntensity = skyOut.envIntensity;
    renderer.toneMappingExposure = skyOut.exposure;

    if (streetLampMats.length > 0) {
      const lampHex = loadActive
        ? 0x1e293b
        : skyOut.nightFactor > 0.25
          ? 0xfef08a
          : 0xcbd5e1;
      if (lampHex !== lastLampHex) {
        lastLampHex = lampHex;
        for (let i = 0; i < streetLampMats.length; i++) {
          streetLampMats[i].color.setHex(lampHex);
        }
      }
    }

    updateNightAtmosphere(skyOut.nightFactor, loadActive, nowSec);

    // Position 2 pooled real PointLights at the closest active streetlamps near player
    const streetActive = !loadActive && skyOut.nightFactor > 0.22;
    if (streetActive && streetPoles.length > 0) {
      let bestIdxA = -1;
      let bestDistA = 1e9;
      let bestIdxB = -1;
      let bestDistB = 1e9;
      for (let i = 0; i < streetPoles.length; i++) {
        const p = streetPoles[i];
        if (!p.visible) continue;
        const dz = Math.abs(p.position.z);
        if (dz < bestDistA) {
          bestDistB = bestDistA;
          bestIdxB = bestIdxA;
          bestDistA = dz;
          bestIdxA = i;
        } else if (dz < bestDistB) {
          bestDistB = dz;
          bestIdxB = i;
        }
      }
      const lampIntensity = skyOut.nightFactor * 16.5;
      if (bestIdxA >= 0) {
        const pA = streetPoles[bestIdxA];
        const sideA = (pA.userData.side as number) || 1;
        streetPointLightA.position.set(pA.position.x - sideA * 1.4, 5.55, pA.position.z);
        streetPointLightA.intensity = lampIntensity;
      } else {
        streetPointLightA.intensity = 0;
      }
      if (bestIdxB >= 0) {
        const pB = streetPoles[bestIdxB];
        const sideB = (pB.userData.side as number) || -1;
        streetPointLightB.position.set(pB.position.x - sideB * 1.4, 5.55, pB.position.z);
        streetPointLightB.intensity = lampIntensity;
      } else {
        streetPointLightB.intensity = 0;
      }
    } else {
      streetPointLightA.intensity = 0;
      streetPointLightB.intensity = 0;
    }

    return skyOut.nightFactor;
  }

  applySkyAndLighting(performance.now() * 0.001, 0);

  function getWeatherLabel(w: WeatherState): string {
    const isNight = currentNightFactor > 0.65;
    if (w === 'overcast') return 'মেঘলা';
    if (w === 'heatwave') return isNight ? 'পরিষ্কার' : 'তীব্র রোদ';
    if (w === 'partly_cloudy') {
      if (isNight) return 'হালকা মেঘ';
      return state.sunOcclusion > 0.56 ? 'মেঘের আড়াল' : 'মেঘ-রোদ';
    }
    return isNight ? 'পরিষ্কার' : 'রোদেলা';
  }

  function getVisibilityPct(): number {
    const { nightFactor } = getTimeInfo(state.dayTime);
    const loadPenalty = state.loadSheddingTimer > 0 ? 12 : 0;
    const overcastPenalty = liveWeatherInputs.overcastMix * 7;
    return Math.round(
      Math.max(55, Math.min(100, 100 - nightFactor * 22 - loadPenalty - overcastPenalty))
    );
  }

  function isBusKind(kind: VehicleKind): boolean {
    return kind === 'bus_local' || kind === 'bus_blue' || kind === 'bus_dd';
  }

  function hasVehicleDoor(kind: VehicleKind): boolean {
    return isBusKind(kind) || kind === 'truck';
  }

  let lastHudEmitMs = 0;
  function emitHud(force = false): void {
    const now = performance.now();
    if (!force && now - lastHudEmitMs < 60) return;
    lastHudEmitMs = now;
    const kmh = Math.round(Math.abs(state.speed) * 3.6);
    const timeInfo = getTimeInfo(state.dayTime);
    const v = state.activeVehicle;
    const seats: VehicleSeat[] = v ? cockpitManager.getSeats(v.kind) : [];
    const safeSeatIndex =
      seats.length > 0 ? Math.max(0, Math.min(seats.length - 1, state.activeSeatIndex)) : 0;
    const hasDoor = v ? hasVehicleDoor(v.kind) : false;
    const doorOpen = v ? Boolean(v.mesh.userData.doorTarget) : false;
    const activeSeat = seats[safeSeatIndex];
    void activeSeat;

    callbacks.onHudUpdate({
      mode: state.mode,
      loss: state.loss,
      bestLoss: state.bestLoss,
      combo: state.combo,
      wrongWay: isDrivingWrongWay(),
      battery: Math.max(0, Math.min(100, state.battery)),
      crowdChase: Math.max(0, Math.min(100, state.crowdChase)),
      speedKmh: kmh,
      isReverse: state.speed < -0.4,
      inVehicle: Boolean(v),
      activeVehicleName: v ? v.name : null,
      activeVehicleKind: v ? v.kind : null,
      nearbyVehicleName: state.nearbyVehicle ? state.nearbyVehicle.name : null,
      guidanceText: computeGuidanceText(),
      camMode: state.camMode,
      soundEnabled: AudioFX.enabled,
      gameOverReason: state.gameOverReason,
      timePhase: timeInfo.phase,
      timeLabel: timeInfo.label,
      clockTime: formatClockTime(state.dayTime),
      weather: state.weather,
      weatherLabel: getWeatherLabel(state.weather),
      visibilityPct: getVisibilityPct(),
      seatOffset: { ...state.seatOffset },
      seats,
      activeSeatIndex: safeSeatIndex,
      autoDriverEnabled: state.autoDriverEnabled,
      doorOpen,
      hasDoor,
      camAdjusted:
        Math.abs(state.orbitYaw) > 0.08 ||
        Math.abs(state.orbitPitch) > 0.08 ||
        Math.abs(state.camZoom - 1) > 0.08 ||
        Math.abs(state.fpZoom - 1) > 0.08,
      headlightsOn: state.headlightsOn,
    });
  }

  function clearDynamicEntities(): void {
    trafficEntities.forEach((e) => scene.remove(e.mesh));
    trafficEntities = [];
    specialPads.forEach((p) => scene.remove(p.mesh));
    specialPads = [];
    waitingPassengers.forEach((wp) => scene.remove(wp.mesh));
    waitingPassengers = [];
    chaserAgents.forEach((ca) => scene.remove(ca.mesh));
    chaserAgents = [];
    debrisParticles.forEach((d) => {
      scene.remove(d.mesh);
      if (!d.mesh.userData?.sharedMat) {
        const mat = d.mesh.material;
        if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
        else mat.dispose();
      }
    });
    debrisParticles = [];
    flyingParts.forEach((fp) => {
      scene.remove(fp.mesh);
    });
    flyingParts = [];
    skidPool.forEach((s) => {
      s.mesh.visible = false;
      s.life = 0;
    });
    smokePool.forEach((sm) => {
      sm.mesh.visible = false;
      sm.life = 0;
    });
    state.hadPrevSkidPos = false;
    state.slipIntensity = 0;
    hideAllNpcHeadlightBeams();
  }

  function triggerGameOver(reason: 'bus' | 'battery' | 'crowd'): void {
    state.mode = 'GAMEOVER';
    state.gameOverReason = reason;
    state.analog.steer = 0;
    state.analog.gas = 0;
    state.analog.brake = 0;
    state.analog.boost = false;
    state.analog.footX = 0;
    state.analog.footY = 0;
    state.analog.footSprint = false;
    AudioFX.updateEngine(0, null, false);
    AudioFX.updateTrafficEngines({
      active: false,
      inQuietOrOpenVehicle: true,
      entries: {},
    });
    AudioFX.updateRain(0, false);
    AudioFX.updateAmbience({
      active: false,
      absSpeed: 0,
      insideCampus: false,
      nightFactor: 0,
      loadShedding: false,
      inVehicle: false,
    });
    AudioFX.playGameOver();

    if (state.loss > state.bestLoss) {
      state.bestLoss = state.loss;
      try {
        localStorage.setItem(STORAGE_KEY, String(state.bestLoss));
      } catch {
        // ignore storage errors
      }
    }
    emitHud(true);
  }

  function finishEnterVehicle(
    v: DrivableVehicle,
    wasMovingTraffic: boolean,
    fromDoorSequence: boolean
  ): void {
    const dz = -v.z;
    v.z = 0;
    shiftWorldZ(dz, v);

    state.activeVehicle = v;
    state.activeSeatIndex = 0;
    state.autoDriverEnabled = false;
    state.doorManualOpen = false;
    syncVehicleHeadlightLenses(v, state.headlightsOn);
    state.playerX = v.x;
    state.playerHeading = v.heading;
    state.speed = 0;
    state.velX = 0;
    state.velZ = 0;
    state.smoothGas = 0;
    state.smoothBrake = 0;
    state.wasHeavyBraking = false;
    state.steerAngle = 0;
    state.pitch = 0;
    state.pitchVel = 0;
    state.roll = 0;
    state.rollVel = 0;
    state.heave = 0;
    state.heaveVel = 0;
    state.yawVel = 0;
    state.wallScrapeCooldown = 0;
    state.fpImpactX = 0;
    state.fpImpactY = 0;
    state.fpImpactZ = 0;
    state.fpImpactVelX = 0;
    state.fpImpactVelY = 0;
    state.fpImpactVelZ = 0;
    state.orbitYaw = 0;
    state.orbitPitch = 0;
    state.smoothOrbitYaw = 0;
    state.smoothOrbitPitch = 0;
    state.analog.footX = 0;
    state.analog.footY = 0;
    state.analog.footSprint = false;

    playerAvatar.visible = false;
    v.mesh.rotation.z = 0;
    v.mesh.rotation.x = 0;
    v.mesh.position.y = getSurfaceY(v.x);
    if (v.kind === 'rickshaw') {
      playerDriverGroup.visible = true;
    } else if (v.kind === 'moto') {
      v.mesh.children.forEach((c) => {
        if (c.userData?.isRider) c.visible = true;
      });
    }

    if (fromDoorSequence) {
      v.mesh.userData.doorTarget = 0;
      AudioFX.playDoor(isBusKind(v.kind), false);
      if (v.kind !== 'rickshaw') {
        AudioFX.playEngineStart(v.kind);
      }
      if (isBusKind(v.kind)) {
        callbacks.onToast(
          `🚌 দরজা খুলে ${v.name}-এ উঠলেন! 🪑 "সিট" বাটনে যেকোনো সিটে বসুন`,
          '#ffd000'
        );
      } else {
        callbacks.onToast(`🚚 দরজা খুলে ${v.name}-এ উঠলেন! চালাতে W / ↑ চাপুন`, '#ffd000');
      }
      void wasMovingTraffic;
    } else {
      AudioFX.playEngineStart(v.kind);
      callbacks.onToast(`🚘 ${v.name}-এ উঠলেন! চালাতে W / ↑ চাপুন!`, '#ffd000');
    }
    emitHud(true);
  }

  function finishExitVehicle(v: DrivableVehicle, fromDoorSequence: boolean, laidDownSide = 0): void {
    syncVehicleHeadlightLenses(v, false);
    state.headlightsOn = false;
    playerHeadlightSpot.intensity = 0;
    headlightBeam.visible = false;
    activeVehicleBeam.visible = false;
    activeRoadLightPool.visible = false;
    v.mesh.visible = true;
    v.x = state.playerX;
    v.z = 0;
    v.heading = state.playerHeading;
    const baseY = getSurfaceY(v.x);
    const layTilt = laidDownSide !== 0 ? laidDownSide * 1.40 : 0;
    const layLift = laidDownSide !== 0 ? Math.abs(Math.sin(layTilt)) * (v.halfW * 0.92) : 0;
    v.mesh.position.set(v.x, baseY + layLift, 0);
    v.mesh.rotation.order = 'YXZ';
    v.mesh.rotation.y = v.heading;
    v.mesh.rotation.x = 0;
    v.mesh.rotation.z = layTilt;

    if (v.kind === 'rickshaw') {
      playerDriverGroup.visible = false;
    } else if (v.kind === 'moto') {
      v.mesh.children.forEach((c) => {
        if (c.userData?.isRider) c.visible = false;
      });
    }

    // Buses disembark out the front-left passenger door; other vehicles step out driver side
    const sideSign = isBusKind(v.kind) ? -1 : 1;
    const stepDist = v.halfW + 1.15;
    const stepFwd = isBusKind(v.kind) ? Math.max(0, v.halfL - 0.85) : 0;
    const stepX =
      Math.cos(v.heading) * stepDist * sideSign - Math.sin(v.heading) * stepFwd;
    const stepZ =
      -Math.sin(v.heading) * stepDist * sideSign - Math.cos(v.heading) * stepFwd;

    state.activeVehicle = null;
    state.activeSeatIndex = 0;
    state.autoDriverEnabled = false;
    state.doorManualOpen = false;
    state.speed = 0;
    state.velX = 0;
    state.velZ = 0;
    state.smoothGas = 0;
    state.smoothBrake = 0;
    state.wasHeavyBraking = false;
    state.steerAngle = 0;
    state.pitch = 0;
    state.pitchVel = 0;
    state.roll = 0;
    state.rollVel = 0;
    state.heave = 0;
    state.heaveVel = 0;
    state.yawVel = 0;
    state.wallScrapeCooldown = 0;
    state.fpImpactX = 0;
    state.fpImpactY = 0;
    state.fpImpactZ = 0;
    state.fpImpactVelX = 0;
    state.fpImpactVelY = 0;
    state.fpImpactVelZ = 0;
    state.orbitYaw = 0;
    state.orbitPitch = 0;
    state.smoothOrbitYaw = 0;
    state.smoothOrbitPitch = 0;
    state.analog.steer = 0;
    state.analog.gas = 0;
    state.analog.brake = 0;
    state.analog.boost = false;
    state.analog.footX = 0;
    state.analog.footY = 0;
    state.analog.footSprint = false;
    state.playerX = Math.max(-(ROAD_HALF_W + 2.6), v.x + stepX);
    shiftWorldZ(-stepZ, null);

    playerAvatar.position.set(state.playerX, getSurfaceY(state.playerX), 0);
    playerAvatar.rotation.y = state.playerHeading;
    playerAvatar.visible = true;

    if (laidDownSide !== 0) {
      callbacks.onToast('🏍️ ধাক্কায় বাইক থেকে ছিটকে পড়েছেন! কাছে গিয়ে আবার উঠুন', '#f97316');
    } else if (fromDoorSequence) {
      v.mesh.userData.doorTarget = 0;
      AudioFX.playDoor(isBusKind(v.kind), false);
      callbacks.onToast(`🚶 ${v.name} থেকে নামলেন! বামে ড্র্যাগ করে হাঁটুন, ডানে ঘুরুন`, '#6effbe');
    } else {
      AudioFX.playCharge();
      callbacks.onToast(`🚶 ${v.name} থেকে নামলেন! বামে ড্র্যাগ করে হাঁটুন, ডানে ঘুরুন`, '#6effbe');
    }
    emitHud(true);
  }

  function toggleEnterExitVehicle(): void {
    if (state.mode !== 'PLAYING' || state.boardingAnim) return;

    if (state.activeVehicle) {
      const v = state.activeVehicle;
      if (hasVehicleDoor(v.kind)) {
        v.mesh.userData.doorTarget = 1;
        state.doorManualOpen = true;
        AudioFX.playDoor(isBusKind(v.kind), true);
        state.boardingAnim = {
          phase: 'opening_exit',
          timer: 0.36,
          targetVehicle: v,
          isBus: isBusKind(v.kind),
          wasMovingTraffic: false,
        };
        emitHud(true);
        return;
      }
      finishExitVehicle(v, false);
    } else {
      const target = findNearestEnterableVehicle();
      if (!target) {
        callbacks.onToast('🚶 কাছাকাছি কোনো যানবাহন নেই!', '#fca5a5');
        return;
      }

      let v: DrivableVehicle;
      let wasMovingTraffic = false;
      if (target.source === 'world' && target.vehicle) {
        v = target.vehicle;
        if (v.kind === 'moto') {
          v.mesh.children.forEach((c) => {
            if (c.userData?.isRider) c.visible = true;
          });
        }
      } else if (target.entity && typeof target.index === 'number') {
        const e = target.entity;
        wasMovingTraffic = Math.abs(e.currentSpeed) > 1.5;
        trafficEntities.splice(target.index, 1);
        v = convertTrafficToDrivable(e);
        drivableVehicles.push(v);
      } else {
        return;
      }

      if (hasVehicleDoor(v.kind)) {
        v.mesh.userData.doorTarget = 1;
        AudioFX.playDoor(isBusKind(v.kind), true);
        state.boardingAnim = {
          phase: 'opening_enter',
          timer: 0.45,
          targetVehicle: v,
          isBus: isBusKind(v.kind),
          wasMovingTraffic,
        };
        callbacks.onToast(
          isBusKind(v.kind) ? '🚪 বাসের দরজা খুলছে...' : '🚪 ট্রাকের দরজা খুলছে...',
          '#fde047'
        );
        emitHud(true);
        return;
      }

      finishEnterVehicle(v, wasMovingTraffic, false);
    }
  }

  function startGame(): void {
    AudioFX.init();
    clearDynamicEntities();

    state.mode = 'PLAYING';
    state.gameOverReason = null;
    state.loss = 0;
    state.combo = 1;
    state.comboTimer = 0;
    state.battery = 100;
    state.crowdChase = 0;
    state.speed = 0;
    state.playerX = -2.8;
    state.playerHeading = 0;
    state.camHeading = 0;
    state.orbitYaw = 0;
    state.orbitPitch = 0;
    state.smoothOrbitYaw = 0;
    state.smoothOrbitPitch = 0;
    state.camZoom = 1;
    state.smoothCamZoom = 1;
    state.fpZoom = 1;
    state.smoothFpZoom = 1;
    state.lookBackHeld = false;
    state.smoothLookBackYaw = 0;
    state.steerAngle = 0;
    state.velX = 0;
    state.velZ = 0;
    state.smoothGas = 0;
    state.smoothBrake = 0;
    state.wasHeavyBraking = false;
    state.pitch = 0;
    state.pitchVel = 0;
    state.roll = 0;
    state.rollVel = 0;
    state.heave = 0;
    state.heaveVel = 0;
    state.yawVel = 0;
    state.wallScrapeCooldown = 0;
    state.fpImpactX = 0;
    state.fpImpactY = 0;
    state.fpImpactZ = 0;
    state.fpImpactVelX = 0;
    state.fpImpactVelY = 0;
    state.fpImpactVelZ = 0;
    state.wasOnFootpath = false;
    state.tireSlipTimer = 0;
    state.slipIntensity = 0;
    state.hadPrevSkidPos = false;
    state.camLag = 0;
    state.distance = 0;
    state.trafficSpawnTimer = 0.8;
    state.padSpawnTimer = 6.5;
    state.passengerSpawnTimer = 2.0;
    state.roadEventTimer = 11.0;
    state.bombCooldown = 0;
    state.loadSheddingTimer = 0;
    state.dayTime = 0.47;
    state.lastDayTime = 0.47;
    state.dayCount = 1;
    state.dailyForecast = 'mixed';
    state.weather = 'partly_cloudy';
    state.weatherTimer = 22;
    state.sunOcclusion = 0;
    state.weatherToastCooldown = 0;
    snapWeatherInputs('partly_cloudy');
    state.rainIntensity = 0;
    state.lightningFlash = 0;
    state.lightningTimer = 4.5;
    state.shakeTimer = 0;
    state.activeSeatIndex = 0;
    state.autoDriverEnabled = false;
    state.doorManualOpen = false;
    state.headlightsOn = false;
    state.nightCount = -1;
    state.wasInNight = false;
    state.boardingAnim = null;
    state.analog.steer = 0;
    state.analog.gas = 0;
    state.analog.brake = 0;
    state.analog.boost = false;
    state.analog.footX = 0;
    state.analog.footY = 0;
    state.analog.footSprint = false;
    rainLines.visible = false;
    playerHeadlightSpot.intensity = 0;
    headlightBeam.visible = false;
    activeVehicleBeam.visible = false;
    activeRoadLightPool.visible = false;
    if (roadMeshMat) roadMeshMat.color.setHex(0xffffff);
    AudioFX.updateRain(0, false);
    applySkyAndLighting(performance.now() * 0.001, 0);

    if (justCampusGroup) justCampusGroup.position.z = -34;
    syncCampusOverlapVisibility();
    createDrivableVehicles();
    if (state.activeVehicle) {
      syncVehicleHeadlightLenses(state.activeVehicle, false);
    }

    // Seed initial waiting passengers along the roadside
    spawnWaitingPassenger(-38);
    spawnWaitingPassenger(-78);

    callbacks.onToast('⬆️ "গ্যাস" বা W চেপে চলুন — F চেপে যেকোনো গাড়িতে উঠুন!', '#6effbe');
    emitHud(true);
  }

  function togglePause(): void {
    if (state.mode === 'PLAYING') {
      state.mode = 'PAUSED';
      state.analog.steer = 0;
      state.analog.gas = 0;
      state.analog.brake = 0;
      state.analog.boost = false;
      state.analog.footX = 0;
      state.analog.footY = 0;
      state.analog.footSprint = false;
      AudioFX.updateEngine(0, null, false);
      AudioFX.updateTrafficEngines({
        active: false,
        inQuietOrOpenVehicle: true,
        entries: {},
      });
      AudioFX.updateRain(0, false);
      AudioFX.updateAmbience({
        active: false,
        absSpeed: 0,
        insideCampus: false,
        nightFactor: 0,
        loadShedding: false,
        inVehicle: false,
      });
      emitHud(true);
    } else if (state.mode === 'PAUSED') {
      state.mode = 'PLAYING';
      emitHud(true);
    }
  }

  function triggerSoundBomb(): void {
    if (state.mode !== 'PLAYING' || state.bombCooldown > 0) return;
    state.bombCooldown = 2.2;
    AudioFX.playSoundBomb(state.activeVehicle?.kind);
    const line = SOUND_BOMB_LINES[Math.floor(Math.random() * SOUND_BOMB_LINES.length)];
    callbacks.onToast(line, '#ff77cc');

    trafficEntities.forEach((e) => {
      if (e.damaged || e.isBrokenDown) return;
      if (e.z > -44 && e.z < 8) {
        if (!e.lethal && !e.isVip) {
          // Small vehicles (CNG, bike, private car) panic & yield toward edge!
          e.aiState = 'YIELD_TO_PLAYER';
          e.yieldTimer = 1.8;
          e.targetX = Math.max(
            -ROAD_HALF_W + e.halfW + 0.22,
            Math.min(ROAD_HALF_W - e.halfW - 0.22, e.x + (e.x >= state.playerX ? 2.1 : -2.1))
          );
        } else if (e.lethal) {
          // Local bus & heavy truck refuse to budge — flash dipper & counter-honk!
          e.dipperTimer = 0.55;
          const spBomb = getSpatialAudio(e.x, e.z);
          AudioFX.playTrafficHorn(
            e.type === 'truck' ? 'truck' : 'bus',
            spBomb.distanceM,
            spBomb.pan,
            spBomb.fwdRatio
          );
        }
      }
    });
  }

  function cycleCameraMode(): void {
    state.camMode = (state.camMode + 1) % 3;
    state.orbitYaw = 0;
    state.orbitPitch = 0;
    state.smoothOrbitYaw = 0;
    state.smoothOrbitPitch = 0;
    state.fpHeadYaw = 0;
    state.fpHeadSway = 0;
    state.lookBackHeld = false;
    state.smoothLookBackYaw = 0;
    emitHud(true);
  }

  function resetCameraView(): void {
    state.orbitYaw = 0;
    state.orbitPitch = 0;
    state.camZoom = 1;
    state.fpZoom = 1;
    state.lookBackHeld = false;
    state.lastCamInputTime = performance.now();
    emitHud(true);
  }

  function setLookBack(active: boolean): void {
    state.lookBackHeld = active;
    state.lastCamInputTime = performance.now();
  }

  function cycleTimeWeather(): void {
    // Cycle smoothly through Noon, Sunset/Dusk, Starry Night & Morning on the 24h clock
    const presets: Array<{ dayTime: number; toast: string; color: string }> = [
      { dayTime: 0.51, toast: '☀️ দুপুর — সূর্যের রোদ ও খোলা আকাশ', color: '#fde047' },
      { dayTime: 0.742, toast: '🌆 সন্ধ্যা — গোধূলি ও সূর্যাস্তের আকাশ', color: '#fb923c' },
      { dayTime: 0.89, toast: '🌙 রাত — তারাভরা আকাশ ও চাঁদের আলো', color: '#93c5fd' },
      { dayTime: 0.265, toast: '🌅 সকাল — ভোরের মিষ্টি রোদ ও হালকা কুয়াশা', color: '#6effbe' },
    ];
    const currentPhase = getTimeInfo(state.dayTime).phase;
    let nextIdx = 0;
    if (currentPhase === 'day') nextIdx = 1;
    else if (currentPhase === 'dusk') nextIdx = 2;
    else if (currentPhase === 'night') nextIdx = 3;
    else nextIdx = 0;

    const p = presets[nextIdx];
    state.dayTime = p.dayTime;
    state.lastDayTime = p.dayTime;
    // Wrapping from Night to Morning advances to a new day with fresh weather personality
    if (nextIdx === 3) {
      state.dayCount += 1;
      state.dailyForecast = pickDailyForecast();
      state.weather = pickNextWeatherForTime(p.dayTime, state.dailyForecast);
    } else if (nextIdx === 2 && state.weather === 'heatwave') {
      state.weather = 'partly_cloudy';
    }
    state.weatherTimer = 22 + Math.random() * 16;
    snapWeatherInputs(state.weather);
    state.rainIntensity = 0;
    state.lightningFlash = 0;
    rainLines.visible = false;
    AudioFX.updateRain(0, false);
    const nowSec = performance.now() * 0.001;
    applySkyAndLighting(nowSec, 0);
    for (let i = 0; i < trafficEntities.length; i++) {
      updateTrafficLightEffects(trafficEntities[i], 0, nowSec);
    }
    const nightCycleIdx = state.nightCount < 0 ? 0 : ((state.nightCount % 3) + 3) % 3;
    const weatherSuffix = ` · ${getWeatherLabel(state.weather)}`;
    const toastMsg =
      (nextIdx === 2 && nightCycleIdx === 2
        ? '🌙 রাত — তারাভরা নিঝুম রাতের আকাশ'
        : p.toast) + weatherSuffix;
    callbacks.onToast(toastMsg, p.color);
    emitHud(true);
  }

  function syncVehicleHeadlightLenses(v: DrivableVehicle | null, on: boolean): void {
    if (!v) return;
    v.mesh.traverse((child) => {
      if (!(child instanceof THREE.Mesh) || !child.userData?.isHeadlight) return;
      if (child.userData.broken) return;
      const mat = child.material as THREE.MeshBasicMaterial;
      if (!mat?.color) return;
      if (typeof child.userData.origLightHex !== 'number') {
        child.userData.origLightHex = mat.color.getHex();
      }
      if (on) {
        mat.color.setHex(mat.map ? 0xffffff : 0xfff6bf);
      } else {
        mat.color.setHex(0x64748b);
      }
    });
  }

  function toggleHeadlights(): void {
    if (state.mode !== 'PLAYING') return;
    if (!state.activeVehicle) {
      callbacks.onToast('💡 গাড়িতে উঠে হেডলাইট অন করুন!', '#e2c275');
      return;
    }
    state.headlightsOn = !state.headlightsOn;
    syncVehicleHeadlightLenses(state.activeVehicle, state.headlightsOn);
    callbacks.onToast(
      state.headlightsOn ? '💡 হেডলাইট অন করা হয়েছে' : 'হেডলাইট অফ করা হয়েছে',
      state.headlightsOn ? '#fef08a' : '#94a3b8'
    );
    emitHud(true);
  }

  function toggleSound(): void {
    AudioFX.enabled = !AudioFX.enabled;
    if (!AudioFX.enabled) {
      AudioFX.updateEngine(0, null, false);
      AudioFX.updateTrafficEngines({
        active: false,
        inQuietOrOpenVehicle: true,
        entries: {},
      });
      AudioFX.updateRain(0, false);
      AudioFX.updateAmbience({
        active: false,
        absSpeed: 0,
        insideCampus: false,
        nightFactor: 0,
        loadShedding: false,
        inVehicle: false,
      });
    }
    emitHud(true);
  }

  function setKeyControl(key: KeyControlName, pressed: boolean): void {
    state.keys[key] = pressed;
  }

  function setAnalogControl(patch: Partial<AnalogControls>): void {
    if (typeof patch.steer === 'number') {
      state.analog.steer = Math.max(-1, Math.min(1, patch.steer));
    }
    if (typeof patch.gas === 'number') {
      state.analog.gas = Math.max(0, Math.min(1, patch.gas));
    }
    if (typeof patch.brake === 'number') {
      state.analog.brake = Math.max(0, Math.min(1, patch.brake));
    }
    if (typeof patch.boost === 'boolean') {
      state.analog.boost = patch.boost;
    }
    if (typeof patch.footX === 'number') {
      state.analog.footX = Math.max(-1, Math.min(1, patch.footX));
    }
    if (typeof patch.footY === 'number') {
      state.analog.footY = Math.max(-1, Math.min(1, patch.footY));
    }
    if (typeof patch.footSprint === 'boolean') {
      state.analog.footSprint = patch.footSprint;
    }
  }

  function saveSeatOffset(): void {
    try {
      localStorage.setItem(SEAT_STORAGE_KEY, JSON.stringify(state.seatOffset));
    } catch {
      // ignore storage errors
    }
  }

  function setSeatOffset(patch: Partial<SeatOffset>): void {
    if (typeof patch.x === 'number') {
      state.seatOffset.x = Math.round(Math.max(-0.28, Math.min(0.28, patch.x)) * 100) / 100;
    }
    if (typeof patch.y === 'number') {
      state.seatOffset.y = Math.round(Math.max(-0.18, Math.min(0.22, patch.y)) * 100) / 100;
    }
    if (typeof patch.z === 'number') {
      state.seatOffset.z = Math.round(Math.max(-0.25, Math.min(0.25, patch.z)) * 100) / 100;
    }
    saveSeatOffset();
    emitHud(true);
  }

  function resetSeatOffset(): void {
    state.seatOffset.x = 0;
    state.seatOffset.y = 0;
    state.seatOffset.z = 0;
    saveSeatOffset();
    callbacks.onToast('🪑 সিটের পজিশন রিসেট হয়েছে', '#38bdf8');
    emitHud(true);
  }

  function setActiveSeat(index: number): void {
    const v = state.activeVehicle;
    if (!v || state.mode !== 'PLAYING') return;
    const seats = cockpitManager.getSeats(v.kind);
    if (seats.length === 0) return;
    const clamped = Math.max(0, Math.min(seats.length - 1, index));
    state.activeSeatIndex = clamped;
    const seat = seats[clamped];

    // Automatically open interior cockpit view so the player experiences the chosen seat directly
    if (state.camMode !== 2) {
      state.camMode = 2;
    }
    state.orbitYaw = 0;
    state.orbitPitch = 0;
    state.smoothOrbitYaw = 0;
    state.smoothOrbitPitch = 0;

    if (seat.isDriver) {
      state.autoDriverEnabled = false;
      callbacks.onToast(`🛞 ${seat.label}-এ বসলেন — এখন আপনি চালাচ্ছেন`, '#6effbe');
    } else {
      if (isBusKind(v.kind) && Math.abs(state.speed) > 1.5) {
        state.autoDriverEnabled = true;
      }
      callbacks.onToast(
        `🪑 ${seat.label}-এ বসলেন${state.autoDriverEnabled ? ' (অটো ড্রাইভার চালু)' : ''}`,
        '#ffd000'
      );
    }
    emitHud(true);
  }

  function toggleAutoDriver(): void {
    const v = state.activeVehicle;
    if (!v || state.mode !== 'PLAYING') return;
    const seats = cockpitManager.getSeats(v.kind);
    const currentSeat = seats[Math.max(0, Math.min(seats.length - 1, state.activeSeatIndex))];
    if (currentSeat?.isDriver) {
      // If currently driving, move to first passenger seat and turn on auto-driver
      if (seats.length > 1) {
        state.activeSeatIndex = 1;
        state.camMode = 2;
        state.autoDriverEnabled = true;
        callbacks.onToast(`🧑‍✈️ অটো ড্রাইভার চালু! ${seats[1].label}-এ বসে যাত্রা করুন`, '#6effbe');
      }
    } else {
      state.autoDriverEnabled = !state.autoDriverEnabled;
      callbacks.onToast(
        state.autoDriverEnabled ? '🧑‍✈️ অটো ড্রাইভার বাস চালাচ্ছে' : '🛑 অটো ড্রাইভার থামানো হলো',
        state.autoDriverEnabled ? '#6effbe' : '#fde047'
      );
    }
    emitHud(true);
  }

  function toggleVehicleDoor(): void {
    const v = state.activeVehicle;
    if (!v || !hasVehicleDoor(v.kind) || state.boardingAnim) return;
    state.doorManualOpen = !state.doorManualOpen;
    v.mesh.userData.doorTarget = state.doorManualOpen ? 1 : 0;
    AudioFX.playDoor(isBusKind(v.kind), state.doorManualOpen);
    callbacks.onToast(
      state.doorManualOpen ? '🚪 দরজা খোলা হলো' : '🚪 দরজা বন্ধ করা হলো',
      '#fde047'
    );
    emitHud(true);
  }

  // -------------------------------------------------------------------------
  // MAIN GAMEPLAY UPDATE LOOP
  // -------------------------------------------------------------------------
  function updateGame(dt: number): void {
    if (state.mode !== 'PLAYING') return;
    const nowSec = performance.now() * 0.001;
    if (state.wallScrapeCooldown > 0) {
      state.wallScrapeCooldown = Math.max(0, state.wallScrapeCooldown - dt);
    }

    // Handle smooth bus/truck door boarding & exiting sequence
    if (state.boardingAnim) {
      const anim = state.boardingAnim;
      anim.timer -= dt;
      updateVehicleDoors(anim.targetVehicle.mesh, 1, dt);

      if (anim.phase === 'opening_enter') {
        const tv = anim.targetVehicle;
        const doorLocalX = anim.isBus ? -(tv.halfW + 0.55) : tv.halfW + 0.55;
        const doorLocalZ = anim.isBus ? -(tv.halfL - 0.85) : -2.42;
        const cosH = Math.cos(tv.heading);
        const sinH = Math.sin(tv.heading);
        const targetX = tv.x + doorLocalX * cosH + doorLocalZ * sinH;
        const targetZ = tv.z - doorLocalX * sinH + doorLocalZ * cosH;
        const dx = targetX - state.playerX;
        const dz = targetZ;
        const dist = Math.hypot(dx, dz);
        const groundSurfY = getSurfaceY(state.playerX);
        if (dist > 0.12) {
          const step = Math.min(dist, 5.2 * dt);
          state.playerX += (dx / dist) * step;
          playerAvatar.position.z += (dz / dist) * step;
          playerAvatar.rotation.y = Math.atan2(-dx, -dz);
          const prevWalkStep = Math.floor((state.walkCycle + Math.PI * 0.5) / Math.PI);
          state.walkCycle += 7.8 * dt;
          const nextWalkStep = Math.floor((state.walkCycle + Math.PI * 0.5) / Math.PI);
          if (nextWalkStep !== prevWalkStep) {
            AudioFX.playFootstep(Math.abs(state.playerX) > ROAD_HALF_W, false);
          }
          const strideBob = animateHumanLocomotion(avatarLimbs, state.walkCycle, 5.2, { dt });
          playerAvatar.position.y += (groundSurfY + strideBob - playerAvatar.position.y) * Math.min(1, 16 * dt);
        } else {
          const idleBob = animateHumanLocomotion(avatarLimbs, state.walkCycle, 0, {
            dt,
            idleTime: nowSec,
          });
          playerAvatar.position.y += (groundSurfY + idleBob - playerAvatar.position.y) * Math.min(1, 14 * dt);
        }
        playerAvatar.position.x = state.playerX;
        if (anim.timer <= 0) {
          playerAvatar.position.z = 0;
          state.boardingAnim = null;
          finishEnterVehicle(tv, anim.wasMovingTraffic, true);
          return;
        }
      } else if (anim.phase === 'opening_exit') {
        state.speed *= Math.exp(-6 * dt);
        state.velX *= Math.exp(-6 * dt);
        state.velZ *= Math.exp(-6 * dt);
        if (anim.timer <= 0) {
          const tv = anim.targetVehicle;
          state.boardingAnim = null;
          finishExitVehicle(tv, true);
          return;
        }
      }
    }

    // Animate doors on all parked/world buses & trucks cleanly
    for (let i = 0; i < drivableVehicles.length; i++) {
      const dv = drivableVehicles[i];
      if (!dv.mesh.userData?.doors) continue;
      if (state.boardingAnim && state.boardingAnim.targetVehicle === dv) continue;
      const targetDoor =
        dv === state.activeVehicle && state.doorManualOpen ? 1 : 0;
      updateVehicleDoors(dv.mesh, targetDoor, dt);
    }

    const v = state.activeVehicle;
    const onFoot = !v;
    const seats = v ? cockpitManager.getSeats(v.kind) : [];
    const activeSeat =
      seats.length > 0
        ? seats[Math.max(0, Math.min(seats.length - 1, state.activeSeatIndex))]
        : null;
    const isPassengerAutoDriving = Boolean(v && activeSeat && !activeSeat.isDriver);

    const keySteer = (state.keys.left ? 1 : 0) - (state.keys.right ? 1 : 0);
    let steerInput = keySteer !== 0 ? keySteer : state.analog.steer;
    let gasAmount = state.keys.gas ? 1 : state.analog.gas;
    let brakeAmount = state.keys.brake ? 1 : state.analog.brake;
    let boostActive = state.keys.boost || state.analog.boost;

    if (isPassengerAutoDriving && v) {
      steerInput = 0;
      gasAmount = 0;
      brakeAmount = 0;
      boostActive = false;

      if (state.autoDriverEnabled && !state.boardingAnim) {
        const goingForward = Math.cos(state.playerHeading) >= 0;
        const desiredHeading = goingForward ? 0 : Math.PI;
        const laneX = goingForward ? LANES_FORWARD[0] : LANES_ONCOMING[0];
        const dirSign = goingForward ? -1 : 1; // forward is -Z when heading ~ 0

        // Scan ahead for traffic to brake smoothly
        let minAheadGap = 999;
        for (let ti = 0; ti < trafficEntities.length; ti++) {
          const other = trafficEntities[ti];
          const relZ = (other.z - 0) * dirSign;
          if (relZ > 0 && relZ < 42 && Math.abs(other.x - state.playerX) < v.halfW + other.halfW + 0.9) {
            const gap = relZ - v.halfL - other.halfL;
            if (gap < minAheadGap) minAheadGap = gap;
          }
        }

        if (minAheadGap < 10.5) {
          brakeAmount = 0.85;
        } else if (minAheadGap < 22) {
          gasAmount = Math.abs(state.speed) < 5.5 ? 0.35 : 0;
        } else {
          gasAmount = Math.abs(state.speed) < v.maxSpeed * 0.72 ? 0.72 : 0;
        }

        const latErr = laneX - state.playerX;
        const targetHeading =
          desiredHeading + Math.max(-0.34, Math.min(0.34, -latErr * 0.085 * (goingForward ? 1 : -1)));
        let hErr = targetHeading - state.playerHeading;
        while (hErr > Math.PI) hErr -= Math.PI * 2;
        while (hErr < -Math.PI) hErr += Math.PI * 2;
        steerInput = Math.max(-1, Math.min(1, hErr * 2.4));
      }
    }

    let vx = 0;
    let scrollZ = 0;
    let longAccel = 0;
    let latAccel = 0;
    let activeHeadlightFactor = 1;

    if (onFoot) {
      // Keyboard A/D turns character direction smoothly on foot
      if (keySteer !== 0) {
        state.playerHeading += keySteer * 2.8 * dt;
        if (state.playerHeading > Math.PI) state.playerHeading -= Math.PI * 2;
        if (state.playerHeading < -Math.PI) state.playerHeading += Math.PI * 2;
      }

      const touchMag = Math.hypot(state.analog.footX, state.analog.footY);
      let localRight = 0;
      let localFwd = 0;
      if (touchMag > 0.04) {
        localRight = state.analog.footX;
        localFwd = state.analog.footY;
      } else if (gasAmount > 0.08) {
        localFwd = gasAmount;
      } else if (brakeAmount > 0.08) {
        localFwd = -brakeAmount * 0.68;
      }

      const normLen = Math.hypot(localRight, localFwd);
      if (normLen > 1) {
        localRight /= normLen;
        localFwd /= normLen;
      }

      const isSprinting = Boolean(state.analog.footSprint || boostActive);
      const walkMax = isSprinting ? 9.4 : 5.8;
      const fwdFactor = localFwd < 0 ? localFwd * 0.68 : localFwd;

      const fwdX = -Math.sin(state.playerHeading);
      const fwdZ = -Math.cos(state.playerHeading);
      const rightX = Math.cos(state.playerHeading);
      const rightZ = -Math.sin(state.playerHeading);

      const targetVx = (fwdX * fwdFactor + rightX * localRight * 0.85) * walkMax;
      const targetVz = (fwdZ * fwdFactor + rightZ * localRight * 0.85) * walkMax;
      const moveLerp = 1 - Math.exp(-(normLen > 0.04 ? 15 : 22) * dt);

      state.velX += (targetVx - state.velX) * moveLerp;
      state.velZ += (targetVz - state.velZ) * moveLerp;
      if (normLen <= 0.04 && Math.hypot(state.velX, state.velZ) < 0.08) {
        state.velX = 0;
        state.velZ = 0;
      }

      vx = state.velX;
      scrollZ = -state.velZ * dt;
      const magSpeed = Math.hypot(state.velX, state.velZ);
      state.speed = localFwd < -0.15 && Math.abs(localFwd) >= Math.abs(localRight) ? -magSpeed : magSpeed;
      AudioFX.updateEngine(0, null, false);
    } else {
      const activeWheels =
        v.kind === 'rickshaw'
          ? playerWheels
          : ((v.mesh.userData?.wheels as THREE.Group[] | undefined) ?? []);
      computeVehicleHandlingEffects(
        v.mesh,
        activeWheels,
        v.kind,
        state.speed,
        state.distance,
        nowSec,
        _handlingEffects
      );
      activeHeadlightFactor = _handlingEffects.headlightFactor;

      const fwdX = -Math.sin(state.playerHeading);
      const fwdZ = -Math.cos(state.playerHeading);
      const rightX = Math.cos(state.playerHeading);
      const rightZ = -Math.sin(state.playerHeading);

      let forwardVel = state.velX * fwdX + state.velZ * fwdZ;
      let lateralVel = state.velX * rightX + state.velZ * rightZ;

      const maxNormalSpeed = v.maxSpeed * _handlingEffects.maxSpeedMultiplier;
      const maxReverseSpeed = v.maxReverse;
      const canRun = !v.usesBattery || state.battery > 0;
      const prevForwardVel = forwardVel;

      // Crisp, responsive pedal input smoothing (no gear or clutch delay)
      const gasPressed = gasAmount > 0.06 || boostActive;
      const targetGas = boostActive ? Math.max(gasAmount, 1) : gasAmount;
      const gasLerp = 1 - Math.exp(-(targetGas > state.smoothGas ? 22 : 28) * dt);
      state.smoothGas += (targetGas - state.smoothGas) * gasLerp;

      const brakeLerp = 1 - Math.exp(-(brakeAmount > state.smoothBrake ? 24 : 28) * dt);
      state.smoothBrake += (brakeAmount - state.smoothBrake) * brakeLerp;

      const effGas = state.smoothGas;
      const effBrake = state.smoothBrake;
      const isBraking = brakeAmount > 0.08 || effBrake > 0.08;

      const wetBrakeMult = 1 - state.rainIntensity * 0.18;
      const ONE_KMH_PER_SEC = 1 / 3.6; // Real-world inertia coast: ~1 km/h slower per second

      if (isBraking) {
        if (forwardVel > 0.4) {
          const speedBrakeCurve = 0.88 + 0.34 * Math.min(1, forwardVel / 18);
          forwardVel = Math.max(0, forwardVel - v.brakeForce * effBrake * speedBrakeCurve * wetBrakeMult * dt);
          if (v.isHeavy && forwardVel > 3.5 && effBrake > 0.4) {
            state.wasHeavyBraking = true;
          }
        } else if (canRun && brakeAmount > 0.08) {
          forwardVel = Math.max(maxReverseSpeed * effBrake, forwardVel - v.accel * 0.78 * effBrake * dt);
        }
      } else {
        if (state.wasHeavyBraking && v.isHeavy) {
          AudioFX.playAirBrake(0.8, v.kind === 'truck');
          state.wasHeavyBraking = false;
        }
        if (boostActive && (!v.usesBattery || state.battery > 4)) {
          const boostTop = maxNormalSpeed * 1.24;
          const speedRatio = Math.max(0.18, 1 - Math.abs(forwardVel) / (boostTop * 1.06));
          const launchSmooth = v.isHeavy ? 0.76 + 0.24 * Math.min(1, Math.max(0, forwardVel) / 3.2) : 1.0;
          if (forwardVel < boostTop) {
            forwardVel = Math.min(
              boostTop,
              forwardVel + v.accel * effGas * 1.25 * launchSmooth * (0.58 + 0.42 * speedRatio) * dt
            );
          }
          if (v.usesBattery) state.battery = Math.max(0, state.battery - 1.85 * dt);
        } else if (gasPressed && effGas > 0.06 && canRun) {
          if (forwardVel < -0.4) {
            forwardVel = Math.min(0, forwardVel + v.brakeForce * effGas * dt);
          } else {
            const targetTop = maxNormalSpeed * (0.28 + 0.72 * effGas);
            const speedRatio = Math.max(0.16, 1 - Math.abs(forwardVel) / maxNormalSpeed);
            const launchSmooth = v.isHeavy
              ? 0.76 + 0.24 * Math.min(1, Math.max(0, forwardVel) / 3.2)
              : 0.88 + 0.12 * Math.min(1, Math.max(0, forwardVel) / 2.0);
            if (forwardVel < targetTop) {
              forwardVel = Math.min(
                targetTop,
                forwardVel + v.accel * effGas * launchSmooth * (0.58 + 0.42 * speedRatio) * dt
              );
            } else if (forwardVel > 0) {
              // Preserve inertia when easing off gas: coast down gently by 1 km/h per second
              forwardVel = Math.max(0, forwardVel - ONE_KMH_PER_SEC * dt);
            }
          }
        } else {
          // Pure inertia coasting when accelerator is released: drops smoothly by 1 km/h per second down to 0
          if (forwardVel > 0) {
            forwardVel = Math.max(0, forwardVel - ONE_KMH_PER_SEC * dt);
          } else if (forwardVel < 0) {
            forwardVel = Math.min(0, forwardVel + ONE_KMH_PER_SEC * 1.8 * dt);
          }
        }
      }

      longAccel = (forwardVel - prevForwardVel) / Math.max(0.005, dt);

      const speedMag = Math.abs(forwardVel);
      const steerSpeed = v.steerSpeed || 7.5;
      const highSpeedSteerScale = 1 / (1 + speedMag * (v.isHeavy ? 0.015 : 0.022));
      const effectiveSteerSpeed = steerSpeed * (0.58 + 0.42 * highSpeedSteerScale);
      if (steerInput !== 0) {
        const sameDir = steerInput * state.steerAngle >= 0;
        const turnRateScale = sameDir ? 1.05 : 1.75;
        state.steerAngle += (steerInput - state.steerAngle) * (1 - Math.exp(-effectiveSteerSpeed * turnRateScale * dt));
      } else {
        state.steerAngle += (0 - state.steerAngle) * (1 - Math.exp(-steerSpeed * 1.7 * dt));
      }

      const absSteer = Math.abs(state.steerAngle);
      const shapedSteer = Math.sign(state.steerAngle) * (0.54 * absSteer + 0.46 * absSteer * absSteer);

      // Apply damage module handling effects + speed-sensitive highway damping
      const lowSpeedFactor = Math.min(1, speedMag / 4.0);
      const highSpeedDamp =
        1 / (1 + speedMag * (v.isHeavy ? 0.022 : 0.024) + speedMag * speedMag * 0.00028);
      const moveDir = forwardVel >= -0.05 ? 1 : -1;
      const damageSteerNoise = _handlingEffects.steerPull + _handlingEffects.steerWobble;
      const yawRate =
        shapedSteer * moveDir * v.turnRate * lowSpeedFactor * highSpeedDamp +
        damageSteerNoise * moveDir;

      // Gentle road-heading stabilization when cruising nearly straight with no steering input
      let alignYaw = 0;
      if (
        !isPassengerAutoDriving &&
        Math.abs(steerInput) < 0.04 &&
        Math.abs(state.steerAngle) < 0.08 &&
        forwardVel > 4.2 &&
        Math.abs(state.playerX) <= ROAD_HALF_W + 2.5 &&
        Math.abs(_handlingEffects.steerPull) < 0.02
      ) {
        const roadAxis = Math.cos(state.playerHeading) >= 0 ? 0 : Math.PI;
        let roadErr = roadAxis - state.playerHeading;
        while (roadErr > Math.PI) roadErr -= Math.PI * 2;
        while (roadErr < -Math.PI) roadErr += Math.PI * 2;
        if (Math.abs(roadErr) > 0.002 && Math.abs(roadErr) < 0.13) {
          const taper = 1 - Math.abs(roadErr) / 0.13;
          alignYaw = roadErr * 2.1 * taper * Math.min(1, forwardVel / 14);
        }
      }

      state.playerHeading += (yawRate + alignYaw + state.yawVel) * dt;
      state.yawVel *= Math.exp(-5.2 * dt);
      if (Math.abs(state.yawVel) < 0.002) state.yawVel = 0;
      if (state.playerHeading > Math.PI) state.playerHeading -= Math.PI * 2;
      if (state.playerHeading < -Math.PI) state.playerHeading += Math.PI * 2;

      const onFootpathNow = Math.abs(state.playerX) > ROAD_HALF_W;
      const wetGripMult = 1 - state.rainIntensity * 0.26;
      const surfaceGrip = (onFootpathNow ? v.grip * 0.78 : v.grip) * wetGripMult * _handlingEffects.gripMultiplier;
      lateralVel *= Math.exp(-surfaceGrip * dt);

      const nFwdX = -Math.sin(state.playerHeading);
      const nFwdZ = -Math.cos(state.playerHeading);
      const nRightX = Math.cos(state.playerHeading);
      const nRightZ = -Math.sin(state.playerHeading);

      state.velX = nFwdX * forwardVel + nRightX * lateralVel;
      state.velZ = nFwdZ * forwardVel + nRightZ * lateralVel;
      state.speed = forwardVel;

      vx = state.velX;
      scrollZ = -state.velZ * dt;
      latAccel = yawRate * forwardVel;

      const rollSpeedRatio = Math.min(1.25, speedMag / Math.max(12, v.maxSpeed));
      const rollEngage =
        v.kind === 'moto'
          ? Math.max(0, Math.min(1, (speedMag - 2.0) / 8.5))
          : Math.max(0, (rollSpeedRatio - 0.2) / 0.75);
      const rollCurve = 0.35 * rollEngage + 0.65 * rollEngage * rollEngage;
      const rollSign = v.kind === 'moto' ? 1 : -1;
      const maxRollAngle = v.isHeavy ? 0.105 : v.kind === 'moto' ? 0.50 : 0.088;
      const motoSlipWobble =
        v.kind === 'moto' && state.slipIntensity > 0.22
          ? Math.sin(nowSec * 17) * (state.slipIntensity - 0.2) * 0.09
          : 0;
      const rawRoll =
        (v.kind === 'moto'
          ? rollSign * latAccel * v.rollFactor * (0.35 + 0.85 * rollCurve) + motoSlipWobble
          : rollSpeedRatio < 0.18
            ? 0
            : rollSign * latAccel * v.rollFactor * (0.3 + 0.95 * rollCurve)) +
        _handlingEffects.rollBias;

      const maxPitchClamp = v.kind === 'moto' ? 0.115 : 0.078;
      const targetPitch = Math.max(-maxPitchClamp, Math.min(maxPitchClamp, longAccel * v.pitchFactor * 0.96));
      const targetRoll = Math.max(-maxRollAngle, Math.min(maxRollAngle, rawRoll));

      // Balanced suspension damping (~0.70-0.78 critical): conveys real vehicle weight with one clean settle, no endless rocking
      const zeta = v.isHeavy ? 0.7 : 0.78;
      const rotDamp = Math.max(v.suspDamping, 2 * zeta * Math.sqrt(v.suspStiffness));
      const heaveDamp = Math.max(v.suspDamping, 2 * 0.82 * Math.sqrt(v.suspStiffness * 1.15));

      state.pitchVel += ((targetPitch - state.pitch) * v.suspStiffness - state.pitchVel * rotDamp) * dt;
      state.pitch += state.pitchVel * dt;

      state.rollVel += ((targetRoll - state.roll) * v.suspStiffness - state.rollVel * rotDamp) * dt;
      state.roll += state.rollVel * dt;

      if (onFootpathNow !== state.wasOnFootpath && speedMag > 2.5) {
        state.heaveVel += (onFootpathNow ? -1.8 : 1.3) * (v.isHeavy ? 0.75 : 1.0);
        state.pitchVel += onFootpathNow ? 0.38 : -0.28;
        AudioFX.playCurbThud();
        pulseHaptic(12);
      }
      state.wasOnFootpath = onFootpathNow;

      const bumpForce =
        (speedMag > 1.8
          ? Math.sin(state.distance * 0.6) * Math.min(1, speedMag / 16) * (onFootpathNow ? 1.85 : 0.42)
          : 0) + _handlingEffects.heaveShake;
      state.heaveVel += (-state.heave * v.suspStiffness * 1.15 - state.heaveVel * heaveDamp + bumpForce) * dt;
      state.heave = Math.max(-0.14, Math.min(0.14, state.heave + state.heaveVel * dt));

      // Hanging bumper scrapes sparks on the asphalt at high speed
      if (_handlingEffects.hangingBumperDrag > 0.04 && speedMag > 10.5 && Math.random() < dt * 7.5) {
        spawnSparks(state.playerX + nFwdX * v.halfL * 0.9, 0.12, nFwdZ * v.halfL * 0.9, 2);
      }

      const absLatVel = Math.abs(lateralVel);
      const absLatAccel = Math.abs(latAccel);
      const sharpCornering = speedMag > 13.5 && Math.abs(state.steerAngle) > 0.48;
      const latVelSlip = Math.max(0, (absLatVel - 2.35) / 3.4);
      const latAccelSlip = sharpCornering ? Math.max(0, (absLatAccel - 18.5) / 18.0) : 0;
      const brakeLockSlip =
        brakeAmount > 0.72 && forwardVel > 12.0
          ? Math.min(0.74, ((forwardVel - 12.0) / 11.0) * 0.74)
          : 0;
      state.slipIntensity = Math.min(1, Math.max(latVelSlip, latAccelSlip * 0.92, brakeLockSlip));

      state.exhaustTimer -= dt;
      if (state.exhaustTimer <= 0 && v.isHeavy && (gasAmount > 0.1 || boostActive) && speedMag > 1.0) {
        const rearX = state.playerX - nFwdX * (v.halfL + 0.25) - nRightX * 0.75;
        const rearZ = -nFwdZ * (v.halfL + 0.25) - nRightZ * 0.75;
        spawnExhaustOrDust(rearX, 0.55, rearZ, 0x334155, 0.26);
        state.exhaustTimer = 0.14;
      }

      AudioFX.updateEngine(speedMag, v, true, undefined, effGas);
    }

    const absSpeed = Math.abs(state.speed);
    const gateRelZ = justCampusGroup ? -justCampusGroup.position.z : 999;
    const insideCampus = state.playerX > ROAD_HALF_W + 4.2;

    if (v && v.usesBattery && absSpeed > 0.4) {
      const speedFactor = Math.min(1.25, 0.55 + absSpeed / Math.max(10, v.maxSpeed));
      const drainRate = (insideCampus ? 0.18 : 0.38) * speedFactor;
      state.battery = Math.max(0, state.battery - drainRate * dt);
      if (state.battery <= 0 && absSpeed < 0.8) {
        triggerGameOver('battery');
        return;
      }
    }

    const alignedWithGate =
      Boolean(justCampusGroup) &&
      ((gateRelZ > 0.6 && gateRelZ < 8.6) || (gateRelZ > -7.2 && gateRelZ < -2.2));
    const minX = -(ROAD_HALF_W + 2.6);
    const maxX = insideCampus || alignedWithGate ? ROAD_HALF_W + 138.0 : ROAD_HALF_W + 2.6;

    let nextX = state.playerX + vx * dt;
    let wallNormalX = 0;
    if (insideCampus && !alignedWithGate && nextX < ROAD_HALF_W + 4.5) {
      nextX = ROAD_HALF_W + 4.5;
      state.velX = Math.max(0, state.velX);
      wallNormalX = 1;
    }
    if (nextX < minX || nextX > maxX) {
      wallNormalX = nextX < minX ? 1 : -1;
      state.velX *= 0.2;
    }
    if (wallNormalX !== 0 && v) {
      const wallSpeed = Math.hypot(vx, state.velZ);
      if (wallSpeed > 2.2 && state.wallScrapeCooldown <= 0) {
        state.wallScrapeCooldown = 0.18;
        const latHitSpeed = Math.abs(vx);
        const scrapeSev = Math.min(0.68, wallSpeed / 20.0);
        const wallRatio = latHitSpeed / 18.0;
        const dentSev = latHitSpeed > 4.2 ? Math.min(0.48, wallRatio * (0.35 + 0.65 * wallRatio)) : 0.04;
        const contactWorldX = Math.max(minX, Math.min(maxX, nextX)) - wallNormalX * v.halfW;
        worldToLocalXZ(contactWorldX, 0, state.playerX, 0, state.playerHeading, _locB);
        worldDirToLocalXZ(wallNormalX, 0, state.playerHeading, _inB);
        const resW = applyLocalVehicleDent(
          v.mesh,
          _locB.x,
          _locB.z,
          dentSev,
          v.halfW,
          v.halfL,
          true,
          playerGroup,
          headlightBeam,
          _inB.x,
          _inB.z,
          scrapeSev
        );
        const wY = getSurfaceY(state.playerX);
        handleImpactDamageResult(
          resW,
          state.playerX,
          wY,
          0,
          state.playerHeading,
          state.velX,
          state.velZ,
          true,
          dentSev >= 0.19
        );
        spawnSparks(contactWorldX, wY + 0.75, 0, dentSev >= 0.18 ? 5 : 2);
        AudioFX.playCurbThud();
        pulseHaptic(dentSev >= 0.18 ? 22 : 12);
        state.speed *= 0.94;
      }
    }
    state.playerX = Math.max(minX, Math.min(maxX, nextX));

    if (insideCampus && justCampusGroup) {
      const nextCampusZ = justCampusGroup.position.z + scrollZ;
      if (nextCampusZ > 132 || nextCampusZ < -72) {
        scrollZ = 0;
        state.velZ = 0;
      }
    }

    const onFootpath = Math.abs(state.playerX) > ROAD_HALF_W;
    const targetY = getSurfaceY(state.playerX);

    if (onFoot) {
      playerAvatar.position.x = state.playerX;

      if (absSpeed > 0.35) {
        const prevWalkStep = Math.floor((state.walkCycle + Math.PI * 0.5) / Math.PI);
        const cadenceRate = absSpeed > 5.8 ? absSpeed * 1.18 : absSpeed * 1.48;
        state.walkCycle += cadenceRate * dt;
        const nextWalkStep = Math.floor((state.walkCycle + Math.PI * 0.5) / Math.PI);
        if (nextWalkStep !== prevWalkStep) {
          AudioFX.playFootstep(onFootpath, absSpeed > 5.8);
        }
        const strideBob = animateHumanLocomotion(avatarLimbs, state.walkCycle, absSpeed, { dt });
        playerAvatar.position.y += (targetY + strideBob - playerAvatar.position.y) * Math.min(1, 16 * dt);

        // Face direction of travel when walking forward/diagonally, keep heading when backpedaling
        const desiredAvatarYaw =
          state.speed >= -0.25 ? Math.atan2(-state.velX, -state.velZ) : state.playerHeading;
        let yawDiff = desiredAvatarYaw - playerAvatar.rotation.y;
        while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
        while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
        playerAvatar.rotation.y += yawDiff * (1 - Math.exp(-14 * dt));
      } else {
        const idleBob = animateHumanLocomotion(avatarLimbs, state.walkCycle, 0, {
          dt,
          idleTime: nowSec,
        });
        playerAvatar.position.y += (targetY + idleBob - playerAvatar.position.y) * Math.min(1, 14 * dt);
        let yawDiff = state.playerHeading - playerAvatar.rotation.y;
        while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
        while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
        playerAvatar.rotation.y += yawDiff * (1 - Math.exp(-14 * dt));
      }
      state.nearbyVehicle = findNearestEnterableVehicle();
    } else {
      v.x = state.playerX;
      v.z = 0;
      v.heading = state.playerHeading;
      v.mesh.position.x = state.playerX;
      const baseHeight = v.mesh.position.y - state.heave;
      const smoothBaseY = baseHeight + (targetY - baseHeight) * Math.min(1, 10 * dt);
      const rollClearance =
        v.kind === 'moto' ? 0 : Math.abs(Math.sin(state.roll)) * (v.halfW * 0.35);
      v.mesh.position.y = Math.max(targetY + rollClearance, smoothBaseY + state.heave);
      v.mesh.position.z = 0;

      v.mesh.rotation.order = 'YXZ';
      v.mesh.rotation.y = state.playerHeading;
      v.mesh.rotation.x = state.pitch;
      v.mesh.rotation.z = state.roll;

      if (v.kind === 'moto' && v.mesh.userData?.motoSteerAssembly instanceof THREE.Object3D) {
        const speedSteerScale = 1 - 0.58 * Math.min(1, absSpeed / 22);
        v.mesh.userData.motoSteerAssembly.rotation.y = state.steerAngle * 0.36 * speedSteerScale;
      }

      if (v.damageLevel > 0.35) {
        v.smokeTimer = (v.smokeTimer || 0) - dt;
        if (v.smokeTimer <= 0) {
          const fX = -Math.sin(state.playerHeading);
          const fZ = -Math.cos(state.playerHeading);
          const hoodOffset = v.isHeavy ? v.halfL * 0.8 : v.halfL * 0.68;
          const smokeCol = v.damageLevel > 0.72 ? 0x1f2937 : 0xcbd5e1;
          spawnExhaustOrDust(
            state.playerX + fX * hoodOffset,
            v.mesh.position.y + (v.isHeavy ? 1.85 : 1.05),
            fZ * hoodOffset,
            smokeCol,
            0.18 + v.damageLevel * 0.22
          );
          v.smokeTimer = Math.max(0.09, 0.3 - v.damageLevel * 0.18);
        }
      }

      const wheelSpin = (state.speed * dt) / (v.wheelRadius || 0.48);
      if (v.kind === 'rickshaw') {
        const steerRad = state.steerAngle * 0.42;
        for (let wi = 0; wi < playerWheels.length; wi++) {
          applyWheelDamageRotation(playerWheels[wi], wi, 1, wheelSpin, steerRad);
        }
      } else if (Array.isArray(v.mesh.userData?.wheels)) {
        const wheelList = v.mesh.userData.wheels as THREE.Group[];
        const frontCount = wheelList.length <= 3 ? 1 : 2;
        const steerRad = state.steerAngle * 0.3;
        for (let wi = 0; wi < wheelList.length; wi++) {
          applyWheelDamageRotation(wheelList[wi], wi, frontCount, wheelSpin, steerRad);
        }
      }
      animateVehicleDamagedParts(v.mesh, state.speed, nowSec);
      state.nearbyVehicle = null;
    }

    // Update persistent tire skid marks & pooled smoke/spray puffs (zero allocations)
    for (let i = 0; i < SMOKE_POOL_SIZE; i++) {
      const sm = smokePool[i];
      if (!sm.mesh.visible) continue;
      sm.life -= dt;
      if (sm.life <= 0) {
        sm.mesh.visible = false;
        continue;
      }
      sm.mesh.position.x += sm.vx * dt;
      sm.mesh.position.y += sm.vy * dt;
      sm.mesh.position.z += scrollZ + sm.vz * dt;
      sm.mesh.rotation.x += sm.rotX * dt;
      sm.mesh.rotation.y += sm.rotY * dt;
      sm.mesh.rotation.z += sm.rotZ * dt;
      sm.mesh.scale.multiplyScalar(1 + sm.expand * dt);
      sm.mat.opacity = Math.max(0, (sm.life / Math.max(0.01, sm.maxLife)) * sm.startOpacity);
    }

    for (let i = 0; i < SKID_POOL_SIZE; i++) {
      const s = skidPool[i];
      if (!s.mesh.visible) continue;
      s.life -= dt;
      s.mesh.position.z += scrollZ;
      if (s.life <= 0 || Math.abs(s.mesh.position.z) > 170) {
        s.mesh.visible = false;
      } else {
        s.mat.opacity = s.baseOpacity * (s.life / s.maxLife);
      }
    }

    if (onFoot || !v) {
      state.slipIntensity = 0;
      state.hadPrevSkidPos = false;
    } else {
      state.tireSlipTimer -= dt;
      if (state.slipIntensity > 0.16) {
        const pFwdX = -Math.sin(state.playerHeading);
        const pFwdZ = -Math.cos(state.playerHeading);
        const pRightX = Math.cos(state.playerHeading);
        const pRightZ = -Math.sin(state.playerHeading);
        const rearAxleOffset = v.halfL * 0.68;
        const axX = state.playerX - pFwdX * rearAxleOffset;
        const axZ = -pFwdZ * rearAxleOffset;
        const isSingleRear = v.kind === 'moto';
        const trackHalfW = isSingleRear ? 0 : v.halfW * (v.isHeavy ? 0.76 : 0.74);

        const currLX = axX - pRightX * trackHalfW;
        const currLZ = axZ - pRightZ * trackHalfW;
        const currRX = axX + pRightX * trackHalfW;
        const currRZ = axZ + pRightZ * trackHalfW;

        const isWet = state.rainIntensity >= 0.35;
        if (state.tireSlipTimer <= 0) {
          state.tireSlipTimer = Math.max(0.026, 0.082 - state.slipIntensity * 0.054);
          const smokeCol = onFootpath
            ? Math.random() < 0.5
              ? 0xc28a64
              : 0xd6b08c
            : isWet
              ? Math.random() < 0.5
                ? 0xdbeafe
                : 0xcbd5e1
              : Math.random() < 0.5
                ? 0xe2e8f0
                : 0xcbd5e1;
          const smokeSize = (v.isHeavy ? 0.24 : 0.16) + state.slipIntensity * (v.isHeavy ? 0.22 : 0.17);
          const smokeOpacity = isWet ? 0.32 + state.slipIntensity * 0.28 : 0.4 + state.slipIntensity * 0.32;
          const smokeLife = 0.45 + state.slipIntensity * 0.35;
          const pLatVel = state.velX * pRightX + state.velZ * pRightZ;
          const baseVx = -pFwdX * absSpeed * 0.14 + pRightX * pLatVel * 0.32;
          const baseVz = -pFwdZ * absSpeed * 0.14 + pRightZ * pLatVel * 0.32;
          const baseVy = 0.65 + state.slipIntensity * 1.25;

          spawnTireSmoke(
            currLX + (Math.random() - 0.5) * 0.14,
            targetY + 0.15,
            currLZ + (Math.random() - 0.5) * 0.14,
            baseVx + (Math.random() - 0.5) * 1.3,
            baseVy + Math.random() * 0.7,
            baseVz + (Math.random() - 0.5) * 1.3,
            smokeCol,
            smokeSize,
            smokeOpacity,
            smokeLife
          );
          if (!isSingleRear) {
            spawnTireSmoke(
              currRX + (Math.random() - 0.5) * 0.14,
              targetY + 0.15,
              currRZ + (Math.random() - 0.5) * 0.14,
              baseVx + (Math.random() - 0.5) * 1.3,
              baseVy + Math.random() * 0.7,
              baseVz + (Math.random() - 0.5) * 1.3,
              smokeCol,
              smokeSize,
              smokeOpacity,
              smokeLife
            );
          }
        }

        if (state.slipIntensity > 0.22) {
          const skidCol = onFootpath ? 0x7c2d12 : isWet ? 0x1e293b : 0x0f172a;
          const skidAlpha = onFootpath
            ? 0.14 + state.slipIntensity * 0.22
            : isWet
              ? 0.15 + state.slipIntensity * 0.24
              : 0.2 + state.slipIntensity * 0.46;
          const skidWidth = isSingleRear ? 0.14 : v.isHeavy ? 0.32 : 0.22;

          if (state.hadPrevSkidPos) {
            state.prevSkidLZ += scrollZ;
            state.prevSkidRZ += scrollZ;
            const placedL = placeSkidSegment(
              state.prevSkidLX,
              state.prevSkidLZ,
              currLX,
              currLZ,
              targetY,
              skidWidth,
              skidCol,
              skidAlpha
            );
            if (!isSingleRear) {
              placeSkidSegment(
                state.prevSkidRX,
                state.prevSkidRZ,
                currRX,
                currRZ,
                targetY,
                skidWidth,
                skidCol,
                skidAlpha
              );
            }
            if (placedL) {
              state.prevSkidLX = currLX;
              state.prevSkidLZ = currLZ;
              state.prevSkidRX = currRX;
              state.prevSkidRZ = currRZ;
            }
          } else {
            state.prevSkidLX = currLX;
            state.prevSkidLZ = currLZ;
            state.prevSkidRX = currRX;
            state.prevSkidRZ = currRZ;
            state.hadPrevSkidPos = true;
          }
        } else {
          state.hadPrevSkidPos = false;
        }

        if (
          state.rainIntensity < 0.55 &&
          (state.slipIntensity > 0.68 ||
            (onFootpath && state.slipIntensity > 0.56) ||
            (state.smoothBrake > 0.76 && Math.abs(state.speed) > 13.5))
        ) {
          AudioFX.playSkid(state.slipIntensity, onFootpath);
        }
      } else {
        state.hadPrevSkidPos = false;
      }
    }

    const targetLag = Math.max(-0.9, Math.min(1.8, state.speed * 0.085));
    state.camLag += (targetLag - state.camLag) * Math.min(1, 5 * dt);

    state.distance += Math.abs(scrollZ);
    if (roadAsphaltTex) roadAsphaltTex.offset.y += scrollZ * (24 / 420);
    if (brickFootpathTex) brickFootpathTex.offset.y += scrollZ * (5 / 420);
    if (brickFootpathTexR) brickFootpathTexR.offset.y += scrollZ * (5 / 420);

    for (let i = 0; i < streetPoles.length; i++) {
      const p = streetPoles[i];
      p.position.z += scrollZ;
      if (p.position.z > 28) p.position.z -= 240;
      else if (p.position.z < -212) p.position.z += 240;
    }

    // Walk footpath pedestrians with natural articulated knee/elbow stride
    for (let idx = 0; idx < footpathWalkers.length; idx++) {
      const w = footpathWalkers[idx];
      const wDir = (w.userData.walkDir as number) || 1;
      const wSpd = (w.userData.walkSpeed as number) || 1.3;
      w.position.z += scrollZ + wDir * wSpd * dt;
      const walkPhase = ((w.userData.walkPhase as number) || 0) + wSpd * 1.55 * dt;
      w.userData.walkPhase = walkPhase;
      const limbs = w.userData.limbs as AvatarLimbs | undefined;
      if (limbs) {
        const bob = animateHumanLocomotion(limbs, walkPhase, wSpd, { dt });
        w.position.y = SHOULDER_Y + bob;
      }
      if (w.position.z > 28) w.position.z -= 216;
      else if (w.position.z < -188) w.position.z += 216;
    }

    for (let i = 0; i < roadsideBuildings.length; i++) {
      const b = roadsideBuildings[i];
      b.position.z += scrollZ;
      if (b.position.z > 30) b.position.z -= 238;
      else if (b.position.z < -208) b.position.z += 238;
    }
    for (let i = 0; i < roadsideTrees.length; i++) {
      const t = roadsideTrees[i];
      t.position.z += scrollZ;
      if (t.position.z > 30) t.position.z -= 240;
      else if (t.position.z < -210) t.position.z += 240;
    }
    if (justCampusGroup) {
      justCampusGroup.position.z += scrollZ;
    }
    syncCampusOverlapVisibility();
    for (let i = 0; i < drivableVehicles.length; i++) {
      const dv = drivableVehicles[i];
      if (dv !== v) {
        dv.z += scrollZ;
        dv.mesh.position.z = dv.z;
        animateVehicleDamagedParts(dv.mesh, 0, nowSec);
      }
    }

    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) state.combo = 1;
    }
    if (state.bombCooldown > 0) state.bombCooldown -= dt;
    if (state.shakeTimer > 0) state.shakeTimer -= dt;
    if (state.damageToastCooldown > 0) state.damageToastCooldown -= dt;

    // -----------------------------------------------------------------------
    // DYNAMIC 8-MIN 24H CLOCK, INTELLIGENT WEATHER & SUN-CLOUD OCCLUSION
    // -----------------------------------------------------------------------
    state.dayTime = (state.dayTime + dt / 480) % 1;
    updateIntelligentWeather(dt, true);
    state.rainIntensity = 0;
    state.lightningFlash = 0;
    state.windGust = -1.2;
    rainLines.visible = false;
    AudioFX.updateRain(0, false);

    if (state.loadSheddingTimer > 0) {
      state.loadSheddingTimer = Math.max(0, state.loadSheddingTimer - dt);
    }

    const nightFactor = applySkyAndLighting(nowSec, dt);
    AudioFX.updateAmbience({
      active: true,
      absSpeed,
      insideCampus,
      nightFactor,
      loadShedding: state.loadSheddingTimer > 0,
      weatherState: state.weather,
      inVehicle: Boolean(v),
      isOpenVehicle: Boolean(
        v && (v.kind === 'moto' || v.kind === 'rickshaw' || v.kind === 'cng')
      ),
    });

    // Manual Headlight Illumination (only active when player turns headlights ON!)
    // Projects downward onto the road ahead via real SpotLight + road-hugging light pool + short downward flare
    const lightsActive = state.headlightsOn && Boolean(v) && activeHeadlightFactor > 0.05;
    if (lightsActive && v) {
      const fX = -Math.sin(state.playerHeading);
      const fZ = -Math.cos(state.playerHeading);
      const darkBoost = nightFactor * 0.78 + (state.loadSheddingTimer > 0 ? 0.25 : 0);
      const poolOpacity = Math.min(0.86, (0.18 + darkBoost * 0.72) * activeHeadlightFactor);
      const airBeamOpacity = Math.min(0.20, (0.04 + darkBoost * 0.16) * activeHeadlightFactor);

      const isSingleLamp = v.kind === 'rickshaw' || v.kind === 'moto' || v.kind === 'cng';
      const poolMat = activeRoadLightPool.material as THREE.MeshBasicMaterial;
      const desiredMap = isSingleLamp ? hlGroundSingleTex : hlGroundDualTex;
      if (poolMat.map !== desiredMap) {
        poolMat.map = desiredMap;
        poolMat.needsUpdate = true;
      }
      poolMat.opacity = poolOpacity;

      const poolLen = v.isHeavy ? 28.0 : isSingleLamp ? 18.5 : 23.0;
      const poolWidth = v.isHeavy ? 8.8 : isSingleLamp ? 5.6 : 7.2;
      const poolCenterDist = v.halfL + poolLen * 0.5 - 0.35;
      const surfaceY = getSurfaceY(state.playerX);

      activeRoadLightPool.visible = true;
      activeRoadLightPool.position.set(
        state.playerX + fX * poolCenterDist,
        surfaceY + 0.045,
        fZ * poolCenterDist
      );
      activeRoadLightPool.rotation.set(-Math.PI / 2, state.playerHeading, 0, 'YXZ');
      activeRoadLightPool.scale.set(poolWidth, poolLen, 1);

      // Aim real SpotLight from vehicle headlamps downward onto the road 15.5m ahead
      const spotHeight = v.isHeavy ? 1.18 : 0.94;
      const lampDist = Math.max(0.4, v.halfL - 0.12);
      playerHeadlightSpot.position.set(
        state.playerX + fX * lampDist,
        surfaceY + spotHeight,
        fZ * lampDist
      );
      playerHeadlightSpot.target.position.set(
        state.playerX + fX * (v.halfL + 15.5),
        surfaceY,
        fZ * (v.halfL + 15.5)
      );
      playerHeadlightSpot.target.updateMatrixWorld();
      playerHeadlightSpot.intensity =
        (v.isHeavy ? 42 : isSingleLamp ? 26 : 34) *
        (0.32 + darkBoost * 0.85) *
        activeHeadlightFactor;

      // Short downward-angled lamp-to-asphalt cone connecting headlamp to road beam
      if (v.kind === 'rickshaw' && state.camMode !== 2) {
        (headlightBeam.material as THREE.MeshBasicMaterial).opacity = airBeamOpacity * 0.95;
        headlightBeam.visible = airBeamOpacity > 0.01;
        activeVehicleBeam.visible = false;
      } else {
        headlightBeam.visible = false;
        const beamDist = v.halfL + 1.55;
        const beamMat = activeVehicleBeam.material as THREE.MeshBasicMaterial;
        beamMat.opacity = airBeamOpacity;
        activeVehicleBeam.visible = airBeamOpacity > 0.01;
        activeVehicleBeam.position.set(
          state.playerX + fX * beamDist,
          surfaceY + (v.isHeavy ? 0.66 : 0.54),
          fZ * beamDist
        );
        activeVehicleBeam.rotation.set(Math.PI / 2 - 0.32, state.playerHeading, 0, 'YXZ');
        activeVehicleBeam.scale.set(v.isHeavy ? 1.15 : 0.85, 1.0, v.isHeavy ? 1.0 : 0.78);
      }
    } else {
      playerHeadlightSpot.intensity = 0;
      headlightBeam.visible = false;
      (headlightBeam.material as THREE.MeshBasicMaterial).opacity = 0;
      activeVehicleBeam.visible = false;
      (activeVehicleBeam.material as THREE.MeshBasicMaterial).opacity = 0;
      activeRoadLightPool.visible = false;
      (activeRoadLightPool.material as THREE.MeshBasicMaterial).opacity = 0;
    }

    // Spawn Traffic, Dynamic Road Events, Special Pads & Roadside Waiting Passengers
    state.trafficSpawnTimer -= dt;
    if (state.trafficSpawnTimer <= 0 && !insideCampus) {
      const hasBreakdown = trafficEntities.some((t) => t.isBrokenDown);
      spawnTraffic(!hasBreakdown && Math.random() < 0.12 ? 'breakdown' : undefined);
      state.trafficSpawnTimer = Math.max(0.8, 1.75 - state.distance * 0.00022);
    }

    state.roadEventTimer -= dt;
    if (state.roadEventTimer <= 0 && !insideCampus) {
      spawnTraffic('alley');
      state.roadEventTimer = 14 + Math.random() * 9;
    }

    state.padSpawnTimer -= dt;
    if (state.padSpawnTimer <= 0 && !insideCampus) {
      spawnSpecialPad();
      state.padSpawnTimer = 8.5 + Math.random() * 4.5;
    }

    state.passengerSpawnTimer -= dt;
    if (state.passengerSpawnTimer <= 0 && !insideCampus) {
      spawnWaitingPassenger();
      state.passengerSpawnTimer = 4.2 + Math.random() * 2.5;
    }

    // Update Waiting Passengers & Bus Boarding (both AI Local Buses & Player Bus!)
    for (let i = waitingPassengers.length - 1; i >= 0; i--) {
      const wp = waitingPassengers[i];
      wp.z += scrollZ;

      let paxBob = 0;
      if (wp.state === 'waiting') {
        // Natural idle stance with arm raised gently to flag down buses
        const limbs = wp.mesh.userData.limbs as AvatarLimbs | undefined;
        if (limbs) {
          paxBob = animateHumanLocomotion(limbs, wp.walkPhase, 0, {
            dt,
            idleTime: nowSec + i * 1.7,
            rightArmOverride: 2.35 + Math.sin(nowSec * 8 + i) * 0.28,
          });
        }

        // Player driving ANY bus can also pick up waiting passengers by slowing down near them!
        if (
          v &&
          (v.kind === 'bus_local' || v.kind === 'bus_blue' || v.kind === 'bus_dd') &&
          absSpeed < 2.6 &&
          Math.abs(wp.z) < 5.2 &&
          Math.abs(wp.x - state.playerX) < 4.5
        ) {
          wp.state = 'boarding';
          wp.targetBus = 'player';
        }
      } else if (wp.state === 'boarding') {
        let tx = state.playerX;
        let tz = 0;
        let targetEntity: TrafficEntity | null = null;

        if (wp.targetBus === 'player') {
          if (
            !v ||
            (v.kind !== 'bus_local' && v.kind !== 'bus_blue' && v.kind !== 'bus_dd')
          ) {
            wp.state = 'waiting';
            wp.targetBus = null;
          }
        } else if (wp.targetBus) {
          targetEntity = wp.targetBus;
          if (!trafficEntities.includes(targetEntity) || targetEntity.damaged) {
            wp.state = 'waiting';
            wp.targetBus = null;
          } else {
            tx = targetEntity.x;
            tz = targetEntity.z;
          }
        } else {
          wp.state = 'waiting';
        }

        if (wp.state === 'boarding') {
          const dx = tx - wp.x;
          const dz = tz - wp.z;
          const dist = Math.hypot(dx, dz);
          if (dist < 1.35) {
            if (wp.targetBus === 'player' && v) {
              v.passengerCount++;
              state.loss += 500;
              AudioFX.playCharge();
              callbacks.onToast('🚌 যাত্রী বাসে উঠলেন! +৳500 ভাড়া', '#6effbe');
            } else if (targetEntity) {
              targetEntity.passengerCount++;
            }
            scene.remove(wp.mesh);
            waitingPassengers.splice(i, 1);
            continue;
          } else {
            const spd = 4.2 * dt;
            wp.x += (dx / dist) * spd;
            wp.z += (dz / dist) * spd;
            wp.mesh.rotation.y = Math.atan2(-dx, -dz);
            wp.walkPhase += 4.2 * 1.5 * dt;
            const limbs = wp.mesh.userData.limbs as AvatarLimbs | undefined;
            if (limbs) {
              paxBob = animateHumanLocomotion(limbs, wp.walkPhase, 4.2, { dt });
            }
          }
        }
      }

      const groundY = getSurfaceY(wp.x);
      wp.mesh.position.set(wp.x, groundY + paxBob, wp.z);

      if (Math.abs(wp.z) > 195) {
        scene.remove(wp.mesh);
        waitingPassengers.splice(i, 1);
      }
    }

    // Update Active Chaser Agents (Witnesses & Disembarked Passengers)
    let closeChasers = 0;
    let nearChasers = 0;

    for (let i = chaserAgents.length - 1; i >= 0; i--) {
      const ca = chaserAgents[i];
      ca.life -= dt;
      ca.z += scrollZ;

      const dx = state.playerX - ca.x;
      const dz = 0 - ca.z;
      const dist = Math.hypot(dx, dz);

      if (dist > 0.2) {
        const step = Math.min(dist, ca.speed * dt);
        ca.x += (dx / dist) * step;
        ca.z += (dz / dist) * step;
        ca.mesh.rotation.y = Math.atan2(-dx, -dz);
      }

      const targetGroundY = getSurfaceY(ca.x);
      ca.y += (targetGroundY - ca.y) * Math.min(1, 14 * dt);

      ca.walkPhase += ca.speed * 1.25 * dt;
      const limbs = ca.mesh.userData.limbs as AvatarLimbs | undefined;
      const bob = limbs
        ? animateHumanLocomotion(limbs, ca.walkPhase, ca.speed, {
            dt,
            rightArmOverride: 1.05 + Math.sin(ca.walkPhase) * 0.45,
          })
        : 0;
      ca.mesh.position.set(ca.x, ca.y + bob, ca.z);

      if (dist < 6.5) closeChasers++;
      else if (dist < 22) nearChasers++;

      if (ca.life <= 0 || dist > 62) {
        scene.remove(ca.mesh);
        chaserAgents.splice(i, 1);
      }
    }

    // Crowd chase disabled per user request
    void closeChasers;
    void nearChasers;
    state.crowdChase = 0;

    // Build Obstacle Snapshot for Smart AI Traffic
    const obstacles = buildObstacleList();

    // Update Traffic & Realistic Mass-Based Collisions
    for (let i = trafficEntities.length - 1; i >= 0; i--) {
      const e = trafficEntities[i];
      if (e.hitCooldown > 0) e.hitCooldown -= dt;

      const groundY = getSurfaceY(e.x);

      if (e.damaged) {
        e.x += e.vx * dt;
        e.z += scrollZ + e.vz * dt;

        const tiltLift = Math.abs(Math.sin(e.tiltZ)) * (e.halfW * 0.88);
        const floorY = groundY + tiltLift;

        if (e.y > floorY || e.vy > 0) {
          e.vy -= 24 * dt;
        }
        e.y += e.vy * dt;
        if (e.y <= floorY) {
          e.y = floorY;
          if (e.vy < -2.4) {
            e.vy = -e.vy * 0.24;
            spawnSparks(e.x, floorY + 0.15, e.z, 5);
          } else {
            e.vy = 0;
          }
        }

        const grounded = e.y <= floorY + 0.05;
        const friction = grounded ? 2.6 + Math.min(2.8, e.mass * 0.45) : 0.35;
        const damp = Math.exp(-friction * dt);
        e.vx *= damp;
        e.vz *= damp;

        const roadLimit = ROAD_HALF_W + 3.4;
        if (e.x < -roadLimit) {
          e.x = -roadLimit;
          e.vx = Math.abs(e.vx) * 0.35;
        } else if (e.x > roadLimit && !insideCampus) {
          e.x = roadLimit;
          e.vx = -Math.abs(e.vx) * 0.35;
        }

        e.heading += e.yawVel * dt;
        e.yawVel *= Math.exp(-3.4 * dt);
        e.tiltZ += (e.targetTiltZ - e.tiltZ) * Math.min(1, 7.5 * dt);

        const postTiltFloor =
          getSurfaceY(e.x) + Math.abs(Math.sin(e.tiltZ)) * (e.halfW * 0.88);
        if (e.y < postTiltFloor) e.y = postTiltFloor;

        e.mesh.position.set(e.x, e.y, e.z);
        e.mesh.rotation.order = 'YXZ';
        e.mesh.rotation.y = e.heading;
        e.mesh.rotation.z = e.tiltZ;
        e.hazardTimer = 1;
        updateTrafficLightEffects(e, dt, nowSec);

        // Animate dangling parts & rolling bent/wobbling wheels even after wrecking
        const eSpd = Math.hypot(e.vx, e.vz);
        if (e.type === 'moto' && eSpd > 3.2 && grounded && Math.random() < dt * 14) {
          spawnSparks(e.x, groundY + 0.12, e.z, 2);
        }
        if (eSpd > 0.25 && Array.isArray(e.mesh.userData?.wheels)) {
          const wheelList = e.mesh.userData.wheels as THREE.Group[];
          const frontCount = wheelList.length <= 3 ? 1 : 2;
          const wSpin = (eSpd * dt) / (e.wheelRadius || 0.42);
          for (let wi = 0; wi < wheelList.length; wi++) {
            applyWheelDamageRotation(wheelList[wi], wi, frontCount, wSpin, 0);
          }
        }
        animateVehicleDamagedParts(e.mesh, eSpd, nowSec);

        if (e.damageLevel > 0.2) {
          e.smokeTimer -= dt;
          if (e.smokeTimer <= 0) {
            const cosH = Math.cos(e.heading);
            const sinH = Math.sin(e.heading);
            const sx = e.x + e.hitLocalX * cosH + e.hitLocalZ * sinH;
            const sz = e.z - e.hitLocalX * sinH + e.hitLocalZ * cosH;
            const smokeCol = e.damageLevel > 0.65 ? 0x1f2937 : 0x64748b;
            spawnExhaustOrDust(sx, e.y + 1.05, sz, smokeCol, 0.24 + e.damageLevel * 0.22);
            e.smokeTimer = Math.max(0.08, 0.26 - e.damageLevel * 0.14);
          }
        }
      } else {
        // Smart Human-Like AI driving with 6-state machine, personalities & natural weaving
        const prevTrafficZ = e.z;
        updateTrafficAI(e, dt, scrollZ, obstacles, nowSec);
        if (
          !e.isBrokenDown &&
          ((prevTrafficZ < 0 && e.z >= 0) || (prevTrafficZ > 0 && e.z <= 0))
        ) {
          const relZSpeed = Math.abs((e.z - prevTrafficZ) / Math.max(0.004, dt));
          const spPass = getSpatialAudio(e.x, e.z);
          AudioFX.playPassBy(e.type, relZSpeed, spPass.pan, Math.abs(e.x - state.playerX));
        }
      }
    }

    // Update spatialized real-time AI traffic engines (nearest bus, truck, car, cng, moto)
    const aiEngineEntries: Partial<Record<AiTrafficAudioClass, AiTrafficEngineEntry>> = {};
    for (let i = 0; i < trafficEntities.length; i++) {
      const e = trafficEntities[i];
      if (e.damaged || e.isBrokenDown) continue;
      const sp = getSpatialAudio(e.x, e.z);
      if (sp.distanceM >= 54) continue;
      const cls: AiTrafficAudioClass =
        e.type === 'bus' || e.type === 'local_bus' ? 'bus' : e.type;
      const prevBest = aiEngineEntries[cls];
      if (!prevBest || sp.distanceM < prevBest.distanceM) {
        const spd = Math.abs(e.currentSpeed);
        aiEngineEntries[cls] = {
          distanceM: sp.distanceM,
          pan: sp.pan,
          speedMps: spd,
          fwdRatio: sp.fwdRatio,
          isStopped: e.stopTimer > 0 || spd < 0.7,
        };
      }
    }
    AudioFX.updateTrafficEngines({
      active: true,
      inQuietOrOpenVehicle:
        !v || v.soundProfile === 'electric' || v.kind === 'moto' || v.kind === 'cng',
      entries: aiEngineEntries,
    });

    // Enforce solid vehicle-to-vehicle bodies across traffic, parked vehicles & player
    resolveSolidVehicleCollisions(v, scrollZ);

    const pHalfW = v ? v.halfW : 0.42;
    const pHalfL = v ? v.halfL : 0.42;
    const pHulls = v ? v.hulls : undefined;

    for (let i = trafficEntities.length - 1; i >= 0; i--) {
      const e = trafficEntities[i];
      const dx = Math.abs(e.x - state.playerX);
      const dz = Math.abs(e.z);

      const hasCollision =
        e.hitCooldown <= 0 &&
        collideCompoundOBB(
          e.x,
          e.z,
          e.heading,
          e.halfW,
          e.halfL,
          e.hulls,
          state.playerX,
          0,
          state.playerHeading,
          pHalfW,
          pHalfL,
          pHulls,
          _satHit
        );

      if (hasCollision) {
        const eCurrVx = e.damaged ? e.vx : -Math.sin(e.heading) * e.currentSpeed;
        const eCurrVz = e.damaged ? e.vz : -Math.cos(e.heading) * e.currentSpeed;
        const relVx = state.velX - eCurrVx;
        const relVz = state.velZ - eCurrVz;
        const impactSpeed = Math.hypot(relVx, relVz);

        const nx = _satHit.nx;
        const nz = _satHit.nz;
        const contactX = _satHit.contactX;
        const contactZ = _satHit.contactZ;
        const relVn = relVx * nx + relVz * nz;

        // Lethal head-on / high-speed slam into moving bus or truck when driving small Deshi Tesla or on foot
        if (
          e.lethal &&
          !e.damaged &&
          !(v && v.isHeavy) &&
          impactSpeed > 12.5 &&
          Math.abs(relVn) > 4.5
        ) {
          state.shakeTimer = 0.45;
          state.shakeAmp = 0.65;
          spawnSparks(contactX, 0.9, contactZ, 14);
          spawnGlassShards(contactX, 1.1, contactZ, 18);
          spawnDebris(contactX, 0.8, contactZ, 0xff2a4b);
          AudioFX.playGlassShatter();
          triggerGameOver('bus');
          return;
        }

        const playerMass = v ? v.mass : 0.25;
        const otherMass = e.mass || 1.5;
        const totalMass = playerMass + otherMass;
        const massRatio = playerMass / totalMass;
        const otherRatio = otherMass / totalMass;
        const targetIsHeavy = e.mass > 3.5;

        const assessE = computeImpactDamage({
          relVx,
          relVz,
          nx,
          nz,
          hitterMass: playerMass,
          targetMass: otherMass,
          targetStrength: getVehicleStrength(getTrafficMaterialKey(e)),
          hitterIsHeavy: Boolean(v && v.isHeavy),
          targetIsHeavy,
          targetExistingDamage: e.damageLevel,
        });
        const assessP = computeImpactDamage({
          relVx: -relVx,
          relVz: -relVz,
          nx: -nx,
          nz: -nz,
          hitterMass: otherMass,
          targetMass: playerMass,
          targetStrength: v ? getVehicleStrength(v.kind) : 0.65,
          hitterIsHeavy: targetIsHeavy,
          targetIsHeavy: Boolean(v && v.isHeavy),
          targetExistingDamage: v ? v.damageLevel : 0,
        });

        // Separate hulls cleanly proportional to inverse mass (heavy bus barely budges from light rickshaw!)
        const eShare = assessE.shouldWreckAI ? Math.max(0.45, massRatio) : massRatio;
        const ePush = _satHit.pen * eShare + (assessE.shouldWreckAI ? 0.12 : 0.04);
        const pPush = _satHit.pen * (1 - eShare) * 0.8 + (assessE.shouldWreckAI ? 0 : 0.06);

        e.x += nx * ePush;
        e.z += nz * ePush;
        if (pPush > 0.005) {
          state.playerX -= nx * pPush;
          if (v) {
            v.x = state.playerX;
            v.mesh.position.x = state.playerX;
          } else {
            playerAvatar.position.x = state.playerX;
          }
        }

        const sideSign = e.x >= state.playerX ? 1 : -1;

        if (assessE.shouldWreckAI || e.damaged) {
          const pushPower = Math.max(2.5, assessE.effectiveSpeed) * (0.28 + massRatio * 0.95);
          e.vx = eCurrVx + nx * pushPower * 0.7 + relVx * massRatio * 0.55;
          e.vz = eCurrVz + nz * pushPower * 0.7 + relVz * massRatio * 0.55;

          if (massRatio > 0.78 && assessE.effectiveSpeed > 15) {
            e.vy = Math.min(7.8, (assessE.effectiveSpeed - 13) * (massRatio - 0.68) * 0.95);
          } else if (massRatio > 0.68 && assessE.effectiveSpeed > 22) {
            e.vy = Math.min(2.2, (assessE.effectiveSpeed - 20) * 0.16);
          } else {
            e.vy = 0;
          }

          if (e.type === 'moto' && assessE.effectiveSpeed > 3.8) {
            e.targetTiltZ = sideSign * 1.42;
            e.mesh.children.forEach((ch) => {
              if (ch.userData?.isRider) ch.visible = false;
            });
            spawnDebris(e.x, e.y + 1.1, e.z, 0x1e293b);
          } else if (e.type === 'cng' && assessE.effectiveSpeed > 14 && massRatio > 0.58) {
            e.targetTiltZ = sideSign * Math.PI * 0.44;
          }

          const spinMag = Math.min(5.2, assessE.effectiveSpeed * 0.14 * (0.35 + massRatio * 0.9));
          e.yawVel = (nx * relVz - nz * relVx >= 0 ? 1 : -1) * spinMag;
          e.damaged = true;
        } else {
          // Light tap (e.g. slow rickshaw nudging a bus): heavy/intact vehicle stays in AI control & reacts realistically!
          e.currentSpeed = Math.max(0, e.currentSpeed * (1 - Math.min(0.42, assessE.severity * 2.1)));
          if (targetIsHeavy || assessE.severity > 0.04) {
            e.dipperTimer = Math.max(e.dipperTimer, 0.55);
            e.hornCooldown = Math.min(e.hornCooldown, 0.05);
          }
        }

        if (v) {
          worldToLocalXZ(contactX, contactZ, state.playerX, 0, state.playerHeading, _locB);
          worldDirToLocalXZ(-nx, -nz, state.playerHeading, _inB);

          const recoil = Math.min(0.88, otherRatio * 0.95);
          const jx = -relVx * recoil * 0.66;
          const jz = -relVz * recoil * 0.66;
          state.velX += jx;
          state.velZ += jz;
          const fwdX = -Math.sin(state.playerHeading);
          const fwdZ = -Math.cos(state.playerHeading);
          state.speed = state.velX * fwdX + state.velZ * fwdZ;

          // Angular yaw torque around vehicle center based on impact lever arm & momentum
          const rx = contactX - state.playerX;
          const rz = contactZ;
          const torqueY = rz * jx - rx * jz;
          const inertiaY = Math.max(
            0.6,
            playerMass * (v.halfW * v.halfW + v.halfL * v.halfL) * 0.44
          );
          state.yawVel += Math.max(-3.6, Math.min(3.6, (torqueY * playerMass) / inertiaY));

          // Directional pitch, roll, heave & cockpit driver head-throw from local impact vector
          const kick = recoil * Math.min(1.15, 0.16 + assessP.effectiveSpeed * 0.046);
          state.pitchVel += (-_inB.z * 1.15 - 0.3) * kick;
          state.rollVel += _inB.x * 1.25 * kick;
          state.heaveVel -= Math.min(0.85, 0.15 + kick * 0.65);

          const headKick = Math.min(1.4, (0.26 + assessP.severity * 1.1) * (0.45 + otherRatio * 0.85));
          state.fpImpactVelX += Math.max(-1.6, Math.min(1.6, -_inB.x * headKick * 1.35));
          state.fpImpactVelZ += Math.max(-1.8, Math.min(1.8, -_inB.z * headKick * 1.55));
          state.fpImpactVelY += Math.max(-1.0, Math.min(1.0, -headKick * 0.55));
        }

        // Exact world-to-local impact point & inward direction on struck AI vehicle
        worldToLocalXZ(contactX, contactZ, e.x, e.z, e.heading, _locA);
        worldDirToLocalXZ(nx, nz, e.heading, _inA);

        if (assessE.severity >= 0.10) {
          e.damageLevel = Math.min(1.0, e.damageLevel + assessE.severity * 0.48);
        }
        e.hitLocalX = _locA.x;
        e.hitLocalZ = _locA.z;
        e.hitCooldown = assessE.severity >= 0.14 || assessP.severity >= 0.14 ? 0.28 : 0.15;

        if (assessE.shouldScuff || assessE.shouldDent) {
          const resE = applyLocalVehicleDent(
            e.mesh,
            _locA.x,
            _locA.z,
            assessE.severity,
            e.halfW,
            e.halfL,
            false,
            null,
            null,
            _inA.x,
            _inA.z,
            assessE.scrapeSeverity
          );
          handleImpactDamageResult(
            resE,
            e.x,
            e.y,
            e.z,
            e.heading,
            e.damaged ? e.vx : eCurrVx,
            e.damaged ? e.vz : eCurrVz,
            true,
            assessE.shouldBreakParts
          );
        }

        if (v && (assessP.shouldScuff || assessP.shouldDent)) {
          if (assessP.severity >= 0.10) {
            v.damageLevel = Math.min(1.0, (v.damageLevel || 0) + assessP.severity * 0.55);
          }
          const resP = applyLocalVehicleDent(
            v.mesh,
            _locB.x,
            _locB.z,
            assessP.severity,
            v.halfW,
            v.halfL,
            true,
            playerGroup,
            headlightBeam,
            _inB.x,
            _inB.z,
            assessP.scrapeSeverity
          );
          handleImpactDamageResult(
            resP,
            state.playerX,
            targetY,
            0,
            state.playerHeading,
            state.velX,
            state.velZ,
            true,
            true
          );
        }

        const peakSev = Math.max(assessE.severity, assessP.severity);
        if (peakSev >= 0.22) {
          spawnSparks(contactX, 0.9, contactZ, Math.round(3 + peakSev * 11));
          spawnDebris(contactX, 0.85, contactZ, 0x475569);
          spawnExhaustOrDust(contactX, 1.0, contactZ, 0x334155, 0.22 + peakSev * 0.2);
          AudioFX.playSmash(peakSev, getSpatialAudio(contactX, contactZ));
          pulseHaptic(Math.round(18 + Math.min(1, peakSev) * 28));
        } else if (impactSpeed > 1.8) {
          AudioFX.playCurbThud();
          pulseHaptic(12);
        }

        // Shattered glass bursts & scatters across the road ONLY on genuine crashes!
        if ((e.type !== 'moto' && assessE.shouldShatterGlass) || assessP.shouldShatterGlass) {
          const glassCount = Math.round(4 + peakSev * 6);
          spawnGlassShards(contactX, 1.05, contactZ, glassCount);
          AudioFX.playGlassShatter();
        }

        state.shakeTimer = Math.min(0.38, 0.08 + peakSev * 0.24);
        state.shakeAmp = Math.min(0.55, (0.04 + peakSev * 0.38) * (0.55 + otherRatio));

        if (!e.scored && (assessE.shouldWreckAI || assessE.severity >= 0.24)) {
          e.scored = true;
          const wrongMult = isDrivingWrongWay() ? 1.5 : 1.0;
          const baseVal = e.lethal ? 15000 : e.value;
          const gained = Math.round(baseVal * (0.45 + assessE.severity * 0.65) * state.combo * wrongMult);
          state.loss += gained;
          state.combo = Math.min(8, state.combo + 1);
          state.comboTimer = 3.2;
          const hitWord =
            assessE.severity > 0.72
              ? 'চূর্ণ-বিচূর্ণ!'
              : assessE.severity > 0.38
                ? 'দুমড়ে গেছে!'
                : 'ধাক্কা খেয়েছে!';
          callbacks.onToast(`💥 ${e.label} ${hitWord} +৳${gained.toLocaleString('en-IN')}`, '#ffd000');

          // Only witness pedestrians + disembarking passengers chase!
          triggerAccidentWitnessesAndPassengers(e, contactX, contactZ);
        }

        // Heavy motorcycle crash knocks rider off onto foot beside the downed bike
        if (v && v.kind === 'moto' && assessP.severity >= 0.48 && !state.boardingAnim) {
          finishExitVehicle(v, false, sideSign);
        }
      } else if (e.lethal && !e.damaged && !e.nearMissed && dz < e.halfL + 1.4 && dx < e.halfW + 2.2) {
        e.nearMissed = true;
        const bonus = 1500;
        state.loss += bonus;
        AudioFX.playCharge();
        callbacks.onToast(`🔥 একটুর জন্য বাঁচলেন! +৳${bonus}`, '#6effbe');
      }

      if (Math.abs(e.z) > 195) {
        scene.remove(e.mesh);
        trafficEntities.splice(i, 1);
      }
    }

    for (let i = specialPads.length - 1; i >= 0; i--) {
      const p = specialPads[i];
      p.z += scrollZ;
      p.mesh.position.z = p.z;

      if (!p.used && Math.abs(p.x - state.playerX) < 2.2 && Math.abs(p.z) < 4.0) {
        p.used = true;
        if (p.kind === 'charge') {
          state.battery = 100;
          state.loadSheddingTimer = 4.5;
          AudioFX.playCharge();
          callbacks.onToast('⚡ অবৈধ চার্জ ফুল! এলাকায় লোডশেডিং!', '#facc15');
        } else {
          state.crowdChase = 0;
          chaserAgents.forEach((ca) => scene.remove(ca.mesh));
          chaserAgents = [];
          AudioFX.playBribe();
          callbacks.onToast('☕ সানডে মানডে ক্লোজ! পাবলিকের ধাওয়া শেষ!', '#ff6ec7');
        }
      }

      if (Math.abs(p.z) > 195) {
        scene.remove(p.mesh);
        specialPads.splice(i, 1);
      }
    }

    // Update Debris, Smoke, Sparks & Road-Scattered Glass Shards
    for (let i = debrisParticles.length - 1; i >= 0; i--) {
      const d = debrisParticles[i];
      d.life -= dt;
      d.mesh.position.z += scrollZ;

      if (d.isSmoke) {
        d.mesh.position.x += d.vx * dt;
        d.mesh.position.y += d.vy * dt;
        d.mesh.position.z += d.vz * dt;
        d.mesh.rotation.x += d.rotX * dt;
        d.mesh.rotation.y += d.rotY * dt;
        d.mesh.rotation.z += d.rotZ * dt;
        const expand = d.smokeExpand ?? 1.8;
        d.mesh.scale.multiplyScalar(1 + expand * dt);
        const mat = d.mesh.material as THREE.MeshLambertMaterial;
        const startOp = d.smokeStartOpacity ?? 0.55;
        if (mat) mat.opacity = Math.max(0, (d.life / Math.max(0.01, d.maxLife)) * startOp);
      } else if (d.isGlass) {
        if (!d.settled) {
          d.mesh.position.x += d.vx * dt;
          d.mesh.position.y += d.vy * dt;
          d.mesh.position.z += d.vz * dt;
          d.vy -= 24 * dt;
          d.mesh.rotation.x += d.rotX * dt;
          d.mesh.rotation.y += d.rotY * dt;
          d.mesh.rotation.z += d.rotZ * dt;

          const floorY = getSurfaceY(d.mesh.position.x) + 0.035;
          if (d.mesh.position.y <= floorY) {
            d.mesh.position.y = floorY;
            if (d.vy < -3.2) {
              d.vy = -d.vy * 0.25;
              d.vx *= 0.42;
              d.vz *= 0.42;
            } else {
              d.settled = true;
              d.vx = 0;
              d.vy = 0;
              d.vz = 0;
              // Lie flat on the road surface reflecting sky light
              d.mesh.rotation.x = -Math.PI / 2 + (Math.random() - 0.5) * 0.15;
              d.mesh.rotation.z = Math.random() * Math.PI * 2;
            }
          }
        } else if (d.life < 0.8) {
          if (d.mesh.userData?.sharedMat) {
            d.mesh.scale.multiplyScalar(0.92);
          } else {
            const mat = d.mesh.material as THREE.MeshBasicMaterial;
            if (mat) mat.opacity = Math.max(0, (d.life / 0.8) * 0.85);
          }
        }
      } else if (d.isSpark) {
        d.mesh.position.x += d.vx * dt;
        d.mesh.position.y += d.vy * dt;
        d.mesh.position.z += d.vz * dt;
        d.vy -= 26 * dt;
        d.mesh.scale.multiplyScalar(0.95);
      } else {
        d.mesh.position.x += d.vx * dt;
        d.mesh.position.y += d.vy * dt;
        d.mesh.position.z += d.vz * dt;
        d.vy -= 22 * dt;
        d.mesh.rotation.x += 6 * dt;
        d.mesh.rotation.y += 5 * dt;
      }

      if (d.life <= 0 || Math.abs(d.mesh.position.z) > 195) {
        scene.remove(d.mesh);
        if (!d.mesh.userData?.sharedMat) {
          const mat = d.mesh.material;
          if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
          else mat.dispose();
        }
        debrisParticles.splice(i, 1);
      }
    }

    // Update Flying Detached Vehicle Parts (ডিক্কি, বনেট, দরজা, বাম্পার, হুদ, মিরর)
    updateFlyingParts(scene, flyingParts, dt, scrollZ, ROAD_HALF_W);

    emitHud(false);
  }

  function updateCamera(dt: number): void {
    const safeDt = dt || 0.016;
    const v = state.activeVehicle;
    const isFirstPerson = state.camMode === 2 && state.mode !== 'MENU';

    // Always restore exterior visibility on non-active vehicles
    for (let i = 0; i < drivableVehicles.length; i++) {
      const dv = drivableVehicles[i];
      if (dv !== v) dv.mesh.visible = true;
    }

    const nowMs = performance.now();
    const nowSec = nowMs * 0.001;

    // Smooth yaw & cockpit head-look auto-centering while actively cruising;
    // preserves manual third-person orbit elevation (orbitPitch).
    const autoRecenterDelay = isFirstPerson ? 2400 : 3200;
    if (
      !state.orbitDragging &&
      !state.lookBackHeld &&
      state.mode === 'PLAYING' &&
      Math.abs(state.speed) > 3.5 &&
      nowMs - state.lastCamInputTime > autoRecenterDelay
    ) {
      let yawErr = -state.orbitYaw;
      while (yawErr > Math.PI) yawErr -= Math.PI * 2;
      while (yawErr < -Math.PI) yawErr += Math.PI * 2;
      const recenterRate = isFirstPerson ? 1.8 : 2.6;
      const recenterLerp = 1 - Math.exp(-recenterRate * safeDt);
      state.orbitYaw += yawErr * recenterLerp;
      if (isFirstPerson) {
        state.orbitPitch += (0 - state.orbitPitch) * recenterLerp;
      }
    }

    // Crisp 1:1 tracking while actively dragging; silky settle once released
    const camSmoothRate = state.orbitDragging ? 38 : 16;
    const camSmoothLerp = 1 - Math.exp(-camSmoothRate * safeDt);

    let orbitYawDiff = state.orbitYaw - state.smoothOrbitYaw;
    while (orbitYawDiff > Math.PI) orbitYawDiff -= Math.PI * 2;
    while (orbitYawDiff < -Math.PI) orbitYawDiff += Math.PI * 2;
    state.smoothOrbitYaw += orbitYawDiff * camSmoothLerp;
    while (state.smoothOrbitYaw > Math.PI) state.smoothOrbitYaw -= Math.PI * 2;
    while (state.smoothOrbitYaw < -Math.PI) state.smoothOrbitYaw += Math.PI * 2;
    state.smoothOrbitPitch += (state.orbitPitch - state.smoothOrbitPitch) * camSmoothLerp;
    state.smoothCamZoom += (state.camZoom - state.smoothCamZoom) * (1 - Math.exp(-14 * safeDt));
    state.smoothFpZoom += (state.fpZoom - state.smoothFpZoom) * (1 - Math.exp(-14 * safeDt));

    const targetLookBack = state.lookBackHeld ? Math.PI : 0;
    state.smoothLookBackYaw += (targetLookBack - state.smoothLookBackYaw) * (1 - Math.exp(-20 * safeDt));

    const shakeX = state.shakeTimer > 0 ? (Math.random() - 0.5) * state.shakeAmp : 0;
    const shakeY = state.shakeTimer > 0 ? (Math.random() - 0.5) * state.shakeAmp : 0;

    if (isFirstPerson && v) {
      // Hide exterior shell so zero polygons clip or Z-fight with the interior camera!
      v.mesh.visible = false;
      const cockpitPitch = state.pitch * 0.8;
      const cockpitRoll = v.kind === 'moto' ? state.roll * 0.82 : state.roll * 0.68;
      const cockpitY = v.mesh.position.y;

      const doorOpenAmt =
        typeof v.mesh.userData?.doorOpen === 'number' ? (v.mesh.userData.doorOpen as number) : 0;
      const cockpitDamage = extractCockpitDamageSnapshot(v.mesh, v.damageLevel, _cockpitDmg);

      const rig = cockpitManager.sync(
        true,
        v.kind,
        v.mesh.position.x,
        cockpitY,
        v.mesh.position.z,
        state.playerHeading,
        cockpitPitch,
        cockpitRoll,
        state.steerAngle,
        Math.abs(state.speed) / (v.maxSpeed || 24),
        state.rainIntensity,
        safeDt,
        v.passengerCount,
        state.activeSeatIndex,
        doorOpenAmt,
        cockpitDamage,
        nowSec
      );

      const seatIdx = rig ? Math.max(0, Math.min(rig.seats.length - 1, state.activeSeatIndex)) : 0;
      const activeSeat = rig?.seats[seatIdx];
      const isDriver = Boolean(!activeSeat || activeSeat.isDriver);

      // Maintain wide natural horizontal FOV (~96°+) + distortion-free user zoom
      const minHorizRad = (96 * Math.PI) / 180;
      const aspectFov =
        (2 * Math.atan(Math.tan(minHorizRad * 0.5) / Math.max(0.48, camera.aspect)) * 180) /
        Math.PI;
      const baseFpFov =
        Math.max(68, Math.min(84, aspectFov)) + Math.min(7.5, Math.abs(state.speed) * 0.24);
      const targetFov = Math.max(38, Math.min(92, baseFpFov / state.smoothFpZoom));
      const fovLerp = 1 - Math.exp(-7 * safeDt);
      const nextFov = camera.fov + (targetFov - camera.fov) * fovLerp;
      if (Math.abs(nextFov - camera.fov) > 0.08) {
        camera.fov = nextFov;
        camera.updateProjectionMatrix();
      }

      if (rig) {
        const baseEyeX = activeSeat ? activeSeat.eyeLocal[0] : rig.eyeLocal.x;
        const baseEyeY = activeSeat ? activeSeat.eyeLocal[1] : rig.eyeLocal.y;
        const baseEyeZ = activeSeat ? activeSeat.eyeLocal[2] : rig.eyeLocal.z;
        const baseLookX = activeSeat ? activeSeat.lookLocal[0] : rig.lookLocal.x;
        const baseLookY = activeSeat ? activeSeat.lookLocal[1] : rig.lookLocal.y;
        const baseLookZ = activeSeat ? activeSeat.lookLocal[2] : rig.lookLocal.z;

        // Keep camera steady on small steering taps (deadzone < 0.35), with only subtle silky look-into-turn on deep sustained bends
        const absSteerAng = Math.abs(state.steerAngle);
        const sustainedSteer =
          absSteerAng > 0.35
            ? Math.sign(state.steerAngle) * ((absSteerAng - 0.35) / 0.65)
            : 0;
        const speedBlend = Math.min(1, Math.abs(state.speed) / 6.0);
        const targetHeadYaw = isDriver
          ? sustainedSteer * (v.isHeavy ? 0.035 : 0.05) * speedBlend
          : 0;
        const targetHeadSway = -state.roll * 0.05;
        const headYawLerp = 1 - Math.exp(-(Math.abs(targetHeadYaw) > Math.abs(state.fpHeadYaw) ? 2.8 : 4.0) * safeDt);
        const headSwayLerp = 1 - Math.exp(-4.5 * safeDt);
        state.fpHeadYaw += (targetHeadYaw - state.fpHeadYaw) * headYawLerp;
        state.fpHeadSway += (targetHeadSway - state.fpHeadSway) * headSwayLerp;

        const fpStiff = 78;
        const fpDamp = 13.5;
        state.fpImpactVelX += (-state.fpImpactX * fpStiff - state.fpImpactVelX * fpDamp) * safeDt;
        state.fpImpactVelY += (-state.fpImpactY * fpStiff - state.fpImpactVelY * fpDamp) * safeDt;
        state.fpImpactVelZ += (-state.fpImpactZ * fpStiff - state.fpImpactVelZ * fpDamp) * safeDt;
        state.fpImpactX = Math.max(-0.22, Math.min(0.22, state.fpImpactX + state.fpImpactVelX * safeDt));
        state.fpImpactY = Math.max(-0.14, Math.min(0.14, state.fpImpactY + state.fpImpactVelY * safeDt));
        state.fpImpactZ = Math.max(-0.24, Math.min(0.24, state.fpImpactZ + state.fpImpactVelZ * safeDt));

        const camRoll = v.kind === 'moto' ? cockpitRoll * 0.65 : cockpitRoll * 0.38;
        _fpEuler.set(cockpitPitch, state.playerHeading, camRoll, 'YXZ');
        _fpQuat.setFromEuler(_fpEuler);

        _fpSeatVec.set(
          baseEyeX + state.seatOffset.x + state.fpHeadSway + state.fpImpactX,
          baseEyeY + state.seatOffset.y + state.fpImpactY,
          baseEyeZ + state.seatOffset.z + state.fpImpactZ
        );

        _fpEye.copy(_fpSeatVec).applyQuaternion(_fpQuat);
        _fpEye.x += v.mesh.position.x + shakeX * 0.2;
        _fpEye.y += cockpitY + shakeY * 0.2;
        _fpEye.z += v.mesh.position.z;

        // Level-horizon 360-degree cockpit head-look: keep natural windshield/hood gaze when looking ahead,
        // and transition smoothly to a level eye horizon when glancing sideways or backward!
        const dxLook = baseLookX - baseEyeX;
        const dyLook = baseLookY - baseEyeY;
        const dzLook = baseLookZ - baseEyeZ;
        const horizLookLen = Math.max(0.1, Math.hypot(dxLook, dzLook));
        const basePitch = Math.atan2(dyLook, horizLookLen);
        const baseYaw = Math.atan2(-dxLook, Math.max(0.1, -dzLook));

        let headOrbitYaw = state.smoothOrbitYaw + state.smoothLookBackYaw;
        while (headOrbitYaw > Math.PI) headOrbitYaw -= Math.PI * 2;
        while (headOrbitYaw < -Math.PI) headOrbitYaw += Math.PI * 2;

        const centerBias = Math.max(0, Math.cos(Math.min(Math.PI * 0.5, Math.abs(headOrbitYaw) * 1.15)));
        const clampedOrbitPitch = Math.max(-0.68, Math.min(0.72, -state.smoothOrbitPitch));
        _fpRelLook.set(0, 0, -12);
        _fpLookEuler.set(
          clampedOrbitPitch + basePitch * centerBias,
          headOrbitYaw + (state.fpHeadYaw + baseYaw) * centerBias,
          0,
          'YXZ'
        );
        _fpLookQuat.setFromEuler(_fpLookEuler);
        _fpRelLook.applyQuaternion(_fpLookQuat);

        _fpLook.copy(_fpSeatVec).add(_fpRelLook).applyQuaternion(_fpQuat);
        _fpLook.x += v.mesh.position.x;
        _fpLook.y += cockpitY;
        _fpLook.z += v.mesh.position.z;

        _fpUp.set(0, 1, 0).applyQuaternion(_fpQuat);
        camera.up.copy(_fpUp);
        camera.position.copy(_fpEye);
        camera.lookAt(_fpLook);
        return;
      }
    }

    // Third-person or On-Foot camera (true vehicle-centered spherical 360 orbit + zoom)
    const fpDecay = Math.exp(-8 * safeDt);
    state.fpImpactX *= fpDecay;
    state.fpImpactY *= fpDecay;
    state.fpImpactZ *= fpDecay;
    state.fpImpactVelX *= fpDecay;
    state.fpImpactVelY *= fpDecay;
    state.fpImpactVelZ *= fpDecay;
    camera.up.set(0, 1, 0);
    if (v) v.mesh.visible = true;
    else playerAvatar.visible = !isFirstPerson;
    cockpitManager.sync(false, null, 0, 0, 0, 0, 0, 0, 0, 0, 0, safeDt);

    const portraitFovBoost = camera.aspect < 0.85 ? Math.min(11, (0.85 - camera.aspect) * 26) : 0;
    const targetFov = 58 + portraitFovBoost + Math.min(10, Math.abs(state.speed) * 0.52);
    if (Math.abs(camera.fov - targetFov) > 0.05) {
      camera.fov += (targetFov - camera.fov) * (1 - Math.exp(-6 * safeDt));
      camera.updateProjectionMatrix();
    }

    let diff = state.playerHeading - state.camHeading;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    const speedFollowBoost = v ? Math.min(3.2, Math.abs(state.speed) * 0.085) : 0;
    const baseFollow = isFirstPerson
      ? 20
      : !v
        ? 22
        : (v.isHeavy ? 5.8 : 7.6) + speedFollowBoost;
    const followStiffness = !v ? baseFollow : state.orbitDragging ? baseFollow * 0.35 : baseFollow;
    state.camHeading += diff * (1 - Math.exp(-followStiffness * safeDt));

    let totalOrbitYaw = state.smoothOrbitYaw + state.smoothLookBackYaw;
    while (totalOrbitYaw > Math.PI) totalOrbitYaw -= Math.PI * 2;
    while (totalOrbitYaw < -Math.PI) totalOrbitYaw += Math.PI * 2;

    if (isFirstPerson && !v) {
      // First-person walking on foot: steady eye height + natural pitch/yaw look ray
      const eyeY = playerAvatar.position.y + 1.66;
      const yaw = state.camHeading + totalOrbitYaw;
      const pitch = Math.max(-0.68, Math.min(0.72, -state.smoothOrbitPitch));
      const lookDist = 18;
      const cosP = Math.cos(pitch);
      const fwdX = -Math.sin(yaw) * cosP;
      const fwdY = Math.sin(pitch);
      const fwdZ = -Math.cos(yaw) * cosP;

      camera.position.set(
        state.playerX + Math.sin(yaw) * 0.1 + shakeX,
        eyeY + shakeY,
        Math.cos(yaw) * 0.1
      );
      camera.lookAt(
        state.playerX + fwdX * lookDist,
        eyeY + fwdY * lookDist,
        fwdZ * lookDist
      );
      return;
    }

    // Vehicle-centered spherical Third-Person chase + full 360 orbit camera
    const isFarCam = state.camMode === 1;
    const basePitch = !v ? (isFarCam ? 0.25 : 0.18) : isFarCam ? 0.28 : 0.22;
    const pitch = Math.max(0.03, Math.min(1.16, basePitch + state.smoothOrbitPitch));
    const baseDist = v
      ? (isFarCam ? v.camDist * 1.32 : v.camDist * 0.92) + state.camLag
      : isFarCam
        ? 5.8
        : 4.0;
    const zoomDist = baseDist * state.smoothCamZoom;

    const absOrbit = Math.abs(totalOrbitYaw);
    const orbitForwardFade = Math.max(0, Math.cos(Math.min(Math.PI * 0.5, absOrbit * 1.35)));
    const forwardLead =
      (v ? (v.isHeavy ? 2.3 : 1.65) : 0.72) * orbitForwardFade * Math.min(1, state.smoothCamZoom);
    const carFwdX = -Math.sin(state.camHeading);
    const carFwdZ = -Math.cos(state.camHeading);

    const focusY = v ? (v.isHeavy ? 1.55 : v.kind === 'rickshaw' ? 1.05 : 0.95) : 1.32;
    const targetX = state.playerX + carFwdX * forwardLead;
    const targetY = focusY + 0.16 * orbitForwardFade;
    const targetZ = carFwdZ * forwardLead;

    const totalYaw = state.camHeading + totalOrbitYaw;
    const horizDist = Math.cos(pitch) * zoomDist;
    const camX = targetX + Math.sin(totalYaw) * horizDist + shakeX;
    const camY = Math.max(0.65, targetY + Math.sin(pitch) * zoomDist + shakeY);
    const camZ = targetZ + Math.cos(totalYaw) * horizDist;

    camera.position.set(camX, camY, camZ);
    camera.lookAt(targetX, targetY, targetZ);
  }

  // Event listeners (responsive 360 drag, pinch handoff, wheel zoom, double-tap reset, R/B keys)
  const canvas = renderer.domElement;
  let lastTapTime = 0;
  let lastTapX = 0;
  let lastTapY = 0;
  const activePointers = new Map<number, { x: number; y: number }>();
  let lastPinchDist = 0;

  function applyZoomStep(scaleFactor: number): void {
    const isFp = state.camMode === 2 && state.mode !== 'MENU' && Boolean(state.activeVehicle);
    if (isFp) {
      state.fpZoom = Math.max(0.88, Math.min(1.65, state.fpZoom * scaleFactor));
    } else {
      state.camZoom = Math.max(0.45, Math.min(2.1, state.camZoom * scaleFactor));
    }
    state.lastCamInputTime = performance.now();
    emitHud(false);
  }

  function clearAllPointers(): void {
    activePointers.clear();
    lastPinchDist = 0;
    state.orbitDragging = false;
    state.orbitPointerId = null;
  }

  const onCanvasContextMenu = (e: Event) => e.preventDefault();
  const onPointerDown = (e: PointerEvent) => {
    e.preventDefault();
    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }

    if (activePointers.size >= 2) {
      const pts = Array.from(activePointers.values());
      lastPinchDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      state.orbitDragging = false;
      state.orbitPointerId = null;
      return;
    }

    const now = performance.now();
    const tapDist = Math.hypot(e.clientX - lastTapX, e.clientY - lastTapY);
    if (now - lastTapTime < 280 && tapDist < 36 && state.dragTotalDist < 12) {
      resetCameraView();
      lastTapTime = 0;
    } else {
      lastTapTime = now;
      lastTapX = e.clientX;
      lastTapY = e.clientY;
    }

    state.dragTotalDist = 0;
    state.orbitDragging = true;
    state.orbitPointerId = e.pointerId;
    state.lastMouseX = e.clientX;
    state.lastMouseY = e.clientY;
    state.lastCamInputTime = now;
  };
  const onPointerMove = (e: PointerEvent) => {
    if (e.pointerType === 'mouse' && e.buttons === 0 && state.orbitDragging) {
      clearAllPointers();
      return;
    }
    if (activePointers.has(e.pointerId)) {
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }
    if (activePointers.size >= 2) {
      e.preventDefault();
      const pts = Array.from(activePointers.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      if (lastPinchDist > 4 && dist > 4) {
        const isFp = state.camMode === 2 && state.mode !== 'MENU' && Boolean(state.activeVehicle);
        const ratio = dist / lastPinchDist;
        applyZoomStep(isFp ? ratio : 1 / ratio);
      }
      lastPinchDist = dist;
      return;
    }
    if (!state.orbitDragging || e.pointerId !== state.orbitPointerId) return;
    e.preventDefault();
    const dx = e.clientX - state.lastMouseX;
    const dy = e.clientY - state.lastMouseY;
    state.lastMouseX = e.clientX;
    state.lastMouseY = e.clientY;
    state.dragTotalDist += Math.hypot(dx, dy);
    state.lastCamInputTime = performance.now();

    const isFp = state.camMode === 2 && state.mode !== 'MENU';
    const isOnFootLook = !state.activeVehicle && state.mode === 'PLAYING';
    if (isOnFootLook) {
      // Ark-Mobile style right-side drag: turns player movement & facing direction directly!
      const yawSens = isFp ? 0.0062 / Math.max(0.85, state.fpZoom) : 0.0068;
      state.playerHeading -= dx * yawSens;
      if (state.playerHeading > Math.PI) state.playerHeading -= Math.PI * 2;
      if (state.playerHeading < -Math.PI) state.playerHeading += Math.PI * 2;
      state.orbitYaw = 0;
      state.smoothOrbitYaw = 0;
      if (isFp) {
        state.orbitPitch = Math.max(-0.72, Math.min(0.68, state.orbitPitch + dy * yawSens * 0.9));
      } else {
        const basePitch = state.camMode === 1 ? 0.25 : 0.18;
        state.orbitPitch = Math.max(
          0.03 - basePitch,
          Math.min(1.08 - basePitch, state.orbitPitch + dy * 0.0056)
        );
      }
    } else if (isFp) {
      const sens = 0.0062 / Math.max(0.85, state.fpZoom);
      state.orbitYaw -= dx * sens;
      if (state.orbitYaw > Math.PI) state.orbitYaw -= Math.PI * 2;
      if (state.orbitYaw < -Math.PI) state.orbitYaw += Math.PI * 2;
      // Direct deadzone-free clamp matching render pitch bounds [-0.68, +0.72]
      state.orbitPitch = Math.max(-0.72, Math.min(0.68, state.orbitPitch + dy * sens * 0.9));
    } else {
      state.orbitYaw -= dx * 0.0075;
      if (state.orbitYaw > Math.PI) state.orbitYaw -= Math.PI * 2;
      if (state.orbitYaw < -Math.PI) state.orbitYaw += Math.PI * 2;
      const basePitch = state.camMode === 1 ? 0.28 : 0.22;
      state.orbitPitch = Math.max(
        0.03 - basePitch,
        Math.min(1.16 - basePitch, state.orbitPitch + dy * 0.0058)
      );
    }
  };
  const onPointerEnd = (e: PointerEvent) => {
    activePointers.delete(e.pointerId);
    if (activePointers.size < 2) {
      lastPinchDist = 0;
    }
    // Seamless handoff from 2-finger pinch back to 1-finger orbit drag
    if (activePointers.size === 1) {
      const next = activePointers.entries().next().value as
        | [number, { x: number; y: number }]
        | undefined;
      if (next) {
        state.orbitDragging = true;
        state.orbitPointerId = next[0];
        state.lastMouseX = next[1].x;
        state.lastMouseY = next[1].y;
        state.lastCamInputTime = performance.now();
        return;
      }
    }
    if (e.pointerId !== state.orbitPointerId && activePointers.size > 0) return;
    state.orbitDragging = false;
    state.orbitPointerId = null;
    state.lastCamInputTime = performance.now();
  };
  const onWheel = (e: WheelEvent) => {
    e.preventDefault();
    const isFp = state.camMode === 2 && state.mode !== 'MENU' && Boolean(state.activeVehicle);
    const delta = Math.max(-120, Math.min(120, e.deltaY));
    const step = Math.exp(delta * 0.0014);
    applyZoomStep(isFp ? 1 / step : step);
  };
  const onWindowBlur = () => {
    clearAllPointers();
    state.lookBackHeld = false;
  };

  canvas.addEventListener('contextmenu', onCanvasContextMenu);
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerEnd);
  canvas.addEventListener('pointercancel', onPointerEnd);
  canvas.addEventListener('lostpointercapture', onPointerEnd);
  canvas.addEventListener('wheel', onWheel, { passive: false });
  window.addEventListener('blur', onWindowBlur);

  const onContextLost = (e: Event) => {
    e.preventDefault();
    callbacks.onContextLost?.(true);
  };
  const onContextRestored = () => {
    callbacks.onContextLost?.(false);
  };
  canvas.addEventListener('webglcontextlost', onContextLost);
  canvas.addEventListener('webglcontextrestored', onContextRestored);

  let orientTimerA: ReturnType<typeof setTimeout> | null = null;
  let orientTimerB: ReturnType<typeof setTimeout> | null = null;

  const onResize = () => {
    const w = mountEl.clientWidth || window.innerWidth;
    const h = mountEl.clientHeight || window.innerHeight;
    camera.aspect = w / Math.max(1, h);
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(calcTargetPixelRatio(w, h));
    renderer.setSize(w, h, false);
  };
  const onOrientationChange = () => {
    onResize();
    if (orientTimerA) clearTimeout(orientTimerA);
    if (orientTimerB) clearTimeout(orientTimerB);
    orientTimerA = setTimeout(onResize, 120);
    orientTimerB = setTimeout(onResize, 320);
  };
  window.addEventListener('resize', onResize);
  window.addEventListener('orientationchange', onOrientationChange);
  window.visualViewport?.addEventListener('resize', onResize);
  const resizeObserver =
    typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => onResize()) : null;
  resizeObserver?.observe(mountEl);

  const onKeyDown = (e: KeyboardEvent) => {
    const k = e.key.toLowerCase();
    if (k === 'arrowleft' || k === 'a') state.keys.left = true;
    if (k === 'arrowright' || k === 'd') state.keys.right = true;
    if (k === 'arrowup' || k === 'w') state.keys.gas = true;
    if (k === 'arrowdown' || k === 's') state.keys.brake = true;
    if (e.key === 'Shift') state.keys.boost = true;
    if (e.code === 'Space') {
      e.preventDefault();
      triggerSoundBomb();
    }
    if (k === 'f' || k === 'e') toggleEnterExitVehicle();
    if (k === 'c') cycleCameraMode();
    if (k === 't') cycleTimeWeather();
    if (k === 'p') togglePause();
    if (k === 'o') toggleVehicleDoor();
    if (k === 'l') toggleHeadlights();
    if (k === 'b') state.lookBackHeld = true;
    if (k === '=' || k === '+') applyZoomStep(state.camMode === 2 ? 1.12 : 0.88);
    if (k === '-' || k === '_') applyZoomStep(state.camMode === 2 ? 0.89 : 1.14);
    if (k === '0' || k === 'r') {
      resetCameraView();
    }
    if ((k === '[' || k === ']') && state.activeVehicle && state.mode === 'PLAYING') {
      const seats = cockpitManager.getSeats(state.activeVehicle.kind);
      if (seats.length > 1) {
        const dir = k === ']' ? 1 : -1;
        setActiveSeat((state.activeSeatIndex + dir + seats.length) % seats.length);
      }
    }
    if (k >= '1' && k <= '9' && state.activeVehicle && state.mode === 'PLAYING') {
      const idx = Number(k) - 1;
      const seats = cockpitManager.getSeats(state.activeVehicle.kind);
      if (idx < seats.length) setActiveSeat(idx);
    }
  };

  const onKeyUp = (e: KeyboardEvent) => {
    const k = e.key.toLowerCase();
    if (k === 'arrowleft' || k === 'a') state.keys.left = false;
    if (k === 'arrowright' || k === 'd') state.keys.right = false;
    if (k === 'arrowup' || k === 'w') state.keys.gas = false;
    if (k === 'arrowdown' || k === 's') state.keys.brake = false;
    if (e.key === 'Shift') state.keys.boost = false;
    if (k === 'b') state.lookBackHeld = false;
  };

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  let disposed = false;
  let frameId = 0;
  let lastFrameTime = performance.now();

  function afterDraw(cb: () => void): void {
    const gl = renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const syncStatus = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
      if (syncStatus === gl.UNSIGNALED) {
        frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        frameId = window.setTimeout(cb, 80);
      }
    };
    frameId = window.setTimeout(poll, 5);
  }

  function tick(): void {
    if (disposed) return;
    const now = performance.now();
    const dt = Math.min(0.05, (now - lastFrameTime) / 1000 || 0.016);
    lastFrameTime = now;

    if (state.mode === 'PLAYING') {
      updateGame(dt);
    } else if (state.mode === 'MENU') {
      state.orbitYaw = Math.sin(now * 0.0005) * 0.35;
    }

    updateCamera(dt);
    if (previewView) {
      camera.up.set(0, 1, 0);
      camera.position.set(...previewView.pos);
      camera.lookAt(...previewView.look);
      if (scene.fog instanceof THREE.FogExp2) scene.fog.density = 0.0011;
      if (justCampusGroup) justCampusGroup.position.z = -34;
    }
    updateTrafficHeadlightBeams(currentNightFactor, now * 0.001);
    skySystem.syncToCamera(camera.position, now * 0.001);
    renderer.render(scene, camera);

    if (isSoftwareGl) {
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }
  }

  emitHud(true);
  if (isSoftwareGl) {
    skySystem.syncToCamera(camera.position, performance.now() * 0.001);
    renderer.render(scene, camera);
    afterDraw(tick);
  } else {
    frameId = requestAnimationFrame(tick);
  }

  return {
    startGame,
    togglePause,
    toggleEnterExitVehicle,
    triggerSoundBomb,
    cycleCameraMode,
    resetCameraView,
    setLookBack,
    cycleTimeWeather,
    toggleSound,
    setKeyControl,
    setAnalogControl,
    setSeatOffset,
    resetSeatOffset,
    setActiveSeat,
    toggleAutoDriver,
    toggleVehicleDoor,
    toggleHeadlights,
    dispose() {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      AudioFX.updateEngine(0, null, false);
      AudioFX.updateTrafficEngines({
        active: false,
        inQuietOrOpenVehicle: true,
        entries: {},
      });
      AudioFX.updateRain(0, false);
      AudioFX.updateAmbience({
        active: false,
        absSpeed: 0,
        insideCampus: false,
        nightFactor: 0,
        loadShedding: false,
        inVehicle: false,
      });

      if (orientTimerA) clearTimeout(orientTimerA);
      if (orientTimerB) clearTimeout(orientTimerB);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onOrientationChange);
      window.visualViewport?.removeEventListener('resize', onResize);
      window.removeEventListener('blur', onWindowBlur);
      resizeObserver?.disconnect();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      canvas.removeEventListener('contextmenu', onCanvasContextMenu);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerEnd);
      canvas.removeEventListener('pointercancel', onPointerEnd);
      canvas.removeEventListener('lostpointercapture', onPointerEnd);
      canvas.removeEventListener('wheel', onWheel);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);

      cockpitManager.dispose();
      skySystem.dispose();
      rainGeo.dispose();
      rainMat.dispose();
      sharedSmokeGeo.dispose();
      sharedDebrisGeo.dispose();
      sharedDebrisMats.forEach((m) => m.dispose());
      sharedShardGeo.dispose();
      sharedShardMats.forEach((m) => m.dispose());
      sharedSparkGeo.dispose();
      sharedSparkMats.forEach((m) => m.dispose());
      skidGeo.dispose();
      skidPool.forEach((s) => s.mat.dispose());
      activeVehicleBeam.geometry.dispose();
      (activeVehicleBeam.material as THREE.Material).dispose();
      activeRoadLightPool.geometry.dispose();
      (activeRoadLightPool.material as THREE.Material).dispose();
      npcPoolGeo.dispose();
      npcHeadlightPool.forEach((slot) => {
        slot.poolMat.dispose();
        slot.flareAMat.dispose();
        slot.flareBMat.dispose();
      });
      playerFlareAMat.dispose();
      playerFlareBMat.dispose();
      playerHeadlightSpot.dispose();
      streetPointLightA.dispose();
      streetPointLightB.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (canvas.parentNode === mountEl) {
        mountEl.removeChild(canvas);
      }
    },
  };
}
