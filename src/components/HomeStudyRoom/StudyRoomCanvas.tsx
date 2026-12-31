import { useEffect, useRef, type MutableRefObject } from 'react';
import * as THREE from 'three';
import { createStudyTextures } from './studyTextures';
import { buildStudyRoom, STATION_X } from './buildStudyRoom';

export interface StudyRoomCanvasProps {
  scrollProgressRef: MutableRefObject<number>;
  reducedMotion: boolean;
  onFallbackToStill: () => void;
}

const _camPos = new THREE.Vector3();
const _camTarget = new THREE.Vector3();
const _desiredPos = new THREE.Vector3();
const _desiredTarget = new THREE.Vector3();

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function isLowEndDevice(): boolean {
  const nav = navigator as Navigator & { deviceMemory?: number };
  const cores = nav.hardwareConcurrency ?? 4;
  const mem = nav.deviceMemory ?? 4;
  const narrow = window.innerWidth < 768;
  return mem <= 4 || cores <= 4 || narrow;
}

/**
 * Computes calm, formal camera framing for a continuous scroll position (0..1)
 * across the four study-room stations. On desktop, shifts framing left so the
 * furniture occupies the right side and the left plaster wall stays clear for text.
 */
function sampleCameraCurve(
  progress: number,
  aspect: number,
  outPos: THREE.Vector3,
  outTarget: THREE.Vector3,
): void {
  const p = Math.max(0, Math.min(1, progress));
  const scaled = p * (STATION_X.length - 1);
  const idx = Math.min(STATION_X.length - 2, Math.floor(scaled));
  const frac = scaled - idx;
  // Smooth cubic ease between stations
  const t = frac * frac * (3 - 2 * frac);
  const stationX = THREE.MathUtils.lerp(STATION_X[idx], STATION_X[idx + 1], t);

  const isMobile = aspect < 0.85;
  const isTablet = aspect >= 0.85 && aspect < 1.15;

  // Offset station gently to the right on wide screens so left text never collides with props
  const desktopOffsetX = isMobile ? 0 : isTablet ? -0.95 : -1.55;
  // Frame Zone 4 (Tamil book) slightly closer & higher so the pages are clearly readable
  const tamilBias = THREE.MathUtils.smoothstep(p, 0.72, 1.0);

  const targetY = THREE.MathUtils.lerp(isMobile ? 1.55 : 0.92, isMobile ? 1.38 : 0.86, tamilBias);
  const camY = THREE.MathUtils.lerp(isMobile ? 1.72 : 1.52, isMobile ? 1.68 : 1.66, tamilBias);
  const camZ = THREE.MathUtils.lerp(
    isMobile ? 5.15 : isTablet ? 4.35 : 3.95,
    isMobile ? 4.25 : isTablet ? 3.55 : 3.05,
    tamilBias,
  );

  // Subtle horizontal drift keeps the continuous camera journey calm and unhurried
  const driftX = isMobile ? 0 : -0.35 + Math.sin(p * Math.PI) * 0.2;

  outPos.set(stationX + desktopOffsetX * 0.8 + driftX, camY, camZ);
  outTarget.set(stationX + desktopOffsetX * 0.92, targetY, -0.18);
}

export function StudyRoomCanvas({
  scrollProgressRef,
  reducedMotion,
  onFallbackToStill,
}: StudyRoomCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const fallbackRef = useRef(onFallbackToStill);
  fallbackRef.current = onFallbackToStill;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const weakDevice = isLowEndDevice();
    let allowShadow = !isSoftwareGl && !weakDevice;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl && !weakDevice,
        powerPreference: 'default',
        alpha: false,
      });
    } catch {
      fallbackRef.current();
      return;
    }

    const width = Math.max(1, container.clientWidth || window.innerWidth);
    const height = Math.max(1, container.clientHeight || window.innerHeight);

    let activeDpr = isSoftwareGl || weakDevice ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.setPixelRatio(activeDpr);
    renderer.setSize(width, height, false);
    renderer.shadowMap.enabled = allowShadow;
    renderer.shadowMap.type = THREE.PCFShadowMap;

    const canvas = renderer.domElement;
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    canvas.setAttribute('aria-hidden', 'true');
    container.appendChild(canvas);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const textures = createStudyTextures(maxAniso);
    const rig = buildStudyRoom(textures, allowShadow);

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 80);
    let currentProgress = scrollProgressRef.current;
    sampleCameraCurve(currentProgress, camera.aspect, _camPos, _camTarget);
    camera.position.copy(_camPos);
    camera.lookAt(_camTarget);

    // Expose live triangle budget for verification only (never triggers React state)
    container.dataset.triangles = String(rig.triangleCount);

    // Re-draw Tamil & English open book spread once webfonts finish loading
    let disposed = false;
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      void document.fonts.ready.then(() => {
        if (disposed) return;
        textures.redrawTamilBook();
        wake();
      });
    }

    // Lifecycle & idle-pause flags
    let rafId = 0;
    let timerId = 0;
    let pageTimerId = 0;
    let isRunning = false;
    let isVisible = document.visibilityState !== 'hidden';
    let isIntersecting = true;
    let lastTime = performance.now();

    // Restrained turning page cycle on Zone 4 (Tamil open book)
    let pageTurnActive = false;
    let pageTurnElapsed = 0;
    const PAGE_TURN_DURATION = 2.6;

    // Live FPS watchdog (only measures active GPU rendering frames)
    let fpsStage: 0 | 1 | 2 = 0;
    let fpsWindowStart = 0;
    let fpsFrames = 0;
    let warmupFrames = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      if (!sync) {
        timerId = window.setTimeout(cb, 90);
        return;
      }
      gl.flush();
      const poll = () => {
        if (disposed) {
          gl.deleteSync(sync);
          return;
        }
        const status = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          timerId = window.setTimeout(poll, 6);
        } else {
          gl.deleteSync(sync);
          timerId = window.setTimeout(cb, 80);
        }
      };
      timerId = window.setTimeout(poll, 6);
    }

    function stopLoop() {
      isRunning = false;
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      if (timerId) {
        clearTimeout(timerId);
        timerId = 0;
      }
    }

    function downgradeQuality(now: number): boolean {
      if (fpsStage === 0) {
        fpsStage = 1;
        activeDpr = 1;
        allowShadow = false;
        renderer.setPixelRatio(1);
        renderer.shadowMap.enabled = false;
        rig.sunLight.castShadow = false;
        fpsWindowStart = now;
        fpsFrames = 0;
        const w = Math.max(1, container?.clientWidth || window.innerWidth);
        const h = Math.max(1, container?.clientHeight || window.innerHeight);
        renderer.setSize(w, h, false);
        return false;
      } else if (fpsStage === 1) {
        fpsStage = 2;
        stopLoop();
        fallbackRef.current();
        return true;
      }
      return true;
    }

    function scheduleNextPageTurn() {
      if (pageTimerId || disposed || isSoftwareGl || reducedMotion) return;
      pageTimerId = window.setTimeout(() => {
        pageTimerId = 0;
        if (disposed || !isVisible || !isIntersecting) return;
        if (currentProgress > 0.78 && !pageTurnActive) {
          pageTurnActive = true;
          pageTurnElapsed = 0;
          wake();
        }
      }, 4200);
    }

    function stepFrame(now: number) {
      if (disposed || !isVisible || !isIntersecting) {
        stopLoop();
        return;
      }

      const rawDt = Math.min(0.08, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      // Measure real FPS on hardware GPUs (skip first 15 warmup frames & software GL)
      if (!isSoftwareGl && fpsStage < 2) {
        if (warmupFrames < 15) {
          warmupFrames++;
          fpsWindowStart = now;
          fpsFrames = 0;
        } else {
          fpsFrames++;
          const elapsedMs = now - fpsWindowStart;
          if (elapsedMs >= 2000) {
            const fps = (fpsFrames * 1000) / elapsedMs;
            fpsWindowStart = now;
            fpsFrames = 0;
            if ((fpsStage === 0 && fps < 24) || (fpsStage === 1 && fps < 20)) {
              if (downgradeQuality(now)) return;
            }
          }
        }
      }

      const targetProgress = scrollProgressRef.current;
      const prevProgress = currentProgress;
      if (isSoftwareGl || reducedMotion) {
        currentProgress = targetProgress;
      } else {
        currentProgress = THREE.MathUtils.damp(currentProgress, targetProgress, 5.2, rawDt);
      }

      const camDelta = Math.abs(currentProgress - targetProgress);
      const stillMovingCam = camDelta > 0.0004 || Math.abs(currentProgress - prevProgress) > 0.0002;

      sampleCameraCurve(currentProgress, camera.aspect, _desiredPos, _desiredTarget);
      camera.position.copy(_desiredPos);
      camera.lookAt(_desiredTarget);

      // Gentle shift in evening sun angle & warmth as the camera travels across the study
      rig.sunLight.position.x = 10 + currentProgress * 16;
      rig.sunLight.intensity = 1.9 + Math.sin(currentProgress * Math.PI) * 0.2;

      // Smoothly trigger one turning page when settling near Zone 4 (Tamil book)
      if (pageTurnActive) {
        pageTurnElapsed += rawDt;
        const u = Math.min(1, pageTurnElapsed / PAGE_TURN_DURATION);
        // Smooth ease-in-out rotation from right page (0) to left page (PI)
        const eased = u * u * (3 - 2 * u);
        rig.turningPagePivot.visible = u > 0.01 && u < 0.99;
        rig.turningPagePivot.rotation.z = eased * Math.PI;
        if (u >= 1) {
          pageTurnActive = false;
          rig.turningPagePivot.visible = false;
          scheduleNextPageTurn();
        }
      } else if (currentProgress > 0.78 && !isSoftwareGl && !reducedMotion) {
        scheduleNextPageTurn();
      }

      renderer.render(rig.scene, camera);

      const keepRunning = stillMovingCam || pageTurnActive;
      if (!keepRunning) {
        // Truly idle: stop rendering loop until scroll, resize, or scheduled page turn wakes it
        stopLoop();
        return;
      }

      if (isSoftwareGl) {
        afterDraw(() => {
          if (!disposed && isRunning) stepFrame(performance.now());
        });
      } else {
        rafId = requestAnimationFrame(stepFrame);
      }
    }

    function wake() {
      if (disposed || !isVisible || !isIntersecting || fpsStage === 2) return;
      if (isRunning) return;
      isRunning = true;
      lastTime = performance.now();
      fpsWindowStart = lastTime;
      fpsFrames = 0;
      if (isSoftwareGl) {
        timerId = window.setTimeout(() => {
          if (!disposed && isRunning) stepFrame(performance.now());
        }, 0);
      } else {
        rafId = requestAnimationFrame(stepFrame);
      }
    }

    // Draw initial frame immediately once mounted
    renderer.render(rig.scene, camera);

    const onScroll = () => wake();
    const onResize = () => {
      if (disposed) return;
      const w = Math.max(1, container.clientWidth || window.innerWidth);
      const h = Math.max(1, container.clientHeight || window.innerHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(fpsStage >= 1 || isSoftwareGl || isLowEndDevice() ? 1 : Math.min(window.devicePixelRatio || 1, 1.5));
      renderer.setSize(w, h, false);
      wake();
    };

    const onVisibilityChange = () => {
      isVisible = document.visibilityState !== 'hidden';
      if (!isVisible) {
        stopLoop();
        if (pageTimerId) {
          clearTimeout(pageTimerId);
          pageTimerId = 0;
        }
      } else {
        wake();
      }
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      stopLoop();
      fallbackRef.current();
    };

    const observer = new IntersectionObserver(
      (entries) => {
        isIntersecting = entries[0]?.isIntersecting ?? true;
        if (!isIntersecting) stopLoop();
        else wake();
      },
      { threshold: 0.01 },
    );
    observer.observe(container);

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });
    document.addEventListener('visibilitychange', onVisibilityChange);
    canvas.addEventListener('webglcontextlost', onContextLost, false);

    return () => {
      disposed = true;
      stopLoop();
      if (pageTimerId) clearTimeout(pageTimerId);
      observer.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      rig.dispose();
      textures.dispose();
      renderer.dispose();
      if (canvas.parentNode === container) {
        container.removeChild(canvas);
      }
    };
  }, [scrollProgressRef, reducedMotion]);

  return <div ref={mountRef} className="w-full h-full" />;
}
