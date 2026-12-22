import * as THREE from 'three';
// export.geojson: roads/buildings/water/playgrounds for the world bounds,
// regenerated from OpenStreetMap data (© OpenStreetMap contributors, ODbL)
// via the OSM API map endpoint for bbox
// 89.115895,23.230078,89.137011,23.239468. Feature ids are OSM way/relation
// ids so campus buildings can be identified in campusBuildings.ts.
import rawGeoJson from '../../export.geojson?raw';
import {
  buildBangladeshiTreeMesh,
  buildJustUniversityGate,
  ROAD_HALF_W,
} from './models';
import {
  createBrickPlasterTexture,
  createCorrugatedTinTexture,
  createPatchedAsphaltTexture,
  createShopFacadeBannerTexture,
  createTerracottaWallTexture,
} from './textures';
import {
  addAdamya71,
  addCampusBuildingDetails,
  addShaheedMinar,
  CAMPUS_BUILDINGS,
  campusRoofColor,
  createCampusFacadeTexture,
  DUPLICATE_FOOTPRINT_IDS,
  type CampusBuildingInfo,
} from './campusBuildings';
import { ROADSIDE_POIS, roadsidePoiOsmXZ } from './roadside';

export const GATE_LON = 89.1244975;
export const GATE_LAT = 23.234773;
const M_PER_LAT = 110750;
const M_PER_LON = 111320 * Math.cos((GATE_LAT * Math.PI) / 180);

export const WORLD_MIN_X = -880;
export const WORLD_MAX_X = 1280;
export const WORLD_MIN_Z = -520;
export const WORLD_MAX_Z = 520;

export type RoadKind = 'secondary' | 'residential' | 'service';

export interface RoadSegment {
  id: number;
  wayId: string;
  name: string;
  kind: RoadKind;
  halfW: number;
  ax: number;
  az: number;
  bx: number;
  bz: number;
  length: number;
  tx: number;
  tz: number;
}

export interface RoadEdge {
  segIdx: number;
  dir: 1 | -1;
  nextNodeId: number;
}

export interface RoadNode {
  id: number;
  x: number;
  z: number;
  edges: RoadEdge[];
}

export interface OsmCollider {
  id: string;
  name: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  ring: Array<[number, number]>;
  height: number;
  isWater: boolean;
}

export interface OsmPoi {
  name: string;
  x: number;
  z: number;
  kind: string;
}

export interface RoadSurfaceQuery {
  onRoad: boolean;
  dist: number;
  halfW: number;
  projX: number;
  projZ: number;
  tx: number;
  tz: number;
  lateralRight: number;
  roadName: string;
  roadKind: RoadKind;
}

export interface MinimapStaticData {
  roads: Array<{ kind: RoadKind; pts: Array<[number, number]> }>;
  buildings: Array<Array<[number, number]>>;
  waters: Array<Array<[number, number]>>;
  playgrounds: Array<Array<[number, number]>>;
  pois: OsmPoi[];
}

export interface OsmWorldInstance {
  group: THREE.Group;
  roadSegments: RoadSegment[];
  roadNodes: RoadNode[];
  colliders: OsmCollider[];
  pois: OsmPoi[];
  minimapData: MinimapStaticData;
  queryRoadSurface: (x: number, z: number) => RoadSurfaceQuery;
  findNearestRoadPoint: (
    x: number,
    z: number,
    allowedKinds?: RoadKind[]
  ) => { segIdx: number; t: number; dist: number; projX: number; projZ: number };
  resolveCircleCollision: (
    x: number,
    z: number,
    radius: number
  ) => { x: number; z: number; hit: boolean; hitWater: boolean; nx: number; nz: number };
  getZoneName: (x: number, z: number) => string;
  dispose: () => void;
}

interface RawFeature {
  id?: string;
  properties?: Record<string, string>;
  geometry?: {
    type: string;
    coordinates: unknown;
  };
}

interface RawFeatureCollection {
  features: RawFeature[];
}

export function projectLonLat(lon: number, lat: number): [number, number] {
  const x = (lon - GATE_LON) * M_PER_LON;
  const z = -(lat - GATE_LAT) * M_PER_LAT;
  return [x, z];
}

function unprojectXZ(x: number, z: number): [number, number] {
  const lon = GATE_LON + x / M_PER_LON;
  const lat = GATE_LAT - z / M_PER_LAT;
  return [lon, lat];
}

function clipSegmentToWorld(
  ax: number,
  az: number,
  bx: number,
  bz: number
): [number, number, number, number] | null {
  let t0 = 0;
  let t1 = 1;
  const dx = bx - ax;
  const dz = bz - az;

  const p = [-dx, dx, -dz, dz];
  const q = [
    ax - WORLD_MIN_X,
    WORLD_MAX_X - ax,
    az - WORLD_MIN_Z,
    WORLD_MAX_Z - az,
  ];

  for (let i = 0; i < 4; i++) {
    if (Math.abs(p[i]) < 1e-8) {
      if (q[i] < 0) return null;
    } else {
      const r = q[i] / p[i];
      if (p[i] < 0) {
        if (r > t1) return null;
        if (r > t0) t0 = r;
      } else {
        if (r < t0) return null;
        if (r < t1) t1 = r;
      }
    }
  }

  return [ax + t0 * dx, az + t0 * dz, ax + t1 * dx, az + t1 * dz];
}

function pointInRing(x: number, z: number, ring: Array<[number, number]>): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0];
    const zi = ring[i][1];
    const xj = ring[j][0];
    const zj = ring[j][1];
    const intersect =
      zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function ringAreaAbs(ring: Array<[number, number]>): number {
  let sum = 0;
  for (let i = 0; i < ring.length; i++) {
    const [x1, z1] = ring[i];
    const [x2, z2] = ring[(i + 1) % ring.length];
    sum += x1 * z2 - x2 * z1;
  }
  return Math.abs(sum) * 0.5;
}

function ringCentroid(ring: Array<[number, number]>): [number, number] {
  if (ring.length === 0) return [0, 0];
  let sx = 0;
  let sz = 0;
  const n =
    ring.length > 1 &&
    Math.hypot(ring[0][0] - ring[ring.length - 1][0], ring[0][1] - ring[ring.length - 1][1]) < 0.01
      ? ring.length - 1
      : ring.length;
  for (let i = 0; i < n; i++) {
    sx += ring[i][0];
    sz += ring[i][1];
  }
  return [sx / Math.max(1, n), sz / Math.max(1, n)];
}

function lonLatToTile(lon: number, lat: number, zoom: number): { tx: number; ty: number } {
  const n = 2 ** zoom;
  const tx = Math.floor(((lon + 180) / 360) * n);
  const latRad = (lat * Math.PI) / 180;
  const ty = Math.floor(
    ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n
  );
  return { tx, ty };
}

function tileBoundsLonLat(
  tx: number,
  ty: number,
  zoom: number
): { minLon: number; maxLon: number; minLat: number; maxLat: number } {
  const n = 2 ** zoom;
  const minLon = (tx / n) * 360 - 180;
  const maxLon = ((tx + 1) / n) * 360 - 180;
  const maxLat = (Math.atan(Math.sinh(Math.PI * (1 - (2 * ty) / n))) * 180) / Math.PI;
  const minLat = (Math.atan(Math.sinh(Math.PI * (1 - (2 * (ty + 1)) / n))) * 180) / Math.PI;
  return { minLon, maxLon, minLat, maxLat };
}

function makeRotatedBoxRing(
  cx: number,
  cz: number,
  halfW: number,
  halfD: number,
  rotY: number
): Array<[number, number]> {
  const c = Math.cos(rotY);
  const s = Math.sin(rotY);
  const corners: Array<[number, number]> = [
    [-halfW, -halfD],
    [halfW, -halfD],
    [halfW, halfD],
    [-halfW, halfD],
  ];
  return corners.map(([lx, lz]) => [cx + lx * c + lz * s, cz - lx * s + lz * c]);
}

function makeCollider(
  id: string,
  name: string,
  ring: Array<[number, number]>,
  height: number,
  isWater = false
): OsmCollider {
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (const [x, z] of ring) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (z < minZ) minZ = z;
    if (z > maxZ) maxZ = z;
  }
  return { id, name, minX, maxX, minZ, maxZ, ring, height, isWater };
}

function hashId(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function addLandmarkBillboard(
  parent: THREE.Group,
  text: string,
  x: number,
  y: number,
  z: number,
  bg = '#0f172a',
  fg = '#fde047'
): void {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 96;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 96);
  ctx.strokeStyle = fg;
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 504, 88);
  ctx.fillStyle = fg;
  ctx.font = 'bold 34px "Hind Siliguri", "Noto Sans Bengali", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 256, 48);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
  const sp = new THREE.Sprite(mat);
  sp.position.set(x, y, z);
  sp.scale.set(16, 3.0, 1);
  parent.add(sp);
}

export function buildOsmOpenWorld(scene: THREE.Scene): OsmWorldInstance {
  const parsed = JSON.parse(rawGeoJson) as RawFeatureCollection;
  const worldGroup = new THREE.Group();
  scene.add(worldGroup);

  const disposableTextures: THREE.Texture[] = [];
  const disposableGeos: THREE.BufferGeometry[] = [];
  const disposableMats: THREE.Material[] = [];

  // -------------------------------------------------------------------------
  // 1. SATELLITE GROUND TERRAIN (2160m x 1040m) WITH STREAMED ESRI WORLD IMAGERY
  // -------------------------------------------------------------------------
  const worldW = WORLD_MAX_X - WORLD_MIN_X;
  const worldD = WORLD_MAX_Z - WORLD_MIN_Z;
  const groundCenterX = (WORLD_MIN_X + WORLD_MAX_X) * 0.5;
  const groundCenterZ = (WORLD_MIN_Z + WORLD_MAX_Z) * 0.5;

  const satCanvas = document.createElement('canvas');
  satCanvas.width = 2048;
  satCanvas.height = 1024;
  const satCtx = satCanvas.getContext('2d')!;

  // Immediate lush Bangladeshi countryside/campus earth base before satellite tiles arrive
  satCtx.fillStyle = '#53673e';
  satCtx.fillRect(0, 0, satCanvas.width, satCanvas.height);
  for (let i = 0; i < 480; i++) {
    const fx = (i * 173) % satCanvas.width;
    const fy = (i * 119) % satCanvas.height;
    const fw = 36 + (i % 5) * 24;
    const fh = 26 + (i % 4) * 20;
    satCtx.fillStyle =
      i % 3 === 0
        ? 'rgba(72, 94, 52, 0.45)'
        : i % 3 === 1
          ? 'rgba(98, 114, 68, 0.35)'
          : 'rgba(116, 108, 78, 0.22)';
    satCtx.fillRect(fx, fy, fw, fh);
  }

  const satTex = new THREE.CanvasTexture(satCanvas);
  satTex.colorSpace = THREE.SRGBColorSpace;
  satTex.anisotropy = 4;
  disposableTextures.push(satTex);

  const groundMat = new THREE.MeshLambertMaterial({ map: satTex });
  const groundGeo = new THREE.PlaneGeometry(worldW, worldD);
  const groundMesh = new THREE.Mesh(groundGeo, groundMat);
  groundMesh.rotation.x = -Math.PI / 2;
  groundMesh.position.set(groundCenterX, -0.06, groundCenterZ);
  worldGroup.add(groundMesh);
  disposableGeos.push(groundGeo);
  disposableMats.push(groundMat);

  // Outer horizon skirt so distant edges never clip to void
  const skirtGeo = new THREE.PlaneGeometry(4600, 4600);
  const skirtMat = new THREE.MeshLambertMaterial({ color: 0x4f623c });
  const skirtMesh = new THREE.Mesh(skirtGeo, skirtMat);
  skirtMesh.rotation.x = -Math.PI / 2;
  skirtMesh.position.set(groundCenterX, -0.18, groundCenterZ);
  worldGroup.add(skirtMesh);
  disposableGeos.push(skirtGeo);
  disposableMats.push(skirtMat);

  // Stream real Esri World Imagery zoom-17 tiles onto the ground canvas asynchronously
  let disposed = false;
  const [minLonSat, maxLatSat] = unprojectXZ(WORLD_MIN_X, WORLD_MIN_Z);
  const [maxLonSat, minLatSat] = unprojectXZ(WORLD_MAX_X, WORLD_MAX_Z);
  const SAT_ZOOM = 17;
  const tl = lonLatToTile(minLonSat, maxLatSat, SAT_ZOOM);
  const br = lonLatToTile(maxLonSat, minLatSat, SAT_ZOOM);

  let pendingTileFlush = false;
  const scheduleTexFlush = () => {
    if (pendingTileFlush || disposed) return;
    pendingTileFlush = true;
    requestAnimationFrame(() => {
      pendingTileFlush = false;
      if (!disposed) satTex.needsUpdate = true;
    });
  };

  for (let ty = tl.ty; ty <= br.ty; ty++) {
    for (let tx = tl.tx; tx <= br.tx; tx++) {
      const bounds = tileBoundsLonLat(tx, ty, SAT_ZOOM);
      const [wx0, wz0] = projectLonLat(bounds.minLon, bounds.maxLat);
      const [wx1, wz1] = projectLonLat(bounds.maxLon, bounds.minLat);
      const px0 = ((wx0 - WORLD_MIN_X) / worldW) * satCanvas.width;
      const py0 = ((wz0 - WORLD_MIN_Z) / worldD) * satCanvas.height;
      const pw = ((wx1 - wx0) / worldW) * satCanvas.width;
      const ph = ((wz1 - wz0) / worldD) * satCanvas.height;

      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        if (disposed) return;
        satCtx.drawImage(img, px0, py0, pw + 1, ph + 1);
        scheduleTexFlush();
      };
      img.src = `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${SAT_ZOOM}/${ty}/${tx}`;
    }
  }

  // -------------------------------------------------------------------------
  // 2. PARSE ROADS, BUILDINGS, WATERS, PLAYGROUNDS & GARDENS
  // -------------------------------------------------------------------------
  const roadSegments: RoadSegment[] = [];
  const minimapRoads: MinimapStaticData['roads'] = [];
  const minimapBuildings: MinimapStaticData['buildings'] = [];
  const minimapWaters: MinimapStaticData['waters'] = [];
  const minimapPlaygrounds: MinimapStaticData['playgrounds'] = [];
  const colliders: OsmCollider[] = [];
  const pois: OsmPoi[] = [
    { name: 'যবিপ্রবি মেইন গেট', x: 0, z: 0, kind: 'gate' },
    { name: 'স্বাধীনতা সড়ক', x: 180, z: 42, kind: 'road' },
    { name: 'আম্বটতলা বাজার মোড়', x: 621, z: 138, kind: 'bazaar' },
  ];

  // Textures & materials for roads and buildings
  const mainRoadTex = createPatchedAsphaltTexture();
  mainRoadTex.repeat.set(1, 1);
  disposableTextures.push(mainRoadTex);
  const mainRoadMat = new THREE.MeshLambertMaterial({
    map: mainRoadTex,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const resRoadMat = new THREE.MeshLambertMaterial({
    color: 0x5c5f5d,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const svcRoadMat = new THREE.MeshLambertMaterial({
    color: 0x6b706d,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const shoulderMat = new THREE.MeshLambertMaterial({ color: 0xb6a489 });
  disposableMats.push(mainRoadMat, resRoadMat, svcRoadMat, shoulderMat);

  const brickFacadeTex = createTerracottaWallTexture(2, 2);
  const creamFacadeTex = createBrickPlasterTexture('#e7decb', '#cabfa8');
  const peachFacadeTex = createBrickPlasterTexture('#d8a48f', '#b8836e');
  const mintFacadeTex = createBrickPlasterTexture('#cbd8cf', '#9eb3a4');
  const tinRoofTex = createCorrugatedTinTexture('#94a3b8', '#475569', 3, 2);
  disposableTextures.push(
    brickFacadeTex,
    creamFacadeTex,
    peachFacadeTex,
    mintFacadeTex,
    tinRoofTex
  );

  const bldgWallMats = [
    new THREE.MeshLambertMaterial({ map: creamFacadeTex }),
    new THREE.MeshLambertMaterial({ map: brickFacadeTex }),
    new THREE.MeshLambertMaterial({ map: peachFacadeTex }),
    new THREE.MeshLambertMaterial({ map: mintFacadeTex }),
  ];
  const bldgRoofMat = new THREE.MeshLambertMaterial({ color: 0x94a3b8 });
  const campusWallMat = new THREE.MeshLambertMaterial({ map: creamFacadeTex });
  const campusAccentWallMat = new THREE.MeshLambertMaterial({ map: brickFacadeTex });
  const shopWallMat = new THREE.MeshLambertMaterial({ map: tinRoofTex });
  const waterMat = new THREE.MeshLambertMaterial({
    color: 0x16697a,
    transparent: true,
    opacity: 0.9,
  });
  const waterRimMat = new THREE.MeshLambertMaterial({ color: 0x9ca3af });
  const playgroundMat = new THREE.MeshLambertMaterial({ color: 0x3b8c3e });
  const gardenMat = new THREE.MeshLambertMaterial({ color: 0x45803b });
  disposableMats.push(
    ...bldgWallMats,
    bldgRoofMat,
    campusWallMat,
    campusAccentWallMat,
    shopWallMat,
    waterMat,
    waterRimMat,
    playgroundMat,
    gardenMat
  );

  // Detailed campus facades: one shared material per building kind + floor
  // count, so the whole campus reuses a handful of canvas textures.
  const facadeMatCache = new Map<string, THREE.MeshLambertMaterial>();
  const facadeMaterial = (info: CampusBuildingInfo): THREE.MeshLambertMaterial => {
    const key = `${info.kind}_${info.floors}`;
    let mat = facadeMatCache.get(key);
    if (!mat) {
      const tex = createCampusFacadeTexture(info.kind, info.floors);
      mat = new THREE.MeshLambertMaterial({ map: tex });
      facadeMatCache.set(key, mat);
      disposableTextures.push(tex);
      disposableMats.push(mat);
    }
    return mat;
  };
  const roofMatCache = new Map<number, THREE.MeshLambertMaterial>();
  const roofMaterial = (color: number): THREE.MeshLambertMaterial => {
    let mat = roofMatCache.get(color);
    if (!mat) {
      mat = new THREE.MeshLambertMaterial({ color });
      roofMatCache.set(color, mat);
      disposableMats.push(mat);
    }
    return mat;
  };

  // Skip generic OSM boxes directly covered by our detailed Hero Opposite Row on north side of Main Gate
  const HERO_SKIP_IDS = new Set([
    'way/581591252',
    'way/581591253',
    'way/581591254',
  ]);

  const addRoadQuad = (
    ax: number,
    az: number,
    bx: number,
    bz: number,
    halfW: number,
    y: number,
    mat: THREE.Material,
    textured: boolean
  ) => {
    const dx = bx - ax;
    const dz = bz - az;
    const len = Math.hypot(dx, dz);
    if (len < 0.2) return;
    const geo = new THREE.PlaneGeometry(halfW * 2, len);
    if (textured) {
      const uv = geo.attributes.uv;
      const repY = Math.max(1, len / 18);
      for (let i = 0; i < uv.count; i++) {
        uv.setY(i, uv.getY(i) * repY);
      }
      uv.needsUpdate = true;
    }
    const mesh = new THREE.Mesh(geo, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.rotation.z = Math.atan2(-dx, -dz);
    mesh.position.set((ax + bx) * 0.5, y, (az + bz) * 0.5);
    worldGroup.add(mesh);
    disposableGeos.push(geo);
  };

  const addRoadCap = (x: number, z: number, radius: number, y: number, mat: THREE.Material) => {
    const geo = new THREE.CircleGeometry(radius, 12);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, y, z);
    worldGroup.add(mesh);
    disposableGeos.push(geo);
  };

  let segCounter = 0;

  for (const feat of parsed.features) {
    if (!feat.geometry) continue;
    const props = feat.properties || {};
    const id = feat.id || `feat_${segCounter}`;

    // A. HIGHWAYS
    if (props.highway && feat.geometry.type === 'LineString') {
      const rawCoords = feat.geometry.coordinates as Array<[number, number]>;
      const kind: RoadKind =
        props.highway === 'secondary' || props.highway === 'primary'
          ? 'secondary'
          : props.highway === 'residential' || props.highway === 'tertiary'
            ? 'residential'
            : 'service';
      const halfW = kind === 'secondary' ? ROAD_HALF_W : kind === 'residential' ? 3.8 : 2.7;
      const roadY = kind === 'secondary' ? 0.05 : kind === 'residential' ? 0.04 : 0.03;
      const mat =
        kind === 'secondary' ? mainRoadMat : kind === 'residential' ? resRoadMat : svcRoadMat;
      const roadName =
        props.name === 'Chowgachha Road'
          ? 'স্বাধীনতা সড়ক (Chowgachha Rd)'
          : props.name ||
            (kind === 'service' ? 'যবিপ্রবি ক্যাম্পাস রোড' : 'স্থানীয় সড়ক');

      const miniPts: Array<[number, number]> = [];
      for (let i = 0; i < rawCoords.length - 1; i++) {
        const [ax0, az0] = projectLonLat(rawCoords[i][0], rawCoords[i][1]);
        const [bx0, bz0] = projectLonLat(rawCoords[i + 1][0], rawCoords[i + 1][1]);
        const clipped = clipSegmentToWorld(ax0, az0, bx0, bz0);
        if (!clipped) continue;
        const [ax, az, bx, bz] = clipped;
        const len = Math.hypot(bx - ax, bz - az);
        if (len < 0.35) continue;

        if (miniPts.length === 0) miniPts.push([ax, az]);
        miniPts.push([bx, bz]);

        const tx = (bx - ax) / len;
        const tz = (bz - az) / len;
        roadSegments.push({
          id: segCounter++,
          wayId: id,
          name: roadName,
          kind,
          halfW,
          ax,
          az,
          bx,
          bz,
          length: len,
          tx,
          tz,
        });

        if (kind !== 'service') {
          addRoadQuad(ax, az, bx, bz, halfW + 1.65, 0.015, shoulderMat, false);
        }
        addRoadQuad(ax, az, bx, bz, halfW, roadY, mat, kind === 'secondary');
        addRoadCap(ax, az, halfW * 0.99, roadY, mat);
        if (i === rawCoords.length - 2) {
          addRoadCap(bx, bz, halfW * 0.99, roadY, mat);
        }
      }
      if (miniPts.length >= 2) {
        minimapRoads.push({ kind, pts: miniPts });
      }
      continue;
    }

    // B. POLYGONS (Buildings, Ponds, Playgrounds, Gardens)
    if (feat.geometry.type === 'Polygon') {
      const ringsLonLat = feat.geometry.coordinates as Array<Array<[number, number]>>;
      if (!ringsLonLat.length || ringsLonLat[0].length < 3) continue;

      const outerXZ = ringsLonLat[0].map(([lon, lat]) => projectLonLat(lon, lat));
      const [cx, cz] = ringCentroid(outerXZ);
      if (
        cx < WORLD_MIN_X ||
        cx > WORLD_MAX_X ||
        cz < WORLD_MIN_Z ||
        cz > WORLD_MAX_Z
      ) {
        continue;
      }

      if (props.natural === 'water') {
        minimapWaters.push(outerXZ);
        const shape = new THREE.Shape();
        outerXZ.forEach(([x, z], idx) => {
          if (idx === 0) shape.moveTo(x, -z);
          else shape.lineTo(x, -z);
        });
        const pondGeo = new THREE.ShapeGeometry(shape);
        const pondMesh = new THREE.Mesh(pondGeo, waterMat);
        pondMesh.rotation.x = -Math.PI / 2;
        pondMesh.position.y = 0.08;
        worldGroup.add(pondMesh);
        disposableGeos.push(pondGeo);

        const rimGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.16, bevelEnabled: false });
        const rimMesh = new THREE.Mesh(rimGeo, waterRimMat);
        rimMesh.rotation.x = -Math.PI / 2;
        rimMesh.position.y = -0.1;
        worldGroup.add(rimMesh);
        disposableGeos.push(rimGeo);

        colliders.push(makeCollider(id, 'পুকুর', outerXZ, 1.5, true));
        continue;
      }

      if (props.leisure === 'playground') {
        minimapPlaygrounds.push(outerXZ);
        const shape = new THREE.Shape();
        outerXZ.forEach(([x, z], idx) => {
          if (idx === 0) shape.moveTo(x, -z);
          else shape.lineTo(x, -z);
        });
        const pgGeo = new THREE.ShapeGeometry(shape);
        const pgMesh = new THREE.Mesh(pgGeo, playgroundMat);
        pgMesh.rotation.x = -Math.PI / 2;
        pgMesh.position.y = 0.02;
        worldGroup.add(pgMesh);
        disposableGeos.push(pgGeo);

        if (props.name) {
          const bnName =
            props.name === 'JUST Main Playground'
              ? 'যবিপ্রবি মূল খেলার মাঠ'
              : 'যবিপ্রবি খেলার মাঠ';
          pois.push({ name: bnName, x: cx, z: cz, kind: 'playground' });
          addLandmarkBillboard(worldGroup, bnName, cx, 7.5, cz, '#14532d', '#fef08a');
        }
        continue;
      }

      if (props.leisure === 'garden') {
        const shape = new THREE.Shape();
        outerXZ.forEach(([x, z], idx) => {
          if (idx === 0) shape.moveTo(x, -z);
          else shape.lineTo(x, -z);
        });
        const gGeo = new THREE.ShapeGeometry(shape);
        const gMesh = new THREE.Mesh(gGeo, gardenMat);
        gMesh.rotation.x = -Math.PI / 2;
        gMesh.position.y = 0.018;
        worldGroup.add(gMesh);
        disposableGeos.push(gGeo);

        const area = ringAreaAbs(outerXZ);
        const treeCount = Math.min(6, Math.max(1, Math.floor(area / 320)));
        const variants = ['krishnochura', 'raintree', 'palm'] as const;
        const hSeed = hashId(id);
        for (let t = 0; t < treeCount; t++) {
          const pt = outerXZ[(t * 2) % outerXZ.length];
          const tx = cx * 0.55 + pt[0] * 0.45;
          const tz = cz * 0.55 + pt[1] * 0.45;
          const tree = buildBangladeshiTreeMesh(
            variants[(hSeed + t) % variants.length],
            0.95 + ((hSeed + t) % 3) * 0.14
          );
          tree.position.set(tx, 0, tz);
          worldGroup.add(tree);
        }
        continue;
      }

      if (props.building) {
        minimapBuildings.push(outerXZ);
        const area = ringAreaAbs(outerXZ);
        const hSeed = hashId(id);
        const insideCampus = cx > -260 && cx < 430 && cz > 5 && cz < 360;
        const named = CAMPUS_BUILDINGS[id];

        // Named campus buildings use their real floor counts; the rest get a
        // plausible floor count from footprint size and context.
        let info: CampusBuildingInfo;
        if (named) {
          info = named;
        } else if (insideCampus) {
          const floors = area > 950 ? 6 : area > 420 ? 5 : area > 140 ? 3 : 2;
          info = {
            nameBn: 'যবিপ্রবি ভবন',
            nameEn: 'JUST Building',
            kind: area > 420 ? 'academic' : 'generic',
            floors,
            height: floors * 3.2 + 0.8,
            front: 'north',
            landmark: false,
          };
        } else {
          const floors =
            area > 350 ? 4 : area < 55 ? 1 : 2 + (hSeed % 2);
          info = {
            nameBn: props.name || 'ভবন / দোকান',
            nameEn: props.name || 'Building',
            kind: 'generic',
            floors,
            height: floors * 3.1 + 0.6,
            front: 'north',
            landmark: false,
          };
        }
        const height = info.height;
        const labelName = named ? named.nameBn : info.nameBn;

        if (named && named.landmark) {
          pois.push({ name: labelName, x: cx, z: cz, kind: named.kind });
          addLandmarkBillboard(worldGroup, labelName, cx, height + 4.2, cz);
        }

        colliders.push(makeCollider(id, labelName, outerXZ, height, false));

        if (HERO_SKIP_IDS.has(id) || DUPLICATE_FOOTPRINT_IDS.has(id)) {
          continue;
        }

        // The Shaheed Minar is open pillars on a plinth, not a solid block.
        if (info.kind === 'monument') {
          addShaheedMinar(worldGroup, cx, cz, {
            geos: disposableGeos,
            mats: disposableMats,
            texs: disposableTextures,
          });
          continue;
        }

        const shape = new THREE.Shape();
        outerXZ.forEach(([x, z], idx) => {
          if (idx === 0) shape.moveTo(x, -z);
          else shape.lineTo(x, -z);
        });
        for (let hi = 1; hi < ringsLonLat.length; hi++) {
          const holeXZ = ringsLonLat[hi].map(([lon, lat]) => projectLonLat(lon, lat));
          if (holeXZ.length < 3) continue;
          const holePath = new THREE.Path();
          holeXZ.forEach(([x, z], idx) => {
            if (idx === 0) holePath.moveTo(x, -z);
            else holePath.lineTo(x, -z);
          });
          shape.holes.push(holePath);
        }

        // Side-wall UVs: u tiles one 3.6 m structural bay along the wall,
        // v spans the full height so every floor in the facade texture
        // lands on its real floor. Shape space is (x, -z, depth=height).
        const uvGenerator: THREE.UVGenerator = {
          generateTopUV: (_geo, vertices, a, b, c) =>
            [a, b, c].map(
              (i) => new THREE.Vector2(vertices[i * 3] / 14, vertices[i * 3 + 1] / 14)
            ),
          generateSideWallUV: (_geo, vertices, a, b, c, d) =>
            [a, b, c, d].map(
              (i) =>
                new THREE.Vector2(
                  (vertices[i * 3] - vertices[i * 3 + 1]) / 3.6,
                  vertices[i * 3 + 2] / height
                )
            ),
        };

        const wallMat =
          insideCampus || named
            ? facadeMaterial(info)
            : area < 55
              ? shopWallMat
              : bldgWallMats[hSeed % bldgWallMats.length];
        const extGeo = new THREE.ExtrudeGeometry(shape, {
          depth: height,
          bevelEnabled: false,
          steps: 1,
          UVGenerator: uvGenerator,
        });
        const bMesh = new THREE.Mesh(extGeo, [
          roofMaterial(campusRoofColor(info.kind)),
          wallMat,
        ]);
        bMesh.rotation.x = -Math.PI / 2;
        bMesh.position.y = 0;
        worldGroup.add(bMesh);
        disposableGeos.push(extGeo);

        if (insideCampus || named) {
          addCampusBuildingDetails(worldGroup, outerXZ, info, {
            geos: disposableGeos,
            mats: disposableMats,
            texs: disposableTextures,
          });
        }
      }
    }
  }

  // -------------------------------------------------------------------------
  // 3. OVERLAY HERO JUST MAIN GATE + OPPOSITE SHADHINOTA SHOROK SHOPS AT (0,0)
  // -------------------------------------------------------------------------
  // Tangent along Chowgachha Road at (0,0): West = (-0.972, -0.235), North perp = (+0.235, -0.972)
  const heroGroup = buildJustUniversityGate(scene, true);
  scene.remove(heroGroup);
  const heroRotY = Math.atan2(0.235, -0.972); // +2.904 rad
  const gateOffsetSouth = 10.8; // JUST Main Gate sits 10.8m south of Chowgachha Road centerline
  const heroX = -0.235 * gateOffsetSouth;
  const heroZ = 0.972 * gateOffsetSouth;
  heroGroup.rotation.y = heroRotY;
  heroGroup.position.set(heroX, 0, heroZ);
  worldGroup.add(heroGroup);

  // Add exact colliders for JUST Gate pillars & campus boundary wall flanks (leaving both gate driveways open!)
  const addHeroCollider = (localX: number, localZ: number, halfW: number, halfD: number, h: number, label: string) => {
    const c = Math.cos(heroRotY);
    const s = Math.sin(heroRotY);
    const wx = heroX + localX * c + localZ * s;
    const wz = heroZ - localX * s + localZ * c;
    const ring = makeRotatedBoxRing(wx, wz, halfW, halfD, heroRotY);
    colliders.push(makeCollider(`hero_${label}_${localX}`, label, ring, h, false));
  };
  addHeroCollider(-9.8, 0, 1.3, 1.15, 7.6, 'যবিপ্রবি গেট টাওয়ার (বাম)');
  addHeroCollider(-0.8, 0, 1.6, 1.0, 6.4, 'যবিপ্রবি গেট মধ্যম স্তম্ভ');
  addHeroCollider(9.8, 0, 1.45, 1.25, 11.4, 'যবিপ্রবি গেট টাওয়ার (ডান)');
  addHeroCollider(-38, 0.5, 26, 0.65, 3.8, 'যবিপ্রবি ক্যাম্পাস প্রাচীর');
  addHeroCollider(36, 0.5, 25, 0.65, 3.8, 'যবিপ্রবি ক্যাম্পাস প্রাচীর');
  // Hero opposite row shop blocks (local X -55 .. +20, local Z +22)
  addHeroCollider(0, 22, 10, 4.0, 13.5, 'জাস্ট মিনি সুপার শপ / ফুড ভিলেজ');
  addHeroCollider(-24, 22, 14, 4.0, 12.5, 'খন্দকার আরাফাত ফটোস্ট্যাট ভবন');
  addHeroCollider(-48, 22, 11, 4.0, 10.5, 'জান্নাতী ফটোকপি / রুহুল স্টোর');

  // Adamya 71 sculpture in front (north) of the Administrative Building.
  addAdamya71(worldGroup, 78, 182, {
    geos: disposableGeos,
    mats: disposableMats,
    texs: disposableTextures,
  });
  pois.push({ name: 'অদম্য একাত্তর', x: 78, z: 182, kind: 'monument' });

  // Ambient roadside trees along Chowgachha Road outside campus/bazaar
  const treeVariants = ['krishnochura', 'raintree', 'palm'] as const;
  for (let i = 0; i < roadSegments.length; i += 4) {
    const seg = roadSegments[i];
    if (seg.kind === 'service' || seg.length < 14) continue;
    const mx = (seg.ax + seg.bx) * 0.5;
    const mz = (seg.az + seg.bz) * 0.5;
    if (Math.hypot(mx, mz) < 62) continue;
    const side = i % 2 === 0 ? 1 : -1;
    const rx = -seg.tz * side * (seg.halfW + 3.4);
    const rz = seg.tx * side * (seg.halfW + 3.4);
    const tx = mx + rx;
    const tz = mz + rz;
    const blocked = colliders.some(
      (c) => tx >= c.minX - 2 && tx <= c.maxX + 2 && tz >= c.minZ - 2 && tz <= c.maxZ + 2
    );
    if (!blocked) {
      const tree = buildBangladeshiTreeMesh(treeVariants[i % treeVariants.length], 1.0);
      tree.position.set(tx, 0, tz);
      worldGroup.add(tree);
    }
  }

  // Ambottola / JUST Mor directional banner
  const bazaarSignTex = createShopFacadeBannerTexture(
    'আম্বটতলা / যবিপ্রবি মোড়',
    'যশোর-চুড়ামনকাটি · স্বাধীনতা সড়ক',
    '#065f46',
    '#ffffff',
    '#fde047'
  );
  disposableTextures.push(bazaarSignTex);
  addLandmarkBillboard(worldGroup, 'আম্বটতলা বাজার মোড়', 621, 9.5, 138, '#065f46', '#fde047');

  // Surveyed roadside places outside campus, gate -> Ambottola (Google Maps
  // survey 2026-12-22). OSM footprints here are unnamed, so named POIs are
  // placed by chainage/side along Shadhinota Shorok; major ones get
  // billboards, all of them feed minimap/zone names.
  for (const poi of ROADSIDE_POIS) {
    const [px, pz] = roadsidePoiOsmXZ(poi);
    pois.push({ name: poi.name, x: px, z: pz, kind: poi.kind });
    if (poi.billboard) {
      addLandmarkBillboard(worldGroup, poi.name, px, 10.5, pz, '#0f2a1d', '#fef08a');
    }
  }

  // -------------------------------------------------------------------------
  // 4. BUILD CONNECTED ROAD GRAPH FOR OPEN-WORLD AI TRAFFIC
  // -------------------------------------------------------------------------
  const roadNodes: RoadNode[] = [];
  const SNAP_DIST = 2.4;

  const getOrCreateNode = (x: number, z: number): number => {
    for (let i = 0; i < roadNodes.length; i++) {
      if (Math.hypot(roadNodes[i].x - x, roadNodes[i].z - z) <= SNAP_DIST) {
        return i;
      }
    }
    const id = roadNodes.length;
    roadNodes.push({ id, x, z, edges: [] });
    return id;
  };

  for (let i = 0; i < roadSegments.length; i++) {
    const s = roadSegments[i];
    const nA = getOrCreateNode(s.ax, s.az);
    const nB = getOrCreateNode(s.bx, s.bz);
    if (nA !== nB) {
      roadNodes[nA].edges.push({ segIdx: i, dir: 1, nextNodeId: nB });
      roadNodes[nB].edges.push({ segIdx: i, dir: -1, nextNodeId: nA });
    }
  }

  // -------------------------------------------------------------------------
  // 5. SPATIAL HASH GRIDS FOR FAST O(1) ROAD & COLLISION QUERIES
  // -------------------------------------------------------------------------
  const CELL_SIZE = 50;
  const roadGrid = new Map<string, number[]>();
  const colliderGrid = new Map<string, number[]>();

  const addToGrid = (
    grid: Map<string, number[]>,
    minX: number,
    maxX: number,
    minZ: number,
    maxZ: number,
    idx: number
  ) => {
    const cx0 = Math.floor(minX / CELL_SIZE);
    const cx1 = Math.floor(maxX / CELL_SIZE);
    const cz0 = Math.floor(minZ / CELL_SIZE);
    const cz1 = Math.floor(maxZ / CELL_SIZE);
    for (let cx = cx0; cx <= cx1; cx++) {
      for (let cz = cz0; cz <= cz1; cz++) {
        const key = `${cx},${cz}`;
        let bucket = grid.get(key);
        if (!bucket) {
          bucket = [];
          grid.set(key, bucket);
        }
        bucket.push(idx);
      }
    }
  };

  roadSegments.forEach((s, i) => {
    const pad = s.halfW + 6;
    addToGrid(
      roadGrid,
      Math.min(s.ax, s.bx) - pad,
      Math.max(s.ax, s.bx) + pad,
      Math.min(s.az, s.bz) - pad,
      Math.max(s.az, s.bz) + pad,
      i
    );
  });

  colliders.forEach((c, i) => {
    addToGrid(colliderGrid, c.minX - 4, c.maxX + 4, c.minZ - 4, c.maxZ + 4, i);
  });

  const findNearestRoadPoint = (
    x: number,
    z: number,
    allowedKinds?: RoadKind[]
  ): { segIdx: number; t: number; dist: number; projX: number; projZ: number } => {
    const cx = Math.floor(x / CELL_SIZE);
    const cz = Math.floor(z / CELL_SIZE);
    let bestIdx = 0;
    let bestT = 0;
    let bestDist = Infinity;
    let bestPx = x;
    let bestPz = z;

    const checked = new Set<number>();
    for (let ox = -1; ox <= 1; ox++) {
      for (let oz = -1; oz <= 1; oz++) {
        const bucket = roadGrid.get(`${cx + ox},${cz + oz}`);
        if (!bucket) continue;
        for (const idx of bucket) {
          if (checked.has(idx)) continue;
          checked.add(idx);
          const s = roadSegments[idx];
          if (allowedKinds && !allowedKinds.includes(s.kind)) continue;
          const dx = s.bx - s.ax;
          const dz = s.bz - s.az;
          const lenSq = dx * dx + dz * dz;
          const t =
            lenSq > 1e-6
              ? Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / lenSq))
              : 0;
          const px = s.ax + t * dx;
          const pz = s.az + t * dz;
          const d = Math.hypot(x - px, z - pz);
          if (d < bestDist) {
            bestDist = d;
            bestIdx = idx;
            bestT = t;
            bestPx = px;
            bestPz = pz;
          }
        }
      }
    }

    if (!Number.isFinite(bestDist)) {
      for (let idx = 0; idx < roadSegments.length; idx++) {
        const s = roadSegments[idx];
        if (allowedKinds && !allowedKinds.includes(s.kind)) continue;
        const dx = s.bx - s.ax;
        const dz = s.bz - s.az;
        const lenSq = dx * dx + dz * dz;
        const t =
          lenSq > 1e-6
            ? Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / lenSq))
            : 0;
        const px = s.ax + t * dx;
        const pz = s.az + t * dz;
        const d = Math.hypot(x - px, z - pz);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = idx;
          bestT = t;
          bestPx = px;
          bestPz = pz;
        }
      }
    }

    return { segIdx: bestIdx, t: bestT, dist: bestDist, projX: bestPx, projZ: bestPz };
  };

  const queryRoadSurface = (x: number, z: number): RoadSurfaceQuery => {
    const nearest = findNearestRoadPoint(x, z);
    const s = roadSegments[nearest.segIdx];
    if (!s) {
      return {
        onRoad: false,
        dist: 999,
        halfW: ROAD_HALF_W,
        projX: x,
        projZ: z,
        tx: 1,
        tz: 0,
        lateralRight: 0,
        roadName: 'যবিপ্রবি এলাকা',
        roadKind: 'secondary',
      };
    }
    const lateralRight = (x - nearest.projX) * -s.tz + (z - nearest.projZ) * s.tx;
    return {
      onRoad: nearest.dist <= s.halfW + 0.35,
      dist: nearest.dist,
      halfW: s.halfW,
      projX: nearest.projX,
      projZ: nearest.projZ,
      tx: s.tx,
      tz: s.tz,
      lateralRight,
      roadName: s.name,
      roadKind: s.kind,
    };
  };

  const resolveCircleCollision = (
    x: number,
    z: number,
    radius: number
  ): { x: number; z: number; hit: boolean; hitWater: boolean; nx: number; nz: number } => {
    let rx = x;
    let rz = z;
    let hit = false;
    let hitWater = false;
    let outNx = 0;
    let outNz = 0;

    const cx = Math.floor(rx / CELL_SIZE);
    const cz = Math.floor(rz / CELL_SIZE);
    const checked = new Set<number>();

    for (let ox = -1; ox <= 1; ox++) {
      for (let oz = -1; oz <= 1; oz++) {
        const bucket = colliderGrid.get(`${cx + ox},${cz + oz}`);
        if (!bucket) continue;
        for (const idx of bucket) {
          if (checked.has(idx)) continue;
          checked.add(idx);
          const col = colliders[idx];
          if (
            rx < col.minX - radius ||
            rx > col.maxX + radius ||
            rz < col.minZ - radius ||
            rz > col.maxZ + radius
          ) {
            continue;
          }

          let minDist = Infinity;
          let bestCx = rx;
          let bestCz = rz;
          const ring = col.ring;
          for (let i = 0; i < ring.length; i++) {
            const [ax, az] = ring[i];
            const [bx, bz] = ring[(i + 1) % ring.length];
            const dx = bx - ax;
            const dz = bz - az;
            const lenSq = dx * dx + dz * dz;
            if (lenSq < 1e-8) continue;
            const t = Math.max(0, Math.min(1, ((rx - ax) * dx + (rz - az) * dz) / lenSq));
            const px = ax + t * dx;
            const pz = az + t * dz;
            const d = Math.hypot(rx - px, rz - pz);
            if (d < minDist) {
              minDist = d;
              bestCx = px;
              bestCz = pz;
            }
          }

          const inside = pointInRing(rx, rz, ring);
          if (inside || minDist < radius) {
            hit = true;
            if (col.isWater) hitWater = true;
            const vx = rx - bestCx;
            const vz = rz - bestCz;
            const vLen = Math.hypot(vx, vz);
            let nx = vLen > 1e-5 ? vx / vLen : 0;
            let nz = vLen > 1e-5 ? vz / vLen : -1;
            if (inside) {
              nx = -nx;
              nz = -nz;
              rx = bestCx + nx * (radius + 0.08);
              rz = bestCz + nz * (radius + 0.08);
            } else {
              const push = radius - minDist + 0.04;
              rx += nx * push;
              rz += nz * push;
            }
            outNx = nx;
            outNz = nz;
          }
        }
      }
    }

    return { x: rx, z: rz, hit, hitWater, nx: outNx, nz: outNz };
  };

  const getZoneName = (x: number, z: number): string => {
    if (Math.hypot(x, z) < 28) return '🏛️ যবিপ্রবি মেইন গেট (JUST Gate)';
    if (Math.hypot(x - 621, z - 138) < 65) return '🏪 আম্বটতলা বাজার মোড়';
    for (const p of pois) {
      if (Math.hypot(x - p.x, z - p.z) < 42) {
        return `📍 ${p.name}`;
      }
    }
    const surf = queryRoadSurface(x, z);
    if (surf.onRoad) return `🛣️ ${surf.roadName}`;
    if (x > -210 && x < 340 && z > 12 && z < 320) return '🌳 যবিপ্রবি ক্যাম্পাস এলাকা';
    return '🌾 চুড়ামনকাটি / যবিপ্রবি রোড';
  };

  const minimapData: MinimapStaticData = {
    roads: minimapRoads,
    buildings: minimapBuildings,
    waters: minimapWaters,
    playgrounds: minimapPlaygrounds,
    pois,
  };

  return {
    group: worldGroup,
    roadSegments,
    roadNodes,
    colliders,
    pois,
    minimapData,
    queryRoadSurface,
    findNearestRoadPoint,
    resolveCircleCollision,
    getZoneName,
    dispose: () => {
      disposed = true;
      scene.remove(worldGroup);
      disposableGeos.forEach((g) => g.dispose());
      disposableMats.forEach((m) => m.dispose());
      disposableTextures.forEach((t) => t.dispose());
    },
  };
}
