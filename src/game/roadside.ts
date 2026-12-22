import * as THREE from 'three';
import {
  createCorrugatedTinTexture,
  createHangingSnacksTexture,
  createShopFacadeBannerTexture,
  createTerracottaWallTexture,
} from './textures';

/**
 * Roadside recreation OUTSIDE the JUST campus: main gate -> Ambottola
 * (আম্বটতলা), surveyed 2026-12-22 from Google Maps (map + satellite
 * 17-19z, Street View Apr 2025). Chainages are metres east of the western
 * JUST Campus Rd junction, +/-30 m; north = campus-opposite side,
 * south = campus side until VC Residence Rd, then bazaar/mess side.
 *
 * Local coordinates of the campus group (grp.rotation.y = -PI/2,
 * grp.position = (ROAD_HALF_W + 5.2, 0, -34)):
 *   local -X = east along Shadhinota Shorok (toward Ambottola)
 *   local +X = west, local +Z = north (opposite row, road edge z = 16.4),
 *   local -Z = south (campus side, road edge z = 5.2, boundary z ~= 0).
 * The playable world is compressed/stretched unevenly (existing Plan-B and
 * Breaktime fronts sit further east than their real chainages), so chainage
 * is mapped piecewise to keep sequence, sides and relative spacing while
 * aligning with those existing fronts and ending just past the existing
 * opposite row at the Ambottola junction.
 */

const CHAINAGE_MAP: Array<[number, number]> = [
  // [chainage m, east distance in game units from the gate]
  [-120, -165],
  [-90, -125],
  [-60, -88],
  [-40, -58],
  [0, 0],
  [70, 123], // existing Plan-B front
  [110, 168], // existing Breaktime front
  [150, 208],
  [230, 262],
  [320, 318],
  [400, 382],
  [470, 438],
  [540, 492],
  [600, 540], // Ambottola junction
  [700, 618],
];

/** Local x for a survey chainage (east is negative local x). */
export function roadsideX(chainage: number): number {
  const pts = CHAINAGE_MAP;
  if (chainage <= pts[0][0]) return -pts[0][1];
  for (let i = 1; i < pts.length; i++) {
    if (chainage <= pts[i][0]) {
      const [c0, e0] = pts[i - 1];
      const [c1, e1] = pts[i];
      const t = (chainage - c0) / (c1 - c0);
      return -(e0 + t * (e1 - e0));
    }
  }
  return -pts[pts.length - 1][1];
}

export interface RoadsidePoi {
  name: string;
  chainage: number;
  side: 'north' | 'south';
  /** Metres from road centreline, for the OSM world. */
  offset: number;
  kind: string;
  /** Show a floating billboard in the OSM world. */
  billboard?: boolean;
}

type PlaceKind =
  | 'shop'
  | 'cafe'
  | 'computer'
  | 'aquarium'
  | 'bank'
  | 'atm'
  | 'telecom'
  | 'salon'
  | 'tea'
  | 'furniture'
  | 'electronics'
  | 'grocery'
  | 'mess'
  | 'mansion'
  | 'school'
  | 'mosque'
  | 'generic';

interface Place {
  ch: number;
  side: 'north' | 'south';
  /** Local z of building centre. North road edge 16.4, south edge 5.2. */
  z: number;
  w: number;
  d?: number;
  floors: number;
  kind: PlaceKind;
  title?: string;
  subtitle?: string;
  bg?: string;
  fg?: string;
  accent?: string;
  wall?: number;
  tin?: boolean;
  unfinished?: boolean;
  poiKind?: string;
  billboard?: boolean;
}

const PLACES: Place[] = [
  // ---- West approach -------------------------------------------------------
  { ch: -90, side: 'north', z: 20.5, w: 13, floors: 2, kind: 'grocery', title: 'রুবেল স্টোর', subtitle: 'RUBEL STORE', bg: '#14532d', fg: '#ffffff', accent: '#facc15', wall: 0xe7decb, billboard: true },
  { ch: -90, side: 'south', z: 0.5, w: 13, floors: 2, kind: 'cafe', title: 'Adda station', subtitle: 'Restaurant · আড্ডা স্টেশন', bg: '#7c2d12', fg: '#fef3c7', accent: '#f59e0b', wall: 0xf3e5cf },
  { ch: -60, side: 'north', z: 20.5, w: 15, floors: 3, kind: 'bank', title: 'অগ্রণী ব্যাংক', subtitle: 'Agrani Bank · JUST Branch', bg: '#065f46', fg: '#ffffff', accent: '#facc15', wall: 0xeef2e6, billboard: true },
  { ch: -40, side: 'north', z: 20.5, w: 15, floors: 2, kind: 'cafe', title: 'Astorix Campus Cafe', subtitle: 'ক্যাফে · JUST Main Gate', bg: '#111111', fg: '#f5c542', accent: '#b91c1c', wall: 0x2b2622, billboard: true },
  // ---- Gate row, north (continuous 3-5 storey mixed-use) -------------------
  { ch: 0, side: 'north', z: 18.6, w: 16, d: 3.4, floors: 3, kind: 'computer', title: 'Fatema Computer', subtitle: 'Training Centre · JUST', bg: '#1e3a8a', fg: '#ffffff', accent: '#38bdf8', wall: 0xd8cfc0, billboard: true },
  { ch: 15, side: 'north', z: 18.6, w: 13, d: 3.4, floors: 3, kind: 'aquarium', title: 'Aqua Galaxy', subtitle: 'অ্যাকুয়ারিয়াম · Aquarium Fish', bg: '#075985', fg: '#e0f2fe', accent: '#22d3ee', wall: 0xcfe4ea },
  { ch: 35, side: 'north', z: 18.6, w: 15, d: 3.4, floors: 4, kind: 'computer', title: 'SP COMPUTER', subtitle: 'Stationery · এসপি কম্পিউটার', bg: '#312e81', fg: '#ffffff', accent: '#facc15', wall: 0xe8dcc8, billboard: true },
  { ch: 48, side: 'north', z: 18.6, w: 13, d: 3.4, floors: 3, kind: 'cafe', wall: 0xdcc7ae }, // unnamed restaurant
  { ch: 70, side: 'north', z: 18.6, w: 16, d: 3.4, floors: 3, kind: 'cafe', title: 'Plan-B', subtitle: 'Restaurant · প্ল্যান-বি', bg: '#0f766e', fg: '#ffffff', accent: '#f97316', wall: 0x99d5cf, billboard: true },
  { ch: 110, side: 'north', z: 18.6, w: 15, d: 3.4, floors: 3, kind: 'cafe', title: 'Breaktime', subtitle: 'Cafe · ব্রেকটাইম', bg: '#7f1d1d', fg: '#fef3c7', accent: '#facc15', wall: 0xe7d8c3, billboard: true },
  { ch: 140, side: 'north', z: 18.6, w: 13, d: 3.4, floors: 3, kind: 'cafe', wall: 0xd9c9b8 }, // unnamed cafe
  // ---- Gate row, south ------------------------------------------------------
  { ch: 35, side: 'south', z: 2.2, w: 9, d: 3.2, floors: 1, kind: 'atm', title: 'Dutch-Bangla Bank', subtitle: 'ATM · JUST Branch', bg: '#6d28d9', fg: '#ffffff', accent: '#facc15', wall: 0xe9e4f5, billboard: true },
  // ---- Mid-road north: mess/hostel blocks set back in paddy plots -----------
  { ch: 190, side: 'north', z: 42, w: 18, d: 11, floors: 5, kind: 'mess', title: 'হাফিজ মেস', subtitle: 'Hafiz Mess', bg: '#14532d', fg: '#ffffff', accent: '#facc15', wall: 0xe8e2d4, billboard: true },
  { ch: 230, side: 'north', z: 45, w: 18, d: 11, floors: 5, kind: 'mess', title: 'আসমা ছাত্রী নিবাস', subtitle: 'Asma Chhatri Nibas', bg: '#831843', fg: '#ffffff', accent: '#f9a8d4', wall: 0xf3e3da, billboard: true },
  { ch: 270, side: 'north', z: 42, w: 18, d: 11, floors: 4, kind: 'mess', title: 'ভাই ভাই ছাত্রাবাস', subtitle: 'Bhai Bhai Chhatrabas', bg: '#1e40af', fg: '#ffffff', accent: '#93c5fd', wall: 0xdfe6ea, billboard: true },
  { ch: 310, side: 'north', z: 40, w: 17, d: 10, floors: 2, kind: 'cafe', title: 'স্বপ্নবিলাস রেস্তোরাঁ', subtitle: 'Swapnabilas Restaurant', bg: '#713f12', fg: '#fef9c3', accent: '#eab308', wall: 0xead9b8, billboard: true },
  // ---- 320-470 --------------------------------------------------------------
  { ch: 390, side: 'north', z: 30, w: 18, d: 11, floors: 5, kind: 'mansion', title: 'Mehjabin Mansion', subtitle: 'মেহজাবিন ম্যানশন', bg: '#334155', fg: '#ffffff', accent: '#facc15', wall: 0xe6ddcf, billboard: true },
  { ch: 400, side: 'north', z: 19.5, w: 13, d: 4.5, floors: 1, kind: 'cafe', wall: 0xdcc7ae, tin: true }, // unnamed restaurant opposite messes
  { ch: 400, side: 'south', z: -17, w: 16, d: 10, floors: 4, kind: 'mess', title: 'Janani Mess', subtitle: 'জননী মেস', bg: '#14532d', fg: '#ffffff', accent: '#86efac', wall: 0xe9e0cd, billboard: true },
  { ch: 412, side: 'south', z: -26, w: 16, d: 10, floors: 3, kind: 'mess', title: 'HK mess', subtitle: 'এইচকে মেস', bg: '#1e3a8a', fg: '#ffffff', accent: '#93c5fd', wall: 0xdde4e8 },
  { ch: 424, side: 'south', z: -17, w: 16, d: 10, floors: 4, kind: 'mess', title: 'Jihad Mess', subtitle: 'জিহাদ মেস', bg: '#7c2d12', fg: '#ffffff', accent: '#fdba74', wall: 0xeadbc6 },
  { ch: 450, side: 'north', z: 64, w: 30, d: 12, floors: 3, kind: 'school', title: 'Ambottola High School', subtitle: 'আম্বটতলা উচ্চ বিদ্যালয়', bg: '#14532d', fg: '#ffffff', accent: '#facc15', wall: 0xf0e6d2, billboard: true },
  { ch: 460, side: 'south', z: 1.2, w: 13, d: 6, floors: 1, kind: 'grocery', title: 'New Yeasin', subtitle: 'Shop · নিউ ইয়াসিন', bg: '#166534', fg: '#ffffff', accent: '#fde047', wall: 0xe5d9c3, tin: true },
  { ch: 470, side: 'south', z: -17, w: 16, d: 10, floors: 4, kind: 'mess', title: 'Digital Mess', subtitle: 'ডিজিটাল মেস', bg: '#0f766e', fg: '#ffffff', accent: '#5eead4', wall: 0xe2e8e4, billboard: true },
  { ch: 482, side: 'south', z: 1.2, w: 13, d: 6, floors: 1, kind: 'electronics', title: 'Sujon Electronic', subtitle: 'Workshop · সুজন ইলেকট্রনিক', bg: '#1e293b', fg: '#facc15', accent: '#38bdf8', wall: 0xd8d2c4, tin: true },
  // ---- Ambottola bazaar -----------------------------------------------------
  { ch: 500, side: 'north', z: 20, w: 13, d: 6, floors: 1, kind: 'telecom', title: 'রাসেল টেলিকম', subtitle: 'Rasel Telecom', bg: '#b91c1c', fg: '#ffffff', accent: '#facc15', wall: 0xe8dcc8, tin: true, billboard: true },
  { ch: 518, side: 'north', z: 20, w: 12, d: 6, floors: 1, kind: 'generic', wall: 0xdcc7ae, tin: true }, // unnamed shop/cafe
  { ch: 540, side: 'north', z: 20, w: 12, d: 6, floors: 1, kind: 'salon', title: 'Mukul Hair Fashion', subtitle: 'মুকুল হেয়ার ফ্যাশন', bg: '#111827', fg: '#f9a8d4', accent: '#ec4899', wall: 0xe9e2da, tin: true },
  { ch: 540, side: 'south', z: 1.2, w: 12, d: 6, floors: 1, kind: 'salon', title: 'Hair cut', subtitle: 'হেয়ার কাট সেলুন', bg: '#312e81', fg: '#ffffff', accent: '#f472b6', wall: 0xe2d8cc, tin: true },
  { ch: 570, side: 'north', z: 27, w: 20, d: 13, floors: 2, kind: 'mosque', title: 'আম্বটতলা বাজার জামে মসজিদ', subtitle: 'Ambottola Bazar Jame Mosjid', bg: '#065f46', fg: '#ffffff', accent: '#facc15', wall: 0xf2efe4, billboard: true },
  { ch: 605, side: 'south', z: 1.2, w: 13, d: 6, floors: 1, kind: 'tea', title: 'Kabir Tea Stall', subtitle: 'কবির টি স্টল', bg: '#14532d', fg: '#fef08a', accent: '#f97316', wall: 0xd9c3a3, tin: true, billboard: true },
  { ch: 620, side: 'south', z: 1.2, w: 12, d: 6, floors: 1, kind: 'generic', wall: 0xdcc7ae, tin: true }, // unnamed cafe/shop
  { ch: 635, side: 'south', z: 1.2, w: 15, d: 7, floors: 1, kind: 'furniture', title: 'R.S. FURNITURE', subtitle: 'আর.এস. ফার্নিচার', bg: '#713f12', fg: '#fef3c7', accent: '#f59e0b', wall: 0xe6d7bd, tin: true },
  { ch: 655, side: 'north', z: 20, w: 14, d: 6, floors: 1, kind: 'shop', title: 'ROWD FASHION', subtitle: 'Menswear · রোড ফ্যাশন', bg: '#111827', fg: '#ffffff', accent: '#38bdf8', wall: 0xe4ded2, tin: true },
  { ch: 672, side: 'south', z: 1.2, w: 14, d: 6, floors: 1, kind: 'electronics', title: 'VISION Electronic', subtitle: 'ভিশন ইলেকট্রনিক', bg: '#1d4ed8', fg: '#ffffff', accent: '#facc15', wall: 0xdfe7ee, tin: true },
  { ch: 692, side: 'south', z: -8, w: 15, d: 9, floors: 3, kind: 'mess', wall: 0xe3d9c6 }, // unnamed lodging, continuity east
];

export const ROADSIDE_POIS: RoadsidePoi[] = [
  ...PLACES.filter((p) => p.title).map((p) => ({
    name: p.title as string,
    chainage: p.ch,
    side: p.side,
    offset: p.side === 'north' ? Math.max(14, p.z) : Math.max(12, 11 - p.z),
    kind: p.poiKind ?? p.kind,
    billboard: p.billboard,
  })),
  { name: 'আরগেক Park', chainage: 340, side: 'south', offset: 34, kind: 'park', billboard: true },
  { name: 'Fisheries Research Pond', chainage: 362, side: 'south', offset: 42, kind: 'pond', billboard: true },
  { name: 'Fisheries Wetlab & Hatchery', chainage: 382, side: 'south', offset: 30, kind: 'hatchery' },
  { name: 'আম্বটতলা ঈদগাহ ময়দান', chainage: 450, side: 'north', offset: 40, kind: 'eidgah', billboard: true },
  { name: 'Anup Tea Store & Coffee Shop', chainage: 622, side: 'north', offset: 30, kind: 'tea', billboard: true },
  { name: 'Ibrahim cosmetic Jewelry', chainage: 645, side: 'north', offset: 44, kind: 'shop' },
  { name: 'মুক্তিযোদ্ধা আলাউদ্দিন সড়ক', chainage: 600, side: 'north', offset: 26, kind: 'road', billboard: true },
];

/** OSM-world coordinates for a roadside POI (gate at origin, +x east, +z south). */
export function roadsidePoiOsmXZ(poi: RoadsidePoi): [number, number] {
  // Shadhinota Shorok runs WNW-ESE: Ambottola junction sits near (621, 138).
  const dx = 0.976;
  const dz = 0.217;
  // North perpendicular.
  const nx = dz;
  const nz = -dx;
  const s = poi.side === 'north' ? 1 : -1;
  return [
    dx * poi.chainage + s * nx * poi.offset,
    dz * poi.chainage + s * nz * poi.offset,
  ];
}

// ---------------------------------------------------------------------------
// Shared materials / helpers
// ---------------------------------------------------------------------------
const matCache = new Map<number, THREE.MeshLambertMaterial>();
function mat(color: number): THREE.MeshLambertMaterial {
  let m = matCache.get(color);
  if (!m) {
    m = new THREE.MeshLambertMaterial({ color });
    matCache.set(color, m);
  }
  return m;
}
const darkGlass = new THREE.MeshLambertMaterial({ color: 0x1d3448 });
const greenGlass = new THREE.MeshLambertMaterial({ color: 0x2e5f57 });
const shopVoid = new THREE.MeshLambertMaterial({ color: 0x141a20 });
const warmVoid = new THREE.MeshLambertMaterial({ color: 0x4a3421 });
const concrete = mat(0xc9c4b8);
const dirtMat = mat(0xb3a184);
const asphaltMat = mat(0x3f4448);
const whiteLineMat = new THREE.MeshBasicMaterial({ color: 0xf3f4f6 });
const tinMats = ['#8fa3b0', '#5b8a72', '#b0793f', '#64748b'].map(
  (c) => new THREE.MeshLambertMaterial({ map: createCorrugatedTinTexture(c, '#3f4a52', 4, 2) })
);
const brickMat = new THREE.MeshLambertMaterial({ map: createTerracottaWallTexture(3, 3) });

function box(
  parent: THREE.Object3D,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  material: THREE.Material,
  rotX = 0,
  rotY = 0,
  rotZ = 0
): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  m.position.set(x, y, z);
  m.rotation.set(rotX, rotY, rotZ);
  parent.add(m);
  return m;
}

function plane(
  parent: THREE.Object3D,
  w: number,
  h: number,
  x: number,
  y: number,
  z: number,
  material: THREE.Material,
  rotX = 0,
  rotY = 0,
  rotZ = 0
): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
  m.position.set(x, y, z);
  m.rotation.set(rotX, rotY, rotZ);
  parent.add(m);
  return m;
}

function sign(
  parent: THREE.Object3D,
  title: string,
  subtitle: string,
  bg: string,
  fg: string,
  accent: string,
  w: number,
  x: number,
  y: number,
  z: number,
  facing: 1 | -1
): void {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w, w * 0.25),
    new THREE.MeshBasicMaterial({
      map: createShopFacadeBannerTexture(title, subtitle, bg, fg, accent),
    })
  );
  m.position.set(x, y, z);
  m.rotation.y = facing > 0 ? 0 : Math.PI;
  parent.add(m);
}

function tree(
  parent: THREE.Object3D,
  x: number,
  z: number,
  variant: 'krishnachura' | 'raintree' | 'palm',
  scale = 1
): void {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14 * scale, 0.22 * scale, 2.6 * scale, 6),
    mat(0x5c422c)
  );
  trunk.position.y = 1.3 * scale;
  g.add(trunk);
  if (variant === 'palm') {
    trunk.rotation.z = 0.08;
    for (let i = 0; i < 7; i++) {
      const frond = new THREE.Mesh(
        new THREE.ConeGeometry(0.32 * scale, 3.4 * scale, 4),
        mat(0x2e7d32)
      );
      const a = (i / 7) * Math.PI * 2;
      frond.position.set(Math.cos(a) * 1.1 * scale, 3.15 * scale, Math.sin(a) * 1.1 * scale);
      frond.rotation.set(Math.sin(a) * 1.15, 0, -Math.cos(a) * 1.15);
      frond.scale.z = 0.25;
      g.add(frond);
    }
  } else {
    const cols =
      variant === 'krishnachura' ? [0x2f7a33, 0xd9381e, 0xea580c] : [0x2b7a36, 0x256d2a, 0x3b8c3e];
    cols.forEach((c, i) => {
      const s = new THREE.Mesh(new THREE.SphereGeometry((1.7 - i * 0.32) * scale, 8, 6), mat(c));
      s.position.set((i - 1) * 0.75 * scale, (3.3 + i * 0.42) * scale, (i % 2 ? 0.5 : -0.4) * scale);
      s.scale.y = 0.62;
      g.add(s);
    });
  }
  parent.add(g);
}

function motorcycle(parent: THREE.Object3D, x: number, z: number, rotY: number, color: number): void {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  [-0.58, 0.58].forEach((wx) => {
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.075, 6, 12), mat(0x17181c));
    wheel.position.set(wx, 0.32, 0);
    g.add(wheel);
  });
  box(g, 1.05, 0.32, 0.34, 0, 0.62, 0, mat(color), 0, 0, 0.1);
  box(g, 0.62, 0.14, 0.36, -0.28, 0.88, 0, mat(0x1f2937));
  box(g, 0.08, 0.55, 0.08, 0.62, 0.85, 0, mat(0x374151), 0, 0, -0.35);
  box(g, 0.06, 0.06, 0.62, 0.72, 1.12, 0, mat(0x111827));
  parent.add(g);
}

function rickshaw(parent: THREE.Object3D, x: number, z: number, rotY: number): void {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  [-0.62, 0.62].forEach((wz) => {
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.06, 6, 12), mat(0x17181c));
    wheel.position.set(-0.55, 0.37, wz);
    g.add(wheel);
  });
  const front = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.06, 6, 12), mat(0x17181c));
  front.position.set(0.95, 0.35, 0);
  g.add(front);
  box(g, 1.15, 0.16, 1.25, -0.5, 0.82, 0, mat(0xb91c1c));
  box(g, 0.16, 0.75, 1.25, -1.02, 1.18, 0, mat(0x7c2d12));
  const canopy = new THREE.Mesh(
    new THREE.CylinderGeometry(0.78, 0.78, 1.3, 10, 1, true, 0, Math.PI),
    new THREE.MeshLambertMaterial({ color: 0x15803d, side: THREE.DoubleSide })
  );
  canopy.position.set(-0.62, 1.55, 0);
  canopy.rotation.set(Math.PI / 2, 0, Math.PI / 2);
  g.add(canopy);
  box(g, 0.5, 0.12, 0.5, 0.45, 0.78, 0, mat(0x374151));
  parent.add(g);
}

function stoolsAndTable(parent: THREE.Object3D, x: number, z: number, facing: 1 | -1): void {
  const cols = [0xdc2626, 0x2563eb, 0x16a34a, 0xf59e0b];
  box(parent, 1.5, 0.09, 0.95, x, 0.72, z, mat(0x8a5a33));
  [[-0.62, -0.36], [0.62, -0.36], [-0.62, 0.36], [0.62, 0.36]].forEach(([lx, lz]) =>
    box(parent, 0.08, 0.72, 0.08, x + lx, 0.36, z + lz, mat(0x5c422c))
  );
  cols.forEach((c, i) => {
    const sx = x + (i - 1.5) * 0.62;
    const sz = z + facing * (i % 2 ? 0.95 : -0.95);
    const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.2, 0.09, 9), mat(c));
    seat.position.set(sx, 0.46, sz);
    parent.add(seat);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.44, 8), mat(c));
    leg.position.set(sx, 0.22, sz);
    parent.add(leg);
  });
}

function goodsCrates(parent: THREE.Object3D, x: number, z: number, seed: number): void {
  const cols = [0xdc2626, 0xf59e0b, 0x16a34a, 0x2563eb, 0xec4899, 0xfacc15];
  for (let i = 0; i < 5; i++) {
    const c = cols[(seed + i) % cols.length];
    box(parent, 0.62, 0.5, 0.62, x + (i % 3) * 0.7 - 0.7, 0.28 + Math.floor(i / 3) * 0.52, z, mat(c));
  }
  // Colourful plastic buckets / stools stack, bazaar style.
  for (let i = 0; i < 3; i++) {
    const b = new THREE.Mesh(
      new THREE.CylinderGeometry(0.3, 0.23, 0.42, 9),
      mat(cols[(seed + i + 2) % cols.length])
    );
    b.position.set(x + 1.55, 0.23 + i * 0.3, z);
    parent.add(b);
  }
}

// ---------------------------------------------------------------------------
// Place builder
// ---------------------------------------------------------------------------
function buildPlace(parent: THREE.Group, p: Place, idx: number): void {
  const x = roadsideX(p.ch);
  const facing: 1 | -1 = p.side === 'north' ? -1 : 1;
  const d = p.d ?? 8;
  const floorH = 3.05;
  const h = p.floors * floorH;
  const g = new THREE.Group();
  g.position.set(x, 0, p.z);
  parent.add(g);

  const wallMat = p.unfinished ? brickMat : mat(p.wall ?? 0xe3d9c6);
  if (p.unfinished) {
    // Exposed columns + slabs, no infill walls yet.
    for (let fl = 0; fl <= p.floors; fl++) {
      box(g, p.w, 0.32, d, 0, fl * floorH + 0.16, 0, concrete);
    }
    [-p.w / 2 + 0.4, 0, p.w / 2 - 0.4].forEach((cx) => {
      [-d / 2 + 0.4, d / 2 - 0.4].forEach((cz) =>
        box(g, 0.55, h, 0.55, cx, h / 2, cz, concrete)
      );
    });
    box(g, p.w * 0.72, h * 0.55, 0.35, 0, h * 0.28, -d / 2 + 0.2, brickMat);
  } else {
    box(g, p.w, h, d, 0, h / 2, 0, wallMat);
    // Parapet + stair core / water tank.
    box(g, p.w + 0.35, 0.42, d + 0.35, 0, h + 0.18, 0, mat(0xb8ab94));
    if (p.floors >= 3) {
      box(g, 2.6, 1.7, 2.6, -p.w / 4, h + 1.05, 0, concrete);
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 1.15, 10), mat(0x1f2937));
      tank.position.set(p.w / 4, h + 0.95, 0);
      g.add(tank);
    }
    // Floor bands + window grid on the road-facing facade.
    const frontZ = facing * (d / 2);
    for (let fl = 1; fl < p.floors; fl++) {
      box(g, p.w + 0.22, 0.3, d + 0.22, 0, fl * floorH - 0.12, 0, mat(0xc7b299));
      const wy = fl * floorH + 1.55;
      const cols = Math.max(2, Math.floor(p.w / 3.1));
      for (let c = 0; c < cols; c++) {
        const wx = -p.w / 2 + ((c + 0.5) * p.w) / cols;
        box(g, 1.55, 1.5, 0.14, wx, wy, frontZ + facing * 0.05, idx % 3 === 0 ? greenGlass : darkGlass);
        if (p.kind === 'mess' || p.kind === 'mansion') {
          box(g, 1.9, 0.1, 0.75, wx, wy - 0.95, frontZ + facing * 0.42, concrete);
        }
      }
    }
  }

  const frontZ = facing * (d / 2);
  // Ground-floor frontage by category.
  if (p.kind === 'mosque') {
    // Arched openings, dome + minaret (bazaar mosque form).
    for (let i = -1; i <= 1; i++) {
      box(g, 2.4, 3.6, 0.18, i * 4.6, 1.8, frontZ + facing * 0.06, mat(0x14532d));
      const arch = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 0.18, 12, 1, false, 0, Math.PI), mat(0x14532d));
      arch.position.set(i * 4.6, 3.6, frontZ + facing * 0.06);
      arch.rotation.x = Math.PI / 2;
      g.add(arch);
    }
    const dome = new THREE.Mesh(new THREE.SphereGeometry(3.4, 14, 9, 0, Math.PI * 2, 0, Math.PI / 2), mat(0x15803d));
    dome.position.set(0, h + 0.35, 0);
    g.add(dome);
    const finial = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.6, 6), mat(0xfacc15));
    finial.position.set(0, h + 4.3, 0);
    g.add(finial);
    const minaret = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.05, 13.5, 10), mat(0xf2efe4));
    minaret.position.set(p.w / 2 + 1.6, 6.75, 0);
    g.add(minaret);
    const balcony = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.35, 0.4, 10), mat(0x15803d));
    balcony.position.set(p.w / 2 + 1.6, 10.6, 0);
    g.add(balcony);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(1.25, 2.6, 10), mat(0x15803d));
    cap.position.set(p.w / 2 + 1.6, 14.8, 0);
    g.add(cap);
  } else if (p.kind === 'atm') {
    box(g, p.w * 0.72, 2.5, 0.16, 0, 1.3, frontZ + facing * 0.05, darkGlass);
    box(g, 1.15, 1.9, 0.5, -p.w / 4, 1.0, frontZ + facing * 0.42, mat(0x6d28d9));
  } else if (p.kind === 'bank') {
    box(g, p.w * 0.8, 2.6, 0.16, 0, 1.35, frontZ + facing * 0.05, darkGlass);
    [-p.w / 3, 0, p.w / 3].forEach((cx) =>
      box(g, 0.42, 3.0, 0.42, cx, 1.5, frontZ + facing * 0.85, concrete)
    );
    box(g, p.w * 0.92, 0.22, 1.7, 0, 3.05, frontZ + facing * 0.8, mat(0x065f46));
  } else {
    // Open shopfront / shutter + awning.
    const open = p.kind !== 'mess' && p.kind !== 'school' && p.kind !== 'mansion';
    box(
      g,
      p.w * 0.86,
      2.45,
      0.16,
      0,
      1.28,
      frontZ + facing * 0.04,
      open ? warmVoid : shopVoid
    );
    if (open) {
      const awning = box(
        g,
        p.w * 0.96,
        0.12,
        2.3,
        0,
        2.78,
        frontZ + facing * 1.05,
        tinMats[idx % tinMats.length]
      );
      awning.rotation.x = facing * 0.22;
      [-p.w * 0.42, p.w * 0.42].forEach((px) =>
        box(g, 0.09, 2.55, 0.09, px, 1.28, frontZ + facing * 1.95, mat(0x6b5a44))
      );
    } else {
      // Mess/school entrance portico.
      box(g, 4.6, 0.22, 2.0, 0, 3.05, frontZ + facing * 0.95, mat(0xa44c3c));
      [-1.9, 1.9].forEach((cx) =>
        box(g, 0.36, 3.0, 0.36, cx, 1.5, frontZ + facing * 1.7, concrete)
      );
      box(g, 5.2, 0.28, 1.5, 0, 0.16, frontZ + facing * 1.25, concrete);
    }
  }
  if (p.tin) {
    const roof = box(g, p.w + 1.2, 0.14, d + 1.6, 0, h + 0.42, facing * 0.35, tinMats[(idx + 1) % tinMats.length]);
    roof.rotation.x = facing * 0.13;
  }

  // Forecourt.
  plane(g, p.w + 3, 4.6, 0, 0.045, frontZ + facing * 2.4, dirtMat, -Math.PI / 2);

  // Signboard (named places only; unnamed shops stay unnamed).
  if (p.title) {
    sign(
      g,
      p.title,
      p.subtitle ?? '',
      p.bg ?? '#14532d',
      p.fg ?? '#ffffff',
      p.accent ?? '#facc15',
      Math.min(p.w * 0.94, 15),
      0,
      p.floors >= 3 ? 3.85 : 3.35,
      frontZ + facing * 0.22,
      facing
    );
  }

  // Category dressing in the forecourt.
  const fz = frontZ + facing * 2.5;
  if (p.kind === 'cafe' || p.kind === 'tea') {
    stoolsAndTable(g, -p.w / 4, fz, facing);
    if (p.kind === 'tea') {
      // Kettle on a small stove + wooden bench.
      box(g, 0.85, 0.75, 0.85, p.w / 4, 0.38, fz, mat(0x7c4a2d));
      const kettle = new THREE.Mesh(new THREE.SphereGeometry(0.34, 10, 8), mat(0xb8bec6));
      kettle.position.set(p.w / 4, 1.05, fz);
      kettle.scale.y = 0.85;
      g.add(kettle);
      box(g, 3.4, 0.14, 0.55, p.w / 4, 0.55, fz + facing * 1.15, mat(0x8a5a33));
      [-1.4, 1.4].forEach((lx) =>
        box(g, 0.14, 0.55, 0.5, p.w / 4 + lx, 0.28, fz + facing * 1.15, mat(0x5c422c))
      );
    }
    const snacks = new THREE.Mesh(
      new THREE.PlaneGeometry(1.15, 1.55),
      new THREE.MeshBasicMaterial({ map: createHangingSnacksTexture(), transparent: true })
    );
    snacks.position.set(p.w / 2 - 0.8, 1.7, frontZ + facing * 0.55);
    snacks.rotation.y = facing > 0 ? 0 : Math.PI;
    g.add(snacks);
  }
  if (p.kind === 'grocery' || p.kind === 'generic' || p.kind === 'shop') {
    goodsCrates(g, -p.w / 4, fz, idx);
  }
  if (p.kind === 'computer' || p.kind === 'telecom' || p.kind === 'electronics') {
    box(g, 2.6, 1.05, 0.85, -p.w / 4, 0.55, fz, mat(0x334155));
    box(g, 1.5, 0.95, 0.1, -p.w / 4, 1.55, fz - facing * 0.25, darkGlass);
    goodsCrates(g, p.w / 4, fz, idx + 3);
  }
  if (p.kind === 'aquarium') {
    [-2.6, 0, 2.6].forEach((tx, i) => {
      box(g, 2.1, 1.15, 0.8, tx, 0.85, fz, new THREE.MeshLambertMaterial({ color: [0x38bdf8, 0x2dd4bf, 0x60a5fa][i], transparent: true, opacity: 0.75 }));
      box(g, 2.2, 0.35, 0.9, tx, 0.18, fz, mat(0x374151));
    });
  }
  if (p.kind === 'salon') {
    box(g, 1.7, 2.3, 0.12, -p.w / 4, 1.35, frontZ + facing * 0.32, darkGlass);
    box(g, 0.85, 0.95, 0.85, p.w / 5, 0.5, fz, mat(0x111827));
    box(g, 0.85, 0.85, 0.14, p.w / 5, 1.35, fz - facing * 0.42, mat(0x1f2937));
  }
  if (p.kind === 'furniture') {
    // Wardrobes / bed frames displayed on the dirt forecourt.
    box(g, 1.9, 2.5, 0.75, -p.w / 4, 1.28, fz, mat(0x8a5a33));
    box(g, 1.7, 2.3, 0.7, -p.w / 4 + 2.2, 1.18, fz, mat(0xa06a3a));
    box(g, 3.4, 0.35, 1.7, p.w / 4, 0.45, fz, mat(0x7c4a2d));
    box(g, 3.4, 1.0, 0.16, p.w / 4, 0.95, fz - facing * 0.8, mat(0x8a5a33));
  }
  if (idx % 3 === 0 && p.kind !== 'mess' && p.kind !== 'school' && p.kind !== 'mosque') {
    motorcycle(g, p.w / 2 - 1.2, fz + facing * 0.6, idx % 2 ? 0.25 : -0.2, [0xb91c1c, 0x1d4ed8, 0x111827][idx % 3]);
  }
}

// ---------------------------------------------------------------------------
// Whole strip
// ---------------------------------------------------------------------------
export function buildRoadsideAmbottola(grp: THREE.Group): void {
  const root = new THREE.Group();
  root.name = 'roadside-gate-to-ambottola';
  grp.add(root);

  // Ground, dirt shoulders and white edge lines along the whole strip.
  const stripLen = 800;
  const stripCx = -225;
  plane(root, stripLen, 62, stripCx, -0.07, 47, mat(0x5d7a40), -Math.PI / 2); // north fields
  plane(root, stripLen, 52, stripCx, -0.065, -21, mat(0x55753c), -Math.PI / 2); // south ground
  plane(root, stripLen, 2.7, stripCx, 0.02, 17.75, dirtMat, -Math.PI / 2); // north shoulder
  plane(root, stripLen, 2.7, stripCx, 0.02, 3.85, dirtMat, -Math.PI / 2); // south shoulder
  plane(root, stripLen, 0.22, stripCx, 0.045, 16.15, whiteLineMat, -Math.PI / 2);
  plane(root, stripLen, 0.22, stripCx, 0.045, 5.45, whiteLineMat, -Math.PI / 2);
  // Asphalt continuation: the engine road mesh only spans z -210..210, so
  // the strip east toward Ambottola needs its own surface under it.
  plane(root, stripLen, 11.2, stripCx, 0.006, 10.8, asphaltMat, -Math.PI / 2);
  for (let east = -150; east <= 640; east += 12) {
    plane(root, 5.5, 0.24, -east, 0.03, 10.8, mat(0xf5d76e), -Math.PI / 2);
  }
  // Dirt bazaar ground behind the south shop row at Ambottola.
  plane(root, 270, 30, roadsideX(565), -0.01, -9, dirtMat, -Math.PI / 2);

  // Paddy / empty plots north mid-road, golden and green.
  const paddyCols = [0x7fae4c, 0xc9b458, 0x6d9c46, 0xb7a24e];
  for (let i = 0; i < 7; i++) {
    const ch = 165 + i * 42;
    plane(root, 34, 30, roadsideX(ch), 0.0, 48, mat(paddyCols[i % paddyCols.length]), -Math.PI / 2);
    box(root, 34, 0.22, 0.5, roadsideX(ch), 0.1, 33.2, mat(0x8a7a52));
  }
  // Unfinished + finished hostel backdrops behind the mid-road messes.
  buildPlace(root, { ch: 252, side: 'north', z: 58, w: 20, d: 12, floors: 5, kind: 'mess', wall: 0xb9b2a4, unfinished: true }, 91);
  buildPlace(root, { ch: 292, side: 'north', z: 60, w: 20, d: 12, floors: 5, kind: 'mess', wall: 0xe8eae6 }, 92);

  PLACES.forEach((p, i) => buildPlace(root, p, i));

  // Generic tin shop rows filling the bazaar gaps (unnamed, as surveyed).
  let gi = 0;
  for (let ch = 478; ch <= 648; ch += 17) {
    if (!PLACES.some((p) => p.side === 'north' && Math.abs(p.ch - ch) < 11)) {
      buildPlace(root, { ch, side: 'north', z: 20, w: 12, d: 6, floors: 1, kind: 'generic', wall: [0xdcc7ae, 0xcdbfa8, 0xe0d2ba][gi % 3], tin: true }, 100 + gi);
      gi++;
    }
    if (!PLACES.some((p) => p.side === 'south' && Math.abs(p.ch - ch) < 11)) {
      buildPlace(root, { ch: ch + 6, side: 'south', z: 1.2, w: 12, d: 6, floors: 1, kind: 'generic', wall: [0xd8c6ac, 0xe2d4bc, 0xcbb99e][gi % 3], tin: true }, 120 + gi);
      gi++;
    }
  }
  // Two-storey brick behind the NE bazaar corner.
  buildPlace(root, { ch: 628, side: 'north', z: 34, w: 18, d: 10, floors: 2, kind: 'mess', wall: 0xb98a6a }, 93);

  // ---- South side landmarks -------------------------------------------------
  // Long academic building parallel to road, pitched reddish roof + solar.
  {
    const x0 = roadsideX(160);
    const x1 = roadsideX(300);
    const cx = (x0 + x1) / 2;
    const len = Math.abs(x1 - x0);
    box(root, len, 8.5, 13, cx, 4.25, -19, mat(0xe6d7bd));
    [-1, 1].forEach((s) => {
      const slab = box(root, len + 1, 0.3, 8.2, cx, 10.1, -19 + s * 3.1, mat(0x9a4a38));
      slab.rotation.x = s * 0.42;
    });
    for (let i = 0; i < 6; i++) {
      const panel = plane(root, 7.5, 4.6, x0 - 8 - i * 8.4, 11.05, -16.1, mat(0x1e3a5f), -Math.PI / 2 + 0.42);
      panel.rotation.z = 0;
    }
    sign(root, 'একাডেমিক ভবন', 'Academic Building · JUST', '#7c2d12', '#ffffff', '#facc15', 15, cx, 5.6, -12.35, 1);
    for (let i = 0; i < 7; i++) tree(root, x0 - i * (len / 6), -8.5, i % 2 ? 'krishnachura' : 'raintree', 1.05);
  }
  // JUST-GYM sign on the boundary frontage.
  sign(root, 'JUST-GYM', 'যবিপ্রবি জিমনেসিয়াম', '#1e3a8a', '#ffffff', '#38bdf8', 11, roadsideX(175), 3.4, 3.4, 1);
  // Fisheries park, research pond, wetlab & hatchery.
  {
    const parkX = roadsideX(340);
    plane(root, 30, 24, parkX, 0.01, -24, mat(0x4c8a3f), -Math.PI / 2);
    for (let i = 0; i < 6; i++) {
      tree(root, parkX - 11 + (i % 3) * 10, -18 - Math.floor(i / 3) * 11, i % 2 ? 'raintree' : 'krishnachura', 1.1);
    }
    sign(root, 'আরগেক Park', 'আরগেক পার্ক', '#14532d', '#fef08a', '#facc15', 11, parkX, 3.2, -11.5, 1);
    const pondX = roadsideX(365);
    plane(root, 42, 26, pondX, 0.03, -30, mat(0x2e7fa8), -Math.PI / 2);
    box(root, 43, 0.5, 0.8, pondX, 0.22, -16.8, mat(0x9a8a6d));
    box(root, 43, 0.5, 0.8, pondX, 0.22, -43.2, mat(0x9a8a6d));
    box(root, 0.8, 0.5, 27, pondX - 21.2, 0.22, -30, mat(0x9a8a6d));
    box(root, 0.8, 0.5, 27, pondX + 21.2, 0.22, -30, mat(0x9a8a6d));
    sign(root, 'Fisheries Research Pond', 'ফিশারিজ গবেষণা পুকুর', '#075985', '#ffffff', '#7dd3fc', 15, pondX, 3.2, -15.6, 1);
    buildPlace(root, { ch: 388, side: 'south', z: -24, w: 18, d: 10, floors: 2, kind: 'generic', title: 'Fisheries Wetlab & Hatchery', subtitle: 'ফিশারিজ ওয়েটল্যাব ও হ্যাচারি', bg: '#155e75', fg: '#ffffff', accent: '#67e8f9', wall: 0xdfe9ea }, 94);
  }
  // Eidgah open ground + boundary posts (school already placed behind it).
  {
    const ex = roadsideX(450);
    plane(root, 46, 32, ex, 0.015, 42, mat(0x6da34e), -Math.PI / 2);
    for (let i = 0; i <= 8; i++) {
      box(root, 0.32, 1.15, 0.32, ex - 23 + i * 5.75, 0.58, 26.2, mat(0xf2efe4));
    }
    box(root, 46, 0.14, 0.14, ex, 1.08, 26.2, mat(0x15803d));
    sign(root, 'আম্বটতলা ঈদগাহ ময়দান', 'Ambottola Eidgah Moydan', '#065f46', '#ffffff', '#facc15', 16, ex, 3.6, 25.6, -1);
    tree(root, ex - 19, 30, 'raintree', 1.25);
    tree(root, ex + 19, 30, 'krishnachura', 1.15);
  }

  // ---- Side lanes / junctions ----------------------------------------------
  const sideLane = (ch: number, side: 'north' | 'south', title: string, subtitle: string) => {
    const x = roadsideX(ch);
    const dir = side === 'north' ? 1 : -1;
    const cz = side === 'north' ? 16.4 + 13 : 5.2 - 13;
    box(root, 6.4, 0.09, 27, x, 0.035, cz, asphaltMat);
    plane(root, 0.2, 25, x - 2.9, 0.09, cz, whiteLineMat, -Math.PI / 2);
    plane(root, 0.2, 25, x + 2.9, 0.09, cz, whiteLineMat, -Math.PI / 2);
    sign(
      root,
      title,
      subtitle,
      '#14532d',
      '#ffffff',
      '#facc15',
      10.5,
      x + 5.6,
      3.1,
      side === 'north' ? 17.6 : 4.1,
      side === 'north' ? -1 : 1
    );
    void dir;
  };
  sideLane(-90, 'north', 'উত্তর গলি', 'Northbound Lane');
  sideLane(28, 'south', 'যবিপ্রবি ক্যাম্পাস রোড', 'JUST Campus Rd');
  sideLane(300, 'south', 'যবিপ্রবি ক্যাম্পাস রোড', 'JUST Campus Rd');
  sideLane(390, 'south', 'ভিসি বাসভবন সড়ক', 'VC Residence Rd');

  // ---- Ambottola junction + Alauddin Rd (NNE) -------------------------------
  const jx = roadsideX(600);
  {
    // Junction apron (no southbound road here).
    box(root, 26, 0.09, 13.5, jx, 0.04, 10.8, asphaltMat);
    const dirX = -0.55;
    const dirZ = 0.835;
    const road = box(root, 7.2, 0.09, 96, jx + dirX * 46, 0.035, 10.8 + dirZ * 46, asphaltMat);
    road.rotation.y = Math.atan2(dirX, dirZ);
    [-3.2, 3.2].forEach((off) => {
      const px = -dirZ * off;
      const pz = dirX * off;
      const line = plane(root, 0.2, 92, jx + dirX * 46 + px, 0.09, 10.8 + dirZ * 46 + pz, whiteLineMat, -Math.PI / 2);
      line.rotation.z = Math.atan2(dirX, dirZ);
    });
    sign(root, 'মুক্তিযোদ্ধা আলাউদ্দিন সড়ক', 'Muktijoddha Alauddin Rd', '#14532d', '#ffffff', '#facc15', 13, jx + 8.5, 3.4, 18.2, -1);
    sign(root, 'আম্বটতলা বাজার মোড়', 'Ambottola Bazar Mor', '#065f46', '#ffffff', '#fde047', 14, jx - 4, 4.4, 17.8, -1);

    // Shops along Alauddin Rd, NE side.
    const alauddinShop = (
      dist: number,
      off: number,
      title: string,
      subtitle: string,
      bg: string,
      kind: PlaceKind
    ) => {
      const holder = new THREE.Group();
      holder.position.set(jx + dirX * dist - dirZ * off, 0, 10.8 + dirZ * dist + dirX * off);
      holder.rotation.y = Math.atan2(dirX, dirZ) + Math.PI;
      root.add(holder);
      buildPlace(holder, { ch: 0, side: 'south', z: 0, w: 13, d: 6, floors: 1, kind, title, subtitle, bg, fg: '#ffffff', accent: '#facc15', wall: 0xe6dbc6, tin: true }, 95);
    };
    alauddinShop(30, 8.5, 'Anup Tea Store', '& Coffee Shop · অনুপ টি স্টোর', '#7c2d12', 'tea');
    alauddinShop(54, 11, 'Ibrahim cosmetic', 'Jewelry · ইব্রাহিম কসমেটিক', '#831843', 'shop');

    // Banner across the road at the bazaar + poster pole.
    const banner = new THREE.Mesh(
      new THREE.PlaneGeometry(15.5, 1.7),
      new THREE.MeshBasicMaterial({
        map: createShopFacadeBannerTexture('আম্বটতলা বাজার', 'স্বাধীনতা সড়ক · যবিপ্রবি মোড়', '#b91c1c', '#ffffff', '#facc15'),
        side: THREE.DoubleSide,
      })
    );
    banner.position.set(roadsideX(578), 6.4, 10.8);
    banner.rotation.y = Math.PI / 2;
    root.add(banner);
    [-1, 1].forEach((s) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 7.2, 7), mat(0x8a8f96));
      pole.position.set(roadsideX(578), 3.6, 10.8 + s * 7.6);
      root.add(pole);
    });

    // Large spreading tree at Kabir Tea Stall corner + parked rickshaws/bikes.
    tree(root, roadsideX(612), -2.5, 'raintree', 1.9);
    rickshaw(root, roadsideX(596), 3.4, 0.15);
    rickshaw(root, roadsideX(560), 17.9, Math.PI - 0.1);
    motorcycle(root, roadsideX(588), 17.8, 0.2, 0xb91c1c);
    motorcycle(root, roadsideX(626), 3.6, -0.15, 0x111827);

    // Bus stop, south side just east of the junction.
    const bx = roadsideX(648);
    [-2.4, 2.4].forEach((off) => box(root, 0.14, 2.6, 0.14, bx + off, 1.3, 1.4, mat(0x334155)));
    const shelterRoof = box(root, 6.2, 0.14, 2.1, bx, 2.68, 2.1, tinMats[1]);
    shelterRoof.rotation.x = 0.1;
    box(root, 5.4, 0.14, 0.6, bx, 0.62, 1.7, mat(0xd97706));
    sign(root, 'বাস স্টপ', 'Bus Stop · আম্বটতলা', '#14532d', '#ffffff', '#facc15', 6.5, bx, 3.45, 2.9, 1);
  }

  // ---- Poles, wires, boundary posters, trees --------------------------------
  for (let east = -140; east <= 620; east += 42) {
    const x = -east;
    [17.9, 3.7].forEach((pz, sideIdx) => {
      if ((east / 42 + sideIdx) % 2 !== 0 && sideIdx === 1) return;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.16, 7.8, 7), mat(0x9aa0a3));
      pole.position.set(x, 3.9, pz);
      root.add(pole);
      box(root, 0.1, 0.1, 1.7, x, 7.15, pz, mat(0x4b5563));
      // Poster wrap on bazaar/gate poles.
      if (east > 430 || east < 160) {
        box(root, 0.42, 1.7, 0.42, x, 1.75, pz, mat([0xfacc15, 0x38bdf8, 0xf472b6][Math.floor(Math.abs(east / 42)) % 3]));
      }
    });
  }
  [17.55, 18.25, 3.35, 4.05].forEach((wz, i) => {
    const wire = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.022, 780, 4),
      new THREE.MeshBasicMaterial({ color: 0x1f2937 })
    );
    wire.position.set(-225, 7.05 - (i % 2) * 0.35, wz);
    wire.rotation.z = Math.PI / 2;
    root.add(wire);
  });
  // Posters on the south boundary wall + krishnachura along it.
  for (let i = 0; i < 14; i++) {
    const x = roadsideX(18 + i * 24);
    plane(root, 1.5, 2.0, x, 1.55, 3.15, mat([0xfacc15, 0xffffff, 0x93c5fd, 0xfda4af][i % 4]));
    if (i % 2 === 0) tree(root, x - 7, -3.5, 'krishnachura', 1.05);
  }
  for (let i = 0; i < 10; i++) {
    tree(root, roadsideX(170 + i * 34), 25.5, i % 3 === 0 ? 'palm' : 'raintree', 1.0);
  }
  motorcycle(root, roadsideX(24), 17.7, 0.15, 0x1d4ed8);
  rickshaw(root, roadsideX(96), 17.8, Math.PI + 0.08);
}
