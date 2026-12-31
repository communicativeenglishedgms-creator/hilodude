import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { createStudyTextures } from './studyTextures';
import { buildStudyRoom, type StudyHotspotId } from './buildStudyRoom';

export interface StudyRoomCanvasProps {
  darkMode: boolean;
  reducedMotion: boolean;
  wordText: string;
  wordMeaning: string;
  onSelectTarget: (target: StudyHotspotId) => void;
  onFallbackToStill: () => void;
}

const HOTSPOT_LABELS: Record<StudyHotspotId, string> = {
  interview: 'Desk · Open Interview Practice',
  learn: 'Book · Open Learning Studio',
  talk: 'Chairs · Open Real-Life Talk',
  cinema: 'Screen · Open Cinema Practice',
  word: 'Calendar · Jump to Word of the Day',
};

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererEnum = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(rendererEnum) || '');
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
  if (mem <= 2 || cores <= 2) return true;
  if (typeof window !== 'undefined' && window.innerWidth < 600 && (mem <= 3 || cores <= 4)) {
    return true;
  }
  return false;
}

function frameCamera(aspect: number, camera: THREE.PerspectiveCamera) {
  // Fit the entire desk, side chair, open book, screen, calendar, and recessed window comfortably
  // with safe side margins across 320px, 360px, 390px, 768px, 1024px, and 1440px viewports.
  if (aspect < 0.78) {
    camera.fov = 46;
    camera.position.set(0.32, 2.1, 5.75);
    camera.lookAt(0.28, 0.88, -0.15);
  } else if (aspect < 0.95) {
    camera.fov = 44;
    camera.position.set(0.35, 2.05, 5.45);
    camera.lookAt(0.28, 0.88, -0.15);
  } else if (aspect < 1.25) {
    camera.fov = 40;
    camera.position.set(0.35, 1.92, 4.75);
    camera.lookAt(0.28, 0.88, -0.2);
  } else {
    camera.fov = 38;
    camera.position.set(0.45, 1.82, 4.35);
    camera.lookAt(0.25, 0.92, -0.2);
  }
  camera.aspect = aspect;
  camera.updateProjectionMatrix();
}

export function StudyRoomCanvas({
  darkMode,
  reducedMotion,
  wordText,
  wordMeaning,
  onSelectTarget,
  onFallbackToStill,
}: StudyRoomCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const selectRef = useRef(onSelectTarget);
  selectRef.current = onSelectTarget;
  const fallbackRef = useRef(onFallbackToStill);
  fallbackRef.current = onFallbackToStill;
  const themeApplyRef = useRef<((dark: boolean) => void) | null>(null);
  const redrawRef = useRef<((w: string, m: string) => void) | null>(null);
  const renderOnceRef = useRef<(() => void) | null>(null);
  const [hoveredTarget, setHoveredTarget] = useState<StudyHotspotId | null>(null);

  useEffect(() => {
    themeApplyRef.current?.(darkMode);
    renderOnceRef.current?.();
  }, [darkMode]);

  useEffect(() => {
    redrawRef.current?.(wordText, wordMeaning);
    renderOnceRef.current?.();
  }, [wordText, wordMeaning]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const weakDevice = isLowEndDevice();
    const allowShadow = !isSoftwareGl && !weakDevice;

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

    const width = Math.max(1, container.clientWidth || 640);
    const height = Math.max(1, container.clientHeight || 400);

    const activeDpr = isSoftwareGl || weakDevice ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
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
    canvas.setAttribute('role', 'img');
    canvas.setAttribute(
      'aria-label',
      'Interactive study room scene with clickable desk for Interview, book for Learning, chairs for Real-Life Talk, screen for Cinema, and calendar for Word of the Day.',
    );
    container.appendChild(canvas);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const textures = createStudyTextures(maxAniso, wordText, wordMeaning);
    const rig = buildStudyRoom(textures, allowShadow, darkMode);

    themeApplyRef.current = rig.applyTheme;
    redrawRef.current = textures.redrawFontsDependent;

    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 50);
    frameCamera(width / height, camera);
    container.dataset.triangles = String(rig.triangleCount);

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const baseCamPos = camera.position.clone();
    const baseLook = new THREE.Vector3(0.25, 0.92, -0.2);
    let targetOffsetX = 0;
    let targetOffsetY = 0;
    let curOffsetX = 0;
    let curOffsetY = 0;

    let disposed = false;
    let isVisible = document.visibilityState !== 'hidden';
    let isIntersecting = true;
    let rafId = 0;
    let isRunning = false;

    const renderNow = () => {
      if (disposed || !isVisible || !isIntersecting) return;
      renderer.render(rig.scene, camera);
    };
    renderOnceRef.current = renderNow;

    const stopLoop = () => {
      isRunning = false;
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const tick = () => {
      if (disposed || !isVisible || !isIntersecting) {
        stopLoop();
        return;
      }
      if (reducedMotion || isSoftwareGl) {
        curOffsetX = targetOffsetX;
        curOffsetY = targetOffsetY;
      } else {
        curOffsetX += (targetOffsetX - curOffsetX) * 0.12;
        curOffsetY += (targetOffsetY - curOffsetY) * 0.12;
      }
      camera.position.set(baseCamPos.x + curOffsetX, baseCamPos.y + curOffsetY, baseCamPos.z);
      camera.lookAt(baseLook);
      renderer.render(rig.scene, camera);

      if (Math.abs(targetOffsetX - curOffsetX) > 0.001 || Math.abs(targetOffsetY - curOffsetY) > 0.001) {
        rafId = requestAnimationFrame(tick);
      } else {
        stopLoop();
      }
    };

    const wake = () => {
      if (disposed || !isVisible || !isIntersecting || isRunning) return;
      isRunning = true;
      rafId = requestAnimationFrame(tick);
    };

    const pickTarget = (clientX: number, clientY: number): StudyHotspotId | null => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return null;
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(rig.interactiveMeshes, false);
      if (hits.length === 0) return null;
      const target = hits[0].object.userData.studyTarget as StudyHotspotId | undefined;
      return target ?? null;
    };

    const onPointerMove = (e: PointerEvent) => {
      const target = pickTarget(e.clientX, e.clientY);
      setHoveredTarget((prev) => (prev === target ? prev : target));
      canvas.style.cursor = target ? 'pointer' : 'default';

      if (!reducedMotion && !isSoftwareGl) {
        const rect = canvas.getBoundingClientRect();
        const nx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
        const ny = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1;
        targetOffsetX = nx * 0.14;
        targetOffsetY = -ny * 0.06;
        wake();
      }
    };

    const onPointerLeave = () => {
      setHoveredTarget(null);
      canvas.style.cursor = 'default';
      if (!reducedMotion && !isSoftwareGl) {
        targetOffsetX = 0;
        targetOffsetY = 0;
        wake();
      }
    };

    const onClick = (e: MouseEvent) => {
      const target = pickTarget(e.clientX, e.clientY);
      if (target) {
        selectRef.current(target);
      }
    };

    const onResize = () => {
      if (disposed) return;
      const w = Math.max(1, container.clientWidth || 640);
      const h = Math.max(1, container.clientHeight || 400);
      frameCamera(w / h, camera);
      baseCamPos.copy(camera.position);
      baseLook.set(w / h < 1.25 ? 0.28 : 0.25, w / h < 1.25 ? 0.88 : 0.92, -0.2);
      renderer.setSize(w, h, false);
      renderNow();
    };

    const onVisibilityChange = () => {
      isVisible = document.visibilityState !== 'hidden';
      if (!isVisible) stopLoop();
      else renderNow();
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
        else renderNow();
      },
      { threshold: 0.01 },
    );
    observer.observe(container);

    // Draw initial frame and re-render when fonts settle
    renderNow();
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      void document.fonts.ready.then(() => {
        if (disposed) return;
        textures.redrawFontsDependent(wordText, wordMeaning);
        renderNow();
      });
    }

    canvas.addEventListener('pointermove', onPointerMove, { passive: true });
    canvas.addEventListener('pointerleave', onPointerLeave, { passive: true });
    canvas.addEventListener('click', onClick);
    canvas.addEventListener('webglcontextlost', onContextLost, false);
    window.addEventListener('resize', onResize, { passive: true });
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      disposed = true;
      stopLoop();
      themeApplyRef.current = null;
      redrawRef.current = null;
      renderOnceRef.current = null;
      observer.disconnect();
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerleave', onPointerLeave);
      canvas.removeEventListener('click', onClick);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      rig.dispose();
      textures.dispose();
      renderer.dispose();
      if (canvas.parentNode === container) {
        container.removeChild(canvas);
      }
    };
  }, [reducedMotion]);

  return (
    <div ref={mountRef} className="relative w-full h-full select-none">
      {hoveredTarget && (
        <div
          aria-live="polite"
          className="pointer-events-none absolute bottom-3 left-3 px-3 py-1.5 rounded-[4px] bg-[var(--nb-paper-card)] text-[var(--nb-ink)] border border-[var(--hd-rule)] text-xs font-bold"
        >
          {HOTSPOT_LABELS[hoveredTarget]}
        </div>
      )}
    </div>
  );
}
