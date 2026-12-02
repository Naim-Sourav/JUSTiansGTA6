import * as THREE from 'three';
import {
  createAllaharDanHotelBannerTexture,
  createArafatPhotostatBannerTexture,
  createBloomCoachingBannerTexture,
  createBlueMosaicTileTexture,
  createBusStopSignTexture,
  createCampusFenceMuralTexture,
  createCampusSignboard,
  createCobbleApronTexture,
  createCorrugatedTinTexture,
  createDarkLouverWallTexture,
  createDarkMarbleTexture,
  createDbblAgentBannerTexture,
  createFloralBldgValanceTexture,
  createFloralTinPatternTexture,
  createFloralWallTileTexture,
  createFoodCartArtTexture,
  createFoodVillageGableTexture,
  createGaugeClusterTexture,
  createHangingSnacksTexture,
  createHomeOfHopeBannerTexture,
  createIslamiBankAtmSignTexture,
  createJannatiPhotocopyBannerTexture,
  createJustBlueBusSideTexture,
  createJustBlueBusWindshieldTexture,
  createJustCenterMuralTexture,
  createJustDirectionalSignTexture,
  createJustDoubleDeckerBoardTexture,
  createJustDoubleDeckerSideTexture,
  createJustMemorialBoardTexture,
  createJustMiniSuperShopBannerTexture,
  createJustSideMuralTexture,
  createJustSignTexture,
  createJustTopPlaqueTexture,
  createLocalBusFrontMaskTexture,
  createLocalBusRearBodyTexture,
  createLocalBusRearGlassTexture,
  createLocalBusSideTexture,
  createLocalBusWindshieldTexture,
  createMintGraffitiPillarTexture,
  createNagadValanceTexture,
  createPlanBMosaicBannerTexture,
  createPolePosterWrapTexture,
  createRickshawBackArtTexture,
  createRickshawHoodTexture,
  createRoadsideGrassVergeTexture,
  createRuhulStoreBannerTexture,
  createShopFacadeBannerTexture,
  createSkittoBannerTexture,
  createTelecomBannerTexture,
  createTerrazzoMosaicApronTexture,
  createTerracottaWallTexture,
  createThelvisaSignTexture,
  createWallPlaqueTexture,
  getBusInteriorWallTexture,
  getBusSeatFabricTexture,
  getCarGrilleTexture,
  getCarHeadlightTexture,
  getCarTaillightTexture,
  getDashTrimTexture,
  getDhakaMetroPlateTexture,
  getInfotainmentTexture,
  getInteriorFloorTexture,
  getInteriorLeatherTexture,
} from './textures';
import { tagDamagePart } from './damage';
import type { DoorSpec, SubHull } from './types';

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

function markInterior(obj: THREE.Object3D): void {
  obj.userData.isInterior = true;
  obj.traverse((ch) => {
    ch.userData.isInterior = true;
  });
}

function createPillarYZ(
  x: number,
  y1: number,
  z1: number,
  y2: number,
  z2: number,
  widthX: number,
  thickYZ: number,
  mat: THREE.Material
): THREE.Mesh {
  const dy = y2 - y1;
  const dz = z2 - z1;
  const len = Math.hypot(dy, dz);
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(widthX, thickYZ, len), mat);
  mesh.position.set(x, (y1 + y2) * 0.5, (z1 + z2) * 0.5);
  mesh.rotation.x = -Math.atan2(dy, dz);
  return mesh;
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

function createCurvedRoofGeo(
  width: number,
  height: number,
  length: number,
  crownY = 0.14,
  edgeDropY = 0.05,
  endDropY = 0.07,
  cornerPull = 0.12,
  segX = 12,
  segZ = 10
): THREE.BufferGeometry {
  const geo = new THREE.BoxGeometry(width, height, length, segX, 1, segZ);
  const pos = geo.attributes.position;
  const hw = Math.max(0.01, width * 0.5);
  const hl = Math.max(0.01, length * 0.5);
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const nx = x / hw;
    const nz = z / hl;
    const ax = Math.abs(nx);
    const az = Math.abs(nz);

    // Smooth roof crown arch across width + soft rain-gutter drop at outer edge
    const arch = crownY * (1 - nx * nx) - edgeDropY * Math.pow(ax, 2.8);
    // Gentle front/rear roof cap slope
    const endT = Math.max(0, (az - 0.76) / 0.24);
    const endSlope = -endDropY * Math.pow(endT, 1.7);
    y += arch + endSlope;

    // Plan-view corner rounding so front & rear roof corners are gracefully curved
    if (ax > 0.72 && az > 0.78) {
      const cx = (ax - 0.72) / 0.28;
      const cz = (az - 0.78) / 0.22;
      const pull = cx * cz * cornerPull;
      x -= Math.sign(x) * pull * 0.55;
      z -= Math.sign(z) * pull;
    }
    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

function createCurvedFasciaGeo(
  width: number,
  height: number,
  bowZ = 0.045,
  cornerPullZ = 0.085,
  segX = 12,
  segY = 3
): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(width, height, segX, segY);
  const pos = geo.attributes.position;
  const hw = Math.max(0.01, width * 0.5);
  const hh = Math.max(0.01, height * 0.5);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const nx = x / hw;
    const ny = y / hh;
    const zCurve =
      bowZ * (1 - nx * nx) * (1 - ny * ny * 0.25) -
      cornerPullZ * Math.pow(Math.abs(nx), 2.5);
    pos.setZ(i, zCurve);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

function createCurvedBumperGeo(
  width: number,
  height: number,
  depth: number,
  bowZ = 0.045,
  wrapZ = 0.14,
  bevelY = 0.024,
  segX = 12
): THREE.BufferGeometry {
  const geo = new THREE.BoxGeometry(width, height, depth, segX, 2, 2);
  const pos = geo.attributes.position;
  const hw = Math.max(0.01, width * 0.5);
  const hh = Math.max(0.01, height * 0.5);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const nx = x / hw;
    const ny = y / hh;

    // Wrap bumper ends smoothly backward around corners & round top/bottom edges
    const zShift = bowZ * (1 - nx * nx) - wrapZ * Math.pow(Math.abs(nx), 2.4);
    z += zShift;
    if (z > 0 && Math.abs(ny) > 0.65) {
      z -= bevelY * Math.abs(ny);
      y -= Math.sign(y) * bevelY * 0.45;
    }
    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

function createArchedCanopyGeo(
  width: number,
  height: number,
  length: number,
  archRise = 0.14,
  segX = 10,
  segZ = 6
): THREE.BufferGeometry {
  const geo = new THREE.BoxGeometry(width, height, length, segX, 1, segZ);
  const pos = geo.attributes.position;
  const hw = Math.max(0.01, width * 0.5);
  const hl = Math.max(0.01, length * 0.5);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    let y = pos.getY(i);
    const z = pos.getZ(i);
    const nx = x / hw;
    const nz = z / hl;
    y += archRise * (1 - nx * nx) - 0.035 * Math.pow(Math.abs(nz), 3);
    pos.setY(i, y);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

function addBusWheelArchFlare(
  g: THREE.Group,
  x: number,
  y: number,
  z: number,
  wheelRadius: number,
  mat: THREE.Material
): void {
  const arch = new THREE.Mesh(
    new THREE.CylinderGeometry(
      wheelRadius + 0.085,
      wheelRadius + 0.085,
      0.06,
      14,
      1,
      true,
      0,
      Math.PI
    ),
    mat
  );
  arch.rotation.z = Math.PI / 2;
  arch.position.set(x, y, z);
  const lip = new THREE.Mesh(
    new THREE.TorusGeometry(wheelRadius + 0.085, 0.028, 6, 14, Math.PI),
    mat
  );
  lip.rotation.y = Math.PI / 2;
  lip.position.set(x, y, z);
  g.add(arch, lip);
}

function buildHollowSingleBusShell(
  g: THREE.Group,
  width: number,
  bodyBotY: number,
  bodyTopY: number,
  floorY: number,
  frontSillY: number,
  sideSillY: number,
  rearSillY: number,
  roofBotY: number,
  frontZ: number,
  rearZ: number,
  doorZMin: number,
  doorZMax: number,
  doorSillY: number,
  doorTopY: number,
  bodyMat: THREE.Material,
  darkMat: THREE.Material,
  curved = true
): void {
  const halfW = width * 0.5;
  const totalLen = rearZ - frontZ;
  const wallT = 0.11;

  // 1. Solid underfloor chassis slab (split around front left stairwell bay)
  buildSegmentedBusBody(g, width, bodyBotY, floorY, frontZ, rearZ, doorZMin, doorZMax, doorSillY, floorY, bodyMat);

  // 2. Front lower cowl below windshield (gently curved wrap-around nose)
  const frontCowlH = frontSillY - floorY;
  const frontCowlGeo = curved
    ? createCurvedBumperGeo(width - 0.04, frontCowlH, 0.22, 0.03, 0.1, 0.02, 10)
    : new THREE.BoxGeometry(width, frontCowlH, 0.2, 6, 3, 2);
  const frontCowl = new THREE.Mesh(frontCowlGeo, bodyMat);
  if (curved) frontCowl.rotation.y = Math.PI;
  frontCowl.position.set(0, floorY + frontCowlH * 0.5, frontZ + 0.11);
  frontCowl.userData.deformable = true;

  // 3. Rear engine bulkhead below rear window (curved wrap-around corners)
  const rearWallH = rearSillY - floorY;
  const rearWallGeo = curved
    ? createCurvedBumperGeo(width - 0.04, rearWallH, 0.24, 0.025, 0.1, 0.02, 10)
    : new THREE.BoxGeometry(width, rearWallH, 0.24, 4, 2, 1);
  const rearWall = new THREE.Mesh(rearWallGeo, bodyMat);
  rearWall.position.set(0, floorY + rearWallH * 0.5, rearZ - 0.12);
  rearWall.userData.deformable = true;

  // 4. Left & right lower body skirts up to window sills (keeps entire cabin hollow!)
  const sideSkirtH = sideSillY - floorY;
  const rightSkirt = new THREE.Mesh(new THREE.BoxGeometry(wallT, sideSkirtH, totalLen - 0.16, 1, 2, 8), bodyMat);
  rightSkirt.position.set(halfW - wallT * 0.5, floorY + sideSkirtH * 0.5, 0);
  rightSkirt.userData.deformable = true;

  const leftRearLen = rearZ - doorZMax - 0.08;
  const leftRearSkirt = new THREE.Mesh(new THREE.BoxGeometry(wallT, sideSkirtH, leftRearLen, 1, 2, 6), bodyMat);
  leftRearSkirt.position.set(-halfW + wallT * 0.5, floorY + sideSkirtH * 0.5, (doorZMax + rearZ - 0.08) * 0.5);
  leftRearSkirt.userData.deformable = true;

  const leftFrontLen = Math.max(0.18, doorZMin - frontZ - 0.08);
  const leftFrontSkirt = new THREE.Mesh(new THREE.BoxGeometry(wallT, frontCowlH, leftFrontLen, 1, 1, 2), bodyMat);
  leftFrontSkirt.position.set(-halfW + wallT * 0.5, floorY + frontCowlH * 0.5, (frontZ + 0.08 + doorZMin) * 0.5);
  leftFrontSkirt.userData.deformable = true;

  // 5. Domed curved coach roof slab & door header lintel
  const roofH = bodyTopY - roofBotY;
  const roofGeo = curved
    ? createCurvedRoofGeo(width, roofH, totalLen, 0.12, 0.05, 0.06, 0.13, 12, 10)
    : new THREE.BoxGeometry(width, roofH, totalLen, 4, 1, 8);
  const roofSlab = new THREE.Mesh(roofGeo, bodyMat);
  roofSlab.position.set(0, roofBotY + roofH * 0.5, 0);
  roofSlab.userData.deformable = true;

  const doorHeaderH = Math.max(0.1, roofBotY - doorTopY);
  const doorHeader = new THREE.Mesh(new THREE.BoxGeometry(0.44, doorHeaderH, doorZMax - doorZMin), bodyMat);
  doorHeader.position.set(-halfW + 0.22, doorTopY + doorHeaderH * 0.5, (doorZMin + doorZMax) * 0.5);

  g.add(frontCowl, rearWall, rightSkirt, leftRearSkirt, leftFrontSkirt, roofSlab, doorHeader);

  // 6. Rounded vertical corner pillars, raked A-pillars & side window mullions
  const aH = roofBotY - frontSillY;
  const rH = roofBotY - rearSillY;
  const mH = roofBotY - sideSillY;
  [-1, 1].forEach((side) => {
    const px = side * (halfW - 0.085);
    const aPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, aH + 0.04, 8), bodyMat);
    aPillar.position.set(px, frontSillY + aH * 0.5, frontZ + 0.12);
    aPillar.rotation.x = 0.07;
    aPillar.userData.deformable = true;

    const rPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.105, rH + 0.04, 8), bodyMat);
    rPillar.position.set(px, rearSillY + rH * 0.5, rearZ - 0.11);

    // Lower curved vertical corner posts rounding lower front & rear bus edges
    const lowFrontPost = new THREE.Mesh(
      new THREE.CylinderGeometry(0.105, 0.105, frontCowlH + floorY - bodyBotY, 8),
      bodyMat
    );
    lowFrontPost.position.set(px, (bodyBotY + frontSillY) * 0.5, frontZ + 0.11);
    const lowRearPost = new THREE.Mesh(
      new THREE.CylinderGeometry(0.105, 0.105, rearWallH + floorY - bodyBotY, 8),
      bodyMat
    );
    lowRearPost.position.set(px, (bodyBotY + rearSillY) * 0.5, rearZ - 0.11);

    g.add(aPillar, rPillar, lowFrontPost, lowRearPost);

    // Side window mullions
    const mullionZs = side > 0 ? [-2.85, -1.5, -0.15, 1.2, 2.55] : [doorZMax + 0.05, -1.6, -0.2, 1.2, 2.55];
    mullionZs.forEach((mz) => {
      const mul = new THREE.Mesh(new THREE.BoxGeometry(0.08, mH, 0.09), darkMat);
      mul.position.set(side * (halfW - 0.05), sideSillY + mH * 0.5, mz);
      g.add(mul);
    });
  });

  // Doorway front jamb pillar from frontSillY up to doorTopY
  const doorFrontJambH = roofBotY - frontSillY;
  const doorFrontJamb = new THREE.Mesh(new THREE.BoxGeometry(0.1, doorFrontJambH, 0.1), bodyMat);
  doorFrontJamb.position.set(-halfW + 0.05, frontSillY + doorFrontJambH * 0.5, doorZMin - 0.04);
  g.add(doorFrontJamb);
}

function addBusDeckSeats(
  parent: THREE.Group,
  seatMat: THREE.Material,
  darkMat: THREE.Material,
  floorY: number,
  startZ: number,
  endZ: number,
  stepZ: number,
  halfWidth: number,
  rearBench: boolean
): void {
  const rows: number[] = [];
  for (let z = startZ; z <= endZ; z += stepZ) {
    rows.push(z);
  }
  const seatXs = [-halfWidth + 0.36, -halfWidth + 0.78, halfWidth - 0.78, halfWidth - 0.36];
  const totalSeats = rows.length * 4 + (rearBench ? 5 : 0);
  if (totalSeats === 0) return;

  const cushionGeo = new THREE.BoxGeometry(0.36, 0.1, 0.38);
  const backGeo = new THREE.BoxGeometry(0.36, 0.54, 0.09);
  const legGeo = new THREE.BoxGeometry(0.06, 0.38, 0.06);

  const cushionInst = new THREE.InstancedMesh(cushionGeo, seatMat, totalSeats);
  const backInst = new THREE.InstancedMesh(backGeo, seatMat, totalSeats);
  const legInst = new THREE.InstancedMesh(legGeo, darkMat, totalSeats);

  const dummy = new THREE.Object3D();
  let idx = 0;

  for (let r = 0; r < rows.length; r++) {
    const rz = rows[r];
    for (let s = 0; s < seatXs.length; s++) {
      const sx = seatXs[s];
      dummy.position.set(sx, floorY + 0.4, rz);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      cushionInst.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(sx, floorY + 0.67, rz + 0.16);
      dummy.rotation.set(0.14, 0, 0);
      dummy.updateMatrix();
      backInst.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(sx, floorY + 0.19, rz);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      legInst.setMatrixAt(idx, dummy.matrix);

      idx++;
    }
  }

  if (rearBench) {
    const rearZ = endZ + 0.58;
    const benchXs = [-0.88, -0.44, 0, 0.44, 0.88];
    for (let s = 0; s < benchXs.length; s++) {
      const sx = benchXs[s];
      dummy.position.set(sx, floorY + 0.4, rearZ);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      cushionInst.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(sx, floorY + 0.67, rearZ + 0.16);
      dummy.rotation.set(0.14, 0, 0);
      dummy.updateMatrix();
      backInst.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(sx, floorY + 0.19, rearZ);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      legInst.setMatrixAt(idx, dummy.matrix);

      idx++;
    }
  }

  cushionInst.instanceMatrix.needsUpdate = true;
  backInst.instanceMatrix.needsUpdate = true;
  legInst.instanceMatrix.needsUpdate = true;
  cushionInst.computeBoundingSphere();
  backInst.computeBoundingSphere();
  legInst.computeBoundingSphere();
  parent.add(cushionInst, backInst, legInst);
}

function addBusCabinInterior(
  g: THREE.Group,
  variant: 'blue' | 'dd' | 'local',
  width: number,
  floorY: number,
  sideSillY: number,
  roofBotY: number,
  frontZ: number,
  rearZ: number,
  doorZMax: number
): void {
  const intGrp = new THREE.Group();
  const halfW = width * 0.5;
  const innerW = width - 0.24;
  const innerLen = rearZ - frontZ - 0.42;

  const floorMat = new THREE.MeshLambertMaterial({ map: getInteriorFloorTexture('rubber_bus') });
  const wallMat = new THREE.MeshLambertMaterial({ map: getBusInteriorWallTexture(variant) });
  const seatMat = new THREE.MeshLambertMaterial({ map: getBusSeatFabricTexture(variant) });
  const darkMat = new THREE.MeshLambertMaterial({ color: 0x111827 });
  const dashMat = new THREE.MeshLambertMaterial({
    map: getDashTrimTexture(variant === 'blue' ? 'brushed_metal' : variant === 'dd' ? 'carbon' : 'woodgrain'),
  });
  const railMat = new THREE.MeshLambertMaterial({ color: 0xfacc15 });

  // Non-slip bus rubber floor
  const floor = new THREE.Mesh(new THREE.BoxGeometry(innerW, 0.04, innerLen), floorMat);
  floor.position.set(0, floorY + 0.01, 0);
  intGrp.add(floor);

  // Inner side wall wainscoting panels (hides bare exterior box backs)
  const innerWallH = sideSillY - floorY;
  const rightInner = new THREE.Mesh(new THREE.PlaneGeometry(innerLen, innerWallH), wallMat);
  rightInner.position.set(halfW - 0.115, floorY + innerWallH * 0.5, 0);
  rightInner.rotation.y = -Math.PI / 2;

  const leftInnerLen = rearZ - doorZMax - 0.24;
  const leftInner = new THREE.Mesh(new THREE.PlaneGeometry(leftInnerLen, innerWallH), wallMat);
  leftInner.position.set(-halfW + 0.115, floorY + innerWallH * 0.5, (doorZMax + rearZ) * 0.5 - 0.1);
  leftInner.rotation.y = Math.PI / 2;

  const rearInner = new THREE.Mesh(new THREE.PlaneGeometry(innerW, innerWallH), wallMat);
  rearInner.position.set(0, floorY + innerWallH * 0.5, rearZ - 0.25);
  rearInner.rotation.y = Math.PI;
  intGrp.add(rightInner, leftInner, rearInner);

  // Ceiling interior liner & twin overhead handrails
  const ceiling = new THREE.Mesh(
    new THREE.PlaneGeometry(innerW, innerLen),
    new THREE.MeshLambertMaterial({ color: 0xe2e8f0 })
  );
  ceiling.position.set(0, roofBotY - 0.015, 0);
  ceiling.rotation.x = Math.PI / 2;
  intGrp.add(ceiling);

  [-0.36, 0.36].forEach((rx) => {
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, innerLen - 1.2, 6), railMat);
    rail.rotation.x = Math.PI / 2;
    rail.position.set(rx, roofBotY - 0.16, 0.25);
    intGrp.add(rail);
  });

  // Right-hand Driver Cockpit: Dashboard + Gauge Pod + Steering Wheel + Driver Seat + Modesty Screen
  const dashZ = frontZ + 0.44;
  const dashBase = new THREE.Mesh(new THREE.BoxGeometry(innerW - 0.08, 0.48, 0.48), darkMat);
  dashBase.position.set(0, floorY + 0.24, dashZ);
  const dashTop = new THREE.Mesh(new THREE.BoxGeometry(innerW - 0.1, 0.06, 0.44), dashMat);
  dashTop.position.set(0, floorY + 0.5, dashZ);

  const driverX = 0.62;
  const gaugePod = new THREE.Mesh(
    new THREE.PlaneGeometry(0.46, 0.2),
    new THREE.MeshBasicMaterial({ map: createGaugeClusterTexture('bus') })
  );
  gaugePod.position.set(driverX, floorY + 0.46, dashZ + 0.24);
  gaugePod.rotation.x = -0.35;

  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.045, 0.52, 8), darkMat);
  col.position.set(driverX, floorY + 0.54, dashZ + 0.28);
  col.rotation.x = -0.52;

  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.028, 6, 16), darkMat);
  wheel.position.set(driverX, floorY + 0.72, dashZ + 0.4);
  wheel.rotation.x = -0.78;
  const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.03, 0.03), darkMat);
  spoke.position.copy(wheel.position);
  spoke.rotation.x = -0.78;

  const gearStick = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.02, 0.54, 6), darkMat);
  gearStick.position.set(0.2, floorY + 0.28, dashZ + 0.52);
  gearStick.rotation.x = 0.18;
  const gearKnob = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), railMat);
  gearKnob.position.set(0.2, floorY + 0.56, dashZ + 0.57);

  // Driver seat
  const drvSeatZ = frontZ + 1.12;
  const drvCushion = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.12, 0.46), seatMat);
  drvCushion.position.set(driverX, floorY + 0.42, drvSeatZ);
  const drvBack = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.64, 0.11), seatMat);
  drvBack.position.set(driverX, floorY + 0.74, drvSeatZ + 0.2);
  drvBack.rotation.x = 0.14;
  const drvHead = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.18, 0.1), seatMat);
  drvHead.position.set(driverX, floorY + 1.12, drvSeatZ + 0.24);
  const drvBase = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.36, 0.28), darkMat);
  drvBase.position.set(driverX, floorY + 0.18, drvSeatZ);

  // Stairwell modesty partition & yellow grab bar behind front door
  const modPanel = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.76, 0.06), dashMat);
  modPanel.position.set(-halfW + 0.58, floorY + 0.42, doorZMax + 0.1);
  const modRail = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.92, 6), railMat);
  modRail.rotation.z = Math.PI / 2;
  modRail.position.set(-halfW + 0.58, floorY + 0.86, doorZMax + 0.1);

  intGrp.add(
    dashBase,
    dashTop,
    gaugePod,
    col,
    wheel,
    spoke,
    gearStick,
    gearKnob,
    drvCushion,
    drvBack,
    drvHead,
    drvBase,
    modPanel,
    modRail
  );

  // Instanced passenger seat rows
  addBusDeckSeats(intGrp, seatMat, darkMat, floorY, frontZ + 2.05, rearZ - 1.25, 0.84, halfW, true);

  markInterior(intGrp);
  g.add(intGrp);
}

function addCarInterior(
  g: THREE.Group,
  opts: {
    width: number;
    floorY: number;
    dashY: number;
    dashZ: number;
    frontSeatZ: number;
    rearSeatZ: number;
    thirdRowZ?: number;
    isVip?: boolean;
    variant: 'sedan' | 'mpv' | 'jimny';
  }
): void {
  const intGrp = new THREE.Group();
  const { width, floorY, dashY, dashZ, frontSeatZ, rearSeatZ, thirdRowZ, isVip = false, variant } = opts;
  const innerW = width - 0.26;
  const seatLeather = getInteriorLeatherTexture(
    isVip ? 'vip_quilted' : variant === 'jimny' ? 'dark' : 'tan'
  );
  const dashLeather = getInteriorLeatherTexture('dark');
  const seatMat = new THREE.MeshLambertMaterial({ map: seatLeather });
  const dashMat = new THREE.MeshLambertMaterial({ map: dashLeather });
  const trimMat = new THREE.MeshLambertMaterial({
    map: getDashTrimTexture(isVip ? 'woodgrain' : variant === 'jimny' ? 'brushed_metal' : 'carbon'),
  });
  const floorMat = new THREE.MeshLambertMaterial({ map: getInteriorFloorTexture('carpet') });
  const darkMat = new THREE.MeshLambertMaterial({ color: 0x0f172a });

  // Cabin floor carpet
  const cabinLen = (thirdRowZ ?? rearSeatZ) - dashZ + 0.55;
  const floor = new THREE.Mesh(new THREE.BoxGeometry(innerW, 0.04, cabinLen), floorMat);
  floor.position.set(0, floorY + 0.01, (dashZ + (thirdRowZ ?? rearSeatZ)) * 0.5 + 0.1);
  intGrp.add(floor);

  // Sculpted dashboard + trim inlay + infotainment screen + right-hand gauge pod & steering wheel
  const dashBody = new THREE.Mesh(new THREE.BoxGeometry(innerW, 0.28, 0.42), dashMat);
  dashBody.position.set(0, dashY - 0.08, dashZ);
  const dashVisor = new THREE.Mesh(new THREE.BoxGeometry(innerW * 0.96, 0.05, 0.38), dashMat);
  dashVisor.position.set(0, dashY + 0.07, dashZ + 0.02);
  const dashTrim = new THREE.Mesh(new THREE.BoxGeometry(innerW * 0.9, 0.08, 0.04), trimMat);
  dashTrim.position.set(0, dashY - 0.04, dashZ + 0.2);

  const infoScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.24, 0.14),
    new THREE.MeshBasicMaterial({ map: getInfotainmentTexture(isVip) })
  );
  infoScreen.position.set(0, dashY + 0.04, dashZ + 0.22);

  const driverX = Math.min(0.42, innerW * 0.26);
  const gauge = new THREE.Mesh(
    new THREE.PlaneGeometry(0.32, 0.14),
    new THREE.MeshBasicMaterial({ map: createGaugeClusterTexture(isVip ? 'tesla' : 'car') })
  );
  gauge.position.set(driverX, dashY + 0.02, dashZ + 0.22);
  gauge.rotation.x = -0.22;

  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.032, 0.34, 8), darkMat);
  col.position.set(driverX, dashY - 0.02, dashZ + 0.28);
  col.rotation.x = -0.95;

  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.02, 6, 16), darkMat);
  wheel.position.set(driverX, dashY + 0.05, dashZ + 0.4);
  wheel.rotation.x = -0.45;
  const wheelSpoke = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.026, 0.022), trimMat);
  wheelSpoke.position.copy(wheel.position);
  wheelSpoke.rotation.x = -0.45;

  // Center console + gear selector
  const consoleLen = Math.max(0.7, frontSeatZ - dashZ + 0.35);
  const consoleBox = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.22, consoleLen), dashMat);
  consoleBox.position.set(0, floorY + 0.12, (dashZ + frontSeatZ) * 0.5 + 0.15);
  const shiftStick = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.015, 0.16, 6), darkMat);
  shiftStick.position.set(0, floorY + 0.28, dashZ + 0.46);
  const shiftKnob = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 8), trimMat);
  shiftKnob.position.set(0, floorY + 0.36, dashZ + 0.46);

  // Rearview mirror hanging inside top windshield header
  const rvMirror = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.055, 0.04), darkMat);
  rvMirror.position.set(0, dashY + 0.42, dashZ + 0.22);

  intGrp.add(
    dashBody,
    dashVisor,
    dashTrim,
    infoScreen,
    gauge,
    col,
    wheel,
    wheelSpoke,
    consoleBox,
    shiftStick,
    shiftKnob,
    rvMirror
  );

  // Helper to add a contoured bucket seat
  const addSeat = (sx: number, sz: number, seatW: number) => {
    const cushion = new THREE.Mesh(new THREE.BoxGeometry(seatW, 0.11, 0.44), seatMat);
    cushion.position.set(sx, floorY + 0.16, sz);
    const back = new THREE.Mesh(new THREE.BoxGeometry(seatW * 0.94, 0.52, 0.1), seatMat);
    back.position.set(sx, floorY + 0.42, sz + 0.19);
    back.rotation.x = 0.2;
    const head = new THREE.Mesh(new THREE.BoxGeometry(seatW * 0.52, 0.15, 0.08), seatMat);
    head.position.set(sx, floorY + 0.72, sz + 0.24);
    head.rotation.x = 0.16;
    intGrp.add(cushion, back, head);
  };

  addSeat(-driverX, frontSeatZ, 0.44);
  addSeat(driverX, frontSeatZ, 0.44);

  // Rear bench row
  const benchW = innerW - 0.14;
  const rCushion = new THREE.Mesh(new THREE.BoxGeometry(benchW, 0.13, 0.44), seatMat);
  rCushion.position.set(0, floorY + 0.18, rearSeatZ);
  const rBack = new THREE.Mesh(new THREE.BoxGeometry(benchW, 0.5, 0.11), seatMat);
  rBack.position.set(0, floorY + 0.45, rearSeatZ + 0.19);
  rBack.rotation.x = 0.16;
  intGrp.add(rCushion, rBack);
  [-benchW * 0.3, benchW * 0.3].forEach((hx) => {
    const rh = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.13, 0.08), seatMat);
    rh.position.set(hx, floorY + 0.73, rearSeatZ + 0.22);
    intGrp.add(rh);
  });

  if (typeof thirdRowZ === 'number') {
    const tCushion = new THREE.Mesh(new THREE.BoxGeometry(benchW - 0.08, 0.12, 0.4), seatMat);
    tCushion.position.set(0, floorY + 0.18, thirdRowZ);
    const tBack = new THREE.Mesh(new THREE.BoxGeometry(benchW - 0.08, 0.46, 0.1), seatMat);
    tBack.position.set(0, floorY + 0.43, thirdRowZ + 0.18);
    tBack.rotation.x = 0.14;
    intGrp.add(tCushion, tBack);
  }

  markInterior(intGrp);
  g.add(intGrp);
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

function createCatenaryWire(
  p1: [number, number, number],
  p2: [number, number, number],
  sag: number,
  mat: THREE.Material,
  radius = 0.016
): THREE.Mesh {
  const start = new THREE.Vector3(p1[0], p1[1], p1[2]);
  const end = new THREE.Vector3(p2[0], p2[1], p2[2]);
  const mid = new THREE.Vector3().addVectors(start, end).multiplyScalar(0.5);
  mid.y -= sag;
  const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
  const geo = new THREE.TubeGeometry(curve, 6, radius, 4, false);
  return new THREE.Mesh(geo, mat);
}

export function buildBangladeshiTreeMesh(
  variant: 'krishnochura' | 'raintree' | 'palm',
  scale = 1
): THREE.Group {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshLambertMaterial({ color: 0x5c422c });

  if (variant === 'palm') {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.2, 6.4, 7), trunkMat);
    trunk.position.y = 3.2;
    trunk.rotation.z = 0.05;
    g.add(trunk);
    const frondMat = new THREE.MeshLambertMaterial({ color: 0x267330, side: THREE.DoubleSide });
    for (let i = 0; i < 7; i++) {
      const ang = (i / 7) * Math.PI * 2;
      const frond = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.05, 2.3), frondMat);
      frond.position.set(Math.sin(ang) * 1.05, 6.25, Math.cos(ang) * 1.05);
      frond.rotation.y = ang;
      frond.rotation.x = 0.35;
      g.add(frond);
    }
    g.scale.setScalar(scale);
    return g;
  }

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.34, 3.8, 7), trunkMat);
  trunk.position.y = 1.9;
  g.add(trunk);

  const branchOffsets: Array<[number, number, number]> = [
    [-0.75, 3.6, 0.4],
    [0.8, 3.8, -0.3],
    [0.15, 4.1, 0.75],
  ];
  branchOffsets.forEach(([bx, by, bz]) => {
    const br = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 1.9, 5), trunkMat);
    br.position.set(bx * 0.5, by - 0.35, bz * 0.5);
    br.rotation.z = -bx * 0.55;
    br.rotation.x = bz * 0.55;
    g.add(br);
  });

  if (variant === 'krishnochura') {
    const greenBaseMat = new THREE.MeshLambertMaterial({ color: 0x256d2a });
    const redFlowerMat = new THREE.MeshLambertMaterial({ color: 0xd9381e });
    const orangeFlowerMat = new THREE.MeshLambertMaterial({ color: 0xea580c });

    const greens: Array<[number, number, number, number]> = [
      [0, 4.7, 0, 1.85],
      [-1.3, 4.3, 0.5, 1.4],
      [1.3, 4.4, -0.4, 1.4],
    ];
    greens.forEach(([cx, cy, cz, r]) => {
      const m = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), greenBaseMat);
      m.scale.set(1.25, 0.65, 1.15);
      m.position.set(cx, cy, cz);
      g.add(m);
    });

    const blooms: Array<[number, number, number, number]> = [
      [-0.7, 5.2, 0.6, 1.35],
      [0.9, 5.3, -0.3, 1.45],
      [0.0, 5.65, 0.1, 1.3],
      [-1.55, 4.75, -0.4, 1.05],
      [1.45, 4.85, 0.65, 1.05],
    ];
    blooms.forEach(([cx, cy, cz, r], i) => {
      const m = new THREE.Mesh(
        new THREE.DodecahedronGeometry(r, 0),
        i % 2 === 0 ? redFlowerMat : orangeFlowerMat
      );
      m.scale.set(1.3, 0.58, 1.2);
      m.position.set(cx, cy, cz);
      g.add(m);
    });
  } else {
    const canopyMat1 = new THREE.MeshLambertMaterial({ color: 0x1e662b });
    const canopyMat2 = new THREE.MeshLambertMaterial({ color: 0x2b7a36 });
    const lobes: Array<[number, number, number, number]> = [
      [0, 5.3, 0, 2.3],
      [-1.6, 4.7, 0.7, 1.75],
      [1.65, 4.8, -0.6, 1.85],
      [0.3, 4.9, 1.45, 1.6],
      [-0.5, 5.0, -1.35, 1.65],
    ];
    lobes.forEach(([cx, cy, cz, r], i) => {
      const m = new THREE.Mesh(
        new THREE.DodecahedronGeometry(r, 1),
        i % 2 === 0 ? canopyMat1 : canopyMat2
      );
      m.scale.set(1.2, 0.72, 1.15);
      m.position.set(cx, cy, cz);
      g.add(m);
    });
  }

  g.scale.setScalar(scale);
  return g;
}

const _vegDarkLeafMat = new THREE.MeshLambertMaterial({ color: 0x265f22 });
const _vegMidLeafMat = new THREE.MeshLambertMaterial({ color: 0x3b802c });
const _vegBrightLeafMat = new THREE.MeshLambertMaterial({ color: 0x559c36 });
const _vegFlowerRedMat = new THREE.MeshLambertMaterial({ color: 0xdc2626 });
const _vegFlowerOrangeMat = new THREE.MeshLambertMaterial({ color: 0xea580c });
const _vegStemMat = new THREE.MeshLambertMaterial({ color: 0x5c4028 });
const _vegDryGrassMat = new THREE.MeshLambertMaterial({ color: 0x7c8c38 });
const _vegGuardMat = new THREE.MeshLambertMaterial({ color: 0x85583a });

export function buildRoadsideBushMesh(
  variant: 'wild' | 'flowering' | 'sapling' | 'banana_taro',
  scale = 1,
  seed = 0
): THREE.Group {
  const g = new THREE.Group();
  const sRot = ((seed * 73) % 100) * 0.0628;

  if (variant === 'sapling') {
    // Young roadside Neem / Mehogoni / Raintree sapling outside JUST wall (2.6m - 4.3m tall)
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.11, 2.35, 6), _vegStemMat);
    trunk.position.y = 1.18;
    trunk.rotation.z = ((seed % 3) - 1) * 0.04;
    g.add(trunk);

    // Optional thin bamboo tree guard stakes on select campus saplings (01:48, 03:42)
    if (seed % 3 === 0) {
      for (let i = 0; i < 4; i++) {
        const ang = (i / 4) * Math.PI * 2 + 0.4;
        const stake = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 1.35, 5), _vegGuardMat);
        stake.position.set(Math.cos(ang) * 0.28, 0.68, Math.sin(ang) * 0.28);
        g.add(stake);
      }
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.025, 5, 10), _vegGuardMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 1.05;
      g.add(ring);
    }

    const branchDefs: Array<[number, number, number, number]> = [
      [-0.38, 2.05, 0.18, 0.55],
      [0.42, 2.25, -0.2, 0.48],
      [0.08, 2.55, 0.32, 0.42],
    ];
    branchDefs.forEach(([bx, by, bz, lean], idx) => {
      const br = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 1.05, 5), _vegStemMat);
      br.position.set(bx * 0.55, by - 0.15, bz * 0.55);
      br.rotation.z = -bx * lean * 2.1;
      br.rotation.x = bz * 1.1;
      g.add(br);

      const leafMat = idx % 2 === 0 ? _vegMidLeafMat : _vegBrightLeafMat;
      const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(0.56 + (idx % 2) * 0.12, 0), leafMat);
      puff.scale.set(1.25, 0.68, 1.15);
      puff.position.set(bx * 1.15, by + 0.38, bz * 1.15);
      g.add(puff);
    });

    const crownTop = new THREE.Mesh(new THREE.DodecahedronGeometry(0.72, 1), _vegDarkLeafMat);
    crownTop.scale.set(1.18, 0.72, 1.12);
    crownTop.position.set(0, 2.95, 0);
    g.add(crownTop);

    g.rotation.y = sRot;
    g.scale.setScalar(scale);
    return g;
  }

  if (variant === 'banana_taro') {
    // Broad-leafed tropical Kachu / Banana cluster (04:19)
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 0.72, 6), _vegDarkLeafMat);
    stalk.position.y = 0.36;
    g.add(stalk);
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2 + sRot;
      const leaf = new THREE.Mesh(
        new THREE.BoxGeometry(0.36, 0.035, 1.12),
        i % 2 === 0 ? _vegMidLeafMat : _vegBrightLeafMat
      );
      leaf.position.set(Math.sin(ang) * 0.52, 0.75 + (i % 2) * 0.16, Math.cos(ang) * 0.52);
      leaf.rotation.y = ang;
      leaf.rotation.x = 0.42 + (i % 3) * 0.12;
      g.add(leaf);
    }
    g.scale.setScalar(scale);
    return g;
  }

  // 'wild' or 'flowering': multi-stem roadside shrub (1.1m - 1.8m)
  for (let s = 0; s < 3; s++) {
    const ang = (s / 3) * Math.PI * 2 + sRot;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.045, 0.78, 5), _vegStemMat);
    stem.position.set(Math.cos(ang) * 0.12, 0.36, Math.sin(ang) * 0.12);
    stem.rotation.z = -Math.cos(ang) * 0.25;
    stem.rotation.x = Math.sin(ang) * 0.25;
    g.add(stem);
  }

  const lobes: Array<[number, number, number, number]> = [
    [0, 0.62, 0, 0.54],
    [-0.36, 0.46, 0.22, 0.42],
    [0.38, 0.48, -0.18, 0.44],
    [0.08, 0.86, 0.1, 0.4],
  ];
  lobes.forEach(([cx, cy, cz, r], i) => {
    const m = new THREE.Mesh(
      new THREE.DodecahedronGeometry(r, 0),
      i === 0 ? _vegDarkLeafMat : i % 2 === 1 ? _vegMidLeafMat : _vegBrightLeafMat
    );
    m.scale.set(1.15, 0.85, 1.1);
    m.position.set(cx, cy, cz);
    g.add(m);
  });

  if (variant === 'flowering') {
    const blooms: Array<[number, number, number]> = [
      [-0.25, 0.92, 0.28],
      [0.32, 0.84, -0.16],
      [0.05, 1.08, -0.05],
    ];
    blooms.forEach(([fx, fy, fz], i) => {
      const fl = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.18, 0),
        (i + seed) % 2 === 0 ? _vegFlowerRedMat : _vegFlowerOrangeMat
      );
      fl.position.set(fx, fy, fz);
      g.add(fl);
    });
  }

  g.rotation.y = sRot;
  g.scale.setScalar(scale);
  return g;
}

export function buildGrassTuftCluster(scale = 1, seed = 0): THREE.Group {
  const g = new THREE.Group();
  const bladeCount = 6;
  for (let i = 0; i < bladeCount; i++) {
    const ang = (i / bladeCount) * Math.PI * 2 + seed * 0.7;
    const h = 0.28 + ((i + seed) % 3) * 0.1;
    const blade = new THREE.Mesh(
      new THREE.ConeGeometry(0.06, h, 4),
      i % 4 === 0 ? _vegDryGrassMat : i % 2 === 0 ? _vegMidLeafMat : _vegBrightLeafMat
    );
    blade.position.set(Math.cos(ang) * 0.11, h * 0.45, Math.sin(ang) * 0.11);
    blade.rotation.z = -Math.cos(ang) * 0.36;
    blade.rotation.x = Math.sin(ang) * 0.36;
    g.add(blade);
  }
  g.scale.setScalar(scale);
  return g;
}

export function buildUtilityPoleMesh(
  side: -1 | 1,
  seed: number,
  withCrossStreetWire = false,
  wireSpanZ = 20
): { group: THREE.Group; lampMat: THREE.MeshBasicMaterial } {
  const g = new THREE.Group();
  const concreteMat = new THREE.MeshLambertMaterial({ color: 0x9ca3af });
  const darkMetalMat = new THREE.MeshLambertMaterial({ color: 0x334155 });
  const wireMat = new THREE.MeshBasicMaterial({ color: 0x111827 });
  const insulatorMat = new THREE.MeshLambertMaterial({ color: 0xdbeafe });
  const posterMat = new THREE.MeshLambertMaterial({ map: createPolePosterWrapTexture(seed) });

  // Tapered Bangladeshi concrete electric pole
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.17, 7.6, 8), concreteMat);
  post.position.y = 3.8;
  g.add(post);

  // Poster-wrapped lower section (very distinctive in the Shadhinota Shorok video)
  const posterWrap = new THREE.Mesh(new THREE.CylinderGeometry(0.156, 0.174, 2.3, 8), posterMat);
  posterWrap.position.y = 1.65;
  posterWrap.rotation.y = seed * 1.1;
  g.add(posterWrap);

  // Mid-height black telecom wire coil & grey transformer/junction box
  const junctionBox = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.44, 0.24), darkMetalMat);
  junctionBox.position.set(-side * 0.18, 4.45, 0);
  const wireCoil = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.032, 5, 12), wireMat);
  wireCoil.position.set(0, 4.8, 0.14);
  g.add(junctionBox, wireCoil);

  // Upper steel cross-arms & ceramic insulators
  [6.45, 7.15].forEach((cy) => {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.08, 0.08), darkMetalMat);
    arm.position.set(0, cy, 0);
    g.add(arm);
    [-0.55, 0, 0.55].forEach((ix) => {
      const ins = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.14, 6), insulatorMat);
      ins.position.set(ix, cy + 0.09, 0);
      g.add(ins);
    });
  });

  // Streetlight bracket arm facing into road
  const lampArm = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.07, 0.07), darkMetalMat);
  lampArm.position.set(-side * 0.7, 5.75, 0);
  lampArm.rotation.z = -side * 0.14;
  const lampMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0 });
  const lampHead = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.1, 0.2), lampMat);
  lampHead.position.set(-side * 1.36, 5.84, 0);
  g.add(lampArm, lampHead);

  // Longitudinal sagging overhead power cables to the next pole along -Z
  [-0.55, 0, 0.55].forEach((ix, idx) => {
    g.add(
      createCatenaryWire(
        [ix, 7.22, 0],
        [ix, 7.22, -wireSpanZ],
        0.55 + (idx % 2) * 0.14,
        wireMat,
        0.014
      )
    );
  });
  g.add(createCatenaryWire([0, 4.82, 0], [0, 4.82, -wireSpanZ], 0.72, wireMat, 0.022));

  // Cross-road sagging black wires (like frames 00:19, 00:48, 01:13)
  if (withCrossStreetWire && side === 1) {
    const spanX = -(ROAD_HALF_W * 2 + 2.8);
    g.add(createCatenaryWire([-0.4, 6.52, 0], [spanX + 0.4, 6.52, 0], 0.65, wireMat, 0.016));
    g.add(createCatenaryWire([-0.2, 4.85, 0], [spanX + 0.2, 4.85, -3.5], 0.85, wireMat, 0.015));
  }

  return { group: g, lampMat };
}

export function buildRoadsideBuildingMesh(variantIdx: number, side: -1 | 1): THREE.Group {
  const bGrp = new THREE.Group();
  const v = ((variantIdx % 6) + 6) % 6;
  const faceDir = side === 1 ? -1 : 1; // points toward road center (x = 0)
  const darkGrilleMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
  const glassMat = new THREE.MeshLambertMaterial({ color: 0x1d4ed8 });
  const shopVoidMat = new THREE.MeshLambertMaterial({ color: 0x0f172a });
  const concreteMat = new THREE.MeshLambertMaterial({ color: 0xcbd5e1 });

  if (v === 5) {
    // Corrugated-tin roadside shop / tea stall
    const w = 4.6;
    const d = 10.6;
    const h = 3.2;
    const tinWallMat = new THREE.MeshLambertMaterial({
      map: createCorrugatedTinTexture('#64748b', '#475569', 3, 2),
    });
    const tinRoofMat = new THREE.MeshLambertMaterial({
      map: createCorrugatedTinTexture('#0369a1', '#075985', 4, 2),
    });
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), tinWallMat);
    body.position.y = h * 0.5;
    const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 1.4, 0.14, d + 0.6), tinRoofMat);
    roof.position.set(faceDir * 0.55, h + 0.08, 0);
    roof.rotation.z = faceDir * -0.14;
    const opening = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.3, d * 0.72), shopVoidMat);
    opening.position.set(faceDir * (w * 0.5 - 0.05), 1.15, 0);
    const banner = new THREE.Mesh(
      new THREE.PlaneGeometry(5.8, 1.05),
      new THREE.MeshBasicMaterial({
        map: createShopFacadeBannerTexture(
          'মামার চায়ের দোকান ও ভ্যারাইটিজ',
          'চা · বিস্কুট · পান-সিগারেট · রিচার্জ',
          '#15803d',
          '#ffffff',
          '#facc15'
        ),
      })
    );
    banner.position.set(faceDir * (w * 0.5 + 0.55), 2.95, 0);
    banner.rotation.y = faceDir > 0 ? Math.PI / 2 : -Math.PI / 2;
    const snacks = new THREE.Mesh(
      new THREE.PlaneGeometry(1.1, 1.5),
      new THREE.MeshBasicMaterial({ map: createHangingSnacksTexture(), transparent: true })
    );
    snacks.position.set(faceDir * (w * 0.5 + 0.85), 1.65, 2.8);
    snacks.rotation.y = faceDir > 0 ? Math.PI / 2 : -Math.PI / 2;
    bGrp.add(body, roof, opening, banner, snacks);
    return bGrp;
  }

  const configs = [
    {
      floors: 4,
      wallHex: 0xebd8be,
      bandHex: 0xd99b7c,
      banner: ['আরাফাত ফার্মেসী এন্ড মেডিসিন', 'SKYLINE FAMILY MART · ২৪ ঘণ্টা খোলা', '#ffffff', '#14532d', '#f97316'] as const,
      tinHex: '#94a3b8',
      hasBrickWalls: false,
    },
    {
      floors: 3,
      wallHex: 0xc26c47,
      bandHex: 0x16a34a,
      banner: ['ভাই মিনি সুপার শপ · বিকাশ ও নগদ', 'রকেট · ফ্লেক্সিলোড · ফাস্ট ট্র্যাক ATM', '#fef08a', '#991b1b', '#dc2626'] as const,
      tinHex: '#15803d',
      hasBrickWalls: true,
    },
    {
      floors: 3,
      wallHex: 0xf1f5f9,
      bandHex: 0x1e293b,
      banner: ['তানভীর ফটোকপি এন্ড স্টেশনারী', 'প্রিন্ট · স্ক্যান · যবিপ্রবি নোটস ও বই', '#facc15', '#111827', '#b91c1c'] as const,
      tinHex: '#475569',
      hasBrickWalls: false,
    },
    {
      floors: 3,
      wallHex: 0x93c5fd,
      bandHex: 0xf8fafc,
      banner: ['চুড়ামনকাটি স্টোর ও কনফেকশনারী', 'ঠাণ্ডা পানীয় · নিত্যপণ্য · মোবাইল ব্যাংকিং', '#1e3a8a', '#ffffff', '#38bdf8'] as const,
      tinHex: '#0369a1',
      hasBrickWalls: false,
    },
    {
      floors: 2,
      wallHex: 0xfdba74,
      bandHex: 0x475569,
      banner: ['বিসমিল্লাহ হোটেল এন্ড রেস্টুরেন্ট', 'ভাত · মাছ · মাংস · সকাল-সন্ধ্যা নাস্তা', '#7c2d12', '#fef08a', '#f59e0b'] as const,
      tinHex: '#0f766e',
      hasBrickWalls: false,
    },
  ];
  const cfg = configs[v % configs.length];
  const w = 6.6;
  const d = 12.6;
  const floorH = 3.05;
  const h = cfg.floors * floorH;

  const wallMat = cfg.hasBrickWalls
    ? new THREE.MeshLambertMaterial({ map: createTerracottaWallTexture(3, 3) })
    : new THREE.MeshLambertMaterial({ color: cfg.wallHex });
  const bandMat = new THREE.MeshLambertMaterial({ color: cfg.bandHex });

  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
  body.position.y = h * 0.5;
  bGrp.add(body);

  // Floor cornice bands + upper floor grille windows
  for (let fl = 1; fl <= cfg.floors; fl++) {
    const by = fl * floorH;
    const band = new THREE.Mesh(new THREE.BoxGeometry(w + 0.34, 0.32, d + 0.2), bandMat);
    band.position.y = by - 0.14;
    bGrp.add(band);

    if (fl < cfg.floors) {
      const wy = fl * floorH + 1.45;
      [-3.6, 0, 3.6].forEach((wz) => {
        const win = new THREE.Mesh(
          new THREE.BoxGeometry(0.14, 1.45, 2.5),
          cfg.hasBrickWalls && wz < 0 ? glassMat : darkGrilleMat
        );
        win.position.set(faceDir * (w * 0.5 + 0.04), wy, wz);
        bGrp.add(win);
      });
    }
  }

  // Ground floor recessed shopfront + corrugated tin awning + banner
  const shopVoid = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.45, d * 0.84), shopVoidMat);
  shopVoid.position.set(faceDir * (w * 0.5 - 0.04), 1.25, 0);
  bGrp.add(shopVoid);

  const tinMat = new THREE.MeshLambertMaterial({
    map: createCorrugatedTinTexture(cfg.tinHex, '#1e293b', 5, 2),
  });
  const awning = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.1, d * 0.92), tinMat);
  awning.position.set(faceDir * (w * 0.5 + 0.95), 2.75, 0);
  awning.rotation.z = faceDir * -0.18;
  bGrp.add(awning);

  [-d * 0.4, 0, d * 0.4].forEach((pz) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.55, 6), concreteMat);
    pole.position.set(faceDir * (w * 0.5 + 1.85), 1.28, pz);
    bGrp.add(pole);
  });

  const [bTitle, bSub, bBg, bFg, bAcc] = cfg.banner;
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(7.2, 1.35),
    new THREE.MeshBasicMaterial({
      map: createShopFacadeBannerTexture(bTitle, bSub, bBg, bFg, bAcc),
    })
  );
  sign.position.set(faceDir * (w * 0.5 + 0.25), 3.15, 0);
  sign.rotation.y = faceDir > 0 ? Math.PI / 2 : -Math.PI / 2;
  bGrp.add(sign);

  return bGrp;
}

function buildShadhinotaOppositeRow(grp: THREE.Group): void {
  // Opposite side of Shadhinota Shorok sits at local z = +16.4 (road edge -5.6) to +30
  // grp.rotation.y = -Math.PI/2, grp.position.set(ROAD_HALF_W + 5.2, 0, -34)
  // local -Z faces road/JUST side; local -X runs ahead (-Z in world); local +X runs back (+Z in world).
  const roadEdgeZ = 16.4;
  const shopBaseZ = 21.8;

  const brickMat = new THREE.MeshLambertMaterial({ map: createTerracottaWallTexture(3, 3) });
  const darkGrilleMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
  const shopVoidMat = new THREE.MeshLambertMaterial({ color: 0x0f172a });
  const concreteMat = new THREE.MeshLambertMaterial({ color: 0xd1d5db });
  const redBrickApronMat = new THREE.MeshLambertMaterial({ color: 0xa44c3c });
  const blueGlassMat = new THREE.MeshLambertMaterial({ color: 0x1d4ed8 });
  const cobbleApronMat = new THREE.MeshLambertMaterial({ map: createCobbleApronTexture(3, 2) });
  const darkWireMat = new THREE.MeshBasicMaterial({ color: 0x111827 });
  const sandSoilMat = new THREE.MeshLambertMaterial({ color: 0xb9a78e });
  const grassEdgeMat = new THREE.MeshLambertMaterial({ color: 0x4b7738 });
  const rustedTinMat = new THREE.MeshLambertMaterial({
    map: createCorrugatedTinTexture('#9ca3af', '#4b5563', 4, 2),
  });
  const woodMat = new THREE.MeshLambertMaterial({ color: 0x92400e });

  // Shift the entire opposite street row by -28.5 along local X so the 4-story green-and-brick hero
  // building (opp x = +28.5) stands dead center opposite JUST Main Gate (grp x = 0).
  const opp = new THREE.Group();
  opp.position.set(-28.5, -0.34, 0);
  grp.add(opp);

  const addPoleWithTransformers = (px: number, pz: number, seed: number, dualTrans = true) => {
    const p = new THREE.Group();
    p.position.set(px, 0.24, pz);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.17, 7.6, 8), concreteMat);
    pole.position.y = 3.8;
    const poster = new THREE.Mesh(
      new THREE.CylinderGeometry(0.158, 0.175, 2.3, 8),
      new THREE.MeshLambertMaterial({ map: createPolePosterWrapTexture(seed) })
    );
    poster.position.y = 1.65;
    p.add(pole, poster);

    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.08, 0.08), darkGrilleMat);
    arm.position.y = 6.6;
    p.add(arm);
    if (dualTrans) {
      [-0.55, 0.55].forEach((tx) => {
        const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.86, 10), concreteMat);
        tr.position.set(tx, 5.9, 0);
        p.add(tr);
      });
    }
    const coil = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.032, 5, 12), darkWireMat);
    coil.position.set(0, 4.7, -0.14);
    p.add(coil);
    opp.add(p);
  };

  // -------------------------------------------------------------------------
  // 1. 4-STORY RED-BRICK & EMERALD-GREEN HERO BUILDING DIRECTLY OPPOSITE JUST MAIN GATE
  //    Left (+X): জাস্ট মিনি সুপার শপ · Center: DBBL & ইসলামী ব্যাংক ATM · Right (-X): ফুড ভিলেজ (আন্ডারগ্রাউন্ড হোটেল)
  // -------------------------------------------------------------------------
  const greenBrickBldg = new THREE.Group();
  greenBrickBldg.position.set(28.5, 0.24, shopBaseZ);
  const greenTrimMat = new THREE.MeshLambertMaterial({ color: 0x16803d });
  const greenPlasterMat = new THREE.MeshLambertMaterial({ color: 0x1e8f48 });
  const whiteFrameMat = new THREE.MeshLambertMaterial({ color: 0xf1f5f9 });
  const steelGrilleMat = new THREE.MeshLambertMaterial({ color: 0x94a3b8 });
  const clothTarpMat = new THREE.MeshLambertMaterial({ color: 0xc2b9ab });
  const brickStepMat = new THREE.MeshLambertMaterial({ color: 0xb57b66 });
  const warmShopLightMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3 });
  const yellowSteelMat = new THREE.MeshLambertMaterial({ color: 0xfacc15 });
  const bluePipeMat = new THREE.MeshLambertMaterial({ color: 0x0284c7 });
  const pinkBkashMat = new THREE.MeshLambertMaterial({ color: 0xdb2777 });

  // Upper 3 stories structural core + recessed ground-floor alcoves (left +5.2, center +0.2, right -4.9)
  const gbUpperCore = new THREE.Mesh(new THREE.BoxGeometry(16.6, 10.1, 6.8), brickMat);
  gbUpperCore.position.set(0, 8.35, 0);
  const gbGroundBack = new THREE.Mesh(new THREE.BoxGeometry(16.6, 3.3, 4.4), brickMat);
  gbGroundBack.position.set(0, 1.65, 1.2);
  greenBrickBldg.add(gbUpperCore, gbGroundBack);

  // Structural ground piers separating Super Shop (+2.25), ATM (-2.0), and side walls (+8.05, -8.05)
  [8.02, 2.28, -1.98, -8.02].forEach((px) => {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(0.56, 3.3, 2.4), brickMat);
    pier.position.set(px, 1.65, -2.2);
    greenBrickBldg.add(pier);
  });

  // Slightly protruding left & right balcony bays on upper floors + recessed center bay
  [5.35, -4.95].forEach((bx) => {
    const bayStep = new THREE.Mesh(new THREE.BoxGeometry(5.5, 10.1, 0.42), brickMat);
    bayStep.position.set(bx, 8.35, -3.45);
    greenBrickBldg.add(bayStep);
  });

  // 4 stepped emerald-green concrete cornice bands + roof parapet + flagpole mast
  [3.32, 6.52, 9.72, 12.92].forEach((by, idx) => {
    const mainBand = new THREE.Mesh(new THREE.BoxGeometry(16.9, idx === 3 ? 0.48 : 0.4, 7.05), greenTrimMat);
    mainBand.position.set(0, by, -0.08);
    greenBrickBldg.add(mainBand);
    [5.35, -4.95].forEach((bx) => {
      const bayCornice = new THREE.Mesh(new THREE.BoxGeometry(5.72, 0.38, 0.56), greenPlasterMat);
      bayCornice.position.set(bx, by, -3.52);
      greenBrickBldg.add(bayCornice);
    });
  });
  const roofParapet = new THREE.Mesh(new THREE.BoxGeometry(16.6, 0.42, 0.32), greenTrimMat);
  roofParapet.position.set(0, 13.38, -3.28);
  const roofMast = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.08, 3.1, 6), whiteFrameMat);
  roofMast.position.set(-1.5, 14.9, -2.5);
  greenBrickBldg.add(roofParapet, roofMast);

  // Helper for detailed upper steel-grille enclosed balcony (brick parapet + vertical/horizontal grille bars)
  const addSteelGrilleBalcony = (bx: number, fy: number, w: number, hasClothTarp: boolean) => {
    const balcZ = -3.72;
    const halfWall = new THREE.Mesh(new THREE.BoxGeometry(w, 0.96, 0.24), brickMat);
    halfWall.position.set(bx, fy + 0.52, balcZ);
    const darkBacking = new THREE.Mesh(new THREE.BoxGeometry(w - 0.16, 1.72, 0.12), shopVoidMat);
    darkBacking.position.set(bx, fy + 1.82, balcZ + 0.14);
    greenBrickBldg.add(halfWall, darkBacking);

    for (let gx = -w * 0.46; gx <= w * 0.46 + 0.01; gx += 0.38) {
      const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.032, 1.66, 0.04), steelGrilleMat);
      vBar.position.set(bx + gx, fy + 1.82, balcZ - 0.04);
      greenBrickBldg.add(vBar);
    }
    [-0.5, 0, 0.5].forEach((hy) => {
      const hBar = new THREE.Mesh(new THREE.BoxGeometry(w - 0.08, 0.032, 0.04), steelGrilleMat);
      hBar.position.set(bx, fy + 1.82 + hy, balcZ - 0.04);
      greenBrickBldg.add(hBar);
    });
    if (hasClothTarp) {
      const tarp = new THREE.Mesh(new THREE.BoxGeometry(w * 0.88, 1.12, 0.03), clothTarpMat);
      tarp.position.set(bx + 0.12, fy + 1.62, balcZ - 0.01);
      greenBrickBldg.add(tarp);
    }
  };

  // Helper for blue sliding glass window with white aluminum frame (and optional half grille)
  const addBlueGlassWindow = (wx: number, wy: number, w: number, h: number, zPos: number, halfGrille = false) => {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.14, h + 0.14, 0.12), whiteFrameMat);
    frame.position.set(wx, wy, zPos);
    const glass = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.14), blueGlassMat);
    glass.position.set(wx, wy, zPos - 0.02);
    const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.07, h, 0.16), whiteFrameMat);
    mullion.position.set(wx, wy, zPos - 0.03);
    greenBrickBldg.add(frame, glass, mullion);
    if (halfGrille) {
      for (let i = 0; i < 4; i++) {
        const gBar = new THREE.Mesh(new THREE.BoxGeometry(0.03, h, 0.03), darkGrilleMat);
        gBar.position.set(wx + w * 0.1 + i * (w * 0.1), wy, zPos - 0.06);
        greenBrickBldg.add(gBar);
      }
    }
  };

  // Floor 2 (y = 3.35..6.4) & Floor 3 (y = 6.55..9.6) & Floor 4 (y = 9.75..12.8)
  addSteelGrilleBalcony(5.35, 3.4, 4.7, false);
  addSteelGrilleBalcony(5.35, 6.6, 4.7, false);
  addBlueGlassWindow(5.35, 11.15, 3.6, 1.55, -3.66, false);

  // Center bay blue windows + small white vent windows + black LED floodlight above 2F window
  [4.8, 8.05, 11.2].forEach((wy, idx) => {
    addBlueGlassWindow(0.75, wy, 2.25, 1.55, -3.42, idx === 0);
    const ventFrame = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.42, 0.12), whiteFrameMat);
    ventFrame.position.set(-1.1, wy + 0.45, -3.42);
    const ventGlass = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.3, 0.14), blueGlassMat);
    ventGlass.position.set(-1.1, wy + 0.45, -3.44);
    greenBrickBldg.add(ventFrame, ventGlass);
  });
  const wallFloodLight = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.24, 0.18), darkGrilleMat);
  wallFloodLight.position.set(0.3, 6.1, -3.5);
  wallFloodLight.rotation.x = 0.45;
  greenBrickBldg.add(wallFloodLight);

  // Right bay (-4.95): 2F grilled balcony with cloth sun tarp, 3F open grilled balcony, 4F sliding window
  addSteelGrilleBalcony(-4.95, 3.4, 5.1, true);
  addSteelGrilleBalcony(-4.95, 6.6, 5.1, false);
  addBlueGlassWindow(-4.95, 11.15, 3.7, 1.55, -3.66, true);

  // -------------------------------------------------------------------------
  // 1A. LEFT GROUND BAY (+5.15): "জাস্ট মিনি সুপার শপ" + bKash + নগদ valance + snack rack
  // -------------------------------------------------------------------------
  const superShop = new THREE.Group();
  superShop.position.set(5.15, 0, 0);

  // Raised 2-step terracotta-brick storefront porch
  const ssStep1 = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.16, 1.45), brickStepMat);
  ssStep1.position.set(0, 0.08, -3.95);
  const ssStep2 = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.18, 1.05), brickStepMat);
  ssStep2.position.set(0, 0.26, -3.55);
  const ssInteriorVoid = new THREE.Mesh(new THREE.BoxGeometry(5.1, 2.7, 2.2), shopVoidMat);
  ssInteriorVoid.position.set(0, 1.45, -2.0);
  const ssCeilingLight = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.08, 0.8), warmShopLightMat);
  ssCeilingLight.position.set(0, 2.65, -2.1);
  superShop.add(ssStep1, ssStep2, ssInteriorVoid, ssCeilingLight);

  // Stocked indoor grocery display shelves (red counter + bright product rows inside)
  const ssCounter = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 0.95, 0.72),
    new THREE.MeshLambertMaterial({ color: 0xb91c1c })
  );
  ssCounter.position.set(0.4, 0.82, -2.55);
  const ssBackShelf = new THREE.Mesh(
    new THREE.BoxGeometry(4.2, 2.1, 0.35),
    new THREE.MeshLambertMaterial({ color: 0xfef3c7 })
  );
  ssBackShelf.position.set(0, 1.45, -1.25);
  superShop.add(ssCounter, ssBackShelf);

  // Hanging colorful snack strips at both sides of Super Shop opening
  [-1.95, 2.05].forEach((hx) => {
    const snacks = new THREE.Mesh(
      new THREE.PlaneGeometry(0.95, 1.65),
      new THREE.MeshBasicMaterial({ map: createHangingSnacksTexture(), transparent: true, side: THREE.DoubleSide })
    );
    snacks.position.set(hx, 1.32, -3.42);
    snacks.rotation.y = Math.PI;
    superShop.add(snacks);
  });

  // Sloped golden-cream + pink bKash Super Shop awning fascia
  const ssMainBanner = new THREE.Mesh(
    new THREE.BoxGeometry(5.75, 1.48, 0.12),
    new THREE.MeshBasicMaterial({ map: createJustMiniSuperShopBannerTexture() })
  );
  ssMainBanner.position.set(0, 2.68, -4.18);
  ssMainBanner.rotation.y = Math.PI;
  ssMainBanner.rotation.x = -0.14;
  // Supporting side roof bracket behind banner + faded white upper sign peeking above bKash panel
  const ssAwningRoof = new THREE.Mesh(new THREE.BoxGeometry(5.85, 0.08, 1.45), rustedTinMat);
  ssAwningRoof.position.set(0, 3.22, -3.75);
  ssAwningRoof.rotation.x = 0.25;
  const ssWhiteUpperBoard = new THREE.Mesh(
    new THREE.BoxGeometry(2.15, 0.75, 0.06),
    new THREE.MeshLambertMaterial({ color: 0xe2e8f0 })
  );
  ssWhiteUpperBoard.position.set(-1.35, 3.55, -3.68);
  superShop.add(ssMainBanner, ssAwningRoof, ssWhiteUpperBoard);

  // Red & white repeating "নগদ" valance fringe right beneath the main signboard
  const nagadValance = new THREE.Mesh(
    new THREE.PlaneGeometry(5.7, 0.56),
    new THREE.MeshBasicMaterial({ map: createNagadValanceTexture(), side: THREE.DoubleSide })
  );
  nagadValance.position.set(0, 1.84, -4.32);
  nagadValance.rotation.y = Math.PI;
  superShop.add(nagadValance);

  // Yellow outdoor metal snack rack on far-left sidewalk edge (+X edge)
  const rackGrp = new THREE.Group();
  rackGrp.position.set(2.38, 0, -4.65);
  const rackFrameL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.38, 0.42), yellowSteelMat);
  rackFrameL.position.set(-0.26, 0.69, 0);
  const rackFrameR = rackFrameL.clone();
  rackFrameR.position.x = 0.26;
  rackGrp.add(rackFrameL, rackFrameR);
  [0.25, 0.58, 0.92, 1.24].forEach((sy, sIdx) => {
    const tray = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.05, 0.4), yellowSteelMat);
    tray.position.set(0, sy, 0);
    const pack = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.22, 0.3),
      new THREE.MeshLambertMaterial({ color: sIdx % 2 === 0 ? 0xdc2626 : 0x2563eb })
    );
    pack.position.set(0, sy + 0.13, 0);
    rackGrp.add(tray, pack);
  });
  superShop.add(rackGrp);

  // Tall yellow-pole pink bKash sidewalk standee ("১৪.৯০" / "২৫") + black A-frame sign on right edge
  const bkashPole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.05, 8), yellowSteelMat);
  bkashPole.position.set(-2.55, 1.02, -4.72);
  const bkashBase = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.06, 10), darkGrilleMat);
  bkashBase.position.set(-2.55, 0.03, -4.72);
  const bkashTopCard = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.68, 0.06),
    new THREE.MeshBasicMaterial({ map: createShopFacadeBannerTexture('১৪.৯০', 'ক্যাশ আউট', '#e11d48', '#fef08a', '#f43f5e') })
  );
  bkashTopCard.position.set(-2.55, 1.68, -4.72);
  const bkashLowCard = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.62, 0.06),
    new THREE.MeshBasicMaterial({ map: createShopFacadeBannerTexture('২৫', 'সেন্ড মানি', '#db2777', '#fef08a', '#be185d') })
  );
  bkashLowCard.position.set(-2.55, 0.95, -4.72);
  const aFrameSign = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.68, 0.08), pinkBkashMat);
  aFrameSign.position.set(-2.95, 0.34, -4.92);
  aFrameSign.rotation.x = 0.2;
  superShop.add(bkashPole, bkashBase, bkashTopCard, bkashLowCard, aFrameSign);
  greenBrickBldg.add(superShop);

  // -------------------------------------------------------------------------
  // 1B. CENTER GROUND BAY (+0.15): DBBL (কোড ABT) + ইসলামী ব্যাংক ATM + 3-STEP CORRIDOR + BENCH
  // -------------------------------------------------------------------------
  const atmZone = new THREE.Group();
  atmZone.position.set(0.15, 0, 0);

  // 3 wide stepped entry stairs leading up into recessed lit ATM vestibule
  [0, 1, 2].forEach((st) => {
    const step = new THREE.Mesh(new THREE.BoxGeometry(3.55, 0.16, 1.45 - st * 0.34), brickStepMat);
    step.position.set(0.1, 0.08 + st * 0.16, -4.25 + st * 0.25);
    atmZone.add(step);
  });
  const atmHallVoid = new THREE.Mesh(new THREE.BoxGeometry(3.65, 2.75, 2.2), shopVoidMat);
  atmHallVoid.position.set(0.1, 1.48, -2.05);
  const atmBoothScreen = new THREE.Mesh(
    new THREE.BoxGeometry(0.75, 1.45, 0.45),
    new THREE.MeshLambertMaterial({ color: 0x166534 })
  );
  atmBoothScreen.position.set(-0.25, 1.25, -2.25);
  const atmGlow = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.32), warmShopLightMat);
  atmGlow.position.set(-0.25, 1.45, -2.49);
  atmGlow.rotation.y = Math.PI;
  atmZone.add(atmHallVoid, atmBoothScreen, atmGlow);

  // Dutch-Bangla Bank PLC (সুলতান কুরিয়ার সার্ভিস কোড ABT) banner on left pillar over ATM steps
  const dbblSign = new THREE.Mesh(
    new THREE.BoxGeometry(1.95, 0.92, 0.08),
    new THREE.MeshBasicMaterial({ map: createDbblAgentBannerTexture() })
  );
  dbblSign.position.set(1.45, 2.52, -3.88);
  dbblSign.rotation.y = Math.PI;
  atmZone.add(dbblSign);

  // Brick sitting bench right next to ATM stairs (where students wait under canopy)
  const sitBench = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.56, 0.68), brickMat);
  sitBench.position.set(-1.75, 0.28, -4.18);
  const sitBenchTop = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.08, 0.72), concreteMat);
  sitBenchTop.position.set(-1.75, 0.58, -4.18);
  atmZone.add(sitBench, sitBenchTop);

  // Flat wide "ইসলামী ব্যাংক বাংলাদেশ পিএলসি ATM" signboard mounted on 2F brick wall above Food Village canopy
  const islamiWideSign = new THREE.Mesh(
    new THREE.BoxGeometry(3.85, 1.18, 0.14),
    new THREE.MeshBasicMaterial({ map: createIslamiBankAtmSignTexture(false) })
  );
  islamiWideSign.position.set(-2.55, 4.02, -3.45);
  islamiWideSign.rotation.y = Math.PI;

  // Projecting vertical double-sided "ইসলামী ব্যাংক ATM" blade lightbox perpendicular to the building facade
  const bladeFrame = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 1.85, 1.18),
    new THREE.MeshLambertMaterial({ color: 0xd1d5db })
  );
  bladeFrame.position.set(-0.25, 4.45, -4.08);
  const bladeFaceTex = createIslamiBankAtmSignTexture(true);
  const bladeFaceL = new THREE.Mesh(
    new THREE.PlaneGeometry(1.12, 1.78),
    new THREE.MeshBasicMaterial({ map: bladeFaceTex })
  );
  bladeFaceL.position.set(-0.15, 4.45, -4.08);
  bladeFaceL.rotation.y = Math.PI / 2;
  const bladeFaceR = new THREE.Mesh(
    new THREE.PlaneGeometry(1.12, 1.78),
    new THREE.MeshBasicMaterial({ map: bladeFaceTex })
  );
  bladeFaceR.position.set(-0.35, 4.45, -4.08);
  bladeFaceR.rotation.y = -Math.PI / 2;
  atmZone.add(islamiWideSign, bladeFrame, bladeFaceL, bladeFaceR);
  greenBrickBldg.add(atmZone);

  // -------------------------------------------------------------------------
  // 1C. RIGHT GROUND BAY (-4.95): "ফুড ভিলেজ" (UNDERGROUND BASEMENT HOTEL + আল্লাহর দান রেস্টুরেন্ট)
  // -------------------------------------------------------------------------
  const foodVillage = new THREE.Group();
  foodVillage.position.set(-4.95, 0, 0);

  const mintTinMat = new THREE.MeshLambertMaterial({
    map: createCorrugatedTinTexture('#86c5a3', '#4d8a6b', 6, 2),
  });
  const stairTreadMat = new THREE.MeshLambertMaterial({ color: 0x6b7280 });
  const stairPlasterMat = new THREE.MeshLambertMaterial({ color: 0xcbd5e1 });

  // Waist-high brick & green/cream plaster stairwell parapet walls framing the basement descent
  const fvParapetL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.88, 2.3), brickMat);
  fvParapetL.position.set(2.38, 0.44, -4.15);
  const fvParapetCapL = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.1, 2.38), stairPlasterMat);
  fvParapetCapL.position.set(2.38, 0.9, -4.15);
  const fvParapetR = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.88, 2.3), brickMat);
  fvParapetR.position.set(-2.38, 0.44, -4.15);
  const fvParapetCapR = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.1, 2.38), stairPlasterMat);
  fvParapetCapR.position.set(-2.38, 0.9, -4.15);
  const fvRailFront = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.84, 0.24), brickMat);
  fvRailFront.position.set(-1.68, 0.42, -5.05);
  const fvRailCap = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.1, 0.3), stairPlasterMat);
  fvRailCap.position.set(-1.68, 0.86, -5.05);
  foodVillage.add(fvParapetL, fvParapetCapL, fvParapetR, fvParapetCapR, fvRailFront, fvRailCap);

  // Dark underground basement stairwell cavity + 6 descending concrete stair steps leading below
  const fvDarkWell = new THREE.Mesh(new THREE.BoxGeometry(4.45, 2.55, 2.45), shopVoidMat);
  fvDarkWell.position.set(0, 1.28, -2.05);
  const fvUndergroundDoor = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 1.35, 0.14),
    new THREE.MeshLambertMaterial({ color: 0x3b180e })
  );
  fvUndergroundDoor.position.set(-0.2, 0.68, -2.95);
  const fvBasementGlow = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.16, 0.18), warmShopLightMat);
  fvBasementGlow.position.set(-0.2, 1.38, -2.92);
  foodVillage.add(fvDarkWell, fvUndergroundDoor, fvBasementGlow);

  // Descending stair treads stepping downward from sidewalk entry (z = -4.85) down into underground lobby (z = -3.15)
  for (let st = 0; st < 6; st++) {
    const tHeight = Math.max(0.06, 0.46 - st * 0.075);
    const tread = new THREE.Mesh(new THREE.BoxGeometry(2.75, tHeight, 0.34), stairTreadMat);
    tread.position.set(0.45, tHeight * 0.5, -4.75 + st * 0.31);
    foodVillage.add(tread);
  }

  // Hanging "আল্লাহর দান হোটেল এন্ড রেস্টুরেন্ট" flex banner right above the underground stair opening
  const allaharDanBanner = new THREE.Mesh(
    new THREE.PlaneGeometry(3.45, 0.92),
    new THREE.MeshBasicMaterial({ map: createAllaharDanHotelBannerTexture(), side: THREE.DoubleSide })
  );
  allaharDanBanner.position.set(-0.05, 1.72, -3.85);
  allaharDanBanner.rotation.y = Math.PI;
  foodVillage.add(allaharDanBanner);

  // 4 signature blue & yellow cylindrical steel posts supporting the wide Food Village tin canopy
  [2.32, 0.85, -0.85, -2.32].forEach((px, idx) => {
    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.065, 0.065, 2.35, 8),
      idx % 2 === 0 ? bluePipeMat : yellowSteelMat
    );
    post.position.set(px, 1.18, -5.22);
    foodVillage.add(post);
  });

  // Curved / double-pitched mint-green corrugated tin canopy + overhead arched sky-blue "ফুড ভিলেজ" gable
  const fvCanopyL = new THREE.Mesh(new THREE.BoxGeometry(3.15, 0.09, 2.95), mintTinMat);
  fvCanopyL.position.set(1.42, 2.66, -4.25);
  fvCanopyL.rotation.z = -0.22;
  fvCanopyL.rotation.x = 0.24;
  const fvCanopyR = new THREE.Mesh(new THREE.BoxGeometry(3.15, 0.09, 2.95), mintTinMat);
  fvCanopyR.position.set(-1.42, 2.66, -4.25);
  fvCanopyR.rotation.z = 0.22;
  fvCanopyR.rotation.x = 0.24;
  const fvRidgeBeam = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.95, 0.09), woodMat);
  fvRidgeBeam.position.set(0, 2.75, -5.25);
  const fvGableSign = new THREE.Mesh(
    new THREE.PlaneGeometry(4.95, 1.48),
    new THREE.MeshBasicMaterial({
      map: createFoodVillageGableTexture(),
      transparent: true,
      alphaTest: 0.18,
      side: THREE.DoubleSide,
    })
  );
  fvGableSign.position.set(0, 2.92, -5.32);
  fvGableSign.rotation.y = Math.PI;
  foodVillage.add(fvCanopyL, fvCanopyR, fvRidgeBeam, fvGableSign);
  greenBrickBldg.add(foodVillage);
  opp.add(greenBrickBldg);

  // -------------------------------------------------------------------------
  // 1D. 3-STORY WHITE SHUTTERED COMMERCIAL BUILDING (SOUTH OF SUPER SHOP, 01:25-01:30)
  // -------------------------------------------------------------------------
  const southWhiteBldg = new THREE.Group();
  southWhiteBldg.position.set(43.8, 0.24, shopBaseZ + 0.2);
  const southWallMat = new THREE.MeshLambertMaterial({ color: 0xe5e7eb });
  const swBody = new THREE.Mesh(new THREE.BoxGeometry(10.8, 9.6, 6.2), southWallMat);
  swBody.position.set(0, 4.8, 0);
  southWhiteBldg.add(swBody);
  [3.2, 6.4, 9.5].forEach((by) => {
    const band = new THREE.Mesh(new THREE.BoxGeometry(11.0, 0.24, 6.4), concreteMat);
    band.position.set(0, by, -0.05);
    southWhiteBldg.add(band);
  });
  [4.7, 7.8].forEach((wy) => {
    [-3.1, 0, 3.1].forEach((wx) => {
      const win = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.4, 0.16), darkGrilleMat);
      win.position.set(wx, wy, -3.12);
      southWhiteBldg.add(win);
    });
  });
  [-3.2, 0.2, 3.4].forEach((sx) => {
    const sh = new THREE.Mesh(new THREE.BoxGeometry(2.7, 2.4, 0.18), concreteMat);
    sh.position.set(sx, 1.2, -3.14);
    southWhiteBldg.add(sh);
  });
  opp.add(southWhiteBldg);

  // -------------------------------------------------------------------------
  // 2. 4-STORY FLORAL-TILE BUILDING + SLOPED TIN STORE + BASEMENT STAIR (022221, 022247, 022316)
  // -------------------------------------------------------------------------
  const floralBldg = new THREE.Group();
  floralBldg.position.set(15.6, 0.24, shopBaseZ);
  const floralTileMat = new THREE.MeshLambertMaterial({ map: createFloralWallTileTexture(2.6, 5) });
  const maroonTrimMat = new THREE.MeshLambertMaterial({ color: 0x7c3b36 });
  const fbBody = new THREE.Mesh(new THREE.BoxGeometry(8.8, 12.1, 6.2), floralTileMat);
  fbBody.position.set(0, 6.05, 0);
  floralBldg.add(fbBody);

  // Lower white concrete frieze right above tin roof + vertical PVC drain pipes on +X seam
  const fbFrieze = new THREE.Mesh(new THREE.BoxGeometry(8.9, 0.72, 6.32), whiteFrameMat);
  fbFrieze.position.set(0, 2.95, -0.05);
  const pvcPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 11.4, 6), whiteFrameMat);
  pvcPipe.position.set(4.25, 5.7, -3.16);
  floralBldg.add(fbFrieze, pvcPipe);

  // 3 thin maroon horizontal cornice strips + centered steel-barred dark-blue windows on 2F/3F/4F
  [3.42, 6.45, 9.48, 12.05].forEach((by) => {
    const line = new THREE.Mesh(new THREE.BoxGeometry(9.0, 0.2, 6.35), maroonTrimMat);
    line.position.set(0, by, -0.05);
    floralBldg.add(line);
  });
  [4.9, 7.95, 10.8].forEach((wy, fIdx) => {
    const winW = fIdx === 2 ? 2.2 : 2.65;
    const winH = fIdx === 2 ? 1.2 : 1.55;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(winW + 0.16, winH + 0.16, 0.14), maroonTrimMat);
    frame.position.set(-0.35, wy, -3.12);
    const glass = new THREE.Mesh(new THREE.BoxGeometry(winW, winH, 0.16), blueGlassMat);
    glass.position.set(-0.35, wy, -3.14);
    floralBldg.add(frame, glass);
    for (let gy = -winH * 0.38; gy <= winH * 0.4; gy += 0.24) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(winW, 0.025, 0.03), darkGrilleMat);
      bar.position.set(-0.35, wy + gy, -3.22);
      floralBldg.add(bar);
    }
    if (fIdx === 0) {
      const vent = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.45, 0.12), shopVoidMat);
      vent.position.set(3.25, 5.15, -3.12);
      floralBldg.add(vent);
    }
  });

  // Ground floor: sloped weathered corrugated tin awning + bKash/Nagad/Rocket valance + Skitto + snack strips
  const fbVoid = new THREE.Mesh(new THREE.BoxGeometry(8.3, 2.55, 1.8), shopVoidMat);
  fbVoid.position.set(0, 1.28, -2.3);
  const fbAwning = new THREE.Mesh(new THREE.BoxGeometry(9.1, 0.09, 2.75), rustedTinMat);
  fbAwning.position.set(0, 2.68, -4.3);
  fbAwning.rotation.x = 0.22;
  const fbValance = new THREE.Mesh(
    new THREE.PlaneGeometry(8.95, 0.72),
    new THREE.MeshBasicMaterial({ map: createFloralBldgValanceTexture(), side: THREE.DoubleSide })
  );
  fbValance.position.set(0, 2.15, -5.56);
  fbValance.rotation.y = Math.PI;
  const skittoSign = new THREE.Mesh(
    new THREE.PlaneGeometry(2.65, 0.72),
    new THREE.MeshBasicMaterial({ map: createSkittoBannerTexture(), side: THREE.DoubleSide })
  );
  skittoSign.position.set(-1.65, 1.68, -4.85);
  skittoSign.rotation.y = Math.PI;
  floralBldg.add(fbVoid, fbAwning, fbValance, skittoSign);

  // Slender dark iron awning support posts + hanging vertical snack strips + left bKash ২৫ standee
  [3.9, -0.15, -3.45].forEach((px) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 2.45, 6), darkGrilleMat);
    post.position.set(px, 1.22, -5.15);
    floralBldg.add(post);
  });
  [2.55, -1.05, -2.6].forEach((sx) => {
    const snacks = new THREE.Mesh(
      new THREE.PlaneGeometry(0.95, 1.68),
      new THREE.MeshBasicMaterial({ map: createHangingSnacksTexture(), transparent: true, side: THREE.DoubleSide })
    );
    snacks.position.set(sx, 1.32, -4.88);
    snacks.rotation.y = Math.PI;
    floralBldg.add(snacks);
  });
  const fbBkashStand = new THREE.Mesh(
    new THREE.BoxGeometry(0.62, 1.35, 0.08),
    new THREE.MeshBasicMaterial({ map: createShopFacadeBannerTexture('২৫', 'বিকাশ সার্ভিস', '#db2777', '#fef08a', '#be185d') })
  );
  fbBkashStand.position.set(3.55, 0.68, -4.85);
  floralBldg.add(fbBkashStand);

  // Far-right (-X) concrete & brick basement stairwell pit with low curb wall & iron railing (022221, 022316)
  const fbStairWallR = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.92, 2.45), brickMat);
  fbStairWallR.position.set(-4.55, 0.46, -4.35);
  const fbStairCap = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.1, 2.52), concreteMat);
  fbStairCap.position.set(-4.55, 0.94, -4.35);
  const fbStairCurb = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.44, 0.24), concreteMat);
  fbStairCurb.position.set(-3.7, 0.22, -5.42);
  const fbStairPit = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.06, 2.15), shopVoidMat);
  fbStairPit.position.set(-3.7, 0.03, -4.35);
  const fbIronRail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.78, 1.45), darkGrilleMat);
  fbIronRail.position.set(-3.1, 0.65, -4.45);
  floralBldg.add(fbStairWallR, fbStairCap, fbStairCurb, fbStairPit, fbIronRail);
  opp.add(floralBldg);

  // -------------------------------------------------------------------------
  // 3. 4-STORY CURVED-BALCONY CREAM & DUSTY-PEACH BUILDING + খন্দকার আরাফাত ফটোস্ট্যাট (022341-022439)
  // -------------------------------------------------------------------------
  const curvedBldg = new THREE.Group();
  curvedBldg.position.set(2.5, 0.24, shopBaseZ);
  const creamMat = new THREE.MeshLambertMaterial({ color: 0xebe4d4 });
  const peachBandMat = new THREE.MeshLambertMaterial({ color: 0xc98d78 });
  const mintPillarMat = new THREE.MeshLambertMaterial({ color: 0xb4d6bc });
  const mintGraffitiMat = new THREE.MeshLambertMaterial({ map: createMintGraffitiPillarTexture() });
  const rawPlasterMat = new THREE.MeshLambertMaterial({ color: 0x9ca3af });
  const bronzeGrilleMat = new THREE.MeshLambertMaterial({ color: 0x6b3a2e });
  const redCorniceMat = new THREE.MeshLambertMaterial({ color: 0xb91c1c });
  const terrazzoApronMat = new THREE.MeshLambertMaterial({ map: createTerrazzoMosaicApronTexture(3, 1) });

  // Broken-marble white terrazzo + terracotta tile apron across the whole frontage
  const curvedApron = new THREE.Mesh(new THREE.BoxGeometry(14.4, 0.1, 4.2), terrazzoApronMat);
  curvedApron.position.set(0, 0.05, -4.8);
  curvedBldg.add(curvedApron);

  // Ground floor recessed back wall + 2F/3F/4F striped cream & peach body
  const cbGroundBack = new THREE.Mesh(new THREE.BoxGeometry(13.6, 3.2, 4.2), creamMat);
  cbGroundBack.position.set(0, 1.6, 1.1);
  curvedBldg.add(cbGroundBack);
  for (let fl = 1; fl <= 3; fl++) {
    const baseY = fl * 3.15;
    const peachLower = new THREE.Mesh(new THREE.BoxGeometry(13.6, 1.4, 6.4), peachBandMat);
    peachLower.position.set(0, baseY + 0.72, 0);
    const creamUpper = new THREE.Mesh(new THREE.BoxGeometry(13.6, 1.75, 6.4), creamMat);
    creamUpper.position.set(0, baseY + 2.3, 0);
    curvedBldg.add(peachLower, creamUpper);
  }

  // Helper for green & red double-stripe floor slab cornice
  const addGreenRedCornice = (cx: number, cy: number, w: number, zPos: number, isCyl = false, cylR = 1.7) => {
    if (isCyl) {
      const gCyl = new THREE.Mesh(
        new THREE.CylinderGeometry(cylR + 0.08, cylR + 0.08, 0.14, 14, 1, false, Math.PI * 0.5, Math.PI),
        greenTrimMat
      );
      gCyl.rotation.y = Math.PI;
      gCyl.position.set(cx, cy, zPos);
      const rCyl = new THREE.Mesh(
        new THREE.CylinderGeometry(cylR + 0.1, cylR + 0.1, 0.07, 14, 1, true, Math.PI * 0.5, Math.PI),
        redCorniceMat
      );
      rCyl.rotation.y = Math.PI;
      rCyl.position.set(cx, cy - 0.1, zPos);
      curvedBldg.add(gCyl, rCyl);
    } else {
      const gSlab = new THREE.Mesh(new THREE.BoxGeometry(w, 0.14, 0.42), greenTrimMat);
      gSlab.position.set(cx, cy, zPos);
      const rLip = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, 0.07, 0.44), redCorniceMat);
      rLip.position.set(cx, cy - 0.1, zPos);
      curvedBldg.add(gSlab, rLip);
    }
  };

  // Left square balcony bay (+4.6) & Right square corner balcony bay (-4.8)
  [
    { bx: 4.65, w: 3.65 },
    { bx: -4.85, w: 3.35 },
  ].forEach(({ bx, w }) => {
    for (let fl = 1; fl <= 3; fl++) {
      const fy = fl * 3.15;
      const halfW = new THREE.Mesh(new THREE.BoxGeometry(w, 0.92, 0.24), creamMat);
      halfW.position.set(bx, fy + 0.48, -3.45);
      const backing = new THREE.Mesh(new THREE.BoxGeometry(w - 0.18, 1.85, 0.14), shopVoidMat);
      backing.position.set(bx, fy + 1.86, -3.28);
      const gMat = fl === 1 ? bronzeGrilleMat : steelGrilleMat;
      curvedBldg.add(halfW, backing);
      for (let gx = -w * 0.44; gx <= w * 0.44 + 0.01; gx += 0.34) {
        const vb = new THREE.Mesh(new THREE.BoxGeometry(0.03, 1.75, 0.03), gMat);
        vb.position.set(bx + gx, fy + 1.82, -3.48);
        curvedBldg.add(vb);
      }
      [-0.45, 0, 0.45].forEach((hy) => {
        const hb = new THREE.Mesh(new THREE.BoxGeometry(w - 0.08, 0.03, 0.03), gMat);
        hb.position.set(bx, fy + 1.82 + hy, -3.48);
        curvedBldg.add(hb);
      });
      addGreenRedCornice(bx, fy + 3.06, w + 0.35, -3.42, false);
    }
    addGreenRedCornice(bx, 3.16, w + 0.35, -3.42, false);
  });

  // Center-Left protruding semi-circular grilled bay (+1.1) & Center-Right solid banded curved bay (-1.95)
  for (let fl = 1; fl <= 3; fl++) {
    const fy = fl * 3.15;
    // Semi-circular open-grille bay (+1.1)
    const cSlab = new THREE.Mesh(
      new THREE.CylinderGeometry(1.55, 1.55, 0.28, 14, 1, false, Math.PI * 0.5, Math.PI),
      creamMat
    );
    cSlab.rotation.y = Math.PI;
    cSlab.position.set(1.1, fy + 0.14, -3.15);
    const cParapet = new THREE.Mesh(
      new THREE.CylinderGeometry(1.56, 1.56, 0.85, 14, 1, true, Math.PI * 0.5, Math.PI),
      creamMat
    );
    cParapet.rotation.y = Math.PI;
    cParapet.position.set(1.1, fy + 0.65, -3.15);
    const cGrille = new THREE.Mesh(
      new THREE.CylinderGeometry(1.48, 1.48, 1.75, 14, 1, true, Math.PI * 0.5, Math.PI),
      fl === 1 ? bronzeGrilleMat : steelGrilleMat
    );
    cGrille.rotation.y = Math.PI;
    cGrille.position.set(1.1, fy + 1.95, -3.15);
    curvedBldg.add(cSlab, cParapet, cGrille);
    addGreenRedCornice(1.1, fy + 3.06, 0, -3.15, true, 1.58);

    // Solid banded curved bay (-1.95)
    const pDrum = new THREE.Mesh(
      new THREE.CylinderGeometry(1.75, 1.75, 1.38, 14, 1, false, Math.PI * 0.5, Math.PI),
      peachBandMat
    );
    pDrum.rotation.y = Math.PI;
    pDrum.position.set(-1.95, fy + 0.72, -3.15);
    const cDrum = new THREE.Mesh(
      new THREE.CylinderGeometry(1.75, 1.75, 1.72, 14, 1, false, Math.PI * 0.5, Math.PI),
      creamMat
    );
    cDrum.rotation.y = Math.PI;
    cDrum.position.set(-1.95, fy + 2.28, -3.15);
    curvedBldg.add(pDrum, cDrum);
    addGreenRedCornice(-1.95, fy + 3.06, 0, -3.15, true, 1.78);
  }
  addGreenRedCornice(1.1, 3.16, 0, -3.15, true, 1.58);
  addGreenRedCornice(-1.95, 3.16, 0, -3.15, true, 1.78);

  // Grey raw-cement plastered patch above right shop (022347, 022356) & white roof mast
  const rawCementPatch = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.85, 0.16), rawPlasterMat);
  rawCementPatch.position.set(-3.9, 3.55, -3.35);
  const cbMast = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 2.8, 6), whiteFrameMat);
  cbMast.position.set(0.2, 13.8, -2.5);
  curvedBldg.add(rawCementPatch, cbMast);

  // Ground floor: open recessed hall, mint-green pillars (with "বুক বাইন্ডিং" graffiti), Photostat banners & glass counter
  const cbShopVoid = new THREE.Mesh(new THREE.BoxGeometry(13.2, 2.95, 2.3), shopVoidMat);
  cbShopVoid.position.set(0, 1.48, -2.05);
  const cbHallLight = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.08, 0.7), warmShopLightMat);
  cbHallLight.position.set(-0.6, 2.75, -2.1);
  curvedBldg.add(cbShopVoid, cbHallLight);

  [
    { px: 6.1, mat: mintPillarMat },
    { px: 1.05, mat: mintPillarMat },
    { px: -3.05, mat: mintGraffitiMat },
    { px: -6.35, mat: mintPillarMat },
  ].forEach(({ px, mat }) => {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.56, 3.15, 0.68), mat);
    col.position.set(px, 1.58, -3.38);
    curvedBldg.add(col);
  });

  // Left shop (+3.55): খন্দকার আরাফাত ফটোস্ট্যাট এন্ড স্টেশনারী + glass & teal display counter
  const arafatMainSign = new THREE.Mesh(
    new THREE.BoxGeometry(4.65, 1.25, 0.12),
    new THREE.MeshBasicMaterial({ map: createArafatPhotostatBannerTexture('main') })
  );
  arafatMainSign.position.set(3.55, 2.68, -3.55);
  arafatMainSign.rotation.y = Math.PI;
  const arafatLeftSideSign = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 0.95, 0.08),
    new THREE.MeshBasicMaterial({ map: createArafatPhotostatBannerTexture('side') })
  );
  arafatLeftSideSign.position.set(5.95, 3.65, -3.52);
  arafatLeftSideSign.rotation.y = Math.PI;
  const statCounterBase = new THREE.Mesh(
    new THREE.BoxGeometry(2.9, 0.96, 0.65),
    new THREE.MeshLambertMaterial({ color: 0x0f766e })
  );
  statCounterBase.position.set(3.6, 0.52, -3.45);
  const statCounterGlass = new THREE.Mesh(
    new THREE.BoxGeometry(2.8, 0.42, 0.68),
    new THREE.MeshLambertMaterial({ color: 0xbae6fd })
  );
  statCounterGlass.position.set(3.6, 0.78, -3.45);
  curvedBldg.add(arafatMainSign, arafatLeftSideSign, statCounterBase, statCounterGlass);

  // Right shop (-4.75): Side-by-side খন্দকার আরাফাত ফটোস্ট্যাট banners + upper 2F corner board
  const arafatRight1 = new THREE.Mesh(
    new THREE.BoxGeometry(2.15, 0.92, 0.1),
    new THREE.MeshBasicMaterial({ map: createArafatPhotostatBannerTexture('side') })
  );
  arafatRight1.position.set(-3.9, 2.68, -3.55);
  arafatRight1.rotation.y = Math.PI;
  const arafatRight2 = new THREE.Mesh(
    new THREE.BoxGeometry(2.25, 0.95, 0.1),
    new THREE.MeshBasicMaterial({ map: createArafatPhotostatBannerTexture('main') })
  );
  arafatRight2.position.set(-5.95, 2.68, -3.55);
  arafatRight2.rotation.y = Math.PI;
  const arafatUpperBoard = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 1.05, 0.08),
    new THREE.MeshBasicMaterial({ map: createArafatPhotostatBannerTexture('side') })
  );
  arafatUpperBoard.position.set(-5.85, 3.85, -3.52);
  arafatUpperBoard.rotation.y = Math.PI;
  curvedBldg.add(arafatRight1, arafatRight2, arafatUpperBoard);
  opp.add(curvedBldg);

  // -------------------------------------------------------------------------
  // 4. OPEN CONCRETE DRAIN ALLEY + WIRE-TANGLED POLE + A-FRAME + GRASS PATCH (022439)
  // -------------------------------------------------------------------------
  const drainX = -5.6;
  const drainWallL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.48, 5.4), concreteMat);
  drainWallL.position.set(drainX - 0.65, 0.24, roadEdgeZ + 2.4);
  const drainWallR = drainWallL.clone();
  drainWallR.position.x = drainX + 0.65;
  const drainWater = new THREE.Mesh(
    new THREE.PlaneGeometry(1.1, 5.2),
    new THREE.MeshLambertMaterial({ color: 0x3f4a3c })
  );
  drainWater.rotation.x = -Math.PI / 2;
  drainWater.position.set(drainX, 0.08, roadEdgeZ + 2.4);
  const drainGrassMat = new THREE.MeshLambertMaterial({
    map: createRoadsideGrassVergeTexture(1.4, 1),
    transparent: true,
    alphaTest: 0.14,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const grassPatch = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 2.2), drainGrassMat);
  grassPatch.rotation.x = -Math.PI / 2;
  grassPatch.rotation.z = Math.PI;
  grassPatch.position.set(drainX + 0.9, 0.255, roadEdgeZ + 1.4);
  const drainTuft1 = buildGrassTuftCluster(1.1, 1);
  drainTuft1.position.set(drainX + 1.35, 0.24, roadEdgeZ + 1.2);
  const drainTuft2 = buildGrassTuftCluster(0.95, 2);
  drainTuft2.position.set(drainX - 1.05, 0.24, roadEdgeZ + 1.15);

  // Wire-tangled concrete pole + electric meter box + slanted A-frame sidewalk sign right beside drain (022439)
  const alleyPole = new THREE.Group();
  alleyPole.position.set(drainX + 0.78, 0.24, roadEdgeZ + 1.55);
  const apShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.17, 7.6, 8), concreteMat);
  apShaft.position.y = 3.8;
  const apMeter = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.46, 0.26), whiteFrameMat);
  apMeter.position.set(0, 2.25, -0.18);
  const apCoil1 = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.035, 5, 12), darkWireMat);
  apCoil1.position.set(0, 4.9, -0.15);
  const apCoil2 = apCoil1.clone();
  apCoil2.position.set(0.08, 5.4, -0.14);
  const apAFrame = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.75, 0.08),
    new THREE.MeshBasicMaterial({ map: createArafatPhotostatBannerTexture('side') })
  );
  apAFrame.position.set(-0.35, 0.42, -0.45);
  apAFrame.rotation.x = -0.25;
  apAFrame.rotation.y = Math.PI;
  alleyPole.add(apShaft, apMeter, apCoil1, apCoil2, apAFrame);
  opp.add(drainWallL, drainWallR, drainWater, grassPatch, drainTuft1, drainTuft2, alleyPole);

  // -------------------------------------------------------------------------
  // 5. 3-STORY SPLIT PEACH & GREY BUILDING: জান্নাতী · HOME OF HOPE · রুহুল স্টোর (022420-022431)
  // -------------------------------------------------------------------------
  const splitBldg = new THREE.Group();
  splitBldg.position.set(-15.6, 0.24, shopBaseZ);
  const peachMat = new THREE.MeshLambertMaterial({ color: 0xdd8f5c });
  const greyRibWallMat = new THREE.MeshLambertMaterial({ map: createDarkLouverWallTexture(2, 3) });
  const tealShutterMat = new THREE.MeshLambertMaterial({ color: 0x0f766e });
  const woodShowcaseMat = new THREE.MeshLambertMaterial({ color: 0xb45309 });
  const orangeCurbMat = new THREE.MeshLambertMaterial({ color: 0xea580c });
  const milkVitaRedMat = new THREE.MeshLambertMaterial({ color: 0xdc2626 });

  // Terracotta-red concrete tile apron + far-right (-X) orange painted curb ledge
  const splitApron = new THREE.Mesh(new THREE.BoxGeometry(17.8, 0.12, 4.1), redBrickApronMat);
  splitApron.position.set(0, 0.06, -4.75);
  const rightOrangeCurb = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.34, 0.65), orangeCurbMat);
  rightOrangeCurb.position.set(-7.2, 0.17, -6.25);
  splitBldg.add(splitApron, rightOrangeCurb);

  // 3 Structural bays: Left (+5.6) Peach, Center (0.0) Proud Grey Horizontal-Grooved, Right (-5.6) Peach
  const bayL = new THREE.Mesh(new THREE.BoxGeometry(6.0, 9.9, 6.2), peachMat);
  bayL.position.set(5.6, 4.95, 0);
  const bayLWhiteTrim = new THREE.Mesh(new THREE.BoxGeometry(0.42, 9.9, 6.32), whiteFrameMat);
  bayLWhiteTrim.position.set(8.42, 4.95, -0.05);
  const bayC = new THREE.Mesh(new THREE.BoxGeometry(5.2, 10.3, 6.55), greyRibWallMat);
  bayC.position.set(0, 5.15, -0.18);
  const bayR = new THREE.Mesh(new THREE.BoxGeometry(6.0, 9.9, 6.2), peachMat);
  bayR.position.set(-5.6, 4.95, 0);
  splitBldg.add(bayL, bayLWhiteTrim, bayC, bayR);

  // Roof parapet slab + 3 concrete rebar column stubs + white roof pipe (022420)
  const splitRoofBand = new THREE.Mesh(new THREE.BoxGeometry(17.4, 0.28, 6.6), whiteFrameMat);
  splitRoofBand.position.set(0, 10.1, -0.1);
  splitBldg.add(splitRoofBand);
  [3.1, -1.8, -6.8].forEach((cx) => {
    const stub = new THREE.Mesh(new THREE.BoxGeometry(0.48, 1.55, 0.48), concreteMat);
    stub.position.set(cx, 10.95, -2.7);
    splitBldg.add(stub);
  });
  const roofWhitePipe = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.75, 6), whiteFrameMat);
  roofWhitePipe.position.set(-3.2, 11.05, -2.7);
  splitBldg.add(roofWhitePipe);

  // Helper for silver decorative security ring-grille over upper balcony bays
  const addRingGrilleBay = (bx: number, wy: number, w: number, h: number, hasTealCurtain: boolean) => {
    const back = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.16), hasTealCurtain ? tealShutterMat : shopVoidMat);
    back.position.set(bx, wy, -3.12);
    splitBldg.add(back);
    for (let hy = -h * 0.42; hy <= h * 0.44; hy += 0.24) {
      const hBar = new THREE.Mesh(new THREE.BoxGeometry(w, 0.025, 0.03), steelGrilleMat);
      hBar.position.set(bx, wy + hy, -3.26);
      splitBldg.add(hBar);
    }
    for (let gx = -w * 0.45; gx <= w * 0.46; gx += 0.48) {
      const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.028, h, 0.03), steelGrilleMat);
      vBar.position.set(bx + gx, wy, -3.26);
      splitBldg.add(vBar);
    }
  };

  // Left bay 2F & 3F ring grilles + signature protruding solid peach box inside 3F grille (022420)
  addRingGrilleBay(5.6, 4.75, 4.8, 2.05, true);
  addRingGrilleBay(5.6, 7.95, 4.8, 2.05, false);
  const protrudingPeachBox = new THREE.Mesh(new THREE.BoxGeometry(2.35, 1.32, 0.72), peachMat);
  protrudingPeachBox.position.set(5.45, 7.38, -3.45);
  splitBldg.add(protrudingPeachBox);

  // Right bay 2F & 3F grilles + "ব্লুম কৃষি নিয়োগ কোচিং" banner behind 3F grille (022424)
  addRingGrilleBay(-5.6, 4.75, 4.4, 1.85, false);
  addRingGrilleBay(-5.6, 7.95, 4.4, 1.85, false);
  const bloomBanner = new THREE.Mesh(
    new THREE.PlaneGeometry(3.85, 1.45),
    new THREE.MeshBasicMaterial({ map: createBloomCoachingBannerTexture() })
  );
  bloomBanner.position.set(-5.6, 7.95, -3.18);
  bloomBanner.rotation.y = Math.PI;
  splitBldg.add(bloomBanner);

  // Center bay 2F-3F: prominent black & white "thelvisa.com" signboard
  const thelvisaSign = new THREE.Mesh(
    new THREE.BoxGeometry(4.85, 1.38, 0.14),
    new THREE.MeshBasicMaterial({ map: createThelvisaSignTexture() })
  );
  thelvisaSign.position.set(0, 7.65, -3.52);
  thelvisaSign.rotation.y = Math.PI;
  splitBldg.add(thelvisaSign);

  // Ground floor open shopfronts + separating white/blue-yellow structural piers
  const shopVoidSplit = new THREE.Mesh(new THREE.BoxGeometry(16.6, 2.55, 2.2), shopVoidMat);
  shopVoidSplit.position.set(0, 1.28, -2.15);
  splitBldg.add(shopVoidSplit);

  // White structural pillars + bold yellow/blue diagonal painted column between Home of Hope & Ruhul Store (022424)
  [8.45, 2.68, -8.45].forEach((px) => {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.48, 3.2, 0.65), whiteFrameMat);
    col.position.set(px, 1.6, -3.35);
    splitBldg.add(col);
  });
  const blueYellowColLower = new THREE.Mesh(new THREE.BoxGeometry(0.54, 1.45, 0.68), yellowSteelMat);
  blueYellowColLower.position.set(-2.65, 0.72, -3.45);
  const blueYellowColUpper = new THREE.Mesh(new THREE.BoxGeometry(0.54, 1.65, 0.68), bluePipeMat);
  blueYellowColUpper.position.set(-2.65, 2.25, -3.45);
  splitBldg.add(blueYellowColLower, blueYellowColUpper);

  // 5A. LEFT SHOP (+5.6): "জান্নাতী ফটোকপি এন্ড স্টুডিও (Seylon)" + Robi poster + wood/glass counter
  const jannatiSign = new THREE.Mesh(
    new THREE.BoxGeometry(5.65, 1.32, 0.12),
    new THREE.MeshBasicMaterial({ map: createJannatiPhotocopyBannerTexture() })
  );
  jannatiSign.position.set(5.6, 2.82, -3.55);
  jannatiSign.rotation.y = Math.PI;
  const robiSideFlag = new THREE.Mesh(
    new THREE.BoxGeometry(0.55, 1.05, 0.08),
    new THREE.MeshBasicMaterial({ map: createShopFacadeBannerTexture('Robi 4G', 'রিলোড', '#dc2626', '#ffffff', '#facc15') })
  );
  robiSideFlag.position.set(8.2, 2.05, -3.72);
  const jannatiCounter = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.98, 0.68), woodShowcaseMat);
  jannatiCounter.position.set(5.45, 0.5, -3.45);
  const jannatiGlassTop = new THREE.Mesh(
    new THREE.BoxGeometry(2.75, 0.36, 0.62),
    new THREE.MeshLambertMaterial({ color: 0xe0f2fe })
  );
  jannatiGlassTop.position.set(5.45, 0.85, -3.45);
  splitBldg.add(jannatiSign, robiSideFlag, jannatiCounter, jannatiGlassTop);

  // 5B. CENTER SHOP (0.0): "এইচ.এস.সি ও এডমিশন কোচিং / HOME OF HOPE" + red Milk Vita ice-cream freezer
  const hopeSign = new THREE.Mesh(
    new THREE.BoxGeometry(4.85, 1.28, 0.12),
    new THREE.MeshBasicMaterial({ map: createHomeOfHopeBannerTexture() })
  );
  hopeSign.position.set(0, 2.85, -3.62);
  hopeSign.rotation.y = Math.PI;
  const hopeBluePlaque = new THREE.Mesh(
    new THREE.BoxGeometry(0.65, 0.95, 0.08),
    new THREE.MeshBasicMaterial({ map: createShopFacadeBannerTexture('ভর্তি চলছে', 'কোচিং', '#1d4ed8', '#fef08a', '#60a5fa') })
  );
  hopeBluePlaque.position.set(2.35, 1.95, -3.66);
  const milkVitaFreezer = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.88, 0.64), milkVitaRedMat);
  milkVitaFreezer.position.set(-1.35, 0.44, -2.95);
  const freezerLid = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.06, 0.6), whiteFrameMat);
  freezerLid.position.set(-1.35, 0.9, -2.95);
  splitBldg.add(hopeSign, hopeBluePlaque, milkVitaFreezer, freezerLid);

  // 5C. RIGHT SHOP (-5.6): "রুহুল স্টোর" + hanging snack garlands + 2 sidewalk chip display racks
  const ruhulSign = new THREE.Mesh(
    new THREE.BoxGeometry(4.95, 1.15, 0.12),
    new THREE.MeshBasicMaterial({ map: createRuhulStoreBannerTexture() })
  );
  ruhulSign.position.set(-5.6, 2.75, -3.55);
  ruhulSign.rotation.y = Math.PI;
  splitBldg.add(ruhulSign);

  [-3.85, -6.95].forEach((sx) => {
    const snacks = new THREE.Mesh(
      new THREE.PlaneGeometry(1.1, 1.72),
      new THREE.MeshBasicMaterial({ map: createHangingSnacksTexture(), transparent: true, side: THREE.DoubleSide })
    );
    snacks.position.set(sx, 1.38, -3.48);
    snacks.rotation.y = Math.PI;
    splitBldg.add(snacks);
  });

  // Two freestanding outdoor chip-display racks on the terracotta sidewalk apron (022424, 022431)
  [-4.45, -7.25].forEach((rx) => {
    const chipRack = new THREE.Group();
    chipRack.position.set(rx, 0.12, -4.45);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.35, 0.4), yellowSteelMat);
    frame.position.y = 0.68;
    const bagRed = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.42, 0.44), milkVitaRedMat);
    bagRed.position.y = 0.98;
    const bagGreen = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.38, 0.44), greenTrimMat);
    bagGreen.position.y = 0.48;
    chipRack.add(frame, bagRed, bagGreen);
    splitBldg.add(chipRack);
  });
  opp.add(splitBldg);

  // -------------------------------------------------------------------------
  // 6. GREEN JUST DIRECTIONAL HIGHWAY SIGNBOARD (00:36 - 00:39, 00:46 - 00:47)
  // -------------------------------------------------------------------------
  const dirSignGrp = new THREE.Group();
  dirSignGrp.position.set(-26.2, 0.24, roadEdgeZ + 1.1);
  const dirPost = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 6.2, 8), concreteMat);
  dirPost.position.y = 3.1;
  const dirBoard = new THREE.Mesh(
    new THREE.BoxGeometry(3.6, 1.85, 0.12),
    new THREE.MeshBasicMaterial({ map: createJustDirectionalSignTexture() })
  );
  dirBoard.position.set(0, 5.2, 0);
  dirBoard.rotation.y = Math.PI * 0.72;
  const smallPolePoster = new THREE.Mesh(
    new THREE.PlaneGeometry(0.75, 1.1),
    new THREE.MeshBasicMaterial({ map: createPolePosterWrapTexture(3) })
  );
  smallPolePoster.position.set(0, 2.75, -0.15);
  smallPolePoster.rotation.y = Math.PI;
  dirSignGrp.add(dirPost, dirBoard, smallPolePoster);
  opp.add(dirSignGrp);

  // -------------------------------------------------------------------------
  // 7. "লাভলী হোটেল" A-FRAME TIN SHACK + "মাতৃছায়া ভ্যারাইটিজ" + FIREWOOD LOGS (01:01 - 01:10)
  // -------------------------------------------------------------------------
  const tinRoofSilverMat = new THREE.MeshLambertMaterial({
    map: createCorrugatedTinTexture('#b8c0c8', '#64748b', 5, 2),
  });
  const tinBlueWallMat = new THREE.MeshLambertMaterial({
    map: createCorrugatedTinTexture('#0369a1', '#0c4a6e', 4, 2),
  });
  const postBlueMat = new THREE.MeshLambertMaterial({ color: 0x0284c7 });
  const postYellowMat = new THREE.MeshLambertMaterial({ color: 0xfacc15 });

  // 7a. Lovely Hotel A-frame tin shack (01:03 - 01:05)
  const lovelyGrp = new THREE.Group();
  lovelyGrp.position.set(-33.8, 0.24, shopBaseZ - 0.8);
  const lRoofL = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.1, 5.2), tinRoofSilverMat);
  lRoofL.position.set(-1.35, 3.05, 0);
  lRoofL.rotation.z = 0.34;
  const lRoofR = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.1, 5.2), tinRoofSilverMat);
  lRoofR.position.set(1.35, 3.05, 0);
  lRoofR.rotation.z = -0.34;
  const lVoid = new THREE.Mesh(new THREE.BoxGeometry(5.0, 2.4, 3.6), shopVoidMat);
  lVoid.position.set(0, 1.2, 0.5);
  const lBanner = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 1.05),
    new THREE.MeshBasicMaterial({ map: createTelecomBannerTexture('lovely') })
  );
  lBanner.position.set(0, 2.1, -2.55);
  lBanner.rotation.y = Math.PI;
  const barrel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.32, 0.85, 10),
    new THREE.MeshLambertMaterial({ color: 0x0284c7 })
  );
  barrel.position.set(2.2, 0.42, -2.8);
  lovelyGrp.add(lRoofL, lRoofR, lVoid, lBanner, barrel);
  opp.add(lovelyGrp);

  // 7b. Matrichaya Varieties wide corrugated tin stall + stacked firewood logs (01:01-01:02, 01:06-01:10)
  const matriGrp = new THREE.Group();
  matriGrp.position.set(-44.2, 0.24, shopBaseZ - 0.4);
  const mBack = new THREE.Mesh(new THREE.BoxGeometry(11.6, 2.8, 4.4), tinBlueWallMat);
  mBack.position.set(0, 1.4, 0.6);
  const mRoof = new THREE.Mesh(new THREE.BoxGeometry(12.4, 0.12, 7.2), tinRoofSilverMat);
  mRoof.position.set(0, 3.15, -0.5);
  mRoof.rotation.x = 0.22;
  const mBanner = new THREE.Mesh(
    new THREE.PlaneGeometry(5.6, 1.4),
    new THREE.MeshBasicMaterial({ map: createTelecomBannerTexture('matrichaya') })
  );
  mBanner.position.set(0, 3.1, -3.95);
  mBanner.rotation.y = Math.PI;
  const mFrontPanel = new THREE.Mesh(
    new THREE.BoxGeometry(3.6, 0.9, 0.14),
    new THREE.MeshBasicMaterial({
      map: createShopFacadeBannerTexture('মাতৃছায়া কাঠ ও চায়ের দোকান', 'যবিপ্রবি সংলগ্ন', '#1e40af', '#fef08a', '#facc15'),
    })
  );
  mFrontPanel.position.set(3.8, 0.95, -3.5);
  mFrontPanel.rotation.y = Math.PI;
  matriGrp.add(mBack, mRoof, mBanner, mFrontPanel);
  [-5.2, -1.8, 1.8, 5.2].forEach((px, idx) => {
    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.06, 2.7, 6),
      idx % 2 === 0 ? postBlueMat : postYellowMat
    );
    post.position.set(px, 1.35, -3.4);
    matriGrp.add(post);
  });
  // Firewood log stack in front (01:02, 01:09-01:10)
  for (let l = 0; l < 10; l++) {
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 1.5, 6), woodMat);
    log.rotation.z = Math.PI * 0.45 + (l % 3) * 0.08;
    log.rotation.y = (l % 4) * 0.25;
    log.position.set(-3.2 + (l % 5) * 0.36, 0.22 + Math.floor(l / 5) * 0.22, -3.95);
    matriGrp.add(log);
  }
  opp.add(matriGrp);

  // -------------------------------------------------------------------------
  // 8. "airtel" CANOPY TIN STALL + GRAVEL PILE + UNFINISHED BRICK BACKDROP (01:11 - 01:13)
  // -------------------------------------------------------------------------
  const airtel1Grp = new THREE.Group();
  airtel1Grp.position.set(-55.8, 0.24, shopBaseZ - 0.6);
  const a1Body = new THREE.Mesh(new THREE.BoxGeometry(8.8, 2.7, 3.8), tinRoofSilverMat);
  a1Body.position.set(0, 1.35, 0.8);
  const a1Roof = new THREE.Mesh(new THREE.BoxGeometry(9.4, 0.12, 6.0), tinRoofSilverMat);
  a1Roof.position.set(0, 2.95, -0.3);
  a1Roof.rotation.x = 0.2;
  const a1Banner = new THREE.Mesh(
    new THREE.PlaneGeometry(8.6, 1.15),
    new THREE.MeshBasicMaterial({ map: createTelecomBannerTexture('airtel') })
  );
  a1Banner.position.set(0, 2.85, -3.22);
  a1Banner.rotation.y = Math.PI;
  const a1Snacks = new THREE.Mesh(
    new THREE.PlaneGeometry(1.7, 1.5),
    new THREE.MeshBasicMaterial({ map: createHangingSnacksTexture(), transparent: true })
  );
  a1Snacks.position.set(-0.6, 1.55, -2.9);
  a1Snacks.rotation.y = Math.PI;
  const gravelPile = new THREE.Mesh(
    new THREE.ConeGeometry(1.8, 0.9, 7),
    new THREE.MeshLambertMaterial({ color: 0x94a3b8 })
  );
  gravelPile.position.set(-3.4, 0.45, -3.1);
  const unfinishedBrick1 = new THREE.Mesh(new THREE.BoxGeometry(7.6, 6.2, 4.8), brickMat);
  unfinishedBrick1.position.set(0.6, 3.1, 5.2);
  airtel1Grp.add(a1Body, a1Roof, a1Banner, a1Snacks, gravelPile, unfinishedBrick1);
  opp.add(airtel1Grp);

  // -------------------------------------------------------------------------
  // 9. "হাসান টি স্টোর" DOUBLE TIN STALL + TRANSFORMER POLE + BRICK PILE (01:34 - 01:40)
  // -------------------------------------------------------------------------
  const hasanGrp = new THREE.Group();
  hasanGrp.position.set(-69.5, 0.24, shopBaseZ - 0.8);
  const hRoof = new THREE.Mesh(new THREE.BoxGeometry(11.8, 0.12, 6.2), tinRoofSilverMat);
  hRoof.position.set(0, 2.85, -0.3);
  hRoof.rotation.x = 0.2;
  const hBody = new THREE.Mesh(new THREE.BoxGeometry(11.2, 2.5, 3.8), shopVoidMat);
  hBody.position.set(0, 1.25, 0.8);
  const hBanner = new THREE.Mesh(
    new THREE.PlaneGeometry(7.8, 1.25),
    new THREE.MeshBasicMaterial({ map: createTelecomBannerTexture('hasan') })
  );
  hBanner.position.set(-1.5, 3.25, -2.55);
  hBanner.rotation.y = Math.PI;
  const hSnacks = new THREE.Mesh(
    new THREE.PlaneGeometry(1.8, 1.6),
    new THREE.MeshBasicMaterial({ map: createHangingSnacksTexture(), transparent: true })
  );
  hSnacks.position.set(-1.2, 1.5, -2.75);
  hSnacks.rotation.y = Math.PI;
  [-5.2, -1.8, 1.8, 5.2].forEach((px, idx) => {
    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.06, 2.6, 6),
      idx % 2 === 0 ? postBlueMat : postYellowMat
    );
    post.position.set(px, 1.3, -3.15);
    hasanGrp.add(post);
  });
  // Stack of red bricks in front of bamboo fence + roadside grass tufts (01:34 - 01:40)
  const brickStack = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.72, 1.4), brickMat);
  brickStack.position.set(-5.8, 0.36, -3.6);
  const hasanTuft = buildGrassTuftCluster(1.25, 4);
  hasanTuft.position.set(-1.5, 0, -4.45);
  const hasanBush = buildRoadsideBushMesh('wild', 0.85, 5);
  hasanBush.position.set(-4.2, 0, -4.2);
  hasanGrp.add(hRoof, hBody, hBanner, hSnacks, brickStack, hasanTuft, hasanBush);
  opp.add(hasanGrp);

  addPoleWithTransformers(-75.2, roadEdgeZ + 1.2, 5, true);

  // -------------------------------------------------------------------------
  // 10. 2-STORY WHITE & SKY-BLUE VERTICAL TILE HOUSE + ARCHED GATE (01:57 - 02:01)
  // -------------------------------------------------------------------------
  const whiteSkyHouse = new THREE.Group();
  whiteSkyHouse.position.set(-82.5, 0.24, shopBaseZ + 0.6);
  const crispWhiteMat = new THREE.MeshLambertMaterial({ color: 0xf1f5f9 });
  const skyTileMat = new THREE.MeshLambertMaterial({ color: 0x38bdf8 });
  const woodLouverMat = new THREE.MeshLambertMaterial({ color: 0x7c2d12 });
  const wshBody = new THREE.Mesh(new THREE.BoxGeometry(9.2, 6.4, 5.8), crispWhiteMat);
  wshBody.position.set(0, 3.2, 0);
  const skyStrip = new THREE.Mesh(new THREE.BoxGeometry(2.6, 6.1, 0.18), skyTileMat);
  skyStrip.position.set(0, 3.05, -2.95);
  const redRoofTrim = new THREE.Mesh(new THREE.BoxGeometry(9.5, 0.22, 6.0), redBrickApronMat);
  redRoofTrim.position.set(0, 6.42, 0);
  [1.7, 4.7].forEach((wy) => {
    [-2.9, 2.9].forEach((wx) => {
      const win = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.4, 0.16), woodLouverMat);
      win.position.set(wx, wy, -2.94);
      whiteSkyHouse.add(win);
    });
  });
  const bambooFence = new THREE.Mesh(
    new THREE.BoxGeometry(8.6, 1.15, 0.16),
    new THREE.MeshLambertMaterial({ color: 0x65a30d })
  );
  bambooFence.position.set(0, 0.58, -4.3);
  const wshYardBush1 = buildRoadsideBushMesh('wild', 1.1, 7);
  wshYardBush1.position.set(2.4, 0, -3.7);
  const wshYardBush2 = buildRoadsideBushMesh('flowering', 0.95, 8);
  wshYardBush2.position.set(-2.2, 0, -3.9);
  const wshYardSapling = buildRoadsideBushMesh('sapling', 0.75, 9);
  wshYardSapling.position.set(-1.1, 0, -3.6);
  whiteSkyHouse.add(wshBody, skyStrip, redRoofTrim, bambooFence, wshYardBush1, wshYardBush2, wshYardSapling);
  opp.add(whiteSkyHouse);

  // -------------------------------------------------------------------------
  // 11. 3-STORY BRIGHT TURQUOISE-CYAN & ORANGE-TRIM "Plan B / Plus 2" BUILDING (02:01 - 02:13, 02:31-02:33)
  // -------------------------------------------------------------------------
  const planBBldg = new THREE.Group();
  planBBldg.position.set(-95.0, 0.24, shopBaseZ);
  const cyanMat = new THREE.MeshLambertMaterial({ color: 0x16a3c7 });
  const cyanWallMat = new THREE.MeshLambertMaterial({ color: 0x22b8cf });
  const orangeCorniceMat = new THREE.MeshLambertMaterial({ color: 0xd96b43 });
  const balusterMat = new THREE.MeshLambertMaterial({ color: 0xd1d5db });
  const shutterMat = new THREE.MeshLambertMaterial({ color: 0x9ca3af });

  const pbBody = new THREE.Mesh(new THREE.BoxGeometry(14.4, 9.8, 6.4), cyanWallMat);
  pbBody.position.set(0, 4.9, 0);
  planBBldg.add(pbBody);

  // Projecting balconies with orange cornice undersides & baluster railings
  [3.3, 6.5, 9.7].forEach((by, idx) => {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(14.8, 0.34, 1.25), cyanMat);
    slab.position.set(0, by, -3.65);
    const orangeTrim = new THREE.Mesh(new THREE.BoxGeometry(14.9, 0.18, 1.3), orangeCorniceMat);
    orangeTrim.position.set(0, by - 0.18, -3.68);
    planBBldg.add(slab, orangeTrim);
    if (idx < 2) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(14.6, 0.92, 0.22), balusterMat);
      rail.position.set(0, by + 0.62, -4.16);
      planBBldg.add(rail);
    }
  });

  // Ground-floor grey roll-up shutters + "Plan B" mosaic banner + "Plus 2" sign
  [-4.4, 4.4].forEach((sx) => {
    const shutter = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.4, 0.18), shutterMat);
    shutter.position.set(sx, 1.2, -3.22);
    planBBldg.add(shutter);
  });
  const hallVoid = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.55, 0.4), shopVoidMat);
  hallVoid.position.set(0, 1.28, -3.16);
  const planBSign = new THREE.Mesh(
    new THREE.PlaneGeometry(4.6, 1.0),
    new THREE.MeshBasicMaterial({ map: createPlanBMosaicBannerTexture('Plan B') })
  );
  planBSign.position.set(4.4, 2.75, -3.35);
  planBSign.rotation.y = Math.PI;
  const plus2Sign = new THREE.Mesh(
    new THREE.PlaneGeometry(4.2, 0.95),
    new THREE.MeshBasicMaterial({ map: createPlanBMosaicBannerTexture('Plus 2') })
  );
  plus2Sign.position.set(-4.4, 2.75, -3.35);
  plus2Sign.rotation.y = Math.PI;
  const teaTable = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.72, 0.75), woodMat);
  teaTable.position.set(0.2, 0.36, -4.7);
  const pbGrass = new THREE.Mesh(
    new THREE.PlaneGeometry(7.2, 2.2),
    new THREE.MeshLambertMaterial({
      map: createRoadsideGrassVergeTexture(2, 1),
      transparent: true,
      alphaTest: 0.14,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    })
  );
  pbGrass.rotation.x = -Math.PI / 2;
  pbGrass.rotation.z = Math.PI;
  pbGrass.position.set(-1.5, 0.02, -4.8);
  const pbShrub = buildRoadsideBushMesh('sapling', 0.58, 11);
  pbShrub.position.set(-5.8, 0, -4.6);
  const pbTuft = buildGrassTuftCluster(1.05, 12);
  pbTuft.position.set(-2.8, 0, -5.0);
  planBBldg.add(hallVoid, planBSign, plus2Sign, teaTable, pbGrass, pbShrub, pbTuft);
  opp.add(planBBldg);

  // -------------------------------------------------------------------------
  // 12. LOW TURQUOISE-WALL TIN GARAGE + GREEN METAL DOORS (02:28 - 02:36)
  // -------------------------------------------------------------------------
  const garageGrp = new THREE.Group();
  garageGrp.position.set(-108.0, 0.24, shopBaseZ - 0.5);
  const gWall = new THREE.Mesh(new THREE.BoxGeometry(9.2, 2.8, 4.2), cyanWallMat);
  gWall.position.set(0, 1.4, 0.6);
  const gGreenDoors = new THREE.Mesh(
    new THREE.BoxGeometry(6.8, 2.25, 0.16),
    new THREE.MeshLambertMaterial({ color: 0x15803d })
  );
  gGreenDoors.position.set(0, 1.12, -1.52);
  const gRoof = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.12, 6.2), tinRoofSilverMat);
  gRoof.position.set(0, 2.92, -0.4);
  gRoof.rotation.x = 0.2;
  [-4.3, -1.4, 1.4, 4.3].forEach((px, idx) => {
    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.06, 2.6, 6),
      idx % 2 === 0 ? postBlueMat : postYellowMat
    );
    post.position.set(px, 1.3, -3.15);
    garageGrp.add(post);
  });
  // Ornamental concrete-ring bright shrub outside garage & leafy tree behind (02:29 - 02:36)
  const ringPot = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.48, 0.36, 10), concreteMat);
  ringPot.position.set(2.4, 0.18, -3.95);
  const ringShrub = buildRoadsideBushMesh('wild', 0.88, 14);
  ringShrub.position.set(2.4, 0.25, -3.95);
  const garageBackTree = buildBangladeshiTreeMesh('raintree', 1.15);
  garageBackTree.position.set(-1.2, 0, 3.6);
  garageGrp.add(gWall, gGreenDoors, gRoof, ringPot, ringShrub, garageBackTree);
  opp.add(garageGrp);

  // -------------------------------------------------------------------------
  // 13. COLORFUL MOBILE STREET-FOOD CART (FUCHKA/CHOTPOTI CART, 02:27, 02:37-02:45)
  // -------------------------------------------------------------------------
  const cartGrp = new THREE.Group();
  cartGrp.position.set(-115.6, 0.24, roadEdgeZ + 1.5);
  const cartBody = new THREE.Mesh(
    new THREE.BoxGeometry(2.3, 1.35, 1.35),
    new THREE.MeshBasicMaterial({ map: createFoodCartArtTexture() })
  );
  cartBody.position.y = 0.92;
  const cartCanopy = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 0.12, 1.75),
    new THREE.MeshLambertMaterial({ color: 0xf8fafc })
  );
  cartCanopy.position.y = 2.35;
  cartCanopy.rotation.x = 0.14;
  [-1.0, 1.0].forEach((cx) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.2, 6), postYellowMat);
    leg.position.set(cx, 1.15, -0.62);
    cartGrp.add(leg);
  });
  cartGrp.add(cartBody, cartCanopy);
  opp.add(cartGrp);

  // -------------------------------------------------------------------------
  // 14. 4-STORY UNFINISHED GREY & EXPOSED-BRICK BUILDING + WATER TANK (02:14-02:16, 02:38-02:46, 02:55)
  // -------------------------------------------------------------------------
  const greyBrickBldg = new THREE.Group();
  greyBrickBldg.position.set(-123.5, 0.24, shopBaseZ);
  const cementMat = new THREE.MeshLambertMaterial({ color: 0xb0b7bf });
  const gbbUpper = new THREE.Mesh(new THREE.BoxGeometry(12.6, 9.4, 6.2), cementMat);
  gbbUpper.position.set(0, 7.6, 0);
  const gbbBrickFloor = new THREE.Mesh(new THREE.BoxGeometry(12.6, 3.0, 6.2), brickMat);
  gbbBrickFloor.position.set(0, 4.4, 0);
  const gbbBase = new THREE.Mesh(new THREE.BoxGeometry(12.6, 2.9, 6.2), cementMat);
  gbbBase.position.set(0, 1.45, 0);
  [4.5, 7.5, 10.5].forEach((wy) => {
    [-3.6, 0, 3.6].forEach((wx) => {
      const win = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.45, 0.16), blueGlassMat);
      win.position.set(wx, wy, -3.12);
      greyBrickBldg.add(win);
    });
  });
  const coffeeSign = new THREE.Mesh(
    new THREE.PlaneGeometry(5.8, 1.15),
    new THREE.MeshBasicMaterial({
      map: createShopFacadeBannerTexture('বৈকালী কফি হাউস', 'কফি · স্ন্যাকস · ঠাণ্ডা পানীয়', '#f8fafc', '#0f172a', '#0284c7'),
    })
  );
  coffeeSign.position.set(-3.1, 2.7, -3.22);
  coffeeSign.rotation.y = Math.PI;
  // Black water tank on concrete pedestal outside left edge (02:55-02:57)
  const tankPlinth = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.75, 1.6), concreteMat);
  tankPlinth.position.set(-6.9, 0.38, -3.6);
  const blackTank = new THREE.Mesh(
    new THREE.CylinderGeometry(0.66, 0.66, 1.55, 12),
    new THREE.MeshLambertMaterial({ color: 0x18181b })
  );
  blackTank.position.set(-6.9, 1.52, -3.6);
  const poleBush = buildRoadsideBushMesh('wild', 0.95, 16);
  poleBush.position.set(-8.1, 0, -4.2);
  greyBrickBldg.add(gbbUpper, gbbBrickFloor, gbbBase, coffeeSign, tankPlinth, blackTank, poleBush);
  opp.add(greyBrickBldg);

  addPoleWithTransformers(-131.6, roadEdgeZ + 1.3, 9, true);

  // -------------------------------------------------------------------------
  // 15. "টেলিনর" BLUE TIN SHOP + "Break time" + "airtel সাইফুল টি স্টোর" + TALL TREE (02:54-03:34)
  // -------------------------------------------------------------------------
  const telecomRow = new THREE.Group();
  telecomRow.position.set(-139.5, 0.24, shopBaseZ - 0.6);

  // Telenor Blue Tin Shop
  const telBody = new THREE.Mesh(new THREE.BoxGeometry(4.8, 2.7, 3.8), tinBlueWallMat);
  telBody.position.set(5.2, 1.35, 0.4);
  const telRoof = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.12, 5.2), tinRoofSilverMat);
  telRoof.position.set(5.2, 2.9, -0.4);
  telRoof.rotation.x = 0.2;
  const telSign = new THREE.Mesh(
    new THREE.PlaneGeometry(4.6, 1.15),
    new THREE.MeshBasicMaterial({ map: createTelecomBannerTexture('telenor') })
  );
  telSign.position.set(5.2, 2.8, -2.95);
  telSign.rotation.y = Math.PI;
  telecomRow.add(telBody, telRoof, telSign);

  // Tall roadside green Rain Tree right beside Break Time shop (02:58-03:01, 03:27-03:31)
  const midTree = buildBangladeshiTreeMesh('raintree', 1.35);
  midTree.position.set(2.4, 0, -4.1);
  telecomRow.add(midTree);

  // "Break time" dark-panel tin shop (03:25-03:30)
  const btBody = new THREE.Mesh(new THREE.BoxGeometry(6.2, 2.7, 3.8), shutterMat);
  btBody.position.set(-0.6, 1.35, 0.4);
  const btRoof = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.12, 5.4), tinRoofSilverMat);
  btRoof.position.set(-0.6, 2.85, -0.4);
  btRoof.rotation.x = 0.2;
  const btSign = new THREE.Mesh(
    new THREE.PlaneGeometry(5.8, 1.4),
    new THREE.MeshBasicMaterial({ map: createTelecomBannerTexture('breaktime') })
  );
  btSign.position.set(-0.6, 3.45, -2.9);
  btSign.rotation.y = Math.PI;
  telecomRow.add(btBody, btRoof, btSign);

  // "airtel · সাইফুল টি স্টোর" stall (03:23-03:24, 03:34)
  const air2Body = new THREE.Mesh(new THREE.BoxGeometry(5.6, 2.6, 3.8), tinBlueWallMat);
  air2Body.position.set(-6.8, 1.3, 0.4);
  const air2Roof = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.12, 5.4), tinRoofSilverMat);
  air2Roof.position.set(-6.8, 2.85, -0.4);
  air2Roof.rotation.x = 0.2;
  const air2Sign = new THREE.Mesh(
    new THREE.PlaneGeometry(5.6, 1.15),
    new THREE.MeshBasicMaterial({ map: createTelecomBannerTexture('airtel') })
  );
  air2Sign.position.set(-6.8, 2.8, -2.98);
  air2Sign.rotation.y = Math.PI;
  const air2Snacks = new THREE.Mesh(
    new THREE.PlaneGeometry(1.5, 1.5),
    new THREE.MeshBasicMaterial({ map: createHangingSnacksTexture(), transparent: true })
  );
  air2Snacks.position.set(-5.2, 1.4, -2.85);
  air2Snacks.rotation.y = Math.PI;
  telecomRow.add(air2Body, air2Roof, air2Sign, air2Snacks);
  opp.add(telecomRow);

  // -------------------------------------------------------------------------
  // 16. WEATHERED TIN TEA SHACKS + UNFINISHED BRICK BACKDROP (03:49 - 03:50)
  // -------------------------------------------------------------------------
  const shackGrp = new THREE.Group();
  shackGrp.position.set(-156.0, 0.24, shopBaseZ - 0.6);
  const shBody = new THREE.Mesh(new THREE.BoxGeometry(11.6, 2.4, 4.2), tinRoofSilverMat);
  shBody.position.set(0, 1.2, 0.6);
  const shRoof = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.12, 6.2), rustedTinMat);
  shRoof.position.set(0, 2.65, -0.3);
  shRoof.rotation.x = 0.22;
  const shBrickBack = new THREE.Mesh(new THREE.BoxGeometry(8.8, 6.4, 4.6), brickMat);
  shBrickBack.position.set(0.8, 3.2, 5.8);
  shackGrp.add(shBody, shRoof, shBrickBack);
  opp.add(shackGrp);

  // -------------------------------------------------------------------------
  // 17. GREEN PINK-FLORAL TIN HUT + CYCLE SHED + VINE-COVERED ARCH (03:55 - 04:02)
  // -------------------------------------------------------------------------
  const floralHutGrp = new THREE.Group();
  floralHutGrp.position.set(-170.5, 0.24, shopBaseZ - 0.8);
  const floralTinMat = new THREE.MeshLambertMaterial({ map: createFloralTinPatternTexture(3, 2) });

  // Cycle repair tin shed on right edge (04:02)
  const cyRoofL = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.1, 4.8), tinRoofSilverMat);
  cyRoofL.position.set(4.5, 2.65, -0.6);
  cyRoofL.rotation.z = 0.35;
  const cyRoofR = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.1, 4.8), tinRoofSilverMat);
  cyRoofR.position.set(6.8, 2.65, -0.6);
  cyRoofR.rotation.z = -0.35;
  const cyBack = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.2, 3.2), tinRoofSilverMat);
  cyBack.position.set(5.6, 1.1, 0.6);
  floralHutGrp.add(cyRoofL, cyRoofR, cyBack);

  // Vine-covered blue/yellow pipe trellis arch (04:00 - 04:01)
  const vineMat = new THREE.MeshLambertMaterial({ color: 0x2f7d32 });
  const vinePostL = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.8, 6), postYellowMat);
  vinePostL.position.set(2.5, 1.4, -3.1);
  const vinePostR = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.8, 6), postBlueMat);
  vinePostR.position.set(-0.2, 1.4, -3.1);
  const vineArch = new THREE.Mesh(
    new THREE.TorusGeometry(1.45, 0.34, 6, 12, Math.PI),
    vineMat
  );
  vineArch.position.set(1.15, 2.7, -3.1);
  const yellowBench = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.48, 0.5), postYellowMat);
  yellowBench.position.set(1.15, 0.24, -2.5);
  floralHutGrp.add(vinePostL, vinePostR, vineArch, yellowBench);

  // Iconic green floral-painted pitched tin hut (03:55 - 03:57)
  const fhBody = new THREE.Mesh(new THREE.BoxGeometry(5.8, 2.5, 4.6), floralTinMat);
  fhBody.position.set(-3.8, 1.25, 0.2);
  const fhRoofL = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.1, 5.2), tinRoofSilverMat);
  fhRoofL.position.set(-5.1, 2.9, 0.1);
  fhRoofL.rotation.z = 0.38;
  const fhRoofR = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.1, 5.2), tinRoofSilverMat);
  fhRoofR.position.set(-2.5, 2.9, 0.1);
  fhRoofR.rotation.z = -0.38;
  const fhTuft1 = buildGrassTuftCluster(1.25, 19);
  fhTuft1.position.set(-0.8, 0, -3.8);
  const fhTuft2 = buildGrassTuftCluster(1.1, 20);
  fhTuft2.position.set(2.8, 0, -3.9);
  const fhSapling = buildRoadsideBushMesh('sapling', 1.25, 21);
  fhSapling.position.set(-7.3, 0, -3.2);
  floralHutGrp.add(fhBody, fhRoofL, fhRoofR, fhTuft1, fhTuft2, fhSapling);
  opp.add(floralHutGrp);

  // -------------------------------------------------------------------------
  // 18. 3-STORY PALE YELLOW-GREEN BUILDING + "ফাতেমা ভবন" SIGN (04:03)
  // -------------------------------------------------------------------------
  const fatemaBldg = new THREE.Group();
  fatemaBldg.position.set(-186.5, 0.24, shopBaseZ + 2.4);
  const fatemaWallMat = new THREE.MeshLambertMaterial({ color: 0xd4c97a });
  const fbMain = new THREE.Mesh(new THREE.BoxGeometry(12.4, 9.2, 6.2), fatemaWallMat);
  fbMain.position.set(0, 4.6, 0);
  [3.0, 6.0, 9.0].forEach((by) => {
    const band = new THREE.Mesh(new THREE.BoxGeometry(12.6, 0.26, 6.4), creamMat);
    band.position.set(0, by, 0);
    fatemaBldg.add(band);
  });
  [4.5, 7.5].forEach((wy) => {
    [-3.6, 0, 3.6].forEach((wx) => {
      const win = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.4, 0.16), darkGrilleMat);
      win.position.set(wx, wy, -3.12);
      fatemaBldg.add(win);
    });
  });
  const fatemaYard = new THREE.Mesh(new THREE.BoxGeometry(12.6, 0.08, 4.6), sandSoilMat);
  fatemaYard.position.set(0, 0.04, -5.0);
  fatemaBldg.add(fbMain, fatemaYard);
  opp.add(fatemaBldg);

  // -------------------------------------------------------------------------
  // 19. 2-STORY CREAM & PURPLE-TRIM HOUSE + FRONT "airtel" TIN SHOP + OPEN FIELD (04:18 - 04:25)
  // -------------------------------------------------------------------------
  const endSection = new THREE.Group();
  endSection.position.set(-203.0, 0.24, shopBaseZ);
  const purpleTrimMat = new THREE.MeshLambertMaterial({ color: 0x7e22ce });
  const house2F = new THREE.Mesh(new THREE.BoxGeometry(9.6, 6.4, 6.0), creamMat);
  house2F.position.set(3.2, 3.2, 0.8);
  const pTrim = new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.28, 6.2), purpleTrimMat);
  pTrim.position.set(3.2, 6.3, 0.8);
  const frontTinShop = new THREE.Mesh(new THREE.BoxGeometry(7.2, 2.5, 3.2), tinRoofSilverMat);
  frontTinShop.position.set(3.4, 1.25, -3.1);
  const frontAirSign = new THREE.Mesh(
    new THREE.PlaneGeometry(6.8, 1.15),
    new THREE.MeshBasicMaterial({ map: createTelecomBannerTexture('airtel') })
  );
  frontAirSign.position.set(3.4, 2.65, -4.75);
  frontAirSign.rotation.y = Math.PI;
  // Unfinished 2-story concrete frame building & elevated tin shed across open green clearing (04:21-04:23)
  const openField = new THREE.Mesh(new THREE.BoxGeometry(14.0, 0.06, 12.0), grassEdgeMat);
  openField.position.set(-7.5, 0.03, -0.5);
  const frameBldg = new THREE.Mesh(new THREE.BoxGeometry(6.8, 6.2, 5.2), cementMat);
  frameBldg.position.set(-6.8, 3.1, 5.4);
  const stiltedShed = new THREE.Mesh(new THREE.BoxGeometry(4.8, 2.2, 3.4), tinRoofSilverMat);
  stiltedShed.position.set(-12.5, 2.1, 2.8);
  const kachuCluster = buildRoadsideBushMesh('banana_taro', 1.08, 24);
  kachuCluster.position.set(6.8, 0, -4.0);
  const fieldBush1 = buildRoadsideBushMesh('wild', 1.15, 25);
  fieldBush1.position.set(-6.5, 0, -1.6);
  const fieldBush2 = buildRoadsideBushMesh('wild', 1.0, 26);
  fieldBush2.position.set(-9.2, 0, -2.2);
  const fieldTree = buildRoadsideBushMesh('sapling', 1.35, 27);
  fieldTree.position.set(-12.2, 0, -0.6);
  const endGrass = new THREE.Mesh(
    new THREE.PlaneGeometry(11.0, 2.4),
    new THREE.MeshLambertMaterial({
      map: createRoadsideGrassVergeTexture(3, 1),
      transparent: true,
      alphaTest: 0.14,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    })
  );
  endGrass.rotation.x = -Math.PI / 2;
  endGrass.rotation.z = Math.PI;
  endGrass.position.set(2.5, 0.02, -4.8);
  endSection.add(
    house2F,
    pTrim,
    frontTinShop,
    frontAirSign,
    openField,
    frameBldg,
    stiltedShed,
    kachuCluster,
    fieldBush1,
    fieldBush2,
    fieldTree,
    endGrass
  );
  opp.add(endSection);

  // Lush Rain Tree framing the far +X end (00:10)
  const shadeTree = buildBangladeshiTreeMesh('raintree', 1.45);
  shadeTree.position.set(55.5, 0.24, roadEdgeZ + 1.8);
  opp.add(shadeTree);
}

export function buildJustUniversityGate(
  scene: THREE.Scene,
  frontageAndOppositeOnly = false
): THREE.Group {
  const grp = new THREE.Group();

  const marbleMat = new THREE.MeshLambertMaterial({ map: createDarkMarbleTexture() });
  const darkLouverWallMat = new THREE.MeshLambertMaterial({ map: createDarkLouverWallTexture(2, 2) });
  const blueMosaicMat = new THREE.MeshLambertMaterial({ map: createBlueMosaicTileTexture(4, 1.3) });
  const brickMat = new THREE.MeshLambertMaterial({ map: createTerracottaWallTexture(2, 4) });
  const triTerracottaMat = new THREE.MeshLambertMaterial({ color: 0xc97b3e });
  const orangeCurbMat = new THREE.MeshLambertMaterial({ color: 0xc95a30 });
  const whiteConcrete = new THREE.MeshLambertMaterial({ color: 0xf4f5f7 });
  const louverMat = new THREE.MeshLambertMaterial({ color: 0xe2e8f0 });
  const darkVoidMat = new THREE.MeshLambertMaterial({ color: 0x0f1218 });
  const shrubMat = new THREE.MeshLambertMaterial({ color: 0x2d7a36 });

  const apron = new THREE.Mesh(
    new THREE.BoxGeometry(24, 0.08, 7.6),
    new THREE.MeshLambertMaterial({
      color: 0xb7644b,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  apron.position.set(0, 0.25, -0.4);
  const apronPlinth = new THREE.Mesh(new THREE.BoxGeometry(24.0, 0.36, 7.6), whiteConcrete);
  apronPlinth.position.set(0, 0.03, -0.4);
  const apronRamp = new THREE.Mesh(
    new THREE.BoxGeometry(10.8, 0.16, 1.55),
    new THREE.MeshLambertMaterial({ color: 0x9ca3af })
  );
  apronRamp.position.set(0, 0.04, 4.05);
  apronRamp.rotation.x = 0.23;
  grp.add(apron, apronPlinth, apronRamp);

  // LEFT DARK MARBLE / TILE PILLAR TOWER
  const leftTower = new THREE.Mesh(new THREE.BoxGeometry(2.5, 7.6, 2.2), darkLouverWallMat);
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

  // RIGHT TALL DARK MARBLE PILLAR TOWER + PORTRAIT MEMORIAL BOARD (01:03 - 01:08)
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
    new THREE.PlaneGeometry(2.15, 3.2),
    new THREE.MeshBasicMaterial({ map: createJustMemorialBoardTexture() })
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

  // SIGNBOARD BEAM (Warm cream concrete beam with bold red Bengali letters)
  const signBeam = new THREE.Mesh(new THREE.BoxGeometry(9.6, 1.05, 1.25), whiteConcrete);
  signBeam.position.set(-3.9, 6.55, 0.55);
  grp.add(signBeam);

  const signFace = new THREE.Mesh(
    new THREE.PlaneGeometry(9.4, 0.96),
    new THREE.MeshBasicMaterial({ map: createJustSignTexture() })
  );
  signFace.position.set(-3.9, 6.55, 1.2);
  grp.add(signFace);

  // UPPER PEAK RECTANGULAR SIGNBOARD PLAQUE (00:56, 01:01 - 01:02)
  const topPlaqueBox = new THREE.Mesh(new THREE.BoxGeometry(5.6, 2.0, 0.55), whiteConcrete);
  topPlaqueBox.position.set(0.2, 13.8, 0.3);
  const topPlaqueFace = new THREE.Mesh(
    new THREE.PlaneGeometry(5.3, 1.8),
    new THREE.MeshBasicMaterial({ map: createJustTopPlaqueTexture() })
  );
  topPlaqueFace.position.set(0.2, 13.8, 0.6);
  grp.add(topPlaqueBox, topPlaqueFace);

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
  for (let i = 0; i < 16; i++) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 2.5), whiteConcrete);
    rib.position.set(-8.8 + i * 0.42, 10.25, -1.35);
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

  // -------------------------------------------------------------------------
  // VIDEO-EXACT CAMPUS FRONTAGE WALLS (Leftward = -X, Rightward = +X)
  // -------------------------------------------------------------------------
  // Helper for orange-terracotta painted concrete curb in front of campus wall (00:00, 00:40-00:51, 01:13)
  const addOrangeCurb = (cx: number, width: number) => {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(width, 0.50, 0.55), orangeCurbMat);
    curb.position.set(cx, 0.11, 1.85);
    grp.add(curb);
  };

  // A1. Leftward Wing (-11 to -17.5): Dark-grey stone-tile angled wall with white louvers & graffiti plinth (00:00, 00:51)
  const darkWing = new THREE.Mesh(new THREE.BoxGeometry(6.5, 3.8, 0.9), darkLouverWallMat);
  darkWing.position.set(-14.2, 1.9, 0.35);
  const darkWingPlinth = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.88, 1.05), whiteConcrete);
  darkWingPlinth.position.set(-14.2, 0.32, 0.42);
  grp.add(darkWing, darkWingPlinth);
  for (let i = 0; i < 9; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.1, 0.16), whiteConcrete);
    slat.position.set(-14.2, 1.15 + i * 0.25, 0.85);
    grp.add(slat);
  }
  addOrangeCurb(-14.2, 6.8);

  // A2. Leftward Blue-Mosaic Wall (-17.5 to -37.5) with white planters, 3-bar white upper slats & Krishnochura trees (00:43 - 00:50)
  const blueWallL = new THREE.Mesh(new THREE.BoxGeometry(20.0, 2.55, 0.55), blueMosaicMat);
  blueWallL.position.set(-27.5, 1.15, 0.55);
  grp.add(blueWallL);
  [2.55, 2.9, 3.25].forEach((sy) => {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(20.0, 0.12, 0.24), whiteConcrete);
    slat.position.set(-27.5, sy, 0.55);
    grp.add(slat);
  });
  [-21.5, -27.5, -33.5].forEach((px, idx) => {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.42, 3.75, 0.68), whiteConcrete);
    col.position.set(px, 1.75, 0.55);
    const planter = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.44, 0.65), whiteConcrete);
    planter.position.set(px + 2.4, 1.45, 0.95);
    const shrub = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.36, 0.45), shrubMat);
    shrub.position.set(px + 2.4, 1.78, 0.95);
    const plaqueWords = ['সবুজায়ন', 'প্রতিজ্ঞা', 'অঙ্গীকার'];
    const plaque = new THREE.Mesh(
      new THREE.PlaneGeometry(1.75, 0.52),
      new THREE.MeshBasicMaterial({ map: createWallPlaqueTexture(plaqueWords[idx % 3]) })
    );
    plaque.position.set(px + 2.4, 2.95, 0.72);
    grp.add(col, planter, shrub, plaque);
  });
  addOrangeCurb(-27.5, 20.2);

  // Helper for organic alpha-feathered wild grass verge right outside JUST boundary fence
  const addCampusVergeGrassStrip = (xStart: number, xEnd: number, zCenter = 1.85, depth = 2.35) => {
    const w = Math.abs(xEnd - xStart);
    const mid = (xStart + xEnd) * 0.5;
    const mat = new THREE.MeshLambertMaterial({
      map: createRoadsideGrassVergeTexture(Math.max(1, Math.round(w / 6)), 1),
      transparent: true,
      alphaTest: 0.14,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(w, depth), mat);
    strip.rotation.x = -Math.PI / 2;
    strip.position.set(mid, -0.092, zCenter);
    grp.add(strip);
  };

  // Blooming orange-red Krishnochura trees right behind the blue-mosaic wall spilling over the top (00:43 - 00:56)
  [-20, -27, -34].forEach((tx, idx) => {
    const kTree = buildBangladeshiTreeMesh('krishnochura', 0.98 + idx * 0.08);
    kTree.position.set(tx, 0.08, -1.55);
    grp.add(kTree);
  });
  // Overflowing curb-side green shrub outside blue-mosaic wall (00:51 - 00:55)
  const blueWallBush = buildRoadsideBushMesh('wild', 0.95, 31);
  blueWallBush.position.set(-27.2, -0.10, 1.55);
  const blueWallTuft = buildGrassTuftCluster(1.05, 32);
  blueWallTuft.position.set(-34.2, -0.10, 2.05);
  grp.add(blueWallBush, blueWallTuft);

  // A3. White & Terracotta-Red Striped Tall Fence Pillars (-37.5 to -48, 00:40 - 00:49)
  const redStripeMat = new THREE.MeshLambertMaterial({ color: 0xb91c1c });
  for (let p = 0; p < 5; p++) {
    const px = -39.0 - p * 2.1;
    const pil = new THREE.Mesh(new THREE.BoxGeometry(0.56, 3.95, 0.65), whiteConcrete);
    pil.position.set(px, 1.82, 0.5);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.6, 2.9, 0.24), redStripeMat);
    stripe.position.set(px, 1.85, 0.72);
    grp.add(pil, stripe);
  }
  addOrangeCurb(-43.0, 10.5);
  addCampusVergeGrassStrip(-48, -38.5, 1.95, 2.1);
  const a3Shrub1 = buildRoadsideBushMesh('flowering', 0.9, 34);
  a3Shrub1.position.set(-40.8, -0.10, 1.35);
  const a3Shrub2 = buildRoadsideBushMesh('wild', 1.05, 35);
  a3Shrub2.position.set(-45.5, -0.10, 1.42);
  grp.add(a3Shrub1, a3Shrub2);

  // A4. RED-CIRCLE CAMPUS MONUMENT ("বিজয় স্তম্ভ / লাল সূর্য") (-48 to -66, 01:18 - 01:23)
  const fenceBaseMat = new THREE.MeshLambertMaterial({ color: 0xcbd5e1 });
  const addBrickFenceSpan = (fxStart: number, fxEnd: number, withMurals = false) => {
    const len = fxEnd - fxStart;
    const mid = (fxStart + fxEnd) * 0.5;
    const base = new THREE.Mesh(new THREE.BoxGeometry(len, 0.72, 0.36), fenceBaseMat);
    base.position.set(mid, 0.45, 0.55);
    const bar1 = new THREE.Mesh(new THREE.BoxGeometry(len, 0.14, 0.16), fenceBaseMat);
    bar1.position.set(mid, 1.25, 0.55);
    const bar2 = new THREE.Mesh(new THREE.BoxGeometry(len, 0.14, 0.16), fenceBaseMat);
    bar2.position.set(mid, 1.65, 0.55);
    grp.add(base, bar1, bar2);
    for (let px = fxStart; px <= fxEnd; px += 4.5) {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(0.55, 2.15, 0.58), brickMat);
      pier.position.set(px, 1.15, 0.55);
      grp.add(pier);
    }
    if (withMurals) {
      const muralCount = Math.max(1, Math.floor(len / 9.5));
      for (let m = 0; m < muralCount; m++) {
        const mx = fxStart + 4.8 + m * 9.5;
        if (mx > fxEnd - 3) break;
        const mural = new THREE.Mesh(
          new THREE.PlaneGeometry(7.6, 1.65),
          new THREE.MeshBasicMaterial({ map: createCampusFenceMuralTexture(m) })
        );
        mural.position.set(mx, 1.1, 0.18);
        grp.add(mural);
      }
    }
  };

  addBrickFenceSpan(-66, -48);
  addCampusVergeGrassStrip(-66, -48, 1.8, 2.4);
  const monGrp = new THREE.Group();
  monGrp.position.set(-57, 0.24, -1.6);
  const redDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(2.25, 2.25, 0.45, 24),
    new THREE.MeshLambertMaterial({ color: 0xdc2626 })
  );
  redDisc.rotation.x = Math.PI / 2;
  redDisc.position.set(0, 3.6, 0);
  monGrp.add(redDisc);
  [-3.8, -2.9, 2.9, 3.8].forEach((fx, i) => {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.55, 4.8 + (i % 2) * 1.1, 0.75), whiteConcrete);
    fin.position.set(fx, 2.4 + (i % 2) * 0.5, -0.2);
    monGrp.add(fin);
  });
  const monSlantBeam = createDiagonalBeam(-4.4, 5.2, 4.2, 7.6, 0.65, 0.85, whiteConcrete, -0.2);
  monGrp.add(monSlantBeam);
  grp.add(monGrp);

  // Leafy sapling & roadside shrubs outside Red-Circle Monument fence (01:18 - 01:23)
  const monSapling = buildRoadsideBushMesh('sapling', 0.88, 41);
  monSapling.position.set(-55.6, -0.10, 1.25);
  const monBush = buildRoadsideBushMesh('wild', 0.98, 42);
  monBush.position.set(-62.4, -0.10, 1.32);
  grp.add(monSapling, monBush);

  // A5. OPEN CAMPUS LAWN / PLAYGROUND VIEW FENCE (-66 to -92, 01:16 - 01:28)
  addBrickFenceSpan(-92, -66);
  addCampusVergeGrassStrip(-92, -66, 1.85, 2.55);
  const a5TallSapling = buildRoadsideBushMesh('sapling', 1.24, 45);
  a5TallSapling.position.set(-76.8, -0.10, 1.38);
  grp.add(a5TallSapling);
  [
    [-70.2, 'wild', 1.05, 46],
    [-74.2, 'flowering', 0.95, 47],
    [-80.8, 'wild', 1.12, 48],
    [-87.5, 'flowering', 0.92, 49],
  ].forEach(([bx, bType, bScale, bSeed]) => {
    const b = buildRoadsideBushMesh(
      bType as 'wild' | 'flowering',
      bScale as number,
      bSeed as number
    );
    b.position.set(bx as number, -0.10, 1.28);
    grp.add(b);
  });

  // A6. JUST GYMNASIUM / AUDITORIUM (BLUE-ROOFED GREY & TAN-BRICK PILASTER HALL, -92 to -144, 01:14, 01:44-01:53, 03:03-03:11)
  addBrickFenceSpan(-144, -92, true);
  addCampusVergeGrassStrip(-144, -92, 1.85, 2.6);
  const a6Foliage: Array<[number, 'wild' | 'flowering' | 'sapling', number]> = [
    [-95.8, 'flowering', 1.05],
    [-102.0, 'wild', 1.1],
    [-109.2, 'flowering', 0.95],
    [-117.0, 'wild', 1.12],
    [-125.4, 'sapling', 1.15],
    [-132.6, 'flowering', 1.0],
    [-139.8, 'wild', 1.08],
  ];
  a6Foliage.forEach(([fx, fKind, fScale], idx) => {
    const fMesh = buildRoadsideBushMesh(fKind, fScale, 50 + idx);
    fMesh.position.set(fx, -0.10, fKind === 'sapling' ? 1.42 : 1.28);
    grp.add(fMesh);
  });

  const blueRoofBldg = new THREE.Group();
  blueRoofBldg.position.set(-118.0, 0.24, -8.2);
  const hallGreyMat = new THREE.MeshLambertMaterial({ color: 0xc2c8d0 });
  const hallBandMat = new THREE.MeshLambertMaterial({ color: 0x94a3b8 });
  const brBody = new THREE.Mesh(new THREE.BoxGeometry(49, 10.6, 13.0), hallGreyMat);
  brBody.position.y = 5.3;
  const brMidBand = new THREE.Mesh(new THREE.BoxGeometry(49.4, 0.75, 13.3), hallBandMat);
  brMidBand.position.y = 5.4;
  blueRoofBldg.add(brBody, brMidBand);

  // Tan-brick vertical pilasters + high louver windows along the facade (01:45, 01:51, 03:05)
  const tanBrickMat = new THREE.MeshLambertMaterial({ color: 0xc9966b });
  for (let px = -22.5; px <= 22.5; px += 6.4) {
    const pil = new THREE.Mesh(new THREE.BoxGeometry(0.85, 10.8, 13.4), tanBrickMat);
    pil.position.set(px, 5.4, 0.1);
    blueRoofBldg.add(pil);
    if (px < 22) {
      const winLouver = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.4, 0.22), darkVoidMat);
      winLouver.position.set(px + 3.2, 8.0, 6.56);
      blueRoofBldg.add(winLouver);
    }
  }
  const blueTinMat = new THREE.MeshLambertMaterial({
    map: createCorrugatedTinTexture('#1d4ed8', '#1e3a8a', 8, 2),
  });
  const pitchedRoofL = new THREE.Mesh(new THREE.BoxGeometry(50, 0.35, 7.8), blueTinMat);
  pitchedRoofL.position.set(0, 11.8, 3.3);
  pitchedRoofL.rotation.x = 0.28;
  const pitchedRoofR = new THREE.Mesh(new THREE.BoxGeometry(50, 0.35, 7.8), blueTinMat);
  pitchedRoofR.position.set(0, 11.8, -3.3);
  pitchedRoofR.rotation.x = -0.28;
  blueRoofBldg.add(pitchedRoofL, pitchedRoofR);
  grp.add(blueRoofBldg);

  // A7. GIANT 6-STORY RED-TERRACOTTA & WHITE GRID ACADEMIC BUILDING (-144 to -202, 03:15-03:20, 03:39-03:48, 04:05-04:14)
  addBrickFenceSpan(-202, -144);
  // Grass verge flanks either side of the Waiting Shed (-177.5..-186.5 stays worn bare dirt)
  addCampusVergeGrassStrip(-177.5, -144, 1.85, 2.55);
  addCampusVergeGrassStrip(-201.5, -186.5, 1.85, 2.55);
  const a7Foliage: Array<[number, 'wild' | 'flowering' | 'sapling', number]> = [
    [-147.8, 'flowering', 1.0],
    [-154.5, 'wild', 1.08],
    [-161.2, 'sapling', 0.96],
    [-168.4, 'flowering', 1.04],
    [-175.6, 'wild', 1.05],
    [-188.6, 'flowering', 0.98],
    [-194.8, 'wild', 1.12],
    [-200.4, 'sapling', 1.2],
  ];
  a7Foliage.forEach(([fx, fKind, fScale], idx) => {
    const fMesh = buildRoadsideBushMesh(fKind, fScale, 60 + idx);
    fMesh.position.set(fx, -0.10, fKind === 'sapling' ? 1.42 : 1.28);
    grp.add(fMesh);
  });

  const redAcadBldg = new THREE.Group();
  redAcadBldg.position.set(-173.0, 0.08, -9.2);
  const acadRedMat = new THREE.MeshLambertMaterial({ color: 0xb85240 });
  const acBoxMat = new THREE.MeshLambertMaterial({ color: 0xe5e7eb });
  const raMain = new THREE.Mesh(new THREE.BoxGeometry(54, 19.6, 13.5), acadRedMat);
  raMain.position.y = 9.8;
  redAcadBldg.add(raMain);
  for (let fl = 0; fl <= 6; fl++) {
    const fBand = new THREE.Mesh(new THREE.BoxGeometry(54.4, 0.36, 13.8), whiteConcrete);
    fBand.position.y = fl * 3.1 + 0.4;
    redAcadBldg.add(fBand);
    if (fl < 6) {
      for (let wx = -23.5; wx <= 23.5; wx += 4.7) {
        const win = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.85, 0.24), darkVoidMat);
        win.position.set(wx, fl * 3.1 + 1.85, 6.82);
        redAcadBldg.add(win);
        if (fl === 0 && Math.abs(wx) % 2 < 1.5) {
          const ac = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.52, 0.35), acBoxMat);
          ac.position.set(wx + 0.8, 3.05, 7.05);
          redAcadBldg.add(ac);
        }
      }
    }
  }
  const stairWing = new THREE.Mesh(new THREE.BoxGeometry(6.5, 20.4, 14.0), hallGreyMat);
  stairWing.position.set(-24.5, 10.2, 0.2);
  redAcadBldg.add(stairWing);
  grp.add(redAcadBldg);

  // Student waiting shed & red banner right at fence in front of 6-story red building (04:06 - 04:14)
  const waitShed = new THREE.Group();
  waitShed.position.set(-182, -0.10, 1.35);
  const wsRoof = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.14, 1.9), whiteConcrete);
  wsRoof.position.y = 2.65;
  const wsBanner = new THREE.Mesh(
    new THREE.PlaneGeometry(6.8, 0.85),
    new THREE.MeshBasicMaterial({
      map: createShopFacadeBannerTexture(
        'যবিপ্রবি শিক্ষার্থী যাত্রী ছাউনি',
        'বাসের জন্য অপেক্ষার নির্ধারিত স্থান',
        '#991b1b',
        '#fef08a',
        '#facc15'
      ),
    })
  );
  wsBanner.position.set(0, 2.25, 0.98);
  waitShed.add(wsRoof, wsBanner);
  grp.add(waitShed);

  // A8. SIDE-GATE DRIVEWAY GAP (-202 to -214) & YELLOW-BRICK 4-STORY WING (-214 to -252, 03:42-03:45)
  addBrickFenceSpan(-252, -214);
  addCampusVergeGrassStrip(-252, -214, 1.85, 2.45);
  const a8Foliage: Array<[number, 'wild' | 'flowering' | 'sapling', number]> = [
    [-216.5, 'sapling', 0.92],
    [-224.2, 'wild', 1.05],
    [-232.0, 'flowering', 0.95],
    [-240.5, 'wild', 1.08],
    [-248.5, 'wild', 1.0],
  ];
  a8Foliage.forEach(([fx, fKind, fScale], idx) => {
    const fMesh = buildRoadsideBushMesh(fKind, fScale, 72 + idx);
    fMesh.position.set(fx, -0.10, fKind === 'sapling' ? 1.4 : 1.28);
    grp.add(fMesh);
  });

  // Scatter 3D wild grass tuft clusters along the campus boundary grass verge for crisp silhouette relief
  for (let gx = -42; gx >= -250; gx -= 8.5) {
    if (gx > -186.5 && gx < -177.5) continue;
    if (gx > -214 && gx < -202) continue;
    const tuft = buildGrassTuftCluster(0.95 + (Math.abs(gx) % 3) * 0.14, Math.abs(Math.round(gx)));
    tuft.position.set(gx, -0.10, 1.85 + ((Math.abs(gx) % 5) - 2) * 0.18);
    grp.add(tuft);
  }

  const yellowBrickWing = new THREE.Group();
  yellowBrickWing.position.set(-232.0, 0.24, -8.8);
  const ybMat = new THREE.MeshLambertMaterial({ color: 0xd4a96a });
  const ybBody = new THREE.Mesh(new THREE.BoxGeometry(34, 13.8, 12.0), ybMat);
  ybBody.position.y = 6.9;
  const ybRoof = new THREE.Mesh(new THREE.BoxGeometry(34.8, 0.45, 12.6), blueTinMat);
  ybRoof.position.y = 14.0;
  yellowBrickWing.add(ybBody, ybRoof);
  for (let fl = 0; fl < 4; fl++) {
    for (let wx = -13; wx <= 13; wx += 4.3) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.7, 0.24), darkVoidMat);
      win.position.set(wx, fl * 3.1 + 2.0, 6.08);
      yellowBrickWing.add(win);
    }
  }
  grp.add(yellowBrickWing);

  // B1. Rightward White Horizontal-Louvered Wing (+11 to +20, 01:09, 01:14)
  const whiteLouverBox = new THREE.Mesh(new THREE.BoxGeometry(8.6, 3.6, 0.9), whiteConcrete);
  whiteLouverBox.position.set(15.5, 1.8, 0.35);
  grp.add(whiteLouverBox);
  for (let i = 0; i < 8; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.1, 0.16), louverMat);
    slat.position.set(15.5, 1.2 + i * 0.26, 0.85);
    grp.add(slat);
  }
  const welcomeBanner = new THREE.Mesh(
    new THREE.PlaneGeometry(5.6, 1.15),
    new THREE.MeshBasicMaterial({
      map: createShopFacadeBannerTexture(
        'স্বাগতম যবিপ্রবি ক্যাম্পাস',
        'উৎকর্ষ, গবেষণা ও উদ্ভাবন · যশোর-৭৪০৮',
        '#facc15',
        '#991b1b',
        '#15803d'
      ),
    })
  );
  welcomeBanner.position.set(15.5, 2.25, 0.96);
  grp.add(welcomeBanner);
  addOrangeCurb(15.5, 9.0);

  // B2. Rightward Second Blue-Mosaic Wall (+20 to +38, 01:13)
  const blueWallR = new THREE.Mesh(new THREE.BoxGeometry(18.0, 2.35, 0.55), blueMosaicMat);
  blueWallR.position.set(29.0, 1.25, 0.55);
  grp.add(blueWallR);
  [2.55, 2.9, 3.25].forEach((sy) => {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(18.0, 0.12, 0.24), whiteConcrete);
    slat.position.set(29.0, sy, 0.55);
    grp.add(slat);
  });
  [23.5, 29.0, 34.5].forEach((px) => {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.42, 3.55, 0.68), whiteConcrete);
    col.position.set(px, 1.85, 0.55);
    const planter = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.44, 0.65), whiteConcrete);
    planter.position.set(px + 2.1, 1.45, 0.95);
    const shrub = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.36, 0.45), shrubMat);
    shrub.position.set(px + 2.1, 1.78, 0.95);
    grp.add(col, planter, shrub);
  });
  addOrangeCurb(29.0, 18.2);

  // B3. Tall 5-Story Terracotta-Brick & Cream Multi-Story Building (+38 to +66, 00:09-00:12, 01:10-01:13)
  const tallTerracottaBldg = new THREE.Group();
  tallTerracottaBldg.position.set(51.5, 0.24, -4.6);
  const tCreamMat = new THREE.MeshLambertMaterial({ color: 0xe6d3bc });
  const tMain = new THREE.Mesh(new THREE.BoxGeometry(22.5, 16.5, 8.8), tCreamMat);
  tMain.position.set(0, 8.25, 0);
  const tStairTower = new THREE.Mesh(new THREE.BoxGeometry(5.6, 18.2, 9.2), tCreamMat);
  tStairTower.position.set(-9.2, 9.1, 0.2);
  tallTerracottaBldg.add(tMain, tStairTower);

  for (let fl = 1; fl <= 4; fl++) {
    const fy = fl * 3.35;
    const tBand = new THREE.Mesh(new THREE.BoxGeometry(17.5, 1.85, 0.45), brickMat);
    tBand.position.set(2.2, fy, 4.45);
    const winStrip = new THREE.Mesh(new THREE.BoxGeometry(15.2, 1.25, 0.2), darkVoidMat);
    winStrip.position.set(2.2, fy + 0.15, 4.65);
    tallTerracottaBldg.add(tBand, winStrip);
  }
  grp.add(tallTerracottaBldg);
  addOrangeCurb(51.5, 26.0);

  if (frontageAndOppositeOnly) {
    // Only keep hero opposite Shadhinota Shorok row; full campus & roads come from OSM GeoJSON
    buildShadhinotaOppositeRow(grp);
    scene.add(grp);
    return grp;
  }

  // Lush green campus ground extended to cover the full 252m frontage
  const lawn = new THREE.Mesh(
    new THREE.PlaneGeometry(360, 160),
    new THREE.MeshLambertMaterial({ color: 0x3b8c3e })
  );
  lawn.rotation.x = -Math.PI / 2;
  lawn.position.set(-90, 0.08, -76);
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

  // 3. ACADEMIC BUILDING COMPLEX (visible straight through the gate: orange & white facade!)
  const acadBrickMat = new THREE.MeshLambertMaterial({ map: createTerracottaWallTexture(2, 6) });
  const winDark = new THREE.MeshBasicMaterial({ color: 0x1e293b });
  const acadGrp = new THREE.Group();
  const acadBody = new THREE.Mesh(
    new THREE.BoxGeometry(15.5, 17.5, 11.5),
    new THREE.MeshLambertMaterial({ color: 0xf1f5f9 })
  );
  acadBody.position.y = 8.75;
  acadGrp.add(acadBody);
  const orangeFacadeMat = new THREE.MeshLambertMaterial({ color: 0xd97343 });
  for (let fl = 0; fl < 6; fl++) {
    const fy = 2.4 + fl * 2.55;
    const brickBand = new THREE.Mesh(new THREE.BoxGeometry(9.6, 1.85, 0.24), orangeFacadeMat);
    brickBand.position.set(-1.4, fy, 5.82);
    const winBay = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.65, 0.24), winDark);
    winBay.position.set(4.8, fy, 5.82);
    acadGrp.add(brickBand, winBay);
  }
  acadGrp.position.set(19.5, 0, -40);
  grp.add(acadGrp);
  addCampusLabel(grp, 'একাডেমিক ভবন', 19.5, 19.0, -34, 9.5, 1.8, 0, '#1e3a8a', '#ffffff');

  // Visible orange-and-white multi-story campus building directly behind gate right-wing (01:09, 01:14)
  const gateBackdropBldg = new THREE.Group();
  gateBackdropBldg.position.set(11.5, 0, -18.5);
  const gbHall = new THREE.Mesh(
    new THREE.BoxGeometry(14, 15.5, 8.5),
    new THREE.MeshLambertMaterial({ color: 0xf8fafc })
  );
  gbHall.position.y = 7.75;
  gateBackdropBldg.add(gbHall);
  for (let fl = 0; fl < 5; fl++) {
    const band = new THREE.Mesh(new THREE.BoxGeometry(14.3, 1.45, 8.7), orangeFacadeMat);
    band.position.y = 2.2 + fl * 2.85;
    gateBackdropBldg.add(band);
  }
  grp.add(gateBackdropBldg);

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

  // 10. BIOMEDICAL DEPT (set further back so -48..-66 Red Circle Monument opens to lawn!), TARAMON BIBI HALL & KAPOTAKKHO TOWER
  const bioBldg = new THREE.Mesh(
    new THREE.BoxGeometry(16, 9.5, 10),
    new THREE.MeshLambertMaterial({ color: 0xf1e8d9 })
  );
  bioBldg.position.set(-76, 4.75, -42);
  grp.add(bioBldg);
  addCampusLabel(grp, 'বায়োমেডিক্যাল ডিপার্টমেন্ট', -76, 10.6, -36.8, 10.5, 1.6, 0, '#1e3a8a', '#fef08a');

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

  // Campus trees (palms lining the gate entry road + krishnochura + green rain trees)
  const campusTrees: Array<[number, number, 'krishnochura' | 'raintree' | 'palm']> = [
    [-4.5, -10, 'palm'], [-4.5, -22, 'palm'], [-4.5, -34, 'palm'],
    [7.2, -16, 'palm'], [7.2, -32, 'palm'],
    [-8.5, -8, 'raintree'], [-5.5, -48, 'krishnochura'],
    [8.2, -52, 'krishnochura'], [10.0, -78, 'raintree'],
    [-18, -64, 'krishnochura'], [-34, -64, 'raintree'], [-54, -64, 'raintree'],
    [-84, -64, 'krishnochura'], [-118, -22, 'raintree'], [-118, -44, 'krishnochura'],
    [-118, -68, 'raintree'], [-82, -16, 'raintree'], [36, -12, 'krishnochura'],
    [42, -62, 'raintree'], [-62, -114, 'raintree'], [-22, -114, 'krishnochura'],
  ];

  campusTrees.forEach(([tx, tz, variant]) => {
    const tMesh = buildBangladeshiTreeMesh(variant, 1.0);
    tMesh.position.set(tx, 0.1, tz);
    grp.add(tMesh);
  });

  // Opposite side of Shadhinota Shorok (authentic buildings, shops, drains & green highway sign)
  buildShadhinotaOppositeRow(grp);

  grp.rotation.y = -Math.PI / 2;
  grp.position.set(ROAD_HALF_W + 5.2, 0, -34);
  scene.add(grp);

  return grp;
}

export interface AvatarLimbs {
  leftArm: THREE.Object3D;
  rightArm: THREE.Object3D;
  leftLeg: THREE.Object3D;
  rightLeg: THREE.Object3D;
}

const HUMAN_GEO_CACHE: Record<string, THREE.BufferGeometry> = {};
function cachedHumanGeo(key: string, create: () => THREE.BufferGeometry): THREE.BufferGeometry {
  let g = HUMAN_GEO_CACHE[key];
  if (!g) {
    g = create();
    HUMAN_GEO_CACHE[key] = g;
  }
  return g;
}

function buildHumanFigure(opts: {
  shirtColor: number;
  pantColor: number;
  skinColor: number;
  hairColor: number;
  shoeColor: number;
  isPlayer?: boolean;
  isJustStudent?: boolean;
  hasStick?: boolean;
  hairVariant?: number;
  scale?: number;
}): { group: THREE.Group; limbs: AvatarLimbs } {
  const grp = new THREE.Group();
  const skinMat = new THREE.MeshLambertMaterial({ color: opts.skinColor });
  const shirtMat = new THREE.MeshLambertMaterial({ color: opts.shirtColor });
  const pantMat = new THREE.MeshLambertMaterial({ color: opts.pantColor });
  const hairMat = new THREE.MeshLambertMaterial({ color: opts.hairColor });
  const shoeMat = new THREE.MeshLambertMaterial({ color: opts.shoeColor });
  const darkMat = new THREE.MeshLambertMaterial({ color: 0x0f172a });
  const soleMat = new THREE.MeshLambertMaterial({ color: 0xe2e8f0 });
  const beltMat = new THREE.MeshLambertMaterial({ color: 0x292524 });
  const buckleMat = new THREE.MeshLambertMaterial({ color: 0xd4d4d8 });
  const eyeWhiteMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });

  // Pelvis / hip base + belt (waistline at y ~ 0.80)
  const pelvis = new THREE.Mesh(
    cachedHumanGeo('pelvis', () => {
      const g = new THREE.CylinderGeometry(0.162, 0.174, 0.16, 12);
      g.scale(1.12, 1, 0.72);
      return g;
    }),
    pantMat
  );
  pelvis.position.y = 0.82;

  const belt = new THREE.Mesh(
    cachedHumanGeo('belt', () => {
      const g = new THREE.CylinderGeometry(0.168, 0.168, 0.048, 12);
      g.scale(1.12, 1, 0.73);
      return g;
    }),
    beltMat
  );
  belt.position.y = 0.895;

  const buckle = new THREE.Mesh(
    cachedHumanGeo('buckle', () => new THREE.BoxGeometry(0.055, 0.042, 0.025)),
    buckleMat
  );
  buckle.position.set(0, 0.895, -0.123);

  // Tapered athletic torso + shirt hem + collar
  const torso = new THREE.Mesh(
    cachedHumanGeo('torso', () => {
      const g = new THREE.CylinderGeometry(0.205, 0.162, 0.52, 12);
      g.scale(1.12, 1, 0.68);
      return g;
    }),
    shirtMat
  );
  torso.position.y = 1.16;

  const chestUpper = new THREE.Mesh(
    cachedHumanGeo('chest_upper', () => {
      const g = new THREE.SphereGeometry(0.205, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.52);
      g.scale(1.12, 0.42, 0.68);
      return g;
    }),
    shirtMat
  );
  chestUpper.position.y = 1.38;

  const collar = new THREE.Mesh(
    cachedHumanGeo('collar', () => {
      const g = new THREE.TorusGeometry(0.092, 0.024, 6, 12);
      g.rotateX(Math.PI / 2);
      g.scale(1.02, 1, 0.92);
      return g;
    }),
    opts.isPlayer ? new THREE.MeshLambertMaterial({ color: 0xe2e8f0 }) : shirtMat
  );
  collar.position.set(0, 1.445, 0.005);

  const placket = new THREE.Mesh(
    cachedHumanGeo('placket', () => new THREE.BoxGeometry(0.042, 0.24, 0.02)),
    opts.isPlayer ? new THREE.MeshLambertMaterial({ color: 0xe2e8f0 }) : darkMat
  );
  placket.position.set(0, 1.29, -0.128);
  if (!opts.isPlayer) {
    placket.scale.set(0.65, 0.75, 0.7);
  }

  grp.add(pelvis, belt, buckle, torso, chestUpper, collar, placket);

  // Draped Bangladeshi checkered Gamcha for the player avatar
  if (opts.isPlayer) {
    const gamchaRed = new THREE.MeshLambertMaterial({ color: 0xdc2626 });
    const gamchaCream = new THREE.MeshLambertMaterial({ color: 0xfef3c7 });
    const gamchaDrape = new THREE.Mesh(
      cachedHumanGeo('gamcha_drape', () => {
        const g = new THREE.TorusGeometry(0.135, 0.036, 7, 14, Math.PI * 1.45);
        g.rotateX(Math.PI * 0.5);
        g.rotateZ(-Math.PI * 0.22);
        return g;
      }),
      gamchaRed
    );
    gamchaDrape.position.set(0.01, 1.445, 0.01);

    const gamchaFront = new THREE.Mesh(
      cachedHumanGeo('gamcha_tail', () => new THREE.BoxGeometry(0.088, 0.34, 0.034)),
      gamchaRed
    );
    gamchaFront.position.set(-0.11, 1.27, -0.122);
    gamchaFront.rotation.z = 0.08;
    gamchaFront.rotation.x = -0.06;

    const gamchaStripeF = new THREE.Mesh(
      cachedHumanGeo('gamcha_stripe', () => new THREE.BoxGeometry(0.092, 0.045, 0.038)),
      gamchaCream
    );
    gamchaStripeF.position.set(-0.12, 1.15, -0.118);
    gamchaStripeF.rotation.z = 0.08;

    const gamchaBack = new THREE.Mesh(
      cachedHumanGeo('gamcha_back', () => new THREE.BoxGeometry(0.11, 0.28, 0.034)),
      gamchaRed
    );
    gamchaBack.position.set(0.08, 1.30, 0.128);
    gamchaBack.rotation.z = -0.08;

    const gamchaStripeB = new THREE.Mesh(
      cachedHumanGeo('gamcha_stripe_b', () => new THREE.BoxGeometry(0.114, 0.045, 0.038)),
      gamchaCream
    );
    gamchaStripeB.position.set(0.09, 1.21, 0.126);
    gamchaStripeB.rotation.z = -0.08;

    grp.add(gamchaDrape, gamchaFront, gamchaStripeF, gamchaBack, gamchaStripeB);
  }

  // Neck + Sculpted oval head + ears + nose + eyes + brows + hair/cap
  const neck = new THREE.Mesh(
    cachedHumanGeo('neck', () => new THREE.CylinderGeometry(0.058, 0.068, 0.12, 8)),
    skinMat
  );
  neck.position.set(0, 1.47, 0);

  const head = new THREE.Mesh(
    cachedHumanGeo('head', () => {
      const g = new THREE.SphereGeometry(0.148, 12, 10);
      g.scale(0.92, 1.08, 0.98);
      return g;
    }),
    skinMat
  );
  head.position.set(0, 1.635, -0.005);

  const earGeo = cachedHumanGeo('ear', () => {
    const g = new THREE.SphereGeometry(0.034, 7, 6);
    g.scale(0.55, 1.05, 0.78);
    return g;
  });
  const earL = new THREE.Mesh(earGeo, skinMat);
  earL.position.set(-0.138, 1.63, 0.005);
  const earR = new THREE.Mesh(earGeo, skinMat);
  earR.position.set(0.138, 1.63, 0.005);

  const nose = new THREE.Mesh(
    cachedHumanGeo('nose', () => new THREE.BoxGeometry(0.028, 0.046, 0.038)),
    skinMat
  );
  nose.position.set(0, 1.622, -0.148);
  nose.rotation.x = 0.14;

  const eyeGeo = cachedHumanGeo('eye', () => new THREE.SphereGeometry(0.017, 6, 5));
  const pupilGeo = cachedHumanGeo('pupil', () => new THREE.SphereGeometry(0.010, 6, 5));
  const browGeo = cachedHumanGeo('brow', () => new THREE.BoxGeometry(0.04, 0.011, 0.016));
  [-0.048, 0.048].forEach((ex) => {
    const eye = new THREE.Mesh(eyeGeo, eyeWhiteMat);
    eye.position.set(ex, 1.652, -0.132);
    const pupil = new THREE.Mesh(pupilGeo, darkMat);
    pupil.position.set(ex, 1.652, -0.144);
    const brow = new THREE.Mesh(browGeo, hairMat);
    brow.position.set(ex, 1.678, -0.136);
    grp.add(eye, pupil, brow);
  });

  // Layered hair crown + back nape + sideburns (clean silhouette from behind!)
  const variant = opts.hairVariant ?? 0;
  const hairTop = new THREE.Mesh(
    cachedHumanGeo('hair_top', () => {
      const g = new THREE.SphereGeometry(0.156, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.56);
      g.scale(0.94, 1.08, 1.0);
      return g;
    }),
    hairMat
  );
  hairTop.position.set(0, 1.652, 0.004);
  hairTop.rotation.x = 0.12;

  const hairBack = new THREE.Mesh(
    cachedHumanGeo('hair_back', () => {
      const g = new THREE.CylinderGeometry(0.132, 0.114, 0.12, 10, 1, false, -Math.PI * 0.42, Math.PI * 0.84);
      g.rotateY(Math.PI);
      return g;
    }),
    hairMat
  );
  hairBack.position.set(0, 1.595, 0.012);

  grp.add(neck, head, earL, earR, nose, hairTop, hairBack);

  if (variant === 1 && !opts.isPlayer) {
    // Cap / visor cap
    const capDome = new THREE.Mesh(
      cachedHumanGeo('cap_dome', () => {
        const g = new THREE.SphereGeometry(0.16, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.52);
        g.scale(0.96, 0.98, 1.03);
        return g;
      }),
      new THREE.MeshLambertMaterial({ color: 0x1e3a8a })
    );
    capDome.position.set(0, 1.662, 0);
    const capBrim = new THREE.Mesh(
      cachedHumanGeo('cap_brim', () => {
        const g = new THREE.CylinderGeometry(0.15, 0.16, 0.02, 10, 1, false, -Math.PI * 0.35, Math.PI * 0.7);
        g.rotateY(Math.PI);
        return g;
      }),
      new THREE.MeshLambertMaterial({ color: 0x172554 })
    );
    capBrim.position.set(0, 1.685, -0.095);
    capBrim.rotation.x = 0.14;
    grp.add(capDome, capBrim);
  } else if (variant === 2 && !opts.isPlayer) {
    // Traditional white Tupi
    const tupi = new THREE.Mesh(
      cachedHumanGeo('tupi', () => new THREE.CylinderGeometry(0.132, 0.148, 0.095, 12)),
      new THREE.MeshLambertMaterial({ color: 0xf8fafc })
    );
    tupi.position.set(0, 1.74, 0.005);
    grp.add(tupi);
  }

  // Shoulder-pivoted articulated arms (pivot at y = 1.38)
  const shoulderGeo = cachedHumanGeo('shoulder', () => new THREE.SphereGeometry(0.072, 8, 8));
  const sleeveGeo = cachedHumanGeo('sleeve', () => new THREE.CylinderGeometry(0.064, 0.058, 0.19, 8));
  const forearmGeo = cachedHumanGeo('forearm', () => new THREE.CylinderGeometry(0.050, 0.039, 0.33, 8));
  const handGeo = cachedHumanGeo('hand', () => {
    const g = new THREE.SphereGeometry(0.041, 7, 6);
    g.scale(0.82, 1.15, 0.92);
    return g;
  });

  const buildArm = (side: -1 | 1): THREE.Group => {
    const armPivot = new THREE.Group();
    armPivot.position.set(side * 0.245, 1.38, 0);

    const shoulder = new THREE.Mesh(shoulderGeo, shirtMat);
    const sleeve = new THREE.Mesh(sleeveGeo, shirtMat);
    sleeve.position.y = -0.085;
    sleeve.rotation.z = side * -0.06;

    const forearm = new THREE.Mesh(forearmGeo, skinMat);
    forearm.position.set(side * 0.012, -0.295, -0.02);
    forearm.rotation.x = 0.1;

    const hand = new THREE.Mesh(handGeo, skinMat);
    hand.position.set(side * 0.012, -0.47, -0.038);

    armPivot.add(shoulder, sleeve, forearm, hand);
    return armPivot;
  };

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  // Hip-pivoted articulated legs (pivot at y = 0.78, ground at y = 0)
  const hipCapGeo = cachedHumanGeo('hip_cap', () => new THREE.SphereGeometry(0.082, 8, 7));
  const thighGeo = cachedHumanGeo('thigh', () => new THREE.CylinderGeometry(0.084, 0.070, 0.38, 8));
  const shinGeo = cachedHumanGeo('shin', () => new THREE.CylinderGeometry(0.067, 0.052, 0.35, 8));
  const shoeGeo = cachedHumanGeo('shoe', () => new THREE.BoxGeometry(0.098, 0.068, 0.195));
  const soleGeo = cachedHumanGeo('sole', () => new THREE.BoxGeometry(0.102, 0.022, 0.20));

  const buildLeg = (side: -1 | 1): THREE.Group => {
    const legPivot = new THREE.Group();
    legPivot.position.set(side * 0.105, 0.78, 0);

    const hipCap = new THREE.Mesh(hipCapGeo, pantMat);
    const thigh = new THREE.Mesh(thighGeo, pantMat);
    thigh.position.y = -0.18;

    const shin = new THREE.Mesh(shinGeo, pantMat);
    shin.position.y = -0.51;

    const shoe = new THREE.Mesh(shoeGeo, shoeMat);
    shoe.position.set(0, -0.725, -0.038);

    const sole = new THREE.Mesh(soleGeo, soleMat);
    sole.position.set(0, -0.768, -0.038);

    legPivot.add(hipCap, thigh, shin, shoe, sole);
    return legPivot;
  };

  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

  grp.add(leftArm, rightArm, leftLeg, rightLeg);

  if (opts.isJustStudent) {
    const packCols = [0x0f172a, 0x1e3a8a, 0x7f1d1d, 0x14532d];
    const packCol = packCols[opts.shirtColor % packCols.length];
    const packMat = new THREE.MeshLambertMaterial({ color: packCol });
    const backpack = new THREE.Mesh(
      cachedHumanGeo('backpack', () => new THREE.BoxGeometry(0.32, 0.42, 0.15)),
      packMat
    );
    backpack.position.set(0, 1.17, 0.19);
    const packTop = new THREE.Mesh(
      cachedHumanGeo('backpack_top', () => {
        const g = new THREE.CylinderGeometry(0.14, 0.15, 0.32, 8);
        g.rotateZ(Math.PI / 2);
        g.scale(1, 0.65, 0.5);
        return g;
      }),
      packMat
    );
    packTop.position.set(0, 1.38, 0.185);
    const idStrap = new THREE.Mesh(
      cachedHumanGeo('id_strap', () => new THREE.BoxGeometry(0.045, 0.22, 0.02)),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    );
    idStrap.position.set(0, 1.25, -0.135);
    const idCard = new THREE.Mesh(
      cachedHumanGeo('id_card', () => new THREE.BoxGeometry(0.075, 0.105, 0.02)),
      new THREE.MeshBasicMaterial({ color: 0xf8fafc })
    );
    idCard.position.set(0, 1.12, -0.138);
    grp.add(backpack, packTop, idStrap, idCard);
  }

  if (opts.hasStick) {
    const stick = new THREE.Mesh(
      cachedHumanGeo('stick', () => new THREE.CylinderGeometry(0.022, 0.024, 0.96, 6)),
      new THREE.MeshLambertMaterial({ color: 0x78350f })
    );
    stick.position.set(0.01, -0.46, -0.25);
    stick.rotation.x = Math.PI * 0.44;
    rightArm.add(stick);
  }

  if (opts.scale && opts.scale !== 1) {
    grp.scale.setScalar(opts.scale);
  }

  const limbs: AvatarLimbs = { leftArm, rightArm, leftLeg, rightLeg };
  grp.userData.limbs = limbs;
  return { group: grp, limbs };
}

export function buildPlayerAvatar(scene: THREE.Scene): { avatar: THREE.Group; limbs: AvatarLimbs } {
  const { group: avatar, limbs } = buildHumanFigure({
    shirtColor: 0xf8fafc,
    pantColor: 0x1e293b,
    skinColor: 0x8d5524,
    hairColor: 0x111827,
    shoeColor: 0x27272a,
    isPlayer: true,
    hairVariant: 0,
  });
  avatar.visible = false;
  scene.add(avatar);
  return { avatar, limbs };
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
  tagDamagePart(sideL, 'side_left');
  const sideR = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.72, 1.35, 2, 3, 5), sideMat);
  sideR.position.set(0.72, 0.95, 0.5);
  sideR.userData.deformable = true;
  tagDamagePart(sideR, 'side_right');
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
  tagDamagePart(backrest, 'rickshaw_back');
  playerGroup.add(seat, backrest);

  // Curved collapsible rickshaw hood pivoted behind passenger backrest
  const hoodPivot = new THREE.Group();
  hoodPivot.position.set(0, 1.38, 1.05);
  const hoodTex = createRickshawHoodTexture();
  const hoodMat = new THREE.MeshLambertMaterial({ map: hoodTex });
  const hoodProfile: Array<[number, number]> = [
    [-1.18, 0.72],
    [-1.08, 0.85],
    [-0.56, 0.90],
    [-0.08, 0.87],
    [0.16, 0.58],
    [0.18, -0.14],
    [0.08, -0.14],
    [0.05, 0.56],
    [-0.12, 0.76],
    [-1.14, 0.64],
  ];
  const hoodShell = addExtrudedBody(hoodProfile, 1.54, hoodMat, 0.04, 0.03);
  hoodShell.userData.deformable = true;
  const backArt = new THREE.Mesh(
    createCurvedFasciaGeo(1.44, 1.38, 0.03, 0.04, 8, 3),
    new THREE.MeshBasicMaterial({ map: createRickshawBackArtTexture() })
  );
  backArt.position.set(0, 0.04, 0.225);
  backArt.userData.deformable = true;
  hoodPivot.add(hoodShell, backArt);
  tagDamagePart(hoodPivot, 'rickshaw_hood');
  playerGroup.add(hoodPivot);

  // Curved mudguard arches over rear rickshaw wheels
  [-0.76, 0.76].forEach((mx) => {
    const mudguard = new THREE.Mesh(
      new THREE.CylinderGeometry(0.49, 0.49, 0.18, 12, 1, true, 0, Math.PI),
      new THREE.MeshLambertMaterial({ color: 0x1e40af, side: THREE.DoubleSide })
    );
    mudguard.rotation.z = Math.PI / 2;
    mudguard.position.set(mx, 0.48, 0.58);
    playerGroup.add(mudguard);
  });

  // Front steering fork, handlebar & rounded headlight nacelle pivoted at fork crown
  const handlePivot = new THREE.Group();
  handlePivot.position.set(0, 0.92, -1.05);
  const fork = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.05, 1.15, 8),
    new THREE.MeshLambertMaterial({ color: 0xe2e8f0 })
  );
  fork.position.set(0, 0, 0);
  fork.rotation.x = 0.24;
  handlePivot.add(fork);

  const handlebar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.035, 0.035, 0.95, 8),
    new THREE.MeshLambertMaterial({ color: 0xcbd5e1 })
  );
  handlebar.rotation.z = Math.PI / 2;
  handlebar.position.set(0, 0.5, 0.13);
  handlePivot.add(handlebar);

  const headBox = new THREE.Mesh(
    new THREE.CylinderGeometry(0.15, 0.17, 0.24, 12),
    new THREE.MeshLambertMaterial({ color: 0xf8fafc })
  );
  headBox.rotation.x = Math.PI / 2;
  headBox.position.set(0, 0.26, -0.11);
  headBox.userData.deformable = true;
  handlePivot.add(headBox);

  const headLens = new THREE.Mesh(
    new THREE.CircleGeometry(0.13, 14),
    new THREE.MeshBasicMaterial({ color: 0xfef08a })
  );
  headLens.position.set(0, 0.26, -0.235);
  headLens.rotation.y = Math.PI;
  headLens.userData.isHeadlight = true;
  headLens.userData.lightSide = 0;
  handlePivot.add(headLens);
  tagDamagePart(handlePivot, 'rickshaw_handle');
  playerGroup.add(handlePivot);

  const playerDriverGroup = new THREE.Group();
  playerDriverGroup.userData.isRider = true;
  const driverRig = buildHumanFigure({
    shirtColor: 0xf8fafc,
    pantColor: 0x1e293b,
    skinColor: 0x8d5524,
    hairColor: 0x111827,
    shoeColor: 0x27272a,
    isPlayer: true,
    hairVariant: 0,
  });
  driverRig.group.position.set(0, 0.28, -0.34);
  driverRig.limbs.leftArm.rotation.x = 0.85;
  driverRig.limbs.rightArm.rotation.x = 0.85;
  driverRig.limbs.leftLeg.rotation.x = 1.05;
  driverRig.limbs.rightLeg.rotation.x = 1.05;
  playerDriverGroup.add(driverRig.group);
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
  headlightBeam.userData.isLightBeam = true;
  playerGroup.add(headlightBeam);

  // Tight 2-part compound hull matching visible rickshaw silhouette (narrow front, wider rear cabin)
  playerGroup.userData.wheels = playerWheels;
  playerGroup.userData.hulls = [
    { offsetX: 0, offsetZ: 0.54, halfW: 0.76, halfL: 0.70 },
    { offsetX: 0, offsetZ: -0.72, halfW: 0.30, halfL: 0.56 },
  ] satisfies SubHull[];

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
  const glassMat = new THREE.MeshLambertMaterial({
    color: 0x1e293b,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
  });
  const creamMat = new THREE.MeshLambertMaterial({ color: 0xfef3c7 });
  const orangeMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });

  const doorZMin = -3.96;
  const doorZMax = -3.16;
  const doorSillY = 0.62;
  const doorTopY = 2.66;
  buildHollowSingleBusShell(
    g,
    2.65,
    0.545,
    3.095,
    0.96,
    1.52,
    1.98,
    2.02,
    2.94,
    -4.3,
    4.3,
    doorZMin,
    doorZMax,
    doorSillY,
    doorTopY,
    blueMat,
    darkMat
  );
  addBusCabinInterior(g, 'blue', 2.65, 0.96, 1.98, 2.94, -4.3, 4.3, doorZMax);

  const sideTex = createJustBlueBusSideTexture();
  const sideMat = new THREE.MeshBasicMaterial({ map: sideTex });
  const leftSide = cropSidePlaneBehindDoor(8.4, 1.35, -4.2, 4.2, doorZMax, sideMat, -1.34, 1.25);
  const rightSide = new THREE.Mesh(new THREE.PlaneGeometry(8.4, 1.35, 10, 3), sideMat);
  rightSide.position.set(1.34, 1.25, 0);
  rightSide.rotation.y = Math.PI / 2;
  rightSide.userData.deformable = true;
  g.add(leftSide, rightSide);

  const rightBayBounds = [-4.12, -2.85, -1.5, -0.15, 1.2, 2.55, 4.12];
  for (let bi = 0; bi < rightBayBounds.length - 1; bi++) {
    const z0 = rightBayBounds[bi] + 0.03;
    const z1 = rightBayBounds[bi + 1] - 0.03;
    const bayLen = z1 - z0;
    const midZ = (z0 + z1) * 0.5;
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(bayLen, 0.92), glassMat);
    pane.position.set(1.335, 2.48, midZ);
    pane.rotation.y = Math.PI / 2;
    tagDamagePart(pane, 'glass_right', {
      glassW: bayLen,
      glassH: 0.92,
      glassSide: 1,
      isPlaneGlass: true,
      winIndex: bi,
      paneZ: midZ,
    });
    g.add(pane);
  }

  const leftBayBounds = [doorZMax + 0.05, -1.6, -0.2, 1.2, 2.55, 4.12];
  for (let bi = 0; bi < leftBayBounds.length - 1; bi++) {
    const z0 = leftBayBounds[bi] + 0.03;
    const z1 = leftBayBounds[bi + 1] - 0.03;
    const bayLen = z1 - z0;
    const midZ = (z0 + z1) * 0.5;
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(bayLen, 0.92), glassMat);
    pane.position.set(-1.335, 2.48, midZ);
    pane.rotation.y = -Math.PI / 2;
    tagDamagePart(pane, 'glass_left', {
      glassW: bayLen,
      glassH: 0.92,
      glassSide: -1,
      isPlaneGlass: true,
      winIndex: bi,
      paneZ: midZ,
    });
    g.add(pane);
  }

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
  tagDamagePart(doorSpec.pivot, 'bus_door');
  if (doorSpec.pivot2) tagDamagePart(doorSpec.pivot2, 'bus_door');
  g.userData.doors = [doorSpec];
  g.userData.doorOpen = 0;
  g.userData.doorTarget = 0;

  const frontGlass = new THREE.Mesh(
    createCurvedFasciaGeo(2.42, 1.48, 0.04, 0.06, 10, 3),
    new THREE.MeshBasicMaterial({
      map: createJustBlueBusWindshieldTexture(busName),
      transparent: true,
      side: THREE.DoubleSide,
    })
  );
  frontGlass.position.set(0, 2.26, -4.29);
  frontGlass.rotation.order = 'YXZ';
  frontGlass.rotation.y = Math.PI;
  frontGlass.rotation.x = -0.06;
  tagDamagePart(frontGlass, 'glass_front', {
    glassW: 2.42,
    glassH: 1.48,
    isPlaneGlass: true,
    isMainWindshield: true,
    useParentGeoForOverlay: true,
  });
  g.add(frontGlass);

  const grille = new THREE.Mesh(
    createCurvedBumperGeo(1.45, 0.42, 0.1, 0.03, 0.04, 0.015, 8),
    darkMat
  );
  grille.rotation.y = Math.PI;
  grille.position.set(0, 1.05, -4.32);
  grille.userData.deformable = true;
  tagDamagePart(grille, 'grille');
  const blueBumper = new THREE.Mesh(
    createCurvedBumperGeo(2.68, 0.3, 0.18, 0.04, 0.12, 0.025, 12),
    darkMat
  );
  blueBumper.rotation.y = Math.PI;
  blueBumper.position.set(0, 0.68, -4.32);
  blueBumper.userData.deformable = true;
  tagDamagePart(blueBumper, 'bumper_front');
  g.add(grille, blueBumper);

  [-0.96, 0.96].forEach((hx) => {
    const side = hx < 0 ? -1 : 1;
    const hl = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.18, 0.1),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    hl.position.set(hx, 1.08, -4.31);
    hl.rotation.y = side * -0.1;
    hl.userData.isHeadlight = true;
    hl.userData.lightSide = side;
    const fog = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.12, 0.1), orangeMat);
    fog.position.set(hx, 0.78, -4.31);
    fog.rotation.y = side * -0.1;
    g.add(hl, fog);

    const mirrorGrp = new THREE.Group();
    mirrorGrp.position.set(hx * 1.45, 2.88, -4.22);
    const mirrorArm = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.08), blueMat);
    const mirrorHead = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.48, 8), creamMat);
    mirrorHead.position.set(side * 0.18, -0.22, -0.09);
    const mirrorInd = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.08, 0.09, 8), orangeMat);
    mirrorInd.position.set(side * 0.18, -0.5, -0.09);
    mirrorGrp.add(mirrorArm, mirrorHead, mirrorInd);
    tagDamagePart(mirrorGrp, side < 0 ? 'mirror_left' : 'mirror_right');
    g.add(mirrorGrp);
  });

  const tlMat = new THREE.MeshBasicMaterial({ map: getCarTaillightTexture() });
  [-0.96, 0.96].forEach((hx) => {
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 0.08), tlMat.clone());
    tl.position.set(hx, 1.15, 4.29);
    tl.rotation.y = hx < 0 ? -0.1 : 0.1;
    tl.userData.isTaillight = true;
    tl.userData.lightSide = hx < 0 ? -1 : 1;
    g.add(tl);
  });
  const rearWin = new THREE.Mesh(
    createCurvedFasciaGeo(2.15, 0.78, 0.03, 0.05, 10, 3),
    glassMat
  );
  rearWin.position.set(0, 2.42, 4.305);
  tagDamagePart(rearWin, 'glass_rear', {
    glassW: 2.15,
    glassH: 0.78,
    isPlaneGlass: true,
    useParentGeoForOverlay: true,
  });
  const rearHatchPivot = new THREE.Group();
  rearHatchPivot.position.set(0, 1.56, 4.31);
  const rearHatch = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.76, 0.08), blueMat);
  rearHatch.position.set(0, -0.38, 0.01);
  const rearHatchGrill = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.36, 0.09), darkMat);
  rearHatchGrill.position.set(0, -0.42, 0.02);
  rearHatchPivot.add(rearHatch, rearHatchGrill);
  tagDamagePart(rearHatchPivot, 'trunk', { openDir: -1 });
  g.add(rearWin, rearHatchPivot);

  const wheels: THREE.Group[] = [];
  [[-1.2, -2.55], [1.2, -2.55], [-1.22, 2.35], [1.22, 2.35]].forEach(([wx, wz]) => {
    addBusWheelArchFlare(g, wx < 0 ? -1.33 : 1.33, 0.55, wz, 0.55, darkMat);
    const w = buildVehicleWheel(0.55, 0.32);
    w.position.set(wx, 0.55, wz);
    w.userData.isWheel = true;
    g.add(w);
    wheels.push(w);
  });
  g.userData.wheels = wheels;
  g.userData.hulls = [{ offsetX: 0, offsetZ: 0, halfW: 1.33, halfL: 4.30 }] satisfies SubHull[];

  return g;
}

export function buildJustDoubleDeckerBus(busName = 'সূর্যমুখী'): THREE.Group {
  const g = new THREE.Group();
  const redMat = new THREE.MeshLambertMaterial({ color: 0xb91c1c });
  const darkMat = new THREE.MeshLambertMaterial({ color: 0x111827 });
  const glassMat = new THREE.MeshLambertMaterial({
    color: 0x1e293b,
    transparent: true,
    opacity: 0.7,
    side: THREE.DoubleSide,
  });
  const silverMat = new THREE.MeshLambertMaterial({ color: 0xd1d5db });

  const width = 2.75;
  const halfW = width * 0.5;
  const frontZ = -4.45;
  const rearZ = 4.45;
  const totalLen = rearZ - frontZ;
  const doorZMin = -4.12;
  const doorZMax = -3.32;
  const doorSillY = 0.62;
  const doorTopY = 2.66;
  const lowerFloorY = 0.96;
  const upperFloorY = 2.84;

  // Hollow 2-deck body shell
  buildSegmentedBusBody(g, width, 0.545, lowerFloorY, frontZ, rearZ, doorZMin, doorZMax, doorSillY, lowerFloorY, redMat);
  const wallT = 0.11;
  const lowCowl = new THREE.Mesh(new THREE.BoxGeometry(width, 0.5, 0.22, 6, 2, 2), redMat);
  lowCowl.position.set(0, lowerFloorY + 0.25, frontZ + 0.11);
  lowCowl.userData.deformable = true;
  const lowRear = new THREE.Mesh(new THREE.BoxGeometry(width, 0.78, 0.24, 4, 2, 1), redMat);
  lowRear.position.set(0, lowerFloorY + 0.39, rearZ - 0.12);
  lowRear.userData.deformable = true;
  const lowRight = new THREE.Mesh(new THREE.BoxGeometry(wallT, 0.74, totalLen, 1, 2, 8), redMat);
  lowRight.position.set(halfW - wallT * 0.5, lowerFloorY + 0.37, 0);
  lowRight.userData.deformable = true;
  const lowLeftRear = new THREE.Mesh(new THREE.BoxGeometry(wallT, 0.74, rearZ - doorZMax, 1, 2, 6), redMat);
  lowLeftRear.position.set(-halfW + wallT * 0.5, lowerFloorY + 0.37, (doorZMax + rearZ) * 0.5);
  lowLeftRear.userData.deformable = true;

  const midDeckSlab = new THREE.Mesh(new THREE.BoxGeometry(width, 0.22, totalLen, 4, 1, 8), redMat);
  midDeckSlab.position.set(0, 2.75, 0);
  const frontFascia = new THREE.Mesh(new THREE.BoxGeometry(width, 0.88, 0.24, 6, 2, 2), redMat);
  frontFascia.position.set(0, 3.08, frontZ + 0.12);
  frontFascia.userData.deformable = true;

  const upRear = new THREE.Mesh(new THREE.BoxGeometry(width, 0.7, 0.24, 4, 2, 1), redMat);
  upRear.position.set(0, upperFloorY + 0.35, rearZ - 0.12);
  upRear.userData.deformable = true;
  const upSkirt = new THREE.Mesh(new THREE.BoxGeometry(wallT, 0.68, totalLen, 1, 2, 8), redMat);
  upSkirt.position.set(halfW - wallT * 0.5, upperFloorY + 0.34, 0);
  const upSkirtL = new THREE.Mesh(new THREE.BoxGeometry(wallT, 0.68, totalLen, 1, 2, 8), redMat);
  upSkirtL.position.set(-halfW + wallT * 0.5, upperFloorY + 0.34, 0);
  const roofSlab = new THREE.Mesh(
    createCurvedRoofGeo(width, 0.25, totalLen, 0.13, 0.05, 0.07, 0.14, 12, 10),
    redMat
  );
  roofSlab.position.set(0, 4.57, 0);
  roofSlab.userData.deformable = true;

  g.add(lowCowl, lowRear, lowRight, lowLeftRear, midDeckSlab, frontFascia, upRear, upSkirt, upSkirtL, roofSlab);

  [-1, 1].forEach((side) => {
    const px = side * (halfW - 0.085);
    const lowA = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 1.2, 8), redMat);
    lowA.position.set(px, 2.06, frontZ + 0.1);
    lowA.userData.deformable = true;
    const upA = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.09, 1.0, 8), redMat);
    upA.position.set(px, 3.98, frontZ + 0.1);
    const rearP = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.105, 2.75, 8), redMat);
    rearP.position.set(px, 3.1, rearZ - 0.11);
    g.add(lowA, upA, rearP);
  });

  // Lower deck & Upper deck interiors
  addBusCabinInterior(g, 'dd', width, lowerFloorY, 1.72, 2.64, frontZ, rearZ, doorZMax);
  const upperIntGrp = new THREE.Group();
  const upFloorMat = new THREE.MeshLambertMaterial({ map: getInteriorFloorTexture('rubber_bus') });
  const upWallMat = new THREE.MeshLambertMaterial({ map: getBusInteriorWallTexture('dd') });
  const upSeatMat = new THREE.MeshLambertMaterial({ map: getBusSeatFabricTexture('dd') });
  const upFloor = new THREE.Mesh(new THREE.BoxGeometry(width - 0.24, 0.04, totalLen - 0.45), upFloorMat);
  upFloor.position.set(0, upperFloorY + 0.01, 0);
  const upFrontRail = new THREE.Mesh(new THREE.BoxGeometry(width - 0.32, 0.56, 0.08), upWallMat);
  upFrontRail.position.set(0, upperFloorY + 0.32, frontZ + 0.34);
  const upCeiling = new THREE.Mesh(
    new THREE.PlaneGeometry(width - 0.24, totalLen - 0.45),
    new THREE.MeshLambertMaterial({ color: 0xe2e8f0 })
  );
  upCeiling.position.set(0, 4.43, 0);
  upCeiling.rotation.x = Math.PI / 2;
  upperIntGrp.add(upFloor, upFrontRail, upCeiling);
  addBusDeckSeats(upperIntGrp, upSeatMat, darkMat, upperFloorY, frontZ + 0.85, rearZ - 1.25, 0.86, halfW, true);
  markInterior(upperIntGrp);
  g.add(upperIntGrp);

  const sideTex = createJustDoubleDeckerSideTexture();
  const sideMat = new THREE.MeshBasicMaterial({ map: sideTex, transparent: true, alphaTest: 0.35 });
  const leftSide = cropSidePlaneBehindDoor(8.8, 3.95, -4.4, 4.4, doorZMax, sideMat, -1.39, 2.65);
  const rightSide = new THREE.Mesh(new THREE.PlaneGeometry(8.8, 3.95, 10, 5), sideMat);
  rightSide.position.set(1.39, 2.65, 0);
  rightSide.rotation.y = Math.PI / 2;
  rightSide.userData.deformable = true;
  g.add(leftSide, rightSide);

  // Individual breakable lower & upper side window bays behind the cutout livery
  ([-1, 1] as const).forEach((side) => {
    const gx = side * (halfW - 0.01);
    const dp = side < 0 ? 'glass_left' : 'glass_right';
    const rotY = side > 0 ? Math.PI / 2 : -Math.PI / 2;

    const lowBounds = side < 0
      ? [-2.95, -1.65, -0.35, 0.95, 2.25, 3.55]
      : [-3.1, -1.86, -0.62, 0.62, 1.86, 3.1];
    for (let bi = 0; bi < lowBounds.length - 1; bi++) {
      const z0 = lowBounds[bi] + 0.03;
      const z1 = lowBounds[bi + 1] - 0.03;
      const bayLen = z1 - z0;
      const midZ = (z0 + z1) * 0.5;
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(bayLen, 0.82), glassMat);
      pane.position.set(gx, 2.13, midZ);
      pane.rotation.y = rotY;
      tagDamagePart(pane, dp, {
        glassW: bayLen,
        glassH: 0.82,
        glassSide: side,
        isPlaneGlass: true,
        winIndex: bi,
        paneZ: midZ,
        isUpperDeck: false,
      });
      g.add(pane);
    }

    const upBounds = side < 0
      ? [-3.25, -1.78, -0.31, 1.16, 2.63, 4.1]
      : [-4.1, -2.73, -1.36, 0.0, 1.37, 2.74, 4.1];
    for (let bi = 0; bi < upBounds.length - 1; bi++) {
      const z0 = upBounds[bi] + 0.03;
      const z1 = upBounds[bi + 1] - 0.03;
      const bayLen = z1 - z0;
      const midZ = (z0 + z1) * 0.5;
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(bayLen, 0.88), glassMat);
      pane.position.set(gx, 4.0, midZ);
      pane.rotation.y = rotY;
      tagDamagePart(pane, dp, {
        glassW: bayLen,
        glassH: 0.88,
        glassSide: side,
        isPlaneGlass: true,
        winIndex: bi,
        paneZ: midZ,
        isUpperDeck: true,
      });
      g.add(pane);
    }
  });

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
  tagDamagePart(doorSpec.pivot, 'bus_door');
  if (doorSpec.pivot2) tagDamagePart(doorSpec.pivot2, 'bus_door');
  g.userData.doors = [doorSpec];
  g.userData.doorOpen = 0;
  g.userData.doorTarget = 0;

  const upperFrame = new THREE.Mesh(new THREE.BoxGeometry(2.38, 1.05, 0.12), silverMat);
  upperFrame.position.set(0, 3.95, -4.46);
  const upperGlass = new THREE.Mesh(new THREE.PlaneGeometry(2.18, 0.85), glassMat);
  upperGlass.position.set(0, 3.95, -4.47);
  upperGlass.rotation.y = Math.PI;
  tagDamagePart(upperGlass, 'glass_front', {
    glassW: 2.18,
    glassH: 0.85,
    isPlaneGlass: true,
    isUpperWindshield: true,
  });
  g.add(upperFrame, upperGlass);

  const board = new THREE.Mesh(
    new THREE.PlaneGeometry(2.35, 0.72),
    new THREE.MeshBasicMaterial({ map: createJustDoubleDeckerBoardTexture(busName) })
  );
  board.position.set(0, 3.04, -4.47);
  board.rotation.y = Math.PI;
  g.add(board);

  const lowerGlass = new THREE.Mesh(new THREE.PlaneGeometry(2.42, 1.15), glassMat);
  lowerGlass.position.set(0, 2.04, -4.46);
  lowerGlass.rotation.y = Math.PI;
  tagDamagePart(lowerGlass, 'glass_front', {
    glassW: 2.42,
    glassH: 1.15,
    isPlaneGlass: true,
    isMainWindshield: true,
  });
  g.add(lowerGlass);

  // Rear lower & upper breakable windows
  const rearWinLow = new THREE.Mesh(new THREE.PlaneGeometry(2.15, 0.78), glassMat);
  rearWinLow.position.set(0, 2.18, 4.46);
  tagDamagePart(rearWinLow, 'glass_rear', {
    glassW: 2.15,
    glassH: 0.78,
    isPlaneGlass: true,
    isMainRearGlass: true,
  });
  const rearWinUp = new THREE.Mesh(new THREE.PlaneGeometry(2.15, 0.84), glassMat);
  rearWinUp.position.set(0, 3.98, 4.46);
  tagDamagePart(rearWinUp, 'glass_rear', {
    glassW: 2.15,
    glassH: 0.84,
    isPlaneGlass: true,
    isUpperDeck: true,
  });
  g.add(rearWinLow, rearWinUp);

  const bumper = new THREE.Mesh(
    createCurvedBumperGeo(2.78, 0.42, 0.22, 0.04, 0.12, 0.025, 12),
    darkMat
  );
  bumper.rotation.y = Math.PI;
  bumper.position.set(0, 0.76, -4.46);
  bumper.userData.deformable = true;
  tagDamagePart(bumper, 'bumper_front');
  const grille = new THREE.Mesh(
    createCurvedBumperGeo(1.12, 0.48, 0.1, 0.025, 0.04, 0.015, 8),
    darkMat
  );
  grille.rotation.y = Math.PI;
  grille.position.set(0, 1.14, -4.46);
  grille.userData.deformable = true;
  tagDamagePart(grille, 'grille');
  g.add(bumper, grille);

  const tlMat = new THREE.MeshBasicMaterial({ map: getCarTaillightTexture() });
  [-0.95, 0.95].forEach((hx) => {
    const side = hx < 0 ? -1 : 1;
    const hl = new THREE.Mesh(
      new THREE.BoxGeometry(0.44, 0.2, 0.1),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    hl.position.set(hx, 1.12, -4.46);
    hl.rotation.y = side * -0.1;
    hl.userData.isHeadlight = true;
    hl.userData.lightSide = side;

    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.24, 0.08), tlMat.clone());
    tl.position.set(hx, 1.18, 4.45);
    tl.rotation.y = side * 0.1;
    tl.userData.isTaillight = true;
    tl.userData.lightSide = side;

    const mirrorGrp = new THREE.Group();
    mirrorGrp.position.set(hx * 1.5, 2.68, -4.38);
    const mirrorArm = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.07, 0.07), darkMat);
    const mirrorHead = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.44, 8), darkMat);
    mirrorHead.position.set(side * 0.16, -0.2, -0.08);
    mirrorGrp.add(mirrorArm, mirrorHead);
    tagDamagePart(mirrorGrp, side < 0 ? 'mirror_left' : 'mirror_right');
    g.add(hl, tl, mirrorGrp);
  });

  const ddEngineBay = new THREE.Mesh(
    new THREE.BoxGeometry(1.56, 0.78, 0.04),
    new THREE.MeshLambertMaterial({ color: 0x1e293b })
  );
  ddEngineBay.position.set(0, 1.23, 4.455);
  const ddEngineBlock = new THREE.Mesh(
    new THREE.BoxGeometry(0.92, 0.42, 0.05),
    new THREE.MeshLambertMaterial({ color: 0x475569 })
  );
  ddEngineBlock.position.set(0, 1.21, 4.465);

  const ddRearHatch = new THREE.Group();
  ddRearHatch.position.set(0, 1.65, 4.485);
  const ddHatchDoor = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.85, 0.08), redMat);
  ddHatchDoor.position.set(0, -0.42, 0.01);
  ddRearHatch.add(ddHatchDoor);
  tagDamagePart(ddRearHatch, 'trunk', { openDir: -1 });
  g.add(ddEngineBay, ddEngineBlock, ddRearHatch);

  const wheels: THREE.Group[] = [];
  [[-1.24, -2.7], [1.24, -2.7], [-1.26, 2.45], [1.26, 2.45]].forEach(([wx, wz]) => {
    addBusWheelArchFlare(g, wx < 0 ? -1.38 : 1.38, 0.56, wz, 0.56, darkMat);
    const w = buildVehicleWheel(0.56, 0.34);
    w.position.set(wx, 0.56, wz);
    w.userData.isWheel = true;
    g.add(w);
    wheels.push(w);
  });
  g.userData.wheels = wheels;
  g.userData.hulls = [{ offsetX: 0, offsetZ: 0, halfW: 1.38, halfL: 4.45 }] satisfies SubHull[];

  return g;
}

export function buildLocalBus(busName = 'গড়াই (A.S.B)'): THREE.Group {
  const g = new THREE.Group();
  const cobaltMat = new THREE.MeshPhongMaterial({
    color: 0x0b3b9c,
    specular: 0x93c5fd,
    shininess: 46,
  });
  const whiteMat = new THREE.MeshPhongMaterial({
    color: 0xf4f7fb,
    specular: 0xffffff,
    shininess: 36,
  });
  const redMat = new THREE.MeshLambertMaterial({ color: 0xdc2626 });
  const darkMat = new THREE.MeshLambertMaterial({ color: 0x111827 });
  const chromeMat = new THREE.MeshPhongMaterial({
    color: 0xe2e8f0,
    specular: 0xffffff,
    shininess: 95,
  });
  const glassMat = new THREE.MeshLambertMaterial({
    color: 0x142033,
    transparent: true,
    opacity: 0.78,
    side: THREE.DoubleSide,
  });
  const orangeMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
  const fogWhiteMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });

  const doorZMin = -3.82;
  const doorZMax = -3.04;
  const doorSillY = 0.6;
  const doorTopY = 2.6;
  buildHollowSingleBusShell(
    g,
    2.58,
    0.535,
    2.985,
    0.94,
    1.47,
    1.9,
    1.95,
    2.84,
    -4.1,
    4.1,
    doorZMin,
    doorZMax,
    doorSillY,
    doorTopY,
    whiteMat,
    darkMat
  );
  addBusCabinInterior(g, 'local', 2.58, 0.94, 1.9, 2.84, -4.1, 4.1, doorZMax);

  // Curved Cobalt blue Hino roof crown brow, rear spoiler dome & rounded rain gutter rails
  const frontRoofCap = new THREE.Mesh(
    createCurvedRoofGeo(2.58, 0.22, 0.48, 0.14, 0.06, 0.12, 0.16, 12, 4),
    cobaltMat
  );
  frontRoofCap.position.set(0, 2.91, -3.88);
  frontRoofCap.userData.deformable = true;

  const rearRoofCap = new THREE.Mesh(
    createCurvedRoofGeo(2.58, 0.22, 0.52, 0.14, 0.06, 0.12, 0.16, 12, 4),
    cobaltMat
  );
  rearRoofCap.position.set(0, 2.91, 3.86);
  rearRoofCap.userData.deformable = true;

  const highBrakeLed = new THREE.Mesh(
    createCurvedBumperGeo(1.18, 0.06, 0.05, 0.025, 0.03, 0.01, 8),
    new THREE.MeshBasicMaterial({ color: 0xef4444 })
  );
  highBrakeLed.position.set(0, 2.92, 4.1);

  [-1, 1].forEach((side) => {
    const topHeaderRail = new THREE.Mesh(
      new THREE.CylinderGeometry(0.065, 0.065, 7.9, 8),
      cobaltMat
    );
    topHeaderRail.rotation.x = Math.PI / 2;
    topHeaderRail.position.set(side * 1.24, 2.91, 0);
    topHeaderRail.userData.deformable = true;

    // Signature curved white boomerang fin behind upper front A-pillar
    const fin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.03, 0.08, 0.46, 8),
      whiteMat
    );
    fin.position.set(side * 1.29, 2.58, -3.72);
    fin.rotation.x = 0.28;
    g.add(topHeaderRail, fin);
  });
  g.add(frontRoofCap, rearRoofCap, highBrakeLed);

  // Curved tubular steel roof luggage carrier rack with rounded cargo bundles
  const rackGrp = new THREE.Group();
  rackGrp.position.set(0, 3.12, 0.15);
  rackGrp.userData.deformable = true;
  const rackLeft = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 3.5, 8), darkMat);
  rackLeft.rotation.x = Math.PI / 2;
  rackLeft.position.set(-0.98, 0.1, 0);
  const rackRight = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 3.5, 8), darkMat);
  rackRight.rotation.x = Math.PI / 2;
  rackRight.position.set(0.98, 0.1, 0);
  const rackFront = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 1.98, 8), darkMat);
  rackFront.rotation.z = Math.PI / 2;
  rackFront.position.set(0, 0.1, -1.75);
  const rackRear = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 1.98, 8), darkMat);
  rackRear.rotation.z = Math.PI / 2;
  rackRear.position.set(0, 0.1, 1.75);
  rackGrp.add(rackLeft, rackRight, rackFront, rackRear);
  for (let rz = -1.4; rz <= 1.5; rz += 0.56) {
    const crossbar = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.96, 6), darkMat);
    crossbar.rotation.z = Math.PI / 2;
    crossbar.position.set(0, 0.01, rz);
    rackGrp.add(crossbar);
  }
  const tarpBox = new THREE.Mesh(
    createArchedCanopyGeo(1.12, 0.22, 0.96, 0.06, 8, 4),
    new THREE.MeshLambertMaterial({ color: 0x0284c7 })
  );
  tarpBox.position.set(-0.26, 0.14, -0.55);
  const sack1 = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.15, 0.72, 10), new THREE.MeshLambertMaterial({ color: 0xe2e8f0 }));
  sack1.rotation.z = Math.PI / 2;
  sack1.position.set(0.42, 0.14, 0.15);
  const sack2 = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.14, 0.84, 10), new THREE.MeshLambertMaterial({ color: 0xd97706 }));
  sack2.rotation.z = Math.PI / 2;
  sack2.position.set(-0.18, 0.13, 0.78);
  rackGrp.add(tarpBox, sack1, sack2);
  tagDamagePart(rackGrp, 'bus_rack');
  g.add(rackGrp);

  // Left & Right Garai Paribahan livery panels (mirrored text corrected per side)
  const leftSideMat = new THREE.MeshBasicMaterial({
    map: createLocalBusSideTexture(busName, 'left'),
  });
  const rightSideMat = new THREE.MeshBasicMaterial({
    map: createLocalBusSideTexture(busName, 'right'),
  });
  const leftSide = cropSidePlaneBehindDoor(8.0, 1.38, -4.0, 4.0, doorZMax, leftSideMat, -1.305, 1.22);
  const rightSide = new THREE.Mesh(new THREE.PlaneGeometry(8.0, 1.38, 10, 3), rightSideMat);
  rightSide.position.set(1.305, 1.22, 0);
  rightSide.rotation.y = Math.PI / 2;
  rightSide.userData.deformable = true;
  g.add(leftSide, rightSide);

  const rightBayBounds = [-3.9, -2.85, -1.5, -0.15, 1.2, 2.55, 3.9];
  for (let bi = 0; bi < rightBayBounds.length - 1; bi++) {
    const z0 = rightBayBounds[bi] + 0.03;
    const z1 = rightBayBounds[bi + 1] - 0.03;
    const bayLen = z1 - z0;
    const midZ = (z0 + z1) * 0.5;
    const paneH = bi === 0 ? 1.02 : 0.88;
    const paneY = bi === 0 ? 2.31 : 2.38;
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(bayLen, paneH), glassMat);
    pane.position.set(1.305, paneY, midZ);
    pane.rotation.y = Math.PI / 2;
    tagDamagePart(pane, 'glass_right', {
      glassW: bayLen,
      glassH: paneH,
      glassSide: 1,
      isPlaneGlass: true,
      winIndex: bi,
      paneZ: midZ,
    });
    g.add(pane);
  }

  const leftBayBounds = [doorZMax + 0.05, -1.6, -0.2, 1.2, 2.55, 3.9];
  for (let bi = 0; bi < leftBayBounds.length - 1; bi++) {
    const z0 = leftBayBounds[bi] + 0.03;
    const z1 = leftBayBounds[bi + 1] - 0.03;
    const bayLen = z1 - z0;
    const midZ = (z0 + z1) * 0.5;
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(bayLen, 0.88), glassMat);
    pane.position.set(-1.305, 2.38, midZ);
    pane.rotation.y = -Math.PI / 2;
    tagDamagePart(pane, 'glass_left', {
      glassW: bayLen,
      glassH: 0.88,
      glassSide: -1,
      isPlaneGlass: true,
      winIndex: bi,
      paneZ: midZ,
    });
    g.add(pane);
  }

  const doorSpec = buildBusDoorBay(
    g,
    1.29,
    doorZMin,
    doorZMax,
    doorSillY,
    doorTopY,
    cobaltMat,
    darkMat,
    glassMat,
    0xdc2626
  );
  tagDamagePart(doorSpec.pivot, 'bus_door');
  if (doorSpec.pivot2) tagDamagePart(doorSpec.pivot2, 'bus_door');
  g.userData.doors = [doorSpec];
  g.userData.doorOpen = 0;
  g.userData.doorTarget = 0;

  // Raked & gently curved Hino AK1J panoramic windshield
  const frontGlass = new THREE.Mesh(
    createCurvedFasciaGeo(2.36, 1.46, 0.045, 0.075, 12, 4),
    new THREE.MeshBasicMaterial({
      map: createLocalBusWindshieldTexture(busName),
      transparent: true,
      side: THREE.DoubleSide,
    })
  );
  frontGlass.position.set(0, 2.18, -4.08);
  frontGlass.rotation.order = 'YXZ';
  frontGlass.rotation.y = Math.PI;
  frontGlass.rotation.x = -0.085;
  tagDamagePart(frontGlass, 'glass_front', {
    glassW: 2.36,
    glassH: 1.46,
    isPlaneGlass: true,
    isMainWindshield: true,
    useParentGeoForOverlay: true,
  });
  g.add(frontGlass);

  // Curved wrap-around pearl-white + cobalt-blue front Hino mask fascia & sculpted bumper
  const frontMask = new THREE.Mesh(
    createCurvedFasciaGeo(2.54, 1.04, 0.055, 0.105, 14, 3),
    new THREE.MeshBasicMaterial({ map: createLocalBusFrontMaskTexture(busName) })
  );
  frontMask.position.set(0, 1.05, -4.105);
  frontMask.rotation.y = Math.PI;
  frontMask.userData.deformable = true;

  const grille = new THREE.Mesh(
    createCurvedBumperGeo(0.92, 0.25, 0.08, 0.025, 0.03, 0.015, 8),
    darkMat
  );
  grille.rotation.y = Math.PI;
  grille.position.set(0, 1.06, -4.07);
  grille.userData.deformable = true;
  tagDamagePart(grille, 'grille');

  const bumper = new THREE.Mesh(
    createCurvedBumperGeo(2.58, 0.12, 0.14, 0.055, 0.14, 0.024, 14),
    cobaltMat
  );
  bumper.rotation.y = Math.PI;
  bumper.position.set(0, 0.54, -4.065);
  bumper.userData.deformable = true;
  tagDamagePart(bumper, 'bumper_front');
  g.add(frontMask, grille, bumper);

  // Curved corner headlights, fog lamps & rounded long-arm Hino mirrors
  [-0.92, 0.92].forEach((hx) => {
    const side = hx < 0 ? -1 : 1;

    const hlHousing = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.15, 0.06), darkMat);
    hlHousing.position.set(hx, 1.01, -4.095);
    hlHousing.rotation.order = 'YXZ';
    hlHousing.rotation.y = side * -0.14;
    hlHousing.rotation.z = side * -0.05;

    const hl = new THREE.Mesh(
      new THREE.BoxGeometry(0.35, 0.11, 0.07),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    hl.position.set(hx - side * 0.05, 1.01, -4.105);
    hl.rotation.order = 'YXZ';
    hl.rotation.y = side * -0.14;
    hl.rotation.z = side * -0.05;
    hl.userData.isHeadlight = true;
    hl.userData.lightSide = side;

    const turnSig = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.11, 0.07), orangeMat);
    turnSig.position.set(hx + side * 0.18, 1.0, -4.085);
    turnSig.rotation.order = 'YXZ';
    turnSig.rotation.y = side * -0.16;
    turnSig.rotation.z = side * -0.05;

    const fogPod = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.1, 0.06), fogWhiteMat);
    fogPod.position.set(hx * 1.05, 0.72, -4.11);
    fogPod.rotation.y = side * -0.14;
    const fogAmber = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.07, 0.06), orangeMat);
    fogAmber.position.set(hx * 0.74, 0.71, -4.13);

    // Swept curved tubular Garai Hino AK1J dual-tone mirror arms + rounded capsule mirror shells
    const mirrorGrp = new THREE.Group();
    mirrorGrp.position.set(side * 1.28, 2.74, -3.98);
    const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 0.42, 8), cobaltMat);
    upperArm.rotation.x = Math.PI / 2;
    upperArm.rotation.z = side * -0.52;
    upperArm.position.set(side * 0.12, 0.02, -0.16);
    const lowerBrace = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.42, 6), darkMat);
    lowerBrace.position.set(side * 0.14, -0.34, -0.15);
    lowerBrace.rotation.x = 0.45;
    const mirrorTopCap = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.09, 0.15, 10), cobaltMat);
    mirrorTopCap.position.set(side * 0.24, -0.07, -0.32);
    const mirrorBody = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.34, 10), whiteMat);
    mirrorBody.position.set(side * 0.24, -0.28, -0.32);
    const mirrorGlass = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.4, 0.03), darkMat);
    mirrorGlass.position.set(side * 0.24, -0.22, -0.23);
    const mirrorTip = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.072, 0.07, 10), orangeMat);
    mirrorTip.position.set(side * 0.24, -0.47, -0.32);
    mirrorGrp.add(
      upperArm,
      lowerBrace,
      mirrorTopCap,
      mirrorBody,
      mirrorGlass,
      mirrorTip
    );
    tagDamagePart(mirrorGrp, side < 0 ? 'mirror_left' : 'mirror_right');
    g.add(hlHousing, hl, turnSig, fogPod, fogAmber, mirrorGrp);

    // Signature 4-pod vertical stacked rear tail lights hugging curved rear corners
    const tlFrame = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.78, 0.07), darkMat);
    tlFrame.position.set(side * 1.11, 1.32, 4.075);
    tlFrame.rotation.y = side * 0.16;
    g.add(tlFrame);
    const podColors = [0xdc2626, 0xef4444, 0xf59e0b, 0xe2e8f0];
    for (let pi = 0; pi < 4; pi++) {
      const pod = new THREE.Mesh(
        new THREE.CylinderGeometry(0.068, 0.068, 0.06, 10),
        new THREE.MeshBasicMaterial({ color: podColors[pi] })
      );
      pod.rotation.x = Math.PI / 2;
      pod.rotation.z = side * -0.16;
      pod.position.set(side * 1.11, 1.6 - pi * 0.185, 4.09);
      if (pi < 2) {
        pod.userData.isTaillight = true;
        pod.userData.lightSide = side;
      }
      g.add(pod);
    }
  });

  // Curved rear glass + curved rear body + wrap-around blue rear bumper & engine lid
  const rearWin = new THREE.Mesh(
    createCurvedFasciaGeo(2.14, 0.78, 0.035, 0.065, 12, 3),
    new THREE.MeshBasicMaterial({
      map: createLocalBusRearGlassTexture(),
      transparent: true,
      side: THREE.DoubleSide,
    })
  );
  rearWin.position.set(0, 2.38, 4.095);
  tagDamagePart(rearWin, 'glass_rear', {
    glassW: 2.14,
    glassH: 0.78,
    isPlaneGlass: true,
    useParentGeoForOverlay: true,
  });

  const rearBodyLower = new THREE.Mesh(
    createCurvedFasciaGeo(2.54, 1.44, 0.035, 0.095, 14, 3),
    new THREE.MeshBasicMaterial({ map: createLocalBusRearBodyTexture() })
  );
  rearBodyLower.position.set(0, 1.24, 4.095);
  rearBodyLower.userData.deformable = true;

  const rearBumperWrap = new THREE.Mesh(
    createCurvedBumperGeo(2.56, 0.24, 0.16, 0.035, 0.13, 0.025, 12),
    cobaltMat
  );
  rearBumperWrap.position.set(0, 0.65, 4.03);
  rearBumperWrap.userData.deformable = true;

  const localEngineBay = new THREE.Mesh(
    createCurvedFasciaGeo(1.28, 0.56, 0.035, 0.02, 8, 2),
    darkMat
  );
  localEngineBay.position.set(0, 1.23, 4.102);
  const localEngineDetail = new THREE.Mesh(
    new THREE.BoxGeometry(0.74, 0.28, 0.04),
    new THREE.MeshLambertMaterial({ color: 0x475569 })
  );
  localEngineDetail.position.set(0, 1.22, 4.12);

  const localRearHatch = new THREE.Group();
  localRearHatch.position.set(0, 1.54, 4.155);
  const localHatchBacking = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.62, 0.04), whiteMat);
  localHatchBacking.position.set(0, -0.31, -0.01);
  const localHatchFace = new THREE.Mesh(
    new THREE.PlaneGeometry(1.36, 0.62),
    new THREE.MeshBasicMaterial({ map: createLocalBusRearBodyTexture() })
  );
  localHatchFace.position.set(0, -0.31, 0.015);
  // Map hatch UVs directly onto the center white "গড়াই" engine lid portion of rearBodyTexture
  const hatchUv = localHatchFace.geometry.attributes.uv;
  for (let i = 0; i < hatchUv.count; i++) {
    const u = hatchUv.getX(i);
    const v = hatchUv.getY(i);
    hatchUv.setXY(i, 0.23 + u * 0.54, 0.42 + v * 0.36);
  }
  hatchUv.needsUpdate = true;
  localRearHatch.add(localHatchBacking, localHatchFace);
  tagDamagePart(localRearHatch, 'trunk', { openDir: -1 });
  g.add(rearWin, rearBodyLower, rearBumperWrap, localEngineBay, localEngineDetail, localRearHatch);

  // Curved rear bumper trim accents
  const rearRedTrim = new THREE.Mesh(
    createCurvedBumperGeo(2.52, 0.04, 0.05, 0.03, 0.08, 0.008, 12),
    redMat
  );
  rearRedTrim.position.set(0, 1.11, 4.1);
  const rearChromeBadge = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.04), chromeMat);
  rearChromeBadge.position.set(0, 1.72, 4.12);
  g.add(rearRedTrim, rearChromeBadge);

  const wheels: THREE.Group[] = [];
  [[-1.16, -2.45], [1.16, -2.45], [-1.18, 2.25], [1.18, 2.25]].forEach(([wx, wz]) => {
    addBusWheelArchFlare(g, wx < 0 ? -1.3 : 1.3, 0.52, wz, 0.52, darkMat);
    const w = buildVehicleWheel(0.52, 0.3);
    w.position.set(wx, 0.52, wz);
    w.userData.isWheel = true;
    g.add(w);
    wheels.push(w);
  });
  g.userData.wheels = wheels;
  g.userData.hulls = [{ offsetX: 0, offsetZ: 0, halfW: 1.29, halfL: 4.10 }] satisfies SubHull[];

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
  const stripeMat = new THREE.MeshLambertMaterial({ color: 0xe2e8f0 });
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

  // Tank knee grip pads + subtle silver accent stripe
  [-0.175, 0.175].forEach((tx) => {
    const tankStripe = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.055, 0.34), stripeMat);
    tankStripe.position.set(tx, 0.91, -0.18);
    tankStripe.rotation.x = 0.08;
    g.add(tankStripe);
  });

  // Engine block (non-deformable cast crankcase) + rear swingarm + twin suspension springs + exhaust muffler
  const engine = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.34, 0.42), engineMat);
  engine.position.set(0, 0.54, -0.04);
  const swingarm = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.06, 0.54), darkMat);
  swingarm.position.set(0, 0.36, 0.42);
  [-0.12, 0.12].forEach((sx) => {
    const shock = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.42, 6), chromeMat);
    shock.position.set(sx, 0.58, 0.52);
    shock.rotation.x = 0.32;
    g.add(shock);
  });
  const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.042, 0.86, 8), chromeMat);
  exhaust.rotation.x = Math.PI / 2 - 0.14;
  exhaust.position.set(0.18, 0.44, 0.36);
  tagDamagePart(exhaust, 'moto_exhaust');

  // Stepped rider + pillion black seat (tagged for pop/detach on rear/heavy crashes)
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.1, 0.68), darkMat);
  seat.position.set(0, 0.84, 0.28);
  seat.rotation.x = -0.06;
  tagDamagePart(seat, 'moto_seat');

  // Articulated Front Steering Assembly (forks + mudguard + headlight cowl + visor + handlebars + mirrors + front wheel)
  const steerPivotX = 0;
  const steerPivotY = 0.92;
  const steerPivotZ = -0.50;
  const steerAssembly = new THREE.Group();
  steerAssembly.position.set(steerPivotX, steerPivotY, steerPivotZ);

  const tripleClamp = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.05, 0.11), darkMat);
  tripleClamp.position.set(0, 0.02, 0);
  steerAssembly.add(tripleClamp);

  [-0.1, 0.1].forEach((fx) => {
    const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.022, 0.72, 6), chromeMat);
    fork.position.set(fx, 0.68 - steerPivotY, -0.58 - steerPivotZ);
    fork.rotation.x = 0.34;
    steerAssembly.add(fork);
  });

  const frontFender = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.06, 0.38), paintMat);
  frontFender.position.set(0, 0.62 - steerPivotY, -0.66 - steerPivotZ);
  frontFender.rotation.x = 0.2;
  tagDamagePart(frontFender, 'bumper_front');

  const cowl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.24, 0.24), paintMat);
  cowl.position.set(0, 0.95 - steerPivotY, -0.54 - steerPivotZ);
  cowl.rotation.x = -0.22;
  tagDamagePart(cowl, 'moto_cowl');

  const visor = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.18, 0.04),
    new THREE.MeshPhongMaterial({ color: 0x090d16, specular: 0xffffff, shininess: 120 })
  );
  visor.position.set(0, 1.09 - steerPivotY, -0.51 - steerPivotZ);
  visor.rotation.x = -0.45;
  tagDamagePart(visor, 'glass_front', { glassW: 0.22, glassH: 0.18, glassD: 0.04, isMainWindshield: true });

  const headlight = new THREE.Mesh(
    new THREE.BoxGeometry(0.2, 0.12, 0.06),
    new THREE.MeshBasicMaterial({ color: 0xfef08a })
  );
  headlight.position.set(0, 0.93 - steerPivotY, -0.65 - steerPivotZ);
  headlight.userData.isHeadlight = true;
  headlight.userData.lightSide = 0;

  const taillight = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.07, 0.06),
    new THREE.MeshBasicMaterial({ color: 0xef4444 })
  );
  taillight.position.set(0, 0.9, 0.86);
  taillight.userData.isTaillight = true;
  taillight.userData.lightSide = 0;

  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.66, 6), darkMat);
  handle.rotation.z = Math.PI / 2;
  handle.position.set(0, 1.05 - steerPivotY, -0.42 - steerPivotZ);
  tagDamagePart(handle, 'moto_handle');

  [-0.26, 0.26].forEach((mx) => {
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.06, 0.04), darkMat);
    mirror.position.set(mx, 1.15 - steerPivotY, -0.44 - steerPivotZ);
    tagDamagePart(mirror, mx < 0 ? 'mirror_left' : 'mirror_right');
    steerAssembly.add(mirror);
  });

  const wf = buildCarAlloyWheel(0.34, 0.13, true);
  wf.position.set(0, 0.34 - steerPivotY, -0.68 - steerPivotZ);
  wf.userData.isWheel = true;
  wf.userData.motoInSteerAssembly = true;
  steerAssembly.add(frontFender, cowl, visor, headlight, handle, wf);

  // Articulated Rider (tapered jacket, full helmet with visor, arms reaching handlebar, legs on pegs)
  const riderGrp = new THREE.Group();
  riderGrp.userData.isRider = true;
  const jacketMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
  const pantMat = new THREE.MeshLambertMaterial({ color: 0x0f172a });
  const gloveMat = new THREE.MeshLambertMaterial({ color: 0x334155 });
  const helmetMat = new THREE.MeshPhongMaterial({ color: 0x111827, specular: 0xffffff, shininess: 110 });

  const riderTorso = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.145, 0.52, 10), jacketMat);
  riderTorso.scale.set(1.12, 1, 0.68);
  riderTorso.position.set(0, 1.22, 0.08);
  riderTorso.rotation.x = -0.34;
  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.162, 12, 10), helmetMat);
  helmet.scale.set(0.95, 1.04, 1.06);
  helmet.position.set(0, 1.56, -0.05);
  const helmetChin = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.125, 0.11, 10), helmetMat);
  helmetChin.position.set(0, 1.48, -0.08);
  const helmetVisor = new THREE.Mesh(
    new THREE.CylinderGeometry(0.165, 0.165, 0.075, 10, 1, false, -Math.PI * 0.34, Math.PI * 0.68),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
  );
  helmetVisor.rotation.y = Math.PI;
  helmetVisor.position.set(0, 1.56, -0.06);
  riderGrp.add(riderTorso, helmet, helmetChin, helmetVisor);

  [-0.21, 0.21].forEach((sx) => {
    const sh = new THREE.Mesh(new THREE.SphereGeometry(0.068, 7, 7), jacketMat);
    sh.position.set(sx, 1.37, 0.02);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.042, 0.44, 8), jacketMat);
    arm.position.set(sx * 1.05, 1.19, -0.18);
    arm.rotation.x = 1.02;
    const glove = new THREE.Mesh(new THREE.SphereGeometry(0.044, 7, 6), gloveMat);
    glove.position.set(sx * 1.08, 1.06, -0.39);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.062, 0.34, 8), pantMat);
    thigh.position.set(sx * 0.85, 0.85, -0.02);
    thigh.rotation.x = 0.72;
    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.048, 0.34, 8), pantMat);
    shin.position.set(sx * 0.88, 0.60, 0.05);
    shin.rotation.x = -0.25;
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.07, 0.17), gloveMat);
    boot.position.set(sx * 0.88, 0.43, 0.02);
    riderGrp.add(sh, arm, glove, thigh, shin, boot);
  });

  const wr = buildCarAlloyWheel(0.34, 0.16, true);
  wr.position.set(0, 0.34, 0.68);
  wr.userData.isWheel = true;

  g.add(engine, swingarm, exhaust, seat, steerAssembly, taillight, riderGrp, wr);
  g.userData.wheels = [wf, wr];
  g.userData.motoSteerAssembly = steerAssembly;
  g.userData.hulls = [{ offsetX: 0, offsetZ: 0.04, halfW: 0.27, halfL: 0.90 }] satisfies SubHull[];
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
    transparent: true,
    opacity: 0.68,
    side: THREE.DoubleSide,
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

  // Iconic Bangladeshi yellow waist band + curved front mudguard over single front wheel
  const stripeFront = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.13, 0.68), yellowMat);
  stripeFront.position.set(0, 0.84, -0.84);
  const stripeRear = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.13, 0.72), yellowMat);
  stripeRear.position.set(0, 0.86, 0.84);
  const frontFender = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.32, 0.24, 12, 1, false, 0, Math.PI),
    greenMat
  );
  frontFender.rotation.z = Math.PI / 2;
  frontFender.position.set(0, 0.36, -1.0);
  g.add(stripeFront, stripeRear, frontFender);

  // Curved domed black rexin canopy roof + sloped canvas back pivoted at rear pillars
  const canopyPivot = new THREE.Group();
  canopyPivot.position.set(0, 1.36, 0.85);
  const cngCanopyProfile: Array<[number, number]> = [
    [-1.62, 0.31],
    [-1.45, 0.43],
    [-0.95, 0.49],
    [-0.3, 0.48],
    [0.12, 0.41],
    [0.24, 0.14],
    [0.27, -0.39],
    [0.16, -0.39],
    [0.12, 0.12],
    [0.02, 0.34],
    [-1.56, 0.25],
  ];
  const curvedCanopy = addExtrudedBody(cngCanopyProfile, 1.36, canopyMat, 0.04, 0.03);
  curvedCanopy.userData.deformable = true;
  canopyPivot.add(curvedCanopy);
  tagDamagePart(canopyPivot, 'cng_canopy');
  g.add(canopyPivot);

  // Hinged rear CNG engine hatch (opens / flies off on rear hit!)
  const cngEngineBay = new THREE.Mesh(
    new THREE.BoxGeometry(0.84, 0.36, 0.14),
    new THREE.MeshLambertMaterial({ color: 0x0f172a })
  );
  cngEngineBay.position.set(0, 0.56, 1.15);
  const rearHatchPivot = new THREE.Group();
  rearHatchPivot.position.set(0, 0.76, 1.22);
  const rearHatch = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.42, 0.06), greenMat);
  rearHatch.position.set(0, -0.21, 0.01);
  rearHatchPivot.add(rearHatch);
  tagDamagePart(rearHatchPivot, 'trunk', { openDir: -1 });
  g.add(cngEngineBay, rearHatchPivot);

  // Windshield frame & clear glass + A-pillars + iconic metallic side safety cages!
  const windshield = new THREE.Mesh(new THREE.PlaneGeometry(1.14, 0.72), glassMat);
  windshield.position.set(0, 1.34, -0.92);
  windshield.rotation.order = 'XYZ';
  windshield.rotation.set(0.32, Math.PI, 0);
  tagDamagePart(windshield, 'glass_front', {
    glassW: 1.14,
    glassH: 0.72,
    isPlaneGlass: true,
    isMainWindshield: true,
  });
  g.add(windshield);

  [-0.64, 0.64].forEach((sx) => {
    const side = sx < 0 ? -1 : 1;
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
    tagDamagePart(mirror, side < 0 ? 'mirror_left' : 'mirror_right');

    const ind = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.09, 0.06),
      new THREE.MeshBasicMaterial({ color: 0xf59e0b })
    );
    ind.position.set(sx * 0.78, 0.74, -1.28);

    const tl = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.11, 0.06),
      new THREE.MeshBasicMaterial({ color: 0xef4444 })
    );
    tl.position.set(sx * 0.78, 0.72, 1.22);
    tl.userData.isTaillight = true;
    tl.userData.lightSide = side;

    g.add(aPillar, mirror, ind, tl);
  });

  // Interior driver cockpit (handlebar + meter console + driver saddle) & passenger bench + headlight + bumper
  const cngInt = new THREE.Group();
  const paxBench = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.24, 0.44), canopyMat);
  paxBench.position.set(0, 0.68, 0.65);
  const paxBack = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.44, 0.1), canopyMat);
  paxBack.position.set(0, 0.96, 0.88);
  const drvSeat = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.18, 0.36), canopyMat);
  drvSeat.position.set(0, 0.66, -0.32);
  const drvBack = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.3, 0.08), canopyMat);
  drvBack.position.set(0, 0.84, -0.14);
  const meterConsole = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.16, 0.14),
    new THREE.MeshBasicMaterial({ map: createGaugeClusterTexture('cng') })
  );
  meterConsole.position.set(0, 1.0, -0.82);
  meterConsole.rotation.x = -0.35;
  const cngSteerStem = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.38, 6), grillMat);
  cngSteerStem.position.set(0, 0.84, -0.76);
  cngSteerStem.rotation.x = -0.25;
  const cngHandleBar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.58, 6), grillMat);
  cngHandleBar.rotation.z = Math.PI / 2;
  cngHandleBar.position.set(0, 1.01, -0.71);
  cngInt.add(paxBench, paxBack, drvSeat, drvBack, meterConsole, cngSteerStem, cngHandleBar);
  markInterior(cngInt);
  g.add(cngInt);

  const hl = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.12, 0.08, 12),
    new THREE.MeshBasicMaterial({ color: 0xfef08a })
  );
  hl.rotation.x = Math.PI / 2;
  hl.position.set(0, 0.72, -1.285);
  hl.userData.isHeadlight = true;
  hl.userData.lightSide = 0;

  const bumper = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.36, 8), grillMat);
  bumper.rotation.z = Math.PI / 2;
  bumper.position.set(0, 0.42, -1.31);
  tagDamagePart(bumper, 'bumper_front');
  g.add(hl, bumper);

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
  g.userData.hulls = [
    { offsetX: 0, offsetZ: 0.36, halfW: 0.71, halfL: 0.86 },
    { offsetX: 0, offsetZ: -0.84, halfW: 0.44, halfL: 0.42 },
  ] satisfies SubHull[];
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
    transparent: true,
    opacity: isVip ? 0.8 : 0.7,
    side: THREE.DoubleSide,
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

  // Sculpted Toyota Axio / Corolla / Allion lower body tub (hollow cabin, hollow trunk & hollow engine bay!)
  const bodyProfile: Array<[number, number]> = [
    [-2.06 * scaleZ, 0.25],
    [-2.12 * scaleZ, 0.44],
    [-2.02 * scaleZ, 0.63],
    [-1.94 * scaleZ, 0.63],
    [-1.88 * scaleZ, 0.46],
    [-1.12 * scaleZ, 0.46],
    [-1.04 * scaleZ, 0.90],
    [-0.92 * scaleZ, 0.90],
    [-0.86 * scaleZ, 0.52],
    [1.12 * scaleZ, 0.52],
    [1.20 * scaleZ, 0.95],
    [1.36 * scaleZ, 0.95],
    [1.42 * scaleZ, 0.54],
    [1.94 * scaleZ, 0.54],
    [2.00 * scaleZ, 0.68],
    [2.10 * scaleZ, 0.66],
    [2.11 * scaleZ, 0.48],
    [2.02 * scaleZ, 0.27],
  ];
  const body = addExtrudedBody(bodyProfile, w, paintMat, 0.065, 0.045);
  body.userData.deformable = true;
  g.add(body);

  // Slim roof cap + sloped A-pillars & C-pillars framing hollow cabin
  const roofProfile: Array<[number, number]> = [
    [-0.36 * scaleZ, 1.36],
    [0.06 * scaleZ, 1.44],
    [0.54 * scaleZ, 1.41],
    [0.62 * scaleZ, 1.33],
    [-0.32 * scaleZ, 1.32],
  ];
  const roofShell = addExtrudedBody(roofProfile, w - 0.18, paintMat, 0.035, 0.02);
  roofShell.userData.deformable = true;
  g.add(roofShell);

  [-1, 1].forEach((side) => {
    const px = side * (halfW - 0.085);
    const aPillar = createPillarYZ(px, 0.9, -0.99 * scaleZ, 1.38, -0.34 * scaleZ, 0.075, 0.075, paintMat);
    const cPillar = createPillarYZ(px, 1.38, 0.54 * scaleZ, 0.96, 1.34 * scaleZ, 0.09, 0.09, paintMat);
    const lowerFlank = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 2.08 * scaleZ), paintMat);
    lowerFlank.position.set(side * (halfW - 0.045), 0.72, 0.11 * scaleZ);

    // Front fender side walls & rear quarter panels enclosing hollow engine bay and hollow trunk tub
    const frontFenderWall = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.25, 1.02 * scaleZ),
      paintMat
    );
    frontFenderWall.position.set(side * (halfW - 0.07), 0.71, -1.52 * scaleZ);
    frontFenderWall.rotation.x = -0.17;

    const rearQuarterWall = new THREE.Mesh(
      new THREE.BoxGeometry(0.15, 0.36, 0.76 * scaleZ),
      paintMat
    );
    rearQuarterWall.position.set(side * (halfW - 0.075), 0.77, 1.70 * scaleZ);

    const rearCornerPod = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.26, 0.14),
      paintMat
    );
    rearCornerPod.position.set(side * (halfW - 0.19), 0.78, 2.02 * scaleZ);

    g.add(aPillar, cPillar, lowerFlank, frontFenderWall, rearQuarterWall, rearCornerPod);
  });

  addCarInterior(g, {
    width: w,
    floorY: 0.53,
    dashY: 0.85,
    dashZ: -0.78 * scaleZ,
    frontSeatZ: -0.05 * scaleZ,
    rearSeatZ: 0.72 * scaleZ,
    isVip,
    variant: 'sedan',
  });

  // Front & rear sloped windshields (flush translucent glass planes aligned strictly with A/C-pillars)
  const frontAngle = Math.atan2(0.65 * scaleZ, 0.48);
  const frontGlass = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.32, 0.74 * scaleZ), glassMat);
  frontGlass.position.set(0, 1.145, -0.665 * scaleZ);
  frontGlass.rotation.order = 'YXZ';
  frontGlass.rotation.y = Math.PI;
  frontGlass.rotation.x = -frontAngle;
  tagDamagePart(frontGlass, 'glass_front', {
    glassW: w - 0.32,
    glassH: 0.74 * scaleZ,
    isPlaneGlass: true,
    isMainWindshield: true,
  });

  const rearAngle = Math.atan2(0.8 * scaleZ, 0.42);
  const rearGlass = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.36, 0.82 * scaleZ), glassMat);
  rearGlass.position.set(0, 1.17, 0.94 * scaleZ);
  rearGlass.rotation.x = -rearAngle;
  tagDamagePart(rearGlass, 'glass_rear', {
    glassW: w - 0.36,
    glassH: 0.82 * scaleZ,
    isPlaneGlass: true,
  });
  g.add(frontGlass, rearGlass);

  // Recessed Hollow Engine Bay + Hinged Front Hood / Bonnet (বনেট)
  const engineBay = new THREE.Group();
  const engineTray = new THREE.Mesh(
    new THREE.BoxGeometry(w - 0.32, 0.08, 0.78 * scaleZ),
    trimBlackMat
  );
  engineTray.position.set(0, 0.53, -1.5 * scaleZ);
  const engineBlock = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.22, 0.48 * scaleZ),
    new THREE.MeshLambertMaterial({ color: 0x334155 })
  );
  engineBlock.position.set(0.05, 0.65, -1.5 * scaleZ);
  const valveCover = new THREE.Mesh(
    new THREE.BoxGeometry(0.4, 0.05, 0.34 * scaleZ),
    new THREE.MeshLambertMaterial({ color: 0x94a3b8 })
  );
  valveCover.position.set(0.05, 0.77, -1.5 * scaleZ);
  const carBattery = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.16, 0.18),
    new THREE.MeshLambertMaterial({ color: 0x1e293b })
  );
  carBattery.position.set(-0.44, 0.62, -1.7 * scaleZ);
  engineBay.add(engineTray, engineBlock, valveCover, carBattery);

  const hoodPivot = new THREE.Group();
  hoodPivot.position.set(0, 0.9, -1.08 * scaleZ);
  const hoodLid = new THREE.Mesh(new THREE.BoxGeometry(w - 0.18, 0.055, 0.94 * scaleZ, 3, 1, 3), paintMat);
  hoodLid.position.set(0, -0.06, -0.47 * scaleZ);
  hoodLid.rotation.x = -0.17;
  hoodLid.userData.deformable = true;
  hoodPivot.add(hoodLid);
  tagDamagePart(hoodPivot, 'hood', { openDir: 1 });

  // Recessed Hollow Trunk Tub (ডিক্কি) with carpet liner, spare tire & luggage + Hinged Trunk Lid
  const trunkBay = new THREE.Group();
  const trunkCarpetMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
  const trunkFloorMat = new THREE.Mesh(
    new THREE.BoxGeometry(w - 0.3, 0.04, 0.58 * scaleZ),
    trunkCarpetMat
  );
  trunkFloorMat.position.set(0, 0.6, 1.69 * scaleZ);
  const trunkFrontWall = new THREE.Mesh(
    new THREE.BoxGeometry(w - 0.3, 0.32, 0.05),
    trunkCarpetMat
  );
  trunkFrontWall.position.set(0, 0.76, 1.41 * scaleZ);
  const trunkRearSill = new THREE.Mesh(
    new THREE.BoxGeometry(w - 0.3, 0.15, 0.05),
    trimBlackMat
  );
  trunkRearSill.position.set(0, 0.67, 1.98 * scaleZ);
  const spareTire = buildCarAlloyWheel(0.24, 0.12, false);
  spareTire.rotation.z = Math.PI / 2;
  spareTire.position.set(-0.18, 0.66, 1.68 * scaleZ);
  const duffelBag = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.16, 0.26),
    new THREE.MeshLambertMaterial({ color: 0x7c2d12 })
  );
  duffelBag.position.set(0.3, 0.69, 1.7 * scaleZ);
  trunkBay.add(trunkFloorMat, trunkFrontWall, trunkRearSill, spareTire, duffelBag);

  const trunkPivot = new THREE.Group();
  trunkPivot.position.set(0, 0.96, 1.38 * scaleZ);
  const trunkLid = new THREE.Mesh(new THREE.BoxGeometry(w - 0.2, 0.055, 0.72 * scaleZ, 3, 1, 2), paintMat);
  trunkLid.position.set(0, -0.02, 0.36 * scaleZ);
  trunkLid.rotation.x = 0.06;
  trunkLid.userData.deformable = true;
  const trunkRearLip = new THREE.Mesh(new THREE.BoxGeometry(w - 0.64, 0.22, 0.06), paintMat);
  trunkRearLip.position.set(0, -0.15, 0.71 * scaleZ);
  const rearStrip = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.04, 0.04), chromeMat);
  rearStrip.position.set(0, -0.11, 0.745 * scaleZ);
  const plateMat = new THREE.MeshBasicMaterial({ map: getDhakaMetroPlateTexture(isVip) });
  const rearPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.14), plateMat);
  rearPlate.position.set(0, -0.2, 0.748 * scaleZ);
  trunkPivot.add(trunkLid, trunkRearLip, rearStrip, rearPlate);
  tagDamagePart(trunkPivot, 'trunk', { openDir: -1 });
  g.add(engineBay, hoodPivot, trunkBay, trunkPivot);

  // Sleek B-pillar, C-pillar accent, side windows, mirrors & hinged side doors
  [-1, 1].forEach((side) => {
    const sx = side * (halfW - 0.045);
    const bPillar = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.42, 0.1), trimBlackMat);
    bPillar.position.set(sx, 1.16, 0.04 * scaleZ);
    const beltTrim = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.026, 2.02 * scaleZ), chromeMat);
    beltTrim.position.set(sx, 0.91, 0.12 * scaleZ);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, 1.65 * scaleZ), trimBlackMat);
    visor.position.set(sx + side * 0.01, 1.33, 0.14 * scaleZ);

    const sideWinFront = new THREE.Mesh(new THREE.PlaneGeometry(0.66 * scaleZ, 0.38), glassMat);
    sideWinFront.position.set(side * (halfW - 0.055), 1.15, -0.31 * scaleZ);
    sideWinFront.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
    tagDamagePart(sideWinFront, side < 0 ? 'glass_left' : 'glass_right', {
      glassW: 0.66 * scaleZ,
      glassH: 0.38,
      glassSide: side,
      isPlaneGlass: true,
      winIndex: 0,
      paneZ: -0.31 * scaleZ,
    });

    const sideWinRear = new THREE.Mesh(new THREE.PlaneGeometry(0.84 * scaleZ, 0.38), glassMat);
    sideWinRear.position.set(side * (halfW - 0.055), 1.15, 0.48 * scaleZ);
    sideWinRear.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
    tagDamagePart(sideWinRear, side < 0 ? 'glass_left' : 'glass_right', {
      glassW: 0.84 * scaleZ,
      glassH: 0.38,
      glassSide: side,
      isPlaneGlass: true,
      winIndex: 1,
      paneZ: 0.48 * scaleZ,
    });

    // Body-colored side mirrors on black stalks
    const mirrorGrp = new THREE.Group();
    mirrorGrp.position.set(side * (halfW + 0.03), 0.94, -0.74 * scaleZ);
    const stalk = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.05, 0.06), trimBlackMat);
    const mirrorCap = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.12), paintMat);
    mirrorCap.position.set(side * 0.05, 0.02, 0.02);
    mirrorGrp.add(stalk, mirrorCap);
    tagDamagePart(mirrorGrp, side < 0 ? 'mirror_left' : 'mirror_right');

    // Hinged flush side doors (front & rear)
    const doorConfigs: Array<[string, number, number]> = [
      [side < 0 ? 'door_FL' : 'door_FR', -0.72 * scaleZ, 0.82 * scaleZ],
      [side < 0 ? 'door_RL' : 'door_RR', 0.12 * scaleZ, 0.78 * scaleZ],
    ];
    doorConfigs.forEach(([dKey, hingeZ, dLen]) => {
      const dPivot = new THREE.Group();
      dPivot.position.set(side * (halfW - 0.015), 0.58, hingeZ);
      const dSkin = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.56, dLen, 1, 2, 3), paintMat);
      dSkin.position.set(0, 0, dLen * 0.5);
      dSkin.userData.deformable = true;
      const dHandle = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.032, 0.16), chromeMat);
      dHandle.position.set(side * 0.018, 0.22, dLen * 0.72);
      dPivot.add(dSkin, dHandle);
      tagDamagePart(dPivot, dKey, { doorSide: side });
      g.add(dPivot);
    });

    // Side skirt accent
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.08, 2.04 * scaleZ), trimBlackMat);
    skirt.position.set(side * (halfW - 0.02), 0.27, 0);

    g.add(bPillar, beltTrim, visor, sideWinFront, sideWinRear, mirrorGrp, skirt);
  });

  // Front & Rear Bumper Assemblies (bend/hang/detach on collision!)
  const frontZ = -2.11 * scaleZ;
  const grille = new THREE.Mesh(
    new THREE.PlaneGeometry(w * 0.56, 0.24),
    new THREE.MeshBasicMaterial({ map: getCarGrilleTexture('sedan') })
  );
  grille.position.set(0, 0.59, frontZ - 0.02);
  grille.rotation.y = Math.PI;
  g.add(grille);

  const frontBumperGrp = new THREE.Group();
  frontBumperGrp.position.set(0, 0.38, frontZ);
  const lowerDam = new THREE.Mesh(new THREE.BoxGeometry(w * 0.9, 0.22, 0.12), paintMat);
  const lowerAir = new THREE.Mesh(new THREE.BoxGeometry(w * 0.62, 0.14, 0.13), trimBlackMat);
  lowerAir.position.set(0, -0.02, -0.01);
  const frontPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.15), plateMat);
  frontPlate.position.set(0, 0.04, -0.075);
  frontPlate.rotation.y = Math.PI;
  frontBumperGrp.add(lowerDam, lowerAir, frontPlate);
  if (isAllion) {
    const fBar = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, w * 0.72, 8), chromeMat);
    fBar.rotation.z = Math.PI / 2;
    fBar.position.set(0, -0.02, -0.08);
    frontBumperGrp.add(fBar);
  }
  tagDamagePart(frontBumperGrp, 'bumper_front');
  g.add(frontBumperGrp);

  const rearBumperGrp = new THREE.Group();
  rearBumperGrp.position.set(0, 0.36, 2.06 * scaleZ);
  const rearBumperBar = new THREE.Mesh(new THREE.BoxGeometry(w * 0.9, 0.2, 0.12), paintMat);
  rearBumperGrp.add(rearBumperBar);
  if (isAllion) {
    const rBar = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, w * 0.72, 8), chromeMat);
    rBar.rotation.z = Math.PI / 2;
    rBar.position.set(0, 0, 0.08);
    rearBumperGrp.add(rBar);
  }
  tagDamagePart(rearBumperGrp, 'bumper_rear');
  g.add(rearBumperGrp);

  const hlMat = new THREE.MeshBasicMaterial({ map: getCarHeadlightTexture() });
  const tlMat = new THREE.MeshBasicMaterial({ map: getCarTaillightTexture() });

  [-1, 1].forEach((side) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.14, 0.14), hlMat.clone());
    hl.position.set(side * (halfW - 0.25), 0.63, frontZ + 0.04);
    hl.rotation.y = side * -0.18;
    hl.userData.isHeadlight = true;
    hl.userData.lightSide = side;

    const fog = new THREE.Mesh(
      new THREE.CircleGeometry(0.05, 8),
      new THREE.MeshBasicMaterial({ color: 0xfef9c3 })
    );
    fog.position.set(side * (halfW - 0.22), 0.37, frontZ - 0.03);
    fog.rotation.y = Math.PI;

    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.14, 0.12), tlMat.clone());
    tl.position.set(side * (halfW - 0.25), 0.78, 2.08 * scaleZ);
    tl.rotation.y = side * 0.14;
    tl.userData.isTaillight = true;
    tl.userData.lightSide = side;

    g.add(hl, fog, tl);
  });

  // Exhaust pipe
  const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.18, 8), chromeMat);
  exhaust.rotation.x = Math.PI / 2;
  exhaust.position.set(halfW - 0.34, 0.26, 2.09 * scaleZ);
  g.add(exhaust);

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
  g.userData.halfW = halfW;
  g.userData.halfL = 2.08 * scaleZ;
  g.userData.hulls = [
    { offsetX: 0, offsetZ: 0.02, halfW: halfW, halfL: 1.45 * scaleZ },
    { offsetX: 0, offsetZ: 0, halfW: halfW * 0.9, halfL: 2.08 * scaleZ },
  ] satisfies SubHull[];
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
    transparent: true,
    opacity: isVip ? 0.8 : 0.7,
    side: THREE.DoubleSide,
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

  // Toyota Noah / Voxy MPV lower tub (hollow cabin, cargo deck & recessed engine bay!)
  const bodyProfile: Array<[number, number]> = [
    [-2.18, 0.25],
    [-2.23, 0.56],
    [-2.16, 0.90],
    [-2.06, 0.90],
    [-2.02, 0.58],
    [-1.62, 0.58],
    [-1.56, 1.12],
    [-1.46, 1.12],
    [-1.42, 0.58],
    [2.02, 0.58],
    [2.12, 0.72],
    [2.21, 0.72],
    [2.2, 0.34],
    [2.12, 0.25],
  ];
  const body = addExtrudedBody(bodyProfile, w, paintMat, 0.065, 0.04);
  body.userData.deformable = true;
  g.add(body);

  // Slim MPV roof + A-pillars & rear D-pillars
  const mpvRoof = new THREE.Mesh(new THREE.BoxGeometry(w - 0.12, 0.1, 3.12, 3, 1, 5), paintMat);
  mpvRoof.position.set(0, 1.78, 0.56);
  mpvRoof.userData.deformable = true;
  g.add(mpvRoof);

  [-1, 1].forEach((side) => {
    const px = side * (halfW - 0.07);
    const aPillar = createPillarYZ(px, 1.12, -1.6, 1.78, -0.98, 0.075, 0.08, paintMat);
    const dPillar = createPillarYZ(px, 1.78, 2.04, 0.98, 2.16, 0.09, 0.11, paintMat);
    const lowerFlank = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.56, 3.42), paintMat);
    lowerFlank.position.set(side * (halfW - 0.04), 0.86, 0.26);
    const frontFender = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.34, 0.62), paintMat);
    frontFender.position.set(side * (halfW - 0.07), 0.89, -1.86);
    frontFender.rotation.x = -0.28;
    const rearQuarter = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.38, 0.36), paintMat);
    rearQuarter.position.set(side * (halfW - 0.07), 0.86, 2.02);
    g.add(aPillar, dPillar, lowerFlank, frontFender, rearQuarter);
  });

  addCarInterior(g, {
    width: w,
    floorY: 0.59,
    dashY: 1.04,
    dashZ: -1.32,
    frontSeatZ: -0.58,
    rearSeatZ: 0.52,
    thirdRowZ: 1.44,
    isVip,
    variant: 'mpv',
  });

  // Recessed MPV engine bay + rear cargo deck mat & luggage
  const mpvEngine = new THREE.Mesh(
    new THREE.BoxGeometry(0.68, 0.26, 0.44),
    new THREE.MeshLambertMaterial({ color: 0x334155 })
  );
  mpvEngine.position.set(0, 0.74, -1.82);
  const mpvCargoMat = new THREE.Mesh(
    new THREE.BoxGeometry(w - 0.3, 0.04, 0.52),
    new THREE.MeshLambertMaterial({ color: 0x1e293b })
  );
  mpvCargoMat.position.set(0, 0.62, 1.78);
  const mpvLuggage = new THREE.Mesh(
    new THREE.BoxGeometry(0.54, 0.26, 0.32),
    new THREE.MeshLambertMaterial({ color: 0x1e3a8a })
  );
  mpvLuggage.position.set(-0.28, 0.76, 1.8);
  g.add(mpvEngine, mpvCargoMat, mpvLuggage);

  // Steep front glass aligned strictly with A-pillars
  const mpvFrontAngle = Math.atan2(0.62, 0.66);
  const frontGlass = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.28, 0.86), glassMat);
  frontGlass.position.set(0, 1.45, -1.29);
  frontGlass.rotation.order = 'YXZ';
  frontGlass.rotation.y = Math.PI;
  frontGlass.rotation.x = -mpvFrontAngle;
  tagDamagePart(frontGlass, 'glass_front', {
    glassW: w - 0.28,
    glassH: 0.86,
    isPlaneGlass: true,
    isMainWindshield: true,
  });
  g.add(frontGlass);

  // Hinged short MPV hood
  const mpvHoodPivot = new THREE.Group();
  mpvHoodPivot.position.set(0, 1.12, -1.58);
  const mpvHood = new THREE.Mesh(new THREE.BoxGeometry(w - 0.2, 0.06, 0.56), paintMat);
  mpvHood.position.set(0, -0.06, -0.28);
  mpvHood.rotation.x = -0.28;
  mpvHoodPivot.add(mpvHood);
  tagDamagePart(mpvHoodPivot, 'hood', { openDir: 1 });
  g.add(mpvHoodPivot);

  // Hinged rear tailgate (ডিক্কি) with rear glass & license plate
  const plateMat = new THREE.MeshBasicMaterial({ map: getDhakaMetroPlateTexture(isVip) });
  const mpvTrunkPivot = new THREE.Group();
  mpvTrunkPivot.position.set(0, 1.74, 2.12);
  const tailgatePanel = new THREE.Mesh(new THREE.BoxGeometry(w - 0.14, 1.24, 0.08), paintMat);
  tailgatePanel.position.set(0, -0.66, 0.08);
  const rearGlass = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.32, 0.62), glassMat);
  rearGlass.position.set(0, -0.3, 0.125);
  rearGlass.rotation.x = -0.08;
  tagDamagePart(rearGlass, 'glass_rear', { glassW: w - 0.32, glassH: 0.62, isPlaneGlass: true });
  const rearPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.15), plateMat);
  rearPlate.position.set(0, -0.96, 0.13);
  mpvTrunkPivot.add(tailgatePanel, rearGlass, rearPlate);
  tagDamagePart(mpvTrunkPivot, 'trunk', { openDir: -1 });
  g.add(mpvTrunkPivot);

  // Side pillars, mirrors, windows & hinged doors
  [-1, 1].forEach((side) => {
    const sx = side * (halfW - 0.04);
    [-0.18, 0.88].forEach((pz) => {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.62, 0.11), trimBlackMat);
      pillar.position.set(sx, 1.45, pz);
      g.add(pillar);
    });

    const mpvWinBounds = [-0.92, -0.22, -0.14, 0.84, 0.92, 1.82];
    const mpvWinPanes: THREE.Mesh[] = [];
    for (let bi = 0; bi < 3; bi++) {
      const z0 = mpvWinBounds[bi * 2];
      const z1 = mpvWinBounds[bi * 2 + 1];
      const bayLen = z1 - z0;
      const midZ = (z0 + z1) * 0.5;
      const win = new THREE.Mesh(new THREE.PlaneGeometry(bayLen, 0.56), glassMat);
      win.position.set(side * (halfW - 0.048), 1.43, midZ);
      win.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
      tagDamagePart(win, side < 0 ? 'glass_left' : 'glass_right', {
        glassW: bayLen,
        glassH: 0.56,
        glassSide: side,
        isPlaneGlass: true,
        winIndex: bi,
        paneZ: midZ,
      });
      mpvWinPanes.push(win);
    }

    const mirrorGrp = new THREE.Group();
    mirrorGrp.position.set(side * (halfW + 0.02), 1.16, -1.24);
    const stalk = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.05, 0.06), trimBlackMat);
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.12), paintMat);
    mirror.position.set(side * 0.06, 0.03, 0.02);
    mirrorGrp.add(stalk, mirror);
    tagDamagePart(mirrorGrp, side < 0 ? 'mirror_left' : 'mirror_right');

    const track = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.025, 1.25), trimBlackMat);
    track.position.set(side * (halfW + 0.002), 1.06, 0.72);

    const doorConfigs: Array<[string, number, number]> = [
      [side < 0 ? 'door_FL' : 'door_FR', -1.05, 0.84],
      [side < 0 ? 'door_RL' : 'door_RR', -0.05, 0.92],
    ];
    doorConfigs.forEach(([dKey, hingeZ, dLen]) => {
      const dPivot = new THREE.Group();
      dPivot.position.set(side * (halfW - 0.015), 0.72, hingeZ);
      const dSkin = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.68, dLen, 1, 2, 3), paintMat);
      dSkin.position.set(0, 0, dLen * 0.5);
      dSkin.userData.deformable = true;
      const dHandle = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.034, 0.17), chromeMat);
      dHandle.position.set(side * 0.018, 0.22, dLen * 0.68);
      dPivot.add(dSkin, dHandle);
      tagDamagePart(dPivot, dKey, { doorSide: side });
      g.add(dPivot);
    });

    g.add(...mpvWinPanes, mirrorGrp, track);
  });

  // Bold stacked Toyota Noah chrome/black grille + bumper + headlights + plates
  const grille = new THREE.Mesh(
    new THREE.PlaneGeometry(w * 0.58, 0.44),
    new THREE.MeshBasicMaterial({ map: getCarGrilleTexture('mpv') })
  );
  grille.position.set(0, 0.72, -2.235);
  grille.rotation.y = Math.PI;
  g.add(grille);

  const mpvFrontBumper = new THREE.Group();
  mpvFrontBumper.position.set(0, 0.38, -2.21);
  const lowerDam = new THREE.Mesh(new THREE.BoxGeometry(w * 0.88, 0.22, 0.12), paintMat);
  const lowerAir = new THREE.Mesh(new THREE.BoxGeometry(w * 0.58, 0.14, 0.13), trimBlackMat);
  lowerAir.position.set(0, -0.02, -0.01);
  const frontPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.15), plateMat);
  frontPlate.position.set(0, 0.05, -0.075);
  frontPlate.rotation.y = Math.PI;
  mpvFrontBumper.add(lowerDam, lowerAir, frontPlate);
  tagDamagePart(mpvFrontBumper, 'bumper_front');
  g.add(mpvFrontBumper);

  const mpvRearBumper = new THREE.Mesh(new THREE.BoxGeometry(w * 0.9, 0.2, 0.12), paintMat);
  mpvRearBumper.position.set(0, 0.36, 2.18);
  tagDamagePart(mpvRearBumper, 'bumper_rear');
  g.add(mpvRearBumper);

  const hlMat = new THREE.MeshBasicMaterial({ map: getCarHeadlightTexture() });
  const tlMat = new THREE.MeshBasicMaterial({ map: getCarTaillightTexture() });
  [-1, 1].forEach((side) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.18, 0.14), hlMat.clone());
    hl.position.set(side * (halfW - 0.24), 0.86, -2.18);
    hl.rotation.y = side * -0.14;
    hl.userData.isHeadlight = true;
    hl.userData.lightSide = side;

    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.46, 0.1), tlMat.clone());
    tl.position.set(side * (halfW - 0.18), 1.15, 2.2);
    tl.userData.isTaillight = true;
    tl.userData.lightSide = side;
    g.add(hl, tl);
  });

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
  g.userData.halfW = halfW;
  g.userData.halfL = len * 0.5;
  g.userData.hulls = [{ offsetX: 0, offsetZ: 0.02, halfW: halfW, halfL: 2.18 }] satisfies SubHull[];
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
    transparent: true,
    opacity: 0.7,
    side: THREE.DoubleSide,
  });

  const len = 3.88;
  const w = 1.7;
  const halfW = w * 0.5;

  // Boxy off-roader lower tub (hollow cabin, cargo bay & recessed engine bay!)
  const bodyProfile: Array<[number, number]> = [
    [-1.92, 0.42],
    [-1.94, 0.96],
    [-1.88, 1.06],
    [-1.82, 0.68],
    [-1.06, 0.68],
    [-1.02, 1.11],
    [-0.92, 0.68],
    [1.80, 0.68],
    [1.9, 0.84],
    [1.9, 0.44],
  ];
  const body = addExtrudedBody(bodyProfile, w - 0.06, paintMat, 0.05, 0.035);
  body.userData.deformable = true;
  g.add(body);

  // Contrasting matte-black roof cap & A/B/C/D pillars framing windows
  const roofCap = new THREE.Mesh(new THREE.BoxGeometry(w - 0.02, 0.1, 2.66), blackCladMat);
  roofCap.position.set(0, 1.69, 0.54);
  roofCap.userData.deformable = true;
  g.add(roofCap);

  [-1, 1].forEach((side) => {
    const px = side * (halfW - 0.055);
    const aPillar = createPillarYZ(px, 1.12, -1.0, 1.66, -0.72, 0.08, 0.08, paintMat);
    const bPillar = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.56, 0.11), paintMat);
    bPillar.position.set(px, 1.4, 0.22);
    const cPillar = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.56, 0.12), paintMat);
    cPillar.position.set(px, 1.4, 1.14);
    const dPillar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.6, 0.16), paintMat);
    dPillar.position.set(px, 1.38, 1.8);
    const lowerFlank = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.45, 2.7), paintMat);
    lowerFlank.position.set(side * (halfW - 0.06), 0.9, 0.43);
    const frontFender = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.38, 0.86), paintMat);
    frontFender.position.set(side * (halfW - 0.07), 0.92, -1.45);
    g.add(aPillar, bPillar, cPillar, dPillar, lowerFlank, frontFender);
  });

  addCarInterior(g, {
    width: w,
    floorY: 0.69,
    dashY: 1.06,
    dashZ: -0.72,
    frontSeatZ: -0.02,
    rearSeatZ: 0.88,
    variant: 'jimny',
  });

  const jimnyEngine = new THREE.Mesh(
    new THREE.BoxGeometry(0.62, 0.28, 0.54),
    new THREE.MeshLambertMaterial({ color: 0x334155 })
  );
  jimnyEngine.position.set(0, 0.86, -1.46);
  const jimnyCargoMat = new THREE.Mesh(
    new THREE.BoxGeometry(w - 0.28, 0.04, 0.52),
    new THREE.MeshLambertMaterial({ color: 0x1e293b })
  );
  jimnyCargoMat.position.set(0, 0.72, 1.5);
  const jimnyCrate = new THREE.Mesh(
    new THREE.BoxGeometry(0.5, 0.24, 0.3),
    new THREE.MeshLambertMaterial({ color: 0x3f6212 })
  );
  jimnyCrate.position.set(0.24, 0.86, 1.5);
  g.add(jimnyEngine, jimnyCargoMat, jimnyCrate);

  // Hinged clam-shell hood
  const jimnyHoodPivot = new THREE.Group();
  jimnyHoodPivot.position.set(0, 1.12, -1.04);
  const jimnyHood = new THREE.Mesh(new THREE.BoxGeometry(w - 0.16, 0.06, 0.84), paintMat);
  jimnyHood.position.set(0, 0, -0.42);
  jimnyHoodPivot.add(jimnyHood);
  tagDamagePart(jimnyHoodPivot, 'hood', { openDir: 1 });
  g.add(jimnyHoodPivot);

  // Upright front glass aligned strictly with A-pillars
  const jimnyFrontAngle = Math.atan2(0.28, 0.54);
  const frontGlass = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.28, 0.56), glassMat);
  frontGlass.position.set(0, 1.39, -0.86);
  frontGlass.rotation.order = 'YXZ';
  frontGlass.rotation.y = Math.PI;
  frontGlass.rotation.x = -jimnyFrontAngle;
  tagDamagePart(frontGlass, 'glass_front', {
    glassW: w - 0.28,
    glassH: 0.56,
    isPlaneGlass: true,
    isMainWindshield: true,
  });
  g.add(frontGlass);

  // Side-hinged Jimny rear tailgate (ডিক্কি) with spare tire & rear glass!
  const jimnyTrunkPivot = new THREE.Group();
  jimnyTrunkPivot.position.set(-halfW + 0.12, 1.02, 1.89);
  const rearDoorPanel = new THREE.Mesh(new THREE.BoxGeometry(w - 0.22, 0.96, 0.08), paintMat);
  rearDoorPanel.position.set(halfW - 0.12, 0.06, 0.02);
  const rearGlass = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.34, 0.5), glassMat);
  rearGlass.position.set(halfW - 0.12, 0.36, 0.065);
  rearGlass.rotation.x = -0.05;
  tagDamagePart(rearGlass, 'glass_rear', { glassW: w - 0.34, glassH: 0.5, isPlaneGlass: true });
  const spare = buildCarAlloyWheel(0.34, 0.2, true);
  spare.rotation.y = Math.PI / 2;
  spare.position.set(halfW - 0.12, -0.04, 0.14);
  jimnyTrunkPivot.add(rearDoorPanel, rearGlass, spare);
  tagDamagePart(jimnyTrunkPivot, 'trunk', { sideHinged: true });
  g.add(jimnyTrunkPivot);

  // 3 distinct side windows per side (all breakable to expose cabin!) + square black mirrors + hinged doors + flares
  [-1, 1].forEach((side) => {
    const sx = side * (halfW - 0.01);
    const winPositions: Array<[number, number]> = [
      [-0.22, 0.72], // front door window
      [0.68, 0.72],  // rear door window
      [1.46, 0.44],  // rear quarter window
    ];
    winPositions.forEach(([wz, wlen], wi) => {
      const win = new THREE.Mesh(new THREE.PlaneGeometry(wlen, 0.45), glassMat);
      win.position.set(sx, 1.39, wz);
      win.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
      tagDamagePart(win, side < 0 ? 'glass_left' : 'glass_right', {
        glassW: wlen,
        glassH: 0.45,
        glassSide: side,
        isPlaneGlass: true,
        winIndex: wi,
        paneZ: wz,
      });
      g.add(win);
    });

    // Square matte-black side mirrors
    const mirrorGrp = new THREE.Group();
    mirrorGrp.position.set(side * (halfW + 0.03), 1.15, -0.68);
    const stalk = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.05, 0.06), blackCladMat);
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.15, 0.12), blackCladMat);
    mirror.position.set(side * 0.06, 0.03, 0.02);
    mirrorGrp.add(stalk, mirror);
    tagDamagePart(mirrorGrp, side < 0 ? 'mirror_left' : 'mirror_right');

    // Hinged doors
    const doorConfigs: Array<[string, number, number]> = [
      [side < 0 ? 'door_FL' : 'door_FR', -0.68, 0.78],
      [side < 0 ? 'door_RL' : 'door_RR', 0.18, 0.78],
    ];
    doorConfigs.forEach(([dKey, hingeZ, dLen]) => {
      const dPivot = new THREE.Group();
      dPivot.position.set(side * (halfW - 0.02), 0.78, hingeZ);
      const dSkin = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.56, dLen, 1, 2, 3), paintMat);
      dSkin.position.set(0, 0, dLen * 0.5);
      dSkin.userData.deformable = true;
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.045, 0.14), paintMat);
      handle.position.set(side * 0.02, 0.22, dLen * 0.74);
      dPivot.add(dSkin, handle);
      tagDamagePart(dPivot, dKey, { doorSide: side });
      g.add(dPivot);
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

    g.add(mirrorGrp, rocker);
  });

  // Chunky matte-black front & rear off-road bumpers
  const frontBumper = new THREE.Group();
  frontBumper.position.set(0, 0.48, -1.94);
  const fBumpMesh = new THREE.Mesh(new THREE.BoxGeometry(w + 0.1, 0.28, 0.22), blackCladMat);
  const plateMat = new THREE.MeshBasicMaterial({ map: getDhakaMetroPlateTexture(false) });
  const frontPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.14), plateMat);
  frontPlate.position.set(0, 0.04, -0.12);
  frontPlate.rotation.y = Math.PI;
  frontBumper.add(fBumpMesh, frontPlate);
  tagDamagePart(frontBumper, 'bumper_front');

  const rearBumper = new THREE.Group();
  rearBumper.position.set(0, 0.48, 1.9);
  const rBumpMesh = new THREE.Mesh(new THREE.BoxGeometry(w + 0.1, 0.28, 0.2), blackCladMat);
  rearBumper.add(rBumpMesh);
  tagDamagePart(rearBumper, 'bumper_rear');
  g.add(frontBumper, rearBumper);

  // Iconic 5-slot upright front grille + round headlights + amber turn signals
  const grille = new THREE.Mesh(
    new THREE.PlaneGeometry(0.96, 0.32),
    new THREE.MeshBasicMaterial({ map: getCarGrilleTexture('jimny') })
  );
  grille.position.set(0, 0.87, -1.97);
  grille.rotation.y = Math.PI;
  g.add(grille);

  const amberMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
  const tlMat = new THREE.MeshBasicMaterial({ map: getCarTaillightTexture() });

  [-1, 1].forEach((side) => {
    const hlRing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.125, 0.125, 0.08, 14),
      new THREE.MeshBasicMaterial({ color: 0xfef9c3 })
    );
    hlRing.rotation.x = Math.PI / 2;
    hlRing.position.set(side * 0.62, 0.88, -1.94);
    hlRing.userData.isHeadlight = true;
    hlRing.userData.lightSide = side;

    const ind = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.08, 10), amberMat);
    ind.rotation.x = Math.PI / 2;
    ind.position.set(side * 0.79, 0.9, -1.93);

    const fog = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.055, 0.06, 10),
      new THREE.MeshBasicMaterial({ color: 0xe2e8f0 })
    );
    fog.rotation.x = Math.PI / 2;
    fog.position.set(side * 0.66, 0.01, -0.09);
    frontBumper.add(fog);

    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.12, 0.08), tlMat.clone());
    tl.position.set(side * 0.6, 0.02, 0.08);
    tl.userData.isTaillight = true;
    tl.userData.lightSide = side;
    rearBumper.add(tl);

    g.add(hlRing, ind);
  });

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
  g.userData.halfW = halfW;
  g.userData.halfL = len * 0.5;
  g.userData.hulls = [{ offsetX: 0, offsetZ: 0, halfW: halfW, halfL: len * 0.5 }] satisfies SubHull[];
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
    transparent: true,
    opacity: 0.7,
    side: THREE.DoubleSide,
  });

  // Steel ladder chassis + side fuel tank
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.28, 7.2), darkMat);
  chassis.position.set(0, 0.56, 0.15);
  const fuelTank = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 1.05, 10), darkMat);
  fuelTank.rotation.x = Math.PI / 2;
  fuelTank.position.set(-1.02, 0.62, -0.45);
  g.add(chassis, fuelTank);

  // Sculpted curved Tata/Bedford truck cab shell (sloped hood nose, domed cab roof, rounded wheel-arch fenders)
  const cabNoseProfile: Array<[number, number]> = [
    [-3.72, 0.74],
    [-3.7, 1.24],
    [-3.52, 1.54],
    [-2.86, 1.64],
    [-2.86, 0.74],
  ];
  const cabNose = addExtrudedBody(cabNoseProfile, 2.24, cabMat, 0.08, 0.05);
  cabNose.userData.deformable = true;

  const cabFloor = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.14, 1.48, 3, 1, 3), cabMat);
  cabFloor.position.set(0, 1.15, -2.28);
  const cabBack = new THREE.Mesh(new THREE.BoxGeometry(2.34, 1.98, 0.16, 4, 3, 1), cabMat);
  cabBack.position.set(0, 1.67, -1.62);
  cabBack.userData.deformable = true;
  const cabRoof = new THREE.Mesh(
    createCurvedRoofGeo(2.34, 0.2, 1.82, 0.11, 0.05, 0.06, 0.12, 10, 6),
    cabMat
  );
  cabRoof.position.set(0, 2.58, -2.44);
  cabRoof.userData.deformable = true;
  g.add(cabNose, cabFloor, cabBack, cabRoof);

  [-1, 1].forEach((side) => {
    const px = side * 1.11;
    const aPillar = createPillarYZ(px, 1.56, -3.52, 2.52, -3.32, 0.12, 0.14, cabMat);
    const bPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 1.4, 8), cabMat);
    bPillar.position.set(px, 1.88, -1.82);
    const fender = new THREE.Mesh(
      new THREE.CylinderGeometry(0.56, 0.56, 0.2, 14, 1, false, 0, Math.PI),
      cabMat
    );
    fender.rotation.z = Math.PI / 2;
    fender.position.set(side * 1.11, 0.68, -2.6);
    g.add(aPillar, bPillar, fender);
  });

  // Truck Cab Interior (visible through broken windshield & open/broken cab doors)
  const truckInt = new THREE.Group();
  const cabArtMat = new THREE.MeshLambertMaterial({ map: getDashTrimTexture('truck_art') });
  const stepPlateMat = new THREE.MeshLambertMaterial({ map: getInteriorFloorTexture('diamond_plate') });
  const seatMat = new THREE.MeshLambertMaterial({ map: getInteriorLeatherTexture('tan') });

  const floorMatMesh = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.04, 1.38), stepPlateMat);
  floorMatMesh.position.set(0, 1.24, -2.28);
  const dashBase = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.44, 0.38), darkMat);
  dashBase.position.set(0, 1.46, -3.02);
  const dashTrim = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.16, 0.04), cabArtMat);
  dashTrim.position.set(0, 1.54, -2.82);
  const truckGauge = new THREE.Mesh(
    new THREE.PlaneGeometry(0.42, 0.18),
    new THREE.MeshBasicMaterial({ map: createGaugeClusterTexture('bus') })
  );
  truckGauge.position.set(0.56, 1.66, -2.82);
  truckGauge.rotation.x = -0.3;

  const tCol = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, 0.56, 8), darkMat);
  tCol.position.set(0.56, 1.68, -2.72);
  tCol.rotation.x = -0.6;
  const tWheel = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.026, 6, 16), darkMat);
  tWheel.position.set(0.56, 1.88, -2.56);
  tWheel.rotation.x = -0.78;
  const tSpoke = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.03, 0.03), darkMat);
  tSpoke.position.copy(tWheel.position);
  tSpoke.rotation.x = -0.78;

  const tShifter = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.02, 0.62, 6), darkMat);
  tShifter.position.set(0.14, 1.54, -2.56);
  tShifter.rotation.x = 0.16;
  const tShiftKnob = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), redArtMat);
  tShiftKnob.position.set(0.14, 1.84, -2.51);

  // Driver & Helper seats
  const tDrvCush = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.14, 0.48), seatMat);
  tDrvCush.position.set(0.56, 1.6, -2.24);
  const tDrvBack = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.62, 0.12), seatMat);
  tDrvBack.position.set(0.56, 1.92, -1.98);
  tDrvBack.rotation.x = 0.12;
  const tHelpBench = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.14, 0.46), seatMat);
  tHelpBench.position.set(-0.4, 1.6, -2.24);
  const tHelpBack = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.54, 0.12), seatMat);
  tHelpBack.position.set(-0.4, 1.88, -1.98);
  tHelpBack.rotation.x = 0.12;

  truckInt.add(
    floorMatMesh,
    dashBase,
    dashTrim,
    truckGauge,
    tCol,
    tWheel,
    tSpoke,
    tShifter,
    tShiftKnob,
    tDrvCush,
    tDrvBack,
    tHelpBench,
    tHelpBack
  );
  markInterior(truckInt);
  g.add(truckInt);

  // Windshield aligned strictly with A-pillars, sun-visor brow, front grille, steel bumper, headlights & mirrors
  const truckFrontAngle = Math.atan2(0.2, 0.96);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(2.04, 0.84), glassMat);
  glass.position.set(0, 2.04, -3.42);
  glass.rotation.order = 'YXZ';
  glass.rotation.y = Math.PI;
  glass.rotation.x = -truckFrontAngle;
  tagDamagePart(glass, 'glass_front', {
    glassW: 2.04,
    glassH: 0.84,
    isPlaneGlass: true,
    isMainWindshield: true,
  });

  const truckRearWin = new THREE.Mesh(new THREE.PlaneGeometry(1.62, 0.54), glassMat);
  truckRearWin.position.set(0, 2.22, -1.535);
  tagDamagePart(truckRearWin, 'glass_rear', {
    glassW: 1.62,
    glassH: 0.54,
    isPlaneGlass: true,
  });

  const visor = new THREE.Mesh(
    createCurvedBumperGeo(2.34, 0.16, 0.34, 0.04, 0.09, 0.02, 10),
    redArtMat
  );
  visor.rotation.order = 'YXZ';
  visor.rotation.y = Math.PI;
  visor.rotation.x = 0.22;
  visor.position.set(0, 2.58, -3.5);
  tagDamagePart(visor, 'sun_visor');

  const grille = new THREE.Mesh(
    createCurvedFasciaGeo(1.54, 0.54, 0.02, 0.02, 8, 2),
    new THREE.MeshBasicMaterial({ map: getCarGrilleTexture('mpv') })
  );
  grille.position.set(0, 1.13, -3.775);
  grille.rotation.y = Math.PI;
  tagDamagePart(grille, 'grille');

  const frontBumper = new THREE.Mesh(
    createCurvedBumperGeo(2.44, 0.3, 0.22, 0.04, 0.12, 0.025, 10),
    darkMat
  );
  frontBumper.rotation.y = Math.PI;
  frontBumper.position.set(0, 0.68, -3.75);
  frontBumper.userData.deformable = true;
  tagDamagePart(frontBumper, 'bumper_front');

  const rearBumper = new THREE.Mesh(
    createCurvedBumperGeo(2.44, 0.26, 0.2, 0.025, 0.1, 0.02, 10),
    darkMat
  );
  rearBumper.position.set(0, 0.66, 3.88);
  tagDamagePart(rearBumper, 'bumper_rear');
  g.add(glass, truckRearWin, visor, grille, frontBumper, rearBumper);

  const tlMat = new THREE.MeshBasicMaterial({ map: getCarTaillightTexture() });
  const truckDoors: DoorSpec[] = [];
  const chromeHandleMat = new THREE.MeshLambertMaterial({ color: 0xe2e8f0 });

  [-1, 1].forEach((side) => {
    const hl = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.18, 0.1),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    hl.position.set(side * 0.92, 1.04, -3.755);
    hl.userData.isHeadlight = true;
    hl.userData.lightSide = side;

    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.18, 0.08), tlMat.clone());
    tl.position.set(side * 0.92, 0.84, 3.88);
    tl.userData.isTaillight = true;
    tl.userData.lightSide = side;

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
    const doorWin = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.62), glassMat);
    doorWin.position.set(0, 1.13, 0.49);
    doorWin.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
    tagDamagePart(doorWin, side < 0 ? 'glass_left' : 'glass_right', {
      glassW: 0.84,
      glassH: 0.62,
      glassSide: side,
      isPlaneGlass: true,
      winIndex: 0,
      paneZ: -2.43,
    });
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
    tagDamagePart(doorPivot, side < 0 ? 'door_FL' : 'door_FR', { doorSide: side });

    const mirrorGrp = new THREE.Group();
    mirrorGrp.position.set(side * 1.24, 2.15, -3.35);
    const mirrorArm = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.05, 0.05), darkMat);
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.34, 0.15), darkMat);
    mirror.position.set(side * 0.14, -0.17, -0.05);
    mirrorGrp.add(mirrorArm, mirror);
    tagDamagePart(mirrorGrp, side < 0 ? 'mirror_left' : 'mirror_right');

    g.add(hl, tl, stepBar, doorPivot, mirrorGrp);
    truckDoors.push({
      pivot: doorPivot,
      closedRotY: 0,
      openRotY: side * 1.15,
    });
  });
  g.userData.doors = truckDoors;
  g.userData.doorOpen = 0;
  g.userData.doorTarget = 0;

  // Wooden/green slatted cargo bed with truck-art trim stripes, hinged rear gate (ডালা) & tarp
  const cargo = new THREE.Mesh(new THREE.BoxGeometry(2.45, 2.12, 5.1, 4, 3, 6), cargoMat);
  cargo.position.set(0, 1.76, 1.22);
  cargo.userData.deformable = true;

  const cargoGatePivot = new THREE.Group();
  cargoGatePivot.position.set(0, 0.78, 3.82);
  const cargoGate = new THREE.Mesh(new THREE.BoxGeometry(2.42, 1.45, 0.1), cargoMat);
  cargoGate.position.set(0, 0.72, 0.02);
  const gateStripe = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.24, 0.11), redArtMat);
  gateStripe.position.set(0, 0.85, 0.03);
  cargoGatePivot.add(cargoGate, gateStripe);
  tagDamagePart(cargoGatePivot, 'trunk', { openDir: 1 }); // drops downward when hit!

  const cargoTopTarp = new THREE.Mesh(
    createArchedCanopyGeo(2.34, 0.24, 4.95, 0.28, 10, 8),
    new THREE.MeshLambertMaterial({ color: 0x334155 })
  );
  cargoTopTarp.position.set(0, 2.86, 1.25);
  tagDamagePart(cargoTopTarp, 'truck_tarp');
  g.add(cargo, cargoGatePivot, cargoTopTarp);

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
  g.userData.hulls = [
    { offsetX: 0, offsetZ: -2.62, halfW: 1.17, halfL: 1.08 },
    { offsetX: 0, offsetZ: 1.28, halfW: 1.22, halfL: 2.58 },
  ] satisfies SubHull[];
  return g;
}

export function buildPedestrianMesh(
  shirtColor: number,
  hasStick = false,
  isJustStudent = false
): THREE.Group {
  const skinTones = [0x8d5524, 0x9c6230, 0x7c4a21, 0xa86e3b];
  const pantTones = [0x1e293b, 0x0f172a, 0x334155, 0x292524, 0x1e3a8a];
  const seed = Math.abs(shirtColor | 0);
  const { group } = buildHumanFigure({
    shirtColor,
    pantColor: pantTones[seed % pantTones.length],
    skinColor: skinTones[(seed >> 3) % skinTones.length],
    hairColor: 0x111827,
    shoeColor: seed % 3 === 0 ? 0x451a03 : 0x0f172a,
    isPlayer: false,
    isJustStudent,
    hasStick,
    hairVariant: isJustStudent ? seed % 2 : seed % 4,
    scale: 0.96 + (seed % 5) * 0.02,
  });
  return group;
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
  shelter.position.set(shelterX, -0.10, 0);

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

