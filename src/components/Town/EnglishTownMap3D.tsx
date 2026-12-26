import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { BuddyId } from '@/src/types';
import { BUDDIES, normalizeBuddyId } from '@/src/constants/config';
import type { TownBuildingId } from './EnglishTownMap';

export interface Town3DNodeMeta {
  id: TownBuildingId;
  label: string;
  x: number;
  z: number;
  roofY: number;
  labelY: number;
  color: string;
}

export const TOWN_3D_NODES: Town3DNodeMeta[] = [
  { id: 'house', label: 'My House', x: -7.6, z: 1.8, roofY: 3.1, labelY: 0.0, color: '#D9648F' },
  { id: 'school', label: 'School', x: -4.8, z: -4.2, roofY: 4.5, labelY: 0.0, color: '#E09A34' },
  { id: 'interview', label: 'Interview Hall', x: 0.0, z: -6.2, roofY: 4.9, labelY: 0.0, color: '#4F60D1' },
  { id: 'practice', label: 'Practice Park', x: 5.2, z: -3.6, roofY: 3.4, labelY: 0.0, color: '#3D9C76' },
  { id: 'scenarios', label: 'Real-Life Plaza', x: -2.9, z: 4.8, roofY: 3.0, labelY: 0.0, color: '#D67042' },
  { id: 'cinema', label: 'Cinema', x: 2.8, z: 4.5, roofY: 3.9, labelY: 0.0, color: '#475569' },
  { id: 'cafe', label: 'Buddy Café', x: 7.7, z: 1.4, roofY: 3.4, labelY: 0.0, color: '#2F8F9D' },
];

function detectSoftwareGl(gl: WebGLRenderingContext | WebGL2RenderingContext): boolean {
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (!ext) return false;
    const renderer = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '');
    return /swiftshader|llvmpipe|software|angle.*swiftshader/i.test(renderer);
  } catch {
    return false;
  }
}

function makeRoadSegment(a: THREE.Vector3, b: THREE.Vector3, mat: THREE.Material, width = 1.05): THREE.Mesh {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, 0.08, len + 0.55), mat);
  mesh.position.set((a.x + b.x) / 2, 0.04, (a.z + b.z) / 2);
  mesh.rotation.y = Math.atan2(dir.x, dir.z);
  mesh.receiveShadow = true;
  return mesh;
}

function buildWindowMesh(w: number, h: number, mat: THREE.MeshStandardMaterial): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.12), mat);
  return mesh;
}

function buildCompositeBuilding(
  id: TownBuildingId,
  windowMat: THREE.MeshStandardMaterial,
  warmTrimMat: THREE.MeshStandardMaterial
): THREE.Group {
  const g = new THREE.Group();
  g.userData.buildingId = id;

  const markShadow = (obj: THREE.Mesh) => {
    obj.castShadow = true;
    obj.receiveShadow = true;
    obj.userData.buildingId = id;
    return obj;
  };

  if (id === 'house') {
    // Grounded foundation pad
    const pad = markShadow(new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.18, 2.5), warmTrimMat));
    pad.position.y = 0.09;
    g.add(pad);
    // Warm cottage walls
    const body = markShadow(
      new THREE.Mesh(
        new THREE.BoxGeometry(2.1, 1.45, 1.85),
        new THREE.MeshStandardMaterial({ color: 0xf7e1dc, roughness: 0.78 })
      )
    );
    body.position.y = 0.9;
    g.add(body);
    // Pitched terracotta roof
    const roof = markShadow(
      new THREE.Mesh(
        new THREE.ConeGeometry(1.75, 1.15, 4),
        new THREE.MeshStandardMaterial({ color: 0xd9648f, roughness: 0.65 })
      )
    );
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 2.15;
    g.add(roof);
    // Chimney
    const chimney = markShadow(
      new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.75, 0.32),
        new THREE.MeshStandardMaterial({ color: 0x9c4260, roughness: 0.85 })
      )
    );
    chimney.position.set(0.55, 2.35, -0.35);
    g.add(chimney);
    // Front door & porch step
    const door = markShadow(
      new THREE.Mesh(
        new THREE.BoxGeometry(0.46, 0.82, 0.12),
        new THREE.MeshStandardMaterial({ color: 0x6f4338, roughness: 0.72 })
      )
    );
    door.position.set(-0.32, 0.58, 0.94);
    g.add(door);
    // Glowing window
    const win = buildWindowMesh(0.58, 0.48, windowMat);
    win.position.set(0.45, 0.96, 0.94);
    win.userData.buildingId = id;
    g.add(win);
    const winSide = buildWindowMesh(0.5, 0.45, windowMat);
    winSide.rotation.y = Math.PI / 2;
    winSide.position.set(1.06, 0.96, 0);
    winSide.userData.buildingId = id;
    g.add(winSide);
    return g;
  }

  if (id === 'school') {
    const pad = markShadow(new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.18, 2.4), warmTrimMat));
    pad.position.y = 0.09;
    g.add(pad);
    const body = markShadow(
      new THREE.Mesh(
        new THREE.BoxGeometry(2.9, 1.55, 1.8),
        new THREE.MeshStandardMaterial({ color: 0xf4dfb4, roughness: 0.75 })
      )
    );
    body.position.y = 0.95;
    g.add(body);
    const roof = markShadow(
      new THREE.Mesh(
        new THREE.BoxGeometry(3.15, 0.42, 2.05),
        new THREE.MeshStandardMaterial({ color: 0xd98a2b, roughness: 0.62 })
      )
    );
    roof.position.y = 1.9;
    g.add(roof);
    // Bell / clock tower
    const tower = markShadow(
      new THREE.Mesh(
        new THREE.BoxGeometry(0.95, 1.45, 0.95),
        new THREE.MeshStandardMaterial({ color: 0xf6e6c3, roughness: 0.72 })
      )
    );
    tower.position.y = 2.7;
    g.add(tower);
    const spire = markShadow(
      new THREE.Mesh(
        new THREE.ConeGeometry(0.76, 0.95, 4),
        new THREE.MeshStandardMaterial({ color: 0xa86418, roughness: 0.58 })
      )
    );
    spire.rotation.y = Math.PI / 4;
    spire.position.y = 3.88;
    g.add(spire);
    // Clock face disc
    const clock = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.24, 0.08, 16),
      new THREE.MeshStandardMaterial({ color: 0xfff8e1, roughness: 0.4, emissive: 0xffd27d, emissiveIntensity: 0.25 })
    );
    clock.rotation.x = Math.PI / 2;
    clock.position.set(0, 2.85, 0.49);
    clock.userData.buildingId = id;
    g.add(clock);
    // Flag pole
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.03, 0.03, 0.7, 8),
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.6, roughness: 0.3 })
    );
    pole.position.set(0, 4.65, 0);
    g.add(pole);
    // Windows row
    for (const wx of [-0.95, -0.35, 0.35, 0.95]) {
      const w = buildWindowMesh(0.38, 0.52, windowMat);
      w.position.set(wx, 1.05, 0.91);
      w.userData.buildingId = id;
      g.add(w);
    }
    return g;
  }

  if (id === 'interview') {
    // Grand pillared dome hall
    const step1 = markShadow(new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.22, 3.0), warmTrimMat));
    step1.position.y = 0.11;
    g.add(step1);
    const step2 = markShadow(new THREE.Mesh(new THREE.BoxGeometry(3.35, 0.2, 2.55), warmTrimMat));
    step2.position.y = 0.32;
    g.add(step2);
    const hall = markShadow(
      new THREE.Mesh(
        new THREE.BoxGeometry(2.9, 1.95, 2.15),
        new THREE.MeshStandardMaterial({ color: 0xe6ecfc, roughness: 0.65 })
      )
    );
    hall.position.y = 1.38;
    g.add(hall);
    // Classical front columns
    const colMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55 });
    for (const cx of [-1.05, -0.35, 0.35, 1.05]) {
      const col = markShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 1.85, 12), colMat));
      col.position.set(cx, 1.32, 1.24);
      g.add(col);
    }
    // Roof cornice & royal indigo dome
    const cornice = markShadow(
      new THREE.Mesh(
        new THREE.BoxGeometry(3.3, 0.34, 2.75),
        new THREE.MeshStandardMaterial({ color: 0x3b49a8, roughness: 0.55 })
      )
    );
    cornice.position.y = 2.48;
    g.add(cornice);
    const drum = markShadow(
      new THREE.Mesh(
        new THREE.CylinderGeometry(0.95, 1.05, 0.6, 20),
        new THREE.MeshStandardMaterial({ color: 0xf1f5ff, roughness: 0.6 })
      )
    );
    drum.position.y = 2.95;
    g.add(drum);
    const dome = markShadow(
      new THREE.Mesh(
        new THREE.SphereGeometry(0.98, 22, 16, 0, Math.PI * 2, 0, Math.PI / 2),
        new THREE.MeshStandardMaterial({ color: 0x4f60d1, roughness: 0.42, metalness: 0.2 })
      )
    );
    dome.position.y = 3.22;
    g.add(dome);
    const finial = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 12, 12),
      new THREE.MeshStandardMaterial({ color: 0xf5b841, metalness: 0.65, roughness: 0.28 })
    );
    finial.position.y = 4.28;
    g.add(finial);
    for (const wx of [-0.95, 0.95]) {
      const w = buildWindowMesh(0.42, 0.68, windowMat);
      w.position.set(wx, 1.4, 1.09);
      w.userData.buildingId = id;
      g.add(w);
    }
    return g;
  }

  if (id === 'practice') {
    // Octagonal park gazebo pavilion
    const deck = markShadow(
      new THREE.Mesh(
        new THREE.CylinderGeometry(1.75, 1.85, 0.26, 8),
        new THREE.MeshStandardMaterial({ color: 0xd9cbb0, roughness: 0.85 })
      )
    );
    deck.position.y = 0.13;
    g.add(deck);
    const postMat = new THREE.MeshStandardMaterial({ color: 0x8f6b47, roughness: 0.78 });
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const post = markShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 1.75, 8), postMat));
      post.position.set(Math.cos(ang) * 1.32, 1.1, Math.sin(ang) * 1.32);
      g.add(post);
    }
    const roof = markShadow(
      new THREE.Mesh(
        new THREE.ConeGeometry(1.85, 1.15, 8),
        new THREE.MeshStandardMaterial({ color: 0x3d9c76, roughness: 0.62 })
      )
    );
    roof.position.y = 2.45;
    g.add(roof);
    const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 12), windowMat);
    lantern.position.y = 1.65;
    lantern.userData.buildingId = id;
    g.add(lantern);
    return g;
  }

  if (id === 'scenarios') {
    // Market plaza with two striped awning stalls + stone fountain
    const plaza = markShadow(new THREE.Mesh(new THREE.CylinderGeometry(2.15, 2.25, 0.16, 16), warmTrimMat));
    plaza.position.y = 0.08;
    g.add(plaza);
    const stallColors = [0xd67042, 0xe89c3a];
    for (let i = 0; i < 2; i++) {
      const sx = i === 0 ? -0.95 : 0.95;
      const base = markShadow(
        new THREE.Mesh(
          new THREE.BoxGeometry(1.15, 1.05, 1.1),
          new THREE.MeshStandardMaterial({ color: 0xf7e7d8, roughness: 0.78 })
        )
      );
      base.position.set(sx, 0.68, -0.35);
      g.add(base);
      const awning = markShadow(
        new THREE.Mesh(
          new THREE.BoxGeometry(1.32, 0.28, 1.45),
          new THREE.MeshStandardMaterial({ color: stallColors[i], roughness: 0.6 })
        )
      );
      awning.position.set(sx, 1.38, -0.2);
      awning.rotation.x = 0.18;
      g.add(awning);
      const w = buildWindowMesh(0.65, 0.45, windowMat);
      w.position.set(sx, 0.85, 0.21);
      w.userData.buildingId = id;
      g.add(w);
    }
    const basin = markShadow(
      new THREE.Mesh(
        new THREE.CylinderGeometry(0.55, 0.62, 0.34, 14),
        new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.72 })
      )
    );
    basin.position.set(0, 0.32, 0.95);
    g.add(basin);
    const water = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.45, 0.08, 14),
      new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, roughness: 0.1, transmission: 0.25, clearcoat: 0.8 })
    );
    water.position.set(0, 0.47, 0.95);
    g.add(water);
    return g;
  }

  if (id === 'cinema') {
    const pad = markShadow(new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.18, 2.5), warmTrimMat));
    pad.position.y = 0.09;
    g.add(pad);
    const body = markShadow(
      new THREE.Mesh(
        new THREE.BoxGeometry(2.75, 2.15, 1.95),
        new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.65 })
      )
    );
    body.position.y = 1.24;
    g.add(body);
    const crown = markShadow(
      new THREE.Mesh(
        new THREE.BoxGeometry(2.1, 0.72, 1.55),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.58 })
      )
    );
    crown.position.y = 2.66;
    g.add(crown);
    // Warm marquee canopy
    const marquee = markShadow(
      new THREE.Mesh(
        new THREE.BoxGeometry(2.55, 0.36, 0.88),
        new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.42 })
      )
    );
    marquee.position.set(0, 1.38, 1.25);
    g.add(marquee);
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 0.26, 0.12),
      new THREE.MeshStandardMaterial({
        color: 0xfef3c7,
        emissive: 0xfbbf24,
        emissiveIntensity: 0.75,
        roughness: 0.3,
      })
    );
    sign.position.set(0, 1.4, 1.7);
    sign.userData.buildingId = id;
    g.add(sign);
    // Glowing cinema lobby windows
    for (const wx of [-0.72, 0, 0.72]) {
      const w = buildWindowMesh(0.45, 0.65, windowMat);
      w.position.set(wx, 0.58, 0.99);
      w.userData.buildingId = id;
      g.add(w);
    }
    return g;
  }

  // Buddy Café
  const patio = markShadow(
    new THREE.Mesh(
      new THREE.CylinderGeometry(1.75, 1.85, 0.16, 16),
      new THREE.MeshStandardMaterial({ color: 0xe6dac7, roughness: 0.85 })
    )
  );
  patio.position.y = 0.08;
  g.add(patio);
  const body = markShadow(
    new THREE.Mesh(
      new THREE.CylinderGeometry(1.22, 1.28, 1.75, 20),
      new THREE.MeshStandardMaterial({ color: 0xf2f7f7, roughness: 0.68 })
    )
  );
  body.position.y = 1.02;
  g.add(body);
  const awning = markShadow(
    new THREE.Mesh(
      new THREE.CylinderGeometry(1.42, 1.56, 0.42, 20),
      new THREE.MeshStandardMaterial({ color: 0x2f8f9d, roughness: 0.56 })
    )
  );
  awning.position.y = 1.98;
  g.add(awning);
  // Rooftop teacup emblem
  const cup = markShadow(
    new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.32, 0.55, 16),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35 })
    )
  );
  cup.position.y = 2.48;
  g.add(cup);
  const coffee = new THREE.Mesh(
    new THREE.CylinderGeometry(0.35, 0.35, 0.06, 16),
    new THREE.MeshStandardMaterial({ color: 0x6f4e37, roughness: 0.4 })
  );
  coffee.position.y = 2.74;
  g.add(coffee);
  const win = buildWindowMesh(0.76, 0.55, windowMat);
  win.position.set(0, 1.02, 1.22);
  win.userData.buildingId = id;
  g.add(win);
  return g;
}

function build3DBuddy(buddyId: BuddyId): THREE.Group {
  const id = normalizeBuddyId(buddyId);
  const meta = BUDDIES[id];
  const primary = new THREE.Color(meta.primaryColor);
  const secondary = new THREE.Color(meta.secondaryColor);
  const accent = new THREE.Color(meta.accentColor);

  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: primary, roughness: 0.62 });
  const bellyMat = new THREE.MeshStandardMaterial({ color: secondary, roughness: 0.68 });
  const accentMat = new THREE.MeshStandardMaterial({ color: accent, roughness: 0.4, emissive: accent, emissiveIntensity: 0.18 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.25 });

  // Glowing pedestal ring so the buddy stands clearly above the selected building
  const halo = new THREE.Mesh(
    new THREE.CylinderGeometry(0.58, 0.68, 0.12, 20),
    new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfbbf24, emissiveIntensity: 0.55, roughness: 0.3 })
  );
  halo.position.y = 0.06;
  g.add(halo);

  // Body & Head
  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 14), bodyMat);
  torso.scale.set(1, 1.1, 0.92);
  torso.position.y = 0.52;
  torso.castShadow = true;
  g.add(torso);

  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 12), bellyMat);
  belly.position.set(0, 0.48, 0.26);
  g.add(belly);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.38, 16, 14), bodyMat);
  head.position.y = 1.05;
  head.castShadow = true;
  g.add(head);

  // Small crisp dot eyes
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), eyeMat);
  eyeL.position.set(-0.14, 1.09, 0.34);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.14;
  g.add(eyeL, eyeR);

  // Distinct species cues
  if (id === 'luna_fox') {
    const earGeo = new THREE.ConeGeometry(0.14, 0.34, 8);
    const eL = new THREE.Mesh(earGeo, bodyMat);
    eL.position.set(-0.22, 1.44, 0);
    eL.rotation.z = 0.22;
    const eR = eL.clone();
    eR.position.x = 0.22;
    eR.rotation.z = -0.22;
    g.add(eL, eR);
  } else if (id === 'robo_buddy') {
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.26, 8), accentMat);
    stem.position.y = 1.5;
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 10), accentMat);
    bulb.position.y = 1.66;
    g.add(stem, bulb);
  } else if (id === 'baby_dragon') {
    const hornGeo = new THREE.ConeGeometry(0.08, 0.24, 8);
    const hL = new THREE.Mesh(hornGeo, bellyMat);
    hL.position.set(-0.18, 1.42, 0.02);
    hL.rotation.z = 0.25;
    const hR = hL.clone();
    hR.position.x = 0.18;
    hR.rotation.z = -0.25;
    g.add(hL, hR);
  } else if (id === 'hoot_owl') {
    const tuftGeo = new THREE.ConeGeometry(0.1, 0.22, 6);
    const tL = new THREE.Mesh(tuftGeo, bodyMat);
    tL.position.set(-0.24, 1.38, 0);
    tL.rotation.z = 0.35;
    const tR = tL.clone();
    tR.position.x = 0.24;
    tR.rotation.z = -0.35;
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.18, 4), accentMat);
    beak.rotation.x = Math.PI / 2;
    beak.position.set(0, 1.0, 0.42);
    g.add(tL, tR, beak);
  } else if (id === 'star_kid') {
    const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.15, 0), accentMat);
    crest.position.set(0, 1.48, 0.08);
    g.add(crest);
  } else {
    // Bear & Panda round ears
    const earMat = id === 'pixel_panda' ? new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 }) : bodyMat;
    const eL = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 12), earMat);
    eL.position.set(-0.28, 1.36, 0);
    const eR = eL.clone();
    eR.position.x = 0.28;
    g.add(eL, eR);
  }

  return g;
}

interface ProjectedLabel {
  id: TownBuildingId;
  label: string;
  xPct: number;
  yPct: number;
  visible: boolean;
}

interface EnglishTownMap3DProps {
  buddyId: BuddyId;
  selectedId: TownBuildingId;
  isNight: boolean;
  onSelectBuilding: (id: TownBuildingId) => void;
  onEnterBuilding: (id: TownBuildingId) => void;
  onFallbackTo2D: () => void;
}

export function EnglishTownMap3D({
  buddyId,
  selectedId,
  isNight,
  onSelectBuilding,
  onEnterBuilding,
  onFallbackTo2D,
}: EnglishTownMap3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const targetIdRef = useRef<TownBuildingId>(selectedId);
  const isNightRef = useRef<boolean>(isNight);
  const [labels, setLabels] = useState<ProjectedLabel[]>([]);
  const selectCbRef = useRef(onSelectBuilding);
  const enterCbRef = useRef(onEnterBuilding);

  selectCbRef.current = onSelectBuilding;
  enterCbRef.current = onEnterBuilding;
  isNightRef.current = isNight;

  useEffect(() => {
    targetIdRef.current = selectedId;
  }, [selectedId]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = Math.max(container.clientWidth, 300);
    const height = Math.max(container.clientHeight, 260);

    let renderer: THREE.WebGLRenderer;
    try {
      const testCanvas = document.createElement('canvas');
      const gl = testCanvas.getContext('webgl2') || testCanvas.getContext('webgl');
      if (!gl) {
        onFallbackTo2D();
        return;
      }
      const software = detectSoftwareGl(gl);
      renderer = new THREE.WebGLRenderer({
        antialias: !software,
        alpha: false,
        powerPreference: 'default',
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, software ? 1 : 2));
      renderer.setSize(width, height);
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.08;
      renderer.shadowMap.enabled = !software;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.outputColorSpace = THREE.SRGBColorSpace;
    } catch {
      onFallbackTo2D();
      return;
    }

    container.appendChild(renderer.domElement);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'manipulation';

    const onContextLost = (e: Event) => {
      e.preventDefault();
      onFallbackTo2D();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    const scene = new THREE.Scene();
    const dayBg = new THREE.Color(0x93d1ff);
    const nightBg = new THREE.Color(0x0b1433);
    scene.background = (isNightRef.current ? nightBg : dayBg).clone();
    scene.fog = new THREE.Fog(scene.background.clone(), 24, 58);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 120);
    camera.position.set(0, 13.8, 17.8);
    camera.lookAt(0, 0.8, 0.2);

    // 3-point warm/cool lighting rig animated smoothly over ~1.5s between day & night
    const hemi = new THREE.HemisphereLight(0xdff2ff, 0x6ea862, isNightRef.current ? 0.35 : 0.95);
    scene.add(hemi);

    const sunLight = new THREE.DirectionalLight(0xfff1d0, isNightRef.current ? 0.2 : 1.75);
    sunLight.position.set(14, 22, 12);
    sunLight.castShadow = renderer.shadowMap.enabled;
    sunLight.shadow.mapSize.set(1024, 1024);
    sunLight.shadow.camera.left = -16;
    sunLight.shadow.camera.right = 16;
    sunLight.shadow.camera.top = 14;
    sunLight.shadow.camera.bottom = -14;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.03;
    scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight(0x8bb9ff, isNightRef.current ? 0.65 : 0.35);
    rimLight.position.set(-14, 10, -14);
    scene.add(rimLight);

    // Sky Sun, Moon & Night Stars
    const sunOrb = new THREE.Mesh(
      new THREE.SphereGeometry(1.35, 20, 20),
      new THREE.MeshBasicMaterial({ color: 0xfde047 })
    );
    sunOrb.position.set(11, isNightRef.current ? -6 : 11.5, -18);
    scene.add(sunOrb);

    const moonOrb = new THREE.Mesh(
      new THREE.SphereGeometry(1.1, 20, 20),
      new THREE.MeshBasicMaterial({ color: 0xfef9e7 })
    );
    moonOrb.position.set(-10, isNightRef.current ? 11 : -6, -18);
    scene.add(moonOrb);

    const starCoords = new Float32Array(70 * 3);
    for (let i = 0; i < 70; i++) {
      starCoords[i * 3] = (Math.random() - 0.5) * 44;
      starCoords[i * 3 + 1] = 6 + Math.random() * 14;
      starCoords[i * 3 + 2] = -14 - Math.random() * 14;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starCoords, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0xfef9c3,
      size: 0.28,
      transparent: true,
      opacity: isNightRef.current ? 0.95 : 0,
    });
    const stars = new THREE.Points(starGeo, starMat);
    scene.add(stars);

    // Rolling meadow ground & sparkling water pond
    const grassMat = new THREE.MeshStandardMaterial({ color: 0x74b86b, roughness: 0.92 });
    const ground = new THREE.Mesh(new THREE.CylinderGeometry(14.5, 16, 1.4, 48), grassMat);
    ground.position.y = -0.7;
    ground.receiveShadow = true;
    scene.add(ground);

    const pond = new THREE.Mesh(
      new THREE.CylinderGeometry(2.6, 2.6, 0.08, 28),
      new THREE.MeshPhysicalMaterial({
        color: 0x38bdf8,
        roughness: 0.12,
        metalness: 0.05,
        clearcoat: 0.85,
        transmission: 0.15,
      })
    );
    pond.position.set(0.2, 0.03, 0.4);
    pond.scale.set(1.25, 1, 0.82);
    scene.add(pond);

    // Road network connecting all buildings through central plaza ring
    const roadMat = new THREE.MeshStandardMaterial({ color: 0xd9c3a3, roughness: 0.95 });
    const hub = new THREE.Vector3(0, 0, -1.9);
    const frontHub = new THREE.Vector3(0, 0, 2.8);
    scene.add(
      makeRoadSegment(new THREE.Vector3(-7.6, 0, 1.8), new THREE.Vector3(-4.8, 0, -4.2), roadMat),
      makeRoadSegment(new THREE.Vector3(-4.8, 0, -4.2), new THREE.Vector3(0, 0, -6.2), roadMat),
      makeRoadSegment(new THREE.Vector3(0, 0, -6.2), new THREE.Vector3(5.2, 0, -3.6), roadMat),
      makeRoadSegment(new THREE.Vector3(5.2, 0, -3.6), new THREE.Vector3(7.7, 0, 1.4), roadMat),
      makeRoadSegment(new THREE.Vector3(-7.6, 0, 1.8), new THREE.Vector3(-2.9, 0, 4.8), roadMat),
      makeRoadSegment(new THREE.Vector3(-2.9, 0, 4.8), new THREE.Vector3(2.8, 0, 4.5), roadMat),
      makeRoadSegment(new THREE.Vector3(2.8, 0, 4.5), new THREE.Vector3(7.7, 0, 1.4), roadMat),
      makeRoadSegment(new THREE.Vector3(0, 0, -6.2), hub, roadMat, 0.85),
      makeRoadSegment(frontHub, new THREE.Vector3(-2.9, 0, 4.8), roadMat, 0.8),
      makeRoadSegment(frontHub, new THREE.Vector3(2.8, 0, 4.5), roadMat, 0.8)
    );

    // Glowing window material shared across buildings (dims in Day, glows warmly at Night!)
    const windowMat = new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      emissive: 0xffd275,
      emissiveIntensity: isNightRef.current ? 1.8 : 0.08,
      roughness: 0.25,
    });
    const warmTrimMat = new THREE.MeshStandardMaterial({ color: 0xe6ddd0, roughness: 0.85 });

    // Composite buildings
    const buildingGroups = new Map<TownBuildingId, THREE.Group>();
    const pickTargets: THREE.Object3D[] = [];
    for (const node of TOWN_3D_NODES) {
      const grp = buildCompositeBuilding(node.id, windowMat, warmTrimMat);
      grp.position.set(node.x, 0, node.z);
      scene.add(grp);
      buildingGroups.set(node.id, grp);
      pickTargets.push(grp);
    }

    // Instanced procedural trees around town edges
    const treeSpots: Array<[number, number, number]> = [
      [-9.8, -2.5, 1.05],
      [-8.4, -6.0, 0.92],
      [-2.5, -8.5, 1.1],
      [3.2, -8.2, 0.95],
      [8.6, -5.2, 1.08],
      [10.2, -1.6, 0.88],
      [9.4, 4.6, 1.0],
      [5.8, 7.2, 0.96],
      [-6.2, 6.8, 1.04],
      [-10.4, 4.1, 0.9],
      [-2.1, -2.0, 0.78],
      [2.6, -1.4, 0.82],
    ];
    const trunkMesh = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.14, 0.2, 0.95, 8),
      new THREE.MeshStandardMaterial({ color: 0x7c5338, roughness: 0.9 }),
      treeSpots.length
    );
    const canopyMesh = new THREE.InstancedMesh(
      new THREE.DodecahedronGeometry(0.75, 1),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82 }),
      treeSpots.length
    );
    trunkMesh.castShadow = renderer.shadowMap.enabled;
    canopyMesh.castShadow = renderer.shadowMap.enabled;
    const dummy = new THREE.Object3D();
    const treePalette = [0x3d9970, 0x4fb375, 0x2f855a, 0x56ab6a];
    treeSpots.forEach(([tx, tz, sc], i) => {
      dummy.position.set(tx, 0.47 * sc, tz);
      dummy.scale.set(sc, sc, sc);
      dummy.rotation.set(0, i * 0.9, 0);
      dummy.updateMatrix();
      trunkMesh.setMatrixAt(i, dummy.matrix);
      dummy.position.set(tx, 1.32 * sc, tz);
      dummy.scale.set(sc, sc * 1.06, sc);
      dummy.updateMatrix();
      canopyMesh.setMatrixAt(i, dummy.matrix);
      canopyMesh.setColorAt(i, new THREE.Color(treePalette[i % treePalette.length]));
    });
    trunkMesh.instanceMatrix.needsUpdate = true;
    canopyMesh.instanceMatrix.needsUpdate = true;
    if (canopyMesh.instanceColor) canopyMesh.instanceColor.needsUpdate = true;
    scene.add(trunkMesh, canopyMesh);

    // Gentle drifting clouds
    const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 });
    const clouds: THREE.Group[] = [];
    for (let i = 0; i < 4; i++) {
      const c = new THREE.Group();
      const p1 = new THREE.Mesh(new THREE.SphereGeometry(0.9, 12, 10), cloudMat);
      const p2 = new THREE.Mesh(new THREE.SphereGeometry(0.7, 12, 10), cloudMat);
      p2.position.set(0.85, -0.1, 0);
      const p3 = new THREE.Mesh(new THREE.SphereGeometry(0.65, 12, 10), cloudMat);
      p3.position.set(-0.8, -0.15, 0);
      c.add(p1, p2, p3);
      c.position.set(-12 + i * 8, 8.2 + (i % 2) * 1.3, -11 - (i % 3) * 2.5);
      c.scale.set(1.2, 0.65, 0.9);
      scene.add(c);
      clouds.push(c);
    }

    // 3D Buddy walking along roads and perched cleanly ABOVE the selected building
    const buddyMesh = build3DBuddy(buddyId);
    const startNode = TOWN_3D_NODES.find((n) => n.id === targetIdRef.current) || TOWN_3D_NODES[2];
    buddyMesh.position.set(startNode.x, startNode.roofY + 0.15, startNode.z);
    scene.add(buddyMesh);

    // Road waypoints for natural road-following walks before elevating above the selected building
    const ROAD_RING: Record<TownBuildingId, THREE.Vector3> = {
      house: new THREE.Vector3(-5.6, 0.08, 1.4),
      school: new THREE.Vector3(-3.8, 0.08, -2.8),
      interview: new THREE.Vector3(0, 0.08, -3.5),
      practice: new THREE.Vector3(4.0, 0.08, -2.4),
      scenarios: new THREE.Vector3(-2.3, 0.08, 3.0),
      cinema: new THREE.Vector3(2.3, 0.08, 2.8),
      cafe: new THREE.Vector3(5.6, 0.08, 1.2),
    };
    let lastBuddyNodeId: TownBuildingId = targetIdRef.current;
    const walkQueue: THREE.Vector3[] = [];

    const buddyCurrentPos = buddyMesh.position.clone();
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();

    const handlePointerDown = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(pickTargets, true);
      if (hits.length > 0) {
        let obj: THREE.Object3D | null = hits[0].object;
        while (obj && !obj.userData.buildingId) obj = obj.parent;
        if (obj?.userData.buildingId) {
          const hitId = obj.userData.buildingId as TownBuildingId;
          selectCbRef.current(hitId);
        }
      }
    };
    const handleDblClick = () => {
      enterCbRef.current(targetIdRef.current);
    };
    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('dblclick', handleDblClick);

    const onResize = () => {
      if (!container) return;
      const w = Math.max(container.clientWidth, 300);
      const h = Math.max(container.clientHeight, 260);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(container);

    // Smooth day/night blend factor (0 = day, 1 = night)
    let nightBlend = isNightRef.current ? 1 : 0;
    const tempBg = new THREE.Color();
    const dayGrass = new THREE.Color(0x74b86b);
    const nightGrass = new THREE.Color(0x28473f);
    const projVec = new THREE.Vector3();
    let frameId = 0;
    let lastTime = performance.now();
    let labelTick = 0;
    let firstLabelSent = false;
    let disposed = false;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const animate = (now: number) => {
      if (disposed) return;
      frameId = requestAnimationFrame(animate);
      const dt = Math.min(0.06, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      // 1.5s smooth Day/Night transition
      const goalNight = isNightRef.current ? 1 : 0;
      const step = reducedMotion ? 1 : Math.min(1, dt / 1.5);
      nightBlend += (goalNight - nightBlend) * Math.min(1, step * 4.5);

      tempBg.copy(dayBg).lerp(nightBg, nightBlend);
      (scene.background as THREE.Color).copy(tempBg);
      if (scene.fog instanceof THREE.Fog) scene.fog.color.copy(tempBg);
      grassMat.color.copy(dayGrass).lerp(nightGrass, nightBlend);
      hemi.intensity = THREE.MathUtils.lerp(0.95, 0.34, nightBlend);
      sunLight.intensity = THREE.MathUtils.lerp(1.75, 0.16, nightBlend);
      rimLight.intensity = THREE.MathUtils.lerp(0.35, 0.72, nightBlend);
      windowMat.emissiveIntensity = THREE.MathUtils.lerp(0.08, 1.85, nightBlend);
      starMat.opacity = nightBlend * 0.95;
      sunOrb.position.y = THREE.MathUtils.lerp(11.5, -5.5, nightBlend);
      moonOrb.position.y = THREE.MathUtils.lerp(-5.5, 11.0, nightBlend);

      // Gentle drifting clouds & pond shimmer
      if (!reducedMotion) {
        const t = now * 0.001;
        clouds.forEach((c, i) => {
          c.position.x = -12 + (((i * 8 + t * (0.28 + i * 0.05)) % 28));
        });
        pond.position.y = 0.03 + Math.sin(t * 1.6) * 0.015;
      }

      // Queue road walk waypoints whenever selected building changes
      const targetNode = TOWN_3D_NODES.find((n) => n.id === targetIdRef.current) || TOWN_3D_NODES[2];
      if (targetNode.id !== lastBuddyNodeId) {
        walkQueue.length = 0;
        const fromWp = ROAD_RING[lastBuddyNodeId];
        const toWp = ROAD_RING[targetNode.id];
        if (!reducedMotion) {
          walkQueue.push(fromWp.clone());
          if (fromWp.distanceTo(toWp) > 6.5) {
            walkQueue.push(new THREE.Vector3(0, 0.08, 2.8));
          }
          walkQueue.push(toWp.clone());
        }
        lastBuddyNodeId = targetNode.id;
      }

      if (walkQueue.length > 0 && !reducedMotion) {
        const wp = walkQueue[0];
        const toWp = new THREE.Vector3().subVectors(wp, buddyCurrentPos);
        const wpDist = toWp.length();
        const walkSpeed = 10.5 * dt;
        if (wpDist <= walkSpeed) {
          buddyCurrentPos.copy(wp);
          walkQueue.shift();
        } else {
          toWp.normalize();
          buddyCurrentPos.addScaledVector(toWp, walkSpeed);
          // Slight walking bounce along road
          buddyCurrentPos.y = Math.max(0.08, buddyCurrentPos.y) + Math.abs(Math.sin(now * 0.014)) * 0.06;
          buddyMesh.rotation.y = Math.atan2(toWp.x, toWp.z);
        }
      } else {
        const dist = Math.hypot(targetNode.x - buddyCurrentPos.x, targetNode.z - buddyCurrentPos.z);
        const lerpRate = reducedMotion ? 1 : Math.min(1, dt * 6.5);
        buddyCurrentPos.x += (targetNode.x - buddyCurrentPos.x) * lerpRate;
        buddyCurrentPos.z += (targetNode.z - buddyCurrentPos.z) * lerpRate;
        const bob = reducedMotion ? 0 : Math.sin(now * 0.004) * 0.14;
        const desiredY = targetNode.roofY + 0.18 + bob;
        buddyCurrentPos.y += (desiredY - buddyCurrentPos.y) * Math.min(1, dt * 7);
        if (dist > 0.15) {
          buddyMesh.rotation.y = Math.atan2(targetNode.x - buddyCurrentPos.x, targetNode.z - buddyCurrentPos.z);
        } else {
          buddyMesh.rotation.y += (0 - buddyMesh.rotation.y) * Math.min(1, dt * 3);
        }
      }
      buddyMesh.position.copy(buddyCurrentPos);

      // Subtle bounce highlight on selected building
      buildingGroups.forEach((grp, id) => {
        const targetScale = id === targetIdRef.current ? 1.07 : 1.0;
        grp.scale.setScalar(grp.scale.x + (targetScale - grp.scale.x) * Math.min(1, dt * 8));
      });

      // Gentle camera sway for lively depth
      if (!reducedMotion) {
        const t = now * 0.00025;
        camera.position.x = Math.sin(t) * 1.1;
        camera.lookAt(0, 0.9, 0.2);
      }

      renderer.render(scene, camera);

      // Update projected HTML labels at ~20fps so text stays crisp without hurting performance
      labelTick += dt;
      if (labelTick > 0.045 || !firstLabelSent) {
        labelTick = 0;
        firstLabelSent = true;
        const nextLabels: ProjectedLabel[] = TOWN_3D_NODES.map((n) => {
          projVec.set(n.x, n.labelY, n.z + 1.55);
          projVec.project(camera);
          return {
            id: n.id,
            label: n.label,
            xPct: (projVec.x * 0.5 + 0.5) * 100,
            yPct: (-projVec.y * 0.5 + 0.5) * 100,
            visible: projVec.z < 1,
          };
        });
        setLabels(nextLabels);
      }
    };

    frameId = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('dblclick', handleDblClick);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.Points) {
          obj.geometry?.dispose();
          const m = obj.material;
          if (Array.isArray(m)) m.forEach((mm) => mm.dispose());
          else m?.dispose();
        }
      });
      envTex.dispose();
      pmrem.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [buddyId, onFallbackTo2D]);

  return (
    <div className="relative w-full h-full">
      <div ref={containerRef} className="w-full h-full" />
      {/* Readable HTML labels positioned at each building base — NEVER covered by the buddy above the roof */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {labels.map((item) => {
          if (!item.visible) return null;
          const active = item.id === selectedId;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectBuilding(item.id)}
              onDoubleClick={() => onEnterBuilding(item.id)}
              style={{
                left: `${Math.max(8, Math.min(92, item.xPct))}%`,
                top: `${Math.max(10, Math.min(92, item.yPct))}%`,
              }}
              aria-pressed={active}
              className={`pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 px-2.5 py-1 rounded-lg text-[11px] sm:text-xs font-bold whitespace-nowrap shadow-md transition-transform cursor-pointer ${
                active
                  ? 'bg-indigo-600 text-white scale-105 ring-2 ring-amber-300 z-20'
                  : 'bg-white text-slate-900 dark:bg-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 hover:scale-105 z-10'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
