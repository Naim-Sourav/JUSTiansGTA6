import * as THREE from 'three';

/**
 * Detailed JUST campus buildings.
 *
 * Identification notes (checked 2026-12-22 against OpenStreetMap footprints,
 * satellite imagery, published place coordinates and campus photos):
 * - Confident: Administrative Building (relation/8223331, place pin inside
 *   the courtyard block), Taposi Rabeya Hall (relation/8223332, pin inside),
 *   Shaheed Moshiur Rahman Hall (way/581587764, pin in its courtyard),
 *   Bir Sreshtho Hamidur Rahman Gymnasium (way/955985767, blue-roof hall,
 *   photo GPS inside), Sir Jagadish Chandra Bose Academic Building
 *   (way/955985785 + way/955985786, place pin between the two wings).
 * - Probable: Kazi Nazrul Islam Academic Building (way/581587750, the long
 *   academic block beside the gymnasium — the gymnasium is documented as
 *   adjacent to it), Michael Madhusudan Dutta Central Library
 *   (way/955985794, curved block south of the administration building),
 *   Central Mosque (way/581587752, west side; plus-code pin at its west
 *   edge), teachers'/officers' housing in the south-east corner
 *   (way/955985793 + way/581587751).
 * - Everything else keeps a generic campus label rather than a guessed name.
 *   In particular the newer Munshi Meherullah / Bir Protik Taramon Bibi /
 *   Captain Sitara Begum halls and the TSC could not be matched to a single
 *   OSM footprint with confidence, so they are not mislabelled here.
 */

export type CampusBuildingKind =
  | 'academic'
  | 'library'
  | 'admin'
  | 'hall'
  | 'mosque'
  | 'gymnasium'
  | 'residential'
  | 'monument'
  | 'generic';

export interface CampusBuildingInfo {
  nameBn: string;
  nameEn: string;
  kind: CampusBuildingKind;
  floors: number;
  /** Metres. Roughly floors * 3.2 plus parapet. */
  height: number;
  /** Which side the main entrance / signboard faces. */
  front: 'north' | 'south' | 'west' | 'east';
  /** Show a name signboard + entrance portico. */
  landmark: boolean;
  solarRoof?: boolean;
}

export const CAMPUS_BUILDINGS: Record<string, CampusBuildingInfo> = {
  // Long academic block east of the gymnasium, solar panels on the roof.
  'way/581587750': {
    nameBn: 'জাতীয় কবি কাজী নজরুল ইসলাম একাডেমিক ভবন',
    nameEn: 'Kazi Nazrul Islam Academic Building',
    kind: 'academic',
    floors: 8,
    height: 26.5,
    front: 'south',
    landmark: true,
    solarRoof: true,
  },
  // Blue-roof sports hall between the main playground and the academic block.
  'way/955985767': {
    nameBn: 'বীর শ্রেষ্ঠ হামিদুর রহমান জিমনেসিয়াম',
    nameEn: 'Bir Sreshtho Hamidur Rahman Gymnasium',
    kind: 'gymnasium',
    floors: 3,
    height: 12,
    front: 'south',
    landmark: true,
  },
  // Two wings of the engineering academic building; entrance between them.
  'way/955985785': {
    nameBn: 'স্যার জগদীশ চন্দ্র বসু একাডেমিক ভবন',
    nameEn: 'Sir Jagadish Chandra Bose Academic Building',
    kind: 'academic',
    floors: 10,
    height: 32.5,
    front: 'west',
    landmark: true,
  },
  'way/955985786': {
    nameBn: 'স্যার জগদীশ চন্দ্র বসু একাডেমিক ভবন',
    nameEn: 'Sir Jagadish Chandra Bose Academic Building',
    kind: 'academic',
    floors: 10,
    height: 32.5,
    front: 'west',
    landmark: false,
  },
  // Diamond courtyard block; Adamya 71 stands in front of it.
  'relation/8223331': {
    nameBn: 'প্রশাসনিক ভবন',
    nameEn: 'Administrative Building',
    kind: 'admin',
    floors: 5,
    height: 17,
    front: 'north',
    landmark: true,
  },
  // Curved block south of the administration building.
  'way/955985794': {
    nameBn: 'মাইকেল মধুসূদন দত্ত কেন্দ্রীয় গ্রন্থাগার',
    nameEn: 'Michael Madhusudan Dutta Central Library',
    kind: 'library',
    floors: 6,
    height: 20,
    front: 'north',
    landmark: true,
  },
  // Triangular courtyard hall on the south-west side.
  'relation/8223332': {
    nameBn: 'তাপসী রাবেয়া হল',
    nameEn: 'Taposi Rabeya Hall',
    kind: 'hall',
    floors: 5,
    height: 16.5,
    front: 'east',
    landmark: true,
  },
  // Rectangular courtyard hall west of the main gate.
  'way/581587764': {
    nameBn: 'শহীদ মশিয়ুর রহমান হল',
    nameEn: 'Shaheed Moshiur Rahman Hall',
    kind: 'hall',
    floors: 5,
    height: 16.5,
    front: 'east',
    landmark: true,
  },
  // Low red-brick mosque on the west side of campus (no dome/minaret in
  // photos — pointed arches and a white Bengali sign instead).
  'way/581587752': {
    nameBn: 'কেন্দ্রীয় মসজিদ',
    nameEn: 'Central Mosque',
    kind: 'mosque',
    floors: 2,
    height: 7.5,
    front: 'west',
    landmark: true,
  },
  // Circular monument just inside the main gate.
  'way/581587760': {
    nameBn: 'শহীদ মিনার',
    nameEn: 'Shaheed Minar',
    kind: 'monument',
    floors: 1,
    height: 6,
    front: 'north',
    landmark: true,
  },
  // South-eastern teachers'/officers' housing (dormitory + Madhumati tower).
  'way/955985793': {
    nameBn: 'মধুমতি টাওয়ার (শিক্ষক-কর্মকর্তা আবাসন)',
    nameEn: 'Madhumati Tower',
    kind: 'residential',
    floors: 10,
    height: 31,
    front: 'north',
    landmark: true,
  },
  'way/581587751': {
    nameBn: 'শিক্ষক-কর্মকর্তা ডরমেটরি',
    nameEn: "Teachers' Dormitory",
    kind: 'residential',
    floors: 5,
    height: 16,
    front: 'north',
    landmark: false,
  },
};

/** Overlapping duplicate outline of Shaheed Moshiur Rahman Hall in OSM. */
export const DUPLICATE_FOOTPRINT_IDS = new Set(['way/955985799']);

interface Palette {
  wall: string;
  wallAlt: string;
  accent: string;
  slab: string;
  glass: string;
  roof: number;
}

const PALETTES: Record<CampusBuildingKind, Palette> = {
  academic: { wall: '#f0e6d4', wallAlt: '#e3d3b8', accent: '#b85c33', slab: '#cbb691', glass: '#2e4356', roof: 0x8a5a44 },
  library: { wall: '#efe3cf', wallAlt: '#dfcdb0', accent: '#a34d2c', slab: '#c9b18c', glass: '#274b5e', roof: 0x7d5340 },
  admin: { wall: '#f2ead8', wallAlt: '#e6d8bd', accent: '#b85c33', slab: '#cdb691', glass: '#31485c', roof: 0x9c6a4a },
  hall: { wall: '#eef0ea', wallAlt: '#dde2d8', accent: '#c06a3a', slab: '#c4c9bd', glass: '#2c3e4e', roof: 0x8d9291 },
  mosque: { wall: '#a8442f', wallAlt: '#973c29', accent: '#f3e9d2', slab: '#7e3122', glass: '#1f2d38', roof: 0x6e2f22 },
  gymnasium: { wall: '#f0e9da', wallAlt: '#e2d7bf', accent: '#c47a3d', slab: '#cbb691', glass: '#33566b', roof: 0x2f6f9f },
  residential: { wall: '#f2ede2', wallAlt: '#e4dccb', accent: '#c06a3a', slab: '#c9bfa8', glass: '#2c4256', roof: 0x8d9291 },
  monument: { wall: '#f4f4f0', wallAlt: '#e8e8e2', accent: '#b85c33', slab: '#d8d8d0', glass: '#2c3e4e', roof: 0xd8d8d0 },
  generic: { wall: '#eee4d0', wallAlt: '#e0d0b2', accent: '#b85c33', slab: '#c9b18c', glass: '#2e4356', roof: 0x8a6a52 },
};
export function campusRoofColor(kind: CampusBuildingKind): number {
  return PALETTES[kind].roof;
}

const facadeCache = new Map<string, THREE.CanvasTexture>();

/**
 * One structural bay (3.6 m wide) with every floor drawn, so the texture
 * tiles horizontally along a facade and fits the building height exactly
 * when side-wall UVs use v = depth / height.
 */
export function createCampusFacadeTexture(
  kind: CampusBuildingKind,
  floors: number
): THREE.CanvasTexture {
  const key = `${kind}_${floors}`;
  const cached = facadeCache.get(key);
  if (cached) return cached;

  const pal = PALETTES[kind];
  const W = 256;
  const floorH = 128;
  const H = Math.max(1, floors) * floorH;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = pal.wall;
  ctx.fillRect(0, 0, W, H);

  // Subtle brick/plaster grain.
  for (let i = 0; i < W * floors * 2; i++) {
    const x = (i * 73) % W;
    const y = (i * 137) % H;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(90,60,30,0.05)' : 'rgba(255,255,255,0.06)';
    ctx.fillRect(x, y, 4, 2);
  }

  // Vertical terracotta fins at the bay edges (very visible in JUST photos).
  ctx.fillStyle = pal.accent;
  ctx.fillRect(0, 0, 26, H);
  ctx.fillRect(W - 26, 0, 26, H);
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.fillRect(26, 0, 4, H);
  ctx.fillRect(W - 30, 0, 4, H);
  // Brick courses on the fins.
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  for (let y = 10; y < H; y += 14) {
    ctx.fillRect(0, y, 26, 2);
    ctx.fillRect(W - 26, y, 26, 2);
  }

  for (let f = 0; f < floors; f++) {
    // Canvas y grows downward; floor 0 is the ground floor at the bottom.
    const top = H - (f + 1) * floorH;
    // Floor slab band.
    ctx.fillStyle = pal.slab;
    ctx.fillRect(0, top, W, 10);
    ctx.fillStyle = pal.wallAlt;
    ctx.fillRect(30, top + 10, W - 60, 6);

    const winX = 58;
    const winW = W - winX * 2;
    const winY = top + 26;
    const winH = kind === 'gymnasium' ? 82 : kind === 'library' ? 76 : 68;

    if (kind === 'mosque') {
      // Pointed-arch opening with cream trim, as in the real mosque photo.
      ctx.fillStyle = pal.accent;
      ctx.beginPath();
      ctx.moveTo(winX - 8, top + floorH - 8);
      ctx.lineTo(winX - 8, winY + 34);
      ctx.quadraticCurveTo(winX + winW / 2, winY - 26, winX + winW + 8, winY + 34);
      ctx.lineTo(winX + winW + 8, top + floorH - 8);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = pal.glass;
      ctx.beginPath();
      ctx.moveTo(winX, top + floorH - 8);
      ctx.lineTo(winX, winY + 36);
      ctx.quadraticCurveTo(winX + winW / 2, winY - 14, winX + winW, winY + 36);
      ctx.lineTo(winX + winW, top + floorH - 8);
      ctx.closePath();
      ctx.fill();
      continue;
    }

    // Recessed window with frame, mullions and a hint of sky reflection.
    ctx.fillStyle = '#f7f2e6';
    ctx.fillRect(winX - 5, winY - 5, winW + 10, winH + 10);
    const grad = ctx.createLinearGradient(winX, winY, winX + winW, winY + winH);
    grad.addColorStop(0, pal.glass);
    grad.addColorStop(0.45, '#5b7d94');
    grad.addColorStop(0.55, pal.glass);
    grad.addColorStop(1, '#1d2c3a');
    ctx.fillStyle = grad;
    ctx.fillRect(winX, winY, winW, winH);
    ctx.strokeStyle = 'rgba(240,240,235,0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(winX + winW / 2, winY);
    ctx.lineTo(winX + winW / 2, winY + winH);
    ctx.moveTo(winX, winY + winH / 2);
    ctx.lineTo(winX + winW, winY + winH / 2);
    ctx.stroke();
    // Sill shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(winX - 5, winY + winH + 5, winW + 10, 5);

    if (kind === 'hall' || kind === 'residential') {
      // Balcony slab + railing in front of the window.
      const balY = winY + winH - 16;
      ctx.fillStyle = 'rgba(245,242,235,0.95)';
      ctx.fillRect(winX - 14, balY + 22, winW + 28, 7);
      ctx.strokeStyle = 'rgba(70,80,90,0.9)';
      ctx.lineWidth = 2;
      for (let x = winX - 10; x <= winX + winW + 10; x += 14) {
        ctx.beginPath();
        ctx.moveTo(x, balY);
        ctx.lineTo(x, balY + 22);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(winX - 14, balY);
      ctx.lineTo(winX + winW + 14, balY);
      ctx.stroke();
    }

    // A few deterministic AC outdoor units.
    if ((f * 7 + floors) % 3 === 0 && kind !== 'gymnasium') {
      ctx.fillStyle = '#d9dde0';
      ctx.fillRect(W - 52, winY + winH - 24, 30, 22);
      ctx.strokeStyle = '#8b949c';
      ctx.lineWidth = 2;
      ctx.strokeRect(W - 52, winY + winH - 24, 30, 22);
      ctx.beginPath();
      ctx.arc(W - 37, winY + winH - 13, 7, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // Ground-floor plinth.
  ctx.fillStyle = 'rgba(80,55,35,0.35)';
  ctx.fillRect(0, H - 14, W, 14);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = 8;
  facadeCache.set(key, tex);
  return tex;
}

export function createBuildingSignTexture(nameBn: string, nameEn: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 144;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#f6efdd';
  ctx.fillRect(0, 0, 1024, 144);
  ctx.strokeStyle = '#a34d2c';
  ctx.lineWidth = 8;
  ctx.strokeRect(6, 6, 1012, 132);
  ctx.fillStyle = '#7e3122';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  let size = 58;
  ctx.font = `bold ${size}px "Hind Siliguri", "Noto Sans Bengali", sans-serif`;
  while (ctx.measureText(nameBn).width > 960 && size > 30) {
    size -= 4;
    ctx.font = `bold ${size}px "Hind Siliguri", "Noto Sans Bengali", sans-serif`;
  }
  ctx.fillText(nameBn, 512, 52);
  ctx.fillStyle = '#5b4a38';
  ctx.font = '600 30px sans-serif';
  ctx.fillText(nameEn, 512, 108);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export interface DetailDisposables {
  geos: THREE.BufferGeometry[];
  mats: THREE.Material[];
  texs: THREE.Texture[];
}

function centroidOf(ring: Array<[number, number]>): [number, number] {
  const pts =
    ring.length > 1 &&
    Math.hypot(ring[0][0] - ring[ring.length - 1][0], ring[0][1] - ring[ring.length - 1][1]) < 0.01
      ? ring.slice(0, -1)
      : ring;
  let sx = 0;
  let sz = 0;
  for (const [x, z] of pts) {
    sx += x;
    sz += z;
  }
  return [sx / Math.max(1, pts.length), sz / Math.max(1, pts.length)];
}

const FRONT_VECTORS: Record<CampusBuildingInfo['front'], [number, number]> = {
  north: [0, -1],
  south: [0, 1],
  west: [-1, 0],
  east: [1, 0],
};

/**
 * Roof cap, rooftop core/tank, entrance portico and name signboard for one
 * extruded campus building. `ring` is the world-space footprint.
 */
export function addCampusBuildingDetails(
  parent: THREE.Group,
  ring: Array<[number, number]>,
  info: CampusBuildingInfo,
  disp: DetailDisposables
): void {
  const [cx, cz] = centroidOf(ring);
  const pal = PALETTES[info.kind];

  const box = (
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
    rotY = 0
  ): THREE.Mesh => {
    const geo = new THREE.BoxGeometry(w, h, d);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.rotation.y = rotY;
    parent.add(mesh);
    disp.geos.push(geo);
    return mesh;
  };

  // Roof cap slab with a slight overhang (reads as a parapet from the air).
  const shape = new THREE.Shape();
  ring.forEach(([x, z], i) => {
    const sx = cx + (x - cx) * 1.02;
    const sz = cz + (z - cz) * 1.02;
    if (i === 0) shape.moveTo(sx, -sz);
    else shape.lineTo(sx, -sz);
  });
  const roofGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.4, bevelEnabled: false });
  const roofMat = new THREE.MeshLambertMaterial({ color: pal.roof });
  const roof = new THREE.Mesh(roofGeo, roofMat);
  roof.rotation.x = -Math.PI / 2;
  roof.position.y = info.height;
  parent.add(roof);
  disp.geos.push(roofGeo);
  disp.mats.push(roofMat);

  if (info.kind !== 'mosque' && info.kind !== 'gymnasium') {
    // Stair/lift core and a black water tank on the roof.
    const coreMat = new THREE.MeshLambertMaterial({ color: 0xe8ddc8 });
    disp.mats.push(coreMat);
    box(5.5, 2.4, 4.5, cx, info.height + 1.55, cz, coreMat);
    const tankGeo = new THREE.CylinderGeometry(1.15, 1.15, 1.5, 14);
    const tankMat = new THREE.MeshLambertMaterial({ color: 0x23272b });
    const tank = new THREE.Mesh(tankGeo, tankMat);
    tank.position.set(cx + 4.2, info.height + 1.1, cz + 2.5);
    parent.add(tank);
    disp.geos.push(tankGeo);
    disp.mats.push(tankMat);
  }

  if (info.solarRoof) {
    const panelMat = new THREE.MeshLambertMaterial({ color: 0x1d3a5f });
    disp.mats.push(panelMat);
    for (let i = 0; i < 6; i++) {
      const panel = box(7, 0.18, 3.2, cx - 30 + i * 12, info.height + 0.95, cz, panelMat);
      panel.rotation.x = -0.32;
    }
  }

  if (!info.landmark) return;

  // Pick the front edge: longest segment facing the requested direction.
  const [fx, fz] = FRONT_VECTORS[info.front];
  let best: { mx: number; mz: number; nx: number; nz: number; len: number; score: number } | null =
    null;
  for (let i = 0; i < ring.length; i++) {
    const [ax, az] = ring[i];
    const [bx, bz] = ring[(i + 1) % ring.length];
    const dx = bx - ax;
    const dz = bz - az;
    const len = Math.hypot(dx, dz);
    if (len < 6) continue;
    let nx = dz / len;
    let nz = -dx / len;
    const mx = (ax + bx) / 2;
    const mz = (az + bz) / 2;
    if ((mx - cx) * nx + (mz - cz) * nz < 0) {
      nx = -nx;
      nz = -nz;
    }
    const facing = nx * fx + nz * fz;
    const score = facing * 100 + Math.min(len, 60);
    if (!best || score > best.score) best = { mx, mz, nx, nz, len, score };
  }
  if (!best) return;

  const rotY = Math.atan2(best.nx, best.nz);
  const group = new THREE.Group();
  group.position.set(best.mx, 0, best.mz);
  group.rotation.y = rotY;
  parent.add(group);

  const localBox = (
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material
  ): THREE.Mesh => {
    const geo = new THREE.BoxGeometry(w, h, d);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    group.add(mesh);
    disp.geos.push(geo);
    return mesh;
  };

  const creamMat = new THREE.MeshLambertMaterial({ color: 0xf2ead8 });
  const accentMat = new THREE.MeshLambertMaterial({ color: new THREE.Color(pal.accent) });
  const darkMat = new THREE.MeshLambertMaterial({ color: 0x1d2c3a });
  const stepMat = new THREE.MeshLambertMaterial({ color: 0xb9ac94 });
  disp.mats.push(creamMat, accentMat, darkMat, stepMat);

  const porticoW = Math.min(16, Math.max(7, best.len * 0.42));
  // Entrance recess + doors on the facade.
  localBox(porticoW * 0.72, 3.6, 0.25, 0, 1.8, 0.14, darkMat);
  // Canopy on slim columns.
  localBox(porticoW, 0.45, 3.4, 0, 4.35, 1.7, accentMat);
  localBox(porticoW, 0.22, 3.6, 0, 4.68, 1.7, creamMat);
  const colGeo = new THREE.CylinderGeometry(0.22, 0.22, 4.15, 10);
  disp.geos.push(colGeo);
  for (const sx of [-1, 1]) {
    for (const ox of [porticoW / 2 - 0.6, porticoW / 6]) {
      const col = new THREE.Mesh(colGeo, creamMat);
      col.position.set(sx * ox, 2.07, 3.05);
      group.add(col);
    }
  }
  // Steps.
  localBox(porticoW * 0.9, 0.22, 1.1, 0, 0.11, 3.9, stepMat);
  localBox(porticoW * 0.9, 0.22, 0.8, 0, 0.33, 3.55, stepMat);

  // Name signboard above the portico.
  const signTex = createBuildingSignTexture(info.nameBn, info.nameEn);
  const signMat = new THREE.MeshBasicMaterial({ map: signTex });
  const signW = Math.min(20, Math.max(10, porticoW * 1.25));
  const signGeo = new THREE.PlaneGeometry(signW, signW * (144 / 1024));
  const sign = new THREE.Mesh(signGeo, signMat);
  sign.position.set(0, 5.9, 0.32);
  group.add(sign);
  disp.geos.push(signGeo);
  disp.mats.push(signMat);
  disp.texs.push(signTex);
}

/** White Shaheed Minar pillars on a circular plinth (inside the main gate). */
export function addShaheedMinar(
  parent: THREE.Group,
  cx: number,
  cz: number,
  disp: DetailDisposables
): void {
  const white = new THREE.MeshLambertMaterial({ color: 0xf4f4ee });
  const plinthMat = new THREE.MeshLambertMaterial({ color: 0xcbb691 });
  disp.mats.push(white, plinthMat);

  const plinthGeo = new THREE.CylinderGeometry(11, 12, 0.7, 28);
  const plinth = new THREE.Mesh(plinthGeo, plinthMat);
  plinth.position.set(cx, 0.35, cz);
  parent.add(plinth);
  disp.geos.push(plinthGeo);

  const heights = [4.2, 5.6, 7.2, 5.6, 4.2];
  heights.forEach((h, i) => {
    const geo = new THREE.BoxGeometry(1.1, h, 0.55);
    const pillar = new THREE.Mesh(geo, white);
    const offset = (i - 2) * 2.1;
    pillar.position.set(cx + offset, 0.7 + h / 2, cz - Math.abs(i - 2) * 0.55);
    pillar.rotation.z = (i - 2) * -0.045;
    parent.add(pillar);
    disp.geos.push(geo);
  });
  // Red sun disc behind the central pillar.
  const sunGeo = new THREE.CircleGeometry(1.5, 24);
  const sunMat = new THREE.MeshBasicMaterial({ color: 0xc0392b, side: THREE.DoubleSide });
  const sun = new THREE.Mesh(sunGeo, sunMat);
  sun.position.set(cx, 4.6, cz + 0.45);
  parent.add(sun);
  disp.geos.push(sunGeo);
  disp.mats.push(sunMat);
}

/** Abstract concrete Adamya 71 sculpture in front of the admin building. */
export function addAdamya71(
  parent: THREE.Group,
  x: number,
  z: number,
  disp: DetailDisposables
): void {
  const concrete = new THREE.MeshLambertMaterial({ color: 0xd8d2c4 });
  const dark = new THREE.MeshLambertMaterial({ color: 0x8d8574 });
  disp.mats.push(concrete, dark);

  const plinthGeo = new THREE.CylinderGeometry(4.6, 5.2, 0.8, 6);
  const plinth = new THREE.Mesh(plinthGeo, dark);
  plinth.position.set(x, 0.4, z);
  parent.add(plinth);
  disp.geos.push(plinthGeo);

  // Two walking freedom-fighter figures, kept deliberately abstract.
  for (const [ox, lean, arm] of [
    [-1.1, 0.1, 0.7],
    [1.15, -0.06, -0.45],
  ] as const) {
    const bodyGeo = new THREE.CapsuleGeometry(0.55, 2.6, 4, 10);
    const body = new THREE.Mesh(bodyGeo, concrete);
    body.position.set(x + ox, 3.1, z);
    body.rotation.z = lean;
    parent.add(body);
    disp.geos.push(bodyGeo);

    const headGeo = new THREE.SphereGeometry(0.52, 14, 10);
    const head = new THREE.Mesh(headGeo, concrete);
    head.position.set(x + ox - lean * 2.2, 5.35, z);
    parent.add(head);
    disp.geos.push(headGeo);

    const armGeo = new THREE.CapsuleGeometry(0.2, 1.7, 4, 8);
    const armMesh = new THREE.Mesh(armGeo, concrete);
    armMesh.position.set(x + ox + 0.75, 4.15, z);
    armMesh.rotation.z = arm;
    parent.add(armMesh);
    disp.geos.push(armGeo);
  }
}
