import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { ToneStep } from './toneDialData';

interface ToneHead3DProps {
  tone: ToneStep;
}

const BG_MAP: Record<ToneStep, number> = {
  blunt: 0xf8e5d8,
  polite: 0xf6e7c5,
  formal: 0xdfece3,
};

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function makeMouthCurve(bend: number): THREE.CatmullRomCurve3 {
  return new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.34, 0, 0),
    new THREE.Vector3(-0.16, bend * 0.72, 0.04),
    new THREE.Vector3(0, bend, 0.06),
    new THREE.Vector3(0.16, bend * 0.72, 0.04),
    new THREE.Vector3(0.34, 0, 0),
  ]);
}

const TARGETS: Record<
  ToneStep,
  { browTilt: number; browY: number; mouthBend: number; mouthY: number; headPitch: number; headYaw: number }
> = {
  blunt: { browTilt: -0.32, browY: 0.29, mouthBend: -0.14, mouthY: -0.25, headPitch: 0.08, headYaw: -0.14 },
  polite: { browTilt: 0.08, browY: 0.35, mouthBend: 0.16, mouthY: -0.31, headPitch: -0.04, headYaw: 0.06 },
  formal: { browTilt: 0.0, browY: 0.33, mouthBend: 0.07, mouthY: -0.29, headPitch: -0.08, headYaw: 0.0 },
};

/**
 * Lightweight procedural 3D character head that physically reacts to blunt / polite / formal tones.
 * Mounts in an isolated ref container, pauses when off-screen or hidden, paces software WebGL with
 * afterDraw, and disposes every geometry/material/texture on unmount.
 */
export function ToneHead3D({ tone }: ToneHead3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const toneRef = useRef<ToneStep>(tone);
  const [failed, setFailed] = useState(false);

  toneRef.current = tone;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: false,
        powerPreference: 'default',
      });
    } catch {
      setFailed(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.5));

    const width = Math.max(120, container.clientWidth || 160);
    const height = Math.max(120, container.clientHeight || 160);
    renderer.setSize(width, height);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const bgColor = new THREE.Color(BG_MAP[toneRef.current]);
    scene.background = bgColor;

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 20);
    camera.position.set(0, 0.12, 4.1);
    camera.lookAt(0, -0.04, 0);

    // Warm key + cool sky/ground fill
    const key = new THREE.DirectionalLight(0xfff1dc, 1.65);
    key.position.set(2.5, 3.2, 3.5);
    scene.add(key);

    const hemi = new THREE.HemisphereLight(0xdbeaf2, 0xc7a278, 0.9);
    scene.add(hemi);

    // Composite character bust (head, ears, hair cap, collar, neck, brows, eyes, nose, mouth)
    const disposables: Array<{ dispose: () => void }> = [];
    const track = <T extends { dispose: () => void }>(obj: T): T => {
      disposables.push(obj);
      return obj;
    };

    const skinMat = track(
      new THREE.MeshStandardMaterial({ color: 0xe6b588, roughness: 0.78, metalness: 0.0 })
    );
    const hairMat = track(
      new THREE.MeshStandardMaterial({ color: 0x26211d, roughness: 0.88, metalness: 0.0 })
    );
    const shirtMat = track(
      new THREE.MeshStandardMaterial({ color: 0x3d7ea6, roughness: 0.82, metalness: 0.0 })
    );
    const eyeMat = track(
      new THREE.MeshStandardMaterial({ color: 0x1c1b19, roughness: 0.28, metalness: 0.08 })
    );
    const blushMat = track(
      new THREE.MeshStandardMaterial({ color: 0xd9432f, roughness: 0.9, metalness: 0.0 })
    );

    const bust = new THREE.Group();
    scene.add(bust);

    // Shoulders & neck
    const shoulderGeo = track(new THREE.CylinderGeometry(0.68, 0.96, 0.72, 20));
    const shoulders = new THREE.Mesh(shoulderGeo, shirtMat);
    shoulders.position.set(0, -1.24, -0.05);
    bust.add(shoulders);

    const neckGeo = track(new THREE.CylinderGeometry(0.24, 0.28, 0.45, 14));
    const neck = new THREE.Mesh(neckGeo, skinMat);
    neck.position.set(0, -0.78, -0.02);
    bust.add(neck);

    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.04, 0);
    bust.add(headGroup);

    // Head primary silhouette
    const headGeo = track(new THREE.SphereGeometry(0.86, 26, 22));
    headGeo.scale(0.95, 1.06, 0.92);
    const head = new THREE.Mesh(headGeo, skinMat);
    headGroup.add(head);

    // Hair cap & side parting
    const hairGeo = track(new THREE.SphereGeometry(0.89, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.53));
    hairGeo.scale(0.97, 1.03, 0.96);
    const hair = new THREE.Mesh(hairGeo, hairMat);
    hair.position.set(0, 0.14, -0.04);
    hair.rotation.x = -0.22;
    headGroup.add(hair);

    // Ears
    const earGeo = track(new THREE.SphereGeometry(0.16, 12, 10));
    earGeo.scale(0.65, 1.15, 0.65);
    const earL = new THREE.Mesh(earGeo, skinMat);
    earL.position.set(-0.82, 0.0, -0.04);
    const earR = new THREE.Mesh(earGeo, skinMat);
    earR.position.set(0.82, 0.0, -0.04);
    headGroup.add(earL, earR);

    // Eyes
    const eyeGeo = track(new THREE.SphereGeometry(0.085, 14, 12));
    const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
    eyeL.position.set(-0.28, 0.14, 0.72);
    const eyeR = new THREE.Mesh(eyeGeo, eyeMat);
    eyeR.position.set(0.28, 0.14, 0.72);
    headGroup.add(eyeL, eyeR);

    // Nose
    const noseGeo = track(new THREE.ConeGeometry(0.095, 0.24, 12));
    const nose = new THREE.Mesh(noseGeo, skinMat);
    nose.position.set(0, -0.04, 0.81);
    nose.rotation.x = 1.28;
    headGroup.add(nose);

    // Brows
    const browGeo = track(new THREE.BoxGeometry(0.26, 0.065, 0.07));
    const browL = new THREE.Mesh(browGeo, hairMat);
    browL.position.set(-0.29, 0.33, 0.71);
    const browR = new THREE.Mesh(browGeo, hairMat);
    browR.position.set(0.29, 0.33, 0.71);
    headGroup.add(browL, browR);

    // Subtle cheek blush
    const cheekGeo = track(new THREE.SphereGeometry(0.11, 10, 8));
    cheekGeo.scale(1.2, 0.7, 0.35);
    const cheekL = new THREE.Mesh(cheekGeo, blushMat);
    cheekL.position.set(-0.47, -0.1, 0.65);
    const cheekR = new THREE.Mesh(cheekGeo, blushMat);
    cheekR.position.set(0.47, -0.1, 0.65);
    headGroup.add(cheekL, cheekR);

    // Mouth — dynamically rebuilt when bend delta changes
    let currentMouthBend = TARGETS[toneRef.current].mouthBend;
    let mouthGeo = new THREE.TubeGeometry(makeMouthCurve(currentMouthBend), 14, 0.042, 8, false);
    const mouth = new THREE.Mesh(mouthGeo, hairMat);
    mouth.position.set(0, TARGETS[toneRef.current].mouthY, 0.71);
    headGroup.add(mouth);

    let frameId = 0;
    let visible = true;
    let pageVisible = !document.hidden;
    let lastTime = performance.now();
    const targetBg = new THREE.Color(BG_MAP[toneRef.current]);
    let disposed = false;

    const state = {
      browTilt: TARGETS[toneRef.current].browTilt,
      browY: TARGETS[toneRef.current].browY,
      mouthY: TARGETS[toneRef.current].mouthY,
      headPitch: TARGETS[toneRef.current].headPitch,
      headYaw: TARGETS[toneRef.current].headYaw,
    };

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const schedule = () => {
      if (disposed || !visible || !pageVisible) return;
      if (isSoftwareGl) afterDraw(tick);
      else frameId = window.requestAnimationFrame(tick);
    };

    const tick = () => {
      if (disposed || !visible || !pageVisible) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const t = TARGETS[toneRef.current];
      targetBg.setHex(BG_MAP[toneRef.current]);
      bgColor.lerp(targetBg, 1 - Math.exp(-6 * dt));

      state.browTilt = THREE.MathUtils.damp(state.browTilt, t.browTilt, 8, dt);
      state.browY = THREE.MathUtils.damp(state.browY, t.browY, 8, dt);
      state.mouthY = THREE.MathUtils.damp(state.mouthY, t.mouthY, 8, dt);
      state.headPitch = THREE.MathUtils.damp(state.headPitch, t.headPitch, 6, dt);
      state.headYaw = THREE.MathUtils.damp(state.headYaw, t.headYaw, 6, dt);

      const nextBend = THREE.MathUtils.damp(currentMouthBend, t.mouthBend, 9, dt);
      if (Math.abs(nextBend - currentMouthBend) > 0.003) {
        currentMouthBend = nextBend;
        const freshGeo = new THREE.TubeGeometry(makeMouthCurve(currentMouthBend), 14, 0.042, 8, false);
        mouth.geometry.dispose();
        mouth.geometry = freshGeo;
        mouthGeo = freshGeo;
      }

      browL.rotation.z = state.browTilt;
      browR.rotation.z = -state.browTilt;
      browL.position.y = state.browY;
      browR.position.y = state.browY;
      mouth.position.y = state.mouthY;

      const breath = Math.sin(now * 0.0022) * 0.02;
      headGroup.rotation.x = state.headPitch + breath * 0.6;
      headGroup.rotation.y = state.headYaw + Math.sin(now * 0.0011) * 0.05;
      headGroup.position.y = 0.04 + breath;

      renderer.render(scene, camera);
      schedule();
    };

    const observer =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              const nowVis = entries.some((e) => e.isIntersecting);
              if (nowVis !== visible) {
                visible = nowVis;
                if (visible && pageVisible) {
                  lastTime = performance.now();
                  schedule();
                }
              }
            },
            { threshold: 0.05 }
          )
        : null;
    observer?.observe(container);

    const onVisChange = () => {
      pageVisible = !document.hidden;
      if (pageVisible && visible) {
        lastTime = performance.now();
        schedule();
      }
    };
    document.addEventListener('visibilitychange', onVisChange);

    const onResize = () => {
      if (disposed || !container) return;
      const w = Math.max(120, container.clientWidth || 160);
      const h = Math.max(120, container.clientHeight || 160);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }
    renderer.render(scene, camera);
    schedule();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      observer?.disconnect();
      document.removeEventListener('visibilitychange', onVisChange);
      window.removeEventListener('resize', onResize);
      mouthGeo.dispose();
      envTex.dispose();
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
    };
  }, []);

  if (failed) return null;

  return (
    <div
      ref={mountRef}
      role="img"
      aria-label={`3D listener reaction: ${tone}`}
      className="w-28 h-28 sm:w-32 sm:h-32 rounded-[4px] overflow-hidden shrink-0"
    />
  );
}
