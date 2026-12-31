import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { StudyTextureSet } from './studyTextures';

export const STATION_X = [0, 7.6, 15.2, 22.8] as const;

export interface StudyRoomRig {
  scene: THREE.Scene;
  sunLight: THREE.DirectionalLight;
  turningPagePivot: THREE.Group;
  triangleCount: number;
  dispose: () => void;
}

function addShadowDecal(
  parent: THREE.Object3D,
  tex: THREE.CanvasTexture,
  x: number,
  z: number,
  scaleX: number,
  scaleZ: number,
  opacity: number,
  geos: THREE.BufferGeometry[],
  mats: THREE.Material[],
): void {
  const g = new THREE.PlaneGeometry(scaleX, scaleZ);
  const m = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    opacity,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const decal = new THREE.Mesh(g, m);
  decal.rotation.x = -Math.PI / 2;
  decal.position.set(x, 0.004, z);
  decal.receiveShadow = false;
  parent.add(decal);
  geos.push(g);
  mats.push(m);
}

function createChair(
  woodMat: THREE.Material,
  cushionMat: THREE.Material,
  geos: THREE.BufferGeometry[],
  enableShadow: boolean,
): THREE.Group {
  const group = new THREE.Group();

  // Seat base (rounded low-poly cushion)
  const seatGeo = new RoundedBoxGeometry(0.48, 0.045, 0.46, 2, 0.012);
  const seat = new THREE.Mesh(seatGeo, woodMat);
  seat.position.y = 0.44;
  seat.castShadow = enableShadow;
  seat.receiveShadow = enableShadow;
  group.add(seat);
  geos.push(seatGeo);

  // Matte fabric cushion
  const cushGeo = new RoundedBoxGeometry(0.43, 0.036, 0.41, 2, 0.016);
  const cush = new THREE.Mesh(cushGeo, cushionMat);
  cush.position.y = 0.478;
  cush.castShadow = enableShadow;
  cush.receiveShadow = enableShadow;
  group.add(cush);
  geos.push(cushGeo);

  // 4 tapered legs via InstancedMesh
  const legGeo = new THREE.CylinderGeometry(0.018, 0.014, 0.44, 10);
  const legs = new THREE.InstancedMesh(legGeo, woodMat, 4);
  legs.castShadow = enableShadow;
  const dummy = new THREE.Object3D();
  const offsets: Array<[number, number, number, number]> = [
    [-0.19, 0.22, -0.18, 0.03],
    [0.19, 0.22, -0.18, -0.03],
    [-0.19, 0.22, 0.18, 0.02],
    [0.19, 0.22, 0.18, -0.02],
  ];
  offsets.forEach(([ox, oy, oz, tilt], i) => {
    dummy.position.set(ox, oy, oz);
    dummy.rotation.set(ox < 0 ? 0.02 : -0.02, 0, tilt);
    dummy.updateMatrix();
    legs.setMatrixAt(i, dummy.matrix);
  });
  legs.computeBoundingSphere();
  group.add(legs);
  geos.push(legGeo);

  // Backrest uprights
  const postGeo = new THREE.CylinderGeometry(0.016, 0.018, 0.46, 10);
  for (const sx of [-0.19, 0.19]) {
    const post = new THREE.Mesh(postGeo, woodMat);
    post.position.set(sx, 0.67, -0.21);
    post.rotation.x = -0.1;
    post.castShadow = enableShadow;
    group.add(post);
  }
  geos.push(postGeo);

  // Curved horizontal backrest rail
  const railGeo = new RoundedBoxGeometry(0.46, 0.13, 0.028, 2, 0.01);
  const rail = new THREE.Mesh(railGeo, woodMat);
  rail.position.set(0, 0.84, -0.235);
  rail.rotation.x = -0.1;
  rail.castShadow = enableShadow;
  group.add(rail);
  geos.push(railGeo);

  // Lower horizontal support rail
  const lowRailGeo = new RoundedBoxGeometry(0.39, 0.03, 0.022, 1, 0.006);
  const lowRail = new THREE.Mesh(lowRailGeo, woodMat);
  lowRail.position.set(0, 0.63, -0.21);
  lowRail.rotation.x = -0.1;
  group.add(lowRail);
  geos.push(lowRailGeo);

  return group;
}

function createWindowBay(
  centerX: number,
  frameMat: THREE.Material,
  daylightMat: THREE.Material,
  geos: THREE.BufferGeometry[],
): THREE.Group {
  const bay = new THREE.Group();
  bay.position.set(centerX, 2.22, -2.56);

  // Matte evening window light pane (zero bloom / emissive glow)
  const paneGeo = new THREE.PlaneGeometry(1.75, 2.65);
  const pane = new THREE.Mesh(paneGeo, daylightMat);
  pane.position.z = -0.12;
  bay.add(pane);
  geos.push(paneGeo);

  // Outer recessed timber frame (4 sides)
  const vFrameGeo = new THREE.BoxGeometry(0.11, 2.86, 0.28);
  const hFrameGeo = new THREE.BoxGeometry(1.97, 0.11, 0.28);
  for (const sx of [-0.93, 0.93]) {
    const vf = new THREE.Mesh(vFrameGeo, frameMat);
    vf.position.set(sx, 0, 0);
    bay.add(vf);
  }
  const topF = new THREE.Mesh(hFrameGeo, frameMat);
  topF.position.set(0, 1.375, 0);
  const botF = new THREE.Mesh(hFrameGeo, frameMat);
  botF.position.set(0, -1.375, 0);
  bay.add(topF, botF);
  geos.push(vFrameGeo, hFrameGeo);

  // Subtle horizontal mullion & vertical divider
  const mulVGeo = new THREE.BoxGeometry(0.04, 2.65, 0.06);
  const mulHGeo = new THREE.BoxGeometry(1.75, 0.04, 0.06);
  const mv = new THREE.Mesh(mulVGeo, frameMat);
  mv.position.z = -0.04;
  const mh = new THREE.Mesh(mulHGeo, frameMat);
  mh.position.set(0, 0.18, -0.04);
  bay.add(mv, mh);
  geos.push(mulVGeo, mulHGeo);

  // Window sill ledge
  const sillGeo = new RoundedBoxGeometry(2.14, 0.055, 0.36, 1, 0.01);
  const sill = new THREE.Mesh(sillGeo, frameMat);
  sill.position.set(0, -1.43, 0.06);
  bay.add(sill);
  geos.push(sillGeo);

  return bay;
}

function createDeskBase(
  width: number,
  depth: number,
  height: number,
  topMat: THREE.Material,
  metalMat: THREE.Material,
  geos: THREE.BufferGeometry[],
  enableShadow: boolean,
): THREE.Group {
  const desk = new THREE.Group();

  // Rounded tabletop
  const topGeo = new RoundedBoxGeometry(width, 0.055, depth, 2, 0.012);
  const top = new THREE.Mesh(topGeo, topMat);
  top.position.y = height - 0.0275;
  top.castShadow = enableShadow;
  top.receiveShadow = enableShadow;
  desk.add(top);
  geos.push(topGeo);

  // Slim recessed apron drawer
  const apronGeo = new RoundedBoxGeometry(width - 0.18, 0.11, depth - 0.14, 1, 0.008);
  const apron = new THREE.Mesh(apronGeo, topMat);
  apron.position.y = height - 0.105;
  apron.castShadow = enableShadow;
  apron.receiveShadow = enableShadow;
  desk.add(apron);
  geos.push(apronGeo);

  // Subtle brushed-steel drawer pull
  const pullGeo = new RoundedBoxGeometry(0.14, 0.016, 0.025, 1, 0.005);
  const pull = new THREE.Mesh(pullGeo, metalMat);
  pull.position.set(0, height - 0.105, depth / 2 - 0.062);
  desk.add(pull);
  geos.push(pullGeo);

  // 4 tapered desk legs via InstancedMesh
  const legH = height - 0.055;
  const legGeo = new THREE.CylinderGeometry(0.026, 0.019, legH, 12);
  const legs = new THREE.InstancedMesh(legGeo, topMat, 4);
  legs.castShadow = enableShadow;
  const dummy = new THREE.Object3D();
  const lx = width / 2 - 0.11;
  const lz = depth / 2 - 0.1;
  [
    [-lx, -lz],
    [lx, -lz],
    [-lx, lz],
    [lx, lz],
  ].forEach(([px, pz], i) => {
    dummy.position.set(px, legH / 2, pz);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    legs.setMatrixAt(i, dummy.matrix);
  });
  legs.computeBoundingSphere();
  desk.add(legs);
  geos.push(legGeo);

  return desk;
}

export function buildStudyRoom(
  tex: StudyTextureSet,
  enableShadow: boolean,
): StudyRoomRig {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#f4eee4');
  scene.fog = new THREE.Fog('#f4eee4', 18, 42);
  scene.environment = tex.envEquirect;
  scene.environmentIntensity = 0.52;

  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];

  // Shared muted PBR materials (MeshStandardMaterial only — no clearcoat/transmission overhead)
  const floorMat = new THREE.MeshStandardMaterial({
    map: tex.woodFloor,
    roughness: 0.62,
    metalness: 0.04,
  });
  const plasterMat = new THREE.MeshStandardMaterial({
    map: tex.plaster,
    roughness: 0.94,
    metalness: 0.0,
  });
  const walnutMat = new THREE.MeshStandardMaterial({
    map: tex.walnut,
    roughness: 0.52,
    metalness: 0.04,
  });
  const oakMat = new THREE.MeshStandardMaterial({
    map: tex.oak,
    roughness: 0.58,
    metalness: 0.02,
  });
  const navyClothMat = new THREE.MeshStandardMaterial({
    color: '#1b3252',
    roughness: 0.88,
    metalness: 0.0,
  });
  const slateCushionMat = new THREE.MeshStandardMaterial({
    color: '#2c3d52',
    roughness: 0.92,
    metalness: 0.0,
  });
  const paperMat = new THREE.MeshStandardMaterial({
    color: '#f5efe3',
    roughness: 0.9,
    metalness: 0.0,
  });
  const brushedMetalMat = new THREE.MeshStandardMaterial({
    map: tex.brushedMetal,
    roughness: 0.34,
    metalness: 0.86,
  });
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: '#2a3038',
    roughness: 0.44,
    metalness: 0.72,
  });
  const micGrilleMat = new THREE.MeshStandardMaterial({
    map: tex.micGrille,
    roughness: 0.52,
    metalness: 0.65,
  });
  const ceramicMat = new THREE.MeshStandardMaterial({
    color: '#ebe4d8',
    roughness: 0.38,
    metalness: 0.05,
  });
  const daylightMat = new THREE.MeshBasicMaterial({
    map: tex.windowDaylight,
  });
  const bookSpreadMat = new THREE.MeshStandardMaterial({
    map: tex.openBookSpread,
    roughness: 0.88,
    metalness: 0.0,
  });
  const bookBackMat = new THREE.MeshStandardMaterial({
    map: tex.openBookBack,
    roughness: 0.9,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });
  const notebookMat = new THREE.MeshStandardMaterial({
    map: tex.notebookPage,
    roughness: 0.88,
    metalness: 0.0,
  });

  mats.push(
    floorMat,
    plasterMat,
    walnutMat,
    oakMat,
    navyClothMat,
    slateCushionMat,
    paperMat,
    brushedMetalMat,
    darkMetalMat,
    micGrilleMat,
    ceramicMat,
    daylightMat,
    bookSpreadMat,
    bookBackMat,
    notebookMat,
  );

  // Lighting: 1 calm hemisphere fill + at most 1 warm evening directional key light
  const hemiLight = new THREE.HemisphereLight('#f5efe5', '#a98968', 1.15);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight('#ffdca8', 2.0);
  sunLight.position.set(14, 9.5, 6);
  sunLight.castShadow = enableShadow;
  if (enableShadow) {
    sunLight.shadow.mapSize.set(1024, 1024);
    sunLight.shadow.camera.near = 1;
    sunLight.shadow.camera.far = 36;
    sunLight.shadow.camera.left = -16;
    sunLight.shadow.camera.right = 16;
    sunLight.shadow.camera.top = 8;
    sunLight.shadow.camera.bottom = -8;
    sunLight.shadow.bias = -0.0006;
    sunLight.shadow.normalBias = 0.025;
  }
  scene.add(sunLight);
  scene.add(sunLight.target);
  sunLight.target.position.set(11, 0, 0);

  // Continuous room shell (oak floor + matte warm plaster back wall + baseboard)
  const floorGeo = new THREE.PlaneGeometry(46, 14);
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(11.4, 0, 2.2);
  floor.receiveShadow = enableShadow;
  scene.add(floor);
  geos.push(floorGeo);

  const wallGeo = new THREE.PlaneGeometry(46, 6.2);
  const backWall = new THREE.Mesh(wallGeo, plasterMat);
  backWall.position.set(11.4, 3.1, -2.6);
  backWall.receiveShadow = enableShadow;
  scene.add(backWall);
  geos.push(wallGeo);

  const baseGeo = new THREE.BoxGeometry(46, 0.14, 0.045);
  const baseboard = new THREE.Mesh(baseGeo, oakMat);
  baseboard.position.set(11.4, 0.07, -2.575);
  scene.add(baseboard);
  geos.push(baseGeo);

  // Subtle recessed architectural windows behind each station
  for (const sx of STATION_X) {
    scene.add(createWindowBay(sx + 0.9, walnutMat, daylightMat, geos));
  }

  // ---------------------------------------------------------------------------
  // STATION 1: Introduction (x = 0) — Wooden desk, hardcover book, notebook, pen
  // ---------------------------------------------------------------------------
  const s1 = new THREE.Group();
  s1.position.set(STATION_X[0], 0, 0);
  scene.add(s1);

  const d1 = createDeskBase(1.92, 0.88, 0.76, walnutMat, brushedMetalMat, geos, enableShadow);
  d1.position.set(0.0, 0, 0.0);
  s1.add(d1);
  addShadowDecal(s1, tex.contactShadow, 0.0, 0.0, 2.45, 1.35, 0.9, geos, mats);

  // Closed navy hardcover book + cream page block
  const bookCoverGeo = new RoundedBoxGeometry(0.28, 0.046, 0.36, 2, 0.008);
  const bookCover = new THREE.Mesh(bookCoverGeo, navyClothMat);
  bookCover.position.set(-0.46, 0.783, -0.05);
  bookCover.rotation.y = 0.16;
  bookCover.castShadow = enableShadow;
  s1.add(bookCover);
  const bookEdgeGeo = new THREE.BoxGeometry(0.255, 0.036, 0.335);
  const bookEdge = new THREE.Mesh(bookEdgeGeo, paperMat);
  bookEdge.position.set(-0.453, 0.783, -0.05);
  bookEdge.rotation.y = 0.16;
  s1.add(bookEdge);
  geos.push(bookCoverGeo, bookEdgeGeo);

  // Open cream ruled notebook
  const nbBaseGeo = new RoundedBoxGeometry(0.46, 0.016, 0.31, 1, 0.004);
  const nbBase = new THREE.Mesh(nbBaseGeo, paperMat);
  nbBase.position.set(0.24, 0.768, 0.07);
  nbBase.rotation.y = -0.09;
  nbBase.castShadow = enableShadow;
  s1.add(nbBase);
  const nbPageGeo = new THREE.PlaneGeometry(0.445, 0.295);
  const nbPage = new THREE.Mesh(nbPageGeo, notebookMat);
  nbPage.rotation.x = -Math.PI / 2;
  nbPage.rotation.z = 0.09;
  nbPage.position.set(0.24, 0.777, 0.07);
  s1.add(nbPage);
  geos.push(nbBaseGeo, nbPageGeo);

  // Sleek brushed-steel fountain pen (barrel + tapered nib cone + clip)
  const penGroup = new THREE.Group();
  penGroup.position.set(0.32, 0.784, 0.11);
  penGroup.rotation.set(0, -0.52, Math.PI / 2);
  const barrelGeo = new THREE.CylinderGeometry(0.007, 0.006, 0.15, 10);
  const barrel = new THREE.Mesh(barrelGeo, brushedMetalMat);
  const nibGeo = new THREE.ConeGeometry(0.006, 0.025, 10);
  const nib = new THREE.Mesh(nibGeo, darkMetalMat);
  nib.position.y = -0.087;
  nib.rotation.z = Math.PI;
  const penClipGeo = new THREE.BoxGeometry(0.004, 0.048, 0.003);
  const penClip = new THREE.Mesh(penClipGeo, darkMetalMat);
  penClip.position.set(0.008, 0.042, 0);
  penGroup.add(barrel, nib, penClip);
  s1.add(penGroup);
  geos.push(barrelGeo, nibGeo, penClipGeo);

  // Chair tucked behind desk 1
  const c1 = createChair(walnutMat, slateCushionMat, geos, enableShadow);
  c1.position.set(-0.08, 0, -0.62);
  c1.rotation.y = 0.14;
  s1.add(c1);
  addShadowDecal(s1, tex.contactShadow, -0.08, -0.62, 0.76, 0.76, 0.65, geos, mats);

  // ---------------------------------------------------------------------------
  // STATION 2: Real-Life Talk (x = 7.6) — Two facing chairs across a small table
  // ---------------------------------------------------------------------------
  const s2 = new THREE.Group();
  s2.position.set(STATION_X[1], 0, 0);
  scene.add(s2);

  // Round oak conversation table (Lathe column + bevel top + cross foot)
  const tblTopGeo = new THREE.CylinderGeometry(0.56, 0.54, 0.048, 28);
  const tblTop = new THREE.Mesh(tblTopGeo, oakMat);
  tblTop.position.y = 0.72;
  tblTop.castShadow = enableShadow;
  tblTop.receiveShadow = enableShadow;
  s2.add(tblTop);
  const tblStemGeo = new THREE.CylinderGeometry(0.045, 0.058, 0.68, 16);
  const tblStem = new THREE.Mesh(tblStemGeo, walnutMat);
  tblStem.position.y = 0.36;
  tblStem.castShadow = enableShadow;
  s2.add(tblStem);
  const tblBaseGeo = new THREE.CylinderGeometry(0.32, 0.34, 0.036, 24);
  const tblBase = new THREE.Mesh(tblBaseGeo, walnutMat);
  tblBase.position.y = 0.018;
  tblBase.castShadow = enableShadow;
  tblBase.receiveShadow = enableShadow;
  s2.add(tblBase);
  geos.push(tblTopGeo, tblStemGeo, tblBaseGeo);
  addShadowDecal(s2, tex.contactShadow, 0, 0, 1.15, 1.15, 0.8, geos, mats);

  // Subtle matte ceramic tea cup & saucer on table
  const saucerGeo = new THREE.CylinderGeometry(0.072, 0.054, 0.012, 18);
  const saucer = new THREE.Mesh(saucerGeo, ceramicMat);
  saucer.position.set(-0.14, 0.75, 0.06);
  const cupGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.028, 0),
      new THREE.Vector2(0.039, 0.058),
      new THREE.Vector2(0.036, 0.062),
      new THREE.Vector2(0.033, 0.058),
      new THREE.Vector2(0.025, 0.008),
      new THREE.Vector2(0, 0.008),
    ],
    18,
  );
  const cup = new THREE.Mesh(cupGeo, ceramicMat);
  cup.position.set(-0.14, 0.756, 0.06);
  s2.add(saucer, cup);
  geos.push(saucerGeo, cupGeo);

  // Two facing chairs
  const c2Left = createChair(walnutMat, slateCushionMat, geos, enableShadow);
  c2Left.position.set(-0.88, 0, 0.14);
  c2Left.rotation.y = Math.PI * 0.44;
  s2.add(c2Left);
  addShadowDecal(s2, tex.contactShadow, -0.88, 0.14, 0.78, 0.78, 0.7, geos, mats);

  const c2Right = createChair(walnutMat, slateCushionMat, geos, enableShadow);
  c2Right.position.set(0.88, 0, -0.06);
  c2Right.rotation.y = -Math.PI * 0.56;
  s2.add(c2Right);
  addShadowDecal(s2, tex.contactShadow, 0.88, -0.06, 0.78, 0.78, 0.7, geos, mats);

  // ---------------------------------------------------------------------------
  // STATION 3: Interview practice (x = 15.2) — Formal desk, microphone, chair
  // ---------------------------------------------------------------------------
  const s3 = new THREE.Group();
  s3.position.set(STATION_X[2], 0, 0);
  scene.add(s3);

  const d3 = createDeskBase(1.96, 0.9, 0.76, walnutMat, brushedMetalMat, geos, enableShadow);
  s3.add(d3);
  addShadowDecal(s3, tex.contactShadow, 0, 0, 2.45, 1.38, 0.9, geos, mats);

  // Composite brushed-metal condenser microphone (weighted base, stem, U-yoke, body, mesh grille)
  const mic = new THREE.Group();
  mic.position.set(0.08, 0.76, 0.06);
  const micBaseGeo = new THREE.CylinderGeometry(0.082, 0.095, 0.026, 22);
  const micBase = new THREE.Mesh(micBaseGeo, darkMetalMat);
  micBase.position.y = 0.013;
  micBase.castShadow = enableShadow;
  const micStemGeo = new THREE.CylinderGeometry(0.012, 0.014, 0.24, 14);
  const micStem = new THREE.Mesh(micStemGeo, brushedMetalMat);
  micStem.position.y = 0.14;
  micStem.castShadow = enableShadow;
  const yokeBaseGeo = new THREE.BoxGeometry(0.115, 0.014, 0.022);
  const yokeBase = new THREE.Mesh(yokeBaseGeo, darkMetalMat);
  yokeBase.position.y = 0.26;
  const yokeArmGeo = new THREE.BoxGeometry(0.014, 0.085, 0.022);
  const yokeL = new THREE.Mesh(yokeArmGeo, darkMetalMat);
  yokeL.position.set(-0.05, 0.305, 0);
  const yokeR = new THREE.Mesh(yokeArmGeo, darkMetalMat);
  yokeR.position.set(0.05, 0.305, 0);
  const micBodyGeo = new THREE.CylinderGeometry(0.036, 0.034, 0.105, 20);
  const micBody = new THREE.Mesh(micBodyGeo, brushedMetalMat);
  micBody.position.y = 0.315;
  micBody.rotation.x = 0.16;
  micBody.castShadow = enableShadow;
  const micHeadGeo = new THREE.CylinderGeometry(0.037, 0.037, 0.092, 20);
  const micHead = new THREE.Mesh(micHeadGeo, micGrilleMat);
  micHead.position.set(0, 0.408, 0.015);
  micHead.rotation.x = 0.16;
  const micCapGeo = new THREE.SphereGeometry(0.037, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5);
  const micCap = new THREE.Mesh(micCapGeo, micGrilleMat);
  micCap.position.set(0, 0.453, 0.022);
  micCap.rotation.x = 0.16;
  mic.add(micBase, micStem, yokeBase, yokeL, yokeR, micBody, micHead, micCap);
  s3.add(mic);
  geos.push(micBaseGeo, micStemGeo, yokeBaseGeo, yokeArmGeo, micBodyGeo, micHeadGeo, micCapGeo);

  // Formal folio folder & cream briefing sheet
  const folioGeo = new RoundedBoxGeometry(0.32, 0.012, 0.42, 1, 0.004);
  const folio = new THREE.Mesh(folioGeo, navyClothMat);
  folio.position.set(-0.46, 0.766, 0.06);
  folio.rotation.y = 0.12;
  const sheetGeo = new THREE.PlaneGeometry(0.27, 0.36);
  const sheet = new THREE.Mesh(sheetGeo, notebookMat);
  sheet.rotation.x = -Math.PI / 2;
  sheet.rotation.z = -0.12;
  sheet.position.set(-0.46, 0.774, 0.06);
  s3.add(folio, sheet);
  geos.push(folioGeo, sheetGeo);

  const c3 = createChair(walnutMat, slateCushionMat, geos, enableShadow);
  c3.position.set(0, 0, -0.66);
  c3.rotation.y = -0.06;
  s3.add(c3);
  addShadowDecal(s3, tex.contactShadow, 0, -0.66, 0.78, 0.78, 0.65, geos, mats);

  // ---------------------------------------------------------------------------
  // STATION 4: Learn English through Tamil (x = 22.8) — Open Tamil/English book
  // ---------------------------------------------------------------------------
  const s4 = new THREE.Group();
  s4.position.set(STATION_X[3], 0, 0);
  scene.add(s4);

  const d4 = createDeskBase(1.86, 0.92, 0.72, oakMat, brushedMetalMat, geos, enableShadow);
  s4.add(d4);
  addShadowDecal(s4, tex.contactShadow, 0, 0, 2.38, 1.38, 0.88, geos, mats);

  // Gently tilted large open hardcover book displaying Tamil + English text
  const openBook = new THREE.Group();
  openBook.position.set(0, 0.835, 0.04);
  openBook.rotation.x = -0.44;
  s4.add(openBook);

  const coverW = 0.98;
  const coverH = 0.62;
  const coverGeo = new RoundedBoxGeometry(coverW, 0.022, coverH, 2, 0.008);
  const cover = new THREE.Mesh(coverGeo, navyClothMat);
  cover.castShadow = enableShadow;
  openBook.add(cover);

  const pageBlockGeo = new THREE.BoxGeometry(coverW - 0.05, 0.032, coverH - 0.04);
  const pageBlock = new THREE.Mesh(pageBlockGeo, paperMat);
  pageBlock.position.y = 0.022;
  pageBlock.castShadow = enableShadow;
  openBook.add(pageBlock);

  const spreadGeo = new THREE.PlaneGeometry(coverW - 0.06, coverH - 0.05);
  const spreadMesh = new THREE.Mesh(spreadGeo, bookSpreadMat);
  spreadMesh.rotation.x = -Math.PI / 2;
  spreadMesh.position.y = 0.041;
  openBook.add(spreadMesh);
  geos.push(coverGeo, pageBlockGeo, spreadGeo);

  // Single gently hinged turning page (curved low-segment strip pivoted at the spine)
  // Rests tucked/hidden when flat so both Tamil and English pages remain unobstructed and crisp.
  const turningPagePivot = new THREE.Group();
  turningPagePivot.position.set(0, 0.046, 0);
  turningPagePivot.visible = false;
  openBook.add(turningPagePivot);

  const pageW = (coverW - 0.07) * 0.5;
  const turnGeo = new THREE.PlaneGeometry(pageW, coverH - 0.055, 8, 1);
  // Subtle natural arch across the turning leaf
  const posAttr = turnGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < posAttr.count; i++) {
    const px = posAttr.getX(i);
    const t = (px + pageW * 0.5) / pageW;
    posAttr.setZ(i, Math.sin(t * Math.PI) * 0.022);
  }
  turnGeo.computeVertexNormals();
  const turningPage = new THREE.Mesh(turnGeo, bookBackMat);
  turningPage.rotation.x = -Math.PI / 2;
  turningPage.position.x = pageW * 0.5;
  turningPagePivot.add(turningPage);
  geos.push(turnGeo);

  // Subtle walnut lectern wedge supporting tilted book
  const standGeo = new THREE.BoxGeometry(0.68, 0.08, 0.34);
  const stand = new THREE.Mesh(standGeo, walnutMat);
  stand.position.set(0, 0.76, -0.14);
  stand.castShadow = enableShadow;
  s4.add(stand);
  geos.push(standGeo);

  // Quiet wall bookshelf beside window with instanced muted hardcover books
  const shelfGeo = new RoundedBoxGeometry(1.18, 0.036, 0.24, 1, 0.008);
  const shelf = new THREE.Mesh(shelfGeo, walnutMat);
  shelf.position.set(-1.35, 1.56, -2.44);
  s4.add(shelf);
  geos.push(shelfGeo);

  const instBookGeo = new RoundedBoxGeometry(0.055, 0.28, 0.19, 1, 0.006);
  const instBooks = new THREE.InstancedMesh(instBookGeo, paperMat, 14);
  // Use matte neutral vertex/instance tints via white material so colors stay calm & cohesive
  const bookColors = [
    '#1b3252',
    '#2f4259',
    '#524a42',
    '#3e4f47',
    '#6a5d4f',
    '#233a5c',
    '#7b6e60',
  ];
  const dummy = new THREE.Object3D();
  const tmpColor = new THREE.Color();
  for (let i = 0; i < 14; i++) {
    const hScale = 0.82 + ((i * 37) % 10) * 0.032;
    const xPos = -1.8 + i * 0.068;
    const lean = i === 13 ? -0.18 : 0;
    dummy.position.set(xPos + (i === 13 ? 0.04 : 0), 1.578 + 0.14 * hScale, -2.44);
    dummy.rotation.set(0, 0, lean);
    dummy.scale.set(0.88 + (i % 3) * 0.1, hScale, 1);
    dummy.updateMatrix();
    instBooks.setMatrixAt(i, dummy.matrix);
    tmpColor.set(bookColors[i % bookColors.length]);
    instBooks.setColorAt(i, tmpColor);
  }
  instBooks.computeBoundingSphere();
  if (instBooks.instanceColor) instBooks.instanceColor.needsUpdate = true;
  s4.add(instBooks);
  geos.push(instBookGeo);

  // Measure real triangle count for verification/budget reporting
  let triangleCount = 0;
  scene.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      const g = obj.geometry;
      const tris = g.index ? g.index.count / 3 : (g.attributes.position?.count ?? 0) / 3;
      const mult = obj instanceof THREE.InstancedMesh ? obj.count : 1;
      triangleCount += tris * mult;
    }
  });

  const dispose = () => {
    for (const g of geos) g.dispose();
    for (const m of mats) m.dispose();
    scene.environment = null;
  };

  return { scene, sunLight, turningPagePivot, triangleCount: Math.round(triangleCount), dispose };
}
