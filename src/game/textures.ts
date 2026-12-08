import * as THREE from 'three';

let maxAnisotropy = 1;
const cachedPaintScrapeTex: Record<number, THREE.CanvasTexture> = {};
const cachedCrackTexVariants: Record<number, THREE.CanvasTexture> = {};
const cachedShatterTexVariants: Record<string, THREE.CanvasTexture> = {};
const cachedHoleAlphaVariants: Record<string, THREE.CanvasTexture> = {};
let cachedSolidWhiteAlphaTex: THREE.CanvasTexture | null = null;
const cachedGrilleTex: Record<string, THREE.CanvasTexture> = {};
let cachedCarHeadlightTex: THREE.CanvasTexture | null = null;
let cachedCarTaillightTex: THREE.CanvasTexture | null = null;
const cachedPlateTex: Record<string, THREE.CanvasTexture> = {};
const cachedInteriorTex: Record<string, THREE.CanvasTexture> = {};

export function setTextureAnisotropy(val: number): void {
  maxAnisotropy = Math.max(1, val);
}

function finalizeColorTexture(canvas: HTMLCanvasElement, repeatX = 1, repeatY = 1): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  return tex;
}

const staticEnvTexCache: Record<string, THREE.CanvasTexture> = {};

export function createPatchedAsphaltTexture(): THREE.CanvasTexture {
  const W = 1024;
  const H = 1024;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d')!;

  let seed = 4918273 >>> 0;
  const rand = (): number => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  // Sun-bleached Shadhinota Shorok warm grey-taupe chip-seal asphalt (no white lines or center dashes)
  ctx.fillStyle = '#75726a';
  ctx.fillRect(0, 0, W, H);

  // Natural road crown & sandy-dusty outer shoulder fade
  const crownGrad = ctx.createLinearGradient(0, 0, W, 0);
  crownGrad.addColorStop(0, '#8d8576');
  crownGrad.addColorStop(0.06, '#7a776f');
  crownGrad.addColorStop(0.28, '#716e66');
  crownGrad.addColorStop(0.5, '#76736b');
  crownGrad.addColorStop(0.72, '#716e66');
  crownGrad.addColorStop(0.94, '#7a776f');
  crownGrad.addColorStop(1, '#8d8576');
  ctx.fillStyle = crownGrad;
  ctx.fillRect(0, 0, W, H);

  // Subtle weathered dark bitumen/tar repair patches (seamless vertically)
  const drawWrappedPatch = (cx: number, cy: number, rx: number, ry: number, rot: number, alpha: number) => {
    for (const dy of [-H, 0, H]) {
      const py = cy + dy;
      if (py + ry < -30 || py - ry > H + 30) continue;
      ctx.save();
      ctx.translate(cx, py);
      ctx.rotate(rot);
      const pg = ctx.createRadialGradient(0, 0, rx * 0.25, 0, 0, Math.max(rx, ry));
      pg.addColorStop(0, `rgba(74, 72, 68, ${alpha.toFixed(3)})`);
      pg.addColorStop(0.65, `rgba(82, 80, 75, ${(alpha * 0.65).toFixed(3)})`);
      pg.addColorStop(1, 'rgba(82, 80, 75, 0)');
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  };
  for (let i = 0; i < 24; i++) {
    drawWrappedPatch(
      70 + rand() * (W - 140),
      rand() * H,
      26 + rand() * 58,
      46 + rand() * 115,
      (rand() - 0.5) * 0.35,
      0.11 + rand() * 0.14
    );
  }

  // Gentle longitudinal tire-track wear paths (natural vehicle polish)
  const drawLaneWear = (centerX: number, halfWidth: number, peakAlpha: number) => {
    const g = ctx.createLinearGradient(centerX - halfWidth, 0, centerX + halfWidth, 0);
    g.addColorStop(0, 'rgba(66, 65, 61, 0)');
    g.addColorStop(0.35, `rgba(66, 65, 61, ${(peakAlpha * 0.72).toFixed(3)})`);
    g.addColorStop(0.5, `rgba(60, 59, 55, ${peakAlpha.toFixed(3)})`);
    g.addColorStop(0.65, `rgba(66, 65, 61, ${(peakAlpha * 0.72).toFixed(3)})`);
    g.addColorStop(1, 'rgba(66, 65, 61, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(centerX - halfWidth, 0, halfWidth * 2, H);
  };
  drawLaneWear(W * 0.24, W * 0.085, 0.14);
  drawLaneWear(W * 0.39, W * 0.075, 0.11);
  drawLaneWear(W * 0.61, W * 0.075, 0.11);
  drawLaneWear(W * 0.76, W * 0.085, 0.14);

  // Subtle fine hairline asphalt cracks (sun-aged road weathering, seamless vertically)
  ctx.lineCap = 'round';
  for (let cIdx = 0; cIdx < 28; cIdx++) {
    let x = 64 + rand() * (W - 128);
    let y = rand() * H;
    const steps = 6 + Math.floor(rand() * 10);
    const baseAlpha = 0.16 + rand() * 0.18;
    ctx.strokeStyle = `rgba(48, 47, 44, ${baseAlpha.toFixed(2)})`;
    ctx.lineWidth = 0.8 + rand() * 0.9;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let s = 0; s < steps; s++) {
      x += (rand() - 0.5) * 18;
      y += 8 + rand() * 16;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
    if (y > H) {
      ctx.beginPath();
      ctx.moveTo(x, y - H - steps * 12);
      ctx.lineTo(x, y - H);
      ctx.stroke();
    }
  }

  // Dense multi-scale crushed stone-chip aggregate grain (real chip-seal road texture)
  for (let i = 0; i < 34000; i++) {
    const px = rand() * W;
    const py = rand() * H;
    const t = rand();
    if (t < 0.32) {
      // Sun-bleached pale gravel chips
      const v = 136 + Math.floor(rand() * 28);
      ctx.fillStyle = `rgba(${v}, ${v - 2}, ${v - 7}, 0.32)`;
    } else if (t < 0.66) {
      // Dark crushed stone chips
      const v = 74 + Math.floor(rand() * 22);
      ctx.fillStyle = `rgba(${v}, ${v - 1}, ${v - 4}, 0.30)`;
    } else {
      // Warm mid grey-taupe chips
      const v = 108 + Math.floor(rand() * 22);
      ctx.fillStyle = `rgba(${v}, ${v - 2}, ${v - 6}, 0.25)`;
    }
    const sz = rand() < 0.68 ? 1.4 : rand() < 0.92 ? 2.1 : 2.8;
    ctx.fillRect(px, py, sz, sz);
  }

  // Weathered, peeling off-white painted side borders & broken center divider dashes
  const drawPeelingLineSegment = (
    centerX: number,
    lineW: number,
    yStart: number,
    yEnd: number,
    baseOpacity: number,
    phaseSeed: number
  ) => {
    const segLen = yEnd - yStart;
    if (segLen <= 0) return;

    // 1. Faint sun-bleached ghost base of old road paint
    for (let y = yStart; y < yEnd; y += 3) {
      const tNorm = (y / H) * Math.PI * 2;
      const wearWave =
        0.52 +
        0.26 * Math.sin(tNorm * 3 + phaseSeed) +
        0.22 * Math.cos(tNorm * 7 + phaseSeed * 1.7);
      if (wearWave < 0.14) continue; // completely worn away stretch

      const endFade =
        y - yStart < 8
          ? Math.max(0.25, (y - yStart) / 8)
          : yEnd - y < 8
            ? Math.max(0.25, (yEnd - y) / 8)
            : 1;
      const wJitter = lineW * (0.76 + 0.28 * wearWave);
      const xOff = Math.sin(tNorm * 5 + phaseSeed) * 1.2;
      const a = baseOpacity * (0.28 + 0.42 * wearWave) * endFade;
      ctx.fillStyle = `rgba(222, 218, 206, ${a.toFixed(3)})`;
      ctx.fillRect(centerX - wJitter * 0.5 + xOff, y, wJitter, 3.2);
    }

    // 2. Remaining intact & flaking thick paint islands with jagged chipped edges
    const chipCount = Math.max(8, Math.floor(segLen * 0.42));
    for (let i = 0; i < chipCount; i++) {
      const py = yStart + rand() * Math.max(1, segLen - 4);
      const tNorm = (py / H) * Math.PI * 2;
      const keepProb =
        0.48 +
        0.28 * Math.sin(tNorm * 3 + phaseSeed) +
        0.2 * Math.cos(tNorm * 11 + phaseSeed * 2.1);
      if (rand() > keepProb) continue;

      const pw = lineW * (0.32 + rand() * 0.64);
      const ph = 3 + rand() * 14;
      const px = centerX + (rand() - 0.5) * (lineW * 0.52) - pw * 0.5;
      const endFade =
        py - yStart < 6 || yEnd - (py + ph) < 6 ? 0.62 : 1.0;
      const tone = 224 + Math.floor(rand() * 20);
      const pa = baseOpacity * (0.48 + rand() * 0.44) * endFade;
      ctx.fillStyle = `rgba(${tone}, ${tone - 3}, ${tone - 11}, ${pa.toFixed(3)})`;
      ctx.fillRect(px, py, pw, ph);
    }

    // 3. Asphalt stone & tar peel-through voids breaking up the paint surface
    const peelCount = Math.max(10, Math.floor(segLen * 0.55));
    for (let i = 0; i < peelCount; i++) {
      const py = yStart + rand() * segLen;
      const px = centerX + (rand() - 0.5) * (lineW * 1.08);
      const rx = 1.2 + rand() * (lineW * 0.34);
      const ry = 1.6 + rand() * 7.5;
      const darkTone = 96 + Math.floor(rand() * 26);
      ctx.fillStyle = `rgba(${darkTone}, ${darkTone - 2}, ${darkTone - 6}, ${(0.45 + rand() * 0.42).toFixed(2)})`;
      ctx.fillRect(px - rx * 0.5, py - ry * 0.5, rx, ry);
    }
  };

  // Both roadside edge borders (continuous along road, heavily peeled & weathered)
  drawPeelingLineSegment(56, 13.5, 0, H, 0.72, 0.8);
  drawPeelingLineSegment(W - 56, 13.5, 0, H, 0.72, 3.1);

  // Center broken divider dashes (2 dashes per 17.5m tile, peeled & tire-scuffed)
  const dashPeriod = H / 2;
  const dashLen = dashPeriod * 0.5;
  for (let d = 0; d < 2; d++) {
    const dStart = d * dashPeriod + dashPeriod * 0.14;
    drawPeelingLineSegment(W * 0.5, 16, dStart, dStart + dashLen, 0.76, 1.4 + d * 2.3);
  }

  // Natural organic sandy-dust drift along both asphalt outer shoulders (0..38px & W-38..W)
  const pLeft = rand() * Math.PI * 2;
  const pRight = rand() * Math.PI * 2;
  for (let y = 0; y < H; y += 2) {
    const t = (y / H) * Math.PI * 2;
    const wL = 20 + Math.sin(t * 2 + pLeft) * 8 + Math.cos(t * 5 + 0.7) * 4 + rand() * 4;
    const wR = 20 + Math.cos(t * 2 + pRight) * 8 + Math.sin(t * 5 + 1.3) * 4 + rand() * 4;

    const gL = ctx.createLinearGradient(0, y, wL + 22, y);
    gL.addColorStop(0, '#b7a589');
    gL.addColorStop(0.45, 'rgba(179, 161, 134, 0.72)');
    gL.addColorStop(1, 'rgba(117, 114, 106, 0)');
    ctx.fillStyle = gL;
    ctx.fillRect(0, y, wL + 22, 2.5);

    const gR = ctx.createLinearGradient(W, y, W - wR - 22, y);
    gR.addColorStop(0, '#b7a589');
    gR.addColorStop(0.45, 'rgba(179, 161, 134, 0.72)');
    gR.addColorStop(1, 'rgba(117, 114, 106, 0)');
    ctx.fillStyle = gR;
    ctx.fillRect(W - wR - 22, y, wR + 22, 2.5);
  }

  return finalizeColorTexture(c, 1, 24);
}

export function createBrickFootpathTexture(variant = 0): THREE.CanvasTexture {
  const W = 512;
  const H = 1024;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d')!;

  // Deterministic PRNG per shoulder side so left & right shoulders look genuinely distinct
  let seed = (variant === 0 ? 183741 : 729157) >>> 0;
  const rand = (): number => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  // Base warm sun-baked sandy soil
  ctx.fillStyle = '#bca78a';
  ctx.fillRect(0, 0, W, H);

  // Side-aware horizontal profile: asphalt meets u=1 on left shoulder (variant=0) and u=0 on right shoulder (variant=1)
  const asphaltOnRight = variant === 0;
  const edgeGrad = ctx.createLinearGradient(asphaltOnRight ? W : 0, 0, asphaltOnRight ? 0 : W, 0);
  edgeGrad.addColorStop(0, 'rgba(154, 138, 114, 0.38)');
  edgeGrad.addColorStop(0.28, 'rgba(202, 184, 155, 0.14)');
  edgeGrad.addColorStop(0.75, 'rgba(138, 116, 86, 0.10)');
  edgeGrad.addColorStop(1, 'rgba(104, 110, 74, 0.34)');
  ctx.fillStyle = edgeGrad;
  ctx.fillRect(0, 0, W, H);

  // Seamless vertical wrap helper for soft organic dirt/sand patches
  const drawWrappedEllipse = (
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    rot: number,
    color: string
  ) => {
    for (const dy of [-H, 0, H]) {
      const py = cy + dy;
      if (py + ry < -20 || py - ry > H + 20) continue;
      ctx.save();
      ctx.translate(cx, py);
      ctx.rotate(rot);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  };

  // Layer 1: Large irregular earth/silt/brick-dust patches (breaks up long-distance tiling)
  const patchPalette = [
    'rgba(214, 196, 166, 0.22)', // sun-bleached pale sand
    'rgba(164, 138, 104, 0.24)', // compacted brown silt
    'rgba(142, 118, 88, 0.19)',  // damp earth dip
    'rgba(176, 126, 98, 0.16)',  // crushed brick-dust pocket (Bangladeshi roadside)
    'rgba(196, 178, 148, 0.20)', // warm dry dust drift
  ];
  for (let i = 0; i < 95; i++) {
    const cx = rand() * W;
    const cy = rand() * H;
    const rx = 28 + rand() * 76;
    const ry = 42 + rand() * 130;
    const rot = (rand() - 0.5) * 0.65;
    drawWrappedEllipse(cx, cy, rx, ry, rot, patchPalette[i % patchPalette.length]);
  }

  // Layer 2: Organic wandering wheel/foot ruts (never straight bars; fade & drift smoothly)
  const phase1 = rand() * Math.PI * 2;
  const phase2 = rand() * Math.PI * 2;
  for (let y = 0; y < H; y += 8) {
    const t = (y / H) * Math.PI * 2;
    const alphaMod1 = 0.5 + 0.5 * Math.sin(t * 2 + phase1);
    const alphaMod2 = 0.5 + 0.5 * Math.cos(t * 3 + phase2);
    const xBase1 = asphaltOnRight ? W * 0.72 : W * 0.28;
    const xBase2 = asphaltOnRight ? W * 0.44 : W * 0.56;
    const x1 = xBase1 + Math.sin(t + phase1) * 16 + Math.cos(t * 2) * 7;
    const x2 = xBase2 + Math.cos(t + phase2) * 20 + Math.sin(t * 3) * 8;

    ctx.fillStyle = `rgba(136, 118, 94, ${(0.08 + alphaMod1 * 0.11).toFixed(3)})`;
    ctx.fillRect(x1 - 14, y, 28, 10);
    ctx.fillStyle = `rgba(154, 136, 110, ${(0.06 + alphaMod2 * 0.09).toFixed(3)})`;
    ctx.fillRect(x2 - 11, y, 22, 10);
  }

  // Layer 3: Medium gravel & pebble clusters scattered non-uniformly
  for (let cIdx = 0; cIdx < 54; cIdx++) {
    const gx = rand() * W;
    const gy = rand() * H;
    const count = 8 + Math.floor(rand() * 14);
    const spread = 18 + rand() * 34;
    for (let k = 0; k < count; k++) {
      const px = (gx + (rand() - 0.5) * spread + W) % W;
      const py = (gy + (rand() - 0.5) * spread * 1.4 + H) % H;
      const sz = 2 + Math.floor(rand() * 5);
      const tone = rand();
      ctx.fillStyle =
        tone < 0.35
          ? 'rgba(110, 96, 78, 0.48)'
          : tone < 0.7
            ? 'rgba(222, 206, 180, 0.42)'
            : 'rgba(158, 106, 82, 0.38)';
      ctx.fillRect(px, py, sz, Math.max(2, sz - 1));
    }
  }

  // Layer 4: Fine multi-tone sand grain across entire canvas
  for (let i = 0; i < 4200; i++) {
    const px = rand() * W;
    const py = rand() * H;
    const shade = rand();
    ctx.fillStyle =
      shade < 0.28
        ? 'rgba(132, 114, 88, 0.28)'
        : shade < 0.58
          ? 'rgba(218, 202, 174, 0.26)'
          : shade < 0.84
            ? 'rgba(162, 142, 114, 0.22)'
            : 'rgba(102, 88, 68, 0.24)';
    const sz = rand() < 0.75 ? 2 : 3;
    ctx.fillRect(px, py, sz, sz);
  }

  // Layer 5: Sparse dry roadside grass wisps & earthy flecks near the outer edge
  for (let i = 0; i < 190; i++) {
    const edgeOffset = Math.pow(rand(), 1.8) * (W * 0.34);
    const px = asphaltOnRight ? edgeOffset : W - edgeOffset;
    const py = rand() * H;
    ctx.fillStyle =
      i % 3 === 0
        ? 'rgba(92, 114, 56, 0.42)'
        : i % 3 === 1
          ? 'rgba(128, 134, 72, 0.36)'
          : 'rgba(86, 76, 58, 0.38)';
    ctx.fillRect(px, py, 2 + Math.floor(rand() * 5), 2 + Math.floor(rand() * 4));
  }

  return finalizeColorTexture(c, 1, 5);
}

export function createRoadsideGrassVergeTexture(repeatX = 4, repeatY = 1): THREE.CanvasTexture {
  const key = `grass_verge_${repeatX}_${repeatY}`;
  if (staticEnvTexCache[key]) return staticEnvTexCache[key];
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 512, 256);

  // Organic grassy mat along fence edge (v=0) tapering unevenly into sandy verge (v=1)
  for (let x = 0; x < 512; x += 4) {
    const wave =
      Math.sin(x * 0.045) * 18 + Math.cos(x * 0.11) * 12 + Math.sin(x * 0.23) * 7;
    const edgeY = Math.max(118, Math.min(234, 178 + wave));
    const grad = ctx.createLinearGradient(0, 0, 0, edgeY);
    grad.addColorStop(0, '#366f24');
    grad.addColorStop(0.55, '#48872f');
    grad.addColorStop(0.85, 'rgba(84, 136, 48, 0.88)');
    grad.addColorStop(1, 'rgba(96, 138, 56, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(x, 0, 5, edgeY);
  }

  // Earthy weed soil & dry grass stipple near base
  for (let i = 0; i < 1600; i++) {
    const gx = (i * 73) % 512;
    const maxY = 165 + Math.sin(gx * 0.045) * 18 + Math.cos(gx * 0.11) * 12;
    const gy = (i * 41) % Math.max(40, Math.floor(maxY));
    const kind = i % 5;
    ctx.fillStyle =
      kind === 0
        ? '#2a5a1b'
        : kind === 1
          ? '#5ca336'
          : kind === 2
            ? '#74b342'
            : kind === 3
              ? 'rgba(138, 118, 82, 0.65)'
              : '#3e7a28';
    ctx.fillRect(gx, gy, 3 + (i % 4), 4 + (i % 5));
  }

  // Scattered wild white clover / dry leaf flecks & occasional tiny wildflowers
  for (let i = 0; i < 65; i++) {
    const fx = (i * 97 + 19) % 508;
    const fy = 18 + ((i * 53) % 145);
    ctx.fillStyle = i % 7 === 0 ? '#facc15' : i % 11 === 0 ? '#f87171' : 'rgba(241, 245, 249, 0.55)';
    ctx.fillRect(fx, fy, 3, 3);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(repeatX, repeatY);
  staticEnvTexCache[key] = tex;
  return tex;
}

export function createShopSignTexture(text: string, bgColor: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, 256, 64);
  ctx.strokeStyle = '#ffd000';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 252, 60);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px "Hind Siliguri", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 128, 34);
  return finalizeColorTexture(c);
}

export function drawJustLogoOnCtx(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number): void {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.lineWidth = Math.max(1.5, r * 0.08);
  ctx.strokeStyle = '#111827';
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.92, 0.12 * Math.PI, 0.88 * Math.PI);
  ctx.lineWidth = r * 0.22;
  ctx.strokeStyle = '#dc2626';
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.72, 0.18 * Math.PI, 0.82 * Math.PI);
  ctx.fillStyle = '#166534';
  ctx.fill();

  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.ellipse(cx, cy - r * 0.44, r * 0.1, r * 0.18, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#facc15';
  ctx.fillRect(cx - r * 0.24, cy - r * 0.22, r * 0.48, r * 0.22);

  ctx.strokeStyle = '#65a30d';
  ctx.lineWidth = Math.max(1, r * 0.05);
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.58, cy + r * 0.08);
  ctx.lineTo(cx + r * 0.58, cy + r * 0.08);
  ctx.stroke();

  ctx.fillStyle = '#78350f';
  ctx.fillRect(cx - r * 0.34, cy + r * 0.14, r * 0.08, r * 0.28);
  ctx.strokeStyle = '#1f2937';
  ctx.lineWidth = Math.max(1, r * 0.04);
  ctx.beginPath();
  ctx.arc(cx + r * 0.28, cy + r * 0.24, r * 0.14, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

export function createJustBlueBusSideTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#06a7e2';
  ctx.fillRect(0, 0, 1024, 256);

  ctx.strokeStyle = 'rgba(0, 60, 95, 0.25)';
  ctx.lineWidth = 3;
  ctx.strokeRect(10, 12, 1004, 234);

  ctx.fillStyle = '#d4c34a';
  ctx.beginPath();
  ctx.moveTo(0, 126);
  ctx.lineTo(995, 126);
  ctx.lineTo(1024, 158);
  ctx.lineTo(0, 158);
  ctx.closePath();
  ctx.fill();

  drawJustLogoOnCtx(ctx, 290, 68, 42);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 44px "Hind Siliguri", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('যশোর বিজ্ঞান ও প্রযুক্তি বিশ্ববিদ্যালয়', 348, 70);

  return finalizeColorTexture(c);
}

export function createJustBlueBusWindshieldTexture(busName: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 384;
  const ctx = c.getContext('2d')!;

  const g = ctx.createLinearGradient(0, 0, 0, 384);
  g.addColorStop(0, 'rgba(15, 39, 54, 0.84)');
  g.addColorStop(0.35, 'rgba(30, 58, 76, 0.56)');
  g.addColorStop(1, 'rgba(17, 24, 39, 0.64)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 384);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 31px "Hind Siliguri", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('যশোর বিজ্ঞান ও প্রযুক্তি বিশ্ববিদ্যালয়', 256, 46);

  ctx.fillStyle = '#e0f2fe';
  ctx.font = 'bold 36px "Hind Siliguri", sans-serif';
  ctx.fillText(busName, 256, 98);

  drawJustLogoOnCtx(ctx, 412, 104, 34);

  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(348, 318, 115, 34);
  ctx.fillStyle = '#1e293b';
  ctx.font = 'bold 16px "Hind Siliguri", sans-serif';
  ctx.fillText('যশোর - ক্যাম্পাস', 405, 336);

  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(118, 376);
  ctx.lineTo(242, 205);
  ctx.moveTo(394, 376);
  ctx.lineTo(270, 205);
  ctx.stroke();

  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 14;
  ctx.strokeRect(7, 7, 498, 370);

  return finalizeColorTexture(c);
}

export function createJustDoubleDeckerSideTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#b91c1c';
  ctx.fillRect(0, 0, 1024, 512);

  ctx.clearRect(28, 22, 968, 118);
  ctx.strokeStyle = '#991b1b';
  ctx.lineWidth = 8;
  ctx.strokeRect(28, 22, 968, 118);
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 7;
  for (let x = 28; x <= 996; x += 96) {
    ctx.beginPath();
    ctx.moveTo(x, 22);
    ctx.lineTo(x, 140);
    ctx.stroke();
  }

  ctx.fillStyle = '#146c43';
  ctx.fillRect(0, 152, 1024, 34);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 62px "Fredoka", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('BRTC', 485, 226);

  ctx.clearRect(150, 268, 720, 110);
  ctx.strokeStyle = '#991b1b';
  ctx.lineWidth = 8;
  ctx.strokeRect(150, 268, 720, 110);
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 7;
  for (let x = 150; x <= 870; x += 90) {
    ctx.beginPath();
    ctx.moveTo(x, 268);
    ctx.lineTo(x, 378);
    ctx.stroke();
  }

  ctx.fillStyle = '#146c43';
  ctx.fillRect(0, 392, 1024, 34);

  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(210, 412, 95, 16);
  ctx.fillRect(420, 412, 65, 16);
  ctx.fillRect(545, 412, 65, 16);

  return finalizeColorTexture(c);
}

export function createJustDoubleDeckerBoardTexture(busName: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 160;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#c23626';
  ctx.fillRect(0, 0, 512, 160);

  ctx.fillStyle = '#1e293b';
  ctx.fillRect(64, 12, 384, 30);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 17px "Hind Siliguri", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('যশোর বিজ্ঞান ও প্রযুক্তি বিশ্ববিদ্যালয়', 256, 27);

  ctx.fillStyle = '#eab308';
  ctx.fillRect(56, 52, 400, 92);
  ctx.strokeStyle = '#14532d';
  ctx.lineWidth = 6;
  ctx.strokeRect(56, 52, 400, 92);

  drawJustLogoOnCtx(ctx, 104, 98, 30);
  drawJustLogoOnCtx(ctx, 408, 98, 30);

  ctx.fillStyle = '#b91c1c';
  ctx.font = 'bold 54px "Hind Siliguri", sans-serif';
  ctx.fillText(busName, 256, 102);

  return finalizeColorTexture(c);
}

const cachedGaraiTex: Record<string, THREE.CanvasTexture> = {};

function getGaraiOperatorTag(busName: string): { top: string; side: string; code: string } {
  const upper = busName.toUpperCase();
  if (upper.includes('SUHAIL')) {
    return { top: 'SUHAIL', side: 'SUHAIL', code: 'SUHAIL-2026' };
  }
  if (upper.includes('SUNDARBAN')) {
    return { top: 'SUNDARBAN', side: 'Sundarban', code: 'S.E-2026' };
  }
  if (upper.includes('SPECIAL') || busName.includes('স্পেশাল')) {
    return { top: 'A.S.B', side: 'A.S.B SPECIAL', code: 'A.S.B-2026' };
  }
  return { top: 'A.S.B', side: 'A.S.B', code: 'A.S.B-2026' };
}

function drawGaraiRoundLogo(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number
): void {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = '#facc15';
  ctx.fill();
  ctx.lineWidth = Math.max(2, r * 0.14);
  ctx.strokeStyle = '#dc2626';
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.78, Math.PI * 0.08, Math.PI * 0.92);
  ctx.strokeStyle = '#0b3b9c';
  ctx.lineWidth = Math.max(1.5, r * 0.1);
  ctx.stroke();

  ctx.fillStyle = '#0b3b9c';
  ctx.font = `bold ${Math.round(r * 0.62)}px "Hind Siliguri", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('গড়াই', cx, cy + r * 0.04);
  ctx.restore();
}

export function createLocalBusSideTexture(
  busName: string,
  side: 'left' | 'right' = 'left'
): THREE.CanvasTexture {
  const op = getGaraiOperatorTag(busName);
  const key = `garai_side_${op.top}_${side}`;
  if (cachedGaraiTex[key]) return cachedGaraiTex[key];

  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const isLeft = side === 'left';

  // Pearl white upper waist band + deep cobalt blue lower skirt
  ctx.fillStyle = '#f4f7fb';
  ctx.fillRect(0, 0, 1024, 256);

  ctx.fillStyle = '#0b3b9c';
  ctx.beginPath();
  if (isLeft) {
    // Left side: x=0 is FRONT, x=1024 is REAR
    ctx.moveTo(0, 34);
    ctx.quadraticCurveTo(105, 58, 225, 122);
    ctx.lineTo(1024, 122);
    ctx.lineTo(1024, 256);
    ctx.lineTo(0, 256);
  } else {
    // Right side: x=0 is REAR, x=1024 is FRONT
    ctx.moveTo(0, 122);
    ctx.lineTo(799, 122);
    ctx.quadraticCurveTo(919, 58, 1024, 34);
    ctx.lineTo(1024, 256);
    ctx.lineTo(0, 256);
  }
  ctx.closePath();
  ctx.fill();

  // Subtle deeper blue rocker skirt shadow along very bottom
  ctx.fillStyle = '#072b75';
  ctx.fillRect(0, 234, 1024, 22);

  // Crisp red-orange pinstripe separating white & blue
  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = 4;
  ctx.beginPath();
  if (isLeft) {
    ctx.moveTo(0, 34);
    ctx.quadraticCurveTo(105, 58, 225, 122);
    ctx.lineTo(1024, 122);
  } else {
    ctx.moveTo(0, 122);
    ctx.lineTo(799, 122);
    ctx.quadraticCurveTo(919, 58, 1024, 34);
  }
  ctx.stroke();

  // Vertical aluminum body panel seam ribs
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.14)';
  ctx.lineWidth = 2;
  for (let px = 128; px < 1024; px += 128) {
    ctx.beginPath();
    ctx.moveTo(px, 6);
    ctx.lineTo(px, 246);
    ctx.stroke();
  }

  // Wheel arch cutouts (front wheel @ z=-2.45 -> ~198px from front; rear wheel @ z=+2.25 -> ~224px from rear)
  const frontWheelX = isLeft ? 198 : 826;
  const rearWheelX = isLeft ? 800 : 224;
  [frontWheelX, rearWheelX].forEach((wx) => {
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(wx, 256, 70, Math.PI, 0);
    ctx.fill();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(wx, 256, 71, Math.PI * 1.02, -0.02);
    ctx.stroke();
  });

  // Amber side reflector lamps along lower blue skirt
  ctx.fillStyle = '#f59e0b';
  [120, 420, 620, 910].forEach((lx) => {
    ctx.fillRect(lx - 8, 214, 16, 6);
  });

  // Rear quarter blue/red/white oval roundel straddling white/blue border
  const roundelX = isLeft ? 912 : 112;
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(roundelX, 122, 22, 40, 0, Math.PI, Math.PI * 2);
  ctx.fillStyle = '#0b3b9c';
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(roundelX, 122, 22, 40, 0, 0, Math.PI);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.strokeStyle = '#0b3b9c';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(roundelX, 122, 22, 40, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(roundelX - 21, 117, 42, 10);
  ctx.restore();

  // Rear lower skirt gold/yellow HINO AK1J SERIES lettering (like images 2 & 4)
  ctx.fillStyle = '#facc15';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(op.top, roundelX, 184);
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText('HINO AK1J SERIES', roundelX, 206);

  // Middle white waist: "গড়াই পরিবহন" + Operator + route + yellow Garai round crest
  const logoX = isLeft ? 310 : 720;
  const textCenterX = isLeft ? 560 : 464;
  drawGaraiRoundLogo(ctx, logoX, 64, 28);

  // Red "গড়াই" script + blue "পরিবহন"
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#dc2626';
  ctx.font = 'italic bold 58px "Hind Siliguri", sans-serif';
  ctx.fillText('গড়াই', textCenterX - 96, 58);

  ctx.fillStyle = '#0b3b9c';
  ctx.font = 'bold 17px "Hind Siliguri", sans-serif';
  ctx.fillText('পরিবহন', textCenterX - 30, 82);

  // Operator title + route box
  ctx.fillStyle = op.top === 'SUHAIL' ? '#dc2626' : '#0b3b9c';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.fillText(op.side, textCenterX + 106, 50);

  ctx.fillStyle = '#0b3b9c';
  ctx.font = 'bold 18px "Hind Siliguri", sans-serif';
  ctx.fillText('খুলনা-কুষ্টিয়া-পাবনা', textCenterX + 106, 86);

  const tex = finalizeColorTexture(c);
  cachedGaraiTex[key] = tex;
  return tex;
}

export function createLocalBusWindshieldTexture(busName: string): THREE.CanvasTexture {
  const op = getGaraiOperatorTag(busName);
  const key = `garai_windshield_${op.top}`;
  if (cachedGaraiTex[key]) return cachedGaraiTex[key];

  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 384;
  const ctx = c.getContext('2d')!;

  const g = ctx.createLinearGradient(0, 0, 0, 384);
  g.addColorStop(0, 'rgba(9, 17, 34, 0.84)');
  g.addColorStop(0.45, 'rgba(18, 32, 54, 0.38)');
  g.addColorStop(1, 'rgba(10, 18, 32, 0.56)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 384);

  // Blue sun-visor top band
  ctx.fillStyle = '#0b3b9c';
  ctx.fillRect(10, 10, 492, 26);

  // Bold yellow block operator letters at top of glass ("A.S.B" / "SUHAIL")
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 58px Georgia, serif';
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#111827';
  ctx.strokeText(op.top, 256, 72);
  ctx.fillStyle = '#facc15';
  ctx.fillText(op.top, 256, 72);

  // Large white Bengali "গড়াই" below yellow letters
  ctx.font = 'italic bold 66px "Hind Siliguri", sans-serif';
  ctx.lineWidth = 6;
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.72)';
  ctx.strokeText('গড়াই', 184, 140);
  ctx.fillStyle = '#ffffff';
  ctx.fillText('গড়াই', 184, 140);

  // Circular Garai crest on passenger side + yellow Kushtia-Khulna-Pabna route text
  drawGaraiRoundLogo(ctx, 376, 140, 34);
  ctx.font = 'bold 24px "Hind Siliguri", sans-serif';
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.85)';
  ctx.strokeText('কুষ্টিয়া-খুলনা', 376, 198);
  ctx.fillStyle = '#fde047';
  ctx.fillText('কুষ্টিয়া-খুলনা', 376, 198);
  ctx.strokeText('পাবনা', 376, 224);
  ctx.fillText('পাবনা', 376, 224);

  // Small lower corner permit/sticker decals (like image 3)
  ctx.fillStyle = '#facc15';
  ctx.fillRect(28, 332, 42, 22);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(436, 336, 44, 18);

  // Twin bottom-mounted parallel windshield wipers
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(156, 372);
  ctx.lineTo(244, 212);
  ctx.moveTo(398, 372);
  ctx.lineTo(298, 208);
  ctx.stroke();

  // Black rubber windshield gasket border
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 14;
  ctx.strokeRect(7, 7, 498, 370);

  const tex = finalizeColorTexture(c);
  cachedGaraiTex[key] = tex;
  return tex;
}

export function createLocalBusFrontMaskTexture(busName: string): THREE.CanvasTexture {
  const op = getGaraiOperatorTag(busName);
  const key = `garai_front_${op.top}`;
  if (cachedGaraiTex[key]) return cachedGaraiTex[key];

  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  // Pearl white upper mask
  ctx.fillStyle = '#f4f7fb';
  ctx.fillRect(0, 0, 512, 256);

  // Iconic deep cobalt blue V/gullwing bumper contour sweeping up under headlights
  ctx.fillStyle = '#0b3b9c';
  ctx.beginPath();
  ctx.moveTo(0, 128);
  ctx.lineTo(132, 166);
  ctx.lineTo(176, 196);
  ctx.lineTo(336, 196);
  ctx.lineTo(380, 166);
  ctx.lineTo(512, 128);
  ctx.lineTo(512, 256);
  ctx.lineTo(0, 256);
  ctx.closePath();
  ctx.fill();

  // White fog-lamp pocket frames inside blue bumper corners
  ctx.strokeStyle = '#f4f7fb';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(18, 152);
  ctx.lineTo(120, 178);
  ctx.lineTo(108, 224);
  ctx.lineTo(16, 216);
  ctx.closePath();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(494, 152);
  ctx.lineTo(392, 178);
  ctx.lineTo(404, 224);
  ctx.lineTo(496, 216);
  ctx.closePath();
  ctx.stroke();

  // Left cursive "Have a Nice Tour" & code ("A.S.B-2026")
  ctx.fillStyle = '#15803d';
  ctx.font = 'italic bold 19px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('Have a Nice Tour', 18, 36);
  ctx.fillStyle = '#0b3b9c';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText(op.code, 22, 58);

  // Right bold black "HINO"
  ctx.fillStyle = '#111827';
  ctx.font = 'italic bold 26px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('HINO', 492, 42);

  // Center winged chrome Hino emblem
  ctx.fillStyle = '#cbd5e1';
  ctx.beginPath();
  ctx.moveTo(192, 34);
  ctx.lineTo(256, 52);
  ctx.lineTo(320, 34);
  ctx.lineTo(298, 56);
  ctx.lineTo(256, 62);
  ctx.lineTo(214, 56);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.ellipse(256, 48, 16, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  // Upper & lower trapezoidal dark slatted grilles
  [
    { y: 74, h: 60, topW: 168, botW: 140 },
    { y: 152, h: 48, topW: 138, botW: 118 },
  ].forEach((gr) => {
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.moveTo(256 - gr.topW * 0.5, gr.y);
    ctx.lineTo(256 + gr.topW * 0.5, gr.y);
    ctx.lineTo(256 + gr.botW * 0.5, gr.y + gr.h);
    ctx.lineTo(256 - gr.botW * 0.5, gr.y + gr.h);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 4;
    ctx.stroke();

    // Horizontal chrome slats
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 2;
    for (let sy = gr.y + 12; sy < gr.y + gr.h - 6; sy += 12) {
      ctx.beginPath();
      ctx.moveTo(256 - gr.botW * 0.44, sy);
      ctx.lineTo(256 + gr.botW * 0.44, sy);
      ctx.stroke();
    }

    // Center Hino 'H' ring badge
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(256, gr.y + gr.h * 0.5, 16, 12, 0, 0, Math.PI * 2);
    ctx.stroke();
  });

  // Green Bangladeshi commercial number plate at bottom center
  ctx.fillStyle = '#15803d';
  ctx.fillRect(216, 212, 80, 26);
  ctx.strokeStyle = '#dcfce7';
  ctx.lineWidth = 2;
  ctx.strokeRect(216, 212, 80, 26);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px "Hind Siliguri", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('যশোর-ব-১১', 256, 226);

  const tex = finalizeColorTexture(c);
  cachedGaraiTex[key] = tex;
  return tex;
}

export function createLocalBusRearGlassTexture(): THREE.CanvasTexture {
  const key = 'garai_rear_glass';
  if (cachedGaraiTex[key]) return cachedGaraiTex[key];

  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 192;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = 'rgba(10, 16, 28, 0.90)';
  ctx.fillRect(0, 0, 512, 192);

  // Far-left circular sticker
  ctx.fillStyle = 'rgba(226, 232, 240, 0.85)';
  ctx.beginPath();
  ctx.arc(54, 72, 32, 0, Math.PI * 2);
  ctx.fill();

  // Large light-blue/white "গড়াই"
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#e0f2fe';
  ctx.font = 'italic bold 78px "Hind Siliguri", sans-serif';
  ctx.fillText('গড়াই', 208, 76);

  // Right-side "কুষ্টিয়া / খুলনা"
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 34px "Hind Siliguri", sans-serif';
  ctx.fillText('কুষ্টিয়া', 418, 56);
  ctx.fillText('খুলনা', 418, 102);

  // Center bottom Hino lettering
  ctx.fillStyle = 'rgba(226, 232, 240, 0.72)';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('HINO', 256, 168);

  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, 502, 182);

  const tex = finalizeColorTexture(c);
  cachedGaraiTex[key] = tex;
  return tex;
}

export function createLocalBusRearBodyTexture(): THREE.CanvasTexture {
  const key = 'garai_rear_body';
  if (cachedGaraiTex[key]) return cachedGaraiTex[key];

  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 320;
  const ctx = c.getContext('2d')!;

  // White upper deck + deep cobalt blue lower rear bumper
  ctx.fillStyle = '#f4f7fb';
  ctx.fillRect(0, 0, 512, 194);
  ctx.fillStyle = '#0b3b9c';
  ctx.fillRect(0, 194, 512, 126);

  // 3-left + 3-right round chrome-ringed marker lights under rear glass
  [36, 68, 100, 412, 444, 476].forEach((mx, idx) => {
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.arc(mx, 22, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = idx === 1 || idx === 4 ? '#f8fafc' : idx === 0 || idx === 5 ? '#dc2626' : '#f59e0b';
    ctx.beginPath();
    ctx.arc(mx, 22, 6, 0, Math.PI * 2);
    ctx.fill();
  });

  // Route banner text "খুলনা-কুষ্টিয়া-পাবনা"
  ctx.fillStyle = '#0b3b9c';
  ctx.font = 'bold 26px "Hind Siliguri", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('খুলনা-কুষ্টিয়া-পাবনা', 256, 52);

  // Molded trapezoidal rear engine-hood ribs
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(94, 184);
  ctx.lineTo(132, 74);
  ctx.lineTo(380, 74);
  ctx.lineTo(418, 184);
  ctx.stroke();

  ctx.fillStyle = 'rgba(148, 163, 184, 0.25)';
  for (let ry = 94; ry <= 170; ry += 18) {
    ctx.fillRect(142, ry, 228, 5);
  }

  // Huge red Bengali "গড়াই" across the rear engine lid
  ctx.fillStyle = '#dc2626';
  ctx.font = 'italic bold 82px "Hind Siliguri", sans-serif';
  ctx.fillText('গড়াই', 256, 134);

  // Thin red horizontal trim line
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(0, 190, 512, 7);

  // Sculpted blue bumper recessed plate & vertical white side accents
  ctx.fillStyle = '#072b75';
  ctx.fillRect(128, 226, 256, 62);
  ctx.strokeStyle = '#1d4ed8';
  ctx.lineWidth = 3;
  ctx.strokeRect(128, 226, 256, 62);

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(46, 232, 10, 74);
  ctx.fillRect(456, 232, 10, 74);

  // Green commercial rear number plate
  ctx.fillStyle = '#15803d';
  ctx.fillRect(216, 244, 80, 26);
  ctx.strokeStyle = '#dcfce7';
  ctx.lineWidth = 2;
  ctx.strokeRect(216, 244, 80, 26);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px "Hind Siliguri", sans-serif';
  ctx.fillText('যশোর-ব-১১', 256, 258);

  const tex = finalizeColorTexture(c);
  cachedGaraiTex[key] = tex;
  return tex;
}

export function createRickshawHoodTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#b91c1c';
  ctx.fillRect(0, 0, 256, 256);

  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      const cx = 32 + col * 64;
      const cy = 32 + row * 64;

      ctx.fillStyle = '#fde047';
      for (let p = 0; p < 8; p++) {
        const ang = (p / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.ellipse(
          cx + Math.cos(ang) * 14,
          cy + Math.sin(ang) * 14,
          7,
          4,
          ang,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }

      ctx.fillStyle = '#16a34a';
      ctx.beginPath();
      ctx.arc(cx, cy, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const trim = ['#facc15', '#22c55e', '#3b82f6', '#ec4899'];
  for (let i = 0; i < 16; i++) {
    ctx.fillStyle = trim[i % trim.length];
    ctx.fillRect(i * 16, 0, 16, 12);
    ctx.fillRect(i * 16, 244, 16, 12);
  }

  return finalizeColorTexture(c);
}

export function createRickshawBackArtTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#111827';
  ctx.fillRect(0, 0, 256, 52);
  ctx.fillStyle = '#facc15';
  ctx.font = 'bold 28px "Hind Siliguri", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('বাপের রাস্তা', 128, 36);

  ctx.fillStyle = '#fdba74';
  ctx.fillRect(0, 52, 256, 98);
  [78, 178].forEach((cx, i) => {
    ctx.fillStyle = i === 0 ? '#dc2626' : '#db2777';
    ctx.fillRect(cx - 24, 108, 48, 42);
    ctx.fillStyle = '#c88c60';
    ctx.beginPath();
    ctx.arc(cx, 88, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#111';
    ctx.beginPath();
    ctx.arc(cx, 84, 18, Math.PI, Math.PI * 2);
    ctx.fill();
  });
  ctx.fillStyle = '#dc2626';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('♥', 128, 106);

  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 150, 256, 106);
  ctx.strokeStyle = '#16a34a';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 154, 248, 98);

  ctx.fillStyle = '#dc2626';
  ctx.font = 'bold 38px "Hind Siliguri", sans-serif';
  ctx.fillText('সুপারহিট!', 128, 210);

  const fringe = ['#ef4444', '#facc15', '#22c55e', '#3b82f6', '#ec4899'];
  for (let i = 0; i < 16; i++) {
    ctx.fillStyle = fringe[i % fringe.length];
    ctx.fillRect(i * 16, 240, 16, 16);
  }

  return finalizeColorTexture(c);
}

export function createDarkMarbleTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#1e242c';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 24; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(62, 74, 88, 0.25)' : 'rgba(15, 18, 24, 0.35)';
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 40 + Math.random() * 60, 25 + Math.random() * 45);
  }
  ctx.strokeStyle = 'rgba(220, 230, 240, 0.24)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 14; i++) {
    let x = Math.random() * 256;
    let y = Math.random() * 256;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let s = 0; s < 5; s++) {
      x += (Math.random() - 0.3) * 42;
      y += (Math.random() - 0.5) * 36;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  return finalizeColorTexture(c, 1, 1);
}

export function createTerracottaWallTexture(repX = 2, repY = 3): THREE.CanvasTexture {
  const key = `terracotta_${repX}_${repY}`;
  if (staticEnvTexCache[key]) return staticEnvTexCache[key];
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#c89b72';
  ctx.fillRect(0, 0, 256, 256);

  const rows = 16;
  const cols = 4;
  const bh = 256 / rows;
  const bw = 256 / cols;
  const tones = ['#c86b3c', '#b95c32', '#d27a48', '#b5562c', '#c3683b'];
  for (let r = 0; r < rows; r++) {
    const ox = (r % 2) * (bw * 0.5);
    for (let col = -1; col <= cols; col++) {
      ctx.fillStyle = tones[(r * 5 + col * 3 + 10) % tones.length];
      ctx.fillRect(col * bw + ox + 1.5, r * bh + 1.5, bw - 3, bh - 3);
    }
  }
  const tex = finalizeColorTexture(c, repX, repY);
  staticEnvTexCache[key] = tex;
  return tex;
}

export function createBrickPlasterTexture(
  baseHex: string,
  trimHex: string,
  repX = 2,
  repY = 2
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle horizontal floor band & concrete slab trim
  ctx.fillStyle = trimHex;
  ctx.fillRect(0, 0, 256, 14);
  ctx.fillRect(0, 124, 256, 10);

  // Subtle weathered plaster grain
  for (let i = 0; i < 420; i++) {
    const x = (i * 73) % 256;
    const y = (i * 137) % 256;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(0,0,0,0.035)' : 'rgba(255,255,255,0.035)';
    ctx.fillRect(x, y, 3, 2);
  }

  // Two rows of simple recessed apartment/shop windows with grille bars
  const winCols = [26, 98, 174];
  const winRows = [30, 152];
  for (const wy of winRows) {
    for (const wx of winCols) {
      ctx.fillStyle = '#1f2937';
      ctx.fillRect(wx, wy, 48, 56);
      ctx.fillStyle = '#334155';
      ctx.fillRect(wx + 3, wy + 3, 42, 50);
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(wx + 1, wy + 1, 46, 54);
      ctx.beginPath();
      ctx.moveTo(wx + 24, wy + 2);
      ctx.lineTo(wx + 24, wy + 54);
      ctx.moveTo(wx + 2, wy + 28);
      ctx.lineTo(wx + 46, wy + 28);
      ctx.stroke();
    }
  }

  return finalizeColorTexture(c, repX, repY);
}

export function createJustSignTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 128;
  const ctx = c.getContext('2d')!;

  // Warm cream/sand-concrete fascia matching the real JUST gate beam
  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, '#eee2d1');
  grad.addColorStop(0.5, '#e2d2be');
  grad.addColorStop(1, '#cbb79f');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 128);

  ctx.strokeStyle = '#a88b70';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, 1018, 122);

  ctx.font = 'bold 58px "Hind Siliguri", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#4a0d12';
  ctx.fillText('যশোর বিজ্ঞান ও প্রযুক্তি বিশ্ববিদ্যালয়', 515, 70);
  ctx.fillStyle = '#b91c1c';
  ctx.fillText('যশোর বিজ্ঞান ও প্রযুক্তি বিশ্ববিদ্যালয়', 512, 66);

  return finalizeColorTexture(c);
}

export function createJustCenterMuralTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 320;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#ebe1cf';
  ctx.fillRect(0, 0, 256, 320);

  ctx.strokeStyle = 'rgba(120, 105, 88, 0.16)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 256; i += 12) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 320);
    ctx.stroke();
  }
  for (let j = 0; j < 320; j += 12) {
    ctx.beginPath();
    ctx.moveTo(0, j);
    ctx.lineTo(256, j);
    ctx.stroke();
  }

  ctx.fillStyle = '#181a1f';
  ctx.beginPath();
  ctx.moveTo(28, 320);
  ctx.quadraticCurveTo(54, 240, 96, 232);
  ctx.lineTo(160, 232);
  ctx.quadraticCurveTo(204, 240, 228, 320);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.moveTo(96, 232);
  ctx.lineTo(128, 266);
  ctx.lineTo(160, 232);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#c28b63';
  ctx.fillRect(106, 198, 44, 38);
  ctx.beginPath();
  ctx.ellipse(128, 148, 48, 60, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#2b2d33';
  ctx.beginPath();
  ctx.ellipse(126, 106, 50, 28, -0.1, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6b7280';
  ctx.fillRect(88, 92, 68, 10);

  ctx.strokeStyle = '#111827';
  ctx.lineWidth = 4;
  ctx.strokeRect(96, 134, 26, 16);
  ctx.strokeRect(134, 134, 26, 16);
  ctx.beginPath();
  ctx.moveTo(122, 141);
  ctx.lineTo(134, 141);
  ctx.stroke();

  ctx.fillStyle = '#1f2937';
  ctx.fillRect(110, 168, 36, 9);

  return finalizeColorTexture(c);
}

export function createJustSideMuralTexture(variant: 'left' | 'right'): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 384;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#111318';
  ctx.fillRect(0, 0, 256, 384);
  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = 10;
  ctx.strokeRect(12, 12, 232, 360);

  if (variant === 'left') {
    ctx.fillStyle = '#93c5fd';
    ctx.fillRect(20, 20, 216, 180);
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(20, 180, 216, 90);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(20, 260, 216, 104);

    [76, 148, 196].forEach((px, idx) => {
      ctx.strokeStyle = '#5c3a21';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(px, 280);
      ctx.quadraticCurveTo(px - 12, 180, px + 6, 85 + idx * 14);
      ctx.stroke();

      ctx.fillStyle = '#15803d';
      for (let a = 0; a < 6; a++) {
        const ang = (a / 6) * Math.PI * 2;
        ctx.beginPath();
        ctx.ellipse(
          px + 6 + Math.cos(ang) * 24,
          85 + idx * 14 + Math.sin(ang) * 14,
          24,
          7,
          ang,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
    });
  } else {
    ctx.fillStyle = '#e0f2fe';
    ctx.fillRect(20, 20, 216, 344);
    const cols = ['#dc2626', '#2563eb', '#16a34a', '#d97706', '#7c3aed', '#0f766e'];
    for (let i = 0; i < 6; i++) {
      const cx = 66 + (i % 2) * 120 + (i > 3 ? -30 : 0);
      const cy = 96 + Math.floor(i / 2) * 95;
      ctx.fillStyle = cols[i];
      ctx.fillRect(cx - 26, cy + 20, 52, 54);
      ctx.fillStyle = '#c88c60';
      ctx.beginPath();
      ctx.arc(cx, cy, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1f2937';
      ctx.beginPath();
      ctx.arc(cx, cy - 6, 22, Math.PI, Math.PI * 2);
      ctx.fill();
    }
  }

  return finalizeColorTexture(c);
}

export function createCampusSignboard(text: string, bg = '#0f172a', fg = '#facc15'): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 96;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 96);
  ctx.strokeStyle = fg;
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, 506, 90);
  ctx.fillStyle = fg;
  ctx.font = 'bold 34px "Hind Siliguri", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 256, 50);
  return finalizeColorTexture(c);
}

function makeSeededRand(seed: number): () => number {
  let s = (seed + 1) * 1664525 + 1013904223;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function getPaintScrapeTexture(variant = 0): THREE.CanvasTexture {
  const v = ((Math.floor(variant) % 6) + 6) % 6;
  if (cachedPaintScrapeTex[v]) return cachedPaintScrapeTex[v];

  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 192;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 512, 192);

  const rand = makeSeededRand(701 + v * 131);
  const centerY = 96 + ((v % 3) - 1) * 11;
  const bandScale = v >= 3 ? 1.12 : 0.92;

  // 1. Dark curled chipped-paint outer border -> chalky primer -> stamped steel core
  for (let pass = 0; pass < 3; pass++) {
    ctx.beginPath();
    const topPts: Array<[number, number]> = [];
    const botPts: Array<[number, number]> = [];
    const steps = 22;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = 14 + t * 484;
      const env = Math.sin(Math.pow(t, v % 2 === 0 ? 0.8 : 1.15) * Math.PI);
      const wave = Math.sin(t * Math.PI * (2 + (v % 3))) * 7;
      const halfH = (18 + env * 36) * bandScale * (pass === 0 ? 1.0 : pass === 1 ? 0.74 : 0.44);
      const jitterT = (rand() - 0.5) * 18 * env;
      const jitterB = (rand() - 0.5) * 18 * env;
      topPts.push([x, centerY + wave - halfH + jitterT]);
      botPts.push([x, centerY + wave + halfH + jitterB]);
    }
    ctx.moveTo(topPts[0][0], topPts[0][1]);
    for (let i = 1; i < topPts.length; i++) ctx.lineTo(topPts[i][0], topPts[i][1]);
    for (let i = botPts.length - 1; i >= 0; i--) ctx.lineTo(botPts[i][0], botPts[i][1]);
    ctx.closePath();

    if (pass === 0) {
      // Dark curled paint-edge lip / rubber scuff transfer
      ctx.fillStyle = v % 2 === 0 ? 'rgba(15, 23, 42, 0.80)' : 'rgba(30, 41, 59, 0.76)';
    } else if (pass === 1) {
      // Exposed chalky grey-white automotive primer undercoat
      ctx.fillStyle = 'rgba(203, 213, 225, 0.90)';
    } else {
      // Exposed bare stamped steel / sheet metal core
      const metalGrad = ctx.createLinearGradient(0, centerY - 26, 0, centerY + 26);
      metalGrad.addColorStop(0, 'rgba(100, 116, 139, 0.95)');
      metalGrad.addColorStop(0.45, 'rgba(176, 190, 206, 0.98)');
      metalGrad.addColorStop(1, 'rgba(71, 85, 105, 0.95)');
      ctx.fillStyle = metalGrad;
    }
    ctx.fill();
  }

  // 2. Jagged paint-chip flakes peeling away around the primer & metal scar
  for (let i = 0; i < 48; i++) {
    const fx = 22 + rand() * 468;
    const fy = centerY + (rand() - 0.5) * 102;
    const fw = 6 + rand() * 24;
    const fh = 3 + rand() * 10;
    ctx.fillStyle =
      i % 3 === 0
        ? 'rgba(241, 245, 249, 0.88)'
        : i % 3 === 1
          ? 'rgba(15, 23, 42, 0.76)'
          : 'rgba(148, 163, 184, 0.84)';
    ctx.beginPath();
    ctx.moveTo(fx, fy);
    ctx.lineTo(fx + fw * 0.6, fy - fh * 0.5);
    ctx.lineTo(fx + fw, fy + fh * 0.3);
    ctx.lineTo(fx + fw * 0.3, fy + fh);
    ctx.closePath();
    ctx.fill();
  }

  // 3. Sharp bright bare-metal gouges & dark abrasion grooves running longitudinally
  for (let i = 0; i < 36; i++) {
    const sx = 18 + rand() * 250;
    const len = 75 + rand() * 210;
    const sy = centerY + (rand() - 0.5) * 76;
    const tilt = (rand() - 0.5) * 12;
    ctx.strokeStyle =
      i % 3 === 0
        ? 'rgba(248, 250, 252, 0.94)'
        : i % 3 === 1
          ? 'rgba(15, 23, 42, 0.80)'
          : 'rgba(226, 232, 240, 0.82)';
    ctx.lineWidth = i % 4 === 0 ? 2.8 : 1.5;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(Math.min(502, sx + len), sy + tilt);
    ctx.stroke();
  }

  // 4. Subtle barrier dust / paint transfer streaks in deepest scratches
  for (let i = 0; i < 12; i++) {
    const rx = 60 + rand() * 360;
    const ry = centerY + (rand() - 0.5) * 40;
    ctx.fillStyle = v >= 4 ? 'rgba(202, 138, 4, 0.24)' : 'rgba(180, 120, 72, 0.26)';
    ctx.fillRect(rx, ry, 16 + rand() * 32, 3 + rand() * 5);
  }

  cachedPaintScrapeTex[v] = finalizeColorTexture(c);
  return cachedPaintScrapeTex[v];
}

export function getScrapeDecalTexture(): THREE.CanvasTexture {
  return getPaintScrapeTexture(0);
}

function drawJaggedCrackPolyline(
  ctx: CanvasRenderingContext2D,
  pts: Array<[number, number]>,
  width: number,
  alpha: number
): void {
  if (pts.length < 2) return;
  ctx.strokeStyle = `rgba(241, 245, 249, ${alpha})`;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'miter';
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    ctx.lineTo(pts[i][0], pts[i][1]);
  }
  ctx.stroke();
}

function buildStressSeam(
  sx: number,
  sy: number,
  ex: number,
  ey: number,
  segs: number,
  jag: number,
  rand: () => number
): Array<[number, number]> {
  const pts: Array<[number, number]> = [[sx, sy]];
  const dx = ex - sx;
  const dy = ey - sy;
  const len = Math.max(1, Math.hypot(dx, dy));
  const px = -dy / len;
  const py = dx / len;
  for (let i = 1; i < segs; i++) {
    const t = i / segs;
    const offset = (rand() - 0.5) * jag;
    pts.push([sx + dx * t + px * offset, sy + dy * t + py * offset]);
  }
  pts.push([ex, ey]);
  return pts;
}

export function getCrackedGlassTexture(variant = 0): THREE.CanvasTexture {
  const v = ((Math.floor(variant) % 8) + 8) % 8;
  if (cachedCrackTexVariants[v]) return cachedCrackTexVariants[v];

  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 512, 256);

  const rand = makeSeededRand(1300 + v * 173);

  // Subtle milky laminated PVB edge separation along frame-compression corner/edge (varies per variant)
  const cornerX = v % 2 === 0 ? 0 : 512;
  const cornerY = v < 4 ? 256 : 0;
  const edgeGrad = ctx.createLinearGradient(
    cornerX,
    cornerY,
    cornerX === 0 ? 195 : 317,
    cornerY === 256 ? 95 : 161
  );
  edgeGrad.addColorStop(0, 'rgba(226, 232, 240, 0.42)');
  edgeGrad.addColorStop(1, 'rgba(226, 232, 240, 0)');
  ctx.fillStyle = edgeGrad;
  ctx.fillRect(cornerX === 0 ? 0 : 312, cornerY === 256 ? 95 : 0, 200, 161);

  // Variant-specific asymmetric frame-compression crack topologies (NO repetitive circular rings!)
  const anchors: Array<[number, number]> = [
    [28, 256],
    [482, 256],
    [164, 256],
    [36, 0],
    [468, 0],
    [0, 128],
    [512, 118],
    [296, 0],
  ];
  const [ax, ay] = anchors[v];

  const mainSeams: Array<Array<[number, number]>> = [];
  for (let i = 0; i < 6; i++) {
    const tx = i === 0 ? 200 + rand() * 160 : i === 1 ? 512 - ax * 0.5 : rand() * 512;
    const ty = ay === 256 ? rand() * 165 : ay === 0 ? 95 + rand() * 161 : rand() * 256;
    mainSeams.push(buildStressSeam(ax + (rand() - 0.5) * 48, ay, tx, ty, 6, 26, rand));
  }
  const ox = ax < 256 ? 492 - rand() * 80 : 20 + rand() * 80;
  const oy = ay === 256 ? 256 : 0;
  mainSeams.push(buildStressSeam(ox, oy, 256 + (rand() - 0.5) * 160, 128 + (rand() - 0.5) * 90, 5, 22, rand));

  mainSeams.forEach((seam) => {
    drawJaggedCrackPolyline(ctx, seam, 2.35, 0.92);
    const mid = seam[Math.floor(seam.length * 0.5)];
    if (mid) {
      const bx = Math.max(0, Math.min(512, mid[0] + (rand() - 0.5) * 175));
      const by = Math.max(0, Math.min(256, mid[1] + (rand() - 0.5) * 150));
      drawJaggedCrackPolyline(ctx, buildStressSeam(mid[0], mid[1], bx, by, 4, 16, rand), 1.45, 0.8);
    }
    const qtr = seam[Math.floor(seam.length * 0.28)];
    if (qtr) {
      const bx = Math.max(0, Math.min(512, qtr[0] + (rand() - 0.5) * 135));
      const by = Math.max(0, Math.min(256, qtr[1] + (rand() - 0.5) * 125));
      drawJaggedCrackPolyline(ctx, buildStressSeam(qtr[0], qtr[1], bx, by, 3, 14, rand), 1.25, 0.74);
    }
  });

  // Fine crystalline micro-hash ticks along stressed frame edge
  ctx.strokeStyle = 'rgba(248, 250, 252, 0.68)';
  ctx.lineWidth = 1.05;
  for (let i = 0; i < 36; i++) {
    const bx = ((i * 73 + v * 37) % 480) + 16;
    const by = ay === 0 ? 6 + ((i * 41) % 108) : 142 + ((i * 41) % 108);
    const ang = ((i % 5) - 2) * 0.44 + (i % 2 === 0 ? 0.52 : -0.64);
    const len = 10 + (i % 4) * 6;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(bx + Math.cos(ang) * len, by + Math.sin(ang) * len);
    ctx.stroke();
  }

  cachedCrackTexVariants[v] = finalizeColorTexture(c);
  return cachedCrackTexVariants[v];
}

function mirrorPolys(
  polys: Array<Array<[number, number]>>,
  flipX: boolean,
  flipY: boolean
): Array<Array<[number, number]>> {
  if (!flipX && !flipY) return polys;
  return polys.map((poly) =>
    poly.map(([px, py]) => [flipX ? 512 - px : px, flipY ? 256 - py : py] as [number, number])
  );
}

// Shared crash-shattered opening polygons (512x256 space) so alphaMap & shatter overlay match pixel-for-pixel.
// Openings ALWAYS break cleanly out to the open window edges along irregular diagonal/stepped shear lines
// so realistic glass chunks stay clinging to the side(s), corner(s), or bottom sill — NEVER circular stone-throw holes!
export function getShatterHolePolygons(
  variant: number,
  stage: 'partial' | 'heavy'
): Array<Array<[number, number]>> {
  const v16 = ((Math.floor(variant) % 16) + 16) % 16;
  if (stage === 'partial') {
    const base = v16 % 8;
    const flipX = v16 >= 8;
    let polys: Array<Array<[number, number]>>;
    switch (base) {
      case 0: // Right ~48% sheared away on diagonal line; left ~52% + bottom wedge stay clinging
        polys = [
          [
            [244, 0], [512, 0], [512, 256], [318, 256],
            [296, 198], [262, 146], [268, 92], [234, 42],
          ],
        ];
        break;
      case 1: // Top-right ~52% diagonally broken out; left pillar + bottom-right slab cling
        polys = [
          [
            [148, 0], [512, 0], [512, 208], [412, 178],
            [334, 148], [254, 108], [198, 66], [164, 34],
          ],
        ];
        break;
      case 2: // Upper ~55% caved cleanly along stepped horizontal break; lower ~45% & side corners cling
        polys = [
          [
            [44, 0], [474, 0], [462, 114], [386, 146],
            [284, 128], [214, 162], [118, 138], [58, 96],
          ],
        ];
        break;
      case 3: // Top-left + middle sheared out; solid right-side ~44% & bottom-right triangle cling
        polys = [
          [
            [0, 0], [342, 0], [308, 72], [278, 142],
            [224, 198], [132, 232], [0, 214],
          ],
        ];
        break;
      case 4: // Lower-right ~50% gone to bottom/right edges; top header + left half cling
        polys = [
          [
            [228, 74], [336, 48], [446, 36], [512, 54],
            [512, 256], [192, 256], [206, 168], [242, 116],
          ],
        ];
        break;
      case 5: // Dual top-edge & bottom-corner cutouts leaving central diagonal glass bridge & left/right edges
        polys = [
          [
            [86, 0], [388, 0], [344, 96], [238, 122], [134, 88],
          ],
          [
            [368, 164], [512, 142], [512, 256], [312, 256], [336, 204],
          ],
        ];
        break;
      case 6: // Bottom-center & right-bottom broken out; top edge + deep left wing cling
        polys = [
          [
            [146, 118], [244, 84], [362, 102], [478, 68],
            [512, 92], [512, 256], [114, 256], [132, 182],
          ],
        ];
        break;
      default: // Steep diagonal shear from top-center-left to bottom-right-mid; left & upper-right wedges cling
        polys = [
          [
            [168, 0], [422, 0], [448, 86], [496, 174],
            [474, 256], [248, 256], [228, 176], [184, 92],
          ],
        ];
        break;
    }
    return mirrorPolys(polys, flipX, false);
  }

  // 'heavy': 68-82% broken out to open edges, leaving unmistakable irregular side/corner/sill glass slabs
  // clinging firmly to the frame (no stone-throw center circles or radial teeth rings).
  const base = v16 % 8;
  const flipX = v16 >= 8 && v16 < 12;
  const flipY = v16 >= 12;
  let polys: Array<Array<[number, number]>>;
  switch (base) {
    case 0: // Left-side ~30% jagged diagonal glass panel clinging + small top-right corner sliver
      polys = [
        [
          [176, 0], [446, 0], [412, 54], [472, 112], [512, 148],
          [512, 256], [118, 256], [142, 184], [156, 108], [138, 48],
        ],
      ];
      break;
    case 1: // Both bottom-left & top-right corner slabs clinging diagonally to frame
      polys = [
        [
          [92, 0], [374, 0], [344, 72], [418, 134], [512, 168],
          [512, 256], [198, 256], [164, 182], [94, 138], [0, 102], [0, 0],
        ],
      ];
      break;
    case 2: // Bottom-edge stepped glass sill (~28% height) + left upper corner triangle clinging
      polys = [
        [
          [96, 0], [512, 0], [512, 192], [408, 168], [306, 196],
          [194, 164], [104, 194], [48, 132], [72, 54],
        ],
      ];
      break;
    case 3: // Right-side ~32% irregular glass wing clinging + lower-left corner wedge
      polys = [
        [
          [0, 0], [384, 0], [352, 84], [322, 162], [358, 256],
          [116, 256], [88, 186], [28, 154], [0, 146],
        ],
      ];
      break;
    case 4: // Steep diagonal shear: thick left triangle + upper-left edge cling while right/bottom gone
      polys = [
        [
          [238, 0], [512, 0], [512, 256], [56, 256],
          [98, 194], [142, 136], [192, 74],
        ],
      ];
      break;
    case 5: // Upper-right corner slab + lower-left side triangle clinging (two opposite side anchors)
      polys = [
        [
          [0, 0], [356, 0], [326, 68], [386, 128], [462, 184],
          [512, 212], [512, 256], [134, 256], [108, 176], [52, 118], [0, 88],
        ],
      ];
      break;
    case 6: // Left ~22% vertical strip + bottom ~24% shelf clinging in an L-shape
      polys = [
        [
          [114, 0], [512, 0], [512, 204], [396, 182], [282, 208],
          [166, 186], [108, 146], [96, 72],
        ],
      ];
      break;
    default: // Wide middle/top blowout leaving stepped glass chunks clinging along BOTH sides
      polys = [
        [
          [92, 0], [418, 0], [398, 76], [428, 152], [382, 232],
          [294, 256], [186, 256], [126, 196], [88, 118], [112, 48],
        ],
      ];
      break;
  }
  return mirrorPolys(polys, flipX, flipY);
}

export function getShatteredGlassTexture(
  variant = 0,
  stage: 'partial' | 'heavy' = 'partial'
): THREE.CanvasTexture {
  const v = ((Math.floor(variant) % 16) + 16) % 16;
  const key = `${stage}_${v}`;
  if (cachedShatterTexVariants[key]) return cachedShatterTexVariants[key];

  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 512, 256);

  const rand = makeSeededRand(2900 + v * 211 + (stage === 'heavy' ? 5000 : 0));

  // Subtle translucent tempered glass tint across clinging areas so broken panes read clearly against interior & sky
  ctx.fillStyle = stage === 'heavy' ? 'rgba(186, 230, 253, 0.25)' : 'rgba(186, 230, 253, 0.21)';
  ctx.fillRect(0, 0, 512, 256);

  // Subtle milky laminated / crazed edge haze along frame corners
  const frostedPatches: Array<Array<[number, number]>> = [
    [[0, 0], [190, 0], [140, 62], [82, 134], [0, 178]],
    [[0, 168], [96, 194], [188, 226], [244, 256], [0, 256]],
    [[512, 0], [320, 0], [368, 60], [434, 132], [512, 176]],
    [[512, 164], [428, 194], [336, 224], [278, 256], [512, 256]],
  ];
  frostedPatches.forEach((poly, idx) => {
    ctx.fillStyle = idx % 2 === 0 ? 'rgba(203, 213, 225, 0.34)' : 'rgba(226, 232, 240, 0.40)';
    ctx.beginPath();
    ctx.moveTo(poly[0][0], poly[0][1]);
    for (let i = 1; i < poly.length; i++) ctx.lineTo(poly[i][0], poly[i][1]);
    ctx.closePath();
    ctx.fill();
  });

  // Realistic tempered-glass angular stress seams & cross-webbing (no circular bullseyes)
  for (let i = 0; i < 14; i++) {
    const fromTop = i % 2 === 0;
    const sx = (i / 13) * 512;
    const sy = fromTop ? 0 : 256;
    const ex = Math.max(0, Math.min(512, sx + (rand() - 0.5) * 250));
    const ey = fromTop ? 120 + rand() * 136 : rand() * 136;
    const seam = buildStressSeam(sx, sy, ex, ey, 5, 18, rand);
    drawJaggedCrackPolyline(ctx, seam, 2.0, 0.88);
    const mid = seam[2];
    if (mid) {
      drawJaggedCrackPolyline(
        ctx,
        buildStressSeam(
          mid[0],
          mid[1],
          Math.max(0, Math.min(512, mid[0] + (rand() - 0.5) * 145)),
          Math.max(0, Math.min(256, mid[1] + (rand() - 0.5) * 115)),
          3,
          12,
          rand
        ),
        1.3,
        0.74
      );
    }
  }
  for (let i = 0; i < 6; i++) {
    const sy = 18 + i * 44 + (rand() - 0.5) * 14;
    const ey = 18 + i * 44 + (rand() - 0.5) * 28;
    drawJaggedCrackPolyline(ctx, buildStressSeam(0, sy, 512, ey, 7, 16, rand), 1.55, 0.80);
  }

  // Tempered glass diced/crystalline crazing lines across clinging sections
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.lineWidth = 1.0;
  for (let i = 0; i < 64; i++) {
    const sx = rand() * 496 + 8;
    const sy = rand() * 244 + 6;
    const ang = (rand() - 0.5) * 2.4;
    const len = 10 + rand() * 24;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + Math.cos(ang) * len, sy + Math.sin(ang) * len);
    ctx.stroke();
  }

  // Punch clean shear-break opening polygons out to window edges
  const holes = getShatterHolePolygons(v, stage);
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  holes.forEach((poly) => {
    ctx.beginPath();
    ctx.moveTo(poly[0][0], poly[0][1]);
    for (let i = 1; i < poly.length; i++) ctx.lineTo(poly[i][0], poly[i][1]);
    ctx.closePath();
    ctx.fill();
  });
  ctx.restore();

  // Crisp glass-thickness bevel + icy-white shear fracture rim (only on interior break edges, NO fake shark-teeth)
  holes.forEach((poly) => {
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i];
      const b = poly[(i + 1) % poly.length];
      // Skip segments lying directly on outer window frame boundaries
      const onOuterEdge =
        (a[0] <= 1 && b[0] <= 1) ||
        (a[0] >= 511 && b[0] >= 511) ||
        (a[1] <= 1 && b[1] <= 1) ||
        (a[1] >= 255 && b[1] >= 255);
      if (onOuterEdge) continue;

      const stepped = buildStressSeam(a[0], a[1], b[0], b[1], 4, 5, rand);

      // Subtle dark glass edge thickness
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.42)';
      ctx.lineWidth = 3.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(stepped[0][0], stepped[0][1]);
      for (let k = 1; k < stepped.length; k++) ctx.lineTo(stepped[k][0], stepped[k][1]);
      ctx.stroke();

      // Bright fractured glass highlight rim
      drawJaggedCrackPolyline(ctx, stepped, 2.0, 0.94);
    }
  });

  cachedShatterTexVariants[key] = finalizeColorTexture(c);
  return cachedShatterTexVariants[key];
}

export function getShatteredWindshieldTexture(
  variant = 0,
  stage: 'partial' | 'heavy' = 'partial'
): THREE.CanvasTexture {
  return getShatteredGlassTexture(variant, stage);
}

export function getGlassHoleAlphaMap(
  variant = 0,
  stage: 'partial' | 'heavy' = 'partial'
): THREE.CanvasTexture {
  const v = ((Math.floor(variant) % 16) + 16) % 16;
  const key = `${stage}_${v}`;
  if (cachedHoleAlphaVariants[key]) return cachedHoleAlphaVariants[key];

  // 256x128 alpha cutout mask (4x faster upload than 512x256, identical crisp silhouette)
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 256, 128);

  const holes = getShatterHolePolygons(v, stage);
  ctx.fillStyle = '#000000';
  holes.forEach((poly) => {
    ctx.beginPath();
    ctx.moveTo(poly[0][0] * 0.5, poly[0][1] * 0.5);
    for (let i = 1; i < poly.length; i++) ctx.lineTo(poly[i][0] * 0.5, poly[i][1] * 0.5);
    ctx.closePath();
    ctx.fill();
  });

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = maxAnisotropy;
  cachedHoleAlphaVariants[key] = tex;
  return tex;
}

export function getSolidWhiteAlphaMap(): THREE.CanvasTexture {
  if (cachedSolidWhiteAlphaTex) return cachedSolidWhiteAlphaTex;
  const c = document.createElement('canvas');
  c.width = 4;
  c.height = 4;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 4, 4);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  cachedSolidWhiteAlphaTex = tex;
  return tex;
}

export function prewarmDamageTextures(): void {
  getSolidWhiteAlphaMap();
  for (let i = 0; i < 6; i++) getPaintScrapeTexture(i);
  for (let i = 0; i < 8; i++) getCrackedGlassTexture(i);
  for (let i = 0; i < 16; i++) {
    getShatteredGlassTexture(i, 'partial');
    getShatteredGlassTexture(i, 'heavy');
    getGlassHoleAlphaMap(i, 'partial');
    getGlassHoleAlphaMap(i, 'heavy');
  }
}

export function createGaugeClusterTexture(
  variant: 'car' | 'moto' | 'bus' | 'cng' | 'tesla'
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 192;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#090d16';
  ctx.fillRect(0, 0, 512, 192);
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, 506, 186);

  if (variant === 'tesla') {
    // Digital e-rickshaw LED voltage & battery bar display
    ctx.fillStyle = '#052e16';
    ctx.fillRect(18, 18, 476, 156);
    ctx.strokeStyle = '#22c55e';
    ctx.lineWidth = 3;
    ctx.strokeRect(18, 18, 476, 156);

    ctx.fillStyle = '#4ade80';
    ctx.font = 'bold 34px "Hind Siliguri", monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('48V  DESHI TESLA', 38, 60);

    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = i < 2 ? '#ef4444' : i < 4 ? '#facc15' : '#22c55e';
      ctx.fillRect(38 + i * 54, 102, 42, 44);
    }
    return finalizeColorTexture(c);
  }

  // Twin circular dials (Speedo + RPM / Gas / Temp)
  const drawDial = (cx: number, cy: number, r: number, title: string, accent: string) => {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = '#111827';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = accent;
    ctx.stroke();

    for (let i = 0; i <= 10; i++) {
      const ang = Math.PI * 0.78 + (i / 10) * Math.PI * 1.44;
      const x1 = cx + Math.cos(ang) * (r - 14);
      const y1 = cy + Math.sin(ang) * (r - 14);
      const x2 = cx + Math.cos(ang) * (r - 4);
      const y2 = cy + Math.sin(ang) * (r - 4);
      ctx.strokeStyle = i >= 8 ? '#ef4444' : '#e2e8f0';
      ctx.lineWidth = i % 2 === 0 ? 3 : 1.5;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }

    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, cx, cy + r * 0.48);
  };

  if (variant === 'cng') {
    drawDial(132, 96, 72, 'KM/H', '#22c55e');
    drawDial(376, 96, 66, 'CNG GAS', '#facc15');
    ctx.fillStyle = '#16a34a';
    ctx.fillRect(218, 52, 76, 88);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 18px "Hind Siliguri", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('মিটার', 256, 82);
    ctx.fillStyle = '#fef08a';
    ctx.fillText('চালু', 256, 114);
  } else {
    drawDial(142, 96, 74, 'KM/H', '#38bdf8');
    drawDial(370, 96, 74, variant === 'bus' ? 'AIR / RPM' : 'RPM x1000', '#f59e0b');
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(226, 64, 60, 64);
    ctx.fillStyle = '#4ade80';
    ctx.font = 'bold 28px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('D', 256, 96);
  }

  return finalizeColorTexture(c);
}

export function createCabBannerTexture(text: string, bg: string, fg: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 72;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 72);
  ctx.strokeStyle = fg;
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 504, 64);
  ctx.fillStyle = fg;
  ctx.font = 'bold 30px "Hind Siliguri", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 256, 38);
  return finalizeColorTexture(c);
}

export function createBusStopSignTexture(stopName: string, isCampusGate: boolean): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 160;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = isCampusGate ? '#0369a1' : '#14532d';
  ctx.fillRect(0, 0, 512, 160);

  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 504, 152);

  ctx.fillStyle = '#facc15';
  ctx.fillRect(14, 14, 484, 44);

  ctx.fillStyle = isCampusGate ? '#0c4a6e' : '#14532d';
  ctx.font = 'bold 26px "Hind Siliguri", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(isCampusGate ? '🎓 যবিপ্রবি বাস স্টপেজ' : '🚌 নির্ধারিত বাস স্টপেজ', 256, 37);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px "Hind Siliguri", sans-serif';
  ctx.fillText(stopName, 256, 108);

  return finalizeColorTexture(c);
}

export function getCarGrilleTexture(style: 'sedan' | 'mpv' | 'jimny'): THREE.CanvasTexture {
  if (cachedGrilleTex[style]) return cachedGrilleTex[style];
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d')!;

  if (style === 'jimny') {
    ctx.fillStyle = '#18181b';
    ctx.fillRect(0, 0, 256, 128);
    // 5 iconic upright Jimny slots with chrome bezel rings
    const slotW = 30;
    const gap = 14;
    const startX = (256 - (5 * slotW + 4 * gap)) / 2;
    for (let i = 0; i < 5; i++) {
      const sx = startX + i * (slotW + gap);
      ctx.fillStyle = '#09090b';
      ctx.fillRect(sx, 18, slotW, 92);
      ctx.strokeStyle = '#d4d4d8';
      ctx.lineWidth = 3;
      ctx.strokeRect(sx + 2, 20, slotW - 4, 88);
      // Horizontal mesh inside slot
      ctx.fillStyle = '#27272a';
      for (let y = 28; y < 102; y += 10) {
        ctx.fillRect(sx + 4, y, slotW - 8, 3);
      }
    }
    // Central Suzuki-style chrome emblem
    ctx.fillStyle = '#e4e4e7';
    ctx.beginPath();
    ctx.moveTo(128, 44);
    ctx.lineTo(142, 64);
    ctx.lineTo(128, 84);
    ctx.lineTo(114, 64);
    ctx.closePath();
    ctx.fill();
  } else if (style === 'mpv') {
    // Bold Toyota Noah/Voxy layered chrome + black horizontal bars
    ctx.fillStyle = '#111827';
    ctx.fillRect(0, 0, 256, 128);
    for (let i = 0; i < 5; i++) {
      const y = 12 + i * 22;
      const grad = ctx.createLinearGradient(0, y, 0, y + 10);
      grad.addColorStop(0, '#f8fafc');
      grad.addColorStop(0.5, '#cbd5e1');
      grad.addColorStop(1, '#64748b');
      ctx.fillStyle = grad;
      ctx.fillRect(10, y, 236, 10);
    }
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, 248, 120);
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.ellipse(128, 44, 24, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 3;
    ctx.stroke();
  } else {
    // Sleek Toyota Axio / Corolla horizontal slatted grille + chrome brow
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 256, 128);
    for (let y = 32; y < 118; y += 14) {
      ctx.fillStyle = '#334155';
      ctx.fillRect(14, y, 228, 5);
    }
    const brow = ctx.createLinearGradient(0, 8, 0, 28);
    brow.addColorStop(0, '#f8fafc');
    brow.addColorStop(1, '#94a3b8');
    ctx.fillStyle = brow;
    ctx.fillRect(8, 8, 240, 18);
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.ellipse(128, 26, 22, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }

  const tex = finalizeColorTexture(c);
  cachedGrilleTex[style] = tex;
  return tex;
}

export function getCarHeadlightTexture(): THREE.CanvasTexture {
  if (cachedCarHeadlightTex) return cachedCarHeadlightTex;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 64;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 0, 128, 64);

  // Crystal silver reflector housing
  const refGrad = ctx.createLinearGradient(0, 0, 128, 64);
  refGrad.addColorStop(0, '#e2e8f0');
  refGrad.addColorStop(0.5, '#f8fafc');
  refGrad.addColorStop(1, '#94a3b8');
  ctx.fillStyle = refGrad;
  ctx.fillRect(6, 6, 116, 52);

  // Projector lens + high beam bowl
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(44, 30, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fef9c3';
  ctx.beginPath();
  ctx.arc(44, 30, 11, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#fef08a';
  ctx.beginPath();
  ctx.arc(88, 30, 14, 0, Math.PI * 2);
  ctx.fill();

  // LED DRL eyebrow + amber corner signal
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(10, 48, 86, 6);
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(104, 14, 14, 34);

  cachedCarHeadlightTex = finalizeColorTexture(c);
  return cachedCarHeadlightTex;
}

export function getCarTaillightTexture(): THREE.CanvasTexture {
  if (cachedCarTaillightTex) return cachedCarTaillightTex;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 64;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#7f1d1d';
  ctx.fillRect(0, 0, 128, 64);
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(6, 6, 116, 32);
  // Bright LED light bar
  ctx.fillStyle = '#fca5a5';
  ctx.fillRect(12, 16, 98, 7);
  // Clear reverse + amber turn strip
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(10, 42, 62, 14);
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(76, 42, 42, 14);

  cachedCarTaillightTex = finalizeColorTexture(c);
  return cachedCarTaillightTex;
}

export function getDhakaMetroPlateTexture(isVip = false): THREE.CanvasTexture {
  const key = isVip ? 'vip' : 'std';
  if (cachedPlateTex[key]) return cachedPlateTex[key];
  const c = document.createElement('canvas');
  c.width = 192;
  c.height = 80;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 192, 80);
  ctx.strokeStyle = isVip ? '#111827' : '#15803d';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, 186, 74);

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 21px "Hind Siliguri", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(isVip ? 'ঢাকা মেট্রো-ঘ' : 'ঢাকা মেট্রো-গ', 96, 26);
  ctx.font = 'bold 23px monospace';
  ctx.fillText(isVip ? '১১-০০০১' : '২৪-৫৮৯২', 96, 54);

  const tex = finalizeColorTexture(c);
  cachedPlateTex[key] = tex;
  return tex;
}

export function getInteriorLeatherTexture(
  variant: 'dark' | 'tan' | 'vip_quilted'
): THREE.CanvasTexture {
  const key = `leather_${variant}`;
  if (cachedInteriorTex[key]) return cachedInteriorTex[key];

  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  const base =
    variant === 'tan' ? '#6b3e21' : variant === 'vip_quilted' ? '#362118' : '#1f2633';
  const hi =
    variant === 'tan' ? '#85502d' : variant === 'vip_quilted' ? '#4a2f22' : '#2b3446';
  const stitch =
    variant === 'tan' ? '#d9a46b' : variant === 'vip_quilted' ? '#d4a373' : '#64748b';

  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle leather grain noise
  for (let i = 0; i < 1800; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.08)';
    ctx.fillRect((i * 73) % 256, (i * 137) % 256, 2, 2);
  }

  if (variant === 'vip_quilted') {
    // Diamond quilted leather stitching + perforation dots
    ctx.strokeStyle = 'rgba(0,0,0,0.45)';
    ctx.lineWidth = 3;
    for (let k = -256; k < 512; k += 48) {
      ctx.beginPath();
      ctx.moveTo(k, 0);
      ctx.lineTo(k + 256, 256);
      ctx.moveTo(k + 256, 0);
      ctx.lineTo(k, 256);
      ctx.stroke();
    }
    ctx.strokeStyle = stitch;
    ctx.setLineDash([4, 4]);
    ctx.lineWidth = 1.4;
    for (let k = -256; k < 512; k += 48) {
      ctx.beginPath();
      ctx.moveTo(k + 1, 0);
      ctx.lineTo(k + 257, 256);
      ctx.moveTo(k + 255, 0);
      ctx.lineTo(k - 1, 256);
      ctx.stroke();
    }
    ctx.setLineDash([]);
  } else {
    // Ribbed seat bolster panels & double-needle seam stitching
    for (let y = 16; y < 248; y += 38) {
      ctx.fillStyle = hi;
      ctx.fillRect(16, y, 224, 24);
      ctx.fillStyle = 'rgba(0,0,0,0.38)';
      ctx.fillRect(16, y + 24, 224, 3);
    }
    ctx.strokeStyle = stitch;
    ctx.setLineDash([5, 4]);
    ctx.lineWidth = 1.6;
    ctx.strokeRect(12, 10, 232, 236);
    ctx.setLineDash([]);
  }

  // Micro perforation grid in center insert
  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  for (let x = 32; x < 224; x += 10) {
    for (let y = 24; y < 232; y += 10) {
      ctx.fillRect(x, y, 2, 2);
    }
  }

  const tex = finalizeColorTexture(c, 1, 1);
  cachedInteriorTex[key] = tex;
  return tex;
}

export function getBusSeatFabricTexture(variant: 'blue' | 'dd' | 'local'): THREE.CanvasTexture {
  const key = `bus_seat_${variant}`;
  if (cachedInteriorTex[key]) return cachedInteriorTex[key];

  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  const base = variant === 'dd' ? '#8c1d24' : '#1e3a8a';
  const accent = variant === 'dd' ? '#facc15' : variant === 'local' ? '#dc2626' : '#38bdf8';
  const stripe = variant === 'dd' ? '#b91c1c' : variant === 'local' ? '#1d4ed8' : '#2563eb';

  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);

  // Woven moquette upholstery texture
  for (let y = 0; y < 256; y += 8) {
    ctx.fillStyle = y % 16 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.12)';
    ctx.fillRect(0, y, 256, 4);
  }
  for (let x = 0; x < 256; x += 12) {
    ctx.fillStyle = 'rgba(255,255,255,0.04)';
    ctx.fillRect(x, 0, 5, 256);
  }

  // Geometric jacquard accents
  ctx.fillStyle = accent;
  for (let y = 28; y < 230; y += 44) {
    for (let x = 26; x < 235; x += 48) {
      ctx.globalAlpha = 0.25;
      ctx.fillRect(x, y, 16, 6);
      ctx.fillRect(x + 20, y + 14, 10, 10);
    }
  }
  ctx.globalAlpha = 1;

  // Vinyl bolster border & white/cream piping
  ctx.fillStyle = stripe;
  ctx.fillRect(0, 0, 20, 256);
  ctx.fillRect(236, 0, 20, 256);
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 3;
  ctx.strokeRect(18, 6, 220, 244);

  // Antimacassar / white headrest cloth band near top
  ctx.fillStyle = 'rgba(241, 245, 249, 0.86)';
  ctx.fillRect(34, 14, 188, 36);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  ctx.strokeRect(38, 18, 180, 28);

  const tex = finalizeColorTexture(c, 1, 1);
  cachedInteriorTex[key] = tex;
  return tex;
}

export function getInteriorFloorTexture(
  variant: 'carpet' | 'rubber_bus' | 'diamond_plate' | 'wood_bed'
): THREE.CanvasTexture {
  const key = `floor_${variant}`;
  if (cachedInteriorTex[key]) return cachedInteriorTex[key];

  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  if (variant === 'carpet') {
    ctx.fillStyle = '#141821';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2400; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.16)';
      ctx.fillRect((i * 59) % 256, (i * 101) % 256, 2, 2);
    }
    ctx.fillStyle = '#0f131a';
    ctx.fillRect(28, 28, 200, 200);
    for (let y = 44; y < 216; y += 14) {
      ctx.fillStyle = '#252d3d';
      ctx.fillRect(42, y, 172, 5);
    }
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 4;
    ctx.strokeRect(24, 24, 208, 208);
    return (cachedInteriorTex[key] = finalizeColorTexture(c, 2, 2));
  }

  if (variant === 'rubber_bus') {
    ctx.fillStyle = '#1c232e';
    ctx.fillRect(0, 0, 256, 256);
    for (let x = 0; x < 256; x += 16) {
      ctx.fillStyle = '#283140';
      ctx.fillRect(x, 0, 7, 256);
      ctx.fillStyle = '#0f141c';
      ctx.fillRect(x + 7, 0, 3, 256);
    }
    // Non-slip raised studs
    ctx.fillStyle = 'rgba(148, 163, 184, 0.22)';
    for (let y = 12; y < 256; y += 24) {
      for (let x = 10; x < 256; x += 24) {
        ctx.beginPath();
        ctx.arc(x, y, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    return (cachedInteriorTex[key] = finalizeColorTexture(c, 2, 6));
  }

  if (variant === 'diamond_plate') {
    ctx.fillStyle = '#64748b';
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 16; y < 256; y += 32) {
      for (let x = 16; x < 256; x += 32) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(((x + y) / 32) % 2 === 0 ? Math.PI / 4 : -Math.PI / 4);
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(-9, -2.5, 18, 5);
        ctx.fillStyle = '#334155';
        ctx.fillRect(-9, 2.5, 18, 2);
        ctx.restore();
      }
    }
    return (cachedInteriorTex[key] = finalizeColorTexture(c, 2, 2));
  }

  // wood_bed: weathered cargo truck wooden planks
  ctx.fillStyle = '#78350f';
  ctx.fillRect(0, 0, 256, 256);
  const plankCols = ['#854d0e', '#713f12', '#92400e', '#6c3810'];
  for (let i = 0; i < 6; i++) {
    const x = i * (256 / 6);
    ctx.fillStyle = plankCols[i % plankCols.length];
    ctx.fillRect(x + 2, 0, 256 / 6 - 4, 256);
    // Wood grain streaks
    ctx.fillStyle = 'rgba(28, 15, 6, 0.25)';
    for (let g = 0; g < 18; g++) {
      ctx.fillRect(x + 5 + ((g * 7) % 30), (g * 23) % 240, 2, 26);
    }
    // Iron bolt heads along plank seam
    ctx.fillStyle = '#1e293b';
    for (let by = 24; by < 256; by += 64) {
      ctx.beginPath();
      ctx.arc(x + 10, by, 2.5, 0, Math.PI * 2);
      ctx.arc(x + 32, by, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return (cachedInteriorTex[key] = finalizeColorTexture(c, 1, 2));
}

export function getDashTrimTexture(
  variant: 'woodgrain' | 'carbon' | 'brushed_metal' | 'truck_art'
): THREE.CanvasTexture {
  const key = `trim_${variant}`;
  if (cachedInteriorTex[key]) return cachedInteriorTex[key];

  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d')!;

  if (variant === 'woodgrain') {
    const grad = ctx.createLinearGradient(0, 0, 256, 128);
    grad.addColorStop(0, '#451a03');
    grad.addColorStop(0.5, '#78350f');
    grad.addColorStop(1, '#451a03');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 128);
    ctx.strokeStyle = 'rgba(28, 12, 2, 0.42)';
    ctx.lineWidth = 2;
    for (let y = 6; y < 128; y += 9) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(85, y + (y % 18 === 0 ? 6 : -6), 170, y - 5, 256, y + 2);
      ctx.stroke();
    }
  } else if (variant === 'carbon') {
    ctx.fillStyle = '#111827';
    ctx.fillRect(0, 0, 256, 128);
    for (let y = 0; y < 128; y += 8) {
      for (let x = 0; x < 256; x += 8) {
        ctx.fillStyle = (x + y) % 16 === 0 ? '#1f2937' : '#0b0f17';
        ctx.fillRect(x, y, 7, 7);
      }
    }
  } else if (variant === 'brushed_metal') {
    const grad = ctx.createLinearGradient(0, 0, 0, 128);
    grad.addColorStop(0, '#94a3b8');
    grad.addColorStop(0.5, '#cbd5e1');
    grad.addColorStop(1, '#64748b');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 128);
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    for (let y = 0; y < 128; y += 3) {
      ctx.fillRect(0, y, 256, 1);
    }
  } else {
    // truck_art: vibrant Bangladeshi truck cab folk-art panel
    ctx.fillStyle = '#7f1d1d';
    ctx.fillRect(0, 0, 256, 128);
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 6;
    ctx.strokeRect(5, 5, 246, 118);
    ctx.strokeStyle = '#22c55e';
    ctx.lineWidth = 3;
    ctx.strokeRect(12, 12, 232, 104);

    // Painted folk roses/lotus medallions
    [52, 204].forEach((cx) => {
      ctx.fillStyle = '#facc15';
      for (let p = 0; p < 8; p++) {
        const a = (p / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(cx + Math.cos(a) * 14, 64 + Math.sin(a) * 14, 7, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#ec4899';
      ctx.beginPath();
      ctx.arc(cx, 64, 9, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.fillStyle = '#fef08a';
    ctx.font = 'bold 20px "Hind Siliguri", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('মা-বাবার দোয়া', 128, 52);
    ctx.fillStyle = '#86efac';
    ctx.font = 'bold 14px "Hind Siliguri", sans-serif';
    ctx.fillText('যশোর পরিবহন', 128, 82);
  }

  const tex = finalizeColorTexture(c);
  cachedInteriorTex[key] = tex;
  return tex;
}

export function getInfotainmentTexture(isVip: boolean): THREE.CanvasTexture {
  const key = `info_${isVip ? 'vip' : 'std'}`;
  if (cachedInteriorTex[key]) return cachedInteriorTex[key];

  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 160;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#090f1d';
  ctx.fillRect(0, 0, 256, 160);

  // Top status bar
  ctx.fillStyle = '#172554';
  ctx.fillRect(0, 0, 256, 24);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('4G LTE   22°C', 10, 12);
  ctx.textAlign = 'right';
  ctx.fillText('14:35', 246, 12);

  // Left half: Jessore–Churamankati mini navigation route UI
  ctx.fillStyle = '#111c33';
  ctx.fillRect(8, 30, 124, 120);
  ctx.strokeStyle = '#1e3a8a';
  ctx.lineWidth = 2;
  ctx.strokeRect(8, 30, 124, 120);
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(20, 130);
  ctx.lineTo(120, 46);
  ctx.moveTo(16, 78);
  ctx.lineTo(124, 82);
  ctx.stroke();
  ctx.strokeStyle = isVip ? '#38bdf8' : '#22c55e';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(64, 144);
  ctx.lineTo(68, 80);
  ctx.lineTo(116, 62);
  ctx.stroke();
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.arc(68, 86, 6, 0, Math.PI * 2);
  ctx.fill();

  // Right half: FM Radio / Media Widget
  ctx.fillStyle = isVip ? '#1e1b4b' : '#0f292b';
  ctx.fillRect(140, 30, 108, 120);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('FM 88.4', 194, 56);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '12px "Hind Siliguri", sans-serif';
  ctx.fillText('যশোর লাইভ', 194, 78);
  // Equalizer bars
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = isVip ? '#60a5fa' : '#34d399';
    const bh = 14 + ((i * 11) % 24);
    ctx.fillRect(156 + i * 13, 132 - bh, 8, bh);
  }

  const tex = finalizeColorTexture(c);
  cachedInteriorTex[key] = tex;
  return tex;
}

export function getBusInteriorWallTexture(variant: 'blue' | 'dd' | 'local'): THREE.CanvasTexture {
  const key = `bus_wall_${variant}`;
  if (cachedInteriorTex[key]) return cachedInteriorTex[key];

  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = variant === 'dd' ? '#cfc7b8' : variant === 'local' ? '#dde7f7' : '#cbdcf5';
  ctx.fillRect(0, 0, 512, 128);

  // Riveted interior metal panel seams
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.22)';
  ctx.lineWidth = 2;
  for (let x = 0; x <= 512; x += 128) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 128);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
  ctx.fillRect(0, 0, 512, 10);
  ctx.fillRect(0, 114, 512, 14);

  // Subtle fare/safety notice sticker on wall panel
  ctx.fillStyle = '#fef3c7';
  ctx.fillRect(156, 26, 200, 62);
  ctx.strokeStyle = variant === 'dd' ? '#991b1b' : '#0369a1';
  ctx.lineWidth = 3;
  ctx.strokeRect(156, 26, 200, 62);
  ctx.fillStyle = '#111827';
  ctx.font = 'bold 16px "Hind Siliguri", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(
    variant === 'local' ? 'গড়াই পরিবহন · খুলনা-কুষ্টিয়া-পাবনা' : 'যবিপ্রবি পরিবহন · শৃঙ্খলা বজায় রাখুন',
    256,
    46
  );
  ctx.fillStyle = '#b91c1c';
  ctx.font = 'bold 13px "Hind Siliguri", sans-serif';
  ctx.fillText('ধূমপান নিষেধ · সাবধানে নামুন', 256, 72);

  const tex = finalizeColorTexture(c, 3, 1);
  cachedInteriorTex[key] = tex;
  return tex;
}

export function getBusCurtainTexture(variant: 'blue' | 'dd' | 'local'): THREE.CanvasTexture {
  const key = `bus_curtain_${variant}`;
  if (cachedInteriorTex[key]) return cachedInteriorTex[key];

  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 128;
  const ctx = c.getContext('2d')!;

  const mainCol = variant === 'dd' ? '#991b1b' : variant === 'local' ? '#0b3b9c' : '#1d4ed8';
  const foldDark = variant === 'dd' ? '#5c0e13' : variant === 'local' ? '#072b75' : '#1e3a8a';
  const foldHi = variant === 'dd' ? '#dc2626' : variant === 'local' ? '#2563eb' : '#3b82f6';

  ctx.fillStyle = mainCol;
  ctx.fillRect(0, 0, 64, 128);
  for (let x = 0; x < 64; x += 16) {
    ctx.fillStyle = foldHi;
    ctx.fillRect(x + 2, 0, 6, 128);
    ctx.fillStyle = foldDark;
    ctx.fillRect(x + 10, 0, 5, 128);
  }
  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 118, 64, 10);

  const tex = finalizeColorTexture(c);
  cachedInteriorTex[key] = tex;
  return tex;
}

export function getBurlapSackTexture(): THREE.CanvasTexture {
  const key = 'burlap_sack';
  if (cachedInteriorTex[key]) return cachedInteriorTex[key];

  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#c5b18e';
  ctx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 4) {
    ctx.fillStyle = y % 8 === 0 ? 'rgba(92, 68, 38, 0.22)' : 'rgba(255, 250, 235, 0.14)';
    ctx.fillRect(0, y, 128, 2);
  }
  for (let x = 0; x < 128; x += 4) {
    ctx.fillStyle = 'rgba(72, 52, 28, 0.16)';
    ctx.fillRect(x, 0, 2, 128);
  }
  // Red stencil stripe on rice/grain sack
  ctx.fillStyle = '#b91c1c';
  ctx.fillRect(0, 52, 128, 8);
  ctx.fillStyle = '#15803d';
  ctx.fillRect(0, 64, 128, 6);

  const tex = finalizeColorTexture(c);
  cachedInteriorTex[key] = tex;
  return tex;
}

export function createBlueMosaicTileTexture(repX = 4, repY = 1.5): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(0, 0, 256, 256);

  const cell = 16;
  const blues = ['#1b4d8e', '#235da6', '#163f76', '#2b6cb8', '#1d4f91', '#3175c5'];
  for (let y = 0; y < 256; y += cell) {
    for (let x = 0; x < 256; x += cell) {
      const idx = ((x / cell) * 7 + (y / cell) * 13) % blues.length;
      ctx.fillStyle = blues[idx];
      ctx.fillRect(x + 1, y + 1, cell - 2, cell - 2);
    }
  }
  return finalizeColorTexture(c, repX, repY);
}

export function createDarkLouverWallTexture(repX = 2, repY = 2): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#272a30';
  ctx.fillRect(0, 0, 256, 256);

  const bh = 24;
  const bw = 64;
  const tones = ['#343840', '#2b2e35', '#3d424b', '#23262c'];
  for (let r = 0; r < 11; r++) {
    const ox = (r % 2) * (bw * 0.5);
    for (let col = -1; col <= 4; col++) {
      ctx.fillStyle = tones[(r * 5 + col * 3 + 10) % tones.length];
      ctx.fillRect(col * bw + ox + 1.5, r * bh + 1.5, bw - 3, bh - 3);
    }
  }
  return finalizeColorTexture(c, repX, repY);
}

export function createJustTopPlaqueTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 192;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#dcdad3';
  ctx.fillRect(0, 0, 512, 192);
  ctx.strokeStyle = '#9ca3af';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 504, 184);

  ctx.fillStyle = '#1f2937';
  ctx.font = 'bold 28px "Hind Siliguri", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('যশোর বিজ্ঞান ও প্রযুক্তি বিশ্ববিদ্যালয়', 256, 60);
  ctx.font = 'bold 20px sans-serif';
  ctx.fillStyle = '#374151';
  ctx.fillText('JASHORE UNIVERSITY OF SCIENCE & TECHNOLOGY', 256, 106);
  ctx.font = 'bold 18px "Hind Siliguri", sans-serif';
  ctx.fillStyle = '#7f1d1d';
  ctx.fillText('স্থাপিত: ২০০৭ · যশোর-৭৪০৮', 256, 148);

  return finalizeColorTexture(c);
}

export function createJustMemorialBoardTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 320;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#1f242c';
  ctx.fillRect(0, 0, 256, 320);
  ctx.strokeStyle = '#d4d4d8';
  ctx.lineWidth = 8;
  ctx.strokeRect(6, 6, 244, 308);

  ctx.fillStyle = '#e5e7eb';
  ctx.fillRect(16, 16, 224, 288);

  const bgCols = ['#dc2626', '#2563eb', '#0f766e', '#b45309', '#4f46e5', '#15803d', '#991b1b'];
  const spots: Array<[number, number, number]> = [
    [128, 72, 34],
    [62, 120, 26],
    [194, 120, 26],
    [68, 206, 28],
    [188, 206, 28],
    [128, 168, 28],
    [128, 252, 26],
  ];
  spots.forEach(([cx, cy, r], i) => {
    ctx.fillStyle = bgCols[i % bgCols.length];
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c88c60';
    ctx.beginPath();
    ctx.arc(cx, cy - r * 0.12, r * 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#18181b';
    ctx.beginPath();
    ctx.arc(cx, cy - r * 0.25, r * 0.44, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(cx - r * 0.42, cy + r * 0.34, r * 0.84, r * 0.42);
  });

  return finalizeColorTexture(c);
}

export function createJustDirectionalSignTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#0f6a40';
  ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 496, 240);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 31px "Hind Siliguri", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('যশোর বিজ্ঞান ও প্রযুক্তি বিশ্ববিদ্যালয়', 256, 56);

  ctx.font = 'bold 21px sans-serif';
  ctx.fillText('JASHORE UNIVERSITY OF SCIENCE &', 256, 108);
  ctx.fillText('TECHNOLOGY', 256, 138);

  // Thick white directional right arrow
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(160, 178, 150, 22);
  ctx.beginPath();
  ctx.moveTo(310, 160);
  ctx.lineTo(356, 189);
  ctx.lineTo(310, 218);
  ctx.closePath();
  ctx.fill();

  ctx.font = 'bold 17px "Hind Siliguri", sans-serif';
  ctx.fillText('স্বাধীনতা সড়ক · যশোর', 256, 228);

  return finalizeColorTexture(c);
}

export function createWallPlaqueTexture(
  text: string,
  bg = '#ede9e0',
  fg = '#7f1d1d'
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 80;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 80);
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 252, 76);
  ctx.fillStyle = fg;
  ctx.font = 'bold 32px "Hind Siliguri", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 128, 42);
  return finalizeColorTexture(c);
}

export function createPolePosterWrapTexture(seed = 0): THREE.CanvasTexture {
  const bucket = ((seed % 6) + 6) % 6;
  const key = `pole_poster_${bucket}`;
  if (staticEnvTexCache[key]) return staticEnvTexCache[key];
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  // Concrete pole base
  ctx.fillStyle = '#9ca3af';
  ctx.fillRect(0, 0, 128, 256);

  const posterBgs = ['#fef08a', '#ffffff', '#fecaca', '#bae6fd', '#fde68a', '#dcfce7'];
  const posterFgs = ['#b91c1c', '#1e3a8a', '#14532d', '#7c2d12', '#111827'];
  for (let i = 0; i < 6; i++) {
    const y = 16 + i * 38;
    const bg = posterBgs[(i + bucket) % posterBgs.length];
    const fg = posterFgs[(i * 2 + bucket) % posterFgs.length];
    ctx.fillStyle = bg;
    ctx.fillRect(6, y, 116, 32);
    ctx.strokeStyle = fg;
    ctx.lineWidth = 2;
    ctx.strokeRect(7, y + 1, 114, 30);
    ctx.fillStyle = fg;
    ctx.fillRect(14, y + 7, 100, 6);
    ctx.fillRect(22, y + 18, 84, 5);
  }
  const tex = finalizeColorTexture(c);
  staticEnvTexCache[key] = tex;
  return tex;
}

export function createShopFacadeBannerTexture(
  title: string,
  subtitle: string,
  bg: string,
  fg: string,
  accent: string
): THREE.CanvasTexture {
  const key = `shop_banner_${title}_${subtitle}_${bg}_${fg}_${accent}`;
  if (staticEnvTexCache[key]) return staticEnvTexCache[key];
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 128);
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, 512, 22);
  ctx.fillRect(0, 112, 512, 16);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 5;
  ctx.strokeRect(3, 3, 506, 122);

  ctx.fillStyle = fg;
  ctx.font = 'bold 34px "Hind Siliguri", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 256, 56);

  ctx.font = 'bold 20px "Hind Siliguri", sans-serif';
  ctx.fillText(subtitle, 256, 94);

  const tex = finalizeColorTexture(c);
  staticEnvTexCache[key] = tex;
  return tex;
}

export function createColorfulCampusFenceTexture(): THREE.CanvasTexture {
  const key = 'colorful_campus_fence';
  if (staticEnvTexCache[key]) return staticEnvTexCache[key];
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d')!;

  const cols = ['#d97706', '#b91c1c', '#f3ead8', '#facc15', '#e2e8f0'];
  const stripeW = 256 / 8;
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = cols[i % cols.length];
    ctx.fillRect(i * stripeW, 0, stripeW, 128);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
    ctx.fillRect(i * stripeW, 0, 3, 128);
  }
  const tex = finalizeColorTexture(c, 5, 1);
  staticEnvTexCache[key] = tex;
  return tex;
}

export function createCorrugatedTinTexture(
  baseHex: string,
  ribHex: string,
  repX = 4,
  repY = 2
): THREE.CanvasTexture {
  const key = `tin_${baseHex}_${ribHex}_${repX}_${repY}`;
  if (staticEnvTexCache[key]) return staticEnvTexCache[key];
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 128, 128);
  for (let x = 0; x < 128; x += 8) {
    ctx.fillStyle = ribHex;
    ctx.fillRect(x, 0, 3, 128);
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(x + 3, 0, 2, 128);
  }
  const tex = finalizeColorTexture(c, repX, repY);
  staticEnvTexCache[key] = tex;
  return tex;
}

export function createHangingSnacksTexture(): THREE.CanvasTexture {
  const key = 'hanging_snacks';
  if (staticEnvTexCache[key]) return staticEnvTexCache[key];
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = 'rgba(15, 23, 42, 0.15)';
  ctx.fillRect(0, 0, 128, 128);
  const cols = ['#ef4444', '#facc15', '#22c55e', '#3b82f6', '#f97316', '#ec4899'];
  for (let col = 0; col < 5; col++) {
    for (let row = 0; row < 4; row++) {
      ctx.fillStyle = cols[(col + row * 2) % cols.length];
      ctx.fillRect(8 + col * 24, 8 + row * 29, 18, 24);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(11 + col * 24, 15 + row * 29, 12, 6);
    }
  }
  const tex = finalizeColorTexture(c);
  staticEnvTexCache[key] = tex;
  return tex;
}

export function createFloralWallTileTexture(repX = 3, repY = 4): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#dcdcdc';
  ctx.fillRect(0, 0, 256, 256);

  const cell = 64;
  for (let y = 0; y < 256; y += cell) {
    for (let x = 0; x < 256; x += cell) {
      ctx.strokeStyle = '#9ca3af';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 1, y + 1, cell - 2, cell - 2);

      // Classic Bangladeshi grey/white rosette tile pattern
      const cx = x + cell * 0.5;
      const cy = y + cell * 0.5;
      ctx.strokeStyle = '#6b7280';
      ctx.lineWidth = 1.6;
      for (let p = 0; p < 8; p++) {
        const ang = (p / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.ellipse(
          cx + Math.cos(ang) * 14,
          cy + Math.sin(ang) * 14,
          9,
          4.5,
          ang,
          0,
          Math.PI * 2
        );
        ctx.stroke();
      }
      ctx.fillStyle = '#4b5563';
      ctx.beginPath();
      ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return finalizeColorTexture(c, repX, repY);
}

export function createCobbleApronTexture(repX = 3, repY = 2): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#d6d3d1';
  ctx.fillRect(0, 0, 256, 256);

  const tones = ['#78350f', '#9a3412', '#57534e', '#a16207', '#44403c', '#b45309'];
  for (let i = 0; i < 140; i++) {
    const x = (i * 53 + (i % 7) * 11) % 244;
    const y = (i * 97 + (i % 5) * 13) % 244;
    ctx.fillStyle = tones[i % tones.length];
    ctx.fillRect(x, y, 10 + (i % 3) * 4, 8 + ((i + 1) % 3) * 4);
  }
  return finalizeColorTexture(c, repX, repY);
}

export function createFloralTinPatternTexture(repX = 3, repY = 2): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  // Dark teal-green corrugated tin base with vertical rib shading
  ctx.fillStyle = '#145a46';
  ctx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 10) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
    ctx.fillRect(x, 0, 3, 256);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.fillRect(x + 4, 0, 2, 256);
  }

  // Painted bright pink & magenta floral vines (03:55-03:57 hut)
  for (let r = 0; r < 5; r++) {
    for (let col = 0; col < 5; col++) {
      const cx = 26 + col * 52 + (r % 2) * 18;
      const cy = 26 + r * 52;
      ctx.fillStyle = '#ec4899';
      for (let p = 0; p < 5; p++) {
        const a = (p / 5) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(cx + Math.cos(a) * 9, cy + Math.sin(a) * 9, 5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(cx, cy, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return finalizeColorTexture(c, repX, repY);
}

export function createPlanBMosaicBannerTexture(title = 'Plan B'): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d')!;

  const tiles = ['#ef4444', '#facc15', '#22c55e', '#3b82f6', '#ec4899', '#f97316', '#06b6d4'];
  const cw = 32;
  const ch = 32;
  for (let y = 0; y < 128; y += ch) {
    for (let x = 0; x < 512; x += cw) {
      ctx.fillStyle = tiles[((x / cw) * 5 + (y / ch) * 3) % tiles.length];
      ctx.fillRect(x + 1, y + 1, cw - 2, ch - 2);
    }
  }

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(156, 18, 200, 92);
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 5;
  ctx.strokeRect(156, 18, 200, 92);

  ctx.fillStyle = '#111827';
  ctx.font = 'bold 50px "Fredoka", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 256, 66);

  return finalizeColorTexture(c);
}

export function createFoodCartArtTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 192;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#0284c7';
  ctx.fillRect(0, 0, 256, 192);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 0, 256, 36);
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(0, 148, 256, 44);

  // Stylized snack & fuchka plate circles
  [64, 128, 192].forEach((cx, i) => {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx, 92, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = i === 0 ? '#d97706' : i === 1 ? '#dc2626' : '#16a34a';
    ctx.beginPath();
    ctx.arc(cx, 92, 18, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.fillStyle = '#7f1d1d';
  ctx.font = 'bold 20px "Hind Siliguri", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('স্পেশাল ফুচকা ও চটপটি', 128, 18);

  return finalizeColorTexture(c);
}

export function createCampusFenceMuralTexture(variant = 0): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 160;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = variant % 2 === 0 ? '#0f172a' : '#1e1b4b';
  ctx.fillRect(0, 0, 512, 160);

  // Colorful folk mandala wheel + painted wave bands (03:04-03:11)
  const rings = ['#ef4444', '#facc15', '#22c55e', '#38bdf8', '#f97316'];
  for (let r = 0; r < 5; r++) {
    ctx.strokeStyle = rings[r];
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(110, 80, 62 - r * 11, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.fillStyle = '#f97316';
  ctx.fillRect(210, 26, 276, 18);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(210, 56, 230, 16);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px "Hind Siliguri", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(variant % 2 === 0 ? 'নবান্ন · যবিপ্রবি' : 'তারুণ্যের জয়গান', 214, 114);

  return finalizeColorTexture(c);
}

export function createTelecomBannerTexture(
  brand: 'airtel' | 'telenor' | 'breaktime' | 'hasan' | 'matrichaya' | 'lovely'
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d')!;

  if (brand === 'airtel') {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, 512, 128);
    ctx.fillStyle = '#ea580c';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(290, 0);
    ctx.quadraticCurveTo(230, 80, 120, 128);
    ctx.lineTo(0, 128);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#dc2626';
    ctx.font = 'bold 54px "Fredoka", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('airtel', 360, 56);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px "Hind Siliguri", sans-serif';
    ctx.fillText('সাইফুল টি স্টোর', 122, 68);
  } else if (brand === 'telenor') {
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, 504, 120);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 36px "Hind Siliguri", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('গ্রামীণফোন · টেলিনর', 256, 48);
    ctx.fillStyle = '#bae6fd';
    ctx.font = 'bold 22px "Hind Siliguri", sans-serif';
    ctx.fillText('রিচার্জ · বিকাশ · কোল্ড ড্রিংকস', 256, 92);
  } else if (brand === 'breaktime') {
    ctx.fillStyle = '#1f2937';
    ctx.fillRect(0, 0, 512, 128);
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(0, 90);
    ctx.quadraticCurveTo(256, 30, 512, 85);
    ctx.lineTo(512, 128);
    ctx.lineTo(0, 128);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 44px "Fredoka", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Break time ☕', 240, 48);
  } else if (brand === 'hasan') {
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, 504, 120);
    ctx.fillStyle = '#92400e';
    ctx.font = 'bold 36px "Hind Siliguri", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('হাসান টি স্টোর', 220, 50);
    ctx.fillStyle = '#15803d';
    ctx.font = 'bold 21px "Hind Siliguri", sans-serif';
    ctx.fillText('চা · বিস্কুট · চানাচুর · কোল্ড ড্রিংকস', 230, 92);
  } else if (brand === 'matrichaya') {
    ctx.fillStyle = '#7f1d1d';
    ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 5;
    ctx.strokeRect(4, 4, 504, 120);
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(68, 64, 38, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c88c60';
    ctx.beginPath();
    ctx.arc(68, 56, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 34px "Hind Siliguri", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('মাতৃছায়া ভ্যারাইটিজ', 300, 52);
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 20px "Hind Siliguri", sans-serif';
    ctx.fillText('পান · চা · কাঠ · নিত্যপ্রয়োজনীয় সামগ্রী', 300, 92);
  } else {
    ctx.fillStyle = '#fff7ed';
    ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 5;
    ctx.strokeRect(4, 4, 504, 120);
    ctx.fillStyle = '#b91c1c';
    ctx.font = 'bold 36px "Hind Siliguri", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('লাভলী হোটেল', 256, 46);
    ctx.fillStyle = '#15803d';
    ctx.font = 'bold 21px "Hind Siliguri", sans-serif';
    ctx.fillText('ভাত · মাছ · মাংস · ডাল · ভর্তা', 256, 90);
  }

  return finalizeColorTexture(c);
}

export function createJustMiniSuperShopBannerTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 640;
  c.height = 176;
  const ctx = c.getContext('2d')!;

  // Left 62%: Warm golden-cream Super Shop banner ("স্বাদে সেরা পুষ্টিতে ভরা · জাস্ট মিনি সুপার শপ ।")
  const goldGrad = ctx.createLinearGradient(0, 0, 396, 176);
  goldGrad.addColorStop(0, '#f3d886');
  goldGrad.addColorStop(0.55, '#fce9a4');
  goldGrad.addColorStop(1, '#efd37e');
  ctx.fillStyle = goldGrad;
  ctx.fillRect(0, 0, 396, 176);

  // Warm stylized bread/snack display graphic on left + sliced bread loaf on right of left panel
  ctx.fillStyle = '#c88c5c';
  ctx.beginPath();
  ctx.arc(46, 70, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fef3c7';
  ctx.fillRect(16, 94, 72, 34);
  ctx.fillStyle = '#78350f';
  ctx.fillRect(308, 42, 68, 52);
  ctx.fillStyle = '#fde68a';
  ctx.fillRect(316, 50, 52, 38);

  // Red tagline badge
  ctx.fillStyle = '#b91c1c';
  ctx.font = 'bold 21px "Hind Siliguri", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('স্বাদে সেরা পুষ্টিতে ভরা', 206, 56);

  // Bold dark brown main store name
  ctx.fillStyle = '#451a03';
  ctx.font = 'bold 31px "Hind Siliguri", sans-serif';
  ctx.fillText('জাস্ট মিনি সুপার শপ ।', 206, 126);

  // Divider line
  ctx.fillStyle = '#9ca3af';
  ctx.fillRect(396, 0, 3, 176);

  // Right 38%: Pink & White bKash panel ("বেতন পাই বিকাশ-এ · বিকাশ")
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(399, 0, 241, 176);
  ctx.fillStyle = '#e11d68';
  ctx.fillRect(466, 12, 162, 118);

  // Customer portrait circle on left of bKash box
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(405, 16, 56, 110);
  ctx.fillStyle = '#c28b68';
  ctx.beginPath();
  ctx.arc(433, 52, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f43f5e';
  ctx.fillRect(416, 68, 34, 48);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px "Hind Siliguri", sans-serif';
  ctx.fillText('বেতন পাই', 544, 48);
  ctx.font = 'bold 25px "Hind Siliguri", sans-serif';
  ctx.fillText('বিকাশ-এ', 544, 82);

  // White bottom strip with pink bird + shop credit
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(399, 134, 241, 42);
  ctx.fillStyle = '#db2777';
  ctx.beginPath();
  ctx.moveTo(598, 144);
  ctx.lineTo(622, 152);
  ctx.lineTo(604, 168);
  ctx.closePath();
  ctx.fill();
  ctx.font = 'bold 22px "Hind Siliguri", sans-serif';
  ctx.fillText('বিকাশ', 555, 156);
  ctx.fillStyle = '#1e293b';
  ctx.font = 'bold 11px "Hind Siliguri", sans-serif';
  ctx.fillText('মেসার্স জাস্ট মিনি সুপার শপ', 468, 156);

  return finalizeColorTexture(c);
}

export function createNagadValanceTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 64;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#b91c1c';
  ctx.fillRect(0, 0, 512, 64);

  for (let i = 0; i < 4; i++) {
    const x = i * 128;
    ctx.fillStyle = i % 2 === 0 ? '#dc2626' : '#fef2f2';
    ctx.fillRect(x + 2, 4, 124, 56);
    ctx.fillStyle = i % 2 === 0 ? '#ffffff' : '#b91c1c';
    ctx.font = 'bold 15px "Hind Siliguri", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(i % 2 === 0 ? 'নগদ ক্যাশ আউট' : 'সুবিধা ডাবল!', x + 64, 24);
    ctx.fillStyle = i % 2 === 0 ? '#fde047' : '#dc2626';
    ctx.font = 'bold 17px "Hind Siliguri", sans-serif';
    ctx.fillText(i % 2 === 0 ? '৳১৪.৯০' : 'নগদ', x + 64, 46);
  }

  return finalizeColorTexture(c);
}

export function createIslamiBankAtmSignTexture(isBlade = false): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = isBlade ? 192 : 512;
  c.height = isBlade ? 256 : 160;
  const ctx = c.getContext('2d')!;

  // Brushed sage-grey weathered metallic plaque matching the screenshots
  const grad = ctx.createLinearGradient(0, 0, c.width, c.height);
  grad.addColorStop(0, '#96a69d');
  grad.addColorStop(0.5, '#a8b6ae');
  grad.addColorStop(1, '#84958c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, c.width, c.height);

  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, c.width - 6, c.height - 6);

  const drawLogo = (lx: number, ly: number, r: number) => {
    ctx.save();
    ctx.beginPath();
    ctx.arc(lx, ly, r, 0, Math.PI * 2);
    ctx.strokeStyle = '#14532d';
    ctx.lineWidth = Math.max(3, r * 0.14);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(lx, ly, r * 0.68, 0.2, Math.PI * 1.8);
    ctx.strokeStyle = '#166534';
    ctx.lineWidth = Math.max(2, r * 0.12);
    ctx.stroke();
    ctx.fillStyle = '#14532d';
    ctx.fillRect(lx - r * 0.12, ly - r * 0.36, r * 0.24, r * 0.72);
    ctx.restore();
  };

  if (isBlade) {
    drawLogo(96, 62, 34);
    ctx.fillStyle = '#1e293b';
    ctx.font = 'bold 21px "Hind Siliguri", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('ইসলামী ব্যাংক', 96, 124);
    ctx.font = 'bold 14px "Hind Siliguri", sans-serif';
    ctx.fillText('বাংলাদেশ পিএলসি', 96, 150);
    ctx.fillStyle = '#1f2937';
    ctx.font = 'bold 46px sans-serif';
    ctx.fillText('ATM', 96, 206);
  } else {
    drawLogo(82, 72, 38);
    // 24/7 circle badge at bottom-left
    ctx.strokeStyle = '#14532d';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(38, 128, 16, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#14532d';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('24/7', 38, 128);

    ctx.fillStyle = '#1e293b';
    ctx.font = 'bold 34px "Hind Siliguri", sans-serif';
    ctx.fillText('ইসলামী ব্যাংক', 290, 52);
    ctx.font = 'bold 18px "Hind Siliguri", sans-serif';
    ctx.fillText('বাংলাদেশ পিএলসি', 290, 86);
    ctx.fillStyle = '#1f2937';
    ctx.font = 'bold 44px sans-serif';
    ctx.fillText('ATM', 286, 128);
  }

  return finalizeColorTexture(c);
}

export function createDbblAgentBannerTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 360;
  c.height = 144;
  const ctx = c.getContext('2d')!;

  // White header strip with Dutch-Bangla Bank PLC
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 360, 42);
  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.arc(28, 21, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1d4ed8';
  ctx.beginPath();
  ctx.arc(38, 21, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 19px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('Dutch-Bangla Bank PLC', 56, 22);

  // Deep royal-blue agent banking lower section
  ctx.fillStyle = '#1e40af';
  ctx.fillRect(0, 42, 360, 102);
  ctx.strokeStyle = '#93c5fd';
  ctx.lineWidth = 3;
  ctx.strokeRect(4, 45, 352, 95);

  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.font = 'bold 20px "Hind Siliguri", sans-serif';
  ctx.fillText('সুলতান কুরিয়ার সার্ভিস (কোড ABT)', 180, 74);
  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 16px "Hind Siliguri", sans-serif';
  ctx.fillText('এজেন্ট ব্যাংকিং · টাকা জমা ও উত্তোলন', 180, 104);
  ctx.fillStyle = '#dbeafe';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('Mob: 01719-630397 · 01985-736350', 180, 128);

  return finalizeColorTexture(c);
}

export function createFoodVillageGableTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 192;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 512, 192);

  // Curved arched canopy tympanum matching the real Food Village tin roof gable
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(8, 178);
  ctx.quadraticCurveTo(256, -24, 504, 178);
  ctx.closePath();
  ctx.clip();

  const skyGrad = ctx.createLinearGradient(0, 20, 0, 178);
  skyGrad.addColorStop(0, '#0369a1');
  skyGrad.addColorStop(0.65, '#0284c7');
  skyGrad.addColorStop(1, '#0c4a6e');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, 512, 192);

  // White food-plate box vignettes on left and right sides
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(28, 92, 96, 48);
  ctx.fillRect(388, 92, 96, 48);
  ctx.fillStyle = '#cbd5e1';
  ctx.beginPath();
  ctx.arc(76, 116, 16, 0, Math.PI * 2);
  ctx.arc(436, 116, 16, 0, Math.PI * 2);
  ctx.fill();

  // Bold white "ফুড ভিলেজ" title
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 54px "Hind Siliguri", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('ফুড ভিলেজ', 256, 68);

  // Subtitle
  ctx.fillStyle = '#e0f2fe';
  ctx.font = 'bold 21px "Hind Siliguri", sans-serif';
  ctx.fillText('এখানে সকল মানের খাবার ও চা পাওয়া যায়', 256, 118);

  // Bottom dark strip with location & mobile
  ctx.fillStyle = '#082f49';
  ctx.fillRect(0, 146, 512, 34);
  ctx.fillStyle = '#bae6fd';
  ctx.font = 'bold 14px "Hind Siliguri", sans-serif';
  ctx.fillText('যবিপ্রবি মেইন গেটের বিপরীতে · মোবাঃ ০১৭৩০-৭১৯৪২৩', 256, 162);

  // Subtle center vertical roof support rib
  ctx.fillStyle = 'rgba(120, 90, 68, 0.72)';
  ctx.fillRect(253, 8, 6, 170);
  ctx.restore();

  // Outer white arch trim
  ctx.beginPath();
  ctx.moveTo(8, 178);
  ctx.quadraticCurveTo(256, -24, 504, 178);
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 6;
  ctx.stroke();

  return finalizeColorTexture(c);
}

export function createAllaharDanHotelBannerTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 384;
  c.height = 112;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#f0fdf4';
  ctx.fillRect(0, 0, 384, 112);

  // Biryani/curry plate photo circle on left
  ctx.fillStyle = '#d97706';
  ctx.beginPath();
  ctx.arc(54, 48, 32, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fef08a';
  ctx.beginPath();
  ctx.arc(54, 48, 22, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#b91c1c';
  ctx.font = 'bold 30px "Hind Siliguri", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('আল্লাহর দান', 230, 34);

  ctx.fillStyle = '#1e293b';
  ctx.font = 'bold 19px "Hind Siliguri", sans-serif';
  ctx.fillText('হোটেল এন্ড রেস্টুরেন্ট', 230, 66);

  ctx.fillStyle = '#14532d';
  ctx.fillRect(0, 86, 384, 26);
  ctx.fillStyle = '#fef08a';
  ctx.font = 'bold 13px "Hind Siliguri", sans-serif';
  ctx.fillText('যশোর বিজ্ঞান ও প্রযুক্তি বিশ্ববিদ্যালয়ের সামনে', 192, 99);

  return finalizeColorTexture(c);
}

export function createFloralBldgValanceTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 768;
  c.height = 96;
  const ctx = c.getContext('2d')!;

  // Left half (0..384): Pink bKash "সুবিধা ডাবল · ১৪.৯০"
  ctx.fillStyle = '#e11d68';
  ctx.fillRect(0, 0, 384, 96);
  for (let i = 0; i < 2; i++) {
    const bx = i * 192;
    ctx.fillStyle = '#fef2f2';
    ctx.fillRect(bx + 6, 8, 180, 80);
    ctx.fillStyle = '#db2777';
    ctx.font = 'bold 17px "Hind Siliguri", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('সুবিধা ডাবল', bx + 48, 34);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(bx + 86, 16, 48, 60);
    ctx.fillStyle = '#b91c1c';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText('৳১৪.৯০', bx + 110, 48);
    ctx.fillStyle = '#db2777';
    ctx.font = 'bold 18px "Hind Siliguri", sans-serif';
    ctx.fillText('বিকাশ', bx + 158, 62);
  }

  // Center-right (384..576): Red & White Nagad
  ctx.fillStyle = '#b91c1c';
  ctx.fillRect(384, 0, 192, 96);
  ctx.fillStyle = '#fef2f2';
  ctx.fillRect(390, 8, 180, 80);
  ctx.fillStyle = '#b91c1c';
  ctx.font = 'bold 16px "Hind Siliguri", sans-serif';
  ctx.fillText('সর্বনিম্ন ক্যাশ আউট', 452, 32);
  ctx.fillText('চার্জ নগদ-এ', 452, 62);
  ctx.fillStyle = '#ea580c';
  ctx.font = 'bold 21px "Hind Siliguri", sans-serif';
  ctx.fillText('নগদ', 540, 48);

  // Far-right (576..768): Purple & White Rocket
  ctx.fillStyle = '#6d28d9';
  ctx.fillRect(576, 0, 192, 96);
  ctx.fillStyle = '#f5f3ff';
  ctx.fillRect(582, 8, 180, 80);
  ctx.fillStyle = '#5b21b6';
  ctx.font = 'bold 26px "Hind Siliguri", sans-serif';
  ctx.fillText('রকেট', 648, 46);
  ctx.fillStyle = '#7c3aed';
  ctx.font = 'bold 14px "Hind Siliguri", sans-serif';
  ctx.fillText('ক্যাশ আউট ৳৯', 718, 66);

  return finalizeColorTexture(c);
}

export function createSkittoBannerTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 96;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#fde047';
  ctx.fillRect(0, 0, 256, 96);
  ctx.fillStyle = '#7e22ce';
  ctx.fillRect(8, 10, 86, 44);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px "Hind Siliguri", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('স্কিটো', 51, 32);

  ctx.fillStyle = '#1e293b';
  ctx.font = 'bold 15px "Hind Siliguri", sans-serif';
  ctx.fillText('রিলোড ও সিম পাওয়া যায়', 172, 30);
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('01673-548614 · 01712-090516', 128, 72);

  return finalizeColorTexture(c);
}

export function createTerrazzoMosaicApronTexture(repeatX = 3, repeatY = 1): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  // Terracotta mortar & tile base
  ctx.fillStyle = '#b97a68';
  ctx.fillRect(0, 0, 512, 512);

  // Reddish tile border grid
  ctx.strokeStyle = '#9c5a4a';
  ctx.lineWidth = 4;
  for (let gx = 0; gx <= 512; gx += 64) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, gx);
    ctx.lineTo(512, gx);
    ctx.stroke();
  }

  // Two signature white broken-marble terrazzo inlay panels matching 022341/022347
  const panels = [
    [28, 64, 196, 384],
    [286, 64, 196, 384],
  ];
  panels.forEach(([px, py, pw, ph], pIdx) => {
    ctx.fillStyle = '#ebe6dc';
    ctx.fillRect(px, py, pw, ph);
    ctx.strokeStyle = '#9c5a4a';
    ctx.lineWidth = 6;
    ctx.strokeRect(px, py, pw, ph);

    for (let i = 0; i < 150; i++) {
      const sx = px + 8 + ((i * 47 + pIdx * 31) % (pw - 18));
      const sy = py + 8 + ((i * 73 + pIdx * 19) % (ph - 18));
      const sw = 8 + (i % 9);
      const sh = 7 + ((i * 3) % 8);
      ctx.fillStyle = i % 5 === 0 ? '#9ca3af' : i % 3 === 0 ? '#1f2937' : '#374151';
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + sw, sy + (i % 4));
      ctx.lineTo(sx + sw - 2, sy + sh);
      ctx.lineTo(sx + 2, sy + sh - (i % 3));
      ctx.closePath();
      ctx.fill();
    }
  });

  const tex = finalizeColorTexture(c);
  tex.repeat.set(repeatX, repeatY);
  return tex;
}

export function createArafatPhotostatBannerTexture(variant: 'main' | 'side' = 'main'): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = variant === 'main' ? 512 : 360;
  c.height = variant === 'main' ? 160 : 120;
  const ctx = c.getContext('2d')!;

  if (variant === 'main') {
    const grad = ctx.createLinearGradient(0, 0, 512, 160);
    grad.addColorStop(0, '#c7e3ec');
    grad.addColorStop(0.55, '#dcedf3');
    grad.addColorStop(1, '#b6d8e4');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 160);

    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, 508, 156);

    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 31px "Hind Siliguri", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('খন্দকার আরাফাত ফটোস্ট্যাট এন্ড স্টেশনারী', 248, 32);

    ctx.fillStyle = '#1e3a8a';
    ctx.font = 'bold 17px "Hind Siliguri", sans-serif';
    ctx.fillText('রঙ্গীন কালার প্রিন্ট ও থিসিস বুক বাইন্ডিং করা হয়', 244, 66);

    ctx.fillStyle = '#334155';
    ctx.font = 'bold 14px "Hind Siliguri", sans-serif';
    ctx.fillText('এবং ছবি থেকে ছবি প্রিন্ট করা হয় · যবিপ্রবি গেট', 238, 94);

    ctx.fillStyle = '#0f766e';
    ctx.fillRect(0, 126, 512, 34);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 13px "Hind Siliguri", sans-serif';
    ctx.fillText('যশোর বিজ্ঞান ও প্রযুক্তি বিশ্ববিদ্যালয় (গেইট সংলগ্ন) · মোবা: ০১৭১২-...', 240, 143);

    // Small portrait inset at bottom-right matching 022341
    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(452, 82, 48, 66);
    ctx.fillStyle = '#94a3b8';
    ctx.beginPath();
    ctx.arc(476, 102, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(462, 116, 28, 28);
  } else {
    ctx.fillStyle = '#e0f2fe';
    ctx.fillRect(0, 0, 360, 120);
    ctx.fillStyle = '#0f766e';
    ctx.fillRect(198, 12, 144, 52);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SEYLON', 270, 30);
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText('FAMILY BLEND', 270, 50);

    ctx.fillStyle = '#14532d';
    ctx.fillRect(0, 82, 360, 38);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 18px "Hind Siliguri", sans-serif';
    ctx.fillText('খন্দকার আরাফাত ফটোস্ট্যাট', 180, 101);
  }

  return finalizeColorTexture(c);
}

export function createMintGraffitiPillarTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#b4d6bc';
  ctx.fillRect(0, 0, 128, 256);

  // Scuffed lower dark concrete grime
  ctx.fillStyle = '#526058';
  ctx.fillRect(0, 218, 128, 38);

  // Hand-painted black Bengali wall lettering ("বুক বাইন্ডিং হয়")
  ctx.fillStyle = '#1e293b';
  ctx.font = 'bold 26px "Hind Siliguri", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('বুক', 64, 112);
  ctx.fillText('বাইন্ডিং', 64, 144);
  ctx.fillText('হয়', 64, 176);

  return finalizeColorTexture(c);
}

export function createJannatiPhotocopyBannerTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 144;
  const ctx = c.getContext('2d')!;

  // White upper band with Seylon green box + product packets
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 512, 92);

  // Tea packet graphics on left
  ctx.fillStyle = '#facc15';
  ctx.fillRect(18, 16, 44, 58);
  ctx.fillStyle = '#16a34a';
  ctx.fillRect(70, 20, 40, 54);
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(28, 28, 24, 24);

  // SEYLON FAMILY BLEND green logo badge
  ctx.fillStyle = '#15803d';
  ctx.fillRect(236, 10, 198, 72);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('SEYLON', 335, 32);
  ctx.font = 'bold 17px sans-serif';
  ctx.fillText('FAMILY BLEND', 335, 60);

  // Emerald green lower strip with white Bengali shop name
  ctx.fillStyle = '#14532d';
  ctx.fillRect(0, 92, 512, 52);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px "Hind Siliguri", sans-serif';
  ctx.fillText('জান্নাতী ফটোকপি এন্ড স্টুডিও | প্রোঃ মোঃ শহিদ', 256, 118);

  return finalizeColorTexture(c);
}

export function createHomeOfHopeBannerTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 144;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#fefce8';
  ctx.fillRect(0, 0, 512, 144);
  ctx.strokeStyle = '#0284c7';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, 506, 138);

  // Top red/orange title
  ctx.fillStyle = '#c2410c';
  ctx.font = 'bold 26px "Hind Siliguri", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('এইচ.এস.সি ও এডমিশন কোচিং', 278, 30);

  // Blue bold HOME OF HOPE
  ctx.fillStyle = '#1d4ed8';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText('HOME OF HOPE', 318, 74);

  // Logo crest on left
  ctx.fillStyle = '#0284c7';
  ctx.fillRect(16, 16, 56, 56);
  ctx.fillStyle = '#fef08a';
  ctx.beginPath();
  ctx.arc(44, 42, 16, 0, Math.PI * 2);
  ctx.fill();

  // Bottom green strip
  ctx.fillStyle = '#15803d';
  ctx.fillRect(6, 110, 500, 28);
  ctx.fillStyle = '#fef08a';
  ctx.font = 'bold 14px "Hind Siliguri", sans-serif';
  ctx.fillText('বিজ্ঞান · মানবিক · ব্যবসায় শিক্ষা · যবিপ্রবি রোড, যশোর', 256, 124);

  return finalizeColorTexture(c);
}

export function createThelvisaSignTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 144;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 512, 144);
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 508, 140);

  ctx.fillStyle = '#111827';
  ctx.font = 'bold 54px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('thelvisa.com', 256, 48);

  // Red maple leaf accent dot
  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.arc(348, 32, 9, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#334155';
  ctx.font = 'bold 21px sans-serif';
  ctx.fillText('• Student Visa • Work Permit • Immigration', 256, 96);
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('JASHORE: 01908 40 20 91   CANADA: +1 604 6080 777', 256, 124);

  return finalizeColorTexture(c);
}

export function createRuhulStoreBannerTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 384;
  c.height = 112;
  const ctx = c.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 384, 0);
  grad.addColorStop(0, '#4ade80');
  grad.addColorStop(0.5, '#facc15');
  grad.addColorStop(1, '#38bdf8');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 384, 112);

  ctx.strokeStyle = '#15803d';
  ctx.lineWidth = 5;
  ctx.strokeRect(3, 3, 378, 106);

  ctx.fillStyle = '#b91c1c';
  ctx.font = 'bold 42px "Hind Siliguri", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('রুহুল স্টোর', 192, 44);

  ctx.fillStyle = '#1e3a8a';
  ctx.font = 'bold 17px "Hind Siliguri", sans-serif';
  ctx.fillText('এখানে চা, কফি, বিস্কুট ও বিকাশ/নগদ করা হয়', 192, 86);

  return finalizeColorTexture(c);
}

export function createBloomCoachingBannerTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 384;
  c.height = 160;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 384, 160);
  ctx.strokeStyle = '#15803d';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, 378, 154);

  ctx.fillStyle = '#dc2626';
  ctx.font = 'bold 34px "Hind Siliguri", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('ব্লুম কৃষি নিয়োগ কোচিং', 192, 46);

  ctx.fillStyle = '#14532d';
  ctx.font = 'bold 20px "Hind Siliguri", sans-serif';
  ctx.fillText('নতুন ব্যাচে ভর্তি চলছে', 192, 92);

  ctx.fillStyle = '#1e293b';
  ctx.font = 'bold 16px "Hind Siliguri", sans-serif';
  ctx.fillText('যশোর বিজ্ঞান ও প্রযুক্তি বিশ্ববিদ্যালয় গেট', 192, 130);

  return finalizeColorTexture(c);
}

export function createAgraniBankBannerTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 176;
  const ctx = c.getContext('2d')!;

  // Deep Agrani Bank emerald-forest green top fascia
  ctx.fillStyle = '#065f46';
  ctx.fillRect(0, 0, 1024, 128);
  ctx.fillStyle = '#044e3a';
  ctx.fillRect(0, 0, 1024, 10);

  // Subtle geometric circular emblem in middle
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(522, 66, 28, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.arc(522, 66, 13, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'right';
  ctx.font = 'bold 46px "Hind Siliguri", sans-serif';
  ctx.fillText('অগ্রণী ব্যাংক পিএলসি.', 480, 68);

  ctx.textAlign = 'left';
  ctx.font = 'bold 44px sans-serif';
  ctx.fillText('Agrani Bank PLC.', 566, 68);

  // Narrow light grey-white subtitle strip along the bottom edge
  ctx.fillStyle = '#e5e7eb';
  ctx.fillRect(0, 128, 1024, 48);
  ctx.fillStyle = '#111827';
  ctx.textAlign = 'center';
  ctx.font = 'bold 23px "Hind Siliguri", sans-serif';
  ctx.fillText('যশোর বিজ্ঞান ও প্রযুক্তি বিশ্ববিদ্যালয় শাখা, যশোর', 512, 152);

  return finalizeColorTexture(c);
}

export function createXpressMoneyStandeeTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 192;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 192, 256);
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(0, 0, 192, 118);
  ctx.fillStyle = '#065f46';
  ctx.fillRect(0, 214, 192, 42);

  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText('XPRESS', 96, 44);
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('MONEY', 96, 82);

  ctx.fillStyle = '#1e293b';
  ctx.font = 'bold 18px "Hind Siliguri", sans-serif';
  ctx.fillText('সহজ ও দ্রুত', 96, 154);
  ctx.fillText('রেমিট্যান্স সেবা', 96, 184);

  ctx.fillStyle = '#fef08a';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('Agrani Bank PLC.', 96, 235);

  return finalizeColorTexture(c);
}

export function createSheikhPhotostatBannerTexture(variant: 'fascia' | 'aframe' = 'fascia'): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  if (variant === 'aframe') {
    c.width = 256;
    c.height = 320;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#3b2416';
    ctx.fillRect(0, 0, 256, 320);
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, 240, 304);
    ctx.fillStyle = '#fef08a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 34px "Hind Siliguri", sans-serif';
    ctx.fillText('শেখ', 128, 66);
    ctx.fillText('ফটোস্ট্যাট', 128, 116);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px "Hind Siliguri", sans-serif';
    ctx.fillText('এন্ড ফটোকপি', 128, 168);
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 19px "Hind Siliguri", sans-serif';
    ctx.fillText('কম্পিউটার কম্পোজ', 128, 224);
    ctx.fillText('কালার প্রিন্ট · বাইন্ডিং', 128, 260);
    return finalizeColorTexture(c);
  }

  c.width = 512;
  c.height = 144;
  const ctx = c.getContext('2d')!;
  // Left 46% pale mint-cream SEYLON FAMILY BLEND + Right 54% deep teal শেখ ফটোস্ট্যাট (003703)
  ctx.fillStyle = '#e6f0ec';
  ctx.fillRect(0, 0, 236, 144);
  ctx.fillStyle = '#1b4b4c';
  ctx.fillRect(236, 0, 276, 144);

  // SEYLON green logo box on left
  ctx.fillStyle = '#15803d';
  ctx.fillRect(62, 16, 114, 52);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('SEYLON', 119, 34);
  ctx.font = 'bold 12px sans-serif';
  ctx.fillText('FAMILY BLEND', 119, 56);

  ctx.fillStyle = '#0f3d42';
  ctx.font = 'bold 15px "Hind Siliguri", sans-serif';
  ctx.fillText('ফটোকপি · প্রিন্ট · কম্পোজ', 118, 108);

  // Right side: শেখ ফটোস্ট্যাট
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px "Hind Siliguri", sans-serif';
  ctx.fillText('শেখ', 374, 34);
  ctx.fillText('ফটোস্ট্যাট', 374, 72);
  ctx.fillStyle = '#fef08a';
  ctx.font = 'bold 14px "Hind Siliguri", sans-serif';
  ctx.fillText('প্রোঃ শেখ আসাদুল ইসলাম (রোকন)', 374, 106);
  ctx.fillStyle = '#cbd5e1';
  ctx.font = 'bold 12px "Hind Siliguri", sans-serif';
  ctx.fillText('যবিপ্রবি গেট, চুড়ামনকাঠি, যশোর', 374, 128);

  return finalizeColorTexture(c);
}

export function createMayerDoaStoreBannerTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 144;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#fef3c7';
  ctx.fillRect(0, 0, 512, 144);
  ctx.fillStyle = '#b45309';
  ctx.fillRect(0, 0, 512, 12);
  ctx.fillStyle = '#15803d';
  ctx.fillRect(0, 116, 512, 28);

  // Decorative grocery product blocks on left & right
  [18, 56, 420, 456].forEach((bx, i) => {
    ctx.fillStyle = i % 2 === 0 ? '#dc2626' : '#0284c7';
    ctx.fillRect(bx, 28, 32, 68);
  });

  ctx.fillStyle = '#7c2d12';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 38px "Hind Siliguri", sans-serif';
  ctx.fillText('মায়ের দোয়া স্টোর', 256, 54);

  ctx.fillStyle = '#1f2937';
  ctx.font = 'bold 17px "Hind Siliguri", sans-serif';
  ctx.fillText('এখানে চা, বিস্কুট, পানীয় ও মুদি মালামাল পাওয়া যায়', 256, 94);

  ctx.fillStyle = '#fef08a';
  ctx.font = 'bold 14px "Hind Siliguri", sans-serif';
  ctx.fillText('যবিপ্রবি রোড · চুড়ামনকাঠি, যশোর', 256, 130);

  return finalizeColorTexture(c);
}

export function createTarinStoreBannerTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 176;
  const ctx = c.getContext('2d')!;

  // Left 40% off-white panel with sweeping orange/navy curve + right 60% deep navy তারিন স্টোর (003716)
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(0, 0, 210, 176);
  ctx.fillStyle = '#0f2744';
  ctx.fillRect(210, 0, 302, 176);

  ctx.strokeStyle = '#9a3412';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(10, 148);
  ctx.quadraticCurveTo(95, 58, 200, 96);
  ctx.stroke();

  ctx.fillStyle = '#0f2744';
  ctx.beginPath();
  ctx.arc(95, 76, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText('TEA', 95, 76);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 42px "Hind Siliguri", sans-serif';
  ctx.fillText('তারিন স্টোর', 362, 56);

  ctx.fillStyle = '#fef08a';
  ctx.font = 'bold 18px "Hind Siliguri", sans-serif';
  ctx.fillText('প্রোঃ মোঃ আব্দুল মান্নান', 362, 100);

  ctx.fillStyle = '#cbd5e1';
  ctx.font = 'bold 14px "Hind Siliguri", sans-serif';
  ctx.fillText('কমিটি গেট, সদর, যশোর', 362, 132);
  ctx.fillText('মোবাঃ ০১৭১৮-...', 362, 154);

  return finalizeColorTexture(c);
}

export function createIficBankFasciaTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 768;
  c.height = 128;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#e7e2d8';
  ctx.fillRect(0, 0, 768, 128);
  ctx.strokeStyle = '#9ca3af';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 764, 124);

  // Red/blue IFIC square accent on left
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(28, 28, 72, 72);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('IFIC', 64, 64);

  ctx.fillStyle = '#1f2937';
  ctx.font = 'bold 44px "Hind Siliguri", sans-serif';
  ctx.fillText('আইএফআইসি ব্যাংক লিমিটেড', 420, 56);

  ctx.fillStyle = '#b91c1c';
  ctx.font = 'bold 20px "Hind Siliguri", sans-serif';
  ctx.fillText('যশোর বিজ্ঞান ও প্রযুক্তি বিশ্ববিদ্যালয় উপশাখা', 420, 98);

  return finalizeColorTexture(c);
}

export function createIficPosterTrioTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 768;
  c.height = 240;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#d6d3cb';
  ctx.fillRect(0, 0, 768, 240);

  const panels = [20, 266, 512];
  panels.forEach((px, idx) => {
    const grad = ctx.createLinearGradient(px, 14, px + 236, 224);
    grad.addColorStop(0, idx === 1 ? '#0369a1' : '#0284c7');
    grad.addColorStop(1, '#e0f2fe');
    ctx.fillStyle = grad;
    ctx.fillRect(px, 14, 236, 212);
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 4;
    ctx.strokeRect(px, 14, 236, 212);

    // Stylized silhouette figures inside poster
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(px + 120, 88, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = idx === 1 ? '#1e3a8a' : '#334155';
    ctx.fillRect(px + 88, 118, 64, 92);

    // Corner IFIC badge
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(px + 14, 24, 52, 24);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText('IFIC', px + 40, 36);
  });

  return finalizeColorTexture(c);
}

export function createIficRemittanceBoardTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 384;
  c.height = 144;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 384, 144);
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(0, 0, 384, 56);
  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 380, 140);

  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 28px sans-serif';
  ctx.fillText('IFIC BANK', 192, 28);

  ctx.fillStyle = '#b91c1c';
  ctx.font = 'bold 20px "Hind Siliguri", sans-serif';
  ctx.fillText('রেমিট্যান্স সেবার অন্যতম সহযোগী', 192, 86);
  ctx.fillStyle = '#1e293b';
  ctx.font = 'bold 16px "Hind Siliguri", sans-serif';
  ctx.fillText('সহজ অ্যাকাউন্ট ও এটিএম সেবা', 192, 120);

  return finalizeColorTexture(c);
}

export function createIficBladeSignTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 192;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 192, 256);
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 5;
  ctx.strokeRect(3, 3, 186, 250);

  ctx.fillStyle = '#dc2626';
  ctx.fillRect(46, 48, 100, 62);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText('IFIC', 96, 79);

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('BANK', 96, 150);
  ctx.fillStyle = '#0369a1';
  ctx.font = 'bold 17px "Hind Siliguri", sans-serif';
  ctx.fillText('উপশাখা', 96, 196);

  return finalizeColorTexture(c);
}

export function createShamimHotelBannerTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 144;
  const ctx = c.getContext('2d')!;

  // Dark navy/indigo ground with gold headline and red bottom strip (P4_10)
  ctx.fillStyle = '#141e33';
  ctx.fillRect(0, 0, 512, 114);
  ctx.fillStyle = '#b91c1c';
  ctx.fillRect(0, 114, 512, 30);

  // Dish photo medallions on left & right
  [50, 462].forEach((cx) => {
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(cx, 56, 32, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fef3c7';
    ctx.beginPath();
    ctx.arc(cx, 56, 22, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.fillStyle = '#facc15';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 37px "Hind Siliguri", sans-serif';
  ctx.fillText('শামীম ভাইয়ের হোটেল', 256, 46);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 17px "Hind Siliguri", sans-serif';
  ctx.fillText('সকাল ও দুপুরের টাটকা খাবার · এন্ড রেস্টুরেন্ট', 256, 88);

  ctx.fillStyle = '#fef08a';
  ctx.font = 'bold 14px "Hind Siliguri", sans-serif';
  ctx.fillText('ভাত · মাছ · মাংস · পরোটা · চা-নাস্তা', 256, 129);

  return finalizeColorTexture(c);
}

export function createFoodChoicePolePosterTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 192;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 0, 256, 192);
  ctx.fillStyle = '#111827';
  ctx.fillRect(0, 134, 256, 58);
  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = 5;
  ctx.strokeRect(3, 3, 250, 186);

  ctx.fillStyle = '#111827';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 31px "Hind Siliguri", sans-serif';
  ctx.fillText('ফুড চয়েস হোটেল', 128, 48);
  ctx.font = 'bold 26px "Hind Siliguri", sans-serif';
  ctx.fillText('এন্ড রেস্টুরেন্ট', 128, 92);

  ctx.fillStyle = '#fef08a';
  ctx.font = 'bold 18px "Hind Siliguri", sans-serif';
  ctx.fillText('মানসম্মত খাবার · যবিপ্রবি রোড', 128, 163);

  return finalizeColorTexture(c);
}

export function createHotelChoiceBannerTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 384;
  c.height = 112;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#f1f5f9';
  ctx.fillRect(0, 0, 384, 112);
  ctx.fillStyle = '#0f766e';
  ctx.fillRect(0, 0, 384, 24);
  ctx.strokeStyle = '#0f766e';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 380, 108);

  ctx.fillStyle = '#0f172a';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 34px "Hind Siliguri", sans-serif';
  ctx.fillText('হোটেল চয়েস এন্ড ফুডস', 192, 60);

  ctx.fillStyle = '#0369a1';
  ctx.font = 'bold 16px "Hind Siliguri", sans-serif';
  ctx.fillText('নিরাপদ ও সুস্বাদু খাবারের নিশ্চয়তা', 192, 94);

  return finalizeColorTexture(c);
}

export function createAstoriaCampusSignTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 320;
  const ctx = c.getContext('2d')!;

  // Transparent-like raw concrete backdrop matching building wall (003848)
  ctx.fillStyle = '#a6a39c';
  ctx.fillRect(0, 0, 256, 320);

  // Round dark forest-green Astoria emblem
  ctx.fillStyle = '#193b25';
  ctx.beginPath();
  ctx.arc(128, 108, 86, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#d4cbb8';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(128, 108, 72, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#f8fafc';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 28px serif';
  ctx.fillText('Astoria', 128, 108);

  // White rectangular plate underneath: "Astoria Campus"
  ctx.fillStyle = '#f1f5f9';
  ctx.fillRect(14, 218, 228, 66);
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 3;
  ctx.strokeRect(14, 218, 228, 66);

  ctx.fillStyle = '#1f2937';
  ctx.font = 'bold 26px serif';
  ctx.fillText('Astoria Campus', 128, 251);

  return finalizeColorTexture(c);
}

export function createLabConcernBannerTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 504, 120);

  ctx.fillStyle = '#b91c1c';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 46px sans-serif';
  ctx.fillText('LAB-CONCERN', 256, 48);

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 18px "Hind Siliguri", sans-serif';
  ctx.fillText('সায়েন্টিফিক ইনস্ট্রুমেন্ট · ল্যাব কেমিক্যাল ও স্টেশনারী', 256, 98);

  return finalizeColorTexture(c);
}

export function createChaulerArothBannerTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 512, 128);
  ctx.fillStyle = '#15803d';
  ctx.fillRect(0, 0, 512, 28);
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(0, 100, 512, 28);

  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 15px "Hind Siliguri", sans-serif';
  ctx.fillText('পাইকারি ও খুচরা বিক্রেতা', 256, 14);

  ctx.fillStyle = '#b91c1c';
  ctx.font = 'bold 34px "Hind Siliguri", sans-serif';
  ctx.fillText('মায়ের দোয়া চাউলের আড়ৎ', 256, 66);

  ctx.fillStyle = '#fef08a';
  ctx.font = 'bold 14px "Hind Siliguri", sans-serif';
  ctx.fillText('উন্নতমানের চাল ও ডালের নির্ভরযোগ্য প্রতিষ্ঠান', 256, 114);

  return finalizeColorTexture(c);
}

export function createUjjolTeaAirtelBannerTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 144;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#e11d24';
  ctx.fillRect(0, 0, 512, 144);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 96, 512, 48);

  // Stylized white Airtel curved ribbon mark on left
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(64, 48, 28, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e11d24';
  ctx.beginPath();
  ctx.arc(70, 52, 14, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 54px sans-serif';
  ctx.fillText('airtel', 112, 48);

  ctx.fillStyle = '#b91c1c';
  ctx.textAlign = 'center';
  ctx.font = 'bold 28px "Hind Siliguri", sans-serif';
  ctx.fillText('উজ্জ্বল টি স্টোর · যবিপ্রবি রোড', 256, 120);

  return finalizeColorTexture(c);
}

export function createAponHotelBannerTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 144;
  const ctx = c.getContext('2d')!;

  // White main signboard + right yellow All-Time Cake panel (matches P6_11, P7_1)
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 368, 144);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(368, 0, 144, 144);

  ctx.strokeStyle = '#7f1d1d';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 364, 140);

  ctx.fillStyle = '#991b1b';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 44px "Hind Siliguri", sans-serif';
  ctx.fillText('আপন হোটেল', 184, 54);

  ctx.fillStyle = '#1e293b';
  ctx.font = 'bold 18px "Hind Siliguri", sans-serif';
  ctx.fillText('প্রোঃ মোঃ শহিদুল ইসলাম', 184, 102);

  ctx.fillStyle = '#b91c1c';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('ALL TIME', 440, 46);
  ctx.fillStyle = '#111827';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText('Family Cake', 440, 88);

  return finalizeColorTexture(c);
}

export function createOpurHotelBannerTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 384;
  c.height = 128;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 384, 128);
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(0, 0, 384, 22);
  ctx.fillStyle = '#14532d';
  ctx.fillRect(0, 102, 384, 26);

  ctx.fillStyle = '#b91c1c';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 40px "Hind Siliguri", sans-serif';
  ctx.fillText('অপুর হোটেল', 192, 62);

  ctx.fillStyle = '#fef08a';
  ctx.font = 'bold 14px "Hind Siliguri", sans-serif';
  ctx.fillText('সকালের নাস্তা ও দুপুরের ভাত পাওয়া যায়', 192, 115);

  return finalizeColorTexture(c);
}

export function createJonyStationeryBannerTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 640;
  c.height = 144;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#e0f2fe';
  ctx.fillRect(0, 0, 640, 110);
  ctx.fillStyle = '#15803d';
  ctx.fillRect(0, 110, 640, 34);
  ctx.strokeStyle = '#0284c7';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 636, 140);

  ctx.fillStyle = '#b91c1c';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 34px "Hind Siliguri", sans-serif';
  ctx.fillText('জনি স্টেশনারী এন্ড কনফেকশনারী শপ', 320, 48);

  ctx.fillStyle = '#1e3a8a';
  ctx.font = 'bold 18px "Hind Siliguri", sans-serif';
  ctx.fillText('খাতা-কলম, ফটোকপি, কোমল পানীয় ও বিস্কুট', 320, 88);

  ctx.fillStyle = '#fef08a';
  ctx.font = 'bold 15px "Hind Siliguri", sans-serif';
  ctx.fillText('যশোর বিজ্ঞান ও প্রযুক্তি বিশ্ববিদ্যালয় রোড, যশোর', 320, 127);

  return finalizeColorTexture(c);
}

export function createBharadewaBannerTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 384;
  c.height = 112;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 0, 384, 112);
  ctx.strokeStyle = '#991b1b';
  ctx.lineWidth = 5;
  ctx.strokeRect(3, 3, 378, 106);

  ctx.fillStyle = '#991b1b';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 36px "Hind Siliguri", sans-serif';
  ctx.fillText('ভাড়া দেওয়া হইবে', 192, 42);

  ctx.fillStyle = '#111827';
  ctx.font = 'bold 17px "Hind Siliguri", sans-serif';
  ctx.fillText('দোকান ও মেস রুম · যোগাযোগ: ০১৭১২-...', 192, 86);

  return finalizeColorTexture(c);
}

export function createBoishakhiHotelBannerTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 176;
  const ctx = c.getContext('2d')!;

  // Dark maroon/charcoal body with bright red-orange Bengali header & food circles (003940)
  ctx.fillStyle = '#1f171b';
  ctx.fillRect(0, 0, 512, 144);
  ctx.fillStyle = '#14532d';
  ctx.fillRect(0, 144, 512, 32);
  ctx.strokeStyle = '#b91c1c';
  ctx.lineWidth = 5;
  ctx.strokeRect(2, 2, 508, 172);

  // Dish photo blocks on left & right
  [46, 466].forEach((cx) => {
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(cx, 84, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fef3c7';
    ctx.beginPath();
    ctx.arc(cx, 84, 20, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.fillStyle = '#ef4444';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 35px "Hind Siliguri", sans-serif';
  ctx.fillText('বৈশাখী হোটেল এন্ড রেস্টুরেন্ট', 256, 30);

  ctx.fillStyle = '#facc15';
  ctx.font = 'bold 17px "Hind Siliguri", sans-serif';
  ctx.fillText('প্রোঃ মোঃ রায়হান পারভেজ · মোবাঃ ০১৭১২-...', 256, 66);

  ctx.fillStyle = '#e5e7eb';
  ctx.font = 'bold 14px "Hind Siliguri", sans-serif';
  ctx.fillText('এখানে সকালের নাস্তা, দুপুরের খাবার, ভাত, মাছ, মাংস পাওয়া যায়', 256, 102);

  ctx.fillStyle = '#fef08a';
  ctx.font = 'bold 14px "Hind Siliguri", sans-serif';
  ctx.fillText('যশোর বিজ্ঞান ও প্রযুক্তি বিশ্ববিদ্যালয় (অগ্রণী ব্যাংকের অপজিটে), যশোর', 256, 160);

  return finalizeColorTexture(c);
}

export function createUdvashTreeBannerTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 192;
  c.height = 384;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#581c87';
  ctx.fillRect(0, 0, 192, 384);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(8, 286, 176, 90);
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 5;
  ctx.strokeRect(4, 4, 184, 376);

  ctx.fillStyle = '#fef08a';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 34px "Hind Siliguri", sans-serif';
  ctx.fillText('ফাইনাল', 96, 52);
  ctx.fillText('রিভিশন', 96, 98);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 17px "Hind Siliguri", sans-serif';
  ctx.fillText('ডি-এডমিশন কোর্স', 96, 140);

  ctx.fillStyle = '#facc15';
  ctx.font = 'bold 46px sans-serif';
  ctx.fillText('50%', 96, 200);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 16px "Hind Siliguri", sans-serif';
  ctx.fillText('মডেল টেস্ট ও সলভ ক্লাস', 96, 248);

  ctx.fillStyle = '#991b1b';
  ctx.font = 'bold 26px "Hind Siliguri", sans-serif';
  ctx.fillText('উদ্ভাস-উন্মেষ', 96, 322);
  ctx.fillStyle = '#1f2937';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('যশোর শাখা · ০১৭১৩-...', 96, 356);

  return finalizeColorTexture(c);
}

export function createGroovedWhiteWallTexture(repX = 3, repY = 3): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#e8e5de';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle horizontal architectural facade grooves
  for (let y = 0; y < 256; y += 32) {
    ctx.fillStyle = '#c8c3b8';
    ctx.fillRect(0, y, 256, 3);
    ctx.fillStyle = '#f3f1ec';
    ctx.fillRect(0, y + 3, 256, 3);
  }
  return finalizeColorTexture(c, repX, repY);
}

export function createExposedBrickConcreteTexture(repX = 3, repY = 2): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  // Weathered dark-brown/red rural unplastered brick wall
  ctx.fillStyle = '#8b6f63';
  ctx.fillRect(0, 0, 256, 256);

  const brickColors = ['#7c3f34', '#8f4739', '#6e372e', '#9a5243'];
  const rowH = 16;
  const brickW = 32;
  for (let row = 0; row < 16; row++) {
    const offset = (row % 2) * 16;
    for (let col = -1; col < 9; col++) {
      const bx = col * brickW + offset;
      const by = row * rowH;
      ctx.fillStyle = brickColors[(row * 5 + col + 8) % brickColors.length];
      ctx.fillRect(bx + 1, by + 1, brickW - 2, rowH - 2);
    }
  }
  return finalizeColorTexture(c, repX, repY);
}

export function createSpeedBumpSignTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  ctx.clearRect(0, 0, 256, 256);
  // White triangle fill with bold red border
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = 22;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(128, 22);
  ctx.lineTo(234, 214);
  ctx.lineTo(22, 214);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Black speed bump road icon
  ctx.fillStyle = '#111827';
  ctx.fillRect(56, 178, 144, 12);
  ctx.beginPath();
  ctx.arc(128, 178, 28, Math.PI, 0);
  ctx.fill();

  return finalizeColorTexture(c);
}

export function createStripedAwningTexture(col1 = '#f8fafc', col2 = '#d6c7ae', repX = 4): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d')!;

  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 === 0 ? col1 : col2;
    ctx.fillRect(i * 32, 0, 32, 128);
  }
  return finalizeColorTexture(c, repX, 1);
}

export function createWhiteBrickTileWallTexture(repX = 4, repY = 4): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  // White exterior ceramic brick-tile facade with subtle grey grout lines (003649, 003703)
  ctx.fillStyle = '#c5c9cf';
  ctx.fillRect(0, 0, 256, 256);

  const rowH = 16;
  const tileW = 42;
  for (let row = 0; row < 16; row++) {
    const offset = (row % 2) * 21;
    for (let col = -1; col < 8; col++) {
      const tx = col * tileW + offset;
      const ty = row * rowH;
      ctx.fillStyle = (row + col) % 3 === 0 ? '#eef1f5' : '#e4e7ec';
      ctx.fillRect(tx + 1, ty + 1, tileW - 2, rowH - 2);
    }
  }
  return finalizeColorTexture(c, repX, repY);
}

export function createTahsinVarietiesBannerTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 176;
  const ctx = c.getContext('2d')!;

  // Upper yellow/cream food advertisement + red bottom Nagad strip (003703)
  ctx.fillStyle = '#fef3c7';
  ctx.fillRect(0, 0, 512, 124);
  ctx.fillStyle = '#b91c1c';
  ctx.fillRect(0, 124, 512, 52);

  // Decorative snack/cake boxes
  [22, 68, 412, 456].forEach((bx, i) => {
    ctx.fillStyle = i % 2 === 0 ? '#d97706' : '#dc2626';
    ctx.fillRect(bx, 18, 34, 56);
  });

  ctx.fillStyle = '#7c2d12';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 34px "Hind Siliguri", sans-serif';
  ctx.fillText('তাহসিন ভ্যারাইটিজ স্টোর', 256, 48);

  ctx.fillStyle = '#1e293b';
  ctx.font = 'bold 16px "Hind Siliguri", sans-serif';
  ctx.fillText('চা, বিস্কুট, কেক ও নিত্যপ্রয়োজনীয় দ্রব্য', 256, 94);

  ctx.fillStyle = '#fef08a';
  ctx.font = 'bold 20px "Hind Siliguri", sans-serif';
  ctx.fillText('সুবিধা ডাবল · ৫০ টাকা · নগদ', 256, 150);

  return finalizeColorTexture(c);
}

export function createYunuchStoreBannerTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 144;
  const ctx = c.getContext('2d')!;

  // Cream-orange banner with red "ইউনুচ স্টোর" & noodles/cup visuals on right (003826)
  ctx.fillStyle = '#fed7aa';
  ctx.fillRect(0, 0, 512, 144);
  ctx.fillStyle = '#ea580c';
  ctx.fillRect(0, 0, 512, 14);
  ctx.fillRect(0, 124, 512, 20);

  // Stylized product cup/pack illustrations on right half
  ctx.fillStyle = '#15803d';
  ctx.fillRect(280, 26, 56, 78);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(360, 32, 62, 68);
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(436, 28, 56, 74);

  ctx.fillStyle = '#b91c1c';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 42px "Hind Siliguri", sans-serif';
  ctx.fillText('ইউনুচ স্টোর', 138, 58);

  ctx.fillStyle = '#1f2937';
  ctx.font = 'bold 15px "Hind Siliguri", sans-serif';
  ctx.fillText('স্টেশনারী, নাস্তা ও কফি', 138, 100);

  return finalizeColorTexture(c);
}

export function createJakiaPharmacyBannerTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 144;
  const ctx = c.getContext('2d')!;

  // Royal-blue & yellow pharmacy board matching 003826 ("মেসার্স জাকিয়া ফার্মেসী")
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(0, 0, 512, 26);
  ctx.fillStyle = '#1e40af';
  ctx.fillRect(0, 26, 512, 90);
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(0, 116, 512, 28);

  ctx.fillStyle = '#0f172a';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 14px "Hind Siliguri", sans-serif';
  ctx.fillText('বিসমিল্লাহির রাহমানির রাহিম', 256, 13);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px "Hind Siliguri", sans-serif';
  ctx.fillText('মেসার্স জাকিয়া ফার্মেসী', 256, 56);

  ctx.fillStyle = '#fef08a';
  ctx.font = 'bold 17px "Hind Siliguri", sans-serif';
  ctx.fillText('প্রোঃ মোঃ আল-আমিন · সকল প্রকার এ্যালোপ্যাথিক ঔষধ', 256, 94);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 14px "Hind Siliguri", sans-serif';
  ctx.fillText('জরুরি ঔষধ ও ফ্লেক্সিলোড সেবা', 256, 130);

  return finalizeColorTexture(c);
}

export function createRocketValanceBannerTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 384;
  c.height = 96;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#7e22ce';
  ctx.fillRect(0, 0, 384, 96);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(108, 16, 168, 64);

  ctx.fillStyle = '#facc15';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 16px "Hind Siliguri", sans-serif';
  ctx.fillText('বিল পে করুন', 54, 48);

  ctx.fillStyle = '#7e22ce';
  ctx.font = 'bold 32px "Hind Siliguri", sans-serif';
  ctx.fillText('রকেট-এ', 192, 48);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 16px "Hind Siliguri", sans-serif';
  ctx.fillText('সহজ পেমেন্ট', 330, 48);

  return finalizeColorTexture(c);
}

export function createGrameenphoneSignTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 384;
  c.height = 144;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#0284c7';
  ctx.fillRect(0, 0, 384, 144);
  ctx.strokeStyle = '#e0f2fe';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 380, 140);

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(62, 56, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0284c7';
  ctx.beginPath();
  ctx.arc(68, 56, 14, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 30px "Hind Siliguri", sans-serif';
  ctx.fillText('গ্রামীণফোন', 106, 54);
  ctx.font = 'bold 18px "Hind Siliguri", sans-serif';
  ctx.fillText('দেশের ১ নম্বর নেটওয়ার্ক · মেসার্স জাকিয়া ফার্মেসী', 28, 112);

  return finalizeColorTexture(c);
}

export function createDentalChamberBannerTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#fef08a';
  ctx.fillRect(0, 0, 256, 128);
  ctx.fillStyle = '#1e3a8a';
  ctx.fillRect(0, 0, 256, 56);

  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 28px "Hind Siliguri", sans-serif';
  ctx.fillText('ডেন্টাল-চেম্বার', 128, 28);

  ctx.fillStyle = '#111827';
  ctx.font = 'bold 17px "Hind Siliguri", sans-serif';
  ctx.fillText('ডাঃ সঞ্জয় কুমার দেবনাথ', 128, 82);
  ctx.fillStyle = '#b91c1c';
  ctx.font = 'bold 14px "Hind Siliguri", sans-serif';
  ctx.fillText('দাঁত ও মুখের চিকিৎসা', 128, 110);

  return finalizeColorTexture(c);
}

export function createBkashNagadSideBannerTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 160;
  c.height = 240;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 160, 240);
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(0, 0, 160, 56);
  ctx.fillStyle = '#db2777';
  ctx.fillRect(0, 184, 160, 56);

  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 22px "Hind Siliguri", sans-serif';
  ctx.fillText('নগদ · বিকাশ', 80, 28);

  ctx.fillStyle = '#1e293b';
  ctx.font = 'bold 19px "Hind Siliguri", sans-serif';
  ctx.fillText('হোটেল বিল ও', 80, 102);
  ctx.fillText('মোবাইল ব্যাংকিং', 80, 138);

  ctx.fillStyle = '#fef08a';
  ctx.font = 'bold 18px "Hind Siliguri", sans-serif';
  ctx.fillText('ক্যাশ আউট', 80, 212);

  return finalizeColorTexture(c);
}

export function createShopRentalRedSignTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 384;
  c.height = 192;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#b91c1c';
  ctx.fillRect(0, 0, 384, 192);
  ctx.strokeStyle = '#fde047';
  ctx.lineWidth = 6;
  ctx.strokeRect(5, 5, 374, 182);

  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 34px "Hind Siliguri", sans-serif';
  ctx.fillText('এই স্টোর-দোকান', 192, 52);
  ctx.fillStyle = '#fef08a';
  ctx.font = 'bold 30px "Hind Siliguri", sans-serif';
  ctx.fillText('ভাড়া দেওয়া হইবে', 192, 98);

  ctx.fillStyle = '#1e293b';
  ctx.fillRect(28, 130, 328, 42);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('যোগাযোগঃ ০১৭৫৩-৭৩১৬৭৩', 192, 152);

  return finalizeColorTexture(c);
}

export function createBangaliyanaBannerTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 640;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  // Top colorful food photo header bar
  ctx.fillStyle = '#fde68a';
  ctx.fillRect(0, 0, 640, 46);
  const topThumbs = ['#dc2626', '#16a34a', '#d97706', '#ea580c', '#b45309', '#15803d'];
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = topThumbs[i];
    ctx.fillRect(8 + i * 105, 6, 94, 34);
    ctx.fillStyle = '#fef3c7';
    ctx.beginPath();
    ctx.arc(55 + i * 105, 23, 12, 0, Math.PI * 2);
    ctx.fill();
  }

  // Dark chocolate/charcoal main background
  ctx.fillStyle = '#1c1412';
  ctx.fillRect(0, 46, 640, 210);
  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 50, 632, 202);

  // Ornamental crimson/gold brand title
  ctx.fillStyle = '#ef4444';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 58px "Hind Siliguri", sans-serif';
  ctx.fillText('বাঙালিয়ানা', 320, 96);
  ctx.strokeStyle = '#fde047';
  ctx.lineWidth = 1.5;
  ctx.strokeText('বাঙালিয়ানা', 320, 96);

  ctx.fillStyle = '#fef08a';
  ctx.font = 'bold 18px "Hind Siliguri", sans-serif';
  ctx.fillText('সুস্বাদু ও রুচিশীল খাবারের সমাহার · যবিপ্রবি সংলগ্ন', 320, 138);

  // 5 signature circular dish photos across lower half
  const dishCols = ['#b91c1c', '#d97706', '#9a3412', '#ca8a04', '#7c2d12'];
  for (let i = 0; i < 5; i++) {
    const cx = 96 + i * 112;
    const cy = 194;
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(cx, cy, 33, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = dishCols[i];
    ctx.beginPath();
    ctx.arc(cx, cy, 29, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fef3c7';
    ctx.beginPath();
    ctx.arc(cx - 5, cy - 4, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#15803d';
    ctx.beginPath();
    ctx.arc(cx + 8, cy + 7, 7, 0, Math.PI * 2);
    ctx.fill();
  }

  return finalizeColorTexture(c);
}

export function createCoachingPoleBoardTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 320;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#15803d';
  ctx.fillRect(0, 0, 256, 320);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(10, 10, 236, 138);
  ctx.fillRect(10, 172, 236, 138);

  ctx.fillStyle = '#14532d';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 26px "Hind Siliguri", sans-serif';
  ctx.fillText('সবুজায়ন কোচিং', 128, 52);
  ctx.fillStyle = '#b91c1c';
  ctx.font = 'bold 20px "Hind Siliguri", sans-serif';
  ctx.fillText('ভর্তি চলছে · যবিপ্রবি', 128, 102);

  ctx.fillStyle = '#0369a1';
  ctx.font = 'bold 24px "Hind Siliguri", sans-serif';
  ctx.fillText('উন্নয়ন হোমিও হল', 128, 214);
  ctx.fillStyle = '#1e293b';
  ctx.font = 'bold 18px "Hind Siliguri", sans-serif';
  ctx.fillText('সকাল ৯টা – রাত ৯টা', 128, 266);

  return finalizeColorTexture(c);
}

export function createCyclistBillboardTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 384;
  const ctx = c.getContext('2d')!;

  // Sky-to-horizon backdrop
  const sky = ctx.createLinearGradient(0, 0, 0, 250);
  sky.addColorStop(0, '#bae6fd');
  sky.addColorStop(1, '#e0f2fe');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 512, 384);

  // Rolling green hills + asphalt curve
  ctx.fillStyle = '#65a30d';
  ctx.beginPath();
  ctx.moveTo(0, 255);
  ctx.quadraticCurveTo(150, 185, 310, 240);
  ctx.quadraticCurveTo(420, 200, 512, 235);
  ctx.lineTo(512, 384);
  ctx.lineTo(0, 384);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#475569';
  ctx.beginPath();
  ctx.moveTo(30, 384);
  ctx.quadraticCurveTo(210, 285, 420, 384);
  ctx.closePath();
  ctx.fill();

  // Cyclist silhouette on the right
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(275, 290, 36, 0, Math.PI * 2);
  ctx.arc(385, 290, 36, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#eab308';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(275, 290);
  ctx.lineTo(330, 230);
  ctx.lineTo(385, 290);
  ctx.moveTo(330, 230);
  ctx.lineTo(305, 195);
  ctx.stroke();
  // Rider torso + helmet
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.arc(325, 148, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#facc15';
  ctx.fillRect(304, 134, 42, 16);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(304, 174, 42, 62);

  // Bengali headline top-left
  ctx.fillStyle = '#14532d';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 38px "Hind Siliguri", sans-serif';
  ctx.fillText('জীবনের গতি', 28, 66);
  ctx.fillStyle = '#b91c1c';
  ctx.font = 'bold 26px "Hind Siliguri", sans-serif';
  ctx.fillText('চলুক নির্ভয়ে, সুস্থতায়', 28, 114);

  return finalizeColorTexture(c);
}

export function createFireUpBannerTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 144;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#111827';
  ctx.fillRect(0, 0, 512, 144);
  ctx.strokeStyle = '#ea580c';
  ctx.lineWidth = 5;
  ctx.strokeRect(3, 3, 506, 138);

  // Stylized orange/yellow flame emblems on left
  [54, 114].forEach((fx) => {
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(fx, 70, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(fx, 34);
    ctx.quadraticCurveTo(fx + 20, 62, fx, 90);
    ctx.quadraticCurveTo(fx - 20, 62, fx, 34);
    ctx.fill();
  });

  ctx.fillStyle = '#fde047';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'italic bold 60px sans-serif';
  ctx.fillText('FIRE UP!', 320, 68);

  ctx.fillStyle = '#f97316';
  ctx.font = 'bold 18px "Hind Siliguri", sans-serif';
  ctx.fillText('ফাস্ট ফুড · বার্গার · কফি · কোল্ড ড্রিংকস', 320, 118);

  return finalizeColorTexture(c);
}

export function createRuralAdBillboardTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#d9f99d';
  ctx.fillRect(0, 0, 512, 256);
  ctx.fillStyle = '#4d7c0f';
  ctx.fillRect(0, 165, 512, 91);

  // Left red emblem pill
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(22, 24, 156, 48);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 22px "Hind Siliguri", sans-serif';
  ctx.fillText('সমৃদ্ধ আগামী', 100, 48);

  // Right purple accent character block
  ctx.fillStyle = '#6d28d9';
  ctx.beginPath();
  ctx.arc(416, 108, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(382, 138, 68, 86);

  ctx.fillStyle = '#14532d';
  ctx.font = 'bold 34px "Hind Siliguri", sans-serif';
  ctx.fillText('কৃষি ও গ্রামীণ সেবা', 210, 112);
  ctx.fillStyle = '#1e3a8a';
  ctx.font = 'bold 22px "Hind Siliguri", sans-serif';
  ctx.fillText('আধুনিক প্রযুক্তিতে নিরাপদ ভবিষ্যৎ', 210, 152);

  return finalizeColorTexture(c);
}

export function createDiagonalMuralWallTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 512, 128);
  const stripeCols = ['#dc2626', '#2563eb', '#eab308', '#16a34a', '#ea580c', '#0284c7'];
  for (let i = -2; i < 16; i++) {
    ctx.fillStyle = stripeCols[((i % stripeCols.length) + stripeCols.length) % stripeCols.length];
    ctx.beginPath();
    const x0 = i * 44;
    ctx.moveTo(x0, 128);
    ctx.lineTo(x0 + 26, 128);
    ctx.lineTo(x0 + 68, 0);
    ctx.lineTo(x0 + 42, 0);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
  ctx.fillRect(0, 106, 512, 22);

  return finalizeColorTexture(c, 3, 1);
}

export function createLandNoticeSignTexture(variant: 'white' | 'black' = 'white'): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 384;
  c.height = 224;
  const ctx = c.getContext('2d')!;

  if (variant === 'black') {
    ctx.fillStyle = '#111827';
    ctx.fillRect(0, 0, 384, 224);
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, 376, 216);
    ctx.fillStyle = '#facc15';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 42px "Hind Siliguri", sans-serif';
    ctx.fillText('জমি বিক্রয় হইবে', 192, 74);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px "Hind Siliguri", sans-serif';
    ctx.fillText('যবিপ্রবি রোড সংলগ্ন · ১০ শতক', 192, 132);
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText('০১৭১২-০০০০০০', 192, 178);
  } else {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, 384, 224);
    ctx.strokeStyle = '#1e3a8a';
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, 376, 216);
    ctx.fillStyle = '#b91c1c';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 34px "Hind Siliguri", sans-serif';
    ctx.fillText('বিজ্ঞপ্তি / প্রস্তাবিত জমি', 192, 54);
    ctx.fillStyle = '#1e3a8a';
    ctx.fillRect(24, 88, 336, 46);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px "Hind Siliguri", sans-serif';
    ctx.fillText('যবিপ্রবি সংলগ্ন বাণিজ্যিক প্লট', 192, 111);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 22px "Hind Siliguri", sans-serif';
    ctx.fillText('যোগাযোগঃ স্থানীয় অফিস', 192, 172);
  }

  return finalizeColorTexture(c);
}

export function createDarkGoldNameplateTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 320;
  c.height = 160;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 320, 160);
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 5;
  ctx.strokeRect(6, 6, 308, 148);

  ctx.fillStyle = '#fde047';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText('MOHSIN MANSION', 160, 56);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 22px "Hind Siliguri", sans-serif';
  ctx.fillText('মহসিন ম্যানশন · স্বাধীনতা সড়ক', 160, 108);

  return finalizeColorTexture(c);
}

export function createCampusBlueBoardTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 320;
  c.height = 192;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#1e3a8a';
  ctx.fillRect(0, 0, 320, 192);
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, 312, 184);

  ctx.fillStyle = '#fef08a';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 28px "Hind Siliguri", sans-serif';
  ctx.fillText('যশোর বিজ্ঞান ও প্রযুক্তি', 160, 48);
  ctx.fillText('বিশ্ববিদ্যালয়', 160, 86);

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(24, 118, 272, 48);
  ctx.fillStyle = '#1e3a8a';
  ctx.font = 'bold 22px "Hind Siliguri", sans-serif';
  ctx.fillText('ক্যাম্পাস গেট · সংরক্ষিত এলাকা', 160, 142);

  return finalizeColorTexture(c);
}

const cachedHeadlightTex: Record<string, THREE.CanvasTexture> = {};

export function createHeadlightGroundTexture(dual: boolean): THREE.CanvasTexture {
  const key = dual ? 'hl_ground_dual' : 'hl_ground_single';
  if (cachedHeadlightTex[key]) return cachedHeadlightTex[key];

  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 256);

  const drawBeamLobe = (cxStart: number, cxEnd: number, halfWidthEnd: number, peakAlpha: number) => {
    const steps = 44;
    for (let i = 0; i < steps; i++) {
      const t = i / (steps - 1); // 0 = near bumper (y=248), 1 = far ahead (y=12)
      const y = 248 - t * 236;
      const cx = cxStart + (cxEnd - cxStart) * t;
      const rx = 11 + halfWidthEnd * Math.pow(t, 0.85);
      const ry = 14 + t * 26;

      // Fade smoothly at very near bumper (0..0.1) and far end (0.25..1.0)
      const nearFade = Math.min(1, t / 0.1);
      const farFade = Math.pow(Math.max(0, 1 - t), 1.45);
      const alpha = peakAlpha * nearFade * farFade;
      if (alpha <= 0.005) continue;

      ctx.save();
      ctx.translate(cx, y);
      ctx.scale(1, ry / rx);
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
      g.addColorStop(0, `rgba(255, 249, 224, ${alpha.toFixed(3)})`);
      g.addColorStop(0.45, `rgba(254, 240, 178, ${(alpha * 0.55).toFixed(3)})`);
      g.addColorStop(1, 'rgba(254, 232, 150, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  };

  if (dual) {
    drawBeamLobe(84, 62, 66, 0.34);
    drawBeamLobe(172, 194, 66, 0.34);
  } else {
    drawBeamLobe(128, 128, 76, 0.44);
  }

  // Soft edge vignette so zero hard borders exist anywhere on the quad
  ctx.globalCompositeOperation = 'destination-in';
  const mask = ctx.createLinearGradient(0, 256, 0, 0);
  mask.addColorStop(0, 'rgba(255,255,255,0)');
  mask.addColorStop(0.06, 'rgba(255,255,255,1)');
  mask.addColorStop(0.84, 'rgba(255,255,255,0.72)');
  mask.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = mask;
  ctx.fillRect(0, 0, 256, 256);

  const sideMask = ctx.createLinearGradient(0, 0, 256, 0);
  sideMask.addColorStop(0, 'rgba(255,255,255,0)');
  sideMask.addColorStop(0.12, 'rgba(255,255,255,1)');
  sideMask.addColorStop(0.88, 'rgba(255,255,255,1)');
  sideMask.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sideMask;
  ctx.fillRect(0, 0, 256, 256);
  ctx.globalCompositeOperation = 'source-over';

  const tex = finalizeColorTexture(c);
  cachedHeadlightTex[key] = tex;
  return tex;
}

export function createHeadlightConeTexture(): THREE.CanvasTexture {
  const key = 'hl_cone_soft';
  if (cachedHeadlightTex[key]) return cachedHeadlightTex[key];

  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 128, 128);

  // Cylinder UV: y=0 (v=1) is narrow lamp apex, y=128 (v=0) is far wide end
  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, 'rgba(255, 248, 214, 0)');
  grad.addColorStop(0.12, 'rgba(255, 248, 214, 0.85)');
  grad.addColorStop(0.45, 'rgba(254, 240, 178, 0.38)');
  grad.addColorStop(0.82, 'rgba(254, 232, 148, 0.08)');
  grad.addColorStop(1, 'rgba(254, 232, 148, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  const tex = finalizeColorTexture(c);
  cachedHeadlightTex[key] = tex;
  return tex;
}

export function createRadialLightPoolTexture(variant: 'street' | 'shop' | 'bulb'): THREE.CanvasTexture {
  const key = `radial_pool_${variant}`;
  if (cachedHeadlightTex[key]) return cachedHeadlightTex[key];

  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 128, 128);

  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  if (variant === 'bulb') {
    g.addColorStop(0, 'rgba(255, 250, 224, 0.95)');
    g.addColorStop(0.28, 'rgba(254, 224, 130, 0.58)');
    g.addColorStop(0.65, 'rgba(251, 191, 36, 0.16)');
    g.addColorStop(1, 'rgba(251, 191, 36, 0)');
  } else if (variant === 'shop') {
    g.addColorStop(0, 'rgba(255, 236, 179, 0.72)');
    g.addColorStop(0.42, 'rgba(253, 210, 118, 0.36)');
    g.addColorStop(0.78, 'rgba(245, 158, 11, 0.1)');
    g.addColorStop(1, 'rgba(245, 158, 11, 0)');
  } else {
    g.addColorStop(0, 'rgba(255, 228, 150, 0.68)');
    g.addColorStop(0.4, 'rgba(251, 191, 80, 0.32)');
    g.addColorStop(0.78, 'rgba(217, 140, 35, 0.09)');
    g.addColorStop(1, 'rgba(217, 140, 35, 0)');
  }

  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);

  const tex = finalizeColorTexture(c);
  cachedHeadlightTex[key] = tex;
  return tex;
}

