import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { FilmSetTextures } from './textures';

export interface FilmSetBuild {
  root: THREE.Group;
  flameMesh: THREE.Mesh;
  dustPoints: THREE.Points;
  parallaxGroups: Array<{ obj: THREE.Object3D; factor: number }>;
  lampGlowMeshes: THREE.Mesh[];
  update: (time: number, camX: number, reducedMotion: boolean) => void;
  dispose: () => void;
}

/**
 * Builds the continuous golden-hour film set with four distinct story zones:
 *   0. Welcome (x = 0, z = 0)            — Bear mascot spot, vintage condenser mic, arched sunlit window, wooden stool, fern
 *   1. Real-Life Talk (x = 6.8, z = -2)  — Tea stall counter, brass samovar, steel tumblers, blue bus stop post, basket of fruit
 *   2. Interview (x = 13.8, z = -0.3)    — Rounded walnut desk, articulated brass lamp, open laptop, blue portfolio, notebooks, chair
 *   3. Tamil Zone (x = 20.6, z = -2.2)   — Arched wooden bookshelf, bilingual open book, vilakku oil lamp, chalk board, woven rug, lantern
 */
export function buildFilmSetProps(
  textures: FilmSetTextures,
  isMobile: boolean
): FilmSetBuild {
  const root = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };
  const shadow = (m: THREE.Mesh) => {
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  };

  // --- Shared PBR Material Library ---
  const wornWoodMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: textures.wornWood.map,
      normalMap: textures.wornWood.normalMap,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughnessMap: textures.wornWood.roughnessMap,
      roughness: 0.72,
      metalness: 0.0,
      clearcoat: 0.25,
      clearcoatRoughness: 0.42,
    })
  );

  const walnutMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x85502e,
      map: textures.wornWood.map,
      normalMap: textures.wornWood.normalMap,
      normalScale: new THREE.Vector2(0.5, 0.5),
      roughness: 0.52,
      metalness: 0.0,
      clearcoat: 0.48,
      clearcoatRoughness: 0.28,
    })
  );

  const brushedSilverMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xe6e8eb,
      map: textures.brushedMetal.map,
      normalMap: textures.brushedMetal.normalMap,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughnessMap: textures.brushedMetal.roughnessMap,
      roughness: 0.26,
      metalness: 0.92,
      anisotropy: 0.75,
    })
  );

  const brassMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xe3b354,
      map: textures.brushedMetal.map,
      normalMap: textures.brushedMetal.normalMap,
      normalScale: new THREE.Vector2(0.35, 0.35),
      roughness: 0.24,
      metalness: 0.94,
      clearcoat: 0.35,
      clearcoatRoughness: 0.22,
    })
  );

  const makeGlossyPaint = (colorHex: number) =>
    track(
      new THREE.MeshPhysicalMaterial({
        color: colorHex,
        normalMap: textures.glossyPaint.normalMap,
        normalScale: new THREE.Vector2(0.28, 0.28),
        roughnessMap: textures.glossyPaint.roughnessMap,
        roughness: 0.34,
        metalness: 0.02,
        clearcoat: 0.92,
        clearcoatRoughness: 0.14,
      })
    );

  const brandBlueMat = makeGlossyPaint(0x1d4ed8);
  const terracottaMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xb95838,
      normalMap: textures.plaster.normalMap,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughness: 0.86,
      metalness: 0.0,
    })
  );
  const creamCeramicMat = makeGlossyPaint(0xf8f0e2);
  const leafMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x3b764d,
      roughness: 0.56,
      clearcoat: 0.28,
      clearcoatRoughness: 0.42,
      side: THREE.DoubleSide,
    })
  );
  const fabricMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xd9a05b,
      roughness: 0.92,
      sheen: 0.72,
      sheenColor: new THREE.Color(0xffe5b8),
      sheenRoughness: 0.78,
    })
  );
  const plasterMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.plaster.map,
      normalMap: textures.plaster.normalMap,
      normalScale: new THREE.Vector2(0.5, 0.5),
      roughnessMap: textures.plaster.roughnessMap,
      roughness: 0.9,
      metalness: 0.0,
    })
  );
  const warmGlassGlowMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffe4ad,
      emissive: new THREE.Color(0xffb95f),
      emissiveIntensity: 1.55,
      roughness: 0.2,
    })
  );

  const lampGlowMeshes: THREE.Mesh[] = [];
  const parallaxGroups: Array<{ obj: THREE.Object3D; factor: number }> = [];

  // =========================================================================
  // SKY DOME (smooth golden-hour atmosphere inside the 3D scene)
  // =========================================================================
  const skyGeo = track(new THREE.SphereGeometry(56, 32, 20));
  const skyMat = track(
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uHorizon: { value: new THREE.Color(0xfcd59c) },
        uMid: { value: new THREE.Color(0xf4e3cd) },
        uZenith: { value: new THREE.Color(0x9fbcd9) },
        uSunDir: { value: new THREE.Vector3(0.65, 0.24, -0.72).normalize() },
      },
      vertexShader: `
        varying vec3 vWorldDir;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldDir = normalize(position);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uHorizon;
        uniform vec3 uMid;
        uniform vec3 uZenith;
        uniform vec3 uSunDir;
        varying vec3 vWorldDir;
        void main() {
          float h = clamp(vWorldDir.y, 0.0, 1.0);
          vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.22, h));
          col = mix(col, uZenith, smoothstep(0.18, 0.78, h));
          float sunAmt = max(dot(normalize(vWorldDir), uSunDir), 0.0);
          col += vec3(1.0, 0.76, 0.42) * pow(sunAmt, 24.0) * 0.42;
          col += vec3(1.0, 0.94, 0.80) * pow(sunAmt, 220.0) * 0.85;
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    })
  );
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  skyDome.position.set(10, 0, -4);
  root.add(skyDome);

  // Subtle distant parallax hills behind the studio arc
  const hillFarMat = track(new THREE.MeshBasicMaterial({ color: 0xe8c79d }));
  const hillMidMat = track(new THREE.MeshBasicMaterial({ color: 0xd9b289 }));
  const hillFar = new THREE.Group();
  const hillMid = new THREE.Group();
  [
    { x: -12, s: 12, h: 6.5 },
    { x: 4, s: 16, h: 7.4 },
    { x: 20, s: 15, h: 6.8 },
    { x: 36, s: 13, h: 6.2 },
  ].forEach((d) => {
    const m = new THREE.Mesh(track(new THREE.SphereGeometry(1, 24, 14)), hillFarMat);
    m.scale.set(d.s, d.h, 6);
    m.position.set(d.x, -0.5, -24);
    hillFar.add(m);
  });
  [
    { x: -6, s: 9, h: 4.5 },
    { x: 11, s: 11, h: 5.2 },
    { x: 27, s: 10, h: 4.8 },
  ].forEach((d) => {
    const m = new THREE.Mesh(track(new THREE.SphereGeometry(1, 24, 14)), hillMidMat);
    m.scale.set(d.s, d.h, 5);
    m.position.set(d.x, -0.6, -16);
    hillMid.add(m);
  });
  root.add(hillFar, hillMid);
  parallaxGroups.push({ obj: hillFar, factor: 0.22 }, { obj: hillMid, factor: 0.12 });

  // =========================================================================
  // HELPER: Potted leafy studio plant (used across zones for film warmth)
  // =========================================================================
  function createPottedPlant(scale = 1): THREE.Group {
    const g = new THREE.Group();
    const potPts = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.28, 0),
      new THREE.Vector2(0.36, 0.42),
      new THREE.Vector2(0.4, 0.46),
      new THREE.Vector2(0.38, 0.54),
      new THREE.Vector2(0.32, 0.54),
      new THREE.Vector2(0.3, 0.45),
      new THREE.Vector2(0, 0.45),
    ];
    const pot = shadow(new THREE.Mesh(track(new THREE.LatheGeometry(potPts, 28)), terracottaMat));
    g.add(pot);

    const soil = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.31, 0.31, 0.04, 20)),
      track(new THREE.MeshStandardMaterial({ color: 0x3b281c, roughness: 0.96 }))
    );
    soil.position.y = 0.46;
    g.add(soil);

    const leafShape = new THREE.Shape();
    leafShape.moveTo(0, 0);
    leafShape.bezierCurveTo(0.14, 0.14, 0.16, 0.42, 0, 0.62);
    leafShape.bezierCurveTo(-0.16, 0.42, -0.14, 0.14, 0, 0);
    const leafGeo = track(new THREE.ShapeGeometry(leafShape, 12));

    for (let i = 0; i < 7; i++) {
      const angle = (i / 7) * Math.PI * 2 + 0.3;
      const stem = shadow(
        new THREE.Mesh(
          track(new THREE.CylinderGeometry(0.015, 0.022, 0.48 + (i % 2) * 0.16, 8)),
          leafMat
        )
      );
      stem.position.set(Math.cos(angle) * 0.08, 0.64, Math.sin(angle) * 0.08);
      stem.rotation.z = -Math.cos(angle) * 0.34;
      stem.rotation.x = Math.sin(angle) * 0.34;
      g.add(stem);

      const leaf = shadow(new THREE.Mesh(leafGeo, leafMat));
      leaf.position.set(Math.cos(angle) * 0.16, 0.78 + (i % 2) * 0.1, Math.sin(angle) * 0.16);
      leaf.rotation.y = -angle + Math.PI / 2;
      leaf.rotation.x = 0.48 + (i % 3) * 0.1;
      g.add(leaf);
    }
    g.scale.setScalar(scale);
    return g;
  }

  // =========================================================================
  // ZONE 1: WELCOME — Studio backdrop wall, arched sunlit window, mic, stool
  // =========================================================================
  const welcomeGroup = new THREE.Group();
  welcomeGroup.position.set(0, 0, 0);
  root.add(welcomeGroup);

  // Curved plaster backdrop wing framing the golden-hour arched window
  const wallGeo = track(new RoundedBoxGeometry(6.8, 5.2, 0.36, 4, 0.08));
  const wall = shadow(new THREE.Mesh(wallGeo, plasterMat));
  wall.position.set(-0.6, 2.55, -2.9);
  welcomeGroup.add(wall);

  // Arched sunlit studio window right of the bear
  const windowFrameGroup = new THREE.Group();
  windowFrameGroup.position.set(2.35, 0, -2.65);
  welcomeGroup.add(windowFrameGroup);

  const winPane = new THREE.Mesh(
    track(new THREE.PlaneGeometry(2.15, 3.6)),
    warmGlassGlowMat
  );
  winPane.position.set(0, 2.35, -0.08);
  windowFrameGroup.add(winPane);
  lampGlowMeshes.push(winPane);

  const archGlow = new THREE.Mesh(
    track(new THREE.CircleGeometry(1.08, 32, 0, Math.PI)),
    warmGlassGlowMat
  );
  archGlow.position.set(0, 4.15, -0.08);
  windowFrameGroup.add(archGlow);
  lampGlowMeshes.push(archGlow);

  // Mullions & rounded walnut window arch
  const archTorus = shadow(
    new THREE.Mesh(track(new THREE.TorusGeometry(1.12, 0.1, 14, 36, Math.PI)), walnutMat)
  );
  archTorus.position.set(0, 4.15, 0);
  windowFrameGroup.add(archTorus);

  [-1.12, 1.12].forEach((px) => {
    const post = shadow(new THREE.Mesh(track(new RoundedBoxGeometry(0.18, 3.7, 0.22, 3, 0.04)), walnutMat));
    post.position.set(px, 2.32, 0);
    windowFrameGroup.add(post);
  });
  const sill = shadow(new THREE.Mesh(track(new RoundedBoxGeometry(2.68, 0.18, 0.34, 3, 0.04)), walnutMat));
  sill.position.set(0, 0.56, 0.04);
  windowFrameGroup.add(sill);

  const barV = shadow(new THREE.Mesh(track(new RoundedBoxGeometry(0.06, 4.65, 0.08, 2, 0.02)), walnutMat));
  barV.position.set(0, 2.86, 0);
  windowFrameGroup.add(barV);
  [1.75, 2.95, 4.15].forEach((by) => {
    const barH = shadow(new THREE.Mesh(track(new RoundedBoxGeometry(2.24, 0.06, 0.08, 2, 0.02)), walnutMat));
    barH.position.set(0, by, 0);
    windowFrameGroup.add(barH);
  });

  // Vintage silver condenser microphone beside the bear (hero prop!)
  const micGroup = new THREE.Group();
  micGroup.position.set(-1.12, 0, 0.55);
  welcomeGroup.add(micGroup);

  const basePts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.36, 0),
    new THREE.Vector2(0.35, 0.05),
    new THREE.Vector2(0.24, 0.1),
    new THREE.Vector2(0.09, 0.13),
    new THREE.Vector2(0.055, 0.16),
    new THREE.Vector2(0, 0.16),
  ];
  const micBase = shadow(new THREE.Mesh(track(LatheGeometryWithSmooth(basePts)), brushedSilverMat));
  micGroup.add(micBase);

  const micStem = shadow(new THREE.Mesh(track(new THREE.CylinderGeometry(0.036, 0.044, 1.32, 20)), brushedSilverMat));
  micStem.position.y = 0.82;
  micGroup.add(micStem);

  const micRing = shadow(new THREE.Mesh(track(new THREE.TorusGeometry(0.062, 0.018, 12, 24)), brassMat));
  micRing.rotation.x = Math.PI / 2;
  micRing.position.y = 1.24;
  micGroup.add(micRing);

  // Curved U-cradle
  const cradleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.22, 1.72, 0),
    new THREE.Vector3(-0.21, 1.49, 0),
    new THREE.Vector3(0, 1.44, 0),
    new THREE.Vector3(0.21, 1.49, 0),
    new THREE.Vector3(0.22, 1.72, 0),
  ]);
  const cradle = shadow(new THREE.Mesh(track(new THREE.TubeGeometry(cradleCurve, 24, 0.022, 12, false)), brushedSilverMat));
  micGroup.add(cradle);

  // Knurled side brass knobs
  [-0.24, 0.24].forEach((kx) => {
    const knob = shadow(new THREE.Mesh(track(new THREE.CylinderGeometry(0.04, 0.04, 0.04, 18)), brassMat));
    knob.rotation.z = Math.PI / 2;
    knob.position.set(kx, 1.72, 0);
    micGroup.add(knob);
  });

  // Rounded capsule body + slotted dome grille
  const micBody = shadow(new THREE.Mesh(track(new THREE.CapsuleGeometry(0.155, 0.28, 16, 28)), brushedSilverMat));
  micBody.position.set(0, 1.74, 0);
  micGroup.add(micBody);

  // Fine dark grille bands
  const grilleDarkMat = track(new THREE.MeshStandardMaterial({ color: 0x3b3e42, roughness: 0.55, metalness: 0.6 }));
  for (let i = 0; i < 4; i++) {
    const band = new THREE.Mesh(track(new THREE.TorusGeometry(0.154, 0.0085, 8, 28)), grilleDarkMat);
    band.rotation.x = Math.PI / 2;
    band.position.y = 1.78 + i * 0.055;
    micGroup.add(band);
  }
  const micCollar = shadow(new THREE.Mesh(track(new THREE.CylinderGeometry(0.162, 0.162, 0.045, 28)), brassMat));
  micCollar.position.y = 1.71;
  micGroup.add(micCollar);

  // Coiled audio cable sweeping gracefully across wood floor
  const cableCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.12, 0.03, 0.34),
    new THREE.Vector3(-1.45, 0.025, 0.05),
    new THREE.Vector3(-1.1, 0.025, -0.45),
    new THREE.Vector3(-0.35, 0.025, -0.9),
    new THREE.Vector3(0.45, 0.025, -1.35),
  ]);
  const cableMat = track(new THREE.MeshStandardMaterial({ color: 0x262422, roughness: 0.58, metalness: 0.05 }));
  const cable = shadow(new THREE.Mesh(track(new THREE.TubeGeometry(cableCurve, 32, 0.024, 10, false)), cableMat));
  welcomeGroup.add(cable);

  // Turned wooden studio stool behind bear
  const stoolGroup = new THREE.Group();
  stoolGroup.position.set(1.65, 0, -1.2);
  welcomeGroup.add(stoolGroup);
  const seat = shadow(new THREE.Mesh(track(new THREE.CylinderGeometry(0.46, 0.44, 0.09, 32)), wornWoodMat));
  seat.position.y = 0.72;
  stoolGroup.add(seat);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const leg = shadow(new THREE.Mesh(track(new THREE.CylinderGeometry(0.038, 0.028, 0.76, 14)), wornWoodMat));
    leg.position.set(Math.cos(a) * 0.28, 0.36, Math.sin(a) * 0.28);
    leg.rotation.z = -Math.cos(a) * 0.14;
    leg.rotation.x = Math.sin(a) * 0.14;
    stoolGroup.add(leg);
  }

  const plant1 = createPottedPlant(1.18);
  plant1.position.set(-2.35, 0, -1.35);
  welcomeGroup.add(plant1);

  // =========================================================================
  // ZONE 2: REAL-LIFE TALK — South Indian tea stall + blue bus stop + basket
  // =========================================================================
  const talkGroup = new THREE.Group();
  talkGroup.position.set(7.0, 0, -1.4);
  talkGroup.rotation.y = -0.14;
  root.add(talkGroup);

  // Worn wood tea stall counter
  const counterBase = shadow(new THREE.Mesh(track(new RoundedBoxGeometry(2.6, 1.05, 0.96, 4, 0.06)), walnutMat));
  counterBase.position.set(0, 0.525, 0);
  talkGroup.add(counterBase);

  const counterTop = shadow(new THREE.Mesh(track(new RoundedBoxGeometry(2.85, 0.12, 1.16, 4, 0.045)), wornWoodMat));
  counterTop.position.set(0, 1.09, 0.04);
  talkGroup.add(counterTop);

  // Painted tea stall signboard
  const signPosts = [-1.05, 1.05];
  signPosts.forEach((px) => {
    const p = shadow(new THREE.Mesh(track(new THREE.CylinderGeometry(0.042, 0.048, 1.45, 16)), walnutMat));
    p.position.set(px, 1.82, -0.34);
    talkGroup.add(p);
  });
  const signBoard = shadow(
    new THREE.Mesh(
      track(new RoundedBoxGeometry(2.4, 0.92, 0.09, 4, 0.03)),
      [walnutMat, walnutMat, walnutMat, walnutMat, track(new THREE.MeshStandardMaterial({ map: textures.teaSign, roughness: 0.45 })), walnutMat]
    )
  );
  signBoard.position.set(0, 2.32, -0.31);
  talkGroup.add(signBoard);

  // Glossy brass samovar / tea kettle on counter
  const kettlePts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.18, 0),
    new THREE.Vector2(0.24, 0.12),
    new THREE.Vector2(0.2, 0.34),
    new THREE.Vector2(0.12, 0.44),
    new THREE.Vector2(0.14, 0.49),
    new THREE.Vector2(0.04, 0.56),
    new THREE.Vector2(0, 0.58),
  ];
  const kettle = shadow(new THREE.Mesh(track(new THREE.LatheGeometry(kettlePts, 28)), brassMat));
  kettle.position.set(-0.62, 1.15, 0.06);
  talkGroup.add(kettle);

  // Steel tumbler & saucer pair
  [0.05, 0.34].forEach((tx, idx) => {
    const saucer = shadow(new THREE.Mesh(track(new THREE.CylinderGeometry(0.12, 0.085, 0.04, 22)), brushedSilverMat));
    saucer.position.set(tx, 1.17, 0.14 - idx * 0.08);
    talkGroup.add(saucer);
    const tumbler = shadow(new THREE.Mesh(track(new THREE.CylinderGeometry(0.068, 0.056, 0.13, 20)), brushedSilverMat));
    tumbler.position.set(tx, 1.23, 0.14 - idx * 0.08);
    talkGroup.add(tumbler);
  });

  // Painted terracotta tea cup stack
  [0, 0.11, 0.22].forEach((ty, idx) => {
    const cup = shadow(new THREE.Mesh(track(new THREE.CylinderGeometry(0.075, 0.055, 0.12, 18)), terracottaMat));
    cup.position.set(0.84 + (idx === 2 ? 0.02 : 0), 1.21 + ty, 0.05);
    talkGroup.add(cup);
  });

  // Glossy painted blue (#1D4ED8) bus stop post right of counter
  const busPostGroup = new THREE.Group();
  busPostGroup.position.set(2.05, 0, -0.35);
  talkGroup.add(busPostGroup);

  const busBase = shadow(new THREE.Mesh(track(new THREE.CylinderGeometry(0.28, 0.32, 0.14, 24)), brushedSilverMat));
  busBase.position.y = 0.07;
  busPostGroup.add(busBase);

  const pole = shadow(new THREE.Mesh(track(new THREE.CylinderGeometry(0.048, 0.054, 2.75, 20)), brandBlueMat));
  pole.position.y = 1.44;
  busPostGroup.add(pole);

  const discMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: textures.busSign,
      roughness: 0.26,
      clearcoat: 0.9,
      clearcoatRoughness: 0.14,
    })
  );
  const signDisc = shadow(new THREE.Mesh(track(new THREE.CylinderGeometry(0.46, 0.46, 0.08, 36)), [brandBlueMat, discMat, discMat]));
  signDisc.rotation.x = Math.PI / 2;
  signDisc.position.set(0, 2.66, 0);
  busPostGroup.add(signDisc);

  // Market basket with glossy mangoes & limes
  const basketPts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.28, 0),
    new THREE.Vector2(0.42, 0.34),
    new THREE.Vector2(0.4, 0.36),
    new THREE.Vector2(0.26, 0.04),
    new THREE.Vector2(0, 0.04),
  ];
  const basket = shadow(new THREE.Mesh(track(new THREE.LatheGeometry(basketPts, 24)), wornWoodMat));
  basket.position.set(-1.92, 0, 0.6);
  talkGroup.add(basket);
  const mangoMat = makeGlossyPaint(0xe8a025);
  const limeMat = makeGlossyPaint(0x4e9442);
  const pomeMat = makeGlossyPaint(0xc23e2e);
  [
    { x: -1.96, y: 0.29, z: 0.56, m: mangoMat, r: 0.12 },
    { x: -1.78, y: 0.28, z: 0.66, m: pomeMat, r: 0.11 },
    { x: -2.06, y: 0.26, z: 0.72, m: limeMat, r: 0.095 },
    { x: -1.86, y: 0.39, z: 0.61, m: mangoMat, r: 0.11 },
  ].forEach((f) => {
    const sphere = shadow(new THREE.Mesh(track(new THREE.SphereGeometry(f.r, 20, 16)), f.m));
    sphere.position.set(f.x, f.y, f.z);
    talkGroup.add(sphere);
  });

  // =========================================================================
  // ZONE 3: INTERVIEW PRACTICE — Walnut desk, brass lamp, laptop, blue folder
  // =========================================================================
  const interviewGroup = new THREE.Group();
  interviewGroup.position.set(14.0, 0, -0.35);
  interviewGroup.rotation.y = 0.08;
  root.add(interviewGroup);

  // Rounded bevelled walnut desk
  const deskTop = shadow(new THREE.Mesh(track(new RoundedBoxGeometry(3.2, 0.14, 1.48, 5, 0.055)), walnutMat));
  deskTop.position.set(0, 1.02, 0);
  interviewGroup.add(deskTop);

  const legOffsets: Array<[number, number]> = [
    [-1.36, -0.54],
    [1.36, -0.54],
    [-1.36, 0.54],
    [1.36, 0.54],
  ];
  legOffsets.forEach(([lx, lz]) => {
    const leg = shadow(new THREE.Mesh(track(new THREE.CylinderGeometry(0.048, 0.032, 1.0, 18)), brassMat));
    leg.position.set(lx, 0.5, lz);
    interviewGroup.add(leg);
  });

  // Sleek open laptop showing Interview Practice screen
  const laptopBase = shadow(new THREE.Mesh(track(new RoundedBoxGeometry(0.92, 0.04, 0.66, 3, 0.015)), brushedSilverMat));
  laptopBase.position.set(0.05, 1.11, 0.12);
  interviewGroup.add(laptopBase);

  const screenLid = shadow(new THREE.Mesh(track(new RoundedBoxGeometry(0.92, 0.62, 0.035, 3, 0.015)), brushedSilverMat));
  screenLid.position.set(0.05, 1.41, -0.2);
  screenLid.rotation.x = -0.18;
  interviewGroup.add(screenLid);

  const screenFace = new THREE.Mesh(
    track(new THREE.PlaneGeometry(0.84, 0.54)),
    track(
      new THREE.MeshStandardMaterial({
        map: textures.laptopScreen,
        emissiveMap: textures.laptopScreen,
        emissive: new THREE.Color(0xfff4e0),
        emissiveIntensity: 0.42,
        roughness: 0.25,
      })
    )
  );
  screenFace.position.set(0, 0, 0.02);
  screenLid.add(screenFace);

  // Articulated warm brass desk lamp
  const lampGroup = new THREE.Group();
  lampGroup.position.set(-1.12, 1.09, -0.24);
  interviewGroup.add(lampGroup);

  const lampBase = shadow(new THREE.Mesh(track(new THREE.CylinderGeometry(0.22, 0.24, 0.05, 24)), brassMat));
  lampBase.position.y = 0.025;
  lampGroup.add(lampBase);
  const lampArm = shadow(new THREE.Mesh(track(new THREE.CylinderGeometry(0.022, 0.022, 0.92, 14)), brassMat));
  lampArm.position.set(0.14, 0.45, 0);
  lampArm.rotation.z = -0.32;
  lampGroup.add(lampArm);
  const shadeMat = track(brandBlueMat.clone());
  shadeMat.side = THREE.DoubleSide;
  const shade = shadow(new THREE.Mesh(track(new THREE.ConeGeometry(0.24, 0.26, 26, 1, true)), shadeMat));
  shade.position.set(0.38, 0.85, 0.06);
  shade.rotation.z = 0.55;
  lampGroup.add(shade);
  const bulb = new THREE.Mesh(track(new THREE.SphereGeometry(0.075, 16, 14)), warmGlassGlowMat);
  bulb.position.set(0.36, 0.78, 0.06);
  lampGroup.add(bulb);
  lampGlowMeshes.push(bulb);

  // Glossy blue (#1D4ED8) interview portfolio & stacked rounded notebooks
  const portfolio = shadow(new THREE.Mesh(track(new RoundedBoxGeometry(0.68, 0.06, 0.88, 3, 0.02)), brandBlueMat));
  portfolio.position.set(0.95, 1.12, 0.12);
  portfolio.rotation.y = -0.24;
  interviewGroup.add(portfolio);

  const mug = shadow(new THREE.Mesh(track(new THREE.CylinderGeometry(0.1, 0.09, 0.22, 22)), creamCeramicMat));
  mug.position.set(-0.78, 1.2, 0.26);
  interviewGroup.add(mug);

  // Rounded studio interview chair tucked behind the desk
  const chairGroup = new THREE.Group();
  chairGroup.position.set(0.12, 0, -1.25);
  interviewGroup.add(chairGroup);
  const chairSeat = shadow(new THREE.Mesh(track(new RoundedBoxGeometry(0.96, 0.16, 0.88, 4, 0.07)), fabricMat));
  chairSeat.position.y = 0.74;
  chairGroup.add(chairSeat);
  const chairBack = shadow(new THREE.Mesh(track(new RoundedBoxGeometry(0.92, 0.92, 0.18, 4, 0.08)), fabricMat));
  chairBack.position.set(0, 1.28, -0.36);
  chairBack.rotation.x = -0.1;
  chairGroup.add(chairBack);
  [
    [-0.36, -0.3],
    [0.36, -0.3],
    [-0.36, 0.3],
    [0.36, 0.3],
  ].forEach(([cx, cz]) => {
    const leg = shadow(new THREE.Mesh(track(new THREE.CylinderGeometry(0.032, 0.024, 0.72, 12)), walnutMat));
    leg.position.set(cx, 0.36, cz);
    chairGroup.add(leg);
  });

  // =========================================================================
  // ZONE 4: LEARN ENGLISH THROUGH TAMIL — Bookshelf, open bilingual book, vilakku
  // =========================================================================
  const tamilGroup = new THREE.Group();
  tamilGroup.position.set(20.6, 0, -1.65);
  tamilGroup.rotation.y = -0.22;
  root.add(tamilGroup);

  // Soft woven round rug on the wooden stage floor
  const rug = shadow(new THREE.Mesh(track(new THREE.CylinderGeometry(2.15, 2.2, 0.03, 40)), fabricMat));
  rug.position.set(0, 0.015, 0.4);
  tamilGroup.add(rug);

  // Rounded arched wooden bookshelf
  const shelfFrame = shadow(new THREE.Mesh(track(new RoundedBoxGeometry(2.4, 3.2, 0.56, 4, 0.06)), walnutMat));
  shelfFrame.position.set(-0.9, 1.6, -1.05);
  tamilGroup.add(shelfFrame);

  const bookColors = [0x1d4ed8, 0xb95838, 0xe8a025, 0x2f6b4f, 0xf2e4cc, 0x7b4c32];
  [0.85, 1.62, 2.38].forEach((rowY, rowIdx) => {
    const plank = shadow(new THREE.Mesh(track(new RoundedBoxGeometry(2.26, 0.07, 0.62, 2, 0.02)), wornWoodMat));
    plank.position.set(-0.9, rowY, -0.82);
    tamilGroup.add(plank);
    for (let b = 0; b < 6; b++) {
      const h = 0.42 + ((b + rowIdx) % 3) * 0.08;
      const mat = makeGlossyPaint(bookColors[(b + rowIdx * 2) % bookColors.length]);
      const book = shadow(new THREE.Mesh(track(new RoundedBoxGeometry(0.18, h, 0.34, 2, 0.02)), mat));
      book.position.set(-1.68 + b * 0.31, rowY + 0.035 + h / 2, -0.78);
      book.rotation.z = b === 5 ? 0.14 : 0;
      tamilGroup.add(book);
    }
  });

  // Chalk / painted board with Tamil → English greeting
  const boardFrame = shadow(new THREE.Mesh(track(new RoundedBoxGeometry(2.55, 1.48, 0.1, 4, 0.04)), walnutMat));
  boardFrame.position.set(1.55, 2.05, -1.05);
  tamilGroup.add(boardFrame);
  const boardFace = new THREE.Mesh(
    track(new THREE.PlaneGeometry(2.3, 1.24)),
    track(new THREE.MeshStandardMaterial({ map: textures.tamilBoard, roughness: 0.85 }))
  );
  boardFace.position.set(1.55, 2.05, -0.99);
  tamilGroup.add(boardFace);

  // Small reading table with open bilingual book & brass vilakku lamp
  const tableTop = shadow(new THREE.Mesh(track(new THREE.CylinderGeometry(0.92, 0.88, 0.1, 36)), wornWoodMat));
  tableTop.position.set(0.92, 0.88, 0.62);
  tamilGroup.add(tableTop);
  const tableStem = shadow(new THREE.Mesh(track(new THREE.CylinderGeometry(0.1, 0.16, 0.84, 22)), walnutMat));
  tableStem.position.set(0.92, 0.42, 0.62);
  tamilGroup.add(tableStem);
  const tableFoot = shadow(new THREE.Mesh(track(new THREE.CylinderGeometry(0.42, 0.48, 0.08, 28)), walnutMat));
  tableFoot.position.set(0.92, 0.04, 0.62);
  tamilGroup.add(tableFoot);

  // Open bilingual book sitting neatly on reading table
  const bookCover = shadow(new THREE.Mesh(track(new RoundedBoxGeometry(0.94, 0.05, 0.66, 3, 0.015)), brandBlueMat));
  bookCover.position.set(0.74, 0.955, 0.68);
  bookCover.rotation.y = 0.2;
  tamilGroup.add(bookCover);
  const pages = new THREE.Mesh(
    track(new THREE.PlaneGeometry(0.86, 0.58)),
    track(new THREE.MeshStandardMaterial({ map: textures.bilingualPage, roughness: 0.9 }))
  );
  pages.rotation.x = -Math.PI / 2;
  pages.position.set(0, 0.032, 0);
  bookCover.add(pages);

  // Traditional brass oil lamp (vilakku) with soft glowing flame
  const lampPts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.16, 0),
    new THREE.Vector2(0.06, 0.08),
    new THREE.Vector2(0.04, 0.24),
    new THREE.Vector2(0.18, 0.34),
    new THREE.Vector2(0.15, 0.38),
    new THREE.Vector2(0.02, 0.33),
    new THREE.Vector2(0, 0.33),
  ];
  const vilakku = shadow(new THREE.Mesh(track(new THREE.LatheGeometry(lampPts, 28)), brassMat));
  vilakku.position.set(1.42, 0.93, 0.44);
  tamilGroup.add(vilakku);

  const flameMat = track(
    new THREE.MeshBasicMaterial({ color: 0xffd268 })
  );
  const flameMesh = new THREE.Mesh(track(new THREE.ConeGeometry(0.042, 0.14, 14)), flameMat);
  flameMesh.position.set(1.42, 1.38, 0.44);
  tamilGroup.add(flameMesh);
  lampGlowMeshes.push(flameMesh);

  const plant2 = createPottedPlant(0.95);
  plant2.position.set(2.58, 0, 0.05);
  tamilGroup.add(plant2);

  // =========================================================================
  // DRIFTING GOLDEN DUST MOTES IN THE SUNBEAMS
  // =========================================================================
  const dustCount = isMobile ? 85 : 190;
  const positions = new Float32Array(dustCount * 3);
  const phases = new Float32Array(dustCount);
  for (let i = 0; i < dustCount; i++) {
    positions[i * 3] = -3.5 + Math.random() * 28.0;
    positions[i * 3 + 1] = 0.5 + Math.random() * 4.4;
    positions[i * 3 + 2] = -3.5 + Math.random() * 7.2;
    phases[i] = Math.random() * Math.PI * 2;
  }
  const dustGeo = track(new THREE.BufferGeometry());
  dustGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const dustMat = track(
    new THREE.PointsMaterial({
      map: textures.dustSprite,
      color: 0xffe8b0,
      size: isMobile ? 0.13 : 0.11,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  const dustPoints = new THREE.Points(dustGeo, dustMat);
  root.add(dustPoints);

  function update(time: number, camX: number, reducedMotion: boolean) {
    // Slow parallax on distant sunlit hills
    parallaxGroups.forEach(({ obj, factor }) => {
      obj.position.x = (camX - 10) * factor;
    });

    // Subtle animated vilakku oil flame flicker
    if (!reducedMotion) {
      const flicker = 1 + Math.sin(time * 9.5) * 0.08 + Math.sin(time * 15.2) * 0.05;
      flameMesh.scale.set(1, flicker, 1);
      flameMesh.rotation.z = Math.sin(time * 6.2) * 0.08;

      const attr = dustGeo.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < dustCount; i++) {
        const py = attr.getY(i) + Math.sin(time * 0.45 + phases[i]) * 0.0009;
        attr.setY(i, py > 5.0 ? 0.5 : py < 0.4 ? 4.8 : py);
      }
      attr.needsUpdate = true;
    }
  }

  function dispose() {
    disposables.forEach((d) => d.dispose());
  }

  return {
    root,
    flameMesh,
    dustPoints,
    parallaxGroups,
    lampGlowMeshes,
    update,
    dispose,
  };
}

function LatheGeometryWithSmooth(points: THREE.Vector2[]): THREE.LatheGeometry {
  const geo = new THREE.LatheGeometry(points, 32);
  geo.computeVertexNormals();
  return geo;
}
