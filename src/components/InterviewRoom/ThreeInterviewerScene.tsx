import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { AvatarActivity, AvatarEmotion, JudgeId, Viseme } from '@/src/types';
import {
  createCertificateTexture,
  createClockDialTexture,
  createContactShadowTexture,
  createFlagTexture,
  createNotepadTexture,
  createPlaqueTexture,
  createPlasterTexture,
  createSkyTexture,
  createWoodTexture,
  disposeObjectTree,
  getDayPhase,
} from './ThreeInterviewerMaterials';
import { buildThreeInterviewerRig, type InterviewActionCue } from './ThreeInterviewerRig';

interface ThreeInterviewerSceneProps {
  judgeId: JudgeId;
  outfitId?: string;
  activity: AvatarActivity;
  emotion: AvatarEmotion;
  viseme: Viseme;
  micLevel: number;
  reducedMotion: boolean;
  actionCue?: InterviewActionCue | null;
  onWebGLUnavailable?: () => void;
  className?: string;
}

function detectSoftwareGL(gl: WebGLRenderingContext | WebGL2RenderingContext): boolean {
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (!ext) return false;
    const rendererStr = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '');
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererStr);
  } catch {
    return false;
  }
}

export function ThreeInterviewerScene({
  judgeId,
  outfitId,
  activity,
  emotion,
  viseme,
  micLevel,
  reducedMotion,
  actionCue,
  onWebGLUnavailable,
  className = 'w-full h-full',
}: ThreeInterviewerSceneProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [failed, setFailed] = useState(false);

  // Live refs so animation loop reads newest React state with zero scene rebuilds
  const stateRef = useRef({ activity, emotion, viseme, micLevel, reducedMotion, actionCue });
  stateRef.current = { activity, emotion, viseme, micLevel, reducedMotion, actionCue };

  const pointerRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const onPointer = (e: PointerEvent) => {
      const w = Math.max(1, window.innerWidth);
      const h = Math.max(1, window.innerHeight);
      pointerRef.current.x = (e.clientX / w - 0.5) * 2;
      pointerRef.current.y = (e.clientY / h - 0.5) * 2;
    };
    window.addEventListener('pointermove', onPointer, { passive: true });
    return () => window.removeEventListener('pointermove', onPointer);
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      setFailed(true);
      onWebGLUnavailable?.();
      return;
    }

    const gl = renderer.getContext();
    const isSoftwareGl = detectSoftwareGL(gl);

    const width = Math.max(320, container.clientWidth || window.innerWidth);
    const height = Math.max(240, container.clientHeight || window.innerHeight);

    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    if (!isSoftwareGl) {
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    }
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#231811');
    scene.fog = new THREE.Fog('#231811', 7.5, 16);

    // Mandatory studio environment for PBR realism
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmrem.dispose();

    const applyCameraForAspect = (w: number, h: number) => {
      const aspect = w / Math.max(1, h);
      camera.aspect = aspect;
      // Widen vertical FOV nicely on portrait phones so face stays big, warm & centered
      camera.fov = aspect < 0.8 ? 44 : aspect < 1.15 ? 38 : 33;
      camera.updateProjectionMatrix();
    };

    const camera = new THREE.PerspectiveCamera(33, width / height, 0.1, 30);
    applyCameraForAspect(width, height);
    camera.position.set(0, 1.48, 2.58);
    camera.lookAt(0, 1.32, -0.1);

    // Handle WebGL context loss gracefully by falling back to 2D Lite mode
    const onCtxLost = (ev: Event) => {
      ev.preventDefault();
      setFailed(true);
      onWebGLUnavailable?.();
    };
    renderer.domElement.addEventListener('webglcontextlost', onCtxLost, false);

    // ---- FLATTERING PORTRAIT LIGHTING (warm key + cool fill + rim + hemisphere) ----
    const phase = getDayPhase(new Date().getHours());
    const hemi = new THREE.HemisphereLight(
      phase === 'night' ? '#A8BFE5' : '#FFF7EA',
      '#7C5A41',
      phase === 'night' ? 0.92 : 1.18
    );
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(phase === 'evening' ? '#FFD7AA' : '#FFF8EC', 1.85);
    keyLight.position.set(-2.0, 2.75, 3.0);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 0.5;
      keyLight.shadow.camera.far = 12;
      keyLight.shadow.camera.left = -3.5;
      keyLight.shadow.camera.right = 3.5;
      keyLight.shadow.camera.top = 3.5;
      keyLight.shadow.camera.bottom = -1.5;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.025;
    }
    scene.add(keyLight);

    // Soft cool fill on opposite front cheek so eyes & smile never fall into dark shadow
    const fillLight = new THREE.DirectionalLight('#E8F1FF', 0.85);
    fillLight.position.set(2.4, 1.9, 2.4);
    scene.add(fillLight);

    // Gentle straight-on portrait fill so eyes, brows, and lip expressions read crystal clear
    const eyeFill = new THREE.DirectionalLight('#FFFBF4', 0.55);
    eyeFill.position.set(0, 1.58, 3.0);
    scene.add(eyeFill);

    // Crisp rim light behind shoulders for clean animated-film figure separation
    const rimLight = new THREE.DirectionalLight('#DCEBFF', 0.95);
    rimLight.position.set(1.8, 2.4, -2.1);
    scene.add(rimLight);

    // Warm desk lamp fill on right
    const lampLight = new THREE.PointLight('#FFCD86', 1.3, 5, 2);
    lampLight.position.set(1.18, 1.22, 0.34);
    scene.add(lampLight);

    // ---- ROOM ARCHITECTURE ----
    const roomGroup = new THREE.Group();
    scene.add(roomGroup);

    const wallTex = createPlasterTexture('#CEB9A0', '#A4896B');
    const ceilTex = createPlasterTexture('#E5DACB', '#CBB8A0');
    const woodDarkTex = createWoodTexture('#553723', '#311D11', 2, 1);
    const deskTopTex = createWoodTexture('#7A5234', '#4B2F1D', 3, 1);
    const floorTex = createWoodTexture('#3E291C', '#24170E', 4, 4);

    const backWallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.9, metalness: 0.02 });
    const sideWallMat = new THREE.MeshStandardMaterial({ color: '#9D8368', roughness: 0.92, metalness: 0.02 });
    const ceilMat = new THREE.MeshStandardMaterial({ map: ceilTex, roughness: 0.95, metalness: 0 });
    const wainscotMat = new THREE.MeshStandardMaterial({ map: woodDarkTex, roughness: 0.72, metalness: 0.04 });
    const floorMat = new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.78, metalness: 0.05 });

    // Back wall
    const backWall = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 3.8), backWallMat);
    backWall.position.set(0, 1.9, -1.9);
    backWall.receiveShadow = true;
    roomGroup.add(backWall);

    // Wood wainscoting lower band
    const wainscot = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.92, 0.06), wainscotMat);
    wainscot.position.set(0, 0.46, -1.87);
    roomGroup.add(wainscot);

    const rail = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.05, 0.1), wainscotMat);
    rail.position.set(0, 0.93, -1.85);
    roomGroup.add(rail);

    // Side walls
    for (const side of [-1, 1] as const) {
      const sw = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 3.8), sideWallMat);
      sw.position.set(side * 3.55, 1.9, 1.3);
      sw.rotation.y = -side * (Math.PI / 2);
      sw.receiveShadow = true;
      roomGroup.add(sw);
    }

    // Ceiling & crown molding
    const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 6.8), ceilMat);
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.set(0, 3.15, 1.2);
    roomGroup.add(ceiling);

    const molding = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.08, 0.12), new THREE.MeshStandardMaterial({ color: '#EDE4D7', roughness: 0.85 }));
    molding.position.set(0, 3.11, -1.85);
    roomGroup.add(molding);

    // Floor
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 6.8), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, 0, 1.2);
    floor.receiveShadow = true;
    roomGroup.add(floor);

    // ---- WINDOW ON LEFT WALL ----
    const winFrameMat = new THREE.MeshStandardMaterial({ color: '#452E1E', roughness: 0.65 });
    const winGroup = new THREE.Group();
    winGroup.position.set(-3.48, 1.85, -0.35);
    winGroup.rotation.y = Math.PI / 2;
    const skyPane = new THREE.Mesh(
      new THREE.PlaneGeometry(1.75, 1.45),
      new THREE.MeshBasicMaterial({ map: createSkyTexture(phase) })
    );
    winGroup.add(skyPane);
    const frameTop = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.09, 0.12), winFrameMat);
    frameTop.position.y = 0.75;
    winGroup.add(frameTop);
    const frameBot = frameTop.clone();
    frameBot.position.y = -0.75;
    winGroup.add(frameBot);
    const mullionV = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.48, 0.08), winFrameMat);
    winGroup.add(mullionV);
    const mullionH = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.05, 0.08), winFrameMat);
    winGroup.add(mullionH);
    roomGroup.add(winGroup);

    // ---- FRAMED HILODUDE PLAQUE ----
    const frameMat = new THREE.MeshStandardMaterial({ color: '#4A311F', roughness: 0.48, metalness: 0.12 });
    const brassMat = new THREE.MeshStandardMaterial({ color: '#C9A668', roughness: 0.28, metalness: 0.85 });
    const plaque = new THREE.Group();
    plaque.position.set(0, 2.28, -1.85);
    plaque.add(new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.48, 0.05), frameMat));
    const pFace = new THREE.Mesh(
      new THREE.PlaneGeometry(0.96, 0.40),
      new THREE.MeshStandardMaterial({ map: createPlaqueTexture(), roughness: 0.4 })
    );
    pFace.position.z = 0.028;
    plaque.add(pFace);
    roomGroup.add(plaque);

    // ---- TWO FRAMED CERTIFICATES ----
    const cert1 = new THREE.Group();
    cert1.position.set(-1.35, 1.98, -1.85);
    cert1.add(new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.56, 0.04), frameMat));
    const c1Face = new THREE.Mesh(
      new THREE.PlaneGeometry(0.39, 0.49),
      new THREE.MeshStandardMaterial({ map: createCertificateTexture('#B5413E'), roughness: 0.65 })
    );
    c1Face.position.z = 0.022;
    cert1.add(c1Face);
    roomGroup.add(cert1);

    const cert2 = new THREE.Group();
    cert2.position.set(-0.82, 2.02, -1.85);
    cert2.add(new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.48, 0.04), frameMat));
    const c2Face = new THREE.Mesh(
      new THREE.PlaneGeometry(0.33, 0.41),
      new THREE.MeshStandardMaterial({ map: createCertificateTexture('#C49A45'), roughness: 0.65 })
    );
    c2Face.position.z = 0.022;
    cert2.add(c2Face);
    roomGroup.add(cert2);

    // ---- 3D WALL CLOCK WITH LIVE MOVING HANDS ----
    const clockGroup = new THREE.Group();
    clockGroup.position.set(1.08, 2.1, -1.84);
    const clockRim = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.06, 32), frameMat);
    clockRim.rotation.x = Math.PI / 2;
    clockGroup.add(clockRim);
    const clockFace = new THREE.Mesh(
      new THREE.CircleGeometry(0.21, 32),
      new THREE.MeshStandardMaterial({ map: createClockDialTexture(), roughness: 0.5 })
    );
    clockFace.position.z = 0.032;
    clockGroup.add(clockFace);

    const handDark = new THREE.MeshStandardMaterial({ color: '#1E1915', roughness: 0.4 });
    const handRed = new THREE.MeshStandardMaterial({ color: '#B43B37', roughness: 0.3 });
    const hourHandPivot = new THREE.Group();
    hourHandPivot.position.z = 0.038;
    const hMesh = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.11, 0.008), handDark);
    hMesh.position.y = 0.045;
    hourHandPivot.add(hMesh);
    clockGroup.add(hourHandPivot);

    const minHandPivot = new THREE.Group();
    minHandPivot.position.z = 0.042;
    const mMesh = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.155, 0.008), handDark);
    mMesh.position.y = 0.065;
    minHandPivot.add(mMesh);
    clockGroup.add(minHandPivot);

    const secHandPivot = new THREE.Group();
    secHandPivot.position.z = 0.046;
    const sMesh = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.175, 0.006), handRed);
    sMesh.position.y = 0.068;
    secHandPivot.add(sMesh);
    clockGroup.add(secHandPivot);
    roomGroup.add(clockGroup);

    // ---- BOOKSHELF ON RIGHT BACK WALL ----
    const shelf = new THREE.Group();
    shelf.position.set(1.82, 1.15, -1.68);
    const shelfBody = new THREE.Mesh(new THREE.BoxGeometry(0.92, 2.25, 0.34), wainscotMat);
    shelfBody.receiveShadow = true;
    shelf.add(shelfBody);
    const bookColors = ['#7D302E', '#2D4863', '#495C3F', '#8F6A35', '#5C445C', '#3A535C', '#9A573B', '#4A4E5A'];
    for (let row = 0; row < 4; row++) {
      const sy = -0.68 + row * 0.44;
      const plank = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.04, 0.36), frameMat);
      plank.position.set(0, sy, 0.01);
      shelf.add(plank);
      for (let b = 0; b < 7; b++) {
        const bh = 0.22 + ((b * 7 + row * 3) % 10) * 0.012;
        const bw = 0.068 + ((b + row) % 3) * 0.012;
        const book = new THREE.Mesh(
          new THREE.BoxGeometry(bw, bh, 0.21),
          new THREE.MeshStandardMaterial({ color: bookColors[(b + row * 2) % bookColors.length], roughness: 0.72 })
        );
        book.position.set(-0.34 + b * 0.105, sy + 0.02 + bh / 2, 0.05);
        shelf.add(book);
      }
    }
    roomGroup.add(shelf);

    // ---- POTTED PLANT ON LEFT ----
    const plant = new THREE.Group();
    plant.position.set(-1.95, 0, -1.32);
    const pot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.20, 0.145, 0.34, 18),
      new THREE.MeshStandardMaterial({ color: '#9D5436', roughness: 0.85 })
    );
    pot.position.y = 0.17;
    plant.add(pot);
    const leafMat = new THREE.MeshStandardMaterial({ color: '#396943', roughness: 0.68 });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.46, 6), leafMat);
      leaf.position.set(Math.cos(a) * 0.12, 0.56, Math.sin(a) * 0.12);
      leaf.rotation.set(Math.sin(a) * 0.55, a, Math.cos(a) * -0.55);
      plant.add(leaf);
    }
    roomGroup.add(plant);

    // ---- 3D CEILING FAN (properly mounted canopy, downrod, motor hub, 3 tapered angled blades) ----
    const fanGroup = new THREE.Group();
    fanGroup.position.set(0, 3.12, 0.05);
    const fanMetal = new THREE.MeshStandardMaterial({ color: '#3A2E25', roughness: 0.38, metalness: 0.65 });
    const fanBladeMat = new THREE.MeshStandardMaterial({ color: '#4B3729', roughness: 0.45, metalness: 0.35 });
    const canopy = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.055, 0.06, 20), fanMetal);
    canopy.position.y = -0.02;
    fanGroup.add(canopy);
    const downrod = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.36, 12), fanMetal);
    downrod.position.y = -0.2;
    fanGroup.add(downrod);

    const fanRotor = new THREE.Group();
    fanRotor.position.y = -0.38;
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.12, 0.08, 24), fanMetal);
    fanRotor.add(hub);
    for (let i = 0; i < 3; i++) {
      const holder = new THREE.Group();
      holder.rotation.y = (i / 3) * Math.PI * 2;
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.014, 0.04), brassMat);
      arm.position.set(0.18, 0, 0);
      holder.add(arm);
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.01, 0.14), fanBladeMat);
      blade.position.set(0.54, 0, 0);
      blade.rotation.x = 0.12;
      holder.add(blade);
      fanRotor.add(holder);
    }
    fanGroup.add(fanRotor);
    roomGroup.add(fanGroup);

    // ---- HIGH-BACK LEATHER CHAIR BEHIND INTERVIEWER ----
    const chairMat = new THREE.MeshStandardMaterial({ color: '#271A14', roughness: 0.6, metalness: 0.08 });
    const chair = new THREE.Group();
    chair.position.set(0, 0, -0.38);
    const chairBack = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.96, 0.11), chairMat);
    chairBack.position.y = 1.24;
    chairBack.castShadow = true;
    chair.add(chairBack);
    const chairTop = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.11, 20), chairMat);
    chairTop.rotation.x = Math.PI / 2;
    chairTop.position.y = 1.72;
    chair.add(chairTop);
    const chairSeat = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.1, 0.56), chairMat);
    chairSeat.position.set(0, 0.72, 0.24);
    chair.add(chairSeat);
    roomGroup.add(chair);

    // ---- INTERVIEWER 3D RIG (toon-3D with subtle inverted-hull outlines) ----
    const rig = buildThreeInterviewerRig(judgeId, outfitId, !isSoftwareGl);
    scene.add(rig.root);

    // ---- POLISHED WOODEN DESK & PROPS ----
    const deskGroup = new THREE.Group();
    scene.add(deskGroup);

    const deskTopMat = new THREE.MeshStandardMaterial({
      map: deskTopTex,
      roughness: 0.36,
      metalness: 0.08,
    });
    const deskBaseMat = new THREE.MeshStandardMaterial({
      map: woodDarkTex,
      roughness: 0.66,
      metalness: 0.05,
    });

    const deskTop = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.085, 0.96), deskTopMat);
    deskTop.position.set(0, 0.86, 0.34);
    deskTop.receiveShadow = true;
    deskTop.castShadow = true;
    deskGroup.add(deskTop);

    const deskFront = new THREE.Mesh(new THREE.BoxGeometry(3.26, 0.84, 0.8), deskBaseMat);
    deskFront.position.set(0, 0.42, 0.38);
    deskFront.receiveShadow = true;
    deskGroup.add(deskFront);

    const contactTex = createContactShadowTexture();
    const contactMat = new THREE.MeshBasicMaterial({ map: contactTex, transparent: true, opacity: 0.6, depthWrite: false });
    const addContactShadow = (x: number, z: number, r: number) => {
      const sh = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2), contactMat);
      sh.rotation.x = -Math.PI / 2;
      sh.position.set(x, 0.904, z);
      deskGroup.add(sh);
    };

    // Notepad on desk
    const notepad = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.012, 0.24),
      new THREE.MeshStandardMaterial({ map: createNotepadTexture(), roughness: 0.8 })
    );
    notepad.position.set(-0.34, 0.909, 0.28);
    notepad.rotation.y = 0.14;
    deskGroup.add(notepad);
    addContactShadow(-0.34, 0.28, 0.2);

    // Mini Desktop Flag Stand (left)
    const flagGroup = new THREE.Group();
    flagGroup.position.set(-0.98, 0.903, 0.24);
    const fBase = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.068, 0.025, 18), brassMat);
    fBase.position.y = 0.012;
    flagGroup.add(fBase);
    const fPole = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.32, 8), brassMat);
    fPole.position.y = 0.16;
    flagGroup.add(fPole);
    const flagCloth = new THREE.Mesh(
      new THREE.PlaneGeometry(0.15, 0.095),
      new THREE.MeshStandardMaterial({ map: createFlagTexture(), side: THREE.DoubleSide, roughness: 0.7 })
    );
    flagCloth.position.set(0.075, 0.27, 0);
    flagGroup.add(flagCloth);
    deskGroup.add(flagGroup);
    addContactShadow(-0.98, 0.24, 0.1);

    // Desk Water Glass (hidden smoothly while judge sips)
    const deskGlass = new THREE.Mesh(
      new THREE.CylinderGeometry(0.036, 0.028, 0.105, 18),
      new THREE.MeshPhysicalMaterial({
        color: '#D8F1FF',
        transparent: true,
        opacity: 0.62,
        roughness: 0.06,
        metalness: 0.05,
      })
    );
    deskGlass.position.set(0.56, 0.955, 0.28);
    deskGroup.add(deskGlass);
    addContactShadow(0.56, 0.28, 0.075);
    rig.setDeskGlassRef?.(deskGlass);

    // Classic Green Banker's Desk Lamp (right)
    const lamp = new THREE.Group();
    lamp.position.set(1.06, 0.903, 0.28);
    const lBase = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.1, 0.028, 20), brassMat);
    lBase.position.y = 0.014;
    lamp.add(lBase);
    const lStem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.34, 10), brassMat);
    lStem.position.y = 0.17;
    lamp.add(lStem);
    const lShade = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.145, 0.095, 20, 1, true),
      new THREE.MeshStandardMaterial({
        color: '#1E4E3D',
        emissive: '#22593E',
        emissiveIntensity: 0.45,
        roughness: 0.25,
        metalness: 0.3,
        side: THREE.DoubleSide,
      })
    );
    lShade.position.set(0, 0.34, 0.02);
    lShade.rotation.x = 0.22;
    lamp.add(lShade);
    deskGroup.add(lamp);
    addContactShadow(1.06, 0.28, 0.13);

    // ---- RESIZE OBSERVER ----
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(240, Math.floor(entry.contentRect.width));
        const h = Math.max(200, Math.floor(entry.contentRect.height));
        applyCameraForAspect(w, h);
        renderer?.setSize(w, h);
      }
    });
    ro.observe(container);

    // ---- ANIMATION LOOP (fenceSync-paced on software GL, rAF on hardware GPU) ----
    let rafId = 0;
    let timerId = 0;
    let disposed = false;
    let lastTime = performance.now();
    const startTime = lastTime;

    function afterDraw(cb: () => void) {
      if (disposed) return;
      if (isSoftwareGl && gl instanceof WebGL2RenderingContext) {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          if (sync && gl.getSyncParameter(sync, gl.SYNC_STATUS) === gl.UNSIGNALED) {
            timerId = window.setTimeout(poll, 16);
            return;
          }
          if (sync) gl.deleteSync(sync);
          timerId = window.setTimeout(cb, 80);
        };
        timerId = window.setTimeout(poll, 16);
      } else {
        rafId = requestAnimationFrame(cb);
      }
    }

    function tick() {
      if (disposed || !renderer) return;
      if (document.hidden) {
        timerId = window.setTimeout(tick, 250);
        return;
      }

      const nowMs = performance.now();
      const dt = Math.min(0.08, Math.max(0.001, (nowMs - lastTime) / 1000));
      const elapsed = (nowMs - startTime) / 1000;
      lastTime = nowMs;

      const s = stateRef.current;

      // Update interviewer rig with live movable action cue
      rig.update(dt, elapsed, s.activity, s.emotion, s.viseme, s.micLevel, s.reducedMotion, s.actionCue);

      // Spin 3D ceiling fan smoothly
      const fanSpeed = s.reducedMotion ? 0.5 : 4.2;
      fanRotor.rotation.y += dt * fanSpeed;

      // Live wall clock hands
      const d = new Date();
      const sec = d.getSeconds() + d.getMilliseconds() / 1000;
      const min = d.getMinutes() + sec / 60;
      const hr = (d.getHours() % 12) + min / 60;
      secHandPivot.rotation.z = -(sec / 60) * Math.PI * 2;
      minHandPivot.rotation.z = -(min / 60) * Math.PI * 2;
      hourHandPivot.rotation.z = -(hr / 12) * Math.PI * 2;

      // Steady, clear medium close-up camera framing face, eyes & above-desk actions cleanly
      const pX = s.reducedMotion ? 0 : pointerRef.current.x * 0.045;
      const pY = s.reducedMotion ? 0 : pointerRef.current.y * -0.02;
      const baseZ = 2.38;
      const isPortrait = camera.aspect < 0.8;
      const zTarget = isPortrait ? baseZ + 0.36 : baseZ;
      camera.position.x = THREE.MathUtils.damp(camera.position.x, pX, 3.2, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, 1.46 + pY, 3.2, dt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, zTarget, 2.5, dt);
      camera.lookAt(0, isPortrait ? 1.35 : 1.30, -0.06);

      renderer.render(scene, camera);
      afterDraw(tick);
    }

    afterDraw(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      clearTimeout(timerId);
      ro.disconnect();
      renderer?.domElement.removeEventListener('webglcontextlost', onCtxLost);
      disposeObjectTree(scene);
      envTarget.dispose();
      renderer?.dispose();
      renderer = null;
    };
  }, [judgeId, outfitId, onWebGLUnavailable]);

  if (failed) return null;

  return <div ref={mountRef} className={className} aria-label="3D Interview Room and Panel Judge" />;
}
