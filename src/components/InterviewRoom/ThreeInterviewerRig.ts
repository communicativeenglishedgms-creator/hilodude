import * as THREE from 'three';
import type { AvatarActivity, AvatarEmotion, JudgeId, Viseme } from '@/src/types';
import { getOutfitById } from '@/src/components/Avatar/judgeWardrobe';
import {
  createFabricTexture,
  createFaceSkinTexture,
  createHairTexture,
  createIrisTexture,
  createOutlineShell,
  createToonGradientMap,
} from './ThreeInterviewerMaterials';

export type InterviewActionCueType =
  | 'wave'
  | 'nod'
  | 'explain'
  | 'point'
  | 'thumbs_up'
  | 'notes'
  | 'think'
  | 'sip';

export interface InterviewActionCue {
  id: number;
  type: InterviewActionCueType;
}

interface JudgeAppearance {
  skin: string;
  skinShadow: string;
  blush: string;
  hair: string;
  hairHighlight: string;
  hairStyle: 'short' | 'bun' | 'parted_silver' | 'wavy' | 'fade' | 'bob' | 'turban' | 'classic_bun';
  glasses: boolean;
  glassesColor?: string;
  beard?: boolean;
  mustache?: boolean;
  bindi?: boolean;
  earrings?: boolean;
  lashes?: boolean;
  stubble?: boolean;
  irisColor: string;
  lipColor: string;
  shoulderScale: number;
  headScale: number;
}

const APPEARANCES: Record<JudgeId, JudgeAppearance> = {
  judge_male: {
    skin: '#DDA982',
    skinShadow: '#BA855E',
    blush: '#E28479',
    hair: '#261C17',
    hairHighlight: '#6B5447',
    hairStyle: 'short',
    glasses: true,
    glassesColor: '#2B3038',
    mustache: true,
    stubble: true,
    irisColor: '#563621',
    lipColor: '#B56D5E',
    shoulderScale: 1.04,
    headScale: 1.04,
  },
  judge_female: {
    skin: '#E2B08A',
    skinShadow: '#BE8A64',
    blush: '#E88882',
    hair: '#211815',
    hairHighlight: '#664B40',
    hairStyle: 'bun',
    glasses: false,
    bindi: true,
    earrings: true,
    lashes: true,
    irisColor: '#4F321E',
    lipColor: '#C46861',
    shoulderScale: 0.94,
    headScale: 1.03,
  },
  judge_prof: {
    skin: '#E7BE9D',
    skinShadow: '#C49775',
    blush: '#E28D84',
    hair: '#7A797A',
    hairHighlight: '#C5C7CC',
    hairStyle: 'parted_silver',
    glasses: true,
    glassesColor: '#5B4634',
    mustache: true,
    irisColor: '#4D7491',
    lipColor: '#BA7A6B',
    shoulderScale: 1.03,
    headScale: 1.04,
  },
  judge_meera: {
    skin: '#D69F78',
    skinShadow: '#B27E58',
    blush: '#E2847E',
    hair: '#201714',
    hairHighlight: '#5F473E',
    hairStyle: 'classic_bun',
    glasses: true,
    glassesColor: '#7D5336',
    bindi: true,
    earrings: true,
    lashes: true,
    irisColor: '#4A2F1D',
    lipColor: '#BE645D',
    shoulderScale: 0.93,
    headScale: 1.03,
  },
  judge_imran: {
    skin: '#DDA982',
    skinShadow: '#BB855F',
    blush: '#DC8276',
    hair: '#221B18',
    hairHighlight: '#624B42',
    hairStyle: 'fade',
    glasses: false,
    beard: true,
    irisColor: '#4E3220',
    lipColor: '#B16C5D',
    shoulderScale: 1.05,
    headScale: 1.04,
  },
  judge_priya: {
    skin: '#E5B48E',
    skinShadow: '#C28F6A',
    blush: '#E88B88',
    hair: '#2B1D17',
    hairHighlight: '#7A5645',
    hairStyle: 'wavy',
    glasses: false,
    earrings: true,
    lashes: true,
    irisColor: '#583823',
    lipColor: '#C96D66',
    shoulderScale: 0.93,
    headScale: 1.03,
  },
  judge_harpreet: {
    skin: '#E2AD85',
    skinShadow: '#BE8860',
    blush: '#DF8478',
    hair: '#2C221D',
    hairHighlight: '#695246',
    hairStyle: 'turban',
    glasses: false,
    beard: true,
    irisColor: '#543721',
    lipColor: '#B36D5E',
    shoulderScale: 1.06,
    headScale: 1.04,
  },
  judge_lakshmi: {
    skin: '#D29B73',
    skinShadow: '#AD7852',
    blush: '#DF837B',
    hair: '#5A5552',
    hairHighlight: '#A09994',
    hairStyle: 'bob',
    glasses: true,
    glassesColor: '#9E7B42',
    bindi: true,
    earrings: true,
    lashes: true,
    irisColor: '#4B2F1E',
    lipColor: '#BB675F',
    shoulderScale: 0.92,
    headScale: 1.03,
  },
};

export interface ThreeInterviewerRig {
  root: THREE.Group;
  update: (
    dt: number,
    elapsed: number,
    activity: AvatarActivity,
    emotion: AvatarEmotion,
    viseme: Viseme,
    micLevel: number,
    reducedMotion: boolean,
    actionCue?: InterviewActionCue | null
  ) => void;
  setDeskGlassRef?: (glass: THREE.Object3D | null) => void;
}

interface ArmPivot {
  shoulder: THREE.Group;
  elbow: THREE.Group;
  wrist: THREE.Group;
  hand: THREE.Group;
}

/** Smooth, clear, approachable toon head with gentle flat eye plane so eyes never clip */
function createSculptedHeadGeometry(): THREE.SphereGeometry {
  const geo = new THREE.SphereGeometry(0.146, 44, 34);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    const ny = y / 0.146; // -1 (chin) to +1 (crown)
    if (ny < 0) {
      const t = Math.min(1, -ny);
      const jawPinch = 1 - t * t * 0.25;
      x *= jawPinch;
      z *= 1 - t * 0.11;
      if (z > 0 && ny < -0.55) {
        z += (1 - Math.abs(x) / 0.095) * 0.008 * t;
      }
    } else {
      x *= 1 + Math.sin(ny * Math.PI * 0.6) * 0.032;
    }

    // Soft warm cheek fullness below eyes
    if (ny > -0.38 && ny < 0.02 && z > 0.05) {
      const cheek = Math.exp(-Math.pow((Math.abs(x) - 0.068) / 0.038, 2));
      const cheekY = Math.exp(-Math.pow((ny + 0.18) / 0.2, 2));
      z += cheek * cheekY * 0.009;
    }

    // Clean flattened eye band across the front face so glossy eyes sit 100% outside the skull
    if (ny > -0.06 && ny < 0.34 && z > 0.085) {
      z -= 0.011 * (1 - Math.min(1, Math.abs(x) / 0.105));
    }

    pos.setXYZ(i, x * 0.95, y * 1.07, z * 0.96);
  }
  geo.computeVertexNormals();
  return geo;
}

function makeCurvedTube(points: Array<[number, number, number]>, radius: number, radialSegs = 10): THREE.TubeGeometry {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  return new THREE.TubeGeometry(curve, 18, radius, radialSegs, false);
}

function makeRoundedArmSegment(
  len: number,
  rTop: number,
  rBot: number,
  mat: THREE.Material,
  withOutline: boolean
): THREE.Group {
  const g = new THREE.Group();
  const geo = new THREE.CylinderGeometry(rTop, rBot, len, 18);
  geo.translate(0, -len / 2, 0);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  g.add(mesh);
  if (withOutline) {
    const sh = createOutlineShell(geo, 1.032, '#241812');
    sh.position.copy(mesh.position);
    g.add(sh);
  }
  return g;
}

interface HandRig {
  group: THREE.Group;
  fingers: THREE.Mesh[];
  thumb: THREE.Mesh;
}

function createSculptedHand(
  skinMat: THREE.Material,
  cuffMat: THREE.Material,
  side: -1 | 1,
  withOutline: boolean
): HandRig {
  const hand = new THREE.Group();

  // Crisp overlapping shirt cuff
  const cuffGeo = new THREE.CylinderGeometry(0.039, 0.037, 0.044, 18);
  const cuff = new THREE.Mesh(cuffGeo, cuffMat);
  cuff.position.y = 0.01;
  hand.add(cuff);
  if (withOutline) {
    const cSh = createOutlineShell(cuffGeo, 1.04, '#241812');
    cSh.position.copy(cuff.position);
    hand.add(cSh);
  }

  // Rounded palm
  const palmGeo = new THREE.CapsuleGeometry(0.034, 0.034, 8, 14);
  const palm = new THREE.Mesh(palmGeo, skinMat);
  palm.scale.set(1.08, 1.0, 0.5);
  palm.position.set(0, -0.042, 0);
  palm.castShadow = true;
  hand.add(palm);

  // 4 individually poseable natural fingers (for wave, point, thumbs up, open palm!)
  const fingerSpecs = [
    { x: -0.024, len: 0.048, r: 0.0088, curl: 0.25 }, // index on +1 side / pinky on -1
    { x: -0.008, len: 0.055, r: 0.0092, curl: 0.22 },
    { x: 0.009, len: 0.052, r: 0.0088, curl: 0.24 },
    { x: 0.024, len: 0.042, r: 0.0076, curl: 0.28 },
  ];
  const fingers: THREE.Mesh[] = [];
  for (const f of fingerSpecs) {
    const fg = new THREE.Mesh(new THREE.CapsuleGeometry(f.r, f.len * 0.68, 6, 10), skinMat);
    fg.position.set(f.x, -0.092, 0.009);
    fg.rotation.x = f.curl;
    fg.castShadow = true;
    hand.add(fg);
    fingers.push(fg);
  }

  // Articulated thumb (swings upward for thumbs-up encouragement!)
  const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.01, 0.036, 6, 10), skinMat);
  thumb.position.set(-side * 0.042, -0.046, 0.014);
  thumb.rotation.set(0.28, 0, side * 0.58);
  hand.add(thumb);

  return { group: hand, fingers, thumb };
}

export function buildThreeInterviewerRig(
  judgeId: JudgeId,
  outfitId?: string,
  enableOutlines = true
): ThreeInterviewerRig {
  const app = APPEARANCES[judgeId] || APPEARANCES.judge_male;
  const outfit = getOutfitById(judgeId, outfitId);
  const root = new THREE.Group();

  const gradMap = createToonGradientMap();
  const outlineColor = '#251812';

  const faceTex = createFaceSkinTexture(app.skin, app.blush, Boolean(app.stubble));
  const faceMat = new THREE.MeshToonMaterial({
    map: faceTex,
    gradientMap: gradMap,
    color: '#FFFFFF',
  });
  const skinMat = new THREE.MeshToonMaterial({
    color: app.skin,
    gradientMap: gradMap,
  });
  const skinShadowMat = new THREE.MeshToonMaterial({
    color: app.skinShadow,
    gradientMap: gradMap,
  });
  const hairTex = createHairTexture(app.hair, app.hairHighlight);
  const hairMat = new THREE.MeshToonMaterial({
    map: hairTex,
    color: '#FFFFFF',
    gradientMap: gradMap,
  });
  const browMat = new THREE.MeshToonMaterial({
    color: app.hairStyle === 'parted_silver' ? '#585656' : app.hair,
    gradientMap: gradMap,
  });
  const suitTex = createFabricTexture(outfit.suitBase, outfit.suitHighlight);
  const suitMat = new THREE.MeshToonMaterial({
    map: suitTex,
    color: outfit.suitBase,
    gradientMap: gradMap,
  });
  const suitDarkMat = new THREE.MeshToonMaterial({
    color: outfit.suitDark,
    gradientMap: gradMap,
  });
  const shirtMat = new THREE.MeshToonMaterial({
    color: outfit.shirt,
    gradientMap: gradMap,
  });
  const accentMat = new THREE.MeshToonMaterial({
    color: outfit.accent,
    gradientMap: gradMap,
  });
  const metalMat = new THREE.MeshStandardMaterial({
    color: outfit.metal,
    roughness: 0.24,
    metalness: 0.85,
  });

  // ---- TORSO / UPPER BODY ----
  const pelvis = new THREE.Group();
  pelvis.position.set(0, 0.74, -0.18);
  root.add(pelvis);

  const spine = new THREE.Group();
  pelvis.add(spine);

  const sW = app.shoulderScale;

  const torsoGeo = new THREE.CylinderGeometry(0.22 * sW, 0.188 * sW, 0.43, 24);
  const torso = new THREE.Mesh(torsoGeo, suitMat);
  torso.position.y = 0.22;
  torso.scale.set(1.06, 1, 0.68);
  torso.castShadow = true;
  torso.receiveShadow = true;
  spine.add(torso);
  if (enableOutlines) {
    const tSh = createOutlineShell(torsoGeo, 1.022, outlineColor);
    tSh.position.copy(torso.position);
    tSh.scale.set(1.08, 1.01, 0.7);
    spine.add(tSh);
  }

  const chestGeo = new THREE.CapsuleGeometry(0.118, 0.26 * sW, 12, 22);
  const chest = new THREE.Mesh(chestGeo, suitMat);
  chest.rotation.z = Math.PI / 2;
  chest.scale.set(1, 1, 0.76);
  chest.position.set(0, 0.415, 0);
  chest.castShadow = true;
  chest.receiveShadow = true;
  spine.add(chest);
  if (enableOutlines) {
    const cSh = createOutlineShell(chestGeo, 1.024, outlineColor);
    cSh.rotation.copy(chest.rotation);
    cSh.scale.set(1.02, 1.02, 0.78);
    cSh.position.copy(chest.position);
    spine.add(cSh);
  }

  const shirtV = new THREE.Mesh(new THREE.ConeGeometry(0.098, 0.27, 4), shirtMat);
  shirtV.rotation.z = Math.PI;
  shirtV.rotation.y = Math.PI / 4;
  shirtV.scale.set(1.15, 1, 0.4);
  shirtV.position.set(0, 0.35, 0.122);
  spine.add(shirtV);

  const collarRing = new THREE.Mesh(new THREE.CylinderGeometry(0.092, 0.102, 0.068, 22), shirtMat);
  collarRing.position.set(0, 0.482, 0.008);
  spine.add(collarRing);

  for (const side of [-1, 1] as const) {
    const lapel = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.28, 0.026), suitDarkMat);
    lapel.position.set(side * 0.068, 0.34, 0.13);
    lapel.rotation.set(-0.08, side * 0.2, side * 0.29);
    lapel.castShadow = true;
    spine.add(lapel);
  }

  if (outfit.style === 'shirt_tie' || outfit.style === 'sweater_vest' || outfit.style === 'turban_blazer') {
    const knot = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.036, 6), accentMat);
    knot.rotation.z = Math.PI;
    knot.position.set(0, 0.428, 0.145);
    spine.add(knot);
    const tieBlade = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.21, 0.012), accentMat);
    tieBlade.position.set(0, 0.308, 0.146);
    tieBlade.rotation.x = -0.04;
    spine.add(tieBlade);
  } else if (outfit.style === 'saree_drape') {
    const pallu = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.46, 0.04), accentMat);
    pallu.position.set(-0.115, 0.32, 0.122);
    pallu.rotation.z = -0.34;
    spine.add(pallu);
    const border = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.46, 0.044), metalMat);
    border.position.set(-0.168, 0.305, 0.126);
    border.rotation.z = -0.34;
    spine.add(border);
  } else if (outfit.style === 'bandhgala') {
    const mandarin = new THREE.Mesh(new THREE.CylinderGeometry(0.094, 0.102, 0.06, 22), suitDarkMat);
    mandarin.position.set(0, 0.488, 0.008);
    spine.add(mandarin);
    for (let i = 0; i < 4; i++) {
      const btn = new THREE.Mesh(new THREE.SphereGeometry(0.0085, 8, 8), metalMat);
      btn.position.set(0, 0.41 - i * 0.058, 0.15);
      spine.add(btn);
    }
  } else if (outfit.style === 'hr_lanyard') {
    for (const side of [-1, 1] as const) {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.24, 0.006), accentMat);
      strap.position.set(side * 0.042, 0.35, 0.148);
      strap.rotation.z = side * 0.26;
      spine.add(strap);
    }
    const idCard = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.072, 0.006), shirtMat);
    idCard.position.set(0, 0.23, 0.156);
    spine.add(idCard);
  }

  if (outfit.accessory === 'pocket_square') {
    const ps = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.022, 0.01), accentMat);
    ps.position.set(0.115 * sW, 0.34, 0.14);
    ps.rotation.z = -0.14;
    spine.add(ps);
  } else if (outfit.accessory === 'brooch') {
    const br = new THREE.Mesh(new THREE.OctahedronGeometry(0.014, 0), metalMat);
    br.position.set(-0.088 * sW, 0.36, 0.15);
    spine.add(br);
  } else if (outfit.accessory === 'necklace') {
    const nk = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.0045, 8, 28, Math.PI), metalMat);
    nk.rotation.x = Math.PI * 0.42;
    nk.rotation.z = Math.PI;
    nk.position.set(0, 0.442, 0.088);
    spine.add(nk);
  }

  // ---- NECK & STEADY, CRYSTAL-CLEAR HEAD ----
  const neckGeo = new THREE.CylinderGeometry(0.062, 0.076, 0.14, 22);
  const neck = new THREE.Mesh(neckGeo, skinShadowMat);
  neck.position.set(0, 0.525, 0.008);
  neck.castShadow = true;
  spine.add(neck);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.59, 0.012);
  headPivot.scale.setScalar(app.headScale);
  spine.add(headPivot);

  const headGeo = createSculptedHeadGeometry();
  const head = new THREE.Mesh(headGeo, faceMat);
  head.position.set(0, 0.112, 0);
  head.rotation.y = -Math.PI / 2;
  head.castShadow = true;
  head.receiveShadow = true;
  headPivot.add(head);
  if (enableOutlines) {
    const headShell = createOutlineShell(headGeo, 1.018, outlineColor);
    headShell.position.copy(head.position);
    headShell.rotation.copy(head.rotation);
    headPivot.add(headShell);
  }

  // Soft ears tucked neatly
  for (const side of [-1, 1] as const) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.028, 14, 12), skinShadowMat);
    ear.scale.set(0.42, 1.06, 0.72);
    ear.position.set(side * 0.133, 0.106, -0.01);
    headPivot.add(ear);
    if (app.earrings) {
      const eRing = new THREE.Mesh(new THREE.SphereGeometry(0.009, 10, 10), metalMat);
      eRing.position.set(side * 0.137, 0.068, 0.002);
      headPivot.add(eRing);
    }
  }

  // Delicate, clear nose seated neatly between the eyes
  const noseBridge = new THREE.Mesh(
    makeCurvedTube(
      [
        [0, 0.118, 0.132],
        [0, 0.095, 0.145],
        [0, 0.081, 0.149],
      ],
      0.010,
      10
    ),
    skinMat
  );
  headPivot.add(noseBridge);
  const noseTip = new THREE.Mesh(new THREE.SphereGeometry(0.0135, 14, 12), skinMat);
  noseTip.scale.set(1.12, 0.8, 0.9);
  noseTip.position.set(0, 0.079, 0.147);
  headPivot.add(noseTip);
  const noseHighlight = new THREE.Mesh(
    new THREE.SphereGeometry(0.0042, 8, 8),
    new THREE.MeshBasicMaterial({ color: '#FFF2E6', transparent: true, opacity: 0.45 })
  );
  noseHighlight.position.set(-0.003, 0.084, 0.158);
  headPivot.add(noseHighlight);

  // ---- CRYSTAL-CLEAR, LARGE, EXPRESSIVE EYES (100% outside head surface!) ----
  const scleraMat = new THREE.MeshBasicMaterial({ color: '#FFFFFF' });
  const irisTex = createIrisTexture(app.irisColor);
  const irisMat = new THREE.MeshBasicMaterial({ map: irisTex });
  const catchMat = new THREE.MeshBasicMaterial({ color: '#FFFFFF' });
  const lashMat = new THREE.MeshBasicMaterial({ color: '#170E0A' });
  const lidMat = new THREE.MeshToonMaterial({ color: app.skin, gradientMap: gradMap });

  const pupilGroups: THREE.Group[] = [];
  const blinkShutters: THREE.Mesh[] = [];
  const brows: THREE.Mesh[] = [];

  for (const side of [-1, 1] as const) {
    const ex = side * 0.05;
    const ey = 0.128;
    // Exact math: head front at eye height after flatten ≈ 0.121. Place socket cleanly at 0.126!
    const ez = 0.126;

    const eyeSocket = new THREE.Group();
    eyeSocket.position.set(ex, ey, ez);
    eyeSocket.rotation.y = side * 0.12;

    // Bright clean almond sclera (clearly visible white!)
    const sclera = new THREE.Mesh(new THREE.CircleGeometry(0.0295, 28), scleraMat);
    sclera.scale.set(1.14, 0.84, 1);
    sclera.position.set(0, 0, 0.006);
    eyeSocket.add(sclera);

    // Subtle soft outline around eye rim so eye pops cleanly against skin
    const eyeOutline = new THREE.Mesh(
      new THREE.RingGeometry(0.0285, 0.0315, 28),
      new THREE.MeshBasicMaterial({ color: '#5A3A28', transparent: true, opacity: 0.45 })
    );
    eyeOutline.scale.set(1.14, 0.84, 1);
    eyeOutline.position.set(0, 0, 0.0055);
    eyeSocket.add(eyeOutline);

    // Crisp luminous iris + dual glossy catchlights (tracks gaze clearly!)
    const irisGroup = new THREE.Group();
    irisGroup.position.set(0, 0.0, 0.0085);

    const iris = new THREE.Mesh(new THREE.CircleGeometry(0.0178, 28), irisMat);
    irisGroup.add(iris);

    const bigCatch = new THREE.Mesh(new THREE.CircleGeometry(0.0058, 16), catchMat);
    bigCatch.position.set(0.0062, 0.0068, 0.0014);
    irisGroup.add(bigCatch);

    const tinyCatch = new THREE.Mesh(new THREE.CircleGeometry(0.0028, 12), catchMat);
    tinyCatch.position.set(-0.0058, -0.0054, 0.0014);
    irisGroup.add(tinyCatch);

    eyeSocket.add(irisGroup);
    pupilGroups.push(irisGroup);

    // Clean curved upper eyelash arch framing the bright eye (never covers iris!)
    const lashCurve = makeCurvedTube(
      [
        [-0.032, -0.003, 0.009],
        [-0.014, 0.024, 0.011],
        [0.014, 0.024, 0.011],
        [0.033, -0.002, 0.009],
      ],
      app.lashes ? 0.0044 : 0.0034,
      8
    );
    const lash = new THREE.Mesh(lashCurve, lashMat);
    eyeSocket.add(lash);

    // Crisp thin lower lash line for friendly clear eyes
    const lowerLash = new THREE.Mesh(
      makeCurvedTube(
        [
          [-0.026, -0.016, 0.0085],
          [0, -0.024, 0.0095],
          [0.026, -0.016, 0.0085],
        ],
        0.0018,
        6
      ),
      new THREE.MeshBasicMaterial({ color: '#4A2C1D', transparent: true, opacity: 0.65 })
    );
    eyeSocket.add(lowerLash);

    // Clean flat blinking shutter positioned neatly ABOVE the eye at rest (scaleY = 0 -> 100% clear eyes!)
    const shutter = new THREE.Mesh(new THREE.PlaneGeometry(0.072, 0.056), lidMat);
    shutter.position.set(0, 0.026, 0.0115);
    shutter.geometry.translate(0, -0.028, 0); // pivot from top edge so lid sweeps cleanly downward!
    shutter.scale.y = 0.001;
    eyeSocket.add(shutter);
    blinkShutters.push(shutter);

    headPivot.add(eyeSocket);

    // Expressive clearly-visible curved eyebrow lifted above the eye arch
    const browPts: Array<[number, number, number]> = [
      [ex - side * 0.028, ey + 0.041, ez + 0.010],
      [ex - side * 0.003, ey + 0.052, ez + 0.014],
      [ex + side * 0.024, ey + 0.047, ez + 0.010],
      [ex + side * 0.036, ey + 0.038, ez + 0.002],
    ];
    const brow = new THREE.Mesh(makeCurvedTube(browPts, app.lashes ? 0.0046 : 0.0062, 8), browMat);
    headPivot.add(brow);
    brows.push(brow);
  }

  // ---- SCULPTED, CLEAN SMILE & LIP-SYNC MOUTH ----
  const lipMat = new THREE.MeshToonMaterial({ color: app.lipColor, gradientMap: gradMap });
  const cavityMat = new THREE.MeshBasicMaterial({ color: '#4E1F20' });
  const teethMat = new THREE.MeshBasicMaterial({ color: '#FFFFFF' });
  const tongueMat = new THREE.MeshBasicMaterial({ color: '#DC7275' });

  const mouthGroup = new THREE.Group();
  mouthGroup.position.set(0, 0.044, 0.132);
  headPivot.add(mouthGroup);

  const mouthOpenGroup = new THREE.Group();
  const mouthBack = new THREE.Mesh(new THREE.CircleGeometry(0.026, 22), cavityMat);
  mouthBack.scale.set(1.24, 0.85, 1);
  mouthBack.position.set(0, 0, -0.002);
  mouthOpenGroup.add(mouthBack);

  const upperTeeth = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.012, 0.006), teethMat);
  upperTeeth.position.set(0, 0.011, 0.001);
  mouthOpenGroup.add(upperTeeth);

  const tongue = new THREE.Mesh(new THREE.SphereGeometry(0.016, 12, 10), tongueMat);
  tongue.scale.set(1.15, 0.45, 0.4);
  tongue.position.set(0, -0.011, 0.002);
  mouthOpenGroup.add(tongue);

  mouthOpenGroup.scale.set(0.92, 0.04, 1);
  mouthGroup.add(mouthOpenGroup);

  const upperLip = new THREE.Mesh(
    makeCurvedTube(
      [
        [-0.036, 0.008, -0.004],
        [-0.017, 0.002, 0.008],
        [0, 0.004, 0.011],
        [0.017, 0.002, 0.008],
        [0.036, 0.008, -0.004],
      ],
      0.0048,
      8
    ),
    lipMat
  );
  mouthGroup.add(upperLip);

  const lowerLip = new THREE.Mesh(
    makeCurvedTube(
      [
        [-0.033, 0.006, -0.004],
        [-0.015, -0.006, 0.008],
        [0, -0.009, 0.011],
        [0.015, -0.006, 0.008],
        [0.033, 0.006, -0.004],
      ],
      0.0056,
      8
    ),
    lipMat
  );
  mouthGroup.add(lowerLip);

  // Subtle mustache / beard / bindi
  if (app.mustache) {
    const mstCurve = makeCurvedTube(
      [
        [-0.035, 0.059, 0.130],
        [-0.014, 0.066, 0.145],
        [0, 0.064, 0.147],
        [0.014, 0.066, 0.145],
        [0.035, 0.059, 0.130],
      ],
      0.0068,
      8
    );
    headPivot.add(new THREE.Mesh(mstCurve, browMat));
  }
  if (app.beard) {
    const beardGeo = new THREE.SphereGeometry(0.118, 24, 16, 0, Math.PI * 2, Math.PI * 0.56, Math.PI * 0.44);
    const brd = new THREE.Mesh(beardGeo, browMat);
    brd.position.set(0, 0.072, 0.025);
    brd.scale.set(1.06, 0.94, 1.08);
    headPivot.add(brd);
  }
  if (app.bindi) {
    const bindi = new THREE.Mesh(
      new THREE.CircleGeometry(0.0075, 16),
      new THREE.MeshBasicMaterial({ color: '#A62328' })
    );
    bindi.position.set(0, 0.17, 0.136);
    headPivot.add(bindi);
  }

  // Ultra-clear thin-frame glasses sitting cleanly in front of the eyes (no glare blocking!)
  if (app.glasses) {
    const frameMat = new THREE.MeshStandardMaterial({
      color: app.glassesColor || '#2C313A',
      roughness: 0.25,
      metalness: 0.78,
    });
    const lensMat = new THREE.MeshBasicMaterial({
      color: '#F4FAFF',
      transparent: true,
      opacity: 0.07,
      depthWrite: false,
    });
    for (const side of [-1, 1] as const) {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.0028, 10, 32), frameMat);
      rim.position.set(side * 0.05, 0.128, 0.156);
      rim.scale.set(1.14, 0.86, 1);
      headPivot.add(rim);

      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.036, 22), lensMat);
      lens.position.set(side * 0.05, 0.128, 0.1565);
      lens.scale.set(1.14, 0.86, 1);
      headPivot.add(lens);

      const temple = new THREE.Mesh(new THREE.BoxGeometry(0.0035, 0.0035, 0.145), frameMat);
      temple.position.set(side * 0.102, 0.128, 0.082);
      temple.rotation.y = side * 0.15;
      headPivot.add(temple);
    }
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.0035, 0.004), frameMat);
    bridge.position.set(0, 0.132, 0.156);
    headPivot.add(bridge);
  }

  // ---- LAYERED CURVED TOON HAIR ----
  if (app.hairStyle === 'turban') {
    const turbMat = new THREE.MeshToonMaterial({
      color: outfit.turbanColor || '#1F3B63',
      gradientMap: gradMap,
    });
    const baseGeo = new THREE.SphereGeometry(0.162, 28, 22);
    const base = new THREE.Mesh(baseGeo, turbMat);
    base.position.set(0, 0.172, -0.004);
    base.scale.set(1.02, 0.88, 1.04);
    base.castShadow = true;
    headPivot.add(base);
    if (enableOutlines) {
      const tSh = createOutlineShell(baseGeo, 1.02, outlineColor);
      tSh.position.copy(base.position);
      tSh.scale.set(1.04, 0.9, 1.06);
      headPivot.add(tSh);
    }
    for (let i = 0; i < 3; i++) {
      const fold = new THREE.Mesh(new THREE.TorusGeometry(0.132 - i * 0.01, 0.024, 12, 28), turbMat);
      fold.rotation.x = Math.PI * 0.42 + i * 0.08;
      fold.rotation.y = (i % 2 === 0 ? 1 : -1) * 0.16;
      fold.position.set(0, 0.164 + i * 0.028, 0.018);
      headPivot.add(fold);
    }
  } else {
    // Glossy modern sheen accent material harmonized with hair color
    const sheenColor = new THREE.Color(app.hair).lerp(new THREE.Color('#FFFFFF'), 0.34);
    const hairSheenMat = new THREE.MeshBasicMaterial({
      color: sheenColor,
      transparent: true,
      opacity: 0.34,
    });
    const hairDarkMat = new THREE.MeshToonMaterial({
      color: new THREE.Color(app.hair).lerp(new THREE.Color('#12141C'), 0.32),
      gradientMap: gradMap,
    });

    // Sleek contoured crown base (high enough to keep forehead, brows & eyes 100% clear)
    const capGeo = new THREE.SphereGeometry(0.152, 32, 22, 0, Math.PI * 2, 0, Math.PI * 0.56);
    const cap = new THREE.Mesh(capGeo, hairMat);
    cap.position.set(0, 0.136, -0.015);
    cap.scale.set(0.99, 1.07, 1.03);
    cap.rotation.x = -0.22;
    cap.castShadow = true;
    headPivot.add(cap);

    // Clean modern tapered back-crown fill so side/back angles stay crisp and neat
    const backCrown = new THREE.Mesh(new THREE.SphereGeometry(0.141, 24, 18), hairDarkMat);
    backCrown.position.set(0, 0.105, -0.036);
    backCrown.scale.set(0.96, 1.02, 0.94);
    headPivot.add(backCrown);

    // Neat tapered temple contours framing both sides symmetrically
    for (const side of [-1, 1] as const) {
      const temple = new THREE.Mesh(
        makeCurvedTube(
          [
            [side * 0.122, 0.19, 0.048],
            [side * 0.139, 0.145, 0.014],
            [side * 0.131, 0.102, -0.022],
          ],
          0.022,
          9
        ),
        hairDarkMat
      );
      headPivot.add(temple);
    }

    if (app.hairStyle === 'bun' || app.hairStyle === 'classic_bun') {
      // Modern softly swept low chignon with delicate band accent & side-part curtain framing
      const bun = new THREE.Mesh(new THREE.SphereGeometry(0.068, 22, 18), hairMat);
      bun.position.set(0, 0.112, -0.158);
      bun.scale.set(1.06, 0.94, 0.92);
      headPivot.add(bun);

      const bunRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.044, 0.0085, 10, 24),
        new THREE.MeshStandardMaterial({ color: '#D4A853', roughness: 0.35, metalness: 0.45 })
      );
      bunRing.position.set(0, 0.118, -0.128);
      headPivot.add(bunRing);

      // Soft side-parted volume sweeps framing forehead gracefully
      for (const side of [-1, 1] as const) {
        const isMain = side === 1;
        const sweep = new THREE.Mesh(
          makeCurvedTube(
            [
              [side * 0.012 - 0.022, 0.258, 0.072],
              [side * (isMain ? 0.088 : 0.068), 0.236, 0.098],
              [side * 0.132, 0.172, 0.064],
            ],
            isMain ? 0.029 : 0.025,
            10
          ),
          hairMat
        );
        headPivot.add(sweep);

        const cheekStrand = new THREE.Mesh(
          makeCurvedTube(
            [
              [side * 0.124, 0.176, 0.062],
              [side * 0.136, 0.132, 0.046],
              [side * 0.126, 0.098, 0.028],
            ],
            0.013,
            8
          ),
          hairMat
        );
        headPivot.add(cheekStrand);
      }
      // Glossy crown sheen ribbon
      const sheen = new THREE.Mesh(
        makeCurvedTube(
          [
            [-0.088, 0.232, 0.056],
            [-0.01, 0.272, 0.042],
            [0.086, 0.236, 0.052],
          ],
          0.0085,
          10
        ),
        hairSheenMat
      );
      headPivot.add(sheen);
    } else if (app.hairStyle === 'wavy' || app.hairStyle === 'bob') {
      // Modern layered side-parted sleek bob / soft wave framing
      const partOffset = -0.028;
      for (const side of [-1, 1] as const) {
        // Crown wave sweeping outward from modern side part
        const crownWave = new THREE.Mesh(
          makeCurvedTube(
            [
              [partOffset, 0.264, 0.062],
              [side * (side === 1 ? 0.095 : 0.075), 0.244, 0.088],
              [side * 0.138, 0.184, 0.056],
            ],
            0.028,
            10
          ),
          hairMat
        );
        headPivot.add(crownWave);

        // Smooth layered side waves curving softly inward at jaw/chin
        const layerCount = app.hairStyle === 'bob' ? 3 : 3;
        for (let k = 0; k < layerCount; k++) {
          const zOff = 0.02 - k * 0.044;
          const endY = app.hairStyle === 'bob' ? 0.008 + k * 0.006 : -0.024 + k * 0.01;
          const lock = new THREE.Mesh(
            makeCurvedTube(
              [
                [side * (0.104 + k * 0.014), 0.214, zOff],
                [side * (0.146 + k * 0.008), 0.096, zOff - 0.022],
                [side * (app.hairStyle === 'bob' ? 0.118 : 0.13), endY, zOff - 0.042],
              ],
              0.032 - k * 0.003,
              10
            ),
            k === 2 ? hairDarkMat : hairMat
          );
          headPivot.add(lock);
        }
      }
      const back = new THREE.Mesh(new THREE.SphereGeometry(0.148, 22, 18), hairMat);
      back.position.set(0, app.hairStyle === 'bob' ? 0.078 : 0.064, -0.068);
      back.scale.set(1.07, app.hairStyle === 'bob' ? 0.92 : 1.05, 0.74);
      headPivot.add(back);

      // Subtle glossy highlight arc
      const sheen = new THREE.Mesh(
        makeCurvedTube(
          [
            [-0.098, 0.228, 0.058],
            [-0.012, 0.276, 0.044],
            [0.096, 0.232, 0.054],
          ],
          0.009,
          10
        ),
        hairSheenMat
      );
      headPivot.add(sheen);
    } else {
      // Modern neat side-swept executive crop (for 'short', 'fade', 'parted_silver')
      const isSilver = app.hairStyle === 'parted_silver';
      const isFade = app.hairStyle === 'fade';

      // Smoothly lifted asymmetrical front wave — tidy, contemporary, friendly silhouette
      const frontWaves: Array<{ pts: Array<[number, number, number]>; r: number }> = [
        { pts: [[-0.088, 0.234, 0.042], [-0.042, 0.268, 0.086], [0.022, 0.26, 0.112]], r: 0.026 },
        { pts: [[-0.056, 0.252, 0.022], [0.002, 0.282, 0.074], [0.068, 0.258, 0.106]], r: 0.028 },
        { pts: [[-0.018, 0.264, 0.002], [0.042, 0.284, 0.058], [0.102, 0.244, 0.094]], r: 0.026 },
        { pts: [[0.026, 0.262, -0.02], [0.084, 0.264, 0.036], [0.126, 0.214, 0.068]], r: 0.022 },
        { pts: [[-0.118, 0.214, 0.032], [-0.094, 0.246, 0.066], [-0.05, 0.25, 0.092]], r: 0.02 },
      ];
      const waveHeightBoost = isFade ? 0.01 : isSilver ? 0.004 : 0.008;

      for (let i = 0; i < frontWaves.length; i++) {
        const w = frontWaves[i];
        const pts = w.pts.map(([x, y, z]) => [x, y + waveHeightBoost, z] as [number, number, number]);
        const mesh = new THREE.Mesh(makeCurvedTube(pts, w.r, 10), i === 3 ? hairDarkMat : hairMat);
        headPivot.add(mesh);
      }

      // Soft crown volume cap for a seamless modern sculpted finish
      const crownVolume = new THREE.Mesh(new THREE.SphereGeometry(0.118, 22, 16), hairMat);
      crownVolume.position.set(0.018, 0.232 + waveHeightBoost, 0.038);
      crownVolume.scale.set(1.12, 0.56, 0.94);
      crownVolume.rotation.z = -0.14;
      crownVolume.rotation.x = 0.24;
      headPivot.add(crownVolume);

      // Subtle glossy sheen curve across the top sweep
      const sheen = new THREE.Mesh(
        makeCurvedTube(
          [
            [-0.072, 0.256 + waveHeightBoost, 0.068],
            [0.012, 0.286 + waveHeightBoost, 0.066],
            [0.086, 0.256 + waveHeightBoost, 0.074],
          ],
          0.008,
          10
        ),
        hairSheenMat
      );
      headPivot.add(sheen);

      // Crisp clean side-part hairline accent on the left side
      const partAccent = new THREE.Mesh(
        makeCurvedTube(
          [
            [-0.064, 0.246 + waveHeightBoost, 0.01],
            [-0.056, 0.232 + waveHeightBoost, 0.068],
            [-0.048, 0.21 + waveHeightBoost, 0.104],
          ],
          0.0038,
          8
        ),
        hairDarkMat
      );
      headPivot.add(partAccent);
    }
  }

  // ---- ARTICULATED ARMS WITH POSEABLE HANDS (raised clearly above desk!) ----
  function makeArm(side: -1 | 1): ArmPivot & { handRig: HandRig } {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.252 * sW, 0.42, 0.015);
    spine.add(shoulder);

    const sBall = new THREE.Mesh(new THREE.SphereGeometry(0.072, 16, 14), suitMat);
    shoulder.add(sBall);

    const upper = makeRoundedArmSegment(0.27, 0.068, 0.056, suitMat, enableOutlines);
    shoulder.add(upper);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.27, 0);
    shoulder.add(elbow);

    const eBall = new THREE.Mesh(new THREE.SphereGeometry(0.056, 14, 12), suitMat);
    elbow.add(eBall);

    const fore = makeRoundedArmSegment(0.24, 0.055, 0.044, suitMat, enableOutlines);
    elbow.add(fore);

    const wrist = new THREE.Group();
    wrist.position.set(0, -0.24, 0);
    elbow.add(wrist);

    const handRig = createSculptedHand(skinMat, shirtMat, side, enableOutlines);
    wrist.add(handRig.group);

    return { shoulder, elbow, wrist, hand: handRig.group, handRig };
  }

  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);

  const pen = new THREE.Group();
  const penBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.006, 0.005, 0.15, 8),
    new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.25, metalness: 0.6 })
  );
  penBody.rotation.x = Math.PI * 0.35;
  pen.add(penBody);
  const penTip = new THREE.Mesh(new THREE.ConeGeometry(0.0055, 0.02, 8), metalMat);
  penTip.position.set(0, 0.036, 0.072);
  penTip.rotation.x = Math.PI * 0.85;
  pen.add(penTip);
  pen.position.set(0, -0.065, 0.026);
  pen.visible = false;
  rightArm.hand.add(pen);

  const heldGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.035, 0.028, 0.105, 16),
    new THREE.MeshPhysicalMaterial({
      color: '#D8F1FF',
      transparent: true,
      opacity: 0.68,
      roughness: 0.08,
      metalness: 0.05,
    })
  );
  heldGlass.position.set(0, -0.068, 0.048);
  heldGlass.rotation.x = -Math.PI * 0.32;
  heldGlass.visible = false;
  rightArm.hand.add(heldGlass);

  // Clean expression + single-nod + movable-action state
  let blinkTimer = 3.2;
  let blinkPhase = 0;
  let blinkAmount = 0;
  let gazeTargetX = 0;
  let gazeTargetY = 0;
  let gazeTimer = 3.0;
  let deskGlassRef: THREE.Object3D | null = null;
  let lastCueId = -1;
  let activeCueType: InterviewActionCueType | null = null;
  let cueTimer = 0;
  let nodPulse = 0;
  let lastActivity: AvatarActivity = 'idle';

  function setDeskGlassRef(glass: THREE.Object3D | null) {
    deskGlassRef = glass;
  }

  function applyFingerPose(
    handRig: HandRig,
    side: -1 | 1,
    pose: 'relaxed' | 'open' | 'point' | 'thumbs_up' | 'fist',
    dt: number
  ) {
    const [f0, f1, f2, f3] = handRig.fingers;
    const isRight = side === 1;
    const indexF = isRight ? f3 : f0;
    const otherF = isRight ? [f0, f1, f2] : [f1, f2, f3];

    let idxCurl = 0.25;
    let othCurl = 0.25;
    let thumbZ = side * 0.58;
    let thumbY = -0.046;
    if (pose === 'open') {
      idxCurl = 0.08;
      othCurl = 0.08;
      thumbZ = side * 0.85;
    } else if (pose === 'point') {
      idxCurl = 0.02;
      othCurl = 1.2;
      thumbZ = side * 0.25;
    } else if (pose === 'thumbs_up') {
      idxCurl = 1.3;
      othCurl = 1.3;
      thumbZ = side * 1.48;
      thumbY = -0.025;
    } else if (pose === 'fist') {
      idxCurl = 1.1;
      othCurl = 1.1;
    }

    indexF.rotation.x = THREE.MathUtils.damp(indexF.rotation.x, idxCurl, 14, dt);
    for (const f of otherF) {
      f.rotation.x = THREE.MathUtils.damp(f.rotation.x, othCurl, 14, dt);
    }
    handRig.thumb.rotation.z = THREE.MathUtils.damp(handRig.thumb.rotation.z, thumbZ, 14, dt);
    handRig.thumb.position.y = THREE.MathUtils.damp(handRig.thumb.position.y, thumbY, 14, dt);
  }

  function update(
    dt: number,
    elapsed: number,
    activity: AvatarActivity,
    emotion: AvatarEmotion,
    viseme: Viseme,
    _micLevel: number,
    reducedMotion: boolean,
    actionCue?: InterviewActionCue | null
  ) {
    const safeDt = Math.min(0.08, Math.max(0.001, dt));
    const motionScale = reducedMotion ? 0.2 : 1.0;

    // Trigger explicit movable action cue if new
    if (actionCue && actionCue.id !== lastCueId) {
      lastCueId = actionCue.id;
      activeCueType = actionCue.type;
      cueTimer =
        actionCue.type === 'nod'
          ? 0.9
          : actionCue.type === 'wave'
            ? 2.2
            : actionCue.type === 'sip'
              ? 2.4
              : 2.3;
      if (actionCue.type === 'nod') nodPulse = 1.0;
    }
    if (cueTimer > 0) {
      cueTimer -= safeDt;
      if (cueTimer <= 0) activeCueType = null;
    }

    // Trigger a single polite nod when transitioning into listening (never continuous bobbing!)
    if (activity === 'listening' && lastActivity !== 'listening') {
      nodPulse = 1.0;
    }
    lastActivity = activity;
    if (nodPulse > 0) nodPulse = Math.max(0, nodPulse - safeDt * 1.45);

    // 1. Calm steady torso with subtle breathing
    const breath = Math.sin(elapsed * 1.35) * 0.005 * motionScale;
    const targetSpineX =
      activeCueType === 'notes' || activity === 'writing'
        ? 0.11
        : activity === 'listening'
          ? 0.04
          : 0.0;
    spine.position.y = THREE.MathUtils.damp(spine.position.y, breath, 6, safeDt);
    spine.rotation.x = THREE.MathUtils.damp(spine.rotation.x, targetSpineX, 5, safeDt);
    spine.rotation.y = THREE.MathUtils.damp(spine.rotation.y, 0, 5, safeDt);

    // 2. STEADY, CLEAR HEAD (ZERO constant nodding or wagging!)
    // Only a tiny attentive angle for emotions + ONE smooth polite nod pulse on cue/listening!
    const singleNod = nodPulse > 0 ? Math.sin(nodPulse * Math.PI) * 0.10 * motionScale : 0;
    let hX = singleNod;
    let hY = 0;
    let hZ = 0;

    if (activeCueType === 'notes' || activity === 'writing') {
      hX = 0.15;
      hY = -0.04;
    } else if (activeCueType === 'think' || activity === 'thinking') {
      hX = -0.02;
      hY = 0.045;
      hZ = -0.04;
    } else if (activeCueType === 'sip' || activity === 'sipping') {
      hX = -0.10;
    } else if (emotion === 'pleased' || emotion === 'happy' || emotion === 'encouraging') {
      hZ = 0.028;
    } else if (emotion === 'surprised') {
      hX = -0.025;
    }

    headPivot.rotation.x = THREE.MathUtils.damp(headPivot.rotation.x, hX, 8, safeDt);
    headPivot.rotation.y = THREE.MathUtils.damp(headPivot.rotation.y, hY, 8, safeDt);
    headPivot.rotation.z = THREE.MathUtils.damp(headPivot.rotation.z, hZ, 8, safeDt);

    // 3. Clear focused eye contact with subtle natural saccades
    gazeTimer -= safeDt;
    if (gazeTimer <= 0) {
      gazeTimer = 3.2 + Math.random() * 2.4;
      if (activeCueType === 'think' || activity === 'thinking') {
        gazeTargetX = 0.004;
        gazeTargetY = 0.003;
      } else if (activeCueType === 'notes' || activity === 'writing') {
        gazeTargetX = -0.002;
        gazeTargetY = -0.004;
      } else {
        gazeTargetX = (Math.random() - 0.5) * 0.002 * motionScale;
        gazeTargetY = (Math.random() - 0.5) * 0.0012 * motionScale;
      }
    }
    for (const pg of pupilGroups) {
      pg.position.x = THREE.MathUtils.damp(pg.position.x, gazeTargetX, 16, safeDt);
      pg.position.y = THREE.MathUtils.damp(pg.position.y, gazeTargetY, 16, safeDt);
    }

    // Crisp expressive eyebrows for unmistakable feelings!
    let browLift = 0.0;
    let browTilt = 0.0;
    if (emotion === 'surprised') {
      browLift = 0.014;
      browTilt = 0.04;
    } else if (emotion === 'encouraging' || emotion === 'interested') {
      browLift = 0.008;
      browTilt = 0.03;
    } else if (emotion === 'happy' || emotion === 'pleased' || activeCueType === 'thumbs_up' || activeCueType === 'wave') {
      browLift = 0.006;
    } else if (emotion === 'thoughtful' || activeCueType === 'think') {
      browLift = -0.003;
      browTilt = -0.07;
    } else if (emotion === 'concerned') {
      browLift = -0.002;
      browTilt = -0.09;
    }

    for (let i = 0; i < 2; i++) {
      const side = i === 0 ? -1 : 1;
      brows[i].position.y = THREE.MathUtils.damp(brows[i].position.y, browLift, 10, safeDt);
      brows[i].rotation.z = THREE.MathUtils.damp(brows[i].rotation.z, side * browTilt, 10, safeDt);
    }

    // 4. Clean smooth blink shutter (completely open between blinks!)
    blinkTimer -= safeDt;
    if (blinkTimer <= 0) {
      blinkPhase = 1;
      blinkTimer = 3.6 + Math.random() * 2.8;
    }
    if (blinkPhase > 0) {
      blinkPhase -= safeDt * 7.2;
      blinkAmount = Math.sin(Math.max(0, blinkPhase) * Math.PI);
      if (blinkPhase <= 0) blinkAmount = 0;
    } else {
      blinkAmount = 0;
    }
    for (const sh of blinkShutters) {
      sh.scale.y = Math.max(0.001, blinkAmount);
    }

    // 5. Clear smile & viseme mouth animation
    let mouthOpenY = 0.04;
    let mouthWideX = 1.0;
    let smileLift = 0.002;
    if (emotion === 'happy' || emotion === 'pleased' || emotion === 'encouraging' || activeCueType === 'wave' || activeCueType === 'thumbs_up') {
      smileLift = 0.0065;
      mouthWideX = 1.12;
      mouthOpenY = 0.14;
    } else if (emotion === 'surprised') {
      mouthOpenY = 0.48;
      mouthWideX = 0.72;
    } else if (emotion === 'concerned') {
      smileLift = -0.003;
      mouthWideX = 0.92;
    }

    if (activity === 'speaking') {
      switch (viseme) {
        case 'aa':
          mouthOpenY = 0.88;
          mouthWideX = 0.98;
          break;
        case 'ee':
          mouthOpenY = 0.56;
          mouthWideX = 1.15;
          break;
        case 'oo':
        case 'uu':
          mouthOpenY = 0.68;
          mouthWideX = 0.66;
          break;
        case 'fv':
        case 'th':
          mouthOpenY = 0.34;
          mouthWideX = 0.96;
          break;
        case 'mbp':
          mouthOpenY = 0.05;
          mouthWideX = 0.92;
          break;
        default:
          mouthOpenY = 0.22 + Math.abs(Math.sin(elapsed * 8.0)) * 0.4 * motionScale;
          mouthWideX = 1.0;
          break;
      }
    }

    mouthOpenGroup.scale.y = THREE.MathUtils.damp(mouthOpenGroup.scale.y, mouthOpenY, 22, safeDt);
    mouthOpenGroup.scale.x = THREE.MathUtils.damp(mouthOpenGroup.scale.x, mouthWideX, 18, safeDt);
    lowerLip.position.y = THREE.MathUtils.damp(lowerLip.position.y, -mouthOpenY * 0.019 + smileLift * 0.25, 22, safeDt);
    upperLip.position.y = THREE.MathUtils.damp(upperLip.position.y, mouthOpenY * 0.005 + smileLift, 18, safeDt);
    upperLip.scale.x = THREE.MathUtils.damp(upperLip.scale.x, mouthWideX, 16, safeDt);
    lowerLip.scale.x = THREE.MathUtils.damp(lowerLip.scale.x, mouthWideX, 16, safeDt);

    // 6. HIGH, CLEAR, MOVABLE ARM & HAND ACTIONS (clearly visible above desk!)
    let lSx = -0.68, lSy = 0.16, lSz = 0.22;
    let lEx = -1.28, lEy = 0.0, lEz = 0.32;
    let lWx = -0.1, lWz = -0.06;
    let lPose: 'relaxed' | 'open' | 'point' | 'thumbs_up' | 'fist' = 'relaxed';

    let rSx = -0.68, rSy = -0.16, rSz = -0.22;
    let rEx = -1.28, rEy = 0.0, rEz = -0.32;
    let rWx = -0.1, rWz = 0.06;
    let rPose: 'relaxed' | 'open' | 'point' | 'thumbs_up' | 'fist' = 'relaxed';

    pen.visible = false;
    heldGlass.visible = false;
    if (deskGlassRef) deskGlassRef.visible = true;

    // Auto-cycle clean visible speaking action between open-explain & gentle point every ~3.4s
    const autoSpeakingPhase = activity === 'speaking' ? (Math.floor(elapsed / 3.4) % 2 === 0 ? 'explain' : 'point') : null;
    const effectiveAction = activeCueType || (
      activity === 'writing' ? 'notes'
        : activity === 'thinking' ? 'think'
          : activity === 'sipping' ? 'sip'
            : (emotion === 'happy' || emotion === 'encouraging') && activity !== 'speaking' ? 'thumbs_up'
              : autoSpeakingPhase
    );

    if (effectiveAction === 'wave') {
      // Big clear friendly welcoming wave beside the shoulder!
      const wave = Math.sin(elapsed * 7.8) * 0.28 * motionScale;
      rSx = -0.95; rSy = -0.1; rSz = -0.52;
      rEx = -1.85; rEz = -0.45 + wave;
      rWx = -0.25; rWz = wave * 0.8;
      rPose = 'open';
      lSx = -0.66; lEx = -1.16; lEz = 0.34;
    } else if (effectiveAction === 'thumbs_up') {
      // Warm encouraging raised thumbs-up clearly visible in front of chest!
      rSx = -0.92; rSy = -0.22; rSz = -0.28;
      rEx = -1.68; rEz = -0.15;
      rWx = 0.1; rWz = 0.4;
      rPose = 'thumbs_up';
      lSx = -0.72; lEx = -1.24; lEz = 0.32;
      lPose = 'open';
    } else if (effectiveAction === 'explain') {
      // Two welcoming open hands clearly presenting ideas above desk height
      const lift = Math.sin(elapsed * 2.1) * 0.10 * motionScale;
      lSx = -0.86 + lift; lSz = 0.32; lEx = -1.52 + lift; lEz = 0.38; lWx = -0.24; lPose = 'open';
      rSx = -0.88 - lift; rSz = -0.32; rEx = -1.56 - lift; rEz = -0.38; rWx = -0.24; rPose = 'open';
    } else if (effectiveAction === 'point') {
      // Right hand clearly raised to chest level gesturing gently
      const drift = Math.sin(elapsed * 2.4) * 0.08 * motionScale;
      rSx = -1.04 + drift; rSy = -0.18; rSz = -0.26;
      rEx = -1.66; rEz = -0.18 + drift;
      rWx = -0.18;
      rPose = 'point';
      lSx = -0.74; lEx = -1.26; lEz = 0.36; lPose = 'open';
    } else if (effectiveAction === 'think') {
      // Thoughtful hand lifted near chin
      rSx = -1.22; rSy = -0.2; rSz = -0.14;
      rEx = -1.96; rEz = -0.32;
      rWx = -0.26;
      rPose = 'fist';
      lSx = -0.70; lEx = -1.20; lEz = 0.34;
    } else if (effectiveAction === 'notes') {
      pen.visible = true;
      const scribble = Math.sin(elapsed * 9.5) * 0.045 * motionScale;
      rSx = -0.82; rEx = -1.16 + scribble; rEz = -0.26 + scribble;
      rWx = 0.24;
      rPose = 'fist';
      lSx = -0.68; lEx = -1.18; lEz = 0.34;
    } else if (effectiveAction === 'sip') {
      heldGlass.visible = true;
      if (deskGlassRef) deskGlassRef.visible = false;
      rSx = -1.26; rEx = -1.98; rEz = -0.18; rWx = -0.32;
      rPose = 'fist';
    }

    const armLambda = 7.2;
    leftArm.shoulder.rotation.x = THREE.MathUtils.damp(leftArm.shoulder.rotation.x, lSx, armLambda, safeDt);
    leftArm.shoulder.rotation.y = THREE.MathUtils.damp(leftArm.shoulder.rotation.y, lSy, armLambda, safeDt);
    leftArm.shoulder.rotation.z = THREE.MathUtils.damp(leftArm.shoulder.rotation.z, lSz, armLambda, safeDt);
    leftArm.elbow.rotation.x = THREE.MathUtils.damp(leftArm.elbow.rotation.x, lEx, armLambda, safeDt);
    leftArm.elbow.rotation.y = THREE.MathUtils.damp(leftArm.elbow.rotation.y, lEy, armLambda, safeDt);
    leftArm.elbow.rotation.z = THREE.MathUtils.damp(leftArm.elbow.rotation.z, lEz, armLambda, safeDt);
    leftArm.wrist.rotation.x = THREE.MathUtils.damp(leftArm.wrist.rotation.x, lWx, armLambda, safeDt);
    leftArm.wrist.rotation.z = THREE.MathUtils.damp(leftArm.wrist.rotation.z, lWz, armLambda, safeDt);
    applyFingerPose(leftArm.handRig, -1, lPose, safeDt);

    rightArm.shoulder.rotation.x = THREE.MathUtils.damp(rightArm.shoulder.rotation.x, rSx, armLambda, safeDt);
    rightArm.shoulder.rotation.y = THREE.MathUtils.damp(rightArm.shoulder.rotation.y, rSy, armLambda, safeDt);
    rightArm.shoulder.rotation.z = THREE.MathUtils.damp(rightArm.shoulder.rotation.z, rSz, armLambda, safeDt);
    rightArm.elbow.rotation.x = THREE.MathUtils.damp(rightArm.elbow.rotation.x, rEx, armLambda, safeDt);
    rightArm.elbow.rotation.y = THREE.MathUtils.damp(rightArm.elbow.rotation.y, rEy, armLambda, safeDt);
    rightArm.elbow.rotation.z = THREE.MathUtils.damp(rightArm.elbow.rotation.z, rEz, armLambda, safeDt);
    rightArm.wrist.rotation.x = THREE.MathUtils.damp(rightArm.wrist.rotation.x, rWx, armLambda, safeDt);
    rightArm.wrist.rotation.z = THREE.MathUtils.damp(rightArm.wrist.rotation.z, rWz, armLambda, safeDt);
    applyFingerPose(rightArm.handRig, 1, rPose, safeDt);
  }

  return { root, update, setDeskGlassRef };
}
