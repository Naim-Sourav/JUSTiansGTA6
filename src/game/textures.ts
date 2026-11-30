import * as THREE from 'three';

let maxAnisotropy = 1;
let cachedScrapeTex: THREE.CanvasTexture | null = null;
let cachedCrackTex: THREE.CanvasTexture | null = null;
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

  ctx.fillStyle = '#5c636a';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle longitudinal tire wear tracks along the 2 lanes
  ctx.fillStyle = 'rgba(42, 46, 52, 0.22)';
  ctx.fillRect(88, 0, 96, 512);
  ctx.fillRect(328, 0, 96, 512);

  // Subtle gravel grain
  for (let i = 0; i < 2400; i++) {
    const v = 78 + Math.floor(Math.random() * 30);
    ctx.fillStyle = `rgb(${v},${v + 3},${v + 6})`;
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 3, 3);
  }

  // Distinct large tar repair patches (prevents stroboscopic aliasing at high speed)
  for (let p = 0; p < 7; p++) {
    ctx.fillStyle = p % 2 === 0 ? 'rgba(38, 42, 48, 0.52)' : 'rgba(68, 74, 80, 0.45)';
    ctx.fillRect(35 + ((p * 67) % 360), (p * 73) % 420, 68 + (p % 3) * 28, 48 + (p % 2) * 36);
  }

  // Transverse road expansion seam for unmistakable forward motion cue
  ctx.fillStyle = 'rgba(26, 28, 32, 0.55)';
  ctx.fillRect(0, 250, 512, 6);

  return finalizeColorTexture(c, 1, 10);
}

export function createBrickFootpathTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#5e4b40';
  ctx.fillRect(0, 0, 256, 256);

  const rows = 8;
  const cols = 4;
  const bh = 256 / rows;
  const bw = 256 / cols;
  const palette = ['#9b4436', '#8d3e32', '#a85241', '#7d3b32', '#8f4b3e'];

  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * (bw * 0.5);
    for (let col = -1; col <= cols; col++) {
      ctx.fillStyle = palette[(r * 3 + col * 5 + 10) % palette.length];
      ctx.fillRect(col * bw + off + 3, r * bh + 3, bw - 6, bh - 6);
    }
  }

  ctx.fillStyle = '#4a3d35';
  ctx.fillRect(0, 0, 256, 5);

  return finalizeColorTexture(c, 1.5, 16);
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

export function createJustSignTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 128;
  const ctx = c.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, '#e5e7eb');
  grad.addColorStop(0.5, '#cbd5e1');
  grad.addColorStop(1, '#94a3b8');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 128);

  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, 1018, 122);

  ctx.font = 'bold 58px "Hind Siliguri", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#5c0a12';
  ctx.fillText('যশোর বিজ্ঞান ও প্রযুক্তি বিশ্ববিদ্যালয়', 515, 70);
  ctx.fillStyle = '#c81422';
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

export function getScrapeDecalTexture(): THREE.CanvasTexture {
  if (cachedScrapeTex) return cachedScrapeTex;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 256);

  const grad = ctx.createRadialGradient(128, 128, 14, 128, 128, 118);
  grad.addColorStop(0, 'rgba(12, 16, 22, 0.78)');
  grad.addColorStop(0.55, 'rgba(26, 32, 42, 0.44)');
  grad.addColorStop(1, 'rgba(26, 32, 42, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = 'rgba(15, 19, 26, 0.85)';
  ctx.lineWidth = 3.5;
  for (let i = 0; i < 8; i++) {
    ctx.beginPath();
    const sx = 55 + Math.random() * 145;
    const sy = 55 + Math.random() * 145;
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + (Math.random() - 0.5) * 95, sy + (Math.random() - 0.5) * 45);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(226, 232, 240, 0.82)';
  ctx.lineWidth = 2.2;
  for (let i = 0; i < 16; i++) {
    ctx.beginPath();
    const sx = 45 + Math.random() * 160;
    const sy = 65 + Math.random() * 125;
    const len = 35 + Math.random() * 70;
    ctx.moveTo(sx - len * 0.5, sy);
    ctx.lineTo(sx + len * 0.5, sy + (Math.random() - 0.5) * 16);
    ctx.stroke();
  }

  cachedScrapeTex = finalizeColorTexture(c);
  return cachedScrapeTex;
}

export function getCrackedGlassTexture(): THREE.CanvasTexture {
  if (cachedCrackTex) return cachedCrackTex;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 256);

  const cx = 128;
  const cy = 128;
  ctx.strokeStyle = 'rgba(241, 245, 249, 0.92)';
  ctx.lineWidth = 2.2;
  for (let a = 0; a < 14; a++) {
    const ang = (a / 14) * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
    const len = 65 + Math.random() * 58;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    const midX = cx + Math.cos(ang) * len * 0.5 + (Math.random() - 0.5) * 14;
    const midY = cy + Math.sin(ang) * len * 0.5 + (Math.random() - 0.5) * 14;
    ctx.lineTo(midX, midY);
    ctx.lineTo(cx + Math.cos(ang) * len, cy + Math.sin(ang) * len);
    ctx.stroke();
  }
  ctx.lineWidth = 1.4;
  [26, 52, 82].forEach((r) => {
    ctx.beginPath();
    for (let s = 0; s <= 12; s++) {
      const ang = (s / 12) * Math.PI * 2;
      const rr = r + (Math.random() - 0.5) * 9;
      const px = cx + Math.cos(ang) * rr;
      const py = cy + Math.sin(ang) * rr;
      if (s === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
  });

  cachedCrackTex = finalizeColorTexture(c);
  return cachedCrackTex;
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
