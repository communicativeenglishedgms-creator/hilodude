import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

function supportsWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return false;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch {
    return false;
  }
}

function isSoftwareWebGL(): boolean {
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

function createLabelTexture(
  word: string,
  sub: string,
  accent: boolean,
  darkMode: boolean,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;

  const bg = accent ? '#1d4ed8' : darkMode ? '#2c2924' : '#fffaf0';
  const border = accent ? '#1e3a8a' : darkMode ? '#6b655a' : '#1c1b19';
  const subColor = accent ? '#e0e7ff' : darkMode ? '#d1c8b8' : '#4a463f';
  const wordColor = accent ? '#ffffff' : darkMode ? '#f6f0e4' : '#1c1b19';

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = border;
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, canvas.width - 8, canvas.height - 8);

  // Clean small top accent strip
  if (!accent) {
    ctx.fillStyle = '#d9432f';
    ctx.fillRect(24, 24, 52, 6);
  }

  ctx.fillStyle = subColor;
  ctx.font = '700 28px "Atkinson Hyperlegible", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(sub, canvas.width / 2, 68);

  ctx.fillStyle = wordColor;
  ctx.font = '800 56px "Bricolage Grotesque", system-ui, sans-serif';
  ctx.fillText(word, canvas.width / 2, 138);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** High-contrast static SVG fallback when Lite mode, reduced motion, or WebGL fallback applies. */
export function HeroSculptureFallback() {
  return (
    <div className="w-full aspect-[4/3] rounded-[4px] border border-[var(--hd-rule)] bg-[var(--nb-paper-muted)] flex items-center justify-center p-4 sm:p-6">
      <svg
        viewBox="0 0 460 280"
        className="w-full h-auto max-w-[440px]"
        role="img"
        aria-label="Timeline blocks showing walked (past), is walking (now), and will walk (future)"
      >
        {/* Clean straight timeline rail positioned BELOW all signs */}
        <line x1="48" y1="214" x2="412" y2="214" stroke="#3D7EA6" strokeWidth="4" strokeLinecap="round" />
        <line x1="94" y1="168" x2="94" y2="214" stroke="#4A463F" strokeWidth="2.5" />
        <line x1="230" y1="138" x2="230" y2="214" stroke="#1D4ED8" strokeWidth="3" />
        <line x1="366" y1="168" x2="366" y2="214" stroke="#4A463F" strokeWidth="2.5" />
        <circle cx="94" cy="214" r="6" fill="#4A463F" />
        <circle cx="230" cy="214" r="8" fill="#1D4ED8" />
        <circle cx="366" cy="214" r="6" fill="#4A463F" />

        {/* PAST */}
        <g transform="translate(26 106)">
          <rect width="136" height="66" rx="4" fill="#FFFAF0" stroke="#1C1B19" strokeWidth="2" />
          <text x="68" y="25" textAnchor="middle" fill="#4A463F" fontSize="12" fontWeight="700">PAST</text>
          <text x="68" y="49" textAnchor="middle" fill="#1C1B19" fontSize="19" fontWeight="800">walked</text>
        </g>

        {/* NOW */}
        <g transform="translate(154 68)">
          <rect width="152" height="72" rx="4" fill="#1D4ED8" stroke="#1E3A8A" strokeWidth="2" />
          <text x="76" y="27" textAnchor="middle" fill="#E0E7FF" fontSize="12" fontWeight="700">NOW</text>
          <text x="76" y="53" textAnchor="middle" fill="#FFFFFF" fontSize="20" fontWeight="800">is walking</text>
        </g>

        {/* FUTURE */}
        <g transform="translate(298 106)">
          <rect width="136" height="66" rx="4" fill="#FFFAF0" stroke="#1C1B19" strokeWidth="2" />
          <text x="68" y="25" textAnchor="middle" fill="#4A463F" fontSize="12" fontWeight="700">FUTURE</text>
          <text x="68" y="49" textAnchor="middle" fill="#1C1B19" fontSize="19" fontWeight="800">will walk</text>
        </g>
      </svg>
    </div>
  );
}

/**
 * High-contrast, idle-paused WebGL timeline sculpture for Living English.
 * The timeline guide rail sits cleanly BELOW the three signs so nothing crosses
 * or clips any label at any viewport width.
 */
export default function LivingEnglishHero3D({
  reducedMotion,
  liteMode = false,
  darkMode = false,
}: {
  reducedMotion: boolean;
  liteMode?: boolean;
  darkMode?: boolean;
}) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (reducedMotion || liteMode || !supportsWebGL()) {
      setFailed(true);
      return;
    }
    setFailed(false);

    const container = mountRef.current;
    if (!container) return;

    const software = isSoftwareWebGL();
    let disposed = false;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !software,
        powerPreference: 'default',
        alpha: false,
      });
    } catch {
      setFailed(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.setPixelRatio(software ? 1 : Math.min(window.devicePixelRatio || 1, 1.5));

    const width = Math.max(220, container.clientWidth);
    const height = Math.max(180, container.clientHeight);
    renderer.setSize(width, height, false);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(darkMode ? '#22201c' : '#ebe2d2');

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 40);
    const fitCamera = (w: number, h: number) => {
      const aspect = w / Math.max(1, h);
      camera.aspect = aspect;
      // Dynamically adjust distance so all 3 signs stay fully inside frame on narrow screens
      const dist = aspect < 1.05 ? 9.8 : aspect < 1.35 ? 8.9 : 8.1;
      camera.position.set(0, 0.85, dist);
      camera.lookAt(0, -0.05, 0);
      camera.updateProjectionMatrix();
    };
    fitCamera(width, height);

    const hemi = new THREE.HemisphereLight(0xffffff, 0xc9c0ae, 1.35);
    scene.add(hemi);
    const key = new THREE.DirectionalLight(0xfffaf0, 1.35);
    key.position.set(3, 5, 6);
    scene.add(key);

    const root = new THREE.Group();
    scene.add(root);

    const disposables: Array<{ dispose: () => void }> = [];

    // Grounded base plinth
    const plinthGeo = new THREE.BoxGeometry(5.1, 0.16, 1.7);
    const plinthMat = new THREE.MeshStandardMaterial({
      color: darkMode ? 0x35312b : 0xdcd2c0,
      roughness: 0.9,
      metalness: 0.0,
    });
    const plinth = new THREE.Mesh(plinthGeo, plinthMat);
    plinth.position.set(0, -1.0, 0);
    root.add(plinth);
    disposables.push(plinthGeo, plinthMat);

    // Clean straight horizontal timeline track sitting neatly BELOW all three signs
    const trackGeo = new THREE.BoxGeometry(4.5, 0.055, 0.08);
    const trackMat = new THREE.MeshStandardMaterial({
      color: 0x3d7ea6,
      roughness: 0.5,
      metalness: 0.12,
    });
    const track = new THREE.Mesh(trackGeo, trackMat);
    track.position.set(0, -0.78, 0.14);
    root.add(track);
    disposables.push(trackGeo, trackMat);

    // Three cleanly spaced sign slabs (zero intersection, high contrast)
    const specs = [
      { word: 'walked', sub: 'PAST', x: -1.62, y: -0.02, z: -0.1, accent: false },
      { word: 'is walking', sub: 'NOW', x: 0, y: 0.36, z: 0.22, accent: true },
      { word: 'will walk', sub: 'FUTURE', x: 1.62, y: -0.02, z: -0.1, accent: false },
    ];

    const bodyGeo = new THREE.BoxGeometry(1.44, 0.56, 0.09);
    const dotGeo = new THREE.SphereGeometry(0.065, 16, 16);
    disposables.push(bodyGeo, dotGeo);

    for (const s of specs) {
      const tex = createLabelTexture(s.word, s.sub, s.accent, darkMode);
      disposables.push(tex);
      const edgeMat = new THREE.MeshStandardMaterial({
        color: s.accent ? 0x1e3a8a : darkMode ? 0x57524a : 0x1c1b19,
        roughness: 0.58,
        metalness: 0.04,
      });
      const frontMat = new THREE.MeshBasicMaterial({ map: tex });
      const slab = new THREE.Mesh(bodyGeo, [edgeMat, edgeMat, edgeMat, edgeMat, frontMat, edgeMat]);
      slab.position.set(s.x, s.y, s.z);
      root.add(slab);

      // Vertical support stem descending straight down to track/plinth
      const stemBottom = -0.78;
      const stemTop = s.y - 0.28;
      const stemH = Math.max(0.1, stemTop - stemBottom);
      const stemGeo = new THREE.CylinderGeometry(0.022, 0.022, stemH, 12);
      const stemMat = new THREE.MeshStandardMaterial({
        color: s.accent ? 0x1d4ed8 : darkMode ? 0x9c9385 : 0x4a463f,
        roughness: 0.45,
        metalness: 0.2,
      });
      const stem = new THREE.Mesh(stemGeo, stemMat);
      stem.position.set(s.x, stemBottom + stemH / 2, s.z);
      root.add(stem);

      const dotMat = new THREE.MeshStandardMaterial({
        color: s.accent ? 0x1d4ed8 : 0x3d7ea6,
        roughness: 0.4,
      });
      const dot = new THREE.Mesh(dotGeo, dotMat);
      dot.position.set(s.x, -0.78, 0.14);
      root.add(dot);

      disposables.push(edgeMat, frontMat, stemGeo, stemMat, dotMat);
    }

    root.rotation.set(0.04, -0.06, 0);

    let targetRotX = 0.04;
    let targetRotY = -0.06;
    let currRotX = targetRotX;
    let currRotY = targetRotY;
    let rafId = 0;
    let isRunning = false;
    let isVisible = document.visibilityState !== 'hidden';
    let isIntersecting = true;

    const renderOnce = () => {
      if (disposed || !isVisible || !isIntersecting) return;
      renderer.render(scene, camera);
    };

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
      currRotX += (targetRotX - currRotX) * 0.12;
      currRotY += (targetRotY - currRotY) * 0.12;
      root.rotation.set(currRotX, currRotY, 0);
      renderer.render(scene, camera);

      if (Math.abs(targetRotX - currRotX) > 0.001 || Math.abs(targetRotY - currRotY) > 0.001) {
        rafId = requestAnimationFrame(tick);
      } else {
        stopLoop();
      }
    };

    const wake = () => {
      if (disposed || !isVisible || !isIntersecting || isRunning || software) {
        if (software) renderOnce();
        return;
      }
      isRunning = true;
      rafId = requestAnimationFrame(tick);
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;
      targetRotY = -0.06 + nx * 0.18;
      targetRotX = 0.04 + ny * 0.09;
      wake();
    };

    const onPointerLeave = () => {
      targetRotY = -0.06;
      targetRotX = 0.04;
      wake();
    };

    const onResize = () => {
      if (disposed) return;
      const w = Math.max(220, container.clientWidth);
      const h = Math.max(180, container.clientHeight);
      fitCamera(w, h);
      renderer.setSize(w, h, false);
      renderOnce();
    };

    const onVisibility = () => {
      isVisible = document.visibilityState !== 'hidden';
      if (!isVisible) stopLoop();
      else renderOnce();
    };

    const observer = new IntersectionObserver(
      (entries) => {
        isIntersecting = entries[0]?.isIntersecting ?? true;
        if (!isIntersecting) stopLoop();
        else renderOnce();
      },
      { threshold: 0.01 },
    );
    observer.observe(container);

    // Draw initial crisp frame immediately and re-draw after fonts finish loading
    renderOnce();
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      void document.fonts.ready.then(() => {
        if (disposed) return;
        renderOnce();
      });
    }

    container.addEventListener('pointermove', onPointerMove, { passive: true });
    container.addEventListener('pointerleave', onPointerLeave, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      disposed = true;
      stopLoop();
      observer.disconnect();
      container.removeEventListener('pointermove', onPointerMove);
      container.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVisibility);
      for (const d of disposables) d.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [reducedMotion, liteMode, darkMode]);

  if (failed || liteMode || reducedMotion) {
    return <HeroSculptureFallback />;
  }

  return (
    <div className="relative w-full aspect-[4/3] rounded-[4px] border border-[var(--hd-rule)] bg-[var(--nb-paper-muted)] overflow-hidden">
      <div ref={mountRef} className="w-full h-full" aria-hidden="true" />
      <span className="sr-only">
        Timeline showing walked (past), is walking (now), and will walk (future).
      </span>
    </div>
  );
}
