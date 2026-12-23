import * as THREE from 'three';

export type DayPhase = 'morning' | 'afternoon' | 'evening' | 'night';

export function getDayPhase(hour: number): DayPhase {
  if (hour >= 6 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 17) return 'afternoon';
  if (hour >= 17 && hour < 20) return 'evening';
  return 'night';
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function makeTexture(canvas: HTMLCanvasElement, repeatX = 1, repeatY = 1, srgb = true): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = repeatX > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.wrapT = repeatY > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  if (repeatX > 1 || repeatY > 1) tex.repeat.set(repeatX, repeatY);
  tex.needsUpdate = true;
  return tex;
}

/** Rich procedural wood grain texture for desk, wainscoting, and bookshelf */
export function createWoodTexture(baseHex = '#624129', darkHex = '#3D2516', repeatX = 2, repeatY = 1): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 256);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 256);

  // Subtle layered horizontal wood fibers
  for (let i = 0; i < 64; i++) {
    const y = (i / 64) * 256;
    const wave = Math.sin(i * 0.7) * 5;
    ctx.strokeStyle = i % 3 === 0 ? darkHex : 'rgba(255, 224, 185, 0.09)';
    ctx.globalAlpha = i % 3 === 0 ? 0.22 + (i % 5) * 0.04 : 0.14;
    ctx.lineWidth = 1.5 + (i % 4) * 0.8;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(170, y + wave, 340, y - wave * 0.8, 512, y + wave * 0.4);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // Soft sheen band
  const sheen = ctx.createLinearGradient(0, 0, 0, 256);
  sheen.addColorStop(0, 'rgba(255, 236, 200, 0.08)');
  sheen.addColorStop(0.5, 'rgba(0, 0, 0, 0)');
  sheen.addColorStop(1, 'rgba(0, 0, 0, 0.16)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, 512, 256);

  return makeTexture(c, repeatX, repeatY, true);
}

/** Subtle woven fabric bump/roughness hint for suit & blazer shoulders */
export function createFabricTexture(baseHex: string, highlightHex: string): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = highlightHex;
  ctx.globalAlpha = 0.08;
  for (let y = 0; y < 256; y += 4) {
    ctx.fillRect(0, y, 256, 1.5);
  }
  for (let x = 0; x < 256; x += 6) {
    ctx.globalAlpha = 0.05;
    ctx.fillRect(x, 0, 1.5, 256);
  }
  ctx.globalAlpha = 1;
  return makeTexture(c, 2, 2, true);
}

/** Soft warm plaster texture for walls & ceiling */
export function createPlasterTexture(topHex = '#CBB69D', bottomHex = '#A88E72'): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, topHex);
  grad.addColorStop(1, bottomHex);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Fine mineral grain speckles
  for (let i = 0; i < 2400; i++) {
    const x = (i * 197) % 512;
    const y = (i * 353 + (i % 7) * 19) % 512;
    const light = i % 2 === 0;
    ctx.fillStyle = light ? 'rgba(255,248,236,0.035)' : 'rgba(55,36,22,0.035)';
    ctx.fillRect(x, y, 2, 2);
  }
  return makeTexture(c, 1, 1, true);
}

/** Framed HILODUDE plaque texture for the interview room back wall */
export function createPlaqueTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 224);
  ctx.fillStyle = '#1E2736';
  ctx.fillRect(0, 0, 512, 224);

  ctx.strokeStyle = '#D1B27A';
  ctx.lineWidth = 4;
  ctx.strokeRect(20, 20, 472, 184);

  ctx.strokeStyle = 'rgba(209, 178, 122, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(30, 30, 452, 164);

  ctx.fillStyle = '#F0DCAD';
  ctx.font = 'bold 54px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('HILODUDE', 256, 98);

  ctx.fillStyle = '#9BAAC0';
  ctx.font = '600 21px sans-serif';
  ctx.fillText('ENGLISH INTERVIEW STUDIO', 256, 152);
  return makeTexture(c, 1, 1, true);
}

/** Framed certificate texture */
export function createCertificateTexture(sealColor = '#B5413E'): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 320);
  ctx.fillStyle = '#F4EFE4';
  ctx.fillRect(0, 0, 256, 320);

  ctx.strokeStyle = '#C4A060';
  ctx.lineWidth = 5;
  ctx.strokeRect(18, 18, 220, 284);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(28, 28, 200, 264);

  ctx.fillStyle = '#524438';
  ctx.fillRect(54, 72, 148, 10);
  ctx.fillStyle = '#8A7C6E';
  ctx.fillRect(48, 106, 160, 6);
  ctx.fillRect(60, 126, 136, 6);
  ctx.fillRect(52, 146, 152, 6);
  ctx.fillRect(68, 178, 120, 5);
  ctx.fillRect(80, 196, 96, 5);

  ctx.fillStyle = sealColor;
  ctx.beginPath();
  ctx.arc(176, 240, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#E5C675';
  ctx.lineWidth = 3;
  ctx.stroke();

  return makeTexture(c, 1, 1, true);
}

/** Crisp analog wall clock dial texture */
export function createClockDialTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#F7F2E8';
  ctx.beginPath();
  ctx.arc(128, 128, 126, 0, Math.PI * 2);
  ctx.fill();

  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2;
    const isHour = i % 5 === 0;
    const r1 = isHour ? 92 : 108;
    const r2 = 116;
    ctx.strokeStyle = isHour ? '#211B16' : '#85786B';
    ctx.lineWidth = isHour ? 5 : 2;
    ctx.beginPath();
    ctx.moveTo(128 + Math.sin(a) * r1, 128 - Math.cos(a) * r1);
    ctx.lineTo(128 + Math.sin(a) * r2, 128 - Math.cos(a) * r2);
    ctx.stroke();
  }
  ctx.fillStyle = '#3B281A';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('12', 128, 52);
  ctx.fillText('3', 206, 128);
  ctx.fillText('6', 128, 206);
  ctx.fillText('9', 50, 128);

  return makeTexture(c, 1, 1, true);
}

/** Window daylight sky gradient matched to time of day */
export function createSkyTexture(phase: DayPhase): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 512);
  const palettes: Record<DayPhase, [string, string, string]> = {
    morning: ['#8BC3EE', '#DCEEFB', '#FCE7C0'],
    afternoon: ['#5F9FDB', '#A9D2F2', '#E5F2FC'],
    evening: ['#4A5A8C', '#C47C7E', '#F4B678'],
    night: ['#0D1730', '#182848', '#263B63'],
  };
  const [top, mid, bot] = palettes[phase];
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, top);
  g.addColorStop(0.62, mid);
  g.addColorStop(1, bot);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 512);

  // Soft sun/moon halo
  const orbY = phase === 'evening' ? 320 : 140;
  const orb = ctx.createRadialGradient(132, orbY, 8, 132, orbY, 92);
  orb.addColorStop(0, phase === 'night' ? 'rgba(240,246,255,0.92)' : 'rgba(255,250,224,0.92)');
  orb.addColorStop(1, 'rgba(255,244,210,0)');
  ctx.fillStyle = orb;
  ctx.fillRect(0, 0, 256, 512);

  // Gentle soft cloud streaks
  if (phase !== 'night') {
    ctx.fillStyle = 'rgba(255,255,255,0.34)';
    ctx.beginPath();
    ctx.ellipse(76, 210, 68, 16, 0, 0, Math.PI * 2);
    ctx.ellipse(190, 250, 74, 14, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  return makeTexture(c, 1, 1, true);
}

/** Soft radial contact shadow decal texture */
export function createContactShadowTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 128);
  const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
  g.addColorStop(0, 'rgba(12, 7, 3, 0.56)');
  g.addColorStop(0.55, 'rgba(12, 7, 3, 0.24)');
  g.addColorStop(1, 'rgba(12, 7, 3, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return makeTexture(c, 1, 1, true);
}

/** Crisp ruled notepad texture on desk */
export function createNotepadTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 192);
  ctx.fillStyle = '#F7F2E7';
  ctx.fillRect(0, 0, 256, 192);
  ctx.fillStyle = '#1E3A5F';
  ctx.fillRect(0, 0, 256, 14);
  ctx.strokeStyle = 'rgba(100,130,170,0.32)';
  ctx.lineWidth = 1.5;
  for (let y = 34; y < 180; y += 20) {
    ctx.beginPath();
    ctx.moveTo(16, y);
    ctx.lineTo(240, y);
    ctx.stroke();
  }
  // Tiny handwritten lines hint
  ctx.strokeStyle = 'rgba(30,41,59,0.52)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(22, 48);
  ctx.lineTo(148, 48);
  ctx.moveTo(22, 68);
  ctx.lineTo(118, 68);
  ctx.moveTo(22, 88);
  ctx.lineTo(164, 88);
  ctx.stroke();
  return makeTexture(c, 1, 1, true);
}

/** Subtle tri-colour mini desk flag texture */
export function createFlagTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 84);
  ctx.fillStyle = '#E07A2E';
  ctx.fillRect(0, 0, 128, 28);
  ctx.fillStyle = '#F7F6F2';
  ctx.fillRect(0, 28, 128, 28);
  ctx.fillStyle = '#2E7D4F';
  ctx.fillRect(0, 56, 128, 28);
  ctx.strokeStyle = '#1E3A8A';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(64, 42, 10, 0, Math.PI * 2);
  ctx.stroke();
  return makeTexture(c, 1, 1, true);
}

/** 4-step smooth toon gradient map for MeshToonMaterial (soft Pixar/toon-3D bands) */
export function createToonGradientMap(): THREE.DataTexture {
  // 4 soft steps: shadow, mid-shadow, mid-lit, highlight
  const values = new Uint8Array([
    118, 118, 118, 255,
    168, 168, 168, 255,
    218, 218, 218, 255,
    255, 255, 255, 255,
  ]);
  const tex = new THREE.DataTexture(values, 4, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

/** Rich glossy radial-gradient eye iris texture with dark limbal ring & warm depth */
export function createIrisTexture(irisHex = '#3E2718'): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  const cx = 128;
  const cy = 128;

  // Base iris radial gradient
  const grad = ctx.createRadialGradient(cx, cy + 12, 22, cx, cy, 122);
  grad.addColorStop(0, '#090707');
  grad.addColorStop(0.32, '#0B0808');
  grad.addColorStop(0.36, irisHex);
  grad.addColorStop(0.68, irisHex);
  grad.addColorStop(0.88, '#1E130D');
  grad.addColorStop(1, '#120B08');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, 124, 0, Math.PI * 2);
  ctx.fill();

  // Warm crescent lower glow for luminous student-friendly eyes
  const glow = ctx.createRadialGradient(cx, cy + 54, 6, cx, cy + 46, 70);
  glow.addColorStop(0, 'rgba(255, 214, 158, 0.42)');
  glow.addColorStop(0.6, 'rgba(218, 165, 110, 0.14)');
  glow.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, 112, 0, Math.PI * 2);
  ctx.fill();

  // Fine radial iris striations
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = 'rgba(255, 232, 198, 0.14)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 48, Math.sin(a) * 48);
    ctx.lineTo(Math.cos(a) * 102, Math.sin(a) * 102);
    ctx.stroke();
  }
  ctx.restore();

  // Crisp deep central pupil
  ctx.fillStyle = '#070506';
  ctx.beginPath();
  ctx.arc(cx, cy, 50, 0, Math.PI * 2);
  ctx.fill();

  return makeTexture(c, 1, 1, true);
}

/** Soft warm face skin texture with natural forehead warmth, rosy cheeks, subtle stubble option */
export function createFaceSkinTexture(
  skinHex: string,
  blushHex = '#D97B72',
  hasStubble = false
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = skinHex;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle top-to-bottom warm radiance
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, 'rgba(255, 240, 224, 0.08)');
  g.addColorStop(0.5, 'rgba(255, 232, 210, 0.02)');
  g.addColorStop(1, 'rgba(72, 36, 22, 0.10)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);

  // On SphereGeometry UV, front center (+Z) sits around u = 0.25 (or 0.75 depending on rotation),
  // we align face sphere rotation.y = -Math.PI/2 so front center is cleanly at u = 0.5!
  const drawBlush = (bx: number, by: number, r: number, op: number) => {
    const bg = ctx.createRadialGradient(bx, by, 4, bx, by, r);
    bg.addColorStop(0, blushHex);
    bg.addColorStop(1, 'rgba(217, 123, 114, 0)');
    ctx.globalAlpha = op;
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.ellipse(bx, by, r * 1.25, r * 0.85, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  };
  drawBlush(192, 288, 38, 0.26);
  drawBlush(320, 288, 38, 0.26);
  // Subtle warm nose-bridge kiss
  drawBlush(256, 266, 22, 0.12);

  // Gentle soft stubble shading on lower jaw when enabled
  if (hasStubble) {
    ctx.fillStyle = '#2B201A';
    ctx.globalAlpha = 0.11;
    const sg = ctx.createRadialGradient(256, 365, 26, 256, 365, 112);
    sg.addColorStop(0, 'rgba(38, 28, 22, 0.28)');
    sg.addColorStop(1, 'rgba(38, 28, 22, 0)');
    ctx.globalAlpha = 1;
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.ellipse(256, 372, 108, 72, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  return makeTexture(c, 1, 1, true);
}

/** Layered toon hair texture with a clean glossy highlight band */
export function createHairTexture(hairHex = '#231915', highlightHex = '#5B4539'): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = hairHex;
  ctx.fillRect(0, 0, 256, 256);

  // Fine vertical strand streaks
  for (let i = 0; i < 64; i++) {
    const x = (i / 64) * 256;
    ctx.strokeStyle = i % 3 === 0 ? 'rgba(255, 240, 225, 0.08)' : 'rgba(0, 0, 0, 0.18)';
    ctx.lineWidth = 2 + (i % 3);
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + Math.sin(i * 0.6) * 4, 256);
    ctx.stroke();
  }

  // Glossy anime/toon hair highlight band
  const band = ctx.createLinearGradient(0, 48, 0, 128);
  band.addColorStop(0, 'rgba(255,255,255,0)');
  band.addColorStop(0.45, highlightHex);
  band.addColorStop(0.65, 'rgba(255,255,255,0.22)');
  band.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.globalAlpha = 0.42;
  ctx.fillStyle = band;
  ctx.fillRect(0, 48, 256, 80);
  ctx.globalAlpha = 1;

  return makeTexture(c, 1, 1, true);
}

/** Inverted-hull subtle cartoon outline (BackSide scaled shell) */
export function createOutlineShell(
  geo: THREE.BufferGeometry,
  scaleFactor = 1.028,
  color = '#241812'
): THREE.Mesh {
  const mat = new THREE.MeshBasicMaterial({
    color,
    side: THREE.BackSide,
  });
  const shell = new THREE.Mesh(geo, mat);
  shell.scale.setScalar(scaleFactor);
  shell.castShadow = false;
  shell.receiveShadow = false;
  return shell;
}

/** Utility to dispose every geometry, material, and texture under a Three.js Object3D */
export function disposeObjectTree(root: THREE.Object3D): void {
  const disposedGeos = new Set<THREE.BufferGeometry>();
  const disposedMats = new Set<THREE.Material>();
  const disposedTexs = new Set<THREE.Texture>();

  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry && !disposedGeos.has(mesh.geometry)) {
      disposedGeos.add(mesh.geometry);
      mesh.geometry.dispose();
    }
    const mats = Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : [];
    for (const m of mats) {
      if (disposedMats.has(m)) continue;
      disposedMats.add(m);
      for (const val of Object.values(m)) {
        if (val instanceof THREE.Texture && !disposedTexs.has(val)) {
          disposedTexs.add(val);
          val.dispose();
        }
      }
      m.dispose();
    }
  });
}
