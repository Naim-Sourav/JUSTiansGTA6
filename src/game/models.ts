import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  createAgraniBankBannerTexture,
  createAllaharDanHotelBannerTexture,
  createAponHotelBannerTexture,
  createArafatPhotostatBannerTexture,
  createAstoriaCampusSignTexture,
  createBangaliyanaBannerTexture,
  createBharadewaBannerTexture,
  createBkashNagadSideBannerTexture,
  createBloomCoachingBannerTexture,
  createBlueMosaicTileTexture,
  createBoishakhiHotelBannerTexture,
  createBusStopSignTexture,
  createCampusBlueBoardTexture,
  createCampusFenceMuralTexture,
  createCampusSignboard,
  createChaulerArothBannerTexture,
  createCoachingPoleBoardTexture,
  createCobbleApronTexture,
  createCorrugatedTinTexture,
  createCyclistBillboardTexture,
  createDarkGoldNameplateTexture,
  createDarkLouverWallTexture,
  createDarkMarbleTexture,
  createDbblAgentBannerTexture,
  createDentalChamberBannerTexture,
  createDiagonalMuralWallTexture,
  createExposedBrickConcreteTexture,
  createFireUpBannerTexture,
  createFloralBldgValanceTexture,
  createFloralTinPatternTexture,
  createFloralWallTileTexture,
  createFoodChoicePolePosterTexture,
  createFoodCartArtTexture,
  createFoodVillageGableTexture,
  createGaugeClusterTexture,
  createGrameenphoneSignTexture,
  createGroovedWhiteWallTexture,
  createHangingSnacksTexture,
  createHeadlightConeTexture,
  createHomeOfHopeBannerTexture,
  createIficBankFasciaTexture,
  createIficBladeSignTexture,
  createIficPosterTrioTexture,
  createIficRemittanceBoardTexture,
  createIslamiBankAtmSignTexture,
  createJakiaPharmacyBannerTexture,
  createJannatiPhotocopyBannerTexture,
  createJonyStationeryBannerTexture,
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
  createLabConcernBannerTexture,
  createLandNoticeSignTexture,
  createLocalBusFrontMaskTexture,
  createLocalBusRearBodyTexture,
  createLocalBusRearGlassTexture,
  createLocalBusSideTexture,
  createLocalBusWindshieldTexture,
  createMayerDoaStoreBannerTexture,
  createMintGraffitiPillarTexture,
  createNagadValanceTexture,
  createOpurHotelBannerTexture,
  createPlanBMosaicBannerTexture,
  createPolePosterWrapTexture,
  createRadialLightPoolTexture,
  createRickshawBackArtTexture,
  createRickshawHoodTexture,
  createRoadsideGrassVergeTexture,
  createRocketValanceBannerTexture,
  createRuhulStoreBannerTexture,
  createRuralAdBillboardTexture,
  createShamimHotelBannerTexture,
  createSheikhPhotostatBannerTexture,
  createShopFacadeBannerTexture,
  createShopRentalRedSignTexture,
  createSkittoBannerTexture,
  createSpeedBumpSignTexture,
  createStripedAwningTexture,
  createTahsinVarietiesBannerTexture,
  createTarinStoreBannerTexture,
  createTelecomBannerTexture,
  createTerrazzoMosaicApronTexture,
  createTerracottaWallTexture,
  createThelvisaSignTexture,
  createUdvashTreeBannerTexture,
  createUjjolTeaAirtelBannerTexture,
  createWallPlaqueTexture,
  createWhiteBrickTileWallTexture,
  createXpressMoneyStandeeTexture,
  createYunuchStoreBannerTexture,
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
import {
  addAdamya71,
  addShaheedMinar,
  campusRoofColor,
  createBuildingSignTexture,
  createCampusFacadeTexture,
  type CampusBuildingKind,
} from './campusBuildings';
import { tagDamagePart } from './damage';
import { buildRoadsideAmbottola } from './roadside';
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

// --- Detailed JUST campus buildings (stylised in-game layout) -------------
// The playable campus is a compressed layout inside buildJustUniversityGate:
// local +x runs along the road frontage, local -z goes into the campus, and
// building fronts face local +z (toward the gate). Facade textures, signboards
// and identification come from campusBuildings.ts, which also drives the
// OSM-footprint world in osmWorld.ts.

function campusFacadeMat(
  kind: CampusBuildingKind,
  floors: number,
  width: number
): THREE.MeshLambertMaterial {
  const tex = createCampusFacadeTexture(kind, floors).clone();
  tex.wrapS = THREE.RepeatWrapping;
  tex.repeat.set(Math.max(1, Math.round(width / 3.6)), 1);
  tex.needsUpdate = true;
  return new THREE.MeshLambertMaterial({ map: tex });
}

/** Box building with window-grid facades on the sides and a plain roof. */
function campusBox(
  w: number,
  h: number,
  d: number,
  kind: CampusBuildingKind,
  floors: number
): THREE.Mesh {
  const roof = new THREE.MeshLambertMaterial({ color: campusRoofColor(kind) });
  const side = campusFacadeMat(kind, floors, d);
  const front = campusFacadeMat(kind, floors, w);
  return new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [
    side,
    side,
    roof,
    roof,
    front,
    front,
  ]);
}

/** Bengali + English name board, facing local +z unless rotated. */
function addBuildingSign(
  parent: THREE.Group,
  nameBn: string,
  nameEn: string,
  x: number,
  y: number,
  z: number,
  w = 11,
  rotY = 0
): void {
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(w, w * 0.14),
    new THREE.MeshBasicMaterial({
      map: createBuildingSignTexture(nameBn, nameEn),
      side: THREE.DoubleSide,
    })
  );
  sign.position.set(x, y, z);
  sign.rotation.y = rotY;
  parent.add(sign);
}

/** Entrance canopy on slim columns with steps, front facing local +z. */
function addPortico(
  parent: THREE.Group,
  x: number,
  zFront: number,
  width = 7,
  canopyY = 4.4
): void {
  const cream = new THREE.MeshLambertMaterial({ color: 0xf3ead8 });
  const terra = new THREE.MeshLambertMaterial({ color: 0xb45309 });
  const dark = new THREE.MeshLambertMaterial({ color: 0x1f2937 });
  const door = new THREE.Mesh(new THREE.BoxGeometry(width * 0.62, 3.4, 0.18), dark);
  door.position.set(x, 1.7, zFront + 0.06);
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(width, 0.32, 2.6), terra);
  canopy.position.set(x, canopyY, zFront + 1.25);
  parent.add(door, canopy);
  for (const dx of [-width / 2 + 0.35, width / 2 - 0.35]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, canopyY, 8), cream);
    col.position.set(x + dx, canopyY / 2, zFront + 2.35);
    parent.add(col);
  }
  for (let i = 0; i < 3; i++) {
    const step = new THREE.Mesh(
      new THREE.BoxGeometry(width * 0.8, 0.16, 0.55),
      cream
    );
    step.position.set(x, 0.1 + i * 0.15, zFront + 2.9 - i * 0.5);
    parent.add(step);
  }
}

/** Parapet slab, rooftop stair core, water tank and optional solar panels. */
function addRoofKit(
  parent: THREE.Group,
  x: number,
  roofY: number,
  z: number,
  w: number,
  d: number,
  solar = false
): void {
  const cream = new THREE.MeshLambertMaterial({ color: 0xe8dcc4 });
  const slab = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, 0.45, d + 0.5), cream);
  slab.position.set(x, roofY + 0.18, z);
  const core = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.3, 3.0), cream);
  core.position.set(x - w / 4, roofY + 1.3, z);
  const tank = new THREE.Mesh(
    new THREE.CylinderGeometry(1.05, 1.05, 1.5, 12),
    new THREE.MeshLambertMaterial({ color: 0x22262b })
  );
  tank.position.set(x + w / 4, roofY + 1.05, z - d / 5);
  parent.add(slab, core, tank);
  if (solar) {
    const panelMat = new THREE.MeshLambertMaterial({ color: 0x1d4e89 });
    const count = Math.max(2, Math.floor(w / 3.4));
    for (let i = 0; i < count; i++) {
      const panel = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.12, 1.9), panelMat);
      panel.position.set(x - w / 2 + 2 + i * 3.4, roofY + 0.85, z + d / 4);
      panel.rotation.x = -0.32;
      parent.add(panel);
    }
  }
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

const _mergeRootInv = new THREE.Matrix4();
const _mergeRelMat = new THREE.Matrix4();

function pruneEmptyChildGroups(obj: THREE.Object3D, isRoot: boolean): void {
  for (let i = obj.children.length - 1; i >= 0; i--) {
    const ch = obj.children[i];
    if (ch instanceof THREE.Group) {
      pruneEmptyChildGroups(ch, false);
      if (ch.children.length === 0) {
        obj.remove(ch);
      }
    }
  }
  void isRoot;
}

function mergeStaticGroup(
  root: THREE.Group,
  shouldSkip?: (mesh: THREE.Mesh) => boolean
): void {
  root.updateMatrixWorld(true);
  _mergeRootInv.copy(root.matrixWorld).invert();

  const buckets = new Map<
    string,
    { mat: THREE.Material; hasUv: boolean; meshes: THREE.Mesh[] }
  >();

  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh) || obj instanceof THREE.InstancedMesh) return;
    if (shouldSkip?.(obj)) return;
    const mat = obj.material;
    if (!mat || Array.isArray(mat) || !obj.geometry) return;
    const hasUv = Boolean(obj.geometry.attributes.uv);
    const key = `${mat.uuid}_${hasUv ? 1 : 0}`;
    let bucket = buckets.get(key);
    if (!bucket) {
      bucket = { mat, hasUv, meshes: [] };
      buckets.set(key, bucket);
    }
    bucket.meshes.push(obj);
  });

  buckets.forEach(({ mat, hasUv, meshes }) => {
    if (meshes.length <= 1) return;
    const geos: THREE.BufferGeometry[] = [];
    for (let i = 0; i < meshes.length; i++) {
      const m = meshes[i];
      const src = m.geometry;
      const g = src.index ? src.toNonIndexed() : src.clone();
      g.clearGroups();
      _mergeRelMat.multiplyMatrices(_mergeRootInv, m.matrixWorld);
      g.applyMatrix4(_mergeRelMat);
      if (!g.attributes.normal) {
        g.computeVertexNormals();
      }
      const attrNames = Object.keys(g.attributes);
      for (let a = 0; a < attrNames.length; a++) {
        const name = attrNames[a];
        if (name !== 'position' && name !== 'normal' && (!hasUv || name !== 'uv')) {
          g.deleteAttribute(name);
        }
      }
      geos.push(g);
    }

    const merged = mergeGeometries(geos, false);
    for (let i = 0; i < geos.length; i++) {
      geos[i].dispose();
    }
    if (!merged) return;

    const first = meshes[0];
    for (let i = 0; i < meshes.length; i++) {
      const m = meshes[i];
      m.parent?.remove(m);
      m.geometry.dispose();
    }
    const mergedMesh = new THREE.Mesh(merged, mat);
    mergedMesh.castShadow = first.castShadow;
    mergedMesh.receiveShadow = first.receiveShadow;
    root.add(mergedMesh);
  });

  pruneEmptyChildGroups(root, true);
}

const _treeTrunkMat = new THREE.MeshLambertMaterial({ color: 0x5c422c });
const _palmFrondMat = new THREE.MeshLambertMaterial({ color: 0x267330, side: THREE.DoubleSide });
const _krishGreenMat = new THREE.MeshLambertMaterial({ color: 0x256d2a });
const _krishRedMat = new THREE.MeshLambertMaterial({ color: 0xd9381e });
const _krishOrangeMat = new THREE.MeshLambertMaterial({ color: 0xea580c });
const _rainCanopyMat1 = new THREE.MeshLambertMaterial({ color: 0x1e662b });
const _rainCanopyMat2 = new THREE.MeshLambertMaterial({ color: 0x2b7a36 });

export function buildBangladeshiTreeMesh(
  variant: 'krishnochura' | 'raintree' | 'palm',
  scale = 1
): THREE.Group {
  const g = new THREE.Group();

  if (variant === 'palm') {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.2, 6.4, 7), _treeTrunkMat);
    trunk.position.y = 3.2;
    trunk.rotation.z = 0.05;
    g.add(trunk);
    for (let i = 0; i < 7; i++) {
      const ang = (i / 7) * Math.PI * 2;
      const frond = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.05, 2.3), _palmFrondMat);
      frond.position.set(Math.sin(ang) * 1.05, 6.25, Math.cos(ang) * 1.05);
      frond.rotation.y = ang;
      frond.rotation.x = 0.35;
      g.add(frond);
    }
    mergeStaticGroup(g);
    g.scale.setScalar(scale);
    return g;
  }

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.34, 3.8, 7), _treeTrunkMat);
  trunk.position.y = 1.9;
  g.add(trunk);

  const branchOffsets: Array<[number, number, number]> = [
    [-0.75, 3.6, 0.4],
    [0.8, 3.8, -0.3],
    [0.15, 4.1, 0.75],
  ];
  branchOffsets.forEach(([bx, by, bz]) => {
    const br = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 1.9, 5), _treeTrunkMat);
    br.position.set(bx * 0.5, by - 0.35, bz * 0.5);
    br.rotation.z = -bx * 0.55;
    br.rotation.x = bz * 0.55;
    g.add(br);
  });

  if (variant === 'krishnochura') {
    const greens: Array<[number, number, number, number]> = [
      [0, 4.7, 0, 1.85],
      [-1.3, 4.3, 0.5, 1.4],
      [1.3, 4.4, -0.4, 1.4],
    ];
    greens.forEach(([cx, cy, cz, r]) => {
      const m = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), _krishGreenMat);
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
        i % 2 === 0 ? _krishRedMat : _krishOrangeMat
      );
      m.scale.set(1.3, 0.58, 1.2);
      m.position.set(cx, cy, cz);
      g.add(m);
    });
  } else {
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
        i % 2 === 0 ? _rainCanopyMat1 : _rainCanopyMat2
      );
      m.scale.set(1.2, 0.72, 1.15);
      m.position.set(cx, cy, cz);
      g.add(m);
    });
  }

  mergeStaticGroup(g);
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

    mergeStaticGroup(g);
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
    mergeStaticGroup(g);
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

  mergeStaticGroup(g);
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
  mergeStaticGroup(g);
  g.scale.setScalar(scale);
  return g;
}

const _poleConcreteMat = new THREE.MeshLambertMaterial({ color: 0x9ca3af });
const _poleDarkMetalMat = new THREE.MeshLambertMaterial({ color: 0x334155 });
const _poleWireMat = new THREE.MeshBasicMaterial({ color: 0x111827 });
const _poleInsulatorMat = new THREE.MeshLambertMaterial({ color: 0xdbeafe });
const _polePosterMats: Record<number, THREE.MeshLambertMaterial> = {};

// Night-reactive architectural lighting system (shared materials keep merged draw calls minimal)
const _winDarkMat = new THREE.MeshLambertMaterial({ color: 0x162238 });
const _winWarmMatA = new THREE.MeshLambertMaterial({
  color: 0x1e293b,
  emissive: 0xffcf70,
  emissiveIntensity: 0,
});
const _winWarmMatB = new THREE.MeshLambertMaterial({
  color: 0x1e293b,
  emissive: 0xfde68a,
  emissiveIntensity: 0,
});
const _winCoolMat = new THREE.MeshLambertMaterial({
  color: 0x1e293b,
  emissive: 0xdbeafe,
  emissiveIntensity: 0,
});
const _winToggleMat = new THREE.MeshLambertMaterial({
  color: 0x1e293b,
  emissive: 0xffe08a,
  emissiveIntensity: 0,
});
const _winMatPool: THREE.MeshLambertMaterial[] = [
  _winDarkMat,
  _winDarkMat,
  _winDarkMat,
  _winWarmMatA,
  _winWarmMatB,
  _winCoolMat,
  _winToggleMat,
];
function pickBuildingWindowMat(): THREE.MeshLambertMaterial {
  return _winMatPool[Math.floor(Math.random() * _winMatPool.length)];
}

const _shopOpenWarmMat = new THREE.MeshLambertMaterial({
  color: 0x3b2c1d,
  emissive: 0xffcf78,
  emissiveIntensity: 0,
});
const _shopOpenCoolMat = new THREE.MeshLambertMaterial({
  color: 0x22303c,
  emissive: 0xe0f2fe,
  emissiveIntensity: 0,
});
const _shopBulbFixtureMat = new THREE.MeshLambertMaterial({
  color: 0x475569,
  emissive: 0xfef08a,
  emissiveIntensity: 0,
});

const _streetPoolMat = new THREE.MeshBasicMaterial({
  color: 0xffcf72,
  map: createRadialLightPoolTexture('street'),
  transparent: true,
  opacity: 0,
  blending: THREE.AdditiveBlending,
  depthWrite: false,
  polygonOffset: true,
  polygonOffsetFactor: -2,
  polygonOffsetUnits: -2,
});
_streetPoolMat.visible = false;

const _streetHaloMat = new THREE.MeshBasicMaterial({
  color: 0xffe8a3,
  map: createRadialLightPoolTexture('bulb'),
  transparent: true,
  opacity: 0,
  blending: THREE.AdditiveBlending,
  depthWrite: false,
  side: THREE.DoubleSide,
});
_streetHaloMat.visible = false;

const _shopLightPoolMat = new THREE.MeshBasicMaterial({
  color: 0xffd78a,
  map: createRadialLightPoolTexture('shop'),
  transparent: true,
  opacity: 0,
  blending: THREE.AdditiveBlending,
  depthWrite: false,
  polygonOffset: true,
  polygonOffsetFactor: -2,
  polygonOffsetUnits: -2,
});
_shopLightPoolMat.visible = false;

const _nightEmissiveSigns: THREE.MeshLambertMaterial[] = [];
const _nightExcludedMats = new Set<THREE.Material>([
  _poleWireMat,
  _streetPoolMat,
  _streetHaloMat,
  _shopLightPoolMat,
]);
const _tmpWorldPos = new THREE.Vector3();

function convertBuildingBasicMatsToLit(
  root: THREE.Object3D,
  allowBacklitSigns: boolean,
  extraExcluded?: Set<THREE.Material>
): void {
  root.updateMatrixWorld(true);
  const converted = new Map<THREE.Material, THREE.MeshLambertMaterial>();
  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh) || obj instanceof THREE.InstancedMesh) return;
    const mat = obj.material;
    if (!(mat instanceof THREE.MeshBasicMaterial)) return;
    if (_nightExcludedMats.has(mat) || extraExcluded?.has(mat)) return;

    let lit = converted.get(mat);
    if (!lit) {
      obj.getWorldPosition(_tmpWorldPos);
      const isBacklitSign =
        allowBacklitSigns &&
        Boolean(mat.map) &&
        !mat.transparent &&
        mat.alphaTest === 0 &&
        _tmpWorldPos.y > 1.0 &&
        _tmpWorldPos.y < 6.0 &&
        Math.random() < 0.54;
      lit = new THREE.MeshLambertMaterial({
        color: mat.color.clone(),
        map: mat.map ?? null,
        transparent: mat.transparent,
        opacity: mat.opacity,
        alphaTest: mat.alphaTest,
        side: mat.side,
        emissive: isBacklitSign ? new THREE.Color(0xfff1cf) : new THREE.Color(0x000000),
        emissiveMap: isBacklitSign ? mat.map : null,
        emissiveIntensity: 0,
      });
      if (isBacklitSign) {
        _nightEmissiveSigns.push(lit);
      }
      converted.set(mat, lit);
    }
    obj.material = lit;
  });
}

export function updateNightAtmosphere(
  nightFactor: number,
  loadSheddingActive: boolean,
  nowSec: number
): void {
  const activeGlow = loadSheddingActive
    ? 0
    : Math.max(0, Math.min(1, (nightFactor - 0.16) / 0.52));
  const e = activeGlow * activeGlow * (3 - 2 * activeGlow);

  _winWarmMatA.emissiveIntensity = e * 0.96;
  _winWarmMatB.emissiveIntensity = e * 0.80;
  _winCoolMat.emissiveIntensity = e * 0.86;
  const toggleWave = 0.5 + 0.5 * Math.sin(nowSec * 0.32);
  _winToggleMat.emissiveIntensity = e * (toggleWave > 0.34 ? 0.88 : 0.08);

  _shopOpenWarmMat.emissiveIntensity = e * 0.94;
  _shopOpenCoolMat.emissiveIntensity = e * 0.82;
  _shopBulbFixtureMat.emissiveIntensity = e * 1.1;

  const showPools = e > 0.02;
  _streetPoolMat.visible = showPools;
  _streetPoolMat.opacity = e * 0.44;
  _streetHaloMat.visible = showPools;
  _streetHaloMat.opacity = e * 0.70;
  _shopLightPoolMat.visible = showPools;
  _shopLightPoolMat.opacity = e * 0.50;

  for (let i = 0; i < _nightEmissiveSigns.length; i++) {
    _nightEmissiveSigns[i].emissiveIntensity = e * 0.60;
  }
}

function getSharedPolePosterMat(seed: number): THREE.MeshLambertMaterial {
  const bucket = ((seed % 6) + 6) % 6;
  if (!_polePosterMats[bucket]) {
    _polePosterMats[bucket] = new THREE.MeshLambertMaterial({
      map: createPolePosterWrapTexture(bucket),
    });
  }
  return _polePosterMats[bucket];
}

export function buildUtilityPoleMesh(
  side: -1 | 1,
  seed: number,
  withCrossStreetWire = false,
  wireSpanZ = 20
): { group: THREE.Group; lampMat: THREE.MeshBasicMaterial } {
  const g = new THREE.Group();
  const posterMat = getSharedPolePosterMat(seed);

  // Tapered Bangladeshi concrete electric pole
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.17, 7.6, 8), _poleConcreteMat);
  post.position.y = 3.8;
  g.add(post);

  // Poster-wrapped lower section (very distinctive in the Shadhinota Shorok video)
  const posterWrap = new THREE.Mesh(new THREE.CylinderGeometry(0.156, 0.174, 2.3, 8), posterMat);
  posterWrap.position.y = 1.65;
  posterWrap.rotation.y = seed * 1.1;
  g.add(posterWrap);

  // Mid-height black telecom wire coil & grey transformer/junction box
  const junctionBox = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.44, 0.24), _poleDarkMetalMat);
  junctionBox.position.set(-side * 0.18, 4.45, 0);
  const wireCoil = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.032, 5, 12), _poleWireMat);
  wireCoil.position.set(0, 4.8, 0.14);
  g.add(junctionBox, wireCoil);

  // Upper steel cross-arms & ceramic insulators
  [6.45, 7.15].forEach((cy) => {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.08, 0.08), _poleDarkMetalMat);
    arm.position.set(0, cy, 0);
    g.add(arm);
    [-0.55, 0, 0.55].forEach((ix) => {
      const ins = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.14, 6), _poleInsulatorMat);
      ins.position.set(ix, cy + 0.09, 0);
      g.add(ins);
    });
  });

  // Streetlight bracket arm facing into road
  const lampArm = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.07, 0.07), _poleDarkMetalMat);
  lampArm.position.set(-side * 0.7, 5.75, 0);
  lampArm.rotation.z = -side * 0.14;
  const lampMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0 });
  const lampHead = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.1, 0.2), lampMat);
  lampHead.position.set(-side * 1.36, 5.84, 0);
  g.add(lampArm, lampHead);

  // Warm bulb halo & road-illuminating golden pool at night
  const bulbHaloH = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.4), _streetHaloMat);
  bulbHaloH.rotation.x = -Math.PI / 2;
  bulbHaloH.position.set(-side * 1.36, 5.74, 0);
  const bulbHaloV = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 1.25), _streetHaloMat);
  bulbHaloV.position.set(-side * 1.36, 5.68, 0);
  const roadPool = new THREE.Mesh(new THREE.PlaneGeometry(9.0, 9.6), _streetPoolMat);
  roadPool.rotation.x = -Math.PI / 2;
  roadPool.position.set(-side * 2.1, 0.135, 0);
  g.add(bulbHaloH, bulbHaloV, roadPool);

  // Longitudinal sagging overhead power cables to the next pole along -Z
  [-0.55, 0, 0.55].forEach((ix, idx) => {
    g.add(
      createCatenaryWire(
        [ix, 7.22, 0],
        [ix, 7.22, -wireSpanZ],
        0.55 + (idx % 2) * 0.14,
        _poleWireMat,
        0.014
      )
    );
  });
  g.add(createCatenaryWire([0, 4.82, 0], [0, 4.82, -wireSpanZ], 0.72, _poleWireMat, 0.022));

  // Cross-road sagging black wires (like frames 00:19, 00:48, 01:13)
  if (withCrossStreetWire && side === 1) {
    const spanX = -(ROAD_HALF_W * 2 + 2.8);
    g.add(createCatenaryWire([-0.4, 6.52, 0], [spanX + 0.4, 6.52, 0], 0.65, _poleWireMat, 0.016));
    g.add(createCatenaryWire([-0.2, 4.85, 0], [spanX + 0.2, 4.85, -3.5], 0.85, _poleWireMat, 0.015));
  }

  mergeStaticGroup(
    g,
    (m) => m === lampHead || m.material === _streetHaloMat || m.material === _streetPoolMat
  );
  return { group: g, lampMat };
}

const _bldgDarkGrilleMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
const _bldgShopVoidMat = new THREE.MeshLambertMaterial({ color: 0x0b1120 });
const _bldgConcreteMat = new THREE.MeshLambertMaterial({ color: 0xcbd5e1 });

export function buildRoadsideBuildingMesh(variantIdx: number, side: -1 | 1): THREE.Group {
  const bGrp = new THREE.Group();
  const v = ((variantIdx % 6) + 6) % 6;
  const faceDir = side === 1 ? -1 : 1; // points toward road center (x = 0)
  const darkGrilleMat = _bldgDarkGrilleMat;
  const shopVoidMat = _bldgShopVoidMat;
  const concreteMat = _bldgConcreteMat;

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
    const opening = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 2.3, d * 0.72),
      _shopOpenWarmMat
    );
    opening.position.set(faceDir * (w * 0.5 - 0.05), 1.15, 0);
    const teaSpill = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 5.2), _shopLightPoolMat);
    teaSpill.rotation.x = -Math.PI / 2;
    teaSpill.position.set(faceDir * (w * 0.5 + 2.1), 0.05, 0);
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
    bGrp.add(body, roof, opening, teaSpill, banner, snacks);
    convertBuildingBasicMatsToLit(bGrp, true);
    mergeStaticGroup(bGrp, (m) => m.material === _shopLightPoolMat);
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
        const winMat = pickBuildingWindowMat();
        const win = new THREE.Mesh(
          new THREE.BoxGeometry(0.14, 1.45, 2.5),
          winMat
        );
        win.position.set(faceDir * (w * 0.5 + 0.04), wy, wz);
        bGrp.add(win);
        if (winMat !== _winDarkMat) {
          // Subtle horizontal dark window grille bars over lit apartment windows
          [-0.45, 0, 0.45].forEach((gy) => {
            const bar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, 2.48), darkGrilleMat);
            bar.position.set(faceDir * (w * 0.5 + 0.13), wy + gy, wz);
            bGrp.add(bar);
          });
        }
      });
    }
  }

  // Ground floor recessed shopfront + open shop lighting + corrugated tin awning + banner
  const isShopOpen = v === 0 || v === 1 || v === 4;
  const shopVoid = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 2.45, d * 0.84),
    isShopOpen ? (v === 0 ? _shopOpenCoolMat : _shopOpenWarmMat) : shopVoidMat
  );
  shopVoid.position.set(faceDir * (w * 0.5 - 0.04), 1.25, 0);
  bGrp.add(shopVoid);
  if (isShopOpen) {
    const sidewalkSpill = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 7.6), _shopLightPoolMat);
    sidewalkSpill.rotation.x = -Math.PI / 2;
    sidewalkSpill.position.set(faceDir * (w * 0.5 + 2.3), 0.05, 0);
    bGrp.add(sidewalkSpill);
  }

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

  convertBuildingBasicMatsToLit(bGrp, isShopOpen || v === 2);
  mergeStaticGroup(bGrp, (m) => m.material === _shopLightPoolMat);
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
  const warmShopLightMat = _shopBulbFixtureMat;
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
    const glass = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.14), pickBuildingWindowMat());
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
    const ventGlass = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.3, 0.14), pickBuildingWindowMat());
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
  const ssInteriorVoid = new THREE.Mesh(new THREE.BoxGeometry(5.1, 2.7, 2.2), _shopOpenWarmMat);
  ssInteriorVoid.position.set(0, 1.45, -2.0);
  const ssCeilingLight = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.08, 0.8), warmShopLightMat);
  ssCeilingLight.position.set(0, 2.65, -2.1);
  const ssSpill = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 4.8), _shopLightPoolMat);
  ssSpill.rotation.x = -Math.PI / 2;
  ssSpill.position.set(0, 0.05, -5.0);
  superShop.add(ssStep1, ssStep2, ssInteriorVoid, ssCeilingLight, ssSpill);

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
  const atmHallVoid = new THREE.Mesh(new THREE.BoxGeometry(3.65, 2.75, 2.2), _shopOpenCoolMat);
  atmHallVoid.position.set(0.1, 1.48, -2.05);
  const atmBoothScreen = new THREE.Mesh(
    new THREE.BoxGeometry(0.75, 1.45, 0.45),
    new THREE.MeshLambertMaterial({ color: 0x166534 })
  );
  atmBoothScreen.position.set(-0.25, 1.25, -2.25);
  const atmGlow = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.32), warmShopLightMat);
  atmGlow.position.set(-0.25, 1.45, -2.49);
  atmGlow.rotation.y = Math.PI;
  const atmSpill = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 4.4), _shopLightPoolMat);
  atmSpill.rotation.x = -Math.PI / 2;
  atmSpill.position.set(0.1, 0.05, -5.0);
  atmZone.add(atmHallVoid, atmBoothScreen, atmGlow, atmSpill);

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
  const fvDarkWell = new THREE.Mesh(new THREE.BoxGeometry(4.45, 2.55, 2.45), _shopOpenWarmMat);
  fvDarkWell.position.set(0, 1.28, -2.05);
  const fvUndergroundDoor = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 1.35, 0.14),
    new THREE.MeshLambertMaterial({ color: 0x3b180e })
  );
  fvUndergroundDoor.position.set(-0.2, 0.68, -2.95);
  const fvBasementGlow = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.16, 0.18), warmShopLightMat);
  fvBasementGlow.position.set(-0.2, 1.38, -2.92);
  const fvSpill = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 4.6), _shopLightPoolMat);
  fvSpill.rotation.x = -Math.PI / 2;
  fvSpill.position.set(0, 0.05, -5.2);
  foodVillage.add(fvDarkWell, fvUndergroundDoor, fvBasementGlow, fvSpill);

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
  // 1D. 3-STORY WHITE BRICK-TILE WAVY-CORNICE BUILDING + তারিন স্টোর + NEEM TREE (+37.4 to +54.4)
  //     -X (closer to Super Shop): তাহসিন ভ্যারাইটিজ স্টোর · Center: মায়ের দোয়া স্টোর + poultry cage
  //     +X: শেখ ফটোস্ট্যাট (4-cubby concrete counter + bike) · Corner (+X): তারিন স্টোর + Neem tree
  // -------------------------------------------------------------------------
  const wavyWhiteBldg = new THREE.Group();
  wavyWhiteBldg.position.set(43.8, 0.24, shopBaseZ + 0.1);
  const whiteBrickTileMat = new THREE.MeshLambertMaterial({ map: createWhiteBrickTileWallTexture(4, 4) });
  const navyCorniceMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
  const greyShutterMat = new THREE.MeshLambertMaterial({ color: 0x9ca3af });
  const darkRedPostMat = new THREE.MeshLambertMaterial({ color: 0x991b1b });
  const greenWireMat = new THREE.MeshLambertMaterial({ color: 0x15803d, wireframe: true });

  const wwBody = new THREE.Mesh(new THREE.BoxGeometry(12.6, 9.9, 6.2), whiteBrickTileMat);
  wwBody.position.set(0, 4.95, 0);
  const wwRoofPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.45, 6), whiteFrameMat);
  wwRoofPipe.position.set(-4.8, 10.6, -2.5);
  const wwRoofCol = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.75, 0.28), concreteMat);
  wwRoofCol.position.set(4.8, 10.25, -2.7);
  wavyWhiteBldg.add(wwBody, wwRoofPipe, wwRoofCol);

  // 3 signature undulating dark-edged concrete cornice slabs (2F, 3F, roof)
  [3.35, 6.6, 9.85].forEach((cy) => {
    const baseSlab = new THREE.Mesh(new THREE.BoxGeometry(12.8, 0.24, 6.5), navyCorniceMat);
    baseSlab.position.set(0, cy, -0.1);
    wavyWhiteBldg.add(baseSlab);
    for (let s = 0; s < 5; s++) {
      const sx = -4.95 + s * 2.48;
      const waveLip = new THREE.Mesh(new THREE.BoxGeometry(2.54, 0.2, 0.42), navyCorniceMat);
      waveLip.position.set(sx, cy + (s % 2 === 0 ? 0.055 : -0.05), -3.42);
      waveLip.rotation.z = s % 2 === 0 ? -0.045 : 0.045;
      wavyWhiteBldg.add(waveLip);
    }
  });

  // 2F & 3F wide SS horizontal + diamond-ornament grille window bays & center square vent hole
  [4.95, 8.2].forEach((wy) => {
    [-3.05, 3.05].forEach((wx) => {
      const winVoid = new THREE.Mesh(new THREE.BoxGeometry(4.6, 1.68, 0.16), pickBuildingWindowMat());
      winVoid.position.set(wx, wy, -3.12);
      wavyWhiteBldg.add(winVoid);
      for (let gy = -0.62; gy <= 0.63; gy += 0.26) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(4.65, 0.032, 0.04), steelGrilleMat);
        bar.position.set(wx, wy + gy, -3.22);
        wavyWhiteBldg.add(bar);
      }
      for (let gx = -1.8; gx <= 1.81; gx += 0.9) {
        const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.032, 1.68, 0.04), steelGrilleMat);
        vBar.position.set(wx + gx, wy, -3.22);
        wavyWhiteBldg.add(vBar);
        const diamond = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.045), steelGrilleMat);
        diamond.position.set(wx + gx, wy, -3.23);
        diamond.rotation.z = Math.PI / 4;
        wavyWhiteBldg.add(diamond);
      }
    });
    const centerVent = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.38, 0.14), shopVoidMat);
    centerVent.position.set(0, wy + 0.25, -3.12);
    wavyWhiteBldg.add(centerVent);
  });

  // Ground Bay 1 (-X, screen right closest to Super Shop): তাহসিন ভ্যারাইটিজ স্টোর
  const tahsinVoid = new THREE.Mesh(new THREE.BoxGeometry(3.6, 2.35, 0.3), shopVoidMat);
  tahsinVoid.position.set(-4.1, 1.18, -3.08);
  const tahsinBanner = new THREE.Mesh(
    new THREE.PlaneGeometry(3.85, 1.1),
    new THREE.MeshBasicMaterial({ map: createTahsinVarietiesBannerTexture() })
  );
  tahsinBanner.position.set(-4.1, 2.55, -3.62);
  tahsinBanner.rotation.y = Math.PI;
  const tahsinUpPoster = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.85, 0.05),
    new THREE.MeshBasicMaterial({ map: createShopFacadeBannerTexture('UP NEW', '4G DATA', '#0f172a', '#f8fafc', '#16a34a') })
  );
  tahsinUpPoster.position.set(-2.55, 1.38, -3.45);
  const tahsinSnacks = new THREE.Mesh(
    new THREE.PlaneGeometry(1.1, 1.5),
    new THREE.MeshBasicMaterial({ map: createHangingSnacksTexture(), transparent: true, side: THREE.DoubleSide })
  );
  tahsinSnacks.position.set(-4.95, 1.32, -4.05);
  tahsinSnacks.rotation.y = Math.PI;

  // Ground Bay 2 (Center): মায়ের দোয়া স্টোর + blue counter + snack glass showcase + bottle rack + green wire cage
  const mayerVoid = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.38, 0.35), _shopOpenWarmMat);
  mayerVoid.position.set(-0.1, 1.19, -3.08);
  const mayerSpill = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 4.6), _shopLightPoolMat);
  mayerSpill.rotation.x = -Math.PI / 2;
  mayerSpill.position.set(-0.1, 0.05, -5.2);
  wavyWhiteBldg.add(mayerSpill);
  const mayerBanner = new THREE.Mesh(
    new THREE.PlaneGeometry(4.05, 1.05),
    new THREE.MeshBasicMaterial({ map: createMayerDoaStoreBannerTexture() })
  );
  mayerBanner.position.set(-0.1, 2.58, -3.62);
  mayerBanner.rotation.y = Math.PI;
  const mayerTable = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.72, 0.72), bluePipeMat);
  mayerTable.position.set(-0.1, 0.36, -3.85);
  const mayerGlassCase = new THREE.Mesh(
    new THREE.BoxGeometry(1.25, 0.62, 0.56),
    new THREE.MeshLambertMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.72 })
  );
  mayerGlassCase.position.set(-0.35, 1.03, -3.85);
  const mayerRedStool = new THREE.Mesh(
    new THREE.BoxGeometry(0.3, 0.42, 0.3),
    new THREE.MeshLambertMaterial({ color: 0xdc2626 })
  );
  mayerRedStool.position.set(-0.35, 0.21, -4.42);
  const mayerWaterCrate = new THREE.Mesh(
    new THREE.BoxGeometry(0.55, 0.65, 0.48),
    new THREE.MeshLambertMaterial({ color: 0x2563eb })
  );
  mayerWaterCrate.position.set(1.05, 0.85, -3.95);
  const mayerBiscuitBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.62, 0.58, 0.46),
    new THREE.MeshLambertMaterial({ color: 0xfacc15 })
  );
  mayerBiscuitBox.position.set(0.35, 0.3, -4.4);
  // Green wire-mesh poultry/bird cage out front + crumpled white sack on roof
  const poultryCage = new THREE.Group();
  poultryCage.position.set(-1.9, 0, -5.2);
  const cageFrame = new THREE.Mesh(new THREE.BoxGeometry(1.28, 1.12, 0.92), greenWireMat);
  cageFrame.position.y = 0.56;
  const cageTray = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.08, 0.86), woodMat);
  cageTray.position.y = 0.14;
  const cageSack = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.2, 0.28), whiteFrameMat);
  cageSack.position.set(-0.15, 1.2, 0.05);
  poultryCage.add(cageFrame, cageTray, cageSack);

  // Ground Bay 3 (+X side of white building): শেখ ফটোস্ট্যাট (SEYLON left / শেখ ফটোস্ট্যাট right) + grey shutters + 4-cubby concrete counter
  const sheikhShutter = new THREE.Mesh(new THREE.BoxGeometry(3.85, 2.35, 0.18), greyShutterMat);
  sheikhShutter.position.set(4.0, 1.18, -3.1);
  const sheikhBanner = new THREE.Mesh(
    new THREE.PlaneGeometry(4.15, 1.04),
    new THREE.MeshBasicMaterial({ map: createSheikhPhotostatBannerTexture('fascia') })
  );
  sheikhBanner.position.set(4.0, 2.58, -3.62);
  sheikhBanner.rotation.y = Math.PI;
  // 4-cubby stepped white concrete outdoor counter outside শেখ ফটোস্ট্যাট
  const sheikhCounter = new THREE.Group();
  sheikhCounter.position.set(4.1, 0, -3.72);
  const scBack = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.05, 0.12), whiteFrameMat);
  scBack.position.set(0, 0.52, 0.22);
  const scTop = new THREE.Mesh(new THREE.BoxGeometry(2.36, 0.1, 0.58), whiteFrameMat);
  scTop.position.set(0, 1.04, 0);
  const scMidShelf = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.08, 0.52), whiteFrameMat);
  scMidShelf.position.set(0, 0.52, 0);
  sheikhCounter.add(scBack, scTop, scMidShelf);
  [-1.1, -0.35, 0.35, 1.1].forEach((cx) => {
    const div = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.02, 0.54), whiteFrameMat);
    div.position.set(cx, 0.51, 0);
    sheikhCounter.add(div);
  });

  // Continuous corrugated tin front awning over all 3 shops + tall bamboo support poles
  const wwAwning = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.08, 1.75), rustedTinMat);
  wwAwning.position.set(-0.1, 2.86, -3.95);
  wwAwning.rotation.x = 0.22;
  [-5.6, -2.2, 1.6, 5.2].forEach((bx) => {
    const bPole = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 2.75, 6), woodMat);
    bPole.position.set(bx, 1.38, -4.7);
    wavyWhiteBldg.add(bPole);
  });

  // Parked bicycle helper for the Eastward strip
  const addParkedBikeOrMoto = (
    parent: THREE.Group,
    bx: number,
    bz: number,
    isMoto: boolean,
    rotY = 0.45,
    frameColOverride?: number
  ) => {
    const bg = new THREE.Group();
    bg.position.set(bx, 0, bz);
    bg.rotation.y = rotY;
    const wheelR = isMoto ? 0.3 : 0.34;
    [-0.55, 0.55].forEach((wz) => {
      const w = new THREE.Mesh(new THREE.TorusGeometry(wheelR, isMoto ? 0.075 : 0.032, 6, 12), darkGrilleMat);
      w.rotation.y = Math.PI / 2;
      w.position.set(0, wheelR, wz);
      bg.add(w);
    });
    const frameCol = frameColOverride ?? (isMoto ? 0x111827 : 0x991b1b);
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(isMoto ? 0.26 : 0.08, isMoto ? 0.38 : 0.09, 1.12),
      new THREE.MeshLambertMaterial({ color: frameCol })
    );
    body.position.set(0, isMoto ? 0.64 : 0.58, 0);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.05, 0.05), steelGrilleMat);
    bar.position.set(0, isMoto ? 0.94 : 0.88, -0.45);
    bg.add(body, bar);
    parent.add(bg);
  };
  addParkedBikeOrMoto(wavyWhiteBldg, 3.1, -5.05, false, 1.5, 0x1f2937);

  // Corner +X Tin Shop: তারিন স্টোর (opp +50.2 to +54.2) + hanging snacks + A-frame + Gixxer black sportbike
  const tarinVoid = new THREE.Mesh(new THREE.BoxGeometry(4.1, 2.45, 3.0), shopVoidMat);
  tarinVoid.position.set(8.25, 1.22, -1.7);
  const tarinRoof = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.09, 4.4), rustedTinMat);
  tarinRoof.position.set(8.25, 2.75, -3.15);
  tarinRoof.rotation.x = 0.23;
  const tarinBanner = new THREE.Mesh(
    new THREE.PlaneGeometry(4.25, 1.25),
    new THREE.MeshBasicMaterial({ map: createTarinStoreBannerTexture() })
  );
  tarinBanner.position.set(8.25, 2.68, -5.25);
  tarinBanner.rotation.y = Math.PI;
  const tarinSnacks = new THREE.Mesh(
    new THREE.PlaneGeometry(0.95, 1.65),
    new THREE.MeshBasicMaterial({ map: createHangingSnacksTexture(), transparent: true, side: THREE.DoubleSide })
  );
  tarinSnacks.position.set(6.45, 1.38, -4.65);
  tarinSnacks.rotation.y = Math.PI;
  [6.3, 8.2, 10.1].forEach((px, idx) => {
    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.05, 2.45, 6),
      idx % 2 === 0 ? darkRedPostMat : bluePipeMat
    );
    post.position.set(px, 1.22, -5.12);
    wavyWhiteBldg.add(post);
  });
  const tarinTable = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.72, 0.85), whiteFrameMat);
  tarinTable.position.set(8.2, 0.36, -3.55);
  const tarinRoundSign = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.06, 12), blueGlassMat);
  tarinRoundSign.rotation.x = Math.PI / 2;
  tarinRoundSign.position.set(7.4, 2.05, -4.95);
  const sheikhAFrame = new THREE.Mesh(
    new THREE.BoxGeometry(0.75, 1.02, 0.08),
    new THREE.MeshBasicMaterial({ map: createSheikhPhotostatBannerTexture('aframe') })
  );
  sheikhAFrame.position.set(6.55, 0.52, -5.45);
  sheikhAFrame.rotation.x = 0.14;
  sheikhAFrame.rotation.y = Math.PI;
  addParkedBikeOrMoto(wavyWhiteBldg, 8.25, -6.15, true, 1.36, 0x0f172a);

  wavyWhiteBldg.add(
    tahsinVoid,
    tahsinBanner,
    tahsinUpPoster,
    tahsinSnacks,
    mayerVoid,
    mayerBanner,
    mayerTable,
    mayerGlassCase,
    mayerRedStool,
    mayerWaterCrate,
    mayerBiscuitBox,
    poultryCage,
    sheikhShutter,
    sheikhBanner,
    sheikhCounter,
    wwAwning,
    tarinVoid,
    tarinRoof,
    tarinBanner,
    tarinSnacks,
    tarinTable,
    tarinRoundSign,
    sheikhAFrame
  );
  opp.add(wavyWhiteBldg);

  // Poster-wrapped utility pole in front of তারিন স্টোর + upper coaching board + leafy Neem tree with nailed boards
  addPoleWithTransformers(51.9, roadEdgeZ + 1.35, 11, false);
  const tarinPoleBoard = new THREE.Mesh(
    new THREE.BoxGeometry(1.05, 1.55, 0.07),
    new THREE.MeshBasicMaterial({
      map: createShopFacadeBannerTexture('দুরন্ত’স', 'ব্যাচ স্পেশাল · ভর্তি চলছে', '#1e40af', '#f8fafc', '#dc2626'),
    })
  );
  tarinPoleBoard.position.set(51.9, 4.75, roadEdgeZ + 1.15);
  tarinPoleBoard.rotation.y = Math.PI;
  const tarinNeemTree = buildBangladeshiTreeMesh('raintree', 0.92);
  tarinNeemTree.position.set(53.75, 0.24, roadEdgeZ + 1.48);
  const neemPoster1 = new THREE.Mesh(
    new THREE.BoxGeometry(0.65, 0.92, 0.06),
    new THREE.MeshBasicMaterial({
      map: createShopFacadeBannerTexture('Bank Job', 'Special Batch', '#1e3a8a', '#fef08a', '#0284c7'),
    })
  );
  neemPoster1.position.set(53.75, 2.75, roadEdgeZ + 1.18);
  neemPoster1.rotation.y = Math.PI;
  neemPoster1.rotation.z = -0.18;
  opp.add(tarinPoleBoard, tarinNeemTree, neemPoster1);

  // -------------------------------------------------------------------------
  // 20. RUSTED-TIN BANANA & TEA STALL (BRICKS ON ROOF, BLUE/YELLOW BENCHES) + 4F WHITE/BLUE BACKDROP (+54.8 to +65.4)
  // -------------------------------------------------------------------------
  const tinTeaRow = new THREE.Group();
  tinTeaRow.position.set(60.1, 0.24, shopBaseZ - 0.6);
  const tinSilverRoofMat = new THREE.MeshLambertMaterial({
    map: createCorrugatedTinTexture('#b8c0c8', '#64748b', 5, 2),
  });
  const tinRustedSheetMat = new THREE.MeshLambertMaterial({
    map: createCorrugatedTinTexture('#a88773', '#5c4b41', 5, 2),
  });
  const royalBlueWinMat = new THREE.MeshLambertMaterial({ color: 0x1d4ed8 });
  const pinkCartMat = new THREE.MeshLambertMaterial({ color: 0xf472b6 });
  const bananaYellowMat = new THREE.MeshLambertMaterial({ color: 0xfacc15 });

  const teaBack = new THREE.Mesh(new THREE.BoxGeometry(10.4, 2.5, 3.6), shopVoidMat);
  teaBack.position.set(0, 1.25, 0.9);
  const teaRoof = new THREE.Mesh(new THREE.BoxGeometry(11.0, 0.09, 6.0), tinRustedSheetMat);
  teaRoof.position.set(0, 2.74, -0.45);
  teaRoof.rotation.x = 0.21;
  tinTeaRow.add(teaBack, teaRoof);

  // Signature concrete bricks & weathered wooden planks resting on top of the tin roof sheets
  [-4.1, -2.4, -0.5, 1.4, 3.3, 4.6].forEach((rx, idx) => {
    const rw = idx % 2 === 0 ? 0.34 : 0.72;
    const rh = idx % 2 === 0 ? 0.14 : 0.08;
    const weight = new THREE.Mesh(
      new THREE.BoxGeometry(rw, rh, 0.24),
      idx % 2 === 0 ? concreteMat : woodMat
    );
    weight.position.set(rx, 2.26 + (idx % 3) * 0.12, -2.75 + (idx % 2) * 0.45);
    weight.rotation.x = 0.21;
    weight.rotation.y = (idx - 2) * 0.14;
    tinTeaRow.add(weight);
  });

  // Front blue & yellow posts
  [-5.1, -2.5, 0.1, 2.7, 5.1].forEach((px, idx) => {
    const bot = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.25, 6), yellowSteelMat);
    bot.position.set(px, 0.62, -3.28);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 1.25, 6), bluePipeMat);
    top.position.set(px, 1.88, -3.28);
    if (idx === 4) {
      bot.material = woodMat;
      top.material = woodMat;
    }
    tinTeaRow.add(bot, top);
  });

  // Low royal-blue concrete curb wall + blue-and-yellow striped benches on both -X and +X sides
  const teaLowWall = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.68, 0.32), royalBlueWinMat);
  teaLowWall.position.set(-4.05, 0.34, -2.55);
  tinTeaRow.add(teaLowWall);
  const addStripedBench = (bx: number, bz: number, lenX: number, lenZ: number) => {
    const bg = new THREE.Group();
    bg.position.set(bx, 0, bz);
    const topL = new THREE.Mesh(
      new THREE.BoxGeometry(lenX > lenZ ? lenX : lenX * 0.5, 0.08, lenX > lenZ ? lenZ * 0.5 : lenZ),
      bluePipeMat
    );
    topL.position.set(lenX > lenZ ? 0 : -lenX * 0.25, 0.42, lenX > lenZ ? -lenZ * 0.25 : 0);
    const topR = new THREE.Mesh(
      new THREE.BoxGeometry(lenX > lenZ ? lenX : lenX * 0.5, 0.08, lenX > lenZ ? lenZ * 0.5 : lenZ),
      yellowSteelMat
    );
    topR.position.set(lenX > lenZ ? 0 : lenX * 0.25, 0.42, lenX > lenZ ? lenZ * 0.25 : 0);
    const legs = new THREE.Mesh(new THREE.BoxGeometry(lenX * 0.85, 0.38, lenZ * 0.85), woodMat);
    legs.position.y = 0.19;
    bg.add(legs, topL, topR);
    tinTeaRow.add(bg);
  };
  addStripedBench(-2.9, -3.45, 2.35, 0.52);
  addStripedBench(3.35, -3.15, 0.54, 1.95);
  addStripedBench(4.05, -3.15, 0.54, 1.95);

  // Center banana & snack table (green/yellow banana hands stacked + glass jar shelf behind)
  const bananaTable = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.78, 0.72), yellowSteelMat);
  bananaTable.position.set(-0.2, 0.39, -2.15);
  tinTeaRow.add(bananaTable);
  [-0.65, -0.2, 0.25].forEach((bx) => {
    const bunch = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), bananaYellowMat);
    bunch.scale.set(1.2, 0.65, 1.0);
    bunch.position.set(bx, 0.88, -2.18);
    tinTeaRow.add(bunch);
  });
  const teaSnackHang = new THREE.Mesh(
    new THREE.PlaneGeometry(0.9, 1.45),
    new THREE.MeshBasicMaterial({ map: createHangingSnacksTexture(), transparent: true, side: THREE.DoubleSide })
  );
  teaSnackHang.position.set(-4.3, 1.45, -3.25);
  teaSnackHang.rotation.y = Math.PI;
  tinTeaRow.add(teaSnackHang);

  // Maroon/red bicycle on +X corner + pink pitha cart
  addParkedBikeOrMoto(tinTeaRow, 4.45, -4.05, false, 1.42, 0x991b1b);
  const pithaCart = new THREE.Group();
  pithaCart.position.set(4.95, 0, -3.6);
  const pCartBody = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.82, 0.74), pinkCartMat);
  pCartBody.position.y = 0.52;
  const lid = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.2, 0.14, 10),
    new THREE.MeshLambertMaterial({ color: 0xdc2626 })
  );
  lid.position.set(0, 0.98, 0);
  pithaCart.add(pCartBody, lid);
  tinTeaRow.add(pithaCart);

  // 4-story crisp white & royal-blue stair-tower building behind the tin stalls (+ unfinished top pillar frame)
  const whiteBlueHouse = new THREE.Group();
  whiteBlueHouse.position.set(0.4, 0, 5.8);
  const wbhBody = new THREE.Mesh(new THREE.BoxGeometry(10.2, 10.6, 5.8), whiteFrameMat);
  wbhBody.position.set(-0.6, 5.3, 0);
  const wbhTower = new THREE.Mesh(new THREE.BoxGeometry(2.5, 11.4, 6.1), whiteFrameMat);
  wbhTower.position.set(4.6, 5.7, -0.2);
  whiteBlueHouse.add(wbhBody, wbhTower);
  [3.2, 6.4, 9.6].forEach((wy, idx) => {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.22, 6.1), concreteMat);
    slab.position.set(-0.6, wy, -0.08);
    whiteBlueHouse.add(slab);
    if (idx < 2) {
      [-3.2, -0.6, 2.0].forEach((wx) => {
        const bWin = new THREE.Mesh(new THREE.BoxGeometry(1.72, 1.42, 0.16), pickBuildingWindowMat());
        bWin.position.set(wx, wy + 1.55, -2.92);
        whiteBlueHouse.add(bWin);
      });
      const slit = new THREE.Mesh(new THREE.BoxGeometry(0.65, 2.05, 0.16), pickBuildingWindowMat());
      slit.position.set(4.6, wy + 1.5, -3.26);
      whiteBlueHouse.add(slit);
    }
  });
  [-4.8, -0.6, 3.6].forEach((cx) => {
    const topStub = new THREE.Mesh(new THREE.BoxGeometry(0.34, 2.4, 0.34), concreteMat);
    topStub.position.set(cx, 11.8, -2.7);
    whiteBlueHouse.add(topStub);
  });
  const topBeam = new THREE.Mesh(new THREE.BoxGeometry(10.2, 0.3, 0.38), concreteMat);
  topBeam.position.set(-0.6, 12.95, -2.7);
  whiteBlueHouse.add(topBeam);
  tinTeaRow.add(whiteBlueHouse);
  opp.add(tinTeaRow);

  // -------------------------------------------------------------------------
  // 21. IFIC BANK & শামীম ভাইয়ের হোটেল + EXPOSED RED-BRICK WING (ডেন্টাল-চেম্বার, জাকিয়া ফার্মেসী, ইউনুচ স্টোর) (+66.4 to +84.2)
  // -------------------------------------------------------------------------
  const ificBldg = new THREE.Group();
  ificBldg.position.set(75.3, 0.24, shopBaseZ);
  const creamPlasterMat = new THREE.MeshLambertMaterial({ color: 0xe7e2d7 });
  const exposedBrickMat = new THREE.MeshLambertMaterial({ map: createExposedBrickConcreteTexture(4, 2) });

  // -X Right Half (cream plaster, width 10.2m: -8.8 .. +1.4) + +X Left Wing (exposed red brick, width 7.4m: +1.4 .. +8.8)
  const ificCreamBody = new THREE.Mesh(new THREE.BoxGeometry(10.2, 6.8, 6.4), creamPlasterMat);
  ificCreamBody.position.set(-3.7, 3.4, 0);
  const ificBrickBody = new THREE.Mesh(new THREE.BoxGeometry(7.4, 6.8, 6.4), exposedBrickMat);
  ificBrickBody.position.set(5.1, 3.4, 0);
  ificBldg.add(ificCreamBody, ificBrickBody);

  // Shared open 3rd-floor unfinished concrete pillar frame & wide flat roof slab
  const ificRoofSlab = new THREE.Mesh(new THREE.BoxGeometry(18.0, 0.34, 7.1), concreteMat);
  ificRoofSlab.position.set(0, 10.1, -0.25);
  ificBldg.add(ificRoofSlab);
  [-8.5, -4.4, -0.2, 4.0, 8.4].forEach((px) => {
    [-3.15, 2.8].forEach((pz) => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.42, 3.25, 0.42), concreteMat);
      col.position.set(px, 8.45, pz);
      ificBldg.add(col);
    });
  });

  // Exposed-brick 2F piers & brick parapet wall + Grameenphone "১ নম্বর নেটওয়ার্ক" wall sign + laundry line (+X wing)
  [2.1, 5.2, 8.3].forEach((bx) => {
    const bPier = new THREE.Mesh(new THREE.BoxGeometry(0.95, 3.55, 0.55), exposedBrickMat);
    bPier.position.set(bx, 5.15, -3.28);
    ificBldg.add(bPier);
  });
  const brickParapet2F = new THREE.Mesh(new THREE.BoxGeometry(6.4, 1.35, 0.35), exposedBrickMat);
  brickParapet2F.position.set(5.2, 7.45, -3.18);
  const gpWallSign = new THREE.Mesh(
    new THREE.PlaneGeometry(2.55, 0.92),
    new THREE.MeshBasicMaterial({ map: createGrameenphoneSignTexture() })
  );
  gpWallSign.position.set(3.65, 3.92, -3.38);
  gpWallSign.rotation.y = Math.PI;
  const gpBalcWin = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.45, 0.14), shopVoidMat);
  gpBalcWin.position.set(3.65, 5.2, -3.22);
  const gpLaundry = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.65, 0.06), clothTarpMat);
  gpLaundry.position.set(3.8, 4.95, -3.32);
  ificBldg.add(brickParapet2F, gpWallSign, gpBalcWin, gpLaundry);

  // IFIC 2F fascia + 3 posters + remittance board + perpendicular blade sign + 3 white AC units (-X half)
  const ificFascia = new THREE.Mesh(
    new THREE.PlaneGeometry(9.8, 1.0),
    new THREE.MeshBasicMaterial({ map: createIficBankFasciaTexture() })
  );
  ificFascia.position.set(-3.7, 6.28, -3.25);
  ificFascia.rotation.y = Math.PI;
  const ificPosters = new THREE.Mesh(
    new THREE.PlaneGeometry(9.6, 2.2),
    new THREE.MeshBasicMaterial({ map: createIficPosterTrioTexture() })
  );
  ificPosters.position.set(-3.7, 4.6, -3.24);
  ificPosters.rotation.y = Math.PI;
  const ificRemit = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 1.08),
    new THREE.MeshBasicMaterial({ map: createIficRemittanceBoardTexture() })
  );
  ificRemit.position.set(-6.6, 3.95, -3.32);
  ificRemit.rotation.y = Math.PI;

  const ificBladeTex = createIficBladeSignTexture();
  const ificBladeFrame = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.35, 0.95), whiteFrameMat);
  ificBladeFrame.position.set(-8.95, 4.75, -3.55);
  const ificBladeF1 = new THREE.Mesh(
    new THREE.PlaneGeometry(0.92, 1.3),
    new THREE.MeshBasicMaterial({ map: ificBladeTex })
  );
  ificBladeF1.position.set(-9.03, 4.75, -3.55);
  ificBladeF1.rotation.y = -Math.PI / 2;
  const ificBladeF2 = ificBladeF1.clone();
  ificBladeF2.position.x = -8.87;
  ificBladeF2.rotation.y = Math.PI / 2;
  [-1.6, 0.2, 2.0].forEach((az) => {
    const ac = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.54, 0.78), whiteFrameMat);
    ac.position.set(-9.0, 5.1, az);
    ificBldg.add(ac);
  });

  // Ground floor (-X right): শামীম ভাইয়ের হোটেল + food showcase + table + corrugated tin awning
  const shamimVoid = new THREE.Mesh(new THREE.BoxGeometry(9.8, 2.55, 0.5), _shopOpenWarmMat);
  shamimVoid.position.set(-3.7, 1.28, -3.02);
  const shamimSpill = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 4.8), _shopLightPoolMat);
  shamimSpill.rotation.x = -Math.PI / 2;
  shamimSpill.position.set(-3.5, 0.05, -5.0);
  ificBldg.add(shamimSpill);
  const shamimAwning = new THREE.Mesh(new THREE.BoxGeometry(10.1, 0.09, 2.6), tinSilverRoofMat);
  shamimAwning.position.set(-3.75, 2.86, -4.3);
  shamimAwning.rotation.x = 0.22;
  const shamimSign = new THREE.Mesh(
    new THREE.PlaneGeometry(4.65, 1.08),
    new THREE.MeshBasicMaterial({ map: createShamimHotelBannerTexture() })
  );
  shamimSign.position.set(-1.35, 2.95, -3.32);
  shamimSign.rotation.y = Math.PI;
  const nirapodSign = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 0.55),
    new THREE.MeshBasicMaterial({ map: createShopFacadeBannerTexture('নিরাপদ', 'ফাস্ট ফুড এন্ড জুস কর্নার', '#f1f5f9', '#0f172a', '#16a34a') })
  );
  nirapodSign.position.set(-6.6, 3.05, -3.32);
  nirapodSign.rotation.y = Math.PI;
  const foodCounter = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.96, 0.72), whiteFrameMat);
  foodCounter.position.set(-4.6, 0.48, -4.25);
  const shamimTable = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.74, 0.75), woodMat);
  shamimTable.position.set(-3.1, 0.37, -4.65);

  // Ground floor (+X left exposed-brick wing): ডেন্টাল-চেম্বার, মেসার্স জাকিয়া ফার্মেসী (+ রকেট valance), ইউনুচ স্টোর
  const wingVoid = new THREE.Mesh(new THREE.BoxGeometry(7.3, 2.55, 0.5), _shopOpenCoolMat);
  wingVoid.position.set(5.1, 1.28, -3.02);
  const dentalBanner = new THREE.Mesh(
    new THREE.PlaneGeometry(1.45, 1.12),
    new THREE.MeshBasicMaterial({ map: createDentalChamberBannerTexture() })
  );
  dentalBanner.position.set(1.65, 2.95, -3.32);
  dentalBanner.rotation.y = Math.PI;
  const jakiaBanner = new THREE.Mesh(
    new THREE.PlaneGeometry(3.05, 1.12),
    new THREE.MeshBasicMaterial({ map: createJakiaPharmacyBannerTexture() })
  );
  jakiaBanner.position.set(3.95, 2.95, -3.32);
  jakiaBanner.rotation.y = Math.PI;
  const yunuchBanner = new THREE.Mesh(
    new THREE.PlaneGeometry(3.35, 1.12),
    new THREE.MeshBasicMaterial({ map: createYunuchStoreBannerTexture() })
  );
  yunuchBanner.position.set(7.15, 2.95, -3.32);
  yunuchBanner.rotation.y = Math.PI;

  const yunuchShutter = new THREE.Mesh(
    new THREE.BoxGeometry(2.8, 2.35, 0.16),
    new THREE.MeshLambertMaterial({ color: 0x78350f })
  );
  yunuchShutter.position.set(7.2, 1.18, -3.08);
  const wingAwning = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.09, 2.55), tinSilverRoofMat);
  wingAwning.position.set(5.6, 2.84, -4.28);
  wingAwning.rotation.x = 0.22;
  const rocketValance = new THREE.Mesh(
    new THREE.PlaneGeometry(2.65, 0.72),
    new THREE.MeshBasicMaterial({ map: createRocketValanceBannerTexture(), side: THREE.DoubleSide })
  );
  rocketValance.position.set(4.55, 2.18, -5.38);
  rocketValance.rotation.y = Math.PI;
  const freeFlag = new THREE.Mesh(
    new THREE.BoxGeometry(0.45, 1.18, 0.05),
    new THREE.MeshBasicMaterial({ map: createShopFacadeBannerTexture('ফ্রি', 'বিকাশ পে', '#dc2626', '#ffffff', '#1d4ed8') })
  );
  freeFlag.position.set(1.55, 1.85, -4.15);
  const wingSnacks = new THREE.Mesh(
    new THREE.PlaneGeometry(0.9, 1.42),
    new THREE.MeshBasicMaterial({ map: createHangingSnacksTexture(), transparent: true, side: THREE.DoubleSide })
  );
  wingSnacks.position.set(2.85, 1.65, -4.65);
  wingSnacks.rotation.y = Math.PI;

  [-8.3, -4.6, -0.9, 2.4, 4.9, 7.6].forEach((px, idx) => {
    const bBot = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.25, 6), yellowSteelMat);
    bBot.position.set(px, 0.62, -5.42);
    const bTop = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.055, 1.32, 6),
      idx % 2 === 0 ? bluePipeMat : yellowSteelMat
    );
    bTop.position.set(px, 1.9, -5.42);
    ificBldg.add(bBot, bTop);
  });

  // Red bicycle & maroon motorcycle outside ইউনুচ স্টোর / জাকিয়া ফার্মেসী (003826)
  addParkedBikeOrMoto(ificBldg, 7.45, -5.85, false, 1.48, 0x991b1b);
  addParkedBikeOrMoto(ificBldg, 4.75, -6.05, true, 1.28, 0x7f1d1d);

  ificBldg.add(
    ificFascia,
    ificPosters,
    ificRemit,
    ificBladeFrame,
    ificBladeF1,
    ificBladeF2,
    shamimVoid,
    shamimAwning,
    shamimSign,
    nirapodSign,
    foodCounter,
    shamimTable,
    wingVoid,
    dentalBanner,
    jakiaBanner,
    yunuchBanner,
    yunuchShutter,
    wingAwning,
    rocketValance,
    freeFlag,
    wingSnacks
  );
  opp.add(ificBldg);

  // 3-Transformer concrete pole at opp x = +66.4 with yellow/black "ফুড চয়েস হোটেল এন্ড রেস্টুরেন্ট" board
  addPoleWithTransformers(66.4, roadEdgeZ + 1.25, 12, true);
  const foodChoiceBoard = new THREE.Mesh(
    new THREE.BoxGeometry(1.48, 0.98, 0.08),
    new THREE.MeshBasicMaterial({ map: createFoodChoicePolePosterTexture() })
  );
  foodChoiceBoard.position.set(66.4, 2.45, roadEdgeZ + 1.02);
  foodChoiceBoard.rotation.y = Math.PI;
  opp.add(foodChoiceBoard);

  // -------------------------------------------------------------------------
  // 22. 2-STORY RAW-CEMENT BUILDING: LAB-CONCERN + চাউলের আড়ৎ + ASTORIA CAMPUS + TWIN AIRTEL (উজ্জ্বল টি স্টোর) (+85.0 to +99.4)
  // -------------------------------------------------------------------------
  const rawCementBldg = new THREE.Group();
  rawCementBldg.position.set(92.2, 0.24, shopBaseZ);
  const rawCementMat = new THREE.MeshLambertMaterial({ color: 0xa6a39c });
  const picketWhiteMat = new THREE.MeshLambertMaterial({ color: 0xf8fafc });
  const redPostMat = new THREE.MeshLambertMaterial({ color: 0xdc2626 });

  const rcBody = new THREE.Mesh(new THREE.BoxGeometry(14.2, 6.8, 6.4), rawCementMat);
  rcBody.position.set(0, 3.4, 0);
  rawCementBldg.add(rcBody);

  // Two protruding 2F raw concrete balcony sunshade bays + laundry clothes on left (+X) balcony railing
  [-3.55, 3.55].forEach((bx, bIdx) => {
    const topHood = new THREE.Mesh(new THREE.BoxGeometry(6.3, 0.24, 1.35), rawCementMat);
    topHood.position.set(bx, 6.65, -3.72);
    const botSlab = new THREE.Mesh(new THREE.BoxGeometry(6.3, 0.22, 1.35), rawCementMat);
    botSlab.position.set(bx, 3.45, -3.72);
    [-2.98, 2.98].forEach((cx) => {
      const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.15, 1.35), rawCementMat);
      cheek.position.set(bx + cx, 5.05, -3.72);
      rawCementBldg.add(cheek);
    });
    const backWin = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.85, 0.16), pickBuildingWindowMat());
    backWin.position.set(bx, 5.05, -3.22);
    const stub = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.15, 0.32), rawCementMat);
    stub.position.set(bx - 2.6, 7.32, -3.2);
    rawCementBldg.add(topHood, botSlab, backWin, stub);
    if (bIdx === 1) {
      const redLungi = new THREE.Mesh(
        new THREE.BoxGeometry(1.15, 1.18, 0.06),
        new THREE.MeshLambertMaterial({ color: 0xdc2626 })
      );
      redLungi.position.set(bx + 0.5, 4.35, -4.38);
      const whiteShirt = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.65, 0.06), whiteFrameMat);
      whiteShirt.position.set(bx - 0.85, 4.65, -4.38);
      const balcRailWall = new THREE.Mesh(new THREE.BoxGeometry(6.1, 0.88, 0.16), rawCementMat);
      balcRailWall.position.set(bx, 3.88, -4.32);
      rawCementBldg.add(redLungi, whiteShirt, balcRailWall);
    }
  });

  // -X Right End (closest to ইউনুচ স্টোর): LAB-CONCERN + মায়ের দোয়া চাউলের আড়ৎ + blue shutter + stacked red gas cylinders
  const labConcernSign = new THREE.Mesh(
    new THREE.PlaneGeometry(4.1, 0.68),
    new THREE.MeshBasicMaterial({ map: createLabConcernBannerTexture() })
  );
  labConcernSign.position.set(-5.15, 3.12, -3.35);
  labConcernSign.rotation.y = Math.PI;
  const chaulSign = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 0.72),
    new THREE.MeshBasicMaterial({ map: createChaulerArothBannerTexture() })
  );
  chaulSign.position.set(-5.15, 2.25, -3.36);
  chaulSign.rotation.y = Math.PI;
  const chaulShutter = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.1, 0.18), blueGlassMat);
  chaulShutter.position.set(-5.45, 1.05, -3.22);
  [-5.95, -5.5].forEach((gx) => {
    const cyl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.16, 0.68, 10),
      new THREE.MeshLambertMaterial({ color: 0xdc2626 })
    );
    cyl.position.set(gx, 0.34, -4.1);
    rawCementBldg.add(cyl);
  });

  // Center-Right (-X): Astoria Campus (round green crest + white plate) + olive-beige striped awning + white picket fence + Pepsi fridge
  const astoriaLogo = new THREE.Mesh(
    new THREE.PlaneGeometry(1.22, 1.48),
    new THREE.MeshBasicMaterial({ map: createAstoriaCampusSignTexture() })
  );
  astoriaLogo.position.set(-1.65, 4.95, -3.28);
  astoriaLogo.rotation.y = Math.PI;
  const astoriaVent = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.25, 0.12), shopVoidMat);
  astoriaVent.position.set(-1.65, 6.18, -3.25);
  const stripedAwning = new THREE.Mesh(
    new THREE.BoxGeometry(3.85, 0.1, 2.15),
    new THREE.MeshLambertMaterial({ map: createStripedAwningTexture('#f5f0e6', '#a39b7d', 5) })
  );
  stripedAwning.position.set(-1.85, 2.65, -4.18);
  stripedAwning.rotation.x = 0.34;
  const astoriaVoid = new THREE.Mesh(new THREE.BoxGeometry(3.6, 2.45, 0.4), shopVoidMat);
  astoriaVoid.position.set(-1.85, 1.22, -3.05);
  const picketRail = new THREE.Mesh(new THREE.BoxGeometry(3.65, 0.08, 0.08), picketWhiteMat);
  picketRail.position.set(-3.1, 0.62, -5.35);
  rawCementBldg.add(picketRail);
  for (let px = -4.8; px <= -1.4; px += 0.3) {
    const pkt = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.88, 0.05), picketWhiteMat);
    pkt.position.set(px, 0.44, -5.35);
    rawCementBldg.add(pkt);
  }
  const blueFridge = new THREE.Mesh(new THREE.BoxGeometry(0.72, 1.72, 0.68), royalBlueWinMat);
  blueFridge.position.set(0.15, 0.86, -4.45);
  addParkedBikeOrMoto(rawCementBldg, -3.05, -5.65, true, 1.25, 0x0f172a);

  // +X Left Half: Twin red-orange "airtel · উজ্জ্বল টি স্টোর" banners + dense hanging snacks + red MILKI chest freezer
  const ujjolVoid = new THREE.Mesh(new THREE.BoxGeometry(6.7, 2.45, 0.5), shopVoidMat);
  ujjolVoid.position.set(3.65, 1.22, -3.05);
  const ujjolRoof = new THREE.Mesh(new THREE.BoxGeometry(6.9, 0.1, 2.55), tinSilverRoofMat);
  ujjolRoof.position.set(3.65, 2.82, -4.25);
  ujjolRoof.rotation.x = 0.22;
  const airtelTex = createUjjolTeaAirtelBannerTexture();
  [1.95, 5.25].forEach((ax) => {
    const ab = new THREE.Mesh(
      new THREE.PlaneGeometry(3.25, 1.02),
      new THREE.MeshBasicMaterial({ map: airtelTex })
    );
    ab.position.set(ax, 2.58, -5.42);
    ab.rotation.y = Math.PI;
    rawCementBldg.add(ab);
  });
  [0.65, 3.65, 6.75].forEach((px, idx) => {
    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.055, 2.55, 6),
      idx % 2 === 0 ? redPostMat : yellowSteelMat
    );
    post.position.set(px, 1.28, -5.38);
    rawCementBldg.add(post);
  });
  [1.05, 2.05, 4.35, 5.55].forEach((hx) => {
    const sn = new THREE.Mesh(
      new THREE.PlaneGeometry(0.88, 1.55),
      new THREE.MeshBasicMaterial({ map: createHangingSnacksTexture(), transparent: true, side: THREE.DoubleSide })
    );
    sn.position.set(hx, 1.45, -5.12);
    sn.rotation.y = Math.PI;
    rawCementBldg.add(sn);
  });
  const milkiFreezer = new THREE.Mesh(
    new THREE.BoxGeometry(1.12, 0.84, 0.64),
    new THREE.MeshLambertMaterial({ color: 0xdc2626 })
  );
  milkiFreezer.position.set(3.45, 0.42, -4.45);

  rawCementBldg.add(
    labConcernSign,
    chaulSign,
    chaulShutter,
    astoriaLogo,
    astoriaVent,
    stripedAwning,
    astoriaVoid,
    blueFridge,
    ujjolVoid,
    ujjolRoof,
    milkiFreezer
  );
  opp.add(rawCementBldg);

  // -------------------------------------------------------------------------
  // 23. 2-STORY RAW-CEMENT STAIR TOWER & GRILLE BALCONY ("আপন হোটেল") + COUNTER & MOTO (+99.6 to +109.0)
  // -------------------------------------------------------------------------
  const aponBldg = new THREE.Group();
  aponBldg.position.set(104.3, 0.24, shopBaseZ);
  const aponBody = new THREE.Mesh(new THREE.BoxGeometry(9.2, 6.9, 6.2), rawCementMat);
  aponBody.position.set(0, 3.45, 0);
  // Protruding -X stairwell tower with narrow vertical royal-blue slit window
  const aponStairTower = new THREE.Mesh(new THREE.BoxGeometry(2.65, 7.6, 6.6), rawCementMat);
  aponStairTower.position.set(-3.1, 3.8, -0.22);
  const aponBlueSlit = new THREE.Mesh(new THREE.BoxGeometry(0.68, 2.2, 0.16), royalBlueWinMat);
  aponBlueSlit.position.set(-3.1, 5.1, -3.54);
  // 2F +X grille balcony with concrete bottom wall + draped cloth tarp
  const aponBalc = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.95, 0.95), rawCementMat);
  aponBalc.position.set(1.3, 3.8, -3.45);
  const aponTarp = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.35, 0.08), clothTarpMat);
  aponTarp.position.set(0.1, 5.05, -3.88);
  aponBldg.add(aponBody, aponStairTower, aponBlueSlit, aponBalc, aponTarp);
  for (let gx = -1.4; gx <= 3.9; gx += 0.42) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.035, 1.9, 0.035), steelGrilleMat);
    bar.position.set(gx, 5.2, -3.85);
    aponBldg.add(bar);
  }

  // Ground: আপন হোটেল upper banner + orange food photo sign + tin awning + lower counter panel + motorcycle
  const aponVoid = new THREE.Mesh(new THREE.BoxGeometry(8.8, 2.45, 0.5), shopVoidMat);
  aponVoid.position.set(0, 1.22, -3.05);
  const aponRoof = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.1, 2.55), tinSilverRoofMat);
  aponRoof.position.set(0, 2.82, -4.3);
  aponRoof.rotation.x = 0.22;
  const aponSign = new THREE.Mesh(
    new THREE.PlaneGeometry(3.85, 1.05),
    new THREE.MeshBasicMaterial({ map: createAponHotelBannerTexture() })
  );
  aponSign.position.set(-1.6, 2.6, -5.45);
  aponSign.rotation.y = Math.PI;
  const aponPhotoSign = new THREE.Mesh(
    new THREE.PlaneGeometry(2.85, 1.02),
    new THREE.MeshBasicMaterial({ map: createBoishakhiHotelBannerTexture() })
  );
  aponPhotoSign.position.set(1.85, 2.58, -5.45);
  aponPhotoSign.rotation.y = Math.PI;
  [-4.2, -1.2, 1.6, 4.3].forEach((px, idx) => {
    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.055, 2.55, 6),
      idx % 2 === 0 ? bluePipeMat : yellowSteelMat
    );
    post.position.set(px, 1.28, -5.38);
    aponBldg.add(post);
  });
  const aponCounter = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 0.88, 0.65),
    new THREE.MeshBasicMaterial({ map: createAponHotelBannerTexture() })
  );
  aponCounter.position.set(-0.2, 0.44, -4.65);
  addParkedBikeOrMoto(aponBldg, 1.15, -5.95, true, 1.15, 0x111827);
  aponBldg.add(aponVoid, aponRoof, aponSign, aponPhotoSign, aponCounter);
  opp.add(aponBldg);
  addPoleWithTransformers(102.4, roadEdgeZ + 1.35, 13, false);

  // -------------------------------------------------------------------------
  // 24. 2-STORY EXPOSED RED-BRICK BUILDING WITH DOUBLE STEPS, CENTER RAMP & JONY STATIONERY (+109.6 to +124.4)
  // -------------------------------------------------------------------------
  const jonyBldg = new THREE.Group();
  jonyBldg.position.set(117.0, 0.24, shopBaseZ);
  const jonyBlueTinMat = new THREE.MeshLambertMaterial({
    map: createCorrugatedTinTexture('#1d4ed8', '#1e40af', 4, 2),
  });
  const jonyGreenShutterMat = new THREE.MeshLambertMaterial({ color: 0x15803d });

  // Ground concrete base + 2F exposed brick bays + concrete lintel/roof beam bands + rebar stubs
  const jbBase = new THREE.Mesh(new THREE.BoxGeometry(14.8, 3.85, 6.4), concreteMat);
  jbBase.position.set(0, 1.92, 0);
  const jbUpperL = new THREE.Mesh(new THREE.BoxGeometry(5.1, 3.4, 6.4), exposedBrickMat);
  jbUpperL.position.set(-4.85, 5.55, 0);
  const jbUpperR = new THREE.Mesh(new THREE.BoxGeometry(5.1, 3.4, 6.4), exposedBrickMat);
  jbUpperR.position.set(4.85, 5.55, 0);
  const jbUpperC = new THREE.Mesh(new THREE.BoxGeometry(4.4, 3.4, 5.8), exposedBrickMat);
  jbUpperC.position.set(0, 5.55, 0.3);
  const jbBeamBand = new THREE.Mesh(new THREE.BoxGeometry(15.0, 0.55, 6.55), rawCementMat);
  jbBeamBand.position.set(0, 4.02, -0.05);
  const jbRoofParapet = new THREE.Mesh(new THREE.BoxGeometry(15.0, 0.58, 6.55), rawCementMat);
  jbRoofParapet.position.set(0, 7.52, -0.05);
  jonyBldg.add(jbBase, jbUpperL, jbUpperR, jbUpperC, jbBeamBand, jbRoofParapet);

  [-7.0, -2.4, 2.4, 7.0].forEach((rx) => {
    const stub = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.85, 0.32), rawCementMat);
    stub.position.set(rx, 8.2, -3.0);
    jonyBldg.add(stub);
  });
  // Twin vertical white PVC drain pipes on -X corner wall
  [-7.18, -7.02].forEach((px) => {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 6.8, 6), whiteFrameMat);
    pipe.position.set(px, 3.4, -3.26);
    jonyBldg.add(pipe);
  });

  // 2F diamond-and-ring SS grille on -X balcony & SS-barred window on +X bay
  [-4.85, 4.85].forEach((wx, idx) => {
    const wVoid = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.85, 0.18), shopVoidMat);
    wVoid.position.set(wx, 5.45, -3.22);
    jonyBldg.add(wVoid);
    for (let gy = -0.6; gy <= 0.61; gy += 0.34) {
      const hBar = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.035, 0.04), steelGrilleMat);
      hBar.position.set(wx, 5.45 + gy, -3.32);
      jonyBldg.add(hBar);
    }
    for (let gx = -1.4; gx <= 1.41; gx += 0.7) {
      const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.035, 1.85, 0.04), steelGrilleMat);
      vBar.position.set(wx + gx, 5.45, -3.32);
      jonyBldg.add(vBar);
      if (idx === 0) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.024, 5, 10), steelGrilleMat);
        ring.position.set(wx + gx, 5.25, -3.34);
        jonyBldg.add(ring);
      }
    }
  });

  // Two wide 6-step concrete stair flights flanking steep central concrete ramp
  for (let st = 0; st < 6; st++) {
    const sh = (st + 1) * 0.16;
    const treadR = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.17, 2.2 - st * 0.32), concreteMat);
    treadR.position.set(-0.9, sh - 0.08, -4.3 + st * 0.16);
    const treadL = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.17, 2.2 - st * 0.32), concreteMat);
    treadL.position.set(4.5, sh - 0.08, -4.3 + st * 0.16);
    jonyBldg.add(treadR, treadL);
  }
  const centerRamp = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.18, 2.2), concreteMat);
  centerRamp.position.set(1.75, 0.48, -4.25);
  centerRamp.rotation.x = -0.38;
  // Dark under-stair brick void & scattered rubble on -X side under অপুর হোটেল
  const underStairVoid = new THREE.Mesh(new THREE.BoxGeometry(4.1, 1.12, 1.65), shopVoidMat);
  underStairVoid.position.set(-4.75, 0.56, -4.15);
  jonyBldg.add(centerRamp, underStairVoid);

  // -X Bay ("অপুর হোটেল"): Blue corrugated awning on red posts + cream shutter + hanging banner
  const opuShutter = new THREE.Mesh(new THREE.BoxGeometry(4.1, 2.35, 0.18), creamPlasterMat);
  opuShutter.position.set(-4.85, 2.15, -3.22);
  const opuAwning = new THREE.Mesh(new THREE.BoxGeometry(4.65, 0.1, 2.15), jonyBlueTinMat);
  opuAwning.position.set(-4.85, 3.25, -4.18);
  opuAwning.rotation.x = 0.24;
  [-6.95, -2.75].forEach((px) => {
    const rPost = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 2.85, 6), redPostMat);
    rPost.position.set(px, 1.42, -5.12);
    jonyBldg.add(rPost);
  });
  const opuBanner = new THREE.Mesh(
    new THREE.PlaneGeometry(3.4, 1.0),
    new THREE.MeshBasicMaterial({ map: createOpurHotelBannerTexture(), side: THREE.DoubleSide })
  );
  opuBanner.position.set(-4.85, 1.62, -4.95);
  opuBanner.rotation.y = Math.PI;

  // Center Bay: Collapsible gate void + yellow "ভাড়া দেওয়া হইবে" banner + glowing yellow bulb on pier
  const centerGate = new THREE.Mesh(new THREE.BoxGeometry(3.6, 2.45, 0.3), shopVoidMat);
  centerGate.position.set(0.2, 2.15, -3.12);
  const bharaBanner = new THREE.Mesh(
    new THREE.PlaneGeometry(3.45, 0.85),
    new THREE.MeshBasicMaterial({ map: createBharadewaBannerTexture() })
  );
  bharaBanner.position.set(0.2, 3.05, -3.45);
  bharaBanner.rotation.y = Math.PI;
  const wallLamp = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.28, 0.14), bananaYellowMat);
  wallLamp.position.set(2.1, 2.85, -3.32);

  // +X Bay ("জনি স্টেশনারী এন্ড কনফেকশনারী শপ"): Green shutter + green paneled door + wooden porch platform + wide banner
  const jonyShutter = new THREE.Mesh(new THREE.BoxGeometry(3.1, 2.35, 0.18), jonyGreenShutterMat);
  jonyShutter.position.set(4.1, 2.15, -3.22);
  const jonyDoor = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.25, 0.16), jonyGreenShutterMat);
  jonyDoor.position.set(6.25, 2.1, -3.22);
  const jonyWoodDeck = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.14, 1.25), woodMat);
  jonyWoodDeck.position.set(6.15, 1.05, -3.85);
  const jonyBanner = new THREE.Mesh(
    new THREE.PlaneGeometry(5.1, 1.0),
    new THREE.MeshBasicMaterial({ map: createJonyStationeryBannerTexture() })
  );
  jonyBanner.position.set(4.85, 3.68, -3.32);
  jonyBanner.rotation.y = Math.PI;

  jonyBldg.add(
    opuShutter,
    opuAwning,
    opuBanner,
    centerGate,
    bharaBanner,
    wallLamp,
    jonyShutter,
    jonyDoor,
    jonyWoodDeck,
    jonyBanner
  );
  opp.add(jonyBldg);

  // -------------------------------------------------------------------------
  // 25. TIN CRATE SHED (RIDGE PLANKS, DIAGONAL CRATE RACK, RED TUBS) + SLENDER SAPLING + 3F WHITE/BLUE BACKDROP (+125.0 to +135.8)
  // -------------------------------------------------------------------------
  const crateShedGrp = new THREE.Group();
  crateShedGrp.position.set(130.4, 0.24, shopBaseZ - 1.2);
  const shedBack = new THREE.Mesh(new THREE.BoxGeometry(7.0, 2.25, 3.4), shopVoidMat);
  shedBack.position.set(0.3, 1.12, 0.4);
  const shedRoofL = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.08, 4.4), tinSilverRoofMat);
  shedRoofL.position.set(-1.55, 2.48, -0.2);
  shedRoofL.rotation.z = 0.26;
  const shedRoofR = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.08, 4.4), tinSilverRoofMat);
  shedRoofR.position.set(2.25, 2.48, -0.2);
  shedRoofR.rotation.z = -0.26;
  // Wood plank & bricks weighing down pitched tin roof ridge
  const ridgeLog = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.11, 0.34), woodMat);
  ridgeLog.position.set(0.25, 2.65, -1.65);
  const ridgeBrick = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, 0.2), concreteMat);
  ridgeBrick.position.set(-1.35, 2.42, -2.05);
  crateShedGrp.add(shedBack, shedRoofL, shedRoofR, ridgeLog, ridgeBrick);

  // Horizontal slatted wooden crate rack + diagonal braces + white & red woven sacks outside corner
  [-0.25, 3.15].forEach((rx) => {
    const rackPost = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.75, 0.1), woodMat);
    rackPost.position.set(rx, 0.88, -2.25);
    crateShedGrp.add(rackPost);
  });
  for (let sy = 0.32; sy <= 1.6; sy += 0.26) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(3.55, 0.08, 0.06), woodMat);
    slat.position.set(1.45, sy, -2.28);
    crateShedGrp.add(slat);
  }
  const crateDiag = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.35, 0.06), woodMat);
  crateDiag.position.set(1.45, 0.95, -2.32);
  crateDiag.rotation.z = 0.72;
  const rackInnerTarp = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.75, 0.6), whiteFrameMat);
  rackInnerTarp.position.set(1.45, 0.45, -1.75);
  const redSack = new THREE.Mesh(
    new THREE.BoxGeometry(0.38, 0.54, 0.34),
    new THREE.MeshLambertMaterial({ color: 0xdc2626 })
  );
  redSack.position.set(3.25, 0.27, -2.45);
  const whiteSack = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.62, 0.36), whiteFrameMat);
  whiteSack.position.set(3.75, 0.31, -2.45);
  whiteSack.rotation.z = -0.14;
  crateShedGrp.add(crateDiag, rackInnerTarp, redSack, whiteSack);

  // Wooden table with 3 bright red plastic basins/tubs + silver pot + red plastic stool + slender corner tree
  const tubTable = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.68, 0.76), woodMat);
  tubTable.position.set(-3.15, 0.34, -2.35);
  [-3.68, -3.15, -2.62].forEach((tx, idx) => {
    const tub = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.17, 0.22, 10),
      idx === 1 ? steelGrilleMat : new THREE.MeshLambertMaterial({ color: 0xdc2626 })
    );
    tub.position.set(tx, 0.78, -2.35);
    crateShedGrp.add(tub);
  });
  const redStool = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.42, 0.32),
    new THREE.MeshLambertMaterial({ color: 0xef4444 })
  );
  redStool.position.set(-1.65, 0.21, -2.35);
  const cornerTree = buildBangladeshiTreeMesh('raintree', 0.76);
  cornerTree.position.set(-3.85, 0, -2.85);
  crateShedGrp.add(tubTable, redStool, cornerTree);

  // Backdrop 3-story crisp white house with royal-blue windows & brick rooftop room
  const whiteHouse3F = new THREE.Group();
  whiteHouse3F.position.set(0.2, 0, 6.4);
  const wh3Body = new THREE.Mesh(new THREE.BoxGeometry(9.6, 9.6, 5.8), whiteFrameMat);
  wh3Body.position.y = 4.8;
  const wh3TopRoom = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.4, 3.6), brickMat);
  wh3TopRoom.position.set(2.0, 10.8, 0.6);
  whiteHouse3F.add(wh3Body, wh3TopRoom);
  [3.2, 6.4, 9.5].forEach((wy, idx) => {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(10.0, 0.22, 6.2), concreteMat);
    slab.position.set(0, wy, -0.1);
    whiteHouse3F.add(slab);
    if (idx < 2) {
      [-2.8, 0.4, 3.2].forEach((wx) => {
        const bWin = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.45, 0.16), pickBuildingWindowMat());
        bWin.position.set(wx, wy + 1.55, -2.94);
        whiteHouse3F.add(bWin);
      });
    }
  });
  crateShedGrp.add(whiteHouse3F);
  opp.add(crateShedGrp);

  // -------------------------------------------------------------------------
  // 26. 2-STORY CREAM BUILDING ("বৈশাখী হোটেল এন্ড রেস্টুরেন্ট") + YELLOW CHATAI BALCONY + TIN STALL + UDVASH TREE (+137.0 to +153.2)
  // -------------------------------------------------------------------------
  const boishakhiGrp = new THREE.Group();
  boishakhiGrp.position.set(143.6, 0.24, shopBaseZ);
  const bambooMat = new THREE.MeshLambertMaterial({ color: 0xc29327 });

  // 2F cream building body (width 9.8m, centered at x = -1.8 -> opp +136.9..+146.7)
  const bkBody = new THREE.Mesh(new THREE.BoxGeometry(9.8, 6.85, 6.2), creamPlasterMat);
  bkBody.position.set(-1.8, 3.42, 0);
  const bkBalcRail = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.92, 0.22), creamPlasterMat);
  bkBalcRail.position.set(-1.1, 3.95, -3.72);
  const bkRoofOverhang = new THREE.Mesh(new THREE.BoxGeometry(10.1, 0.26, 1.25), creamPlasterMat);
  bkRoofOverhang.position.set(-1.8, 6.75, -3.45);
  // Twin dark ventilation slits on -X upper wall + diagonal white PVC pipe + white-wrapped sapling on -X corner
  const bkVent = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.24, 0.14), shopVoidMat);
  bkVent.position.set(-5.3, 6.1, -3.14);
  const bkPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 5.2, 6), whiteFrameMat);
  bkPipe.position.set(-6.72, 3.6, -2.8);
  const bkSapling = buildRoadsideBushMesh('sapling', 1.25, 42);
  bkSapling.position.set(-6.75, 0, -3.4);
  boishakhiGrp.add(bkBody, bkBalcRail, bkRoofOverhang, bkVent, bkPipe, bkSapling);

  // 3 yellow-ochre bamboo chick screens (chatai) + green curtain + vertical steel bars across 2F balcony
  [-2.6, -0.8, 0.9].forEach((cx, idx) => {
    const chatai = new THREE.Mesh(
      new THREE.BoxGeometry(1.45, 1.85, 0.08),
      idx === 1 ? jonyGreenShutterMat : bambooMat
    );
    chatai.position.set(cx, 5.15, -3.28);
    boishakhiGrp.add(chatai);
  });
  for (let gx = -4.4; gx <= 2.21; gx += 0.38) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.032, 1.88, 0.032), steelGrilleMat);
    bar.position.set(gx, 5.3, -3.72);
    boishakhiGrp.add(bar);
  }
  [-5.8, -2.2, 1.4].forEach((rx) => {
    const rStub = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.85, 5), darkGrilleMat);
    rStub.position.set(rx, 7.25, -3.1);
    boishakhiGrp.add(rStub);
  });

  // Ground: steep concrete ramp (+X side) + dark under-stair space (-X) + বিকাশ/নগদ cheek board + বৈশাখী হোটেল front & side banners
  const bkRamp = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.18, 2.4), concreteMat);
  bkRamp.position.set(1.5, 0.45, -4.25);
  bkRamp.rotation.x = -0.34;
  const bkUnderStair = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.25, 1.8), shopVoidMat);
  bkUnderStair.position.set(-3.1, 0.62, -4.1);
  const bkBkashBoard = new THREE.Mesh(
    new THREE.PlaneGeometry(1.45, 0.92),
    new THREE.MeshBasicMaterial({ map: createBkashNagadSideBannerTexture(), side: THREE.DoubleSide })
  );
  bkBkashBoard.position.set(-1.35, 1.15, -4.65);
  bkBkashBoard.rotation.y = Math.PI - 0.55;
  const bkAwning = new THREE.Mesh(new THREE.BoxGeometry(10.2, 0.1, 2.65), tinSilverRoofMat);
  bkAwning.position.set(-1.8, 2.82, -4.32);
  bkAwning.rotation.x = 0.22;
  const bkBanner = new THREE.Mesh(
    new THREE.PlaneGeometry(4.65, 1.12),
    new THREE.MeshBasicMaterial({ map: createBoishakhiHotelBannerTexture() })
  );
  bkBanner.position.set(-3.2, 2.48, -5.42);
  bkBanner.rotation.y = Math.PI;
  const bkSideBanner = new THREE.Mesh(
    new THREE.PlaneGeometry(2.15, 0.95),
    new THREE.MeshBasicMaterial({ map: createBoishakhiHotelBannerTexture(), side: THREE.DoubleSide })
  );
  bkSideBanner.position.set(-5.78, 2.48, -4.45);
  bkSideBanner.rotation.y = -Math.PI / 2;
  const bkSnacks = new THREE.Mesh(
    new THREE.PlaneGeometry(0.95, 1.52),
    new THREE.MeshBasicMaterial({ map: createHangingSnacksTexture(), transparent: true, side: THREE.DoubleSide })
  );
  bkSnacks.position.set(2.15, 1.65, -4.85);
  bkSnacks.rotation.y = Math.PI;
  [-5.6, -2.5, 0.4, 3.1].forEach((px, idx) => {
    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.055, 2.55, 6),
      idx % 2 === 0 ? bluePipeMat : yellowSteelMat
    );
    post.position.set(px, 1.28, -5.42);
    boishakhiGrp.add(post);
  });
  addParkedBikeOrMoto(boishakhiGrp, -4.35, -5.15, false, 1.38, 0x991b1b);

  // Adjacent low tin stall (+X edge) with cream bottom counter board + black Pulsar motorcycle + Tall Udvash Tree
  const bkSideStallVoid = new THREE.Mesh(new THREE.BoxGeometry(4.5, 2.35, 3.2), shopVoidMat);
  bkSideStallVoid.position.set(5.45, 1.18, -1.8);
  const bkSideStallRoof = new THREE.Mesh(new THREE.BoxGeometry(4.85, 0.1, 5.2), tinSilverRoofMat);
  bkSideStallRoof.position.set(5.45, 2.58, -2.8);
  bkSideStallRoof.rotation.x = 0.2;
  const bkStallBottomSign = new THREE.Mesh(
    new THREE.BoxGeometry(2.1, 0.88, 0.14),
    new THREE.MeshBasicMaterial({
      map: createShopFacadeBannerTexture('মায়ের দোয়া', 'চা-পান এন্ড কনফেকশনারী', '#fef3c7', '#7c2d12', '#15803d'),
    })
  );
  bkStallBottomSign.position.set(6.2, 0.48, -4.72);
  const udvashTree = buildBangladeshiTreeMesh('raintree', 1.48);
  udvashTree.position.set(5.95, 0, -5.45);
  const udvashBoard = new THREE.Mesh(
    new THREE.BoxGeometry(1.02, 1.88, 0.08),
    new THREE.MeshBasicMaterial({ map: createUdvashTreeBannerTexture() })
  );
  udvashBoard.position.set(5.95, 3.1, -5.82);
  udvashBoard.rotation.y = Math.PI - 0.18;
  addParkedBikeOrMoto(boishakhiGrp, 3.35, -6.05, true, 1.32, 0x0f172a);

  boishakhiGrp.add(
    bkRamp,
    bkUnderStair,
    bkBkashBoard,
    bkAwning,
    bkBanner,
    bkSideBanner,
    bkSnacks,
    bkSideStallVoid,
    bkSideStallRoof,
    bkStallBottomSign,
    udvashTree,
    udvashBoard
  );
  opp.add(boishakhiGrp);

  // -------------------------------------------------------------------------
  // 27. TWIN PITCHED-GABLE CORRUGATED TIN STALLS + 2-STORY UNFINISHED BRICK HOUSE BEHIND (+154.5 to +167.5)
  // -------------------------------------------------------------------------
  const gableStallsGrp = new THREE.Group();
  gableStallsGrp.position.set(161.0, 0.24, shopBaseZ - 0.8);

  [-3.4, 3.4].forEach((gx) => {
    const gVoid = new THREE.Mesh(new THREE.BoxGeometry(6.1, 2.3, 3.6), shopVoidMat);
    gVoid.position.set(gx, 1.15, -0.2);
    const gRoofL = new THREE.Mesh(new THREE.BoxGeometry(3.45, 0.09, 5.6), tinSilverRoofMat);
    gRoofL.position.set(gx - 1.5, 2.95, -1.0);
    gRoofL.rotation.z = 0.3;
    const gRoofR = new THREE.Mesh(new THREE.BoxGeometry(3.45, 0.09, 5.6), tinSilverRoofMat);
    gRoofR.position.set(gx + 1.5, 2.95, -1.0);
    gRoofR.rotation.z = -0.3;
    const gDeck = new THREE.Mesh(new THREE.BoxGeometry(5.9, 0.16, 1.8), woodMat);
    gDeck.position.set(gx, 0.16, -2.7);
    gableStallsGrp.add(gVoid, gRoofL, gRoofR, gDeck);
    [-2.8, 0, 2.8].forEach((px, idx) => {
      const post = new THREE.Mesh(
        new THREE.CylinderGeometry(0.055, 0.055, 2.45, 6),
        idx % 2 === 0 ? bluePipeMat : yellowSteelMat
      );
      post.position.set(gx + px, 1.22, -3.55);
      gableStallsGrp.add(post);
    });
  });

  const unfinishedBrick2F = new THREE.Mesh(new THREE.BoxGeometry(11.6, 6.4, 5.6), exposedBrickMat);
  unfinishedBrick2F.position.set(0.4, 3.2, 6.8);
  gableStallsGrp.add(unfinishedBrick2F);
  [-5.2, -1.4, 2.4, 5.8].forEach((rx) => {
    const rCol = new THREE.Mesh(new THREE.BoxGeometry(0.35, 7.6, 0.35), concreteMat);
    rCol.position.set(rx, 3.8, 4.05);
    gableStallsGrp.add(rCol);
  });
  const backPalm = buildBangladeshiTreeMesh('palm', 1.18);
  backPalm.position.set(-5.8, 0, 9.2);
  gableStallsGrp.add(backPalm);
  opp.add(gableStallsGrp);
  addPoleWithTransformers(161.8, roadEdgeZ + 1.25, 14, false);

  // -------------------------------------------------------------------------
  // 28. TREE-LINED SHOULDER, ROADSIDE STALLS & 3-STORY WHITE-AND-RED CORNER BUILDING (+171 to +218)
  // -------------------------------------------------------------------------
  [175.5, 193.5].forEach((tx, idx) => {
    const rt = buildBangladeshiTreeMesh('raintree', 1.38 + idx * 0.1);
    rt.position.set(tx, 0.24, roadEdgeZ + 1.6);
    opp.add(rt);
  });
  const farPalm = buildBangladeshiTreeMesh('palm', 1.15);
  farPalm.position.set(204.5, 0.24, shopBaseZ + 2.2);
  opp.add(farPalm);

  [181.0, 189.2].forEach((sx, idx) => {
    const sg = new THREE.Group();
    sg.position.set(sx, 0.24, shopBaseZ - 0.8);
    const body = new THREE.Mesh(new THREE.BoxGeometry(6.8, 2.4, 3.6), shopVoidMat);
    body.position.set(0, 1.2, 0.4);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(7.3, 0.1, 5.8), tinSilverRoofMat);
    roof.position.set(0, 2.68, -0.45);
    roof.rotation.x = 0.2;
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(4.4, 0.95),
      new THREE.MeshBasicMaterial({
        map: createShopFacadeBannerTexture(
          idx === 0 ? 'মায়ের দোয়া টি স্টল' : 'ভাই ভাই স্টোর',
          'যবিপ্রবি রোড, যশোর',
          idx === 0 ? '#9a3412' : '#14532d',
          '#fef08a',
          '#facc15'
        ),
      })
    );
    sign.position.set(0, 2.45, -3.22);
    sign.rotation.y = Math.PI;
    sg.add(body, roof, sign);
    [-3.1, 0, 3.1].forEach((px, pIdx) => {
      const post = new THREE.Mesh(
        new THREE.CylinderGeometry(0.055, 0.055, 2.45, 6),
        pIdx % 2 === 0 ? bluePipeMat : yellowSteelMat
      );
      post.position.set(px, 1.22, -3.15);
      sg.add(post);
    });
    opp.add(sg);
  });

  const corner3F = new THREE.Group();
  corner3F.position.set(208.5, 0.24, shopBaseZ + 1.4);
  const cBody = new THREE.Mesh(new THREE.BoxGeometry(14.5, 10.2, 7.2), whiteFrameMat);
  cBody.position.y = 5.1;
  corner3F.add(cBody);
  [3.4, 6.8, 10.1].forEach((cy) => {
    const redBand = new THREE.Mesh(new THREE.BoxGeometry(14.8, 0.32, 7.5), redBrickApronMat);
    redBand.position.set(0, cy, -0.08);
    corner3F.add(redBand);
  });
  [-6.8, -2.3, 2.3, 6.8].forEach((cx) => {
    const redPier = new THREE.Mesh(new THREE.BoxGeometry(0.48, 10.3, 7.45), redBrickApronMat);
    redPier.position.set(cx, 5.15, -0.08);
    corner3F.add(redPier);
  });
  [4.8, 8.2].forEach((wy) => {
    [-4.5, 0, 4.5].forEach((wx) => {
      const win = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.55, 0.16), pickBuildingWindowMat());
      win.position.set(wx, wy, -3.62);
      corner3F.add(win);
    });
  });
  [-2.8, -1.2].forEach((tx) => {
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.35, 10), darkGrilleMat);
    tank.position.set(tx, 10.95, -1.2);
    corner3F.add(tank);
  });
  opp.add(corner3F);
  addPoleWithTransformers(197.5, roadEdgeZ + 1.35, 15, false);

  for (let vx = 52; vx <= 214; vx += 24) {
    const bush = buildRoadsideBushMesh(vx % 48 === 0 ? 'flowering' : 'wild', 0.95, vx);
    bush.position.set(vx, 0.24, roadEdgeZ + 0.95);
    opp.add(bush);
  }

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
    const glass = new THREE.Mesh(new THREE.BoxGeometry(winW, winH, 0.16), pickBuildingWindowMat());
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
      const win = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.45, 0.16), pickBuildingWindowMat());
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
      const win = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.4, 0.16), pickBuildingWindowMat());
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

  // -------------------------------------------------------------------------
  // 29. EXTENDED SHADHINOTA SHOROK OPPOSITE STRETCH (opp -211 to -488, Parts 05-15)
  // -------------------------------------------------------------------------
  const orangeShutterMat = new THREE.MeshLambertMaterial({ color: 0xc2410c });
  const royalBlueFrameMat = new THREE.MeshLambertMaterial({ color: 0x1d4ed8 });
  const limeGreenWallMat = new THREE.MeshLambertMaterial({ color: 0x4ade80 });
  const coralPinkTrimMat = new THREE.MeshLambertMaterial({ color: 0xfb7185 });
  const paddyGoldMat = new THREE.MeshLambertMaterial({
    color: 0xbca93d,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const paddyGreenMat = new THREE.MeshLambertMaterial({
    color: 0x4d7c2b,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const paddyBundMat = new THREE.MeshLambertMaterial({ color: 0x7c6848 });
  const whiteSandMat = new THREE.MeshLambertMaterial({ color: 0xe3dccb });
  const redTowerMat = new THREE.MeshLambertMaterial({ color: 0xdc2626 });
  const whiteTowerMat = new THREE.MeshLambertMaterial({ color: 0xf8fafc });
  const sandbagMat = new THREE.MeshLambertMaterial({ color: 0xd6b868 });
  const rawCementExtMat = new THREE.MeshLambertMaterial({
    map: createExposedBrickConcreteTexture(2, 3),
  });
  const groovedCreamExtMat = new THREE.MeshLambertMaterial({
    map: createGroovedWhiteWallTexture(3, 4),
  });
  const extApronTileMat = new THREE.MeshLambertMaterial({
    map: createTerrazzoMosaicApronTexture(3, 1),
  });
  const peachExtMat = new THREE.MeshLambertMaterial({ color: 0xd99b82 });
  const extBambooMat = new THREE.MeshLambertMaterial({ color: 0x8a754c });
  const autoGreenMat = new THREE.MeshLambertMaterial({ color: 0x15803d });
  const autoYellowMat = new THREE.MeshLambertMaterial({ color: 0xfacc15 });
  const sackWhiteMat = new THREE.MeshLambertMaterial({ color: 0xe2e8f0 });
  const redPumpMat = new THREE.MeshLambertMaterial({ color: 0xb91c1c });

  // 29A. ORANGE-SHUTTER STORE + 3-STORY LIME-GREEN & CORAL-PINK BUILDING (opp -215.5, Part 05-06)
  const orangeShopGrp = new THREE.Group();
  orangeShopGrp.position.set(-215.5, 0.24, shopBaseZ);
  const osApron = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.1, 3.6), extApronTileMat);
  osApron.position.set(0, 0.05, -4.4);
  const osBox = new THREE.Mesh(new THREE.BoxGeometry(7.6, 3.05, 4.4), concreteMat);
  osBox.position.set(0.2, 1.52, -0.6);
  const osRoofSlab = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.24, 5.1), concreteMat);
  osRoofSlab.position.set(0.2, 3.12, -0.8);
  orangeShopGrp.add(osApron, osBox, osRoofSlab);
  [1.8, -1.4].forEach((sx) => {
    const sh = new THREE.Mesh(new THREE.BoxGeometry(2.75, 2.45, 0.16), orangeShutterMat);
    sh.position.set(sx, 1.25, -2.84);
    orangeShopGrp.add(sh);
  });
  [3.35, 0.2, -2.95].forEach((px) => {
    const pil = new THREE.Mesh(new THREE.BoxGeometry(0.32, 2.75, 0.24), royalBlueFrameMat);
    pil.position.set(px, 1.38, -2.88);
    orangeShopGrp.add(pil);
  });
  const osRentalSign = new THREE.Mesh(
    new THREE.PlaneGeometry(2.15, 1.15),
    new THREE.MeshBasicMaterial({ map: createShopRentalRedSignTexture() })
  );
  osRentalSign.position.set(1.8, 1.82, -2.96);
  osRentalSign.rotation.y = Math.PI;
  orangeShopGrp.add(osRentalSign);
  // Stack of feed/rice sacks beside right shutter
  for (let s = 0; s < 4; s++) {
    const sack = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.3, 0.56), sackWhiteMat);
    sack.position.set(-3.45, 0.2 + s * 0.29, -3.15);
    sack.rotation.y = (s % 2) * 0.14;
    orangeShopGrp.add(sack);
  }
  // Behind: 3-story bright lime-green & coral-pink-trim building + brick stairhead
  const limeBack = new THREE.Mesh(new THREE.BoxGeometry(9.6, 9.6, 5.8), limeGreenWallMat);
  limeBack.position.set(-1.2, 4.8, 4.4);
  orangeShopGrp.add(limeBack);
  [3.2, 6.4, 9.5].forEach((by) => {
    const band = new THREE.Mesh(new THREE.BoxGeometry(9.9, 0.34, 6.1), coralPinkTrimMat);
    band.position.set(-1.2, by, 4.4);
    orangeShopGrp.add(band);
  });
  [4.6, 7.8].forEach((wy) => {
    [-3.6, 0, 3.2].forEach((wx) => {
      const win = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.35, 0.18), blueGlassMat);
      win.position.set(-1.2 + wx, wy, 1.44);
      orangeShopGrp.add(win);
    });
  });
  const limeStairHead = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.5, 3.2), brickMat);
  limeStairHead.position.set(-2.4, 10.85, 4.6);
  orangeShopGrp.add(limeStairHead);
  opp.add(orangeShopGrp);

  // 29B. UTILITY POLE WITH COACHING BOARDS & LADDER (opp -222.5, Part 05-06)
  addPoleWithTransformers(-222.5, roadEdgeZ + 1.35, 17, true);
  const coachBoard = new THREE.Mesh(
    new THREE.BoxGeometry(1.15, 1.45, 0.08),
    new THREE.MeshBasicMaterial({ map: createCoachingPoleBoardTexture() })
  );
  coachBoard.position.set(-222.5, 3.35, roadEdgeZ + 1.02);
  coachBoard.rotation.y = Math.PI;
  const ladder = new THREE.Mesh(new THREE.BoxGeometry(0.48, 3.8, 0.1), woodMat);
  ladder.position.set(-223.8, 1.85, roadEdgeZ + 2.5);
  ladder.rotation.x = 0.26;
  opp.add(coachBoard, ladder);

  // 29C. "বাঙালিয়ানা" OPEN-FRONT TIN HOTEL & HAND WATER-PUMP (opp -229.0, Part 05-06)
  const bangaGrp = new THREE.Group();
  bangaGrp.position.set(-229.0, 0.24, shopBaseZ - 0.3);
  const bgPlinth = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.28, 6.2), concreteMat);
  bgPlinth.position.set(0, 0.14, -1.2);
  const bgBackWall = new THREE.Mesh(new THREE.BoxGeometry(9.2, 3.1, 3.2), whiteFrameMat);
  bgBackWall.position.set(0, 1.55, 1.3);
  const bgVoid = new THREE.Mesh(new THREE.BoxGeometry(8.4, 2.65, 2.6), shopVoidMat);
  bgVoid.position.set(0, 1.45, 0.2);
  const bgTinRoof = new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.12, 6.0), tinRoofSilverMat);
  bgTinRoof.position.set(0, 2.92, -1.55);
  bgTinRoof.rotation.x = 0.22;
  const bgBanner = new THREE.Mesh(
    new THREE.PlaneGeometry(7.6, 1.65),
    new THREE.MeshBasicMaterial({ map: createBangaliyanaBannerTexture() })
  );
  bgBanner.position.set(0, 2.85, -4.42);
  bgBanner.rotation.y = Math.PI;
  const bgSideBoard = new THREE.Mesh(
    new THREE.PlaneGeometry(2.2, 0.95),
    new THREE.MeshBasicMaterial({ map: createBangaliyanaBannerTexture(), side: THREE.DoubleSide })
  );
  bgSideBoard.position.set(4.5, 2.45, -3.9);
  bgSideBoard.rotation.y = Math.PI * 0.5;
  bangaGrp.add(bgPlinth, bgBackWall, bgVoid, bgTinRoof, bgBanner, bgSideBoard);
  [-4.3, -1.4, 1.4, 4.3].forEach((px, idx) => {
    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.06, 2.6, 6),
      idx % 2 === 0 ? postBlueMat : postYellowMat
    );
    post.position.set(px, 1.3, -4.1);
    bangaGrp.add(post);
  });
  // Kitchen table + 2 LPG cylinders + red hand tube-well + sapling
  const prepTable = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.8, 0.9), woodMat);
  prepTable.position.set(2.2, 0.54, -2.0);
  [1.7, 2.5].forEach((cx) => {
    const lpg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.22, 0.65, 8),
      cx < 2 ? autoGreenMat : autoYellowMat
    );
    lpg.position.set(cx, 0.45, -2.1);
    bangaGrp.add(lpg);
  });
  const pumpPad = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.14, 1.4), concreteMat);
  pumpPad.position.set(-4.1, 0.07, -4.6);
  const pumpPost = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.95, 8), redPumpMat);
  pumpPost.position.set(-4.1, 0.55, -4.6);
  const bgSapling = buildRoadsideBushMesh('sapling', 0.92, 33);
  bgSapling.position.set(-5.8, 0, -4.3);
  bangaGrp.add(prepTable, pumpPad, pumpPost, bgSapling);
  opp.add(bangaGrp);

  // 29D. OPEN GOLDEN-GREEN PADDY GAP + SLANTED GUY-WIRE POLE (opp -235 to -251, Part 07)
  const paddyGap1 = new THREE.Mesh(new THREE.PlaneGeometry(18.5, 34), paddyGoldMat);
  paddyGap1.rotation.x = -Math.PI / 2;
  paddyGap1.position.set(-243.5, 0.255, roadEdgeZ + 20.5);
  const paddyGap1Inner = new THREE.Mesh(new THREE.PlaneGeometry(14.0, 14), paddyGreenMat);
  paddyGap1Inner.rotation.x = -Math.PI / 2;
  paddyGap1Inner.position.set(-243.5, 0.265, roadEdgeZ + 12.5);
  const guyPole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 4.4, 6), woodMat);
  guyPole.position.set(-242.0, 2.2, roadEdgeZ + 2.4);
  guyPole.rotation.z = -0.28;
  const gapBush1 = buildRoadsideBushMesh('wild', 1.15, 36);
  gapBush1.position.set(-240.0, 0.24, roadEdgeZ + 2.0);
  const gapSapling = buildRoadsideBushMesh('sapling', 1.28, 37);
  gapSapling.position.set(-246.5, 0.24, roadEdgeZ + 2.2);
  opp.add(paddyGap1, paddyGap1Inner, guyPole, gapBush1, gapSapling);

  // 29E. WHITE SAND MOUND + 1F SHOP & SANDBAGS + 2F TELECOM TOWER & CYCLIST BILLBOARD (opp -253 to -272, Part 07-08)
  const sandHeap = new THREE.Group();
  sandHeap.position.set(-253.8, 0.24, roadEdgeZ + 1.85);
  const sandBase = new THREE.Mesh(new THREE.ConeGeometry(2.1, 1.05, 9), whiteSandMat);
  sandBase.position.y = 0.5;
  const sandLobe = new THREE.Mesh(new THREE.ConeGeometry(1.3, 0.72, 8), whiteSandMat);
  sandLobe.position.set(1.1, 0.34, 0.25);
  sandHeap.add(sandBase, sandLobe);
  opp.add(sandHeap);

  const whiteComplex = new THREE.Group();
  whiteComplex.position.set(-264.5, 0.24, shopBaseZ);
  // Left (+X) 1F tin-veranda shop + sandbags
  const wcStall = new THREE.Mesh(new THREE.BoxGeometry(6.8, 2.8, 4.2), whiteTowerMat);
  wcStall.position.set(4.8, 1.4, 0.4);
  const wcStallRoof = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.12, 6.2), tinRoofSilverMat);
  wcStallRoof.position.set(4.8, 2.95, -0.7);
  wcStallRoof.rotation.x = 0.2;
  const wcStallSign = new THREE.Mesh(
    new THREE.PlaneGeometry(4.4, 0.95),
    new THREE.MeshBasicMaterial({
      map: createShopFacadeBannerTexture('সুস্বাদু নাস্তা ও চা', 'যবিপ্রবি রোড', '#15803d', '#fef08a', '#eab308'),
    })
  );
  wcStallSign.position.set(4.2, 2.85, -3.7);
  wcStallSign.rotation.y = Math.PI;
  const wcTank = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 1.1, 10), autoGreenMat);
  wcTank.position.set(5.4, 3.55, 0.8);
  whiteComplex.add(wcStall, wcStallRoof, wcStallSign, wcTank);
  // 5 yellow sandbags along front edge
  for (let sb = 0; sb < 5; sb++) {
    const bag = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.62, 0.34), sandbagMat);
    bag.position.set(1.4 - sb * 0.48, 0.31, -3.8);
    bag.rotation.z = ((sb % 3) - 1) * 0.08;
    whiteComplex.add(bag);
  }
  // Right (-X) 2-story white building + rooftop cyclist billboard + tall red/white telecom tower
  const wc2F = new THREE.Mesh(new THREE.BoxGeometry(9.4, 6.4, 6.0), whiteTowerMat);
  wc2F.position.set(-3.2, 3.2, 0);
  whiteComplex.add(wc2F);
  [1.7, 4.7].forEach((wy) => {
    [-6.0, -3.2, -0.4].forEach((wx) => {
      const win = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.25, 0.16), darkGrilleMat);
      win.position.set(wx, wy, -3.02);
      whiteComplex.add(win);
    });
  });
  const bbCyclist = new THREE.Mesh(
    new THREE.BoxGeometry(7.2, 4.6, 0.18),
    new THREE.MeshBasicMaterial({ map: createCyclistBillboardTexture() })
  );
  bbCyclist.position.set(-3.4, 9.2, -1.6);
  bbCyclist.rotation.y = Math.PI + 0.18;
  [-5.6, -1.2].forEach((lx) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.8, 6), darkGrilleMat);
    leg.position.set(lx, 7.6, -1.6);
    whiteComplex.add(leg);
  });
  whiteComplex.add(bbCyclist);
  // Tall red-and-white 4-legged lattice telecom tower on roof
  const towerGrp = new THREE.Group();
  towerGrp.position.set(-2.6, 6.4, 1.4);
  for (let seg = 0; seg < 6; seg++) {
    const y0 = seg * 2.2;
    const w0 = 1.25 - seg * 0.14;
    const w1 = 1.25 - (seg + 1) * 0.14;
    const mat = seg % 2 === 0 ? redTowerMat : whiteTowerMat;
    [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ].forEach(([sx, sz]) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, 2.25, 6), mat);
      post.position.set(sx * ((w0 + w1) * 0.5), y0 + 1.1, sz * ((w0 + w1) * 0.5));
      towerGrp.add(post);
    });
    const ring = new THREE.Mesh(new THREE.BoxGeometry(w0 * 2.05, 0.07, w0 * 2.05), mat);
    ring.position.y = y0 + 2.15;
    towerGrp.add(ring);
  }
  const antDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 1.1, 8), whiteTowerMat);
  antDrum.position.set(0, 12.6, 0.5);
  towerGrp.add(antDrum);
  whiteComplex.add(towerGrp);
  opp.add(whiteComplex);

  // 29F. RED BRICK RETAINING WALL + 3-STORY "FIRE UP!" BUILDING + AUTO-RICKSHAW (opp -278.5, Part 08)
  const fireUpGrp = new THREE.Group();
  fireUpGrp.position.set(-278.5, 0.24, shopBaseZ);
  const lowRetainWall = new THREE.Mesh(new THREE.BoxGeometry(4.8, 1.15, 0.35), brickMat);
  lowRetainWall.position.set(6.8, 0.58, -3.9);
  const fuBrickPile = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.95, 1.2), brickMat);
  fuBrickPile.position.set(7.6, 0.48, -4.6);
  const fuBody = new THREE.Mesh(new THREE.BoxGeometry(9.8, 9.6, 6.2), rawCementExtMat);
  fuBody.position.set(0, 4.8, 0);
  const fuBrickRight = new THREE.Mesh(new THREE.BoxGeometry(3.4, 9.6, 6.32), brickMat);
  fuBrickRight.position.set(-3.2, 4.8, -0.05);
  fireUpGrp.add(lowRetainWall, fuBrickPile, fuBody, fuBrickRight);
  [3.2, 6.4, 9.5].forEach((sy) => {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.28, 1.15), concreteMat);
    slab.position.set(1.5, sy, -3.55);
    fireUpGrp.add(slab);
  });
  [4.6, 7.8].forEach((by) => {
    const voidBox = new THREE.Mesh(new THREE.BoxGeometry(5.8, 2.2, 0.16), shopVoidMat);
    voidBox.position.set(1.5, by, -3.14);
    fireUpGrp.add(voidBox);
    for (let gy = -0.85; gy <= 0.86; gy += 0.24) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(5.9, 0.04, 0.05), steelGrilleMat);
      slat.position.set(1.5, by + gy, -3.98);
      fireUpGrp.add(slat);
    }
  });
  // Rooftop red-backed billboard
  const fuRoofBillboard = new THREE.Mesh(new THREE.BoxGeometry(7.8, 3.8, 0.18), redTowerMat);
  fuRoofBillboard.position.set(0.6, 11.6, -2.2);
  fireUpGrp.add(fuRoofBillboard);
  // Ground floor blue shutters + tin awning + bold "FIRE UP!" black fascia
  [0.2, 2.8].forEach((sx) => {
    const sh = new THREE.Mesh(new THREE.BoxGeometry(2.3, 2.45, 0.18), royalBlueFrameMat);
    sh.position.set(sx, 1.25, -3.12);
    fireUpGrp.add(sh);
  });
  const fuAwning = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.1, 2.4), tinRoofSilverMat);
  fuAwning.position.set(0.6, 2.65, -4.1);
  fuAwning.rotation.x = 0.22;
  const fuBanner = new THREE.Mesh(
    new THREE.PlaneGeometry(5.2, 1.45),
    new THREE.MeshBasicMaterial({ map: createFireUpBannerTexture() })
  );
  fuBanner.position.set(1.4, 2.95, -5.22);
  fuBanner.rotation.y = Math.PI;
  // Parked green-yellow auto-rickshaw in front
  const parkedAuto = new THREE.Group();
  parkedAuto.position.set(1.2, 0, -5.85);
  parkedAuto.rotation.y = Math.PI * 0.42;
  const paHull = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.72, 2.1), autoYellowMat);
  paHull.position.y = 0.62;
  const paHood = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.92, 1.65), autoGreenMat);
  paHood.position.set(0, 1.38, -0.15);
  parkedAuto.add(paHull, paHood);
  fireUpGrp.add(fuAwning, fuBanner, parkedAuto);
  opp.add(fireUpGrp);
  addPoleWithTransformers(-274.2, roadEdgeZ + 1.3, 21, true);

  // 29G. NEAT BRICK STACK + WIDE PADDY FIELD + BANANA GROVE (opp -288 to -315, Part 09-10)
  const neatBrickStack = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.28, 1.35), brickMat);
  neatBrickStack.position.set(-288.8, 0.24 + 0.64, roadEdgeZ + 1.45);
  const paddyGap2 = new THREE.Mesh(new THREE.PlaneGeometry(28.0, 36), paddyGoldMat);
  paddyGap2.rotation.x = -Math.PI / 2;
  paddyGap2.position.set(-303.5, 0.255, roadEdgeZ + 21.5);
  const paddyGap2Bund = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.16, 30), paddyBundMat);
  paddyGap2Bund.position.set(-302.0, 0.28, roadEdgeZ + 19.0);
  const gap2Banana1 = buildRoadsideBushMesh('banana_taro', 1.25, 41);
  gap2Banana1.position.set(-298.0, 0.24, roadEdgeZ + 5.5);
  const gap2Banana2 = buildRoadsideBushMesh('banana_taro', 1.1, 42);
  gap2Banana2.position.set(-306.0, 0.24, roadEdgeZ + 7.2);
  const distantFrame1 = new THREE.Mesh(new THREE.BoxGeometry(11.5, 11.2, 7.5), cementMat);
  distantFrame1.position.set(-308.0, 0.24 + 5.6, roadEdgeZ + 32.0);
  opp.add(neatBrickStack, paddyGap2, paddyGap2Bund, gap2Banana1, gap2Banana2, distantFrame1);

  // 29H. 4-STORY UNFINISHED CORNER BUILDING W/ BLUE GLASS & ROOFTOP BILLBOARD (opp -321.5, Part 10)
  const unfin4F = new THREE.Group();
  unfin4F.position.set(-321.5, 0.24, shopBaseZ);
  const u4Main = new THREE.Mesh(new THREE.BoxGeometry(10.8, 12.6, 6.4), rawCementExtMat);
  u4Main.position.set(0, 6.3, 0);
  unfin4F.add(u4Main);
  for (let fl = 0; fl < 4; fl++) {
    const fy = fl * 3.1 + 1.7;
    [-3.4, 0, 3.4].forEach((wx) => {
      const win = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.55, 0.18), blueGlassMat);
      win.position.set(wx, fy, -3.22);
      unfin4F.add(win);
    });
    const slab = new THREE.Mesh(new THREE.BoxGeometry(11.2, 0.26, 6.7), concreteMat);
    slab.position.set(0, (fl + 1) * 3.1, 0);
    unfin4F.add(slab);
  }
  // Unfinished 1-story concrete annex extending toward front-left
  const u4Annex = new THREE.Mesh(new THREE.BoxGeometry(6.8, 3.0, 3.8), cementMat);
  u4Annex.position.set(-2.2, 1.5, -4.4);
  const u4AnnexCutout = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.9, 0.3), shopVoidMat);
  u4AnnexCutout.position.set(-2.2, 1.25, -6.22);
  const u4Bricks = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.9, 1.1), brickMat);
  u4Bricks.position.set(4.2, 0.45, -4.6);
  const u4Billboard = new THREE.Mesh(
    new THREE.BoxGeometry(8.8, 4.2, 0.18),
    new THREE.MeshBasicMaterial({ map: createRuralAdBillboardTexture() })
  );
  u4Billboard.position.set(0, 14.9, -2.0);
  u4Billboard.rotation.y = Math.PI;
  unfin4F.add(u4Annex, u4AnnexCutout, u4Bricks, u4Billboard);
  opp.add(unfin4F);

  // 29I. WIDE GOLDEN PADDY + NOTICE SIGNBOARD + PALM CLUSTER + SPEED-BUMP POLE (opp -329 to -372, Part 10-12)
  const paddyGap3 = new THREE.Mesh(new THREE.PlaneGeometry(46.0, 38), paddyGoldMat);
  paddyGap3.rotation.x = -Math.PI / 2;
  paddyGap3.position.set(-350.0, 0.255, roadEdgeZ + 22.0);
  opp.add(paddyGap3);

  // Twin-post white land/project notice board (Part 12)
  const noticeGrp = new THREE.Group();
  noticeGrp.position.set(-345.0, 0.24, roadEdgeZ + 2.6);
  [-1.25, 1.25].forEach((px) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.5, 0.14), darkGrilleMat);
    post.position.set(px, 1.25, 0);
    noticeGrp.add(post);
  });
  const noticeFace = new THREE.Mesh(
    new THREE.BoxGeometry(2.8, 1.55, 0.1),
    new THREE.MeshBasicMaterial({ map: createLandNoticeSignTexture('white') })
  );
  noticeFace.position.y = 1.95;
  noticeFace.rotation.y = Math.PI - 0.15;
  noticeGrp.add(noticeFace);
  opp.add(noticeGrp);

  // Palm cluster & raintree saplings along shoulder
  [-353.5, -356.2, -359.0].forEach((px, idx) => {
    const palm = buildBangladeshiTreeMesh('palm', 1.05 + idx * 0.08);
    palm.position.set(px, 0.24, roadEdgeZ + 4.8 + (idx % 2) * 1.8);
    opp.add(palm);
  });
  [-338.0, -350.0, -361.5, -367.5].forEach((sx, idx) => {
    const sap = buildRoadsideBushMesh('sapling', 1.15 + (idx % 2) * 0.18, 50 + idx);
    sap.position.set(sx, 0.24, roadEdgeZ + 2.0);
    opp.add(sap);
  });
  const distantFrame2 = new THREE.Mesh(new THREE.BoxGeometry(14.5, 14.2, 8.2), rawCementExtMat);
  distantFrame2.position.set(-362.0, 0.24 + 7.1, roadEdgeZ + 34.0);
  opp.add(distantFrame2);

  // Black-and-white striped speed-bump warning pole (opp -364, Part 12)
  const sbPostOpp1 = new THREE.Group();
  sbPostOpp1.position.set(-364.5, 0.24, roadEdgeZ + 1.45);
  for (let i = 0; i < 6; i++) {
    const seg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.05, 0.34, 8),
      i % 2 === 0 ? whiteFrameMat : darkGrilleMat
    );
    seg.position.y = 0.17 + i * 0.34;
    sbPostOpp1.add(seg);
  }
  const sbSign1 = new THREE.Mesh(
    new THREE.PlaneGeometry(0.72, 0.72),
    new THREE.MeshBasicMaterial({
      map: createSpeedBumpSignTexture(),
      transparent: true,
      alphaTest: 0.12,
      side: THREE.DoubleSide,
    })
  );
  sbSign1.position.set(0, 2.32, -0.06);
  sbSign1.rotation.y = Math.PI;
  sbPostOpp1.add(sbSign1);
  opp.add(sbPostOpp1);

  // 29J. 4-STORY CREAM "ABDULLAH TOWER" STYLE BUILDING W/ VERTICAL BLUE STRIPE & PORTICO (opp -384.0, Part 13)
  const landSaleSign = new THREE.Group();
  landSaleSign.position.set(-375.5, 0.24, roadEdgeZ + 3.2);
  const lsBoard = new THREE.Mesh(
    new THREE.BoxGeometry(1.9, 1.1, 0.08),
    new THREE.MeshBasicMaterial({ map: createLandNoticeSignTexture('black') })
  );
  lsBoard.position.y = 1.45;
  lsBoard.rotation.y = Math.PI - 0.2;
  const lsPost = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 1.4, 6), darkGrilleMat);
  lsPost.position.y = 0.7;
  landSaleSign.add(lsBoard, lsPost);
  opp.add(landSaleSign);

  const abdullahGrp = new THREE.Group();
  abdullahGrp.position.set(-384.5, 0.24, shopBaseZ + 2.2);
  const abBody = new THREE.Mesh(new THREE.BoxGeometry(12.2, 12.6, 6.8), creamMat);
  abBody.position.set(0, 6.3, 0);
  const abPeachBand1 = new THREE.Mesh(new THREE.BoxGeometry(12.35, 1.4, 6.95), peachExtMat);
  abPeachBand1.position.set(0, 4.1, 0);
  const abPeachBand2 = abPeachBand1.clone();
  abPeachBand2.position.y = 10.1;
  const abBlueStripe = new THREE.Mesh(new THREE.BoxGeometry(2.35, 12.5, 0.22), royalBlueFrameMat);
  abBlueStripe.position.set(0, 6.25, -3.45);
  // Concrete entry portico on twin square columns
  const abPorticoSlab = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.42, 3.6), concreteMat);
  abPorticoSlab.position.set(0, 3.05, -5.0);
  [-2.35, 2.35].forEach((px) => {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.45, 3.0, 0.45), whiteFrameMat);
    col.position.set(px, 1.5, -6.4);
    abdullahGrp.add(col);
  });
  const abPorticoWall = new THREE.Mesh(new THREE.BoxGeometry(4.8, 2.8, 2.4), creamMat);
  abPorticoWall.position.set(0.4, 1.4, -4.4);
  for (let fl = 1; fl <= 3; fl++) {
    const wy = fl * 3.1 + 1.45;
    [-3.8, 3.8].forEach((wx) => {
      const win = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.55, 0.18), shopVoidMat);
      win.position.set(wx, wy, -3.44);
      abdullahGrp.add(win);
    });
  }
  abdullahGrp.add(abBody, abPeachBand1, abPeachBand2, abBlueStripe, abPorticoSlab, abPorticoWall);
  opp.add(abdullahGrp);

  // 29K. RUBBLE PILE + UTILITY POLE + BAMBOO/TIN TEA SHED (opp -398 to -428, Part 13-14)
  const rubbleHeap = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.65, 1.6), brickMat);
  rubbleHeap.position.set(-396.5, 0.24 + 0.32, roadEdgeZ + 1.5);
  addPoleWithTransformers(-399.5, roadEdgeZ + 1.3, 25, false);

  const bambooShed = new THREE.Group();
  bambooShed.position.set(-407.0, 0.24, shopBaseZ - 0.8);
  const bsWall = new THREE.Mesh(new THREE.BoxGeometry(5.8, 2.2, 3.6), extBambooMat);
  bsWall.position.set(0, 1.1, 0.4);
  const bsRoof = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.1, 5.2), rustedTinMat);
  bsRoof.position.set(0, 2.45, -0.3);
  bsRoof.rotation.x = 0.22;
  const bsBench = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.48, 0.55), woodMat);
  bsBench.position.set(0, 0.24, -2.5);
  const bsTreeL = buildBangladeshiTreeMesh('raintree', 0.92);
  bsTreeL.position.set(3.8, 0, -2.2);
  const bsTreeR = buildBangladeshiTreeMesh('raintree', 0.88);
  bsTreeR.position.set(-3.8, 0, -2.0);
  bambooShed.add(bsWall, bsRoof, bsBench, bsTreeL, bsTreeR);
  opp.add(bambooShed);

  const bambooFenceMid = new THREE.Mesh(new THREE.BoxGeometry(16.0, 1.25, 0.16), extBambooMat);
  bambooFenceMid.position.set(-420.5, 0.24 + 0.62, roadEdgeZ + 3.2);
  opp.add(bambooFenceMid);

  // 29L. SPEED-BUMP POLE + LOW BRICK/GREY-SHUTTER SHOP + OPEN PLOT + END TEA STALL (opp -438 to -488, Part 15)
  const sbPostOpp2 = sbPostOpp1.clone();
  sbPostOpp2.position.set(-438.5, 0.24, roadEdgeZ + 1.45);
  opp.add(sbPostOpp2);

  const closedBrickShop = new THREE.Group();
  closedBrickShop.position.set(-444.5, 0.24, shopBaseZ - 0.6);
  const cbsWall = new THREE.Mesh(new THREE.BoxGeometry(8.2, 3.1, 4.4), brickMat);
  cbsWall.position.set(0, 1.55, 0.4);
  [-1.9, 1.9].forEach((sx) => {
    const sh = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.35, 0.16), greyShutterMat);
    sh.position.set(sx, 1.18, -1.84);
    closedBrickShop.add(sh);
  });
  const cbsSlab = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.24, 4.7), concreteMat);
  cbsSlab.position.set(0, 3.15, 0.4);
  closedBrickShop.add(cbsWall, cbsSlab);
  opp.add(closedBrickShop);

  const plotFenceEnd = new THREE.Mesh(new THREE.BoxGeometry(16.5, 1.25, 0.16), extBambooMat);
  plotFenceEnd.position.set(-458.5, 0.24 + 0.62, roadEdgeZ + 3.2);
  const endSapling1 = buildRoadsideBushMesh('sapling', 1.1, 61);
  endSapling1.position.set(-453.0, 0.24, roadEdgeZ + 1.8);
  const endSapling2 = buildRoadsideBushMesh('sapling', 1.15, 62);
  endSapling2.position.set(-462.5, 0.24, roadEdgeZ + 1.8);
  const endDistantBldg = new THREE.Mesh(new THREE.BoxGeometry(14.0, 13.5, 7.6), cementMat);
  endDistantBldg.position.set(-460.0, 0.24 + 6.75, roadEdgeZ + 24.0);
  opp.add(plotFenceEnd, endSapling1, endSapling2, endDistantBldg);

  addPoleWithTransformers(-471.0, roadEdgeZ + 1.35, 29, true);
  const endTeaStall = new THREE.Group();
  endTeaStall.position.set(-478.0, 0.24, shopBaseZ - 0.8);
  const etsBody = new THREE.Mesh(new THREE.BoxGeometry(6.8, 2.5, 3.8), tinBlueWallMat);
  etsBody.position.set(0, 1.25, 0.5);
  const etsRoof = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.12, 5.4), tinRoofSilverMat);
  etsRoof.position.set(0, 2.75, -0.3);
  etsRoof.rotation.x = 0.2;
  const etsBanner = new THREE.Mesh(
    new THREE.PlaneGeometry(6.4, 1.1),
    new THREE.MeshBasicMaterial({ map: createTelecomBannerTexture('airtel') })
  );
  etsBanner.position.set(0, 2.65, -2.95);
  etsBanner.rotation.y = Math.PI;
  const etsSnacks = new THREE.Mesh(
    new THREE.PlaneGeometry(1.5, 1.45),
    new THREE.MeshBasicMaterial({ map: createHangingSnacksTexture(), transparent: true })
  );
  etsSnacks.position.set(1.2, 1.4, -2.75);
  etsSnacks.rotation.y = Math.PI;
  endTeaStall.add(etsBody, etsRoof, etsBanner, etsSnacks);
  opp.add(endTeaStall);

  const oppEndTree = buildBangladeshiTreeMesh('raintree', 1.32);
  oppEndTree.position.set(-486.0, 0.24, roadEdgeZ + 4.0);
  opp.add(oppEndTree);

  // Add subtle warm sidewalk light spill pools in front of active evening shops along Shadhinota Shorok
  [
    28.5, 44.0, 60.1, 75.3, 95.8, 104.3, 143.6, 185.0,
    -33.8, -44.2, -55.8, -69.5, -95.0,
    -215.5, -229.0, -261.0, -278.5, -407.0, -478.0,
  ].forEach((sx) => {
    const spill = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 5.2), _shopLightPoolMat);
    spill.rotation.x = -Math.PI / 2;
    spill.position.set(sx, 0.05, roadEdgeZ + 2.2);
    opp.add(spill);
  });

  // Convert unlit building/shop signboards on the opposite row into night-reactive lit materials
  convertBuildingBasicMatsToLit(opp, true, new Set([darkWireMat]));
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
      const winLouver = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.4, 0.22), pickBuildingWindowMat());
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
  addBuildingSign(
    grp,
    'বীর শ্রেষ্ঠ হামিদুর রহমান জিমনেসিয়াম',
    'Bir Sreshtho Hamidur Rahman Gymnasium',
    -118,
    9.7,
    -1.5,
    21
  );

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
        const win = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.85, 0.24), pickBuildingWindowMat());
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

  const eastIronMat = new THREE.MeshLambertMaterial({ color: 0x1f2937 });
  const eastPoleConcreteMat = new THREE.MeshLambertMaterial({ color: 0xb8bec6 });
  const eastWireMat = new THREE.MeshBasicMaterial({ color: 0x111827 });

  const addCampusConcretePole = (px: number, pz: number, seed: number) => {
    const p = new THREE.Group();
    p.position.set(px, -0.1, pz);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.17, 7.8, 8), eastPoleConcreteMat);
    pole.position.y = 3.9;
    const poster = new THREE.Mesh(
      new THREE.CylinderGeometry(0.158, 0.174, 2.1, 8),
      new THREE.MeshLambertMaterial({ map: createPolePosterWrapTexture(seed) })
    );
    poster.position.y = 1.65;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.08, 0.08), eastIronMat);
    arm.position.y = 6.9;
    const coil = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.028, 5, 10), eastWireMat);
    coil.position.set(0, 4.9, 0.14);
    p.add(pole, poster, arm, coil);
    grp.add(p);
  };

  // A8. GREEN CAMPUS GATE (-202 to -214) & 4-STORY CREAM ACADEMIC WING (-214 to -262, Parts 06-10)
  const campusGreenGateMat = new THREE.MeshLambertMaterial({ color: 0x15803d });
  const campusGuardMat = new THREE.MeshLambertMaterial({ color: 0xcbd5e1 });
  const gatePierL = new THREE.Mesh(new THREE.BoxGeometry(0.75, 2.55, 0.75), brickMat);
  gatePierL.position.set(-202.8, 1.25, 0.55);
  const gatePierR = gatePierL.clone();
  gatePierR.position.x = -213.2;
  const greenGateLeafL = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.05, 0.14), campusGreenGateMat);
  greenGateLeafL.position.set(-205.5, 1.05, 0.55);
  const greenGateLeafR = greenGateLeafL.clone();
  greenGateLeafR.position.x = -210.5;
  const gateGuardCabin = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.8, 2.6), campusGuardMat);
  gateGuardCabin.position.set(-204.6, 1.4, -1.6);
  const campusBlueBoard = new THREE.Mesh(
    new THREE.BoxGeometry(2.1, 1.25, 0.08),
    new THREE.MeshBasicMaterial({ map: createCampusBlueBoardTexture() })
  );
  campusBlueBoard.position.set(-206.0, 2.45, 1.75);
  const cbPostL = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.4, 6), fenceBaseMat);
  cbPostL.position.set(-206.8, 1.15, 1.75);
  const cbPostR = cbPostL.clone();
  cbPostR.position.x = -205.2;
  grp.add(gatePierL, gatePierR, greenGateLeafL, greenGateLeafR, gateGuardCabin, campusBlueBoard, cbPostL, cbPostR);

  addBrickFenceSpan(-262, -214);
  addCampusVergeGrassStrip(-262, -214, 1.85, 2.45);
  const a8Foliage: Array<[number, 'wild' | 'flowering' | 'sapling', number]> = [
    [-216.5, 'sapling', 0.92],
    [-224.2, 'wild', 1.05],
    [-232.0, 'flowering', 0.95],
    [-240.5, 'wild', 1.08],
    [-250.5, 'wild', 1.04],
    [-258.5, 'sapling', 1.12],
  ];
  a8Foliage.forEach(([fx, fKind, fScale], idx) => {
    const fMesh = buildRoadsideBushMesh(fKind, fScale, 72 + idx);
    fMesh.position.set(fx, -0.10, fKind === 'sapling' ? 1.4 : 1.28);
    grp.add(fMesh);
  });

  // Scatter 3D wild grass tuft clusters along the campus boundary grass verge for crisp silhouette relief
  for (let gx = -42; gx >= -428; gx -= 8.5) {
    if (gx > -186.5 && gx < -177.5) continue;
    if (gx > -214 && gx < -202) continue;
    const tuft = buildGrassTuftCluster(0.95 + (Math.abs(gx) % 3) * 0.14, Math.abs(Math.round(gx)));
    tuft.position.set(gx, -0.10, 1.85 + ((Math.abs(gx) % 5) - 2) * 0.18);
    grp.add(tuft);
  }

  // 4-story cream/off-white academic/hall wing with projecting balcony bay & brown frames (Part 09-10)
  const creamHallWing = new THREE.Group();
  creamHallWing.position.set(-237.0, 0.16, -9.8);
  const chWallMat = new THREE.MeshLambertMaterial({ color: 0xe6dfd3 });
  const chTrimMat = new THREE.MeshLambertMaterial({ color: 0xc8bfb0 });
  const chBody = new THREE.Mesh(new THREE.BoxGeometry(34, 13.6, 12.2), chWallMat);
  chBody.position.y = 6.8;
  const chPortico = new THREE.Mesh(new THREE.BoxGeometry(8.5, 13.8, 13.6), chWallMat);
  chPortico.position.set(10.5, 6.9, 0.5);
  creamHallWing.add(chBody, chPortico);
  for (let fl = 0; fl < 4; fl++) {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(34.6, 0.32, 12.8), chTrimMat);
    slab.position.y = fl * 3.3 + 3.3;
    creamHallWing.add(slab);
    for (let wx = -13; wx <= 13; wx += 4.3) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.65, 0.24), pickBuildingWindowMat());
      win.position.set(wx, fl * 3.3 + 1.85, 6.18);
      creamHallWing.add(win);
    }
  }
  grp.add(creamHallWing);
  [-219, -231, -245, -257].forEach((tx, idx) => {
    const rt = buildBangladeshiTreeMesh(idx % 2 === 0 ? 'raintree' : 'krishnochura', 1.28);
    rt.position.set(tx, -0.05, -2.0);
    grp.add(rt);
  });

  // A9. SHADED BRICK-PIER CAMPUS FENCE + BRICK GATEHOUSE & TOWER (-262 to -335, Part 11)
  addBrickFenceSpan(-335, -262);
  addCampusVergeGrassStrip(-335, -262, 1.85, 2.55);
  [-268, -280, -294, -308, -322].forEach((tx, idx) => {
    const rt = buildBangladeshiTreeMesh(idx % 3 === 1 ? 'krishnochura' : 'raintree', 1.38);
    rt.position.set(tx, -0.05, -1.6);
    grp.add(rt);
  });
  const archGatehouse = new THREE.Group();
  archGatehouse.position.set(-312, 0.1, -6.5);
  const agBody = new THREE.Mesh(new THREE.BoxGeometry(10.5, 4.4, 4.6), brickMat);
  agBody.position.y = 2.2;
  const agVoid = new THREE.Mesh(new THREE.BoxGeometry(3.4, 3.0, 4.8), darkVoidMat);
  agVoid.position.set(0, 1.5, 0);
  const agCanopy = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.34, 5.4), whiteConcrete);
  agCanopy.position.y = 4.55;
  archGatehouse.add(agBody, agVoid, agCanopy);
  grp.add(archGatehouse);

  const bg6FTower = new THREE.Mesh(new THREE.BoxGeometry(28, 19.2, 11.5), chWallMat);
  bg6FTower.position.set(-314, 9.6, -24.5);
  const bg6FBand = new THREE.Mesh(new THREE.BoxGeometry(11.5, 19.3, 12.1), triTerracottaMat);
  bg6FBand.position.set(-314, 9.65, -24.4);
  grp.add(bg6FTower, bg6FBand);

  // A10. PAINTED COLORFUL DIAGONAL-STRIPE CAMPUS MURAL WALL (-335 to -385, Part 12)
  addBrickFenceSpan(-385, -335);
  addCampusVergeGrassStrip(-385, -335, 1.85, 2.5);
  const diagMuralMat = new THREE.MeshBasicMaterial({ map: createDiagonalMuralWallTexture() });
  const diagMuralWall = new THREE.Mesh(new THREE.BoxGeometry(49.2, 1.55, 0.42), diagMuralMat);
  diagMuralWall.position.set(-360.0, 0.92, 0.56);
  grp.add(diagMuralWall);
  [-340, -352, -365, -378].forEach((tx) => {
    const rt = buildBangladeshiTreeMesh('raintree', 1.46);
    rt.position.set(tx, -0.05, -1.2);
    grp.add(rt);
  });

  // A11. BRICK-PIER FENCE (-385 to -430) & TALL TEAL SLIDING CAMPUS GATE + SHADED AVENUE (-430 to -442, Part 13-14)
  addBrickFenceSpan(-430, -385);
  addCampusVergeGrassStrip(-430, -385, 1.85, 2.5);
  [-392, -404, -416, -426].forEach((tx, idx) => {
    const rt = buildBangladeshiTreeMesh(idx % 2 === 0 ? 'raintree' : 'krishnochura', 1.4);
    rt.position.set(tx, -0.05, -1.4);
    grp.add(rt);
  });

  const tealCampusGateMat = new THREE.MeshLambertMaterial({ color: 0x2f8f83 });
  const tgPierL = new THREE.Mesh(new THREE.BoxGeometry(0.85, 2.8, 0.85), brickMat);
  tgPierL.position.set(-430.5, 1.4, 0.55);
  const tgPierR = tgPierL.clone();
  tgPierR.position.x = -442.5;
  const tgLeafL = new THREE.Mesh(new THREE.BoxGeometry(5.2, 2.35, 0.16), tealCampusGateMat);
  tgLeafL.position.set(-433.6, 1.2, 0.55);
  const tgLeafR = tgLeafL.clone();
  tgLeafR.position.x = -439.4;
  const tgAveRoad = new THREE.Mesh(
    new THREE.PlaneGeometry(8.8, 44.0),
    new THREE.MeshLambertMaterial({ color: 0x94a3b8 })
  );
  tgAveRoad.rotation.x = -Math.PI / 2;
  tgAveRoad.position.set(-436.5, -0.04, -21.5);
  grp.add(tgPierL, tgPierR, tgLeafL, tgLeafR, tgAveRoad);
  [-8, -18, -28, -38].forEach((az) => {
    const tL = buildBangladeshiTreeMesh('raintree', 1.25);
    tL.position.set(-430.5, -0.05, az);
    const tR = buildBangladeshiTreeMesh('raintree', 1.25);
    tR.position.set(-442.5, -0.05, az);
    grp.add(tL, tR);
  });

  // A12. RED GUARD BOOTH + 4-STORY SLATE BUILDING + 2-STORY ORANGE SHUTTERS + 5-STORY AIRTEL CORNER (-443 to -510, Part 14-15)
  const slateWallMat = new THREE.MeshLambertMaterial({ color: 0x64748b });
  const pinkWindowTrimMat = new THREE.MeshLambertMaterial({ color: 0xf472b6 });
  const tealWallSwMat = new THREE.MeshLambertMaterial({ color: 0x0e7490 });
  const swOrangeShutterMat = new THREE.MeshLambertMaterial({ color: 0xc2410c });
  const swTinMat = new THREE.MeshLambertMaterial({
    map: createCorrugatedTinTexture('#b8c0c8', '#64748b', 5, 2),
  });
  const swYellowMat = new THREE.MeshLambertMaterial({ color: 0xfacc15 });
  const swBlueMat = new THREE.MeshLambertMaterial({ color: 0x0284c7 });
  const swBlueGlassMat = new THREE.MeshLambertMaterial({ color: 0x1d4ed8 });
  const swGroovedMat = new THREE.MeshLambertMaterial({
    map: createGroovedWhiteWallTexture(3, 3),
  });

  // Red-brick guard booth & ornamental gate (-444 to -451)
  const guardBooth = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.55, 2.4), brickMat);
  guardBooth.position.set(-444.8, 1.25, 0.2);
  const guardRoof = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.22, 2.8), brickMat);
  guardRoof.position.set(-444.8, 2.6, 0.2);
  const guardWin = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.95, 0.16), darkVoidMat);
  guardWin.position.set(-444.8, 1.55, 1.42);
  const ornateGate = new THREE.Mesh(new THREE.BoxGeometry(3.6, 2.4, 0.12), louverMat);
  ornateGate.position.set(-448.6, 1.2, 0.55);
  grp.add(guardBooth, guardRoof, guardWin, ornateGate);

  // 4-story dark slate-grey building with teal compound wall & nameplate (-451 to -470)
  const slateGrp = new THREE.Group();
  slateGrp.position.set(-460.5, 0.08, -4.8);
  const slBody = new THREE.Mesh(new THREE.BoxGeometry(16.8, 13.2, 8.8), slateWallMat);
  slBody.position.y = 6.6;
  slateGrp.add(slBody);
  for (let fl = 1; fl < 4; fl++) {
    const wy = fl * 3.15 + 1.55;
    [-5.8, -1.8, 2.2, 5.8].forEach((wx) => {
      const trim = new THREE.Mesh(new THREE.BoxGeometry(2.45, 1.75, 0.22), pinkWindowTrimMat);
      trim.position.set(wx, wy, 4.46);
      const glass = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.4, 0.24), pickBuildingWindowMat());
      glass.position.set(wx, wy, 4.48);
      slateGrp.add(trim, glass);
    });
  }
  // Front teal boundary wall + nameplate + right orange shutter
  const slTealWall = new THREE.Mesh(new THREE.BoxGeometry(12.2, 2.55, 0.42), tealWallSwMat);
  slTealWall.position.set(2.2, 1.28, 5.35);
  const slNameplate = new THREE.Mesh(
    new THREE.PlaneGeometry(1.9, 0.95),
    new THREE.MeshBasicMaterial({ map: createDarkGoldNameplateTexture() })
  );
  slNameplate.position.set(5.4, 1.55, 5.58);
  const slRightOrange = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.45, 0.35), swOrangeShutterMat);
  slRightOrange.position.set(-6.2, 1.22, 5.3);
  const slPlant = buildRoadsideBushMesh('flowering', 0.95, 79);
  slPlant.position.set(2.5, -0.1, 6.1);
  slateGrp.add(slTealWall, slNameplate, slRightOrange, slPlant);
  grp.add(slateGrp);

  // Concrete driveway (-471.5) + 2-story cream/grey building w/ twin orange shutters (-474 to -487)
  const swDriveway = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.08, 7.5), whiteConcrete);
  swDriveway.position.set(-471.5, -0.06, -0.5);
  const backYellowGate = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.4, 0.18), swYellowMat);
  backYellowGate.position.set(-471.5, 1.2, -5.6);
  grp.add(swDriveway, backYellowGate);

  const orange2F = new THREE.Group();
  orange2F.position.set(-480.5, 0.08, -3.4);
  const o2Body = new THREE.Mesh(new THREE.BoxGeometry(11.4, 6.6, 6.2), swGroovedMat);
  o2Body.position.y = 3.3;
  orange2F.add(o2Body);
  [-3.2, 0.2].forEach((wx) => {
    const bw = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.55, 0.18), swBlueGlassMat);
    bw.position.set(wx, 4.75, 3.12);
    orange2F.add(bw);
  });
  const o2Louver = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.65, 0.24), louverMat);
  o2Louver.position.set(3.5, 4.75, 3.16);
  const o2Tin = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.12, 3.4), swTinMat);
  o2Tin.position.set(0, 2.75, 4.3);
  o2Tin.rotation.x = 0.22;
  [-2.6, 1.6].forEach((sx) => {
    const sh = new THREE.Mesh(new THREE.BoxGeometry(3.6, 2.35, 0.16), swOrangeShutterMat);
    sh.position.set(sx, 1.18, 3.12);
    orange2F.add(sh);
  });
  [-5.2, -1.8, 1.8, 5.2].forEach((px, idx) => {
    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.06, 2.5, 6),
      idx % 2 === 0 ? swYellowMat : swBlueMat
    );
    post.position.set(px, 1.25, 5.4);
    orange2F.add(post);
  });
  orange2F.add(o2Louver, o2Tin);
  grp.add(orange2F);

  // 5-story white & terracotta-red-pillar corner building w/ twin "airtel" banners (-488 to -507, Part 15)
  const airtelCorner5F = new THREE.Group();
  airtelCorner5F.position.set(-497.5, 0.08, -4.6);
  const ac5Body = new THREE.Mesh(new THREE.BoxGeometry(15.6, 16.6, 8.6), whiteConcrete);
  ac5Body.position.y = 8.3;
  const ac5RedPillar = new THREE.Mesh(new THREE.BoxGeometry(3.6, 16.8, 9.15), acadRedMat);
  ac5RedPillar.position.set(1.2, 8.4, 0.25);
  airtelCorner5F.add(ac5Body, ac5RedPillar);
  for (let fl = 1; fl < 5; fl++) {
    const wy = fl * 3.2 + 1.65;
    const band = new THREE.Mesh(new THREE.BoxGeometry(15.9, 0.26, 9.0), louverMat);
    band.position.y = fl * 3.2;
    airtelCorner5F.add(band);
    [-5.2, -2.0, 4.8].forEach((wx) => {
      const win = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.6, 0.2), swBlueGlassMat);
      win.position.set(wx, wy, 4.35);
      airtelCorner5F.add(win);
    });
  }
  const ac5Tin = new THREE.Mesh(new THREE.BoxGeometry(13.2, 0.12, 3.6), swTinMat);
  ac5Tin.position.set(0.6, 2.75, 5.5);
  ac5Tin.rotation.x = 0.22;
  const ac5Air1 = new THREE.Mesh(
    new THREE.PlaneGeometry(5.6, 1.15),
    new THREE.MeshBasicMaterial({ map: createTelecomBannerTexture('airtel') })
  );
  ac5Air1.position.set(3.8, 2.68, 7.22);
  const ac5Air2 = ac5Air1.clone();
  ac5Air2.position.x = -2.4;
  [-5.2, -1.8, 1.8, 5.2].forEach((px, idx) => {
    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.06, 2.5, 6),
      idx % 2 === 0 ? swBlueMat : swYellowMat
    );
    post.position.set(px, 1.25, 6.85);
    airtelCorner5F.add(post);
  });
  const ac5Tank = new THREE.Mesh(
    new THREE.CylinderGeometry(0.6, 0.6, 1.4, 10),
    new THREE.MeshLambertMaterial({ color: 0x18181b })
  );
  ac5Tank.position.set(8.6, 0.7, 5.4);
  airtelCorner5F.add(ac5Tin, ac5Air1, ac5Air2, ac5Tank);
  grp.add(airtelCorner5F);

  // Additional campus/SW utility poles along extended stretch (-224 to -508)
  [-224, -285, -365, -412, -448, -508].forEach((px, idx) => {
    addCampusConcretePole(px, 1.35, 16 + idx);
  });

  // SW-side warm shop light spill pools at night
  [-467, -480.5, -497.5].forEach((sx) => {
    const spill = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 4.8), _shopLightPoolMat);
    spill.rotation.x = -Math.PI / 2;
    spill.position.set(sx, -0.06, 2.8);
    grp.add(spill);
  });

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

  // -------------------------------------------------------------------------
  // EASTWARD CAMPUS FRONTAGE (+38 to +218): BRICK-PIER & IRON-PICKET FENCE,
  // 5-STORY TERRACOTTA WING, 6-STORY AGRANI BANK COMPLEX, SUBSTATION & H-FRAME TOWERS
  // -------------------------------------------------------------------------
  const eastFencePlinthMat = new THREE.MeshLambertMaterial({ color: 0xcbd5e1 });
  const eastFenceCapMat = new THREE.MeshLambertMaterial({ color: 0xe2e8f0 });

  const addEastBrickIronFenceSpan = (fxStart: number, fxEnd: number) => {
    const len = fxEnd - fxStart;
    const mid = (fxStart + fxEnd) * 0.5;
    // Lower plastered concrete plinth
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(len, 0.56, 0.34), eastFencePlinthMat);
    plinth.position.set(mid, 0.18, 0.55);
    grp.add(plinth);
    // 3 horizontal concrete fence rails + upper black iron top bar
    [0.68, 1.0, 1.32].forEach((ry) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(len, 0.08, 0.12), eastFencePlinthMat);
      rail.position.set(mid, ry, 0.55);
      grp.add(rail);
    });
    const topIronRail = new THREE.Mesh(new THREE.BoxGeometry(len, 0.05, 0.06), eastIronMat);
    topIronRail.position.set(mid, 1.88, 0.55);
    grp.add(topIronRail);
    // Square red-terracotta brick piers with concrete caps every ~3.4m
    const step = 3.4;
    for (let px = fxStart; px <= fxEnd + 0.01; px += step) {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(0.48, 2.02, 0.48), brickMat);
      pier.position.set(px, 0.91, 0.55);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.14, 0.58), eastFenceCapMat);
      cap.position.set(px, 1.98, 0.55);
      grp.add(pier, cap);
      // Vertical concrete slats & upper black iron pickets in the span following this pier
      if (px + step <= fxEnd + 0.2) {
        for (let sx = px + 0.68; sx < px + step - 0.35; sx += 0.68) {
          const slat = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.96, 0.09), eastFencePlinthMat);
          slat.position.set(sx, 0.94, 0.55);
          grp.add(slat);
        }
        for (let ix = px + 0.42; ix < px + step - 0.25; ix += 0.38) {
          const picket = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.68, 0.035), eastIronMat);
          picket.position.set(ix, 1.72, 0.55);
          grp.add(picket);
        }
      }
    }
  };

  addEastBrickIronFenceSpan(38.0, 218.0);
  addCampusVergeGrassStrip(38.0, 104.0, 1.75, 2.25);
  addCampusVergeGrassStrip(123.0, 218.0, 1.75, 2.25);

  // Rubble & worn concrete blocks along the roadside verge outside the 6-story complex (P6_2, P8_17)
  const rubbleMat = new THREE.MeshLambertMaterial({ color: 0xb0aba2 });
  [
    [68.5, 1.4, 0.45, 0.72, 0.36],
    [71.8, 1.65, 0.35, 0.54, 0.4],
    [79.2, 1.45, 0.5, 0.85, 0.38],
    [88.6, 1.55, 0.38, 0.65, 0.32],
    [98.4, 1.62, 0.44, 0.58, 0.35],
  ].forEach(([rx, rz, rw, rl, rh]) => {
    const rb = new THREE.Mesh(new THREE.BoxGeometry(rl, rh, rw), rubbleMat);
    rb.position.set(rx, -0.02, rz);
    rb.rotation.y = (rx % 5) * 0.25;
    grp.add(rb);
  });

  // B3. 5-STORY DARK TERRACOTTA-RED BRICK WING + CREAM STAIRCASE TOWER (+38 to +62.5, P4_3..P4_9)
  const dustyBrickMat = new THREE.MeshLambertMaterial({
    color: 0xc29082,
    map: createTerracottaWallTexture(3, 5),
  });
  const creamGroovedMat = new THREE.MeshLambertMaterial({
    map: createGroovedWhiteWallTexture(3, 5),
  });
  const terracottaOrangeMat = new THREE.MeshLambertMaterial({ color: 0xc4724f });
  const steelGrilleBarMat = new THREE.MeshLambertMaterial({ color: 0x94a3b8 });

  const b3Group = new THREE.Group();
  b3Group.position.set(50.2, 0.08, -5.6);

  // Main 5-story dusty terracotta-brick wing (+38 to +55.5 -> local -12.2 to +5.3)
  const b3BrickBody = new THREE.Mesh(new THREE.BoxGeometry(17.5, 17.2, 9.2), dustyBrickMat);
  b3BrickBody.position.set(-3.45, 8.6, 0);
  b3Group.add(b3BrickBody);

  // Protruding brick vertical piers + horizontal spandrel strips + dark bronze window bays
  [-11.8, -7.65, -3.45, 0.75, 4.95].forEach((px) => {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(0.68, 17.3, 9.75), dustyBrickMat);
    pier.position.set(px, 8.65, 0.12);
    b3Group.add(pier);
  });
  for (let fl = 0; fl < 5; fl++) {
    const fy = 1.65 + fl * 3.35;
    const band = new THREE.Mesh(new THREE.BoxGeometry(17.7, 0.36, 9.65), dustyBrickMat);
    band.position.set(-3.45, fy + 1.55, 0.08);
    b3Group.add(band);
    [-9.72, -5.55, -1.35, 2.85].forEach((wx) => {
      const win = new THREE.Mesh(new THREE.BoxGeometry(3.25, 1.95, 0.22), pickBuildingWindowMat());
      win.position.set(wx, fy, 4.68);
      b3Group.add(win);
      if (fl === 0) {
        for (let gx = -1.2; gx <= 1.21; gx += 0.6) {
          const bar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.9, 0.06), steelGrilleBarMat);
          bar.position.set(wx + gx, fy, 4.84);
          b3Group.add(bar);
        }
      }
    });
  }

  // Adjacent 5-story cream-beige stairwell tower (+55.5 to +62.5 -> local +5.3 to +12.3)
  const b3StairTower = new THREE.Mesh(new THREE.BoxGeometry(7.0, 18.6, 9.5), creamGroovedMat);
  b3StairTower.position.set(8.8, 9.3, 0.15);
  const b3StairTopTrim = new THREE.Mesh(new THREE.BoxGeometry(7.3, 0.48, 9.8), terracottaOrangeMat);
  b3StairTopTrim.position.set(8.8, 18.4, 0.15);
  b3Group.add(b3StairTower, b3StairTopTrim);
  [4.2, 7.6, 11.0, 14.4].forEach((wy) => {
    const slit = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.8, 0.22), pickBuildingWindowMat());
    slit.position.set(8.8, wy, 4.95);
    b3Group.add(slit);
  });
  grp.add(b3Group);
  addCampusConcretePole(58.5, 1.35, 11);

  // B4. 6-STORY CREAM & TERRACOTTA-ORANGE ACADEMIC + AGRANI BANK COMPLEX (+62.5 to +128.5, P6_0..P6_4, P8_14..P8_20, P10_16)
  const b4Group = new THREE.Group();
  b4Group.position.set(95.5, 0.08, -7.2);

  const b4CoreMat = new THREE.MeshLambertMaterial({ map: createGroovedWhiteWallTexture(9, 6) });
  const b4PodiumStoneMat = new THREE.MeshLambertMaterial({ color: 0xd6d3cd });
  const b4LouverMat = new THREE.MeshLambertMaterial({ color: 0xc2b7ac });

  // Main 6-story building core (66m wide x 20.4m tall x 11.2m deep)
  const b4Core = new THREE.Mesh(new THREE.BoxGeometry(66.0, 20.4, 11.2), b4CoreMat);
  b4Core.position.set(0, 10.2, 0);
  b4Group.add(b4Core);

  // Protruding vertical terracotta-orange facade wings (+74.5..+83.5 -> -16.5; +103.5..+120.5 -> +16.5)
  const orangeBay1 = new THREE.Mesh(new THREE.BoxGeometry(9.0, 20.6, 11.75), terracottaOrangeMat);
  orangeBay1.position.set(-16.5, 10.3, 0.18);
  const orangeBay2 = new THREE.Mesh(new THREE.BoxGeometry(17.0, 20.6, 11.75), terracottaOrangeMat);
  orangeBay2.position.set(16.5, 10.3, 0.18);
  b4Group.add(orangeBay1, orangeBay2);

  // Horizontal cream floor cornice bands & rooftop parapet cap
  [3.4, 6.8, 10.2, 13.6, 17.0, 20.3].forEach((fy) => {
    const band = new THREE.Mesh(new THREE.BoxGeometry(66.5, 0.28, 11.95), b4PodiumStoneMat);
    band.position.set(0, fy, 0.15);
    b4Group.add(band);
  });

  // Dark bronze-framed double windows across floors 2..6 (cream + terracotta bays)
  for (let fl = 1; fl < 6; fl++) {
    const wy = fl * 3.4 + 1.65;
    [-27.5, -23.0, -16.5, -9.2, -4.2, 1.2, 11.5, 16.5, 21.5, 28.5].forEach((wx) => {
      const inBankPodium = fl === 1 && wx > 4.0 && wx < 29.0;
      if (inBankPodium) return;
      const onOrange = (wx > -21 && wx < -12) || (wx > 8 && wx < 25);
      const win = new THREE.Mesh(new THREE.BoxGeometry(3.55, 1.85, 0.22), pickBuildingWindowMat());
      win.position.set(wx, wy, onOrange ? 6.08 : 5.72);
      b4Group.add(win);
    });
  }

  // Agrani Bank PLC. 2-Story Projecting Grey Stone & Slanted Blue-Glass Curtain Wall Podium (+98.5 to +127.5 -> local +3.0 to +32.0)
  const bankPodium = new THREE.Group();
  bankPodium.position.set(17.5, 0, 5.15);

  const bankShell = new THREE.Mesh(new THREE.BoxGeometry(28.5, 6.95, 3.8), b4PodiumStoneMat);
  bankShell.position.set(0, 3.48, -1.2);
  bankPodium.add(bankShell);

  // Recessed ground-floor bank entrance + steps + side AC condenser units
  const bankVoid = new THREE.Mesh(new THREE.BoxGeometry(25.8, 2.7, 1.6), darkVoidMat);
  bankVoid.position.set(0, 1.35, 0.25);
  const bankSideWall = new THREE.Mesh(new THREE.BoxGeometry(1.4, 3.0, 3.8), b4PodiumStoneMat);
  bankSideWall.position.set(-13.5, 1.5, -1.2);
  bankPodium.add(bankVoid, bankSideWall);
  [-11.8, -10.8].forEach((ax) => {
    const ac = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.52, 0.36), eastFenceCapMat);
    ac.position.set(ax, 2.05, 0.92);
    bankPodium.add(ac);
  });

  // 2F Signature Trapezoidal Blue Reflective Curtain-Wall Bays flanking center louver fins (P8_17, P10_16)
  [-7.4, 7.4].forEach((gx) => {
    const glassBay = new THREE.Mesh(new THREE.BoxGeometry(8.6, 2.95, 0.24), pickBuildingWindowMat());
    glassBay.position.set(gx, 5.25, 0.72);
    bankPodium.add(glassBay);
    // Vertical & horizontal aluminum mullions
    [-2.8, 0, 2.8].forEach((mx) => {
      const mul = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.95, 0.28), eastIronMat);
      mul.position.set(gx + mx, 5.25, 0.74);
      bankPodium.add(mul);
    });
    const hMul = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.08, 0.28), eastIronMat);
    hMul.position.set(gx, 5.25, 0.74);
    bankPodium.add(hMul);
  });
  // Angled stone diagonal cheek frames giving the slanted trapezoidal silhouette around the center louvers
  [-2.6, 2.6].forEach((cx, i) => {
    const cheek = new THREE.Mesh(new THREE.BoxGeometry(1.15, 3.15, 0.42), b4PodiumStoneMat);
    cheek.position.set(cx, 5.25, 0.78);
    cheek.rotation.z = i === 0 ? -0.26 : 0.26;
    bankPodium.add(cheek);
  });
  // Center horizontal louver grille column with terracotta accents
  const louverBack = new THREE.Mesh(new THREE.BoxGeometry(4.4, 3.0, 0.28), terracottaOrangeMat);
  louverBack.position.set(0, 5.25, 0.65);
  bankPodium.add(louverBack);
  for (let ly = 4.0; ly <= 6.45; ly += 0.42) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.14, 0.36), b4LouverMat);
    fin.position.set(0, ly, 0.78);
    bankPodium.add(fin);
  }

  // Deep-Green Long "অগ্রণী ব্যাংক পিএলসি. Agrani Bank PLC." Fascia Signboard (P8_17, P10_16)
  const agraniSign = new THREE.Mesh(
    new THREE.BoxGeometry(27.8, 1.38, 0.22),
    new THREE.MeshBasicMaterial({ map: createAgraniBankBannerTexture() })
  );
  agraniSign.position.set(0, 3.18, 0.96);
  bankPodium.add(agraniSign);

  // "XPRESS MONEY" red-and-white standee standing inside the fence by bank entrance (P8_17)
  const xpressStandee = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 1.48, 0.12),
    new THREE.MeshBasicMaterial({ map: createXpressMoneyStandeeTexture() })
  );
  xpressStandee.position.set(1.2, 0.74, 1.45);
  bankPodium.add(xpressStandee);

  b4Group.add(bankPodium);
  grp.add(b4Group);

  // Lush Rain Tree outside/beside B4 fence (+94.5, P6_6, P7_10, P10_16) + flanking utility poles
  const b4RainTree = buildBangladeshiTreeMesh('raintree', 1.38);
  b4RainTree.position.set(94.5, -0.1, 1.05);
  grp.add(b4RainTree);
  addCampusConcretePole(68.5, 1.35, 12);
  addCampusConcretePole(126.5, 1.35, 13);

  // B5. CONCRETE SUBSTATION + DUAL H-FRAME TRANSFORMER TOWERS + 4-STORY SOLAR HALL (+130 to +158, P9_2..P9_5, P10_12..P10_14)
  const subGroup = new THREE.Group();
  subGroup.position.set(140.0, 0.08, -5.2);
  const subGreyMat = new THREE.MeshLambertMaterial({ color: 0x9ca3af });
  const subCreamMat = new THREE.MeshLambertMaterial({ color: 0xe6e1d3 });
  const subRoofMat = new THREE.MeshLambertMaterial({ color: 0x6b7280 });

  const subBody = new THREE.Mesh(new THREE.BoxGeometry(13.5, 4.5, 6.2), subGreyMat);
  subBody.position.y = 2.25;
  const subCreamBand = new THREE.Mesh(new THREE.BoxGeometry(13.65, 1.18, 6.35), subCreamMat);
  subCreamBand.position.y = 2.52;
  const subRoofSlab = new THREE.Mesh(new THREE.BoxGeometry(14.4, 0.34, 6.9), subRoofMat);
  subRoofSlab.position.y = 4.65;
  subGroup.add(subBody, subCreamBand, subRoofSlab);

  // Two dark exhaust fan louvers + dark barred windows on substation front (P9_2, P10_13)
  [-3.8, 0.6].forEach((vx) => {
    const vent = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.16, 12), eastIronMat);
    vent.rotation.x = Math.PI / 2;
    vent.position.set(vx, 2.52, 3.16);
    subGroup.add(vent);
  });
  [-2.0, 3.6].forEach((wx) => {
    const swin = new THREE.Mesh(new THREE.BoxGeometry(1.45, 1.05, 0.18), darkVoidMat);
    swin.position.set(wx, 1.5, 3.14);
    subGroup.add(swin);
  });
  grp.add(subGroup);

  // Two Dual-Pole Concrete H-Frame High-Voltage Transformer Towers outside the fence (+138, +147, P9_2, P10_14)
  const ceramicRedMat = new THREE.MeshLambertMaterial({ color: 0x991b1b });
  const meterGreenMat = new THREE.MeshLambertMaterial({ color: 0x15803d });
  const addHFrameTower = (tx: number, withMeterBox: boolean) => {
    const tGrp = new THREE.Group();
    tGrp.position.set(tx, -0.1, 1.32);
    [-0.72, 0.72].forEach((ox) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 8.6, 8), eastPoleConcreteMat);
      pole.position.set(ox, 4.3, 0);
      tGrp.add(pole);
    });
    [5.4, 6.8, 7.9].forEach((ay) => {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.11, 0.12), eastIronMat);
      arm.position.set(0, ay, 0);
      tGrp.add(arm);
    });
    [-0.8, 0, 0.8].forEach((ix) => {
      const ins = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.45, 7), ceramicRedMat);
      ins.position.set(ix, 8.18, 0);
      tGrp.add(ins);
    });
    const transDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.95, 10), subGreyMat);
    transDrum.position.set(0.2, 6.0, 0.18);
    tGrp.add(transDrum);
    if (withMeterBox) {
      const mBox = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.88, 0.36), meterGreenMat);
      mBox.position.set(-0.72, 1.45, 0.24);
      tGrp.add(mBox);
    }
    grp.add(tGrp);
  };
  addHFrameTower(138.0, true);
  addHFrameTower(147.2, false);
  [-0.72, 0, 0.72].forEach((oz) => {
    grp.add(createCatenaryWire([138.0, 8.05, 1.32 + oz * 0.25], [147.2, 8.05, 1.32 + oz * 0.25], 0.22, eastWireMat, 0.018));
  });

  // Background 4-Story Grey & White Solar-Panel Hall behind Substation (+154, z = -22, P10_13)
  const solarHall = new THREE.Group();
  solarHall.position.set(154.0, 0.08, -22.0);
  const shBody = new THREE.Mesh(new THREE.BoxGeometry(38.0, 14.2, 12.0), creamGroovedMat);
  shBody.position.y = 7.1;
  solarHall.add(shBody);
  for (let fl = 0; fl < 4; fl++) {
    const band = new THREE.Mesh(new THREE.BoxGeometry(38.4, 0.32, 12.3), eastFenceCapMat);
    band.position.y = fl * 3.45 + 3.4;
    solarHall.add(band);
    for (let wx = -15.5; wx <= 15.5; wx += 4.4) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(3.0, 1.8, 0.22), pickBuildingWindowMat());
      win.position.set(wx, fl * 3.45 + 1.85, 6.05);
      solarHall.add(win);
    }
  }
  const solarPanelMat = new THREE.MeshLambertMaterial({ color: 0x1e3a8a });
  for (let spx = -14.5; spx <= 14.5; spx += 3.6) {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.1, 1.6), solarPanelMat);
    panel.position.set(spx, 14.75, 4.2);
    panel.rotation.x = 0.45;
    solarHall.add(panel);
  }
  grp.add(solarHall);

  // Substation & Avenue Trees + Striped Speed-Bump Warning Signs (+129 to +216, P9_4, P9_6, P10_2, P10_12)
  [
    [129.5, -1.6, 1.18],
    [149.8, -1.4, 1.25],
    [164.5, -1.1, 1.42],
    [181.5, -1.2, 1.48],
    [198.5, -1.0, 1.38],
    [214.0, -1.2, 1.32],
  ].forEach(([tx, tz, ts]) => {
    const rt = buildBangladeshiTreeMesh('raintree', ts);
    rt.position.set(tx, -0.05, tz);
    grp.add(rt);
  });

  // Black-and-white striped posts with red triangle speed-bump warning signs (P9_6, P10_12)
  const addSpeedBumpWarningPost = (sx: number, sz: number) => {
    const sg = new THREE.Group();
    sg.position.set(sx, -0.1, sz);
    for (let i = 0; i < 6; i++) {
      const seg = new THREE.Mesh(
        new THREE.CylinderGeometry(0.05, 0.05, 0.34, 8),
        i % 2 === 0 ? eastFenceCapMat : eastIronMat
      );
      seg.position.y = 0.17 + i * 0.34;
      sg.add(seg);
    }
    const signFace = new THREE.Mesh(
      new THREE.PlaneGeometry(0.68, 0.68),
      new THREE.MeshBasicMaterial({
        map: createSpeedBumpSignTexture(),
        transparent: true,
        alphaTest: 0.12,
        side: THREE.DoubleSide,
      })
    );
    signFace.position.set(0, 2.28, 0.06);
    sg.add(signFace);
    grp.add(sg);
  };
  addSpeedBumpWarningPost(166.5, 1.65);
  addSpeedBumpWarningPost(197.5, 1.65);
  addCampusConcretePole(174.0, 1.35, 14);
  addCampusConcretePole(206.0, 1.35, 15);

  // Eastward roadside bushes & grass tufts outside brick-iron fence (+130 to +216)
  [
    [131.5, 'wild', 1.0, 81],
    [152.5, 'flowering', 0.95, 82],
    [160.5, 'sapling', 1.05, 83],
    [170.0, 'wild', 1.12, 84],
    [186.0, 'flowering', 0.98, 85],
    [194.0, 'wild', 1.08, 86],
    [208.0, 'sapling', 1.15, 87],
  ].forEach(([bx, bType, bScale, bSeed]) => {
    const b = buildRoadsideBushMesh(
      bType as 'wild' | 'flowering' | 'sapling',
      bScale as number,
      bSeed as number
    );
    b.position.set(bx as number, -0.1, 1.35);
    grp.add(b);
  });
  for (let gx = 42; gx <= 216; gx += 10.5) {
    if (gx > 104 && gx < 123) continue;
    const tuft = buildGrassTuftCluster(0.95 + (gx % 3) * 0.12, gx);
    tuft.position.set(gx, -0.1, 1.88);
    grp.add(tuft);
  }

  if (frontageAndOppositeOnly) {
    // Only keep hero opposite Shadhinota Shorok row; full campus & roads come from OSM GeoJSON
    buildShadhinotaOppositeRow(grp);
    buildRoadsideAmbottola(grp);
    convertBuildingBasicMatsToLit(grp, false, new Set([eastWireMat]));
    mergeStaticGroup(grp, (m) => m.material === _shopLightPoolMat);
    scene.add(grp);
    return grp;
  }

  // Lush green campus ground extended to cover both West (-525) and East (+235) frontage
  const lawn = new THREE.Mesh(
    new THREE.PlaneGeometry(760, 180),
    new THREE.MeshLambertMaterial({ color: 0x3b8c3e })
  );
  lawn.rotation.x = -Math.PI / 2;
  lawn.position.set(-145, 0.08, -86);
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

  // 2. TSC & CAFETERIA (terracotta/cream, glass front, slanted roof slab)
  const cafeMat = new THREE.MeshLambertMaterial({ color: 0xf5ebe0 });
  const cafeRoofMat = new THREE.MeshLambertMaterial({ color: 0xd97706 });
  const cafeMain = campusBox(13, 8.6, 9, 'generic', 2);
  cafeMain.position.set(13.5, 4.3, -12.5);
  const cafeWing = campusBox(8, 6.4, 7, 'generic', 2);
  cafeWing.position.set(22.5, 3.2, -14.5);
  const cafeRoof = new THREE.Mesh(new THREE.BoxGeometry(14.2, 0.45, 10.2), cafeRoofMat);
  cafeRoof.position.set(13.5, 8.85, -12.5);
  cafeRoof.rotation.z = 0.045;
  const cafeGlass = new THREE.Mesh(
    new THREE.BoxGeometry(10.5, 3.1, 0.22),
    new THREE.MeshLambertMaterial({ color: 0x2b4a5e })
  );
  cafeGlass.position.set(13.5, 2.5, -7.9);
  grp.add(cafeMain, cafeWing, cafeRoof, cafeGlass);
  addPortico(grp, 13.5, -8.0, 8, 5.2);
  addBuildingSign(grp, 'টিএসসি ও ক্যাফেটেরিয়া', 'TSC & Cafeteria', 13.5, 7.3, -7.85, 11);
  void cafeMat;

  // 2b. SHAHEED MINAR just inside the gate, west of the entry road
  addShaheedMinar(grp, -16, -8, { geos: [], mats: [], texs: [] });
  addCampusLabel(grp, 'শহীদ মিনার', -16, 8.6, -8, 7, 1.3, 0, '#7f1d1d', '#ffffff');

  // 3. KAZI NAZRUL ISLAM ACADEMIC BUILDING (first academic building, 8 floors,
  // solar panels on the roof; visible straight through the gate)
  const acadBrickMat = new THREE.MeshLambertMaterial({ map: createTerracottaWallTexture(2, 6) });
  const kaziNazrul = campusBox(17, 25.5, 11.5, 'academic', 8);
  kaziNazrul.position.set(20.5, 12.75, -42);
  grp.add(kaziNazrul);
  addRoofKit(grp, 20.5, 25.5, -42, 17, 11.5, true);
  addPortico(grp, 20.5, -36.25, 9, 5.0);
  addBuildingSign(
    grp,
    'জাতীয় কবি কাজী নজরুল ইসলাম একাডেমিক ভবন',
    'Kazi Nazrul Islam Academic Building',
    20.5,
    22.6,
    -36.1,
    15.5
  );

  // 3b. SIR JAGADISH CHANDRA BOSE ACADEMIC BUILDING (engineering academic
  // building, 10 floors, behind the gate right wing)
  const sirJagadish = campusBox(14.5, 31.5, 9, 'academic', 10);
  sirJagadish.position.set(12.5, 15.75, -21.5);
  grp.add(sirJagadish);
  addRoofKit(grp, 12.5, 31.5, -21.5, 14.5, 9);
  addPortico(grp, 12.5, -17.0, 8, 5.0);
  addBuildingSign(
    grp,
    'স্যার জগদীশ চন্দ্র বসু একাডেমিক ভবন',
    'Sir Jagadish Chandra Bose Academic Building',
    12.5,
    28.4,
    -16.85,
    13.5
  );

  // 4. SHAHEED MOSHIUR RAHMAN HALL (five-storey courtyard hall)
  const smrNorth = campusBox(20, 16, 5.5, 'hall', 5);
  smrNorth.position.set(57, 8, -50);
  const smrSouth = campusBox(20, 16, 5.5, 'hall', 5);
  smrSouth.position.set(57, 8, -24);
  const smrEast = campusBox(5.8, 16, 31.5, 'hall', 5);
  smrEast.position.set(64.2, 8, -37);
  const smrWest = campusBox(5.8, 16, 20, 'hall', 5);
  smrWest.position.set(49.8, 8, -37);
  grp.add(smrNorth, smrSouth, smrEast, smrWest);
  addRoofKit(grp, 57, 16, -24, 20, 5.5);
  addPortico(grp, 57, -21.25, 8, 4.8);
  addBuildingSign(
    grp,
    'শহীদ মশিয়ুর রহমান হল',
    'Shaheed Moshiur Rahman Hall',
    57,
    13.8,
    -21.1,
    13
  );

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

  // 5b. TAPOSI RABEYA HALL (five-storey female students' hall, angled wings)
  const taposiA = campusBox(22, 16, 5.2, 'hall', 5);
  taposiA.position.set(24, 8, -88);
  const taposiB = campusBox(22, 16, 5.2, 'hall', 5);
  taposiB.position.set(22, 8, -98);
  taposiB.rotation.y = 0.62;
  grp.add(taposiA, taposiB);
  addRoofKit(grp, 24, 16, -88, 22, 5.2);
  addPortico(grp, 24, -85.4, 8, 4.8);
  addBuildingSign(grp, 'তাপসী রাবেয়া হল', 'Taposi Rabeya Hall', 24, 13.8, -85.25, 12);

  // 5c. MUNSHI MEHERULLAH HALL (newer ten-storey male students' hall)
  const meherullah = campusBox(17, 31, 10.5, 'hall', 10);
  meherullah.position.set(40, 15.5, -112);
  grp.add(meherullah);
  addRoofKit(grp, 40, 31, -112, 17, 10.5);
  addPortico(grp, 40, -106.75, 8, 5.0);
  addBuildingSign(
    grp,
    'মুন্সী মেহেরুল্লাহ হল',
    'Munshi Meherullah Hall',
    40,
    28,
    -106.6,
    13
  );

  // 6. ADAMYA 71 (sculpture in front of the Administrative Building)
  addAdamya71(grp, -24, -74, { geos: [], mats: [], texs: [] });
  addCampusLabel(grp, 'অদম্য একাত্তর', -24, 8.4, -74, 7.2, 1.4, 0, '#7f1d1d', '#fde047');

  // 7. MICHAEL MADHUSUDAN DUTTA CENTRAL LIBRARY (six-storey, curved wings)
  const libBase = campusBox(20, 19, 5, 'library', 6);
  libBase.position.set(-45, 9.5, -70);
  const libLeft = campusBox(16, 19, 4.6, 'library', 6);
  libLeft.position.set(-51, 9.5, -78);
  libLeft.rotation.y = -0.92;
  const libRight = campusBox(16, 19, 4.6, 'library', 6);
  libRight.position.set(-39, 9.5, -78);
  libRight.rotation.y = 0.92;
  grp.add(libBase, libLeft, libRight);
  addRoofKit(grp, -45, 19, -70, 20, 5);
  addPortico(grp, -45, -67.5, 9, 5.4);
  addBuildingSign(
    grp,
    'মাইকেল মধুসূদন দত্ত কেন্দ্রীয় গ্রন্থাগার',
    'Michael Madhusudan Dutta Central Library',
    -45,
    16.4,
    -67.35,
    16
  );

  // 8. ADMINISTRATIVE BUILDING (five-storey courtyard block, diamond plan)
  const adminGrp = new THREE.Group();
  const aSide1 = campusBox(16, 16, 3.8, 'admin', 5);
  aSide1.position.set(0, 8, 6.2);
  const aSide2 = campusBox(16, 16, 3.8, 'admin', 5);
  aSide2.position.set(0, 8, -6.2);
  const aSide3 = campusBox(3.8, 16, 16, 'admin', 5);
  aSide3.position.set(6.2, 8, 0);
  const aSide4 = campusBox(3.8, 16, 16, 'admin', 5);
  aSide4.position.set(-6.2, 8, 0);
  adminGrp.add(aSide1, aSide2, aSide3, aSide4);
  adminGrp.position.set(-37, 0, -98);
  adminGrp.rotation.y = Math.PI / 4;
  grp.add(adminGrp);
  addPortico(grp, -37, -86.5, 8, 5.0);
  addBuildingSign(
    grp,
    'প্রশাসনিক ভবন',
    'Administrative Building',
    -37,
    14.6,
    -86.2,
    12
  );

  // 9. MEDICAL CENTER
  const medBody = campusBox(14, 9.5, 8.5, 'generic', 3);
  medBody.position.set(-10, 4.75, -114);
  grp.add(medBody);
  addRoofKit(grp, -10, 9.5, -114, 14, 8.5);
  addPortico(grp, -10, -109.75, 7, 4.6);
  const crossV = new THREE.Mesh(
    new THREE.BoxGeometry(0.9, 2.8, 0.2),
    new THREE.MeshBasicMaterial({ color: 0xdc2626 })
  );
  crossV.position.set(-15.5, 6.8, -109.6);
  const crossH = new THREE.Mesh(
    new THREE.BoxGeometry(2.8, 0.9, 0.2),
    new THREE.MeshBasicMaterial({ color: 0xdc2626 })
  );
  crossH.position.set(-15.5, 6.8, -109.6);
  grp.add(crossV, crossH);
  addBuildingSign(
    grp,
    'ডা. এম. আর. খান মেডিকেল সেন্টার',
    'Dr. M. R. Khan Medical Centre',
    -8.5,
    8.2,
    -109.6,
    12
  );

  // 10. CENTRAL MOSQUE (west side; low red-brick hall with pointed arches,
  // matching the real building — no dome or minaret)
  const mosque = campusBox(17, 7.5, 11, 'mosque', 2);
  mosque.position.set(-60, 3.75, -24);
  grp.add(mosque);
  const mosqueParapet = new THREE.Mesh(
    new THREE.BoxGeometry(17.7, 0.7, 11.7),
    new THREE.MeshLambertMaterial({ color: 0xf3ead8 })
  );
  mosqueParapet.position.set(-60, 7.8, -24);
  grp.add(mosqueParapet);
  addPortico(grp, -60, -18.5, 10, 5.4);
  addBuildingSign(grp, 'কেন্দ্রীয় মসজিদ', 'Central Mosque', -60, 6.4, -18.35, 10);
  const crescentPost = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.09, 1.6, 6),
    new THREE.MeshLambertMaterial({ color: 0xd4af37 })
  );
  crescentPost.position.set(-60, 8.9, -18.8);
  const crescent = new THREE.Mesh(
    new THREE.TorusGeometry(0.55, 0.13, 8, 20, Math.PI * 1.45),
    new THREE.MeshLambertMaterial({ color: 0xd4af37 })
  );
  crescent.position.set(-60, 10.1, -18.8);
  crescent.rotation.z = Math.PI * 0.78;
  grp.add(crescentPost, crescent);

  // 10b. BIOMEDICAL DEPT, TARAMON BIBI HALL (ten-storey) & KAPOTAKKHO TOWER
  const bioBldg = campusBox(16, 12.5, 10, 'academic', 4);
  bioBldg.position.set(-76, 6.25, -46);
  grp.add(bioBldg);
  addRoofKit(grp, -76, 12.5, -46, 16, 10);
  addPortico(grp, -76, -41, 7, 4.6);
  addBuildingSign(
    grp,
    'বায়োমেডিক্যাল ইঞ্জিনিয়ারিং বিভাগ',
    'Biomedical Engineering Department',
    -76,
    10.6,
    -40.85,
    13
  );

  const taramonHall = campusBox(15, 31, 10.5, 'hall', 10);
  taramonHall.position.set(-72, 15.5, -98);
  grp.add(taramonHall);
  addRoofKit(grp, -72, 31, -98, 15, 10.5);
  addPortico(grp, -72, -92.75, 8, 5.0);
  addBuildingSign(
    grp,
    'বীর প্রতীক তারামন বিবি হল',
    'Bir Protik Taramon Bibi Hall',
    -72,
    28,
    -92.6,
    13
  );

  const kapotakkho = campusBox(24, 31, 11, 'residential', 10);
  kapotakkho.position.set(-96, 15.5, -112);
  grp.add(kapotakkho);
  addRoofKit(grp, -96, 31, -112, 24, 11);
  addPortico(grp, -96, -106.5, 8, 5.0);
  addBuildingSign(
    grp,
    'কপোতাক্ষ টাওয়ার (শিক্ষক-কর্মকর্তা আবাসন)',
    'Kapotakkho Tower',
    -96,
    28,
    -106.35,
    14
  );
  void acadBrickMat;

  // 11. VC BUNGALOW, WEST POND & BERLIN ROAD
  const vcBungalow = campusBox(11, 6.4, 8, 'generic', 2);
  vcBungalow.position.set(-114, 3.2, -82);
  grp.add(vcBungalow);
  const vcRoof = new THREE.Mesh(
    new THREE.ConeGeometry(8.6, 2.8, 4),
    new THREE.MeshLambertMaterial({ color: 0x9a3412 })
  );
  vcRoof.position.set(-114, 7.8, -82);
  vcRoof.rotation.y = Math.PI / 4;
  vcRoof.scale.set(1, 1, 0.72);
  grp.add(vcRoof);
  addPortico(grp, -114, -78, 6, 4.0);
  addBuildingSign(grp, 'ভিসি বাংলো', 'VC Bungalow', -114, 5.4, -77.85, 8);

  const westPond = new THREE.Mesh(new THREE.PlaneGeometry(30, 22), pondMat);
  westPond.rotation.x = -Math.PI / 2;
  westPond.position.set(-102, 0.16, -30);
  grp.add(westPond);
  addCampusLabel(grp, 'বার্লিন রোড ও আরণ্যক পার্ক', -114, 3.8, -16, 11, 1.6, 0, '#14532d', '#fef08a');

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
  // Surveyed roadside strip outside campus: gate -> Ambottola (আম্বটতলা)
  buildRoadsideAmbottola(grp);

  convertBuildingBasicMatsToLit(grp, false, new Set([eastWireMat]));
  mergeStaticGroup(grp, (m) => m.material === _shopLightPoolMat);
  grp.rotation.y = -Math.PI / 2;
  grp.position.set(ROAD_HALF_W + 5.2, 0, -34);
  scene.add(grp);

  return grp;
}

export interface AvatarLimbs {
  upperBody: THREE.Object3D;
  head: THREE.Object3D;
  leftArm: THREE.Object3D;
  rightArm: THREE.Object3D;
  leftElbow: THREE.Object3D;
  rightElbow: THREE.Object3D;
  leftLeg: THREE.Object3D;
  rightLeg: THREE.Object3D;
  leftKnee: THREE.Object3D;
  rightKnee: THREE.Object3D;
  leftAnkle: THREE.Object3D;
  rightAnkle: THREE.Object3D;
}

export type HumanOutfitStyle =
  | 'casual'
  | 'panjabi'
  | 'lungi'
  | 'salwar_kameez'
  | 'worker'
  | 'student';

export function animateHumanLocomotion(
  limbs: AvatarLimbs,
  phase: number,
  speed: number,
  options?: {
    rightArmOverride?: number;
    leftArmOverride?: number;
    dt?: number;
    idleTime?: number;
  }
): number {
  const safeSpeed = Math.max(0, speed);
  const dt = options?.dt ?? 0.016;
  const idleTime = options?.idleTime ?? 0;

  if (safeSpeed <= 0.35) {
    const decay = Math.exp(-12 * dt);
    limbs.leftLeg.rotation.x *= decay;
    limbs.rightLeg.rotation.x *= decay;
    limbs.leftKnee.rotation.x += (-0.05 - limbs.leftKnee.rotation.x) * (1 - decay);
    limbs.rightKnee.rotation.x += (-0.05 - limbs.rightKnee.rotation.x) * (1 - decay);
    limbs.leftAnkle.rotation.x *= decay;
    limbs.rightAnkle.rotation.x *= decay;

    if (typeof options?.leftArmOverride === 'number') {
      limbs.leftArm.rotation.x = options.leftArmOverride;
    } else {
      limbs.leftArm.rotation.x *= decay;
    }
    if (typeof options?.rightArmOverride === 'number') {
      limbs.rightArm.rotation.x = options.rightArmOverride;
      limbs.rightElbow.rotation.x += (0.35 - limbs.rightElbow.rotation.x) * (1 - decay);
    } else {
      limbs.rightArm.rotation.x *= decay;
      limbs.rightElbow.rotation.x += (0.16 - limbs.rightElbow.rotation.x) * (1 - decay);
    }
    limbs.leftElbow.rotation.x += (0.16 - limbs.leftElbow.rotation.x) * (1 - decay);

    // Subtle idle breathing, weight shift & relaxed glance
    const breath = Math.sin(idleTime * 2.1);
    const sway = Math.sin(idleTime * 0.95) * 0.016;
    limbs.upperBody.rotation.x += (-0.015 + breath * 0.012 - limbs.upperBody.rotation.x) * (1 - decay);
    limbs.upperBody.rotation.y *= decay;
    limbs.upperBody.rotation.z += (sway - limbs.upperBody.rotation.z) * (1 - decay);
    limbs.head.rotation.x += (-breath * 0.01 - limbs.head.rotation.x) * (1 - decay);
    limbs.head.rotation.y += (Math.sin(idleTime * 0.55) * 0.055 - limbs.head.rotation.y) * (1 - decay);
    return 0;
  }

  // Smooth transition between relaxed stroll (1..3 m/s), brisk walk (4..5.8 m/s), and athletic sprint (6.5..9.5 m/s)
  const strideIntensity = Math.min(1, Math.max(0.32, safeSpeed / 5.4));
  const sprintFactor = Math.min(1, Math.max(0, (safeSpeed - 5.0) / 3.8));

  const hipAmp = 0.44 * strideIntensity + 0.48 * sprintFactor;
  const hipForwardBias = 0.13 * sprintFactor;

  const sinL = Math.sin(phase);
  const sinR = Math.sin(phase + Math.PI);

  limbs.leftLeg.rotation.x = sinL * hipAmp + hipForwardBias;
  limbs.rightLeg.rotation.x = sinR * hipAmp + hipForwardBias;

  // Biomechanical knee flexion (always bends backward: <= 0):
  // Deep bend during forward swing-through to clear the ground, straightens near heel-strike, soft cushion on mid-stance
  const computeKneeAngle = (p: number): number => {
    const swingLift = Math.max(0, Math.cos(p - 0.36));
    const stanceCushion = Math.max(0, Math.sin(p - 1.35)) * 0.28;
    const rawBend =
      swingLift * (0.66 * strideIntensity + 0.82 * sprintFactor) +
      stanceCushion * (0.48 + 0.52 * sprintFactor) +
      0.06 * strideIntensity;
    return -Math.min(1.6, Math.max(0.04, rawBend));
  };
  limbs.leftKnee.rotation.x = computeKneeAngle(phase);
  limbs.rightKnee.rotation.x = computeKneeAngle(phase + Math.PI);

  // Subtle ankle flex: toe rises slightly on forward heel-strike, pushes down on rear toe-off
  const computeAnkleAngle = (s: number): number =>
    (s > 0 ? s * 0.18 : s * 0.28) * (0.65 * strideIntensity + 0.35 * sprintFactor);
  limbs.leftAnkle.rotation.x = computeAnkleAngle(sinL);
  limbs.rightAnkle.rotation.x = computeAnkleAngle(sinR);

  // Opposite arm swing + dynamic elbow bend (deeper bend when pumping forward / running)
  const armAmp = 0.36 * strideIntensity + 0.52 * sprintFactor;
  const armForwardBias = 0.12 * sprintFactor;
  const baseElbow = 0.24 * strideIntensity + 1.05 * sprintFactor;

  if (typeof options?.leftArmOverride === 'number') {
    limbs.leftArm.rotation.x = options.leftArmOverride;
  } else {
    limbs.leftArm.rotation.x = -sinL * armAmp + armForwardBias;
  }
  limbs.leftElbow.rotation.x = Math.min(
    1.55,
    baseElbow + Math.max(0, -sinL) * (0.18 * strideIntensity + 0.24 * sprintFactor)
  );

  if (typeof options?.rightArmOverride === 'number') {
    limbs.rightArm.rotation.x = options.rightArmOverride;
    limbs.rightElbow.rotation.x = 0.45;
  } else {
    limbs.rightArm.rotation.x = -sinR * armAmp + armForwardBias;
    limbs.rightElbow.rotation.x = Math.min(
      1.55,
      baseElbow + Math.max(0, -sinR) * (0.18 * strideIntensity + 0.24 * sprintFactor)
    );
  }

  // Torso forward lean (-X leans forward), counter-twist against hips, and subtle lateral weight shift
  const torsoLean = -(0.04 * strideIntensity + 0.19 * sprintFactor);
  limbs.upperBody.rotation.x = torsoLean;
  limbs.upperBody.rotation.y = sinL * (0.055 * strideIntensity + 0.085 * sprintFactor);
  limbs.upperBody.rotation.z = Math.cos(phase) * (0.025 * strideIntensity + 0.018 * sprintFactor);

  // Head gently counters torso lean so eyes stay level with the road
  limbs.head.rotation.x = -torsoLean * 0.72;
  limbs.head.rotation.y = -limbs.upperBody.rotation.y * 0.45;

  // Grounded stride bob: hip lowers slightly at wide double-support split and lifts over stance / sprint flight
  const walkDip = (Math.cos(phase * 2) - 1) * (0.018 * strideIntensity);
  const sprintFlight = Math.max(0, -Math.cos(phase * 2 - 0.45)) * (0.055 * sprintFactor);
  return walkDip + sprintFlight;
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
  outfitStyle?: HumanOutfitStyle;
  accentColor?: number;
  hasGlasses?: boolean;
  hasSunglasses?: boolean;
  hasBeard?: boolean;
  hasSlingBag?: boolean;
  hasHandBag?: boolean;
  hasGamcha?: boolean;
  hasWatch?: boolean;
  torsoBulk?: number;
  scale?: number;
}): { group: THREE.Group; limbs: AvatarLimbs } {
  const grp = new THREE.Group();
  const outfit: HumanOutfitStyle = opts.outfitStyle ?? (opts.isJustStudent ? 'student' : 'casual');
  const bulk = opts.torsoBulk ?? 1.0;
  const accentCol = opts.accentColor ?? 0xdc2626;

  const skinMat = new THREE.MeshLambertMaterial({ color: opts.skinColor });
  const shirtMat = new THREE.MeshLambertMaterial({ color: opts.shirtColor });
  const pantMat = new THREE.MeshLambertMaterial({ color: opts.pantColor });
  const hairMat = new THREE.MeshLambertMaterial({ color: opts.hairColor });
  const shoeMat = new THREE.MeshLambertMaterial({ color: opts.shoeColor });
  const accentMat = new THREE.MeshLambertMaterial({ color: accentCol });
  const darkMat = new THREE.MeshLambertMaterial({ color: 0x0f172a });
  const soleMat = new THREE.MeshLambertMaterial({ color: 0xe2e8f0 });
  const beltMat = new THREE.MeshLambertMaterial({ color: 0x292524 });
  const buckleMat = new THREE.MeshLambertMaterial({ color: 0xd4d4d8 });
  const eyeWhiteMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });

  // Waist / Upper-body pivot at y = 0.86 so torso leans & twists naturally during walk/run
  const upperBody = new THREE.Group();
  upperBody.position.set(0, 0.86, 0);
  grp.add(upperBody);

  // Pelvis / hip base + belt (waistline at y ~ 0.80)
  const isLungi = outfit === 'lungi';
  const pelvis = new THREE.Mesh(
    cachedHumanGeo('pelvis', () => {
      const g = new THREE.CylinderGeometry(0.162, 0.174, 0.16, 12);
      g.scale(1.12, 1, 0.72);
      return g;
    }),
    pantMat
  );
  pelvis.position.y = 0.82;
  grp.add(pelvis);

  if (!isLungi && outfit !== 'salwar_kameez') {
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
    grp.add(belt, buckle);
  }

  // Long tunic skirt for Panjabi / Salwar Kameez, or wrapped upper Lungi band
  if (outfit === 'panjabi' || outfit === 'salwar_kameez') {
    const tunicSkirt = new THREE.Mesh(
      cachedHumanGeo('tunic_skirt', () => {
        const g = new THREE.CylinderGeometry(0.172, 0.215, 0.34, 12);
        g.scale(1.1, 1, 0.76);
        return g;
      }),
      shirtMat
    );
    tunicSkirt.position.y = -0.11;
    upperBody.add(tunicSkirt);
  } else if (isLungi) {
    const lungiBand = new THREE.Mesh(
      cachedHumanGeo('lungi_band', () => {
        const g = new THREE.CylinderGeometry(0.174, 0.195, 0.24, 12);
        g.scale(1.14, 1, 0.78);
        return g;
      }),
      pantMat
    );
    lungiBand.position.y = 0.76;
    const lungiStripe = new THREE.Mesh(
      cachedHumanGeo('lungi_stripe', () => {
        const g = new THREE.CylinderGeometry(0.188, 0.196, 0.045, 12);
        g.scale(1.14, 1, 0.79);
        return g;
      }),
      accentMat
    );
    lungiStripe.position.y = 0.69;
    grp.add(lungiBand, lungiStripe);
  }

  // Tapered athletic torso + shirt hem + collar (relative to upperBody y = 0.86)
  const torso = new THREE.Mesh(
    cachedHumanGeo('torso', () => {
      const g = new THREE.CylinderGeometry(0.205, 0.162, 0.52, 12);
      g.scale(1.12, 1, 0.68);
      return g;
    }),
    shirtMat
  );
  torso.position.y = 0.30;
  torso.scale.set(bulk, 1, bulk > 1 ? 1.06 : 1);

  const chestUpper = new THREE.Mesh(
    cachedHumanGeo('chest_upper', () => {
      const g = new THREE.SphereGeometry(0.205, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.52);
      g.scale(1.12, 0.42, 0.68);
      return g;
    }),
    shirtMat
  );
  chestUpper.position.y = 0.52;
  chestUpper.scale.set(bulk, 1, bulk > 1 ? 1.06 : 1);

  const collar = new THREE.Mesh(
    cachedHumanGeo('collar', () => {
      const g = new THREE.TorusGeometry(0.092, 0.024, 6, 12);
      g.rotateX(Math.PI / 2);
      g.scale(1.02, 1, 0.92);
      return g;
    }),
    opts.isPlayer ? new THREE.MeshLambertMaterial({ color: 0xe2e8f0 }) : shirtMat
  );
  collar.position.set(0, 0.585, 0.005);

  const placket = new THREE.Mesh(
    cachedHumanGeo('placket', () => new THREE.BoxGeometry(0.042, 0.24, 0.02)),
    opts.isPlayer
      ? new THREE.MeshLambertMaterial({ color: 0xe2e8f0 })
      : outfit === 'panjabi'
        ? accentMat
        : darkMat
  );
  placket.position.set(0, 0.43, -0.128 * (bulk > 1 ? 1.04 : 1));
  if (!opts.isPlayer && outfit !== 'panjabi') {
    placket.scale.set(0.65, 0.75, 0.7);
  }

  upperBody.add(torso, chestUpper, collar, placket);

  // Worker hi-vis safety vest / Salwar Kameez draped Orna / Sling Bag
  if (outfit === 'worker') {
    const vest = new THREE.Mesh(
      cachedHumanGeo('safety_vest', () => {
        const g = new THREE.CylinderGeometry(0.212, 0.172, 0.42, 12);
        g.scale(1.14, 1, 0.72);
        return g;
      }),
      new THREE.MeshLambertMaterial({ color: 0xeab308 })
    );
    vest.position.y = 0.30;
    const stripe = new THREE.Mesh(
      cachedHumanGeo('vest_stripe', () => {
        const g = new THREE.CylinderGeometry(0.20, 0.19, 0.055, 12);
        g.scale(1.15, 1, 0.73);
        return g;
      }),
      soleMat
    );
    stripe.position.y = 0.26;
    upperBody.add(vest, stripe);
  } else if (outfit === 'salwar_kameez') {
    const ornaFront = new THREE.Mesh(
      cachedHumanGeo('orna_front', () => new THREE.BoxGeometry(0.11, 0.44, 0.032)),
      accentMat
    );
    ornaFront.position.set(-0.11, 0.35, -0.12);
    ornaFront.rotation.z = -0.22;
    const ornaLoop = new THREE.Mesh(
      cachedHumanGeo('orna_loop', () => {
        const g = new THREE.TorusGeometry(0.145, 0.032, 6, 12, Math.PI * 1.35);
        g.rotateX(Math.PI * 0.5);
        g.rotateZ(-Math.PI * 0.18);
        return g;
      }),
      accentMat
    );
    ornaLoop.position.set(0, 0.57, 0.005);
    upperBody.add(ornaFront, ornaLoop);
  }

  if (opts.hasSlingBag) {
    const strap = new THREE.Mesh(
      cachedHumanGeo('sling_strap', () => new THREE.BoxGeometry(0.04, 0.54, 0.28)),
      darkMat
    );
    strap.position.set(0.01, 0.33, 0);
    strap.rotation.z = 0.48;
    const pouch = new THREE.Mesh(
      cachedHumanGeo('sling_pouch', () => new THREE.BoxGeometry(0.09, 0.21, 0.22)),
      accentMat
    );
    pouch.position.set(-0.22, 0.06, 0.02);
    upperBody.add(strap, pouch);
  }

  // Draped Bangladeshi checkered Gamcha (for player avatar or street workers/lungi commuters)
  if (opts.isPlayer || opts.hasGamcha) {
    const gamchaRed = new THREE.MeshLambertMaterial({ color: opts.isPlayer ? 0xdc2626 : accentCol });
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
    gamchaDrape.position.set(0.01, 0.585, 0.01);

    const gamchaFront = new THREE.Mesh(
      cachedHumanGeo('gamcha_tail', () => new THREE.BoxGeometry(0.088, 0.34, 0.034)),
      gamchaRed
    );
    gamchaFront.position.set(-0.11, 0.41, -0.122);
    gamchaFront.rotation.z = 0.08;
    gamchaFront.rotation.x = -0.06;

    const gamchaStripeF = new THREE.Mesh(
      cachedHumanGeo('gamcha_stripe', () => new THREE.BoxGeometry(0.092, 0.045, 0.038)),
      gamchaCream
    );
    gamchaStripeF.position.set(-0.12, 0.29, -0.118);
    gamchaStripeF.rotation.z = 0.08;

    const gamchaBack = new THREE.Mesh(
      cachedHumanGeo('gamcha_back', () => new THREE.BoxGeometry(0.11, 0.28, 0.034)),
      gamchaRed
    );
    gamchaBack.position.set(0.08, 0.44, 0.128);
    gamchaBack.rotation.z = -0.08;

    const gamchaStripeB = new THREE.Mesh(
      cachedHumanGeo('gamcha_stripe_b', () => new THREE.BoxGeometry(0.114, 0.045, 0.038)),
      gamchaCream
    );
    gamchaStripeB.position.set(0.09, 0.35, 0.126);
    gamchaStripeB.rotation.z = -0.08;

    upperBody.add(gamchaDrape, gamchaFront, gamchaStripeF, gamchaBack, gamchaStripeB);
  }

  // Head pivot at base of neck (y = 1.48 - 0.86 = 0.62 inside upperBody)
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.62, 0);
  upperBody.add(headPivot);

  const neck = new THREE.Mesh(
    cachedHumanGeo('neck', () => new THREE.CylinderGeometry(0.058, 0.068, 0.12, 8)),
    skinMat
  );
  neck.position.set(0, -0.01, 0);

  const head = new THREE.Mesh(
    cachedHumanGeo('head', () => {
      const g = new THREE.SphereGeometry(0.148, 12, 10);
      g.scale(0.92, 1.08, 0.98);
      return g;
    }),
    skinMat
  );
  head.position.set(0, 0.155, -0.005);

  const earGeo = cachedHumanGeo('ear', () => {
    const g = new THREE.SphereGeometry(0.034, 7, 6);
    g.scale(0.55, 1.05, 0.78);
    return g;
  });
  const earL = new THREE.Mesh(earGeo, skinMat);
  earL.position.set(-0.138, 0.15, 0.005);
  const earR = new THREE.Mesh(earGeo, skinMat);
  earR.position.set(0.138, 0.15, 0.005);

  const nose = new THREE.Mesh(
    cachedHumanGeo('nose', () => new THREE.BoxGeometry(0.028, 0.046, 0.038)),
    skinMat
  );
  nose.position.set(0, 0.142, -0.148);
  nose.rotation.x = 0.14;

  const eyeGeo = cachedHumanGeo('eye', () => new THREE.SphereGeometry(0.017, 6, 5));
  const pupilGeo = cachedHumanGeo('pupil', () => new THREE.SphereGeometry(0.010, 6, 5));
  const browGeo = cachedHumanGeo('brow', () => new THREE.BoxGeometry(0.04, 0.011, 0.016));
  [-0.048, 0.048].forEach((ex) => {
    const eye = new THREE.Mesh(eyeGeo, eyeWhiteMat);
    eye.position.set(ex, 0.172, -0.132);
    const pupil = new THREE.Mesh(pupilGeo, darkMat);
    pupil.position.set(ex, 0.172, -0.144);
    const brow = new THREE.Mesh(browGeo, hairMat);
    brow.position.set(ex, 0.198, -0.136);
    headPivot.add(eye, pupil, brow);
  });

  // Layered hair crown + back nape + headwear variations
  const variant = opts.hairVariant ?? 0;
  const hairTop = new THREE.Mesh(
    cachedHumanGeo('hair_top', () => {
      const g = new THREE.SphereGeometry(0.156, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.56);
      g.scale(0.94, 1.08, 1.0);
      return g;
    }),
    hairMat
  );
  hairTop.position.set(0, 0.172, 0.004);
  hairTop.rotation.x = 0.12;

  const hairBack = new THREE.Mesh(
    cachedHumanGeo('hair_back', () => {
      const g = new THREE.CylinderGeometry(0.132, 0.114, 0.12, 10, 1, false, -Math.PI * 0.42, Math.PI * 0.84);
      g.rotateY(Math.PI);
      return g;
    }),
    hairMat
  );
  hairBack.position.set(0, 0.115, 0.012);

  headPivot.add(neck, head, earL, earR, nose, hairTop, hairBack);

  if (opts.hasBeard && !opts.isPlayer && outfit !== 'salwar_kameez') {
    const beard = new THREE.Mesh(
      cachedHumanGeo('beard', () => {
        const g = new THREE.SphereGeometry(0.136, 10, 8, 0, Math.PI * 2, Math.PI * 0.52, Math.PI * 0.48);
        g.scale(0.92, 0.98, 1.0);
        return g;
      }),
      hairMat
    );
    beard.position.set(0, 0.132, -0.014);
    headPivot.add(beard);
  }

  if (opts.hasSunglasses || opts.hasGlasses) {
    const frameMat = opts.hasSunglasses
      ? darkMat
      : new THREE.MeshLambertMaterial({ color: 0x334155 });
    const lensMat = opts.hasSunglasses
      ? new THREE.MeshLambertMaterial({ color: 0x020617 })
      : new THREE.MeshBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.42 });
    const bridge = new THREE.Mesh(
      cachedHumanGeo('glass_bridge', () => new THREE.BoxGeometry(0.032, 0.012, 0.012)),
      frameMat
    );
    bridge.position.set(0, 0.174, -0.151);
    headPivot.add(bridge);
    [-0.048, 0.048].forEach((gx) => {
      const lens = new THREE.Mesh(
        cachedHumanGeo('glass_lens', () => new THREE.BoxGeometry(0.048, 0.028, 0.014)),
        lensMat
      );
      lens.position.set(gx, 0.172, -0.150);
      headPivot.add(lens);
    });
  }

  if (variant === 1 && !opts.isPlayer) {
    // Cap / visor cap (varied accent colors)
    const capCol = opts.accentColor ?? 0x1e3a8a;
    const capDome = new THREE.Mesh(
      cachedHumanGeo('cap_dome', () => {
        const g = new THREE.SphereGeometry(0.16, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.52);
        g.scale(0.96, 0.98, 1.03);
        return g;
      }),
      new THREE.MeshLambertMaterial({ color: capCol })
    );
    capDome.position.set(0, 0.182, 0);
    const capBrim = new THREE.Mesh(
      cachedHumanGeo('cap_brim', () => {
        const g = new THREE.CylinderGeometry(0.15, 0.16, 0.02, 10, 1, false, -Math.PI * 0.35, Math.PI * 0.7);
        g.rotateY(Math.PI);
        return g;
      }),
      darkMat
    );
    capBrim.position.set(0, 0.205, -0.095);
    capBrim.rotation.x = 0.14;
    headPivot.add(capDome, capBrim);
  } else if (variant === 2 && !opts.isPlayer) {
    // Traditional white Tupi
    const tupi = new THREE.Mesh(
      cachedHumanGeo('tupi', () => new THREE.CylinderGeometry(0.132, 0.148, 0.095, 12)),
      new THREE.MeshLambertMaterial({ color: 0xf8fafc })
    );
    tupi.position.set(0, 0.26, 0.005);
    headPivot.add(tupi);
  } else if (variant === 5 && !opts.isPlayer) {
    // Modest hijab / headscarf wrap
    const hijabWrap = new THREE.Mesh(
      cachedHumanGeo('hijab_wrap', () => {
        const g = new THREE.SphereGeometry(0.164, 12, 9);
        g.scale(0.98, 1.1, 1.04);
        return g;
      }),
      accentMat
    );
    hijabWrap.position.set(0, 0.162, 0.015);
    const hijabDrape = new THREE.Mesh(
      cachedHumanGeo('hijab_drape', () => new THREE.CylinderGeometry(0.135, 0.175, 0.19, 10)),
      accentMat
    );
    hijabDrape.position.set(0, 0.03, 0.01);
    headPivot.add(hijabWrap, hijabDrape);
  } else if (variant === 6 && !opts.isPlayer) {
    // Tied hair bun / ponytail
    const hairBun = new THREE.Mesh(
      cachedHumanGeo('hair_bun', () => new THREE.SphereGeometry(0.072, 8, 7)),
      hairMat
    );
    hairBun.position.set(0, 0.155, 0.165);
    const hairTail = new THREE.Mesh(
      cachedHumanGeo('hair_tail', () => new THREE.ConeGeometry(0.055, 0.22, 8)),
      hairMat
    );
    hairTail.position.set(0, 0.06, 0.185);
    hairTail.rotation.x = Math.PI + 0.16;
    headPivot.add(hairBun, hairTail);
  }

  // Shoulder-pivoted articulated arms with Elbow joints (pivot at y = 1.38 - 0.86 = 0.52)
  const shoulderGeo = cachedHumanGeo('shoulder', () => new THREE.SphereGeometry(0.068, 8, 8));
  const upperArmGeo = cachedHumanGeo('upper_arm', () => new THREE.CylinderGeometry(0.060, 0.052, 0.22, 8));
  const elbowCapGeo = cachedHumanGeo('elbow_cap', () => new THREE.SphereGeometry(0.050, 7, 6));
  const forearmGeo = cachedHumanGeo('forearm_seg', () => new THREE.CylinderGeometry(0.048, 0.038, 0.24, 8));
  const handGeo = cachedHumanGeo('hand', () => {
    const g = new THREE.SphereGeometry(0.041, 7, 6);
    g.scale(0.82, 1.15, 0.92);
    return g;
  });

  const isLongSleeve = outfit === 'panjabi' || outfit === 'salwar_kameez';
  const buildArm = (side: -1 | 1): { armPivot: THREE.Group; elbowPivot: THREE.Group } => {
    const armPivot = new THREE.Group();
    armPivot.position.set(side * (0.245 * bulk), 0.52, 0);

    const shoulder = new THREE.Mesh(shoulderGeo, shirtMat);
    const upperArm = new THREE.Mesh(upperArmGeo, shirtMat);
    upperArm.position.set(side * 0.008, -0.105, 0);
    upperArm.rotation.z = side * -0.05;

    const elbowPivot = new THREE.Group();
    elbowPivot.position.set(side * 0.012, -0.22, 0);

    const elbowCap = new THREE.Mesh(elbowCapGeo, isLongSleeve ? shirtMat : skinMat);
    const forearm = new THREE.Mesh(forearmGeo, isLongSleeve ? shirtMat : skinMat);
    forearm.position.set(0, -0.12, 0);

    const hand = new THREE.Mesh(handGeo, skinMat);
    hand.position.set(0, -0.255, -0.008);

    if (side === -1 && opts.hasWatch) {
      const watch = new THREE.Mesh(
        cachedHumanGeo('watch', () => new THREE.CylinderGeometry(0.043, 0.043, 0.025, 8)),
        buckleMat
      );
      watch.position.set(0, -0.215, 0);
      elbowPivot.add(watch);
    }

    elbowPivot.add(elbowCap, forearm, hand);
    armPivot.add(shoulder, upperArm, elbowPivot);
    return { armPivot, elbowPivot };
  };

  const { armPivot: leftArm, elbowPivot: leftElbow } = buildArm(-1);
  const { armPivot: rightArm, elbowPivot: rightElbow } = buildArm(1);
  upperBody.add(leftArm, rightArm);

  // Hip-pivoted articulated legs with Knee & Ankle joints (hip at y = 0.78, knee at -0.37, ankle at -0.34, ground = 0)
  const hipCapGeo = cachedHumanGeo('hip_cap', () => new THREE.SphereGeometry(0.080, 8, 7));
  const thighGeo = cachedHumanGeo('thigh', () => new THREE.CylinderGeometry(0.082, 0.068, 0.37, 8));
  const kneeCapGeo = cachedHumanGeo('knee_cap', () => new THREE.SphereGeometry(0.066, 8, 6));
  const shinGeo = cachedHumanGeo('shin_seg', () => new THREE.CylinderGeometry(0.065, 0.050, 0.34, 8));
  const shoeGeo = cachedHumanGeo('shoe', () => new THREE.BoxGeometry(0.098, 0.064, 0.195));
  const soleGeo = cachedHumanGeo('sole', () => new THREE.BoxGeometry(0.102, 0.020, 0.20));

  const buildLeg = (side: -1 | 1): { legPivot: THREE.Group; kneePivot: THREE.Group; anklePivot: THREE.Group } => {
    const legPivot = new THREE.Group();
    legPivot.position.set(side * 0.105, 0.78, 0);

    const hipCap = new THREE.Mesh(hipCapGeo, pantMat);
    const thigh = new THREE.Mesh(thighGeo, pantMat);
    thigh.position.y = -0.185;
    if (isLungi) thigh.scale.set(1.12, 1, 1.12);

    const kneePivot = new THREE.Group();
    kneePivot.position.set(0, -0.37, 0);

    const kneeCap = new THREE.Mesh(kneeCapGeo, isLungi ? skinMat : pantMat);
    const shin = new THREE.Mesh(shinGeo, isLungi ? skinMat : pantMat);
    shin.position.y = -0.17;

    const anklePivot = new THREE.Group();
    anklePivot.position.set(0, -0.34, 0);

    const shoe = new THREE.Mesh(shoeGeo, shoeMat);
    shoe.position.set(0, -0.028, -0.038);

    const sole = new THREE.Mesh(soleGeo, isLungi ? beltMat : soleMat);
    sole.position.set(0, -0.060, -0.038);

    anklePivot.add(shoe, sole);
    kneePivot.add(kneeCap, shin, anklePivot);
    legPivot.add(hipCap, thigh, kneePivot);
    return { legPivot, kneePivot, anklePivot };
  };

  const { legPivot: leftLeg, kneePivot: leftKnee, anklePivot: leftAnkle } = buildLeg(-1);
  const { legPivot: rightLeg, kneePivot: rightKnee, anklePivot: rightAnkle } = buildLeg(1);

  grp.add(leftLeg, rightLeg);

  if (opts.isJustStudent) {
    const packCols = [0x0f172a, 0x1e3a8a, 0x7f1d1d, 0x14532d];
    const packCol = packCols[opts.shirtColor % packCols.length];
    const packMat = new THREE.MeshLambertMaterial({ color: packCol });
    const backpack = new THREE.Mesh(
      cachedHumanGeo('backpack', () => new THREE.BoxGeometry(0.32, 0.42, 0.15)),
      packMat
    );
    backpack.position.set(0, 0.31, 0.19);
    const packTop = new THREE.Mesh(
      cachedHumanGeo('backpack_top', () => {
        const g = new THREE.CylinderGeometry(0.14, 0.15, 0.32, 8);
        g.rotateZ(Math.PI / 2);
        g.scale(1, 0.65, 0.5);
        return g;
      }),
      packMat
    );
    packTop.position.set(0, 0.52, 0.185);
    const idStrap = new THREE.Mesh(
      cachedHumanGeo('id_strap', () => new THREE.BoxGeometry(0.045, 0.22, 0.02)),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    );
    idStrap.position.set(0, 0.39, -0.135);
    const idCard = new THREE.Mesh(
      cachedHumanGeo('id_card', () => new THREE.BoxGeometry(0.075, 0.105, 0.02)),
      new THREE.MeshBasicMaterial({ color: 0xf8fafc })
    );
    idCard.position.set(0, 0.26, -0.138);
    upperBody.add(backpack, packTop, idStrap, idCard);
  }

  if (opts.hasHandBag && !opts.isPlayer) {
    const bagMesh = new THREE.Mesh(
      cachedHumanGeo('hand_bag', () => new THREE.BoxGeometry(0.11, 0.26, 0.22)),
      accentMat
    );
    bagMesh.position.set(-0.02, -0.38, -0.01);
    leftElbow.add(bagMesh);
  }

  if (opts.hasStick) {
    const stick = new THREE.Mesh(
      cachedHumanGeo('stick', () => new THREE.CylinderGeometry(0.022, 0.024, 0.96, 6)),
      new THREE.MeshLambertMaterial({ color: 0x78350f })
    );
    stick.position.set(0.01, -0.25, -0.24);
    stick.rotation.x = Math.PI * 0.44;
    rightElbow.add(stick);
  }

  if (opts.scale && opts.scale !== 1) {
    grp.scale.setScalar(opts.scale);
  }

  const limbs: AvatarLimbs = {
    upperBody,
    head: headPivot,
    leftArm,
    rightArm,
    leftElbow,
    rightElbow,
    leftLeg,
    rightLeg,
    leftKnee,
    rightKnee,
    leftAnkle,
    rightAnkle,
  };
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
    hasWatch: true,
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
  driverRig.limbs.upperBody.rotation.x = -0.12;
  driverRig.limbs.head.rotation.x = 0.10;
  driverRig.limbs.leftArm.rotation.x = 0.56;
  driverRig.limbs.rightArm.rotation.x = 0.56;
  driverRig.limbs.leftElbow.rotation.x = 0.55;
  driverRig.limbs.rightElbow.rotation.x = 0.55;
  driverRig.limbs.leftLeg.rotation.x = 1.12;
  driverRig.limbs.rightLeg.rotation.x = 1.12;
  driverRig.limbs.leftKnee.rotation.x = -1.12;
  driverRig.limbs.rightKnee.rotation.x = -1.12;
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
    new THREE.CylinderGeometry(0.10, 0.92, 3.1, 14, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xfff4c2,
      map: createHeadlightConeTexture(),
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      side: THREE.FrontSide,
      depthWrite: false,
    })
  );
  headlightBeam.rotation.x = Math.PI / 2 - 0.34;
  headlightBeam.position.set(0, 0.56, -2.70);
  headlightBeam.visible = false;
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
  isJustStudent = false,
  variantSeed?: number
): THREE.Group {
  const skinTones = [0x8d5524, 0x9c6230, 0x7c4a21, 0xa86e3b, 0xb57b47, 0x70411c];
  const pantTones = [0x1e293b, 0x0f172a, 0x334155, 0x292524, 0x1e3a8a, 0x3f3f46];
  const lungiTones = [0x1e3a8a, 0x7f1d1d, 0x065f46, 0x4c1d95, 0x9a3412];
  const accentTones = [0xdc2626, 0xeab308, 0x0ea5e9, 0x10b981, 0xf97316, 0xdb2777];
  const panjabiTones = [0xf8fafc, 0xfef3c7, 0xdbeafe, 0xdcfce7, 0x334155, 0x7c2d12];
  const kameeztTones = [0xdb2777, 0x7c3aed, 0x0d9488, 0xe11d48, 0x2563eb, 0xd97706];

  const baseSeed = Math.abs((variantSeed ?? shirtColor) | 0);
  // Mix bits cleanly so consecutive indices yield richly diverse pedestrians
  const h = (((baseSeed ^ (shirtColor >>> 0)) * 2654435761) >>> 0);

  let outfitStyle: HumanOutfitStyle = 'casual';
  if (isJustStudent) {
    outfitStyle = h % 6 === 0 ? 'salwar_kameez' : 'student';
  } else {
    const roll = h % 12;
    if (roll < 2) outfitStyle = 'panjabi';
    else if (roll < 4) outfitStyle = 'lungi';
    else if (roll < 6) outfitStyle = 'salwar_kameez';
    else if (roll === 6) outfitStyle = 'worker';
    else if (roll === 7) outfitStyle = 'student';
    else outfitStyle = 'casual';
  }

  let chosenShirt = shirtColor;
  let chosenPant = pantTones[h % pantTones.length];
  let hairVariant = (h >> 4) % 5; // 0: normal hair, 1: cap, 2: tupi, 3/4: normal hair

  if (outfitStyle === 'panjabi') {
    chosenShirt = panjabiTones[(h >> 3) % panjabiTones.length];
    chosenPant = chosenShirt === 0x334155 ? 0xf8fafc : 0xe2e8f0;
    hairVariant = (h >> 6) % 3 === 0 ? 2 : 0;
  } else if (outfitStyle === 'lungi') {
    chosenPant = lungiTones[(h >> 3) % lungiTones.length];
    hairVariant = (h >> 5) % 4 === 1 ? 2 : 0;
  } else if (outfitStyle === 'salwar_kameez') {
    chosenShirt = kameeztTones[(h >> 3) % kameeztTones.length];
    chosenPant = (h >> 5) % 2 === 0 ? 0xf8fafc : 0x1e293b;
    hairVariant = (h >> 6) % 2 === 0 ? 5 : 6; // Hijab or tied hair bun/ponytail
  } else if (outfitStyle === 'worker') {
    hairVariant = (h >> 5) % 2 === 0 ? 1 : 0;
  }

  const isFemale = outfitStyle === 'salwar_kameez';
  const showBackpack = isJustStudent || outfitStyle === 'student';

  const { group } = buildHumanFigure({
    shirtColor: chosenShirt,
    pantColor: chosenPant,
    skinColor: skinTones[(h >> 2) % skinTones.length],
    hairColor: (h >> 8) % 9 === 0 ? 0x475569 : 0x111827, // occasional grey hair elder
    shoeColor: outfitStyle === 'lungi' ? 0x451a03 : h % 3 === 0 ? 0x451a03 : 0x0f172a,
    isPlayer: false,
    isJustStudent: showBackpack,
    hasStick,
    hairVariant,
    outfitStyle,
    accentColor: accentTones[(h >> 7) % accentTones.length],
    hasGlasses: (h >> 9) % 5 === 0,
    hasSunglasses: !isFemale && (h >> 10) % 6 === 0,
    hasBeard: !isFemale && ((h >> 11) % 4 === 0 || hairVariant === 2),
    hasSlingBag: !showBackpack && (outfitStyle === 'casual' || outfitStyle === 'salwar_kameez') && (h >> 12) % 3 === 0,
    hasHandBag: !hasStick && (outfitStyle === 'worker' || outfitStyle === 'casual') && (h >> 13) % 4 === 0,
    hasGamcha: outfitStyle === 'lungi' || (outfitStyle === 'worker' && (h >> 14) % 2 === 0),
    hasWatch: (h >> 15) % 3 === 0,
    torsoBulk: isFemale ? 0.92 : 0.96 + ((h >> 16) % 3) * 0.06,
    scale: (isFemale ? 0.92 : 0.95) + ((h >> 18) % 5) * 0.025,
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
    const rGrp = buildPedestrianMesh(cols[i], true, false, 700 + i * 53);
    rGrp.visible = false;
    scene.add(rGrp);
    runners.push(rGrp);
  }
  return runners;
}

