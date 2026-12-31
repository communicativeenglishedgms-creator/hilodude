import * as THREE from 'three';

export interface StudyTextureSet {
  woodFloor: THREE.CanvasTexture;
  walnut: THREE.CanvasTexture;
  oak: THREE.CanvasTexture;
  plaster: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  openBookSpread: THREE.CanvasTexture;
  openBookBack: THREE.CanvasTexture;
  notebookPage: THREE.CanvasTexture;
  micGrille: THREE.CanvasTexture;
  brushedMetal: THREE.CanvasTexture;
  windowDaylight: THREE.CanvasTexture;
  envEquirect: THREE.CanvasTexture;
  redrawTamilBook: () => void;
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

function configureColor(tex: THREE.CanvasTexture, maxAniso: number, repeatX = 1, repeatY = 1): THREE.CanvasTexture {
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

  ctx.fillStyle = '#c5a57e';
  ctx.fillRect(0, 0, w, h);

  const rows = 8;
  const rowH = h / rows;

  for (let r = 0; r < rows; r++) {
    const y = r * rowH;
    const toneShift = (hash(r * 13.7) - 0.5) * 18;
    const baseR = Math.round(188 + toneShift);
    const baseG = Math.round(154 + toneShift * 0.85);
    const baseB = Math.round(115 + toneShift * 0.7);
    ctx.fillStyle = `rgb(${baseR}, ${baseG}, ${baseB})`;
    ctx.fillRect(0, y, w, rowH);

    // Light wood-grain lines (fast 2D strokes, no per-pixel noise loops)
    ctx.strokeStyle = 'rgba(110, 82, 52, 0.12)';
    ctx.lineWidth = 1.4;
    for (let g = 0; g < 9; g++) {
      const gy = y + 6 + g * (rowH - 12) / 9 + (hash(r * 31 + g * 7) - 0.5) * 4;
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.bezierCurveTo(
        w * 0.3,
        gy + (hash(r * 11 + g) - 0.5) * 6,
        w * 0.7,
        gy + (hash(r * 19 + g * 3) - 0.5) * 6,
        w,
        gy + (hash(r * 5 + g) - 0.5) * 3,
      );
      ctx.stroke();
    }

    // Subtle baked floor sheen bands simulating soft reflected window light
    const sheen = ctx.createLinearGradient(0, y, w, y + rowH);
    sheen.addColorStop(0, 'rgba(255, 244, 224, 0)');
    sheen.addColorStop(0.5, 'rgba(255, 244, 224, 0.08)');
    sheen.addColorStop(1, 'rgba(255, 244, 224, 0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(0, y, w, rowH);

    // Plank seams
    ctx.fillStyle = 'rgba(72, 50, 32, 0.28)';
    ctx.fillRect(0, y, w, 1.5);
    const joints = [Math.round(((r * 0.37 + 0.18) % 1) * w), Math.round(((r * 0.37 + 0.68) % 1) * w)];
    for (const jx of joints) {
      ctx.fillRect(jx, y, 1.5, rowH);
    }
  }

  return configureColor(new THREE.CanvasTexture(c), maxAniso, 4, 2);
}

function createSolidWoodTexture(
  baseRgb: [number, number, number],
  grainAlpha: number,
  seedOffset: number,
  maxAniso: number,
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 256);
  ctx.fillStyle = `rgb(${baseRgb[0]}, ${baseRgb[1]}, ${baseRgb[2]})`;
  ctx.fillRect(0, 0, 512, 256);

  for (let i = 0; i < 42; i++) {
    const y = (i / 42) * 256;
    const dark = i % 3 === 0;
    ctx.strokeStyle = dark
      ? `rgba(38, 22, 12, ${grainAlpha})`
      : `rgba(255, 232, 200, ${grainAlpha * 0.45})`;
    ctx.lineWidth = 1 + hash(seedOffset + i * 3.1) * 2.5;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(
      170,
      y + (hash(seedOffset + i * 7.2) - 0.5) * 14,
      340,
      y + (hash(seedOffset + i * 5.9) - 0.5) * 14,
      512,
      y + (hash(seedOffset + i * 2.3) - 0.5) * 6,
    );
    ctx.stroke();
  }

  return configureColor(new THREE.CanvasTexture(c), maxAniso);
}

function createPlasterTexture(maxAniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#efe9de';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle baked warm plaster tonal variation (calm matte finish)
  for (let i = 0; i < 90; i++) {
    const x = hash(i * 4.3 + 1) * 512;
    const y = hash(i * 6.7 + 2) * 512;
    const r = 24 + hash(i * 9.1) * 68;
    const warm = i % 2 === 0;
    ctx.fillStyle = warm ? 'rgba(218, 202, 178, 0.09)' : 'rgba(252, 248, 241, 0.12)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Gentle vertical ambient occlusion near baseboard and ceiling
  const ao = ctx.createLinearGradient(0, 0, 0, 512);
  ao.addColorStop(0, 'rgba(92, 78, 62, 0.08)');
  ao.addColorStop(0.18, 'rgba(92, 78, 62, 0)');
  ao.addColorStop(0.84, 'rgba(92, 78, 62, 0)');
  ao.addColorStop(1, 'rgba(84, 68, 52, 0.14)');
  ctx.fillStyle = ao;
  ctx.fillRect(0, 0, 512, 512);

  return configureColor(new THREE.CanvasTexture(c), maxAniso, 3, 1);
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  const g = ctx.createRadialGradient(128, 128, 16, 128, 128, 124);
  g.addColorStop(0, 'rgba(42, 30, 18, 0.34)');
  g.addColorStop(0.55, 'rgba(42, 30, 18, 0.14)');
  g.addColorStop(1, 'rgba(42, 30, 18, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function drawBookSpread(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  // Warm uncoated book paper
  ctx.fillStyle = '#f8f2e7';
  ctx.fillRect(0, 0, w, h);

  // Subtle baked center gutter shadow
  const gutter = ctx.createLinearGradient(w * 0.44, 0, w * 0.56, 0);
  gutter.addColorStop(0, 'rgba(72, 56, 40, 0)');
  gutter.addColorStop(0.5, 'rgba(56, 42, 28, 0.2)');
  gutter.addColorStop(1, 'rgba(72, 56, 40, 0)');
  ctx.fillStyle = gutter;
  ctx.fillRect(w * 0.42, 0, w * 0.16, h);

  // Thin page margin framing lines
  ctx.strokeStyle = 'rgba(130, 114, 92, 0.22)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(34, 34, w * 0.5 - 68, h - 68);
  ctx.strokeRect(w * 0.5 + 34, 34, w * 0.5 - 68, h - 68);

  // Left page: Tamil
  ctx.fillStyle = '#142640';
  ctx.font = '600 22px "Source Sans 3", system-ui, sans-serif';
  ctx.fillText('தமிழ்', 64, 82);

  const pairs = [
    ['வணக்கம்', 'Hello'],
    ['எப்படி இருக்கிறீர்கள்?', 'How are you today?'],
    ['உதவிக்கு மிக்க நன்றி', 'Thank you for your help'],
    ['மீண்டும் சந்திப்போம்', 'We will meet again'],
  ];

  pairs.forEach(([ta, en], idx) => {
    const y = 154 + idx * 78;
    // Tamil entry
    ctx.fillStyle = '#142640';
    ctx.font = '600 27px "Noto Sans Tamil", system-ui, sans-serif';
    ctx.fillText(ta, 64, y);
    ctx.fillStyle = '#5c5346';
    ctx.font = '400 18px "Source Sans 3", system-ui, sans-serif';
    ctx.fillText(en, 64, y + 26);

    // Subtle horizontal rule
    if (idx < pairs.length - 1) {
      ctx.fillStyle = 'rgba(168, 152, 128, 0.35)';
      ctx.fillRect(64, y + 42, w * 0.5 - 128, 1);
    }

    // Right page: English focus
    const rx = w * 0.5 + 64;
    ctx.fillStyle = '#142640';
    ctx.font = '600 28px "Source Serif 4", Georgia, serif';
    ctx.fillText(en, rx, y);
    ctx.fillStyle = '#5c5346';
    ctx.font = '400 19px "Noto Sans Tamil", system-ui, sans-serif';
    ctx.fillText(ta, rx, y + 27);

    if (idx < pairs.length - 1) {
      ctx.fillStyle = 'rgba(168, 152, 128, 0.35)';
      ctx.fillRect(rx, y + 42, w * 0.5 - 128, 1);
    }
  });

  // Right page heading
  ctx.fillStyle = '#142640';
  ctx.font = '600 22px "Source Sans 3", system-ui, sans-serif';
  ctx.fillText('English', w * 0.5 + 64, 82);

  // Quiet page numbers
  ctx.fillStyle = '#756a5b';
  ctx.font = '400 16px "Source Sans 3", system-ui, sans-serif';
  ctx.fillText('12', w * 0.25 - 8, h - 46);
  ctx.fillText('13', w * 0.75 - 8, h - 46);
}

function createOpenBookTexture(maxAniso: number): {
  spread: THREE.CanvasTexture;
  turnBack: THREE.CanvasTexture;
  redraw: () => void;
} {
  const [c, ctx] = makeCanvas(1024, 512);
  drawBookSpread(ctx, 1024, 512);
  const spread = configureColor(new THREE.CanvasTexture(c), maxAniso);

  const [bc, bctx] = makeCanvas(512, 512);
  bctx.fillStyle = '#f5eee1';
  bctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = 'rgba(140, 124, 104, 0.22)';
  for (let i = 0; i < 11; i++) {
    bctx.fillRect(48, 84 + i * 32, i % 3 === 2 ? 290 : 396, 2);
  }
  bctx.fillStyle = '#142640';
  bctx.font = '600 22px "Noto Sans Tamil", system-ui, sans-serif';
  bctx.fillText('பயிற்சிப் பக்கம்', 48, 54);
  const turnBack = configureColor(new THREE.CanvasTexture(bc), maxAniso);

  const redraw = () => {
    drawBookSpread(ctx, 1024, 512);
    spread.needsUpdate = true;
    bctx.fillStyle = '#f5eee1';
    bctx.fillRect(0, 0, 512, 512);
    bctx.fillStyle = 'rgba(140, 124, 104, 0.22)';
    for (let i = 0; i < 11; i++) {
      bctx.fillRect(48, 84 + i * 32, i % 3 === 2 ? 290 : 396, 2);
    }
    bctx.fillStyle = '#142640';
    bctx.font = '600 22px "Noto Sans Tamil", system-ui, sans-serif';
    bctx.fillText('பயிற்சிப் பக்கம்', 48, 54);
    turnBack.needsUpdate = true;
  };

  return { spread, turnBack, redraw };
}

function createNotebookTexture(maxAniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 320);
  ctx.fillStyle = '#faf5ea';
  ctx.fillRect(0, 0, 512, 320);

  // Ruled horizontal lines
  ctx.fillStyle = 'rgba(92, 114, 140, 0.24)';
  for (let y = 44; y < 292; y += 22) {
    ctx.fillRect(26, y, 212, 1);
    ctx.fillRect(274, y, 212, 1);
  }

  // Spine crease shadow
  const spine = ctx.createLinearGradient(236, 0, 276, 0);
  spine.addColorStop(0, 'rgba(60, 48, 36, 0)');
  spine.addColorStop(0.5, 'rgba(60, 48, 36, 0.16)');
  spine.addColorStop(1, 'rgba(60, 48, 36, 0)');
  ctx.fillStyle = spine;
  ctx.fillRect(236, 0, 40, 320);

  // Subtle handwritten-style ink lines (minimal formal notes)
  ctx.strokeStyle = 'rgba(20, 38, 64, 0.55)';
  ctx.lineWidth = 1.6;
  const noteLengths = [132, 168, 94, 146, 110];
  noteLengths.forEach((len, idx) => {
    const ny = 60 + idx * 22;
    ctx.beginPath();
    ctx.moveTo(34, ny);
    ctx.lineTo(34 + len, ny);
    ctx.stroke();
  });

  return configureColor(new THREE.CanvasTexture(c), maxAniso);
}

function createMicGrilleTexture(maxAniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#2d3239';
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = 'rgba(190, 198, 208, 0.36)';
  ctx.lineWidth = 1.4;
  for (let i = -256; i < 512; i += 12) {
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
    const shade = Math.round(146 + (hash(y * 1.9) - 0.5) * 26);
    ctx.fillStyle = `rgb(${shade}, ${shade + 2}, ${shade + 5})`;
    ctx.fillRect(0, y, 256, 1.5);
  }
  return configureColor(new THREE.CanvasTexture(c), maxAniso);
}

function createWindowDaylightTexture(maxAniso: number): THREE.CanvasTexture {
  // Muted evening sky panel (soft warm amber near horizon, calm slate above — NO bloom)
  const [c, ctx] = makeCanvas(256, 512);
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, '#c8d0d6');
  g.addColorStop(0.55, '#eadbc2');
  g.addColorStop(0.85, '#dfbd8e');
  g.addColorStop(1, '#cfa472');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 512);
  return configureColor(new THREE.CanvasTexture(c), maxAniso);
}

function createEnvEquirectTexture(): THREE.CanvasTexture {
  // Lightweight 256x128 baked studio sky for crisp brushed-steel highlights without RoomEnvironment overhead
  const [c, ctx] = makeCanvas(256, 128);
  const g = ctx.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0, '#c9d4de');
  g.addColorStop(0.45, '#f2e6d0');
  g.addColorStop(0.65, '#d8b992');
  g.addColorStop(1, '#755f4a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 128);

  // Soft warm key highlight patch corresponding to low evening window
  const sun = ctx.createRadialGradient(190, 56, 4, 190, 56, 42);
  sun.addColorStop(0, 'rgba(255, 240, 212, 0.95)');
  sun.addColorStop(1, 'rgba(255, 240, 212, 0)');
  ctx.fillStyle = sun;
  ctx.fillRect(140, 12, 104, 88);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.needsUpdate = true;
  return tex;
}

export function createStudyTextures(maxAniso: number): StudyTextureSet {
  const cappedAniso = Math.min(4, Math.max(1, maxAniso));
  const woodFloor = createWoodPlanksTexture(cappedAniso);
  const walnut = createSolidWoodTexture([112, 78, 52], 0.22, 11, cappedAniso);
  const oak = createSolidWoodTexture([178, 144, 104], 0.16, 47, cappedAniso);
  const plaster = createPlasterTexture(cappedAniso);
  const contactShadow = createContactShadowTexture();
  const { spread: openBookSpread, turnBack: openBookBack, redraw: redrawTamilBook } = createOpenBookTexture(cappedAniso);
  const notebookPage = createNotebookTexture(cappedAniso);
  const micGrille = createMicGrilleTexture(cappedAniso);
  const brushedMetal = createBrushedMetalTexture(cappedAniso);
  const windowDaylight = createWindowDaylightTexture(cappedAniso);
  const envEquirect = createEnvEquirectTexture();

  const all = [
    woodFloor,
    walnut,
    oak,
    plaster,
    contactShadow,
    openBookSpread,
    openBookBack,
    notebookPage,
    micGrille,
    brushedMetal,
    windowDaylight,
    envEquirect,
  ];

  return {
    woodFloor,
    walnut,
    oak,
    plaster,
    contactShadow,
    openBookSpread,
    openBookBack,
    notebookPage,
    micGrille,
    brushedMetal,
    windowDaylight,
    envEquirect,
    redrawTamilBook,
    dispose: () => {
      for (const tex of all) tex.dispose();
    },
  };
}
