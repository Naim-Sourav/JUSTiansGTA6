import * as THREE from 'three';
import {
  createCabBannerTexture,
  createGaugeClusterTexture,
  createRickshawBackArtTexture,
  createRickshawHoodTexture,
} from './textures';
import type { VehicleKind } from './types';

export interface CockpitRig {
  root: THREE.Group;
  eyeLocal: THREE.Vector3;
  lookLocal: THREE.Vector3;
  steeringPivot: THREE.Group;
  steerMode: 'wheel' | 'bar';
  steerTiltX: number;
  steerMult: number;
  speedNeedle: THREE.Object3D | null;
  wipers: THREE.Group[];
  seatedPassengers?: THREE.Object3D[];
}

const _instDummy = new THREE.Object3D();

function makeInstancedBoxes(
  parent: THREE.Group,
  w: number,
  h: number,
  d: number,
  mat: THREE.Material,
  transforms: Array<{ x: number; y: number; z: number; rx?: number; ry?: number; rz?: number; sx?: number; sy?: number; sz?: number }>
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
): { group: THREE.Group; needle: THREE.Object3D | null } {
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

  return { group: grp, needle };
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
  centerMullion = false
): void {
  const frameGrp = new THREE.Group();
  frameGrp.position.set(0, bottomY, zPos);
  frameGrp.rotation.x = tiltX;

  const h = topY - bottomY;
  const pillarMat = new THREE.MeshLambertMaterial({ color: pillarColor });

  [-1, 1].forEach((side) => {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.09, h + 0.08, 0.1), pillarMat);
    pillar.position.set(side * (width * 0.5), h * 0.5, 0);
    frameGrp.add(pillar);
  });

  const topBar = new THREE.Mesh(new THREE.BoxGeometry(width + 0.1, 0.1, 0.12), pillarMat);
  topBar.position.set(0, h, 0);
  const botBar = new THREE.Mesh(new THREE.BoxGeometry(width + 0.1, 0.07, 0.12), pillarMat);
  botBar.position.set(0, 0, 0);
  frameGrp.add(topBar, botBar);

  if (centerMullion) {
    const mid = new THREE.Mesh(new THREE.BoxGeometry(0.045, h, 0.06), pillarMat);
    mid.position.set(0, h * 0.5, 0);
    frameGrp.add(mid);
  }

  if (banner) {
    const bannerMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(width * 0.78, 0.2),
      new THREE.MeshBasicMaterial({ map: createCabBannerTexture(banner.text, banner.bg, banner.fg) })
    );
    bannerMesh.position.set(0, h - 0.13, 0.04);
    frameGrp.add(bannerMesh);
  }

  // Thin edge-glint strips near A-pillars instead of full-screen alpha quad (zero fill-rate lag)
  const glintMat = new THREE.MeshBasicMaterial({
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
  });
  [-1, 1].forEach((side) => {
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(0.06, h - 0.12), glintMat);
    strip.position.set(side * (width * 0.5 - 0.075), h * 0.5, -0.01);
    frameGrp.add(strip);
  });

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
  lowerWallColor: number,
  floorY: number
): void {
  const h = topY - bottomY;
  const pillarMat = new THREE.MeshLambertMaterial({ color: pillarColor });
  const wallMat = new THREE.MeshLambertMaterial({ color: lowerWallColor });

  const lowerH = Math.max(0.25, bottomY - floorY);
  const lowerWall = new THREE.Mesh(new THREE.BoxGeometry(width + 0.1, lowerH, 0.1), wallMat);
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
}

function addSideMirrors(root: THREE.Group, halfW: number, y: number, z: number, color: number): void {
  const armMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
  const shellMat = new THREE.MeshLambertMaterial({ color });
  const glassMat = new THREE.MeshBasicMaterial({ color: 0x7dd3fc });

  [-1, 1].forEach((side) => {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.035, 0.04), armMat);
    arm.position.set(side * (halfW + 0.08), y, z);
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.22, 0.06), shellMat);
    housing.position.set(side * (halfW + 0.18), y, z);
    housing.rotation.y = side * -0.25;
    const mirrorFace = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.18), glassMat);
    mirrorFace.position.set(side * (halfW + 0.18), y, z + 0.032);
    mirrorFace.rotation.y = side * -0.25;
    root.add(arm, housing, mirrorFace);
  });
}

function buildRickshawCockpit(): CockpitRig {
  const root = new THREE.Group();
  const steelMat = new THREE.MeshLambertMaterial({ color: 0xe2e8f0 });
  const blueMat = new THREE.MeshLambertMaterial({ color: 0x1d4ed8 });
  const seatMat = new THREE.MeshLambertMaterial({ color: 0x2563eb });
  const backrestMat = new THREE.MeshLambertMaterial({ color: 0x1e40af });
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

  // Turning handlebar assembly pushed ergonomically forward
  const steeringPivot = new THREE.Group();
  steeringPivot.position.set(0, 1.38, -0.88);

  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.52, 6), steelMat);
  stem.position.set(0, -0.24, -0.06);
  stem.rotation.x = 0.22;

  const crossBar = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.86, 6), steelMat);
  crossBar.rotation.z = Math.PI / 2;

  [-0.38, 0.38].forEach((gx) => {
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.18, 6), gripMat);
    grip.rotation.z = Math.PI / 2;
    grip.position.set(gx, 0, 0.02);
    steeringPivot.add(grip);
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

  steeringPivot.add(stem, crossBar, bell, gamchaKnot, meter.group);
  root.add(steeringPivot);

  // Driver footboard, chassis rail & saddle beneath driver
  const deck = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.14, 2.2), gripMat);
  deck.position.set(0, 0.52, 0.14);
  const saddlePost = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.45, 6), steelMat);
  saddlePost.position.set(0, 0.82, -0.18);
  const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 0.34), gripMat);
  saddle.position.set(0, 1.06, -0.18);
  root.add(deck, saddlePost, saddle);

  // Full Passenger Cabin behind driver: blue rexine seat, side walls, iconic colorful hood & back art!
  [-0.72, 0.72].forEach((sx) => {
    const sideWall = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.72, 1.38), blueMat);
    sideWall.position.set(sx, 0.95, 0.56);
    const armRest = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 0.88), gripMat);
    armRest.position.set(sx, 1.32, 0.58);
    const frontHoodPost = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.05, 6), gripMat);
    frontHoodPost.position.set(sx, 1.78, -0.08);
    frontHoodPost.rotation.x = 0.28;
    const rearHoodPost = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.98, 6), gripMat);
    rearHoodPost.position.set(sx, 1.72, 1.16);
    root.add(sideWall, armRest, frontHoodPost, rearHoodPost);
  });

  const passSeat = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.24, 0.8), seatMat);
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
    const rib = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.035, 0.035), gripMat);
    rib.position.set(0, 2.15, rz);
    root.add(rib);
  });

  return {
    root,
    eyeLocal: new THREE.Vector3(0, 1.84, -0.06),
    lookLocal: new THREE.Vector3(0, 1.54, -18),
    steeringPivot,
    steerMode: 'bar',
    steerTiltX: 0,
    steerMult: 0.45,
    speedNeedle: null,
    wipers: [],
  };
}

function buildMotoCockpit(): CockpitRig {
  const root = new THREE.Group();
  const darkMat = new THREE.MeshLambertMaterial({ color: 0x0f172a });
  const seatMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
  const tankMat = new THREE.MeshLambertMaterial({ color: 0xdc2626 });
  const chromeMat = new THREE.MeshLambertMaterial({ color: 0xe2e8f0 });

  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.36, 1.45), darkMat);
  frame.position.set(0, 0.62, 0.1);
  const tank = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.24, 0.54), tankMat);
  tank.position.set(0, 0.94, -0.22);
  const fuelCap = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.03, 10), chromeMat);
  fuelCap.position.set(0, 1.07, -0.22);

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
  root.add(frame, tank, fuelCap, riderSeat, pillionSeat, grabRail, tailCowl, tailLight);

  const steeringPivot = new THREE.Group();
  steeringPivot.position.set(0, 1.15, -0.58);

  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.78, 6), chromeMat);
  bar.rotation.z = Math.PI / 2;
  steeringPivot.add(bar);

  [-0.34, 0.34].forEach((gx) => {
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.16, 6), darkMat);
    grip.rotation.z = Math.PI / 2;
    grip.position.set(gx, 0, 0.02);

    const lever = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.016, 0.02), chromeMat);
    lever.position.set(gx * 0.82, -0.01, -0.045);

    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.18, 5), darkMat);
    stalk.position.set(gx * 0.85, 0.1, -0.02);
    stalk.rotation.z = gx > 0 ? -0.35 : 0.35;

    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.03), darkMat);
    mirror.position.set(gx * 1.05, 0.19, -0.02);
    steeringPivot.add(grip, lever, stalk, mirror);
  });

  const cluster = makeGaugePanel('moto', 0.28, 0.11);
  cluster.group.position.set(0, 0.08, -0.09);
  cluster.group.rotation.x = -0.62;
  steeringPivot.add(cluster.group);

  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.1, 0.02), darkMat);
  visor.position.set(0, 0.14, -0.17);
  visor.rotation.x = -0.6;
  steeringPivot.add(visor);

  root.add(steeringPivot);

  return {
    root,
    eyeLocal: new THREE.Vector3(0, 1.54, 0.16),
    lookLocal: new THREE.Vector3(0, 1.32, -18),
    steeringPivot,
    steerMode: 'bar',
    steerTiltX: 0,
    steerMult: 0.48,
    speedNeedle: cluster.needle,
    wipers: [],
  };
}

function buildCNGCockpit(): CockpitRig {
  const root = new THREE.Group();
  const greenMat = new THREE.MeshLambertMaterial({ color: 0x15803d });
  const yellowMat = new THREE.MeshLambertMaterial({ color: 0xfacc15 });
  const dashMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
  const rexineMat = new THREE.MeshLambertMaterial({ color: 0x111827 });
  const chromeMat = new THREE.MeshLambertMaterial({ color: 0xcbd5e1 });

  // Front cowl & dashboard pushed forward for natural legroom
  const cowl = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.46, 0.5), greenMat);
  cowl.position.set(0, 0.9, -1.04);
  const dashTop = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.08, 0.36), dashMat);
  dashTop.position.set(0, 1.14, -0.96);
  root.add(cowl, dashTop);

  // Full CNG floor & canvas roof extending all the way to the rear
  const floor = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.1, 2.26), rexineMat);
  floor.position.set(0, 0.52, 0.04);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.08, 2.28), rexineMat);
  roof.position.set(0, 1.9, 0.02);
  root.add(floor, roof);

  // Roof ribs
  [-0.55, 0.0, 0.55, 1.05].forEach((rz) => {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.04, 0.04), chromeMat);
    rib.position.set(0, 1.85, rz);
    root.add(rib);
  });

  // Side lower green panels, B/C pillars & classic Bangladeshi CNG protective steel grill rods
  [-0.68, 0.68].forEach((sx) => {
    const sideLower = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.55, 2.22), greenMat);
    sideLower.position.set(sx, 0.82, 0.04);
    const bPillar = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.84, 0.09), rexineMat);
    bPillar.position.set(sx, 1.48, 0.28);
    const cPillar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.84, 0.14), rexineMat);
    cPillar.position.set(sx, 1.48, 1.1);
    const grillBar1 = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.35, 6), chromeMat);
    grillBar1.rotation.x = Math.PI / 2;
    grillBar1.position.set(sx * 0.98, 1.24, 0.42);
    const grillBar2 = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.35, 6), chromeMat);
    grillBar2.rotation.x = Math.PI / 2;
    grillBar2.position.set(sx * 0.98, 1.42, 0.42);
    root.add(sideLower, bPillar, cPillar, grillBar1, grillBar2);
  });

  // Driver seat cushion (low backrest so rear cabin stays unobstructed) & partition rod with meter
  const driverSeat = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.14, 0.44), rexineMat);
  driverSeat.position.set(0, 0.88, 0.02);
  const driverBack = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.36, 0.09), rexineMat);
  driverBack.position.set(0, 1.08, 0.24);
  const partPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.32, 6), yellowMat);
  partPipe.rotation.z = Math.PI / 2;
  partPipe.position.set(0, 1.26, 0.28);
  const fareMeter = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.12, 0.08),
    new THREE.MeshBasicMaterial({ color: 0x065f46 })
  );
  fareMeter.position.set(-0.42, 1.32, -0.78);
  root.add(driverSeat, driverBack, partPipe, fareMeter);

  // Rear passenger bench seat, backrest & rear canvas window frame
  const passBench = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.24, 0.56), rexineMat);
  passBench.position.set(0, 0.88, 0.78);
  const passBack = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.52, 0.14), rexineMat);
  passBack.position.set(0, 1.18, 1.06);
  const rearUpper = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.2, 0.08), rexineMat);
  rearUpper.position.set(0, 1.82, 1.14);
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
  root.add(cluster.group);

  const wipers: THREE.Group[] = [];
  addWindshieldFrame(
    root,
    1.24,
    1.16,
    1.88,
    -1.14,
    0x15803d,
    0.22,
    { text: 'মা-বাবার দোয়া · যশোর CNG', bg: '#facc15', fg: '#15803d' },
    wipers,
    false
  );
  addSideMirrors(root, 0.7, 1.48, -1.0, 0x111827);

  return {
    root,
    eyeLocal: new THREE.Vector3(0, 1.54, 0.02),
    lookLocal: new THREE.Vector3(0, 1.38, -18),
    steeringPivot,
    steerMode: 'bar',
    steerTiltX: 0,
    steerMult: 0.42,
    speedNeedle: cluster.needle,
    wipers,
  };
}

function buildCarCockpit(isVip: boolean): CockpitRig {
  const root = new THREE.Group();
  const halfW = isVip ? 0.86 : 0.78;
  const cabTopY = isVip ? 1.74 : 1.66;
  const dashMat = new THREE.MeshLambertMaterial({ color: 0x181c24 });
  const trimMat = new THREE.MeshLambertMaterial({ color: isVip ? 0x78350f : 0x64748b });
  const hoodMat = new THREE.MeshLambertMaterial({ color: isVip ? 0x0f172a : 0x475569 });
  const seatMat = new THREE.MeshLambertMaterial({ color: isVip ? 0x3b2618 : 0x27303f });
  const pillarMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
  const roofMat = new THREE.MeshLambertMaterial({ color: 0x334155 });

  // Visible front hood
  const hood = new THREE.Mesh(
    new THREE.BoxGeometry(halfW * 2, 0.12, isVip ? 1.15 : 1.05),
    hoodMat
  );
  hood.position.set(0, 0.92, isVip ? -1.52 : -1.42);
  root.add(hood);

  // Dashboard, trim, center console & infotainment
  const dashMain = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2, 0.44, 0.52), dashMat);
  dashMain.position.set(0, 0.92, -0.74);
  const dashTrim = new THREE.Mesh(new THREE.BoxGeometry(halfW * 1.94, 0.055, 0.04), trimMat);
  dashTrim.position.set(0, 1.02, -0.47);
  const centerConsole = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.48, 0.92), dashMat);
  centerConsole.position.set(0, 0.68, -0.35);
  const gearShifter = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.028, 0.18, 6), trimMat);
  gearShifter.position.set(0, 0.96, -0.25);
  const infotain = new THREE.Mesh(
    new THREE.PlaneGeometry(0.24, 0.15),
    new THREE.MeshBasicMaterial({ color: isVip ? 0x1e3a8a : 0x0f766e })
  );
  infotain.position.set(0, 1.01, -0.47);
  root.add(dashMain, dashTrim, centerConsole, gearShifter, infotain);

  // Full cabin floor & roof headliner from windshield to rear C-pillar
  const floor = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2, 0.08, 2.3), dashMat);
  floor.position.set(0, 0.48, 0.25);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(halfW * 1.94, 0.08, 2.26), roofMat);
  roof.position.set(0, cabTopY, 0.24);
  const domeLight = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.025, 0.12),
    new THREE.MeshBasicMaterial({ color: 0xfef3c7 })
  );
  domeLight.position.set(0, cabTopY - 0.04, 0.25);
  const rearMirror = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.07, 0.04), dashMat);
  rearMirror.position.set(0, cabTopY - 0.16, -0.56);
  root.add(floor, roof, domeLight, rearMirror);

  // Left & right door cards, armrests, B-pillars & C-pillars (side windows open!)
  [-1, 1].forEach((side) => {
    const sx = side * halfW;
    const doorLower = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.58, 2.24), dashMat);
    doorLower.position.set(sx, 0.78, 0.25);
    const armrest = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.07, 0.95), trimMat);
    armrest.position.set(sx * 0.96, 0.92, 0.05);
    const bPillar = new THREE.Mesh(new THREE.BoxGeometry(0.1, cabTopY - 1.02, 0.14), pillarMat);
    bPillar.position.set(sx, (cabTopY + 1.02) * 0.5, 0.44);
    const cPillar = new THREE.Mesh(new THREE.BoxGeometry(0.12, cabTopY - 1.02, 0.24), pillarMat);
    cPillar.position.set(sx, (cabTopY + 1.02) * 0.5, 1.24);
    root.add(doorLower, armrest, bPillar, cPillar);
  });

  // Driver & Front Passenger seats (driver backrest sculpted below eye height so looking back sees the rear cabin!)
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

  // Rear windshield frame
  addRearWindowFrame(root, halfW * 1.82, 1.12, cabTopY - 0.04, 1.38, 0x1e293b, 0x181c24, 0.52);

  // Instrument cluster & Steering wheel (ergonomic arm's reach ahead of eyeLocal)
  const cluster = makeGaugePanel('car', 0.42, 0.15);
  cluster.group.position.set(driverX, 1.06, -0.64);
  cluster.group.rotation.x = -0.22;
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
    false
  );
  addSideMirrors(root, halfW + 0.04, 1.18, -0.68, isVip ? 0x0f172a : 0x475569);

  return {
    root,
    eyeLocal: new THREE.Vector3(driverX, 1.36, 0.24),
    lookLocal: new THREE.Vector3(driverX, 1.22, -20),
    steeringPivot,
    steerMode: 'wheel',
    steerTiltX: -0.38,
    steerMult: 2.3,
    speedNeedle: cluster.needle,
    wipers,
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
        ? 0x15803d
        : 0x06a7e2;

  const wallInteriorColor = isTruck
    ? 0x78350f
    : isDD
      ? 0xd6cfc2
      : isLocal
        ? 0xbbe0c5
        : 0xdbeafe;

  const seatColor = isDD ? 0x991b1b : isLocal ? 0x166534 : 0x1d4ed8;

  const dashMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
  const bodyPaintMat = new THREE.MeshLambertMaterial({ color: cabColor });
  const wallMat = new THREE.MeshLambertMaterial({ color: wallInteriorColor });
  const ceilingMat = new THREE.MeshLambertMaterial({ color: 0xe2e8f0 });
  const floorMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
  const aisleMat = new THREE.MeshLambertMaterial({ color: 0x334155 });
  const seatMat = new THREE.MeshLambertMaterial({ color: seatColor });
  const frameMat = new THREE.MeshLambertMaterial({ color: 0x475569 });
  const chromeMat = new THREE.MeshLambertMaterial({ color: 0xd1d5db });
  const poleMat = new THREE.MeshLambertMaterial({ color: isDD ? 0xfacc15 : 0xcbd5e1 });

  const cabW = isTruck ? 2.18 : isDD ? 2.58 : isLocal ? 2.42 : 2.48;
  const halfW = cabW * 0.5;
  const dashY = isTruck ? 1.82 : isDD ? 1.84 : 1.94;
  const glassZ = isTruck ? -3.6 : isDD ? -4.42 : isLocal ? -4.1 : -4.3;
  const dashZ = glassZ + 0.4;
  const topY = isTruck ? 2.7 : isDD ? 2.74 : 2.98;
  const floorY = dashY - 0.64;
  const driverX = isTruck ? 0.54 : 0.62;

  // Front dashboard, exterior nose edge, engine cover & tall gearstick
  const dash = new THREE.Mesh(new THREE.BoxGeometry(cabW, 0.52, 0.62), dashMat);
  dash.position.set(0, dashY - 0.2, dashZ);
  const frontNose = new THREE.Mesh(new THREE.BoxGeometry(cabW + 0.06, 0.34, 0.4), bodyPaintMat);
  frontNose.position.set(0, dashY - 0.14, glassZ - 0.1);
  const engineHood = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.34, 0.88), dashMat);
  engineHood.position.set(-0.08, floorY + 0.17, dashZ + 0.45);
  root.add(dash, frontNose, engineHood);

  const gearStick = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.58, 6), chromeMat);
  gearStick.position.set(0.16, dashY - 0.06, dashZ + 0.54);
  gearStick.rotation.x = 0.18;
  const gearKnob = new THREE.Mesh(
    new THREE.SphereGeometry(0.048, 8, 6),
    new THREE.MeshBasicMaterial({ color: isLocal ? 0xef4444 : 0x38bdf8 })
  );
  gearKnob.position.set(0.16, dashY + 0.22, dashZ + 0.6);
  root.add(gearStick, gearKnob);

  // Driver seat cushion & low backrest (kept below eye level so looking back sees full cabin!)
  const drvCushion = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.16, 0.54), dashMat);
  drvCushion.position.set(driverX, floorY + 0.44, dashZ + 1.06);
  const drvBack = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.46, 0.12), dashMat);
  drvBack.position.set(driverX, floorY + 0.72, dashZ + 1.32);
  root.add(drvCushion, drvBack);

  const cluster = makeGaugePanel('bus', 0.52, 0.19);
  cluster.group.position.set(driverX, dashY + 0.12, dashZ + 0.18);
  cluster.group.rotation.x = -0.35;
  root.add(cluster.group);

  const steeringPivot = makeSteeringWheel(
    0.26,
    isLocal || isTruck ? 2 : 3,
    0x111827,
    0x334155,
    isLocal ? 0x22c55e : isDD ? 0xef4444 : isTruck ? 0xfacc15 : 0x06a7e2
  );
  steeringPivot.position.set(driverX, dashY + 0.1, dashZ + 0.44);
  steeringPivot.rotation.x = -0.82;
  root.add(steeringPivot);

  if (isTruck) {
    // Full Truck Cab Interior (z = -3.60 to -1.50) + Loaded Cargo Bed behind rear cab window (z = -1.35 to +3.85)!
    const cabBackZ = -1.5;
    const cabLen = cabBackZ - glassZ;
    const cabCenterZ = (glassZ + cabBackZ) * 0.5;

    const cabFloor = new THREE.Mesh(new THREE.BoxGeometry(cabW, 0.1, cabLen), floorMat);
    cabFloor.position.set(0, floorY, cabCenterZ);
    const cabRoof = new THREE.Mesh(new THREE.BoxGeometry(cabW + 0.08, 0.1, cabLen + 0.1), bodyPaintMat);
    cabRoof.position.set(0, topY + 0.05, cabCenterZ);
    const cabDome = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.03, 0.12),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    cabDome.position.set(0, topY - 0.01, cabCenterZ);
    root.add(cabFloor, cabRoof, cabDome);

    // Side doors & B-pillars
    [-1, 1].forEach((side) => {
      const sx = side * halfW;
      const doorLower = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.72, cabLen), wallMat);
      doorLower.position.set(sx, floorY + 0.38, cabCenterZ);
      const bPillar = new THREE.Mesh(new THREE.BoxGeometry(0.12, topY - floorY, 0.18), bodyPaintMat);
      bPillar.position.set(sx, (topY + floorY) * 0.5, cabBackZ + 0.04);
      root.add(doorLower, bPillar);
    });

    // Helper bench seat
    const helperSeat = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.18, 0.54), dashMat);
    helperSeat.position.set(-0.5, floorY + 0.42, dashZ + 1.06);
    const helperBack = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.56, 0.12), dashMat);
    helperBack.position.set(-0.5, floorY + 0.74, dashZ + 1.32);
    root.add(helperSeat, helperBack);

    // Rear cab bulkhead with wide rear window looking onto the truck cargo bed
    addRearWindowFrame(root, cabW - 0.1, floorY + 0.78, topY - 0.12, cabBackZ, cabColor, 0x78350f, floorY);

    // Full Wooden/Green Bangladeshi Truck Cargo Bed behind the cab (visible through rear cab window!)
    const cargoMat = new THREE.MeshLambertMaterial({ color: 0x166534 });
    const woodMat = new THREE.MeshLambertMaterial({ color: 0x92400e });
    const sackMat = new THREE.MeshLambertMaterial({ color: 0xd6c7a9 });
    const bedFloor = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.16, 5.2), woodMat);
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

    // Cargo sacks / crates stacked inside the truck bed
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

    // Non-slip bus floor + central aisle strip + full ceiling
    const floor = new THREE.Mesh(new THREE.BoxGeometry(cabW, 0.1, cabinLen), floorMat);
    floor.position.set(0, floorY, cabinMidZ);
    const aisle = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.02, cabinLen - 0.6), aisleMat);
    aisle.position.set(0, floorY + 0.06, cabinMidZ + 0.25);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(cabW + 0.06, 0.1, cabinLen), ceilingMat);
    roof.position.set(0, topY + 0.05, cabinMidZ);
    root.add(floor, aisle, roof);

    // Interior ceiling fluorescent strip lights
    const lightMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3 });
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

    // Overhead chrome grab rails along the full aisle
    [-0.36, 0.36].forEach((rx) => {
      const rail = new THREE.Mesh(
        new THREE.CylinderGeometry(0.018, 0.018, cabinLen - 1.2, 6),
        poleMat
      );
      rail.rotation.x = Math.PI / 2;
      rail.position.set(rx, topY - 0.18, cabinMidZ + 0.3);
      root.add(rail);
    });

    // Lower side walls & upper window headers along full bus length (open windows!)
    const windowBottomY = floorY + 0.82;
    const windowTopY = topY - 0.16;
    [-1, 1].forEach((side) => {
      const sx = side * halfW;
      const lowerWall = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.84, cabinLen), wallMat);
      lowerWall.position.set(sx, floorY + 0.42, cabinMidZ);
      const upperHeader = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.2, cabinLen), wallMat);
      upperHeader.position.set(sx, topY - 0.06, cabinMidZ);
      root.add(lowerWall, upperHeader);
    });

    // Instanced side window pillars/mullions (single draw call!)
    const pillarTransforms: Array<{ x: number; y: number; z: number }> = [];
    const pillarH = windowTopY - windowBottomY;
    const pillarY = (windowTopY + windowBottomY) * 0.5;
    for (let pz = glassZ + 0.95; pz <= rearZ - 0.35; pz += 0.95) {
      pillarTransforms.push({ x: -halfW, y: pillarY, z: pz });
      pillarTransforms.push({ x: halfW, y: pillarY, z: pz });
    }
    makeInstancedBoxes(root, 0.09, pillarH, 0.09, bodyPaintMat, pillarTransforms);

    // Instanced 2+2 passenger seat cushions, backrests & hanging hand-straps (3 draw calls total!)
    const seatCushions: Array<{ x: number; y: number; z: number }> = [];
    const seatBacks: Array<{ x: number; y: number; z: number }> = [];
    const seatHandles: Array<{ x: number; y: number; z: number }> = [];
    const straps: Array<{ x: number; y: number; z: number }> = [];

    const firstRowZ = dashZ + 2.25;
    const lastRowZ = rearZ - 1.15;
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

    // Double-decker interior staircase at rear-left leading to upper deck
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
      makeInstancedBoxes(root, 0.68, 0.08, 0.26, frameMat, steps);
    }

    // Rear bus bulkhead + rear window frame
    addRearWindowFrame(
      root,
      cabW - 0.12,
      floorY + 1.05,
      topY - 0.14,
      rearZ,
      cabColor,
      wallInteriorColor,
      floorY
    );
  }

  const banner = isTruck
    ? { text: 'আল্লাহ ভরসা · যশোর ট্রাক', bg: '#b91c1c', fg: '#fef08a' }
    : isLocal
      ? { text: 'লোকাল সার্ভিস · মা-বাবার দোয়া', bg: '#facc15', fg: '#991b1b' }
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
    true
  );
  addSideMirrors(root, halfW + 0.08, dashY + 0.52, glassZ + 0.05, cabColor);

  const seatedPassengers: THREE.Object3D[] = [];
  if (!isTruck) {
    const rearZ = isDD ? 4.38 : isLocal ? 4.06 : 4.26;
    const firstRowZ = dashZ + 2.25;
    const lastRowZ = rearZ - 1.15;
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

    const seatSpots: Array<{ x: number; z: number }> = [];
    for (let rz = firstRowZ; rz <= lastRowZ; rz += 0.88) {
      const skipLeftForStairs = isDD && rz > 1.7;
      if (!skipLeftForStairs) {
        seatSpots.push({ x: -(halfW - 0.32), z: rz - 0.04 });
        seatSpots.push({ x: -(halfW - 0.66), z: rz - 0.04 });
      }
      seatSpots.push({ x: halfW - 0.32, z: rz - 0.04 });
      seatSpots.push({ x: halfW - 0.66, z: rz - 0.04 });
    }

    const maxSeats = Math.min(14, seatSpots.length);
    for (let i = 0; i < maxSeats; i++) {
      const spot = seatSpots[(i * 3) % seatSpots.length];
      const pax = new THREE.Group();
      const torso = new THREE.Mesh(torsoGeo, shirtMats[i % shirtMats.length]);
      torso.position.y = floorY + 0.68;
      const head = new THREE.Mesh(headGeo, skinMat);
      head.position.y = floorY + 1.02;
      const hair = new THREE.Mesh(hairGeo, hairMat);
      hair.position.y = floorY + 1.04;
      pax.add(torso, head, hair);

      if (!isLocal) {
        // JUST student backpack resting on lap/front
        const bag = new THREE.Mesh(packGeo, packMat);
        bag.position.set(0, floorY + 0.68, -0.14);
        pax.add(bag);
      }

      pax.position.set(spot.x, 0, spot.z);
      pax.visible = false;
      root.add(pax);
      seatedPassengers.push(pax);
    }
  }

  return {
    root,
    eyeLocal: new THREE.Vector3(driverX, dashY + 0.46, dashZ + 1.04),
    lookLocal: new THREE.Vector3(driverX, dashY + 0.24, glassZ - 18),
    steeringPivot,
    steerMode: 'wheel',
    steerTiltX: -0.82,
    steerMult: 2.5,
    speedNeedle: cluster.needle,
    wipers,
    seatedPassengers,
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
    // Pre-build all vehicle cockpits at startup so switching views/vehicles has zero frame hitch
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
    passengerCount = 0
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

    if (rig.seatedPassengers) {
      for (let i = 0; i < rig.seatedPassengers.length; i++) {
        rig.seatedPassengers[i].visible = i < passengerCount;
      }
    }

    if (rig.steerMode === 'wheel') {
      rig.steeringPivot.rotation.set(rig.steerTiltX, 0, steerAngle * rig.steerMult);
    } else {
      rig.steeringPivot.rotation.set(rig.steerTiltX, steerAngle * rig.steerMult, 0);
    }

    if (rig.speedNeedle) {
      const targetAngle = 2.1 - Math.min(1.15, Math.abs(speedRatio)) * 3.7;
      rig.speedNeedle.rotation.z += (targetAngle - rig.speedNeedle.rotation.z) * Math.min(1, 10 * dt);
    }

    if (rig.wipers.length > 0) {
      if (rainIntensity > 0.12) {
        this.wiperPhase += (3.8 + rainIntensity * 3.2) * dt;
        const sweep = Math.sin(this.wiperPhase) * 0.85;
        rig.wipers.forEach((w) => {
          w.rotation.z = sweep;
        });
      } else {
        rig.wipers.forEach((w) => {
          w.rotation.z += (1.15 - w.rotation.z) * Math.min(1, 6 * dt);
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
