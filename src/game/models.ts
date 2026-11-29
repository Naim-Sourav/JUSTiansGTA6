import * as THREE from 'three';
import {
  createBusStopSignTexture,
  createCampusSignboard,
  createDarkMarbleTexture,
  createJustBlueBusSideTexture,
  createJustBlueBusWindshieldTexture,
  createJustCenterMuralTexture,
  createJustDoubleDeckerBoardTexture,
  createJustDoubleDeckerSideTexture,
  createJustSideMuralTexture,
  createJustSignTexture,
  createLocalBusSideTexture,
  createLocalBusWindshieldTexture,
  createRickshawBackArtTexture,
  createRickshawHoodTexture,
  createTerracottaWallTexture,
  getCarGrilleTexture,
  getCarHeadlightTexture,
  getCarTaillightTexture,
  getCrackedGlassTexture,
  getDashTrimTexture,
  getDhakaMetroPlateTexture,
  getInteriorFloorTexture,
  getScrapeDecalTexture,
} from './textures';
import type { DoorSpec } from './types';

export function updateVehicleDoors(mesh: THREE.Group, targetOpen: number, dt: number): number {
  const doors = mesh.userData?.doors as DoorSpec[] | undefined;
  if (!doors || doors.length === 0) return 0;
  const current = typeof mesh.userData.doorOpen === 'number' ? (mesh.userData.doorOpen as number) : 0;
  const clampedTarget = Math.max(0, Math.min(1, targetOpen));
  mesh.userData.doorTarget = clampedTarget;
  const next = current + (clampedTarget - current) * Math.min(1, 5.8 * dt);
  mesh.userData.doorOpen = Math.abs(next - clampedTarget) < 0.004 ? clampedTarget : next;
  const t = mesh.userData.doorOpen as number;
  for (let i = 0; i < doors.length; i++) {
    const d = doors[i];
    d.pivot.rotation.y = d.closedRotY + (d.openRotY - d.closedRotY) * t;
    if (d.pivot2 && typeof d.closedRotY2 === 'number' && typeof d.openRotY2 === 'number') {
      d.pivot2.rotation.y = d.closedRotY2 + (d.openRotY2 - d.closedRotY2) * t;
    }
  }
  return t;
}

function buildBusDoorBay(
  g: THREE.Group,
  halfW: number,
  doorZMin: number,
  doorZMax: number,
  sillY: number,
  topY: number,
  bodyMat: THREE.Material,
  darkMat: THREE.Material,
  glassMat: THREE.Material,
  accentColor: number
): DoorSpec {
  const doorLen = doorZMax - doorZMin;
  const doorH = topY - sillY;
  const doorMidZ = (doorZMin + doorZMax) * 0.5;
  const cavityDepth = 0.44;
  const innerX = -halfW + cavityDepth;

  // Dark stairwell cavity walls & step-well backdrop
  const stepWellBack = new THREE.Mesh(new THREE.BoxGeometry(0.06, doorH, doorLen), darkMat);
  stepWellBack.position.set(innerX, sillY + doorH * 0.5, doorMidZ);
  const stepWellFront = new THREE.Mesh(new THREE.BoxGeometry(cavityDepth, doorH, 0.06), darkMat);
  stepWellFront.position.set(-halfW + cavityDepth * 0.5, sillY + doorH * 0.5, doorZMin + 0.03);
  const stepWellRear = new THREE.Mesh(new THREE.BoxGeometry(cavityDepth, doorH, 0.06), darkMat);
  stepWellRear.position.set(-halfW + cavityDepth * 0.5, sillY + doorH * 0.5, doorZMax - 0.03);
  g.add(stepWellBack, stepWellFront, stepWellRear);

  // Textured diamond-plate steps & warm amber stairwell light
  const stepMat = new THREE.MeshLambertMaterial({ map: getInteriorFloorTexture('diamond_plate') });
  const step1 = new THREE.Mesh(new THREE.BoxGeometry(cavityDepth, 0.07, doorLen - 0.06), stepMat);
  step1.position.set(-halfW + cavityDepth * 0.5, sillY + 0.05, doorMidZ);
  const step2 = new THREE.Mesh(new THREE.BoxGeometry(cavityDepth * 0.62, 0.07, doorLen - 0.06), stepMat);
  step2.position.set(-halfW + cavityDepth * 0.72, sillY + 0.28, doorMidZ);
  const stepLight = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.04, doorLen * 0.6),
    new THREE.MeshBasicMaterial({ color: 0xfef08a })
  );
  stepLight.position.set(-halfW + 0.16, topY - 0.04, doorMidZ);
  const grabPole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.022, 0.022, doorH - 0.12, 6),
    new THREE.MeshLambertMaterial({ color: 0xfacc15 })
  );
  grabPole.position.set(-halfW + 0.12, sillY + doorH * 0.5, doorZMax - 0.1);
  g.add(step1, step2, stepLight, grabPole);

  // Two-leaf bi-fold pneumatic bus door hinged at front & rear jambs
  const leafLen = doorLen * 0.49;
  const trimMat = new THREE.MeshLambertMaterial({ color: accentColor });

  const pivot1 = new THREE.Group();
  pivot1.position.set(-halfW - 0.015, sillY, doorZMin);
  const leaf1Body = new THREE.Mesh(new THREE.BoxGeometry(0.05, doorH - 0.02, leafLen), bodyMat);
  leaf1Body.position.set(0, doorH * 0.5, leafLen * 0.5);
  const leaf1Win = new THREE.Mesh(new THREE.BoxGeometry(0.065, doorH * 0.46, leafLen * 0.72), glassMat);
  leaf1Win.position.set(0, doorH * 0.66, leafLen * 0.5);
  const leaf1Strip = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.09, leafLen * 0.88), trimMat);
  leaf1Strip.position.set(0, doorH * 0.24, leafLen * 0.5);
  pivot1.add(leaf1Body, leaf1Win, leaf1Strip);

  const pivot2 = new THREE.Group();
  pivot2.position.set(-halfW - 0.015, sillY, doorZMax);
  const leaf2Body = new THREE.Mesh(new THREE.BoxGeometry(0.05, doorH - 0.02, leafLen), bodyMat);
  leaf2Body.position.set(0, doorH * 0.5, -leafLen * 0.5);
  const leaf2Win = new THREE.Mesh(new THREE.BoxGeometry(0.065, doorH * 0.46, leafLen * 0.72), glassMat);
  leaf2Win.position.set(0, doorH * 0.66, -leafLen * 0.5);
  const leaf2Strip = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.09, leafLen * 0.88), trimMat);
  leaf2Strip.position.set(0, doorH * 0.24, -leafLen * 0.5);
  pivot2.add(leaf2Body, leaf2Win, leaf2Strip);

  g.add(pivot1, pivot2);

  return {
    pivot: pivot1,
    closedRotY: 0,
    openRotY: -1.35,
    pivot2,
    closedRotY2: 0,
    openRotY2: 1.35,
  };
}

function buildSegmentedBusBody(
  g: THREE.Group,
  width: number,
  bodyBotY: number,
  bodyTopY: number,
  frontZ: number,
  rearZ: number,
  doorZMin: number,
  doorZMax: number,
  doorSillY: number,
  doorTopY: number,
  bodyMat: THREE.Material
): void {
  const fullH = bodyTopY - bodyBotY;
  const fullMidY = (bodyTopY + bodyBotY) * 0.5;
  const halfW = width * 0.5;
  const cavityDepth = 0.44;

  // Rear main body behind doorway
  const mainLen = rearZ - doorZMax;
  const mainBody = new THREE.Mesh(new THREE.BoxGeometry(width, fullH, mainLen, 4, 4, 8), bodyMat);
  mainBody.position.set(0, fullMidY, (doorZMax + rearZ) * 0.5);
  mainBody.userData.deformable = true;

  // Front nose section ahead of doorway
  const frontLen = doorZMin - frontZ;
  const frontBody = new THREE.Mesh(new THREE.BoxGeometry(width, fullH, frontLen, 4, 4, 2), bodyMat);
  frontBody.position.set(0, fullMidY, (frontZ + doorZMin) * 0.5);
  frontBody.userData.deformable = true;

  // Right-side & center mass spanning the doorway zone (leaves left cavity hollow!)
  const doorSpanLen = doorZMax - doorZMin;
  const doorMidZ = (doorZMin + doorZMax) * 0.5;
  const innerSpanW = width - cavityDepth;
  const innerBlock = new THREE.Mesh(new THREE.BoxGeometry(innerSpanW, fullH, doorSpanLen, 3, 4, 2), bodyMat);
  innerBlock.position.set(cavityDepth * 0.5, fullMidY, doorMidZ);
  innerBlock.userData.deformable = true;

  // Step sill below door & lintel header above door
  const sillH = Math.max(0.08, doorSillY - bodyBotY);
  const sillMesh = new THREE.Mesh(new THREE.BoxGeometry(cavityDepth, sillH, doorSpanLen), bodyMat);
  sillMesh.position.set(-halfW + cavityDepth * 0.5, bodyBotY + sillH * 0.5, doorMidZ);

  const headerH = Math.max(0.14, bodyTopY - doorTopY);
  const headerMesh = new THREE.Mesh(new THREE.BoxGeometry(cavityDepth, headerH, doorSpanLen), bodyMat);
  headerMesh.position.set(-halfW + cavityDepth * 0.5, doorTopY + headerH * 0.5, doorMidZ);

  g.add(mainBody, frontBody, innerBlock, sillMesh, headerMesh);
}

function cropSidePlaneBehindDoor(
  widthFull: number,
  height: number,
  fullMinZ: number,
  fullMaxZ: number,
  cutZ: number,
  mat: THREE.Material,
  xPos: number,
  yPos: number
): THREE.Mesh {
  const newLen = fullMaxZ - cutZ;
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(newLen, height, 8, 3), mat);
  plane.position.set(xPos, yPos, (cutZ + fullMaxZ) * 0.5);
  plane.rotation.y = -Math.PI / 2;
  plane.userData.deformable = true;

  const uStart = Math.max(0, (cutZ - fullMinZ) / (fullMaxZ - fullMinZ));
  const uv = plane.geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    uv.setX(i, uStart + uv.getX(i) * (1 - uStart));
  }
  uv.needsUpdate = true;
  return plane;
}

export const ROAD_HALF_W = 5.6;

// Pre-allocated math helpers to minimize GC during collisions
const _impactPoint = new THREE.Vector3();
const _inwardDir = new THREE.Vector3();
const _invQuat = new THREE.Quaternion();
const _childImpact = new THREE.Vector3();
const _childInward = new THREE.Vector3();

function createDiagonalBeam(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  thickness: number,
  depth: number,
  mat: THREE.Material,
  zPos = 0
): THREE.Mesh {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(len, thickness, depth), mat);
  mesh.position.set((x1 + x2) / 2, (y1 + y2) / 2, zPos);
  mesh.rotation.z = Math.atan2(dy, dx);
  return mesh;
}

function createTrianglePanel(
  p1: [number, number],
  p2: [number, number],
  p3: [number, number],
  mat: THREE.Material,
  zPos = 0,
  depth = 0.55
): THREE.Mesh {
  const shape = new THREE.Shape();
  shape.moveTo(p1[0], p1[1]);
  shape.lineTo(p2[0], p2[1]);
  shape.lineTo(p3[0], p3[1]);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.z = zPos - depth / 2;
  return mesh;
}

function createJustSteelGate(width: number, height: number, circleRadius: number): THREE.Group {
  const g = new THREE.Group();
  const whiteSteel = new THREE.MeshLambertMaterial({ color: 0xf1f5f9 });
  const redAccent = new THREE.MeshBasicMaterial({ color: 0xb91c1c });

  [0.25, height * 0.52, height].forEach((ry) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(width, 0.08, 0.08), whiteSteel);
    rail.position.y = ry;
    g.add(rail);
  });

  const count = Math.floor(width / 0.34);
  for (let i = 0; i <= count; i++) {
    const px = -width / 2 + (i / count) * width;
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, height, 6), whiteSteel);
    bar.position.set(px, height / 2 + 0.12, 0);
    g.add(bar);
  }

  const ringOuter = new THREE.Mesh(new THREE.TorusGeometry(circleRadius, 0.055, 8, 24), whiteSteel);
  ringOuter.position.set(0, height * 0.78, 0.04);
  g.add(ringOuter);

  const ringInner = new THREE.Mesh(new THREE.TorusGeometry(circleRadius * 0.52, 0.05, 8, 20), redAccent);
  ringInner.position.set(0, height * 0.78, 0.05);
  g.add(ringInner);

  for (let s = 0; s < 16; s++) {
    const ang = (s / 16) * Math.PI * 2;
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(circleRadius * 0.96, 0.035, 0.04), whiteSteel);
    spoke.position.set(
      Math.cos(ang) * circleRadius * 0.52,
      height * 0.78 + Math.sin(ang) * circleRadius * 0.52,
      0.04
    );
    spoke.rotation.z = ang;
    g.add(spoke);
  }
  return g;
}

function addCampusLabel(
  parent: THREE.Group,
  text: string,
  x: number,
  y: number,
  z: number,
  w = 8,
  h = 1.5,
  rotY = 0,
  bg = '#0f172a',
  fg = '#facc15'
): void {
  const mat = new THREE.MeshBasicMaterial({ map: createCampusSignboard(text, bg, fg), side: THREE.DoubleSide });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  sign.position.set(x, y, z);
  sign.rotation.y = rotY;
  parent.add(sign);
}

export function buildJustUniversityGate(scene: THREE.Scene): THREE.Group {
  const grp = new THREE.Group();

  const marbleMat = new THREE.MeshLambertMaterial({ map: createDarkMarbleTexture() });
  const brickMat = new THREE.MeshLambertMaterial({ map: createTerracottaWallTexture(2, 4) });
  const triTerracottaMat = new THREE.MeshLambertMaterial({ color: 0xc97b3e });
  const whiteConcrete = new THREE.MeshLambertMaterial({ color: 0xf4f5f7 });
  const louverMat = new THREE.MeshLambertMaterial({ color: 0xe2e8f0 });
  const darkVoidMat = new THREE.MeshLambertMaterial({ color: 0x0f1218 });

  const apron = new THREE.Mesh(
    new THREE.BoxGeometry(24, 0.08, 7.6),
    new THREE.MeshLambertMaterial({
      color: 0xc2b8a8,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  apron.position.set(0, 0.25, -0.4);
  grp.add(apron);

  // LEFT DARK MARBLE PILLAR TOWER
  const leftTower = new THREE.Mesh(new THREE.BoxGeometry(2.5, 7.6, 2.2), marbleMat);
  leftTower.position.set(-9.8, 3.8, 0);
  grp.add(leftTower);

  const leftCap = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.45, 2.4), marbleMat);
  leftCap.position.set(-9.8, 7.65, 0);
  leftCap.rotation.z = -0.14;
  grp.add(leftCap);

  const leftDoor = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.8, 0.2), darkVoidMat);
  leftDoor.position.set(-9.9, 1.5, 1.06);
  grp.add(leftDoor);

  for (let i = 0; i < 12; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.08, 0.12), louverMat);
    slat.position.set(-9.8, 4.15 + i * 0.26, 1.08);
    grp.add(slat);
  }

  const leftMural = new THREE.Mesh(
    new THREE.PlaneGeometry(1.85, 3.1),
    new THREE.MeshBasicMaterial({ map: createJustSideMuralTexture('left') })
  );
  leftMural.position.set(-8.1, 2.05, 1.12);
  grp.add(leftMural);
  const leftMuralBacking = new THREE.Mesh(new THREE.BoxGeometry(2.0, 3.3, 1.8), marbleMat);
  leftMuralBacking.position.set(-8.1, 1.9, 0.18);
  grp.add(leftMuralBacking);

  // RIGHT TALL DARK MARBLE PILLAR TOWER
  const rightTower = new THREE.Mesh(new THREE.BoxGeometry(2.8, 11.4, 2.4), marbleMat);
  rightTower.position.set(9.8, 5.7, 0);
  grp.add(rightTower);

  const rightCap = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.5, 2.6), marbleMat);
  rightCap.position.set(9.8, 11.55, 0);
  rightCap.rotation.z = 0.18;
  grp.add(rightCap);

  for (let i = 0; i < 18; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.09, 0.14), louverMat);
    slat.position.set(9.7, 4.6 + i * 0.3, 1.18);
    grp.add(slat);
  }

  const rightMural = new THREE.Mesh(
    new THREE.PlaneGeometry(2.05, 3.3),
    new THREE.MeshBasicMaterial({ map: createJustSideMuralTexture('right') })
  );
  rightMural.position.set(9.65, 2.15, 1.24);
  grp.add(rightMural);

  // CENTRAL TERRACOTTA BRICK PILLAR
  const centerPillar = new THREE.Mesh(new THREE.BoxGeometry(3.15, 6.4, 1.95), brickMat);
  centerPillar.position.set(-0.8, 3.2, 0);
  grp.add(centerPillar);

  const plinthBase = new THREE.Mesh(new THREE.BoxGeometry(3.7, 0.32, 1.2), marbleMat);
  plinthBase.position.set(-0.8, 0.28, 1.25);
  const plinthTop = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.28, 0.85), marbleMat);
  plinthTop.position.set(-0.8, 0.56, 1.15);
  grp.add(plinthBase, plinthTop);

  const centerMural = new THREE.Mesh(
    new THREE.PlaneGeometry(2.25, 2.85),
    new THREE.MeshBasicMaterial({ map: createJustCenterMuralTexture() })
  );
  centerMural.position.set(-0.8, 2.85, 1.0);
  grp.add(centerMural);

  // SIGNBOARD BEAM
  const signBeam = new THREE.Mesh(new THREE.BoxGeometry(9.6, 1.05, 1.25), whiteConcrete);
  signBeam.position.set(-3.9, 6.55, 0.55);
  grp.add(signBeam);

  const signFace = new THREE.Mesh(
    new THREE.PlaneGeometry(9.4, 0.96),
    new THREE.MeshBasicMaterial({ map: createJustSignTexture() })
  );
  signFace.position.set(-3.9, 6.55, 1.2);
  grp.add(signFace);

  // GEOMETRIC WHITE ARCHES & TERRACOTTA TRIANGLES
  const finLeft = new THREE.Mesh(new THREE.BoxGeometry(0.45, 12.2, 1.4), whiteConcrete);
  finLeft.position.set(-2.35, 6.1, 0.25);
  const finRight = new THREE.Mesh(new THREE.BoxGeometry(0.45, 14.0, 1.4), whiteConcrete);
  finRight.position.set(0.75, 7.0, 0.25);
  grp.add(finLeft, finRight);

  grp.add(createDiagonalBeam(-8.6, 3.8, -2.35, 10.7, 0.58, 1.25, whiteConcrete, 0.25));
  grp.add(createDiagonalBeam(-7.2, 3.8, -2.35, 9.2, 0.42, 1.15, whiteConcrete, 0.25));

  for (let k = 0; k < 8; k++) {
    const t = 0.14 + k * 0.105;
    const rx = -8.2 + t * 5.6;
    const ry = 4.2 + t * 5.9;
    const rung = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.1, 0.9), whiteConcrete);
    rung.position.set(rx, ry, 0.25);
    rung.rotation.z = -0.65;
    grp.add(rung);
  }

  grp.add(createDiagonalBeam(-2.35, 10.7, 0.75, 13.5, 0.62, 1.25, whiteConcrete, 0.25));
  grp.add(createDiagonalBeam(0.75, 13.5, 8.6, 9.6, 0.65, 1.25, whiteConcrete, 0.25));
  grp.add(createDiagonalBeam(-2.35, 10.4, 8.4, 10.8, 0.55, 1.15, whiteConcrete, 0.25));
  grp.add(createDiagonalBeam(0.75, 9.7, 5.1, 6.4, 0.55, 1.2, whiteConcrete, 0.25));
  grp.add(createDiagonalBeam(0.75, 6.4, 4.9, 6.4, 0.52, 1.15, whiteConcrete, 0.25));
  grp.add(createDiagonalBeam(4.5, 10.6, 8.6, 8.3, 0.45, 1.1, whiteConcrete, 0.25));

  grp.add(createTrianglePanel([-2.15, 7.1], [-2.15, 10.3], [0.55, 9.7], triTerracottaMat, 0.15, 0.5));
  grp.add(createTrianglePanel([0.95, 10.8], [0.95, 13.1], [5.8, 10.8], triTerracottaMat, 0.15, 0.5));
  grp.add(createTrianglePanel([0.95, 6.65], [0.95, 9.4], [4.5, 6.65], triTerracottaMat, 0.15, 0.5));

  const pergolaGrp = new THREE.Group();
  for (let i = 0; i < 14; i++) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 2.2), whiteConcrete);
    rib.position.set(-8.6 + i * 0.42, 10.2, -1.6);
    pergolaGrp.add(rib);
  }
  grp.add(pergolaGrp);

  // White steel gates swung open
  const leftGate = createJustSteelGate(4.6, 2.75, 0.95);
  leftGate.position.set(-6.9, 0.22, -2.2);
  leftGate.rotation.y = Math.PI * 0.44;
  grp.add(leftGate);

  const rightGate = createJustSteelGate(7.4, 2.75, 1.18);
  rightGate.position.set(7.9, 0.22, -3.7);
  rightGate.rotation.y = -Math.PI * 0.46;
  grp.add(rightGate);

  // Extended Campus Front Boundary Walls
  const wallMat = new THREE.MeshLambertMaterial({ color: 0xd6d3cd });
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(122, 2.6, 0.45), wallMat);
  leftWall.position.set(-72, 1.3, 0.2);
  const leftWallCap = new THREE.Mesh(new THREE.BoxGeometry(122.2, 0.22, 0.58), marbleMat);
  leftWallCap.position.set(-72, 2.65, 0.2);

  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(62, 2.6, 0.45), wallMat);
  rightWall.position.set(42, 1.3, 0.2);
  const rightWallCap = new THREE.Mesh(new THREE.BoxGeometry(62.2, 0.22, 0.58), marbleMat);
  rightWallCap.position.set(42, 2.65, 0.2);
  grp.add(leftWall, leftWallCap, rightWall, rightWallCap);

  // Lush green campus ground
  const lawn = new THREE.Mesh(
    new THREE.PlaneGeometry(226, 146),
    new THREE.MeshLambertMaterial({ color: 0x3b8c3e })
  );
  lawn.rotation.x = -Math.PI / 2;
  lawn.position.set(-30, 0.08, -72);
  grp.add(lawn);

  const roadMat = new THREE.MeshLambertMaterial({
    color: 0x9aa0a6,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const addRoad = (w: number, len: number, x: number, z: number, rotY = 0) => {
    const r = new THREE.Mesh(new THREE.PlaneGeometry(w, len), roadMat);
    r.rotation.x = -Math.PI / 2;
    r.rotation.z = rotY;
    r.position.set(x, 0.19, z);
    grp.add(r);
  };

  addRoad(8.5, 126, 1.5, -62);
  addRoad(154, 6.2, -52, -60);
  addRoad(34, 5.2, 18, -20);
  addRoad(5.2, 34, 34, -36);
  addRoad(20, 4.8, 42, -38);
  addRoad(30, 4.6, -15, -72, 0.65);
  addRoad(30, 4.6, -32, -72, -0.65);
  addRoad(5.2, 52, -94, -86);
  addRoad(5.0, 56, -64, -88);
  addRoad(5.8, 120, -126, -62);
  addRoad(156, 5.5, -48, -122);

  // 1. JUST PLAYGROUND
  const fieldMat = new THREE.MeshLambertMaterial({
    color: 0x2f9e44,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const pitch = new THREE.Mesh(new THREE.PlaneGeometry(38, 42), fieldMat);
  pitch.rotation.x = -Math.PI / 2;
  pitch.position.set(-24, 0.14, -34);
  grp.add(pitch);

  const lineMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
  const midLine = new THREE.Mesh(new THREE.PlaneGeometry(36, 0.35), lineMat);
  midLine.rotation.x = -Math.PI / 2;
  midLine.position.set(-24, 0.16, -34);
  const centerCircle = new THREE.Mesh(new THREE.RingGeometry(4.6, 5.0, 28), lineMat);
  centerCircle.rotation.x = -Math.PI / 2;
  centerCircle.position.set(-24, 0.16, -34);
  grp.add(midLine, centerCircle);

  [-14.5, -53.5].forEach((gz) => {
    const postL = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.5, 6), whiteConcrete);
    postL.position.set(-27.2, 1.35, gz);
    const postR = postL.clone();
    postR.position.x = -20.8;
    const crossbar = new THREE.Mesh(new THREE.BoxGeometry(6.5, 0.16, 0.16), whiteConcrete);
    crossbar.position.set(-24, 2.6, gz);
    grp.add(postL, postR, crossbar);
  });
  addCampusLabel(grp, 'যবিপ্রবি খেলার মাঠ', -24, 4.2, -13, 9, 1.6, 0, '#14532d', '#fef08a');

  // 2. CAFETERIA
  const cafeMat = new THREE.MeshLambertMaterial({ color: 0xf5ebe0 });
  const cafeRoofMat = new THREE.MeshLambertMaterial({ color: 0xd97706 });
  const cafeMain = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 5.8, 4.4, 16), cafeMat);
  cafeMain.position.set(13.5, 2.2, -11.5);
  const cafeWing = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.4, 3.8, 14), cafeMat);
  cafeWing.position.set(18.2, 1.9, -13.5);
  const cafeRoof = new THREE.Mesh(new THREE.CylinderGeometry(6.0, 6.0, 0.4, 16), cafeRoofMat);
  cafeRoof.position.set(13.5, 4.5, -11.5);
  grp.add(cafeMain, cafeWing, cafeRoof);
  addCampusLabel(grp, 'ক্যাফেটেরিয়া', 13.5, 5.6, -6.0, 6.2, 1.3, 0, '#9a3412', '#fef08a');

  // 3. ACADEMIC BUILDING COMPLEX
  const acadBrickMat = new THREE.MeshLambertMaterial({ map: createTerracottaWallTexture(2, 6) });
  const winDark = new THREE.MeshBasicMaterial({ color: 0x1e293b });
  const acadGrp = new THREE.Group();
  const acadBody = new THREE.Mesh(
    new THREE.BoxGeometry(13.5, 17.5, 11.5),
    new THREE.MeshLambertMaterial({ color: 0xe5e7eb })
  );
  acadBody.position.y = 8.75;
  acadGrp.add(acadBody);
  for (let fl = 0; fl < 6; fl++) {
    const fy = 2.4 + fl * 2.55;
    const brickBand = new THREE.Mesh(new THREE.BoxGeometry(8.2, 1.95, 0.24), acadBrickMat);
    brickBand.position.set(-1.2, fy, 5.82);
    const winBay = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.65, 0.24), winDark);
    winBay.position.set(4.5, fy, 5.82);
    acadGrp.add(brickBand, winBay);
  }
  acadGrp.position.set(19.5, 0, -40);
  grp.add(acadGrp);
  addCampusLabel(grp, 'একাডেমিক ভবন', 19.5, 19.0, -34, 9.5, 1.8, 0, '#1e3a8a', '#ffffff');

  // 4. SHAHID MOSHIUR RAHMAN HALL
  const smrMat = new THREE.MeshLambertMaterial({ color: 0xede5d8 });
  const smrTrim = new THREE.MeshLambertMaterial({ color: 0xb45309 });
  const smrNorth = new THREE.Mesh(new THREE.BoxGeometry(20, 13, 5.5), smrMat);
  smrNorth.position.set(57, 6.5, -50);
  const smrSouth = new THREE.Mesh(new THREE.BoxGeometry(20, 13, 5.5), smrMat);
  smrSouth.position.set(57, 6.5, -24);
  const smrEast = new THREE.Mesh(new THREE.BoxGeometry(5.8, 13, 31.5), smrMat);
  smrEast.position.set(64.2, 6.5, -37);
  const smrRoofTrim = new THREE.Mesh(new THREE.BoxGeometry(20.4, 0.5, 5.8), smrTrim);
  smrRoofTrim.position.set(57, 13.1, -24);
  grp.add(smrNorth, smrSouth, smrEast, smrRoofTrim);
  addCampusLabel(grp, 'শহীদ মসিউর রহমান হল', 55, 14.5, -21, 11.5, 1.8, -Math.PI / 2, '#7c2d12', '#fef08a');

  // 5. FISHERIES & RESEARCH PONDS
  const pondMat = new THREE.MeshLambertMaterial({
    color: 0x38bdf8,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const fishPond = new THREE.Mesh(new THREE.PlaneGeometry(24, 42), pondMat);
  fishPond.rotation.x = -Math.PI / 2;
  fishPond.position.set(56, 0.16, -86);
  grp.add(fishPond);
  addCampusLabel(grp, 'ফিশারিজ ব্রুড রিয়ারিং পন্ড', 56, 3.2, -66, 11, 1.6, 0, '#0369a1', '#ffffff');

  const resPond = new THREE.Mesh(new THREE.PlaneGeometry(16, 14), pondMat);
  resPond.rotation.x = -Math.PI / 2;
  resPond.position.set(17, 0.16, -74);
  grp.add(resPond);
  addCampusLabel(grp, 'গবেষণা পুকুর', 17, 2.8, -67, 7, 1.4, 0, '#0284c7', '#ffffff');

  const triWingA = new THREE.Mesh(new THREE.BoxGeometry(22, 11, 4.8), new THREE.MeshLambertMaterial({ color: 0xe2e8f0 }));
  triWingA.position.set(24, 5.5, -88);
  const triWingB = new THREE.Mesh(new THREE.BoxGeometry(22, 11, 4.8), new THREE.MeshLambertMaterial({ color: 0xdbeafe }));
  triWingB.position.set(22, 5.5, -98);
  triWingB.rotation.y = 0.62;
  grp.add(triWingA, triWingB);

  // 6. ADOMO EKATTOR
  const plaza = new THREE.Mesh(
    new THREE.CylinderGeometry(5.2, 5.8, 0.65, 6),
    new THREE.MeshLambertMaterial({ color: 0xd6d3d1 })
  );
  plaza.position.set(-24, 0.35, -74);
  const pedestal = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 1.8, 3.2),
    new THREE.MeshLambertMaterial({ color: 0x991b1b })
  );
  pedestal.position.set(-24, 1.5, -74);
  const sculpture = new THREE.Mesh(
    new THREE.ConeGeometry(1.15, 4.6, 5),
    new THREE.MeshLambertMaterial({ color: 0xd97706 })
  );
  sculpture.position.set(-24, 4.7, -74);
  grp.add(plaza, pedestal, sculpture);
  addCampusLabel(grp, 'অদম্য একাত্তর', -24, 7.6, -74, 7.2, 1.4, 0, '#7f1d1d', '#fde047');

  // 7. CENTRAL LIBRARY
  const libMat = new THREE.MeshLambertMaterial({ color: 0xf3ead8 });
  const libBase = new THREE.Mesh(new THREE.BoxGeometry(19, 8.5, 4.2), libMat);
  libBase.position.set(-45, 4.25, -70);
  const libLeft = new THREE.Mesh(new THREE.BoxGeometry(16, 8.5, 4.0), libMat);
  libLeft.position.set(-50, 4.25, -77);
  libLeft.rotation.y = -0.92;
  const libRight = new THREE.Mesh(new THREE.BoxGeometry(16, 8.5, 4.0), libMat);
  libRight.position.set(-40, 4.25, -77);
  libRight.rotation.y = 0.92;
  grp.add(libBase, libLeft, libRight);
  addCampusLabel(grp, 'সেন্ট্রাল লাইব্রেরি', -45, 9.8, -67.5, 9, 1.6, 0, '#1e293b', '#facc15');

  // 8. ADMINISTRATIVE BUILDING
  const adminGrp = new THREE.Group();
  const adminMat = new THREE.MeshLambertMaterial({ color: 0xe2e8f0 });
  const aSide1 = new THREE.Mesh(new THREE.BoxGeometry(16, 11.5, 3.6), adminMat);
  aSide1.position.set(0, 5.75, 6.2);
  const aSide2 = aSide1.clone();
  aSide2.position.z = -6.2;
  const aSide3 = new THREE.Mesh(new THREE.BoxGeometry(3.6, 11.5, 16), adminMat);
  aSide3.position.set(6.2, 5.75, 0);
  const aSide4 = aSide3.clone();
  aSide4.position.x = -6.2;
  adminGrp.add(aSide1, aSide2, aSide3, aSide4);
  adminGrp.position.set(-37, 0, -96);
  adminGrp.rotation.y = Math.PI / 4;
  grp.add(adminGrp);
  addCampusLabel(grp, 'প্রশাসনিক ভবন', -37, 13.0, -87, 9.5, 1.7, 0, '#0f172a', '#38bdf8');

  // 9. MEDICAL CENTER
  const medBody = new THREE.Mesh(
    new THREE.BoxGeometry(14, 7.5, 8.5),
    new THREE.MeshLambertMaterial({ color: 0xf8fafc })
  );
  medBody.position.set(-10, 3.75, -114);
  const crossV = new THREE.Mesh(
    new THREE.BoxGeometry(0.9, 2.8, 0.2),
    new THREE.MeshBasicMaterial({ color: 0xdc2626 })
  );
  crossV.position.set(-10, 5.2, -109.6);
  const crossH = new THREE.Mesh(
    new THREE.BoxGeometry(2.8, 0.9, 0.2),
    new THREE.MeshBasicMaterial({ color: 0xdc2626 })
  );
  crossH.position.set(-10, 5.2, -109.6);
  grp.add(medBody, crossV, crossH);
  addCampusLabel(grp, 'ডাঃ এম আর খান মেডিক্যাল', -10, 8.8, -109.5, 10.5, 1.6, 0, '#991b1b', '#ffffff');

  // 10. BIOMEDICAL DEPT, TARAMON BIBI HALL & KAPOTAKKHO TOWER
  const bioBldg = new THREE.Mesh(
    new THREE.BoxGeometry(16, 9.5, 10),
    new THREE.MeshLambertMaterial({ color: 0xf1e8d9 })
  );
  bioBldg.position.set(-56, 4.75, -18);
  grp.add(bioBldg);
  addCampusLabel(grp, 'বায়োমেডিক্যাল ডিপার্টমেন্ট', -56, 10.6, -12.8, 10.5, 1.6, 0, '#1e3a8a', '#fef08a');

  const taramonHall = new THREE.Mesh(
    new THREE.BoxGeometry(14, 14, 10),
    new THREE.MeshLambertMaterial({ color: 0xfde2e4 })
  );
  taramonHall.position.set(-72, 7, -96);
  grp.add(taramonHall);
  addCampusLabel(grp, 'বীরপ্রতীক তারামন বিবি হল', -72, 15.2, -90.8, 11, 1.7, 0, '#831843', '#ffffff');

  const kapotakkho = new THREE.Mesh(
    new THREE.BoxGeometry(26, 20, 11),
    new THREE.MeshLambertMaterial({ color: 0xdce4ee })
  );
  kapotakkho.position.set(-96, 10, -112);
  const kapoBand = new THREE.Mesh(new THREE.BoxGeometry(26.4, 2.2, 11.4), acadBrickMat);
  kapoBand.position.set(-96, 18.2, -112);
  grp.add(kapotakkho, kapoBand);
  addCampusLabel(grp, 'কপোতাক্ষ টাওয়ার', -96, 21.5, -106.2, 11, 1.9, 0, '#0f172a', '#38bdf8');

  // 11. VC BUNGALOW, WEST POND & BERLIN ROAD
  const vcBungalow = new THREE.Mesh(
    new THREE.BoxGeometry(11, 5.5, 8),
    new THREE.MeshLambertMaterial({ color: 0xfef3c7 })
  );
  vcBungalow.position.set(-114, 2.75, -82);
  grp.add(vcBungalow);
  addCampusLabel(grp, 'ভিসি বাংলো', -114, 6.6, -77.8, 6.5, 1.3, 0, '#365314', '#fef08a');

  const westPond = new THREE.Mesh(new THREE.PlaneGeometry(34, 26), pondMat);
  westPond.rotation.x = -Math.PI / 2;
  westPond.position.set(-100, 0.16, -32);
  grp.add(westPond);
  addCampusLabel(grp, 'বার্লিন রোড ও আরণ্যক পার্ক', -114, 3.8, -18, 11, 1.6, 0, '#14532d', '#fef08a');

  // Campus trees
  const trunkMat = new THREE.MeshLambertMaterial({ color: 0x5c3a21 });
  const leafMat = new THREE.MeshLambertMaterial({ color: 0x1f6e2d });
  const gulmoharMat = new THREE.MeshLambertMaterial({ color: 0xdc2626 });

  const trees: Array<[number, number, boolean]> = [
    [-8.5, -8, false], [-5.5, -24, true], [-5.5, -48, false],
    [8.2, -26, false], [8.2, -52, true], [10.0, -78, false],
    [-18, -64, true], [-34, -64, false], [-54, -64, false],
    [-84, -64, true], [-118, -22, false], [-118, -44, true],
    [-118, -68, false], [-82, -16, false], [36, -12, true],
    [42, -62, false], [-62, -114, false], [-22, -114, true],
  ];

  trees.forEach(([tx, tz, isFlowering]) => {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 3.6, 6), trunkMat);
    trunk.position.set(tx, 1.8, tz);
    const canopy = new THREE.Mesh(
      new THREE.DodecahedronGeometry(2.1, 0),
      isFlowering ? gulmoharMat : leafMat
    );
    canopy.position.set(tx, 4.3, tz);
    grp.add(trunk, canopy);
  });

  grp.rotation.y = -Math.PI / 2;
  grp.position.set(ROAD_HALF_W + 5.2, 0, -34);
  scene.add(grp);

  return grp;
}

export interface AvatarLimbs {
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
}

export function buildPlayerAvatar(scene: THREE.Scene): { avatar: THREE.Group; limbs: AvatarLimbs } {
  const avatar = new THREE.Group();

  const torso = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.62, 0.26),
    new THREE.MeshLambertMaterial({ color: 0xf8fafc })
  );
  torso.position.y = 1.18;

  const gamcha = new THREE.Mesh(
    new THREE.BoxGeometry(0.49, 0.12, 0.29),
    new THREE.MeshLambertMaterial({ color: 0xdc2626 })
  );
  gamcha.position.y = 1.44;

  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 10, 10),
    new THREE.MeshLambertMaterial({ color: 0x8d5524 })
  );
  head.position.y = 1.68;

  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.185, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
    new THREE.MeshLambertMaterial({ color: 0x111827 })
  );
  hair.position.y = 1.71;

  const skinMat = new THREE.MeshLambertMaterial({ color: 0x8d5524 });
  const pantMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });

  const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.56, 0.14), skinMat);
  leftArm.position.set(-0.31, 1.16, 0);
  const rightArm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.56, 0.14), skinMat);
  rightArm.position.set(0.31, 1.16, 0);

  const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.78, 0.18), pantMat);
  leftLeg.position.set(-0.12, 0.44, 0);
  const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.78, 0.18), pantMat);
  rightLeg.position.set(0.12, 0.44, 0);

  avatar.add(torso, gamcha, head, hair, leftArm, rightArm, leftLeg, rightLeg);
  avatar.visible = false;
  scene.add(avatar);

  return {
    avatar,
    limbs: { leftArm, rightArm, leftLeg, rightLeg },
  };
}

export function buildSpokedWheel(radius: number, width: number): THREE.Group {
  const wGrp = new THREE.Group();
  wGrp.rotation.order = 'YXZ';
  const tire = new THREE.Mesh(
    new THREE.TorusGeometry(radius, width * 0.45, 8, 18),
    new THREE.MeshLambertMaterial({ color: 0x18181b })
  );
  tire.rotation.y = Math.PI / 2;
  wGrp.add(tire);

  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 0.78, 0.025, 6, 16),
    new THREE.MeshLambertMaterial({ color: 0xe2e8f0 })
  );
  rim.rotation.y = Math.PI / 2;
  wGrp.add(rim);

  const spokeMat = new THREE.MeshBasicMaterial({ color: 0xd1d5db });
  for (let i = 0; i < 6; i++) {
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.02, radius * 1.5, 0.02), spokeMat);
    spoke.rotation.x = (i / 6) * Math.PI;
    wGrp.add(spoke);
  }
  return wGrp;
}

export function buildPlayerRickshaw(
  scene: THREE.Scene,
  initX: number
): {
  playerGroup: THREE.Group;
  playerDriverGroup: THREE.Group;
  playerWheels: THREE.Group[];
  headlightBeam: THREE.Mesh;
} {
  const playerGroup = new THREE.Group();
  const playerWheels: THREE.Group[] = [];

  const chassis = new THREE.Mesh(
    new THREE.BoxGeometry(1.42, 0.22, 2.3, 4, 2, 6),
    new THREE.MeshLambertMaterial({ color: 0x111827 })
  );
  chassis.position.set(0, 0.52, 0.1);
  chassis.userData.deformable = true;
  playerGroup.add(chassis);

  const sideMat = new THREE.MeshLambertMaterial({ color: 0x1d4ed8 });
  const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.72, 1.35, 2, 3, 5), sideMat);
  sideL.position.set(-0.72, 0.95, 0.5);
  sideL.userData.deformable = true;
  const sideR = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.72, 1.35, 2, 3, 5), sideMat);
  sideR.position.set(0.72, 0.95, 0.5);
  sideR.userData.deformable = true;
  playerGroup.add(sideL, sideR);

  const seat = new THREE.Mesh(
    new THREE.BoxGeometry(1.36, 0.24, 0.82, 3, 2, 3),
    new THREE.MeshLambertMaterial({ color: 0x2563eb })
  );
  seat.position.set(0, 0.95, 0.55);
  seat.userData.deformable = true;
  const backrest = new THREE.Mesh(
    new THREE.BoxGeometry(1.36, 0.78, 0.16, 3, 3, 2),
    new THREE.MeshLambertMaterial({ color: 0x1e40af })
  );
  backrest.position.set(0, 1.32, 0.95);
  backrest.userData.deformable = true;
  playerGroup.add(seat, backrest);

  const hoodTex = createRickshawHoodTexture();
  const hoodMat = new THREE.MeshLambertMaterial({ map: hoodTex });
  const hoodTop = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.14, 1.38, 4, 2, 4), hoodMat);
  hoodTop.position.set(0, 2.18, 0.52);
  hoodTop.userData.deformable = true;
  const hoodBack = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.95, 0.1, 4, 3, 2), hoodMat);
  hoodBack.position.set(0, 1.72, 1.18);
  hoodBack.userData.deformable = true;
  playerGroup.add(hoodTop, hoodBack);

  const backArt = new THREE.Mesh(
    new THREE.PlaneGeometry(1.46, 1.48, 4, 4),
    new THREE.MeshBasicMaterial({ map: createRickshawBackArtTexture() })
  );
  backArt.position.set(0, 1.38, 1.24);
  backArt.userData.deformable = true;
  playerGroup.add(backArt);

  const fork = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.05, 1.15, 8),
    new THREE.MeshLambertMaterial({ color: 0xe2e8f0 })
  );
  fork.position.set(0, 0.92, -1.05);
  fork.rotation.x = 0.24;
  playerGroup.add(fork);

  const handlebar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.035, 0.035, 0.95, 8),
    new THREE.MeshLambertMaterial({ color: 0xcbd5e1 })
  );
  handlebar.rotation.z = Math.PI / 2;
  handlebar.position.set(0, 1.42, -0.92);
  playerGroup.add(handlebar);

  const headBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.28, 0.22, 2, 2, 2),
    new THREE.MeshLambertMaterial({ color: 0xf8fafc })
  );
  headBox.position.set(0, 1.18, -1.16);
  headBox.userData.deformable = true;
  playerGroup.add(headBox);

  const headLens = new THREE.Mesh(
    new THREE.PlaneGeometry(0.28, 0.2),
    new THREE.MeshBasicMaterial({ color: 0xfef08a })
  );
  headLens.position.set(0, 1.18, -1.28);
  headLens.rotation.y = Math.PI;
  headLens.userData.isHeadlight = true;
  playerGroup.add(headLens);

  const playerDriverGroup = new THREE.Group();
  const driverBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.62, 0.28),
    new THREE.MeshLambertMaterial({ color: 0xf8fafc })
  );
  driverBody.position.set(0, 1.42, -0.35);
  const gamcha = new THREE.Mesh(
    new THREE.BoxGeometry(0.49, 0.12, 0.31),
    new THREE.MeshLambertMaterial({ color: 0xdc2626 })
  );
  gamcha.position.set(0, 1.66, -0.35);
  const driverHead = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 10, 10),
    new THREE.MeshLambertMaterial({ color: 0x8d5524 })
  );
  driverHead.position.set(0, 1.92, -0.35);
  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.185, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
    new THREE.MeshLambertMaterial({ color: 0x111827 })
  );
  hair.position.set(0, 1.95, -0.35);
  playerDriverGroup.add(driverBody, gamcha, driverHead, hair);
  playerGroup.add(playerDriverGroup);

  const wFront = buildSpokedWheel(0.42, 0.14);
  wFront.position.set(0, 0.44, -1.18);
  wFront.userData.isWheel = true;
  const wRearL = buildSpokedWheel(0.46, 0.14);
  wRearL.position.set(-0.78, 0.48, 0.72);
  wRearL.userData.isWheel = true;
  const wRearR = buildSpokedWheel(0.46, 0.14);
  wRearR.position.set(0.78, 0.48, 0.72);
  wRearR.userData.isWheel = true;
  playerGroup.add(wFront, wRearL, wRearR);
  playerWheels.push(wFront, wRearL, wRearR);

  const headlightBeam = new THREE.Mesh(
    new THREE.ConeGeometry(2.2, 11, 12, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.08,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  headlightBeam.rotation.x = -Math.PI / 2;
  headlightBeam.position.set(0, 1.05, -6.8);
  playerGroup.add(headlightBeam);

  playerGroup.position.set(initX, 0, 0);
  scene.add(playerGroup);

  return { playerGroup, playerDriverGroup, playerWheels, headlightBeam };
}

export function buildVehicleWheel(radius: number, width: number): THREE.Group {
  const wGrp = new THREE.Group();
  wGrp.rotation.order = 'YXZ';
  const tire = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, width, 14),
    new THREE.MeshLambertMaterial({ color: 0x18181b })
  );
  tire.rotation.z = Math.PI / 2;
  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.56, radius * 0.56, width + 0.03, 10),
    new THREE.MeshLambertMaterial({ color: 0xcbd5e1 })
  );
  hub.rotation.z = Math.PI / 2;
  wGrp.add(tire, hub);
  return wGrp;
}

export function buildJustBlueBus(busName = 'টগর'): THREE.Group {
  const g = new THREE.Group();
  const blueMat = new THREE.MeshLambertMaterial({ color: 0x06a7e2 });
  const darkMat = new THREE.MeshLambertMaterial({ color: 0x111827 });
  const glassMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
  const creamMat = new THREE.MeshLambertMaterial({ color: 0xfef3c7 });
  const orangeMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });

  const doorZMin = -3.96;
  const doorZMax = -3.16;
  const doorSillY = 0.62;
  const doorTopY = 2.66;
  buildSegmentedBusBody(g, 2.65, 0.545, 3.095, -4.3, 4.3, doorZMin, doorZMax, doorSillY, doorTopY, blueMat);

  const sideTex = createJustBlueBusSideTexture();
  const sideMat = new THREE.MeshBasicMaterial({ map: sideTex });
  const leftSide = cropSidePlaneBehindDoor(8.4, 1.35, -4.2, 4.2, doorZMax, sideMat, -1.34, 1.25);
  const rightSide = new THREE.Mesh(new THREE.PlaneGeometry(8.4, 1.35, 10, 3), sideMat);
  rightSide.position.set(1.34, 1.25, 0);
  rightSide.rotation.y = Math.PI / 2;
  rightSide.userData.deformable = true;
  g.add(leftSide, rightSide);

  const leftWinLen = 4.05 - doorZMax;
  const leftWinStrip = new THREE.Mesh(new THREE.PlaneGeometry(leftWinLen, 0.92, 6, 2), glassMat);
  leftWinStrip.position.set(-1.335, 2.48, (doorZMax + 4.05) * 0.5);
  leftWinStrip.rotation.y = -Math.PI / 2;
  leftWinStrip.userData.deformable = true;
  const rightWinStrip = new THREE.Mesh(new THREE.PlaneGeometry(7.9, 0.92, 8, 2), glassMat);
  rightWinStrip.position.set(1.335, 2.48, 0.1);
  rightWinStrip.rotation.y = Math.PI / 2;
  rightWinStrip.userData.deformable = true;
  g.add(leftWinStrip, rightWinStrip);

  const doorSpec = buildBusDoorBay(
    g,
    1.325,
    doorZMin,
    doorZMax,
    doorSillY,
    doorTopY,
    blueMat,
    darkMat,
    glassMat,
    0xfacc15
  );
  g.userData.doors = [doorSpec];
  g.userData.doorOpen = 0;
  g.userData.doorTarget = 0;

  const frontGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(2.42, 1.48, 4, 3),
    new THREE.MeshBasicMaterial({ map: createJustBlueBusWindshieldTexture(busName) })
  );
  frontGlass.position.set(0, 2.26, -4.32);
  frontGlass.rotation.y = Math.PI;
  frontGlass.userData.deformable = true;
  g.add(frontGlass);

  const grille = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.42, 0.1, 3, 2, 1), darkMat);
  grille.position.set(0, 1.05, -4.32);
  grille.userData.deformable = true;
  g.add(grille);

  [-0.96, 0.96].forEach((hx) => {
    const hl = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.18, 0.1),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    hl.position.set(hx, 1.08, -4.33);
    hl.userData.isHeadlight = true;
    const fog = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.12, 0.1), orangeMat);
    fog.position.set(hx, 0.78, -4.33);
    g.add(hl, fog);

    const mirrorArm = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.08), blueMat);
    mirrorArm.position.set(hx * 1.45, 2.88, -4.25);
    const mirrorHead = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.48, 0.2), creamMat);
    mirrorHead.position.set(hx * 1.62, 2.66, -4.34);
    const mirrorInd = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.09, 0.2), orangeMat);
    mirrorInd.position.set(hx * 1.62, 2.38, -4.34);
    g.add(mirrorArm, mirrorHead, mirrorInd);
  });

  const tlMat = new THREE.MeshBasicMaterial({ map: getCarTaillightTexture() });
  [-0.96, 0.96].forEach((hx) => {
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 0.08), tlMat);
    tl.position.set(hx, 1.15, 4.31);
    g.add(tl);
  });
  const rearWin = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.78, 0.08), glassMat);
  rearWin.position.set(0, 2.42, 4.31);
  g.add(rearWin);

  const wheels: THREE.Group[] = [];
  [[-1.2, -2.55], [1.2, -2.55], [-1.22, 2.35], [1.22, 2.35]].forEach(([wx, wz]) => {
    const w = buildVehicleWheel(0.55, 0.32);
    w.position.set(wx, 0.55, wz);
    w.userData.isWheel = true;
    g.add(w);
    wheels.push(w);
  });
  g.userData.wheels = wheels;

  return g;
}

export function buildJustDoubleDeckerBus(busName = 'সূর্যমুখী'): THREE.Group {
  const g = new THREE.Group();
  const redMat = new THREE.MeshLambertMaterial({ color: 0xb91c1c });
  const darkMat = new THREE.MeshLambertMaterial({ color: 0x111827 });
  const glassMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
  const silverMat = new THREE.MeshLambertMaterial({ color: 0xd1d5db });

  const doorZMin = -4.12;
  const doorZMax = -3.32;
  const doorSillY = 0.62;
  const doorTopY = 2.66;
  buildSegmentedBusBody(g, 2.75, 0.545, 4.695, -4.45, 4.45, doorZMin, doorZMax, doorSillY, doorTopY, redMat);

  const sideTex = createJustDoubleDeckerSideTexture();
  const sideMat = new THREE.MeshBasicMaterial({ map: sideTex });
  const leftSide = cropSidePlaneBehindDoor(8.8, 3.95, -4.4, 4.4, doorZMax, sideMat, -1.39, 2.65);
  const rightSide = new THREE.Mesh(new THREE.PlaneGeometry(8.8, 3.95, 10, 5), sideMat);
  rightSide.position.set(1.39, 2.65, 0);
  rightSide.rotation.y = Math.PI / 2;
  rightSide.userData.deformable = true;
  g.add(leftSide, rightSide);

  const doorSpec = buildBusDoorBay(
    g,
    1.375,
    doorZMin,
    doorZMax,
    doorSillY,
    doorTopY,
    redMat,
    darkMat,
    glassMat,
    0xfacc15
  );
  g.userData.doors = [doorSpec];
  g.userData.doorOpen = 0;
  g.userData.doorTarget = 0;

  const upperFrame = new THREE.Mesh(new THREE.BoxGeometry(2.38, 1.05, 0.12), silverMat);
  upperFrame.position.set(0, 3.95, -4.46);
  const upperGlass = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.85, 0.14), glassMat);
  upperGlass.position.set(0, 3.95, -4.47);
  g.add(upperFrame, upperGlass);

  const board = new THREE.Mesh(
    new THREE.PlaneGeometry(2.35, 0.72),
    new THREE.MeshBasicMaterial({ map: createJustDoubleDeckerBoardTexture(busName) })
  );
  board.position.set(0, 3.04, -4.47);
  board.rotation.y = Math.PI;
  g.add(board);

  const lowerGlass = new THREE.Mesh(new THREE.BoxGeometry(2.42, 1.15, 0.1, 4, 2, 1), glassMat);
  lowerGlass.position.set(0, 2.04, -4.46);
  lowerGlass.userData.deformable = true;
  g.add(lowerGlass);

  const bumper = new THREE.Mesh(new THREE.BoxGeometry(2.78, 0.42, 0.22, 4, 2, 2), darkMat);
  bumper.position.set(0, 0.76, -4.48);
  bumper.userData.deformable = true;
  const grille = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.48, 0.1, 3, 2, 1), darkMat);
  grille.position.set(0, 1.14, -4.46);
  grille.userData.deformable = true;
  g.add(bumper, grille);

  const tlMat = new THREE.MeshBasicMaterial({ map: getCarTaillightTexture() });
  [-0.95, 0.95].forEach((hx) => {
    const hl = new THREE.Mesh(
      new THREE.BoxGeometry(0.44, 0.2, 0.1),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    hl.position.set(hx, 1.12, -4.48);
    hl.userData.isHeadlight = true;

    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.24, 0.08), tlMat);
    tl.position.set(hx, 1.18, 4.46);

    const mirrorArm = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.07, 0.07), darkMat);
    mirrorArm.position.set(hx * 1.5, 2.68, -4.38);
    const mirrorHead = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.44, 0.18), darkMat);
    mirrorHead.position.set(hx * 1.66, 2.48, -4.46);
    g.add(hl, tl, mirrorArm, mirrorHead);
  });

  const wheels: THREE.Group[] = [];
  [[-1.24, -2.7], [1.24, -2.7], [-1.26, 2.45], [1.26, 2.45]].forEach(([wx, wz]) => {
    const w = buildVehicleWheel(0.56, 0.34);
    w.position.set(wx, 0.56, wz);
    w.userData.isWheel = true;
    g.add(w);
    wheels.push(w);
  });
  g.userData.wheels = wheels;

  return g;
}

export function buildLocalBus(busName = 'রূপসা এক্সপ্রেস'): THREE.Group {
  const g = new THREE.Group();
  const greenMat = new THREE.MeshLambertMaterial({ color: 0x15803d });
  const darkMat = new THREE.MeshLambertMaterial({ color: 0x111827 });
  const glassMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
  const roofMat = new THREE.MeshLambertMaterial({ color: 0x94a3b8 });
  const orangeMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });

  const doorZMin = -3.82;
  const doorZMax = -3.04;
  const doorSillY = 0.6;
  const doorTopY = 2.6;
  buildSegmentedBusBody(g, 2.58, 0.535, 2.985, -4.1, 4.1, doorZMin, doorZMax, doorSillY, doorTopY, greenMat);

  // Classic local bus roof luggage carrier rack
  const rack = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.22, 6.2), roofMat);
  rack.position.set(0, 3.08, 0.35);
  rack.userData.deformable = true;
  g.add(rack);

  const sideTex = createLocalBusSideTexture(busName);
  const sideMat = new THREE.MeshBasicMaterial({ map: sideTex });
  const leftSide = cropSidePlaneBehindDoor(8.0, 1.32, -4.0, 4.0, doorZMax, sideMat, -1.31, 1.2);
  const rightSide = new THREE.Mesh(new THREE.PlaneGeometry(8.0, 1.32, 10, 3), sideMat);
  rightSide.position.set(1.31, 1.2, 0);
  rightSide.rotation.y = Math.PI / 2;
  rightSide.userData.deformable = true;
  g.add(leftSide, rightSide);

  const leftWinLen = 3.85 - doorZMax;
  const leftWinStrip = new THREE.Mesh(new THREE.PlaneGeometry(leftWinLen, 0.88, 6, 2), glassMat);
  leftWinStrip.position.set(-1.305, 2.38, (doorZMax + 3.85) * 0.5);
  leftWinStrip.rotation.y = -Math.PI / 2;
  leftWinStrip.userData.deformable = true;
  const rightWinStrip = new THREE.Mesh(new THREE.PlaneGeometry(7.5, 0.88, 8, 2), glassMat);
  rightWinStrip.position.set(1.305, 2.38, 0.1);
  rightWinStrip.rotation.y = Math.PI / 2;
  rightWinStrip.userData.deformable = true;
  g.add(leftWinStrip, rightWinStrip);

  const doorSpec = buildBusDoorBay(
    g,
    1.29,
    doorZMin,
    doorZMax,
    doorSillY,
    doorTopY,
    greenMat,
    darkMat,
    glassMat,
    0xfacc15
  );
  g.userData.doors = [doorSpec];
  g.userData.doorOpen = 0;
  g.userData.doorTarget = 0;

  const frontGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(2.35, 1.42, 4, 3),
    new THREE.MeshBasicMaterial({ map: createLocalBusWindshieldTexture(busName) })
  );
  frontGlass.position.set(0, 2.18, -4.12);
  frontGlass.rotation.y = Math.PI;
  frontGlass.userData.deformable = true;
  g.add(frontGlass);

  const grille = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.4, 0.12, 3, 2, 1), darkMat);
  grille.position.set(0, 1.0, -4.12);
  grille.userData.deformable = true;
  const bumper = new THREE.Mesh(new THREE.BoxGeometry(2.62, 0.34, 0.2, 4, 2, 2), darkMat);
  bumper.position.set(0, 0.66, -4.14);
  bumper.userData.deformable = true;
  g.add(grille, bumper);

  const tlMat = new THREE.MeshBasicMaterial({ map: getCarTaillightTexture() });
  [-0.94, 0.94].forEach((hx) => {
    const hl = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.18, 0.1),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    hl.position.set(hx, 1.02, -4.13);
    hl.userData.isHeadlight = true;
    const ind = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.1), orangeMat);
    ind.position.set(hx, 0.78, -4.13);

    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.22, 0.08), tlMat);
    tl.position.set(hx, 1.08, 4.11);

    const mirrorArm = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.06, 0.06), darkMat);
    mirrorArm.position.set(hx * 1.44, 2.66, -4.05);
    const mirrorHead = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.4, 0.16), darkMat);
    mirrorHead.position.set(hx * 1.59, 2.48, -4.12);
    g.add(hl, ind, tl, mirrorArm, mirrorHead);
  });
  const rearWin = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.74, 0.08), glassMat);
  rearWin.position.set(0, 2.34, 4.11);
  g.add(rearWin);

  const wheels: THREE.Group[] = [];
  [[-1.16, -2.45], [1.16, -2.45], [-1.18, 2.25], [1.18, 2.25]].forEach(([wx, wz]) => {
    const w = buildVehicleWheel(0.52, 0.3);
    w.position.set(wx, 0.52, wz);
    w.userData.isWheel = true;
    g.add(w);
    wheels.push(w);
  });
  g.userData.wheels = wheels;

  return g;
}

export function buildMotorcycle(): THREE.Group {
  const g = new THREE.Group();
  const tankCols = [0xdc2626, 0x1d4ed8, 0x111827, 0x15803d, 0xf97316];
  const bikeCol = tankCols[Math.floor(Math.random() * tankCols.length)];
  const paintMat = new THREE.MeshPhongMaterial({
    color: bikeCol,
    specular: 0xf8fafc,
    shininess: 95,
  });
  const darkMat = new THREE.MeshLambertMaterial({ color: 0x18181b });
  const engineMat = new THREE.MeshLambertMaterial({ color: 0x475569 });
  const chromeMat = new THREE.MeshPhongMaterial({
    color: 0xe2e8f0,
    specular: 0xffffff,
    shininess: 115,
  });

  // Sculpted motorcycle chassis & fuel tank/tail silhouette
  const bodyProfile: Array<[number, number]> = [
    [-0.44, 0.84],
    [-0.24, 1.02],
    [0.06, 0.99],
    [0.14, 0.84],
    [0.64, 0.88],
    [0.82, 0.96],
    [0.86, 0.85],
    [0.44, 0.71],
    [-0.36, 0.68],
  ];
  const tankBody = addExtrudedBody(bodyProfile, 0.34, paintMat, 0.04, 0.025);
  tankBody.userData.deformable = true;
  g.add(tankBody);

  // Engine block + twin downtube frame + chrome exhaust muffler
  const engine = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.34, 0.42), engineMat);
  engine.position.set(0, 0.54, -0.04);
  engine.userData.deformable = true;
  const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.042, 0.86, 8), chromeMat);
  exhaust.rotation.x = Math.PI / 2 - 0.14;
  exhaust.position.set(0.18, 0.44, 0.36);

  // Stepped rider + pillion black seat
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.1, 0.68), darkMat);
  seat.position.set(0, 0.84, 0.28);
  seat.rotation.x = -0.06;

  // Front telescopic forks, mudguard, sporty headlight fairing & visor
  [-0.1, 0.1].forEach((fx) => {
    const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.022, 0.72, 6), chromeMat);
    fork.position.set(fx, 0.68, -0.58);
    fork.rotation.x = 0.34;
    g.add(fork);
  });
  const frontFender = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.06, 0.38), paintMat);
  frontFender.position.set(0, 0.62, -0.66);
  frontFender.rotation.x = 0.2;

  const cowl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.24, 0.24), paintMat);
  cowl.position.set(0, 0.95, -0.54);
  cowl.rotation.x = -0.22;
  const visor = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.18, 0.04),
    new THREE.MeshPhongMaterial({ color: 0x090d16, specular: 0xffffff, shininess: 120 })
  );
  visor.position.set(0, 1.09, -0.51);
  visor.rotation.x = -0.45;
  const headlight = new THREE.Mesh(
    new THREE.BoxGeometry(0.2, 0.12, 0.06),
    new THREE.MeshBasicMaterial({ color: 0xfef08a })
  );
  headlight.position.set(0, 0.93, -0.65);
  headlight.userData.isHeadlight = true;

  const taillight = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.07, 0.06),
    new THREE.MeshBasicMaterial({ color: 0xef4444 })
  );
  taillight.position.set(0, 0.9, 0.86);

  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.66, 6), darkMat);
  handle.rotation.z = Math.PI / 2;
  handle.position.set(0, 1.05, -0.42);

  [-0.26, 0.26].forEach((mx) => {
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.06, 0.04), darkMat);
    mirror.position.set(mx, 1.15, -0.44);
    g.add(mirror);
  });

  // Articulated Rider (jacket, helmet with visor, arms reaching handlebar, legs on pegs)
  const riderGrp = new THREE.Group();
  riderGrp.userData.isRider = true;
  const jacketMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
  const pantMat = new THREE.MeshLambertMaterial({ color: 0x0f172a });
  const helmetMat = new THREE.MeshPhongMaterial({ color: 0x111827, specular: 0xffffff, shininess: 110 });

  const riderBody = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.56, 0.24), jacketMat);
  riderBody.position.set(0, 1.22, 0.08);
  riderBody.rotation.x = -0.34;
  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.165, 10, 10), helmetMat);
  helmet.position.set(0, 1.57, -0.05);
  const helmetVisor = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.09, 0.08),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
  );
  helmetVisor.position.set(0, 1.56, -0.19);
  riderGrp.add(riderBody, helmet, helmetVisor);

  [-0.22, 0.22].forEach((sx) => {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.44), jacketMat);
    arm.position.set(sx, 1.18, -0.18);
    arm.rotation.x = 0.44;
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.46, 0.12), pantMat);
    leg.position.set(sx * 0.85, 0.72, 0.05);
    leg.rotation.x = -0.25;
    riderGrp.add(arm, leg);
  });

  const wf = buildCarAlloyWheel(0.34, 0.13, true);
  wf.position.set(0, 0.34, -0.68);
  wf.userData.isWheel = true;
  const wr = buildCarAlloyWheel(0.34, 0.16, true);
  wr.position.set(0, 0.34, 0.68);
  wr.userData.isWheel = true;

  g.add(engine, exhaust, seat, frontFender, cowl, visor, headlight, taillight, handle, riderGrp, wf, wr);
  g.userData.wheels = [wf, wr];
  return g;
}

export function buildCNG(): THREE.Group {
  const g = new THREE.Group();
  const greenMat = new THREE.MeshPhongMaterial({
    color: 0x15803d,
    specular: 0xdcfce7,
    shininess: 70,
  });
  const yellowMat = new THREE.MeshLambertMaterial({ color: 0xfacc15 });
  const canopyMat = new THREE.MeshLambertMaterial({ color: 0x18181b });
  const grillMat = new THREE.MeshLambertMaterial({ color: 0x94a3b8 });
  const glassMat = new THREE.MeshPhongMaterial({
    color: 0x1e293b,
    specular: 0xffffff,
    shininess: 115,
  });

  // Curved Bajaj RE CNG lower nose & rear engine body
  const cngBodyProfile: Array<[number, number]> = [
    [-1.24, 0.34],
    [-1.26, 0.66],
    [-1.08, 0.92],
    [-0.58, 0.94],
    [-0.55, 0.50],
    [0.42, 0.50],
    [0.52, 0.96],
    [1.18, 0.98],
    [1.22, 0.38],
  ];
  const lower = addExtrudedBody(cngBodyProfile, 1.38, greenMat, 0.05, 0.03);
  lower.userData.deformable = true;
  g.add(lower);

  // Iconic Bangladeshi yellow waist band + front fender over single front wheel
  const stripeFront = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.13, 0.68), yellowMat);
  stripeFront.position.set(0, 0.84, -0.84);
  const stripeRear = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.13, 0.72), yellowMat);
  stripeRear.position.set(0, 0.86, 0.84);
  const frontFender = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.48), greenMat);
  frontFender.position.set(0, 0.48, -1.04);
  g.add(stripeFront, stripeRear, frontFender);

  // Curved black rexin canopy roof + rear canvas back + corner pillars
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.14, 1.88, 3, 1, 4), canopyMat);
  roof.position.set(0, 1.76, 0.12);
  roof.userData.deformable = true;
  const rearCanvas = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.82, 0.12, 3, 2, 1), canopyMat);
  rearCanvas.position.set(0, 1.36, 1.06);
  rearCanvas.rotation.x = 0.12;
  rearCanvas.userData.deformable = true;
  g.add(roof, rearCanvas);

  // Windshield frame & clear glass + A-pillars + iconic metallic side safety cages!
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.72, 0.06), glassMat);
  windshield.position.set(0, 1.34, -0.92);
  windshield.rotation.x = 0.32;
  g.add(windshield);

  [-0.64, 0.64].forEach((sx) => {
    const aPillar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.86, 0.07), canopyMat);
    aPillar.position.set(sx, 1.34, -0.88);
    aPillar.rotation.x = 0.32;

    // Metallic protective side safety cage bars
    for (let b = 0; b < 3; b++) {
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.82, 6), grillMat);
      bar.rotation.x = Math.PI / 2;
      bar.position.set(sx, 0.78 + b * 0.14, 0.02);
      g.add(bar);
    }

    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.09, 0.06), canopyMat);
    mirror.position.set(sx + (sx > 0 ? 0.12 : -0.12), 1.36, -0.92);

    const ind = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.09, 0.06),
      new THREE.MeshBasicMaterial({ color: 0xf59e0b })
    );
    ind.position.set(sx * 0.78, 0.74, -1.25);

    const tl = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.11, 0.06),
      new THREE.MeshBasicMaterial({ color: 0xef4444 })
    );
    tl.position.set(sx * 0.78, 0.72, 1.22);

    g.add(aPillar, mirror, ind, tl);
  });

  // Interior driver seat & passenger bench + central round headlight + bumper guard
  const paxBench = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.24, 0.44), canopyMat);
  paxBench.position.set(0, 0.68, 0.65);
  const hl = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.12, 0.08, 12),
    new THREE.MeshBasicMaterial({ color: 0xfef08a })
  );
  hl.rotation.x = Math.PI / 2;
  hl.position.set(0, 0.72, -1.26);
  hl.userData.isHeadlight = true;

  const bumper = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.36, 8), grillMat);
  bumper.rotation.z = Math.PI / 2;
  bumper.position.set(0, 0.42, -1.28);
  g.add(paxBench, hl, bumper);

  const wf = buildCarAlloyWheel(0.28, 0.15, true);
  wf.position.set(0, 0.28, -0.98);
  wf.userData.isWheel = true;
  const wrL = buildCarAlloyWheel(0.28, 0.16, true);
  wrL.position.set(-0.7, 0.28, 0.78);
  wrL.userData.isWheel = true;
  const wrR = buildCarAlloyWheel(0.28, 0.16, true);
  wrR.position.set(0.7, 0.28, 0.78);
  wrR.userData.isWheel = true;

  g.add(wf, wrL, wrR);
  g.userData.wheels = [wf, wrL, wrR];
  return g;
}

function buildCarAlloyWheel(radius: number, width: number, darkStyle = false): THREE.Group {
  const wGrp = new THREE.Group();
  wGrp.rotation.order = 'YXZ';

  const tireMat = new THREE.MeshLambertMaterial({ color: 0x16181d });
  const barrelMat = new THREE.MeshLambertMaterial({ color: darkStyle ? 0x1e293b : 0x334155 });
  const alloyMat = new THREE.MeshPhongMaterial({
    color: 0xe2e8f0,
    specular: 0xffffff,
    shininess: 90,
  });

  // Main rubber tread + plump outer sidewall ring
  const tire = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, width, 18), tireMat);
  tire.rotation.z = Math.PI / 2;
  wGrp.add(tire);

  const rimRadius = radius * 0.67;
  const barrel = new THREE.Mesh(
    new THREE.CylinderGeometry(rimRadius, rimRadius, width + 0.012, 14),
    barrelMat
  );
  barrel.rotation.z = Math.PI / 2;
  wGrp.add(barrel);

  // Outer & inner rim flanges (both sides work regardless of left/right mount)
  [-width * 0.49, width * 0.49].forEach((sideX) => {
    const lip = new THREE.Mesh(new THREE.TorusGeometry(rimRadius * 0.96, 0.016, 6, 16), alloyMat);
    lip.rotation.y = Math.PI / 2;
    lip.position.x = sideX;
    wGrp.add(lip);

    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.16, radius * 0.16, 0.025, 10),
      alloyMat
    );
    cap.rotation.z = Math.PI / 2;
    cap.position.x = sideX + (sideX > 0 ? 0.008 : -0.008);
    wGrp.add(cap);
  });

  // 6 machined alloy spokes spanning full wheel width
  for (let i = 0; i < 6; i++) {
    const spoke = new THREE.Mesh(
      new THREE.BoxGeometry(width + 0.024, rimRadius * 1.88, 0.032),
      alloyMat
    );
    spoke.rotation.x = (i / 6) * Math.PI;
    wGrp.add(spoke);
  }

  return wGrp;
}

function addCarWheelArchLiner(g: THREE.Group, x: number, y: number, z: number, radius: number): void {
  const liner = new THREE.Mesh(
    new THREE.CylinderGeometry(radius + 0.055, radius + 0.055, 0.22, 14, 1, false, 0, Math.PI),
    new THREE.MeshLambertMaterial({ color: 0x090b0f })
  );
  liner.rotation.z = Math.PI / 2;
  liner.position.set(x, y, z);
  g.add(liner);
}

function addExtrudedBody(
  points: Array<[number, number]>,
  width: number,
  mat: THREE.Material,
  bevelThickness = 0.06,
  bevelSize = 0.045
): THREE.Mesh {
  const shape = new THREE.Shape();
  shape.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) {
    shape.lineTo(points[i][0], points[i][1]);
  }
  shape.closePath();

  const innerW = Math.max(0.2, width - bevelThickness * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerW,
    bevelEnabled: bevelThickness > 0,
    bevelThickness,
    bevelSize,
    bevelSegments: 2,
    curveSegments: 4,
    steps: 3,
  });
  geo.translate(0, 0, -innerW * 0.5);

  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.y = -Math.PI / 2;
  return mesh;
}

function addVipRoofStrobe(g: THREE.Group, y: number, z: number): void {
  const barBase = new THREE.Mesh(
    new THREE.BoxGeometry(0.92, 0.05, 0.16),
    new THREE.MeshLambertMaterial({ color: 0x111827 })
  );
  barBase.position.set(0, y, z);
  const beaconR = new THREE.Mesh(
    new THREE.BoxGeometry(0.38, 0.075, 0.14),
    new THREE.MeshBasicMaterial({ color: 0xef4444 })
  );
  beaconR.position.set(-0.24, y + 0.03, z);
  beaconR.userData.isStrobeR = true;
  const beaconB = new THREE.Mesh(
    new THREE.BoxGeometry(0.38, 0.075, 0.14),
    new THREE.MeshBasicMaterial({ color: 0x3b82f6 })
  );
  beaconB.position.set(0.24, y + 0.03, z);
  beaconB.userData.isStrobeB = true;
  g.add(barBase, beaconR, beaconB);
}

function buildSedanCar(isVip: boolean): THREE.Group {
  const g = new THREE.Group();
  const isAllion = !isVip && Math.random() < 0.42;
  const sedanPalette = isVip
    ? [0x0f172a, 0x111827, 0xf1f5f9]
    : [0xf4f5f7, 0xcbd5e1, 0x111827, 0x1e3a5f, 0x7f1d1d];
  const bodyCol = sedanPalette[Math.floor(Math.random() * sedanPalette.length)];

  const paintMat = new THREE.MeshPhongMaterial({
    color: bodyCol,
    specular: 0xe2e8f0,
    shininess: 95,
  });
  const glassMat = new THREE.MeshPhongMaterial({
    color: isVip ? 0x090d16 : 0x151d2b,
    specular: 0xf8fafc,
    shininess: 120,
  });
  const trimBlackMat = new THREE.MeshLambertMaterial({ color: 0x111827 });
  const chromeMat = new THREE.MeshPhongMaterial({
    color: 0xe2e8f0,
    specular: 0xffffff,
    shininess: 120,
  });

  const len = isVip ? 4.44 : 4.22;
  const w = isVip ? 1.82 : 1.74;
  const halfW = w * 0.5;
  const scaleZ = len / 4.22;

  // Sculpted Toyota Axio / Corolla / Allion sedan silhouette
  const bodyProfile: Array<[number, number]> = [
    [-2.06 * scaleZ, 0.25],
    [-2.12 * scaleZ, 0.44],
    [-2.04 * scaleZ, 0.68],
    [-1.24 * scaleZ, 0.87],
    [-1.02 * scaleZ, 0.91],
    [-0.34 * scaleZ, 1.40],
    [0.06 * scaleZ, 1.44],
    [0.54 * scaleZ, 1.41],
    [1.36 * scaleZ, 0.97],
    [1.92 * scaleZ, 0.94],
    [2.07 * scaleZ, 0.84],
    [2.11 * scaleZ, 0.52],
    [2.02 * scaleZ, 0.27],
  ];
  const body = addExtrudedBody(bodyProfile, w, paintMat, 0.065, 0.045);
  body.userData.deformable = true;
  g.add(body);

  // Tinted greenhouse wrap (slightly inset in Z/height, proud in X for side windows)
  const glassProfile: Array<[number, number]> = [
    [-1.0 * scaleZ, 0.94],
    [-0.36 * scaleZ, 1.36],
    [0.06 * scaleZ, 1.39],
    [0.52 * scaleZ, 1.37],
    [1.31 * scaleZ, 0.99],
    [1.18 * scaleZ, 0.92],
    [-0.92 * scaleZ, 0.91],
  ];
  const greenhouse = addExtrudedBody(glassProfile, w - 0.14, glassMat, 0.03, 0.015);
  g.add(greenhouse);

  // Front & rear sloped windshields (flush dark glass planes)
  const frontGlass = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.34, 0.78), glassMat);
  frontGlass.position.set(0, 1.18, -0.71 * scaleZ);
  frontGlass.rotation.order = 'YXZ';
  frontGlass.rotation.y = Math.PI;
  frontGlass.rotation.x = 0.84;

  const rearGlass = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.36, 0.84), glassMat);
  rearGlass.position.set(0, 1.2, 0.96 * scaleZ);
  rearGlass.rotation.x = -0.98;
  g.add(frontGlass, rearGlass);

  // Sleek B-pillar, C-pillar accent, chrome window beltline & acrylic door rain visors
  [-1, 1].forEach((side) => {
    const sx = side * (halfW - 0.045);
    const bPillar = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.42, 0.1), trimBlackMat);
    bPillar.position.set(sx, 1.16, 0.04 * scaleZ);
    const beltTrim = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.026, 2.02 * scaleZ), chromeMat);
    beltTrim.position.set(sx, 0.91, 0.12 * scaleZ);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, 1.65 * scaleZ), trimBlackMat);
    visor.position.set(sx + side * 0.01, 1.33, 0.14 * scaleZ);

    // Body-colored side mirrors on black stalks
    const stalk = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.05, 0.06), trimBlackMat);
    stalk.position.set(side * (halfW + 0.03), 0.94, -0.74 * scaleZ);
    const mirrorCap = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.12), paintMat);
    mirrorCap.position.set(side * (halfW + 0.08), 0.96, -0.72 * scaleZ);

    // Chrome door handles (front & rear)
    [-0.14, 0.62].forEach((hz) => {
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.032, 0.16), chromeMat);
      handle.position.set(side * (halfW + 0.005), 0.8, hz * scaleZ);
      g.add(handle);
    });

    // Side skirt accent
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.08, 2.04 * scaleZ), trimBlackMat);
    skirt.position.set(side * (halfW - 0.02), 0.27, 0);

    g.add(bPillar, beltTrim, visor, stalk, mirrorCap, skirt);
  });

  // Front fascia: grille + lower air dam + crystal swept-back headlights + Dhaka Metro plate
  const frontZ = -2.11 * scaleZ;
  const grille = new THREE.Mesh(
    new THREE.PlaneGeometry(w * 0.56, 0.24),
    new THREE.MeshBasicMaterial({ map: getCarGrilleTexture('sedan') })
  );
  grille.position.set(0, 0.59, frontZ - 0.02);
  grille.rotation.y = Math.PI;

  const lowerDam = new THREE.Mesh(new THREE.BoxGeometry(w * 0.62, 0.16, 0.06), trimBlackMat);
  lowerDam.position.set(0, 0.36, frontZ);

  const plateMat = new THREE.MeshBasicMaterial({ map: getDhakaMetroPlateTexture(isVip) });
  const frontPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.15), plateMat);
  frontPlate.position.set(0, 0.42, frontZ - 0.035);
  frontPlate.rotation.y = Math.PI;
  g.add(grille, lowerDam, frontPlate);

  // Optional Bangladeshi chrome bumper guard bars (classic Allion detail)
  if (isAllion) {
    const fBar = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, w * 0.72, 8), chromeMat);
    fBar.rotation.z = Math.PI / 2;
    fBar.position.set(0, 0.36, frontZ - 0.06);
    const rBar = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, w * 0.72, 8), chromeMat);
    rBar.rotation.z = Math.PI / 2;
    rBar.position.set(0, 0.36, 2.13 * scaleZ);
    g.add(fBar, rBar);
  }

  const hlMat = new THREE.MeshBasicMaterial({ map: getCarHeadlightTexture() });
  const tlMat = new THREE.MeshBasicMaterial({ map: getCarTaillightTexture() });

  [-1, 1].forEach((side) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.14, 0.14), hlMat.clone());
    hl.position.set(side * (halfW - 0.25), 0.63, frontZ + 0.04);
    hl.rotation.y = side * -0.18;
    hl.userData.isHeadlight = true;

    const fog = new THREE.Mesh(
      new THREE.CircleGeometry(0.05, 8),
      new THREE.MeshBasicMaterial({ color: 0xfef9c3 })
    );
    fog.position.set(side * (halfW - 0.22), 0.37, frontZ - 0.03);
    fog.rotation.y = Math.PI;

    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.14, 0.12), tlMat);
    tl.position.set(side * (halfW - 0.25), 0.78, 2.08 * scaleZ);
    tl.rotation.y = side * 0.14;

    g.add(hl, fog, tl);
  });

  // Rear chrome trunk strip + license plate + exhaust pipe
  const rearStrip = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.04, 0.04), chromeMat);
  rearStrip.position.set(0, 0.77, 2.11 * scaleZ);
  const rearPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.15), plateMat);
  rearPlate.position.set(0, 0.64, 2.125 * scaleZ);
  const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.18, 8), chromeMat);
  exhaust.rotation.x = Math.PI / 2;
  exhaust.position.set(halfW - 0.34, 0.26, 2.09 * scaleZ);
  g.add(rearStrip, rearPlate, exhaust);

  if (isVip) {
    addVipRoofStrobe(g, 1.48, 0.14 * scaleZ);
  }

  // Wheels + dark wheel arch liners
  const wheelR = isVip ? 0.35 : 0.33;
  const carWheels: THREE.Group[] = [];
  const wheelX = halfW - 0.06;
  const frontWZ = -1.32 * scaleZ;
  const rearWZ = 1.34 * scaleZ;
  [
    [-wheelX, frontWZ],
    [wheelX, frontWZ],
    [-wheelX, rearWZ],
    [wheelX, rearWZ],
  ].forEach(([wx, wz]) => {
    addCarWheelArchLiner(g, wx * 0.92, wheelR + 0.02, wz, wheelR);
    const wh = buildCarAlloyWheel(wheelR, 0.21, isAllion || isVip);
    wh.position.set(wx, wheelR, wz);
    wh.userData.isWheel = true;
    g.add(wh);
    carWheels.push(wh);
  });

  g.userData.wheels = carWheels;
  g.userData.halfW = halfW + 0.06;
  g.userData.halfL = len * 0.5 + 0.06;
  g.userData.wheelRadius = wheelR;
  g.userData.carLabel = isVip
    ? 'ভিআইপি করোলা'
    : isAllion
      ? 'টয়োটা অ্যালিওন'
      : bodyCol === 0xcbd5e1
        ? 'টয়োটা অ্যাক্সিও'
        : 'টয়োটা করোলা';
  return g;
}

function buildMpvCar(isVip: boolean): THREE.Group {
  const g = new THREE.Group();
  const palette = isVip ? [0x0f172a, 0xf4f5f7] : [0xf4f5f7, 0xcbd5e1, 0x111827];
  const bodyCol = palette[Math.floor(Math.random() * palette.length)];

  const paintMat = new THREE.MeshPhongMaterial({
    color: bodyCol,
    specular: 0xe2e8f0,
    shininess: 92,
  });
  const glassMat = new THREE.MeshPhongMaterial({
    color: 0x0f172a,
    specular: 0xf8fafc,
    shininess: 120,
  });
  const trimBlackMat = new THREE.MeshLambertMaterial({ color: 0x111827 });
  const chromeMat = new THREE.MeshPhongMaterial({
    color: 0xe2e8f0,
    specular: 0xffffff,
    shininess: 120,
  });

  const len = 4.38;
  const w = 1.78;
  const halfW = w * 0.5;

  // Toyota Noah / Voxy MPV silhouette: short tall nose, long flat roof, upright tailgate
  const bodyProfile: Array<[number, number]> = [
    [-2.18, 0.25],
    [-2.23, 0.56],
    [-2.14, 0.96],
    [-1.62, 1.14],
    [-1.02, 1.80],
    [-0.45, 1.84],
    [1.88, 1.82],
    [2.14, 1.72],
    [2.22, 0.98],
    [2.20, 0.34],
    [2.12, 0.25],
  ];
  const body = addExtrudedBody(bodyProfile, w, paintMat, 0.065, 0.04);
  body.userData.deformable = true;
  g.add(body);

  // Wrap-around dark floating-roof greenhouse along the sides
  const glassProfile: Array<[number, number]> = [
    [-1.56, 1.14],
    [-0.98, 1.74],
    [1.86, 1.74],
    [2.05, 1.66],
    [2.06, 1.16],
    [-1.44, 1.10],
  ];
  const greenhouse = addExtrudedBody(glassProfile, w - 0.12, glassMat, 0.025, 0.012);
  g.add(greenhouse);

  // Steep front & upright rear glass
  const frontGlass = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.28, 0.86), glassMat);
  frontGlass.position.set(0, 1.48, -1.32);
  frontGlass.rotation.order = 'YXZ';
  frontGlass.rotation.y = Math.PI;
  frontGlass.rotation.x = 0.72;

  const rearGlass = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.32, 0.62), glassMat);
  rearGlass.position.set(0, 1.44, 2.18);
  rearGlass.rotation.x = -0.14;
  g.add(frontGlass, rearGlass);

  // Side pillars, mirrors, chrome sliding-door handles & lower rocker molding
  [-1, 1].forEach((side) => {
    const sx = side * (halfW - 0.04);
    [-0.18, 0.88].forEach((pz) => {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.62, 0.11), trimBlackMat);
      pillar.position.set(sx, 1.45, pz);
      g.add(pillar);
    });

    const stalk = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.05, 0.06), trimBlackMat);
    stalk.position.set(side * (halfW + 0.02), 1.16, -1.24);
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.12), paintMat);
    mirror.position.set(side * (halfW + 0.08), 1.19, -1.22);

    const track = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.025, 1.25), trimBlackMat);
    track.position.set(side * (halfW + 0.002), 1.06, 0.72);

    [-0.45, 0.32].forEach((hz) => {
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.034, 0.17), chromeMat);
      handle.position.set(side * (halfW + 0.005), 0.94, hz);
      g.add(handle);
    });

    g.add(stalk, mirror, track);
  });

  // Bold stacked Toyota Noah chrome/black grille + headlights + plates
  const grille = new THREE.Mesh(
    new THREE.PlaneGeometry(w * 0.58, 0.44),
    new THREE.MeshBasicMaterial({ map: getCarGrilleTexture('mpv') })
  );
  grille.position.set(0, 0.72, -2.235);
  grille.rotation.y = Math.PI;

  const lowerDam = new THREE.Mesh(new THREE.BoxGeometry(w * 0.58, 0.15, 0.06), trimBlackMat);
  lowerDam.position.set(0, 0.35, -2.21);

  const plateMat = new THREE.MeshBasicMaterial({ map: getDhakaMetroPlateTexture(isVip) });
  const frontPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.15), plateMat);
  frontPlate.position.set(0, 0.43, -2.245);
  frontPlate.rotation.y = Math.PI;
  g.add(grille, lowerDam, frontPlate);

  const hlMat = new THREE.MeshBasicMaterial({ map: getCarHeadlightTexture() });
  const tlMat = new THREE.MeshBasicMaterial({ map: getCarTaillightTexture() });
  [-1, 1].forEach((side) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.18, 0.14), hlMat.clone());
    hl.position.set(side * (halfW - 0.24), 0.86, -2.18);
    hl.rotation.y = side * -0.14;
    hl.userData.isHeadlight = true;

    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.46, 0.1), tlMat);
    tl.position.set(side * (halfW - 0.18), 1.15, 2.2);
    g.add(hl, tl);
  });

  const rearPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.15), plateMat);
  rearPlate.position.set(0, 0.78, 2.23);
  g.add(rearPlate);

  if (isVip) {
    addVipRoofStrobe(g, 1.88, -0.35);
  }

  const wheelR = 0.33;
  const carWheels: THREE.Group[] = [];
  const wheelX = halfW - 0.06;
  [
    [-wheelX, -1.36],
    [wheelX, -1.36],
    [-wheelX, 1.38],
    [wheelX, 1.38],
  ].forEach(([wx, wz]) => {
    addCarWheelArchLiner(g, wx * 0.92, wheelR + 0.02, wz, wheelR);
    const wh = buildCarAlloyWheel(wheelR, 0.21, false);
    wh.position.set(wx, wheelR, wz);
    wh.userData.isWheel = true;
    g.add(wh);
    carWheels.push(wh);
  });

  g.userData.wheels = carWheels;
  g.userData.halfW = halfW + 0.06;
  g.userData.halfL = len * 0.5 + 0.06;
  g.userData.wheelRadius = wheelR;
  g.userData.carLabel = isVip ? 'ভিআইপি নোয়াহ' : 'টয়োটা নোয়াহ';
  return g;
}

function buildJimnyCar(): THREE.Group {
  const g = new THREE.Group();
  // Iconic Suzuki Jimny 5-door colors (Kinetic Red most iconic, plus Jungle Green & Chiffon Ivory)
  const palettes = [
    { body: 0xb91c1c, roof: 0x18181b }, // Kinetic Red + Black Roof
    { body: 0xb91c1c, roof: 0x18181b },
    { body: 0x3f6212, roof: 0x18181b }, // Jungle Green + Black Roof
    { body: 0xe5dec9, roof: 0x18181b }, // Chiffon Ivory + Black Roof
  ];
  const pal = palettes[Math.floor(Math.random() * palettes.length)];

  const paintMat = new THREE.MeshPhongMaterial({
    color: pal.body,
    specular: 0xf8fafc,
    shininess: 92,
  });
  const blackCladMat = new THREE.MeshLambertMaterial({ color: pal.roof });
  const glassMat = new THREE.MeshPhongMaterial({
    color: 0x111827,
    specular: 0xf8fafc,
    shininess: 115,
  });

  const len = 3.88;
  const w = 1.7;
  const halfW = w * 0.5;

  // Boxy off-roader silhouette with flat clam-shell hood & upright windshield
  const bodyProfile: Array<[number, number]> = [
    [-1.92, 0.42],
    [-1.94, 0.96],
    [-1.88, 1.10],
    [-1.02, 1.13],
    [-0.72, 1.66],
    [1.82, 1.66],
    [1.90, 1.06],
    [1.90, 0.44],
  ];
  const body = addExtrudedBody(bodyProfile, w - 0.06, paintMat, 0.05, 0.035);
  body.userData.deformable = true;
  g.add(body);

  // Contrasting matte-black roof cap
  const roofCap = new THREE.Mesh(new THREE.BoxGeometry(w - 0.02, 0.1, 2.66), blackCladMat);
  roofCap.position.set(0, 1.69, 0.54);
  g.add(roofCap);

  // Upright front & rear glass
  const frontGlass = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.28, 0.56), glassMat);
  frontGlass.position.set(0, 1.4, -0.89);
  frontGlass.rotation.order = 'YXZ';
  frontGlass.rotation.y = Math.PI;
  frontGlass.rotation.x = 0.44;

  const rearGlass = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.34, 0.5), glassMat);
  rearGlass.position.set(0, 1.38, 1.89);
  rearGlass.rotation.x = -0.1;
  g.add(frontGlass, rearGlass);

  // 3 distinct side windows per side + square black mirrors + door handles + side indicator
  [-1, 1].forEach((side) => {
    const sx = side * (halfW - 0.01);
    const winPositions: Array<[number, number]> = [
      [-0.22, 0.72], // front door window
      [0.68, 0.72],  // rear door window
      [1.46, 0.44],  // rear quarter window
    ];
    winPositions.forEach(([wz, wlen]) => {
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.45, wlen), glassMat);
      win.position.set(sx, 1.39, wz);
      g.add(win);
    });

    // Square matte-black side mirrors
    const stalk = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.05, 0.06), blackCladMat);
    stalk.position.set(side * (halfW + 0.03), 1.15, -0.68);
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.15, 0.12), blackCladMat);
    mirror.position.set(side * (halfW + 0.09), 1.18, -0.66);

    // Door handles + side rocker rail
    [-0.46, 0.48].forEach((hz) => {
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.045, 0.14), paintMat);
      handle.position.set(side * (halfW + 0.005), 1.0, hz);
      g.add(handle);
    });
    const rocker = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.1, 1.88), blackCladMat);
    rocker.position.set(side * (halfW + 0.02), 0.38, 0.02);

    // Matte-black trapezoidal wheel-arch flares over front & rear wheels
    [-1.30, 1.32].forEach((wz) => {
      const flareTop = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.56), blackCladMat);
      flareTop.position.set(side * (halfW + 0.03), 0.78, wz);
      const flareF = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.34, 0.12), blackCladMat);
      flareF.position.set(side * (halfW + 0.03), 0.6, wz - 0.28);
      flareF.rotation.x = 0.36;
      const flareR = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.34, 0.12), blackCladMat);
      flareR.position.set(side * (halfW + 0.03), 0.6, wz + 0.28);
      flareR.rotation.x = -0.36;
      g.add(flareTop, flareF, flareR);
    });

    g.add(stalk, mirror, rocker);
  });

  // Chunky matte-black front & rear off-road bumpers
  const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(w + 0.12, 0.28, 0.22), blackCladMat);
  frontBumper.position.set(0, 0.48, -1.94);
  frontBumper.userData.deformable = true;

  const rearBumper = new THREE.Mesh(new THREE.BoxGeometry(w + 0.12, 0.28, 0.2), blackCladMat);
  rearBumper.position.set(0, 0.48, 1.9);
  rearBumper.userData.deformable = true;
  g.add(frontBumper, rearBumper);

  // Iconic 5-slot upright front grille + round headlights + amber turn signals
  const grille = new THREE.Mesh(
    new THREE.PlaneGeometry(0.96, 0.32),
    new THREE.MeshBasicMaterial({ map: getCarGrilleTexture('jimny') })
  );
  grille.position.set(0, 0.87, -1.97);
  grille.rotation.y = Math.PI;

  const plateMat = new THREE.MeshBasicMaterial({ map: getDhakaMetroPlateTexture(false) });
  const frontPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.14), plateMat);
  frontPlate.position.set(0, 0.52, -2.06);
  frontPlate.rotation.y = Math.PI;
  g.add(grille, frontPlate);

  const amberMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
  const tlMat = new THREE.MeshBasicMaterial({ map: getCarTaillightTexture() });

  [-1, 1].forEach((side) => {
    // Round crystal headlights
    const hlRing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.125, 0.125, 0.08, 14),
      new THREE.MeshBasicMaterial({ color: 0xfef9c3 })
    );
    hlRing.rotation.x = Math.PI / 2;
    hlRing.position.set(side * 0.62, 0.88, -1.94);
    hlRing.userData.isHeadlight = true;

    // Small round orange turn signal outside the headlight
    const ind = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.08, 10), amberMat);
    ind.rotation.x = Math.PI / 2;
    ind.position.set(side * 0.79, 0.9, -1.93);

    // Lower bumper fog lamps
    const fog = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.055, 0.06, 10),
      new THREE.MeshBasicMaterial({ color: 0xe2e8f0 })
    );
    fog.rotation.x = Math.PI / 2;
    fog.position.set(side * 0.66, 0.49, -2.03);

    // Rear bumper mounted tail lamps (authentic Jimny detail!)
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.12, 0.08), tlMat);
    tl.position.set(side * 0.6, 0.5, 1.98);

    g.add(hlRing, ind, fog, tl);
  });

  // Full-size spare wheel mounted on the rear tailgate!
  const spare = buildCarAlloyWheel(0.34, 0.2, true);
  spare.rotation.y = Math.PI / 2;
  spare.position.set(0, 0.98, 2.02);
  g.add(spare);

  // Chunky off-road alloy wheels + liners
  const wheelR = 0.36;
  const carWheels: THREE.Group[] = [];
  const wheelX = halfW - 0.03;
  [
    [-wheelX, -1.3],
    [wheelX, -1.3],
    [-wheelX, 1.32],
    [wheelX, 1.32],
  ].forEach(([wx, wz]) => {
    addCarWheelArchLiner(g, wx * 0.9, wheelR + 0.04, wz, wheelR);
    const wh = buildCarAlloyWheel(wheelR, 0.22, true);
    wh.position.set(wx, wheelR, wz);
    wh.userData.isWheel = true;
    g.add(wh);
    carWheels.push(wh);
  });

  g.userData.wheels = carWheels;
  g.userData.halfW = halfW + 0.08;
  g.userData.halfL = len * 0.5 + 0.12;
  g.userData.wheelRadius = wheelR;
  g.userData.carLabel = 'সুজুকি জিমনি';
  return g;
}

export function buildCar(isVip = false): THREE.Group {
  const r = Math.random();
  if (isVip) {
    return r < 0.74 ? buildSedanCar(true) : buildMpvCar(true);
  }
  if (r < 0.56) return buildSedanCar(false);
  if (r < 0.80) return buildMpvCar(false);
  return buildJimnyCar();
}

export function buildTruck(): THREE.Group {
  const g = new THREE.Group();
  const cabMat = new THREE.MeshPhongMaterial({
    color: 0xd97706,
    specular: 0xfde68a,
    shininess: 70,
  });
  const cargoMat = new THREE.MeshLambertMaterial({ color: 0x166534 });
  const redArtMat = new THREE.MeshLambertMaterial({ color: 0xb91c1c });
  const yellowArtMat = new THREE.MeshLambertMaterial({ color: 0xfacc15 });
  const darkMat = new THREE.MeshLambertMaterial({ color: 0x111827 });
  const glassMat = new THREE.MeshPhongMaterial({
    color: 0x151e2c,
    specular: 0xffffff,
    shininess: 115,
  });

  // Steel ladder chassis + side fuel tank
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.28, 7.2), darkMat);
  chassis.position.set(0, 0.56, 0.15);
  const fuelTank = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 1.05, 10), darkMat);
  fuelTank.rotation.x = Math.PI / 2;
  fuelTank.position.set(-1.02, 0.62, -0.45);
  g.add(chassis, fuelTank);

  // Sculpted Bangladeshi Tata/Bedford truck cab silhouette
  const cabProfile: Array<[number, number]> = [
    [-3.65, 0.66],
    [-3.70, 1.48],
    [-3.52, 1.56],
    [-3.32, 2.52],
    [-3.05, 2.68],
    [-1.60, 2.68],
    [-1.54, 0.68],
  ];
  const cab = addExtrudedBody(cabProfile, 2.34, cabMat, 0.06, 0.04);
  cab.userData.deformable = true;
  g.add(cab);

  // Windshield, sun-visor brow, front grille, steel bumper, headlights & mirrors
  const glass = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.76, 0.08), glassMat);
  glass.position.set(0, 2.04, -3.45);
  glass.rotation.x = 0.18;

  const visor = new THREE.Mesh(new THREE.BoxGeometry(2.34, 0.16, 0.34), redArtMat);
  visor.position.set(0, 2.58, -3.52);
  visor.rotation.x = 0.22;

  const grille = new THREE.Mesh(
    new THREE.PlaneGeometry(1.54, 0.56),
    new THREE.MeshBasicMaterial({ map: getCarGrilleTexture('mpv') })
  );
  grille.position.set(0, 1.15, -3.72);
  grille.rotation.y = Math.PI;

  const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(2.44, 0.3, 0.22), darkMat);
  frontBumper.position.set(0, 0.68, -3.74);
  frontBumper.userData.deformable = true;

  const rearBumper = new THREE.Mesh(new THREE.BoxGeometry(2.44, 0.26, 0.2), darkMat);
  rearBumper.position.set(0, 0.66, 3.88);
  g.add(glass, visor, grille, frontBumper, rearBumper);

  const tlMat = new THREE.MeshBasicMaterial({ map: getCarTaillightTexture() });
  const truckDoors: DoorSpec[] = [];
  const chromeHandleMat = new THREE.MeshLambertMaterial({ color: 0xe2e8f0 });
  const cabArtMat = new THREE.MeshLambertMaterial({ map: getDashTrimTexture('truck_art') });
  const stepPlateMat = new THREE.MeshLambertMaterial({ map: getInteriorFloorTexture('diamond_plate') });

  [-1, 1].forEach((side) => {
    const hl = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.18, 0.1),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    hl.position.set(side * 0.92, 1.06, -3.72);
    hl.userData.isHeadlight = true;

    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.18, 0.08), tlMat);
    tl.position.set(side * 0.92, 0.84, 3.88);

    // Dark recessed cab doorway backing & illuminated footstep
    const cabRecess = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.48, 0.94), darkMat);
    cabRecess.position.set(side * 1.155, 1.66, -2.42);
    const stepBar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.06, 0.56), stepPlateMat);
    stepBar.position.set(side * 1.24, 0.78, -2.42);

    // Hinged 3D truck cab door (hinge at front pillar z = -2.92)
    const doorPivot = new THREE.Group();
    doorPivot.position.set(side * 1.185, 0.92, -2.92);
    const doorLower = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.82, 0.98), cabMat);
    doorLower.position.set(0, 0.41, 0.49);
    const doorArtStripe = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.24, 0.86), cabArtMat);
    doorArtStripe.position.set(0, 0.48, 0.49);
    const doorWinFrameTop = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 0.98), cabMat);
    doorWinFrameTop.position.set(0, 1.48, 0.49);
    const doorWinFrameBack = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.68, 0.08), cabMat);
    doorWinFrameBack.position.set(0, 1.12, 0.94);
    const doorWinFrameFront = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.68, 0.08), cabMat);
    doorWinFrameFront.position.set(0, 1.12, 0.04);
    const doorWin = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.62, 0.84), glassMat);
    doorWin.position.set(0, 1.13, 0.49);
    const doorHandle = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.05, 0.16), chromeHandleMat);
    doorHandle.position.set(side * 0.03, 0.72, 0.78);
    doorPivot.add(
      doorLower,
      doorArtStripe,
      doorWinFrameTop,
      doorWinFrameBack,
      doorWinFrameFront,
      doorWin,
      doorHandle
    );

    const mirrorArm = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.05, 0.05), darkMat);
    mirrorArm.position.set(side * 1.24, 2.15, -3.35);
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.34, 0.15), darkMat);
    mirror.position.set(side * 1.38, 1.98, -3.4);

    g.add(hl, tl, cabRecess, stepBar, doorPivot, mirrorArm, mirror);
    truckDoors.push({
      pivot: doorPivot,
      closedRotY: 0,
      openRotY: side * 1.15,
    });
  });
  g.userData.doors = truckDoors;
  g.userData.doorOpen = 0;
  g.userData.doorTarget = 0;

  // Wooden/green slatted cargo bed with truck-art trim stripes & stacked cargo
  const cargo = new THREE.Mesh(new THREE.BoxGeometry(2.45, 2.12, 5.2, 4, 3, 6), cargoMat);
  cargo.position.set(0, 1.76, 1.25);
  cargo.userData.deformable = true;

  const cargoTopTarp = new THREE.Mesh(
    new THREE.BoxGeometry(2.32, 0.34, 4.95),
    new THREE.MeshLambertMaterial({ color: 0x334155 })
  );
  cargoTopTarp.position.set(0, 2.94, 1.25);
  g.add(cargo, cargoTopTarp);

  [-1.24, 1.24].forEach((sx) => {
    const trimR = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.18, 5.15), redArtMat);
    trimR.position.set(sx, 2.66, 1.25);
    const trimY = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.12, 5.15), yellowArtMat);
    trimY.position.set(sx, 1.05, 1.25);
    g.add(trimR, trimY);

    for (let sz = -1.1; sz <= 3.6; sz += 1.15) {
      const stake = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.18, 0.1), redArtMat);
      stake.position.set(sx, 1.76, sz);
      g.add(stake);
    }
  });

  const truckWheels: THREE.Group[] = [];
  [
    [-1.2, -2.55],
    [1.2, -2.55],
    [-1.22, 1.65],
    [1.22, 1.65],
    [-1.22, 2.9],
    [1.22, 2.9],
  ].forEach(([wx, wz]) => {
    const wh = buildVehicleWheel(0.52, 0.3);
    wh.position.set(wx, 0.52, wz);
    wh.userData.isWheel = true;
    g.add(wh);
    truckWheels.push(wh);
  });
  g.userData.wheels = truckWheels;
  return g;
}

export function buildPedestrianMesh(
  shirtColor: number,
  hasStick = false,
  isJustStudent = false
): THREE.Group {
  const grp = new THREE.Group();
  const skinMat = new THREE.MeshLambertMaterial({ color: 0x8d5524 });
  const pantMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });

  const torso = new THREE.Mesh(
    new THREE.BoxGeometry(0.44, 0.62, 0.26),
    new THREE.MeshLambertMaterial({ color: shirtColor })
  );
  torso.position.y = 1.12;

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.175, 8, 8), skinMat);
  head.position.y = 1.62;

  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.55),
    new THREE.MeshLambertMaterial({ color: 0x111827 })
  );
  hair.position.y = 1.65;

  const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.52, 0.13), skinMat);
  leftArm.position.set(-0.29, 1.12, 0);
  const rightArm = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.52, 0.13), skinMat);
  rightArm.position.set(0.29, 1.12, 0);

  const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.74, 0.17), pantMat);
  leftLeg.position.set(-0.11, 0.42, 0);
  const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.74, 0.17), pantMat);
  rightLeg.position.set(0.11, 0.42, 0);

  grp.add(torso, head, hair, leftArm, rightArm, leftLeg, rightLeg);

  if (isJustStudent) {
    // Campus backpack & student ID card lanyard
    const packCols = [0x0f172a, 0x1e3a8a, 0x7f1d1d, 0x14532d];
    const packCol = packCols[shirtColor % packCols.length];
    const backpack = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.44, 0.17),
      new THREE.MeshLambertMaterial({ color: packCol })
    );
    backpack.position.set(0, 1.14, 0.21);
    const idStrap = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.24, 0.02),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    );
    idStrap.position.set(0, 1.24, -0.14);
    const idCard = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.11, 0.02),
      new THREE.MeshBasicMaterial({ color: 0xf8fafc })
    );
    idCard.position.set(0, 1.1, -0.14);
    grp.add(backpack, idStrap, idCard);
  }

  if (hasStick) {
    const stick = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.025, 0.95, 6),
      new THREE.MeshLambertMaterial({ color: 0x78350f })
    );
    stick.position.set(0, -0.25, -0.22);
    stick.rotation.x = -0.65;
    rightArm.add(stick);
  }

  grp.userData.limbs = { leftArm, rightArm, leftLeg, rightLeg };
  return grp;
}

export function buildBusStopMesh(
  stopName: string,
  side: -1 | 1,
  isCampusGate: boolean
): { group: THREE.Group; bayRing: THREE.Mesh } {
  const grp = new THREE.Group();
  const shelterX = side * (ROAD_HALF_W + 2.05);
  const frameMat = new THREE.MeshLambertMaterial({ color: 0x334155 });
  const roofMat = new THREE.MeshLambertMaterial({
    color: isCampusGate ? 0x0369a1 : 0x15803d,
  });
  const benchMat = new THREE.MeshLambertMaterial({ color: 0xd97706 });

  const shelter = new THREE.Group();
  shelter.position.set(shelterX, 0.24, 0);

  // 4 Steel roof posts + rear glass/tin back panel
  [-1, 1].forEach((sz) => {
    [-0.55, 0.55].forEach((sx) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 2.55, 6), frameMat);
      post.position.set(sx, 1.28, sz * 2.45);
      shelter.add(post);
    });
  });

  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.12, 5.6), roofMat);
  roof.position.set(-side * 0.15, 2.58, 0);
  roof.rotation.z = side * -0.06;

  const backPanel = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 1.55, 4.9),
    new THREE.MeshLambertMaterial({ color: isCampusGate ? 0x0c4a6e : 0x1e293b })
  );
  backPanel.position.set(side * 0.55, 1.35, 0);

  // Waiting bench
  const benchSeat = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.09, 3.8), benchMat);
  benchSeat.position.set(side * 0.18, 0.56, 0);
  const benchLegL = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.54, 0.1), frameMat);
  benchLegL.position.set(side * 0.18, 0.27, -1.4);
  const benchLegR = benchLegL.clone();
  benchLegR.position.z = 1.4;

  // Tall roadside Bus Stop Signpost facing approaching buses
  const signPost = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 3.6, 6), frameMat);
  signPost.position.set(-side * 0.9, 1.8, -3.1);
  const signMat = new THREE.MeshBasicMaterial({
    map: createBusStopSignTexture(stopName, isCampusGate),
    side: THREE.DoubleSide,
  });
  const signBoard = new THREE.Mesh(new THREE.PlaneGeometry(2.35, 0.78), signMat);
  signBoard.position.set(-side * 0.9, 3.35, -3.1);
  signBoard.rotation.y = side === 1 ? -Math.PI * 0.18 : Math.PI * 0.18;

  shelter.add(roof, backPanel, benchSeat, benchLegL, benchLegR, signPost, signBoard);
  grp.add(shelter);

  // Roadway Stopping Bay Box painted on asphalt right alongside the curb
  const bayX = side * (ROAD_HALF_W - 1.45);
  const bayRing = new THREE.Mesh(
    new THREE.PlaneGeometry(2.5, 9.8),
    new THREE.MeshBasicMaterial({
      color: isCampusGate ? 0x38bdf8 : 0xfacc15,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  bayRing.rotation.x = -Math.PI / 2;
  bayRing.position.set(bayX, 0.045, 0);
  grp.add(bayRing);

  const curbStripe = new THREE.Mesh(
    new THREE.PlaneGeometry(0.28, 9.8),
    new THREE.MeshBasicMaterial({
      color: isCampusGate ? 0x38bdf8 : 0xfacc15,
      side: THREE.DoubleSide,
    })
  );
  curbStripe.rotation.x = -Math.PI / 2;
  curbStripe.position.set(side * (ROAD_HALF_W - 0.18), 0.05, 0);
  grp.add(curbStripe);

  return { group: grp, bayRing };
}

export function buildCrowdRunners(scene: THREE.Scene): THREE.Group[] {
  const runners: THREE.Group[] = [];
  const cols = [0xef4444, 0xf97316, 0x3b82f6, 0x22c55e, 0xa855f7];
  for (let i = 0; i < 5; i++) {
    const rGrp = buildPedestrianMesh(cols[i], true);
    rGrp.visible = false;
    scene.add(rGrp);
    runners.push(rGrp);
  }
  return runners;
}

export function resetVehicleDamage(mesh: THREE.Group | null, headlightBeam?: THREE.Mesh | null): void {
  if (!mesh) return;
  for (let i = mesh.children.length - 1; i >= 0; i--) {
    const child = mesh.children[i];
    if (child.userData && child.userData.isDamageDecal) {
      mesh.remove(child);
      continue;
    }
    if (child instanceof THREE.Mesh && child.geometry && child.geometry.userData?.origPos) {
      const pos = child.geometry.attributes.position;
      (pos.array as Float32Array).set(child.geometry.userData.origPos);
      pos.needsUpdate = true;
      child.geometry.computeVertexNormals();
    }
    if (child.userData?.origRot) {
      child.rotation.copy(child.userData.origRot);
    }
    if (child.userData?.isHeadlight && child instanceof THREE.Mesh) {
      const mat = child.material as THREE.MeshBasicMaterial;
      if (mat?.color) mat.color.setHex(0xfef08a);
    }
  }
  if (headlightBeam) {
    headlightBeam.visible = true;
  }
}

export function applyLocalVehicleDent(
  mesh: THREE.Group,
  localX: number,
  localZ: number,
  severity: number,
  halfW: number,
  halfL: number,
  isPlayerVehicle = false,
  playerGroupRef?: THREE.Group | null,
  headlightBeam?: THREE.Mesh | null
): void {
  if (!mesh) return;
  const sev = Math.max(0.22, Math.min(1.0, severity));
  const clampedX = Math.max(-halfW * 0.96, Math.min(halfW * 0.96, localX));
  const clampedZ = Math.max(-halfL * 0.96, Math.min(halfL * 0.96, localZ));
  const impactY = Math.min(1.75, 0.78 + Math.random() * 0.45);
  _impactPoint.set(clampedX, impactY, clampedZ);

  _inwardDir.set(-clampedX, -0.15, -clampedZ);
  if (_inwardDir.lengthSq() < 0.01) _inwardDir.set(0, -0.1, 1);
  _inwardDir.normalize();

  const impactRadius = Math.max(0.85, Math.min(2.6, Math.max(halfW, halfL) * (0.58 + sev * 0.35)));
  const dentDepth = (isPlayerVehicle ? 0.24 : 0.22) * (0.45 + sev * 0.95);

  mesh.children.forEach((child) => {
    if (!(child instanceof THREE.Mesh) || !child.userData?.deformable) return;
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

    _invQuat.copy(child.quaternion).invert();
    _childImpact.copy(_impactPoint).sub(child.position).applyQuaternion(_invQuat);
    _childInward.copy(_inwardDir).applyQuaternion(_invQuat);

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
        const maxDisp = Math.min(0.45, Math.min(halfW, halfL) * 0.42);
        const disp = Math.hypot(nx - ox, ny - oy, nz - oz);
        if (disp > maxDisp) {
          const s = maxDisp / disp;
          nx = ox + (nx - ox) * s;
          ny = oy + (ny - oy) * s;
          nz = oz + (nz - oz) * s;
        }
        if (ny + child.position.y < 0.2) {
          ny = Math.max(ny, 0.2 - child.position.y);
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

  let decalCount = 0;
  mesh.children.forEach((c) => {
    if (c.userData?.isDamageDecal) decalCount++;
  });

  if (decalCount < (isPlayerVehicle ? 10 : 5)) {
    const scrapeMat = new THREE.MeshBasicMaterial({
      map: getScrapeDecalTexture(),
      transparent: true,
      opacity: 0.72 + sev * 0.25,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    const decalSize = Math.min(1.65, 0.55 + sev * 0.75);
    const decal = new THREE.Mesh(new THREE.PlaneGeometry(decalSize, decalSize * 0.72), scrapeMat);
    decal.userData.isDamageDecal = true;

    const normX = Math.abs(clampedX) / Math.max(0.2, halfW);
    const normZ = Math.abs(clampedZ) / Math.max(0.2, halfL);
    if (normX >= normZ) {
      const s = clampedX >= 0 ? 1 : -1;
      decal.position.set(s * (halfW + 0.03), impactY, clampedZ * 0.85);
      decal.rotation.y = s > 0 ? Math.PI / 2 : -Math.PI / 2;
    } else {
      const s = clampedZ >= 0 ? 1 : -1;
      decal.position.set(clampedX * 0.8, impactY, s * (halfL + 0.03));
      decal.rotation.y = s > 0 ? 0 : Math.PI;
    }
    mesh.add(decal);
  }

  const isFrontHit = clampedZ < -halfL * 0.45;
  if (isFrontHit && sev > 0.35) {
    mesh.children.forEach((child) => {
      if (child.userData?.isHeadlight && child instanceof THREE.Mesh && Math.random() < sev) {
        const mat = child.material as THREE.MeshBasicMaterial;
        if (mat?.color) mat.color.setHex(0x334155);
        if (mesh === playerGroupRef && headlightBeam && sev > 0.65) {
          headlightBeam.visible = false;
        }
      }
    });

    const hasCrack = mesh.children.some((c) => c.userData?.isGlassCrack);
    if (!hasCrack && halfL > 2.2) {
      const crackMat = new THREE.MeshBasicMaterial({
        map: getCrackedGlassTexture(),
        transparent: true,
        opacity: 0.88,
        depthWrite: false,
      });
      const crackMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 0.95), crackMat);
      crackMesh.position.set(clampedX * 0.45, 2.25, -halfL - 0.04);
      crackMesh.rotation.y = Math.PI;
      crackMesh.userData.isDamageDecal = true;
      crackMesh.userData.isGlassCrack = true;
      mesh.add(crackMesh);
    }
  }
}
