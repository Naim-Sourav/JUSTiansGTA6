import * as THREE from 'three';
import {
  createCabBannerTexture,
  createGaugeClusterTexture,
  createRickshawBackArtTexture,
  createRickshawHoodTexture,
  getBurlapSackTexture,
  getBusCurtainTexture,
  getBusInteriorWallTexture,
  getBusSeatFabricTexture,
  getCrackedGlassTexture,
  getDashTrimTexture,
  getGlassHoleAlphaMap,
  getInfotainmentTexture,
  getInteriorFloorTexture,
  getInteriorLeatherTexture,
  getShatteredGlassTexture,
  getSolidWhiteAlphaMap,
} from './textures';
import type { CockpitDamageSnapshot, GlassSlotDamage } from './damage';
import type { DoorSpec, VehicleKind, VehicleSeat } from './types';

export interface CockpitDamagePartRef {
  obj: THREE.Object3D;
  basePos: THREE.Vector3;
  baseRot: THREE.Euler;
  weight: number;
  isHoodPop?: boolean;
}

export interface CockpitGlassSlot {
  crackMesh: THREE.Mesh;
  shatterMesh: THREE.Mesh;
  tintMesh?: THREE.Mesh;
  glintMeshes?: THREE.Mesh[];
  lastState: number;
  lastVariant: number;
}

export interface CockpitDamageRefs {
  windshieldFrame?: THREE.Group;
  windshieldBaseRotZ?: number;
  windshieldSlot?: CockpitGlassSlot;
  windshieldUpperSlot?: CockpitGlassSlot;
  rearGlassSlot?: CockpitGlassSlot;
  rearGlassUpperSlot?: CockpitGlassSlot;
  leftWindowSlots?: CockpitGlassSlot[];
  rightWindowSlots?: CockpitGlassSlot[];
  leftWindowUpperSlots?: CockpitGlassSlot[];
  rightWindowUpperSlots?: CockpitGlassSlot[];
  leftPolePivot?: THREE.Group;
  rightPolePivot?: THREE.Group;
  leftMirrorGrp?: THREE.Group;
  leftMirrorBasePos?: THREE.Vector3;
  leftMirrorBaseRot?: THREE.Euler;
  leftMirrorCrack?: THREE.Mesh;
  rightMirrorGrp?: THREE.Group;
  rightMirrorBasePos?: THREE.Vector3;
  rightMirrorBaseRot?: THREE.Euler;
  rightMirrorCrack?: THREE.Mesh;
  frontCrumpleParts: CockpitDamagePartRef[];
  warningLightMat?: THREE.MeshBasicMaterial;
  clusterCrack?: THREE.Mesh;
  domeLightMat?: THREE.MeshBasicMaterial;
  domeBaseColor?: number;
}

export interface CockpitRig {
  root: THREE.Group;
  eyeLocal: THREE.Vector3;
  lookLocal: THREE.Vector3;
  seats: VehicleSeat[];
  steeringPivot: THREE.Group;
  steerMode: 'wheel' | 'bar';
  steerTiltX: number;
  steerMult: number;
  speedNeedle: THREE.Object3D | null;
  wipers: THREE.Group[];
  doors?: DoorSpec[];
  seatedPassengers?: Array<{ mesh: THREE.Object3D; x: number; z: number }>;
  damageRefs: CockpitDamageRefs;
}

function createGlassSlot(
  parent: THREE.Object3D,
  width: number,
  height: number,
  x: number,
  y: number,
  z: number,
  rotY: number,
  options?: {
    withTintPane?: boolean;
    tintOpacity?: number;
    glintMeshes?: THREE.Mesh[];
  }
): CockpitGlassSlot {
  const holder = new THREE.Group();
  holder.position.set(x, y, z);
  holder.rotation.y = rotY;
  parent.add(holder);

  let tintMesh: THREE.Mesh | undefined;
  if (options?.withTintPane !== false) {
    const tintMat = new THREE.MeshBasicMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: options?.tintOpacity ?? 0.18,
      alphaMap: getSolidWhiteAlphaMap(),
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    tintMesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), tintMat);
    holder.add(tintMesh);
  }

  const crackMat = new THREE.MeshBasicMaterial({
    map: getCrackedGlassTexture(0),
    transparent: true,
    opacity: 0.84,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    side: THREE.DoubleSide,
  });
  const crackMesh = new THREE.Mesh(new THREE.PlaneGeometry(width * 0.96, height * 0.94), crackMat);
  crackMesh.position.z = 0.004;
  crackMesh.renderOrder = 1;
  crackMesh.visible = false;
  holder.add(crackMesh);

  const shatterMat = new THREE.MeshBasicMaterial({
    map: getShatteredGlassTexture(0, 'partial'),
    transparent: true,
    opacity: 0.95,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    side: THREE.DoubleSide,
  });
  const shatterMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(width * 0.98, height * 0.96),
    shatterMat
  );
  shatterMesh.position.z = 0.007;
  shatterMesh.renderOrder = 2;
  shatterMesh.visible = false;
  holder.add(shatterMesh);

  return {
    crackMesh,
    shatterMesh,
    tintMesh,
    glintMeshes: options?.glintMeshes,
    lastState: 0,
    lastVariant: 0,
  };
}

function syncGlassSlot(
  slot: CockpitGlassSlot | undefined,
  dmgSlot: GlassSlotDamage | null | undefined
): void {
  if (!slot) return;
  const state = dmgSlot ? dmgSlot.state : 0;
  const variant = dmgSlot ? dmgSlot.variant : 0;

  if (slot.glintMeshes) {
    const showGlints = state < 4;
    for (let i = 0; i < slot.glintMeshes.length; i++) {
      slot.glintMeshes[i].visible = showGlints;
    }
  }

  if (state <= 0) {
    slot.crackMesh.visible = false;
    slot.shatterMesh.visible = false;
    if (slot.tintMesh) {
      slot.tintMesh.visible = true;
      if (slot.lastState !== 0) {
        (slot.tintMesh.material as THREE.MeshBasicMaterial).alphaMap = getSolidWhiteAlphaMap();
      }
    }
    slot.lastState = 0;
    slot.lastVariant = variant;
    return;
  }

  if (state >= 4) {
    slot.crackMesh.visible = false;
    slot.shatterMesh.visible = false;
    if (slot.tintMesh) {
      slot.tintMesh.visible = false;
    }
    slot.lastState = state;
    slot.lastVariant = variant;
    return;
  }

  if (state === 1) {
    if (slot.lastState !== 1 || slot.lastVariant !== variant) {
      (slot.crackMesh.material as THREE.MeshBasicMaterial).map = getCrackedGlassTexture(variant);
    }
    slot.crackMesh.visible = true;
    slot.shatterMesh.visible = false;
    if (slot.tintMesh) {
      slot.tintMesh.visible = true;
      if (slot.lastState >= 2) {
        (slot.tintMesh.material as THREE.MeshBasicMaterial).alphaMap = getSolidWhiteAlphaMap();
      }
    }
    slot.lastState = 1;
    slot.lastVariant = variant;
    return;
  }

  // state === 2 ('partial') or 3 ('heavy')
  const stage: 'partial' | 'heavy' = state === 2 ? 'partial' : 'heavy';
  if (slot.lastState !== state || slot.lastVariant !== variant) {
    (slot.shatterMesh.material as THREE.MeshBasicMaterial).map = getShatteredGlassTexture(variant, stage);
    if (slot.tintMesh) {
      (slot.tintMesh.material as THREE.MeshBasicMaterial).alphaMap = getGlassHoleAlphaMap(variant, stage);
    }
  }
  slot.crackMesh.visible = false;
  slot.shatterMesh.visible = true;
  if (slot.tintMesh) {
    slot.tintMesh.visible = true;
  }
  slot.lastState = state;
  slot.lastVariant = variant;
}

const _instDummy = new THREE.Object3D();

function makeInstancedBoxes(
  parent: THREE.Group,
  w: number,
  h: number,
  d: number,
  mat: THREE.Material,
  transforms: Array<{
    x: number;
    y: number;
    z: number;
    rx?: number;
    ry?: number;
    rz?: number;
    sx?: number;
    sy?: number;
    sz?: number;
  }>
): void {
  if (transforms.length === 0) return;
  const geo = new THREE.BoxGeometry(w, h, d);
  const inst = new THREE.InstancedMesh(geo, mat, transforms.length);
  for (let i = 0; i < transforms.length; i++) {
    const t = transforms[i];
    _instDummy.position.set(t.x, t.y, t.z);
    _instDummy.rotation.set(t.rx ?? 0, t.ry ?? 0, t.rz ?? 0);
    _instDummy.scale.set(t.sx ?? 1, t.sy ?? 1, t.sz ?? 1);
    _instDummy.updateMatrix();
    inst.setMatrixAt(i, _instDummy.matrix);
  }
  inst.instanceMatrix.needsUpdate = true;
  parent.add(inst);
}

function makeSteeringWheel(
  radius: number,
  spokeCount: 2 | 3,
  rimColor: number,
  hubColor: number,
  badgeColor: number
): THREE.Group {
  const pivot = new THREE.Group();
  const rimMat = new THREE.MeshLambertMaterial({ color: rimColor });
  const metalMat = new THREE.MeshLambertMaterial({ color: 0xb0bec5 });
  const hubMat = new THREE.MeshLambertMaterial({ color: hubColor });

  const rim = new THREE.Mesh(new THREE.TorusGeometry(radius, radius * 0.095, 7, 18), rimMat);
  pivot.add(rim);

  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.24, radius * 0.27, 0.06, 10),
    hubMat
  );
  hub.rotation.x = Math.PI / 2;
  pivot.add(hub);

  const badge = new THREE.Mesh(
    new THREE.CircleGeometry(radius * 0.11, 10),
    new THREE.MeshBasicMaterial({ color: badgeColor })
  );
  badge.position.z = 0.032;
  pivot.add(badge);

  const angles = spokeCount === 2 ? [0, Math.PI] : [0, Math.PI, -Math.PI / 2];
  angles.forEach((ang) => {
    const spoke = new THREE.Mesh(
      new THREE.BoxGeometry(radius * 0.78, radius * 0.11, 0.028),
      metalMat
    );
    spoke.position.set(Math.cos(ang) * (radius * 0.48), Math.sin(ang) * (radius * 0.48), 0);
    spoke.rotation.z = ang;
    pivot.add(spoke);
  });

  const marker = new THREE.Mesh(
    new THREE.BoxGeometry(0.03, radius * 0.2, radius * 0.2),
    new THREE.MeshBasicMaterial({ color: 0xfacc15 })
  );
  marker.position.set(0, radius, 0);
  pivot.add(marker);

  return pivot;
}

function makeGaugePanel(
  variant: 'car' | 'moto' | 'bus' | 'cng' | 'tesla',
  width: number,
  height: number
): {
  group: THREE.Group;
  needle: THREE.Object3D | null;
  warningLightMat: THREE.MeshBasicMaterial;
  clusterCrack: THREE.Mesh;
} {
  const grp = new THREE.Group();
  const housing = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.05, height + 0.05, 0.06),
    new THREE.MeshLambertMaterial({ color: 0x0f172a })
  );
  grp.add(housing);

  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.MeshBasicMaterial({ map: createGaugeClusterTexture(variant) })
  );
  screen.position.z = 0.032;
  grp.add(screen);

  const warningLightMat = new THREE.MeshBasicMaterial({ color: 0x220a0a });
  const warnDot = new THREE.Mesh(
    new THREE.CircleGeometry(Math.min(0.015, height * 0.09), 8),
    warningLightMat
  );
  warnDot.position.set(width * 0.38, height * 0.3, 0.036);
  grp.add(warnDot);

  const clusterCrack = new THREE.Mesh(
    new THREE.PlaneGeometry(width * 0.94, height * 0.94),
    new THREE.MeshBasicMaterial({
      map: getCrackedGlassTexture(),
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    })
  );
  clusterCrack.position.z = 0.04;
  clusterCrack.visible = false;
  grp.add(clusterCrack);

  let needle: THREE.Object3D | null = null;
  if (variant !== 'tesla') {
    const needlePivot = new THREE.Group();
    const nx = variant === 'cng' ? -width * 0.24 : -width * 0.22;
    needlePivot.position.set(nx, 0, 0.038);
    const blade = new THREE.Mesh(
      new THREE.BoxGeometry(0.014, height * 0.34, 0.008),
      new THREE.MeshBasicMaterial({ color: 0xef4444 })
    );
    blade.position.y = height * 0.14;
    const cap = new THREE.Mesh(
      new THREE.CircleGeometry(0.018, 8),
      new THREE.MeshBasicMaterial({ color: 0xe2e8f0 })
    );
    cap.position.z = 0.005;
    needlePivot.add(blade, cap);
    needlePivot.rotation.z = 2.1;
    grp.add(needlePivot);
    needle = needlePivot;
  }

  return { group: grp, needle, warningLightMat, clusterCrack };
}

function makeWiper(armLen: number): THREE.Group {
  const pivot = new THREE.Group();
  const armMat = new THREE.MeshLambertMaterial({ color: 0x0f172a });
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.022, armLen, 0.018), armMat);
  arm.position.y = armLen * 0.5;
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.026, armLen * 0.58, 0.024), armMat);
  blade.position.set(0.012, armLen * 0.72, 0.005);
  pivot.add(arm, blade);
  return pivot;
}

function addWindshieldFrame(
  root: THREE.Group,
  width: number,
  bottomY: number,
  topY: number,
  zPos: number,
  pillarColor: number,
  tiltX: number,
  banner?: { text: string; bg: string; fg: string },
  wipersOut?: THREE.Group[],
  centerMullion = false,
  damageOut?: CockpitDamageRefs
): void {
  const frameGrp = new THREE.Group();
  frameGrp.position.set(0, bottomY, zPos);
  frameGrp.rotation.x = tiltX;

  const h = topY - bottomY;
  const pillarMat = new THREE.MeshLambertMaterial({ color: pillarColor });

  [-1, 1].forEach((side) => {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.072, h + 0.06, 0.088), pillarMat);
    pillar.position.set(side * (width * 0.5), h * 0.5, 0);
    frameGrp.add(pillar);
  });

  const topBar = new THREE.Mesh(new THREE.BoxGeometry(width + 0.08, 0.072, 0.1), pillarMat);
  topBar.position.set(0, h, 0);
  const botBar = new THREE.Mesh(new THREE.BoxGeometry(width + 0.08, 0.065, 0.11), pillarMat);
  botBar.position.set(0, 0, 0);
  frameGrp.add(topBar, botBar);

  if (centerMullion) {
    const mid = new THREE.Mesh(new THREE.BoxGeometry(0.028, h, 0.045), pillarMat);
    mid.position.set(0, h * 0.5, 0);
    frameGrp.add(mid);
  }

  if (banner) {
    const bannerMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(width * 0.66, 0.088),
      new THREE.MeshBasicMaterial({
        map: createCabBannerTexture(banner.text, banner.bg, banner.fg),
        transparent: true,
        opacity: 0.86,
      })
    );
    bannerMesh.position.set(0, h - 0.062, 0.04);
    frameGrp.add(bannerMesh);
  }

  // Thin edge-glint strips near A-pillars instead of full-screen alpha quad (zero fill-rate lag)
  const glintMat = new THREE.MeshBasicMaterial({
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
  });
  const glintMeshes: THREE.Mesh[] = [];
  [-1, 1].forEach((side) => {
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(0.06, h - 0.12), glintMat);
    strip.position.set(side * (width * 0.5 - 0.075), h * 0.5, -0.01);
    frameGrp.add(strip);
    glintMeshes.push(strip);
  });

  // Interior windshield crack & shatter slot aligned 1:1 with exterior rotation.y = Math.PI
  const windshieldSlot = createGlassSlot(
    frameGrp,
    width * 0.94,
    h * 0.92,
    0,
    h * 0.5,
    0.015,
    Math.PI,
    { withTintPane: false, glintMeshes }
  );

  if (damageOut) {
    damageOut.windshieldFrame = frameGrp;
    damageOut.windshieldBaseRotZ = frameGrp.rotation.z;
    damageOut.windshieldSlot = windshieldSlot;
  }

  if (wipersOut) {
    const wiperLen = Math.min(0.68, h * 0.65);
    const positions = width > 1.8 ? [-width * 0.24, width * 0.22] : [0];
    positions.forEach((wx) => {
      const w = makeWiper(wiperLen);
      w.position.set(wx, 0.05, 0.03);
      w.rotation.z = 0.95;
      frameGrp.add(w);
      wipersOut.push(w);
    });
  }

  root.add(frameGrp);
}

function addRearWindowFrame(
  root: THREE.Group,
  width: number,
  bottomY: number,
  topY: number,
  zPos: number,
  pillarColor: number,
  lowerWallMat: THREE.Material,
  floorY: number,
  onSlot?: (slot: CockpitGlassSlot) => void
): void {
  const h = topY - bottomY;
  const pillarMat = new THREE.MeshLambertMaterial({ color: pillarColor });

  const lowerH = Math.max(0.25, bottomY - floorY);
  const lowerWall = new THREE.Mesh(new THREE.BoxGeometry(width + 0.1, lowerH, 0.1), lowerWallMat);
  lowerWall.position.set(0, floorY + lowerH * 0.5, zPos);
  root.add(lowerWall);

  [-1, 1].forEach((side) => {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.12, h + 0.08, 0.1), pillarMat);
    p.position.set(side * (width * 0.5 - 0.02), bottomY + h * 0.5, zPos);
    root.add(p);
  });

  const topBar = new THREE.Mesh(new THREE.BoxGeometry(width + 0.12, 0.12, 0.12), pillarMat);
  topBar.position.set(0, topY, zPos);
  const highBrake = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.05, 0.04),
    new THREE.MeshBasicMaterial({ color: 0xef4444 })
  );
  highBrake.position.set(0, topY - 0.08, zPos - 0.05);
  root.add(topBar, highBrake);

  if (onSlot) {
    const slot = createGlassSlot(
      root,
      Math.max(0.4, width - 0.16),
      Math.max(0.28, h - 0.08),
      0,
      bottomY + h * 0.5,
      zPos - 0.015,
      0,
      { withTintPane: true, tintOpacity: 0.16 }
    );
    onSlot(slot);
  }
}

function addCornerGuidePoles(
  root: THREE.Group,
  halfW: number,
  baseY: number,
  frontZ: number,
  poleH = 0.24,
  damageOut?: CockpitDamageRefs
): void {
  const rodMat = new THREE.MeshLambertMaterial({ color: 0xe2e8f0 });
  const baseMat = new THREE.MeshLambertMaterial({ color: 0x0f172a });
  const tipMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });

  ([-1, 1] as const).forEach((side) => {
    const px = side * Math.max(0.28, halfW - 0.02);
    const pivot = new THREE.Group();
    pivot.position.set(px, baseY, frontZ);

    const mount = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.022, 0.04, 8), baseMat);
    mount.position.set(0, 0.02, 0);

    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.009, poleH, 6), rodMat);
    rod.position.set(0, 0.03 + poleH * 0.5, 0);

    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 6), tipMat);
    tip.position.set(0, 0.035 + poleH, 0);

    pivot.add(mount, rod, tip);
    root.add(pivot);

    if (damageOut) {
      if (side < 0) damageOut.leftPolePivot = pivot;
      else damageOut.rightPolePivot = pivot;
    }
  });
}

function addSideMirrors(
  root: THREE.Group,
  halfW: number,
  y: number,
  z: number,
  color: number,
  options?: {
    isCoach?: boolean;
    mirrorW?: number;
    mirrorH?: number;
    armReach?: number;
    forwardSweep?: number;
  },
  damageOut?: CockpitDamageRefs
): void {
  const armMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
  const shellMat = new THREE.MeshLambertMaterial({ color });
  const glassMat = new THREE.MeshPhongMaterial({
    color: 0x64748b,
    specular: 0xe0f2fe,
    shininess: 95,
  });
  const crackMat = new THREE.MeshBasicMaterial({
    map: getCrackedGlassTexture(),
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
  });

  const isCoach = options?.isCoach ?? false;
  const mw = options?.mirrorW ?? (isCoach ? 0.17 : 0.13);
  const mh = options?.mirrorH ?? (isCoach ? 0.34 : 0.18);
  const reach = options?.armReach ?? (isCoach ? 0.22 : 0.15);
  const sweep = options?.forwardSweep ?? (isCoach ? -0.32 : 0);

  ([-1, 1] as const).forEach((side) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * halfW, y, z);

    const localMx = side * reach;
    const localMz = sweep;
    const yawAngle = side * (isCoach ? -0.28 : -0.24);

    if (isCoach) {
      const upperArm = new THREE.Mesh(new THREE.BoxGeometry(reach + 0.08, 0.026, 0.028), armMat);
      upperArm.position.set(side * reach * 0.45, mh * 0.38, sweep * 0.5);
      upperArm.rotation.y = side * (sweep !== 0 ? 0.55 : 0);

      const lowerArm = new THREE.Mesh(new THREE.BoxGeometry(reach + 0.08, 0.026, 0.028), armMat);
      lowerArm.position.set(side * reach * 0.45, -mh * 0.34, sweep * 0.5);
      lowerArm.rotation.y = side * (sweep !== 0 ? 0.55 : 0);
      pivot.add(upperArm, lowerArm);
    } else {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(reach + 0.06, 0.028, 0.032), armMat);
      arm.position.set(side * reach * 0.42, 0, sweep * 0.5);
      pivot.add(arm);
    }

    const housing = new THREE.Mesh(new THREE.BoxGeometry(mw + 0.03, mh + 0.035, 0.048), shellMat);
    housing.position.set(localMx, 0, localMz);
    housing.rotation.y = yawAngle;

    const mirrorFace = new THREE.Mesh(new THREE.PlaneGeometry(mw, mh), glassMat);
    mirrorFace.position.set(localMx, 0, localMz + 0.026);
    mirrorFace.rotation.y = yawAngle;

    const mirrorCrack = new THREE.Mesh(new THREE.PlaneGeometry(mw * 0.96, mh * 0.96), crackMat);
    mirrorCrack.position.set(localMx, 0, localMz + 0.028);
    mirrorCrack.rotation.y = yawAngle;
    mirrorCrack.visible = false;

    pivot.add(housing, mirrorFace, mirrorCrack);
    root.add(pivot);

    if (damageOut) {
      if (side < 0) {
        damageOut.leftMirrorGrp = pivot;
        damageOut.leftMirrorBasePos = pivot.position.clone();
        damageOut.leftMirrorBaseRot = pivot.rotation.clone();
        damageOut.leftMirrorCrack = mirrorCrack;
      } else {
        damageOut.rightMirrorGrp = pivot;
        damageOut.rightMirrorBasePos = pivot.position.clone();
        damageOut.rightMirrorBaseRot = pivot.rotation.clone();
        damageOut.rightMirrorCrack = mirrorCrack;
      }
    }
  });
}

function buildRickshawCockpit(): CockpitRig {
  const root = new THREE.Group();
  const steelMat = new THREE.MeshLambertMaterial({ map: getDashTrimTexture('brushed_metal') });
  const blueMat = new THREE.MeshLambertMaterial({ color: 0x1d4ed8 });
  const seatMat = new THREE.MeshLambertMaterial({ map: getInteriorLeatherTexture('dark') });
  const backrestMat = new THREE.MeshLambertMaterial({ map: getBusSeatFabricTexture('blue') });
  const deckMat = new THREE.MeshLambertMaterial({ map: getInteriorFloorTexture('diamond_plate') });
  const gripMat = new THREE.MeshLambertMaterial({ color: 0x111827 });
  const hoodMat = new THREE.MeshLambertMaterial({ map: createRickshawHoodTexture() });
  const backArtMat = new THREE.MeshBasicMaterial({
    map: createRickshawBackArtTexture(),
    side: THREE.DoubleSide,
  });

  // Front mudguard & headlamp clearly visible ahead
  const mudguard = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 0.45, 0.22, 10, 1, false, -0.9, 1.8),
    blueMat
  );
  mudguard.rotation.z = Math.PI / 2;
  mudguard.position.set(0, 0.54, -1.24);
  const headLampPod = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.22), steelMat);
  headLampPod.position.set(0, 1.12, -1.22);
  root.add(mudguard, headLampPod);

  const damageRefs: CockpitDamageRefs = {
    frontCrumpleParts: [
      { obj: mudguard, basePos: mudguard.position.clone(), baseRot: mudguard.rotation.clone(), weight: 1.1 },
      { obj: headLampPod, basePos: headLampPod.position.clone(), baseRot: headLampPod.rotation.clone(), weight: 1.0 },
    ],
  };

  // Turning handlebar assembly pushed ergonomically forward
  const steeringPivot = new THREE.Group();
  steeringPivot.position.set(0, 1.38, -0.88);

  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.52, 6), steelMat);
  stem.position.set(0, -0.24, -0.06);
  stem.rotation.x = 0.22;

  const crossBar = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.86, 6), steelMat);
  crossBar.rotation.z = Math.PI / 2;

  const mirrorGlassMat = new THREE.MeshPhongMaterial({
    color: 0x64748b,
    specular: 0xe0f2fe,
    shininess: 95,
  });
  [-0.38, 0.38].forEach((gx) => {
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.18, 6), gripMat);
    grip.rotation.z = Math.PI / 2;
    grip.position.set(gx, 0, 0.02);
    const brakeLever = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.015, 0.02), steelMat);
    brakeLever.position.set(gx * 0.84, -0.015, -0.035);

    const mirrorGrp = new THREE.Group();
    mirrorGrp.position.set(gx * 0.92, 0, -0.02);
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.17, 6), steelMat);
    stalk.position.set(0, 0.09, 0);
    stalk.rotation.z = gx > 0 ? -0.28 : 0.28;
    const mHousing = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.085, 0.03), gripMat);
    mHousing.position.set(gx * 0.16, 0.17, -0.01);
    mHousing.rotation.y = gx > 0 ? -0.22 : 0.22;
    const mFace = new THREE.Mesh(new THREE.PlaneGeometry(0.105, 0.07), mirrorGlassMat);
    mFace.position.set(gx * 0.16, 0.17, 0.007);
    mFace.rotation.y = gx > 0 ? -0.22 : 0.22;
    const mCrack = new THREE.Mesh(
      new THREE.PlaneGeometry(0.105, 0.07),
      new THREE.MeshBasicMaterial({ map: getCrackedGlassTexture(), transparent: true, opacity: 0.9, depthWrite: false })
    );
    mCrack.position.set(gx * 0.16, 0.17, 0.009);
    mCrack.rotation.y = gx > 0 ? -0.22 : 0.22;
    mCrack.visible = false;
    mirrorGrp.add(stalk, mHousing, mFace, mCrack);
    if (gx < 0) {
      damageRefs.leftMirrorGrp = mirrorGrp;
      damageRefs.leftMirrorBasePos = mirrorGrp.position.clone();
      damageRefs.leftMirrorBaseRot = mirrorGrp.rotation.clone();
      damageRefs.leftMirrorCrack = mCrack;
    } else {
      damageRefs.rightMirrorGrp = mirrorGrp;
      damageRefs.rightMirrorBasePos = mirrorGrp.position.clone();
      damageRefs.rightMirrorBaseRot = mirrorGrp.rotation.clone();
      damageRefs.rightMirrorCrack = mCrack;
    }
    steeringPivot.add(grip, brakeLever, mirrorGrp);
  });

  const bell = new THREE.Mesh(
    new THREE.SphereGeometry(0.042, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.55),
    new THREE.MeshLambertMaterial({ color: 0xfacc15 })
  );
  bell.position.set(0.24, 0.035, 0.01);
  const gamchaKnot = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.1, 0.08),
    new THREE.MeshLambertMaterial({ color: 0xdc2626 })
  );
  gamchaKnot.position.set(-0.08, -0.04, 0.03);

  const meter = makeGaugePanel('tesla', 0.24, 0.1);
  meter.group.position.set(0, 0.06, -0.02);
  meter.group.rotation.x = -0.55;
  damageRefs.warningLightMat = meter.warningLightMat;
  damageRefs.clusterCrack = meter.clusterCrack;

  steeringPivot.add(stem, crossBar, bell, gamchaKnot, meter.group);
  root.add(steeringPivot);

  // Subtle front axle-width corner poles matching real 1.52m rickshaw width
  addCornerGuidePoles(root, 0.76, 0.58, -1.08, 0.24, damageRefs);

  // Driver footboard (diamond-plate!), chassis rail & saddle beneath driver
  const deck = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.14, 2.2), deckMat);
  deck.position.set(0, 0.52, 0.14);
  const saddlePost = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.45, 6), steelMat);
  saddlePost.position.set(0, 0.82, -0.18);
  const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.09, 0.36), seatMat);
  saddle.position.set(0, 1.06, -0.18);
  root.add(deck, saddlePost, saddle);

  // Full Passenger Cabin behind driver: textured upholstery seat, side walls, iconic colorful hood & back art!
  [-0.72, 0.72].forEach((sx) => {
    const sideWall = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.72, 1.38), blueMat);
    sideWall.position.set(sx, 0.95, 0.56);
    const armRest = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 0.88), seatMat);
    armRest.position.set(sx, 1.32, 0.58);
    const frontHoodPost = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.05, 6), steelMat);
    frontHoodPost.position.set(sx, 1.78, -0.08);
    frontHoodPost.rotation.x = 0.28;
    const rearHoodPost = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.98, 6), steelMat);
    rearHoodPost.position.set(sx, 1.72, 1.16);
    root.add(sideWall, armRest, frontHoodPost, rearHoodPost);
  });

  const passSeat = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.24, 0.8), backrestMat);
  passSeat.position.set(0, 0.95, 0.58);
  const passBackrest = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.78, 0.16), backrestMat);
  passBackrest.position.set(0, 1.32, 0.98);
  root.add(passSeat, passBackrest);

  // Rickshaw floral hood roof & rear curtain visible when looking up/back
  const hoodTop = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.1, 1.36), hoodMat);
  hoodTop.position.set(0, 2.22, 0.56);
  const hoodBack = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.92, 0.08), hoodMat);
  hoodBack.position.set(0, 1.74, 1.22);
  const innerBackArt = new THREE.Mesh(new THREE.PlaneGeometry(1.36, 1.1), backArtMat);
  innerBackArt.position.set(0, 1.46, 1.15);
  innerBackArt.rotation.y = Math.PI;
  root.add(hoodTop, hoodBack, innerBackArt);

  // Bamboo/steel inner hood ribs
  [-0.02, 0.35, 0.74, 1.12].forEach((rz) => {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.035, 0.035), steelMat);
    rib.position.set(0, 2.15, rz);
    root.add(rib);
  });

  const seats: VehicleSeat[] = [
    {
      id: 'driver',
      label: 'চালক সিট',
      shortLabel: 'চালক',
      isDriver: true,
      eyeLocal: [0, 1.84, -0.06],
      lookLocal: [0, 1.48, -18],
    },
    {
      id: 'passenger',
      label: 'যাত্রী সিট',
      shortLabel: 'যাত্রী',
      isDriver: false,
      eyeLocal: [0, 1.72, 0.62],
      lookLocal: [0, 1.54, -18],
    },
  ];

  return {
    root,
    eyeLocal: new THREE.Vector3(...seats[0].eyeLocal),
    lookLocal: new THREE.Vector3(...seats[0].lookLocal),
    seats,
    steeringPivot,
    steerMode: 'bar',
    steerTiltX: 0,
    steerMult: 0.45,
    speedNeedle: null,
    wipers: [],
    damageRefs,
  };
}

function buildMotoCockpit(): CockpitRig {
  const root = new THREE.Group();
  const darkMat = new THREE.MeshLambertMaterial({ map: getDashTrimTexture('carbon') });
  const seatMat = new THREE.MeshLambertMaterial({ map: getInteriorLeatherTexture('dark') });
  const tankMat = new THREE.MeshPhongMaterial({ color: 0xdc2626, specular: 0xfef2f2, shininess: 90 });
  const chromeMat = new THREE.MeshLambertMaterial({ map: getDashTrimTexture('brushed_metal') });

  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.36, 1.45), darkMat);
  frame.position.set(0, 0.62, 0.1);
  const tank = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.24, 0.54), tankMat);
  tank.position.set(0, 0.94, -0.22);
  const tankPad = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, 0.22), darkMat);
  tankPad.position.set(0, 1.05, -0.06);
  const fuelCap = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.03, 10), chromeMat);
  fuelCap.position.set(0, 1.07, -0.24);

  // Rider & pillion stepped saddle behind driver + tail cowl & grab rail
  const riderSeat = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.1, 0.44), seatMat);
  riderSeat.position.set(0, 0.84, 0.18);
  const pillionSeat = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, 0.44), seatMat);
  pillionSeat.position.set(0, 0.94, 0.56);
  const grabRail = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.022, 6, 12, Math.PI), chromeMat);
  grabRail.rotation.x = Math.PI / 2;
  grabRail.rotation.z = Math.PI;
  grabRail.position.set(0, 0.98, 0.78);
  const tailCowl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.24), tankMat);
  tailCowl.position.set(0, 0.88, 0.84);
  const tailLight = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.07, 0.04),
    new THREE.MeshBasicMaterial({ color: 0xef4444 })
  );
  tailLight.position.set(0, 0.88, 0.96);
  root.add(frame, tank, tankPad, fuelCap, riderSeat, pillionSeat, grabRail, tailCowl, tailLight);

  const damageRefs: CockpitDamageRefs = {
    frontCrumpleParts: [],
  };
  const steeringPivot = new THREE.Group();
  steeringPivot.position.set(0, 1.15, -0.58);

  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.78, 6), chromeMat);
  bar.rotation.z = Math.PI / 2;
  steeringPivot.add(bar);

  const mirrorGlassMat = new THREE.MeshPhongMaterial({
    color: 0x64748b,
    specular: 0xe0f2fe,
    shininess: 95,
  });
  [-0.34, 0.34].forEach((gx) => {
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.16, 6), darkMat);
    grip.rotation.z = Math.PI / 2;
    grip.position.set(gx, 0, 0.02);

    const lever = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.016, 0.02), chromeMat);
    lever.position.set(gx * 0.82, -0.01, -0.045);

    const mirrorGrp = new THREE.Group();
    mirrorGrp.position.set(gx * 0.85, 0, -0.02);
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.18, 5), darkMat);
    stalk.position.set(0, 0.1, 0);
    stalk.rotation.z = gx > 0 ? -0.35 : 0.35;

    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.085, 0.03), darkMat);
    mirror.position.set(gx * 0.2, 0.19, 0);
    mirror.rotation.y = gx > 0 ? -0.2 : 0.2;
    const mirrorFace = new THREE.Mesh(new THREE.PlaneGeometry(0.125, 0.07), mirrorGlassMat);
    mirrorFace.position.set(gx * 0.2, 0.19, 0.017);
    mirrorFace.rotation.y = gx > 0 ? -0.2 : 0.2;
    const mCrack = new THREE.Mesh(
      new THREE.PlaneGeometry(0.125, 0.07),
      new THREE.MeshBasicMaterial({ map: getCrackedGlassTexture(), transparent: true, opacity: 0.9, depthWrite: false })
    );
    mCrack.position.set(gx * 0.2, 0.19, 0.019);
    mCrack.rotation.y = gx > 0 ? -0.2 : 0.2;
    mCrack.visible = false;
    mirrorGrp.add(stalk, mirror, mirrorFace, mCrack);
    if (gx < 0) {
      damageRefs.leftMirrorGrp = mirrorGrp;
      damageRefs.leftMirrorBasePos = mirrorGrp.position.clone();
      damageRefs.leftMirrorBaseRot = mirrorGrp.rotation.clone();
      damageRefs.leftMirrorCrack = mCrack;
    } else {
      damageRefs.rightMirrorGrp = mirrorGrp;
      damageRefs.rightMirrorBasePos = mirrorGrp.position.clone();
      damageRefs.rightMirrorBaseRot = mirrorGrp.rotation.clone();
      damageRefs.rightMirrorCrack = mCrack;
    }
    steeringPivot.add(grip, lever, mirrorGrp);
  });

  const cluster = makeGaugePanel('moto', 0.28, 0.11);
  cluster.group.position.set(0, 0.08, -0.09);
  cluster.group.rotation.x = -0.62;
  damageRefs.warningLightMat = cluster.warningLightMat;
  damageRefs.clusterCrack = cluster.clusterCrack;
  steeringPivot.add(cluster.group);

  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.1, 0.02), darkMat);
  visor.position.set(0, 0.14, -0.17);
  visor.rotation.x = -0.6;
  steeringPivot.add(visor);
  damageRefs.frontCrumpleParts.push({
    obj: visor,
    basePos: visor.position.clone(),
    baseRot: visor.rotation.clone(),
    weight: 1.0,
  });

  root.add(steeringPivot);

  const seats: VehicleSeat[] = [
    {
      id: 'driver',
      label: 'রাইডার সিট',
      shortLabel: 'রাইডার',
      isDriver: true,
      eyeLocal: [0, 1.54, 0.16],
      lookLocal: [0, 1.3, -18],
    },
    {
      id: 'pillion',
      label: 'পিছনের পিলিয়ন',
      shortLabel: 'পিছনে',
      isDriver: false,
      eyeLocal: [0, 1.62, 0.56],
      lookLocal: [0, 1.38, -18],
    },
  ];

  return {
    root,
    eyeLocal: new THREE.Vector3(...seats[0].eyeLocal),
    lookLocal: new THREE.Vector3(...seats[0].lookLocal),
    seats,
    steeringPivot,
    steerMode: 'bar',
    steerTiltX: 0,
    steerMult: 0.48,
    speedNeedle: cluster.needle,
    wipers: [],
    damageRefs,
  };
}

function buildCNGCockpit(): CockpitRig {
  const root = new THREE.Group();
  const greenMat = new THREE.MeshLambertMaterial({ color: 0x15803d });
  const yellowMat = new THREE.MeshLambertMaterial({ color: 0xfacc15 });
  const dashMat = new THREE.MeshLambertMaterial({ map: getDashTrimTexture('carbon') });
  const rexineMat = new THREE.MeshLambertMaterial({ map: getInteriorLeatherTexture('dark') });
  const floorMat = new THREE.MeshLambertMaterial({ map: getInteriorFloorTexture('diamond_plate') });
  const chromeMat = new THREE.MeshLambertMaterial({ map: getDashTrimTexture('brushed_metal') });

  // Front cowl & textured dashboard matched to real 1.42m CNG body width
  const cowl = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.46, 0.52), greenMat);
  cowl.position.set(0, 0.9, -1.04);
  const dashTop = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.08, 0.36), dashMat);
  dashTop.position.set(0, 1.14, -0.96);
  const switchBox = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.06, 0.14), chromeMat);
  switchBox.position.set(0.36, 1.18, -0.94);
  root.add(cowl, dashTop, switchBox);

  const damageRefs: CockpitDamageRefs = {
    frontCrumpleParts: [
      { obj: cowl, basePos: cowl.position.clone(), baseRot: cowl.rotation.clone(), weight: 0.9 },
      { obj: dashTop, basePos: dashTop.position.clone(), baseRot: dashTop.rotation.clone(), weight: 0.5 },
    ],
  };

  // Full CNG diamond-plate floor & canvas roof
  const floor = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.1, 2.28), floorMat);
  floor.position.set(0, 0.52, 0.04);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.08, 2.3), rexineMat);
  roof.position.set(0, 1.96, 0.02);
  root.add(floor, roof);

  // Roof ribs
  [-0.55, 0.0, 0.55, 1.05].forEach((rz) => {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.04, 0.04), chromeMat);
    rib.position.set(0, 1.91, rz);
    root.add(rib);
  });

  // Side lower green panels, B/C pillars & protective steel grill rods
  [-0.71, 0.71].forEach((sx) => {
    const sideLower = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.55, 2.24), greenMat);
    sideLower.position.set(sx, 0.82, 0.04);
    const bPillar = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.9, 0.09), rexineMat);
    bPillar.position.set(sx, 1.5, 0.28);
    const cPillar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.9, 0.14), rexineMat);
    cPillar.position.set(sx, 1.5, 1.1);
    const grillBar1 = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.35, 6), chromeMat);
    grillBar1.rotation.x = Math.PI / 2;
    grillBar1.position.set(sx * 0.98, 1.24, 0.42);
    const grillBar2 = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.35, 6), chromeMat);
    grillBar2.rotation.x = Math.PI / 2;
    grillBar2.position.set(sx * 0.98, 1.42, 0.42);
    root.add(sideLower, bPillar, cPillar, grillBar1, grillBar2);
  });

  // Driver seat cushion (textured stitched leather) & partition rod with CNG fare meter
  const driverSeat = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.14, 0.44), rexineMat);
  driverSeat.position.set(0, 0.88, 0.02);
  const driverBack = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.36, 0.09), rexineMat);
  driverBack.position.set(0, 1.08, 0.24);
  const partPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.36, 6), yellowMat);
  partPipe.rotation.z = Math.PI / 2;
  partPipe.position.set(0, 1.26, 0.28);
  const fareMeter = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.12, 0.08),
    new THREE.MeshBasicMaterial({ color: 0x065f46 })
  );
  fareMeter.position.set(-0.44, 1.32, -0.78);
  root.add(driverSeat, driverBack, partPipe, fareMeter);

  // Rear passenger bench seat, backrest & rear canvas window frame
  const passBench = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.24, 0.56), rexineMat);
  passBench.position.set(0, 0.88, 0.78);
  const passBack = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.52, 0.14), rexineMat);
  passBack.position.set(0, 1.18, 1.06);
  const rearUpper = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.2, 0.08), rexineMat);
  rearUpper.position.set(0, 1.88, 1.14);
  root.add(passBench, passBack, rearUpper);

  // Turning handlebar
  const steeringPivot = new THREE.Group();
  steeringPivot.position.set(0, 1.19, -0.74);
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.76, 6), chromeMat);
  bar.rotation.z = Math.PI / 2;
  steeringPivot.add(bar);

  [-0.32, 0.32].forEach((gx) => {
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.16, 6), dashMat);
    grip.rotation.z = Math.PI / 2;
    grip.position.set(gx, 0, 0.02);
    steeringPivot.add(grip);
  });

  const hornBtn = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.04, 0.03, 8),
    new THREE.MeshBasicMaterial({ color: 0xef4444 })
  );
  hornBtn.position.set(0, 0.025, 0.01);
  steeringPivot.add(hornBtn);
  root.add(steeringPivot);

  const cluster = makeGaugePanel('cng', 0.42, 0.16);
  cluster.group.position.set(0, 1.23, -0.9);
  cluster.group.rotation.x = -0.35;
  damageRefs.warningLightMat = cluster.warningLightMat;
  damageRefs.clusterCrack = cluster.clusterCrack;
  root.add(cluster.group);

  const wipers: THREE.Group[] = [];
  addWindshieldFrame(
    root,
    1.36,
    1.16,
    1.94,
    -1.14,
    0x15803d,
    0.22,
    { text: 'মা-বাবার দোয়া · যশোর CNG', bg: '#facc15', fg: '#15803d' },
    wipers,
    false,
    damageRefs
  );
  addSideMirrors(
    root,
    0.71,
    1.48,
    -1.04,
    0x111827,
    {
      mirrorW: 0.12,
      mirrorH: 0.17,
      armReach: 0.12,
      forwardSweep: -0.08,
    },
    damageRefs
  );
  addCornerGuidePoles(root, 0.71, 1.06, -1.18, 0.18, damageRefs);

  const seats: VehicleSeat[] = [
    {
      id: 'driver',
      label: 'ড্রাইভার সিট',
      shortLabel: 'ড্রাইভার',
      isDriver: true,
      eyeLocal: [0, 1.58, 0.0],
      lookLocal: [0, 1.35, -18],
    },
    {
      id: 'rear_left',
      label: 'পিছনের বাম সিট',
      shortLabel: 'পিছনে বাম',
      isDriver: false,
      eyeLocal: [-0.34, 1.52, 0.76],
      lookLocal: [-0.28, 1.36, -18],
    },
    {
      id: 'rear_right',
      label: 'পিছনের ডান সিট',
      shortLabel: 'পিছনে ডান',
      isDriver: false,
      eyeLocal: [0.34, 1.52, 0.76],
      lookLocal: [0.28, 1.36, -18],
    },
  ];

  return {
    root,
    eyeLocal: new THREE.Vector3(...seats[0].eyeLocal),
    lookLocal: new THREE.Vector3(...seats[0].lookLocal),
    seats,
    steeringPivot,
    steerMode: 'bar',
    steerTiltX: 0,
    steerMult: 0.42,
    speedNeedle: cluster.needle,
    wipers,
    damageRefs,
  };
}

function buildCarCockpit(isVip: boolean): CockpitRig {
  const root = new THREE.Group();
  const halfW = isVip ? 0.94 : 0.88;
  const cabTopY = isVip ? 1.78 : 1.7;

  const dashMat = new THREE.MeshLambertMaterial({ color: 0x181c24 });
  const trimMat = new THREE.MeshLambertMaterial({
    map: getDashTrimTexture(isVip ? 'woodgrain' : 'carbon'),
  });
  const metalMat = new THREE.MeshLambertMaterial({ map: getDashTrimTexture('brushed_metal') });
  const hoodMat = new THREE.MeshPhongMaterial({
    color: isVip ? 0x0f172a : 0x475569,
    specular: 0xe2e8f0,
    shininess: 85,
  });
  const seatMat = new THREE.MeshLambertMaterial({
    map: getInteriorLeatherTexture(isVip ? 'vip_quilted' : 'dark'),
  });
  const floorMat = new THREE.MeshLambertMaterial({ map: getInteriorFloorTexture('carpet') });
  const pillarMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
  const roofMat = new THREE.MeshLambertMaterial({ color: isVip ? 0x2a2420 : 0x334155 });

  // Visible sculpted front hood matching real car outer width & front bumper edge
  const hoodLen = isVip ? 1.24 : 1.14;
  const hoodCenterZ = isVip ? -1.54 : -1.46;
  const hood = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2, 0.12, hoodLen), hoodMat);
  hood.position.set(0, 0.93, hoodCenterZ);
  const hoodRidge = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.025, hoodLen - 0.12), hoodMat);
  hoodRidge.position.set(0, 1.0, hoodCenterZ);
  root.add(hood, hoodRidge);
  const damageRefs: CockpitDamageRefs = {
    frontCrumpleParts: [
      { obj: hood, basePos: hood.position.clone(), baseRot: hood.rotation.clone(), weight: 1.0, isHoodPop: true },
      { obj: hoodRidge, basePos: hoodRidge.position.clone(), baseRot: hoodRidge.rotation.clone(), weight: 1.0, isHoodPop: true },
    ],
  };
  [-1, 1].forEach((side) => {
    const fenderCrease = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.032, hoodLen - 0.08),
      hoodMat
    );
    fenderCrease.position.set(side * (halfW - 0.05), 1.0, hoodCenterZ);
    root.add(fenderCrease);
    damageRefs.frontCrumpleParts.push({
      obj: fenderCrease,
      basePos: fenderCrease.position.clone(),
      baseRot: fenderCrease.rotation.clone(),
      weight: 0.85,
    });
  });

  // Dashboard, woodgrain/carbon trim, slatted AC vents, infotainment screen & center armrest console
  const dashMain = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2, 0.44, 0.52), dashMat);
  dashMain.position.set(0, 0.92, -0.74);
  const dashTrim = new THREE.Mesh(new THREE.BoxGeometry(halfW * 1.94, 0.065, 0.045), trimMat);
  dashTrim.position.set(0, 1.02, -0.47);
  const centerConsole = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.48, 0.98), dashMat);
  centerConsole.position.set(0, 0.68, -0.32);
  const consoleTop = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.03, 0.88), trimMat);
  consoleTop.position.set(0, 0.93, -0.3);
  const centerArmrest = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.1, 0.38), seatMat);
  centerArmrest.position.set(0, 0.96, 0.24);
  const cupHolder = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.05, 0.03, 10), metalMat);
  cupHolder.position.set(0, 0.945, -0.02);
  const gearBoot = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.07, 0.08, 8), dashMat);
  gearBoot.position.set(0, 0.96, -0.25);
  const gearShifter = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.14, 8), metalMat);
  gearShifter.position.set(0, 1.04, -0.25);
  const infotain = new THREE.Mesh(
    new THREE.PlaneGeometry(0.28, 0.17),
    new THREE.MeshBasicMaterial({ map: getInfotainmentTexture(isVip) })
  );
  infotain.position.set(0, 1.04, -0.468);

  // Slatted AC vents on left, center-left, center-right, right
  const ventMat = new THREE.MeshLambertMaterial({ color: 0x090d14 });
  [-halfW * 0.72, -0.18, 0.18, halfW * 0.72].forEach((vx) => {
    const vent = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.075, 0.03), ventMat);
    vent.position.set(vx, 1.05, -0.468);
    const ventRing = new THREE.Mesh(new THREE.BoxGeometry(0.155, 0.085, 0.02), metalMat);
    ventRing.position.set(vx, 1.05, -0.472);
    root.add(ventRing, vent);
  });

  // Metallic foot pedals in driver footwell
  const brakePedal = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.07, 0.02), metalMat);
  brakePedal.position.set(0.32, 0.62, -0.78);
  brakePedal.rotation.x = -0.45;
  const gasPedal = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.12, 0.02), metalMat);
  gasPedal.position.set(0.45, 0.62, -0.78);
  gasPedal.rotation.x = -0.45;

  root.add(
    dashMain,
    dashTrim,
    centerConsole,
    consoleTop,
    centerArmrest,
    cupHolder,
    gearBoot,
    gearShifter,
    infotain,
    brakePedal,
    gasPedal
  );

  // Full cabin carpeted floor, roof headliner, sun visors & glossy rear-view mirror
  const floor = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2, 0.08, 2.3), floorMat);
  floor.position.set(0, 0.48, 0.25);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(halfW * 1.94, 0.08, 2.26), roofMat);
  roof.position.set(0, cabTopY, 0.24);
  const domeLightMat = new THREE.MeshBasicMaterial({ color: 0xfef3c7 });
  const domeLight = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.025, 0.12),
    domeLightMat
  );
  domeLight.position.set(0, cabTopY - 0.04, 0.25);
  damageRefs.domeLightMat = domeLightMat;
  damageRefs.domeBaseColor = 0xfef3c7;

  const rearMirrorHousing = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.056, 0.035), dashMat);
  rearMirrorHousing.position.set(0, cabTopY - 0.105, -0.58);
  const rearMirrorMat = new THREE.MeshPhongMaterial({
    color: 0x64748b,
    specular: 0xe0f2fe,
    shininess: 95,
  });
  const rearMirrorGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.185, 0.042), rearMirrorMat);
  rearMirrorGlass.position.set(0, cabTopY - 0.105, -0.561);

  [-0.34, 0.34].forEach((vx) => {
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.11, 0.02), roofMat);
    visor.position.set(vx, cabTopY - 0.09, -0.68);
    visor.rotation.x = 0.24;
    root.add(visor);
  });
  root.add(floor, roof, domeLight, rearMirrorHousing, rearMirrorGlass);

  // Detailed door cards with leather insert, wood/carbon trim, speaker grille, chrome handle & B/C-pillar seatbelts
  [-1, 1].forEach((side) => {
    const sx = side * halfW;
    const doorLower = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.58, 2.24), dashMat);
    doorLower.position.set(sx, 0.78, 0.25);
    const doorInsert = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.28, 1.65), seatMat);
    doorInsert.position.set(sx - side * 0.045, 0.85, 0.25);
    const armrest = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.07, 0.95), trimMat);
    armrest.position.set(sx * 0.95, 0.92, 0.05);
    const doorHandle = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.14), metalMat);
    doorHandle.position.set(sx - side * 0.05, 1.0, -0.2);
    const speaker = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.02, 12), ventMat);
    speaker.rotation.z = Math.PI / 2;
    speaker.position.set(sx - side * 0.05, 0.66, -0.32);

    const bPillar = new THREE.Mesh(new THREE.BoxGeometry(0.1, cabTopY - 1.02, 0.14), pillarMat);
    bPillar.position.set(sx, (cabTopY + 1.02) * 0.5, 0.44);
    const cPillar = new THREE.Mesh(new THREE.BoxGeometry(0.12, cabTopY - 1.02, 0.24), pillarMat);
    cPillar.position.set(sx, (cabTopY + 1.02) * 0.5, 1.24);
    root.add(doorLower, doorInsert, armrest, doorHandle, speaker, bPillar, cPillar);
  });

  // Sculpted bolstered driver & front passenger seats
  const driverX = 0.36;
  [driverX, -driverX].forEach((seatX, idx) => {
    const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.14, 0.52), seatMat);
    cushion.position.set(seatX, 0.72, 0.22);
    const back = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, idx === 0 ? 0.44 : 0.56, 0.12),
      seatMat
    );
    back.position.set(seatX, idx === 0 ? 0.98 : 1.04, 0.46);
    back.rotation.x = 0.12;
    root.add(cushion, back);
    if (idx === 1) {
      const passHead = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.18, 0.1), seatMat);
      passHead.position.set(seatX, 1.38, 0.5);
      root.add(passHead);
    }
  });

  // Rear passenger bench seat, headrests & rear parcel shelf
  const rearCushion = new THREE.Mesh(new THREE.BoxGeometry(halfW * 1.78, 0.2, 0.54), seatMat);
  rearCushion.position.set(0, 0.74, 0.95);
  const rearBack = new THREE.Mesh(new THREE.BoxGeometry(halfW * 1.76, 0.54, 0.14), seatMat);
  rearBack.position.set(0, 1.04, 1.22);
  rearBack.rotation.x = 0.15;
  const parcelShelf = new THREE.Mesh(new THREE.BoxGeometry(halfW * 1.76, 0.06, 0.3), dashMat);
  parcelShelf.position.set(0, 1.12, 1.34);
  root.add(rearCushion, rearBack, parcelShelf);

  [-0.42, 0.42].forEach((hx) => {
    const rHead = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.1), seatMat);
    rHead.position.set(hx, 1.34, 1.26);
    root.add(rHead);
  });

  // Side window glass slots (front & rear door bays per side) synced 1:1 with exterior glass
  const leftWindowSlots: CockpitGlassSlot[] = [];
  const rightWindowSlots: CockpitGlassSlot[] = [];
  damageRefs.leftWindowSlots = leftWindowSlots;
  damageRefs.rightWindowSlots = rightWindowSlots;
  const carWinH = Math.max(0.32, cabTopY - 1.12);
  const carWinY = 1.08 + carWinH * 0.5;
  ([-1, 1] as const).forEach((side) => {
    const gx = side * (halfW - 0.03);
    const rotY = side > 0 ? Math.PI / 2 : -Math.PI / 2;
    const frontSlot = createGlassSlot(root, 0.94, carWinH, gx, carWinY, -0.12, rotY, {
      withTintPane: true,
      tintOpacity: isVip ? 0.24 : 0.18,
    });
    const rearSlot = createGlassSlot(root, 0.62, carWinH, gx, carWinY, 0.82, rotY, {
      withTintPane: true,
      tintOpacity: isVip ? 0.24 : 0.18,
    });
    if (side < 0) {
      leftWindowSlots.push(frontSlot, rearSlot);
    } else {
      rightWindowSlots.push(frontSlot, rearSlot);
    }
  });

  addRearWindowFrame(
    root,
    halfW * 1.82,
    1.12,
    cabTopY - 0.04,
    1.38,
    0x1e293b,
    dashMat,
    0.52,
    (slot) => {
      damageRefs.rearGlassSlot = slot;
    }
  );

  // Instrument cluster & Steering wheel
  const cluster = makeGaugePanel('car', 0.42, 0.15);
  cluster.group.position.set(driverX, 1.06, -0.64);
  cluster.group.rotation.x = -0.22;
  damageRefs.warningLightMat = cluster.warningLightMat;
  damageRefs.clusterCrack = cluster.clusterCrack;
  root.add(cluster.group);

  const steeringPivot = makeSteeringWheel(
    0.185,
    3,
    0x0f172a,
    0x1e293b,
    isVip ? 0xef4444 : 0x38bdf8
  );
  steeringPivot.position.set(driverX, 1.02, -0.34);
  steeringPivot.rotation.x = -0.38;
  root.add(steeringPivot);

  if (isVip) {
    const sirenBox = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.06, 0.08),
      new THREE.MeshBasicMaterial({ color: 0x3b82f6 })
    );
    sirenBox.position.set(0.06, 1.16, -0.62);
    root.add(sirenBox);
  }

  const wipers: THREE.Group[] = [];
  addWindshieldFrame(
    root,
    halfW * 1.92,
    1.08,
    cabTopY - 0.02,
    -0.88,
    0x1e293b,
    0.42,
    isVip ? { text: 'VIP ESCORT · DHAKA METRO', bg: '#0f172a', fg: '#facc15' } : undefined,
    wipers,
    false,
    damageRefs
  );
  addSideMirrors(
    root,
    halfW + 0.02,
    1.18,
    -0.72,
    isVip ? 0x0f172a : 0x475569,
    {
      mirrorW: 0.14,
      mirrorH: 0.11,
      armReach: 0.13,
      forwardSweep: -0.06,
    },
    damageRefs
  );
  addCornerGuidePoles(root, halfW, 0.96, isVip ? -2.1 : -1.98, 0.16, damageRefs);

  const seats: VehicleSeat[] = [
    {
      id: 'driver',
      label: 'ড্রাইভার সিট',
      shortLabel: 'ড্রাইভার',
      isDriver: true,
      eyeLocal: [driverX, 1.44, 0.09],
      lookLocal: [driverX * 0.55, 1.29, -20],
    },
    {
      id: 'front_left',
      label: 'সামনের যাত্রী সিট',
      shortLabel: 'সামনে বাম',
      isDriver: false,
      eyeLocal: [-driverX, 1.38, 0.22],
      lookLocal: [-driverX * 0.65, 1.21, -20],
    },
    {
      id: 'rear_left',
      label: 'পিছনের বাম সিট',
      shortLabel: 'পিছনে বাম',
      isDriver: false,
      eyeLocal: [-0.42, 1.34, 0.92],
      lookLocal: [-0.36, 1.22, -20],
    },
    {
      id: 'rear_right',
      label: 'পিছনের ডান সিট',
      shortLabel: 'পিছনে ডান',
      isDriver: false,
      eyeLocal: [0.42, 1.34, 0.92],
      lookLocal: [0.36, 1.22, -20],
    },
  ];

  return {
    root,
    eyeLocal: new THREE.Vector3(...seats[0].eyeLocal),
    lookLocal: new THREE.Vector3(...seats[0].lookLocal),
    seats,
    steeringPivot,
    steerMode: 'wheel',
    steerTiltX: -0.38,
    steerMult: 2.3,
    speedNeedle: cluster.needle,
    wipers,
    damageRefs,
  };
}

function buildBusOrTruckCockpit(
  kind: 'bus_local' | 'bus_blue' | 'bus_dd' | 'truck'
): CockpitRig {
  const root = new THREE.Group();
  const isTruck = kind === 'truck';
  const isDD = kind === 'bus_dd';
  const isLocal = kind === 'bus_local';

  const cabColor = isTruck
    ? 0xd97706
    : isDD
      ? 0xb91c1c
      : isLocal
        ? 0x0b3b9c
        : 0x06a7e2;

  const wallInteriorColor = isTruck
    ? 0x78350f
    : isDD
      ? 0xd6cfc2
      : isLocal
        ? 0xdbeafe
        : 0xdbeafe;

  const busVariant: 'blue' | 'dd' | 'local' = isDD ? 'dd' : isLocal ? 'local' : 'blue';

  const dashMat = new THREE.MeshLambertMaterial({ map: getDashTrimTexture('carbon') });
  const bodyPaintMat = new THREE.MeshLambertMaterial({ color: cabColor });
  const wallMat = isTruck
    ? new THREE.MeshLambertMaterial({ map: getDashTrimTexture('truck_art') })
    : new THREE.MeshLambertMaterial({ map: getBusInteriorWallTexture(busVariant) });
  const ceilingMat = new THREE.MeshLambertMaterial({ color: 0xe2e8f0 });
  const floorMat = new THREE.MeshLambertMaterial({ map: getInteriorFloorTexture('rubber_bus') });
  const stepPlateMat = new THREE.MeshLambertMaterial({
    map: getInteriorFloorTexture('diamond_plate'),
  });
  const aisleMat = new THREE.MeshLambertMaterial({ color: 0x334155 });
  const seatMat = new THREE.MeshLambertMaterial({
    map: isTruck ? getInteriorLeatherTexture('tan') : getBusSeatFabricTexture(busVariant),
  });
  const drvSeatMat = new THREE.MeshLambertMaterial({
    map: getInteriorLeatherTexture(isTruck ? 'tan' : 'dark'),
  });
  const frameMat = new THREE.MeshLambertMaterial({ color: 0x475569 });
  const chromeMat = new THREE.MeshLambertMaterial({ map: getDashTrimTexture('brushed_metal') });
  const poleMat = new THREE.MeshLambertMaterial({ color: isDD ? 0xfacc15 : 0xcbd5e1 });
  const glassPaneMat = new THREE.MeshBasicMaterial({
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.25,
    depthWrite: false,
  });

  const cabW = isTruck ? 2.44 : isDD ? 2.76 : isLocal ? 2.58 : 2.66;
  const halfW = cabW * 0.5;
  const dashY = isTruck ? 1.82 : isDD ? 1.82 : 1.9;
  const glassZ = isTruck ? -3.68 : isDD ? -4.44 : isLocal ? -4.1 : -4.3;
  const dashZ = glassZ + 0.4;
  const topY = isTruck ? 2.88 : isDD ? 2.94 : 3.12;
  const floorY = dashY - 0.64;
  const driverX = isTruck ? 0.58 : 0.66;

  // Front dashboard, exterior nose edge, engine hood cover & tall gearstick
  const dash = new THREE.Mesh(new THREE.BoxGeometry(cabW, 0.52, 0.62), dashMat);
  dash.position.set(0, dashY - 0.2, dashZ);
  const frontNose = new THREE.Mesh(new THREE.BoxGeometry(cabW + 0.06, 0.34, 0.4), bodyPaintMat);
  frontNose.position.set(0, dashY - 0.14, glassZ - 0.1);
  const engineHood = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.34, 0.88), dashMat);
  engineHood.position.set(-0.08, floorY + 0.17, dashZ + 0.45);
  const coinTray = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.04, 0.18), chromeMat);
  coinTray.position.set(0.18, dashY + 0.08, dashZ + 0.08);
  const switchPanel = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.08, 0.04),
    new THREE.MeshBasicMaterial({ color: 0x0f172a })
  );
  switchPanel.position.set(0.22, dashY + 0.08, dashZ + 0.29);
  const miniFanRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.08, 0.01, 6, 12),
    chromeMat
  );
  miniFanRing.position.set(driverX - 0.18, dashY + 0.32, dashZ - 0.08);
  root.add(dash, frontNose, engineHood, coinTray, switchPanel, miniFanRing);

  const damageRefs: CockpitDamageRefs = {
    frontCrumpleParts: [
      { obj: frontNose, basePos: frontNose.position.clone(), baseRot: frontNose.rotation.clone(), weight: 1.05 },
      { obj: dash, basePos: dash.position.clone(), baseRot: dash.rotation.clone(), weight: 0.45 },
      { obj: miniFanRing, basePos: miniFanRing.position.clone(), baseRot: miniFanRing.rotation.clone(), weight: 1.2 },
    ],
  };

  const gearStick = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.58, 6), chromeMat);
  gearStick.position.set(0.16, dashY - 0.06, dashZ + 0.54);
  gearStick.rotation.x = 0.18;
  const gearKnob = new THREE.Mesh(
    new THREE.SphereGeometry(0.048, 8, 6),
    new THREE.MeshBasicMaterial({ color: isLocal ? 0x0b3b9c : 0x38bdf8 })
  );
  gearKnob.position.set(0.16, dashY + 0.22, dashZ + 0.6);
  root.add(gearStick, gearKnob);

  // Metallic cab pedals
  const bPedal = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 0.02), chromeMat);
  bPedal.position.set(driverX - 0.08, floorY + 0.18, dashZ + 0.25);
  bPedal.rotation.x = -0.45;
  const gPedal = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 0.02), chromeMat);
  gPedal.position.set(driverX + 0.08, floorY + 0.18, dashZ + 0.25);
  gPedal.rotation.x = -0.45;
  root.add(bPedal, gPedal);

  // Driver seat cushion & low backrest (kept below eye level so looking back sees full cabin!)
  const drvCushion = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.16, 0.54), drvSeatMat);
  drvCushion.position.set(driverX, floorY + 0.44, dashZ + 1.06);
  const drvBack = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.46, 0.12), drvSeatMat);
  drvBack.position.set(driverX, floorY + 0.72, dashZ + 1.32);
  root.add(drvCushion, drvBack);

  const cluster = makeGaugePanel('bus', 0.52, 0.19);
  cluster.group.position.set(driverX, dashY + 0.12, dashZ + 0.18);
  cluster.group.rotation.x = -0.35;
  damageRefs.warningLightMat = cluster.warningLightMat;
  damageRefs.clusterCrack = cluster.clusterCrack;
  root.add(cluster.group);

  const steeringPivot = makeSteeringWheel(
    0.26,
    isLocal || isTruck ? 2 : 3,
    0x111827,
    0x334155,
    isLocal ? 0x0b3b9c : isDD ? 0xef4444 : isTruck ? 0xfacc15 : 0x06a7e2
  );
  steeringPivot.position.set(driverX, dashY + 0.1, dashZ + 0.44);
  steeringPivot.rotation.x = -0.82;
  root.add(steeringPivot);

  const doors: DoorSpec[] = [];
  const seats: VehicleSeat[] = [
    {
      id: 'driver',
      label: 'ড্রাইভার সিট',
      shortLabel: 'ড্রাইভার',
      isDriver: true,
      eyeLocal: [driverX, dashY + 0.54, dashZ + 0.78],
      lookLocal: [driverX * 0.55, dashY + 0.24, glassZ - 18],
      row: 0,
      col: 3,
    },
  ];
  const seatedPassengers: Array<{ mesh: THREE.Object3D; x: number; z: number }> = [];

  if (isTruck) {
    // Full Truck Cab Interior (z = -3.68 to -1.50) + Loaded Cargo Bed behind rear cab window (z = -1.35 to +3.85)!
    const cabBackZ = -1.5;
    const cabLen = cabBackZ - glassZ;
    const cabCenterZ = (glassZ + cabBackZ) * 0.5;

    const cabFloor = new THREE.Mesh(new THREE.BoxGeometry(cabW, 0.1, cabLen), floorMat);
    cabFloor.position.set(0, floorY, cabCenterZ);
    const cabRoof = new THREE.Mesh(new THREE.BoxGeometry(cabW + 0.08, 0.1, cabLen + 0.1), bodyPaintMat);
    cabRoof.position.set(0, topY + 0.05, cabCenterZ);
    const cabDomeMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    const cabDome = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.03, 0.12),
      cabDomeMat
    );
    cabDome.position.set(0, topY - 0.01, cabCenterZ);
    damageRefs.domeLightMat = cabDomeMat;
    damageRefs.domeBaseColor = 0xfef08a;

    // Decorative hanging truck fringe tucked neatly near upper windshield header
    const tasselMat = new THREE.MeshLambertMaterial({ color: 0xef4444 });
    const tasselTransforms: Array<{ x: number; y: number; z: number }> = [];
    for (let tx = -halfW + 0.16; tx <= halfW - 0.16; tx += 0.18) {
      tasselTransforms.push({ x: tx, y: topY - 0.16, z: glassZ + 0.08 });
    }
    makeInstancedBoxes(root, 0.045, 0.08, 0.02, tasselMat, tasselTransforms);
    root.add(cabFloor, cabRoof, cabDome);

    damageRefs.leftWindowSlots = [];
    damageRefs.rightWindowSlots = [];

    // Animated left & right interior truck cab doors with synced breakable door window glass!
    const doorLen = 1.02;
    const doorH = topY - floorY - 0.06;
    const doorHingeZ = dashZ + 0.26;
    ([-1, 1] as const).forEach((side) => {
      const sx = side * halfW;
      const bPillar = new THREE.Mesh(new THREE.BoxGeometry(0.12, topY - floorY, 0.18), bodyPaintMat);
      bPillar.position.set(sx, (topY + floorY) * 0.5, cabBackZ + 0.04);

      const doorPivot = new THREE.Group();
      doorPivot.position.set(sx, floorY + 0.04, doorHingeZ);
      const doorLower = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.72, doorLen), wallMat);
      doorLower.position.set(0, 0.36, doorLen * 0.5);
      const doorArmrest = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.07, 0.48), seatMat);
      doorArmrest.position.set(-side * 0.04, 0.58, doorLen * 0.52);
      const doorCrank = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.08, 0.04), chromeMat);
      doorCrank.position.set(-side * 0.06, 0.44, doorLen * 0.36);
      const doorTopBar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, doorLen), bodyPaintMat);
      doorTopBar.position.set(0, doorH - 0.04, doorLen * 0.5);
      const doorRearFrame = new THREE.Mesh(new THREE.BoxGeometry(0.08, doorH, 0.08), bodyPaintMat);
      doorRearFrame.position.set(0, doorH * 0.5, doorLen - 0.04);

      const doorWinSlot = createGlassSlot(
        doorPivot,
        doorLen - 0.14,
        doorH - 0.78,
        0,
        0.72 + (doorH - 0.78) * 0.5,
        doorLen * 0.5,
        side > 0 ? Math.PI / 2 : -Math.PI / 2,
        { withTintPane: true, tintOpacity: 0.2 }
      );
      if (side < 0) damageRefs.leftWindowSlots!.push(doorWinSlot);
      else damageRefs.rightWindowSlots!.push(doorWinSlot);

      doorPivot.add(doorLower, doorArmrest, doorCrank, doorTopBar, doorRearFrame);
      root.add(bPillar, doorPivot);
      doors.push({
        pivot: doorPivot,
        closedRotY: 0,
        openRotY: side * 1.15,
      });
    });

    // Helper bench seat (tan stitched leather)
    const helperSeat = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.18, 0.54), seatMat);
    helperSeat.position.set(-0.5, floorY + 0.42, dashZ + 1.06);
    const helperBack = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.56, 0.12), seatMat);
    helperBack.position.set(-0.5, floorY + 0.74, dashZ + 1.32);
    root.add(helperSeat, helperBack);

    seats.push({
      id: 'helper',
      label: 'হেল্পার সিট (বাম)',
      shortLabel: 'হেল্পার',
      isDriver: false,
      eyeLocal: [-0.52, dashY + 0.44, dashZ + 1.04],
      lookLocal: [-0.52, dashY + 0.24, glassZ - 18],
      row: 0,
      col: 0,
    });

    // Rear cab bulkhead with folk-art wall + wide rear window looking onto wooden cargo bed
    addRearWindowFrame(
      root,
      cabW - 0.1,
      floorY + 0.78,
      topY - 0.12,
      cabBackZ,
      cabColor,
      wallMat,
      floorY,
      (slot) => {
        damageRefs.rearGlassSlot = slot;
      }
    );

    const cargoMat = new THREE.MeshLambertMaterial({ color: 0x166534 });
    const woodBedMat = new THREE.MeshLambertMaterial({ map: getInteriorFloorTexture('wood_bed') });
    const sackMat = new THREE.MeshLambertMaterial({ map: getBurlapSackTexture() });
    const bedFloor = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.16, 5.2), woodBedMat);
    bedFloor.position.set(0, floorY + 0.04, 1.25);
    const bedFront = new THREE.Mesh(new THREE.BoxGeometry(2.35, 1.15, 0.12), cargoMat);
    bedFront.position.set(0, floorY + 0.65, -1.3);
    const bedTail = new THREE.Mesh(new THREE.BoxGeometry(2.35, 1.25, 0.14), cargoMat);
    bedTail.position.set(0, floorY + 0.7, 3.82);
    root.add(bedFloor, bedFront, bedTail);

    [-1.16, 1.16].forEach((sx) => {
      const sideRail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.35, 5.2), cargoMat);
      sideRail.position.set(sx, floorY + 0.74, 1.25);
      root.add(sideRail);
    });

    // Burlap cargo sacks stacked inside the wooden truck bed
    makeInstancedBoxes(root, 0.92, 0.48, 1.15, sackMat, [
      { x: -0.52, y: floorY + 0.36, z: -0.2 },
      { x: 0.52, y: floorY + 0.36, z: -0.2 },
      { x: -0.52, y: floorY + 0.36, z: 1.1 },
      { x: 0.52, y: floorY + 0.36, z: 1.1 },
      { x: 0, y: floorY + 0.36, z: 2.45 },
      { x: 0, y: floorY + 0.82, z: 0.45 },
    ]);
  } else {
    // Full 8.5-Meter Passenger Bus Cabin Interior (glassZ -> rearZ)
    const rearZ = isDD ? 4.38 : isLocal ? 4.06 : 4.26;
    const cabinLen = rearZ - glassZ;
    const cabinMidZ = (glassZ + rearZ) * 0.5;
    const doorZMin = glassZ + 0.34;
    const doorZMax = glassZ + 1.14;
    const doorLen = doorZMax - doorZMin;

    // Non-slip rubber bus floor + central aisle strip + diamond-plate front boarding stepwell + ceiling
    const floor = new THREE.Mesh(new THREE.BoxGeometry(cabW, 0.1, cabinLen), floorMat);
    floor.position.set(0, floorY, cabinMidZ);
    const aisle = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.02, cabinLen - 0.6), aisleMat);
    aisle.position.set(0, floorY + 0.06, cabinMidZ + 0.25);
    const stepwellPlate = new THREE.Mesh(
      new THREE.BoxGeometry(0.48, 0.04, doorLen),
      stepPlateMat
    );
    stepwellPlate.position.set(-halfW + 0.24, floorY + 0.055, (doorZMin + doorZMax) * 0.5);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(cabW + 0.06, 0.1, cabinLen), ceilingMat);
    roof.position.set(0, topY + 0.05, cabinMidZ);
    root.add(floor, aisle, stepwellPlate, roof);

    // Interior ceiling fluorescent strip lights
    const lightMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3 });
    damageRefs.domeLightMat = lightMat;
    damageRefs.domeBaseColor = 0xfef9c3;
    [-2.1, 0.2, 2.5].forEach((lz) => {
      const tube = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.03, 1.05), lightMat);
      tube.position.set(0, topY - 0.015, lz);
      root.add(tube);
    });

    // Driver modesty partition pipe & notice plate behind driver seat
    const partitionPanel = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.68, 0.06), wallMat);
    partitionPanel.position.set(driverX - 0.06, floorY + 0.52, dashZ + 1.56);
    const partitionPole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.022, topY - floorY, 6),
      poleMat
    );
    partitionPole.position.set(0.18, (topY + floorY) * 0.5, dashZ + 1.56);
    root.add(partitionPanel, partitionPole);

    // Helper / conductor bonnet seat near front-left entrance
    const bonnetSeat = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.14, 0.42), drvSeatMat);
    bonnetSeat.position.set(-0.42, floorY + 0.42, dashZ + 1.08);
    root.add(bonnetSeat);

    seats.push({
      id: 'bonnet',
      label: 'হেল্পার সিট (সামনে বাম)',
      shortLabel: 'সামনে বাম',
      isDriver: false,
      eyeLocal: [-0.42, dashY + 0.36, dashZ + 1.08],
      lookLocal: [-0.42, dashY + 0.2, glassZ - 18],
      row: 0,
      col: 0,
    });

    // Animated Interior Bi-fold Pneumatic Bus Door at front-left entrance!
    const doorH = topY - floorY - 0.08;
    const leafLen = doorLen * 0.48;
    const doorLeaf1 = new THREE.Group();
    doorLeaf1.position.set(-halfW + 0.02, floorY + 0.04, doorZMin);
    const l1Body = new THREE.Mesh(new THREE.BoxGeometry(0.05, doorH, leafLen), bodyPaintMat);
    l1Body.position.set(0, doorH * 0.5, leafLen * 0.5);
    const l1Glass = new THREE.Mesh(new THREE.BoxGeometry(0.06, doorH * 0.5, leafLen * 0.72), glassPaneMat);
    l1Glass.position.set(0, doorH * 0.65, leafLen * 0.5);
    const l1Handle = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.42, 0.04), poleMat);
    l1Handle.position.set(0.04, doorH * 0.48, leafLen * 0.8);
    doorLeaf1.add(l1Body, l1Glass, l1Handle);

    const doorLeaf2 = new THREE.Group();
    doorLeaf2.position.set(-halfW + 0.02, floorY + 0.04, doorZMax);
    const l2Body = new THREE.Mesh(new THREE.BoxGeometry(0.05, doorH, leafLen), bodyPaintMat);
    l2Body.position.set(0, doorH * 0.5, -leafLen * 0.5);
    const l2Glass = new THREE.Mesh(new THREE.BoxGeometry(0.06, doorH * 0.5, leafLen * 0.72), glassPaneMat);
    l2Glass.position.set(0, doorH * 0.65, -leafLen * 0.5);
    const l2Handle = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.42, 0.04), poleMat);
    l2Handle.position.set(0.04, doorH * 0.48, -leafLen * 0.8);
    doorLeaf2.add(l2Body, l2Glass, l2Handle);

    const doorActuator = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, doorLen), dashMat);
    doorActuator.position.set(-halfW + 0.06, topY - 0.06, (doorZMin + doorZMax) * 0.5);
    const entryGrabPole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.02, 0.02, doorH, 6),
      poleMat
    );
    entryGrabPole.position.set(-halfW + 0.22, floorY + doorH * 0.5, doorZMax + 0.06);
    root.add(doorLeaf1, doorLeaf2, doorActuator, entryGrabPole);

    doors.push({
      pivot: doorLeaf1,
      closedRotY: 0,
      openRotY: -1.35,
      pivot2: doorLeaf2,
      closedRotY2: 0,
      openRotY2: 1.35,
    });

    // Overhead chrome grab rails & luggage racks along the full aisle
    [-0.36, 0.36].forEach((rx) => {
      const rail = new THREE.Mesh(
        new THREE.CylinderGeometry(0.018, 0.018, cabinLen - 1.2, 6),
        poleMat
      );
      rail.rotation.x = Math.PI / 2;
      rail.position.set(rx, topY - 0.18, cabinMidZ + 0.3);
      root.add(rail);
    });
    [-1, 1].forEach((side) => {
      const rackTray = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.03, cabinLen - 1.5), chromeMat);
      rackTray.position.set(side * (halfW - 0.24), topY - 0.24, cabinMidZ + 0.35);
      root.add(rackTray);
    });

    // Textured lower side walls (leaving left doorway opening clear!) & upper window headers
    const windowBottomY = floorY + 0.82;
    const windowTopY = topY - 0.16;
    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.84, cabinLen), wallMat);
    rightWall.position.set(halfW, floorY + 0.42, cabinMidZ);
    const rightHeader = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.2, cabinLen), wallMat);
    rightHeader.position.set(halfW, topY - 0.06, cabinMidZ);

    const leftBackLen = rearZ - doorZMax;
    const leftWallBack = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.84, leftBackLen), wallMat);
    leftWallBack.position.set(-halfW, floorY + 0.42, (doorZMax + rearZ) * 0.5);
    const leftWallFront = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.84, doorZMin - glassZ), wallMat);
    leftWallFront.position.set(-halfW, floorY + 0.42, (glassZ + doorZMin) * 0.5);
    const leftHeader = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.2, cabinLen), wallMat);
    leftHeader.position.set(-halfW, topY - 0.06, cabinMidZ);
    root.add(rightWall, rightHeader, leftWallBack, leftWallFront, leftHeader);

    // Instanced side window pillars + pleated fabric bus curtains (single draw call each!)
    const pillarTransforms: Array<{ x: number; y: number; z: number }> = [];
    const curtainTransforms: Array<{ x: number; y: number; z: number }> = [];
    const pillarH = windowTopY - windowBottomY;
    const pillarY = (windowTopY + windowBottomY) * 0.5;
    for (let pz = glassZ + 1.25; pz <= rearZ - 0.35; pz += 0.95) {
      pillarTransforms.push({ x: -halfW, y: pillarY, z: pz });
      pillarTransforms.push({ x: halfW, y: pillarY, z: pz });
      curtainTransforms.push({ x: -halfW + 0.06, y: pillarY, z: pz + 0.12 });
      curtainTransforms.push({ x: halfW - 0.06, y: pillarY, z: pz + 0.12 });
    }
    makeInstancedBoxes(root, 0.09, pillarH, 0.09, bodyPaintMat, pillarTransforms);
    const curtainMat = new THREE.MeshLambertMaterial({ map: getBusCurtainTexture(busVariant) });
    makeInstancedBoxes(root, 0.03, pillarH * 0.94, 0.18, curtainMat, curtainTransforms);

    // Individual lower-deck side window glass slots aligned 1:1 with exterior bus window bays
    damageRefs.leftWindowSlots = [];
    damageRefs.rightWindowSlots = [];
    const lowLeftBounds = isDD
      ? [-2.95, -1.65, -0.35, 0.95, 2.25, 3.55]
      : isLocal
        ? [-2.99, -1.6, -0.2, 1.2, 2.55, 3.9]
        : [-3.09, -1.6, -0.2, 1.2, 2.55, 4.12];
    const lowRightBounds = isDD
      ? [-3.1, -1.86, -0.62, 0.62, 1.86, 3.1]
      : isLocal
        ? [-3.9, -2.85, -1.5, -0.15, 1.2, 2.55, 3.9]
        : [-4.12, -2.85, -1.5, -0.15, 1.2, 2.55, 4.12];
    for (let bi = 0; bi < lowLeftBounds.length - 1; bi++) {
      const z0 = lowLeftBounds[bi] + 0.03;
      const z1 = lowLeftBounds[bi + 1] - 0.03;
      damageRefs.leftWindowSlots.push(
        createGlassSlot(root, z1 - z0, pillarH, -(halfW - 0.042), pillarY, (z0 + z1) * 0.5, -Math.PI / 2, {
          withTintPane: true,
          tintOpacity: 0.16,
        })
      );
    }
    for (let bi = 0; bi < lowRightBounds.length - 1; bi++) {
      const z0 = lowRightBounds[bi] + 0.03;
      const z1 = lowRightBounds[bi + 1] - 0.03;
      damageRefs.rightWindowSlots.push(
        createGlassSlot(root, z1 - z0, pillarH, halfW - 0.042, pillarY, (z0 + z1) * 0.5, Math.PI / 2, {
          withTintPane: true,
          tintOpacity: 0.16,
        })
      );
    }

    // Instanced 2+2 textured woven passenger seat cushions, backrests, grab handles & straps
    const seatCushions: Array<{ x: number; y: number; z: number }> = [];
    const seatBacks: Array<{ x: number; y: number; z: number }> = [];
    const seatHandles: Array<{ x: number; y: number; z: number }> = [];
    const straps: Array<{ x: number; y: number; z: number }> = [];

    const firstRowZ = dashZ + 2.25;
    const lastRowZ = rearZ - 1.15;
    const allSeatSpots: Array<{ x: number; z: number; row: number; col: number; label: string; short: string }> = [];

    let rowIdx = 1;
    for (let rz = firstRowZ; rz <= lastRowZ; rz += 0.88) {
      const skipLeftForStairs = isDD && rz > 1.7;
      const sides = skipLeftForStairs ? [1] : [-1, 1];
      for (const side of sides) {
        const pairX = side * (halfW - 0.48);
        seatCushions.push({ x: pairX, y: floorY + 0.42, z: rz });
        seatBacks.push({ x: pairX, y: floorY + 0.78, z: rz + 0.22 });
        seatHandles.push({ x: pairX, y: floorY + 1.12, z: rz + 0.23 });
      }
      straps.push({ x: -0.36, y: topY - 0.3, z: rz + 0.1 });
      straps.push({ x: 0.36, y: topY - 0.3, z: rz + 0.1 });

      // Register selectable passenger seats for rows 1..4 (compact & complete coverage)
      if (rowIdx <= 4) {
        if (!skipLeftForStairs) {
          allSeatSpots.push({
            x: -(halfW - 0.32),
            z: rz - 0.02,
            row: rowIdx,
            col: 0,
            label: `সারি ${rowIdx} · বাম জানালা`,
            short: `${rowIdx}L জ`,
          });
          allSeatSpots.push({
            x: -(halfW - 0.68),
            z: rz - 0.02,
            row: rowIdx,
            col: 1,
            label: `সারি ${rowIdx} · বাম আইল`,
            short: `${rowIdx}L আ`,
          });
        }
        allSeatSpots.push({
          x: halfW - 0.68,
          z: rz - 0.02,
          row: rowIdx,
          col: 2,
          label: `সারি ${rowIdx} · ডান আইল`,
          short: `${rowIdx}R আ`,
        });
        allSeatSpots.push({
          x: halfW - 0.32,
          z: rz - 0.02,
          row: rowIdx,
          col: 3,
          label: `সারি ${rowIdx} · ডান জানালা`,
          short: `${rowIdx}R জ`,
        });
      }
      rowIdx++;
    }

    makeInstancedBoxes(root, 0.76, 0.14, 0.46, seatMat, seatCushions);
    makeInstancedBoxes(root, 0.76, 0.62, 0.1, seatMat, seatBacks);
    makeInstancedBoxes(root, 0.72, 0.04, 0.04, poleMat, seatHandles);
    makeInstancedBoxes(root, 0.03, 0.2, 0.03, frameMat, straps);

    // Rear 5-seater back bench
    const backBenchCushion = new THREE.Mesh(
      new THREE.BoxGeometry(cabW - 0.18, 0.2, 0.54),
      seatMat
    );
    backBenchCushion.position.set(0, floorY + 0.42, rearZ - 0.45);
    const backBenchRest = new THREE.Mesh(
      new THREE.BoxGeometry(cabW - 0.18, 0.66, 0.14),
      seatMat
    );
    backBenchRest.position.set(0, floorY + 0.78, rearZ - 0.18);
    root.add(backBenchCushion, backBenchRest);

    // Push passenger seats into selectable seats list
    for (const s of allSeatSpots) {
      seats.push({
        id: `r${s.row}_c${s.col}`,
        label: s.label,
        shortLabel: s.short,
        isDriver: false,
        eyeLocal: [s.x, floorY + 1.16, s.z],
        lookLocal: [s.x * 0.75, floorY + 1.05, glassZ - 18],
        row: s.row,
        col: s.col,
      });
    }

    // Back bench selectable seats (Left / Center / Right)
    const backBenchZ = rearZ - 0.48;
    seats.push(
      {
        id: 'back_left',
        label: 'পেছনের সিট (বাম জানালা)',
        shortLabel: 'পেছন বাম',
        isDriver: false,
        eyeLocal: [-(halfW - 0.34), floorY + 1.18, backBenchZ],
        lookLocal: [-(halfW - 0.34), floorY + 1.06, glassZ - 18],
        row: 5,
        col: 0,
      },
      {
        id: 'back_mid',
        label: 'পেছনের সিট (মাঝখান)',
        shortLabel: 'পেছন মাঝে',
        isDriver: false,
        eyeLocal: [0, floorY + 1.18, backBenchZ],
        lookLocal: [0, floorY + 1.08, glassZ - 18],
        row: 5,
        col: 1,
      },
      {
        id: 'back_right',
        label: 'পেছনের সিট (ডান জানালা)',
        shortLabel: 'পেছন ডান',
        isDriver: false,
        eyeLocal: [halfW - 0.34, floorY + 1.18, backBenchZ],
        lookLocal: [halfW - 0.34, floorY + 1.06, glassZ - 18],
        row: 5,
        col: 3,
      }
    );

    // Double-decker interior staircase + Upper Deck Front Balcony view!
    if (isDD) {
      const stairPanel = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.45, 1.9), wallMat);
      stairPanel.position.set(-0.42, floorY + 0.74, 2.75);
      const stairRail = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.05, 1.9), poleMat);
      stairRail.position.set(-0.42, floorY + 1.38, 2.75);
      stairRail.rotation.x = 0.52;
      root.add(stairPanel, stairRail);

      const steps: Array<{ x: number; y: number; z: number }> = [];
      for (let s = 0; s < 6; s++) {
        steps.push({
          x: -halfW + 0.42,
          y: floorY + 0.2 + s * 0.22,
          z: 1.95 + s * 0.28,
        });
      }
      makeInstancedBoxes(root, 0.68, 0.08, 0.26, stepPlateMat, steps);

      // Upper deck front window balcony seat (above lower ceiling, inside DD upper roof!)
      const upperDeckFloorY = topY + 0.14;
      const upperDeckTopY = upperDeckFloorY + 1.45;
      const upperDash = new THREE.Mesh(new THREE.BoxGeometry(cabW, 0.4, 0.45), dashMat);
      upperDash.position.set(0, upperDeckFloorY + 0.22, glassZ + 0.3);
      const upperCeiling = new THREE.Mesh(new THREE.BoxGeometry(cabW + 0.06, 0.08, cabinLen), ceilingMat);
      upperCeiling.position.set(0, upperDeckTopY, cabinMidZ);
      const upperFrontFrame = new THREE.Mesh(new THREE.BoxGeometry(cabW + 0.08, 0.1, 0.1), bodyPaintMat);
      upperFrontFrame.position.set(0, upperDeckTopY - 0.04, glassZ);
      const upperSeatL = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.16, 0.48), seatMat);
      upperSeatL.position.set(-0.56, upperDeckFloorY + 0.36, glassZ + 1.1);
      const upperSeatR = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.16, 0.48), seatMat);
      upperSeatR.position.set(0.56, upperDeckFloorY + 0.36, glassZ + 1.1);
      [-1, 1].forEach((side) => {
        const uPillar = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.4, 0.12), bodyPaintMat);
        uPillar.position.set(side * halfW, upperDeckFloorY + 0.72, glassZ);
        root.add(uPillar);
      });
      root.add(upperDash, upperCeiling, upperFrontFrame, upperSeatL, upperSeatR);

      // Upper deck front windshield, side window bays & rear window aligned 1:1 with exterior DD bus
      const upWinH = 0.88;
      const upWinY = upperDeckFloorY + 0.92;
      damageRefs.windshieldUpperSlot = createGlassSlot(
        root,
        cabW - 0.28,
        upWinH,
        0,
        upWinY,
        glassZ + 0.02,
        Math.PI,
        { withTintPane: false }
      );

      ([-1, 1] as const).forEach((side) => {
        const upSkirt = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.48, cabinLen), wallMat);
        upSkirt.position.set(side * halfW, upperDeckFloorY + 0.24, cabinMidZ);
        root.add(upSkirt);
      });

      damageRefs.leftWindowUpperSlots = [];
      damageRefs.rightWindowUpperSlots = [];
      const upLeftBounds = [-3.25, -1.78, -0.31, 1.16, 2.63, 4.1];
      const upRightBounds = [-4.1, -2.73, -1.36, 0.0, 1.37, 2.74, 4.1];
      for (let bi = 0; bi < upLeftBounds.length - 1; bi++) {
        const z0 = upLeftBounds[bi] + 0.03;
        const z1 = upLeftBounds[bi + 1] - 0.03;
        damageRefs.leftWindowUpperSlots.push(
          createGlassSlot(root, z1 - z0, upWinH, -(halfW - 0.042), upWinY, (z0 + z1) * 0.5, -Math.PI / 2, {
            withTintPane: true,
            tintOpacity: 0.16,
          })
        );
      }
      for (let bi = 0; bi < upRightBounds.length - 1; bi++) {
        const z0 = upRightBounds[bi] + 0.03;
        const z1 = upRightBounds[bi + 1] - 0.03;
        damageRefs.rightWindowUpperSlots.push(
          createGlassSlot(root, z1 - z0, upWinH, halfW - 0.042, upWinY, (z0 + z1) * 0.5, Math.PI / 2, {
            withTintPane: true,
            tintOpacity: 0.16,
          })
        );
      }

      addRearWindowFrame(
        root,
        cabW - 0.12,
        upperDeckFloorY + 0.5,
        upperDeckTopY - 0.12,
        rearZ,
        cabColor,
        wallMat,
        upperDeckFloorY,
        (slot) => {
          damageRefs.rearGlassUpperSlot = slot;
        }
      );

      seats.push(
        {
          id: 'dd_upper_left',
          label: 'দোতলা সামনের বাম সিট',
          shortLabel: 'দোতলা বাম',
          isDriver: false,
          eyeLocal: [-0.56, upperDeckFloorY + 1.06, glassZ + 1.1],
          lookLocal: [-0.4, upperDeckFloorY + 0.7, glassZ - 18],
          row: 6,
          col: 0,
        },
        {
          id: 'dd_upper_right',
          label: 'দোতলা সামনের ডান সিট',
          shortLabel: 'দোতলা ডান',
          isDriver: false,
          eyeLocal: [0.56, upperDeckFloorY + 1.06, glassZ + 1.1],
          lookLocal: [0.4, upperDeckFloorY + 0.7, glassZ - 18],
          row: 6,
          col: 3,
        }
      );
    }

    // Rear bus bulkhead + rear window frame
    addRearWindowFrame(
      root,
      cabW - 0.12,
      floorY + 1.05,
      topY - 0.14,
      rearZ,
      cabColor,
      wallMat,
      floorY,
      (slot) => {
        damageRefs.rearGlassSlot = slot;
      }
    );

    // Seated NPC passengers aligned to real seat coordinates
    const skinMat = new THREE.MeshLambertMaterial({ color: 0x8d5524 });
    const hairMat = new THREE.MeshLambertMaterial({ color: 0x111827 });
    const shirtMats = [
      new THREE.MeshLambertMaterial({ color: 0x2563eb }),
      new THREE.MeshLambertMaterial({ color: 0xdc2626 }),
      new THREE.MeshLambertMaterial({ color: 0x16a34a }),
      new THREE.MeshLambertMaterial({ color: 0xf8fafc }),
      new THREE.MeshLambertMaterial({ color: 0xd97706 }),
      new THREE.MeshLambertMaterial({ color: 0x7c3aed }),
    ];
    const packMat = new THREE.MeshLambertMaterial({ color: 0x0f172a });
    const torsoGeo = new THREE.BoxGeometry(0.34, 0.44, 0.22);
    const headGeo = new THREE.SphereGeometry(0.135, 7, 7);
    const hairGeo = new THREE.SphereGeometry(0.14, 7, 5, 0, Math.PI * 2, 0, Math.PI * 0.55);
    const packGeo = new THREE.BoxGeometry(0.26, 0.32, 0.12);

    const maxSeats = Math.min(12, allSeatSpots.length);
    for (let i = 0; i < maxSeats; i++) {
      const spot = allSeatSpots[(i * 3) % allSeatSpots.length];
      const pax = new THREE.Group();
      const torso = new THREE.Mesh(torsoGeo, shirtMats[i % shirtMats.length]);
      torso.position.y = floorY + 0.68;
      const head = new THREE.Mesh(headGeo, skinMat);
      head.position.y = floorY + 1.02;
      const hair = new THREE.Mesh(hairGeo, hairMat);
      hair.position.y = floorY + 1.04;
      pax.add(torso, head, hair);

      if (!isLocal) {
        const bag = new THREE.Mesh(packGeo, packMat);
        bag.position.set(0, floorY + 0.68, -0.14);
        pax.add(bag);
      }

      pax.position.set(spot.x, 0, spot.z);
      pax.visible = false;
      root.add(pax);
      seatedPassengers.push({ mesh: pax, x: spot.x, z: spot.z });
    }
  }

  const banner = isTruck
    ? { text: 'আল্লাহ ভরসা · যশোর ট্রাক', bg: '#b91c1c', fg: '#fef08a' }
    : isLocal
      ? { text: 'গড়াই · খুলনা-কুষ্টিয়া-পাবনা', bg: '#0b3b9c', fg: '#facc15' }
      : isDD
        ? { text: 'যবিপ্রবি দোতলা বাস (BRTC)', bg: '#991b1b', fg: '#fef08a' }
        : { text: 'যশোর বিজ্ঞান ও প্রযুক্তি বিশ্ববিদ্যালয়', bg: '#0369a1', fg: '#ffffff' };

  const wipers: THREE.Group[] = [];
  addWindshieldFrame(
    root,
    cabW,
    dashY + 0.02,
    topY,
    glassZ,
    cabColor,
    0.08,
    banner,
    wipers,
    true,
    damageRefs
  );
  addSideMirrors(
    root,
    halfW + 0.02,
    dashY + 0.5,
    glassZ + 0.02,
    cabColor,
    {
      isCoach: true,
      mirrorW: 0.18,
      mirrorH: 0.36,
      armReach: 0.2,
      forwardSweep: -0.34,
    },
    damageRefs
  );
  addCornerGuidePoles(root, halfW, dashY - 0.02, glassZ - 0.2, 0.28, damageRefs);

  return {
    root,
    eyeLocal: new THREE.Vector3(...seats[0].eyeLocal),
    lookLocal: new THREE.Vector3(...seats[0].lookLocal),
    seats,
    steeringPivot,
    steerMode: 'wheel',
    steerTiltX: -0.82,
    steerMult: 2.5,
    speedNeedle: cluster.needle,
    wipers,
    doors,
    seatedPassengers,
    damageRefs,
  };
}

export class CockpitManager {
  private rigs = new Map<VehicleKind, CockpitRig>();
  private container = new THREE.Group();
  private activeKind: VehicleKind | null = null;
  private wiperPhase = 0;

  constructor(scene: THREE.Scene) {
    this.container.visible = false;
    scene.add(this.container);
    const allKinds: VehicleKind[] = [
      'rickshaw',
      'moto',
      'cng',
      'car',
      'vip_car',
      'bus_local',
      'bus_blue',
      'bus_dd',
      'truck',
    ];
    for (const k of allKinds) {
      this.getOrBuildRig(k);
    }
  }

  private getOrBuildRig(kind: VehicleKind): CockpitRig {
    const existing = this.rigs.get(kind);
    if (existing) return existing;

    let rig: CockpitRig;
    if (kind === 'rickshaw') rig = buildRickshawCockpit();
    else if (kind === 'moto') rig = buildMotoCockpit();
    else if (kind === 'cng') rig = buildCNGCockpit();
    else if (kind === 'car') rig = buildCarCockpit(false);
    else if (kind === 'vip_car') rig = buildCarCockpit(true);
    else rig = buildBusOrTruckCockpit(kind);

    rig.root.visible = false;
    this.container.add(rig.root);
    this.rigs.set(kind, rig);
    return rig;
  }

  public getSeats(kind: VehicleKind): VehicleSeat[] {
    return this.getOrBuildRig(kind).seats;
  }

  public setPrewarmVisible(prewarm: boolean): void {
    this.container.visible = prewarm;
    this.rigs.forEach((r, k) => {
      r.root.visible = prewarm || k === this.activeKind;
    });
  }

  public sync(
    visible: boolean,
    kind: VehicleKind | null,
    posX: number,
    posY: number,
    posZ: number,
    heading: number,
    pitch: number,
    roll: number,
    steerAngle: number,
    speedRatio: number,
    rainIntensity: number,
    dt: number,
    passengerCount = 0,
    activeSeatIndex = 0,
    doorOpen = 0,
    damage?: CockpitDamageSnapshot | null,
    timeSec = 0
  ): CockpitRig | null {
    if (!visible || !kind) {
      this.container.visible = false;
      this.activeKind = null;
      return null;
    }

    const rig = this.getOrBuildRig(kind);
    if (this.activeKind !== kind) {
      this.rigs.forEach((r, k) => {
        r.root.visible = k === kind;
      });
      this.activeKind = kind;
    }

    this.container.visible = true;
    this.container.position.set(posX, posY, posZ);
    this.container.rotation.order = 'YXZ';
    this.container.rotation.set(pitch, heading, roll);

    const safeSeatIdx = Math.max(0, Math.min(rig.seats.length - 1, activeSeatIndex));
    const activeSeat = rig.seats[safeSeatIdx];
    const occX = activeSeat.eyeLocal[0];
    const occZ = activeSeat.eyeLocal[2];

    if (rig.seatedPassengers) {
      for (let i = 0; i < rig.seatedPassengers.length; i++) {
        const pax = rig.seatedPassengers[i];
        const overlapsPlayer =
          !activeSeat.isDriver && Math.hypot(pax.x - occX, pax.z - occZ) < 0.46;
        pax.mesh.visible = i < passengerCount && !overlapsPlayer;
      }
    }

    if (rig.doors && rig.doors.length > 0) {
      const clampedDoor = Math.max(0, Math.min(1, doorOpen));
      for (let i = 0; i < rig.doors.length; i++) {
        const d = rig.doors[i];
        d.pivot.rotation.y = d.closedRotY + (d.openRotY - d.closedRotY) * clampedDoor;
        if (d.pivot2 && typeof d.closedRotY2 === 'number' && typeof d.openRotY2 === 'number') {
          d.pivot2.rotation.y = d.closedRotY2 + (d.openRotY2 - d.closedRotY2) * clampedDoor;
        }
      }
    }

    const dmg = damage ?? null;
    const frontDmg = dmg ? Math.min(1.4, dmg.front) : 0;
    const leftDmg = dmg ? Math.min(1.4, dmg.left) : 0;
    const rightDmg = dmg ? Math.min(1.4, dmg.right) : 0;
    const dmgLvl = dmg ? Math.min(1.0, dmg.damageLevel) : 0;
    const steerBias = dmg ? dmg.steerBias : 0;
    const asym = leftDmg - rightDmg;
    const dr = rig.damageRefs;

    if (rig.steerMode === 'wheel') {
      rig.steeringPivot.rotation.set(rig.steerTiltX, 0, steerAngle * rig.steerMult + steerBias * 1.4);
    } else {
      rig.steeringPivot.rotation.set(rig.steerTiltX, steerAngle * rig.steerMult + steerBias, 0);
    }

    if (rig.speedNeedle) {
      const targetAngle = 2.1 - Math.min(1.15, Math.abs(speedRatio)) * 3.7;
      rig.speedNeedle.rotation.z +=
        (targetAngle - rig.speedNeedle.rotation.z) * Math.min(1, 10 * dt);
    }

    // Sync all interior cockpit glass slots 1:1 with exterior mesh glass states & random break variants
    syncGlassSlot(dr.windshieldSlot, dmg?.windshield);
    syncGlassSlot(dr.windshieldUpperSlot, dmg?.windshieldUpper);
    syncGlassSlot(dr.rearGlassSlot, dmg?.rearGlass);
    syncGlassSlot(dr.rearGlassUpperSlot, dmg?.rearGlassUpper);

    const syncSideArray = (slots: CockpitGlassSlot[] | undefined, wins: GlassSlotDamage[] | undefined) => {
      if (!slots || slots.length === 0) return;
      const list = wins ?? [];
      if (slots.length === 2 && list.length === 3) {
        syncGlassSlot(slots[0], list[0]);
        const rearCombined = list[2].state >= list[1].state ? list[2] : list[1];
        syncGlassSlot(slots[1], rearCombined);
        return;
      }
      for (let i = 0; i < slots.length; i++) {
        syncGlassSlot(slots[i], list[i]);
      }
    };
    syncSideArray(dr.leftWindowSlots, dmg?.leftWindows);
    syncSideArray(dr.rightWindowSlots, dmg?.rightWindows);
    syncSideArray(dr.leftWindowUpperSlots, dmg?.leftWindowsUpper);
    syncSideArray(dr.rightWindowUpperSlots, dmg?.rightWindowsUpper);

    if (dr.windshieldFrame) {
      dr.windshieldFrame.rotation.z =
        (dr.windshieldBaseRotZ ?? 0) + (frontDmg > 0.25 ? asym * 0.032 : 0);
    }

    if (dr.leftPolePivot) {
      if (frontDmg > 0.15 || leftDmg > 0.15) {
        dr.leftPolePivot.rotation.x = Math.min(0.62, frontDmg * 0.26 + leftDmg * 0.36);
        dr.leftPolePivot.rotation.z = -Math.min(0.52, leftDmg * 0.32 + frontDmg * 0.16);
      } else {
        dr.leftPolePivot.rotation.set(0, 0, 0);
      }
    }
    if (dr.rightPolePivot) {
      if (frontDmg > 0.15 || rightDmg > 0.15) {
        dr.rightPolePivot.rotation.x = Math.min(0.62, frontDmg * 0.26 + rightDmg * 0.36);
        dr.rightPolePivot.rotation.z = Math.min(0.52, rightDmg * 0.32 + frontDmg * 0.16);
      } else {
        dr.rightPolePivot.rotation.set(0, 0, 0);
      }
    }

    if (dr.leftMirrorGrp && dr.leftMirrorBasePos && dr.leftMirrorBaseRot) {
      const lm = dmg ? dmg.leftMirrorState : 0;
      if (lm >= 2) {
        dr.leftMirrorGrp.visible = false;
      } else {
        dr.leftMirrorGrp.visible = true;
        if (lm === 1 || leftDmg >= 0.26) {
          const flutter = Math.sin(timeSec * 14) * 0.03 * Math.min(1, Math.abs(speedRatio) + 0.15);
          dr.leftMirrorGrp.rotation.set(
            dr.leftMirrorBaseRot.x + 0.16,
            dr.leftMirrorBaseRot.y + 0.42,
            dr.leftMirrorBaseRot.z - 0.34 + flutter
          );
          if (dr.leftMirrorCrack) dr.leftMirrorCrack.visible = true;
        } else {
          dr.leftMirrorGrp.rotation.copy(dr.leftMirrorBaseRot);
          if (dr.leftMirrorCrack) dr.leftMirrorCrack.visible = false;
        }
      }
    }

    if (dr.rightMirrorGrp && dr.rightMirrorBasePos && dr.rightMirrorBaseRot) {
      const rm = dmg ? dmg.rightMirrorState : 0;
      if (rm >= 2) {
        dr.rightMirrorGrp.visible = false;
      } else {
        dr.rightMirrorGrp.visible = true;
        if (rm === 1 || rightDmg >= 0.26) {
          const flutter = Math.sin(timeSec * 14 + 1.2) * 0.03 * Math.min(1, Math.abs(speedRatio) + 0.15);
          dr.rightMirrorGrp.rotation.set(
            dr.rightMirrorBaseRot.x + 0.16,
            dr.rightMirrorBaseRot.y - 0.42,
            dr.rightMirrorBaseRot.z + 0.34 + flutter
          );
          if (dr.rightMirrorCrack) dr.rightMirrorCrack.visible = true;
        } else {
          dr.rightMirrorGrp.rotation.copy(dr.rightMirrorBaseRot);
          if (dr.rightMirrorCrack) dr.rightMirrorCrack.visible = false;
        }
      }
    }

    const hoodState = dmg ? dmg.hoodState : 0;
    for (let i = 0; i < dr.frontCrumpleParts.length; i++) {
      const fp = dr.frontCrumpleParts[i];
      if (fp.isHoodPop && hoodState >= 2) {
        fp.obj.visible = false;
        continue;
      }
      fp.obj.visible = true;
      if (frontDmg > 0.12 || (fp.isHoodPop && hoodState === 1)) {
        const popLift = fp.isHoodPop && hoodState === 1 ? 0.075 : 0;
        const popTilt = fp.isHoodPop && hoodState === 1 ? -0.16 : 0;
        const crush = Math.min(1.0, frontDmg * 0.85) * fp.weight;
        fp.obj.position.set(
          fp.basePos.x + asym * 0.025 * fp.weight,
          fp.basePos.y - crush * 0.042 + popLift,
          fp.basePos.z + crush * 0.055
        );
        fp.obj.rotation.set(
          fp.baseRot.x + crush * 0.11 + popTilt,
          fp.baseRot.y + asym * 0.06 * fp.weight,
          fp.baseRot.z + asym * 0.08 * fp.weight
        );
      } else {
        fp.obj.position.copy(fp.basePos);
        fp.obj.rotation.copy(fp.baseRot);
      }
    }

    if (dr.warningLightMat) {
      if (dmgLvl >= 0.2) {
        const blink = dmgLvl >= 0.5 || Math.sin(timeSec * 8) > 0;
        dr.warningLightMat.color.setHex(blink ? 0xef4444 : 0x450a0a);
      } else {
        dr.warningLightMat.color.setHex(0x220a0a);
      }
    }
    if (dr.clusterCrack) {
      dr.clusterCrack.visible = dmgLvl >= 0.48;
    }
    if (dr.domeLightMat && typeof dr.domeBaseColor === 'number') {
      if (dmgLvl >= 0.55) {
        const flick = Math.sin(timeSec * 27) * Math.sin(timeSec * 11);
        dr.domeLightMat.color.setHex(flick > 0.25 ? dr.domeBaseColor : 0x334155);
      } else {
        dr.domeLightMat.color.setHex(dr.domeBaseColor);
      }
    }

    if (rig.wipers.length > 0) {
      if (rainIntensity > 0.12) {
        this.wiperPhase += (3.8 + rainIntensity * 3.2) * dt;
        const sweep = Math.sin(this.wiperPhase) * 0.85;
        rig.wipers.forEach((w, idx) => {
          w.rotation.z = idx === 0 && frontDmg > 0.45 ? 0.35 + sweep * 0.22 : sweep;
        });
      } else {
        rig.wipers.forEach((w, idx) => {
          const restAng = idx === 0 && frontDmg > 0.32 ? 0.46 : 1.15;
          w.rotation.z += (restAng - w.rotation.z) * Math.min(1, 6 * dt);
        });
      }
    }

    return rig;
  }

  public dispose(): void {
    this.rigs.forEach((rig) => {
      rig.root.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.InstancedMesh) {
          obj.geometry?.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material?.dispose();
          }
        }
      });
    });
    this.rigs.clear();
  }
}
