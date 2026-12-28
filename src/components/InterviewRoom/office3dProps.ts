import * as THREE from 'three';

export interface Office3DPropsBundle {
  deskGroup: THREE.Group;
  chairGroup: THREE.Group;
  setDeskTransform: (deskY: number, deskZ: number) => void;
  setChairY: (offsetY: number) => void;
  dispose: () => void;
}

/**
 * Generates a rich satin walnut woodgrain CanvasTexture matched to the left bookshelf in office3d.png.
 */
function createWalnutTextures(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const w = 512;
  const h = 512;

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = w;
  colorCanvas.height = h;
  const c = colorCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = w;
  roughCanvas.height = h;
  const r = roughCanvas.getContext('2d')!;

  // Base warm medium-dark walnut tone matching office3d.png bookshelf
  c.fillStyle = '#5e3921';
  c.fillRect(0, 0, w, h);

  r.fillStyle = '#707070';
  r.fillRect(0, 0, w, h);

  // Subtle plank bands + organic longitudinal wood grain streaks
  for (let y = 0; y < h; y++) {
    const wave = Math.sin(y * 0.045) * 0.5 + Math.sin(y * 0.13 + 1.3) * 0.3 + Math.sin(y * 0.31) * 0.2;
    const fine = Math.sin(y * 1.4) * 0.15;
    const tone = wave * 18 + fine * 9;
    const cr = Math.max(48, Math.min(138, Math.round(98 + tone)));
    const cg = Math.max(28, Math.min(92, Math.round(60 + tone * 0.68)));
    const cb = Math.max(16, Math.min(62, Math.round(36 + tone * 0.44)));
    c.fillStyle = `rgb(${cr},${cg},${cb})`;
    c.fillRect(0, y, w, 1);

    const rv = Math.max(85, Math.min(155, Math.round(115 - tone * 1.1)));
    r.fillStyle = `rgb(${rv},${rv},${rv})`;
    r.fillRect(0, y, w, 1);
  }

  // Darker cathedral wood fibers
  c.globalAlpha = 0.18;
  for (let i = 0; i < 160; i++) {
    const y0 = (i / 160) * h;
    const amp = 3 + (i % 7) * 1.4;
    const freq = 0.008 + (i % 5) * 0.003;
    c.strokeStyle = i % 3 === 0 ? '#321b0d' : '#855331';
    c.lineWidth = i % 4 === 0 ? 1.8 : 0.9;
    c.beginPath();
    for (let x = 0; x <= w; x += 16) {
      const yy = y0 + Math.sin(x * freq + i * 0.6) * amp;
      if (x === 0) c.moveTo(x, yy);
      else c.lineTo(x, yy);
    }
    c.stroke();
  }
  c.globalAlpha = 1;

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(1.5, 1);
  map.anisotropy = Math.min(8, maxAnisotropy);

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(1.5, 1);
  roughnessMap.anisotropy = Math.min(4, maxAnisotropy);

  return { map, roughnessMap };
}

function createPaperTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 356;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#f7f2e8';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Clean header bar and soft document lines
  ctx.fillStyle = '#5e3921';
  ctx.fillRect(28, 30, 96, 8);
  ctx.fillStyle = '#c8bfb0';
  ctx.fillRect(28, 46, 148, 3);
  for (let y = 78; y < 310; y += 16) {
    const lineW = 165 + ((y * 13) % 36);
    ctx.fillStyle = y % 64 === 14 ? '#dfd7c8' : '#d2c9b8';
    ctx.fillRect(28, y, Math.min(198, lineW), 3);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(4, maxAnisotropy);
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  grad.addColorStop(0, 'rgba(20, 12, 6, 0.52)');
  grad.addColorStop(0.55, 'rgba(20, 12, 6, 0.20)');
  grad.addColorStop(1, 'rgba(20, 12, 6, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(canvas);
}

function createLeatherTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#33241c';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle dark espresso leather pebble grain + horizontal cushion seams
  for (let i = 0; i < 650; i++) {
    const x = (i * 73) % 256;
    const y = (i * 41) % 256;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(65,45,35,0.22)' : 'rgba(20,13,9,0.26)';
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.strokeStyle = 'rgba(18, 11, 7, 0.55)';
  ctx.lineWidth = 3;
  for (const sy of [64, 128, 192]) {
    ctx.beginPath();
    ctx.moveTo(0, sy);
    ctx.lineTo(256, sy);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(4, maxAnisotropy);
  return tex;
}

export function buildOffice3DProps(options: {
  isSoftwareGl: boolean;
  maxAnisotropy: number;
}): Office3DPropsBundle {
  const { isSoftwareGl, maxAnisotropy } = options;
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const walnut = createWalnutTextures(maxAnisotropy);
  track(walnut.map);
  track(walnut.roughnessMap);

  const paperTex = track(createPaperTexture(maxAnisotropy));
  const shadowTex = track(createContactShadowTexture());
  const leatherTex = track(createLeatherTexture(maxAnisotropy));

  const walnutMat = track(
    new THREE.MeshStandardMaterial({
      map: walnut.map,
      roughnessMap: walnut.roughnessMap,
      roughness: 0.46,
      metalness: 0.04,
    })
  );
  const darkWalnutMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x3f2414,
      roughness: 0.55,
      metalness: 0.04,
    })
  );
  const shadowMat = track(
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.65,
    })
  );

  // Desk group whose local y=0 is the exact TOP surface of the tabletop so all props sit flush
  const deskGroup = new THREE.Group();
  deskGroup.name = 'AnanyaOfficeDesk';

  const topWidth = 1.92;
  const topDepth = 0.66;
  const topThickness = 0.048;

  const tabletop = new THREE.Mesh(
    track(new THREE.BoxGeometry(topWidth, topThickness, topDepth)),
    walnutMat
  );
  tabletop.position.set(0, -topThickness / 2, 0);
  tabletop.castShadow = !isSoftwareGl;
  tabletop.receiveShadow = !isSoftwareGl;
  deskGroup.add(tabletop);

  // Front chamfered trim lip for clean silhouette
  const edgeTrim = new THREE.Mesh(
    track(new THREE.BoxGeometry(topWidth + 0.008, 0.016, 0.014)),
    darkWalnutMat
  );
  edgeTrim.position.set(0, -topThickness + 0.008, topDepth / 2 + 0.004);
  deskGroup.add(edgeTrim);

  // Front modesty apron panel (hides lower seated legs completely)
  const apronH = 0.72;
  const apron = new THREE.Mesh(
    track(new THREE.BoxGeometry(topWidth - 0.14, apronH, 0.036)),
    walnutMat
  );
  apron.position.set(0, -topThickness - apronH / 2, topDepth / 2 - 0.06);
  apron.castShadow = !isSoftwareGl;
  apron.receiveShadow = !isSoftwareGl;
  deskGroup.add(apron);

  // Recessed dark trim molding frame on front apron
  const apronInset = new THREE.Mesh(
    track(new THREE.BoxGeometry(topWidth - 0.34, apronH - 0.22, 0.012)),
    darkWalnutMat
  );
  apronInset.position.set(0, -topThickness - apronH / 2, topDepth / 2 - 0.039);
  deskGroup.add(apronInset);

  // Side leg panels down to floor
  const legGeo = track(new THREE.BoxGeometry(0.055, 1.06, topDepth - 0.08));
  for (const sx of [-1, 1]) {
    const leg = new THREE.Mesh(legGeo, darkWalnutMat);
    leg.position.set(sx * (topWidth / 2 - 0.09), -topThickness - 0.53, 0);
    leg.castShadow = !isSoftwareGl;
    leg.receiveShadow = !isSoftwareGl;
    deskGroup.add(leg);
  }

  // --- Prop 1: Closed Aluminum Laptop (left side, flush on y=0) ---
  const laptopGroup = new THREE.Group();
  laptopGroup.position.set(-0.56, 0, 0.06);
  laptopGroup.rotation.y = 0.24;

  const aluMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x5c626b,
      metalness: 0.78,
      roughness: 0.28,
    })
  );
  const darkMetalMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x26292e,
      metalness: 0.62,
      roughness: 0.42,
    })
  );

  const laptopShadow = new THREE.Mesh(track(new THREE.PlaneGeometry(0.42, 0.3)), shadowMat);
  laptopShadow.rotation.x = -Math.PI / 2;
  laptopShadow.position.y = 0.001;
  laptopGroup.add(laptopShadow);

  const laptopBase = new THREE.Mesh(track(new THREE.BoxGeometry(0.32, 0.009, 0.22)), darkMetalMat);
  laptopBase.position.y = 0.0045;
  laptopBase.castShadow = !isSoftwareGl;
  laptopBase.receiveShadow = !isSoftwareGl;
  laptopGroup.add(laptopBase);

  const laptopLid = new THREE.Mesh(track(new THREE.BoxGeometry(0.322, 0.008, 0.222)), aluMat);
  laptopLid.position.y = 0.013;
  laptopLid.castShadow = !isSoftwareGl;
  laptopLid.receiveShadow = !isSoftwareGl;
  laptopGroup.add(laptopLid);

  const laptopHinge = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.006, 0.006, 0.24, 12)),
    darkMetalMat
  );
  laptopHinge.rotation.z = Math.PI / 2;
  laptopHinge.position.set(0, 0.0095, -0.106);
  laptopGroup.add(laptopHinge);

  const laptopBadge = new THREE.Mesh(
    track(new THREE.CircleGeometry(0.018, 20)),
    track(new THREE.MeshStandardMaterial({ color: 0xaab2bd, metalness: 0.85, roughness: 0.2 }))
  );
  laptopBadge.rotation.x = -Math.PI / 2;
  laptopBadge.position.set(0, 0.0175, 0);
  laptopGroup.add(laptopBadge);

  deskGroup.add(laptopGroup);

  // --- Prop 2: Fanned Cream Papers + Pen (left-center side, flush on y=0) ---
  const paperGroup = new THREE.Group();
  paperGroup.position.set(-0.24, 0, 0.14);
  paperGroup.rotation.y = -0.14;

  const sheetGeo = track(new THREE.BoxGeometry(0.19, 0.0022, 0.255));
  const paperMat = track(
    new THREE.MeshStandardMaterial({
      map: paperTex,
      roughness: 0.88,
      metalness: 0.0,
    })
  );
  const paperShadow = new THREE.Mesh(track(new THREE.PlaneGeometry(0.27, 0.32)), shadowMat);
  paperShadow.rotation.x = -Math.PI / 2;
  paperShadow.position.y = 0.0008;
  paperGroup.add(paperShadow);

  const rotations = [-0.08, 0.02, 0.09];
  const offsetsX = [-0.008, 0.0, 0.007];
  rotations.forEach((ry, i) => {
    const sheet = new THREE.Mesh(sheetGeo, paperMat);
    sheet.position.set(offsetsX[i], 0.0018 + i * 0.0023, i * -0.003);
    sheet.rotation.y = ry;
    sheet.castShadow = !isSoftwareGl;
    sheet.receiveShadow = !isSoftwareGl;
    paperGroup.add(sheet);
  });

  // Sleek brass-trimmed dark pen resting diagonally on the top sheet
  const penGroup = new THREE.Group();
  penGroup.position.set(0.032, 0.011, 0.015);
  penGroup.rotation.set(0, 0.42, Math.PI / 2);

  const penBodyMat = track(new THREE.MeshStandardMaterial({ color: 0x1b1e24, metalness: 0.4, roughness: 0.35 }));
  const brassMat = track(new THREE.MeshStandardMaterial({ color: 0xc99c52, metalness: 0.88, roughness: 0.24 }));

  const penBarrel = new THREE.Mesh(track(new THREE.CylinderGeometry(0.0046, 0.0046, 0.145, 12)), penBodyMat);
  penGroup.add(penBarrel);
  const penTip = new THREE.Mesh(track(new THREE.ConeGeometry(0.0046, 0.018, 12)), brassMat);
  penTip.position.y = -0.0815;
  penTip.rotation.x = Math.PI;
  penGroup.add(penTip);
  const penCapBand = new THREE.Mesh(track(new THREE.CylinderGeometry(0.005, 0.005, 0.01, 12)), brassMat);
  penCapBand.position.y = 0.026;
  penGroup.add(penCapBand);
  paperGroup.add(penGroup);

  deskGroup.add(paperGroup);

  // --- Prop 3: Glass of Water (right side, flush on y=0) ---
  const glassGroup = new THREE.Group();
  glassGroup.position.set(0.52, 0, 0.08);

  const glassShadow = new THREE.Mesh(track(new THREE.PlaneGeometry(0.14, 0.14)), shadowMat);
  glassShadow.rotation.x = -Math.PI / 2;
  glassShadow.position.y = 0.001;
  glassGroup.add(glassShadow);

  const profile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.033, 0.0),
    new THREE.Vector2(0.036, 0.018),
    new THREE.Vector2(0.041, 0.112),
    new THREE.Vector2(0.0385, 0.114),
    new THREE.Vector2(0.033, 0.02),
    new THREE.Vector2(0.0, 0.016),
  ];
  const glassGeo = track(new THREE.LatheGeometry(profile, 28));
  const glassMat = track(
    isSoftwareGl
      ? new THREE.MeshStandardMaterial({
          color: 0xe6f2f7,
          transparent: true,
          opacity: 0.42,
          roughness: 0.12,
          metalness: 0.1,
          side: THREE.DoubleSide,
        })
      : new THREE.MeshPhysicalMaterial({
          color: 0xf0f8fc,
          transparent: true,
          opacity: 0.34,
          roughness: 0.05,
          metalness: 0.02,
          transmission: 0.88,
          ior: 1.5,
          thickness: 0.018,
          envMapIntensity: 1.25,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
  );
  const glassMesh = new THREE.Mesh(glassGeo, glassMat);
  glassMesh.castShadow = !isSoftwareGl;
  glassGroup.add(glassMesh);

  // Inner water column at ~72% full with subtle meniscus tint
  const waterGeo = track(new THREE.CylinderGeometry(0.0362, 0.0322, 0.068, 24));
  const waterMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xd4eef7,
      transparent: true,
      opacity: 0.48,
      roughness: 0.08,
      metalness: 0.05,
    })
  );
  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.position.y = 0.052;
  glassGroup.add(waterMesh);

  const meniscusRing = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.0355, 0.0018, 8, 24)),
    track(new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.7, roughness: 0.1 }))
  );
  meniscusRing.rotation.x = Math.PI / 2;
  meniscusRing.position.y = 0.086;
  glassGroup.add(meniscusRing);

  deskGroup.add(glassGroup);

  // --- Executive Leather Chair (behind Ananya) ---
  const chairGroup = new THREE.Group();
  chairGroup.name = 'AnanyaExecutiveChair';
  chairGroup.position.set(0, 0, -0.2);

  const leatherMat = track(
    new THREE.MeshStandardMaterial({
      map: leatherTex,
      roughness: 0.62,
      metalness: 0.06,
    })
  );
  const chairFrameMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x241d18,
      roughness: 0.42,
      metalness: 0.52,
    })
  );

  // Chair backrest cushion rising cleanly behind Ananya's torso/shoulders
  const backCore = new THREE.Mesh(track(new THREE.BoxGeometry(0.54, 0.76, 0.08)), leatherMat);
  backCore.position.set(0, 1.32, 0);
  backCore.castShadow = !isSoftwareGl;
  backCore.receiveShadow = !isSoftwareGl;
  chairGroup.add(backCore);

  // Rounded top bolster
  const topBolster = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.048, 0.048, 0.5, 18)),
    leatherMat
  );
  topBolster.rotation.z = Math.PI / 2;
  topBolster.position.set(0, 1.71, 0.008);
  chairGroup.add(topBolster);

  // Left & right side bolsters
  const sideGeo = track(new THREE.CylinderGeometry(0.046, 0.052, 0.76, 14));
  for (const sx of [-1, 1]) {
    const bolster = new THREE.Mesh(sideGeo, leatherMat);
    bolster.position.set(sx * 0.27, 1.32, 0.012);
    chairGroup.add(bolster);
  }

  // Dark brushed armrests flanking Ananya
  const armGeo = track(new THREE.BoxGeometry(0.065, 0.04, 0.34));
  for (const sx of [-1, 1]) {
    const arm = new THREE.Mesh(armGeo, chairFrameMat);
    arm.position.set(sx * 0.31, 1.06, 0.14);
    chairGroup.add(arm);
  }

  // Seat cushion & central post below desk
  const seat = new THREE.Mesh(track(new THREE.BoxGeometry(0.54, 0.09, 0.48)), leatherMat);
  seat.position.set(0, 0.9, 0.18);
  chairGroup.add(seat);

  const post = new THREE.Mesh(track(new THREE.CylinderGeometry(0.036, 0.04, 0.9, 14)), chairFrameMat);
  post.position.set(0, 0.45, 0.08);
  chairGroup.add(post);

  const setDeskTransform = (deskY: number, deskZ: number) => {
    deskGroup.position.set(0, deskY, deskZ);
  };
  const setChairY = (offsetY: number) => {
    chairGroup.position.y = offsetY;
  };

  setDeskTransform(1.08, 0.44);

  return {
    deskGroup,
    chairGroup,
    setDeskTransform,
    setChairY,
    dispose: () => {
      disposables.forEach((d) => {
        try {
          d.dispose();
        } catch {
          // ignore
        }
      });
    },
  };
}
