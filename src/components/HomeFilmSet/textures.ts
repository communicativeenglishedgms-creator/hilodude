import * as THREE from 'three';

/**
 * Deterministic hash & layered 2D value noise (fBm) for procedural PBR surface variation.
 * Zero external image requests — everything runs locally in code.
 */
function hash2(x: number, y: number, seed: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

function smoothNoise(x: number, y: number, seed: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy, seed);
  const b = hash2(ix + 1, iy, seed);
  const c = hash2(ix, iy + 1, seed);
  const d = hash2(ix + 1, iy + 1, seed);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbm(x: number, y: number, seed: number, octaves = 4): number {
  let value = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < octaves; i++) {
    value += amp * smoothNoise(x * freq, y * freq, seed + i * 19.3);
    freq *= 2.02;
    amp *= 0.5;
  }
  return value;
}

function heightToNormalMap(
  heights: Float32Array,
  size: number,
  strength: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const data = img.data;

  for (let y = 0; y < size; y++) {
    const ym = (y - 1 + size) % size;
    const yp = (y + 1) % size;
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size;
      const xp = (x + 1) % size;
      const dx = (heights[y * size + xp] - heights[y * size + xm]) * strength;
      const dy = (heights[yp * size + x] - heights[ym * size + x]) * strength;
      const dz = 1.0;
      const invLen = 1.0 / Math.sqrt(dx * dx + dy * dy + dz * dz);
      const idx = (y * size + x) * 4;
      data[idx] = Math.round((-dx * invLen * 0.5 + 0.5) * 255);
      data[idx + 1] = Math.round((-dy * invLen * 0.5 + 0.5) * 255);
      data[idx + 2] = Math.round((dz * invLen * 0.5 + 0.5) * 255);
      data[idx + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export interface PbrTextureSet {
  map: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
}

export interface FilmSetTextures {
  woodFloor: PbrTextureSet;
  wornWood: PbrTextureSet;
  furBrown: PbrTextureSet;
  furCream: PbrTextureSet;
  brushedMetal: PbrTextureSet;
  glossyPaint: PbrTextureSet;
  plaster: PbrTextureSet;
  dustSprite: THREE.CanvasTexture;
  busSign: THREE.CanvasTexture;
  tamilBoard: THREE.CanvasTexture;
  bilingualPage: THREE.CanvasTexture;
  teaSign: THREE.CanvasTexture;
  laptopScreen: THREE.CanvasTexture;
  dispose: () => void;
}

function finalizeTexture(
  tex: THREE.CanvasTexture,
  anisotropy: number,
  isColor: boolean,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function buildWoodFloor(size: number, anisotropy: number): PbrTextureSet {
  const albedoC = document.createElement('canvas');
  const roughC = document.createElement('canvas');
  albedoC.width = roughC.width = size;
  albedoC.height = roughC.height = size;
  const aCtx = albedoC.getContext('2d')!;
  const rCtx = roughC.getContext('2d')!;
  const aImg = aCtx.createImageData(size, size);
  const rImg = rCtx.createImageData(size, size);
  const heights = new Float32Array(size * size);

  const plankCount = 8;
  const plankH = size / plankCount;

  for (let y = 0; y < size; y++) {
    const plankIdx = Math.floor(y / plankH);
    const localY = (y % plankH) / plankH;
    const seamY = Math.min(localY, 1 - localY) < 0.028 ? 0 : 1;
    const plankTint = 0.9 + hash2(plankIdx, 3.1, 7) * 0.2;
    const seamXOffset = hash2(plankIdx, 9.7, 13) * size;

    for (let x = 0; x < size; x++) {
      const shiftedX = (x + seamXOffset) % size;
      const seamX = shiftedX < 2.2 || shiftedX > size - 2.2 ? 0 : 1;
      const seam = seamX * seamY;

      const grain = fbm(x * 0.018 + plankIdx * 5.2, y * 0.14 + fbm(x * 0.01, y * 0.02, 2, 2) * 3.2, 11 + plankIdx, 4);
      const wear = fbm(x * 0.012, y * 0.012, 41, 3);
      const ring = Math.sin((y * 0.34 + grain * 18.0 + plankIdx * 2.1)) * 0.5 + 0.5;
      const h = (grain * 0.6 + ring * 0.25) * seam;
      heights[y * size + x] = h;

      // Warm honey-walnut sunlit plank colour
      const shade = (0.72 + ring * 0.16 + grain * 0.18 - wear * 0.1) * plankTint * (seam ? 1 : 0.32);
      const r = Math.min(255, Math.max(0, Math.round(166 * shade)));
      const g = Math.min(255, Math.max(0, Math.round(112 * shade)));
      const b = Math.min(255, Math.max(0, Math.round(64 * shade)));

      const i = (y * size + x) * 4;
      aImg.data[i] = r;
      aImg.data[i + 1] = g;
      aImg.data[i + 2] = b;
      aImg.data[i + 3] = 255;

      // Slightly glossier where worn, rougher in seams & deep grain
      const roughVal = seam === 0 ? 240 : Math.round(92 + grain * 74 + wear * 34);
      rImg.data[i] = roughVal;
      rImg.data[i + 1] = roughVal;
      rImg.data[i + 2] = roughVal;
      rImg.data[i + 3] = 255;
    }
  }

  aCtx.putImageData(aImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);

  return {
    map: finalizeTexture(new THREE.CanvasTexture(albedoC), anisotropy, true, 7, 4),
    normalMap: finalizeTexture(heightToNormalMap(heights, size, 2.2), anisotropy, false, 7, 4),
    roughnessMap: finalizeTexture(new THREE.CanvasTexture(roughC), anisotropy, false, 7, 4),
  };
}

function buildWornWood(size: number, anisotropy: number): PbrTextureSet {
  const albedoC = document.createElement('canvas');
  const roughC = document.createElement('canvas');
  albedoC.width = roughC.width = size;
  albedoC.height = roughC.height = size;
  const aCtx = albedoC.getContext('2d')!;
  const rCtx = roughC.getContext('2d')!;
  const aImg = aCtx.createImageData(size, size);
  const rImg = rCtx.createImageData(size, size);
  const heights = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const n = fbm(x * 0.025, y * 0.12, 23, 4);
      const streak = Math.sin(y * 0.25 + n * 12) * 0.5 + 0.5;
      const scuff = fbm(x * 0.04, y * 0.04, 67, 3);
      heights[y * size + x] = n * 0.55 + streak * 0.35;

      const s = 0.78 + streak * 0.15 + n * 0.12 - scuff * 0.12;
      const i = (y * size + x) * 4;
      aImg.data[i] = Math.min(255, Math.round(148 * s));
      aImg.data[i + 1] = Math.min(255, Math.round(98 * s));
      aImg.data[i + 2] = Math.min(255, Math.round(58 * s));
      aImg.data[i + 3] = 255;

      const rv = Math.round(125 + n * 65 + scuff * 30);
      rImg.data[i] = rv;
      rImg.data[i + 1] = rv;
      rImg.data[i + 2] = rv;
      rImg.data[i + 3] = 255;
    }
  }
  aCtx.putImageData(aImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);
  return {
    map: finalizeTexture(new THREE.CanvasTexture(albedoC), anisotropy, true, 1.5, 1.5),
    normalMap: finalizeTexture(heightToNormalMap(heights, size, 1.6), anisotropy, false, 1.5, 1.5),
    roughnessMap: finalizeTexture(new THREE.CanvasTexture(roughC), anisotropy, false, 1.5, 1.5),
  };
}

function buildFur(
  size: number,
  anisotropy: number,
  baseRgb: [number, number, number],
  seed: number
): PbrTextureSet {
  const albedoC = document.createElement('canvas');
  const roughC = document.createElement('canvas');
  albedoC.width = roughC.width = size;
  albedoC.height = roughC.height = size;
  const aCtx = albedoC.getContext('2d')!;
  const rCtx = roughC.getContext('2d')!;
  const aImg = aCtx.createImageData(size, size);
  const rImg = rCtx.createImageData(size, size);
  const heights = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      // Soft plush directional strand noise
      const swirl = fbm(x * 0.04, y * 0.04, seed, 3) * 6.0;
      const tuft = fbm(x * 0.24 + swirl * 0.4, y * 0.095, seed + 5, 4);
      const micro = hash2(x, y, seed + 17) * 0.22;
      const h = tuft * 0.8 + micro;
      heights[y * size + x] = h;

      const s = 0.84 + h * 0.26;
      const i = (y * size + x) * 4;
      aImg.data[i] = Math.min(255, Math.round(baseRgb[0] * s));
      aImg.data[i + 1] = Math.min(255, Math.round(baseRgb[1] * s));
      aImg.data[i + 2] = Math.min(255, Math.round(baseRgb[2] * s));
      aImg.data[i + 3] = 255;

      const rv = Math.round(188 + (1 - tuft) * 48);
      rImg.data[i] = rv;
      rImg.data[i + 1] = rv;
      rImg.data[i + 2] = rv;
      rImg.data[i + 3] = 255;
    }
  }
  aCtx.putImageData(aImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);

  return {
    map: finalizeTexture(new THREE.CanvasTexture(albedoC), anisotropy, true, 2.5, 2.5),
    normalMap: finalizeTexture(heightToNormalMap(heights, size, 2.6), anisotropy, false, 2.5, 2.5),
    roughnessMap: finalizeTexture(new THREE.CanvasTexture(roughC), anisotropy, false, 2.5, 2.5),
  };
}

function buildBrushedMetal(size: number, anisotropy: number): PbrTextureSet {
  const albedoC = document.createElement('canvas');
  const roughC = document.createElement('canvas');
  albedoC.width = roughC.width = size;
  albedoC.height = roughC.height = size;
  const aCtx = albedoC.getContext('2d')!;
  const rCtx = roughC.getContext('2d')!;
  const aImg = aCtx.createImageData(size, size);
  const rImg = rCtx.createImageData(size, size);
  const heights = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const rowStreak = fbm(0.2, y * 0.52, 81, 3);
    for (let x = 0; x < size; x++) {
      const fine = hash2(x * 0.1, y, 87) * 0.28;
      const macro = fbm(x * 0.03, y * 0.04, 93, 2) * 0.18;
      const h = rowStreak * 0.62 + fine + macro;
      heights[y * size + x] = h;

      const shade = Math.round(186 + h * 46);
      const i = (y * size + x) * 4;
      aImg.data[i] = shade;
      aImg.data[i + 1] = shade;
      aImg.data[i + 2] = Math.min(255, shade + 4);
      aImg.data[i + 3] = 255;

      const rv = Math.round(62 + (1 - rowStreak) * 60 + fine * 35);
      rImg.data[i] = rv;
      rImg.data[i + 1] = rv;
      rImg.data[i + 2] = rv;
      rImg.data[i + 3] = 255;
    }
  }
  aCtx.putImageData(aImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);

  return {
    map: finalizeTexture(new THREE.CanvasTexture(albedoC), anisotropy, true, 1, 1),
    normalMap: finalizeTexture(heightToNormalMap(heights, size, 1.35), anisotropy, false, 1, 1),
    roughnessMap: finalizeTexture(new THREE.CanvasTexture(roughC), anisotropy, false, 1, 1),
  };
}

function buildGlossyPaint(size: number, anisotropy: number): PbrTextureSet {
  const albedoC = document.createElement('canvas');
  const roughC = document.createElement('canvas');
  albedoC.width = roughC.width = size;
  albedoC.height = roughC.height = size;
  const aCtx = albedoC.getContext('2d')!;
  const rCtx = roughC.getContext('2d')!;
  const aImg = aCtx.createImageData(size, size);
  const rImg = rCtx.createImageData(size, size);
  const heights = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      // Subtle painted orange-peel variation
      const peel = fbm(x * 0.14, y * 0.14, 121, 3);
      heights[y * size + x] = peel;
      const shade = Math.round(236 + peel * 19);
      const i = (y * size + x) * 4;
      aImg.data[i] = shade;
      aImg.data[i + 1] = shade;
      aImg.data[i + 2] = shade;
      aImg.data[i + 3] = 255;

      const rv = Math.round(44 + peel * 32);
      rImg.data[i] = rv;
      rImg.data[i + 1] = rv;
      rImg.data[i + 2] = rv;
      rImg.data[i + 3] = 255;
    }
  }
  aCtx.putImageData(aImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);

  return {
    map: finalizeTexture(new THREE.CanvasTexture(albedoC), anisotropy, true, 1, 1),
    normalMap: finalizeTexture(heightToNormalMap(heights, size, 0.55), anisotropy, false, 1, 1),
    roughnessMap: finalizeTexture(new THREE.CanvasTexture(roughC), anisotropy, false, 1, 1),
  };
}

function buildPlaster(size: number, anisotropy: number): PbrTextureSet {
  const albedoC = document.createElement('canvas');
  const roughC = document.createElement('canvas');
  albedoC.width = roughC.width = size;
  albedoC.height = roughC.height = size;
  const aCtx = albedoC.getContext('2d')!;
  const rCtx = roughC.getContext('2d')!;
  const aImg = aCtx.createImageData(size, size);
  const rImg = rCtx.createImageData(size, size);
  const heights = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const n = fbm(x * 0.045, y * 0.045, 51, 4);
      const speck = hash2(x, y, 59) * 0.1;
      const h = n * 0.9 + speck;
      heights[y * size + x] = h;

      const s = 0.9 + h * 0.12;
      const i = (y * size + x) * 4;
      aImg.data[i] = Math.min(255, Math.round(238 * s));
      aImg.data[i + 1] = Math.min(255, Math.round(218 * s));
      aImg.data[i + 2] = Math.min(255, Math.round(188 * s));
      aImg.data[i + 3] = 255;

      const rv = Math.round(188 + n * 48);
      rImg.data[i] = rv;
      rImg.data[i + 1] = rv;
      rImg.data[i + 2] = rv;
      rImg.data[i + 3] = 255;
    }
  }
  aCtx.putImageData(aImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);

  return {
    map: finalizeTexture(new THREE.CanvasTexture(albedoC), anisotropy, true, 3, 2),
    normalMap: finalizeTexture(heightToNormalMap(heights, size, 1.0), anisotropy, false, 3, 2),
    roughnessMap: finalizeTexture(new THREE.CanvasTexture(roughC), anisotropy, false, 3, 2),
  };
}

function buildDustSprite(): THREE.CanvasTexture {
  const size = 64;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255, 240, 196, 1)');
  grad.addColorStop(0.35, 'rgba(255, 224, 155, 0.72)');
  grad.addColorStop(1, 'rgba(255, 210, 120, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildBusSign(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#1D4ED8';
  ctx.fillRect(0, 0, 512, 512);
  ctx.strokeStyle = '#FDF6E7';
  ctx.lineWidth = 24;
  ctx.beginPath();
  ctx.arc(256, 256, 218, 0, Math.PI * 2);
  ctx.stroke();

  // Simple rounded bus glyph
  ctx.fillStyle = '#FDF6E7';
  ctx.beginPath();
  ctx.roundRect(148, 152, 216, 146, 28);
  ctx.fill();
  ctx.fillStyle = '#1D4ED8';
  ctx.fillRect(174, 182, 72, 54);
  ctx.fillRect(266, 182, 72, 54);
  ctx.beginPath();
  ctx.arc(194, 270, 14, 0, Math.PI * 2);
  ctx.arc(318, 270, 14, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FDF6E7';
  ctx.font = '700 48px "Nunito", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('BUS STOP', 256, 376);

  return finalizeTexture(new THREE.CanvasTexture(c), anisotropy, true, 1, 1);
}

function buildTamilBoard(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 768;
  c.height = 420;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#1E3A34';
  ctx.fillRect(0, 0, 768, 420);
  // Subtle chalk smudge variation
  ctx.fillStyle = 'rgba(255, 248, 228, 0.04)';
  ctx.beginPath();
  ctx.ellipse(380, 210, 290, 130, -0.05, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FBF2DC';
  ctx.textAlign = 'center';
  ctx.font = '700 72px "Noto Sans Tamil", system-ui, sans-serif';
  ctx.fillText('வணக்கம்', 384, 168);

  ctx.fillStyle = '#F3C86A';
  ctx.font = '700 54px "Baloo 2", "Nunito", system-ui, sans-serif';
  ctx.fillText('Vanakkam  →  Hello', 384, 268);

  ctx.fillStyle = '#D9E5DC';
  ctx.font = '600 32px "Nunito", system-ui, sans-serif';
  ctx.fillText('Start with Tamil, speak in English', 384, 344);

  return finalizeTexture(new THREE.CanvasTexture(c), anisotropy, true, 1, 1);
}

function buildBilingualPage(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 384;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#FCF6E9';
  ctx.fillRect(0, 0, 512, 384);

  // Subtle center spine fold
  ctx.fillStyle = '#E6DAC4';
  ctx.fillRect(250, 0, 12, 384);

  ctx.fillStyle = '#2B1B12';
  ctx.font = '700 34px "Noto Sans Tamil", system-ui, sans-serif';
  ctx.fillText('எப்படி', 42, 108);
  ctx.fillText('இருக்கிறீர்கள்?', 42, 158);
  ctx.fillStyle = '#6E5847';
  ctx.font = '600 22px "Nunito", system-ui, sans-serif';
  ctx.fillText('Eppadi irukkireergal', 42, 212);

  ctx.fillStyle = '#1D4ED8';
  ctx.font = '700 36px "Baloo 2", system-ui, sans-serif';
  ctx.fillText('How are', 292, 114);
  ctx.fillText('you today?', 292, 160);
  ctx.fillStyle = '#6E5847';
  ctx.font = '600 22px "Nunito", system-ui, sans-serif';
  ctx.fillText('Speak slowly, smile', 292, 218);

  return finalizeTexture(new THREE.CanvasTexture(c), anisotropy, true, 1, 1);
}

function buildTeaSign(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 200;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#FDF6E7';
  ctx.fillRect(0, 0, 512, 200);
  ctx.fillStyle = '#B8472A';
  ctx.fillRect(14, 14, 484, 172);
  ctx.fillStyle = '#FDF6E7';
  ctx.font = '800 58px "Baloo 2", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('CHAI STALL', 256, 104);
  ctx.font = '600 28px "Nunito", system-ui, sans-serif';
  ctx.fillText('Warm tea and daily talk', 256, 152);
  return finalizeTexture(new THREE.CanvasTexture(c), anisotropy, true, 1, 1);
}

function buildLaptopScreen(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 320;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#FBF5E9';
  ctx.fillRect(0, 0, 512, 320);
  ctx.fillStyle = '#1D4ED8';
  ctx.fillRect(0, 0, 512, 54);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 24px "Nunito", system-ui, sans-serif';
  ctx.fillText('Interview Practice', 28, 35);
  ctx.fillStyle = '#2B1B12';
  ctx.font = '700 28px "Baloo 2", system-ui, sans-serif';
  ctx.fillText('Tell me about yourself', 36, 128);
  ctx.fillStyle = '#E8DFCF';
  ctx.beginPath();
  ctx.roundRect(36, 158, 440, 38, 10);
  ctx.fill();
  ctx.fillStyle = '#1D4ED8';
  ctx.beginPath();
  ctx.roundRect(36, 218, 168, 46, 10);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 20px "Nunito", system-ui, sans-serif';
  ctx.fillText('Answer by voice', 58, 248);
  return finalizeTexture(new THREE.CanvasTexture(c), anisotropy, true, 1, 1);
}

export function createFilmSetTextures(renderer: THREE.WebGLRenderer, isMobile: boolean): FilmSetTextures {
  const anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const texSize = isMobile ? 256 : 512;

  const woodFloor = buildWoodFloor(texSize, anisotropy);
  const wornWood = buildWornWood(isMobile ? 256 : 384, anisotropy);
  const furBrown = buildFur(isMobile ? 256 : 384, anisotropy, [176, 114, 62], 12);
  const furCream = buildFur(isMobile ? 256 : 384, anisotropy, [242, 222, 192], 31);
  const brushedMetal = buildBrushedMetal(256, anisotropy);
  const glossyPaint = buildGlossyPaint(256, anisotropy);
  const plaster = buildPlaster(256, anisotropy);
  const dustSprite = buildDustSprite();
  const busSign = buildBusSign(anisotropy);
  const tamilBoard = buildTamilBoard(anisotropy);
  const bilingualPage = buildBilingualPage(anisotropy);
  const teaSign = buildTeaSign(anisotropy);
  const laptopScreen = buildLaptopScreen(anisotropy);

  const all: THREE.Texture[] = [
    woodFloor.map, woodFloor.normalMap, woodFloor.roughnessMap,
    wornWood.map, wornWood.normalMap, wornWood.roughnessMap,
    furBrown.map, furBrown.normalMap, furBrown.roughnessMap,
    furCream.map, furCream.normalMap, furCream.roughnessMap,
    brushedMetal.map, brushedMetal.normalMap, brushedMetal.roughnessMap,
    glossyPaint.map, glossyPaint.normalMap, glossyPaint.roughnessMap,
    plaster.map, plaster.normalMap, plaster.roughnessMap,
    dustSprite, busSign, tamilBoard, bilingualPage, teaSign, laptopScreen,
  ];

  return {
    woodFloor,
    wornWood,
    furBrown,
    furCream,
    brushedMetal,
    glossyPaint,
    plaster,
    dustSprite,
    busSign,
    tamilBoard,
    bilingualPage,
    teaSign,
    laptopScreen,
    dispose: () => {
      all.forEach((t) => t.dispose());
    },
  };
}
