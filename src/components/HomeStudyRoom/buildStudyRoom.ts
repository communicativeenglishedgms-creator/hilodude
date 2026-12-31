import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { StudyTextureSet } from './studyTextures';

export type StudyHotspotId = 'interview' | 'learn' | 'talk' | 'cinema' | 'word';

export interface StudyRoomRig {
  scene: THREE.Scene;
  sunLight: THREE.DirectionalLight;
  hemiLight: THREE.HemisphereLight;
  wallMat: THREE.MeshStandardMaterial;
  skyMat: THREE.MeshBasicMaterial;
  interactiveMeshes: THREE.Object3D[];
  hotspotGroups: Record<StudyHotspotId, THREE.Group>;
  triangleCount: number;
  applyTheme: (dark: boolean) => void;
  dispose: () => void;
}

const DESK_W = 2.15;
const DESK_D = 0.92;
const DESK_H = 0.76; // Exact tabletop surface Y
const TOP_THICKNESS = 0.055;
const LEG_H = DESK_H - TOP_THICKNESS;

function tagTarget(obj: THREE.Object3D, target: StudyHotspotId, bucket: THREE.Object3D[]) {
  obj.traverse((child) => {
    child.userData.studyTarget = target;
    if (child instanceof THREE.Mesh) {
      bucket.push(child);
    }
  });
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
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const decal = new THREE.Mesh(g, m);
  decal.rotation.x = -Math.PI / 2;
  decal.position.set(x, 0.002, z);
  decal.receiveShadow = false;
  parent.add(decal);
  geos.push(g);
  mats.push(m);
}

/**
 * Builds a dining/study chair whose 4 straight vertical tapered legs rest
 * strictly flush on y = 0.000, with individual contact shadows directly underneath.
 */
function createGroundedChair(
  woodMat: THREE.Material,
  cushionMat: THREE.Material,
  footShadowTex: THREE.CanvasTexture,
  geos: THREE.BufferGeometry[],
  mats: THREE.Material[],
  enableShadow: boolean,
): THREE.Group {
  const group = new THREE.Group();
  const seatTopY = 0.44;
  const seatThick = 0.044;
  const legHeight = seatTopY - seatThick; // 0.396 — bottom sits at EXACTLY y = 0

  // Seat base
  const seatGeo = new RoundedBoxGeometry(0.46, seatThick, 0.44, 2, 0.011);
  const seat = new THREE.Mesh(seatGeo, woodMat);
  seat.position.y = seatTopY - seatThick / 2;
  seat.castShadow = enableShadow;
  seat.receiveShadow = enableShadow;
  group.add(seat);
  geos.push(seatGeo);

  // Matte fabric cushion resting flush on seatTopY
  const cushH = 0.036;
  const cushGeo = new RoundedBoxGeometry(0.41, cushH, 0.39, 2, 0.014);
  const cush = new THREE.Mesh(cushGeo, cushionMat);
  cush.position.y = seatTopY + cushH / 2 - 0.002;
  cush.castShadow = enableShadow;
  cush.receiveShadow = enableShadow;
  group.add(cush);
  geos.push(cushGeo);

  // 4 strictly vertical legs touching y = 0.000 with exact foot contact shadows
  const legGeo = new THREE.CylinderGeometry(0.018, 0.014, legHeight, 14);
  const footCoords: Array<[number, number]> = [
    [-0.185, -0.175],
    [0.185, -0.175],
    [-0.185, 0.175],
    [0.185, 0.175],
  ];
  footCoords.forEach(([fx, fz]) => {
    const leg = new THREE.Mesh(legGeo, woodMat);
    leg.position.set(fx, legHeight / 2, fz); // exact bottom = 0.000
    leg.castShadow = enableShadow;
    leg.receiveShadow = enableShadow;
    group.add(leg);
    addShadowDecal(group, footShadowTex, fx, fz, 0.13, 0.13, 0.85, geos, mats);
  });
  geos.push(legGeo);

  // Vertical backrest uprights rising cleanly from seat frame
  const postH = 0.44;
  const postGeo = new THREE.CylinderGeometry(0.015, 0.017, postH, 12);
  for (const sx of [-0.185, 0.185]) {
    const post = new THREE.Mesh(postGeo, woodMat);
    post.position.set(sx, seatTopY - 0.01 + postH / 2, -0.19);
    post.castShadow = enableShadow;
    group.add(post);
  }
  geos.push(postGeo);

  // Horizontal backrest rail
  const railGeo = new RoundedBoxGeometry(0.45, 0.12, 0.028, 2, 0.009);
  const rail = new THREE.Mesh(railGeo, woodMat);
  rail.position.set(0, seatTopY + 0.38, -0.19);
  rail.castShadow = enableShadow;
  group.add(rail);
  geos.push(railGeo);

  // Lower stretcher rail
  const stretchGeo = new RoundedBoxGeometry(0.37, 0.028, 0.024, 1, 0.006);
  const stretch = new THREE.Mesh(stretchGeo, woodMat);
  stretch.position.set(0, seatTopY + 0.18, -0.19);
  group.add(stretch);
  geos.push(stretchGeo);

  return group;
}

/**
 * Constructs a true recessed wall opening (4 separate wall slabs around the hole)
 * so the window genuinely sits inside thick masonry depth instead of floating on a plane.
 */
function buildRecessedWindowWall(
  wallZ: number,
  wallMat: THREE.Material,
  frameMat: THREE.Material,
  skyMat: THREE.Material,
  geos: THREE.BufferGeometry[],
  enableShadow: boolean,
): THREE.Group {
  const wallGroup = new THREE.Group();
  const wallThick = 0.28;
  const totalW = 24;
  const totalH = 5.4;

  // Window opening bounds
  const winCenterX = 0.25;
  const winW = 2.6;
  const winBottom = 1.05;
  const winTop = 3.55;
  const winH = winTop - winBottom;
  const winLeft = winCenterX - winW / 2;
  const winRight = winCenterX + winW / 2;
  const leftBound = -totalW / 2;
  const rightBound = totalW / 2;

  const makeSlab = (w: number, h: number, cx: number, cy: number) => {
    const g = new THREE.BoxGeometry(w, h, wallThick);
    const m = new THREE.Mesh(g, wallMat);
    m.position.set(cx, cy, wallZ - wallThick / 2);
    m.receiveShadow = enableShadow;
    wallGroup.add(m);
    geos.push(g);
  };

  // Left slab
  makeSlab(winLeft - leftBound, totalH, (leftBound + winLeft) / 2, totalH / 2);
  // Right slab
  makeSlab(rightBound - winRight, totalH, (winRight + rightBound) / 2, totalH / 2);
  // Bottom sill wall
  makeSlab(winW, winBottom, winCenterX, winBottom / 2);
  // Top header wall
  makeSlab(winW, totalH - winTop, winCenterX, (winTop + totalH) / 2);

  // Exterior daylight sky backdrop safely behind the wall opening
  const skyGeo = new THREE.PlaneGeometry(winW + 1.4, winH + 1.4);
  const sky = new THREE.Mesh(skyGeo, skyMat);
  sky.position.set(winCenterX, (winBottom + winTop) / 2, wallZ - wallThick - 0.12);
  wallGroup.add(sky);
  geos.push(skyGeo);

  // Inner timber casing lining the actual recessed thickness
  const casingZ = wallZ - wallThick / 2;
  const sideFrameGeo = new THREE.BoxGeometry(0.06, winH, wallThick + 0.02);
  for (const sx of [winLeft + 0.03, winRight - 0.03]) {
    const sf = new THREE.Mesh(sideFrameGeo, frameMat);
    sf.position.set(sx, (winBottom + winTop) / 2, casingZ);
    sf.castShadow = enableShadow;
    wallGroup.add(sf);
  }
  const topFrameGeo = new THREE.BoxGeometry(winW, 0.06, wallThick + 0.02);
  const tf = new THREE.Mesh(topFrameGeo, frameMat);
  tf.position.set(winCenterX, winTop - 0.03, casingZ);
  wallGroup.add(tf);

  // Deep timber sill ledge resting cleanly along bottom reveal
  const sillGeo = new RoundedBoxGeometry(winW + 0.18, 0.05, wallThick + 0.12, 2, 0.008);
  const sill = new THREE.Mesh(sillGeo, frameMat);
  sill.position.set(winCenterX, winBottom + 0.025, wallZ - wallThick / 2 + 0.04);
  sill.receiveShadow = enableShadow;
  wallGroup.add(sill);
  geos.push(sideFrameGeo, topFrameGeo, sillGeo);

  // Crisp window mullions recessed near outer glass plane
  const mullionZ = wallZ - wallThick + 0.045;
  const mulVGeo = new THREE.BoxGeometry(0.04, winH - 0.06, 0.05);
  const mulHGeo = new THREE.BoxGeometry(winW - 0.06, 0.04, 0.05);
  const mv = new THREE.Mesh(mulVGeo, frameMat);
  mv.position.set(winCenterX, (winBottom + winTop) / 2, mullionZ);
  const mh = new THREE.Mesh(mulHGeo, frameMat);
  mh.position.set(winCenterX, winBottom + winH * 0.56, mullionZ);
  wallGroup.add(mv, mh);
  geos.push(mulVGeo, mulHGeo);

  // Baseboard along floor joint
  const baseGeo = new THREE.BoxGeometry(totalW, 0.14, 0.04);
  const base = new THREE.Mesh(baseGeo, frameMat);
  base.position.set(0, 0.07, wallZ + 0.02);
  base.receiveShadow = enableShadow;
  wallGroup.add(base);
  geos.push(baseGeo);

  return wallGroup;
}

export function buildStudyRoom(
  tex: StudyTextureSet,
  enableShadow: boolean,
  isDark = false,
): StudyRoomRig {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(isDark ? '#1e1c18' : '#ede4d5');
  scene.fog = new THREE.Fog(isDark ? '#1e1c18' : '#ede4d5', 14, 30);
  scene.environment = tex.envEquirect;
  scene.environmentIntensity = isDark ? 0.3 : 0.48;

  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const interactiveMeshes: THREE.Object3D[] = [];

  const floorMat = new THREE.MeshStandardMaterial({
    map: tex.woodFloor,
    roughness: 0.68,
    metalness: 0.02,
  });
  const wallMat = new THREE.MeshStandardMaterial({
    map: isDark ? tex.plasterDark : tex.plaster,
    roughness: 0.94,
    metalness: 0.0,
  });
  const walnutMat = new THREE.MeshStandardMaterial({
    map: tex.walnut,
    roughness: 0.54,
    metalness: 0.04,
  });
  const oakMat = new THREE.MeshStandardMaterial({
    map: tex.oak,
    roughness: 0.6,
    metalness: 0.02,
  });
  const redAccentMat = new THREE.MeshStandardMaterial({
    color: '#d9432f',
    roughness: 0.72,
    metalness: 0.0,
  });
  const blueClothMat = new THREE.MeshStandardMaterial({
    color: '#2f6485',
    roughness: 0.85,
    metalness: 0.0,
  });
  const cushionMat = new THREE.MeshStandardMaterial({
    color: '#32485a',
    roughness: 0.92,
    metalness: 0.0,
  });
  const paperMat = new THREE.MeshStandardMaterial({
    color: '#fffaf0',
    roughness: 0.9,
    metalness: 0.0,
  });
  const brushedMetalMat = new THREE.MeshStandardMaterial({
    map: tex.brushedMetal,
    roughness: 0.36,
    metalness: 0.82,
  });
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: '#26292e',
    roughness: 0.46,
    metalness: 0.66,
  });
  const micGrilleMat = new THREE.MeshStandardMaterial({
    map: tex.micGrille,
    roughness: 0.5,
    metalness: 0.62,
  });
  const skyMat = new THREE.MeshBasicMaterial({
    map: isDark ? tex.windowDusk : tex.windowDaylight,
  });
  const bookSpreadMat = new THREE.MeshStandardMaterial({
    map: tex.openBookSpread,
    roughness: 0.88,
    metalness: 0.0,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const notebookMat = new THREE.MeshStandardMaterial({
    map: tex.notebookPage,
    roughness: 0.88,
    metalness: 0.0,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const screenMat = new THREE.MeshBasicMaterial({
    map: tex.screenUi,
  });
  const calendarMat = new THREE.MeshBasicMaterial({
    map: tex.calendarPage,
  });

  mats.push(
    floorMat,
    wallMat,
    walnutMat,
    oakMat,
    redAccentMat,
    blueClothMat,
    cushionMat,
    paperMat,
    brushedMetalMat,
    darkMetalMat,
    micGrilleMat,
    skyMat,
    bookSpreadMat,
    notebookMat,
    screenMat,
    calendarMat,
  );

  // Calm lighting: hemisphere fill + one directional warm window/room light
  const hemiLight = new THREE.HemisphereLight(
    isDark ? '#b8c4d0' : '#f7f1e6',
    isDark ? '#4a3d31' : '#a98968',
    isDark ? 0.85 : 1.18,
  );
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(isDark ? '#ffd5a3' : '#ffdfb2', isDark ? 1.4 : 1.9);
  sunLight.position.set(3.2, 6.2, 4.4);
  sunLight.castShadow = enableShadow;
  if (enableShadow) {
    sunLight.shadow.mapSize.set(1024, 1024);
    sunLight.shadow.camera.near = 1;
    sunLight.shadow.camera.far = 16;
    sunLight.shadow.camera.left = -4.2;
    sunLight.shadow.camera.right = 4.2;
    sunLight.shadow.camera.top = 4.2;
    sunLight.shadow.camera.bottom = -4.2;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.02;
  }
  scene.add(sunLight);

  // Floor at EXACTLY y = 0.000
  const floorGeo = new THREE.PlaneGeometry(24, 12);
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, 1.5);
  floor.receiveShadow = enableShadow;
  scene.add(floor);
  geos.push(floorGeo);

  // Back wall with true recessed window opening
  scene.add(buildRecessedWindowWall(-2.05, wallMat, walnutMat, skyMat, geos, enableShadow));

  // ---------------------------------------------------------------------------
  // 1. DESK (Interview) — All 4 vertical legs grounded strictly at y = 0.000
  // ---------------------------------------------------------------------------
  const deskGroup = new THREE.Group();
  const topGeo = new RoundedBoxGeometry(DESK_W, TOP_THICKNESS, DESK_D, 2, 0.012);
  const topMesh = new THREE.Mesh(topGeo, walnutMat);
  topMesh.position.y = DESK_H - TOP_THICKNESS / 2;
  topMesh.castShadow = enableShadow;
  topMesh.receiveShadow = enableShadow;
  deskGroup.add(topMesh);
  geos.push(topGeo);

  const apronGeo = new RoundedBoxGeometry(DESK_W - 0.18, 0.105, DESK_D - 0.16, 2, 0.008);
  const apron = new THREE.Mesh(apronGeo, walnutMat);
  apron.position.y = DESK_H - TOP_THICKNESS - 0.052;
  apron.castShadow = enableShadow;
  apron.receiveShadow = enableShadow;
  deskGroup.add(apron);
  geos.push(apronGeo);

  const pullGeo = new RoundedBoxGeometry(0.16, 0.016, 0.026, 2, 0.005);
  const pull = new THREE.Mesh(pullGeo, brushedMetalMat);
  pull.position.set(0, DESK_H - TOP_THICKNESS - 0.052, DESK_D / 2 - 0.068);
  deskGroup.add(pull);
  geos.push(pullGeo);

  // 4 grounded desk legs
  const legGeo = new THREE.CylinderGeometry(0.028, 0.021, LEG_H, 16);
  const lx = DESK_W / 2 - 0.12;
  const lz = DESK_D / 2 - 0.11;
  [
    [-lx, -lz],
    [lx, -lz],
    [-lx, lz],
    [lx, lz],
  ].forEach(([px, pz]) => {
    const leg = new THREE.Mesh(legGeo, walnutMat);
    leg.position.set(px, LEG_H / 2, pz); // bottom === 0.000
    leg.castShadow = enableShadow;
    leg.receiveShadow = enableShadow;
    deskGroup.add(leg);
    addShadowDecal(deskGroup, tex.footShadow, px, pz, 0.19, 0.19, 0.9, geos, mats);
  });
  geos.push(legGeo);

  // Soft wide ambient shadow directly beneath the desk
  addShadowDecal(scene, tex.contactShadow, 0, 0, DESK_W + 0.35, DESK_D + 0.35, 0.65, geos, mats);

  // Interview notes pad & fountain pen resting flush on DESK_H
  const notePadThick = 0.014;
  const noteBaseGeo = new RoundedBoxGeometry(0.29, notePadThick, 0.36, 1, 0.003);
  const noteBase = new THREE.Mesh(noteBaseGeo, paperMat);
  noteBase.position.set(-0.02, DESK_H + notePadThick / 2, 0.22);
  noteBase.rotation.y = 0.06;
  noteBase.castShadow = enableShadow;
  noteBase.receiveShadow = enableShadow;
  deskGroup.add(noteBase);

  const noteFaceGeo = new THREE.PlaneGeometry(0.27, 0.34);
  const noteFace = new THREE.Mesh(noteFaceGeo, notebookMat);
  noteFace.rotation.x = -Math.PI / 2;
  noteFace.rotation.z = -0.06;
  noteFace.position.set(-0.02, DESK_H + notePadThick + 0.0015, 0.22);
  deskGroup.add(noteFace);
  geos.push(noteBaseGeo, noteFaceGeo);

  // Pen lying flat on the notebook top surface
  const penY = DESK_H + notePadThick + 0.007;
  const penGroup = new THREE.Group();
  penGroup.position.set(0.08, penY, 0.26);
  penGroup.rotation.set(0, -0.46, Math.PI / 2);
  const barrelGeo = new THREE.CylinderGeometry(0.0065, 0.0055, 0.145, 12);
  const barrel = new THREE.Mesh(barrelGeo, brushedMetalMat);
  const nibGeo = new THREE.ConeGeometry(0.0055, 0.024, 12);
  const nib = new THREE.Mesh(nibGeo, darkMetalMat);
  nib.position.y = -0.084;
  nib.rotation.z = Math.PI;
  penGroup.add(barrel, nib);
  deskGroup.add(penGroup);
  geos.push(barrelGeo, nibGeo);

  // Brushed metal interview microphone sitting flush on DESK_H
  const mic = new THREE.Group();
  mic.position.set(-0.22, DESK_H, -0.04);
  const micBaseGeo = new THREE.CylinderGeometry(0.072, 0.082, 0.024, 24);
  const micBase = new THREE.Mesh(micBaseGeo, darkMetalMat);
  micBase.position.y = 0.012;
  micBase.castShadow = enableShadow;
  const micStemGeo = new THREE.CylinderGeometry(0.011, 0.013, 0.21, 16);
  const micStem = new THREE.Mesh(micStemGeo, brushedMetalMat);
  micStem.position.y = 0.125;
  micStem.castShadow = enableShadow;
  const yokeGeo = new RoundedBoxGeometry(0.098, 0.014, 0.022, 1, 0.004);
  const yoke = new THREE.Mesh(yokeGeo, darkMetalMat);
  yoke.position.y = 0.23;
  const yokeArmGeo = new THREE.BoxGeometry(0.012, 0.072, 0.02);
  const yokeL = new THREE.Mesh(yokeArmGeo, darkMetalMat);
  yokeL.position.set(-0.043, 0.268, 0);
  const yokeR = new THREE.Mesh(yokeArmGeo, darkMetalMat);
  yokeR.position.set(0.043, 0.268, 0);
  const micBodyGeo = new THREE.CylinderGeometry(0.032, 0.03, 0.09, 20);
  const micBody = new THREE.Mesh(micBodyGeo, brushedMetalMat);
  micBody.position.y = 0.275;
  micBody.rotation.x = 0.12;
  const micHeadGeo = new THREE.CylinderGeometry(0.033, 0.033, 0.078, 20);
  const micHead = new THREE.Mesh(micHeadGeo, micGrilleMat);
  micHead.position.set(0, 0.356, 0.01);
  micHead.rotation.x = 0.12;
  const micCapGeo = new THREE.SphereGeometry(0.033, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.5);
  const micCap = new THREE.Mesh(micCapGeo, micGrilleMat);
  micCap.position.set(0, 0.394, 0.014);
  micCap.rotation.x = 0.12;
  mic.add(micBase, micStem, yoke, yokeL, yokeR, micBody, micHead, micCap);
  deskGroup.add(mic);
  geos.push(micBaseGeo, micStemGeo, yokeGeo, yokeArmGeo, micBodyGeo, micHeadGeo, micCapGeo);

  scene.add(deskGroup);
  tagTarget(deskGroup, 'interview', interactiveMeshes);

  // ---------------------------------------------------------------------------
  // 2. BOOK (Learning) — Flat open hardcover book flush on left side of desk
  // ---------------------------------------------------------------------------
  const bookGroup = new THREE.Group();
  bookGroup.position.set(-0.68, DESK_H, 0.1);
  bookGroup.rotation.y = 0.14;

  const coverThick = 0.018;
  const bookCoverGeo = new RoundedBoxGeometry(0.54, coverThick, 0.36, 2, 0.005);
  const bookCover = new THREE.Mesh(bookCoverGeo, blueClothMat);
  bookCover.position.y = coverThick / 2;
  bookCover.castShadow = enableShadow;
  bookCover.receiveShadow = enableShadow;
  bookGroup.add(bookCover);

  const pageBlockH = 0.024;
  const pageBlockGeo = new RoundedBoxGeometry(0.505, pageBlockH, 0.335, 1, 0.004);
  const pageBlock = new THREE.Mesh(pageBlockGeo, paperMat);
  pageBlock.position.y = coverThick + pageBlockH / 2 - 0.002;
  pageBlock.castShadow = enableShadow;
  pageBlock.receiveShadow = enableShadow;
  bookGroup.add(pageBlock);

  const spreadGeo = new THREE.PlaneGeometry(0.495, 0.325);
  const spreadMesh = new THREE.Mesh(spreadGeo, bookSpreadMat);
  spreadMesh.rotation.x = -Math.PI / 2;
  spreadMesh.position.y = coverThick + pageBlockH - 0.0005;
  bookGroup.add(spreadMesh);

  // Subtle flat red bookmark ribbon tip
  const ribbonGeo = new THREE.PlaneGeometry(0.016, 0.08);
  const ribbon = new THREE.Mesh(ribbonGeo, redAccentMat);
  ribbon.rotation.x = -Math.PI / 2;
  ribbon.position.set(0.02, coverThick + 0.002, 0.19);
  bookGroup.add(ribbon);

  geos.push(bookCoverGeo, pageBlockGeo, spreadGeo, ribbonGeo);
  scene.add(bookGroup);
  tagTarget(bookGroup, 'learn', interactiveMeshes);

  // ---------------------------------------------------------------------------
  // 3. SCREEN (Cinema) — Sleek monitor cleanly seated on desk center-right
  // ---------------------------------------------------------------------------
  const screenGroup = new THREE.Group();
  screenGroup.position.set(0.32, DESK_H, -0.17);
  screenGroup.rotation.y = -0.18;

  const baseThick = 0.018;
  const standBaseGeo = new RoundedBoxGeometry(0.28, baseThick, 0.18, 2, 0.006);
  const standBase = new THREE.Mesh(standBaseGeo, darkMetalMat);
  standBase.position.y = baseThick / 2;
  standBase.castShadow = enableShadow;
  standBase.receiveShadow = enableShadow;
  screenGroup.add(standBase);

  const standNeckGeo = new RoundedBoxGeometry(0.055, 0.24, 0.028, 2, 0.006);
  const standNeck = new THREE.Mesh(standNeckGeo, brushedMetalMat);
  standNeck.position.set(0, baseThick + 0.11, -0.045);
  standNeck.rotation.x = 0.08;
  standNeck.castShadow = enableShadow;
  screenGroup.add(standNeck);

  const frameGeo = new RoundedBoxGeometry(0.76, 0.45, 0.032, 2, 0.012);
  const frameMesh = new THREE.Mesh(frameGeo, darkMetalMat);
  frameMesh.position.set(0, 0.365, -0.012);
  frameMesh.castShadow = enableShadow;
  frameMesh.receiveShadow = enableShadow;
  screenGroup.add(frameMesh);

  const displayGeo = new THREE.PlaneGeometry(0.71, 0.4);
  const displayMesh = new THREE.Mesh(displayGeo, screenMat);
  displayMesh.position.set(0, 0.365, 0.006);
  screenGroup.add(displayMesh);

  geos.push(standBaseGeo, standNeckGeo, frameGeo, displayGeo);
  scene.add(screenGroup);
  tagTarget(screenGroup, 'cinema', interactiveMeshes);

  // ---------------------------------------------------------------------------
  // 4. CALENDAR (Word of the Day) — Standing desk tent calendar flush on right
  // ---------------------------------------------------------------------------
  const calendarGroup = new THREE.Group();
  calendarGroup.position.set(0.84, DESK_H, 0.14);
  calendarGroup.rotation.y = -0.32;

  const calBaseThick = 0.012;
  const calBaseGeo = new RoundedBoxGeometry(0.22, calBaseThick, 0.16, 1, 0.003);
  const calBase = new THREE.Mesh(calBaseGeo, walnutMat);
  calBase.position.y = calBaseThick / 2;
  calBase.castShadow = enableShadow;
  calendarGroup.add(calBase);

  // Rear easel strut
  const backGeo = new RoundedBoxGeometry(0.19, 0.24, 0.01, 1, 0.002);
  const backBoard = new THREE.Mesh(backGeo, darkMetalMat);
  backBoard.position.set(0, 0.125, -0.032);
  backBoard.rotation.x = 0.22;
  backBoard.castShadow = enableShadow;
  calendarGroup.add(backBoard);

  // Front printed card board
  const frontBoardGeo = new RoundedBoxGeometry(0.2, 0.23, 0.012, 1, 0.003);
  const frontBoard = new THREE.Mesh(frontBoardGeo, paperMat);
  frontBoard.position.set(0, 0.126, 0.025);
  frontBoard.rotation.x = -0.22;
  frontBoard.castShadow = enableShadow;
  calendarGroup.add(frontBoard);

  const calFaceGeo = new THREE.PlaneGeometry(0.19, 0.22);
  const calFace = new THREE.Mesh(calFaceGeo, calendarMat);
  calFace.position.set(0, 0.126, 0.033);
  calFace.rotation.x = -0.22;
  calendarGroup.add(calFace);

  // Crisp metallic binding rings across top
  const ringGeo = new THREE.TorusGeometry(0.01, 0.0025, 8, 14);
  for (const rx of [-0.06, 0, 0.06]) {
    const ring = new THREE.Mesh(ringGeo, brushedMetalMat);
    ring.position.set(rx, 0.24, -0.002);
    ring.rotation.y = Math.PI / 2;
    calendarGroup.add(ring);
  }

  geos.push(calBaseGeo, backGeo, frontBoardGeo, calFaceGeo, ringGeo);
  scene.add(calendarGroup);
  tagTarget(calendarGroup, 'word', interactiveMeshes);

  // ---------------------------------------------------------------------------
  // 5. CHAIRS (Real-Life Talk) — Clear breathing space, never touching desk!
  // ---------------------------------------------------------------------------
  const chairsGroup = new THREE.Group();

  // Rear primary study chair pulled cleanly back behind desk (-0.98m gap vs desk edge -0.46m)
  const mainChair = createGroundedChair(walnutMat, cushionMat, tex.footShadow, geos, mats, enableShadow);
  mainChair.position.set(-0.22, 0, -0.96);
  mainChair.rotation.y = 0.22;
  chairsGroup.add(mainChair);

  // Side conversation chair placed beside the desk clearly separated (+1.48m X vs desk edge +1.075m)
  const sideChair = createGroundedChair(oakMat, cushionMat, tex.footShadow, geos, mats, enableShadow);
  sideChair.position.set(1.56, 0, -0.08);
  sideChair.rotation.y = -Math.PI * 0.36;
  chairsGroup.add(sideChair);

  scene.add(chairsGroup);
  tagTarget(chairsGroup, 'talk', interactiveMeshes);

  // Subtle decorative wall bookshelf far left (quiet architectural balance)
  const shelfGeo = new RoundedBoxGeometry(0.95, 0.032, 0.22, 2, 0.006);
  const shelf = new THREE.Mesh(shelfGeo, walnutMat);
  shelf.position.set(-2.05, 1.56, -1.94);
  shelf.castShadow = enableShadow;
  scene.add(shelf);
  geos.push(shelfGeo);

  const bookColors = ['#2f6485', '#d9432f', '#4a463f', '#2f6b4f', '#6b5e50', '#1c1b19'];
  const shelfBookGeo = new RoundedBoxGeometry(0.055, 0.24, 0.17, 1, 0.005);
  const shelfBooks = new THREE.InstancedMesh(shelfBookGeo, paperMat, 8);
  const dummy = new THREE.Object3D();
  const tmpColor = new THREE.Color();
  for (let i = 0; i < 8; i++) {
    const hScale = 0.85 + ((i * 29) % 7) * 0.035;
    dummy.position.set(-2.4 + i * 0.085, 1.576 + 0.12 * hScale, -1.94);
    dummy.rotation.set(0, 0, i === 7 ? -0.14 : 0);
    dummy.scale.set(0.92 + (i % 2) * 0.12, hScale, 1);
    dummy.updateMatrix();
    shelfBooks.setMatrixAt(i, dummy.matrix);
    tmpColor.set(bookColors[i % bookColors.length]);
    shelfBooks.setColorAt(i, tmpColor);
  }
  shelfBooks.computeBoundingSphere();
  if (shelfBooks.instanceColor) shelfBooks.instanceColor.needsUpdate = true;
  scene.add(shelfBooks);
  geos.push(shelfBookGeo);

  // Measure real triangle count
  let triangleCount = 0;
  scene.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      const g = obj.geometry;
      const tris = g.index ? g.index.count / 3 : (g.attributes.position?.count ?? 0) / 3;
      const mult = obj instanceof THREE.InstancedMesh ? obj.count : 1;
      triangleCount += tris * mult;
    }
  });

  const applyTheme = (dark: boolean) => {
    const bgHex = dark ? '#1e1c18' : '#ede4d5';
    scene.background = new THREE.Color(bgHex);
    scene.fog = new THREE.Fog(bgHex, 14, 30);
    scene.environmentIntensity = dark ? 0.3 : 0.48;
    wallMat.map = dark ? tex.plasterDark : tex.plaster;
    wallMat.needsUpdate = true;
    skyMat.map = dark ? tex.windowDusk : tex.windowDaylight;
    skyMat.needsUpdate = true;
    hemiLight.color.set(dark ? '#b8c4d0' : '#f7f1e6');
    hemiLight.intensity = dark ? 0.85 : 1.18;
    sunLight.intensity = dark ? 1.4 : 1.9;
  };

  const dispose = () => {
    for (const g of geos) g.dispose();
    for (const m of mats) m.dispose();
    scene.environment = null;
  };

  return {
    scene,
    sunLight,
    hemiLight,
    wallMat,
    skyMat,
    interactiveMeshes,
    hotspotGroups: {
      interview: deskGroup,
      learn: bookGroup,
      talk: chairsGroup,
      cinema: screenGroup,
      word: calendarGroup,
    },
    triangleCount: Math.round(triangleCount),
    applyTheme,
    dispose,
  };
}
