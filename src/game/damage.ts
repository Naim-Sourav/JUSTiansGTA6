import * as THREE from 'three';
import { getCrackedGlassTexture, getScrapeDecalTexture } from './textures';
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
// STRUCTURAL STRENGTH & REALISTIC COLLISION SEVERITY CALCULATOR
// ---------------------------------------------------------------------------
const VEHICLE_STRENGTH: Record<string, number> = {
  moto: 0.72,
  rickshaw: 0.80,
  cng: 0.90,
  car: 1.05,
  vip_car: 1.15,
  local_bus: 1.90,
  bus_local: 1.90,
  bus: 2.05,
  bus_blue: 2.05,
  bus_dd: 2.20,
  truck: 2.25,
};

export function getVehicleStrength(kindOrType: VehicleKind | TrafficEntity['type'] | string): number {
  return VEHICLE_STRENGTH[kindOrType] ?? 1.0;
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
  const effectiveSpeed = normalSpeed + tangentialSpeed * 0.26;

  // Inelastic momentum transfer share onto target (2 * m_hitter / (m_hitter + m_target))
  const mH = Math.max(0.2, hitterMass);
  const mT = Math.max(0.2, targetMass);
  const rawTransfer = (2 * mH) / (mH + mT);
  const massTransfer = Math.min(1.65, Math.max(0.14, rawTransfer));

  const strength = Math.max(0.65, targetStrength);
  const rawSeverity = (effectiveSpeed / 23.0) * (massTransfer / strength);
  const severity = Math.max(0, Math.min(1.0, rawSeverity));

  // Light taps (e.g., slow rickshaw nudging a bus) produce ~0.015–0.07 severity:
  // no crumpling, no broken lights, no wrecking of the heavy bus!
  const shouldScuff = severity >= 0.035 && effectiveSpeed >= 2.2;
  const shouldDent = severity >= 0.075;
  const shouldBreakParts = severity >= 0.21;
  const shouldShatterGlass = severity >= 0.46 || (normalSpeed > 12.5 && severity >= 0.34);

  // Heavy buses/trucks resist being wrecked unless genuinely slammed by heavy momentum or severe repeated hits
  let shouldWreckAI = false;
  if (targetIsHeavy) {
    shouldWreckAI =
      severity >= 0.36 ||
      (hitterIsHeavy && normalSpeed > 8.5) ||
      (targetExistingDamage + severity * 0.45 >= 0.62 && severity >= 0.16);
  } else {
    shouldWreckAI =
      severity >= 0.18 ||
      (normalSpeed > 6.5 && mH >= mT * 0.55) ||
      (targetExistingDamage + severity * 0.5 >= 0.42 && severity >= 0.11);
  }

  const impulseScale = Math.min(1.0, Math.max(0.08, (effectiveSpeed / 16) * (massTransfer * 0.65)));

  return {
    normalSpeed,
    tangentialSpeed,
    effectiveSpeed,
    totalSpeed,
    massTransfer,
    severity,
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
    if (child.userData) {
      child.userData.brokenState = 0;
      child.userData.crackCount = 0;
      child.userData.hangCorner = 0;
    }
  });

  toRemove.forEach((obj) => obj.parent?.remove(obj));
  mesh.userData.dmgState = null;
  mesh.userData.danglingParts = null;
  mesh.userData.brokenLights = null;
  mesh.userData.headlightHealth = 1;

  if (headlightBeam) {
    headlightBeam.visible = true;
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
  const baseSteer = idx < frontCount ? steerRad : 0;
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
// GLASS & HEADLIGHT CRACK / DETACHMENT HELPERS
// ---------------------------------------------------------------------------
function attachGlassCrackOverlay(glassObj: THREE.Object3D, opacity: number): void {
  if (glassObj.userData.crackCount > 0) return;
  glassObj.userData.crackCount = 1;
  const w = (glassObj.userData.glassW as number) || 1.2;
  const h = (glassObj.userData.glassH as number) || 0.6;
  const d = (glassObj.userData.glassD as number) || 0;
  const isPlane = Boolean(glassObj.userData.isPlaneGlass);
  const glassSide = (glassObj.userData.glassSide as number) || 0;

  const crackMat = new THREE.MeshBasicMaterial({
    map: getCrackedGlassTexture(),
    transparent: true,
    opacity,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    side: THREE.DoubleSide,
  });

  if (glassSide !== 0 && isPlane) {
    const crack = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.68, h * 0.88), crackMat);
    crack.position.set(0, 0, 0.015);
    crack.userData.isCrackOverlay = true;
    glassObj.add(crack);
  } else if (glassSide !== 0 && d > 0) {
    const crack = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.9, h * 0.9), crackMat);
    crack.rotation.y = glassSide > 0 ? Math.PI / 2 : -Math.PI / 2;
    crack.position.set(glassSide * (d * 0.5 + 0.014), 0, 0);
    crack.userData.isCrackOverlay = true;
    glassObj.add(crack);
  } else if (d > 0) {
    const crack = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.92, h * 0.92), crackMat);
    crack.position.set(0, 0, -(d * 0.5 + 0.015));
    crack.rotation.y = Math.PI;
    crack.userData.isCrackOverlay = true;
    glassObj.add(crack);
  } else {
    const crack = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.92, h * 0.92), crackMat);
    crack.position.set(0, 0, 0.016);
    crack.userData.isCrackOverlay = true;
    glassObj.add(crack);
  }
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
  inwardLocalZ?: number
): ImpactDamageResult {
  const result: ImpactDamageResult = {
    detachedParts: [],
    glassBreakPoints: [],
    events: [],
  };
  if (!mesh || severity < 0.035) return result;

  const sev = Math.max(0.035, Math.min(1.0, severity));
  const clampedX = Math.max(-halfW * 0.98, Math.min(halfW * 0.98, localX));
  const clampedZ = Math.max(-halfL * 0.98, Math.min(halfL * 0.98, localZ));
  const impactY = Math.min(1.85, 0.72 + Math.random() * 0.36);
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

  // 1. Localized vertex denting — scales smoothly with true severity (tiny taps don't crumple buses!)
  const shouldDeformVertices = sev >= 0.085;
  const impactRadius = Math.max(0.34, Math.min(1.65, Math.max(halfW, halfL) * (0.16 + sev * 0.36)));
  const dentDepth = shouldDeformVertices
    ? (isPlayerVehicle ? 0.24 : 0.23) * Math.max(0, sev - 0.05) * 1.18
    : 0;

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
    let skipTarget = false;
    let p: THREE.Object3D | null = child;
    while (p && p !== mesh) {
      if (p.userData?.isWheel || p.userData?.isRider || p.userData?.isInterior) {
        skipTarget = true;
        break;
      }
      p = p.parent;
    }
    if (!skipTarget) rayTargets.push(child);

    if (!shouldDeformVertices || !child.userData?.deformable) return;
    const geo = child.geometry;
    if (!geo || !geo.attributes?.position) return;

    if (!child.userData.geoCloned) {
      child.geometry = geo.clone();
      child.userData.geoCloned = true;
    }
    const pos = child.geometry.attributes.position;
    if (!child.geometry.userData.origPos) {
      child.geometry.userData.origPos = new Float32Array(pos.array as Float32Array);
    }

    _childImpact.copy(_worldImpact);
    child.worldToLocal(_childImpact);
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
        const maxDisp = Math.min(0.42, Math.min(halfW, halfL) * 0.38);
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

  // 2. Raycasted surface scrape decal — ONLY placed if ray hits a real visible body surface
  let decalCount = 0;
  mesh.children.forEach((c) => {
    if (c.userData?.isDamageDecal) decalCount++;
  });

  if (decalCount < (isPlayerVehicle ? 12 : 6) && rayTargets.length > 0 && sev >= 0.045) {
    _rayDirWorld.copy(_worldInward).normalize();
    mesh.getWorldQuaternion(_childWorldQuat);
    _meshInvQuat.copy(_childWorldQuat).invert();

    const tryHeights = [impactY, 0.72];
    for (let hIdx = 0; hIdx < tryHeights.length; hIdx++) {
      const ry = tryHeights[hIdx];
      _rayOriginLocal.set(clampedX, ry, clampedZ).addScaledVector(_inwardDir, -2.6);
      _rayOriginWorld.copy(_rayOriginLocal).applyMatrix4(mesh.matrixWorld);
      _raycaster.set(_rayOriginWorld, _rayDirWorld);
      _raycaster.far = 4.2;

      const hits = _raycaster.intersectObjects(rayTargets, false);
      const hit = hits[0];
      const hitFace = hit?.face;
      if (hit && hitFace) {
        const hitPtLocal = mesh.worldToLocal(hit.point.clone());
        _worldMat3.getNormalMatrix(hit.object.matrixWorld);
        _hitNormalWorld.copy(hitFace.normal).applyMatrix3(_worldMat3).normalize();
        _hitNormalLocal.copy(_hitNormalWorld).applyQuaternion(_meshInvQuat).normalize();

        const scrapeMat = new THREE.MeshBasicMaterial({
          map: getScrapeDecalTexture(),
          transparent: true,
          opacity: Math.min(0.96, 0.34 + sev * 0.62),
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -2,
        });
        const decalSize = Math.min(1.25, 0.28 + sev * 0.72);
        const decal = new THREE.Mesh(
          new THREE.PlaneGeometry(decalSize, decalSize * 0.68),
          scrapeMat
        );
        decal.userData.isDamageDecal = true;
        decal.position.copy(hitPtLocal).addScaledVector(_hitNormalLocal, 0.022);
        decal.quaternion.setFromUnitVectors(_zAxis, _hitNormalLocal);
        decal.rotateZ((Math.random() - 0.5) * 0.6);
        mesh.add(decal);
        break;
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
  if (sev >= 0.14 && (zones.hitCount === 0 || nowMs - zones.lastHitMs > 420)) {
    zones.hitCount += 1;
    zones.lastHitMs = nowMs;
  }
  const normX = clampedX / Math.max(0.25, halfW);
  const normZ = clampedZ / Math.max(0.25, halfL);

  const isFrontHit = normZ < -0.34;
  const isRearHit = normZ > 0.34;
  const isLeftHit = normX < -0.34;
  const isRightHit = normX > 0.34;

  if (isFrontHit) zones.front = Math.min(1.5, zones.front + sev);
  if (isRearHit) zones.rear = Math.min(1.5, zones.rear + sev);
  if (isLeftHit) zones.left = Math.min(1.5, zones.left + sev);
  if (isRightHit) zones.right = Math.min(1.5, zones.right + sev);

  // Light scrapes stop here without breaking headlights/bumpers/glass/wheels
  if (sev < 0.19) {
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

      if (isFrontHit && sev >= 0.23 && matchesSide) {
        const prevBroken = Boolean(child.userData.broken);
        const shouldShatter = sev >= 0.56 || zones.front > 0.88 || prevBroken;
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
      if (isRearHit && sev >= 0.24 && matchesSide && !child.userData.broken) {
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

  mesh.traverse((part) => {
    const dp = part.userData?.damagePart as string | undefined;
    if (!dp || !part.visible) return;
    const stateVal = (part.userData.brokenState as number) || 0;

    // Glass Cracking -> Shattering (opens to real vehicle interior!)
    if (dp === 'glass_front' && isFrontHit && sev > 0.24) {
      const alreadyCracked = ((part.userData.crackCount as number) || 0) > 0;
      if (zones.front > 0.68 || sev >= 0.46 || (alreadyCracked && sev >= 0.32)) {
        part.visible = false;
        part.userData.brokenState = 2;
        _tmpVec.setFromMatrixPosition(part.matrixWorld);
        mesh.worldToLocal(_tmpVec);
        result.glassBreakPoints.push(_tmpVec.clone());
        result.events.push('glass_shattered');
      } else {
        attachGlassCrackOverlay(part, 0.86);
        result.events.push('glass_cracked');
      }
    } else if (dp === 'glass_rear' && isRearHit && sev > 0.24) {
      const alreadyCracked = ((part.userData.crackCount as number) || 0) > 0;
      if (zones.rear > 0.68 || sev >= 0.46 || (alreadyCracked && sev >= 0.32)) {
        part.visible = false;
        part.userData.brokenState = 2;
        _tmpVec.setFromMatrixPosition(part.matrixWorld);
        mesh.worldToLocal(_tmpVec);
        result.glassBreakPoints.push(_tmpVec.clone());
        result.events.push('glass_shattered');
      } else {
        attachGlassCrackOverlay(part, 0.84);
        result.events.push('glass_cracked');
      }
    } else if ((dp === 'glass_left' && isLeftHit) || (dp === 'glass_right' && isRightHit)) {
      const zDmg = dp === 'glass_left' ? zones.left : zones.right;
      if (sev > 0.23) {
        const alreadyCracked = ((part.userData.crackCount as number) || 0) > 0;
        if (zDmg > 0.68 || sev >= 0.46 || (alreadyCracked && sev >= 0.32)) {
          part.visible = false;
          part.userData.brokenState = 2;
          _tmpVec.setFromMatrixPosition(part.matrixWorld);
          mesh.worldToLocal(_tmpVec);
          result.glassBreakPoints.push(_tmpVec.clone());
          result.events.push('window_shattered');
        } else {
          attachGlassCrackOverlay(part, 0.84);
          result.events.push('window_cracked');
        }
      }
    }

    // Trunk / Tailgate / ডিক্কি / Cargo Gate (ডালা)
    else if (dp === 'trunk' && isRearHit && sev > 0.25) {
      if (zones.rear > 0.88 || sev > 0.66) {
        detachPartAsClone(mesh, part, kickDirX, kickDirY + 1.4, kickDirZ, result.detachedParts);
        result.events.push('trunk_off');
      } else if (stateVal < 1) {
        part.userData.brokenState = 1;
        if (part.userData.sideHinged) {
          part.rotation.y = -0.55 - sev * 0.55;
          part.rotation.z = 0.08;
          addDanglingPart(mesh, part, 'y', 0.14, 9.5);
        } else {
          const openSign = (part.userData.openDir as number) || -1;
          part.rotation.x = openSign * (0.42 + sev * 0.55);
          part.rotation.z = (Math.random() - 0.5) * 0.14;
          addDanglingPart(mesh, part, 'x', 0.11, 11.0);
        }
        result.events.push('trunk_open');
      }
    }

    // Front Hood / Bonnet (বনেট)
    else if (dp === 'hood' && isFrontHit && sev > 0.26) {
      if (zones.front > 0.96 || sev > 0.72) {
        detachPartAsClone(mesh, part, kickDirX, kickDirY + 1.2, kickDirZ, result.detachedParts);
        result.events.push('hood_off');
      } else if (stateVal < 1) {
        part.userData.brokenState = 1;
        part.rotation.x = 0.24 + sev * 0.34;
        part.rotation.z = (Math.random() - 0.5) * 0.1;
        addDanglingPart(mesh, part, 'x', 0.09, 12.0);
        result.events.push('hood_open');
      }
    }

    // Front & Rear Bumpers (বাম্পার ভেঙে ঝুলে থাকা -> উড়ে যাওয়া)
    else if (
      (dp === 'bumper_front' && isFrontHit && sev >= 0.22) ||
      (dp === 'bumper_rear' && isRearHit && sev >= 0.22)
    ) {
      const zDmg = dp === 'bumper_front' ? zones.front : zones.rear;
      if (zDmg > 0.92 || sev > 0.68) {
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
          part.position.y = Math.max(0.06, origP.y - (0.09 + sev * 0.13));
        }
        part.rotation.z = cornerSign * (0.16 + sev * 0.26);
        part.rotation.x = (dp === 'bumper_front' ? 0.18 : -0.18) * sev;
        part.rotation.y = cornerSign * (0.08 + sev * 0.12);
        if (dp === 'bumper_front') {
          zones.bumperFrontHang = cornerSign;
          zones.bumperDragSeverity = Math.max(zones.bumperDragSeverity, sev);
        } else {
          zones.bumperRearHang = cornerSign;
          zones.bumperDragSeverity = Math.max(zones.bumperDragSeverity, sev * 0.7);
        }
        addDanglingPart(mesh, part, 'z', 0.095, 13.5);
        result.events.push('bumper_hang');
      }
    }

    // Side Doors (দরজা ভেঙে ঝুলে থাকা -> উড়ে যাওয়া)
    else if (dp.startsWith('door_') && sev > 0.26) {
      const dSide = (part.userData.doorSide as number) || 1;
      const matchesSide = (dSide < 0 && isLeftHit) || (dSide > 0 && isRightHit);
      const isFrontDoor = dp.endsWith('FL') || dp.endsWith('FR');
      const matchesLong = isFrontDoor ? clampedZ < halfL * 0.25 : clampedZ > -halfL * 0.25;
      if (matchesSide && matchesLong) {
        const zDmg = dSide < 0 ? zones.left : zones.right;
        if (zDmg > 0.96 || sev > 0.72) {
          detachPartAsClone(mesh, part, kickDirX, kickDirY, kickDirZ, result.detachedParts);
          result.events.push('door_off');
        } else {
          part.userData.brokenState = 1;
          part.rotation.y = dSide * (0.28 + sev * 0.45);
          part.rotation.z = dSide * 0.08;
          addDanglingPart(mesh, part, 'y', 0.1, 10.5);
          result.events.push('door_hang');
        }
      }
    }

    // Side Mirrors
    else if (
      ((dp === 'mirror_left' && isLeftHit) || (dp === 'mirror_right' && isRightHit)) &&
      sev > 0.24
    ) {
      detachPartAsClone(mesh, part, kickDirX * 1.1, kickDirY, kickDirZ, result.detachedParts);
      result.events.push('mirror_off');
    }

    // Rickshaw-Specific Parts: হাতল (Handlebar) & হুদ (Canopy Hood) & Backrest
    else if (dp === 'rickshaw_handle' && isFrontHit && sev > 0.26 && zones.hitCount >= 2) {
      part.userData.brokenState = 1;
      const twistSide = clampedX >= 0 ? 1 : -1;
      part.rotation.z = twistSide * Math.min(0.32, 0.1 + zones.front * 0.16);
      part.rotation.y = -twistSide * Math.min(0.34, 0.11 + zones.front * 0.18);
      part.rotation.x = -Math.min(0.22, sev * 0.18);
      result.events.push('handle_bent');
    } else if (dp === 'rickshaw_hood' && (isRearHit || isLeftHit || isRightHit || sev > 0.48)) {
      if (zones.rear > 0.92 || sev > 0.74 || zones.left + zones.right > 1.35) {
        detachPartAsClone(mesh, part, kickDirX, kickDirY + 1.5, kickDirZ, result.detachedParts);
        result.events.push('hood_off');
      } else {
        part.userData.brokenState = 1;
        const lean = clampedX >= 0 ? -1 : 1;
        part.rotation.x = -0.18 - sev * 0.34;
        part.rotation.z = lean * (0.14 + sev * 0.22);
        addDanglingPart(mesh, part, 'x', 0.09, 9.0);
        result.events.push('rickshaw_hood_bent');
      }
    } else if (dp === 'rickshaw_back' && isRearHit && sev > 0.34) {
      part.rotation.x = -0.18 - sev * 0.22;
      part.rotation.z = (clampedX >= 0 ? -1 : 1) * 0.14;
    }

    // CNG Canopy
    else if (dp === 'cng_canopy' && sev > 0.42) {
      if (sev > 0.78 || zones.rear + zones.left + zones.right > 1.5) {
        detachPartAsClone(mesh, part, kickDirX, kickDirY + 1.0, kickDirZ, result.detachedParts);
        result.events.push('hood_off');
      } else {
        part.rotation.z = (clampedX >= 0 ? -1 : 1) * (0.12 + sev * 0.16);
        part.rotation.x = -0.12;
        addDanglingPart(mesh, part, 'z', 0.06, 9.5);
        result.events.push('cng_canopy_torn');
      }
    }

    // Motorcycle-Specific Parts: Handlebar & Exhaust
    else if (dp === 'moto_handle' && isFrontHit && sev > 0.26 && zones.hitCount >= 2) {
      part.rotation.y = (clampedX >= 0 ? -1 : 1) * (0.14 + sev * 0.2);
      part.rotation.x = 0.12;
      result.events.push('handle_bent');
    } else if (dp === 'moto_exhaust' && (isRightHit || isRearHit) && sev > 0.3) {
      if (sev > 0.65 || zones.right + zones.rear > 0.95) {
        detachPartAsClone(mesh, part, kickDirX, kickDirY, kickDirZ, result.detachedParts);
      } else {
        part.rotation.x = Math.PI / 2 - 0.38;
        part.rotation.z = -0.22;
        addDanglingPart(mesh, part, 'x', 0.08, 13.0);
      }
    }

    // Bus & Truck Roof / Visor / Door Parts
    else if (dp === 'bus_rack' && sev > 0.48) {
      if (sev > 0.78) {
        detachPartAsClone(mesh, part, kickDirX, kickDirY + 1.5, kickDirZ, result.detachedParts);
      } else {
        part.rotation.z = (clampedX >= 0 ? -1 : 1) * 0.14;
        part.rotation.y = 0.08;
      }
    } else if (dp === 'bus_door' && isLeftHit && clampedZ < -halfL * 0.35 && sev > 0.35) {
      part.rotation.y = -0.45 - sev * 0.4;
      part.rotation.z = 0.09;
      addDanglingPart(mesh, part, 'y', 0.08, 10.0);
    } else if (dp === 'sun_visor' && isFrontHit && sev > 0.45) {
      if (sev > 0.74) {
        detachPartAsClone(mesh, part, kickDirX, kickDirY, kickDirZ, result.detachedParts);
      } else {
        part.rotation.z = (clampedX >= 0 ? 1 : -1) * 0.16;
      }
    } else if (dp === 'truck_tarp' && sev > 0.48) {
      if (sev > 0.75) {
        detachPartAsClone(mesh, part, kickDirX, kickDirY + 1.5, kickDirZ, result.detachedParts);
      } else {
        part.rotation.z = (clampedX >= 0 ? -1 : 1) * 0.12;
      }
    }
  });

  // 6. Wheel Bending & Abnormal Wobble — only after repeated collisions (never on first crash!)
  const wheels = mesh.userData?.wheels as THREE.Group[] | undefined;
  if (wheels && wheels.length > 0 && sev >= 0.26 && zones.hitCount >= 2) {
    const wheelReach = halfL > 3.0 ? 1.75 : 1.25;
    let bentAnyWheel = false;
    for (let i = 0; i < wheels.length; i++) {
      const w = wheels[i];
      const distToWheel = Math.hypot(w.position.x - clampedX, w.position.z - clampedZ);
      if (distToWheel < wheelReach) {
        const proximity = 1 - distToWheel / wheelReach;
        const hitStrength = sev * (0.45 + proximity * 0.55);
        if (hitStrength > 0.25) {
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
    mesh.traverse((ch) => {
      const dp = ch.userData?.damagePart;
      if (dp === 'rickshaw_handle' || dp === 'moto_handle') {
        if (Math.abs(ch.rotation.y) > 0.04) {
          handlePull = ch.rotation.y * 0.52;
        }
      }
    });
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
  roadHalfW: number
): void {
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

    const floorY = (Math.abs(fp.mesh.position.x) > roadHalfW ? 0.24 : 0) + 0.08;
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

    if (fp.life <= 0 || Math.abs(fp.mesh.position.z) > 195) {
      scene.remove(fp.mesh);
      flyingParts.splice(i, 1);
    }
  }
}
