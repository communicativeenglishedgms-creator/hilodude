import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Flame, RotateCcw, Sparkles, Volume2, VolumeX, X } from 'lucide-react';
import {
  HAT_TRICK_PRESETS,
  HatTrickBeat,
  type HatTrickEventDetail,
  type HatTrickPreset,
} from '@/src/services/HatTrickService';
import { useAppStore } from '@/src/store/useAppStore';
import { BuddyAvatar } from '@/src/components/Avatar/BuddyAvatar';

function disposeObjectTree(root: THREE.Object3D): void {
  const disposedGeos = new Set<THREE.BufferGeometry>();
  const disposedMats = new Set<THREE.Material>();
  const disposedTexs = new Set<THREE.Texture>();
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry && !disposedGeos.has(mesh.geometry)) {
      disposedGeos.add(mesh.geometry);
      mesh.geometry.dispose();
    }
    const mats = Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : [];
    for (const m of mats) {
      if (disposedMats.has(m)) continue;
      disposedMats.add(m);
      for (const val of Object.values(m)) {
        if (val instanceof THREE.Texture && !disposedTexs.has(val)) {
          disposedTexs.add(val);
          val.dispose();
        }
      }
      m.dispose();
    }
  });
}

function buildDancerGroup(): {
  root: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftFore: THREE.Group;
  rightFore: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  shades: THREE.Group;
  collar: THREE.Mesh;
} {
  const root = new THREE.Group();
  const body = new THREE.Group();
  body.position.y = 0.85;
  root.add(body);

  const skinMat = new THREE.MeshStandardMaterial({ color: '#C58C63', roughness: 0.58 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: '#D97706', roughness: 0.52, metalness: 0.08 });
  const denimMat = new THREE.MeshStandardMaterial({ color: '#1E3A5F', roughness: 0.72 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.4 });
  const hairMat = new THREE.MeshStandardMaterial({ color: '#1C1613', roughness: 0.76 });
  const goldMat = new THREE.MeshStandardMaterial({ color: '#FBBF24', roughness: 0.25, metalness: 0.88 });
  const shadesMat = new THREE.MeshStandardMaterial({ color: '#0F172A', roughness: 0.12, metalness: 0.75 });

  // Torso (vibrant hero jacket)
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.56, 0.25), shirtMat);
  torso.position.y = 0.28;
  body.add(torso);

  // Inner white tee stripe
  const tee = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.54, 0.26), shoeMat);
  tee.position.y = 0.28;
  body.add(tee);

  // Flip-able stylish collar
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.025, 10, 20), shirtMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.57;
  body.add(collar);

  // Head
  const head = new THREE.Group();
  head.position.y = 0.74;
  body.add(head);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.18, 24, 20), skinMat);
  cranium.scale.set(0.92, 1.05, 0.94);
  head.add(cranium);

  // Cool hair tuft
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.185, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.56), hairMat);
  hair.position.set(0, 0.03, -0.01);
  head.add(hair);

  // Smile
  const smile = new THREE.Mesh(
    new THREE.TorusGeometry(0.05, 0.01, 8, 16, Math.PI),
    new THREE.MeshBasicMaterial({ color: '#FFFFFF' })
  );
  smile.position.set(0, -0.05, 0.155);
  smile.rotation.z = Math.PI;
  head.add(smile);

  // Iconic Sunglasses (drops dramatically in Collar-Flip Swag!)
  const shades = new THREE.Group();
  for (const side of [-1, 1] as const) {
    const lens = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.06, 0.02), shadesMat);
    lens.position.set(side * 0.065, 0.03, 0.165);
    shades.add(lens);
  }
  const bar = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.014, 0.018), goldMat);
  bar.position.set(0, 0.058, 0.168);
  shades.add(bar);
  head.add(shades);

  // Arms
  function makeArm(side: -1 | 1) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.30, 0.49, 0);
    body.add(shoulder);
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.22, 8, 12), shirtMat);
    upper.position.y = -0.15;
    shoulder.add(upper);

    const fore = new THREE.Group();
    fore.position.y = -0.30;
    shoulder.add(fore);
    const lower = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.21, 8, 12), skinMat);
    lower.position.y = -0.13;
    fore.add(lower);
    return { shoulder, fore };
  }
  const lA = makeArm(-1);
  const rA = makeArm(1);

  // Legs
  function makeLeg(side: -1 | 1) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.13, 0.0, 0);
    body.add(hip);
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.56, 8, 12), denimMat);
    leg.position.y = -0.36;
    hip.add(leg);
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 0.24), shoeMat);
    shoe.position.set(0, -0.73, 0.04);
    hip.add(shoe);
    return hip;
  }
  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);

  return {
    root,
    body,
    head,
    leftArm: lA.shoulder,
    rightArm: rA.shoulder,
    leftFore: lA.fore,
    rightFore: rA.fore,
    leftLeg,
    rightLeg,
    shades,
    collar,
  };
}

export function HatTrickDanceModal() {
  const { user, settings, prefs } = useAppStore();
  const [detail, setDetail] = useState<HatTrickEventDetail | null>(null);
  const [preset, setPreset] = useState<HatTrickPreset>(HAT_TRICK_PRESETS[0]);
  const [muted, setMuted] = useState(false);
  const [webglFailed, setWebglFailed] = useState(false);
  const [replayTick, setReplayTick] = useState(0);

  const mountRef = useRef<HTMLDivElement | null>(null);
  const presetRef = useRef<HatTrickPreset>(preset);
  presetRef.current = preset;

  useEffect(() => {
    const onHatTrick = (ev: Event) => {
      const ce = ev as CustomEvent<HatTrickEventDetail>;
      if (!ce.detail) return;
      setDetail(ce.detail);
      setPreset(ce.detail.preset);
      setMuted(false);
      setWebglFailed(false);
      setReplayTick((t) => t + 1);
    };
    window.addEventListener('hilodude:hattrick', onHatTrick);
    return () => window.removeEventListener('hilodude:hattrick', onHatTrick);
  }, []);

  // Original procedural Web Audio beat
  useEffect(() => {
    if (!detail || muted) {
      HatTrickBeat.stop();
      return;
    }
    HatTrickBeat.start(preset.bpm);
    return () => HatTrickBeat.stop();
  }, [detail, muted, preset.bpm, replayTick]);

  // 3D Stage Dance Choreography
  useEffect(() => {
    if (!detail || webglFailed) return;
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      setWebglFailed(true);
      return;
    }

    const w = Math.max(260, container.clientWidth || 360);
    const h = Math.max(260, container.clientHeight || 300);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(38, w / h, 0.1, 20);
    camera.position.set(0, 1.4, 4.1);
    camera.lookAt(0, 1.1, 0);

    // Stage lighting with festive warm key + neon magenta/cyan rim accents
    scene.add(new THREE.HemisphereLight('#FFF4DC', '#1E1B4B', 0.9));
    const key = new THREE.DirectionalLight('#FFE4B5', 2.2);
    key.position.set(2, 4, 3);
    scene.add(key);
    const rimPink = new THREE.PointLight('#EC4899', 2.8, 8);
    rimPink.position.set(-2.2, 2.2, -1);
    scene.add(rimPink);
    const rimCyan = new THREE.PointLight('#14B8A6', 2.8, 8);
    rimCyan.position.set(2.2, 2.2, -1);
    scene.add(rimCyan);

    // Glowing stage floor disc
    const stageDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(1.45, 1.55, 0.14, 36),
      new THREE.MeshStandardMaterial({ color: '#1E1B4B', roughness: 0.25, metalness: 0.65 })
    );
    stageDisc.position.y = -0.02;
    scene.add(stageDisc);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.46, 0.035, 12, 48),
      new THREE.MeshBasicMaterial({ color: preset.accent })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.06;
    scene.add(ring);

    const dancer = buildDancerGroup();
    scene.add(dancer.root);

    // Orbiting celebratory confetti sparks
    const confCount = 48;
    const confMat = new THREE.MeshBasicMaterial({ color: '#FDE047' });
    const confGeo = new THREE.BoxGeometry(0.06, 0.06, 0.02);
    const confetti = new THREE.InstancedMesh(confGeo, confMat, confCount);
    const dummy = new THREE.Object3D();
    const colors = ['#FDE047', '#EC4899', '#14B8A6', '#F97316', '#38BDF8'];
    for (let i = 0; i < confCount; i++) {
      confetti.setColorAt(i, new THREE.Color(colors[i % colors.length]));
    }
    scene.add(confetti);

    let rafId = 0;
    let disposed = false;
    const start = performance.now();

    function animate() {
      if (disposed || !renderer) return;
      const t = (performance.now() - start) / 1000;
      const p = presetRef.current;
      const beatHz = p.bpm / 60;
      const b = t * Math.PI * 2 * beatHz;

      // Iconic wholesome Kollywood hero-inspired procedural choreography
      if (p.id === 'collar_flip') {
        const bounce = Math.abs(Math.sin(b * 0.5)) * 0.14;
        dancer.body.position.y = 0.85 + bounce;
        dancer.body.rotation.y = Math.sin(b * 0.25) * 0.42;
        dancer.root.position.x = Math.sin(b * 0.25) * 0.22;
        dancer.collar.rotation.z = Math.sin(b * 1.0) * 0.18;
        dancer.shades.position.y = THREE.MathUtils.lerp(0.24, 0, Math.min(1, t / 0.8));
        dancer.rightArm.rotation.set(-1.3 + Math.sin(b) * 0.35, 0, -0.5);
        dancer.rightFore.rotation.x = -1.6 + Math.cos(b) * 0.25;
        dancer.leftArm.rotation.set(-0.35, 0, 0.72 + Math.sin(b) * 0.2);
        dancer.leftFore.rotation.x = -0.55;
        dancer.leftLeg.rotation.x = Math.sin(b * 0.5) * 0.38;
        dancer.rightLeg.rotation.x = -Math.sin(b * 0.5) * 0.38;
        dancer.head.rotation.z = Math.sin(b * 0.5) * 0.15;
      } else if (p.id === 'shoulder_groove') {
        dancer.body.position.y = 0.85 + Math.abs(Math.sin(b)) * 0.12;
        dancer.body.rotation.z = Math.sin(b * 0.5) * 0.16;
        dancer.body.rotation.y = Math.sin(b * 0.5) * 0.3;
        dancer.root.position.x = Math.sin(b * 0.5) * 0.35;
        dancer.shades.position.y = 0;
        dancer.leftArm.rotation.set(-0.8 + Math.sin(b) * 0.55, 0, 0.85);
        dancer.leftFore.rotation.x = -1.1;
        dancer.rightArm.rotation.set(-0.8 - Math.sin(b) * 0.55, 0, -0.85);
        dancer.rightFore.rotation.x = -1.1;
        dancer.leftLeg.rotation.z = Math.max(0, Math.sin(b * 0.5)) * 0.25;
        dancer.rightLeg.rotation.z = -Math.max(0, -Math.sin(b * 0.5)) * 0.25;
        dancer.head.rotation.x = Math.sin(b) * 0.14;
      } else {
        // hook_step — fast criss-cross groove & joyful spin!
        dancer.body.position.y = 0.85 + Math.abs(Math.sin(b)) * 0.16;
        dancer.body.rotation.y = Math.sin(t * 1.8) * 0.75 + (t % 4 > 3.2 ? (t - Math.floor(t)) * Math.PI * 2 : 0);
        dancer.root.position.x = Math.sin(b * 0.25) * 0.28;
        dancer.shades.position.y = 0;
        dancer.leftArm.rotation.set(-1.1, Math.sin(b) * 0.65, 0.5 + Math.cos(b) * 0.45);
        dancer.leftFore.rotation.x = -0.9;
        dancer.rightArm.rotation.set(-1.1, -Math.sin(b) * 0.65, -0.5 - Math.cos(b) * 0.45);
        dancer.rightFore.rotation.x = -0.9;
        dancer.leftLeg.rotation.x = Math.sin(b) * 0.42;
        dancer.rightLeg.rotation.x = -Math.sin(b) * 0.42;
        dancer.head.rotation.y = -Math.sin(b * 0.5) * 0.2;
      }

      // Update swirling confetti
      for (let i = 0; i < confCount; i++) {
        const angle = (i / confCount) * Math.PI * 2 + t * (0.7 + (i % 3) * 0.25);
        const radius = 1.15 + Math.sin(t * 1.4 + i) * 0.42;
        const py = ((t * 0.9 + i * 0.17) % 2.6) + 0.15;
        dummy.position.set(Math.cos(angle) * radius, py, Math.sin(angle) * radius);
        dummy.rotation.set(t * 3 + i, t * 2, i);
        dummy.updateMatrix();
        confetti.setMatrixAt(i, dummy.matrix);
      }
      confetti.instanceMatrix.needsUpdate = true;
      (ring.material as THREE.MeshBasicMaterial).color.set(p.accent);

      renderer.render(scene, camera);
      rafId = requestAnimationFrame(animate);
    }
    rafId = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      disposeObjectTree(scene);
      envTarget.dispose();
      renderer?.dispose();
    };
  }, [detail, webglFailed, replayTick]);

  if (!detail) return null;

  return (
    <div
      className="fixed inset-0 z-[90] bg-slate-950/82 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Hat-Trick Celebration Dance"
    >
      <div className="relative max-w-lg w-full rounded-3xl border-[3px] border-amber-400 bg-gradient-to-b from-indigo-950 via-purple-950 to-slate-950 text-white shadow-2xl overflow-hidden">
        <button
          type="button"
          onClick={() => {
            HatTrickBeat.stop();
            setDetail(null);
          }}
          aria-label="Close celebration"
          className="absolute top-3.5 right-3.5 z-10 w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="p-5 pb-2 text-center space-y-1">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400 text-slate-950 font-black text-xs uppercase tracking-wider">
            <Flame className="w-3.5 h-3.5 fill-current" />
            {detail.isPreview ? 'Admin Preview · ' : ''}Hat-Trick Win · {detail.streak}x Streak!
          </div>
          <h2 className="font-display font-bold text-2xl sm:text-3xl tracking-tight text-amber-200">
            {preset.title}
          </h2>
          <p className="text-xs text-purple-200/90">
            {preset.vibeTitle} — {preset.subtitle}
          </p>
        </div>

        {/* 3D Animated Dancer Stage (or cheerful Buddy fallback) */}
        <div className="relative h-72 w-full">
          {!webglFailed ? (
            <div ref={mountRef} className="w-full h-full" />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center gap-2 animate-bounce">
              <BuddyAvatar
                buddyId={user?.buddyId || 'balu'}
                emotion="happy"
                size="lg"
                accessory={String(prefs?.buddyAccessory || 'none')}
                customBuddies={settings.customBuddies}
              />
              <span className="text-xs font-extrabold text-amber-300 inline-flex items-center gap-1">
                <Sparkles className="w-4 h-4" /> SUPERSTAR MOVE!
              </span>
            </div>
          )}
        </div>

        {/* Style selector + Beat toggle */}
        <div className="p-5 pt-2 space-y-3">
          <div className="grid grid-cols-3 gap-2">
            {HAT_TRICK_PRESETS.map((p) => {
              const active = p.id === preset.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setPreset(p);
                    setReplayTick((t) => t + 1);
                  }}
                  className={`px-2 py-2 rounded-xl text-[11px] font-extrabold border transition-all ${
                    active
                      ? 'bg-amber-400 text-slate-950 border-white'
                      : 'bg-white/10 text-white border-white/20 hover:bg-white/20'
                  }`}
                >
                  {p.title}
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold"
            >
              {muted ? <VolumeX className="w-4 h-4 text-rose-300" /> : <Volume2 className="w-4 h-4 text-emerald-300" />}
              {muted ? 'Beat Off' : 'Kuthu Beat On'}
            </button>
            <button
              type="button"
              onClick={() => setReplayTick((t) => t + 1)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold"
            >
              <RotateCcw className="w-4 h-4" /> Replay
            </button>
            <button
              type="button"
              onClick={() => {
                HatTrickBeat.stop();
                setDetail(null);
              }}
              className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs"
            >
              Keep Going!
            </button>
          </div>
          <p className="text-[10px] text-center text-white/55">
            Plays exclusively on continuous 3-win hat-tricks (3, 6, 9…). Original procedural beat &amp; choreography.
          </p>
        </div>
      </div>
    </div>
  );
}
