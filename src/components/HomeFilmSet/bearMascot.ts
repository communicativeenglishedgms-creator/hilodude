import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { FilmSetTextures } from './textures';

export interface BearRigController {
  root: THREE.Group;
  update: (
    time: number,
    dt: number,
    pointerX: number,
    pointerY: number,
    talkingAmount: number,
    reducedMotion: boolean
  ) => void;
  setCustomGlb: (glbRoot: THREE.Group, animations: THREE.AnimationClip[]) => void;
  dispose: () => void;
}

/**
 * Smooth high-poly rounded bear mascot modeled directly after /public/og-image.jpg:
 * warm caramel fur with plush sheen + normal detail, cream belly & muzzle, glossy eyes
 * with animated eyelids, curved brows, talking mouth, waving left arm with paw pads,
 * grounded legs, and an optional skeletal GLB swap hook.
 */
export function createBearMascot(textures: FilmSetTextures): BearRigController {
  const root = new THREE.Group();
  root.name = 'HiloBearMascot';

  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // PBR plush fur materials with sheen for soft golden-hour velvet rim glow
  const furMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: textures.furBrown.map,
      normalMap: textures.furBrown.normalMap,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughnessMap: textures.furBrown.roughnessMap,
      roughness: 0.9,
      metalness: 0.0,
      sheen: 0.95,
      sheenRoughness: 0.68,
      sheenColor: new THREE.Color(0xffe1b0),
    })
  );

  const furDarkMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x9b6640,
      map: textures.furBrown.map,
      normalMap: textures.furBrown.normalMap,
      normalScale: new THREE.Vector2(0.5, 0.5),
      roughnessMap: textures.furBrown.roughnessMap,
      roughness: 0.92,
      metalness: 0.0,
      sheen: 0.8,
      sheenRoughness: 0.72,
      sheenColor: new THREE.Color(0xffd79e),
    })
  );

  const creamMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: textures.furCream.map,
      normalMap: textures.furCream.normalMap,
      normalScale: new THREE.Vector2(0.38, 0.38),
      roughnessMap: textures.furCream.roughnessMap,
      roughness: 0.88,
      metalness: 0.0,
      sheen: 0.88,
      sheenRoughness: 0.74,
      sheenColor: new THREE.Color(0xfff4df),
    })
  );

  const noseMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x3a241b,
      roughness: 0.22,
      metalness: 0.0,
      clearcoat: 0.95,
      clearcoatRoughness: 0.14,
    })
  );

  const eyeMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x160f0b,
      roughness: 0.06,
      metalness: 0.04,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
    })
  );

  const eyeSpecMat = track(
    new THREE.MeshBasicMaterial({ color: 0xffffff })
  );

  const browMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x4b2f1f,
      roughness: 0.86,
      metalness: 0.0,
      sheen: 0.5,
    })
  );

  const mouthInnerMat = track(
    new THREE.MeshStandardMaterial({ color: 0x481a18, roughness: 0.72 })
  );

  const tongueMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xd96e72,
      roughness: 0.38,
      clearcoat: 0.45,
      clearcoatRoughness: 0.3,
    })
  );

  const pawPadMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xdcb498,
      roughness: 0.72,
      sheen: 0.35,
    })
  );

  const proceduralGroup = new THREE.Group();
  root.add(proceduralGroup);

  const enableShadow = (m: THREE.Mesh) => {
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  };

  // --- Rounded Legs & Feet grounded solidly at y = 0 ---
  const footGeo = track(new THREE.SphereGeometry(0.26, 28, 20));
  footGeo.scale(1.0, 0.58, 1.32);

  const legGeo = track(new THREE.CapsuleGeometry(0.21, 0.36, 14, 24));

  [-0.31, 0.31].forEach((sideX) => {
    const leg = enableShadow(new THREE.Mesh(legGeo, furMat));
    leg.position.set(sideX, 0.39, 0);
    proceduralGroup.add(leg);

    const foot = enableShadow(new THREE.Mesh(footGeo, furMat));
    foot.position.set(sideX, 0.145, 0.11);
    proceduralGroup.add(foot);
  });

  // --- Breathing Spine & Rounded Chubby Torso ---
  const spineGroup = new THREE.Group();
  spineGroup.position.set(0, 0.56, 0);
  proceduralGroup.add(spineGroup);

  const torsoGeo = track(new THREE.SphereGeometry(0.66, 40, 32));
  torsoGeo.scale(0.98, 1.12, 0.88);
  const torso = enableShadow(new THREE.Mesh(torsoGeo, furMat));
  torso.position.set(0, 0.56, 0);
  spineGroup.add(torso);

  // Soft cream belly oval patch nestled smoothly in front
  const bellyGeo = track(new THREE.SphereGeometry(0.49, 36, 28));
  bellyGeo.scale(0.92, 1.08, 0.42);
  const belly = enableShadow(new THREE.Mesh(bellyGeo, creamMat));
  belly.position.set(0, 0.49, 0.415);
  spineGroup.add(belly);

  // Little round tail at the back
  const tailGeo = track(new THREE.SphereGeometry(0.18, 20, 16));
  const tail = enableShadow(new THREE.Mesh(tailGeo, furDarkMat));
  tail.position.set(0, 0.28, -0.57);
  spineGroup.add(tail);

  // Soft neck bridge connecting torso cleanly to head
  const neckGeo = track(new THREE.CylinderGeometry(0.36, 0.42, 0.3, 28));
  const neck = enableShadow(new THREE.Mesh(neckGeo, furMat));
  neck.position.set(0, 1.18, 0.01);
  spineGroup.add(neck);

  // --- Left Arm (Bear's left = +X side, raised waving warmly with paw pads!) ---
  const leftShoulder = new THREE.Group();
  leftShoulder.position.set(0.56, 0.96, 0.04);
  spineGroup.add(leftShoulder);

  const upperArmGeo = track(new THREE.CapsuleGeometry(0.175, 0.38, 14, 24));
  const leftUpperArm = enableShadow(new THREE.Mesh(upperArmGeo, furMat));
  leftUpperArm.position.set(0.16, -0.22, 0.02);
  leftUpperArm.rotation.z = 0.55;
  leftShoulder.add(leftUpperArm);

  const leftForearm = new THREE.Group();
  leftForearm.position.set(0.32, -0.42, 0.04);
  leftShoulder.add(leftForearm);

  const forearmGeo = track(new THREE.CapsuleGeometry(0.155, 0.34, 14, 24));
  const leftForeMesh = enableShadow(new THREE.Mesh(forearmGeo, furMat));
  leftForeMesh.position.set(0.18, 0.22, 0.05);
  leftForeMesh.rotation.z = -0.68;
  leftForearm.add(leftForeMesh);

  const pawGeo = track(new THREE.SphereGeometry(0.19, 24, 18));
  pawGeo.scale(0.95, 1.02, 0.62);
  const leftPaw = enableShadow(new THREE.Mesh(pawGeo, furMat));
  leftPaw.position.set(0.34, 0.42, 0.09);
  leftPaw.rotation.z = -0.45;
  leftForearm.add(leftPaw);

  // Cute cream paw pad & 3 toe beans facing camera
  const mainPadGeo = track(new THREE.SphereGeometry(0.088, 18, 14));
  mainPadGeo.scale(1.05, 0.88, 0.32);
  const leftMainPad = new THREE.Mesh(mainPadGeo, pawPadMat);
  leftMainPad.position.set(0.34, 0.4, 0.19);
  leftForearm.add(leftMainPad);

  const toeGeo = track(new THREE.SphereGeometry(0.036, 12, 10));
  toeGeo.scale(1, 1, 0.5);
  [
    [-0.075, 0.095],
    [0, 0.125],
    [0.075, 0.095],
  ].forEach(([tx, ty]) => {
    const toe = new THREE.Mesh(toeGeo, pawPadMat);
    toe.position.set(0.34 + tx, 0.4 + ty, 0.195);
    leftForearm.add(toe);
  });

  // --- Right Arm (Relaxed gently beside the body / microphone) ---
  const rightShoulder = new THREE.Group();
  rightShoulder.position.set(-0.56, 0.96, 0.04);
  spineGroup.add(rightShoulder);

  const rightArmMesh = enableShadow(new THREE.Mesh(track(new THREE.CapsuleGeometry(0.17, 0.58, 14, 24)), furMat));
  rightArmMesh.position.set(-0.14, -0.34, 0.04);
  rightArmMesh.rotation.z = -0.24;
  rightShoulder.add(rightArmMesh);

  const rightPaw = enableShadow(new THREE.Mesh(pawGeo, furMat));
  rightPaw.position.set(-0.22, -0.68, 0.08);
  rightPaw.rotation.z = -0.18;
  rightShoulder.add(rightPaw);

  // --- Head Group (follows pointer smoothly!) ---
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.56, 0.04);
  spineGroup.add(headGroup);

  const headGeo = track(new THREE.SphereGeometry(0.6, 44, 34));
  headGeo.scale(1.12, 0.98, 1.0);
  const headMesh = enableShadow(new THREE.Mesh(headGeo, furMat));
  headGroup.add(headMesh);

  // Soft cheek puffs for friendly film silhouette
  const cheekGeo = track(new THREE.SphereGeometry(0.28, 24, 18));
  cheekGeo.scale(1.1, 0.85, 0.72);
  [-0.4, 0.4].forEach((cx) => {
    const cheek = enableShadow(new THREE.Mesh(cheekGeo, furMat));
    cheek.position.set(cx, -0.13, 0.28);
    headGroup.add(cheek);
  });

  // Tuft on top of head matching og-image mascot
  const tuftGeo = track(new THREE.ConeGeometry(0.11, 0.22, 16));
  const tuft = enableShadow(new THREE.Mesh(tuftGeo, furDarkMat));
  tuft.position.set(0.06, 0.59, 0.08);
  tuft.rotation.z = -0.36;
  tuft.rotation.x = 0.2;
  headGroup.add(tuft);

  // Ears with cream inner discs
  const earOuterGeo = track(new THREE.SphereGeometry(0.23, 28, 22));
  earOuterGeo.scale(1.0, 1.04, 0.62);
  const earInnerGeo = track(new THREE.SphereGeometry(0.135, 22, 16));
  earInnerGeo.scale(1.0, 1.02, 0.42);
  [-0.49, 0.49].forEach((ex) => {
    const ear = enableShadow(new THREE.Mesh(earOuterGeo, furMat));
    ear.position.set(ex, 0.44, -0.02);
    ear.rotation.z = ex < 0 ? 0.34 : -0.34;
    headGroup.add(ear);

    const earIn = new THREE.Mesh(earInnerGeo, creamMat);
    earIn.position.set(ex * 0.99, 0.43, 0.09);
    earIn.rotation.z = ex < 0 ? 0.34 : -0.34;
    headGroup.add(earIn);
  });

  // Cream muzzle
  const muzzleGeo = track(new THREE.SphereGeometry(0.32, 34, 24));
  muzzleGeo.scale(1.16, 0.86, 0.86);
  const muzzle = enableShadow(new THREE.Mesh(muzzleGeo, creamMat));
  muzzle.position.set(0, -0.14, 0.42);
  headGroup.add(muzzle);

  // Glossy dark rounded triangular nose
  const noseGeo = track(new THREE.SphereGeometry(0.115, 26, 20));
  noseGeo.scale(1.25, 0.86, 0.92);
  const nose = enableShadow(new THREE.Mesh(noseGeo, noseMat));
  nose.position.set(0, -0.03, 0.68);
  headGroup.add(nose);

  // Glossy eyes with specular specks & smooth blinking eyelids
  const eyeGeo = track(new THREE.SphereGeometry(0.088, 22, 18));
  const specGeo = track(new THREE.SphereGeometry(0.024, 12, 10));
  const specSmallGeo = track(new THREE.SphereGeometry(0.012, 10, 8));
  const eyelidGeo = track(new THREE.SphereGeometry(0.098, 20, 14));
  eyelidGeo.scale(1.06, 0.98, 0.98);

  const eyelids: THREE.Mesh[] = [];
  [-0.25, 0.25].forEach((ex) => {
    const eye = new THREE.Mesh(eyeGeo, eyeMat);
    eye.position.set(ex, 0.14, 0.505);
    headGroup.add(eye);

    const spec = new THREE.Mesh(specGeo, eyeSpecMat);
    spec.position.set(ex - 0.028, 0.172, 0.585);
    headGroup.add(spec);

    const spec2 = new THREE.Mesh(specSmallGeo, eyeSpecMat);
    spec2.position.set(ex + 0.028, 0.115, 0.582);
    headGroup.add(spec2);

    const lid = new THREE.Mesh(eyelidGeo, furMat);
    lid.position.set(ex, 0.14, 0.508);
    lid.scale.y = 0.01;
    lid.visible = false;
    headGroup.add(lid);
    eyelids.push(lid);
  });

  // Curved expressive eyebrows
  const browCurveL = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.34, 0.28, 0.46),
    new THREE.Vector3(-0.25, 0.32, 0.50),
    new THREE.Vector3(-0.16, 0.295, 0.505),
  ]);
  const browCurveR = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.16, 0.295, 0.505),
    new THREE.Vector3(0.25, 0.32, 0.50),
    new THREE.Vector3(0.34, 0.28, 0.46),
  ]);
  const browL = new THREE.Mesh(track(new THREE.TubeGeometry(browCurveL, 12, 0.026, 10, false)), browMat);
  const browR = new THREE.Mesh(track(new THREE.TubeGeometry(browCurveR, 12, 0.026, 10, false)), browMat);
  headGroup.add(browL, browR);

  // Expressive smiling talking mouth cavity + pink tongue
  const mouthGroup = new THREE.Group();
  mouthGroup.position.set(0, -0.225, 0.605);
  headGroup.add(mouthGroup);

  const mouthGeo = track(new THREE.SphereGeometry(0.14, 22, 16));
  mouthGeo.scale(1.18, 0.62, 0.35);
  const mouthCavity = new THREE.Mesh(mouthGeo, mouthInnerMat);
  mouthGroup.add(mouthCavity);

  const tongueGeo = track(new THREE.SphereGeometry(0.088, 18, 12));
  tongueGeo.scale(1.15, 0.58, 0.42);
  const tongue = new THREE.Mesh(tongueGeo, tongueMat);
  tongue.position.set(0, -0.045, 0.024);
  mouthGroup.add(tongue);

  // Friendly resting smile ridge above mouth
  const smileCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.175, 0.04, 0.025),
    new THREE.Vector3(-0.085, -0.015, 0.062),
    new THREE.Vector3(0, -0.025, 0.072),
    new THREE.Vector3(0.085, -0.015, 0.062),
    new THREE.Vector3(0.175, 0.04, 0.025),
  ]);
  const smileRim = new THREE.Mesh(track(new THREE.TubeGeometry(smileCurve, 16, 0.018, 10, false)), browMat);
  mouthGroup.add(smileRim);

  // Optional rigged GLB swap state
  let customGlb: THREE.Group | null = null;
  let mixer: THREE.AnimationMixer | null = null;
  let hasWaveClip = false;
  let headBone: THREE.Object3D | null = null;
  let waveBone: THREE.Object3D | null = null;
  let blinkMorphMesh: THREE.Mesh | null = null;
  let blinkMorphIndex = -1;
  let talkMorphMesh: THREE.Mesh | null = null;
  let talkMorphIndex = -1;

  // Animation state
  let nextBlinkAt = 2.6;
  let blinkProgress = 0;
  let smoothHeadX = 0;
  let smoothHeadY = 0;
  let smoothTalk = 0;

  function setCustomGlb(glbRoot: THREE.Group, animations: THREE.AnimationClip[]) {
    if (customGlb) {
      root.remove(customGlb);
    }
    proceduralGroup.visible = false;

    // Fit nicely onto bear's grounded scale & spot
    const box = new THREE.Box3().setFromObject(glbRoot);
    const size = box.getSize(new THREE.Vector3());
    const maxH = Math.max(0.001, size.y);
    const scale = 2.25 / maxH;
    glbRoot.scale.setScalar(scale);
    box.setFromObject(glbRoot);
    const center = box.getCenter(new THREE.Vector3());
    glbRoot.position.set(-center.x, -box.min.y, -center.z);

    headBone = null;
    waveBone = null;
    blinkMorphMesh = null;
    blinkMorphIndex = -1;
    talkMorphMesh = null;
    talkMorphIndex = -1;

    glbRoot.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        const dict = mesh.morphTargetDictionary;
        if (dict) {
          for (const key of Object.keys(dict)) {
            if (/blink|eyeblink/i.test(key) && blinkMorphIndex === -1) {
              blinkMorphMesh = mesh;
              blinkMorphIndex = dict[key];
            }
            if (/mouth|jaw|talk|viseme_aa|open/i.test(key) && talkMorphIndex === -1) {
              talkMorphMesh = mesh;
              talkMorphIndex = dict[key];
            }
          }
        }
      }
      if (/^head$/i.test(child.name) || /head_?bone/i.test(child.name)) headBone = child;
      if (/left.*arm|upperarm.*l|arm.*l/i.test(child.name)) waveBone = child;
    });

    root.add(glbRoot);
    customGlb = glbRoot;

    mixer = animations.length > 0 ? new THREE.AnimationMixer(glbRoot) : null;
    hasWaveClip = false;
    if (mixer) {
      const idleClip =
        animations.find((c) => /idle|breath/i.test(c.name)) || animations[0];
      if (idleClip) mixer.clipAction(idleClip).play();
      const waveClip = animations.find((c) => /wave|greet/i.test(c.name));
      if (waveClip && waveClip !== idleClip) {
        hasWaveClip = true;
        const action = mixer.clipAction(waveClip);
        action.setEffectiveWeight(0.55);
        action.play();
      }
    }
  }

  function update(
    time: number,
    dt: number,
    pointerX: number,
    pointerY: number,
    talkingAmount: number,
    reducedMotion: boolean
  ) {
    // Pointer-following head damping
    const targetX = reducedMotion ? 0 : THREE.MathUtils.clamp(pointerX, -1, 1);
    const targetY = reducedMotion ? 0 : THREE.MathUtils.clamp(pointerY, -1, 1);
    smoothHeadX = THREE.MathUtils.damp(smoothHeadX, targetX, 5.2, dt);
    smoothHeadY = THREE.MathUtils.damp(smoothHeadY, targetY, 5.2, dt);
    smoothTalk = THREE.MathUtils.damp(smoothTalk, talkingAmount, 10, dt);

    // Natural blinking pulse
    let lidAmount = 0;
    if (!reducedMotion) {
      if (time >= nextBlinkAt) {
        blinkProgress = 0.001;
        nextBlinkAt = time + 2.9 + Math.sin(time * 1.7) * 1.1 + 1.1;
      }
      if (blinkProgress > 0) {
        blinkProgress += dt * 7.2;
        if (blinkProgress >= Math.PI) {
          blinkProgress = 0;
          lidAmount = 0;
        } else {
          lidAmount = Math.sin(blinkProgress);
        }
      }
    }

    if (customGlb) {
      if (mixer && !reducedMotion) mixer.update(dt);
      if (headBone) {
        headBone.rotation.y = smoothHeadX * 0.28;
        headBone.rotation.x = smoothHeadY * 0.14;
      }
      if (waveBone && !reducedMotion && !hasWaveClip) {
        waveBone.rotation.z = 0.8 + Math.sin(time * 3.1) * 0.22;
      }
      if (blinkMorphMesh?.morphTargetInfluences && blinkMorphIndex >= 0) {
        blinkMorphMesh.morphTargetInfluences[blinkMorphIndex] = lidAmount;
      }
      if (talkMorphMesh?.morphTargetInfluences && talkMorphIndex >= 0) {
        const talkOsc = reducedMotion ? 0 : (Math.sin(time * 13) * 0.5 + 0.5) * smoothTalk;
        talkMorphMesh.morphTargetInfluences[talkMorphIndex] = talkOsc;
      }
      return;
    }

    // Procedural bear animation: idle breathing, blinking, waving, head follow, talking
    const breath = reducedMotion ? 0 : Math.sin(time * 1.85);
    spineGroup.scale.set(1 + breath * 0.012, 1 + breath * 0.018, 1 + breath * 0.016);
    spineGroup.position.y = 0.56 + breath * 0.015;

    // Gentle friendly head turn + nod
    headGroup.rotation.y = smoothHeadX * 0.34 + (reducedMotion ? 0 : Math.sin(time * 0.9) * 0.045);
    headGroup.rotation.x = smoothHeadY * 0.16 + (reducedMotion ? 0 : Math.sin(time * 1.4) * 0.025);
    headGroup.rotation.z = -smoothHeadX * 0.06;

    // Blink eyelids
    eyelids.forEach((lid) => {
      lid.visible = lidAmount > 0.06;
      lid.scale.y = Math.max(0.01, lidAmount);
    });

    // Subtle happy eyebrow lift while waving or speaking
    const browLift = 0.015 * smoothTalk + (reducedMotion ? 0 : Math.sin(time * 1.6) * 0.008);
    browL.position.y = browLift;
    browR.position.y = browLift;

    // Talking mouth animation
    const talkCycle = reducedMotion
      ? 0
      : (Math.sin(time * 11.5) * 0.5 + 0.5) * (0.25 + 0.75 * smoothTalk);
    mouthGroup.scale.y = 0.78 + talkCycle * 0.65;
    mouthCavity.visible = true;

    // Friendly left-arm wave (smooth raised arm swaying warmly!)
    const waveAngle = reducedMotion ? 0 : Math.sin(time * 3.1) * 0.24;
    leftShoulder.rotation.z = 2.02 + waveAngle * 0.35;
    leftShoulder.rotation.x = 0.16 + (reducedMotion ? 0 : Math.sin(time * 1.5) * 0.06);
    leftForearm.rotation.z = -0.35 + waveAngle;

    // Slight counter-sway on right arm
    rightShoulder.rotation.z = reducedMotion ? 0 : Math.sin(time * 1.85) * 0.045;
  }

  function dispose() {
    if (mixer) {
      mixer.stopAllAction();
      mixer = null;
    }
    disposables.forEach((d) => d.dispose());
  }

  return { root, update, setCustomGlb, dispose };
}

export function loadGlbFile(file: File): Promise<{ scene: THREE.Group; animations: THREE.AnimationClip[] }> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const loader = new GLTFLoader();
    loader.load(
      url,
      (gltf) => {
        URL.revokeObjectURL(url);
        resolve({ scene: gltf.scene, animations: gltf.animations || [] });
      },
      undefined,
      (err) => {
        URL.revokeObjectURL(url);
        reject(err);
      }
    );
  });
}
