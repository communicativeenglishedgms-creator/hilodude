import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

function supportsWebGL2(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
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
    const gl = canvas.getContext('webgl2');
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

function createLabelTexture(text: string, sub: string, accent: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = accent ? '#1d4ed8' : '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = accent ? '#1e40af' : '#cbd5e1';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, canvas.width - 6, canvas.height - 6);

  ctx.fillStyle = accent ? '#dbeafe' : '#64748b';
  ctx.font = '600 22px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(sub, canvas.width / 2, 54);

  ctx.fillStyle = accent ? '#ffffff' : '#0f172a';
  ctx.font = '700 48px "Bricolage Grotesque", sans-serif';
  ctx.fillText(text, canvas.width / 2, 114);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Graceful static architectural fallback when WebGL is unavailable or reduced motion is enabled. */
export function HeroSculptureFallback() {
  return (
    <div className="w-full aspect-[4/3] rounded-[18px] border border-slate-200 dark:border-slate-800 bg-[#EFECE5] dark:bg-[#101827] flex items-center justify-center p-6">
      <svg viewBox="0 0 420 300" className="w-full h-auto max-w-[380px]" role="img" aria-label="Layered language blocks showing time, position, and meaning.">
        <ellipse cx="210" cy="242" rx="146" ry="18" fill="#0F172A" opacity="0.09" />
        {/* Timeline arc */}
        <path d="M 64 210 Q 210 42 356 210" fill="none" stroke="#1D4ED8" strokeWidth="2" strokeDasharray="5 6" opacity="0.45" />
        {/* Stacked editorial blocks */}
        <g transform="translate(88 158)">
          <rect width="124" height="52" rx="8" fill="#FFFFFF" className="dark:fill-slate-900" stroke="#CBD5E1" strokeWidth="1.5" />
          <text x="62" y="21" textAnchor="middle" fill="#64748B" className="text-[10px] font-mono-num">PAST</text>
          <text x="62" y="40" textAnchor="middle" fill="#0F172A" className="dark:fill-white text-sm font-display font-bold">walked</text>
        </g>
        <g transform="translate(148 92)">
          <rect width="136" height="56" rx="8" fill="#1D4ED8" />
          <text x="68" y="22" textAnchor="middle" fill="#DBEAFE" className="text-[10px] font-mono-num">NOW</text>
          <text x="68" y="42" textAnchor="middle" fill="#FFFFFF" className="text-sm font-display font-bold">is walking</text>
        </g>
        <g transform="translate(216 158)">
          <rect width="124" height="52" rx="8" fill="#FFFFFF" className="dark:fill-slate-900" stroke="#CBD5E1" strokeWidth="1.5" />
          <text x="62" y="21" textAnchor="middle" fill="#64748B" className="text-[10px] font-mono-num">FUTURE</text>
          <text x="62" y="40" textAnchor="middle" fill="#0F172A" className="dark:fill-white text-sm font-display font-bold">will walk</text>
        </g>
        <circle cx="216" cy="64" r="9" fill="#1D4ED8" />
      </svg>
    </div>
  );
}

/**
 * Lightweight, procedural WebGL spatial language sculpture for the Living English hero.
 * Zero external assets/GLBs. On-demand damped animation, software-WebGL guard, full cleanup.
 */
export default function LivingEnglishHero3D({ reducedMotion }: { reducedMotion: boolean }) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (reducedMotion || !supportsWebGL2()) {
      setFailed(true);
      return;
    }

    const container = mountRef.current;
    if (!container) return;

    const software = isSoftwareWebGL();
    let disposed = false;
    let frameId = 0;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !software,
        powerPreference: 'high-performance',
        alpha: true,
      });
    } catch {
      setFailed(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(software ? 1 : Math.min(window.devicePixelRatio || 1, 2));

    const width = Math.max(240, container.clientWidth);
    const height = Math.max(180, container.clientHeight);
    renderer.setSize(width, height);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 40);
    camera.position.set(0, 1.35, 7.6);
    camera.lookAt(0, 0.1, 0);

    // Studio environment reflections
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    // Warm key + cool sky/ground fill
    const hemi = new THREE.HemisphereLight(0xf1f5f9, 0xcbd5e1, 1.15);
    scene.add(hemi);
    const key = new THREE.DirectionalLight(0xfff7ed, 1.7);
    key.position.set(4, 6, 5);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0xbfdbfe, 0.85);
    rim.position.set(-5, 3, -4);
    scene.add(rim);

    // Root architectural group
    const root = new THREE.Group();
    scene.add(root);

    const disposables: Array<{ dispose: () => void }> = [];

    // Grounded base plinth (two bevelled layered slabs)
    const plinthGeo = new THREE.BoxGeometry(5.2, 0.16, 2.2);
    const plinthMat = new THREE.MeshStandardMaterial({ color: 0xe7e5df, roughness: 0.88, metalness: 0.02 });
    const plinth = new THREE.Mesh(plinthGeo, plinthMat);
    plinth.position.set(0, -1.15, 0);
    root.add(plinth);
    disposables.push(plinthGeo, plinthMat);

    // Cobalt timeline guide rail (half torus arc)
    const arcGeo = new THREE.TorusGeometry(2.05, 0.024, 12, 64, Math.PI);
    const arcMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.35, metalness: 0.3 });
    const arc = new THREE.Mesh(arcGeo, arcMat);
    arc.position.set(0, -0.52, -0.15);
    root.add(arc);
    disposables.push(arcGeo, arcMat);

    // Moving cobalt marker bead along the arc
    const beadGeo = new THREE.SphereGeometry(0.11, 20, 20);
    const beadMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.25, metalness: 0.55 });
    const bead = new THREE.Mesh(beadGeo, beadMat);
    bead.position.set(0, 1.53, -0.15);
    root.add(bead);
    disposables.push(beadGeo, beadMat);

    // Three layered word planes: PAST, NOW (primary cobalt), FUTURE
    const cards: Array<{ mesh: THREE.Group; baseY: number; phase: number }> = [];
    const specs = [
      { word: 'walked', sub: 'PAST', x: -1.65, y: -0.25, z: -0.35, accent: false },
      { word: 'is walking', sub: 'NOW', x: 0, y: 0.24, z: 0.28, accent: true },
      { word: 'will walk', sub: 'FUTURE', x: 1.65, y: -0.25, z: -0.35, accent: false },
    ];

    const bodyGeo = new THREE.BoxGeometry(1.96, 0.62, 0.1);
    disposables.push(bodyGeo);

    for (let i = 0; i < specs.length; i++) {
      const s = specs[i];
      const tex = createLabelTexture(s.word, s.sub, s.accent);
      disposables.push(tex);
      const edgeMat = new THREE.MeshStandardMaterial({
        color: s.accent ? 0x1e40af : 0xe2e8f0,
        roughness: 0.5,
        metalness: 0.1,
      });
      const frontMat = new THREE.MeshStandardMaterial({
        map: tex,
        roughness: s.accent ? 0.36 : 0.62,
        metalness: 0.05,
      });
      const group = new THREE.Group();
      const slab = new THREE.Mesh(bodyGeo, [edgeMat, edgeMat, edgeMat, edgeMat, frontMat, edgeMat]);
      group.add(slab);

      // Subtle vertical support pin connecting block to plinth
      const pinH = s.y + 1.07 - 0.31;
      const pinGeo = new THREE.CylinderGeometry(0.018, 0.018, Math.max(0.1, pinH), 8);
      const pinMat = new THREE.MeshStandardMaterial({ color: s.accent ? 0x1d4ed8 : 0x94a3b8, roughness: 0.4, metalness: 0.35 });
      const pin = new THREE.Mesh(pinGeo, pinMat);
      pin.position.set(0, -0.31 - pinH / 2, 0);
      group.add(pin);

      group.position.set(s.x, s.y, s.z);
      root.add(group);
      cards.push({ mesh: group, baseY: s.y, phase: i * 1.1 });
      disposables.push(edgeMat, frontMat, pinGeo, pinMat);
    }

    let targetRotX = 0.06;
    let targetRotY = -0.14;
    let currRotX = targetRotX;
    let currRotY = targetRotY;
    let startTs = performance.now();

    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;
      targetRotY = -0.12 + nx * 0.28;
      targetRotX = 0.06 + ny * 0.14;
    };
    container.addEventListener('pointermove', onPointerMove, { passive: true });

    const onScroll = () => {
      const scrollRatio = Math.min(1, Math.max(0, window.scrollY / 600));
      targetRotX = 0.06 + scrollRatio * 0.18;
    };
    window.addEventListener('scroll', onScroll, { passive: true });

    const onResize = () => {
      if (disposed) return;
      const w = Math.max(240, container.clientWidth);
      const h = Math.max(180, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 8);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 8);
    };

    const tick = () => {
      if (disposed) return;
      const elapsed = (performance.now() - startTs) / 1000;
      currRotX += (targetRotX - currRotX) * 0.08;
      currRotY += (targetRotY - currRotY) * 0.08;
      root.rotation.x = currRotX;
      root.rotation.y = currRotY;

      // Calm bead glide across timeline arc
      const angle = Math.PI * (0.5 + 0.42 * Math.sin(elapsed * 0.42));
      bead.position.set(Math.cos(angle) * 2.05, -0.52 + Math.sin(angle) * 2.05, -0.15);

      for (const c of cards) {
        c.mesh.position.y = c.baseY + Math.sin(elapsed * 0.8 + c.phase) * 0.035;
      }

      renderer.render(scene, camera);
      if (software) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      container.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      for (const d of disposables) d.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [reducedMotion]);

  if (failed) {
    return <HeroSculptureFallback />;
  }

  return (
    <div className="relative w-full aspect-[4/3] rounded-[18px] border border-slate-200 dark:border-slate-800 bg-[#EFECE5] dark:bg-[#101827] overflow-hidden">
      <div ref={mountRef} className="w-full h-full" aria-hidden="true" />
      <span className="sr-only">
        Interactive three-dimensional language sculpture showing walked (past), is walking (now), and will walk (future).
      </span>
    </div>
  );
}
