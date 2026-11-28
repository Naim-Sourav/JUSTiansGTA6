import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { AudioFX } from './audio';
import { CockpitManager } from './cockpit';
import {
  applyLocalVehicleDent,
  AvatarLimbs,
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
  buildRoadsideTree,
  buildTruck,
  buildUtilityPole,
  resetVehicleDamage,
  ROAD_HALF_W,
} from './models';
import {
  createPatchedAsphaltTexture,
  createSandyShoulderTexture,
  createShopSignTexture,
  setTextureAnisotropy,
} from './textures';
import type {
  ChaserAgent,
  DebrisParticle,
  DrivableVehicle,
  EngineCallbacks,
  EngineSoundProfile,
  EnterableCandidate,
  GameMode,
  HudSnapshot,
  KeyControlName,
  SeatOffset,
  SpecialPad,
  TimeOfDayPhase,
  TrafficEntity,
  VehicleKind,
  WaitingPassenger,
  WeatherState,
} from './types';

// Pre-allocated colors for zero-GC day/night & weather transitions
const _skyDay = new THREE.Color(0x8ab6e8);
const _skyDusk = new THREE.Color(0xe58d67);
const _skyNight = new THREE.Color(0x0c1324);
const _skyDawn = new THREE.Color(0x9ab8d4);
const _skyStormDay = new THREE.Color(0x6b7c8f);
const _skyStormNight = new THREE.Color(0x090f1c);
const _skyMix = new THREE.Color();
const _stormTint = new THREE.Color();

const _cloudWhite = new THREE.Color(0xfdfdfd);
const _cloudTint = new THREE.Color();

const _sunDay = new THREE.Color(0xfff7e6);
const _sunDusk = new THREE.Color(0xff9c5b);
const _sunNight = new THREE.Color(0x7aa2d8);
const _sunMix = new THREE.Color();

const _hemiSkyDay = new THREE.Color(0xb2d4f5);
const _hemiSkyNight = new THREE.Color(0x283a5e);
const _hemiGroundDay = new THREE.Color(0x8a7c5e);
const _hemiGroundNight = new THREE.Color(0x161b26);
const _hemiSkyMix = new THREE.Color();
const _hemiGroundMix = new THREE.Color();

const _roadDryTint = new THREE.Color(0xffffff);
const _roadWetTint = new THREE.Color(0x687382);
const _roadTintMix = new THREE.Color();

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

const SOUND_BOMB_LINES = [
  '📢 রাস্তা কি তোর বাপের?!',
  '⚡ দেশি টেসলা, নো ব্রেক!',
  '📢 সাইড দে মামা, যবিপ্রবি ক্লাস আছে!',
  '🔥 উল্টো দিকই আসল রাস্তা!',
  '📢 হর্ন শুনিস না ক্যান?!',
  '😎 লাইসেন্স নাই, কনফিডেন্স আছে!',
];

const STORAGE_KEY = 'baper_rasta_jashore_best_loss';
const SEAT_STORAGE_KEY = 'baper_rasta_seat_offset';
const LANES_WRONG = [-2.8];
const LANES_RIGHT = [2.8];

interface ObstacleBox {
  x: number;
  z: number;
  halfW: number;
  halfL: number;
  speed: number;
  dir: number; // +1 for +Z, -1 for -Z, 0 for stopped
  ref: TrafficEntity | DrivableVehicle | 'player';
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
  cycleTimeWeather: () => void;
  toggleSound: () => void;
  setKeyControl: (key: KeyControlName, pressed: boolean) => void;
  setSeatOffset: (patch: Partial<SeatOffset>) => void;
  resetSeatOffset: () => void;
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
    playerX: 2.8,
    playerHeading: 0,
    camHeading: 0,
    steerAngle: 0,
    velX: 0,
    velZ: 0,
    pitch: 0,
    pitchVel: 0,
    roll: 0,
    rollVel: 0,
    heave: 0,
    heaveVel: 0,
    wasOnFootpath: false,
    exhaustTimer: 0,
    camLag: 0,
    activeVehicle: null as DrivableVehicle | null,
    nearbyVehicle: null as EnterableCandidate | null,
    walkCycle: 0,
    distance: 0,
    trafficSpawnTimer: 0.9,
    padSpawnTimer: 6.5,
    passengerSpawnTimer: 3.0,
    bombCooldown: 0,
    loadSheddingTimer: 0,
    dayTime: 0.14, // 0..1 cycle (0.0-0.42 day, 0.42-0.54 dusk, 0.54-0.88 night, 0.88-1.0 dawn)
    weather: 'clear' as WeatherState,
    weatherTimer: 18,
    rainIntensity: 0,
    windGust: -3.5,
    lightningFlash: 0,
    lightningTimer: 5,
    rainSplashTimer: 0,
    shakeTimer: 0,
    shakeAmp: 0,
    camMode: 0,
    orbitDragging: false,
    orbitPointerId: null as number | null,
    orbitYaw: 0,
    orbitPitch: 0,
    lastCamInputTime: 0,
    lastMouseX: 0,
    lastMouseY: 0,
    gameOverReason: null as 'bus' | 'battery' | 'crowd' | null,
    seatOffset: savedSeat,
    keys: {
      left: false,
      right: false,
      gas: false,
      boost: false,
      brake: false,
    },
  };

  const isSoftwareGl = detectSoftwareWebGL();
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x8ab6e8);
  scene.fog = new THREE.FogExp2(0x8ab6e8, 0.0085);

  const initW = mountEl.clientWidth || window.innerWidth;
  const initH = mountEl.clientHeight || window.innerHeight;
  const camera = new THREE.PerspectiveCamera(60, initW / Math.max(1, initH), 0.1, 320);

  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl,
    powerPreference: 'high-performance',
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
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
  pmremGenerator.dispose();

  const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x4b5563, 0.72);
  scene.add(hemiLight);

  const dirLight = new THREE.DirectionalLight(0xfff7e6, 0.92);
  dirLight.position.set(22, 42, 18);
  scene.add(dirLight);

  let roadAsphaltTex: THREE.CanvasTexture | null = null;
  let brickFootpathTex: THREE.CanvasTexture | null = null;
  let roadMeshMat: THREE.MeshLambertMaterial | null = null;
  let lampMat: THREE.MeshBasicMaterial | null = null;
  let cloudMat: THREE.MeshBasicMaterial | null = null;
  let roadLinesGroup = new THREE.Group();
  const medianBlocks: THREE.Mesh[] = [];
  const streetPoles: THREE.Group[] = [];
  const footpathWalkers: THREE.Group[] = [];
  const roadsideBuildings: THREE.Group[] = [];
  let justCampusGroup: THREE.Group | null = null;

  let playerGroup: THREE.Group;
  let playerDriverGroup: THREE.Group;
  let playerWheels: THREE.Group[] = [];
  let headlightBeam: THREE.Mesh;
  let activeVehicleBeam: THREE.Mesh;
  let playerAvatar: THREE.Group;
  let avatarLimbs: AvatarLimbs;

  const RAIN_COUNT = 380;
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

  const SHIRT_COLS = [0x2563eb, 0xdc2626, 0x16a34a, 0xd97706, 0x7c3aed, 0x0f766e];

  function buildEnvironment(): void {
    // Sandy dirt ground like the real Jessore road surroundings
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(460, 460),
      new THREE.MeshLambertMaterial({ color: 0xc7b083 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.05;
    scene.add(ground);

    roadAsphaltTex = createPatchedAsphaltTexture();
    roadMeshMat = new THREE.MeshLambertMaterial({ map: roadAsphaltTex });
    const roadMesh = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_HALF_W * 2, 420), roadMeshMat);
    roadMesh.rotation.x = -Math.PI / 2;
    roadMesh.position.y = 0.01;
    scene.add(roadMesh);

    // Sandy shoulders on both sides (the real road has dirt/sand edges)
    brickFootpathTex = createSandyShoulderTexture();
    const footpathMat = new THREE.MeshLambertMaterial({ map: brickFootpathTex });
    [-1, 1].forEach((side) => {
      const fp = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.24, 420), footpathMat);
      fp.position.set(side * (ROAD_HALF_W + 2.6), 0.12, 0);
      scene.add(fp);
    });

    roadLinesGroup = new THREE.Group();
    const dashMat = new THREE.MeshBasicMaterial({ color: 0xd8d4c8, transparent: true, opacity: 0.55 });
    for (let z = -200; z <= 200; z += 8) {
      const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 3.6), dashMat);
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(0, 0.03, z);
      roadLinesGroup.add(dash);
    }
    scene.add(roadLinesGroup);

    // Weathered concrete kerb (the photo road has plain unpainted edges)
    const curbYellow = new THREE.MeshLambertMaterial({ color: 0xa79b83 });
    const curbBlack = new THREE.MeshLambertMaterial({ color: 0x93886f });
    for (let i = 0; i < 64; i++) {
      const z = -226 + i * 4;
      const mat = i % 2 === 0 ? curbYellow : curbBlack;
      [-1, 1].forEach((side) => {
        const curb = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.28, 3.9), mat);
        curb.position.set(side * (ROAD_HALF_W + 0.16), 0.14, z);
        scene.add(curb);
        medianBlocks.push(curb);
      });
    }

    // Big leafy trees lining both sides — the photo's tree-canopied road
    const roadsideTrees: Array<{ grp: THREE.Group; side: number }> = [];
    for (let i = 0; i < 18; i++) {
      const z = -214 + i * 24 + ((i * 7) % 9);
      [-1, 1].forEach((side, sIdx) => {
        const tree = buildRoadsideTree(i * 2 + sIdx);
        const jitter = ((i * 13 + sIdx * 5) % 7) * 0.55;
        tree.position.set(side * (ROAD_HALF_W + 3.9 + jitter), 0.24, z + sIdx * 11);
        tree.rotation.y = ((i * 31 + sIdx * 17) % 360) * (Math.PI / 180);
        tree.scale.setScalar(1.15 + ((i + sIdx) % 3) * 0.13);
        scene.add(tree);
        roadsideTrees.push({ grp: tree, side });
      });
    }

    // Concrete electric utility poles with wire bundles along both sides
    const wireMat = new THREE.MeshBasicMaterial({ color: 0x27272a });
    const leftPoles: THREE.Vector3[] = [];
    const rightPoles: THREE.Vector3[] = [];
    for (let i = 0; i < 11; i++) {
      const z = -216 + i * 36;
      [-1, 1].forEach((side) => {
        const pole = buildUtilityPole();
        const px = side * (ROAD_HALF_W + 3.4);
        pole.position.set(px, 0.24, z);
        scene.add(pole);
        (side === -1 ? leftPoles : rightPoles).push(new THREE.Vector3(px, 0, z));
      });
    }
    const addWire = (ax: number, ay: number, az: number, bx: number, by: number, bz: number) => {
      const a = new THREE.Vector3(ax, ay, az);
      const dir = new THREE.Vector3().subVectors(new THREE.Vector3(bx, by, bz), a);
      const len = dir.length();
      if (len < 0.01) return;
      const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, len, 5), wireMat);
      wire.position.copy(a).addScaledVector(dir, 0.5);
      wire.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
      scene.add(wire);
    };
    [leftPoles, rightPoles].forEach((piers) => {
      const side = piers === leftPoles ? -1 : 1;
      for (let i = 0; i < piers.length - 1; i++) {
        const a = piers[i];
        const b = piers[i + 1];
        addWire(a.x, 8.05, a.z, b.x, 8.05, b.z);
        addWire(a.x, 7.3, a.z, b.x, 7.3, b.z);
        addWire(a.x + side * 0.75, 8.05, a.z, b.x + side * 0.75, 8.05, b.z);
      }
    });
    // Wires spanning across the road (as in the photo)
    for (let i = 1; i < leftPoles.length; i += 3) {
      const l = leftPoles[i];
      const r = rightPoles[i];
      addWire(l.x, 7.95, l.z, r.x, 7.7, r.z);
      addWire(l.x, 7.55, l.z, r.x, 7.35, r.z);
    }

    const poleMat = new THREE.MeshLambertMaterial({ color: 0x475569 });
    lampMat = new THREE.MeshBasicMaterial({ color: 0xcbd5e1 });
    for (let i = 0; i < 12; i++) {
      const z = -212 + i * 20;
      [-1, 1].forEach((side) => {
        const pGrp = new THREE.Group();
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 6.2, 6), poleMat);
        post.position.y = 3.1;
        const arm = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.1, 0.1), poleMat);
        arm.position.set(-side * 0.72, 6.0, 0);
        const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.12, 0.24), lampMat!);
        lamp.position.set(-side * 1.35, 5.9, 0);
        pGrp.add(post, arm, lamp);
        pGrp.position.set(side * (ROAD_HALF_W + 1.1), 0.24, z);
        scene.add(pGrp);
        streetPoles.push(pGrp);
      });
    }

    // Footpath pedestrians (real witness pool!)
    for (let i = 0; i < 12; i++) {
      const z = -188 + i * 18;
      const side = i % 2 === 0 ? -1 : 1;
      const col = SHIRT_COLS[i % SHIRT_COLS.length];
      const wGrp = buildPedestrianMesh(col, false);
      wGrp.position.set(side * (ROAD_HALF_W + 2.2 + (i % 3) * 0.45), 0.24, z);
      wGrp.userData.shirtColor = col;
      wGrp.userData.walkSpeed = 1.2 + (i % 3) * 0.35;
      wGrp.userData.walkDir = i % 2 === 0 ? -1 : 1;
      wGrp.rotation.y = wGrp.userData.walkDir > 0 ? Math.PI : 0;
      scene.add(wGrp);
      footpathWalkers.push(wGrp);
    }

    const shopSigns: Array<[string, string]> = [
      ['মামার চায়ের দোকান', '#b91c1c'],
      ['যশোর ফার্মেসি', '#15803d'],
      ['যবিপ্রবি ফটোকপি', '#1d4ed8'],
      ['দেশি টেসলা গ্যারেজ', '#b45309'],
      ['বিসমিল্লাহ হোটেল', '#7e22ce'],
      ['চুড়ামনকাটি স্টোর', '#0f766e'],
    ];
    const wallPalette = [0xf2e2c0, 0xfcd34d, 0xfca5a5, 0x93c5fd, 0xa7f3d0, 0xd8b4fe];
    const awningPalette = [0xb91c1c, 0x15803d, 0x1d4ed8, 0xb45309, 0x7e22ce];
    for (let i = 0; i < 14; i++) {
      const z = -208 + i * 17;
      [-1, 1].forEach((side, sIdx) => {
        const bGrp = new THREE.Group();
        const h = 4.2 + ((i * 3 + sIdx) % 4) * 1.9;
        const w = 6.2;
        const d = 11.5;
        const wall = new THREE.Mesh(
          new THREE.BoxGeometry(w, h, d),
          new THREE.MeshLambertMaterial({ color: wallPalette[(i + sIdx * 2) % wallPalette.length] })
        );
        wall.position.y = h / 2;
        bGrp.add(wall);

        // Tin/terracotta roof slab like the roadside shops in the photo
        const roof = new THREE.Mesh(
          new THREE.BoxGeometry(w + 0.55, 0.3, d + 0.55),
          new THREE.MeshLambertMaterial({ color: (i + sIdx) % 2 === 0 ? 0x8d6f52 : 0xa14a34 })
        );
        roof.position.y = h + 0.15;
        bGrp.add(roof);

        const [signText, signBg] = shopSigns[(i + sIdx * 3) % shopSigns.length];
        const sign = new THREE.Mesh(
          new THREE.PlaneGeometry(5.6, 1.35),
          new THREE.MeshBasicMaterial({ map: createShopSignTexture(signText, signBg) })
        );
        sign.position.set(-side * (w / 2 + 0.06), 3.1, 0);
        sign.rotation.y = side === 1 ? -Math.PI / 2 : Math.PI / 2;
        bGrp.add(sign);

        // Sloped shop awning over the sign
        const awning = new THREE.Mesh(
          new THREE.BoxGeometry(2.9, 0.1, 1.7),
          new THREE.MeshLambertMaterial({ color: awningPalette[(i * 2 + sIdx) % awningPalette.length] })
        );
        awning.position.set(-side * (w / 2 + 0.82), 2.28, 0);
        awning.rotation.z = side * -0.24;
        bGrp.add(awning);

        bGrp.position.set(side * (ROAD_HALF_W + 8.6), 0.24, z);
        bGrp.userData.side = side;
        scene.add(bGrp);
        roadsideBuildings.push(bGrp);
      });
    }

    justCampusGroup = buildJustUniversityGate(scene);
    roadsideBuildings.forEach((b) => {
      if (justCampusGroup && b.userData.side === 1) {
        const relLx = b.position.z - justCampusGroup.position.z;
        b.visible = relLx < -136 || relLx > 78;
      }
    });
    roadsideTrees.forEach((t) => {
      if (justCampusGroup && t.side === 1) {
        const relLx = t.grp.position.z - justCampusGroup.position.z;
        t.grp.visible = relLx < -136 || relLx > 78;
      }
    });

    // Big white cumulus clouds floating in the blue sky
    cloudMat = new THREE.MeshBasicMaterial({ color: 0xfdfdfd, fog: false });
    for (let i = 0; i < 15; i++) {
      const grp = new THREE.Group();
      for (let p = 0; p < 4; p++) {
        const r = 8 + ((i * 3 + p * 5) % 6);
        const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 7, 5), cloudMat);
        puff.position.set(
          p * 8 - 12 + ((i + p) % 3),
          ((i * 7 + p * 3) % 4) * 1.4,
          ((i * 5 + p * 7) % 5) - 2
        );
        puff.scale.y = 0.38;
        grp.add(puff);
      }
      grp.position.set(((i * 47) % 220) - 110, 30 + ((i * 13) % 16), ((i * 71) % 430) - 215);
      scene.add(grp);
    }
  }

  function createDrivableVehicles(): void {
    drivableVehicles.forEach((v) => {
      if (v.mesh !== playerGroup) scene.remove(v.mesh);
    });
    drivableVehicles = [];
    resetVehicleDamage(playerGroup, headlightBeam);

    // 1. Player's Deshi Tesla (realistic ~26-34 km/h rickshaw speed, slower than cars/motos)
    const tesla: DrivableVehicle = {
      id: 'tesla',
      kind: 'rickshaw',
      soundProfile: 'electric',
      name: 'দেশি টেসলা',
      mesh: playerGroup,
      x: 2.8,
      z: 0,
      heading: 0,
      maxSpeed: 18.5,
      maxReverse: -8.5,
      accel: 15.0,
      brakeForce: 34,
      drag: 8.5,
      turnRate: 2.35,
      steerSpeed: 6.0,
      grip: 9.2,
      mass: 1.0,
      pitchFactor: 0.0026,
      rollFactor: 0.0085,
      suspStiffness: 42,
      suspDamping: 7.2,
      wheelRadius: 0.44,
      halfW: 0.78,
      halfL: 1.25,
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
    drivableVehicles.push(tesla);

    // 2. JUST Blue Viking Bus ("টগর") parked inside JUST Main Gate
    const blueBusMesh = buildJustBlueBus('টগর');
    const blueX = ROAD_HALF_W + 20.5;
    const blueZ = -36.5;
    const blueHeading = Math.PI * 0.46;
    blueBusMesh.position.set(blueX, 0.24, blueZ);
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
      maxSpeed: 24.5,
      maxReverse: -8.5,
      accel: 10.5,
      brakeForce: 26,
      drag: 5.2,
      turnRate: 1.38,
      steerSpeed: 3.4,
      grip: 6.2,
      mass: 4.2,
      pitchFactor: 0.0034,
      rollFactor: 0.0115,
      suspStiffness: 26,
      suspDamping: 5.2,
      wheelRadius: 0.55,
      halfW: 1.48,
      halfL: 4.4,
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
    const ddX = ROAD_HALF_W + 33.5;
    const ddZ = -27.5;
    const ddHeading = -Math.PI * 0.48;
    ddBusMesh.position.set(ddX, 0.24, ddZ);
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
      maxSpeed: 21.5,
      maxReverse: -7.5,
      accel: 8.5,
      brakeForce: 22,
      drag: 4.5,
      turnRate: 1.15,
      steerSpeed: 2.8,
      grip: 5.4,
      mass: 6.5,
      pitchFactor: 0.0042,
      rollFactor: 0.0165,
      suspStiffness: 20,
      suspDamping: 4.4,
      wheelRadius: 0.56,
      halfW: 1.52,
      halfL: 4.55,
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

  // Universal forward headlight cone for hijacked vehicles (cars, CNGs, motos, buses)
  activeVehicleBeam = new THREE.Mesh(
    new THREE.ConeGeometry(2.8, 14, 14, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0,
      side: THREE.FrontSide,
      depthWrite: false,
    })
  );
  activeVehicleBeam.visible = false;
  scene.add(activeVehicleBeam);

  // Zero-GC 3D Rain Squall Buffer (single LineSegments draw call)
  rainPositions = new Float32Array(RAIN_COUNT * 6);
  for (let i = 0; i < RAIN_COUNT; i++) {
    rainDrops.push({
      x: (Math.random() - 0.5) * RAIN_BOX_W,
      y: Math.random() * RAIN_BOX_H,
      z: (Math.random() - 0.5) * RAIN_BOX_D - 14,
      speed: 28 + Math.random() * 14,
      len: 1.15 + Math.random() * 0.85,
    });
  }
  rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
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

  if (!isSoftwareGl) {
    renderer.compile(scene, camera);
  }

  // -------------------------------------------------------------------------
  // PARTICLES: DEBRIS, EXHAUST SMOKE, SPARKS & SCATTERED SHATTERED GLASS
  // -------------------------------------------------------------------------
  function spawnDebris(x: number, y: number, z: number, color: number): void {
    const mat = new THREE.MeshLambertMaterial({ color });
    for (let i = 0; i < 8; i++) {
      const sz = 0.14 + Math.random() * 0.22;
      const m = new THREE.Mesh(new THREE.BoxGeometry(sz, sz, sz), mat);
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

  function spawnGlassShards(x: number, y: number, z: number, count = 16): void {
    const glassCols = [0xcffafe, 0xe0f2fe, 0xbae6fd, 0xf0f9ff];
    for (let i = 0; i < count; i++) {
      const w = 0.11 + Math.random() * 0.16;
      const h = 0.08 + Math.random() * 0.14;
      const mat = new THREE.MeshBasicMaterial({
        color: glassCols[i % glassCols.length],
        transparent: true,
        opacity: 0.88,
        side: THREE.DoubleSide,
      });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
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
        life: 7.5 + Math.random() * 2.5,
        maxLife: 10.0,
        isGlass: true,
        settled: false,
      });
    }
  }

  function spawnExhaustOrDust(x: number, y: number, z: number, color: number, size = 0.28): void {
    const m = new THREE.Mesh(
      new THREE.DodecahedronGeometry(size, 0),
      new THREE.MeshLambertMaterial({ color, transparent: true, opacity: 0.55 })
    );
    m.position.set(x, y, z);
    scene.add(m);
    debrisParticles.push({
      mesh: m,
      vx: (Math.random() - 0.5) * 1.4,
      vy: 1.4 + Math.random() * 1.3,
      vz: (Math.random() - 0.5) * 1.4,
      rotX: 0,
      rotY: 0,
      rotZ: 0,
      life: 0.55 + Math.random() * 0.35,
      maxLife: 0.9,
      isSmoke: true,
    });
  }

  function spawnSparks(x: number, y: number, z: number, count = 12): void {
    const sparkCols = [0xfef08a, 0xf97316, 0xfbbf24, 0xffffff];
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, 0.08, 0.24),
        new THREE.MeshBasicMaterial({ color: sparkCols[i % sparkCols.length] })
      );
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

  // -------------------------------------------------------------------------
  // WITNESSES, DISEMBARKING PASSENGERS & WAITING PASSENGERS
  // -------------------------------------------------------------------------
  function spawnChaser(x: number, z: number, shirtColor: number, speed = 8.4): void {
    if (chaserAgents.length >= 16) return;
    const mesh = buildPedestrianMesh(shirtColor, Math.random() < 0.45);
    const groundY = Math.abs(x) > ROAD_HALF_W ? 0.24 : 0;
    mesh.position.set(x, groundY, z);
    scene.add(mesh);
    chaserAgents.push({
      mesh,
      x,
      z,
      y: groundY,
      speed,
      walkPhase: Math.random() * Math.PI * 2,
      life: 24,
    });
  }

  function triggerAccidentWitnessesAndPassengers(
    e: TrafficEntity,
    crashX: number,
    crashZ: number
  ): void {
    let spawnedAny = false;

    // 1. Check nearby footpath pedestrians who actually WITNESS the accident
    let witnessesSpawned = 0;
    for (const w of footpathWalkers) {
      if (!w.visible) continue;
      const dist = Math.hypot(w.position.x - crashX, w.position.z - crashZ);
      if (dist < 26 && witnessesSpawned < 2) {
        const col = (w.userData.shirtColor as number) || 0xef4444;
        spawnChaser(w.position.x, w.position.z, col, 8.2 + Math.random() * 1.1);
        // Hide walker temporarily and recycle further down the road
        w.position.z += w.position.z < 0 ? -130 : 130;
        witnessesSpawned++;
        spawnedAny = true;
      }
    }

    // Also nearby waiting passengers who witness a crash right next to them may join the chase
    for (let i = waitingPassengers.length - 1; i >= 0; i--) {
      const wp = waitingPassengers[i];
      if (wp.state !== 'waiting') continue;
      const dist = Math.hypot(wp.x - crashX, wp.z - crashZ);
      if (dist < 18 && witnessesSpawned < 3) {
        spawnChaser(wp.x, wp.z, 0xf97316, 8.6);
        scene.remove(wp.mesh);
        waitingPassengers.splice(i, 1);
        witnessesSpawned++;
        spawnedAny = true;
      }
    }

    // 2. Disembarking passengers / driver from the struck vehicle itself!
    if (!e.passengersDisembarked) {
      e.passengersDisembarked = true;

      let exitCount = 1;
      if (e.type === 'moto') {
        exitCount = 1;
        // Hide rider on the bike since they jumped off to chase!
        e.mesh.children.forEach((c) => {
          if (c.userData?.isRider) c.visible = false;
        });
      } else if (e.type === 'cng' || e.type === 'car' || e.type === 'truck') {
        exitCount = 2;
      } else if (e.type === 'local_bus' || e.type === 'bus') {
        exitCount = Math.min(5, Math.max(2, e.passengerCount));
      }

      for (let p = 0; p < exitCount; p++) {
        const sideOffset = (p % 2 === 0 ? -1 : 1) * (e.halfW + 0.55 + p * 0.22);
        const zOffset = (p - exitCount * 0.5) * 0.7;
        const px = Math.max(-(ROAD_HALF_W + 2.6), Math.min(ROAD_HALF_W + 2.6, e.x + sideOffset));
        const pz = e.z + zOffset;
        const col = SHIRT_COLS[Math.floor(Math.random() * SHIRT_COLS.length)];
        spawnChaser(px, pz, col, 8.4 + Math.random() * 1.2);
        spawnedAny = true;
      }
    }

    if (spawnedAny) {
      callbacks.onToast('🏃 যাত্রী ও পথচারীরা ধাওয়া দিচ্ছে!', '#ff8800');
    }
  }

  function spawnWaitingPassenger(forceZ?: number): void {
    if (waitingPassengers.length >= 6) return;
    const facingForward = Math.cos(state.playerHeading) >= 0;
    const pz = forceZ ?? (facingForward ? -95 - Math.random() * 50 : 95 + Math.random() * 50);
    const side: -1 | 1 = Math.random() < 0.5 ? -1 : 1;
    const px = side * (ROAD_HALF_W + 0.55);

    const mesh = buildPedestrianMesh(SHIRT_COLS[Math.floor(Math.random() * SHIRT_COLS.length)], false);
    mesh.position.set(px, 0.24, pz);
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
    const needCharge = state.battery < 55 || state.crowdChase < 30;
    const kind = needCharge ? 'charge' : 'bribe';
    const padX = kind === 'charge' ? -(ROAD_HALF_W - 1.55) : ROAD_HALF_W - 1.55;
    const facingForward = Math.cos(state.playerHeading) >= 0;
    const padZ = facingForward ? -160 : 160;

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

  function spawnTraffic(): void {
    const facingForward = Math.cos(state.playerHeading) >= 0;
    const spawnZ = facingForward ? -168 : 168;
    const isWrongLane = Math.random() < 0.5;
    const x = isWrongLane ? LANES_WRONG[0] : LANES_RIGHT[0];

    // Prevent spawning directly inside an existing vehicle near spawnZ
    const blockedSpawn = trafficEntities.some(
      (other) => Math.abs(other.z - spawnZ) < 15 && Math.abs(other.x - x) < 2.5
    );
    if (blockedSpawn) return;

    const roll = Math.random();
    let type: TrafficEntity['type'];
    let isVip = false;
    let mesh: THREE.Group;
    let label: string;
    let value: number;
    let halfW: number;
    let halfL: number;
    let lethal: boolean;
    let speed: number;
    let mass: number;
    let passengerCount = 1;

    if (roll < 0.18) {
      type = 'moto';
      mesh = buildMotorcycle();
      label = 'মোটরসাইকেল';
      value = 3500;
      halfW = 0.52;
      halfL = 1.05;
      lethal = false;
      speed = 24 + Math.random() * 4; // Faster & nimble (~35-40 km/h)
      mass = 0.35;
      passengerCount = 1;
    } else if (roll < 0.36) {
      type = 'cng';
      mesh = buildCNG();
      label = 'সিএনজি';
      value = 5000;
      halfW = 0.82;
      halfL = 1.3;
      lethal = false;
      speed = 19 + Math.random() * 3; // ~28-32 km/h
      mass = 0.9;
      passengerCount = 2;
    } else if (roll < 0.56) {
      type = 'car';
      isVip = Math.random() < 0.32;
      mesh = buildCar(isVip);
      label = (mesh.userData.carLabel as string) || (isVip ? 'ভিআইপি গাড়ি' : 'প্রাইভেট কার');
      value = isVip ? 12000 : 7500;
      halfW = (mesh.userData.halfW as number) || (isVip ? 1.02 : 0.94);
      halfL = (mesh.userData.halfL as number) || (isVip ? 2.28 : 2.16);
      lethal = false;
      speed = isVip ? 27 + Math.random() * 4 : 24 + Math.random() * 4; // ~35-45 km/h
      mass = isVip ? 2.8 : 2.0;
      passengerCount = 2;
    } else if (roll < 0.74) {
      type = 'local_bus';
      const localNames = ['রূপসা এক্সপ্রেস', 'মধুমতি পরিবহন', 'যশোর-চুড়ামনকাটি', 'গড়াই লোকাল'];
      const lName = localNames[Math.floor(Math.random() * localNames.length)];
      mesh = buildLocalBus(lName);
      label = `লোকাল বাস (${lName})`;
      value = 13500;
      halfW = 1.38;
      halfL = 4.15;
      lethal = true;
      speed = 19 + Math.random() * 2.5; // ~27-31 km/h
      mass = 4.4;
      passengerCount = 3 + Math.floor(Math.random() * 3);
    } else if (roll < 0.88) {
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
      halfW = 1.45;
      halfL = 4.45;
      lethal = true;
      speed = isDD ? 18.5 : 21;
      mass = isDD ? 6.5 : 4.5;
      passengerCount = 4;
    } else {
      type = 'truck';
      mesh = buildTruck();
      label = 'দেশি ট্রাক';
      value = 14000;
      halfW = 1.32;
      halfL = 3.85;
      lethal = true;
      speed = 17 + Math.random() * 2;
      mass = 5.2;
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

    const initHeading = isWrongLane ? Math.PI : 0;
    mesh.position.set(x, 0, spawnZ);
    mesh.rotation.order = 'YXZ';
    mesh.rotation.y = initHeading;
    scene.add(mesh);

    trafficEntities.push({
      type,
      isVip,
      mesh,
      label,
      value,
      halfW,
      halfL,
      lethal,
      speed,
      currentSpeed: speed,
      targetX: x,
      mass,
      isWrongLane,
      x,
      z: spawnZ,
      y: 0,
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
  function buildObstacleList(): ObstacleBox[] {
    const list: ObstacleBox[] = [];
    for (const te of trafficEntities) {
      list.push({
        x: te.x,
        z: te.z,
        halfW: te.halfW,
        halfL: te.halfL,
        speed: te.damaged ? Math.hypot(te.vx, te.vz) : te.currentSpeed,
        dir: te.damaged ? 0 : te.isWrongLane ? 1 : -1,
        ref: te,
      });
    }
    for (const dv of drivableVehicles) {
      if (dv === state.activeVehicle) continue;
      if (Math.abs(dv.x) <= ROAD_HALF_W + 2.5) {
        list.push({
          x: dv.x,
          z: dv.z,
          halfW: dv.halfW,
          halfL: dv.halfL,
          speed: 0,
          dir: 0,
          ref: dv,
        });
      }
    }
    const pv = state.activeVehicle;
    if (Math.abs(state.playerX) <= ROAD_HALF_W + 2.5) {
      list.push({
        x: state.playerX,
        z: 0,
        halfW: pv ? pv.halfW : 0.45,
        halfL: pv ? pv.halfL : 0.45,
        speed: Math.abs(state.speed),
        dir: Math.abs(state.speed) < 0.8 ? 0 : state.velZ >= 0 ? 1 : -1,
        ref: 'player',
      });
    }
    return list;
  }

  function isCorridorClear(
    self: TrafficEntity,
    candX: number,
    dir: number,
    lookAhead: number,
    obstacles: ObstacleBox[]
  ): boolean {
    for (const o of obstacles) {
      if (o.ref === self) continue;
      const latClear = Math.abs(o.x - candX) < self.halfW + o.halfW + 0.32;
      if (!latClear) continue;
      const relAhead = (o.z - self.z) * dir;
      if (relAhead > -(self.halfL + o.halfL + 1.5) && relAhead < self.halfL + o.halfL + lookAhead) {
        return false;
      }
    }
    return true;
  }

  function updateTrafficAI(e: TrafficEntity, dt: number, obstacles: ObstacleBox[]): void {
    const dir = e.isWrongLane ? 1 : -1; // +1 moves +Z, -1 moves -Z
    const homeLaneX = e.isWrongLane ? LANES_WRONG[0] : LANES_RIGHT[0];

    if (e.pickupCooldown > 0) e.pickupCooldown -= dt;

    // 1. Local Bus Passenger Pickup Logic
    let busStoppingForPassenger = false;
    let busPickupSideX = homeLaneX;

    if (e.type === 'local_bus') {
      if (e.stopTimer > 0) {
        e.stopTimer -= dt;
        e.currentSpeed = Math.max(0, e.currentSpeed - 28 * dt);
        busStoppingForPassenger = true;
        if (e.stopTimer <= 0) {
          e.pickupCooldown = 9.0;
        }
      } else if (e.pickupCooldown <= 0) {
        const busSide: -1 | 1 = e.isWrongLane ? -1 : 1;
        let bestWp: WaitingPassenger | null = null;
        let bestAhead = 22;

        for (const wp of waitingPassengers) {
          if (wp.state !== 'waiting' || wp.side !== busSide) continue;
          const relAhead = (wp.z - e.z) * dir;
          if (relAhead > -1.5 && relAhead < bestAhead) {
            bestAhead = relAhead;
            bestWp = wp;
          }
        }

        if (bestWp) {
          busPickupSideX = bestWp.side * (ROAD_HALF_W - e.halfW - 0.35);
          e.targetX = busPickupSideX;
          if (Math.abs(bestAhead) < 4.8 && Math.abs(e.x - busPickupSideX) < 1.2) {
            // Stop at roadside to pick up passenger!
            e.stopTimer = 2.1;
            e.currentSpeed = 0;
            busStoppingForPassenger = true;
            bestWp.state = 'boarding';
            bestWp.targetBus = e;
          }
        }
      }
    }

    // 2. Obstacle & Traffic Jam Detection Ahead
    let closestGap = 999;
    let blockingObstacle: ObstacleBox | null = null;
    const lookDist = Math.max(16, e.currentSpeed * 1.15);

    for (const o of obstacles) {
      if (o.ref === e) continue;
      const latOverlap = Math.abs(o.x - e.x) < e.halfW + o.halfW + 0.42;
      if (!latOverlap) continue;
      const relAhead = (o.z - e.z) * dir;
      if (relAhead > 0 && relAhead < e.halfL + o.halfL + lookDist) {
        const gap = relAhead - (e.halfL + o.halfL);
        if (gap < closestGap) {
          closestGap = gap;
          blockingObstacle = o;
        }
      }
    }

    let desiredSpeed = busStoppingForPassenger ? Math.min(e.speed * 0.45, 9) : e.speed;
    if (e.stopTimer > 0) desiredSpeed = 0;

    if (blockingObstacle && e.stopTimer <= 0) {
      const headOnThreat = blockingObstacle.dir !== 0 && blockingObstacle.dir !== dir;
      const safeLook = headOnThreat ? 17 : 12;

      // Try to squeeze intelligently through any open gap across the road width
      const minCand = -ROAD_HALF_W + e.halfW + 0.25;
      const maxCand = ROAD_HALF_W - e.halfW - 0.25;
      const candidates: number[] = [];
      for (let cx = minCand; cx <= maxCand + 0.01; cx += 0.85) {
        candidates.push(Math.max(minCand, Math.min(maxCand, cx)));
      }
      // Prefer candidates closer to current lane/side first so vehicles weave cleanly
      candidates.sort((a, b) => {
        const aOwnSide = (a >= 0) === (homeLaneX >= 0) ? 0 : 1.8;
        const bOwnSide = (b >= 0) === (homeLaneX >= 0) ? 0 : 1.8;
        return Math.abs(a - e.x) + aOwnSide - (Math.abs(b - e.x) + bOwnSide);
      });

      let foundGapX: number | null = null;
      for (const cand of candidates) {
        if (Math.abs(cand - e.x) < 0.35) continue;
        if (isCorridorClear(e, cand, dir, safeLook, obstacles)) {
          foundGapX = cand;
          break;
        }
      }

      if (foundGapX !== null && closestGap > 1.2) {
        e.targetX = foundGapX;
        // Slow cautiously while squeezing through narrow gap
        desiredSpeed = Math.min(desiredSpeed, Math.max(8.5, e.speed * 0.72));
      } else {
        // Jammed with no gap: brake and wait cleanly behind!
        if (closestGap < 2.2) {
          desiredSpeed = 0;
        } else if (closestGap < 12) {
          const matchSpeed =
            blockingObstacle.dir === dir ? Math.max(0, blockingObstacle.speed * 0.92) : 0;
          const factor = Math.max(0, (closestGap - 2.2) / 9.8);
          desiredSpeed = Math.min(desiredSpeed, matchSpeed + (e.speed - matchSpeed) * factor);
        }
      }
    } else if (!busStoppingForPassenger) {
      // Gently drift back to home lane when clear ahead
      if (
        Math.abs(e.targetX - homeLaneX) > 0.2 &&
        isCorridorClear(e, homeLaneX, dir, 13, obstacles)
      ) {
        e.targetX = homeLaneX;
      }
    }

    // Smooth acceleration & braking
    if (e.currentSpeed < desiredSpeed) {
      e.currentSpeed = Math.min(desiredSpeed, e.currentSpeed + 12 * dt);
    } else if (e.currentSpeed > desiredSpeed) {
      const brakeRate = closestGap < 4.5 ? 36 : 20;
      e.currentSpeed = Math.max(desiredSpeed, e.currentSpeed - brakeRate * dt);
    }

    // Smooth lateral steering toward targetX (faster when actively moving, minimal when stopped)
    const dxToTarget = e.targetX - e.x;
    const steerCapability = Math.min(1, Math.max(0.15, e.currentSpeed / 12));
    const maxLatStep = (e.halfW < 1.0 ? 5.2 : 3.6) * steerCapability * dt;
    const latStep = Math.max(-maxLatStep, Math.min(maxLatStep, dxToTarget * 3.5 * dt));

    // Check side safety before moving laterally so we don't sideswipe adjacent cars
    let canShift = true;
    for (const o of obstacles) {
      if (o.ref === e) continue;
      if (Math.abs(o.z - e.z) < e.halfL + o.halfL + 0.6) {
        if (Math.abs(o.x - (e.x + latStep)) < e.halfW + o.halfW + 0.12) {
          canShift = false;
          break;
        }
      }
    }
    if (canShift) {
      e.x += latStep;
    }

    const baseHeading = e.isWrongLane ? Math.PI : 0;
    const weaveAngle = canShift ? Math.max(-0.24, Math.min(0.24, -latStep * 3.2)) : 0;
    e.heading += (baseHeading + weaveAngle - e.heading) * Math.min(1, 8 * dt);
    e.mesh.rotation.y = e.heading;
  }

  // -------------------------------------------------------------------------
  // WORLD SHIFT & GTA ENTER/EXIT ANY VEHICLE
  // -------------------------------------------------------------------------
  function shiftWorldZ(dz: number, excludeVehicle: DrivableVehicle | null): void {
    if (roadAsphaltTex) roadAsphaltTex.offset.y += dz * (10 / 320);
    if (brickFootpathTex) brickFootpathTex.offset.y += dz * (16 / 320);
    roadLinesGroup.position.z = ((roadLinesGroup.position.z + dz) % 8 + 8) % 8;
    medianBlocks.forEach((m) => {
      m.position.z += dz;
      if (m.position.z > 30) m.position.z -= 256;
      else if (m.position.z < -226) m.position.z += 256;
    });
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
      if (justCampusGroup && b.userData.side === 1) {
        const relLx = b.position.z - justCampusGroup.position.z;
        b.visible = relLx < -136 || relLx > 78;
      }
    });
    if (justCampusGroup) {
      justCampusGroup.position.z += dz;
    }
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
    drivableVehicles.forEach((v) => {
      if (v !== excludeVehicle) {
        v.z += dz;
        v.mesh.position.z = v.z;
      }
    });
  }

  function convertTrafficToDrivable(e: TrafficEntity): DrivableVehicle {
    // Strip red danger ring if it had one
    for (let c = e.mesh.children.length - 1; c >= 0; c--) {
      const ch = e.mesh.children[c];
      if (ch instanceof THREE.Mesh && ch.geometry?.type === 'RingGeometry') {
        e.mesh.remove(ch);
      }
    }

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
      maxSpeed = 29;
      maxReverse = -5.5;
      accel = 24;
      brakeForce = 38;
      drag = 7.5;
      turnRate = 2.6;
      steerSpeed = 6.5;
      grip = 9.6;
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
      maxSpeed = 22.5;
      maxReverse = -9;
      accel = 16.5;
      brakeForce = 34;
      drag = 7.8;
      turnRate = 2.3;
      steerSpeed = 5.8;
      grip = 8.8;
      wheelRadius = 0.3;
      camY = 4.4;
      camDist = 8.0;
      driverCamY = 1.7;
    } else if (e.type === 'car') {
      kind = e.isVip ? 'vip_car' : 'car';
      soundProfile = 'car';
      maxSpeed = e.isVip ? 33.5 : 31;
      maxReverse = -12;
      accel = e.isVip ? 21 : 19;
      brakeForce = 40;
      drag = 6.2;
      turnRate = 1.95;
      steerSpeed = 5.0;
      grip = 8.6;
      wheelRadius = (e.mesh.userData.wheelRadius as number) || (e.isVip ? 0.35 : 0.33);
      camY = 4.7;
      camDist = 9.4;
      driverCamY = 1.55;
    } else if (e.type === 'local_bus') {
      kind = 'bus_local';
      soundProfile = 'diesel';
      maxSpeed = 22;
      maxReverse = -8;
      accel = 9.5;
      brakeForce = 25;
      drag = 5.0;
      turnRate = 1.32;
      steerSpeed = 3.2;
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
      maxSpeed = isDD ? 21.5 : 24.5;
      maxReverse = isDD ? -7.5 : -8.5;
      accel = isDD ? 8.5 : 10.5;
      brakeForce = isDD ? 22 : 26;
      drag = isDD ? 4.5 : 5.2;
      turnRate = isDD ? 1.15 : 1.38;
      steerSpeed = isDD ? 2.8 : 3.4;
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
      maxSpeed = 19.5;
      maxReverse = -7.5;
      accel = 8.5;
      brakeForce = 23;
      drag = 4.8;
      turnRate = 1.25;
      steerSpeed = 3.0;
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
    const facingForward = Math.cos(state.playerHeading) >= 0;
    return facingForward ? state.playerX < -0.5 : state.playerX > 0.5;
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
    return null;
  }

  function getTimeInfo(t: number): {
    phase: TimeOfDayPhase;
    label: string;
    nightFactor: number;
    duskFactor: number;
  } {
    if (t < 0.42) {
      return { phase: 'day', label: 'দুপুর', nightFactor: 0, duskFactor: 0 };
    }
    if (t < 0.56) {
      const u = (t - 0.42) / 0.14;
      return {
        phase: 'dusk',
        label: 'গোধূলি',
        nightFactor: u,
        duskFactor: Math.sin(u * Math.PI),
      };
    }
    if (t < 0.86) {
      return { phase: 'night', label: 'রাত', nightFactor: 1, duskFactor: 0 };
    }
    const u = (t - 0.86) / 0.14;
    return {
      phase: 'dawn',
      label: 'ভোর',
      nightFactor: 1 - u,
      duskFactor: Math.sin(u * Math.PI) * 0.7,
    };
  }

  function getWeatherLabel(w: WeatherState): string {
    if (w === 'rain') return 'হালকা বৃষ্টি';
    if (w === 'storm') return 'বৃষ্টির ঝাপটা';
    return 'পরিষ্কার';
  }

  function getVisibilityPct(): number {
    const { nightFactor } = getTimeInfo(state.dayTime);
    const loadPenalty = state.loadSheddingTimer > 0 ? 14 : 0;
    return Math.round(
      Math.max(24, Math.min(100, 100 - nightFactor * 24 - state.rainIntensity * 48 - loadPenalty))
    );
  }

  let lastHudEmitMs = 0;
  function emitHud(force = false): void {
    const now = performance.now();
    if (!force && now - lastHudEmitMs < 60) return;
    lastHudEmitMs = now;
    const kmh = Math.round(Math.abs(state.speed) * 1.45);
    const timeInfo = getTimeInfo(state.dayTime);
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
      inVehicle: Boolean(state.activeVehicle),
      activeVehicleName: state.activeVehicle ? state.activeVehicle.name : null,
      nearbyVehicleName: state.nearbyVehicle ? state.nearbyVehicle.name : null,
      guidanceText: computeGuidanceText(),
      camMode: state.camMode,
      soundEnabled: AudioFX.enabled,
      gameOverReason: state.gameOverReason,
      timePhase: timeInfo.phase,
      timeLabel: timeInfo.label,
      weather: state.weather,
      weatherLabel: getWeatherLabel(state.weather),
      visibilityPct: getVisibilityPct(),
      seatOffset: { ...state.seatOffset },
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
    debrisParticles.forEach((d) => scene.remove(d.mesh));
    debrisParticles = [];
  }

  function triggerGameOver(reason: 'bus' | 'battery' | 'crowd'): void {
    state.mode = 'GAMEOVER';
    state.gameOverReason = reason;
    AudioFX.updateEngine(0, null, false);
    AudioFX.updateRain(0, false);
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

  function toggleEnterExitVehicle(): void {
    if (state.mode !== 'PLAYING') return;

    if (state.activeVehicle) {
      const v = state.activeVehicle;
      v.mesh.visible = true;
      v.x = state.playerX;
      v.z = 0;
      v.heading = state.playerHeading;
      v.mesh.position.set(v.x, Math.abs(v.x) > ROAD_HALF_W ? 0.24 : 0, 0);
      v.mesh.rotation.y = v.heading;
      v.mesh.rotation.x = 0;
      v.mesh.rotation.z = 0;

      if (v.kind === 'rickshaw') {
        playerDriverGroup.visible = false;
      } else if (v.kind === 'moto') {
        v.mesh.children.forEach((c) => {
          if (c.userData?.isRider) c.visible = false;
        });
      }

      const stepDist = v.halfW + 1.15;
      const stepX = -Math.cos(v.heading) * stepDist;
      const stepZ = Math.sin(v.heading) * stepDist;

      state.activeVehicle = null;
      state.speed = 0;
      state.velX = 0;
      state.velZ = 0;
      state.steerAngle = 0;
      state.pitch = 0;
      state.pitchVel = 0;
      state.roll = 0;
      state.rollVel = 0;
      state.heave = 0;
      state.heaveVel = 0;
      state.playerX = Math.max(-(ROAD_HALF_W + 2.6), v.x + stepX);
      shiftWorldZ(-stepZ, null);

      playerAvatar.position.set(state.playerX, Math.abs(state.playerX) > ROAD_HALF_W ? 0.24 : 0, 0);
      playerAvatar.rotation.y = state.playerHeading;
      playerAvatar.visible = true;

      AudioFX.playCharge();
      callbacks.onToast(`🚶 ${v.name} থেকে নামলেন! যেকোনো গাড়িতে উঠুন`, '#6effbe');
    } else {
      const target = findNearestEnterableVehicle();
      if (!target) {
        callbacks.onToast('🚶 কাছাকাছি কোনো যানবাহন নেই!', '#fca5a5');
        return;
      }

      let v: DrivableVehicle;
      if (target.source === 'world' && target.vehicle) {
        v = target.vehicle;
        if (v.kind === 'moto') {
          v.mesh.children.forEach((c) => {
            if (c.userData?.isRider) c.visible = true;
          });
        }
      } else if (target.entity && typeof target.index === 'number') {
        const e = target.entity;
        trafficEntities.splice(target.index, 1);
        v = convertTrafficToDrivable(e);
        drivableVehicles.push(v);
      } else {
        return;
      }

      const dz = -v.z;
      v.z = 0;
      shiftWorldZ(dz, v);

      state.activeVehicle = v;
      state.playerX = v.x;
      state.playerHeading = v.heading;
      state.speed = 0;
      state.velX = 0;
      state.velZ = 0;
      state.steerAngle = 0;
      state.pitch = 0;
      state.pitchVel = 0;
      state.roll = 0;
      state.rollVel = 0;
      state.heave = 0;
      state.heaveVel = 0;

      playerAvatar.visible = false;
      if (v.kind === 'rickshaw') {
        playerDriverGroup.visible = true;
      }

      AudioFX.playBribe();
      callbacks.onToast(`🚘 ${v.name}-এ উঠলেন! চালাতে W / ↑ চাপুন!`, '#ffd000');
    }
    emitHud(true);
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
    state.playerX = 2.8;
    state.playerHeading = 0;
    state.camHeading = 0;
    state.orbitYaw = 0;
    state.orbitPitch = 0;
    state.steerAngle = 0;
    state.velX = 0;
    state.velZ = 0;
    state.pitch = 0;
    state.pitchVel = 0;
    state.roll = 0;
    state.rollVel = 0;
    state.heave = 0;
    state.heaveVel = 0;
    state.wasOnFootpath = false;
    state.camLag = 0;
    state.distance = 0;
    state.trafficSpawnTimer = 0.8;
    state.padSpawnTimer = 6.5;
    state.passengerSpawnTimer = 2.0;
    state.bombCooldown = 0;
    state.loadSheddingTimer = 0;
    state.dayTime = 0.14;
    state.weather = 'clear';
    state.weatherTimer = 18;
    state.rainIntensity = 0;
    state.lightningFlash = 0;
    state.lightningTimer = 4.5;
    state.shakeTimer = 0;
    rainLines.visible = false;
    activeVehicleBeam.visible = false;

    if (justCampusGroup) justCampusGroup.position.z = -34;
    createDrivableVehicles();

    // Seed initial waiting passengers along the roadside
    spawnWaitingPassenger(-38);
    spawnWaitingPassenger(-78);

    callbacks.onToast('⬆️ "গ্যাস" বা W চেপে চলুন — F চেপে যেকোনো গাড়িতে উঠুন!', '#6effbe');
    emitHud(true);
  }

  function togglePause(): void {
    if (state.mode === 'PLAYING') {
      state.mode = 'PAUSED';
      AudioFX.updateEngine(0, null, false);
      AudioFX.updateRain(0, false);
      emitHud(true);
    } else if (state.mode === 'PAUSED') {
      state.mode = 'PLAYING';
      emitHud(true);
    }
  }

  function triggerSoundBomb(): void {
    if (state.mode !== 'PLAYING' || state.bombCooldown > 0) return;
    state.bombCooldown = 2.2;
    AudioFX.playSoundBomb();
    const line = SOUND_BOMB_LINES[Math.floor(Math.random() * SOUND_BOMB_LINES.length)];
    callbacks.onToast(line, '#ff77cc');

    trafficEntities.forEach((e) => {
      if (!e.lethal && !e.damaged && e.z > -38 && e.z < 5) {
        e.targetX = Math.max(
          -ROAD_HALF_W + e.halfW + 0.3,
          Math.min(ROAD_HALF_W - e.halfW - 0.3, e.x + (e.x >= state.playerX ? 1.8 : -1.8))
        );
      }
    });
  }

  function cycleCameraMode(): void {
    state.camMode = (state.camMode + 1) % 3;
    state.orbitYaw = 0;
    state.orbitPitch = 0;
    emitHud(true);
  }

  function cycleTimeWeather(): void {
    // Advance cleanly through time & weather states for immediate player inspection or dynamic variety
    const presets: Array<{ dayTime: number; weather: WeatherState; toast: string; color: string }> = [
      { dayTime: 0.14, weather: 'clear', toast: '☀️ দুপুর — পরিষ্কার আবহাওয়া', color: '#fde047' },
      { dayTime: 0.48, weather: 'rain', toast: '🌆🌧️ গোধূলিতে হালকা বৃষ্টি নামছে!', color: '#93c5fd' },
      { dayTime: 0.68, weather: 'storm', toast: '🌙⛈️ রাতের প্রবল বৃষ্টির ঝাপটা — দৃশ্যমানতা কম!', color: '#7dd3fc' },
      { dayTime: 0.92, weather: 'clear', toast: '🌅 ভোরের কুয়াশা ও পরিষ্কার আকাশ', color: '#6effbe' },
    ];
    const currentPhase = getTimeInfo(state.dayTime).phase;
    let nextIdx = 0;
    if (currentPhase === 'day' && state.weather === 'clear') nextIdx = 1;
    else if (currentPhase === 'dusk' || (currentPhase === 'day' && state.weather !== 'clear')) nextIdx = 2;
    else if (currentPhase === 'night') nextIdx = 3;
    else nextIdx = 0;

    const p = presets[nextIdx];
    state.dayTime = p.dayTime;
    state.weather = p.weather;
    state.weatherTimer = 18;
    if (p.weather === 'storm') {
      state.lightningFlash = 0.85;
      AudioFX.playThunder();
    }
    callbacks.onToast(p.toast, p.color);
    emitHud(true);
  }

  function toggleSound(): void {
    AudioFX.enabled = !AudioFX.enabled;
    emitHud(true);
  }

  function setKeyControl(key: KeyControlName, pressed: boolean): void {
    state.keys[key] = pressed;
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

  // -------------------------------------------------------------------------
  // MAIN GAMEPLAY UPDATE LOOP
  // -------------------------------------------------------------------------
  function updateGame(dt: number): void {
    if (state.mode !== 'PLAYING') return;

    const v = state.activeVehicle;
    const onFoot = !v;
    const steerInput = (state.keys.left ? 1 : 0) - (state.keys.right ? 1 : 0);
    const gasAmount = state.keys.gas ? 1 : 0;
    const brakeAmount = state.keys.brake ? 1 : 0;
    const boostActive = state.keys.boost;

    let vx = 0;
    let scrollZ = 0;
    let longAccel = 0;
    let latAccel = 0;

    if (onFoot) {
      const walkMax = boostActive ? 10.5 : 6.8;
      if (gasAmount > 0.08) {
        state.speed = Math.min(walkMax * gasAmount, state.speed + 28 * gasAmount * dt);
      } else if (brakeAmount > 0.08) {
        state.speed = Math.max(-4.5 * brakeAmount, state.speed - 24 * brakeAmount * dt);
      } else {
        if (state.speed > 0) state.speed = Math.max(0, state.speed - 36 * dt);
        else if (state.speed < 0) state.speed = Math.min(0, state.speed + 36 * dt);
      }
      const reverseSign = state.speed < -0.5 ? -1 : 1;
      state.playerHeading += steerInput * reverseSign * 3.3 * dt;
      if (state.playerHeading > Math.PI) state.playerHeading -= Math.PI * 2;
      if (state.playerHeading < -Math.PI) state.playerHeading += Math.PI * 2;

      vx = -Math.sin(state.playerHeading) * state.speed;
      scrollZ = Math.cos(state.playerHeading) * state.speed * dt;
      state.velX = vx;
      state.velZ = -Math.cos(state.playerHeading) * state.speed;
      AudioFX.updateEngine(0, null, false);
    } else {
      const fwdX = -Math.sin(state.playerHeading);
      const fwdZ = -Math.cos(state.playerHeading);
      const rightX = Math.cos(state.playerHeading);
      const rightZ = -Math.sin(state.playerHeading);

      let forwardVel = state.velX * fwdX + state.velZ * fwdZ;
      let lateralVel = state.velX * rightX + state.velZ * rightZ;

      const maxNormalSpeed = v.maxSpeed;
      const maxReverseSpeed = v.maxReverse;
      const canRun = !v.usesBattery || state.battery > 0;
      const prevForwardVel = forwardVel;

      if (brakeAmount > 0.08) {
        if (forwardVel > 0.6) {
          forwardVel = Math.max(0, forwardVel - v.brakeForce * brakeAmount * dt);
        } else if (canRun) {
          forwardVel = Math.max(maxReverseSpeed * brakeAmount, forwardVel - v.accel * 0.85 * brakeAmount * dt);
        }
      } else if (boostActive && (!v.usesBattery || state.battery > 4)) {
        const speedRatio = Math.max(0.25, 1 - Math.abs(forwardVel) / (maxNormalSpeed * 1.32));
        forwardVel = Math.min(
          maxNormalSpeed * 1.28,
          forwardVel + v.accel * 1.38 * (0.45 + 0.75 * speedRatio) * dt
        );
        if (v.usesBattery) state.battery -= 8.5 * dt;
      } else if (gasAmount > 0.08 && canRun) {
        if (forwardVel < -0.5) {
          forwardVel = Math.min(0, forwardVel + v.brakeForce * gasAmount * dt);
        } else {
          const targetTop = maxNormalSpeed * (0.3 + 0.7 * gasAmount);
          const speedRatio = Math.max(0.22, 1 - Math.abs(forwardVel) / maxNormalSpeed);
          forwardVel = Math.min(targetTop, forwardVel + v.accel * gasAmount * (0.4 + 0.8 * speedRatio) * dt);
        }
      } else {
        const coastDecel = v.drag + Math.abs(forwardVel) * 0.14;
        if (forwardVel > 0) forwardVel = Math.max(0, forwardVel - coastDecel * dt);
        else if (forwardVel < 0) forwardVel = Math.min(0, forwardVel + coastDecel * dt);
      }

      longAccel = (forwardVel - prevForwardVel) / Math.max(0.005, dt);

      const steerSpeed = v.steerSpeed || 5.0;
      if (steerInput !== 0) {
        const sameDir = steerInput * state.steerAngle >= 0;
        const turnRateScale = sameDir ? 0.85 : 1.45;
        state.steerAngle += (steerInput - state.steerAngle) * Math.min(1, steerSpeed * turnRateScale * dt);
      } else {
        state.steerAngle += (0 - state.steerAngle) * Math.min(1, steerSpeed * 1.5 * dt);
      }

      const absSteer = Math.abs(state.steerAngle);
      const shapedSteer = Math.sign(state.steerAngle) * (0.68 * absSteer + 0.32 * absSteer * absSteer);

      const speedMag = Math.abs(forwardVel);
      const lowSpeedFactor = Math.min(1, speedMag / 4.0);
      const highSpeedDamp = 1 / (1 + speedMag * (v.isHeavy ? 0.022 : 0.015));
      const moveDir = forwardVel >= -0.05 ? 1 : -1;
      const yawRate = shapedSteer * moveDir * v.turnRate * lowSpeedFactor * highSpeedDamp;

      state.playerHeading += yawRate * dt;
      if (state.playerHeading > Math.PI) state.playerHeading -= Math.PI * 2;
      if (state.playerHeading < -Math.PI) state.playerHeading += Math.PI * 2;

      const onFootpathNow = Math.abs(state.playerX) > ROAD_HALF_W;
      const wetGripMult = 1 - state.rainIntensity * 0.26;
      const surfaceGrip = (onFootpathNow ? v.grip * 0.78 : v.grip) * wetGripMult;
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
      const rollEngage = Math.max(0, (rollSpeedRatio - 0.2) / 0.75);
      const rollCurve = 0.35 * rollEngage + 0.65 * rollEngage * rollEngage;
      const rollSign = v.kind === 'moto' ? 1 : -1;
      const maxRollAngle = v.isHeavy ? 0.105 : v.kind === 'moto' ? 0.19 : 0.088;
      const rawRoll =
        rollSpeedRatio < 0.18
          ? 0
          : rollSign * latAccel * v.rollFactor * (0.3 + 0.95 * rollCurve);

      const targetPitch = Math.max(-0.078, Math.min(0.078, longAccel * v.pitchFactor * 0.96));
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
      }
      state.wasOnFootpath = onFootpathNow;

      const bumpForce =
        speedMag > 1.8
          ? Math.sin(state.distance * 0.6) * Math.min(1, speedMag / 16) * (onFootpathNow ? 1.85 : 0.42)
          : 0;
      state.heaveVel += (-state.heave * v.suspStiffness * 1.15 - state.heaveVel * heaveDamp + bumpForce) * dt;
      state.heave = Math.max(-0.14, Math.min(0.14, state.heave + state.heaveVel * dt));

      state.exhaustTimer -= dt;
      if (state.exhaustTimer <= 0) {
        if (v.isHeavy && (gasAmount > 0.1 || boostActive) && speedMag > 1.0) {
          const rearX = state.playerX - nFwdX * (v.halfL + 0.25) - nRightX * 0.75;
          const rearZ = -nFwdZ * (v.halfL + 0.25) - nRightZ * 0.75;
          spawnExhaustOrDust(rearX, 0.55, rearZ, 0x334155, 0.26);
          state.exhaustTimer = 0.14;
        } else if (Math.abs(lateralVel) > 2.8 && speedMag > 8) {
          const rearX = state.playerX - nFwdX * v.halfL;
          const rearZ = -nFwdZ * v.halfL;
          spawnExhaustOrDust(rearX, 0.22, rearZ, 0x9ca3af, 0.2);
          state.exhaustTimer = 0.09;
        }
      }

      AudioFX.updateEngine(speedMag, v, true);
    }

    const absSpeed = Math.abs(state.speed);
    const gateRelZ = justCampusGroup ? -justCampusGroup.position.z : 999;
    const insideCampus = state.playerX > ROAD_HALF_W + 4.2;

    if (v && v.usesBattery && absSpeed > 0.4) {
      const drainRate = insideCampus ? 0.55 : 2.1;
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
    if (insideCampus && !alignedWithGate && nextX < ROAD_HALF_W + 4.5) {
      nextX = ROAD_HALF_W + 4.5;
      state.velX = Math.max(0, state.velX);
    }
    if (nextX < minX || nextX > maxX) {
      state.velX *= 0.2;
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
    const targetY = onFootpath ? 0.24 : 0;

    if (onFoot) {
      playerAvatar.position.x = state.playerX;
      playerAvatar.position.y += (targetY - playerAvatar.position.y) * Math.min(1, 14 * dt);
      playerAvatar.rotation.y = state.playerHeading;

      if (absSpeed > 0.4) {
        state.walkCycle += absSpeed * dt * 1.4;
        const swing = Math.sin(state.walkCycle) * 0.65;
        avatarLimbs.leftLeg.rotation.x = swing;
        avatarLimbs.rightLeg.rotation.x = -swing;
        avatarLimbs.leftArm.rotation.x = -swing * 0.8;
        avatarLimbs.rightArm.rotation.x = swing * 0.8;
      } else {
        avatarLimbs.leftLeg.rotation.x *= 0.8;
        avatarLimbs.rightLeg.rotation.x *= 0.8;
        avatarLimbs.leftArm.rotation.x *= 0.8;
        avatarLimbs.rightArm.rotation.x *= 0.8;
      }
      state.nearbyVehicle = findNearestEnterableVehicle();
    } else {
      v.x = state.playerX;
      v.z = 0;
      v.heading = state.playerHeading;
      v.mesh.position.x = state.playerX;
      const baseHeight = v.mesh.position.y - state.heave;
      const smoothBaseY = baseHeight + (targetY - baseHeight) * Math.min(1, 10 * dt);
      const rollClearance = Math.abs(Math.sin(state.roll)) * (v.halfW * 0.35);
      v.mesh.position.y = Math.max(targetY + rollClearance, smoothBaseY + state.heave);
      v.mesh.position.z = 0;

      v.mesh.rotation.order = 'YXZ';
      v.mesh.rotation.y = state.playerHeading;
      v.mesh.rotation.x = state.pitch;
      v.mesh.rotation.z = state.roll;

      if (v.damageLevel > 0.35) {
        v.smokeTimer = (v.smokeTimer || 0) - dt;
        if (v.smokeTimer <= 0) {
          const fX = -Math.sin(state.playerHeading);
          const fZ = -Math.cos(state.playerHeading);
          const hoodOffset = v.isHeavy ? v.halfL * 0.85 : v.halfL * 0.72;
          const smokeCol = v.damageLevel > 0.72 ? 0x1f2937 : 0xcbd5e1;
          spawnExhaustOrDust(
            state.playerX + fX * hoodOffset,
            v.mesh.position.y + (v.isHeavy ? 1.55 : 1.05),
            fZ * hoodOffset,
            smokeCol,
            0.18 + v.damageLevel * 0.22
          );
          v.smokeTimer = Math.max(0.09, 0.3 - v.damageLevel * 0.18);
        }
      }

      const wheelSpin = (state.speed * dt) / (v.wheelRadius || 0.48);
      if (v.kind === 'rickshaw') {
        playerWheels.forEach((w, idx) => {
          w.rotation.order = 'YXZ';
          w.rotation.x -= wheelSpin;
          if (idx === 0) w.rotation.y = state.steerAngle * 0.42;
        });
      } else if (Array.isArray(v.mesh.userData?.wheels)) {
        (v.mesh.userData.wheels as THREE.Group[]).forEach((w, idx) => {
          w.rotation.order = 'YXZ';
          w.rotation.x -= wheelSpin;
          if (idx < 2) w.rotation.y = state.steerAngle * 0.3;
        });
      }
      state.nearbyVehicle = null;
    }

    const targetLag = Math.max(-1.2, Math.min(2.4, state.speed * 0.055));
    state.camLag += (targetLag - state.camLag) * Math.min(1, 5 * dt);

    state.distance += Math.abs(scrollZ);
    if (roadAsphaltTex) roadAsphaltTex.offset.y += scrollZ * (10 / 320);
    if (brickFootpathTex) brickFootpathTex.offset.y += scrollZ * (16 / 320);

    roadLinesGroup.position.z = ((roadLinesGroup.position.z + scrollZ) % 8 + 8) % 8;
    medianBlocks.forEach((m) => {
      m.position.z += scrollZ;
      if (m.position.z > 30) m.position.z -= 256;
      else if (m.position.z < -226) m.position.z += 256;
    });
    streetPoles.forEach((p) => {
      p.position.z += scrollZ;
      if (p.position.z > 28) p.position.z -= 240;
      else if (p.position.z < -212) p.position.z += 240;
    });

    // Walk footpath pedestrians gently along the sidewalk
    footpathWalkers.forEach((w, idx) => {
      const wDir = (w.userData.walkDir as number) || 1;
      const wSpd = (w.userData.walkSpeed as number) || 1.3;
      w.position.z += scrollZ + wDir * wSpd * dt;
      const limbs = w.userData.limbs as AvatarLimbs | undefined;
      if (limbs) {
        const sw = Math.sin(performance.now() * 0.006 + idx) * 0.45;
        limbs.leftLeg.rotation.x = sw;
        limbs.rightLeg.rotation.x = -sw;
        limbs.leftArm.rotation.x = -sw * 0.7;
        limbs.rightArm.rotation.x = sw * 0.7;
      }
      if (w.position.z > 28) w.position.z -= 216;
      else if (w.position.z < -188) w.position.z += 216;
    });

    roadsideBuildings.forEach((b) => {
      b.position.z += scrollZ;
      if (b.position.z > 30) b.position.z -= 238;
      else if (b.position.z < -208) b.position.z += 238;
      if (justCampusGroup && b.userData.side === 1) {
        const relLx = b.position.z - justCampusGroup.position.z;
        b.visible = relLx < -136 || relLx > 78;
      }
    });
    if (justCampusGroup) {
      justCampusGroup.position.z += scrollZ;
    }
    drivableVehicles.forEach((dv) => {
      if (dv !== v) {
        dv.z += scrollZ;
        dv.mesh.position.z = dv.z;
      }
    });

    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) state.combo = 1;
    }
    if (state.bombCooldown > 0) state.bombCooldown -= dt;
    if (state.shakeTimer > 0) state.shakeTimer -= dt;

    // -----------------------------------------------------------------------
    // DYNAMIC DAY-NIGHT CYCLE & RAIN SQUALL WEATHER (VISIBILITY + GRIP)
    // -----------------------------------------------------------------------
    state.dayTime = (state.dayTime + dt / 88) % 1;
    const timeInfo = getTimeInfo(state.dayTime);

    state.weatherTimer -= dt;
    if (state.weatherTimer <= 0) {
      if (state.weather === 'clear') {
        state.weather = Math.random() < 0.45 ? 'storm' : 'rain';
        state.weatherTimer = 13 + Math.random() * 6;
        callbacks.onToast(
          state.weather === 'storm'
            ? '⛈️ যশোরে প্রবল বৃষ্টির ঝাপটা শুরু! দৃশ্যমানতা কমে গেছে!'
            : '🌧️ ঝিরিঝিরি বৃষ্টি নামছে — রাস্তা পিচ্ছিল!',
          '#7dd3fc'
        );
      } else if (state.weather === 'rain') {
        if (Math.random() < 0.5) {
          state.weather = 'storm';
          state.weatherTimer = 11 + Math.random() * 5;
          callbacks.onToast('⛈️ বৃষ্টির ঝাপটা আরও বাড়ছে! হেডলাইট জ্বলছে!', '#38bdf8');
        } else {
          state.weather = 'clear';
          state.weatherTimer = 18 + Math.random() * 8;
          callbacks.onToast('☀️ বৃষ্টি থেমে আকাশ পরিষ্কার হচ্ছে', '#fde047');
        }
      } else {
        state.weather = Math.random() < 0.55 ? 'rain' : 'clear';
        state.weatherTimer = 14 + Math.random() * 7;
        if (state.weather === 'clear') {
          callbacks.onToast('☀️ ঝড় থেমে আকাশ পরিষ্কার হচ্ছে', '#fde047');
        }
      }
    }

    const targetRain = state.weather === 'storm' ? 1.0 : state.weather === 'rain' ? 0.55 : 0.0;
    if (state.rainIntensity < targetRain) {
      state.rainIntensity = Math.min(targetRain, state.rainIntensity + 0.35 * dt);
    } else if (state.rainIntensity > targetRain) {
      state.rainIntensity = Math.max(targetRain, state.rainIntensity - 0.3 * dt);
    }

    // Wind gust & lightning during heavy rain squalls
    const nowSec = performance.now() * 0.001;
    state.windGust = -2.2 - state.rainIntensity * (3.6 + Math.sin(nowSec * 1.4) * 2.4);
    if (state.weather === 'storm' && state.rainIntensity > 0.7) {
      state.lightningTimer -= dt;
      if (state.lightningTimer <= 0) {
        state.lightningFlash = 1.0;
        state.lightningTimer = 4.5 + Math.random() * 6.5;
        AudioFX.playThunder();
      }
    }
    if (state.lightningFlash > 0) {
      state.lightningFlash = Math.max(0, state.lightningFlash - dt * 5.0);
    }

    // Sky & fog color blend (day -> dusk -> night -> dawn + storm + load-shedding)
    const { nightFactor, duskFactor } = timeInfo;
    if (timeInfo.phase === 'day') {
      _skyMix.copy(_skyDay);
    } else if (timeInfo.phase === 'dusk') {
      _skyMix.copy(_skyDay).lerp(_skyNight, nightFactor).lerp(_skyDusk, duskFactor * 0.75);
    } else if (timeInfo.phase === 'night') {
      _skyMix.copy(_skyNight);
    } else {
      _skyMix.copy(_skyNight).lerp(_skyDay, 1 - nightFactor).lerp(_skyDawn, duskFactor * 0.7);
    }

    if (state.rainIntensity > 0.01) {
      _stormTint.copy(_skyStormDay).lerp(_skyStormNight, nightFactor);
      _skyMix.lerp(_stormTint, state.rainIntensity * 0.78);
    }

    if (state.loadSheddingTimer > 0) {
      state.loadSheddingTimer -= dt;
      _skyMix.lerp(_skyNight, 0.72);
    }

    if (state.lightningFlash > 0.01) {
      _skyMix.lerp(_hemiSkyDay, state.lightningFlash * 0.45);
    }

    (scene.background as THREE.Color).copy(_skyMix);
    if (scene.fog instanceof THREE.FogExp2) {
      scene.fog.color.copy(_skyMix);
      scene.fog.density =
        0.0058 +
        nightFactor * 0.0062 +
        state.rainIntensity * 0.0175 +
        (state.loadSheddingTimer > 0 ? 0.0048 : 0);
    }

    // Clouds: bright white by day, grey in storms, dark at night
    if (cloudMat) {
      _cloudTint.copy(_cloudWhite).lerp(_skyMix, 0.2 + state.rainIntensity * 0.5 + nightFactor * 0.55);
      cloudMat.color.copy(_cloudTint);
    }

    // Sun/Moon directional & hemisphere lighting
    const sunAngle = state.dayTime * Math.PI * 2;
    dirLight.position.set(Math.cos(sunAngle) * 32, 16 + Math.abs(Math.sin(sunAngle)) * 28, 18);
    _sunMix.copy(_sunDay).lerp(_sunNight, nightFactor).lerp(_sunDusk, duskFactor * 0.85);
    dirLight.color.copy(_sunMix);

    _hemiSkyMix.copy(_hemiSkyDay).lerp(_hemiSkyNight, nightFactor);
    _hemiGroundMix.copy(_hemiGroundDay).lerp(_hemiGroundNight, nightFactor);
    hemiLight.color.copy(_hemiSkyMix);
    hemiLight.groundColor.copy(_hemiGroundMix);

    const loadDim = state.loadSheddingTimer > 0 ? 0.42 : 1.0;
    const rainDim = 1 - state.rainIntensity * 0.38;
    const flashBoost = state.lightningFlash * 0.95;
    hemiLight.intensity = (0.72 - nightFactor * 0.44) * rainDim * loadDim + flashBoost * 0.45;
    dirLight.intensity = (0.92 - nightFactor * 0.62) * rainDim * loadDim + flashBoost;

    // Streetlamps turn warm amber at night/dusk/storm, blackout during load-shedding
    if (lampMat) {
      if (state.loadSheddingTimer > 0) {
        lampMat.color.setHex(0x1e293b);
      } else if (nightFactor > 0.35 || state.rainIntensity > 0.45) {
        lampMat.color.setHex(0xfef08a);
      } else {
        lampMat.color.setHex(0xcbd5e1);
      }
    }

    // Wet asphalt darkening & tire spray during rain
    if (roadMeshMat) {
      _roadTintMix.copy(_roadDryTint).lerp(_roadWetTint, state.rainIntensity * 0.68);
      roadMeshMat.color.copy(_roadTintMix);
    }
    if (state.rainIntensity > 0.3 && v && absSpeed > 9) {
      state.rainSplashTimer -= dt;
      if (state.rainSplashTimer <= 0) {
        const bFwdX = -Math.sin(state.playerHeading);
        const bFwdZ = -Math.cos(state.playerHeading);
        spawnExhaustOrDust(
          state.playerX - bFwdX * v.halfL,
          0.16,
          -bFwdZ * v.halfL,
          0xdbeafe,
          0.18 + state.rainIntensity * 0.14
        );
        state.rainSplashTimer = 0.08;
      }
    }

    // Headlight cones for Rickshaw AND any hijacked vehicle when night/rain/load-shedding hits!
    const beamOpacity = Math.min(
      0.4,
      0.06 + nightFactor * 0.26 + state.rainIntensity * 0.16 + (state.loadSheddingTimer > 0 ? 0.22 : 0)
    );
    (headlightBeam.material as THREE.MeshBasicMaterial).opacity = beamOpacity;
    const useUniversalBeam = v && (v.kind !== 'rickshaw' || state.camMode === 2);
    if (useUniversalBeam && v) {
      const fX = -Math.sin(state.playerHeading);
      const fZ = -Math.cos(state.playerHeading);
      const beamDist = v.halfL + 5.8;
      const beamMat = activeVehicleBeam.material as THREE.MeshBasicMaterial;
      beamMat.opacity = beamOpacity;
      activeVehicleBeam.visible = true;
      activeVehicleBeam.position.set(
        state.playerX + fX * beamDist,
        v.isHeavy ? 1.15 : 0.85,
        fZ * beamDist
      );
      activeVehicleBeam.rotation.set(-Math.PI / 2, state.playerHeading, 0, 'YXZ');
      activeVehicleBeam.scale.set(v.isHeavy ? 1.25 : 0.9, 1, 1);
    } else {
      activeVehicleBeam.visible = false;
    }

    // Update 3D Rain Squall Streaks
    if (state.rainIntensity > 0.03) {
      rainLines.visible = true;
      rainMat.opacity = Math.min(0.62, state.rainIntensity * 0.62);
      const fallMult = 0.72 + state.rainIntensity * 0.55;
      const halfW = RAIN_BOX_W * 0.5;
      const halfD = RAIN_BOX_D * 0.5;

      for (let i = 0; i < RAIN_COUNT; i++) {
        const drop = rainDrops[i];
        drop.x += state.windGust * dt;
        drop.y -= drop.speed * fallMult * dt;
        drop.z += scrollZ + (state.rainIntensity > 0.75 ? 2.5 * dt : 0);

        if (drop.y < 0) {
          drop.y += RAIN_BOX_H;
          drop.x = state.playerX + (Math.random() - 0.5) * RAIN_BOX_W;
          drop.z = (Math.random() - 0.5) * RAIN_BOX_D - 14;
        }
        if (drop.x < state.playerX - halfW) drop.x += RAIN_BOX_W;
        else if (drop.x > state.playerX + halfW) drop.x -= RAIN_BOX_W;
        if (drop.z > halfD - 14) drop.z -= RAIN_BOX_D;
        else if (drop.z < -halfD - 14) drop.z += RAIN_BOX_D;

        const idx = i * 6;
        rainPositions[idx] = drop.x;
        rainPositions[idx + 1] = drop.y;
        rainPositions[idx + 2] = drop.z;
        rainPositions[idx + 3] = drop.x - state.windGust * 0.038 * drop.len;
        rainPositions[idx + 4] = drop.y + drop.len;
        rainPositions[idx + 5] = drop.z - 0.08 * drop.len;
      }
      (rainGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    } else {
      rainLines.visible = false;
    }

    AudioFX.updateRain(state.rainIntensity, true);

    // Spawn Traffic, Special Pads & Roadside Waiting Passengers
    state.trafficSpawnTimer -= dt;
    if (state.trafficSpawnTimer <= 0 && !insideCampus) {
      spawnTraffic();
      state.trafficSpawnTimer = Math.max(0.8, 1.75 - state.distance * 0.00022);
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

      if (wp.state === 'waiting') {
        // Wave arm gently to flag down buses
        const limbs = wp.mesh.userData.limbs as AvatarLimbs | undefined;
        if (limbs) {
          limbs.rightArm.rotation.x = -2.2 + Math.sin(performance.now() * 0.008 + i) * 0.3;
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
            wp.walkPhase += 8 * dt;
            const limbs = wp.mesh.userData.limbs as AvatarLimbs | undefined;
            if (limbs) {
              const sw = Math.sin(wp.walkPhase) * 0.55;
              limbs.leftLeg.rotation.x = sw;
              limbs.rightLeg.rotation.x = -sw;
              limbs.rightArm.rotation.x = sw * 0.6;
            }
          }
        }
      }

      const groundY = Math.abs(wp.x) > ROAD_HALF_W ? 0.24 : 0;
      wp.mesh.position.set(wp.x, groundY, wp.z);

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

      const targetGroundY = Math.abs(ca.x) > ROAD_HALF_W ? 0.24 : 0;
      ca.y += (targetGroundY - ca.y) * Math.min(1, 14 * dt);

      ca.walkPhase += ca.speed * 1.45 * dt;
      const bob = Math.abs(Math.sin(ca.walkPhase)) * 0.14;
      ca.mesh.position.set(ca.x, ca.y + bob, ca.z);

      const limbs = ca.mesh.userData.limbs as AvatarLimbs | undefined;
      if (limbs) {
        const sw = Math.sin(ca.walkPhase) * 0.72;
        limbs.leftLeg.rotation.x = sw;
        limbs.rightLeg.rotation.x = -sw;
        limbs.leftArm.rotation.x = -sw * 0.75;
        limbs.rightArm.rotation.x = -1.1 + sw * 0.5;
      }

      if (dist < 6.5) closeChasers++;
      else if (dist < 22) nearChasers++;

      if (ca.life <= 0 || dist > 62) {
        scene.remove(ca.mesh);
        chaserAgents.splice(i, 1);
      }
    }

    // Crowd Chase meter reflects real proximity of actual chasers!
    if (closeChasers > 0) {
      state.crowdChase = Math.min(100, state.crowdChase + (13 + closeChasers * 8) * dt);
    } else if (nearChasers > 0 && absSpeed < 4.5) {
      state.crowdChase = Math.min(100, state.crowdChase + 5.5 * dt);
    } else if (state.crowdChase > 0) {
      const coolRate = chaserAgents.length === 0 ? 14 : 8;
      state.crowdChase = Math.max(0, state.crowdChase - coolRate * dt);
    }

    if (state.crowdChase >= 100) {
      triggerGameOver('crowd');
      return;
    }

    // Build Obstacle Snapshot for Smart AI Traffic
    const obstacles = buildObstacleList();

    // Update Traffic & Realistic Mass-Based Collisions
    for (let i = trafficEntities.length - 1; i >= 0; i--) {
      const e = trafficEntities[i];
      if (e.hitCooldown > 0) e.hitCooldown -= dt;

      const groundY = Math.abs(e.x) > ROAD_HALF_W ? 0.24 : 0;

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
        e.tiltZ += (e.targetTiltZ - e.tiltZ) * Math.min(1, 6.5 * dt);

        const postTiltFloor =
          (Math.abs(e.x) > ROAD_HALF_W ? 0.24 : 0) + Math.abs(Math.sin(e.tiltZ)) * (e.halfW * 0.88);
        if (e.y < postTiltFloor) e.y = postTiltFloor;

        e.mesh.position.set(e.x, e.y, e.z);
        e.mesh.rotation.order = 'YXZ';
        e.mesh.rotation.y = e.heading;
        e.mesh.rotation.z = e.tiltZ;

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
        // Smart AI driving (avoids crashes, queues at jams, weaves through gaps, local buses stop for passengers!)
        updateTrafficAI(e, dt, obstacles);

        const trafficZVel = e.isWrongLane ? e.currentSpeed : -e.currentSpeed;
        e.z += scrollZ + trafficZVel * dt;
        e.y = groundY;
        e.mesh.position.set(e.x, e.y, e.z);
        if (Array.isArray(e.mesh.userData?.wheels)) {
          const wSpin = (e.currentSpeed * dt) / 0.55;
          (e.mesh.userData.wheels as THREE.Group[]).forEach((w) => {
            w.rotation.order = 'YXZ';
            w.rotation.x -= wSpin;
          });
        }
      }

      const dx = Math.abs(e.x - state.playerX);
      const dz = Math.abs(e.z);

      const pHalfW = v ? v.halfW : 0.42;
      const pHalfL = v ? v.halfL : 0.42;

      if (dx < e.halfW + pHalfW && dz < e.halfL + pHalfL && e.hitCooldown <= 0) {
        const eCurrVx = e.damaged ? e.vx : 0;
        const eCurrVz = e.damaged ? e.vz : e.isWrongLane ? e.currentSpeed : -e.currentSpeed;
        const relVx = state.velX - eCurrVx;
        const relVz = state.velZ - eCurrVz;
        const impactSpeed = Math.hypot(relVx, relVz);

        // Lethal head-on / fast crash into moving bus or truck when driving small Deshi Tesla or on foot
        if (e.lethal && !e.damaged && !(v && v.isHeavy) && impactSpeed > 12) {
          state.shakeTimer = 0.45;
          state.shakeAmp = 0.65;
          spawnSparks(state.playerX, 0.9, 0, 14);
          spawnGlassShards(state.playerX, 1.1, 0, 18);
          spawnDebris(state.playerX, 0.8, 0, 0xff2a4b);
          AudioFX.playGlassShatter();
          triggerGameOver('bus');
          return;
        }

        const playerMass = v ? v.mass : 0.25;
        const otherMass = e.mass || 1.5;
        const totalMass = playerMass + otherMass;
        const massRatio = playerMass / totalMass;
        const otherRatio = otherMass / totalMass;

        let nx = e.x - state.playerX;
        let nz = e.z;
        const nLen = Math.hypot(nx, nz) || 1;
        nx /= nLen;
        nz /= nLen;

        const sepPush = 0.55 + massRatio * 0.45;
        e.x += nx * sepPush;
        e.z += nz * sepPush;

        const pushPower = Math.max(3.5, impactSpeed) * (0.35 + massRatio * 0.95);
        e.vx = eCurrVx + nx * pushPower * 0.72 + relVx * massRatio * 0.55;
        e.vz = eCurrVz + nz * pushPower * 0.72 + relVz * massRatio * 0.55;

        if (massRatio > 0.78 && impactSpeed > 16) {
          e.vy = Math.min(7.8, (impactSpeed - 13) * (massRatio - 0.68) * 0.95);
        } else if (massRatio > 0.68 && impactSpeed > 24) {
          e.vy = Math.min(2.2, (impactSpeed - 22) * 0.16);
        } else {
          e.vy = 0;
        }

        const sideSign = e.x >= state.playerX ? 1 : -1;
        if (e.type === 'moto' && impactSpeed > 5.5) {
          e.targetTiltZ = sideSign * Math.PI * 0.46;
        } else if (e.type === 'cng' && impactSpeed > 15 && massRatio > 0.6) {
          e.targetTiltZ = sideSign * Math.PI * 0.44;
        }

        const spinMag = Math.min(5.2, impactSpeed * 0.14 * (0.4 + massRatio * 0.9));
        e.yawVel = (nx * relVz - nz * relVx >= 0 ? 1 : -1) * spinMag;

        if (v) {
          const recoil = Math.min(0.82, otherRatio * 0.92);
          state.velX -= relVx * recoil * 0.62;
          state.velZ -= relVz * recoil * 0.62;
          const fwdX = -Math.sin(state.playerHeading);
          const fwdZ = -Math.cos(state.playerHeading);
          state.speed = state.velX * fwdX + state.velZ * fwdZ;

          state.pitchVel -= recoil * Math.min(0.95, impactSpeed * 0.04);
          state.rollVel += sideSign * recoil * Math.min(0.72, impactSpeed * 0.028);
          state.heaveVel -= recoil * 0.75;
        }

        const contactX = (state.playerX + e.x) * 0.5;
        const contactZ = e.z * 0.5;
        const dxW = contactX - e.x;
        const dzW = contactZ - e.z;
        const cosH = Math.cos(-e.heading);
        const sinH = Math.sin(-e.heading);
        const localHitX = dxW * cosH - dzW * sinH;
        const localHitZ = dxW * sinH + dzW * cosH;

        const severity = Math.min(1.0, (impactSpeed / 24) * (0.5 + massRatio * 0.7));
        e.damaged = true;
        e.damageLevel = Math.min(1.0, e.damageLevel + severity * 0.5);
        e.hitLocalX = localHitX;
        e.hitLocalZ = localHitZ;
        e.hitCooldown = 0.35;
        applyLocalVehicleDent(e.mesh, localHitX, localHitZ, severity, e.halfW, e.halfL, false);

        if (v && impactSpeed > 3.5) {
          const pDx = contactX - state.playerX;
          const pDz = contactZ;
          const pCos = Math.cos(-state.playerHeading);
          const pSin = Math.sin(-state.playerHeading);
          const pLocalX = pDx * pCos - pDz * pSin;
          const pLocalZ = pDx * pSin + pDz * pCos;
          const playerSev = Math.min(1.0, (impactSpeed / 22) * (0.35 + otherRatio * 0.9));
          v.damageLevel = Math.min(1.0, (v.damageLevel || 0) + playerSev * 0.34);
          applyLocalVehicleDent(
            v.mesh,
            pLocalX,
            pLocalZ,
            playerSev,
            v.halfW,
            v.halfL,
            true,
            playerGroup,
            headlightBeam
          );
        }

        spawnSparks(contactX, 0.9, contactZ, Math.round(6 + severity * 10));
        spawnDebris(contactX, 0.85, contactZ, 0x475569);
        spawnExhaustOrDust(contactX, 1.0, contactZ, 0x334155, 0.36);

        // Shattered glass bursts & scatters across the road!
        if (e.type !== 'moto' || impactSpeed > 8) {
          const glassCount = Math.round(10 + severity * 14);
          spawnGlassShards(contactX, 1.05, contactZ, glassCount);
          AudioFX.playGlassShatter();
        }

        state.shakeTimer = 0.18 + severity * 0.2;
        state.shakeAmp = Math.min(0.6, (0.14 + severity * 0.35) * (0.6 + otherRatio));
        AudioFX.playSmash();

        if (!e.scored && impactSpeed > 4.2) {
          e.scored = true;
          const wrongMult = isDrivingWrongWay() ? 1.5 : 1.0;
          const baseVal = e.lethal ? 15000 : e.value;
          const gained = Math.round(baseVal * (0.6 + severity * 0.5) * state.combo * wrongMult);
          state.loss += gained;
          state.combo = Math.min(8, state.combo + 1);
          state.comboTimer = 3.2;
          const hitWord =
            severity > 0.72 ? 'চূর্ণ-বিচূর্ণ!' : severity > 0.42 ? 'দুমড়ে গেছে!' : 'ডেন্ট পড়েছে!';
          callbacks.onToast(`💥 ${e.label} ${hitWord} +৳${gained.toLocaleString('en-IN')}`, '#ffd000');

          // Only witness pedestrians + disembarking passengers chase!
          triggerAccidentWitnessesAndPassengers(e, contactX, contactZ);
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
        d.mesh.scale.multiplyScalar(1 + 1.8 * dt);
        const mat = d.mesh.material as THREE.MeshLambertMaterial;
        if (mat) mat.opacity = Math.max(0, d.life * 0.75);
      } else if (d.isGlass) {
        if (!d.settled) {
          d.mesh.position.x += d.vx * dt;
          d.mesh.position.y += d.vy * dt;
          d.mesh.position.z += d.vz * dt;
          d.vy -= 24 * dt;
          d.mesh.rotation.x += d.rotX * dt;
          d.mesh.rotation.y += d.rotY * dt;
          d.mesh.rotation.z += d.rotZ * dt;

          const floorY = (Math.abs(d.mesh.position.x) > ROAD_HALF_W ? 0.24 : 0) + 0.035;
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
        } else if (d.life < 1.5) {
          const mat = d.mesh.material as THREE.MeshBasicMaterial;
          if (mat) mat.opacity = Math.max(0, (d.life / 1.5) * 0.85);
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
        debrisParticles.splice(i, 1);
      }
    }

    emitHud(false);
  }

  function updateCamera(dt: number): void {
    const v = state.activeVehicle;
    const isFirstPerson = state.camMode === 2 && state.mode !== 'MENU';

    // Always restore exterior visibility on non-active vehicles
    for (let i = 0; i < drivableVehicles.length; i++) {
      const dv = drivableVehicles[i];
      if (dv !== v) dv.mesh.visible = true;
    }

    const nowMs = performance.now();
    const recenterDelayMs = isFirstPerson ? 3600 : 1600;
    if (
      !state.orbitDragging &&
      state.mode === 'PLAYING' &&
      Math.abs(state.speed) > 1.2 &&
      nowMs - state.lastCamInputTime > recenterDelayMs
    ) {
      let yawErr = -state.orbitYaw;
      while (yawErr > Math.PI) yawErr -= Math.PI * 2;
      while (yawErr < -Math.PI) yawErr += Math.PI * 2;
      state.orbitYaw += yawErr * Math.min(1, 3.2 * (dt || 0.016));
      state.orbitPitch += (0 - state.orbitPitch) * Math.min(1, 3.2 * (dt || 0.016));
    }

    const shakeX = state.shakeTimer > 0 ? (Math.random() - 0.5) * state.shakeAmp : 0;
    const shakeY = state.shakeTimer > 0 ? (Math.random() - 0.5) * state.shakeAmp : 0;

    if (isFirstPerson && v) {
      // Hide exterior shell so zero polygons clip or Z-fight with the interior camera!
      v.mesh.visible = false;
      const speedRatio = Math.abs(state.speed) / (v.maxSpeed || 24);
      const cockpitPitch = state.pitch * 0.82;
      const cockpitRoll = v.kind === 'moto' ? state.roll * 0.82 : state.roll * 0.72;
      const cockpitY = v.mesh.position.y;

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
        speedRatio,
        state.rainIntensity,
        dt || 0.016,
        v.passengerCount
      );

      const targetFov = 68 + Math.min(7, Math.abs(state.speed) * 0.22);
      const nextFov = camera.fov + (targetFov - camera.fov) * Math.min(1, 5 * (dt || 0.016));
      if (Math.abs(nextFov - camera.fov) > 0.28) {
        camera.fov = nextFov;
        camera.updateProjectionMatrix();
      }

      if (rig) {
        // Keep driver seated inside cab with natural suspension weight and subtle inner-ear horizon lean
        const camPitch = cockpitPitch * 0.78;
        const camRoll = v.kind === 'moto' ? cockpitRoll * 0.72 : cockpitRoll * 0.52;

        _fpEuler.set(camPitch, state.playerHeading, camRoll, 'YXZ');
        _fpQuat.setFromEuler(_fpEuler);

        // Apply user-customized driver seat position offset (X: left/right, Y: up/down, Z: forward/back)
        _fpSeatVec.set(
          rig.eyeLocal.x + state.seatOffset.x,
          rig.eyeLocal.y + state.seatOffset.y,
          rig.eyeLocal.z + state.seatOffset.z
        );

        _fpEye.copy(_fpSeatVec).applyQuaternion(_fpQuat);
        _fpEye.x += v.mesh.position.x + shakeX * 0.24;
        _fpEye.y += cockpitY + shakeY * 0.24;
        _fpEye.z += v.mesh.position.z;

        // Apply full 360-degree head-look orbit inside cockpit around customized seat eye position
        _fpRelLook.copy(rig.lookLocal).sub(rig.eyeLocal);
        const clampedOrbitPitch = Math.max(-0.45, Math.min(0.55, -state.orbitPitch));
        _fpLookEuler.set(clampedOrbitPitch, state.orbitYaw, 0, 'YXZ');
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

    // Third-person or On-Foot camera
    camera.up.set(0, 1, 0);
    if (v) v.mesh.visible = true;
    else playerAvatar.visible = !isFirstPerson;
    cockpitManager.sync(false, null, 0, 0, 0, 0, 0, 0, 0, 0, 0, dt || 0.016);

    let baseY = v ? v.camY : 3.4;
    let baseDist = v ? v.camDist + state.camLag : 5.6;
    let lookDist = v && v.isHeavy ? 18 : 14;

    if (state.camMode === 1) {
      baseY = v ? v.camY * 1.42 : 5.2;
      baseDist = v ? v.camDist * 1.45 + state.camLag : 8.5;
      lookDist = 20;
    } else if (isFirstPerson && !v) {
      // First-person walking on foot
      baseY = 1.68;
      baseDist = -0.15;
      lookDist = 20;
    }

    const targetFov = 58 + Math.min(11, Math.abs(state.speed) * 0.34);
    if (Math.abs(camera.fov - targetFov) > 0.05) {
      camera.fov += (targetFov - camera.fov) * Math.min(1, 5 * (dt || 0.016));
      camera.updateProjectionMatrix();
    }

    let diff = state.playerHeading - state.camHeading;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    const followStiffness = isFirstPerson ? 16 : v && v.isHeavy ? 4.8 : 6.2;
    state.camHeading += diff * Math.min(1, followStiffness * (dt || 0.016));

    const totalYaw = state.camHeading + state.orbitYaw;
    const fwdX = -Math.sin(totalYaw);
    const fwdZ = -Math.cos(totalYaw);
    const backX = Math.sin(totalYaw);
    const backZ = Math.cos(totalYaw);

    const camX = state.playerX + backX * baseDist + shakeX;
    const camY = Math.max(1.2, baseY + state.orbitPitch * 3.4 + shakeY);
    const camZ = backZ * baseDist;

    camera.position.set(camX, camY, camZ);
    camera.lookAt(
      state.playerX + fwdX * lookDist,
      isFirstPerson ? 1.62 - state.orbitPitch * 1.2 : 1.6 - state.orbitPitch * 1.4,
      fwdZ * lookDist
    );
  }

  // Event listeners
  const canvas = renderer.domElement;
  let lastTapTime = 0;

  const onCanvasContextMenu = (e: Event) => e.preventDefault();
  const onPointerDown = (e: PointerEvent) => {
    if (state.orbitPointerId !== null) return;
    e.preventDefault();
    const now = performance.now();
    if (now - lastTapTime < 280) {
      state.orbitYaw = 0;
      state.orbitPitch = 0;
    }
    lastTapTime = now;
    state.orbitDragging = true;
    state.orbitPointerId = e.pointerId;
    state.lastMouseX = e.clientX;
    state.lastMouseY = e.clientY;
    state.lastCamInputTime = now;
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  };
  const onPointerMove = (e: PointerEvent) => {
    if (!state.orbitDragging || e.pointerId !== state.orbitPointerId) return;
    e.preventDefault();
    const dx = e.clientX - state.lastMouseX;
    const dy = e.clientY - state.lastMouseY;
    state.lastMouseX = e.clientX;
    state.lastMouseY = e.clientY;
    state.lastCamInputTime = performance.now();
    state.orbitYaw -= dx * 0.0075;
    if (state.orbitYaw > Math.PI) state.orbitYaw -= Math.PI * 2;
    if (state.orbitYaw < -Math.PI) state.orbitYaw += Math.PI * 2;
    state.orbitPitch = Math.max(-0.35, Math.min(1.05, state.orbitPitch + dy * 0.0055));
  };
  const onPointerEnd = (e: PointerEvent) => {
    if (e.pointerId !== state.orbitPointerId) return;
    state.orbitDragging = false;
    state.orbitPointerId = null;
    state.lastCamInputTime = performance.now();
  };

  canvas.addEventListener('contextmenu', onCanvasContextMenu);
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerEnd);
  canvas.addEventListener('pointercancel', onPointerEnd);
  canvas.addEventListener('lostpointercapture', onPointerEnd);

  const onContextLost = (e: Event) => {
    e.preventDefault();
    callbacks.onContextLost?.(true);
  };
  const onContextRestored = () => {
    callbacks.onContextLost?.(false);
  };
  canvas.addEventListener('webglcontextlost', onContextLost);
  canvas.addEventListener('webglcontextrestored', onContextRestored);

  const onResize = () => {
    const w = mountEl.clientWidth || window.innerWidth;
    const h = mountEl.clientHeight || window.innerHeight;
    camera.aspect = w / Math.max(1, h);
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  };
  window.addEventListener('resize', onResize);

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
  };

  const onKeyUp = (e: KeyboardEvent) => {
    const k = e.key.toLowerCase();
    if (k === 'arrowleft' || k === 'a') state.keys.left = false;
    if (k === 'arrowright' || k === 'd') state.keys.right = false;
    if (k === 'arrowup' || k === 'w') state.keys.gas = false;
    if (k === 'arrowdown' || k === 's') state.keys.brake = false;
    if (e.key === 'Shift') state.keys.boost = false;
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
    renderer.render(scene, camera);

    if (isSoftwareGl) {
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }
  }

  emitHud(true);
  if (isSoftwareGl) {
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
    cycleTimeWeather,
    toggleSound,
    setKeyControl,
    setSeatOffset,
    resetSeatOffset,
    dispose() {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      AudioFX.updateEngine(0, null, false);
      AudioFX.updateRain(0, false);

      window.removeEventListener('resize', onResize);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      canvas.removeEventListener('contextmenu', onCanvasContextMenu);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerEnd);
      canvas.removeEventListener('pointercancel', onPointerEnd);
      canvas.removeEventListener('lostpointercapture', onPointerEnd);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);

      cockpitManager.dispose();
      rainGeo.dispose();
      rainMat.dispose();
      activeVehicleBeam.geometry.dispose();
      (activeVehicleBeam.material as THREE.Material).dispose();
      envTarget.dispose();
      renderer.dispose();
      if (canvas.parentNode === mountEl) {
        mountEl.removeChild(canvas);
      }
    },
  };
}
