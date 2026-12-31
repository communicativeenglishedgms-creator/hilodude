import * as THREE from 'three';

export interface StudyTextureSet {
  woodFloor: THREE.CanvasTexture;
  walnut: THREE.CanvasTexture;
  oak: THREE.CanvasTexture;
  plaster: THREE.CanvasTexture;
  plasterDark: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  footShadow: THREE.CanvasTexture;
  openBookSpread: THREE.CanvasTexture;
  notebookPage: THREE.CanvasTexture;
  screenUi: THREE.CanvasTexture;
  calendarPage: THREE.CanvasTexture;
  micGrille: THREE.CanvasTexture;
  brushedMetal: THREE.CanvasTexture;
  windowDaylight: THREE.CanvasTexture;
  windowDusk: THREE.CanvasTexture;
  envEquirect: THREE.CanvasTexture;
  redrawFontsDependent: (wordText: string, wordMeaning: string) => void;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function hash(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function configureColor(
  tex: THREE.CanvasTexture,
  maxAniso: number,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

function createWoodPlanksTexture(maxAniso: number): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const [c, ctx] = makeCanvas(w, h);

  ctx.fillStyle = '#c9ab85';
  ctx.fillRect(0, 0, w, h);

  const rows = 8;
  const rowH = h / rows;

  for (let r = 0; r < rows; r++) {
    const y = r * rowH;
    const toneShift = (hash(r * 13.7) - 0.5) * 16;
    const baseR = Math.round(194 + toneShift);
    const baseG = Math.round(160 + toneShift * 0.85);
    const baseB = Math.round(121 + toneShift * 0.72);
    ctx.fillStyle = `rgb(${baseR}, ${baseG}, ${baseB})`;
    ctx.fillRect(0, y, w, rowH);

    // Finer wood grain strokes
    for (let g = 0; g < 16; g++) {
      const gy = y + 3 + (g * (rowH - 6)) / 16 + (hash(r * 31 + g * 7) - 0.5) * 3;
      const alpha = g % 3 === 0 ? 0.14 : 0.06;
      ctx.strokeStyle = g % 2 === 0 ? `rgba(98, 70, 42, ${alpha})` : `rgba(255, 244, 224, ${alpha * 0.9})`;
      ctx.lineWidth = g % 4 === 0 ? 1.5 : 0.9;
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.bezierCurveTo(
        w * 0.32,
        gy + (hash(r * 11 + g) - 0.5) * 5,
        w * 0.68,
        gy + (hash(r * 19 + g * 3) - 0.5) * 5,
        w,
        gy + (hash(r * 5 + g) - 0.5) * 2.5,
      );
      ctx.stroke();
    }

    // Crisp recessed plank seams + subtle bevel highlight
    ctx.fillStyle = 'rgba(72, 50, 32, 0.30)';
    ctx.fillRect(0, y, w, 1.5);
    ctx.fillStyle = 'rgba(255, 245, 230, 0.16)';
    ctx.fillRect(0, y + 1.5, w, 1);

    const joints = [
      Math.round(((r * 0.37 + 0.18) % 1) * w),
      Math.round(((r * 0.37 + 0.68) % 1) * w),
    ];
    for (const jx of joints) {
      ctx.fillStyle = 'rgba(72, 50, 32, 0.28)';
      ctx.fillRect(jx, y, 1.5, rowH);
    }
  }

  return configureColor(new THREE.CanvasTexture(c), maxAniso, 3, 2);
}

function createFineWoodTexture(
  baseRgb: [number, number, number],
  darkRgb: [number, number, number],
  seedOffset: number,
  maxAniso: number,
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(1024, 512);
  ctx.fillStyle = `rgb(${baseRgb[0]}, ${baseRgb[1]}, ${baseRgb[2]})`;
  ctx.fillRect(0, 0, 1024, 512);

  // Fine continuous natural grain fibers
  for (let i = 0; i < 120; i++) {
    const y = (i / 120) * 512;
    const wave = Math.sin(i * 0.21 + seedOffset) * 9;
    const isDark = i % 3 !== 0;
    const alpha = isDark ? 0.08 + hash(seedOffset + i) * 0.11 : 0.05 + hash(seedOffset + i * 2) * 0.06;
    ctx.strokeStyle = isDark
      ? `rgba(${darkRgb[0]}, ${darkRgb[1]}, ${darkRgb[2]}, ${alpha.toFixed(3)})`
      : `rgba(255, 238, 214, ${alpha.toFixed(3)})`;
    ctx.lineWidth = 0.8 + hash(seedOffset + i * 3.1) * 1.9;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(
      340,
      y + wave + (hash(seedOffset + i * 7.2) - 0.5) * 10,
      680,
      y - wave * 0.7 + (hash(seedOffset + i * 5.9) - 0.5) * 10,
      1024,
      y + (hash(seedOffset + i * 2.3) - 0.5) * 4,
    );
    ctx.stroke();
  }

  // Subtle satin variation across desktop width
  const grad = ctx.createLinearGradient(0, 0, 1024, 512);
  grad.addColorStop(0, 'rgba(255, 244, 224, 0.08)');
  grad.addColorStop(0.5, 'rgba(0, 0, 0, 0)');
  grad.addColorStop(1, 'rgba(28, 16, 8, 0.10)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 512);

  return configureColor(new THREE.CanvasTexture(c), maxAniso);
}

function createPlasterTexture(baseHex: string, tintHex: string, maxAniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 80; i++) {
    const x = hash(i * 4.3 + 1) * 512;
    const y = hash(i * 6.7 + 2) * 512;
    const r = 20 + hash(i * 9.1) * 60;
    ctx.fillStyle = tintHex;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const ao = ctx.createLinearGradient(0, 0, 0, 512);
  ao.addColorStop(0, 'rgba(40, 34, 28, 0.07)');
  ao.addColorStop(0.2, 'rgba(40, 34, 28, 0)');
  ao.addColorStop(0.85, 'rgba(40, 34, 28, 0)');
  ao.addColorStop(1, 'rgba(40, 34, 28, 0.13)');
  ctx.fillStyle = ao;
  ctx.fillRect(0, 0, 512, 512);

  return configureColor(new THREE.CanvasTexture(c), maxAniso, 2, 1);
}

function createRadialShadowTexture(innerAlpha: number, midStop: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  const g = ctx.createRadialGradient(128, 128, 8, 128, 128, 124);
  g.addColorStop(0, `rgba(28, 22, 16, ${innerAlpha})`);
  g.addColorStop(midStop, `rgba(28, 22, 16, ${(innerAlpha * 0.36).toFixed(3)})`);
  g.addColorStop(1, 'rgba(28, 22, 16, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function drawBookSpread(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  ctx.fillStyle = '#fffaf0';
  ctx.fillRect(0, 0, w, h);

  // Center gutter shadow
  const gutter = ctx.createLinearGradient(w * 0.44, 0, w * 0.56, 0);
  gutter.addColorStop(0, 'rgba(64, 48, 34, 0)');
  gutter.addColorStop(0.5, 'rgba(54, 40, 28, 0.24)');
  gutter.addColorStop(1, 'rgba(64, 48, 34, 0)');
  ctx.fillStyle = gutter;
  ctx.fillRect(w * 0.42, 0, w * 0.16, h);

  ctx.strokeStyle = 'rgba(130, 114, 92, 0.24)';
  ctx.lineWidth = 2;
  ctx.strokeRect(28, 28, w * 0.5 - 56, h - 56);
  ctx.strokeRect(w * 0.5 + 28, 28, w * 0.5 - 56, h - 56);

  // Left page heading (accent red bar)
  ctx.fillStyle = '#d9432f';
  ctx.fillRect(54, 62, 34, 6);
  ctx.fillStyle = '#1c1b19';
  ctx.font = '700 28px "Noto Sans Tamil", system-ui, sans-serif';
  ctx.fillText('தமிழ்', 54, 108);

  // Right page heading (accent blue bar)
  ctx.fillStyle = '#3d7ea6';
  ctx.fillRect(w * 0.5 + 54, 62, 34, 6);
  ctx.fillStyle = '#1c1b19';
  ctx.font = '700 28px "Bricolage Grotesque", system-ui, sans-serif';
  ctx.fillText('English', w * 0.5 + 54, 108);

  const pairs = [
    ['வணக்கம்', 'Good morning'],
    ['நான் தயாராக உள்ளேன்', 'I am ready'],
    ['தெளிவாகப் பேசுங்கள்', 'Speak clearly'],
  ];

  pairs.forEach(([ta, en], idx) => {
    const y = 186 + idx * 92;
    ctx.fillStyle = '#1c1b19';
    ctx.font = '600 26px "Noto Sans Tamil", system-ui, sans-serif';
    ctx.fillText(ta, 54, y);
    ctx.fillStyle = '#4a463f';
    ctx.font = '400 20px "Atkinson Hyperlegible", system-ui, sans-serif';
    ctx.fillText(en, 54, y + 30);

    const rx = w * 0.5 + 54;
    ctx.fillStyle = '#1c1b19';
    ctx.font = '700 28px "Bricolage Grotesque", system-ui, sans-serif';
    ctx.fillText(en, rx, y);
    ctx.fillStyle = '#4a463f';
    ctx.font = '400 20px "Noto Sans Tamil", system-ui, sans-serif';
    ctx.fillText(ta, rx, y + 30);

    if (idx < pairs.length - 1) {
      ctx.fillStyle = 'rgba(160, 146, 126, 0.35)';
      ctx.fillRect(54, y + 50, w * 0.5 - 108, 1.5);
      ctx.fillRect(rx, y + 50, w * 0.5 - 108, 1.5);
    }
  });
}

function drawNotebook(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  ctx.fillStyle = '#fffaf0';
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = 'rgba(61, 126, 166, 0.22)';
  for (let y = 48; y < h - 32; y += 26) {
    ctx.fillRect(28, y, w - 56, 1.5);
  }
  ctx.fillStyle = 'rgba(217, 67, 47, 0.35)';
  ctx.fillRect(56, 20, 2, h - 40);

  ctx.fillStyle = '#1c1b19';
  ctx.font = '700 19px "Atkinson Hyperlegible", system-ui, sans-serif';
  ctx.fillText('Interview Notes', 72, 42);
  ctx.fillStyle = '#4a463f';
  ctx.font = '400 16px "Atkinson Hyperlegible", system-ui, sans-serif';
  ctx.fillText('1. Introduce yourself clearly', 72, 70);
  ctx.fillText('2. Share one real example', 72, 96);
  ctx.fillText('3. State the result calmly', 72, 122);
}

function drawScreenUi(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  ctx.fillStyle = '#1c1b19';
  ctx.fillRect(0, 0, w, h);

  // Subtle top bar matching the app header accent
  ctx.fillStyle = '#2d2a25';
  ctx.fillRect(0, 0, w, 46);
  ctx.fillStyle = '#d9432f';
  ctx.fillRect(24, 15, 16, 16);
  ctx.fillStyle = '#f6f0e4';
  ctx.font = '700 18px "Bricolage Grotesque", system-ui, sans-serif';
  ctx.fillText('Cinema Practice', 50, 29);

  // Calm minimalist film frame preview (two muted geometric silhouettes / warm room bands)
  const sky = ctx.createLinearGradient(0, 46, 0, h - 92);
  sky.addColorStop(0, '#2c4252');
  sky.addColorStop(1, '#3d5a6c');
  ctx.fillStyle = sky;
  ctx.fillRect(24, 62, w - 48, h - 168);

  // Minimal architectural frame inside preview
  ctx.fillStyle = 'rgba(246, 240, 228, 0.16)';
  ctx.fillRect(48, 86, 140, h - 220);
  ctx.fillRect(w - 188, 108, 140, h - 242);

  // Play triangle button centered cleanly (flat, zero glow)
  const cx = w / 2;
  const cy = (h - 92 + 62) / 2;
  ctx.fillStyle = '#f6f0e4';
  ctx.beginPath();
  ctx.arc(cx, cy, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1c1b19';
  ctx.beginPath();
  ctx.moveTo(cx - 10, cy - 14);
  ctx.lineTo(cx + 16, cy);
  ctx.lineTo(cx - 10, cy + 14);
  ctx.closePath();
  ctx.fill();

  // Crisp subtitle bar below preview
  ctx.fillStyle = '#fffaf0';
  ctx.fillRect(24, h - 90, w - 48, 66);
  ctx.fillStyle = '#1c1b19';
  ctx.font = '700 22px "Atkinson Hyperlegible", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('“Could you repeat that slowly, please?”', w / 2, h - 49);
  ctx.textAlign = 'left';
}

function drawCalendar(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  wordText: string,
  wordMeaning: string,
): void {
  ctx.fillStyle = '#fffaf0';
  ctx.fillRect(0, 0, w, h);

  // Crisp red top binding strip matching Learn accent
  ctx.fillStyle = '#d9432f';
  ctx.fillRect(0, 0, w, 78);

  const now = new Date();
  const monthLabel = now.toLocaleString('en-US', { month: 'short' }).toUpperCase();
  const dayLabel = String(now.getDate());

  ctx.fillStyle = '#f6f0e4';
  ctx.font = '700 24px "Atkinson Hyperlegible", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(monthLabel, w / 2, 48);

  // Date number
  ctx.fillStyle = '#1c1b19';
  ctx.font = '800 84px "Bricolage Grotesque", system-ui, sans-serif';
  ctx.fillText(dayLabel, w / 2, 166);

  // Divider
  ctx.fillStyle = '#e0d6c5';
  ctx.fillRect(36, 192, w - 72, 2);

  // Word of the Day label
  ctx.fillStyle = '#3d7ea6';
  ctx.font = '700 18px "Atkinson Hyperlegible", system-ui, sans-serif';
  ctx.fillText('Word of the Day', w / 2, 226);

  ctx.fillStyle = '#1c1b19';
  ctx.font = '700 32px "Bricolage Grotesque", system-ui, sans-serif';
  const safeWord = wordText.length > 14 ? `${wordText.slice(0, 13)}…` : wordText;
  ctx.fillText(safeWord, w / 2, 270);

  ctx.fillStyle = '#4a463f';
  ctx.font = '400 17px "Atkinson Hyperlegible", system-ui, sans-serif';
  const shortMeaning = wordMeaning.length > 26 ? `${wordMeaning.slice(0, 25)}…` : wordMeaning;
  ctx.fillText(shortMeaning, w / 2, 304);
  ctx.textAlign = 'left';
}

function createMicGrilleTexture(maxAniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#2d3239';
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = 'rgba(205, 212, 220, 0.38)';
  ctx.lineWidth = 1.4;
  for (let i = -256; i < 512; i += 10) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 256, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(i + 256, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();
  }
  return configureColor(new THREE.CanvasTexture(c), maxAniso);
}

function createBrushedMetalTexture(maxAniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#9aa1a8';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 2) {
    const shade = Math.round(150 + (hash(y * 1.9) - 0.5) * 22);
    ctx.fillStyle = `rgb(${shade}, ${shade + 2}, ${shade + 4})`;
    ctx.fillRect(0, y, 256, 1.5);
  }
  return configureColor(new THREE.CanvasTexture(c), maxAniso);
}

function createSkyTexture(top: string, mid: string, bot: string, maxAniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 512);
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, top);
  g.addColorStop(0.55, mid);
  g.addColorStop(1, bot);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 512);
  return configureColor(new THREE.CanvasTexture(c), maxAniso);
}

function createEnvEquirectTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 128);
  const g = ctx.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0, '#c8d6e2');
  g.addColorStop(0.5, '#f2e6d0');
  g.addColorStop(0.7, '#d4b895');
  g.addColorStop(1, '#755f4a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 128);

  const sun = ctx.createRadialGradient(190, 54, 4, 190, 54, 42);
  sun.addColorStop(0, 'rgba(255, 242, 218, 0.92)');
  sun.addColorStop(1, 'rgba(255, 242, 218, 0)');
  ctx.fillStyle = sun;
  ctx.fillRect(140, 10, 104, 88);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.needsUpdate = true;
  return tex;
}

export function createStudyTextures(
  maxAniso: number,
  initialWord = 'Clarity',
  initialMeaning = 'Easy to understand',
): StudyTextureSet {
  const cappedAniso = Math.min(4, Math.max(1, maxAniso));
  const woodFloor = createWoodPlanksTexture(cappedAniso);
  const walnut = createFineWoodTexture([116, 80, 52], [44, 26, 14], 11, cappedAniso);
  const oak = createFineWoodTexture([184, 149, 108], [92, 66, 38], 47, cappedAniso);
  const plaster = createPlasterTexture('#f0e8da', 'rgba(218, 204, 182, 0.12)', cappedAniso);
  const plasterDark = createPlasterTexture('#27241f', 'rgba(54, 49, 43, 0.16)', cappedAniso);
  const contactShadow = createRadialShadowTexture(0.28, 0.55);
  const footShadow = createRadialShadowTexture(0.42, 0.45);

  const [bookC, bookCtx] = makeCanvas(1024, 512);
  drawBookSpread(bookCtx, 1024, 512);
  const openBookSpread = configureColor(new THREE.CanvasTexture(bookC), cappedAniso);

  const [nbC, nbCtx] = makeCanvas(512, 320);
  drawNotebook(nbCtx, 512, 320);
  const notebookPage = configureColor(new THREE.CanvasTexture(nbC), cappedAniso);

  const [scrC, scrCtx] = makeCanvas(640, 384);
  drawScreenUi(scrCtx, 640, 384);
  const screenUi = configureColor(new THREE.CanvasTexture(scrC), cappedAniso);

  const [calC, calCtx] = makeCanvas(320, 360);
  drawCalendar(calCtx, 320, 360, initialWord, initialMeaning);
  const calendarPage = configureColor(new THREE.CanvasTexture(calC), cappedAniso);

  const micGrille = createMicGrilleTexture(cappedAniso);
  const brushedMetal = createBrushedMetalTexture(cappedAniso);
  const windowDaylight = createSkyTexture('#b9ccd8', '#e8dcc8', '#dcc099', cappedAniso);
  const windowDusk = createSkyTexture('#1e2c3a', '#354556', '#56473d', cappedAniso);
  const envEquirect = createEnvEquirectTexture();

  const redrawFontsDependent = (wordText: string, wordMeaning: string) => {
    drawBookSpread(bookCtx, 1024, 512);
    openBookSpread.needsUpdate = true;
    drawNotebook(nbCtx, 512, 320);
    notebookPage.needsUpdate = true;
    drawScreenUi(scrCtx, 640, 384);
    screenUi.needsUpdate = true;
    drawCalendar(calCtx, 320, 360, wordText, wordMeaning);
    calendarPage.needsUpdate = true;
  };

  const all = [
    woodFloor,
    walnut,
    oak,
    plaster,
    plasterDark,
    contactShadow,
    footShadow,
    openBookSpread,
    notebookPage,
    screenUi,
    calendarPage,
    micGrille,
    brushedMetal,
    windowDaylight,
    windowDusk,
    envEquirect,
  ];

  return {
    woodFloor,
    walnut,
    oak,
    plaster,
    plasterDark,
    contactShadow,
    footShadow,
    openBookSpread,
    notebookPage,
    screenUi,
    calendarPage,
    micGrille,
    brushedMetal,
    windowDaylight,
    windowDusk,
    envEquirect,
    redrawFontsDependent,
    dispose: () => {
      for (const tex of all) tex.dispose();
    },
  };
}
