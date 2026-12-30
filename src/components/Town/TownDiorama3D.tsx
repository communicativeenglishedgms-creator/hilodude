import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import type { ScenarioId } from '@/src/constants/scenarios';
import type { WorldMode } from './TownDioramaStaticSvg';

const MODE_LIGHTING: Record<WorldMode, { sky: number; fog: number; sunColor: number; sunInt: number; hemiTop: number; hemiBot: number }> = {
  talk: { sky: 0xddebf1, fog: 0xddebf1, sunColor: 0xfff0d0, sunInt: 1.55, hemiTop: 0xfff8ea, hemiBot: 0x7c8d74 },
  interview: { sky: 0xd2e0ea, fog: 0xd2e0ea, sunColor: 0xf4f7fc, sunInt: 1.35, hemiTop: 0xe6eff6, hemiBot: 0x6f7f82 },
  vocab: { sky: 0xf1dec0, fog: 0xf1dec0, sunColor: 0xffd088, sunInt: 1.5, hemiTop: 0xffe9c2, hemiBot: 0x7b6f55 },
  tamil: { sky: 0xf0cab8, fog: 0xf0cab8, sunColor: 0xffa675, sunInt: 1.4, hemiTop: 0xffd7c2, hemiBot: 0x6d5d52 },
};

function isSoftwareGl(renderer: THREE.WebGLRenderer): boolean {
  try {
    const gl = renderer.getContext();
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (!ext) return false;
    const info = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '');
    return /swiftshader|llvmpipe|software/i.test(info);
  } catch {
    return false;
  }
}

interface TownDiorama3DProps {
  mode: WorldMode;
  onPickStop: (scenarioId: ScenarioId) => void;
  onFallback: () => void;
}

export default function TownDiorama3D({ mode, onPickStop, onFallback }: TownDiorama3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const modeRef = useRef<WorldMode>(mode);
  const onPickStopRef = useRef(onPickStop);

  modeRef.current = mode;
  onPickStopRef.current = onPickStop;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'low-power' });
    } catch {
      onFallback();
      return;
    }

    if (isSoftwareGl(renderer)) {
      renderer.dispose();
      onFallback();
      return;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    renderer.setPixelRatio(dpr);
    renderer.setSize(container.clientWidth || 640, container.clientHeight || 360);
    renderer.shadowMap.enabled = false;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const initial = MODE_LIGHTING[modeRef.current];
    const currentSky = new THREE.Color(initial.sky);
    const currentSunColor = new THREE.Color(initial.sunColor);
    const currentHemiTop = new THREE.Color(initial.hemiTop);
    scene.background = currentSky;
    scene.fog = new THREE.Fog(initial.fog, 20, 48);

    const camera = new THREE.PerspectiveCamera(
      36,
      (container.clientWidth || 640) / Math.max(1, container.clientHeight || 360),
      0.1,
      100
    );
    camera.position.set(0, 6.2, 16.5);
    camera.lookAt(0, 1.1, 0);

    const hemiLight = new THREE.HemisphereLight(initial.hemiTop, initial.hemiBot, 0.95);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(initial.sunColor, initial.sunInt);
    sunLight.position.set(9, 13, 10);
    scene.add(sunLight);

    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];
    const makeMat = (color: number, roughness = 0.85) => {
      const m = new THREE.MeshStandardMaterial({ color, roughness, metalness: 0.04, flatShading: true });
      materials.push(m);
      return m;
    };
    const makeBox = (w: number, h: number, d: number, color: number) => {
      const g = new THREE.BoxGeometry(w, h, d);
      geometries.push(g);
      return new THREE.Mesh(g, makeMat(color));
    };

    const inkEdgeMat = new THREE.LineBasicMaterial({ color: 0x1c1b19, transparent: true, opacity: 0.55 });
    materials.push(inkEdgeMat);
    const addInkOutline = (mesh: THREE.Mesh) => {
      const edges = new THREE.EdgesGeometry(mesh.geometry);
      geometries.push(edges);
      mesh.add(new THREE.LineSegments(edges, inkEdgeMat));
    };

    // Ground plane & street road
    const ground = makeBox(32, 0.4, 18, 0x8fb094);
    ground.position.set(0, -0.2, -1);
    scene.add(ground);

    const road = makeBox(32, 0.08, 4.4, 0xcabca3);
    road.position.set(0, 0.04, 3.6);
    scene.add(road);

    const dashMat = makeMat(0x1c1b19, 0.9);
    const dashGeo = new THREE.BoxGeometry(1.1, 0.04, 0.14);
    geometries.push(dashGeo);
    for (let x = -12; x <= 12; x += 2.6) {
      const d = new THREE.Mesh(dashGeo, dashMat);
      d.position.set(x, 0.09, 3.6);
      scene.add(d);
    }

    const pickables: Array<{ mesh: THREE.Object3D; scenarioId: ScenarioId }> = [];
    const tagPickable = (group: THREE.Group, scenarioId: ScenarioId) => {
      group.traverse((obj) => {
        obj.userData.scenarioId = scenarioId;
      });
      pickables.push({ mesh: group, scenarioId });
    };

    // 1. Tea Stall
    const tea = new THREE.Group();
    tea.position.set(-7.6, 0, -0.6);
    const teaBody = makeBox(2.5, 2.0, 2.0, 0xfffdf8);
    teaBody.position.y = 1.0;
    addInkOutline(teaBody);
    const teaRoof = makeBox(2.9, 0.35, 2.4, 0xd9432f);
    teaRoof.position.y = 2.18;
    addInkOutline(teaRoof);
    const teaCounter = makeBox(2.2, 0.75, 0.55, 0xe9a820);
    teaCounter.position.set(0, 0.5, 1.02);
    addInkOutline(teaCounter);
    tea.add(teaBody, teaRoof, teaCounter);
    tagPickable(tea, 'meeting_friends');
    scene.add(tea);

    // 2. Bus Stop Shelter + moving little red bus
    const busStop = new THREE.Group();
    busStop.position.set(-3.8, 0, 0.1);
    const bsRoof = makeBox(2.6, 0.25, 1.4, 0xe9a820);
    bsRoof.position.y = 2.15;
    addInkOutline(bsRoof);
    const bsP1 = makeBox(0.16, 2.1, 0.16, 0x1c1b19);
    bsP1.position.set(-1.1, 1.05, -0.4);
    const bsP2 = makeBox(0.16, 2.1, 0.16, 0x1c1b19);
    bsP2.position.set(1.1, 1.05, -0.4);
    const bench = makeBox(1.8, 0.45, 0.5, 0xd9432f);
    bench.position.set(0, 0.32, -0.2);
    addInkOutline(bench);
    busStop.add(bsRoof, bsP1, bsP2, bench);
    tagPickable(busStop, 'bus_stand');
    scene.add(busStop);

    const bus = new THREE.Group();
    bus.position.set(-5.2, 0.58, 3.6);
    const busBody = makeBox(2.5, 1.05, 1.0, 0xd9432f);
    addInkOutline(busBody);
    const busStripe = makeBox(2.54, 0.18, 1.02, 0xe9a820);
    busStripe.position.y = -0.15;
    const busWin = makeBox(2.0, 0.38, 1.03, 0xe7f0f4);
    busWin.position.y = 0.2;
    const wheelGeo = new THREE.CylinderGeometry(0.24, 0.24, 1.12, 10);
    geometries.push(wheelGeo);
    const wheelMat = makeMat(0x1c1b19);
    const w1 = new THREE.Mesh(wheelGeo, wheelMat);
    w1.rotation.x = Math.PI / 2;
    w1.position.set(-0.78, -0.44, 0);
    const w2 = w1.clone();
    w2.position.set(0.78, -0.44, 0);
    bus.add(busBody, busStripe, busWin, w1, w2);
    scene.add(bus);

    // 3. Grocery Shop
    const shop = new THREE.Group();
    shop.position.set(0.0, 0, -0.8);
    const shopBody = makeBox(2.8, 2.3, 2.2, 0xf6e7c5);
    shopBody.position.y = 1.15;
    addInkOutline(shopBody);
    const shopSign = makeBox(3.0, 0.5, 2.45, 0x2f6b4f);
    shopSign.position.y = 2.48;
    addInkOutline(shopSign);
    const crate1 = makeBox(0.55, 0.4, 0.5, 0xd9432f);
    crate1.position.set(-0.7, 0.2, 1.32);
    const crate2 = makeBox(0.55, 0.4, 0.5, 0xe9a820);
    crate2.position.set(0.0, 0.2, 1.32);
    const crate3 = makeBox(0.55, 0.4, 0.5, 0x2f6b4f);
    crate3.position.set(0.7, 0.2, 1.32);
    shop.add(shopBody, shopSign, crate1, crate2, crate3);
    tagPickable(shop, 'grocery');
    scene.add(shop);

    // 4. College Gate
    const college = new THREE.Group();
    college.position.set(4.1, 0, -0.6);
    const colL = makeBox(0.65, 2.8, 0.65, 0xfffdf8);
    colL.position.set(-1.1, 1.4, 0);
    addInkOutline(colL);
    const colR = makeBox(0.65, 2.8, 0.65, 0xfffdf8);
    colR.position.set(1.1, 1.4, 0);
    addInkOutline(colR);
    const colArch = makeBox(3.1, 0.62, 0.85, 0x3d7ea6);
    colArch.position.set(0, 2.95, 0);
    addInkOutline(colArch);
    college.add(colL, colR, colArch);
    tagPickable(college, 'college_admission');
    scene.add(college);

    // 5. Town Office
    const office = new THREE.Group();
    office.position.set(7.9, 0, -1.0);
    const offBody = makeBox(2.9, 3.8, 2.4, 0xe8dfce);
    offBody.position.y = 1.9;
    addInkOutline(offBody);
    const offRoof = makeBox(3.15, 0.35, 2.6, 0x1c1b19);
    offRoof.position.y = 3.9;
    const winGeo = new THREE.BoxGeometry(0.45, 0.45, 0.08);
    geometries.push(winGeo);
    const winMat = makeMat(0x3d7ea6);
    for (let r = 0; r < 3; r++) {
      for (let c = -1; c <= 1; c++) {
        const w = new THREE.Mesh(winGeo, winMat);
        w.position.set(c * 0.78, 1.2 + r * 0.9, 1.22);
        office.add(w);
      }
    }
    const door = makeBox(0.75, 0.95, 0.08, 0xd9432f);
    door.position.set(0, 0.48, 1.22);
    office.add(offBody, offRoof, door);
    tagPickable(office, 'job_interview');
    scene.add(office);

    // Procedural Bear Mascot waving
    const bear = new THREE.Group();
    bear.position.set(2.0, 0, 1.8);
    const bearTorso = makeBox(0.8, 0.9, 0.55, 0xd9432f);
    bearTorso.position.y = 0.72;
    addInkOutline(bearTorso);
    const headGeo = new THREE.SphereGeometry(0.46, 12, 10);
    geometries.push(headGeo);
    const bearMat = makeMat(0x9e6a40);
    const bearHead = new THREE.Mesh(headGeo, bearMat);
    bearHead.position.y = 1.5;
    const earGeo = new THREE.SphereGeometry(0.16, 8, 8);
    geometries.push(earGeo);
    const earL = new THREE.Mesh(earGeo, bearMat);
    earL.position.set(-0.34, 1.85, 0);
    const earR = new THREE.Mesh(earGeo, bearMat);
    earR.position.set(0.34, 1.85, 0);
    const armGeo = new THREE.BoxGeometry(0.22, 0.62, 0.22);
    geometries.push(armGeo);
    const waveArm = new THREE.Mesh(armGeo, bearMat);
    waveArm.position.set(0.55, 1.05, 0);
    waveArm.rotation.z = -0.65;
    bear.add(bearTorso, bearHead, earL, earR, waveArm);
    scene.add(bear);

    // Raycaster for building clicks
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const onPointerClick = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(pickables.map((p) => p.mesh), true);
      if (hits.length > 0) {
        const scenarioId = hits[0].object.userData.scenarioId as ScenarioId | undefined;
        if (scenarioId) onPickStopRef.current(scenarioId);
      }
    };
    renderer.domElement.addEventListener('click', onPointerClick);

    let pointerX = 0;
    let pointerY = 0;
    const onPointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerX = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 1.4;
      pointerY = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 0.55;
    };
    container.addEventListener('pointermove', onPointerMove, { passive: true });

    const onResize = () => {
      const w = container.clientWidth || 640;
      const h = Math.max(1, container.clientHeight || 360);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    // Off-screen & tab-hidden pause
    let isVisible = true;
    let isTabVisible = !document.hidden;
    const observer = new IntersectionObserver(
      (entries) => {
        isVisible = entries.some((e) => e.isIntersecting);
      },
      { threshold: 0.05 }
    );
    observer.observe(container);
    const onVisibility = () => {
      isTabVisible = !document.hidden;
    };
    document.addEventListener('visibilitychange', onVisibility);

    let raf = 0;
    const clock = new THREE.Clock();
    const targetSky = new THREE.Color();
    const targetSun = new THREE.Color();
    const targetHemi = new THREE.Color();

    const animate = () => {
      raf = window.requestAnimationFrame(animate);
      if (!isVisible || !isTabVisible) return;

      const t = clock.getElapsedTime();
      const scrollShift = Math.min(1.8, window.scrollY * 0.0022);

      // Gentle camera parallax + scroll glide
      camera.position.x += (pointerX * 1.4 - camera.position.x) * 0.04;
      camera.position.y += (6.1 - pointerY * 0.6 - scrollShift * 0.55 - camera.position.y) * 0.04;
      camera.position.z += (16.2 + scrollShift * 0.9 - camera.position.z) * 0.04;
      camera.lookAt(0, 1.15, -0.3);

      // Smoothly transition sky & lighting for active mode world
      const m = MODE_LIGHTING[modeRef.current];
      targetSky.setHex(m.sky);
      targetSun.setHex(m.sunColor);
      targetHemi.setHex(m.hemiTop);
      currentSky.lerp(targetSky, 0.06);
      currentSunColor.lerp(targetSun, 0.06);
      currentHemiTop.lerp(targetHemi, 0.06);
      if (scene.fog instanceof THREE.Fog) scene.fog.color.copy(currentSky);
      sunLight.color.copy(currentSunColor);
      sunLight.intensity += (m.sunInt - sunLight.intensity) * 0.06;
      hemiLight.color.copy(currentHemiTop);

      // Subtle living motion: bus cruises, bear waves
      bus.position.x = -12 + ((t * 1.65) % 24);
      waveArm.rotation.z = -0.8 + Math.sin(t * 4.2) * 0.35;
      bear.position.y = Math.abs(Math.sin(t * 2.1)) * 0.06;

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      window.cancelAnimationFrame(raf);
      observer.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('resize', onResize);
      container.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('click', onPointerClick);
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [onFallback]);

  return <div ref={containerRef} className="w-full h-full cursor-pointer" />;
}
