import * as THREE from 'three';
import type { AvatarActivity, AvatarEmotion, JudgeId, Viseme } from '@/src/types';
import { getOutfitById } from '@/src/components/Avatar/judgeWardrobe';
import { createFabricTexture } from './ThreeInterviewerMaterials';

interface JudgeAppearance {
  skin: string;
  skinShadow: string;
  hair: string;
  hairStyle: 'short' | 'bun' | 'parted_silver' | 'wavy' | 'fade' | 'bob' | 'turban' | 'classic_bun';
  glasses: boolean;
  glassesColor?: string;
  beard?: boolean;
  mustache?: boolean;
  bindi?: boolean;
  earrings?: boolean;
  irisColor: string;
  lipColor: string;
  shoulderScale: number;
  headScale: number;
}

const APPEARANCES: Record<JudgeId, JudgeAppearance> = {
  judge_male: {
    skin: '#B9825A',
    skinShadow: '#9A6844',
    hair: '#241B16',
    hairStyle: 'short',
    glasses: true,
    glassesColor: '#2A2F36',
    mustache: true,
    irisColor: '#2D1E14',
    lipColor: '#8E5242',
    shoulderScale: 1.05,
    headScale: 1.0,
  },
  judge_female: {
    skin: '#C48E65',
    skinShadow: '#A2704B',
    hair: '#1E1613',
    hairStyle: 'bun',
    glasses: false,
    bindi: true,
    earrings: true,
    irisColor: '#2C1D13',
    lipColor: '#A15149',
    shoulderScale: 0.94,
    headScale: 0.97,
  },
  judge_prof: {
    skin: '#CFA382',
    skinShadow: '#AE8262',
    hair: '#6E6D6C',
    hairStyle: 'parted_silver',
    glasses: true,
    glassesColor: '#524436',
    mustache: true,
    irisColor: '#3A4E5C',
    lipColor: '#9E6659',
    shoulderScale: 1.04,
    headScale: 1.0,
  },
  judge_meera: {
    skin: '#B57B54',
    skinShadow: '#946140',
    hair: '#1D1512',
    hairStyle: 'classic_bun',
    glasses: true,
    glassesColor: '#7A5438',
    bindi: true,
    earrings: true,
    irisColor: '#2B1B12',
    lipColor: '#9A4D46',
    shoulderScale: 0.93,
    headScale: 0.96,
  },
  judge_imran: {
    skin: '#C18B64',
    skinShadow: '#9F6D4A',
    hair: '#1E1916',
    hairStyle: 'fade',
    glasses: false,
    beard: true,
    irisColor: '#2A1D13',
    lipColor: '#8F5546',
    shoulderScale: 1.06,
    headScale: 1.0,
  },
  judge_priya: {
    skin: '#CC9870',
    skinShadow: '#AA7853',
    hair: '#261A14',
    hairStyle: 'wavy',
    glasses: false,
    earrings: true,
    irisColor: '#302016',
    lipColor: '#A8574E',
    shoulderScale: 0.93,
    headScale: 0.96,
  },
  judge_harpreet: {
    skin: '#C89268',
    skinShadow: '#A6724C',
    hair: '#2A221D',
    hairStyle: 'turban',
    glasses: false,
    beard: true,
    irisColor: '#2F2015',
    lipColor: '#8E5345',
    shoulderScale: 1.07,
    headScale: 1.0,
  },
  judge_lakshmi: {
    skin: '#B27750',
    skinShadow: '#915E3C',
    hair: '#4D4845',
    hairStyle: 'bob',
    glasses: true,
    glassesColor: '#9B7B42',
    bindi: true,
    earrings: true,
    irisColor: '#2B1C13',
    lipColor: '#99504A',
    shoulderScale: 0.92,
    headScale: 0.97,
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
    reducedMotion: boolean
  ) => void;
  setDeskGlassRef?: (glass: THREE.Object3D | null) => void;
  getPenTipWorld?: () => THREE.Vector3;
}

interface ArmPivot {
  shoulder: THREE.Group;
  elbow: THREE.Group;
  wrist: THREE.Group;
  hand: THREE.Group;
}

function makeRoundedArmSegment(len: number, rTop: number, rBot: number, mat: THREE.Material): THREE.Mesh {
  const geo = new THREE.CylinderGeometry(rTop, rBot, len, 18);
  geo.translate(0, -len / 2, 0);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function createSculptedHand(skinMat: THREE.Material, cuffMat: THREE.Material, side: -1 | 1): THREE.Group {
  const hand = new THREE.Group();

  // Shirt cuff ring wrapping wrist seamlessly
  const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.039, 0.037, 0.042, 16), cuffMat);
  cuff.position.y = 0.008;
  hand.add(cuff);

  // Palm
  const palmGeo = new THREE.BoxGeometry(0.068, 0.072, 0.026);
  const palm = new THREE.Mesh(palmGeo, skinMat);
  palm.position.set(0, -0.042, 0);
  palm.castShadow = true;
  hand.add(palm);

  // Soft knuckles rounding
  const knuck = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.066, 12), skinMat);
  knuck.rotation.z = Math.PI / 2;
  knuck.position.set(0, -0.077, 0);
  hand.add(knuck);

  // 4 gently tapered articulated fingers (slightly curled naturally)
  const fingerSpecs = [
    { x: -0.024, len: 0.048, r: 0.0085 },
    { x: -0.008, len: 0.055, r: 0.009 },
    { x: 0.009, len: 0.052, r: 0.0088 },
    { x: 0.024, len: 0.042, r: 0.0076 },
  ];
  for (const f of fingerSpecs) {
    const fg = new THREE.Mesh(new THREE.CapsuleGeometry(f.r, f.len * 0.65, 6, 10), skinMat);
    fg.position.set(f.x, -0.095, 0.01);
    fg.rotation.x = 0.34;
    fg.castShadow = true;
    hand.add(fg);
  }

  // Thumb angled naturally inward
  const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.0095, 0.032, 6, 10), skinMat);
  thumb.position.set(-side * 0.042, -0.048, 0.016);
  thumb.rotation.set(0.32, 0, side * 0.58);
  hand.add(thumb);

  return hand;
}

export function buildThreeInterviewerRig(judgeId: JudgeId, outfitId?: string): ThreeInterviewerRig {
  const app = APPEARANCES[judgeId] || APPEARANCES.judge_male;
  const outfit = getOutfitById(judgeId, outfitId);
  const root = new THREE.Group();

  // Shared PBR Materials
  const skinMat = new THREE.MeshStandardMaterial({
    color: app.skin,
    roughness: 0.62,
    metalness: 0.02,
  });
  const skinShadowMat = new THREE.MeshStandardMaterial({
    color: app.skinShadow,
    roughness: 0.68,
    metalness: 0.02,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: app.hair,
    roughness: 0.78,
    metalness: 0.05,
  });
  const suitTex = createFabricTexture(outfit.suitBase, outfit.suitHighlight);
  const suitMat = new THREE.MeshStandardMaterial({
    map: suitTex,
    color: outfit.suitBase,
    roughness: 0.84,
    metalness: 0.04,
  });
  const suitDarkMat = new THREE.MeshStandardMaterial({
    color: outfit.suitDark,
    roughness: 0.88,
    metalness: 0.04,
  });
  const shirtMat = new THREE.MeshStandardMaterial({
    color: outfit.shirt,
    roughness: 0.75,
    metalness: 0.02,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: outfit.accent,
    roughness: 0.48,
    metalness: 0.16,
  });
  const metalMat = new THREE.MeshStandardMaterial({
    color: outfit.metal,
    roughness: 0.25,
    metalness: 0.86,
  });

  // ---- TORSO / UPPER BODY (root y = 0 is floor; seated hips at ~0.58) ----
  const pelvis = new THREE.Group();
  pelvis.position.set(0, 0.74, -0.18);
  root.add(pelvis);

  const spine = new THREE.Group();
  pelvis.add(spine);

  const sW = app.shoulderScale;

  // Lower torso
  const torso = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22 * sW, 0.185 * sW, 0.42, 24),
    suitMat
  );
  torso.position.y = 0.22;
  torso.scale.set(1.06, 1, 0.68);
  torso.castShadow = true;
  torso.receiveShadow = true;
  spine.add(torso);

  // Broad rounded upper chest / shoulders bar
  const chest = new THREE.Mesh(new THREE.CapsuleGeometry(0.115, 0.26 * sW, 12, 20), suitMat);
  chest.rotation.z = Math.PI / 2;
  chest.scale.set(1, 1, 0.76);
  chest.position.set(0, 0.415, 0.0);
  chest.castShadow = true;
  chest.receiveShadow = true;
  spine.add(chest);

  // Formal shirt V-front
  const shirtV = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.26, 4), shirtMat);
  shirtV.rotation.z = Math.PI;
  shirtV.rotation.y = Math.PI / 4;
  shirtV.scale.set(1.15, 1, 0.38);
  shirtV.position.set(0, 0.35, 0.118);
  spine.add(shirtV);

  // Collar band wrapping neck cleanly
  const collarRing = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.095, 0.06, 20), shirtMat);
  collarRing.position.set(0, 0.478, 0.008);
  spine.add(collarRing);

  // Left & Right tailored lapels
  for (const side of [-1, 1] as const) {
    const lapel = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.29, 0.025), suitDarkMat);
    lapel.position.set(side * 0.068, 0.34, 0.128);
    lapel.rotation.set(-0.08, side * 0.22, side * 0.29);
    lapel.castShadow = true;
    spine.add(lapel);
  }

  // Style-specific formal attire detail
  if (outfit.style === 'shirt_tie' || outfit.style === 'sweater_vest' || outfit.style === 'turban_blazer') {
    const knot = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.036, 6), accentMat);
    knot.rotation.z = Math.PI;
    knot.position.set(0, 0.425, 0.142);
    spine.add(knot);
    const tieBlade = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.21, 0.012), accentMat);
    tieBlade.position.set(0, 0.305, 0.144);
    tieBlade.rotation.x = -0.04;
    spine.add(tieBlade);
  } else if (outfit.style === 'saree_drape') {
    const pallu = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.46, 0.04), accentMat);
    pallu.position.set(-0.115, 0.32, 0.12);
    pallu.rotation.z = -0.34;
    spine.add(pallu);
  } else if (outfit.style === 'bandhgala') {
    const mandarin = new THREE.Mesh(new THREE.CylinderGeometry(0.089, 0.096, 0.056, 20), suitDarkMat);
    mandarin.position.set(0, 0.486, 0.008);
    spine.add(mandarin);
    for (let i = 0; i < 4; i++) {
      const btn = new THREE.Mesh(new THREE.SphereGeometry(0.0085, 8, 8), metalMat);
      btn.position.set(0, 0.41 - i * 0.058, 0.148);
      spine.add(btn);
    }
  } else if (outfit.style === 'hr_lanyard') {
    for (const side of [-1, 1] as const) {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.24, 0.006), accentMat);
      strap.position.set(side * 0.042, 0.35, 0.146);
      strap.rotation.z = side * 0.26;
      spine.add(strap);
    }
    const idCard = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.072, 0.006), shirtMat);
    idCard.position.set(0, 0.23, 0.155);
    spine.add(idCard);
  }

  // Pocket square / brooch / necklace accent
  if (outfit.accessory === 'pocket_square') {
    const ps = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.022, 0.01), accentMat);
    ps.position.set(0.115 * sW, 0.34, 0.138);
    ps.rotation.z = -0.14;
    spine.add(ps);
  } else if (outfit.accessory === 'brooch') {
    const br = new THREE.Mesh(new THREE.OctahedronGeometry(0.014, 0), metalMat);
    br.position.set(-0.088 * sW, 0.36, 0.148);
    spine.add(br);
  } else if (outfit.accessory === 'necklace') {
    const nk = new THREE.Mesh(new THREE.TorusGeometry(0.078, 0.0045, 8, 24, Math.PI), metalMat);
    nk.rotation.x = Math.PI * 0.42;
    nk.rotation.z = Math.PI;
    nk.position.set(0, 0.435, 0.085);
    spine.add(nk);
  }

  // ---- NECK & HEAD ----
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.072, 0.13, 20), skinShadowMat);
  neck.position.set(0, 0.52, 0.005);
  neck.castShadow = true;
  spine.add(neck);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.585, 0.012);
  headPivot.scale.setScalar(app.headScale);
  spine.add(headPivot);

  // Sculpted head cranium + slight tapered jaw
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.132, 32, 28), skinMat);
  head.position.set(0, 0.095, 0);
  head.scale.set(0.88, 1.07, 0.94);
  head.castShadow = true;
  head.receiveShadow = true;
  headPivot.add(head);

  // Soft chin contour
  const chin = new THREE.Mesh(new THREE.SphereGeometry(0.056, 18, 14), skinMat);
  chin.position.set(0, -0.002, 0.048);
  chin.scale.set(1.06, 0.72, 0.95);
  headPivot.add(chin);

  // Articulated Lower Jaw group for realistic lip-sync
  const jawPivot = new THREE.Group();
  jawPivot.position.set(0, 0.032, 0.068);
  headPivot.add(jawPivot);

  const lowerLipMat = new THREE.MeshStandardMaterial({ color: app.lipColor, roughness: 0.52, metalness: 0.02 });
  const innerMouthMat = new THREE.MeshBasicMaterial({ color: '#3B1818' });
  const teethMat = new THREE.MeshStandardMaterial({ color: '#F4F1EA', roughness: 0.35 });

  // Mouth cavity (visible when jaw opens)
  const mouthCavity = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.026, 0.016), innerMouthMat);
  mouthCavity.position.set(0, 0.026, 0.112);
  headPivot.add(mouthCavity);

  const upperTeeth = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.009, 0.012), teethMat);
  upperTeeth.position.set(0, 0.035, 0.115);
  headPivot.add(upperTeeth);

  const upperLip = new THREE.Mesh(new THREE.CapsuleGeometry(0.0075, 0.038, 6, 10), lowerLipMat);
  upperLip.rotation.z = Math.PI / 2;
  upperLip.position.set(0, 0.041, 0.12);
  headPivot.add(upperLip);

  const lowerLip = new THREE.Mesh(new THREE.CapsuleGeometry(0.0085, 0.034, 6, 10), lowerLipMat);
  lowerLip.rotation.z = Math.PI / 2;
  lowerLip.position.set(0, -0.002, 0.051);
  jawPivot.add(lowerLip);

  // Nose bridge & tip
  const nose = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.038, 6, 10), skinShadowMat);
  nose.position.set(0, 0.088, 0.122);
  nose.rotation.x = 0.2;
  headPivot.add(nose);
  const noseTip = new THREE.Mesh(new THREE.SphereGeometry(0.017, 12, 10), skinMat);
  noseTip.position.set(0, 0.068, 0.128);
  headPivot.add(noseTip);

  // Ears + optional earrings
  for (const side of [-1, 1] as const) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.026, 12, 10), skinShadowMat);
    ear.scale.set(0.45, 1.15, 0.78);
    ear.position.set(side * 0.118, 0.092, -0.004);
    headPivot.add(ear);
    if (app.earrings) {
      const eRing = new THREE.Mesh(new THREE.SphereGeometry(0.0085, 10, 10), metalMat);
      eRing.position.set(side * 0.122, 0.058, 0.004);
      headPivot.add(eRing);
    }
  }

  // Eyes (sclera, iris, pupil, glossy catchlight, upper eyelid for natural blinking!)
  const scleraMat = new THREE.MeshStandardMaterial({ color: '#F6F4EF', roughness: 0.16, metalness: 0.02 });
  const irisMat = new THREE.MeshStandardMaterial({ color: app.irisColor, roughness: 0.2 });
  const pupilMat = new THREE.MeshBasicMaterial({ color: '#0E0B0A' });
  const catchMat = new THREE.MeshBasicMaterial({ color: '#FFFFFF' });

  const eyelids: THREE.Mesh[] = [];
  const eyeBalls: THREE.Group[] = [];
  const brows: THREE.Mesh[] = [];

  for (const side of [-1, 1] as const) {
    const ex = side * 0.043;
    const ey = 0.115;
    const ez = 0.106;

    const eyeball = new THREE.Group();
    eyeball.position.set(ex, ey, ez);

    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.019, 16, 14), scleraMat);
    sclera.scale.set(1.12, 0.86, 0.72);
    eyeball.add(sclera);

    const iris = new THREE.Mesh(new THREE.CircleGeometry(0.0102, 16), irisMat);
    iris.position.set(0, 0, 0.014);
    eyeball.add(iris);

    const pupil = new THREE.Mesh(new THREE.CircleGeometry(0.0052, 14), pupilMat);
    pupil.position.set(0, 0, 0.0146);
    eyeball.add(pupil);

    const catchLight = new THREE.Mesh(new THREE.CircleGeometry(0.0024, 10), catchMat);
    catchLight.position.set(0.0038, 0.0038, 0.0152);
    eyeball.add(catchLight);

    headPivot.add(eyeball);
    eyeBalls.push(eyeball);

    // Upper eyelid flap (scales Y down smoothly to blink!)
    const lid = new THREE.Mesh(
      new THREE.SphereGeometry(0.0212, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.54),
      skinShadowMat
    );
    lid.position.set(ex, ey + 0.001, ez + 0.001);
    lid.scale.set(1.16, 0.92, 0.78);
    lid.rotation.x = -0.78; // open resting position
    headPivot.add(lid);
    eyelids.push(lid);

    // Expressive eyebrow
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.0095, 0.014), hairMat);
    brow.position.set(ex, ey + 0.032, ez + 0.012);
    brow.rotation.z = side * -0.06;
    headPivot.add(brow);
    brows.push(brow);
  }

  // Facial hair (subtle mustache / beard) & bindi
  if (app.mustache) {
    const mst = new THREE.Mesh(new THREE.CapsuleGeometry(0.0085, 0.044, 6, 10), hairMat);
    mst.rotation.z = Math.PI / 2;
    mst.position.set(0, 0.056, 0.122);
    headPivot.add(mst);
  }
  if (app.beard) {
    const brd = new THREE.Mesh(
      new THREE.SphereGeometry(0.088, 20, 14, 0, Math.PI * 2, Math.PI * 0.54, Math.PI * 0.46),
      hairMat
    );
    brd.position.set(0, 0.065, 0.022);
    brd.scale.set(1.06, 0.96, 1.08);
    headPivot.add(brd);
  }
  if (app.bindi) {
    const bindi = new THREE.Mesh(
      new THREE.CircleGeometry(0.0068, 12),
      new THREE.MeshBasicMaterial({ color: '#991B1B' })
    );
    bindi.position.set(0, 0.15, 0.118);
    headPivot.add(bindi);
  }

  // Glasses (optional per judge)
  if (app.glasses) {
    const frameMat = new THREE.MeshStandardMaterial({
      color: app.glassesColor || '#2B2F36',
      roughness: 0.3,
      metalness: 0.72,
    });
    const lensMat = new THREE.MeshPhysicalMaterial({
      color: '#EAF4FF',
      transparent: true,
      opacity: 0.16,
      roughness: 0.06,
      metalness: 0.05,
    });
    for (const side of [-1, 1] as const) {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.029, 0.0032, 8, 22), frameMat);
      rim.position.set(side * 0.043, 0.115, 0.13);
      rim.scale.set(1.1, 0.85, 1);
      headPivot.add(rim);

      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.027, 18), lensMat);
      lens.position.set(side * 0.043, 0.115, 0.131);
      lens.scale.set(1.1, 0.85, 1);
      headPivot.add(lens);

      const temple = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.004, 0.125), frameMat);
      temple.position.set(side * 0.088, 0.115, 0.068);
      temple.rotation.y = side * 0.18;
      headPivot.add(temple);
    }
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.004, 0.005), frameMat);
    bridge.position.set(0, 0.119, 0.131);
    headPivot.add(bridge);
  }

  // Hair / Turban geometry
  if (app.hairStyle === 'turban') {
    const turbMat = new THREE.MeshStandardMaterial({
      color: outfit.turbanColor || '#1E3A5F',
      roughness: 0.72,
      metalness: 0.04,
    });
    const base = new THREE.Mesh(new THREE.SphereGeometry(0.146, 26, 20), turbMat);
    base.position.set(0, 0.145, -0.004);
    base.scale.set(1.02, 0.9, 1.05);
    base.castShadow = true;
    headPivot.add(base);
    const peak = new THREE.Mesh(new THREE.TorusGeometry(0.122, 0.028, 12, 24), turbMat);
    peak.rotation.x = Math.PI * 0.42;
    peak.position.set(0, 0.155, 0.016);
    headPivot.add(peak);
  } else {
    // Full rounded hair cap seated snugly on the cranium with zero gap or floating blocks
    const hairCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.137, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.57),
      hairMat
    );
    hairCap.position.set(0, 0.102, -0.008);
    hairCap.scale.set(0.915, 1.07, 0.965);
    hairCap.rotation.x = -0.14;
    hairCap.castShadow = true;
    headPivot.add(hairCap);

    // Soft side temple taper connecting hair cap smoothly down toward the ears
    for (const side of [-1, 1] as const) {
      const sideburn = new THREE.Mesh(new THREE.CapsuleGeometry(0.015, 0.048, 6, 10), hairMat);
      sideburn.position.set(side * 0.109, 0.118, 0.016);
      sideburn.rotation.z = side * 0.08;
      sideburn.rotation.x = 0.08;
      headPivot.add(sideburn);
    }

    if (app.hairStyle === 'bun' || app.hairStyle === 'classic_bun') {
      const bun = new THREE.Mesh(new THREE.SphereGeometry(0.062, 18, 14), hairMat);
      bun.position.set(0, 0.105, -0.132);
      headPivot.add(bun);
    } else if (app.hairStyle === 'wavy' || app.hairStyle === 'bob') {
      // Smooth rounded rear hair volume instead of a flat rectangular block
      const backHair = new THREE.Mesh(new THREE.SphereGeometry(0.128, 24, 18), hairMat);
      backHair.scale.set(0.98, 1.08, 0.72);
      backHair.position.set(0, 0.055, -0.062);
      backHair.castShadow = true;
      headPivot.add(backHair);
    } else if (app.hairStyle === 'short' || app.hairStyle === 'parted_silver' || app.hairStyle === 'fade') {
      // Sculpted rounded front sweep tucked flush onto the hairline (no floating block!)
      const frontSweep = new THREE.Mesh(new THREE.SphereGeometry(0.086, 22, 16), hairMat);
      frontSweep.scale.set(1.16, 0.34, 0.78);
      frontSweep.position.set(0.008, 0.214, 0.022);
      frontSweep.rotation.x = 0.28;
      frontSweep.rotation.z = -0.07;
      frontSweep.castShadow = true;
      headPivot.add(frontSweep);
    }
  }

  // ---- ARTICULATED ARMS (clean Shoulder -> Elbow -> Wrist -> Hand hierarchy) ----
  function makeArm(side: -1 | 1): ArmPivot {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.245 * sW, 0.415, 0.015);
    spine.add(shoulder);

    // Shoulder joint ball (zero gaps during any rotation!)
    const sBall = new THREE.Mesh(new THREE.SphereGeometry(0.072, 16, 14), suitMat);
    shoulder.add(sBall);

    // Upper arm sleeve
    const upper = makeRoundedArmSegment(0.27, 0.068, 0.056, suitMat);
    shoulder.add(upper);

    // Elbow pivot
    const elbow = new THREE.Group();
    elbow.position.set(0, -0.27, 0);
    shoulder.add(elbow);

    const eBall = new THREE.Mesh(new THREE.SphereGeometry(0.056, 14, 12), suitMat);
    elbow.add(eBall);

    // Forearm sleeve
    const fore = makeRoundedArmSegment(0.24, 0.055, 0.044, suitMat);
    elbow.add(fore);

    // Wrist & hand
    const wrist = new THREE.Group();
    wrist.position.set(0, -0.24, 0);
    elbow.add(wrist);

    const hand = createSculptedHand(skinMat, shirtMat, side);
    wrist.add(hand);

    return { shoulder, elbow, wrist, hand };
  }

  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);

  // Subtle brass fountain pen attached in right hand (shown during writing)
  const pen = new THREE.Group();
  const penBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0055, 0.0045, 0.145, 8),
    new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.25, metalness: 0.6 })
  );
  penBody.rotation.x = Math.PI * 0.35;
  pen.add(penBody);
  const penTip = new THREE.Mesh(new THREE.ConeGeometry(0.005, 0.018, 8), metalMat);
  penTip.position.set(0, 0.036, 0.072);
  penTip.rotation.x = Math.PI * 0.85;
  pen.add(penTip);
  pen.position.set(0, -0.065, 0.025);
  pen.visible = false;
  rightArm.hand.add(pen);

  // Hand-held glass copy for sipping animation
  const heldGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.034, 0.027, 0.095, 16),
    new THREE.MeshPhysicalMaterial({
      color: '#D8F1FF',
      transparent: true,
      opacity: 0.62,
      roughness: 0.08,
      metalness: 0.05,
    })
  );
  heldGlass.position.set(0, -0.07, 0.048);
  heldGlass.rotation.x = -Math.PI * 0.32;
  heldGlass.visible = false;
  rightArm.hand.add(heldGlass);

  // Animation state (smoothed with THREE.MathUtils.damp — zero jitter!)
  let blinkTimer = 3.2;
  let blinkAmount = 0;
  let nextBlinkIn = 3.6;
  let deskGlassRef: THREE.Object3D | null = null;
  let sipCycle = 0;

  function setDeskGlassRef(glass: THREE.Object3D | null) {
    deskGlassRef = glass;
  }

  function update(
    dt: number,
    elapsed: number,
    activity: AvatarActivity,
    emotion: AvatarEmotion,
    viseme: Viseme,
    micLevel: number,
    reducedMotion: boolean
  ) {
    const safeDt = Math.min(0.08, Math.max(0.001, dt));
    const motionScale = reducedMotion ? 0.18 : 1.0;

    // --- 1. Breathing & subtle posture ---
    const breath = Math.sin(elapsed * 1.45) * 0.008 * motionScale;
    const targetSpineX = activity === 'listening' ? 0.075 : activity === 'writing' ? 0.14 : 0.015;
    const targetSpineY = Math.sin(elapsed * 0.35) * 0.025 * motionScale;
    spine.position.y = THREE.MathUtils.damp(spine.position.y, breath, 6, safeDt);
    spine.rotation.x = THREE.MathUtils.damp(spine.rotation.x, targetSpineX, 4.5, safeDt);
    spine.rotation.y = THREE.MathUtils.damp(spine.rotation.y, targetSpineY, 3.5, safeDt);

    // --- 2. Natural head nod / tilt ---
    let hX = Math.sin(elapsed * 0.65) * 0.018 * motionScale;
    let hY = Math.sin(elapsed * 0.48) * 0.045 * motionScale;
    let hZ = Math.cos(elapsed * 0.41) * 0.022 * motionScale;

    if (activity === 'listening') {
      const nodBoost = micLevel > 0.18 ? Math.sin(elapsed * 4.4) * 0.075 : Math.sin(elapsed * 1.7) * 0.032;
      hX = nodBoost * motionScale;
      hZ = 0.028;
    } else if (activity === 'thinking') {
      hX = -0.05;
      hY = 0.085;
      hZ = -0.07;
    } else if (activity === 'speaking') {
      hX = Math.sin(elapsed * 2.5) * 0.042 * motionScale;
      hY = Math.sin(elapsed * 1.35) * 0.068 * motionScale;
      hZ = Math.sin(elapsed * 1.8) * 0.03 * motionScale;
    } else if (activity === 'writing') {
      hX = 0.24;
      hY = -0.08;
    } else if (activity === 'sipping') {
      hX = -0.14;
    }

    if (emotion === 'pleased' || emotion === 'happy') hZ += 0.025;
    headPivot.rotation.x = THREE.MathUtils.damp(headPivot.rotation.x, hX, 6, safeDt);
    headPivot.rotation.y = THREE.MathUtils.damp(headPivot.rotation.y, hY, 5, safeDt);
    headPivot.rotation.z = THREE.MathUtils.damp(headPivot.rotation.z, hZ, 5, safeDt);

    // --- 3. Eyebrows & subtle eye gaze ---
    let browLift = 0;
    if (emotion === 'interested' || emotion === 'encouraging') browLift = 0.008;
    else if (emotion === 'pleased' || emotion === 'happy') browLift = 0.006;
    else if (emotion === 'thoughtful') browLift = -0.005;
    else if (activity === 'speaking') browLift = Math.sin(elapsed * 3.1) * 0.005 * motionScale;

    for (let i = 0; i < 2; i++) {
      brows[i].position.y = THREE.MathUtils.damp(brows[i].position.y, 0.147 + browLift, 8, safeDt);
      const side = i === 0 ? -1 : 1;
      const gazeX = activity === 'thinking' ? 0.003 : Math.sin(elapsed * 0.7) * 0.0014 * motionScale;
      const gazeY = activity === 'thinking' ? 0.003 : activity === 'writing' ? -0.004 : 0;
      eyeBalls[i].position.x = THREE.MathUtils.damp(eyeBalls[i].position.x, side * 0.043 + gazeX, 7, safeDt);
      eyeBalls[i].position.y = THREE.MathUtils.damp(eyeBalls[i].position.y, 0.115 + gazeY, 7, safeDt);
    }

    // --- 4. Natural eye blinks (every 3.0–5.8s) ---
    blinkTimer -= safeDt;
    if (blinkTimer <= 0) {
      blinkAmount = 1;
      nextBlinkIn = 3.1 + ((Math.sin(elapsed * 13.7) * 0.5 + 0.5) * 2.6);
      blinkTimer = nextBlinkIn;
    } else {
      blinkAmount = THREE.MathUtils.damp(blinkAmount, 0, 18, safeDt);
    }
    const lidRotX = THREE.MathUtils.lerp(-0.78, 0.25, blinkAmount);
    for (const lid of eyelids) lid.rotation.x = lidRotX;

    // --- 5. Smooth Viseme Lip-Sync & Jaw ---
    let jawOpen = 0;
    let mouthScaleX = 1.0;
    if (activity === 'speaking') {
      switch (viseme) {
        case 'aa':
          jawOpen = 0.018;
          mouthScaleX = 1.05;
          break;
        case 'ee':
          jawOpen = 0.011;
          mouthScaleX = 1.18;
          break;
        case 'oo':
        case 'uu':
          jawOpen = 0.013;
          mouthScaleX = 0.78;
          break;
        case 'fv':
        case 'th':
          jawOpen = 0.007;
          mouthScaleX = 1.0;
          break;
        case 'mbp':
          jawOpen = 0.001;
          mouthScaleX = 0.94;
          break;
        default:
          jawOpen = (0.004 + Math.abs(Math.sin(elapsed * 8.4)) * 0.008) * motionScale;
          mouthScaleX = 1.02;
          break;
      }
    }
    jawPivot.position.y = THREE.MathUtils.damp(jawPivot.position.y, 0.032 - jawOpen, 22, safeDt);
    mouthCavity.scale.y = THREE.MathUtils.damp(mouthCavity.scale.y, 0.15 + jawOpen * 52, 22, safeDt);
    mouthCavity.scale.x = THREE.MathUtils.damp(mouthCavity.scale.x, mouthScaleX, 16, safeDt);
    upperLip.scale.y = THREE.MathUtils.damp(
      upperLip.scale.y,
      emotion === 'pleased' || emotion === 'happy' ? 1.12 : 1.0,
      8,
      safeDt
    );

    // --- 6. Smooth Anatomically Grounded Arm Gestures (NEVER twisted/irregular!) ---
    // Resting targets: arms relaxed at desk height, hands facing gently forward/inward
    let lSx = -0.58, lSy = 0.14, lSz = 0.18;
    let lEx = -1.12, lEy = 0.0, lEz = 0.28;
    let lWx = 0.1, lWz = -0.1;

    let rSx = -0.58, rSy = -0.14, rSz = -0.18;
    let rEx = -1.12, rEy = 0.0, rEz = -0.28;
    let rWx = 0.1, rWz = 0.1;

    pen.visible = false;
    heldGlass.visible = false;
    if (deskGlassRef) deskGlassRef.visible = true;

    if (activity === 'speaking') {
      const waveA = Math.sin(elapsed * 2.15) * motionScale;
      const waveB = Math.cos(elapsed * 1.65) * motionScale;
      lSx = -0.68 + waveA * 0.14;
      lSz = 0.22 + waveB * 0.06;
      lEx = -1.28 + waveA * 0.18;
      lEz = 0.36;
      lWx = -0.18 + waveB * 0.1;

      rSx = -0.72 - waveA * 0.16;
      rSz = -0.24 + waveA * 0.06;
      rEx = -1.32 - waveB * 0.2;
      rEz = -0.34;
      rWx = -0.22 - waveA * 0.12;
    } else if (activity === 'listening') {
      // Calm, attentive hands folded gently on desk
      lSx = -0.64; lEx = -1.06; lEz = 0.38;
      rSx = -0.64; rEx = -1.06; rEz = -0.38;
    } else if (activity === 'thinking') {
      // Right hand raised gracefully near chin level
      rSx = -1.18; rSy = -0.18; rSz = -0.14;
      rEx = -1.86; rEz = -0.32;
      rWx = -0.24;
      lSx = -0.62; lEx = -1.08; lEz = 0.34;
    } else if (activity === 'writing') {
      pen.visible = true;
      const scribble = Math.sin(elapsed * 9.5) * 0.035 * motionScale;
      rSx = -0.76; rEx = -0.96 + scribble; rEz = -0.24 + scribble;
      rWx = 0.28;
      lSx = -0.62; lEx = -1.02; lEz = 0.36;
    } else if (activity === 'sipping') {
      sipCycle += safeDt;
      const lift = Math.min(1, Math.sin(Math.min(Math.PI, sipCycle * 1.4)) * 1.15);
      heldGlass.visible = lift > 0.15;
      if (deskGlassRef) deskGlassRef.visible = !heldGlass.visible;
      rSx = THREE.MathUtils.lerp(-0.58, -1.24, lift);
      rEx = THREE.MathUtils.lerp(-1.12, -1.92, lift);
      rEz = -0.2;
      rWx = THREE.MathUtils.lerp(0.1, -0.38, lift);
    } else {
      sipCycle = 0;
    }

    const armLambda = 6.5;
    leftArm.shoulder.rotation.x = THREE.MathUtils.damp(leftArm.shoulder.rotation.x, lSx, armLambda, safeDt);
    leftArm.shoulder.rotation.y = THREE.MathUtils.damp(leftArm.shoulder.rotation.y, lSy, armLambda, safeDt);
    leftArm.shoulder.rotation.z = THREE.MathUtils.damp(leftArm.shoulder.rotation.z, lSz, armLambda, safeDt);
    leftArm.elbow.rotation.x = THREE.MathUtils.damp(leftArm.elbow.rotation.x, lEx, armLambda, safeDt);
    leftArm.elbow.rotation.y = THREE.MathUtils.damp(leftArm.elbow.rotation.y, lEy, armLambda, safeDt);
    leftArm.elbow.rotation.z = THREE.MathUtils.damp(leftArm.elbow.rotation.z, lEz, armLambda, safeDt);
    leftArm.wrist.rotation.x = THREE.MathUtils.damp(leftArm.wrist.rotation.x, lWx, armLambda, safeDt);
    leftArm.wrist.rotation.z = THREE.MathUtils.damp(leftArm.wrist.rotation.z, lWz, armLambda, safeDt);

    rightArm.shoulder.rotation.x = THREE.MathUtils.damp(rightArm.shoulder.rotation.x, rSx, armLambda, safeDt);
    rightArm.shoulder.rotation.y = THREE.MathUtils.damp(rightArm.shoulder.rotation.y, rSy, armLambda, safeDt);
    rightArm.shoulder.rotation.z = THREE.MathUtils.damp(rightArm.shoulder.rotation.z, rSz, armLambda, safeDt);
    rightArm.elbow.rotation.x = THREE.MathUtils.damp(rightArm.elbow.rotation.x, rEx, armLambda, safeDt);
    rightArm.elbow.rotation.y = THREE.MathUtils.damp(rightArm.elbow.rotation.y, rEy, armLambda, safeDt);
    rightArm.elbow.rotation.z = THREE.MathUtils.damp(rightArm.elbow.rotation.z, rEz, armLambda, safeDt);
    rightArm.wrist.rotation.x = THREE.MathUtils.damp(rightArm.wrist.rotation.x, rWx, armLambda, safeDt);
    rightArm.wrist.rotation.z = THREE.MathUtils.damp(rightArm.wrist.rotation.z, rWz, armLambda, safeDt);
  }

  return { root, update, setDeskGlassRef };
}
