import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { BokehPass } from 'three/examples/jsm/postprocessing/BokehPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import fallbackStillUrl from '@/src/assets/images/home_film_still_1798701771389.jpg';
import { createFilmSetTextures } from './textures';
import { createBearMascot, loadGlbFile, type BearRigController } from './bearMascot';
import { buildFilmSetProps } from './filmSetProps';
import { LightSSAOPass } from './ssaoPass';

export interface FilmSetHandle {
  loadBearGlb: (file: File) => Promise<void>;
}

interface FilmSetCanvasProps {
  scrollProgressRef: React.MutableRefObject<number>;
  reducedMotion: boolean;
  onGlbStatus?: (msg: string | null) => void;
}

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

function detectWebGlAvailable(): boolean {
  try {
    const c = document.createElement('canvas');
    return Boolean(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

// Reusable scratch vectors (zero allocations inside render loop)
const _camPos = new THREE.Vector3();
const _camTarget = new THREE.Vector3();
const _focusVec = new THREE.Vector3();

/**
 * Full-bleed golden-hour animated film-set 3D scene.
 * Scrolling moves one continuous camera through four places:
 *   Welcome -> Real-Life Talk -> Interview Practice -> Learn English Through Tamil.
 */
export const FilmSetCanvas = forwardRef<FilmSetHandle, FilmSetCanvasProps>(
  function FilmSetCanvas({ scrollProgressRef, reducedMotion, onGlbStatus }, ref) {
    const mountRef = useRef<HTMLDivElement | null>(null);
    const bearRef = useRef<BearRigController | null>(null);
    const reducedRef = useRef(reducedMotion);
    reducedRef.current = reducedMotion;

    const [fallback, setFallback] = useState(false);

    useImperativeHandle(ref, () => ({
      loadBearGlb: async (file: File) => {
        if (!bearRef.current) return;
        try {
          onGlbStatus?.('Loading bear model...');
          const { scene: glbScene, animations } = await loadGlbFile(file);
          bearRef.current.setCustomGlb(glbScene, animations);
          onGlbStatus?.('Custom rigged bear loaded');
        } catch {
          onGlbStatus?.('Could not read that GLB file. Keeping the built-in bear.');
        }
      },
    }));

    useEffect(() => {
      const container = mountRef.current;
      if (!container) return;

      if (!detectWebGlAvailable()) {
        setFallback(true);
        return;
      }

      const isSoftwareGl = detectSoftwareGl();
      const isSmallScreen = window.innerWidth < 768 || window.matchMedia?.('(pointer: coarse)').matches;
      const useHighTier = !isSmallScreen && !isSoftwareGl;

      let renderer: THREE.WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({
          antialias: !isSoftwareGl && !isSmallScreen,
          powerPreference: isSmallScreen ? 'default' : 'high-performance',
          alpha: false,
        });
      } catch {
        setFallback(true);
        return;
      }

      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.06;
      const pixelRatio = isSoftwareGl
        ? 1
        : isSmallScreen
          ? Math.min(window.devicePixelRatio || 1, 1.25)
          : Math.min(window.devicePixelRatio || 1, 1.75);
      renderer.setPixelRatio(pixelRatio);
      renderer.shadowMap.enabled = !isSoftwareGl;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;

      const initW = Math.max(320, container.clientWidth || window.innerWidth);
      const initH = Math.max(320, container.clientHeight || window.innerHeight);
      renderer.setSize(initW, initH);
      container.innerHTML = '';
      container.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0xf4e3cd);
      scene.fog = new THREE.Fog(0xf2dcc0, 18, 52);

      // Studio environment reflections (PMREM + RoomEnvironment) on every device
      const pmrem = new THREE.PMREMGenerator(renderer);
      const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environment = envTex;
      pmrem.dispose();

      const camera = new THREE.PerspectiveCamera(38, initW / initH, 0.1, 120);

      // --- Lighting Rig: Low warm sun, cool sky fill, warm rim light, soft shadows ---
      const sunKey = new THREE.DirectionalLight(0xffcb8c, 2.35);
      sunKey.position.set(16, 6.2, 7.5);
      sunKey.castShadow = !isSoftwareGl;
      sunKey.shadow.mapSize.set(isSmallScreen ? 1024 : 2048, isSmallScreen ? 1024 : 2048);
      sunKey.shadow.camera.near = 0.5;
      sunKey.shadow.camera.far = 48;
      sunKey.shadow.camera.left = -16;
      sunKey.shadow.camera.right = 20;
      sunKey.shadow.camera.top = 9;
      sunKey.shadow.camera.bottom = -6;
      sunKey.shadow.bias = -0.0004;
      sunKey.shadow.normalBias = 0.024;
      sunKey.shadow.radius = 3.5;
      scene.add(sunKey);
      sunKey.target.position.set(9, 0.5, -1);
      scene.add(sunKey.target);

      // Cool sky / warm wood bounce fill
      const hemiFill = new THREE.HemisphereLight(0xb9d5f4, 0x8d5e3a, 0.88);
      scene.add(hemiFill);

      // Warm golden rim light outlining the bear fur and brushed microphone
      const rimLight = new THREE.DirectionalLight(0xffe0b2, 1.35);
      rimLight.position.set(-4, 4.5, -7);
      scene.add(rimLight);

      // Gentle practical glow lights for interview desk lamp & Tamil vilakku lamp
      const deskLampLight = new THREE.PointLight(0xffc97a, 3.2, 7.5, 2);
      deskLampLight.position.set(13.25, 1.82, -0.5);
      scene.add(deskLampLight);

      const vilakkuLight = new THREE.PointLight(0xffb854, 2.6, 6.5, 2);
      vilakkuLight.position.set(22.0, 1.55, -1.2);
      scene.add(vilakkuLight);

      // --- Procedural PBR Textures ---
      const textures = createFilmSetTextures(renderer, isSmallScreen);

      // --- Stage Floor with real planar reflection (desktop GPU) ---
      const floorGeo = new THREE.PlaneGeometry(46, 22);
      let reflector: Reflector | null = null;
      if (useHighTier) {
        reflector = new Reflector(floorGeo, {
          clipBias: 0.003,
          textureWidth: 512,
          textureHeight: 512,
          color: 0xcab092,
        });
        reflector.rotation.x = -Math.PI / 2;
        reflector.position.set(10, -0.012, 0.8);
        scene.add(reflector);
      }

      const woodFloorMat = new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        map: textures.woodFloor.map,
        normalMap: textures.woodFloor.normalMap,
        normalScale: new THREE.Vector2(0.45, 0.45),
        roughnessMap: textures.woodFloor.roughnessMap,
        roughness: useHighTier ? 0.42 : 0.48,
        metalness: 0.0,
        clearcoat: 0.46,
        clearcoatRoughness: 0.28,
        transparent: useHighTier,
        opacity: useHighTier ? 0.78 : 1.0,
      });
      const woodFloor = new THREE.Mesh(floorGeo, woodFloorMat);
      woodFloor.rotation.x = -Math.PI / 2;
      woodFloor.position.set(10, 0, 0.8);
      woodFloor.receiveShadow = true;
      scene.add(woodFloor);

      // --- Build 4-zone film set props ---
      const filmSet = buildFilmSetProps(textures, isSmallScreen);
      scene.add(filmSet.root);

      // --- Build rounded bear mascot standing right beside the vintage mic ---
      const bear = createBearMascot(textures);
      bear.root.position.set(0.32, 0, 0.25);
      bear.root.rotation.y = -0.22;
      scene.add(bear.root);
      bearRef.current = bear;

      // Soft contact shadow disc directly under bear & mic to anchor them visually
      const shadowDiscGeo = new THREE.CircleGeometry(1.15, 28);
      const shadowCanvas = document.createElement('canvas');
      shadowCanvas.width = shadowCanvas.height = 128;
      const sCtx = shadowCanvas.getContext('2d')!;
      const sGrad = sGradMake(sCtx);
      sCtx.fillStyle = sGrad;
      sCtx.fillRect(0, 0, 128, 128);
      const shadowDiscTex = new THREE.CanvasTexture(shadowCanvas);
      const shadowDiscMat = new THREE.MeshBasicMaterial({
        map: shadowDiscTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.42,
      });
      const bearContact = new THREE.Mesh(shadowDiscGeo, shadowDiscMat);
      bearContact.rotation.x = -Math.PI / 2;
      bearContact.position.set(0.28, 0.008, 0.26);
      scene.add(bearContact);

      // --- Continuous 4-zone camera spline ---
      // Kept cleanly right-of-center on desktop so headings sit cleanly over open sunlit space
      const camPosCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-1.85, 2.05, 5.75), // Welcome (bear + mic right-of-center)
        new THREE.Vector3(5.35, 2.25, 5.35),  // Real-Life Talk (tea stall + bus stop)
        new THREE.Vector3(12.5, 2.15, 5.25),  // Interview Practice (walnut desk + laptop)
        new THREE.Vector3(19.1, 2.1, 5.05),   // Learn English Through Tamil (bookshelf + vilakku)
      ]);
      const camLookCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.75, 1.38, 0.05),
        new THREE.Vector3(6.25, 1.38, -1.2),
        new THREE.Vector3(13.25, 1.25, -0.35),
        new THREE.Vector3(19.85, 1.35, -1.25),
      ]);
      const focusPoints = [
        new THREE.Vector3(0.05, 1.35, 0.28),
        new THREE.Vector3(7.0, 1.35, -1.3),
        new THREE.Vector3(14.0, 1.25, -0.35),
        new THREE.Vector3(20.6, 1.3, -1.4),
      ];

      // --- Subtle Post-Processing (desktop GPU only for mid-range Android smoothness) ---
      let composer: EffectComposer | null = null;
      let ssaoPass: LightSSAOPass | null = null;
      let bloomPass: UnrealBloomPass | null = null;
      let bokehPass: BokehPass | null = null;

      if (useHighTier) {
        composer = new EffectComposer(renderer);
        composer.addPass(new RenderPass(scene, camera));

        ssaoPass = new LightSSAOPass(scene, camera, initW, initH);
        composer.addPass(ssaoPass);

        bloomPass = new UnrealBloomPass(
          new THREE.Vector2(initW >> 1, initH >> 1),
          0.14, // subtle warm bloom
          0.42,
          0.93
        );
        composer.addPass(bloomPass);

        bokehPass = new BokehPass(scene, camera, {
          focus: 5.8,
          aperture: 0.00014,
          maxblur: 0.0038,
        });
        composer.addPass(bokehPass);

        composer.addPass(new OutputPass());
      }

      // Pointer tracking for subtle camera parallax + bear head following
      const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
      const onPointerMove = (e: PointerEvent) => {
        if (e.pointerType === 'touch') return;
        pointer.x = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
        pointer.y = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
      };
      window.addEventListener('pointermove', onPointerMove, { passive: true });

      const onResize = () => {
        const w = Math.max(320, container.clientWidth || window.innerWidth);
        const h = Math.max(320, container.clientHeight || window.innerHeight);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        composer?.setSize(w, h);
        ssaoPass?.setSize(w, h);
        bloomPass?.resolution.set(w >> 1, h >> 1);
      };
      window.addEventListener('resize', onResize);

      // WebGL context loss safety
      const onContextLost = (e: Event) => {
        e.preventDefault();
        setFallback(true);
      };
      renderer.domElement.addEventListener('webglcontextlost', onContextLost);

      let smoothScroll = THREE.MathUtils.clamp(scrollProgressRef.current, 0, 1);
      let frameId = 0;
      let disposed = false;
      let pageVisible = !document.hidden;
      let lastTime = performance.now();
      const startTime = lastTime;

      const onVisibility = () => {
        pageVisible = !document.hidden;
        if (pageVisible && !disposed) {
          lastTime = performance.now();
          schedule();
        }
      };
      document.addEventListener('visibilitychange', onVisibility);

      const afterDraw = (cb: () => void) => {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      };

      const schedule = () => {
        if (disposed || !pageVisible) return;
        if (isSoftwareGl) afterDraw(tick);
        else frameId = window.requestAnimationFrame(tick);
      };

      const tick = () => {
        if (disposed || !pageVisible) return;
        const now = performance.now();
        const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
        const elapsed = (now - startTime) / 1000;
        lastTime = now;

        const targetScroll = THREE.MathUtils.clamp(scrollProgressRef.current, 0, 1);
        smoothScroll = reducedRef.current
          ? targetScroll
          : THREE.MathUtils.damp(smoothScroll, targetScroll, 6.2, dt);

        pointer.sx = THREE.MathUtils.damp(pointer.sx, pointer.x, 4.5, dt);
        pointer.sy = THREE.MathUtils.damp(pointer.sy, pointer.y, 4.5, dt);

        // Compute continuous camera path + portrait framing adjustment
        camPosCurve.getPoint(smoothScroll, _camPos);
        camLookCurve.getPoint(smoothScroll, _camTarget);

        const isPortrait = camera.aspect < 0.85;
        if (isPortrait) {
          _camPos.x += 1.05;
          _camPos.y += 0.35;
          _camPos.z += 2.65;
          _camTarget.x += 0.85;
          _camTarget.y += 0.55;
        }

        const parallaxScale = reducedRef.current ? 0 : 1;
        camera.position.set(
          _camPos.x + pointer.sx * 0.24 * parallaxScale,
          _camPos.y - pointer.sy * 0.12 * parallaxScale,
          _camPos.z
        );
        camera.lookAt(
          _camTarget.x + pointer.sx * 0.14 * parallaxScale,
          _camTarget.y - pointer.sy * 0.08 * parallaxScale,
          _camTarget.z
        );

        // Subtle talking motion on the bear while near Welcome
        const welcomeTalk = Math.max(0, 1 - smoothScroll * 3.5);
        bear.update(elapsed, dt, pointer.sx, pointer.sy, welcomeTalk * 0.55, reducedRef.current);

        // Parallax hills, drifting dust motes, gentle vilakku flame flicker
        filmSet.update(elapsed, camera.position.x, reducedRef.current);

        // Update DoF focus distance toward active zone prop
        if (bokehPass) {
          const seg = smoothScroll * 3;
          const i0 = Math.min(2, Math.floor(seg));
          const f = seg - i0;
          _focusVec.lerpVectors(focusPoints[i0], focusPoints[i0 + 1], f);
          const dist = camera.position.distanceTo(_focusVec);
          const uniforms = bokehPass.uniforms as Record<string, { value: number }>;
          if (uniforms.focus) uniforms.focus.value = dist;
        }

        if (composer) composer.render();
        else renderer.render(scene, camera);

        schedule();
      };

      if (!isSoftwareGl) {
        renderer.compile(scene, camera);
      }

      // First frame right away
      camPosCurve.getPoint(smoothScroll, _camPos);
      camLookCurve.getPoint(smoothScroll, _camTarget);
      camera.position.copy(_camPos);
      camera.lookAt(_camTarget);
      if (composer) composer.render();
      else renderer.render(scene, camera);

      schedule();

      return () => {
        disposed = true;
        bearRef.current = null;
        window.cancelAnimationFrame(frameId);
        window.clearTimeout(frameId);
        document.removeEventListener('visibilitychange', onVisibility);
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('resize', onResize);
        renderer.domElement.removeEventListener('webglcontextlost', onContextLost);

        filmSet.dispose();
        bear.dispose();
        textures.dispose();
        floorGeo.dispose();
        woodFloorMat.dispose();
        shadowDiscGeo.dispose();
        shadowDiscTex.dispose();
        shadowDiscMat.dispose();
        envTex.dispose();
        reflector?.dispose();
        ssaoPass?.dispose();
        composer?.dispose();
        renderer.dispose();
      };
    }, [scrollProgressRef, onGlbStatus]);

    if (fallback) {
      return (
        <img
          src={fallbackStillUrl}
          alt="Friendly rounded bear mascot waving beside a vintage microphone at golden hour"
          className="w-full h-full object-cover object-[72%_center] block"
        />
      );
    }

    return (
      <div
        ref={mountRef}
        className="w-full h-full block"
        aria-hidden="true"
      />
    );
  }
);

function sGradMake(ctx: CanvasRenderingContext2D): CanvasGradient {
  const g = ctx.createRadialGradient(64, 64, 6, 64, 64, 62);
  g.addColorStop(0, 'rgba(38, 22, 12, 0.72)');
  g.addColorStop(0.55, 'rgba(38, 22, 12, 0.25)');
  g.addColorStop(1, 'rgba(38, 22, 12, 0)');
  return g;
}
