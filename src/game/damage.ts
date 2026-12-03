import * as THREE from 'three';
import {
  getCrackedGlassTexture,
  getGlassHoleAlphaMap,
  getPaintScrapeTexture,
  getShatteredGlassTexture,
} from './textures';
import type { FlyingPart, TrafficEntity, VehicleKind, WheelDamageInfo } from './types';

// ---------------------------------------------------------------------------
// ZERO-GC SCRATCH MATH HELPERS
// ---------------------------------------------------------------------------
const _impactPoint = new THREE.Vector3();
const _inwardDir = new THREE.Vector3();
const _worldImpact = new THREE.Vector3();
const _worldInward = new THREE.Vector3();
const _worldMat3 = new THREE.Matrix3();
const _invParentQuat = new THREE.Quaternion();
const _childWorldQuat = new THREE.Quaternion();
const _childImpact = new THREE.Vector3();
const _childInward = new THREE.Vector3();
const _rayOriginLocal = new THREE.Vector3();
const _rayOriginWorld = new THREE.Vector3();
const _rayDirWorld = new THREE.Vector3();
const _raycaster = new THREE.Raycaster();
const _hitNormalWorld = new THREE.Vector3();
const _hitNormalLocal = new THREE.Vector3();
const _meshInvQuat = new THREE.Quaternion();
const _zAxis = new THREE.Vector3(0, 0, 1);
const _tmpVec = new THREE.Vector3();
const _lightSizeVec = new THREE.Vector3();
const sharedOverlayPlaneGeo = new THREE.PlaneGeometry(1, 1);

// ---------------------------------------------------------------------------
// PUBLIC TYPES
// ---------------------------------------------------------------------------
export interface DetachedPartSpawn {
  mesh: THREE.Object3D;
  localX: number;
  localY: number;
  localZ: number;
  kickX: number;
  kickY: number;
  kickZ: number;
}

export interface ImpactDamageResult {
  detachedParts: DetachedPartSpawn[];
  glassBreakPoints: THREE.Vector3[];
  events: string[];
}

export interface VehicleDamageZones {
  front: number;
  rear: number;
  left: number;
  right: number;
  bumperFrontHang: number; // -1 = left drop, +1 = right drop, 0 = intact
  bumperRearHang: number;
  bumperDragSeverity: number;
  hitCount: number;
  lastHitMs: number;
}

interface DanglingPartEntry {
  obj: THREE.Object3D;
  baseRotX: number;
  baseRotY: number;
  baseRotZ: number;
  axis: 'x' | 'y' | 'z';
  amp: number;
  freq: number;
  phase: number;
}

interface BrokenLightEntry {
  mesh: THREE.Mesh;
  flicker: boolean;
  phase: number;
  baseColorHex: number;
}

export interface ImpactAssessmentInput {
  relVx: number;
  relVz: number;
  nx: number;
  nz: number;
  hitterMass: number;
  targetMass: number;
  targetStrength: number;
  hitterIsHeavy?: boolean;
  targetIsHeavy?: boolean;
  targetExistingDamage?: number;
}

export interface ImpactAssessment {
  normalSpeed: number;
  tangentialSpeed: number;
  effectiveSpeed: number;
  totalSpeed: number;
  massTransfer: number;
  severity: number;
  scrapeSeverity: number;
  shouldScuff: boolean;
  shouldDent: boolean;
  shouldBreakParts: boolean;
  shouldShatterGlass: boolean;
  shouldWreckAI: boolean;
  impulseScale: number;
}

export interface VehicleHandlingEffects {
  steerPull: number;
  steerWobble: number;
  heaveShake: number;
  rollBias: number;
  gripMultiplier: number;
  maxSpeedMultiplier: number;
  headlightFactor: number;
  hangingBumperDrag: number;
  damagedWheelCount: number;
  brokenHeadlightCount: number;
}

// ---------------------------------------------------------------------------
// STRUCTURAL BODY MATERIAL STRENGTH & CRUMPLE PROFILES PER VEHICLE TYPE
// ---------------------------------------------------------------------------
export interface VehicleMaterialProfile {
  strength: number;
  crumpleRate: number;
  partToughness: number;
}

const DEFAULT_MATERIAL_PROFILE: VehicleMaterialProfile = {
  strength: 1.0,
  crumpleRate: 1.0,
  partToughness: 1.0,
};

const VEHICLE_MATERIALS: Record<string, VehicleMaterialProfile> = {
  // Light tubular / thin sheet-metal / fiberglass bodies — crumple easily on real hits
  moto: { strength: 0.62, crumpleRate: 1.38, partToughness: 0.85 },
  rickshaw: { strength: 0.68, crumpleRate: 1.45, partToughness: 0.88 },
  cng: { strength: 0.72, crumpleRate: 1.52, partToughness: 0.90 },
  car: { strength: 0.96, crumpleRate: 1.18, partToughness: 1.00 },
  // Thin outer tin body panels over bus frame (Bangladeshi local bus)
  local_bus: { strength: 1.48, crumpleRate: 1.08, partToughness: 1.05 },
  bus_local: { strength: 1.48, crumpleRate: 1.08, partToughness: 1.05 },
  // Reinforced SUV / executive steel frame
  vip_car: { strength: 1.62, crumpleRate: 0.58, partToughness: 1.28 },
  // Heavy steel coaches & rugged channel-steel trucks
  bus: { strength: 1.98, crumpleRate: 0.64, partToughness: 1.22 },
  bus_blue: { strength: 1.98, crumpleRate: 0.64, partToughness: 1.22 },
  bus_dd: { strength: 2.35, crumpleRate: 0.50, partToughness: 1.32 },
  truck: { strength: 2.70, crumpleRate: 0.40, partToughness: 1.42 },
};

export function getVehicleMaterialProfile(
  kindOrType?: VehicleKind | TrafficEntity['type'] | string | null
): VehicleMaterialProfile {
  if (!kindOrType) return DEFAULT_MATERIAL_PROFILE;
  return VEHICLE_MATERIALS[kindOrType] ?? DEFAULT_MATERIAL_PROFILE;
}

export function getVehicleStrength(kindOrType: VehicleKind | TrafficEntity['type'] | string): number {
  return getVehicleMaterialProfile(kindOrType).strength;
}

export function computeImpactDamage(input: ImpactAssessmentInput): ImpactAssessment {
  const {
    relVx,
    relVz,
    nx,
    nz,
    hitterMass,
    targetMass,
    targetStrength,
    hitterIsHeavy = false,
    targetIsHeavy = false,
    targetExistingDamage = 0,
  } = input;

  const totalSpeed = Math.hypot(relVx, relVz);
  const normalSpeed = Math.abs(relVx * nx + relVz * nz);
  const tangentialSpeed = Math.max(0, totalSpeed - normalSpeed);

  // Perpendicular closing velocity dominates structural damage; side-swipe scraping hurts far less
  const effectiveSpeed = normalSpeed + tangentialSpeed * 0.12;

  // Inelastic momentum transfer share onto target (2 * m_hitter / (m_hitter + m_target))
  const mH = Math.max(0.2, hitterMass);
  const mT = Math.max(0.2, targetMass);
  const rawTransfer = (2 * mH) / (mH + mT);
  const massTransfer = Math.min(1.65, Math.max(0.14, rawTransfer));

  // Real-world kinetic energy floor: even a heavy bus slamming a car/CNG/bike at 30-65+ km/h
  // sustains genuine grille, bumper, headlight, cowl, and windshield impact damage
  const speedExcess = Math.max(0, normalSpeed - 7.5);
  const kineticFloor =
    targetIsHeavy && normalSpeed >= 7.5
      ? Math.min(
          1.22,
          (hitterMass >= 1.5 ? 0.92 : hitterMass >= 0.7 ? 0.68 : 0.46) *
            (0.86 + Math.min(0.65, speedExcess / 12.5))
        )
      : 0;
  const effectiveTransfer = Math.max(massTransfer, kineticFloor);

  // Kinetic-energy weighted severity: slow-speed bumps (<18 km/h) stay mild (scuffs/light dents),
  // while high-speed crashes scale quadratically into heavy structural deformation & part failure
  const strength = Math.max(0.65, targetStrength);
  const speedNorm = effectiveSpeed / 16.5;
  const energyFactor = speedNorm * (0.28 + 0.72 * Math.min(1.45, speedNorm));
  const rawSeverity = energyFactor * (effectiveTransfer / strength);
  const severity = Math.max(0, Math.min(1.0, rawSeverity));

  // Tangential rubs / sideswipes still peel paint even when normal impact speed is gentle
  const scrapeSeverity =
    tangentialSpeed >= 2.0
      ? Math.min(1.0, Math.max(severity, (tangentialSpeed / 14.0) * 0.48))
      : severity;

  // Light taps & slow bumping (~8-18 km/h) only scuff paint or lightly dent without wrecking parts
  const shouldScuff = (severity >= 0.035 && effectiveSpeed >= 2.2) || tangentialSpeed >= 2.0;
  const shouldDent = severity >= 0.10;
  const shouldBreakParts = severity >= 0.28;
  const shouldShatterGlass = severity >= 0.40 || (normalSpeed > 11.2 && severity >= 0.30);

  // Heavy buses/trucks & light vehicles resist being wrecked by slow-speed bumping
  let shouldWreckAI = false;
  if (targetIsHeavy) {
    shouldWreckAI =
      severity >= 0.40 ||
      (hitterIsHeavy && normalSpeed > 8.5) ||
      (targetExistingDamage + severity * 0.45 >= 0.72 && severity >= 0.22);
  } else {
    shouldWreckAI =
      severity >= 0.28 ||
      (normalSpeed > 7.8 && mH >= mT * 0.65) ||
      (targetExistingDamage + severity * 0.45 >= 0.58 && severity >= 0.18);
  }

  const impulseScale = Math.min(1.0, Math.max(0.08, (effectiveSpeed / 13.5) * (massTransfer * 0.72)));

  return {
    normalSpeed,
    tangentialSpeed,
    effectiveSpeed,
    totalSpeed,
    massTransfer,
    severity,
    scrapeSeverity,
    shouldScuff,
    shouldDent,
    shouldBreakParts,
    shouldShatterGlass,
    shouldWreckAI,
    impulseScale,
  };
}

// ---------------------------------------------------------------------------
// PART TAGGING & DAMAGE RESET
// ---------------------------------------------------------------------------
export function tagDamagePart(
  obj: THREE.Object3D,
  damagePart: string,
  extra?: Record<string, unknown>
): void {
  obj.userData.damagePart = damagePart;
  obj.userData.origPosVec = obj.position.clone();
  obj.userData.origRotEuler = obj.rotation.clone();
  obj.userData.origScaleVec = obj.scale.clone();
  obj.userData.origVisible = obj.visible;
  if (extra) {
    Object.assign(obj.userData, extra);
  }
}

export function resetVehicleDamage(mesh: THREE.Group | null, headlightBeam?: THREE.Mesh | null): void {
  if (!mesh) return;
  const toRemove: THREE.Object3D[] = [];
  mesh.traverse((child) => {
    if (child.userData && (child.userData.isDamageDecal || child.userData.isCrackOverlay)) {
      toRemove.push(child);
      return;
    }
    if (child instanceof THREE.Mesh && child.geometry && child.geometry.userData?.origPos) {
      const pos = child.geometry.attributes.position;
      (pos.array as Float32Array).set(child.geometry.userData.origPos);
      pos.needsUpdate = true;
      child.geometry.computeVertexNormals();
    }
    if (child.userData?.origPosVec) {
      child.position.copy(child.userData.origPosVec as THREE.Vector3);
    }
    if (child.userData?.origRotEuler) {
      child.rotation.copy(child.userData.origRotEuler as THREE.Euler);
    } else if (child.userData?.origRot) {
      child.rotation.copy(child.userData.origRot);
    }
    if (child.userData?.origScaleVec) {
      child.scale.copy(child.userData.origScaleVec as THREE.Vector3);
    }
    if (typeof child.userData?.origVisible === 'boolean') {
      child.visible = child.userData.origVisible as boolean;
    }
    if (child.userData?.isWheel) {
      child.userData.damage = null;
      child.rotation.z = 0;
      child.rotation.y = 0;
    }
    if (child.userData?.isHeadlight && child instanceof THREE.Mesh) {
      child.userData.broken = false;
      const mat = child.material as THREE.MeshBasicMaterial;
      const restoreHex =
        typeof child.userData.origLightHex === 'number'
          ? (child.userData.origLightHex as number)
          : mat?.map
            ? 0xffffff
            : 0xfef08a;
      if (mat?.color) mat.color.setHex(restoreHex);
    }
    if (child.userData?.isTaillight && child instanceof THREE.Mesh) {
      child.userData.broken = false;
      const mat = child.material as THREE.MeshBasicMaterial;
      const restoreHex =
        typeof child.userData.origLightHex === 'number'
          ? (child.userData.origLightHex as number)
          : mat?.map
            ? 0xffffff
            : 0xef4444;
      if (mat?.color) mat.color.setHex(restoreHex);
    }
    if (child.userData?.origGlassMat && child instanceof THREE.Mesh) {
      if (child.material && child.material !== child.userData.origGlassMat) {
        if (Array.isArray(child.material)) child.material.forEach((m) => m.dispose());
        else child.material.dispose();
      }
      child.material = child.userData.origGlassMat as THREE.Material;
      child.userData.origGlassMat = null;
    }
    if (child.userData) {
      child.userData.brokenState = 0;
      child.userData.crackCount = 0;
      child.userData.hangCorner = 0;
      child.userData.glassVariant = undefined;
    }
  });

  toRemove.forEach((obj) => {
    if (obj instanceof THREE.Mesh) {
      if (!obj.userData?.sharedGeo) obj.geometry?.dispose();
      if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
      else obj.material?.dispose();
    }
    obj.parent?.remove(obj);
  });
  mesh.userData.dmgState = null;
  mesh.userData.danglingParts = null;
  mesh.userData.brokenLights = null;
  mesh.userData.headlightHealth = 1;
  mesh.userData.lastHitMs = 0;
  mesh.userData.lastScrapeMs = 0;
  mesh.userData._cockpitDmgParts = null;

  if (headlightBeam) {
    headlightBeam.visible = false;
  }
}

// ---------------------------------------------------------------------------
// REAL-TIME VISUAL ANIMATION FOR DANGLING PARTS & BROKEN HEADLIGHTS
// ---------------------------------------------------------------------------
function addDanglingPart(
  root: THREE.Group,
  obj: THREE.Object3D,
  axis: 'x' | 'y' | 'z',
  amp: number,
  freq: number
): void {
  if (!Array.isArray(root.userData.danglingParts)) {
    root.userData.danglingParts = [] as DanglingPartEntry[];
  }
  const list = root.userData.danglingParts as DanglingPartEntry[];
  const existing = list.find((item) => item.obj === obj);
  if (existing) {
    existing.baseRotX = obj.rotation.x;
    existing.baseRotY = obj.rotation.y;
    existing.baseRotZ = obj.rotation.z;
    existing.amp = Math.max(existing.amp, amp);
    return;
  }
  list.push({
    obj,
    baseRotX: obj.rotation.x,
    baseRotY: obj.rotation.y,
    baseRotZ: obj.rotation.z,
    axis,
    amp,
    freq,
    phase: Math.random() * Math.PI * 2,
  });
}

function registerBrokenHeadlight(root: THREE.Group, lightMesh: THREE.Mesh, flicker: boolean): void {
  if (!Array.isArray(root.userData.brokenLights)) {
    root.userData.brokenLights = [] as BrokenLightEntry[];
  }
  const list = root.userData.brokenLights as BrokenLightEntry[];
  const mat = lightMesh.material as THREE.MeshBasicMaterial;
  const existing = list.find((item) => item.mesh === lightMesh);
  if (existing) {
    existing.flicker = flicker;
    return;
  }
  const baseColorHex =
    typeof lightMesh.userData.origLightHex === 'number'
      ? (lightMesh.userData.origLightHex as number)
      : mat?.map
        ? 0xffffff
        : 0xfef08a;
  list.push({
    mesh: lightMesh,
    flicker,
    phase: Math.random() * Math.PI * 2,
    baseColorHex,
  });
}

export function animateVehicleDamagedParts(mesh: THREE.Group, speed: number, timeSec: number): void {
  const list = mesh.userData?.danglingParts as DanglingPartEntry[] | undefined;
  if (list && list.length > 0) {
    const speedFactor = Math.min(1.45, 0.22 + Math.abs(speed) / 17);
    for (let i = 0; i < list.length; i++) {
      const d = list[i];
      if (!d.obj.visible) continue;
      const osc = Math.sin(timeSec * d.freq + d.phase) * d.amp * speedFactor;
      if (d.axis === 'x') d.obj.rotation.x = d.baseRotX + osc;
      else if (d.axis === 'y') d.obj.rotation.y = d.baseRotY + osc;
      else d.obj.rotation.z = d.baseRotZ + osc;
    }
  }

  // Flicker partially damaged/cracked headlights while shattered headlights stay dead
  const brokenLights = mesh.userData?.brokenLights as BrokenLightEntry[] | undefined;
  if (brokenLights && brokenLights.length > 0) {
    for (let i = 0; i < brokenLights.length; i++) {
      const bl = brokenLights[i];
      if (!bl.mesh.visible) continue;
      const mat = bl.mesh.material as THREE.MeshBasicMaterial;
      if (!mat?.color) continue;
      if (!bl.flicker) {
        mat.color.setHex(0x111827);
      } else {
        const pulse = Math.sin(timeSec * 29 + bl.phase) * Math.sin(timeSec * 11 + bl.phase * 0.7);
        mat.color.setHex(pulse > 0.35 ? 0x78716c : 0x1e293b);
      }
    }
  }
}

export function applyWheelDamageRotation(
  w: THREE.Group,
  idx: number,
  frontCount: number,
  spinDelta: number,
  steerRad: number
): void {
  w.rotation.order = 'YXZ';
  w.rotation.x -= spinDelta;
  const dmg = w.userData?.damage as WheelDamageInfo | null | undefined;
  const baseSteer = idx < frontCount && !w.userData?.motoInSteerAssembly ? steerRad : 0;
  if (dmg) {
    const wob = Math.sin(w.rotation.x * 2.0 + dmg.phaseOffset) * dmg.wobbleAmp;
    w.rotation.z = dmg.bentCam + wob;
    w.rotation.y = baseSteer + dmg.bentToe + wob * 0.55;
  } else {
    w.rotation.z = 0;
    w.rotation.y = baseSteer;
  }
}

// ---------------------------------------------------------------------------
// GLASS & HEADLIGHT CRACK / PROGRESSIVE SHATTER HELPERS
// ---------------------------------------------------------------------------
function clearGlassOverlays(glassObj: THREE.Object3D): void {
  for (let i = glassObj.children.length - 1; i >= 0; i--) {
    const ch = glassObj.children[i];
    if (ch.userData?.isCrackOverlay) {
      if (ch instanceof THREE.Mesh) {
        if (!ch.userData?.sharedGeo) ch.geometry?.dispose();
        if (Array.isArray(ch.material)) ch.material.forEach((m) => m.dispose());
        else ch.material?.dispose();
      }
      glassObj.remove(ch);
    }
  }
}

function attachGlassOverlayMesh(
  glassObj: THREE.Object3D,
  tex: THREE.CanvasTexture,
  opacity: number,
  polyFactor: number
): void {
  const w = (glassObj.userData.glassW as number) || 1.2;
  const h = (glassObj.userData.glassH as number) || 0.6;
  const d = (glassObj.userData.glassD as number) || 0;
  const isPlane = Boolean(glassObj.userData.isPlaneGlass);
  const glassSide = (glassObj.userData.glassSide as number) || 0;

  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    opacity,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: polyFactor,
    side: THREE.DoubleSide,
  });

  const useSameGeo =
    Boolean(glassObj.userData.useParentGeoForOverlay) && glassObj instanceof THREE.Mesh;
  const overlay = new THREE.Mesh(
    useSameGeo ? glassObj.geometry : sharedOverlayPlaneGeo,
    mat
  );
  overlay.userData.isCrackOverlay = true;
  overlay.userData.sharedGeo = true;

  if (useSameGeo) {
    overlay.scale.set(0.98, 0.96, 1);
    overlay.position.set(0, 0, 0.012);
  } else if (isPlane) {
    overlay.scale.set(w * 0.98, h * 0.96, 1);
    overlay.position.set(0, 0, 0.015);
  } else if (glassSide !== 0 && d > 0) {
    overlay.scale.set(w * 0.94, h * 0.92, 1);
    overlay.rotation.y = glassSide > 0 ? Math.PI / 2 : -Math.PI / 2;
    overlay.position.set(glassSide * (d * 0.5 + 0.014), 0, 0);
  } else if (d > 0) {
    overlay.scale.set(w * 0.94, h * 0.92, 1);
    overlay.position.set(0, 0, -(d * 0.5 + 0.015));
    overlay.rotation.y = Math.PI;
  } else {
    overlay.scale.set(w * 0.94, h * 0.92, 1);
    overlay.position.set(0, 0, 0.016);
  }
  glassObj.add(overlay);
}

function applyGlassVisualState(part: THREE.Object3D, newState: number, variant: number): void {
  clearGlassOverlays(part);
  part.userData.glassVariant = variant;
  part.userData.brokenState = newState;
  part.userData.crackCount = newState;

  if (newState <= 0) {
    part.visible = true;
    if (part instanceof THREE.Mesh && part.userData.origGlassMat) {
      if (part.material && part.material !== part.userData.origGlassMat) {
        if (Array.isArray(part.material)) part.material.forEach((m) => m.dispose());
        else part.material.dispose();
      }
      part.material = part.userData.origGlassMat as THREE.Material;
      part.userData.origGlassMat = null;
    }
    return;
  }

  if (newState >= 4) {
    part.visible = false;
    return;
  }

  part.visible = true;

  if (newState === 1) {
    if (part instanceof THREE.Mesh && part.userData.origGlassMat) {
      if (part.material && part.material !== part.userData.origGlassMat) {
        if (Array.isArray(part.material)) part.material.forEach((m) => m.dispose());
        else part.material.dispose();
      }
      part.material = part.userData.origGlassMat as THREE.Material;
      part.userData.origGlassMat = null;
    }
    attachGlassOverlayMesh(part, getCrackedGlassTexture(variant), 0.86, -2);
    return;
  }

  // newState === 2 (partial hole + clinging jagged chunks) or 3 (heavy blowout + clinging perimeter teeth)
  const stage: 'partial' | 'heavy' = newState === 2 ? 'partial' : 'heavy';
  if (part instanceof THREE.Mesh) {
    if (!part.userData.origGlassMat) {
      part.userData.origGlassMat = part.material;
    }
    const baseMat = part.userData.origGlassMat as THREE.Material;
    const cloned =
      part.material !== baseMat
        ? (part.material as THREE.MeshBasicMaterial | THREE.MeshLambertMaterial)
        : (baseMat.clone() as THREE.MeshBasicMaterial | THREE.MeshLambertMaterial);
    const hadAlphaMap = Boolean(cloned.alphaMap);
    cloned.transparent = true;
    cloned.alphaMap = getGlassHoleAlphaMap(variant, stage);
    if (!hadAlphaMap) {
      cloned.needsUpdate = true;
    }
    part.material = cloned;
  }
  attachGlassOverlayMesh(part, getShatteredGlassTexture(variant, stage), 0.95, -3);
}

function attachHeadlightCrackOverlay(lightMesh: THREE.Mesh, shattered: boolean): void {
  if (lightMesh.userData.crackCount > 0) return;
  lightMesh.userData.crackCount = 1;

  lightMesh.geometry.computeBoundingBox();
  const bb = lightMesh.geometry.boundingBox;
  if (bb) {
    bb.getSize(_lightSizeVec);
  } else {
    _lightSizeVec.set(0.28, 0.2, 0.08);
  }
  const w = Math.max(0.16, _lightSizeVec.x * 1.02);
  const h = Math.max(0.12, _lightSizeVec.y * 1.02);
  const d = _lightSizeVec.z;

  const crackMat = new THREE.MeshBasicMaterial({
    map: getCrackedGlassTexture(),
    color: shattered ? 0x1e293b : 0x94a3b8,
    transparent: true,
    opacity: shattered ? 0.95 : 0.85,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    side: THREE.DoubleSide,
  });

  const crack = new THREE.Mesh(new THREE.PlaneGeometry(w, h), crackMat);
  crack.position.set(0, 0, d > 0.02 ? -(d * 0.5 + 0.012) : 0.012);
  crack.userData.isCrackOverlay = true;
  lightMesh.add(crack);
}

function detachPartAsClone(
  root: THREE.Group,
  partObj: THREE.Object3D,
  kickX: number,
  kickY: number,
  kickZ: number,
  out: DetachedPartSpawn[]
): void {
  if (!partObj.visible) return;
  partObj.updateMatrixWorld(true);
  _tmpVec.setFromMatrixPosition(partObj.matrixWorld);
  root.worldToLocal(_tmpVec);

  const clone = partObj.clone(true);
  clone.position.set(0, 0, 0);
  clone.rotation.copy(partObj.rotation);
  partObj.visible = false;
  partObj.userData.brokenState = 2;

  out.push({
    mesh: clone,
    localX: _tmpVec.x,
    localY: _tmpVec.y,
    localZ: _tmpVec.z,
    kickX,
    kickY,
    kickZ,
  });
}

// ---------------------------------------------------------------------------
// LOCALIZED MESH & ARTICULATED PART DAMAGE RENDERER
// ---------------------------------------------------------------------------
export function applyLocalVehicleDent(
  mesh: THREE.Group,
  localX: number,
  localZ: number,
  severity: number,
  halfW: number,
  halfL: number,
  isPlayerVehicle = false,
  playerGroupRef?: THREE.Group | null,
  headlightBeam?: THREE.Mesh | null,
  inwardLocalX?: number,
  inwardLocalZ?: number,
  scrapeSeverity?: number
): ImpactDamageResult {
  const result: ImpactDamageResult = {
    detachedParts: [],
    glassBreakPoints: [],
    events: [],
  };
  const sev = Math.max(0, Math.min(1.0, severity));
  const scrapeAmt = Math.max(sev, Math.max(0, Math.min(1.0, scrapeSeverity ?? 0)));
  if (!mesh || scrapeAmt < 0.035) return result;

  const isMoto = mesh.userData?.vehicleMaterialKey === 'moto' || halfW < 0.38;
  const clampedX = Math.max(-halfW * 0.98, Math.min(halfW * 0.98, localX));
  const clampedZ = Math.max(-halfL * 0.98, Math.min(halfL * 0.98, localZ));
  const impactY = isMoto ? 0.86 + Math.random() * 0.14 : Math.min(1.85, 0.72 + Math.random() * 0.36);
  _impactPoint.set(clampedX, impactY, clampedZ);

  if (
    typeof inwardLocalX === 'number' &&
    typeof inwardLocalZ === 'number' &&
    Math.hypot(inwardLocalX, inwardLocalZ) > 0.05
  ) {
    _inwardDir.set(inwardLocalX, -0.08, inwardLocalZ).normalize();
  } else {
    _inwardDir.set(-clampedX, -0.1, -clampedZ);
    if (_inwardDir.lengthSq() < 0.01) _inwardDir.set(0, -0.1, 1);
    _inwardDir.normalize();
  }

  mesh.updateMatrixWorld(true);
  _worldImpact.copy(_impactPoint).applyMatrix4(mesh.matrixWorld);
  _worldMat3.setFromMatrix4(mesh.matrixWorld);
  _worldInward.copy(_inwardDir).applyMatrix3(_worldMat3).normalize();

  const matProfile = getVehicleMaterialProfile(mesh.userData?.vehicleMaterialKey as string | undefined);

  // 1. Localized vertex denting — compact & restrained on motorcycles so fuel tanks crease naturally instead of exploding
  const shouldDeformVertices = sev >= 0.10;
  const rawRadius = Math.max(0.36, Math.min(1.85, Math.max(halfW, halfL) * (0.16 + sev * 0.4)));
  const impactRadius =
    (isMoto ? Math.min(0.34, Math.max(0.16, rawRadius * 0.45)) : rawRadius) *
    (0.85 + 0.15 * matProfile.crumpleRate);
  const dentExcess = Math.max(0, sev - 0.09);
  const dentDepth = shouldDeformVertices
    ? (isMoto ? 0.08 : isPlayerVehicle ? 0.36 : 0.34) *
      dentExcess *
      (0.65 + dentExcess * 0.75) *
      matProfile.crumpleRate
    : 0;
  const maxDisp = isMoto
    ? 0.055
    : Math.min(
        0.62,
        Math.min(halfW, halfL) * (0.28 + 0.22 * Math.min(1.6, matProfile.crumpleRate))
      );

  const rayTargets: THREE.Mesh[] = [];
  mesh.traverse((child) => {
    if (!(child instanceof THREE.Mesh) || !child.visible) return;
    if (
      child.userData?.isDamageDecal ||
      child.userData?.isCrackOverlay ||
      child.userData?.isLightBeam ||
      child.userData?.isInterior
    ) {
      return;
    }
    const dpChild = child.userData?.damagePart as string | undefined;
    let skipTarget = Boolean(dpChild && dpChild.startsWith('glass_'));
    let p: THREE.Object3D | null = child;
    while (!skipTarget && p && p !== mesh) {
      if (p.userData?.isWheel || p.userData?.isRider || p.userData?.isInterior) {
        skipTarget = true;
        break;
      }
      p = p.parent;
    }
    if (!skipTarget) rayTargets.push(child);

    if (!shouldDeformVertices || !child.userData?.deformable || dentDepth <= 0.002) return;
    const geo = child.geometry;
    if (!geo || !geo.attributes?.position) return;

    _childImpact.copy(_worldImpact);
    child.worldToLocal(_childImpact);

    // Fast bounding-sphere cull so distant panels never clone geometries or recompute normals
    if (!geo.boundingSphere) geo.computeBoundingSphere();
    if (geo.boundingSphere) {
      const sphDist = _childImpact.distanceTo(geo.boundingSphere.center);
      if (sphDist > geo.boundingSphere.radius + impactRadius) return;
    }

    if (!child.userData.geoCloned) {
      child.geometry = geo.clone();
      child.userData.geoCloned = true;
    }
    const pos = child.geometry.attributes.position;
    if (!child.geometry.userData.origPos) {
      child.geometry.userData.origPos = new Float32Array(pos.array as Float32Array);
    }

    child.getWorldQuaternion(_childWorldQuat);
    _invParentQuat.copy(_childWorldQuat).invert();
    _childInward.copy(_worldInward).applyQuaternion(_invParentQuat).normalize();

    let modified = false;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const vz = pos.getZ(i);
      const dist = Math.hypot(vx - _childImpact.x, vy - _childImpact.y, vz - _childImpact.z);

      if (dist < impactRadius) {
        const t = 1 - dist / impactRadius;
        const falloff = t * t;
        const creaseNoise = 0.78 + 0.44 * Math.sin(i * 11.73 + vx * 6.4 + vz * 5.2);
        const push = dentDepth * falloff * creaseNoise;

        let nx = vx + _childInward.x * push;
        let ny = vy + _childInward.y * push * 0.42;
        let nz = vz + _childInward.z * push;

        const orig: Float32Array = child.geometry.userData.origPos;
        const ox = orig[i * 3];
        const oy = orig[i * 3 + 1];
        const oz = orig[i * 3 + 2];
        const disp = Math.hypot(nx - ox, ny - oy, nz - oz);
        if (disp > maxDisp) {
          const s = maxDisp / disp;
          nx = ox + (nx - ox) * s;
          ny = oy + (ny - oy) * s;
          nz = oz + (nz - oz) * s;
        }
        pos.setXYZ(i, nx, ny, nz);
        modified = true;
      }
    }

    if (modified) {
      pos.needsUpdate = true;
      child.geometry.computeVertexNormals();
    }
  });

  // 2. Raycasted longitudinal paint-peeling scrape decals — reveals primer & brushed bare steel on rubs!
  let decalCount = 0;
  mesh.children.forEach((c) => {
    if (c.userData?.isDamageDecal) decalCount++;
  });

  const maxDecals = isMoto ? 5 : isPlayerVehicle ? 24 : 12;
  if (decalCount < maxDecals && rayTargets.length > 0 && scrapeAmt >= 0.045) {
    _rayDirWorld.copy(_worldInward).normalize();
    mesh.getWorldQuaternion(_childWorldQuat);
    _meshInvQuat.copy(_childWorldQuat).invert();

    const isMostlySide = Math.abs(_inwardDir.x) > Math.abs(_inwardDir.z);
    const scrapeOffsets =
      !isMoto && scrapeAmt >= 0.24
        ? [0, (Math.random() < 0.5 ? 1 : -1) * (0.48 + Math.random() * 0.48)]
        : [0];
    const tryHeights = isMoto ? [0.88, 0.94, 0.64] : [impactY, 1.38, 0.72];

    for (let oIdx = 0; oIdx < scrapeOffsets.length; oIdx++) {
      const off = scrapeOffsets[oIdx];
      const rx = isMostlySide ? clampedX : Math.max(-halfW * 0.92, Math.min(halfW * 0.92, clampedX + off));
      const rz = isMostlySide ? Math.max(-halfL * 0.92, Math.min(halfL * 0.92, clampedZ + off)) : clampedZ;

      for (let hIdx = 0; hIdx < tryHeights.length; hIdx++) {
        const ry = tryHeights[hIdx];
        _rayOriginLocal.set(rx, ry, rz).addScaledVector(_inwardDir, isMoto ? -1.1 : -2.6);
        _rayOriginWorld.copy(_rayOriginLocal).applyMatrix4(mesh.matrixWorld);
        _raycaster.set(_rayOriginWorld, _rayDirWorld);
        _raycaster.far = isMoto ? 2.2 : 4.2;

        const hits = _raycaster.intersectObjects(rayTargets, false);
        const hit = hits[0];
        const hitFace = hit?.face;
        if (hit && hitFace) {
          const hitPtLocal = mesh.worldToLocal(hit.point.clone());
          _worldMat3.getNormalMatrix(hit.object.matrixWorld);
          _hitNormalWorld.copy(hitFace.normal).applyMatrix3(_worldMat3).normalize();
          _hitNormalLocal.copy(_hitNormalWorld).applyQuaternion(_meshInvQuat).normalize();

          const scrapeMat = new THREE.MeshBasicMaterial({
            map: getPaintScrapeTexture(Math.floor(Math.random() * 6)),
            transparent: true,
            opacity: Math.min(0.97, 0.52 + scrapeAmt * 0.48),
            depthWrite: false,
            polygonOffset: true,
            polygonOffsetFactor: -3,
          });
          const isSidePanelHit = Math.abs(_hitNormalLocal.x) > 0.65;
          const decalLen = isMoto
            ? Math.min(0.42, 0.18 + scrapeAmt * 0.24)
            : isSidePanelHit
              ? Math.min(1.95, 0.6 + scrapeAmt * 1.2)
              : Math.min(1.22, 0.44 + scrapeAmt * 0.74);
          const decalH = isMoto
            ? Math.min(0.15, 0.07 + scrapeAmt * 0.08)
            : isSidePanelHit
              ? Math.min(0.46, 0.18 + scrapeAmt * 0.24)
              : Math.min(0.48, 0.22 + scrapeAmt * 0.24);
          const decal = new THREE.Mesh(sharedOverlayPlaneGeo, scrapeMat);
          decal.scale.set(decalLen, decalH, 1);
          decal.userData.isDamageDecal = true;
          decal.userData.sharedGeo = true;
          decal.renderOrder = 2;
          decal.position.copy(hitPtLocal).addScaledVector(_hitNormalLocal, isMoto ? 0.012 : 0.024);
          decal.quaternion.setFromUnitVectors(_zAxis, _hitNormalLocal);
          decal.rotateZ((Math.random() - 0.5) * (isSidePanelHit ? 0.14 : 0.35));
          mesh.add(decal);
          break;
        }
      }
    }
  }

  // 3. Determine exact local impact zones & track cumulative zone damage
  if (!mesh.userData.dmgState) {
    mesh.userData.dmgState = {
      front: 0,
      rear: 0,
      left: 0,
      right: 0,
      bumperFrontHang: 0,
      bumperRearHang: 0,
      bumperDragSeverity: 0,
      hitCount: 0,
      lastHitMs: 0,
    } as VehicleDamageZones;
  }
  const zones = mesh.userData.dmgState as VehicleDamageZones;
  const nowMs = performance.now();
  if (sev >= 0.20 && (zones.hitCount === 0 || nowMs - zones.lastHitMs > 420)) {
    zones.hitCount += 1;
    zones.lastHitMs = nowMs;
  }
  const normX = clampedX / Math.max(0.25, halfW);
  const normZ = clampedZ / Math.max(0.25, halfL);

  const isFrontHit = normZ < -0.34;
  const isRearHit = normZ > 0.34;
  const isLeftHit = normX < -0.34;
  const isRightHit = normX > 0.34;

  // Low-speed taps cannot endlessly accumulate zone damage into catastrophic detachment/blowouts
  if (sev >= 0.12) {
    const zoneCap = sev < 0.26 ? 0.45 : sev < 0.46 ? 0.92 : 1.5;
    if (isFrontHit && zones.front < zoneCap) zones.front = Math.min(zoneCap, zones.front + sev);
    if (isRearHit && zones.rear < zoneCap) zones.rear = Math.min(zoneCap, zones.rear + sev);
    if (isLeftHit && zones.left < zoneCap) zones.left = Math.min(zoneCap, zones.left + sev);
    if (isRightHit && zones.right < zoneCap) zones.right = Math.min(zoneCap, zones.right + sev);
  }

  // Slow bumps & scrapes stop here without breaking lights/bumpers/glass/hatches/canopies/wheels
  if (sev < 0.22) {
    return result;
  }

  // 4. Side-specific Headlight & Taillight breakage (crack + flicker -> blacked out + droop)
  let anyHeadlightBroken = false;
  let workingLights = 0;
  let headLightCount = 0;

  mesh.traverse((child) => {
    if (!(child instanceof THREE.Mesh)) return;
    if (child.userData?.isHeadlight) {
      headLightCount++;
      if (typeof child.userData.origLightHex !== 'number') {
        const mat = child.material as THREE.MeshBasicMaterial;
        child.userData.origLightHex = mat?.color ? mat.color.getHex() : 0xfef08a;
      }
      if (!child.userData.origPosVec) {
        child.userData.origPosVec = child.position.clone();
      }
      if (!child.userData.origRotEuler) {
        child.userData.origRotEuler = child.rotation.clone();
      }

      const lSide = (child.userData.lightSide as number) ?? 0;
      const matchesSide =
        lSide === 0 ||
        (lSide < 0 && clampedX < halfW * 0.42) ||
        (lSide > 0 && clampedX > -halfW * 0.42);

      if (isFrontHit && sev >= 0.25 && matchesSide) {
        const prevBroken = Boolean(child.userData.broken);
        const shouldShatter = sev >= 0.52 || (zones.front > 0.88 && sev >= 0.32) || (prevBroken && sev >= 0.30);
        child.userData.broken = true;
        child.userData.brokenState = shouldShatter ? 2 : 1;
        anyHeadlightBroken = true;

        const mat = child.material as THREE.MeshBasicMaterial;
        if (mat?.color) {
          mat.color.setHex(shouldShatter ? 0x111827 : 0x334155);
        }
        attachHeadlightCrackOverlay(child, shouldShatter);

        // Droop / tilt broken headlight housing visibly
        const origPos = child.userData.origPosVec as THREE.Vector3;
        const origRot = child.userData.origRotEuler as THREE.Euler;
        const tiltDir = lSide !== 0 ? lSide : clampedX >= 0 ? 1 : -1;
        child.position.y = origPos.y - (shouldShatter ? 0.032 : 0.018);
        child.rotation.z = origRot.z + tiltDir * (shouldShatter ? 0.22 : 0.12);
        child.rotation.x = origRot.x + (shouldShatter ? 0.16 : 0.08);
        if (shouldShatter) {
          addDanglingPart(mesh, child, 'z', 0.06, 15.0);
        }
        registerBrokenHeadlight(mesh, child, !shouldShatter);

        if (!prevBroken) {
          _tmpVec.setFromMatrixPosition(child.matrixWorld);
          mesh.worldToLocal(_tmpVec);
          result.glassBreakPoints.push(_tmpVec.clone());
        }
      }

      if (!child.userData.broken) {
        workingLights += 1;
      } else if ((child.userData.brokenState as number) === 1) {
        workingLights += 0.35; // cracked/flickering headlight gives weak beam
      }
    } else if (child.userData?.isTaillight) {
      if (typeof child.userData.origLightHex !== 'number') {
        const mat = child.material as THREE.MeshBasicMaterial;
        child.userData.origLightHex = mat?.color ? mat.color.getHex() : 0xef4444;
      }
      const lSide = (child.userData.lightSide as number) ?? 0;
      const matchesSide =
        lSide === 0 ||
        (lSide < 0 && clampedX < halfW * 0.42) ||
        (lSide > 0 && clampedX > -halfW * 0.42);
      if (isRearHit && sev >= 0.28 && matchesSide && !child.userData.broken) {
        child.userData.broken = true;
        const mat = child.material as THREE.MeshBasicMaterial;
        if (mat?.color) mat.color.setHex(0x1f2937);
        attachHeadlightCrackOverlay(child, true);
        _tmpVec.setFromMatrixPosition(child.matrixWorld);
        mesh.worldToLocal(_tmpVec);
        result.glassBreakPoints.push(_tmpVec.clone());
      }
    }
  });

  if (headLightCount > 0) {
    mesh.userData.headlightHealth = Math.max(0, Math.min(1, workingLights / headLightCount));
  }

  if (anyHeadlightBroken) {
    result.events.push('headlight_broken');
    if (mesh === playerGroupRef && headlightBeam && workingLights <= 0.05) {
      headlightBeam.visible = false;
    }
  }

  // 5. Vehicle-specific & Zone-specific Articulated Part Damage
  const kickDirX = -_inwardDir.x * (2.5 + sev * 5.5) + (Math.random() - 0.5) * 3.0;
  const kickDirY = 4.2 + sev * 5.2;
  const kickDirZ = -_inwardDir.z * (2.5 + sev * 5.5) + (Math.random() - 0.5) * 3.0;
  const partSev = Math.min(1.0, sev / matProfile.partToughness);

  mesh.traverse((part) => {
    const dp = part.userData?.damagePart as string | undefined;
    if (!dp || !part.visible) return;
    const stateVal = (part.userData.brokenState as number) || 0;

    // Progressive 5-stage real-glass behavior (0:intact -> 1:cracked -> 2:partial shards -> 3:heavy clinging slabs -> 4:blown out)
    // Includes per-window randomization AND heavy-impact shockwave breakage on unhit faces,
    // while preventing slow-speed bumps from shattering or blowing out windshields/windows!
    if (dp === 'glass_front') {
      const directHit = isFrontHit && sev >= 0.24;
      const shockHit = !isFrontHit && sev >= 0.50;
      if (directHit || shockHit) {
        const variant =
          typeof part.userData.glassVariant === 'number'
            ? (part.userData.glassVariant as number)
            : Math.floor(Math.random() * 16);
        const eff = directHit ? sev : sev * 0.72;
        let nextState = stateVal;

        if (stateVal === 0) {
          if (directHit && (eff >= 0.76 || (zones.front >= 1.15 && eff >= 0.48))) {
            nextState = Math.random() < 0.52 ? 4 : 3;
          } else if (eff >= 0.44) {
            const roll = Math.random();
            nextState = roll < 0.20 ? 4 : roll < 0.65 ? 2 : 3;
          } else if (directHit || Math.random() < 0.75) {
            nextState = eff >= 0.34 && Math.random() < 0.30 ? 2 : 1;
          }
        } else if (stateVal === 1) {
          if (eff >= 0.68) nextState = Math.random() < 0.50 ? 4 : 3;
          else if (eff >= 0.36) nextState = Math.random() < 0.45 ? 3 : 2;
          else if (eff >= 0.30) nextState = 2;
        } else if (stateVal === 2) {
          if (eff >= 0.52) nextState = Math.random() < 0.54 ? 4 : 3;
          else if (eff >= 0.36) nextState = 3;
        } else if (stateVal === 3) {
          if (eff >= 0.44) nextState = 4;
        }

        if (nextState > stateVal) {
          applyGlassVisualState(part, nextState, variant);
          if (nextState >= 2) {
            _tmpVec.setFromMatrixPosition(part.matrixWorld);
            mesh.worldToLocal(_tmpVec);
            result.glassBreakPoints.push(_tmpVec.clone());
            result.events.push('glass_shattered');
          } else {
            result.events.push('glass_cracked');
          }
        }
      }
    } else if (dp === 'glass_rear') {
      const directHit = isRearHit && sev >= 0.26;
      const shockHit = !isRearHit && sev >= 0.50;
      if (directHit || shockHit) {
        const shockPass = directHit || Math.random() <= Math.min(0.88, (sev - 0.42) * 1.55);
        if (shockPass) {
          const variant =
            typeof part.userData.glassVariant === 'number'
              ? (part.userData.glassVariant as number)
              : Math.floor(Math.random() * 16);
          const eff = directHit ? sev : sev * 0.68;
          let nextState = stateVal;

          if (stateVal === 0) {
            if (eff >= 0.72) nextState = Math.random() < 0.22 ? 4 : 3;
            else if (eff >= 0.40) nextState = Math.random() < 0.68 ? 2 : 3;
            else nextState = 1;
          } else if (stateVal === 1) {
            if (eff >= 0.50) nextState = 3;
            else if (eff >= 0.32) nextState = 2;
          } else if (stateVal === 2) {
            if (eff >= 0.40) nextState = eff >= 0.56 && Math.random() < 0.35 ? 4 : 3;
          } else if (stateVal === 3) {
            if (eff >= 0.48 && Math.random() < 0.42) nextState = 4;
          }

          if (nextState > stateVal) {
            applyGlassVisualState(part, nextState, variant);
            if (nextState >= 2) {
              _tmpVec.setFromMatrixPosition(part.matrixWorld);
              mesh.worldToLocal(_tmpVec);
              result.glassBreakPoints.push(_tmpVec.clone());
              result.events.push('glass_shattered');
            } else {
              result.events.push('glass_cracked');
            }
          }
        }
      }
    } else if (dp === 'glass_left' || dp === 'glass_right') {
      const isSideHit = (dp === 'glass_left' && isLeftHit) || (dp === 'glass_right' && isRightHit);
      const directHit = isSideHit && sev >= 0.24;
      const shockHit = !isSideHit && sev >= 0.50;
      if (directHit || shockHit) {
        const pz = typeof part.userData.paneZ === 'number' ? (part.userData.paneZ as number) : clampedZ;
        const zDist = Math.abs(pz - clampedZ);
        const prox = Math.max(0.22, 1 - zDist / Math.max(2.2, halfL * 0.92));
        const passChance = directHit
          ? prox > 0.62
            ? 0.92
            : Math.min(0.86, 0.30 + prox * 0.62 + sev * 0.34)
          : Math.min(0.90, (sev - 0.40) * 1.45) * (0.45 + 0.55 * prox);

        if (Math.random() <= passChance) {
          const variant =
            typeof part.userData.glassVariant === 'number'
              ? (part.userData.glassVariant as number)
              : Math.floor(Math.random() * 16);
          const paneJitter = 0.78 + Math.random() * 0.44;
          const eff = (directHit
            ? sev * (0.62 + 0.58 * prox)
            : sev * (0.52 + 0.38 * prox)) * paneJitter;
          let nextState = stateVal;

          if (stateVal === 0) {
            if (eff >= 0.62) nextState = Math.random() < 0.58 ? 3 : 2;
            else if (eff >= 0.35) nextState = Math.random() < 0.72 ? 2 : 1;
            else nextState = 1;
          } else if (stateVal === 1) {
            if (eff >= 0.50) nextState = 3;
            else if (eff >= 0.30) nextState = 2;
          } else if (stateVal === 2) {
            if (eff >= 0.36) nextState = 3;
          } else if (stateVal === 3) {
            if (eff >= 0.56 && Math.random() < 0.24) nextState = 4;
          }

          if (nextState > stateVal) {
            applyGlassVisualState(part, nextState, variant);
            if (nextState >= 2) {
              _tmpVec.setFromMatrixPosition(part.matrixWorld);
              mesh.worldToLocal(_tmpVec);
              result.glassBreakPoints.push(_tmpVec.clone());
              result.events.push('window_shattered');
            } else {
              result.events.push('window_cracked');
            }
          }
        }
      }
    }

    // Trunk / Tailgate / ডিক্কি / Cargo Gate (ডালা)
    else if (dp === 'trunk' && isRearHit && partSev >= 0.34) {
      if (partSev > 0.72 || (zones.rear > 1.05 && partSev >= 0.48)) {
        detachPartAsClone(mesh, part, kickDirX, kickDirY + 1.4, kickDirZ, result.detachedParts);
        result.events.push('trunk_off');
      } else if (stateVal < 1) {
        part.userData.brokenState = 1;
        if (part.userData.sideHinged) {
          part.rotation.y = -0.36 - partSev * 0.48;
          part.rotation.z = 0.06;
          addDanglingPart(mesh, part, 'y', 0.11, 9.5);
        } else {
          const openSign = (part.userData.openDir as number) || -1;
          part.rotation.x = openSign * (0.28 + partSev * 0.44);
          part.rotation.z = (Math.random() - 0.5) * 0.12;
          addDanglingPart(mesh, part, 'x', 0.09, 11.0);
        }
        result.events.push('trunk_open');
      }
    }

    // Front Hood / Bonnet (বনেট)
    else if (dp === 'hood' && isFrontHit && partSev >= 0.34) {
      if (partSev > 0.76 || (zones.front > 1.05 && partSev >= 0.50)) {
        detachPartAsClone(mesh, part, kickDirX, kickDirY + 1.2, kickDirZ, result.detachedParts);
        result.events.push('hood_off');
      } else if (stateVal < 1) {
        part.userData.brokenState = 1;
        part.rotation.x = 0.18 + partSev * 0.30;
        part.rotation.z = (Math.random() - 0.5) * 0.09;
        addDanglingPart(mesh, part, 'x', 0.08, 12.0);
        result.events.push('hood_open');
      }
    }

    // Front & Rear Bumpers (বাম্পার ভেঙে ঝুলে থাকা -> উড়ে যাওয়া)
    else if (
      (dp === 'bumper_front' && isFrontHit && partSev >= 0.27) ||
      (dp === 'bumper_rear' && isRearHit && partSev >= 0.30)
    ) {
      const zDmg = dp === 'bumper_front' ? zones.front : zones.rear;
      if (partSev > 0.66 || (zDmg > 0.96 && partSev >= 0.42)) {
        if (dp === 'bumper_front') zones.bumperFrontHang = 0;
        else zones.bumperRearHang = 0;
        detachPartAsClone(mesh, part, kickDirX, kickDirY, kickDirZ, result.detachedParts);
        result.events.push('bumper_off');
      } else {
        part.userData.brokenState = 1;
        const cornerSign = clampedX >= 0 ? 1 : -1;
        part.userData.hangCorner = cornerSign;
        const origP = part.userData.origPosVec as THREE.Vector3 | undefined;
        if (origP) {
          part.position.y = Math.max(0.06, origP.y - (0.07 + partSev * 0.14));
        }
        part.rotation.z = cornerSign * (0.14 + partSev * 0.24);
        part.rotation.x = (dp === 'bumper_front' ? 0.16 : -0.16) * partSev;
        part.rotation.y = cornerSign * (0.07 + partSev * 0.11);
        if (dp === 'bumper_front') {
          zones.bumperFrontHang = cornerSign;
          zones.bumperDragSeverity = Math.max(zones.bumperDragSeverity, partSev);
        } else {
          zones.bumperRearHang = cornerSign;
          zones.bumperDragSeverity = Math.max(zones.bumperDragSeverity, partSev * 0.7);
        }
        addDanglingPart(mesh, part, 'z', 0.085, 13.5);
        result.events.push('bumper_hang');
      }
    }

    // Front Grille (গ্রিল বেঁকে ঝুলে থাকা -> ভেঙে উড়ে যাওয়া)
    else if (dp === 'grille' && isFrontHit && partSev >= 0.28) {
      if (partSev >= 0.62 || (zones.front > 0.96 && partSev >= 0.44)) {
        detachPartAsClone(mesh, part, kickDirX, kickDirY + 0.6, kickDirZ, result.detachedParts);
      } else if (stateVal < 1) {
        part.userData.brokenState = 1;
        const cornerSign = clampedX >= 0 ? 1 : -1;
        part.rotation.z = cornerSign * (0.11 + partSev * 0.20);
        part.rotation.x = -0.15 - partSev * 0.18;
        addDanglingPart(mesh, part, 'x', 0.065, 12.0);
      }
    }

    // Side Doors (দরজা ভেঙে ঝুলে থাকা -> উড়ে যাওয়া)
    else if (dp.startsWith('door_') && partSev >= 0.34) {
      const dSide = (part.userData.doorSide as number) || 1;
      const matchesSide = (dSide < 0 && isLeftHit) || (dSide > 0 && isRightHit);
      const isFrontDoor = dp.endsWith('FL') || dp.endsWith('FR');
      const matchesLong = isFrontDoor ? clampedZ < halfL * 0.25 : clampedZ > -halfL * 0.25;
      if (matchesSide && matchesLong) {
        const zDmg = dSide < 0 ? zones.left : zones.right;
        if (partSev > 0.76 || (zDmg > 1.05 && partSev >= 0.50)) {
          detachPartAsClone(mesh, part, kickDirX, kickDirY, kickDirZ, result.detachedParts);
          result.events.push('door_off');
        } else {
          part.userData.brokenState = 1;
          part.rotation.y = dSide * (0.24 + partSev * 0.42);
          part.rotation.z = dSide * 0.07;
          addDanglingPart(mesh, part, 'y', 0.09, 10.5);
          result.events.push('door_hang');
        }
      }
    }

    // Side Mirrors (twist/droop on moderate side or front-corner hits -> detach on severe hits)
    else if (
      ((dp === 'mirror_left' && (isLeftHit || (isFrontHit && clampedX < -halfW * 0.35))) ||
        (dp === 'mirror_right' && (isRightHit || (isFrontHit && clampedX > halfW * 0.35)))) &&
      sev >= 0.26
    ) {
      if (sev >= 0.52 || (stateVal >= 1 && sev >= 0.32)) {
        detachPartAsClone(mesh, part, kickDirX * 1.1, kickDirY, kickDirZ, result.detachedParts);
        result.events.push('mirror_off');
      } else {
        part.userData.brokenState = 1;
        const mSide = dp === 'mirror_left' ? -1 : 1;
        part.rotation.z = mSide * 0.34;
        part.rotation.y = -mSide * 0.38;
        addDanglingPart(mesh, part, 'z', 0.08, 14.0);
      }
    }

    // Rickshaw-Specific Parts: হাতল (Handlebar) & হুদ (Canopy Hood) & Backrest
    else if (dp === 'rickshaw_handle' && isFrontHit && sev >= 0.34 && zones.hitCount >= 2) {
      part.userData.brokenState = 1;
      const twistSide = clampedX >= 0 ? 1 : -1;
      part.rotation.z = twistSide * Math.min(0.32, 0.1 + zones.front * 0.16);
      part.rotation.y = -twistSide * Math.min(0.34, 0.11 + zones.front * 0.18);
      part.rotation.x = -Math.min(0.22, sev * 0.18);
      result.events.push('handle_bent');
    } else if (dp === 'rickshaw_hood' && (isRearHit || isLeftHit || isRightHit || sev >= 0.54) && sev >= 0.42) {
      if (sev >= 0.80 || (zones.rear > 1.1 && sev >= 0.56)) {
        detachPartAsClone(mesh, part, kickDirX, kickDirY + 1.5, kickDirZ, result.detachedParts);
        result.events.push('hood_off');
      } else {
        part.userData.brokenState = 1;
        const lean = clampedX >= 0 ? -1 : 1;
        part.rotation.x = -0.14 - sev * 0.28;
        part.rotation.z = lean * (0.12 + sev * 0.18);
        addDanglingPart(mesh, part, 'x', 0.08, 9.0);
        result.events.push('rickshaw_hood_bent');
      }
    } else if (dp === 'rickshaw_back' && isRearHit && sev >= 0.40) {
      part.rotation.x = -0.15 - sev * 0.20;
      part.rotation.z = (clampedX >= 0 ? -1 : 1) * 0.12;
    }

    // CNG Canopy — stays anchored to frame on slow/moderate bumps; only tears/detaches on catastrophic crashes
    else if (dp === 'cng_canopy' && sev >= 0.46) {
      if (sev >= 0.86 || (sev >= 0.74 && zones.hitCount >= 2)) {
        detachPartAsClone(mesh, part, kickDirX, kickDirY + 1.0, kickDirZ, result.detachedParts);
        result.events.push('hood_off');
      } else {
        part.rotation.z = (clampedX >= 0 ? -1 : 1) * (0.08 + sev * 0.14);
        part.rotation.x = -0.09;
        addDanglingPart(mesh, part, 'z', 0.045, 9.5);
        result.events.push('cng_canopy_torn');
      }
    }

    // Motorcycle-Specific Parts: Handlebar, Headlight Cowl, Seat & Exhaust
    else if (dp === 'moto_handle' && (isFrontHit || isLeftHit || isRightHit) && sev >= 0.24) {
      part.userData.brokenState = 1;
      const twistSide = clampedX >= 0 ? -1 : 1;
      part.rotation.y = twistSide * Math.min(0.42, 0.16 + sev * 0.26);
      part.rotation.x = 0.14 + sev * 0.12;
      result.events.push('handle_bent');
    } else if (dp === 'moto_cowl' && (isFrontHit || isLeftHit || isRightHit) && sev >= 0.24) {
      if (sev >= 0.56 || (stateVal >= 1 && sev >= 0.34)) {
        detachPartAsClone(mesh, part, kickDirX, kickDirY + 0.5, kickDirZ, result.detachedParts);
      } else {
        part.userData.brokenState = 1;
        part.rotation.z = (clampedX >= 0 ? -1 : 1) * (0.18 + sev * 0.26);
        part.rotation.x = -0.34;
        addDanglingPart(mesh, part, 'z', 0.06, 13.5);
      }
    } else if (dp === 'moto_seat' && (isRearHit || isLeftHit || isRightHit) && sev >= 0.44) {
      if (sev >= 0.78) {
        detachPartAsClone(mesh, part, kickDirX, kickDirY + 0.8, kickDirZ, result.detachedParts);
      } else {
        part.userData.brokenState = 1;
        part.rotation.z = (clampedX >= 0 ? -1 : 1) * 0.22;
        part.rotation.x = 0.14;
      }
    } else if (dp === 'moto_exhaust' && (isRightHit || isRearHit || sev >= 0.38) && sev >= 0.26) {
      if (sev >= 0.60 || (zones.right + zones.rear > 1.05 && sev >= 0.42)) {
        detachPartAsClone(mesh, part, kickDirX, kickDirY, kickDirZ, result.detachedParts);
      } else {
        part.userData.brokenState = 1;
        part.rotation.x = Math.PI / 2 - 0.36;
        part.rotation.z = -0.24;
        addDanglingPart(mesh, part, 'x', 0.075, 13.0);
      }
    }

    // Bus & Truck Roof / Visor / Door Parts
    else if (dp === 'bus_rack' && sev >= 0.56) {
      if (sev >= 0.84) {
        detachPartAsClone(mesh, part, kickDirX, kickDirY + 1.5, kickDirZ, result.detachedParts);
      } else {
        part.rotation.z = (clampedX >= 0 ? -1 : 1) * 0.12;
        part.rotation.y = 0.07;
      }
    } else if (dp === 'bus_door' && isLeftHit && clampedZ < -halfL * 0.35 && sev >= 0.42) {
      part.rotation.y = -0.38 - sev * 0.35;
      part.rotation.z = 0.08;
      addDanglingPart(mesh, part, 'y', 0.07, 10.0);
    } else if (dp === 'sun_visor' && isFrontHit && sev >= 0.52) {
      if (sev >= 0.80) {
        detachPartAsClone(mesh, part, kickDirX, kickDirY, kickDirZ, result.detachedParts);
      } else {
        part.rotation.z = (clampedX >= 0 ? 1 : -1) * 0.14;
      }
    } else if (dp === 'truck_tarp' && sev >= 0.56) {
      if (sev >= 0.82) {
        detachPartAsClone(mesh, part, kickDirX, kickDirY + 1.5, kickDirZ, result.detachedParts);
      } else {
        part.rotation.z = (clampedX >= 0 ? -1 : 1) * 0.11;
      }
    }
  });

  // 6. Wheel Bending & Abnormal Wobble — only after repeated substantial crashes (never on slow bumps!)
  const wheels = mesh.userData?.wheels as THREE.Group[] | undefined;
  if (wheels && wheels.length > 0 && sev >= 0.36 && zones.hitCount >= 2) {
    const wheelReach = halfL > 3.0 ? 1.75 : 1.25;
    let bentAnyWheel = false;
    for (let i = 0; i < wheels.length; i++) {
      const w = wheels[i];
      const distToWheel = Math.hypot(w.position.x - clampedX, w.position.z - clampedZ);
      if (distToWheel < wheelReach) {
        const proximity = 1 - distToWheel / wheelReach;
        const hitStrength = sev * (0.45 + proximity * 0.55);
        if (hitStrength > 0.32) {
          const prev = (w.userData.damage as WheelDamageInfo | null) || {
            bentCam: 0,
            bentToe: 0,
            wobbleAmp: 0,
            phaseOffset: Math.random() * Math.PI * 2,
          };
          const sideSign = w.position.x !== 0 ? Math.sign(w.position.x) : clampedX >= 0 ? 1 : -1;
          prev.bentCam = Math.max(
            -0.34,
            Math.min(0.34, prev.bentCam - sideSign * hitStrength * 0.24)
          );
          prev.bentToe = Math.max(
            -0.2,
            Math.min(0.2, prev.bentToe + (_inwardDir.x >= 0 ? 1 : -1) * hitStrength * 0.14)
          );
          prev.wobbleAmp = Math.min(0.28, prev.wobbleAmp + hitStrength * 0.18);
          w.userData.damage = prev;
          bentAnyWheel = true;
        }
      }
    }
    if (bentAnyWheel) {
      result.events.push('wheel_bent');
    }
  }

  return result;
}

// ---------------------------------------------------------------------------
// DRIVING HANDLING EFFECTS FROM VEHICLE DAMAGE STATE
// ---------------------------------------------------------------------------
export function createHandlingEffects(): VehicleHandlingEffects {
  return {
    steerPull: 0,
    steerWobble: 0,
    heaveShake: 0,
    rollBias: 0,
    gripMultiplier: 1,
    maxSpeedMultiplier: 1,
    headlightFactor: 1,
    hangingBumperDrag: 0,
    damagedWheelCount: 0,
    brokenHeadlightCount: 0,
  };
}

export function computeVehicleHandlingEffects(
  mesh: THREE.Group,
  wheels: THREE.Group[],
  kind: VehicleKind,
  speed: number,
  distance: number,
  timeSec: number,
  out: VehicleHandlingEffects
): VehicleHandlingEffects {
  let wheelToePull = 0;
  let wheelCamSum = 0;
  let wheelWobble = 0;
  let damagedWheelCount = 0;

  for (let i = 0; i < wheels.length; i++) {
    const wd = wheels[i].userData?.damage as WheelDamageInfo | null | undefined;
    if (wd) {
      damagedWheelCount++;
      wheelToePull += wd.bentToe;
      wheelCamSum += wd.bentCam;
      wheelWobble += wd.wobbleAmp;
    }
  }

  let handlePull = 0;
  if (kind === 'rickshaw' || kind === 'moto') {
    let handleMesh = mesh.userData._handleMesh as THREE.Object3D | null | undefined;
    if (handleMesh === undefined) {
      let found: THREE.Object3D | null = null;
      mesh.traverse((ch) => {
        if (!found) {
          const dp = ch.userData?.damagePart;
          if (dp === 'rickshaw_handle' || dp === 'moto_handle') {
            found = ch;
          }
        }
      });
      handleMesh = found;
      mesh.userData._handleMesh = handleMesh;
    }
    if (handleMesh && Math.abs(handleMesh.rotation.y) > 0.04) {
      handlePull = handleMesh.rotation.y * 0.52;
    }
  }

  const zones = mesh.userData?.dmgState as VehicleDamageZones | null | undefined;
  const hitCount = zones?.hitCount ?? 0;
  const maxZoneDamage = zones ? Math.max(zones.front, zones.rear, zones.left, zones.right) : 0;
  const totalZoneDamage = zones ? zones.front + zones.rear + zones.left + zones.right : 0;
  const handlingCompromised =
    hitCount >= 2 &&
    (damagedWheelCount > 0 || maxZoneDamage >= 0.85 || totalZoneDamage >= 1.35 || hitCount >= 3);

  let bumperPull = 0;
  let hangingBumperDrag = 0;
  if (zones && handlingCompromised) {
    if (zones.bumperFrontHang !== 0) {
      bumperPull += -zones.bumperFrontHang * (0.05 + zones.bumperDragSeverity * 0.08);
      hangingBumperDrag += 0.025 + zones.bumperDragSeverity * 0.035;
    }
    if (zones.bumperRearHang !== 0) {
      bumperPull += -zones.bumperRearHang * 0.025;
      hangingBumperDrag += 0.012 + zones.bumperDragSeverity * 0.02;
    }
    if (zones.front > 0.55) {
      const sideAsym = Math.max(-1, Math.min(1, zones.left - zones.right));
      bumperPull += sideAsym * Math.min(0.08, (zones.front - 0.5) * 0.08);
    }
  }

  // Headlight illumination factor & electrical flicker when cracked
  let brokenHeadlightCount = 0;
  let headlightFactor = 1;
  const health = mesh.userData?.headlightHealth;
  if (typeof health === 'number') {
    headlightFactor = health;
  }
  const brokenLights = mesh.userData?.brokenLights as BrokenLightEntry[] | undefined;
  if (brokenLights && brokenLights.length > 0) {
    brokenHeadlightCount = brokenLights.length;
    for (let i = 0; i < brokenLights.length; i++) {
      if (brokenLights[i].flicker) {
        const flick = Math.sin(timeSec * 31 + brokenLights[i].phase);
        if (flick < -0.15) {
          headlightFactor = Math.max(0.1, headlightFactor * 0.65);
        }
      }
    }
  }

  const speedMag = Math.abs(speed);
  const speedEngage = Math.min(1, speedMag / 5.5);

  if (!handlingCompromised) {
    out.steerPull = 0;
    out.steerWobble = 0;
    out.heaveShake = 0;
    out.rollBias = 0;
    out.gripMultiplier = 1;
    out.maxSpeedMultiplier = 1;
  } else {
    const rawPull = (wheelToePull * 0.52 + handlePull * 0.45 + bumperPull) * speedEngage;
    out.steerPull = Math.max(-0.14, Math.min(0.14, rawPull));
    out.steerWobble =
      (wheelWobble > 0 ? Math.sin(distance * 2.2) * wheelWobble * 0.24 : 0) * speedEngage +
      (hangingBumperDrag > 0 ? Math.sin(distance * 3.8) * hangingBumperDrag * 0.32 : 0) * speedEngage;
    out.heaveShake =
      (wheelWobble > 0 && speedMag > 1.5
        ? Math.sin(distance * 3.1) * Math.min(1.1, wheelWobble * 2.4) * Math.min(1, speedMag / 10)
        : 0) +
      (hangingBumperDrag > 0 && speedMag > 4.0
        ? Math.sin(distance * 5.2) * hangingBumperDrag * 3.2
        : 0);
    out.rollBias = Math.max(-0.032, Math.min(0.032, wheelCamSum * 0.055));
    out.gripMultiplier = Math.max(0.82, 1 - Math.min(0.16, wheelWobble * 0.25) - hangingBumperDrag * 0.28);
    out.maxSpeedMultiplier = Math.max(0.88, 1 - hangingBumperDrag * 0.85 - Math.min(0.08, wheelWobble * 0.14));
  }
  out.headlightFactor = headlightFactor;
  out.hangingBumperDrag = handlingCompromised ? hangingBumperDrag : 0;
  out.damagedWheelCount = damagedWheelCount;
  out.brokenHeadlightCount = brokenHeadlightCount;

  return out;
}

export interface GlassSlotDamage {
  state: number; // 0=intact, 1=cracked, 2=partial shatter, 3=heavy perimeter remnants, 4=blown out
  variant: number;
}

export interface CockpitDamageSnapshot {
  damageLevel: number;
  front: number;
  left: number;
  right: number;
  glassState: number; // synced 1:1 with windshield.state
  windshield: GlassSlotDamage;
  windshieldUpper: GlassSlotDamage;
  rearGlass: GlassSlotDamage;
  rearGlassUpper: GlassSlotDamage;
  leftWindows: GlassSlotDamage[];
  rightWindows: GlassSlotDamage[];
  leftWindowsUpper: GlassSlotDamage[];
  rightWindowsUpper: GlassSlotDamage[];
  leftMirrorState: number; // 0 = intact, 1 = bent/cracked, 2 = detached
  rightMirrorState: number;
  hoodState: number; // 0 = intact, 1 = popped/crumpled, 2 = detached
  bumperHang: number;
  steerBias: number;
}

export function createCockpitDamageSnapshot(): CockpitDamageSnapshot {
  return {
    damageLevel: 0,
    front: 0,
    left: 0,
    right: 0,
    glassState: 0,
    windshield: { state: 0, variant: 0 },
    windshieldUpper: { state: 0, variant: 0 },
    rearGlass: { state: 0, variant: 0 },
    rearGlassUpper: { state: 0, variant: 0 },
    leftWindows: [],
    rightWindows: [],
    leftWindowsUpper: [],
    rightWindowsUpper: [],
    leftMirrorState: 0,
    rightMirrorState: 0,
    hoodState: 0,
    bumperHang: 0,
    steerBias: 0,
  };
}

interface PaneSortEntry {
  paneZ: number;
  state: number;
  variant: number;
}
const _tmpLeftPanes: PaneSortEntry[] = [];
const _tmpRightPanes: PaneSortEntry[] = [];
const _tmpLeftUpperPanes: PaneSortEntry[] = [];
const _tmpRightUpperPanes: PaneSortEntry[] = [];

export function extractCockpitDamageSnapshot(
  mesh: THREE.Group | null,
  damageLevel: number,
  out: CockpitDamageSnapshot
): CockpitDamageSnapshot {
  out.damageLevel = damageLevel;
  out.front = 0;
  out.left = 0;
  out.right = 0;
  out.glassState = 0;
  out.windshield.state = 0;
  out.windshield.variant = 0;
  out.windshieldUpper.state = 0;
  out.windshieldUpper.variant = 0;
  out.rearGlass.state = 0;
  out.rearGlass.variant = 0;
  out.rearGlassUpper.state = 0;
  out.rearGlassUpper.variant = 0;
  out.leftWindows.length = 0;
  out.rightWindows.length = 0;
  out.leftWindowsUpper.length = 0;
  out.rightWindowsUpper.length = 0;
  out.leftMirrorState = 0;
  out.rightMirrorState = 0;
  out.hoodState = 0;
  out.bumperHang = 0;
  out.steerBias = 0;
  if (!mesh) return out;

  const zones = mesh.userData?.dmgState as VehicleDamageZones | null | undefined;
  if (zones) {
    out.front = zones.front;
    out.left = zones.left;
    out.right = zones.right;
    out.bumperHang = zones.bumperFrontHang;
    out.steerBias = Math.max(-0.22, Math.min(0.22, (zones.left - zones.right) * 0.16));
  }

  _tmpLeftPanes.length = 0;
  _tmpRightPanes.length = 0;
  _tmpLeftUpperPanes.length = 0;
  _tmpRightUpperPanes.length = 0;

  let taggedParts = mesh.userData._cockpitDmgParts as THREE.Object3D[] | undefined;
  if (!taggedParts) {
    taggedParts = [];
    mesh.traverse((child) => {
      if (child.userData?.damagePart) taggedParts!.push(child);
    });
    mesh.userData._cockpitDmgParts = taggedParts;
  }

  for (let i = 0; i < taggedParts.length; i++) {
    const child = taggedParts[i];
    const dp = child.userData?.damagePart as string | undefined;
    if (!dp) continue;
    const bs = (child.userData?.brokenState as number) || 0;
    const cc = (child.userData?.crackCount as number) || 0;
    const gv = (child.userData?.glassVariant as number) || 0;
    const resolvedState = !child.visible ? 4 : Math.max(bs, cc > 0 ? 1 : 0);

    if (dp === 'glass_front') {
      if (child.userData?.isUpperWindshield) {
        if (resolvedState >= out.windshieldUpper.state) {
          out.windshieldUpper.state = resolvedState;
          out.windshieldUpper.variant = gv;
        }
      } else {
        if (resolvedState >= out.windshield.state) {
          out.windshield.state = resolvedState;
          out.windshield.variant = gv;
        }
      }
    } else if (dp === 'glass_rear') {
      if (child.userData?.isUpperDeck) {
        if (resolvedState >= out.rearGlassUpper.state) {
          out.rearGlassUpper.state = resolvedState;
          out.rearGlassUpper.variant = gv;
        }
      } else if (resolvedState >= out.rearGlass.state) {
        out.rearGlass.state = resolvedState;
        out.rearGlass.variant = gv;
      }
    } else if (dp === 'glass_left' || dp === 'glass_right') {
      const paneZ =
        typeof child.userData?.paneZ === 'number'
          ? (child.userData.paneZ as number)
          : child.position.z;
      const isUp = Boolean(child.userData?.isUpperDeck);
      const target = isUp
        ? dp === 'glass_left'
          ? _tmpLeftUpperPanes
          : _tmpRightUpperPanes
        : dp === 'glass_left'
          ? _tmpLeftPanes
          : _tmpRightPanes;
      target.push({ paneZ, state: resolvedState, variant: gv });
    } else if (dp === 'mirror_left') {
      if (!child.visible || bs >= 2) out.leftMirrorState = 2;
      else if (bs === 1) out.leftMirrorState = Math.max(out.leftMirrorState, 1);
    } else if (dp === 'mirror_right') {
      if (!child.visible || bs >= 2) out.rightMirrorState = 2;
      else if (bs === 1) out.rightMirrorState = Math.max(out.rightMirrorState, 1);
    } else if (dp === 'hood' || dp === 'rickshaw_hood') {
      if (!child.visible || bs >= 2) out.hoodState = 2;
      else if (bs === 1) out.hoodState = Math.max(out.hoodState, 1);
    }
  }

  _tmpLeftPanes.sort((a, b) => a.paneZ - b.paneZ);
  for (let i = 0; i < _tmpLeftPanes.length; i++) {
    out.leftWindows.push({ state: _tmpLeftPanes[i].state, variant: _tmpLeftPanes[i].variant });
  }
  _tmpRightPanes.sort((a, b) => a.paneZ - b.paneZ);
  for (let i = 0; i < _tmpRightPanes.length; i++) {
    out.rightWindows.push({ state: _tmpRightPanes[i].state, variant: _tmpRightPanes[i].variant });
  }
  _tmpLeftUpperPanes.sort((a, b) => a.paneZ - b.paneZ);
  for (let i = 0; i < _tmpLeftUpperPanes.length; i++) {
    out.leftWindowsUpper.push({
      state: _tmpLeftUpperPanes[i].state,
      variant: _tmpLeftUpperPanes[i].variant,
    });
  }
  _tmpRightUpperPanes.sort((a, b) => a.paneZ - b.paneZ);
  for (let i = 0; i < _tmpRightUpperPanes.length; i++) {
    out.rightWindowsUpper.push({
      state: _tmpRightUpperPanes[i].state,
      variant: _tmpRightUpperPanes[i].variant,
    });
  }

  out.glassState = out.windshield.state;
  return out;
}

// ---------------------------------------------------------------------------
// FLYING DETACHED PARTS & DAMAGE TOAST HELPERS
// ---------------------------------------------------------------------------
export const DAMAGE_EVENT_TOAST: Record<string, [string, string]> = {
  trunk_off: ['💥 ধাক্কায় ডিক্কি/ডালা উড়ে গেছে!', '#ff7043'],
  trunk_open: ['💥 ধাক্কায় ডিক্কি খুলে গেছে!', '#fbbf24'],
  hood_off: ['💥 ধাক্কায় হুদ/বনেট উড়ে গেছে!', '#ff7043'],
  hood_open: ['💥 বনেট ভেঙে খুলে গেছে!', '#fbbf24'],
  rickshaw_hood_bent: ['💥 রিকশার হুদ দুমড়ে বেঁকে গেছে!', '#fbbf24'],
  handle_bent: ['⚠️ হাতল/হ্যান্ডেল বেঁকে গেছে — গাড়ি একদিকে টানছে!', '#f97316'],
  door_off: ['💥 ধাক্কায় দরজা ভেঙে উড়ে গেছে!', '#ff7043'],
  door_hang: ['💥 দরজা ভেঙে ঝুলে গেছে!', '#fbbf24'],
  bumper_off: ['💥 বাম্পার ভেঙে উড়ে গেছে!', '#ff7043'],
  bumper_hang: ['💥 বাম্পার ভেঙে ঝুলছে — গাড়ি একদিকে টানছে!', '#fbbf24'],
  glass_shattered: ['🪟 সামনের/পেছনের গ্লাস চূর্ণ হয়ে গেছে!', '#7dd3fc'],
  window_shattered: ['🪟 পাশের জানালা ভেঙে চুরমার!', '#7dd3fc'],
  glass_cracked: ['🪟 গ্লাসে ফাটল ধরেছে!', '#bae6fd'],
  window_cracked: ['🪟 জানালার কাঁচ ফেটে গেছে!', '#bae6fd'],
  wheel_bent: ['🛞 টায়ার বেঁকে গেছে — চাকা কাঁপতে কাঁপতে চলছে!', '#f97316'],
  headlight_broken: ['💡 হেডলাইট ভেঙে গেছে — আলো কমে গেছে!', '#fde047'],
  cng_canopy_torn: ['💥 সিএনজির ছাউনি ছিঁড়ে গেছে!', '#fbbf24'],
  mirror_off: ['💥 সাইড মিরর ভেঙে উড়ে গেছে!', '#fbbf24'],
};

export const DAMAGE_EVENT_PRIORITY = [
  'trunk_off',
  'hood_off',
  'door_off',
  'bumper_off',
  'wheel_bent',
  'handle_bent',
  'bumper_hang',
  'rickshaw_hood_bent',
  'trunk_open',
  'door_hang',
  'glass_shattered',
  'window_shattered',
  'cng_canopy_torn',
  'hood_open',
  'headlight_broken',
  'glass_cracked',
  'window_cracked',
  'mirror_off',
];

export function pickDamageToast(events: string[]): [string, string] | null {
  for (let p = 0; p < DAMAGE_EVENT_PRIORITY.length; p++) {
    const key = DAMAGE_EVENT_PRIORITY[p];
    if (events.includes(key) && DAMAGE_EVENT_TOAST[key]) {
      return DAMAGE_EVENT_TOAST[key];
    }
  }
  return null;
}

export function spawnFlyingPartsFromResult(
  scene: THREE.Scene,
  flyingParts: FlyingPart[],
  res: ImpactDamageResult,
  vx: number,
  vy: number,
  vz: number,
  heading: number,
  baseVelX: number,
  baseVelZ: number
): void {
  const c = Math.cos(heading);
  const s = Math.sin(heading);

  for (let i = 0; i < res.detachedParts.length; i++) {
    const dp = res.detachedParts[i];
    const wx = vx + dp.localX * c + dp.localZ * s;
    const wy = vy + dp.localY;
    const wz = vz - dp.localX * s + dp.localZ * c;
    const kvx = baseVelX + dp.kickX * c + dp.kickZ * s;
    const kvz = baseVelZ - dp.kickX * s + dp.kickZ * c;

    dp.mesh.position.set(wx, wy, wz);
    dp.mesh.rotation.order = 'YXZ';
    dp.mesh.rotation.y += heading;
    scene.add(dp.mesh);
    flyingParts.push({
      mesh: dp.mesh,
      vx: kvx,
      vy: dp.kickY,
      vz: kvz,
      rotX: (Math.random() - 0.5) * 11,
      rotY: (Math.random() - 0.5) * 11,
      rotZ: (Math.random() - 0.5) * 11,
      life: 4.2,
      maxLife: 4.2,
      bounces: 0,
    });
  }
}

export function updateFlyingParts(
  scene: THREE.Scene,
  flyingParts: FlyingPart[],
  dt: number,
  scrollZ: number,
  roadHalfW: number,
  playerX = 0,
  playerZ = 0
): void {
  void roadHalfW;
  for (let i = flyingParts.length - 1; i >= 0; i--) {
    const fp = flyingParts[i];
    fp.life -= dt;
    fp.mesh.position.x += fp.vx * dt;
    fp.mesh.position.y += fp.vy * dt;
    fp.mesh.position.z += scrollZ + fp.vz * dt;
    fp.vy -= 23 * dt;
    fp.mesh.rotation.x += fp.rotX * dt;
    fp.mesh.rotation.y += fp.rotY * dt;
    fp.mesh.rotation.z += fp.rotZ * dt;

    const floorY = Math.abs(fp.mesh.position.x) > roadHalfW ? -0.04 : 0.06;
    if (fp.mesh.position.y <= floorY) {
      fp.mesh.position.y = floorY;
      if (fp.vy < -2.2 && fp.bounces < 3) {
        fp.vy = -fp.vy * 0.34;
        fp.vx *= 0.56;
        fp.vz *= 0.56;
        fp.rotX *= 0.5;
        fp.rotY *= 0.5;
        fp.rotZ *= 0.5;
        fp.bounces++;
      } else {
        fp.vy = 0;
        const groundDamp = Math.exp(-5.5 * dt);
        fp.vx *= groundDamp;
        fp.vz *= groundDamp;
        fp.rotX *= 0.78;
        fp.rotY *= 0.78;
        fp.rotZ *= 0.78;
      }
    }

    if (
      fp.life <= 0 ||
      Math.hypot(fp.mesh.position.x - playerX, fp.mesh.position.z - playerZ) > 220
    ) {
      scene.remove(fp.mesh);
      flyingParts.splice(i, 1);
    }
  }
}
