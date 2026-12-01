import * as THREE from 'three';

let maxAnisotropy = 1;
const cachedPaintScrapeTex: Record<number, THREE.CanvasTexture> = {};
const cachedCrackTexVariants: Record<number, THREE.CanvasTexture> = {};
const cachedShatterTexVariants: Record<string, THREE.CanvasTexture> = {};
const cachedHoleAlphaVariants: Record<string, THREE.CanvasTexture> = {};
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

export function createPatchedAsphaltTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  // Sun-bleached dusty grey Shadhinota Shorok asphalt
  ctx.fillStyle = '#737470';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle dusty beige-tan sandy edges bordering the asphalt
  const leftDust = ctx.createLinearGradient(0, 0, 34, 0);
  leftDust.addColorStop(0, '#b5a58b');
  leftDust.addColorStop(0.55, 'rgba(176, 160, 134, 0.45)');
  leftDust.addColorStop(1, 'rgba(115, 116, 112, 0)');
  ctx.fillStyle = leftDust;
  ctx.fillRect(0, 0, 34, 512);

  const rightDust = ctx.createLinearGradient(512, 0, 478, 0);
  rightDust.addColorStop(0, '#b5a58b');
  rightDust.addColorStop(0.55, 'rgba(176, 160, 134, 0.45)');
  rightDust.addColorStop(1, 'rgba(115, 116, 112, 0)');
  ctx.fillStyle = rightDust;
  ctx.fillRect(478, 0, 34, 512);

  // Subtle longitudinal tire wear tracks along the 2 lanes
  ctx.fillStyle = 'rgba(68, 70, 68, 0.24)';
  ctx.fillRect(88, 0, 98, 512);
  ctx.fillRect(326, 0, 98, 512);

  // Fine aggregate & sun-baked asphalt grain
  for (let i = 0; i < 2800; i++) {
    const v = 98 + ((i * 19) % 38);
    ctx.fillStyle = `rgb(${v},${v},${v - 3})`;
    ctx.fillRect((i * 73) % 512, (i * 137) % 512, 3, 3);
  }

  // Weathered tar repair patches
  for (let p = 0; p < 6; p++) {
    ctx.fillStyle = p % 2 === 0 ? 'rgba(72, 74, 72, 0.42)' : 'rgba(132, 130, 122, 0.34)';
    ctx.fillRect(46 + ((p * 67) % 340), (p * 79) % 410, 64 + (p % 3) * 24, 44 + (p % 2) * 32);
  }

  // Faint worn white solid edge lines matching Shadhinota Shorok video
  ctx.fillStyle = 'rgba(232, 232, 226, 0.56)';
  ctx.fillRect(18, 0, 7, 512);
  ctx.fillRect(487, 0, 7, 512);

  // Subtle transverse asphalt seam for crisp speed perception
  ctx.fillStyle = 'rgba(54, 54, 52, 0.36)';
  ctx.fillRect(28, 250, 456, 5);

  return finalizeColorTexture(c, 1, 10);
}

export function createBrickFootpathTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  // Authentic Shadhinota Shorok sun-baked sandy-beige unpaved road shoulder
  ctx.fillStyle = '#baa78c';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle dusty earth, fine gravel & dry soil mottling
  for (let i = 0; i < 1400; i++) {
    const shade = i % 4;
    ctx.fillStyle =
      shade === 0
        ? 'rgba(148, 128, 100, 0.34)'
        : shade === 1
          ? 'rgba(216, 200, 174, 0.30)'
          : shade === 2
            ? 'rgba(126, 110, 88, 0.22)'
            : 'rgba(170, 152, 124, 0.25)';
    ctx.fillRect((i * 43) % 256, (i * 89) % 256, 3 + (i % 3), 2 + (i % 3));
  }

  // Faint dusty tire/footpath wheel-wear tracks along the shoulder
  ctx.fillStyle = 'rgba(146, 130, 108, 0.22)';
  ctx.fillRect(36, 0, 44, 256);
  ctx.fillRect(156, 0, 38, 256);

  return finalizeColorTexture(c, 1, 16);
}

export function createRoadsideGrassVergeTexture(repeatX = 4, repeatY = 1): THREE.CanvasTexture {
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

export function createLocalBusSideTexture(busName: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  // Classic Bangladeshi Local Bus emerald green + yellow/red racing stripes
  ctx.fillStyle = '#15803d';
  ctx.fillRect(0, 0, 1024, 256);

  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 118, 1024, 34);
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(0, 152, 1024, 16);

  // Decorative folk border
  ctx.strokeStyle = '#fde047';
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 10, 1004, 236);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 46px "Hind Siliguri", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(busName, 512, 62);

  ctx.fillStyle = '#fef08a';
  ctx.font = 'bold 26px "Hind Siliguri", sans-serif';
  ctx.fillText('যশোর ↔ চুড়ামনকাটি ↔ যবিপ্রবি গেট (লোকাল)', 512, 206);

  return finalizeColorTexture(c);
}

export function createLocalBusWindshieldTexture(busName: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 384;
  const ctx = c.getContext('2d')!;

  const g = ctx.createLinearGradient(0, 0, 0, 384);
  g.addColorStop(0, 'rgba(15, 39, 54, 0.84)');
  g.addColorStop(0.45, 'rgba(30, 58, 76, 0.56)');
  g.addColorStop(1, 'rgba(17, 24, 39, 0.64)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 384);

  // Destination banner on top of windshield
  ctx.fillStyle = '#facc15';
  ctx.fillRect(24, 16, 464, 58);
  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = 4;
  ctx.strokeRect(24, 16, 464, 58);

  ctx.fillStyle = '#991b1b';
  ctx.font = 'bold 30px "Hind Siliguri", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(busName, 256, 45);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px "Hind Siliguri", sans-serif';
  ctx.fillText('যশোর - চুড়ামনকাটি - কালীগঞ্জ', 256, 104);

  // Helper / Route placard on dashboard
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(324, 316, 150, 38);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px "Hind Siliguri", sans-serif';
  ctx.fillText('সিটিং / লোকাল', 399, 336);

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
  return finalizeColorTexture(c, repX, repY);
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
  const v = ((Math.floor(variant) % 3) + 3) % 3;
  if (cachedPaintScrapeTex[v]) return cachedPaintScrapeTex[v];

  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 192;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 512, 192);

  const rand = makeSeededRand(701 + v * 97);
  const centerY = 96 + (v - 1) * 8;

  // 1. Dark curled chipped-paint outer border along the longitudinal scrape band
  for (let pass = 0; pass < 3; pass++) {
    ctx.beginPath();
    const topPts: Array<[number, number]> = [];
    const botPts: Array<[number, number]> = [];
    const steps = 18;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = 18 + t * 476;
      const env = Math.sin(Math.pow(t, 0.85) * Math.PI);
      const halfH = (22 + env * 34) * (pass === 0 ? 1.0 : pass === 1 ? 0.76 : 0.46);
      const jitterT = (rand() - 0.5) * 18 * env;
      const jitterB = (rand() - 0.5) * 18 * env;
      topPts.push([x, centerY - halfH + jitterT]);
      botPts.push([x, centerY + halfH + jitterB]);
    }
    ctx.moveTo(topPts[0][0], topPts[0][1]);
    for (let i = 1; i < topPts.length; i++) ctx.lineTo(topPts[i][0], topPts[i][1]);
    for (let i = botPts.length - 1; i >= 0; i--) ctx.lineTo(botPts[i][0], botPts[i][1]);
    ctx.closePath();

    if (pass === 0) {
      // Dark paint-edge lip / rubber transfer shadow
      ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
    } else if (pass === 1) {
      // Exposed chalky grey-white automotive primer undercoat
      ctx.fillStyle = 'rgba(203, 213, 225, 0.88)';
    } else {
      // Exposed bare stamped steel / sheet metal core
      const metalGrad = ctx.createLinearGradient(0, centerY - 24, 0, centerY + 24);
      metalGrad.addColorStop(0, 'rgba(100, 116, 139, 0.94)');
      metalGrad.addColorStop(0.5, 'rgba(148, 163, 184, 0.96)');
      metalGrad.addColorStop(1, 'rgba(71, 85, 105, 0.94)');
      ctx.fillStyle = metalGrad;
    }
    ctx.fill();
  }

  // 2. Jagged paint-chip flakes peeling away around the primer & metal scar
  for (let i = 0; i < 42; i++) {
    const fx = 28 + rand() * 456;
    const fy = centerY + (rand() - 0.5) * 92;
    const fw = 6 + rand() * 22;
    const fh = 3 + rand() * 9;
    ctx.fillStyle =
      i % 3 === 0
        ? 'rgba(241, 245, 249, 0.85)'
        : i % 3 === 1
          ? 'rgba(15, 23, 42, 0.72)'
          : 'rgba(148, 163, 184, 0.82)';
    ctx.beginPath();
    ctx.moveTo(fx, fy);
    ctx.lineTo(fx + fw * 0.6, fy - fh * 0.5);
    ctx.lineTo(fx + fw, fy + fh * 0.3);
    ctx.lineTo(fx + fw * 0.3, fy + fh);
    ctx.closePath();
    ctx.fill();
  }

  // 3. Sharp bright bare-metal gouges & dark abrasion grooves running horizontally
  for (let i = 0; i < 32; i++) {
    const sx = 24 + rand() * 260;
    const len = 70 + rand() * 195;
    const sy = centerY + (rand() - 0.5) * 68;
    const tilt = (rand() - 0.5) * 10;
    ctx.strokeStyle =
      i % 3 === 0
        ? 'rgba(248, 250, 252, 0.92)'
        : i % 3 === 1
          ? 'rgba(15, 23, 42, 0.76)'
          : 'rgba(226, 232, 240, 0.78)';
    ctx.lineWidth = i % 4 === 0 ? 2.6 : 1.4;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(Math.min(498, sx + len), sy + tilt);
    ctx.stroke();
  }

  // 4. Subtle light rust / wall dust tint in deepest scratches
  for (let i = 0; i < 10; i++) {
    const rx = 80 + rand() * 340;
    const ry = centerY + (rand() - 0.5) * 34;
    ctx.fillStyle = 'rgba(180, 120, 72, 0.28)';
    ctx.fillRect(rx, ry, 14 + rand() * 28, 3 + rand() * 5);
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
  const v = ((Math.floor(variant) % 6) + 6) % 6;
  if (cachedCrackTexVariants[v]) return cachedCrackTexVariants[v];

  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 512, 256);

  const rand = makeSeededRand(1300 + v * 173);

  // Subtle milky laminated PVB edge separation along frame-compression corner/edge (varies per variant)
  const cornerX = v % 2 === 0 ? 0 : 512;
  const cornerY = v < 3 ? 256 : 0;
  const edgeGrad = ctx.createLinearGradient(
    cornerX,
    cornerY,
    cornerX === 0 ? 185 : 327,
    cornerY === 256 ? 105 : 151
  );
  edgeGrad.addColorStop(0, 'rgba(226, 232, 240, 0.36)');
  edgeGrad.addColorStop(1, 'rgba(226, 232, 240, 0)');
  ctx.fillStyle = edgeGrad;
  ctx.fillRect(cornerX === 0 ? 0 : 320, cornerY === 256 ? 105 : 0, 192, 151);

  // Variant-specific asymmetric frame-compression crack topologies (NO circular rings!)
  const anchors: Array<[number, number]> = [
    [28, 256],
    [482, 256],
    [164, 256],
    [36, 0],
    [468, 0],
    [0, 128],
  ];
  const [ax, ay] = anchors[v];

  const mainSeams: Array<Array<[number, number]>> = [];
  for (let i = 0; i < 5; i++) {
    const tx = i === 0 ? 220 + rand() * 140 : i === 1 ? 512 - ax * 0.5 : rand() * 512;
    const ty = ay === 256 ? rand() * 150 : ay === 0 ? 110 + rand() * 146 : rand() * 256;
    mainSeams.push(buildStressSeam(ax + (rand() - 0.5) * 44, ay, tx, ty, 6, 24, rand));
  }
  // Opposite frame stress fracture
  const ox = ax < 256 ? 492 - rand() * 70 : 20 + rand() * 70;
  const oy = ay === 256 ? 256 : 0;
  mainSeams.push(buildStressSeam(ox, oy, 256 + (rand() - 0.5) * 140, 128 + (rand() - 0.5) * 80, 5, 20, rand));

  mainSeams.forEach((seam) => {
    drawJaggedCrackPolyline(ctx, seam, 2.25, 0.9);
    // Sharp angular Y-branches propagating off stress seams
    const mid = seam[Math.floor(seam.length * 0.5)];
    if (mid) {
      const bx = Math.max(0, Math.min(512, mid[0] + (rand() - 0.5) * 165));
      const by = Math.max(0, Math.min(256, mid[1] + (rand() - 0.5) * 145));
      drawJaggedCrackPolyline(ctx, buildStressSeam(mid[0], mid[1], bx, by, 4, 16, rand), 1.4, 0.78);
    }
    const qtr = seam[Math.floor(seam.length * 0.28)];
    if (qtr) {
      const bx = Math.max(0, Math.min(512, qtr[0] + (rand() - 0.5) * 130));
      const by = Math.max(0, Math.min(256, qtr[1] + (rand() - 0.5) * 120));
      drawJaggedCrackPolyline(ctx, buildStressSeam(qtr[0], qtr[1], bx, by, 3, 14, rand), 1.25, 0.72);
    }
  });

  // Fine crystalline micro-hash ticks along stressed lower/upper frame edge
  ctx.strokeStyle = 'rgba(248, 250, 252, 0.65)';
  ctx.lineWidth = 1.0;
  for (let i = 0; i < 32; i++) {
    const bx = ((i * 73 + v * 37) % 480) + 16;
    const by = ay === 0 ? 6 + ((i * 41) % 102) : 148 + ((i * 41) % 102);
    const ang = ((i % 5) - 2) * 0.42 + (i % 2 === 0 ? 0.5 : -0.65);
    const len = 10 + (i % 4) * 6;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(bx + Math.cos(ang) * len, by + Math.sin(ang) * len);
    ctx.stroke();
  }

  cachedCrackTexVariants[v] = finalizeColorTexture(c);
  return cachedCrackTexVariants[v];
}

// Shared jagged glass hole polygons (512x256 space) so alphaMap & shatter overlay match pixel-for-pixel
export function getShatterHolePolygons(
  variant: number,
  stage: 'partial' | 'heavy'
): Array<Array<[number, number]>> {
  if (stage === 'partial') {
    // 8 distinct partial breaks (leaves ~35-60% glass clinging asymmetrically in corners/edges)
    const v = ((Math.floor(variant) % 8) + 8) % 8;
    switch (v) {
      case 0: // Upper-right & center-right caved gap (driver/left half still clinging)
        return [
          [
            [248, 18], [336, 12], [434, 24], [492, 74], [478, 148],
            [408, 178], [322, 166], [268, 124], [238, 72],
          ],
        ];
      case 1: // Center-left opening (right side & corners remain clinging)
        return [
          [
            [42, 34], [138, 18], [228, 32], [268, 86], [246, 154],
            [178, 198], [84, 186], [28, 134], [24, 78],
          ],
        ];
      case 2: // Top-center wide jagged cutout (bottom cowl & side pillars retain jagged chunks)
        return [
          [
            [116, 0], [396, 0], [432, 48], [386, 118], [302, 152],
            [214, 144], [134, 112], [88, 52],
          ],
        ];
      case 3: // Diagonal center blowout + small upper-left shard void
        return [
          [
            [168, 48], [274, 34], [358, 68], [378, 138], [334, 206],
            [228, 218], [154, 174], [142, 108],
          ],
          [
            [18, 18], [94, 14], [116, 62], [68, 96], [14, 72],
          ],
        ];
      case 4: // Lower-right half missing (top-left & bottom-left glass intact/cracked)
        return [
          [
            [216, 64], [328, 44], [452, 56], [512, 98], [512, 232],
            [388, 242], [262, 224], [202, 156],
          ],
        ];
      case 5: // Dual side-by-side voids leaving a central jagged pillar of glass
        return [
          [
            [36, 26], [164, 20], [198, 78], [174, 164], [96, 188], [26, 136],
          ],
          [
            [298, 34], [436, 24], [486, 84], [468, 176], [362, 196], [284, 128],
          ],
        ];
      case 6: // Center-bottom jagged blowout (top header & upper corners cling)
        return [
          [
            [118, 76], [218, 54], [326, 62], [412, 106], [428, 194],
            [344, 256], [164, 256], [96, 192], [92, 128],
          ],
        ];
      default: // Asymmetric left-bottom & mid opening (upper-right corner clings)
        return [
          [
            [0, 56], [126, 42], [234, 78], [278, 148], [244, 236],
            [112, 246], [0, 212],
          ],
        ];
    }
  }

  // 'heavy': large irregular blowout leaving ~15-28% jagged perimeter teeth & corners clinging
  const v = ((Math.floor(variant) % 6) + 6) % 6;
  switch (v) {
    case 0:
      return [
        [
          [32, 16], [174, 24], [298, 12], [448, 22], [492, 82],
          [476, 178], [438, 238], [308, 232], [186, 244], [52, 226],
          [22, 146], [18, 72],
        ],
      ];
    case 1:
      return [
        [
          [64, 14], [238, 10], [424, 18], [496, 64], [484, 168],
          [416, 236], [254, 242], [116, 238], [32, 198], [24, 104],
        ],
      ];
    case 2:
      return [
        [
          [18, 28], [146, 14], [344, 16], [472, 26], [498, 114],
          [462, 212], [356, 244], [192, 236], [76, 242], [16, 172],
        ],
      ];
    case 3:
      return [
        [
          [46, 12], [214, 18], [378, 10], [486, 36], [494, 142],
          [454, 228], [316, 246], [148, 234], [38, 224], [16, 118],
        ],
      ];
    case 4:
      return [
        [
          [26, 22], [186, 12], [362, 16], [484, 48], [496, 156],
          [432, 236], [268, 244], [104, 232], [28, 184], [18, 92],
        ],
      ];
    default:
      return [
        [
          [52, 16], [246, 12], [408, 20], [492, 72], [486, 182],
          [396, 242], [224, 238], [84, 242], [22, 168], [26, 78],
        ],
      ];
  }
}

export function getShatteredGlassTexture(
  variant = 0,
  stage: 'partial' | 'heavy' = 'partial'
): THREE.CanvasTexture {
  const vCount = stage === 'partial' ? 8 : 6;
  const v = ((Math.floor(variant) % vCount) + vCount) % vCount;
  const key = `${stage}_${v}`;
  if (cachedShatterTexVariants[key]) return cachedShatterTexVariants[key];

  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 512, 256);

  const rand = makeSeededRand(2900 + v * 211 + (stage === 'heavy' ? 5000 : 0));

  // Asymmetric laminated PVB frosting along buckled frame edges & corners
  const frostedPatches: Array<Array<[number, number]>> = [
    [[0, 0], [190, 0], [148, 52], [104, 112], [58, 174], [0, 204]],
    [[0, 146], [96, 178], [186, 214], [254, 256], [0, 256]],
    [[512, 0], [310, 0], [354, 52], [412, 118], [468, 176], [512, 206]],
    [[512, 160], [428, 194], [336, 224], [272, 256], [512, 256]],
  ];
  frostedPatches.forEach((poly, idx) => {
    ctx.fillStyle = idx % 2 === 0 ? 'rgba(203, 213, 225, 0.36)' : 'rgba(226, 232, 240, 0.44)';
    ctx.beginPath();
    ctx.moveTo(poly[0][0], poly[0][1]);
    for (let i = 1; i < poly.length; i++) ctx.lineTo(poly[i][0], poly[i][1]);
    ctx.closePath();
    ctx.fill();
  });

  // Dense angular crash stress seams & faceted shard webbing across clinging glass
  for (let i = 0; i < 12; i++) {
    const fromTop = i % 2 === 0;
    const sx = (i / 11) * 512;
    const sy = fromTop ? 0 : 256;
    const ex = Math.max(0, Math.min(512, sx + (rand() - 0.5) * 260));
    const ey = fromTop ? 120 + rand() * 136 : rand() * 136;
    const seam = buildStressSeam(sx, sy, ex, ey, 5, 22, rand);
    drawJaggedCrackPolyline(ctx, seam, 2.2, 0.9);
    const mid = seam[2];
    if (mid) {
      drawJaggedCrackPolyline(
        ctx,
        buildStressSeam(
          mid[0],
          mid[1],
          Math.max(0, Math.min(512, mid[0] + (rand() - 0.5) * 140)),
          Math.max(0, Math.min(256, mid[1] + (rand() - 0.5) * 120)),
          3,
          14,
          rand
        ),
        1.4,
        0.78
      );
    }
  }
  for (let i = 0; i < 5; i++) {
    const sy = 28 + i * 50 + (rand() - 0.5) * 16;
    const ey = 28 + i * 50 + (rand() - 0.5) * 32;
    drawJaggedCrackPolyline(ctx, buildStressSeam(0, sy, 512, ey, 7, 20, rand), 1.65, 0.84);
  }

  // Fine white crystalline crazing near perimeter glass
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.lineWidth = 1.05;
  for (let i = 0; i < 64; i++) {
    const alongEdge = i % 2 === 0;
    const sx = alongEdge ? rand() * 496 + 8 : i % 4 === 1 ? rand() * 110 : 402 + rand() * 102;
    const sy = alongEdge ? (i % 4 === 0 ? rand() * 68 : 188 + rand() * 64) : rand() * 244;
    const ang = (rand() - 0.5) * 2.2;
    const len = 10 + rand() * 24;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + Math.cos(ang) * len, sy + Math.sin(ang) * len);
    ctx.stroke();
  }

  // Punch clean jagged hole polygons so cabin interior is truly open behind the torn glass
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

  // Sharp icy-white jagged edge highlights & triangular jutting glass teeth clinging to the rim
  holes.forEach((poly) => {
    drawJaggedCrackPolyline(ctx, [...poly, poly[0]], 2.8, 0.96);
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i];
      const b = poly[(i + 1) % poly.length];
      const mx = (a[0] + b[0]) * 0.5;
      const my = (a[1] + b[1]) * 0.5;
      const nx = a[1] - b[1];
      const ny = b[0] - a[0];
      const nLen = Math.max(1, Math.hypot(nx, ny));
      // Small translucent jagged shard tooth jutting slightly along the fractured edge
      const toothLen = Math.min(18, nLen * 0.22);
      const tx = mx + (nx / nLen) * toothLen * 0.65;
      const ty = my + (ny / nLen) * toothLen * 0.65;
      ctx.fillStyle = 'rgba(226, 232, 240, 0.68)';
      ctx.beginPath();
      ctx.moveTo(a[0] * 0.65 + b[0] * 0.35, a[1] * 0.65 + b[1] * 0.35);
      ctx.lineTo(tx, ty);
      ctx.lineTo(a[0] * 0.35 + b[0] * 0.65, a[1] * 0.35 + b[1] * 0.65);
      ctx.closePath();
      ctx.fill();
      drawJaggedCrackPolyline(
        ctx,
        [
          [a[0] * 0.65 + b[0] * 0.35, a[1] * 0.65 + b[1] * 0.35],
          [tx, ty],
          [a[0] * 0.35 + b[0] * 0.65, a[1] * 0.35 + b[1] * 0.65],
        ],
        1.4,
        0.9
      );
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
  const vCount = stage === 'partial' ? 8 : 6;
  const v = ((Math.floor(variant) % vCount) + vCount) % vCount;
  const key = `${stage}_${v}`;
  if (cachedHoleAlphaVariants[key]) return cachedHoleAlphaVariants[key];

  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 512, 256);

  const holes = getShatterHolePolygons(v, stage);
  ctx.fillStyle = '#000000';
  holes.forEach((poly) => {
    ctx.beginPath();
    ctx.moveTo(poly[0][0], poly[0][1]);
    for (let i = 1; i < poly.length; i++) ctx.lineTo(poly[i][0], poly[i][1]);
    ctx.closePath();
    ctx.fill();
  });

  // AlphaMap is linear data (leave default NoColorSpace)
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = maxAnisotropy;
  cachedHoleAlphaVariants[key] = tex;
  return tex;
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

  const base = variant === 'dd' ? '#8c1d24' : variant === 'local' ? '#14532d' : '#1e3a8a';
  const accent = variant === 'dd' ? '#facc15' : variant === 'local' ? '#4ade80' : '#38bdf8';
  const stripe = variant === 'dd' ? '#b91c1c' : variant === 'local' ? '#166534' : '#2563eb';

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

  ctx.fillStyle = variant === 'dd' ? '#cfc7b8' : variant === 'local' ? '#aed9ba' : '#cbdcf5';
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
    variant === 'local' ? 'ভাড়া: যশোর - চুড়ামনকাটি ২০৳' : 'যবিপ্রবি পরিবহন · শৃঙ্খলা বজায় রাখুন',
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

  const mainCol = variant === 'dd' ? '#991b1b' : variant === 'local' ? '#166534' : '#1d4ed8';
  const foldDark = variant === 'dd' ? '#5c0e13' : variant === 'local' ? '#0d3b1e' : '#1e3a8a';
  const foldHi = variant === 'dd' ? '#dc2626' : variant === 'local' ? '#22c55e' : '#3b82f6';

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
    const bg = posterBgs[(i + seed) % posterBgs.length];
    const fg = posterFgs[(i * 2 + seed) % posterFgs.length];
    ctx.fillStyle = bg;
    ctx.fillRect(6, y, 116, 32);
    ctx.strokeStyle = fg;
    ctx.lineWidth = 2;
    ctx.strokeRect(7, y + 1, 114, 30);
    ctx.fillStyle = fg;
    ctx.fillRect(14, y + 7, 100, 6);
    ctx.fillRect(22, y + 18, 84, 5);
  }
  return finalizeColorTexture(c);
}

export function createShopFacadeBannerTexture(
  title: string,
  subtitle: string,
  bg: string,
  fg: string,
  accent: string
): THREE.CanvasTexture {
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

  return finalizeColorTexture(c);
}

export function createColorfulCampusFenceTexture(): THREE.CanvasTexture {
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
  return finalizeColorTexture(c, 5, 1);
}

export function createCorrugatedTinTexture(
  baseHex: string,
  ribHex: string,
  repX = 4,
  repY = 2
): THREE.CanvasTexture {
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
  return finalizeColorTexture(c, repX, repY);
}

export function createHangingSnacksTexture(): THREE.CanvasTexture {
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
  return finalizeColorTexture(c);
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



