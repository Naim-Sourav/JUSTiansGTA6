import * as THREE from 'three';
import type { TimeOfDayPhase } from './types';

export interface TimeInfoSnapshot {
  phase: TimeOfDayPhase;
  label: string;
  nightFactor: number;
  duskFactor: number;
}

export interface SkyWeatherInputs {
  cloudThreshold: number;
  cloudOpacity: number;
  overcastMix: number;
  heatMix: number;
  windSpeedX: number;
  windSpeedZ: number;
}

interface SkyKeyframe {
  zenith: THREE.Color;
  mid: THREE.Color;
  horizon: THREE.Color;
  fog: THREE.Color;
  sunGlow: THREE.Color;
  cloudLit: THREE.Color;
  cloudShade: THREE.Color;
  cloudThreshold: number;
  cloudOpacity: number;
  starIntensity: number;
  sunHorizonGlow: number;
  moonStrength: number;
  dirColor: THREE.Color;
  dirIntensity: number;
  hemiSky: THREE.Color;
  hemiGround: THREE.Color;
  hemiIntensity: number;
  envIntensity: number;
  fogDensity: number;
  exposure: number;
}

interface SkyStop {
  t: number; // 0..1 on 24h clock (0 = 00:00, 0.25 = 06:00, 0.50 = 12:00, 0.75 = 18:00)
  kf: SkyKeyframe;
}

function makeKeyframe(cfg: {
  zenith: number;
  mid: number;
  horizon: number;
  fog: number;
  sunGlow: number;
  cloudLit: number;
  cloudShade: number;
  cloudThreshold: number;
  cloudOpacity: number;
  starIntensity: number;
  sunHorizonGlow: number;
  moonStrength: number;
  dirColor: number;
  dirIntensity: number;
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  envIntensity: number;
  fogDensity: number;
  exposure: number;
}): SkyKeyframe {
  return {
    zenith: new THREE.Color(cfg.zenith),
    mid: new THREE.Color(cfg.mid),
    horizon: new THREE.Color(cfg.horizon),
    fog: new THREE.Color(cfg.fog),
    sunGlow: new THREE.Color(cfg.sunGlow),
    cloudLit: new THREE.Color(cfg.cloudLit),
    cloudShade: new THREE.Color(cfg.cloudShade),
    cloudThreshold: cfg.cloudThreshold,
    cloudOpacity: cfg.cloudOpacity,
    starIntensity: cfg.starIntensity,
    sunHorizonGlow: cfg.sunHorizonGlow,
    moonStrength: cfg.moonStrength,
    dirColor: new THREE.Color(cfg.dirColor),
    dirIntensity: cfg.dirIntensity,
    hemiSky: new THREE.Color(cfg.hemiSky),
    hemiGround: new THREE.Color(cfg.hemiGround),
    hemiIntensity: cfg.hemiIntensity,
    envIntensity: cfg.envIntensity,
    fogDensity: cfg.fogDensity,
    exposure: cfg.exposure,
  };
}

// Continuous 24-hour Bangladeshi atmospheric keyframes (zero abrupt plateaus)
const KF_NIGHT = makeKeyframe({
  zenith: 0x02050c,
  mid: 0x060c1d,
  horizon: 0x0c152b,
  fog: 0x091020,
  sunGlow: 0x1a2844,
  cloudLit: 0x243658,
  cloudShade: 0x080f1d,
  cloudThreshold: 0.55,
  cloudOpacity: 0.52,
  starIntensity: 1.0,
  sunHorizonGlow: 0.0,
  moonStrength: 1.0,
  dirColor: 0x7ea6e0,
  dirIntensity: 0.065,
  hemiSky: 0x111c36,
  hemiGround: 0x050810,
  hemiIntensity: 0.11,
  envIntensity: 0.045,
  fogDensity: 0.0112,
  exposure: 0.98,
});

const KF_PRE_DAWN = makeKeyframe({
  zenith: 0x0b1630,
  mid: 0x26395f,
  horizon: 0x735b70,
  fog: 0x564c64,
  sunGlow: 0xe38b66,
  cloudLit: 0xb98284,
  cloudShade: 0x2c3450,
  cloudThreshold: 0.52,
  cloudOpacity: 0.68,
  starIntensity: 0.42,
  sunHorizonGlow: 0.45,
  moonStrength: 0.45,
  dirColor: 0xffb38a,
  dirIntensity: 0.24,
  hemiSky: 0x4b5678,
  hemiGround: 0x181b28,
  hemiIntensity: 0.26,
  envIntensity: 0.16,
  fogDensity: 0.0094,
  exposure: 1.0,
});

const KF_SUNRISE = makeKeyframe({
  zenith: 0x2c5c96,
  mid: 0x7aa4cf,
  horizon: 0xf4c496,
  fog: 0xe8c09c,
  sunGlow: 0xffce84,
  cloudLit: 0xffe6cc,
  cloudShade: 0x8498b8,
  cloudThreshold: 0.5,
  cloudOpacity: 0.76,
  starIntensity: 0.03,
  sunHorizonGlow: 0.74,
  moonStrength: 0.1,
  dirColor: 0xffdcb0,
  dirIntensity: 0.88,
  hemiSky: 0xd2dff2,
  hemiGround: 0x454d5a,
  hemiIntensity: 0.56,
  envIntensity: 0.44,
  fogDensity: 0.0078,
  exposure: 1.03,
});

const KF_MORNING = makeKeyframe({
  zenith: 0x2665ab,
  mid: 0x62a2db,
  horizon: 0xcbe1f4,
  fog: 0xcbe1f4,
  sunGlow: 0xfff0c8,
  cloudLit: 0xffffff,
  cloudShade: 0xb8cde0,
  cloudThreshold: 0.5,
  cloudOpacity: 0.8,
  starIntensity: 0.0,
  sunHorizonGlow: 0.22,
  moonStrength: 0.0,
  dirColor: 0xfff3d8,
  dirIntensity: 1.24,
  hemiSky: 0xd8ecff,
  hemiGround: 0x525c68,
  hemiIntensity: 0.68,
  envIntensity: 0.56,
  fogDensity: 0.0062,
  exposure: 1.04,
});

const KF_NOON = makeKeyframe({
  zenith: 0x1d5ca3,
  mid: 0x5396d4,
  horizon: 0xc5def4,
  fog: 0xc5def4,
  sunGlow: 0xfff5d4,
  cloudLit: 0xffffff,
  cloudShade: 0xb7cde0,
  cloudThreshold: 0.5,
  cloudOpacity: 0.78,
  starIntensity: 0.0,
  sunHorizonGlow: 0.12,
  moonStrength: 0.0,
  dirColor: 0xfff6dc,
  dirIntensity: 1.54,
  hemiSky: 0xdcedff,
  hemiGround: 0x56606b,
  hemiIntensity: 0.66,
  envIntensity: 0.54,
  fogDensity: 0.0054,
  exposure: 1.07,
});

const KF_AFTERNOON = makeKeyframe({
  zenith: 0x285e9d,
  mid: 0x6c9ecc,
  horizon: 0xdad4cb,
  fog: 0xd4cec6,
  sunGlow: 0xffdf9e,
  cloudLit: 0xfff4e0,
  cloudShade: 0x9aaec6,
  cloudThreshold: 0.48,
  cloudOpacity: 0.82,
  starIntensity: 0.0,
  sunHorizonGlow: 0.34,
  moonStrength: 0.0,
  dirColor: 0xffe4b8,
  dirIntensity: 1.16,
  hemiSky: 0xd4d9e8,
  hemiGround: 0x4d5159,
  hemiIntensity: 0.6,
  envIntensity: 0.48,
  fogDensity: 0.0064,
  exposure: 1.03,
});

const KF_SUNSET = makeKeyframe({
  zenith: 0x19284c,
  mid: 0x7e4e6c,
  horizon: 0xe37d44,
  fog: 0xc9764e,
  sunGlow: 0xffab54,
  cloudLit: 0xffb175,
  cloudShade: 0x4c3c5c,
  cloudThreshold: 0.47,
  cloudOpacity: 0.84,
  starIntensity: 0.16,
  sunHorizonGlow: 0.94,
  moonStrength: 0.1,
  dirColor: 0xff9b56,
  dirIntensity: 0.62,
  hemiSky: 0xa46c66,
  hemiGround: 0x2a232d,
  hemiIntensity: 0.42,
  envIntensity: 0.3,
  fogDensity: 0.0078,
  exposure: 1.0,
});

const KF_TWILIGHT = makeKeyframe({
  zenith: 0x0a132c,
  mid: 0x2b294a,
  horizon: 0x623b4f,
  fog: 0x3b2d44,
  sunGlow: 0xb95f50,
  cloudLit: 0x7a576d,
  cloudShade: 0x22233b,
  cloudThreshold: 0.51,
  cloudOpacity: 0.72,
  starIntensity: 0.58,
  sunHorizonGlow: 0.42,
  moonStrength: 0.54,
  dirColor: 0xc6887d,
  dirIntensity: 0.19,
  hemiSky: 0x3c3758,
  hemiGround: 0x13131f,
  hemiIntensity: 0.24,
  envIntensity: 0.14,
  fogDensity: 0.0098,
  exposure: 0.99,
});

const SKY_STOPS: SkyStop[] = [
  { t: 0.0, kf: KF_NIGHT },
  { t: 0.19, kf: KF_PRE_DAWN },
  { t: 0.245, kf: KF_SUNRISE },
  { t: 0.33, kf: KF_MORNING },
  { t: 0.5, kf: KF_NOON },
  { t: 0.66, kf: KF_AFTERNOON },
  { t: 0.742, kf: KF_SUNSET },
  { t: 0.792, kf: KF_TWILIGHT },
  { t: 0.85, kf: KF_NIGHT },
  { t: 1.0, kf: KF_NIGHT },
];

function smooth01(x: number): number {
  const c = Math.max(0, Math.min(1, x));
  return c * c * (3 - 2 * c);
}

function lerpNum(a: number, b: number, u: number): number {
  return a + (b - a) * u;
}

function fract(v: number): number {
  return v - Math.floor(v);
}

// Exact JS mirror of GLSL cloud noise so CPU directional light dims in sync with visible clouds crossing the sun
function hash12Js(px: number, py: number): number {
  let x = fract(px * 0.1031);
  let y = fract(py * 0.1031);
  let z = fract(px * 0.1031);
  const d = x * (y + 33.33) + y * (z + 33.33) + z * (x + 33.33);
  x += d;
  y += d;
  z += d;
  return fract((x + y) * z);
}

function valueNoiseJs(px: number, py: number): number {
  const ix = Math.floor(px);
  const iy = Math.floor(py);
  const fx = px - ix;
  const fy = py - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash12Js(ix, iy);
  const b = hash12Js(ix + 1, iy);
  const c = hash12Js(ix, iy + 1);
  const d = hash12Js(ix + 1, iy + 1);
  return lerpNum(lerpNum(a, b, ux), lerpNum(c, d, ux), uy);
}

function cloudFbmJs(px: number, py: number, octaves: number): number {
  let v = 0;
  let a = 0.52;
  let x = px;
  let y = py;
  for (let i = 0; i < octaves; i++) {
    v += a * valueNoiseJs(x, y);
    const nx = (0.8 * x + 0.6 * y) * 2.03 + 17.1;
    const ny = (-0.6 * x + 0.8 * y) * 2.03 + 31.7;
    x = nx;
    y = ny;
    a *= 0.48;
  }
  return v;
}

function sampleCloudAlphaAtDir(
  dir: THREE.Vector3,
  windX: number,
  windY: number,
  threshold: number,
  opacity: number,
  octaves: number
): number {
  if (dir.y <= 0.02) return 0;
  const cpx = dir.x / (dir.y + 0.17);
  const cpz = dir.z / (dir.y + 0.17);
  const baseNoise = cloudFbmJs(cpx * 0.92 + windX, cpz * 0.92 + windY, octaves);
  const fineNoise = valueNoiseJs(cpx * 3.4 - windX * 1.35, cpz * 3.4 - windY * 1.35);
  const rawCloud = lerpNum(baseNoise, fineNoise, 0.22);
  const alpha = smooth01((rawCloud - threshold) / 0.25) * smooth01((dir.y - 0.015) / 0.215);
  return Math.max(0, Math.min(1, alpha * opacity));
}

export function formatClockTime(tRaw: number): string {
  const t = ((tRaw % 1) + 1) % 1;
  const totalMins = Math.floor(t * 1440) % 1440;
  const h24 = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 || 12;
  return `${h12}:${String(mins).padStart(2, '0')} ${period}`;
}

export function getTimePhaseInfo(tRaw: number): TimeInfoSnapshot {
  const t = ((tRaw % 1) + 1) % 1;
  const hours = t * 24;

  // Smooth continuous nightFactor & duskFactor mapped to 24h clock (06:00 sunrise, 18:00 sunset)
  let nightFactor = 0;
  let duskFactor = 0;
  if (hours >= 4.75 && hours < 6.75) {
    const u = (hours - 4.75) / 2.0;
    nightFactor = 1 - smooth01(u);
    duskFactor = Math.sin(u * Math.PI) * 0.72;
  } else if (hours >= 6.75 && hours < 17.0) {
    nightFactor = 0;
    duskFactor = 0;
  } else if (hours >= 17.0 && hours < 19.0) {
    const u = (hours - 17.0) / 2.0;
    nightFactor = smooth01(u);
    duskFactor = Math.sin(u * Math.PI);
  } else {
    nightFactor = 1;
    duskFactor = 0;
  }

  let phase: TimeOfDayPhase;
  let label: string;
  if (hours >= 5.0 && hours < 8.0) {
    phase = 'dawn';
    label = 'সকাল';
  } else if (hours >= 8.0 && hours < 11.5) {
    phase = 'day';
    label = 'সকাল';
  } else if (hours >= 11.5 && hours < 15.5) {
    phase = 'day';
    label = 'দুপুর';
  } else if (hours >= 15.5 && hours < 17.25) {
    phase = 'day';
    label = 'বিকাল';
  } else if (hours >= 17.25 && hours < 19.25) {
    phase = 'dusk';
    label = 'সন্ধ্যা';
  } else {
    phase = 'night';
    label = 'রাত';
  }

  return { phase, label, nightFactor, duskFactor };
}

export interface SkyUpdateOutput {
  fogColor: THREE.Color;
  fogDensity: number;
  dirPos: THREE.Vector3;
  dirColor: THREE.Color;
  dirIntensity: number;
  hemiSky: THREE.Color;
  hemiGround: THREE.Color;
  hemiIntensity: number;
  envIntensity: number;
  exposure: number;
  nightFactor: number;
  duskFactor: number;
  sunOcclusion: number;
  sunElevation: number;
  sunShadowActive: boolean;
}

export interface SkySystem {
  mesh: THREE.Mesh;
  update: (
    dayTime: number,
    nowSec: number,
    dt: number,
    loadSheddingActive: boolean,
    moonVisibility?: number,
    moonPhaseBias?: number,
    weather?: SkyWeatherInputs
  ) => SkyUpdateOutput;
  syncToCamera: (camPos: THREE.Vector3, nowSec: number) => void;
  dispose: () => void;
}

const SKY_VERTEX_SHADER = /* glsl */ `
  varying vec3 vWorldDir;
  void main() {
    vWorldDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

function buildSkyFragmentShader(cloudOctaves: number): string {
  return /* glsl */ `
  uniform vec3 uZenithColor;
  uniform vec3 uMidColor;
  uniform vec3 uHorizonColor;
  uniform vec3 uSunGlowColor;
  uniform vec3 uSunDir;
  uniform float uSunHorizonGlow;
  uniform float uSunOcclusion;
  uniform float uOvercastMix;
  uniform float uHeatMix;
  uniform vec3 uMoonDir;
  uniform float uMoonStrength;
  uniform float uMoonPhaseBias;
  uniform vec3 uCloudLitColor;
  uniform vec3 uCloudShadeColor;
  uniform float uCloudThreshold;
  uniform float uCloudOpacity;
  uniform vec2 uWindOffset;
  uniform float uStarIntensity;
  uniform float uTime;

  varying vec3 vWorldDir;

  float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  vec2 hash22(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.xx + p3.yz) * p3.zy);
  }

  float valueNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = hash12(i);
    float b = hash12(i + vec2(1.0, 0.0));
    float c = hash12(i + vec2(0.0, 1.0));
    float d = hash12(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  float cloudFbm(vec2 p) {
    float v = 0.0;
    float a = 0.52;
    mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
    for (int i = 0; i < ${cloudOctaves}; i++) {
      v += a * valueNoise(p);
      p = rot * p * 2.03 + vec2(17.1, 31.7);
      a *= 0.48;
    }
    return v;
  }

  float starLayer(vec2 uv, float scale, float densityCut, float radiusScale) {
    vec2 gv = uv * scale;
    vec2 id = floor(gv);
    vec2 f = fract(gv) - 0.5;
    vec2 rnd = hash22(id);
    float exists = step(densityCut, rnd.x);
    vec2 offset = (rnd - 0.5) * 0.62;
    float dist = length(f - offset);
    float radius = (0.045 + 0.055 * rnd.y) * radiusScale;
    float star = smoothstep(radius, 0.0, dist) * exists;
    float twinkle = 0.68 + 0.32 * sin(uTime * (1.4 + rnd.y * 2.6) + rnd.x * 62.83);
    return star * twinkle * (0.45 + 0.55 * rnd.y);
  }

  void main() {
    vec3 dir = normalize(vWorldDir);
    float h = clamp(dir.y, 0.0, 1.0);

    // Three-stop atmospheric vertical gradient
    float lowerCurve = smoothstep(0.0, 0.28, h);
    float upperCurve = smoothstep(0.20, 0.88, h);
    vec3 sky = mix(uHorizonColor, uMidColor, lowerCurve);
    sky = mix(sky, uZenithColor, upperCurve);

    // Warm horizon azimuth scattering during sunrise, sunset & intense afternoon heat
    vec2 horizDir = normalize(dir.xz + vec2(0.0001, 0.0));
    vec2 horizSun = normalize(uSunDir.xz + vec2(0.0001, 0.0));
    float azimuthAlign = max(dot(horizDir, horizSun), 0.0);
    float horizonBand = exp(-h * 6.2) * smoothstep(-0.04, 0.06, dir.y);
    float clearFactor = 1.0 - uOvercastMix * 0.82;
    sky += uSunGlowColor * (pow(azimuthAlign, 2.6) * horizonBand * uSunHorizonGlow * 0.62 * clearFactor);

    // Solar Mie scattering halo + crisp sun disc (dims naturally behind passing clouds)
    float sunVis = smoothstep(-0.04, 0.05, uSunDir.y) * smoothstep(-0.02, 0.025, dir.y);
    float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
    float sunClear = 1.0 - clamp(uSunOcclusion, 0.0, 0.94);
    float heatBoost = 1.0 + uHeatMix * 0.55;
    vec3 sunGlow = uSunGlowColor * (
      pow(sunDot, 8.0) * (0.28 + uHeatMix * 0.18) +
      pow(sunDot, 48.0) * (0.52 + uHeatMix * 0.28)
    ) * mix(0.24, 1.0, sunClear) * heatBoost;
    float sunDisc = smoothstep(0.9991, 0.99955, sunDot) * (1.0 - uOvercastMix * 0.92);
    sky += (sunGlow + vec3(1.52, 1.44, 1.26) * heatBoost * sunDisc) * sunVis;

    // Procedural twinkling starfield (zenith-projected, zero pole pinching)
    if (uStarIntensity > 0.005 && dir.y > 0.015) {
      vec2 starUv = dir.xz / (dir.y + 0.36);
      float stars = 0.0;
      stars += starLayer(starUv, 24.0, 0.78, 1.0);
      stars += starLayer(starUv + vec2(11.3, 5.7), 44.0, 0.84, 0.78) * 0.72;
      float starFade = smoothstep(0.02, 0.28, dir.y);
      float moonGlareDim = 1.0 - smoothstep(0.992, 0.9996, max(dot(dir, uMoonDir), 0.0)) * uMoonStrength * 0.85;
      sky += vec3(0.84, 0.91, 1.0) * stars * uStarIntensity * starFade * moonGlareDim;
    }

    // Small, flat 2D celestial Moon high in the sky with minimal light scatter
    if (uMoonStrength > 0.01 && dir.y > -0.02) {
      vec3 mDir = normalize(uMoonDir);
      float moonVis = smoothstep(-0.02, 0.06, mDir.y) * smoothstep(-0.015, 0.025, dir.y);
      float moonDot = max(dot(dir, mDir), 0.0);
      vec3 moonHalo = vec3(0.58, 0.74, 0.96) * (pow(moonDot, 90.0) * 0.03 + pow(moonDot, 420.0) * 0.09);

      vec3 mRight = normalize(cross(vec3(0.0, 1.0, 0.0), mDir));
      vec3 mUp = cross(mDir, mRight);
      vec2 mUv = vec2(dot(dir, mRight), dot(dir, mUp)) / 0.013;
      float r2 = dot(mUv, mUv);
      float outerDisc = (1.0 - smoothstep(0.82, 1.0, r2)) * step(0.0, moonDot);

      float phaseT = clamp((uMoonPhaseBias + 0.25) / 1.0, 0.0, 1.0);
      vec2 shadowCenter = mix(vec2(-0.54, 0.16), vec2(-2.25, 0.28), phaseT);
      float phaseMask = smoothstep(0.86, 1.02, length(mUv - shadowCenter));

      float moonAlpha = outerDisc * phaseMask * uMoonStrength * moonVis;
      float mare = 0.90 + 0.10 * valueNoise(mUv * 3.2 + vec2(3.1, 1.7));
      vec3 moonBody = vec3(0.91, 0.94, 0.99) * 0.78 * mare;

      sky += moonHalo * uMoonStrength * moonVis;
      sky = mix(sky, moonBody, moonAlpha);
    }

    // Drifting multi-octave clouds synchronized with solar occlusion
    if (dir.y > 0.01) {
      vec2 cloudPos = dir.xz / (dir.y + 0.17);
      float baseNoise = cloudFbm(cloudPos * 0.92 + uWindOffset);
      float fineNoise = valueNoise(cloudPos * 3.4 - uWindOffset * 1.35);
      float rawCloud = mix(baseNoise, fineNoise, 0.22);

      float cloudAlpha = smoothstep(uCloudThreshold, uCloudThreshold + 0.25, rawCloud);
      cloudAlpha *= smoothstep(0.015, 0.23, dir.y);

      vec2 sunStep = normalize(uSunDir.xz + vec2(0.001, 0.001)) * 0.095;
      float sunProbe = valueNoise(cloudPos * 0.92 + uWindOffset + sunStep);
      float litFrac = clamp(0.56 + (rawCloud - sunProbe) * 2.6, 0.0, 1.0);

      vec3 cloudCol = mix(uCloudShadeColor, uCloudLitColor, litFrac);
      float silverLining = pow(sunDot, 10.0) * sunVis * (1.0 - cloudAlpha * 0.45) * mix(1.0, 0.38, uOvercastMix);
      cloudCol += uSunGlowColor * silverLining * 0.56;

      sky = mix(sky, cloudCol, clamp(cloudAlpha * uCloudOpacity, 0.0, 0.98));
    }

    gl_FragColor = vec4(sky, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
  `;
}

export function createSkySystem(isSoftwareGl: boolean): SkySystem {
  const cloudOctaves = isSoftwareGl ? 3 : 4;
  const geo = new THREE.SphereGeometry(195, isSoftwareGl ? 24 : 36, isSoftwareGl ? 14 : 20);

  const uniforms = {
    uZenithColor: { value: KF_NOON.zenith.clone() },
    uMidColor: { value: KF_NOON.mid.clone() },
    uHorizonColor: { value: KF_NOON.horizon.clone() },
    uSunGlowColor: { value: KF_NOON.sunGlow.clone() },
    uSunDir: { value: new THREE.Vector3(0.05, 0.85, -0.52).normalize() },
    uSunHorizonGlow: { value: KF_NOON.sunHorizonGlow },
    uSunOcclusion: { value: 0 },
    uOvercastMix: { value: 0 },
    uHeatMix: { value: 0 },
    uMoonDir: { value: new THREE.Vector3(0.2, 0.24, -0.92).normalize() },
    uMoonStrength: { value: KF_NOON.moonStrength },
    uMoonPhaseBias: { value: 0.72 },
    uCloudLitColor: { value: KF_NOON.cloudLit.clone() },
    uCloudShadeColor: { value: KF_NOON.cloudShade.clone() },
    uCloudThreshold: { value: KF_NOON.cloudThreshold },
    uCloudOpacity: { value: KF_NOON.cloudOpacity },
    uWindOffset: { value: new THREE.Vector2(0, 0) },
    uStarIntensity: { value: KF_NOON.starIntensity },
    uTime: { value: 0 },
  };

  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: SKY_VERTEX_SHADER,
    fragmentShader: buildSkyFragmentShader(cloudOctaves),
    side: THREE.BackSide,
    depthWrite: false,
    depthTest: false,
    fog: false,
    toneMapped: true,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = -100;

  // Pre-allocated output buffers (zero GC per frame)
  const out: SkyUpdateOutput = {
    fogColor: KF_NOON.fog.clone(),
    fogDensity: KF_NOON.fogDensity,
    dirPos: new THREE.Vector3(10, 40, -24),
    dirColor: KF_NOON.dirColor.clone(),
    dirIntensity: KF_NOON.dirIntensity,
    hemiSky: KF_NOON.hemiSky.clone(),
    hemiGround: KF_NOON.hemiGround.clone(),
    hemiIntensity: KF_NOON.hemiIntensity,
    envIntensity: KF_NOON.envIntensity,
    exposure: KF_NOON.exposure,
    nightFactor: 0,
    duskFactor: 0,
    sunOcclusion: 0,
    sunElevation: 0.85,
    sunShadowActive: true,
  };

  const sunDirTmp = new THREE.Vector3();
  const moonDirTmp = new THREE.Vector3();
  const overcastDayZenith = new THREE.Color(0x6c7a89);
  const overcastDayMid = new THREE.Color(0x8896a4);
  const overcastDayHorizon = new THREE.Color(0xa6b2be);
  const overcastCloudLit = new THREE.Color(0xbcc5cf);
  const overcastCloudShade = new THREE.Color(0x6f7c8a);
  const overcastNightCol = new THREE.Color(0x060a12);
  const overcastDirCol = new THREE.Color(0xcdd6e0);
  const heatDirCol = new THREE.Color(0xffe9b0);
  const heatHorizonCol = new THREE.Color(0xedd7b2);

  let windX = 1.4;
  let windY = 0.7;
  let smoothedOcclusion = 0;

  function blendFromKeyframes(a: SkyKeyframe, b: SkyKeyframe, u: number): void {
    uniforms.uZenithColor.value.copy(a.zenith).lerp(b.zenith, u);
    uniforms.uMidColor.value.copy(a.mid).lerp(b.mid, u);
    uniforms.uHorizonColor.value.copy(a.horizon).lerp(b.horizon, u);
    uniforms.uSunGlowColor.value.copy(a.sunGlow).lerp(b.sunGlow, u);
    uniforms.uCloudLitColor.value.copy(a.cloudLit).lerp(b.cloudLit, u);
    uniforms.uCloudShadeColor.value.copy(a.cloudShade).lerp(b.cloudShade, u);

    uniforms.uCloudThreshold.value = lerpNum(a.cloudThreshold, b.cloudThreshold, u);
    uniforms.uCloudOpacity.value = lerpNum(a.cloudOpacity, b.cloudOpacity, u);
    uniforms.uStarIntensity.value = lerpNum(a.starIntensity, b.starIntensity, u);
    uniforms.uSunHorizonGlow.value = lerpNum(a.sunHorizonGlow, b.sunHorizonGlow, u);
    uniforms.uMoonStrength.value = lerpNum(a.moonStrength, b.moonStrength, u);

    out.fogColor.copy(a.fog).lerp(b.fog, u);
    out.fogDensity = lerpNum(a.fogDensity, b.fogDensity, u);
    out.dirColor.copy(a.dirColor).lerp(b.dirColor, u);
    out.dirIntensity = lerpNum(a.dirIntensity, b.dirIntensity, u);
    out.hemiSky.copy(a.hemiSky).lerp(b.hemiSky, u);
    out.hemiGround.copy(a.hemiGround).lerp(b.hemiGround, u);
    out.hemiIntensity = lerpNum(a.hemiIntensity, b.hemiIntensity, u);
    out.envIntensity = lerpNum(a.envIntensity, b.envIntensity, u);
    out.exposure = lerpNum(a.exposure, b.exposure, u);
  }

  function update(
    dayTimeRaw: number,
    nowSec: number,
    dt: number,
    loadSheddingActive: boolean,
    moonVisibility = 1,
    moonPhaseBias = 0.72,
    weather?: SkyWeatherInputs
  ): SkyUpdateOutput {
    const t = ((dayTimeRaw % 1) + 1) % 1;
    uniforms.uTime.value = nowSec;

    // Continuous smooth interpolation across all 24h atmospheric stops
    for (let i = 0; i < SKY_STOPS.length - 1; i++) {
      const s0 = SKY_STOPS[i];
      const s1 = SKY_STOPS[i + 1];
      if (t >= s0.t && t <= s1.t) {
        const span = Math.max(0.0001, s1.t - s0.t);
        blendFromKeyframes(s0.kf, s1.kf, smooth01((t - s0.t) / span));
        break;
      }
    }

    // Continuous 24h solar/lunar orbital arc: sunrise at 0.25 (6 AM), zenith at 0.50 (12 PM), sunset at 0.75 (6 PM)
    const sunTheta = (t - 0.25) * Math.PI * 2;
    sunDirTmp
      .set(Math.cos(sunTheta) * 0.86, Math.sin(sunTheta) * 0.84, -0.52)
      .normalize();
    uniforms.uSunDir.value.copy(sunDirTmp);
    out.sunElevation = sunDirTmp.y;

    // Small Moon positioned high in the upper sky during nighttime hours
    const moonTheta = sunTheta + Math.PI;
    const moonSin = Math.sin(moonTheta);
    const moonArcY = moonSin >= 0 ? Math.pow(moonSin, 0.55) * 0.244 : moonSin * 0.244;
    moonDirTmp
      .set(Math.cos(moonTheta) * 0.44 + 0.16, moonArcY, -0.92)
      .normalize();
    uniforms.uMoonDir.value.copy(moonDirTmp);
    uniforms.uMoonStrength.value *= moonVisibility;
    uniforms.uMoonPhaseBias.value = moonPhaseBias;

    const timeInfo = getTimePhaseInfo(t);
    out.nightFactor = timeInfo.nightFactor;
    out.duskFactor = timeInfo.duskFactor;

    // Weather cloud drift, solar occlusion, overcast & heatwave modulation
    const wxSpeed = weather?.windSpeedX ?? 0.015;
    const wzSpeed = weather?.windSpeedZ ?? 0.0055;
    windX += Math.max(0, dt) * wxSpeed;
    windY += Math.max(0, dt) * wzSpeed;
    uniforms.uWindOffset.value.set(windX, windY);

    const overcastMix = Math.max(0, Math.min(1, weather?.overcastMix ?? 0));
    const heatMix = Math.max(0, Math.min(1, (weather?.heatMix ?? 0) * (1 - timeInfo.nightFactor)));

    const cloudThreshold = weather
      ? weather.cloudThreshold
      : uniforms.uCloudThreshold.value;
    const cloudOpacity = weather
      ? lerpNum(weather.cloudOpacity, Math.min(0.68, weather.cloudOpacity), timeInfo.nightFactor)
      : uniforms.uCloudOpacity.value;

    uniforms.uCloudThreshold.value = cloudThreshold;
    uniforms.uCloudOpacity.value = cloudOpacity;
    uniforms.uOvercastMix.value = overcastMix;
    uniforms.uHeatMix.value = heatMix;

    // Sample exact cloud cover sitting in front of the sun so road sunlight dims & brightens dynamically
    const rawSunCloud =
      sunDirTmp.y > 0.03
        ? sampleCloudAlphaAtDir(sunDirTmp, windX, windY, cloudThreshold, cloudOpacity, cloudOctaves)
        : 0;
    const targetOcc = Math.max(overcastMix * 0.9, rawSunCloud * 0.94);
    const occAlpha = dt > 0 ? Math.min(1, dt * 2.4) : 1;
    smoothedOcclusion += (targetOcc - smoothedOcclusion) * occAlpha;
    uniforms.uSunOcclusion.value = smoothedOcclusion;
    out.sunOcclusion = smoothedOcclusion;

    const dayPresence = 1 - timeInfo.nightFactor;

    if (overcastMix > 0.005) {
      const ovDay = overcastMix * dayPresence;
      uniforms.uZenithColor.value.lerp(overcastDayZenith, ovDay * 0.85);
      uniforms.uMidColor.value.lerp(overcastDayMid, ovDay * 0.85);
      uniforms.uHorizonColor.value.lerp(overcastDayHorizon, ovDay * 0.85);
      uniforms.uCloudLitColor.value.lerp(overcastCloudLit, ovDay * 0.85);
      uniforms.uCloudShadeColor.value.lerp(overcastCloudShade, ovDay * 0.85);
      out.fogColor.lerp(overcastDayHorizon, ovDay * 0.78);
      if (timeInfo.nightFactor > 0.1) {
        out.fogColor.lerp(overcastNightCol, overcastMix * timeInfo.nightFactor * 0.45);
      }
      uniforms.uStarIntensity.value *= 1 - overcastMix * 0.92;
      uniforms.uMoonStrength.value *= 1 - overcastMix * 0.88;
      out.fogDensity += overcastMix * 0.0018;
      out.envIntensity *= 1 - overcastMix * 0.28;
    }

    // Apply passing-cloud shadow & overcast dimming onto directional sunlight
    if (dayPresence > 0.02) {
      const sunClearDim = 1 - smoothedOcclusion * 0.72;
      const overcastDim = 1 - overcastMix * 0.48;
      out.dirIntensity *= sunClearDim * overcastDim;
      out.dirColor.lerp(overcastDirCol, smoothedOcclusion * 0.48);
      out.hemiIntensity *= 1 - smoothedOcclusion * 0.14;
      out.exposure -= smoothedOcclusion * 0.05;
    }

    // Apply intense heatwave midday sun boost
    if (heatMix > 0.005) {
      out.dirIntensity *= 1 + heatMix * 0.34;
      out.dirColor.lerp(heatDirCol, heatMix * 0.45);
      uniforms.uHorizonColor.value.lerp(heatHorizonCol, heatMix * 0.36);
      out.fogColor.lerp(heatHorizonCol, heatMix * 0.3);
      out.exposure += heatMix * 0.07;
      out.fogDensity += heatMix * 0.0006;
    }

    // On moonless nights keep moonlight dimmer so stars stand out
    if (timeInfo.nightFactor > 0.5) {
      const moonDim = 0.52 + 0.48 * moonVisibility;
      out.dirIntensity *= moonDim;
    }

    // Directional light smoothly hands off from Sun to Moon without flipping below ground
    if (timeInfo.nightFactor <= 0.5) {
      out.dirPos.set(
        sunDirTmp.x * 46,
        Math.max(11, sunDirTmp.y * 52),
        sunDirTmp.z * 46
      );
    } else {
      out.dirPos.set(
        moonDirTmp.x * 44,
        Math.max(18, moonDirTmp.y * 48),
        moonDirTmp.z * 44
      );
    }

    out.sunShadowActive =
      timeInfo.nightFactor < 0.42 &&
      sunDirTmp.y > 0.08 &&
      overcastMix < 0.74 &&
      out.dirIntensity > 0.36;

    if (loadSheddingActive) {
      out.fogDensity += 0.0026;
      out.hemiIntensity *= 0.62;
      out.dirIntensity *= 0.72;
      out.envIntensity *= 0.65;
    }

    return out;
  }

  function syncToCamera(camPos: THREE.Vector3, nowSec: number): void {
    mesh.position.copy(camPos);
    uniforms.uTime.value = nowSec;
  }

  function dispose(): void {
    geo.dispose();
    mat.dispose();
  }

  return { mesh, update, syncToCamera, dispose };
}
