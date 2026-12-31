import * as THREE from 'three';
import { LANDMARK_ZONES } from '../data/gameData';
import { createArabicSignSprite, ProceduralTextures } from './TextureFactory';
import { CatEntity, createCamelMesh, createHorseMesh, createStrayCatMesh } from './CharacterFactory';

export interface ColliderBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface Interior {
  box: ColliderBox;
  door: { x: number; z: number };
  roof: THREE.Object3D;
}

export interface WorldRefs {
  interiors: Interior[];
  signs: THREE.Sprite[];
  colliders: ColliderBox[];
  animatedWaterMeshes: THREE.Mesh[];
  fountainDrops: THREE.Points;
  hammamSteam: THREE.Points;
  furnaceLight: THREE.PointLight;
  furnaceEmbers: THREE.Mesh;
  hangingCarpets: THREE.Mesh[];
  nightWindowMaterials: THREE.MeshStandardMaterial[];
  streetLanternLights: THREE.PointLight[];
  streetLanternBulbs: THREE.MeshStandardMaterial[];
  sunShaftMaterials: THREE.MeshBasicMaterial[];
  birds: { group: THREE.Group; wingL: THREE.Mesh; wingR: THREE.Mesh; radius: number; speed: number; angle: number; height: number }[];
  cats: CatEntity[];
  stableCamel: THREE.Group;
  stableHorse: THREE.Group;
  farmCropGroup: THREE.Group;
  playerStallGoodsGroup: THREE.Group;
  archeryTargets: THREE.Mesh[];
  palmTrees: THREE.Group[];
  crescentMoon: THREE.Group;
  starsPoints: THREE.Points;
}

export function buildAncientIslamicWorld(
  scene: THREE.Scene,
  textures: ProceduralTextures
): WorldRefs {
  const colliders: ColliderBox[] = [];
  const animatedWaterMeshes: THREE.Mesh[] = [];
  const hangingCarpets: THREE.Mesh[] = [];
  const nightWindowMaterials: THREE.MeshStandardMaterial[] = [];
  const streetLanternLights: THREE.PointLight[] = [];
  const streetLanternBulbs: THREE.MeshStandardMaterial[] = [];
  const sunShaftMaterials: THREE.MeshBasicMaterial[] = [];
  const palmTrees: THREE.Group[] = [];
  const archeryTargets: THREE.Mesh[] = [];

  const addBoxCollider = (cx: number, cz: number, w: number, d: number) => {
    colliders.push({
      minX: cx - w / 2,
      maxX: cx + w / 2,
      minZ: cz - d / 2,
      maxZ: cz + d / 2,
    });
  };

  const interiors: Interior[] = [];
  const signs: THREE.Sprite[] = [];

  // Walk-in building: four walls with a doorway, floor, rug, and a roof that hides when you are inside
  const buildHall = (
    cx: number, cz: number, w: number, d: number, h: number,
    side: 'n' | 's' | 'e' | 'w', wallMat: THREE.Material
  ) => {
    const t = 0.5;
    const gap = 3.4;
    const wall = (x: number, z: number, ww: number, dd: number, hh = h, y = h / 2) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(ww, hh, dd), wallMat);
      m.position.set(x, y, z);
      m.castShadow = true;
      m.receiveShadow = true;
      scene.add(m);
      if (y - hh / 2 < 1) addBoxCollider(x, z, ww, dd);
    };
    (['n', 's', 'e', 'w'] as const).forEach((s) => {
      const horiz = s === 'n' || s === 's';
      const x = horiz ? cx : cx + (s === 'e' ? w / 2 : -w / 2);
      const z = horiz ? cz + (s === 's' ? d / 2 : -d / 2) : cz;
      const len = horiz ? w : d;
      if (s !== side) {
        wall(x, z, horiz ? len : t, horiz ? t : len);
        return;
      }
      const part = (len - gap) / 2;
      const off = gap / 2 + part / 2;
      [-off, off].forEach((o) => wall(horiz ? x + o : x, horiz ? z : z + o, horiz ? part : t, horiz ? t : part));
      wall(x, z, horiz ? gap : t, horiz ? t : gap, h - 3.6, 3.6 + (h - 3.6) / 2);
    });
    const floor = new THREE.Mesh(new THREE.BoxGeometry(w, 0.12, d), new THREE.MeshStandardMaterial({ color: '#d8c6a0', roughness: 0.6 }));
    floor.position.set(cx, 0.08, cz);
    floor.receiveShadow = true;
    const rug = new THREE.Mesh(new THREE.BoxGeometry(w * 0.55, 0.05, d * 0.55), new THREE.MeshStandardMaterial({ map: textures.carpets[interiors.length % 3] }));
    rug.position.set(cx, 0.17, cz);
    scene.add(floor, rug);
    const roof = new THREE.Group();
    const slab = new THREE.Mesh(new THREE.BoxGeometry(w + 0.6, 0.4, d + 0.6), wallMat);
    slab.position.set(cx, h + 0.2, cz);
    slab.castShadow = true;
    roof.add(slab);
    scene.add(roof);
    const door = {
      x: cx + (side === 'e' ? w / 2 + 1.8 : side === 'w' ? -w / 2 - 1.8 : 0),
      z: cz + (side === 's' ? d / 2 + 1.8 : side === 'n' ? -d / 2 - 1.8 : 0),
    };
    interiors.push({ box: { minX: cx - w / 2, maxX: cx + w / 2, minZ: cz - d / 2, maxZ: cz + d / 2 }, door, roof });
    return roof;
  };

  // Shared Materials
  const sandstoneMat = new THREE.MeshStandardMaterial({
    map: textures.sandstone,
    bumpMap: textures.sandstoneBump,
    bumpScale: 0.12,
    roughness: 0.86,
  });
  const mudWallMat = new THREE.MeshStandardMaterial({
    map: textures.mudBrick,
    bumpMap: textures.sandstoneBump,
    bumpScale: 0.18,
    roughness: 0.92,
  });
  const zellijMat = new THREE.MeshStandardMaterial({
    map: textures.zellijTile,
    roughness: 0.35,
    metalness: 0.15,
  });
  const cedarMat = new THREE.MeshStandardMaterial({
    map: textures.cedarWood,
    roughness: 0.82,
  });
  const turquoiseDomeMat = new THREE.MeshStandardMaterial({
    color: '#1b8b94',
    roughness: 0.3,
    metalness: 0.25,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: '#e0aa3e',
    metalness: 0.82,
    roughness: 0.28,
  });
  const marbleMat = new THREE.MeshStandardMaterial({
    color: '#efe6d1',
    roughness: 0.42,
  });
  const waterMat = new THREE.MeshStandardMaterial({
    map: textures.water,
    color: '#2597ad',
    roughness: 0.16,
    metalness: 0.22,
    transparent: true,
    opacity: 0.9,
  });

  const registerNightWindowMat = () => {
    const mat = new THREE.MeshStandardMaterial({
      map: textures.glowingWindow,
      color: '#d9a452',
      emissive: new THREE.Color('#ff9d2e'),
      emissiveIntensity: 0.08,
      roughness: 0.5,
    });
    nightWindowMaterials.push(mat);
    return mat;
  };
  const sharedWindowMat = registerNightWindowMat();

  const lanternBulbMat = new THREE.MeshStandardMaterial({
    color: '#ffcf6b',
    emissive: new THREE.Color('#ff9d29'),
    emissiveIntensity: 0.2,
    roughness: 0.3,
  });
  streetLanternBulbs.push(lanternBulbMat);

  // =========================================================================
  // 1. GROUND, CITY PAVING & OUTER DESERT DUNES + DISTANT MOUNTAINS
  // =========================================================================
  const desertFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(360, 360),
    new THREE.MeshStandardMaterial({
      map: textures.sandGround,
      roughness: 0.96,
    })
  );
  desertFloor.rotation.x = -Math.PI / 2;
  desertFloor.receiveShadow = true;
  scene.add(desertFloor);

  const cityPaving = new THREE.Mesh(
    new THREE.PlaneGeometry(224, 224),
    new THREE.MeshStandardMaterial({
      map: textures.cobbleStone,
      roughness: 0.9,
    })
  );
  cityPaving.rotation.x = -Math.PI / 2;
  cityPaving.position.y = 0.03;
  cityPaving.receiveShadow = true;
  scene.add(cityPaving);

  // Outer rolling desert dunes
  const duneMat = new THREE.MeshStandardMaterial({
    map: textures.sandGround,
    color: '#d9af70',
    roughness: 0.96,
  });
  const duneCoords = [
    [96, 50, 28, 7],
    [102, -45, 32, 8],
    [-98, 42, 30, 7.5],
    [-104, -55, 35, 9],
    [45, 108, 36, 8.5],
    [-48, 112, 34, 8],
    [42, -106, 36, 9],
    [-52, -110, 32, 7.5],
  ];
  duneCoords.forEach(([x, z, r, h]) => {
    const dune = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), duneMat);
    dune.scale.set(1.4, h / r, 1.1);
    dune.position.set(x * 1.65, -1.2, z * 1.65);
    dune.receiveShadow = true;
    scene.add(dune);
  });

  // Sculpted Arabian Desert Mountain Ridges & Mesas Silhouette
  const mountainMat = new THREE.MeshStandardMaterial({ color: '#9c724d', roughness: 0.96 });
  const mesaMat = new THREE.MeshStandardMaterial({ color: '#8a6240', roughness: 0.98 });
  for (let i = 0; i < 24; i++) {
    const ang = (i / 24) * Math.PI * 2;
    const dist = 215 + (i % 3) * 16;
    const mh = 14 + (i % 4) * 7.5;
    const mw = 26 + (i % 3) * 14;
    const ridgeGroup = new THREE.Group();
    const base = new THREE.Mesh(new THREE.CylinderGeometry(mw * 0.48, mw, mh, 7), i % 2 === 0 ? mountainMat : mesaMat);
    base.scale.set(1.35, 1.0, 0.72);
    base.position.y = mh * 0.46;
    ridgeGroup.add(base);
    // Secondary stepped plateau shoulder
    const shoulder = new THREE.Mesh(new THREE.CylinderGeometry(mw * 0.25, mw * 0.55, mh * 0.65, 6), mountainMat);
    shoulder.position.set(mw * 0.42, mh * 0.3, mw * 0.14);
    ridgeGroup.add(shoulder);
    ridgeGroup.position.set(Math.cos(ang) * dist, 0, Math.sin(ang) * dist);
    ridgeGroup.rotation.y = ang + (i % 3) * 0.6;
    scene.add(ridgeGroup);
  }

  // Monumental Carved Souk-to-Mosque Archway (باب السوق) framing the grand boulevard
  const archGroup = new THREE.Group();
  archGroup.position.set(0, 0, -14);
  [-6.2, 6.2].forEach((ax) => {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(2.1, 7.6, 2.2), sandstoneMat);
    pier.position.set(ax, 3.8, 0);
    pier.castShadow = true;
    pier.receiveShadow = true;
    archGroup.add(pier);
    addBoxCollider(ax, -14, 2.2, 2.3);
  });
  const archBeam = new THREE.Mesh(new THREE.BoxGeometry(14.8, 2.2, 2.3), sandstoneMat);
  archBeam.position.set(0, 8.2, 0);
  archBeam.castShadow = true;
  archGroup.add(archBeam);
  const archZellij = new THREE.Mesh(new THREE.BoxGeometry(13.2, 1.0, 2.42), zellijMat);
  archZellij.position.set(0, 8.1, 0);
  archGroup.add(archZellij);
  scene.add(archGroup);

  // =========================================================================
  // 2. PERIMETER CITY WALLS, BATTLEMENTS, WATCHTOWERS & MASSIVE TIMBER GATES
  // =========================================================================
  const wallDist = 112;
  const wallHeight = 7.2;
  const wallThick = 2.6;

  const buildWallSegment = (cx: number, cz: number, w: number, d: number) => {
    const seg = new THREE.Mesh(new THREE.BoxGeometry(w, wallHeight, d), mudWallMat);
    seg.position.set(cx, wallHeight / 2, cz);
    seg.castShadow = true;
    seg.receiveShadow = true;
    scene.add(seg);
    addBoxCollider(cx, cz, w, d);

    // Crenellated battlements on top
    const isHoriz = w > d;
    const count = Math.floor((isHoriz ? w : d) / 3.4);
    for (let i = 0; i < count; i++) {
      const merlon = new THREE.Mesh(
        new THREE.BoxGeometry(isHoriz ? 1.6 : wallThick + 0.2, 1.1, isHoriz ? wallThick + 0.2 : 1.6),
        sandstoneMat
      );
      const offset = -((isHoriz ? w : d) / 2) + 1.7 + i * 3.4;
      merlon.position.set(isHoriz ? cx + offset : cx, wallHeight + 0.55, isHoriz ? cz : cz + offset);
      merlon.castShadow = true;
      scene.add(merlon);
    }
  };

  // North & South walls with gates at x=0 (gap width 10)
  buildWallSegment(-58.5, -wallDist, 107, wallThick);
  buildWallSegment(58.5, -wallDist, 107, wallThick);
  buildWallSegment(-58.5, wallDist, 107, wallThick);
  buildWallSegment(58.5, wallDist, 107, wallThick);

  // East & West walls with gates at z=0 (gap width 10)
  buildWallSegment(-wallDist, -58.5, wallThick, 107);
  buildWallSegment(-wallDist, 58.5, wallThick, 107);
  buildWallSegment(wallDist, -58.5, wallThick, 107);
  buildWallSegment(wallDist, 58.5, wallThick, 107);

  // Watchtowers & Gatehouses
  const towerCoords = [
    [-wallDist, -wallDist],
    [wallDist, -wallDist],
    [-wallDist, wallDist],
    [wallDist, wallDist],
    [-7, -wallDist],
    [7, -wallDist],
    [-7, wallDist],
    [7, wallDist],
    [-wallDist, -7],
    [-wallDist, 7],
    [wallDist, -7],
    [wallDist, 7],
  ];
  towerCoords.forEach(([tx, tz]) => {
    const tower = new THREE.Mesh(new THREE.BoxGeometry(5.6, 11.2, 5.6), sandstoneMat);
    tower.position.set(tx, 5.6, tz);
    tower.castShadow = true;
    tower.receiveShadow = true;
    scene.add(tower);
    addBoxCollider(tx, tz, 5.6, 5.6);

    const crown = new THREE.Mesh(new THREE.BoxGeometry(6.2, 1.2, 6.2), mudWallMat);
    crown.position.set(tx, 11.6, tz);
    crown.castShadow = true;
    scene.add(crown);
  });

  // Overhead stone gate arches spanning the 4 gates (tall clearance 6.2m so player/camel rides right through!)
  const buildGateArch = (gx: number, gz: number, rotY: number) => {
    const g = new THREE.Group();
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(10.6, 2.8, 3.0), sandstoneMat);
    lintel.position.y = 7.4;
    lintel.castShadow = true;
    g.add(lintel);

    const tileBand = new THREE.Mesh(new THREE.BoxGeometry(9.4, 0.9, 3.12), zellijMat);
    tileBand.position.y = 7.2;
    g.add(tileBand);

    // Open wooden gate doors swung inward
    const doorL = new THREE.Mesh(new THREE.BoxGeometry(2.4, 5.6, 0.35), cedarMat);
    doorL.position.set(-4.6, 2.8, 1.4);
    doorL.rotation.y = Math.PI / 2.4;
    const doorR = doorL.clone();
    doorR.position.x = 4.6;
    doorR.rotation.y = -Math.PI / 2.4;
    g.add(doorL, doorR);

    g.position.set(gx, 0, gz);
    g.rotation.y = rotY;
    scene.add(g);
  };
  buildGateArch(0, wallDist, 0);
  buildGateArch(0, -wallDist, 0);
  buildGateArch(wallDist, 0, Math.PI / 2);
  buildGateArch(-wallDist, 0, Math.PI / 2);

  // =========================================================================
  // 3. THE GRAND MOSQUE (الجامع الكبير) — Twin Minarets, Dome, Fountain, Riwaq
  // =========================================================================
  const mosqueGroup = new THREE.Group();
  mosqueGroup.position.set(0, 0, -34);
  scene.add(mosqueGroup);

  // Courtyard marble floor
  const sahnFloor = new THREE.Mesh(new THREE.BoxGeometry(28, 0.14, 24), marbleMat);
  sahnFloor.position.set(0, 0.07, -2);
  sahnFloor.receiveShadow = true;
  mosqueGroup.add(sahnFloor);

  const mosqueRoof = buildHall(0, -44.5, 26, 10, 7.2, 's', sandstoneMat);

  // Grand Central Turquoise Dome + Brass Finial
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 5.8, 2.2, 16), sandstoneMat);
  drum.position.set(0, 8.1, -10.5);
  drum.castShadow = true;
  mosqueRoof.add(drum);
    drum.position.z -= 34;

  const mainDome = new THREE.Mesh(
    new THREE.SphereGeometry(5.5, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.54),
    turquoiseDomeMat
  );
  mainDome.position.set(0, 9.1, -10.5);
  mainDome.castShadow = true;
  mosqueRoof.add(mainDome);
    mainDome.position.z -= 34;

  const domeSpire = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 2.2, 8), brassMat);
  domeSpire.position.set(0, 15.2, -10.5);
  const crescent = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.1, 8, 16, Math.PI * 1.45), brassMat);
  crescent.position.set(0, 16.5, -10.5);
  crescent.rotation.z = Math.PI * 0.72;
  mosqueRoof.add(domeSpire, crescent);
  domeSpire.position.z -= 34;
  crescent.position.z -= 34;

  // Side smaller domes
  [-8.8, 8.8].forEach((dx) => {
    const sd = new THREE.Mesh(
      new THREE.SphereGeometry(2.4, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.54),
      marbleMat
    );
    sd.position.set(dx, 7.2, -10.5);
    sd.castShadow = true;
    mosqueRoof.add(sd);
    sd.position.z -= 34;
  });

  // Twin Towering Minarets with Balconies & Finials
  [-13.5, 13.5].forEach((mx) => {
    const minBase = new THREE.Mesh(new THREE.BoxGeometry(3.2, 9, 3.2), sandstoneMat);
    minBase.position.set(mx, 4.5, -11);
    minBase.castShadow = true;
    mosqueGroup.add(minBase);

    const minShaft = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.42, 11.5, 8), sandstoneMat);
    minShaft.position.set(mx, 14.5, -11);
    minShaft.castShadow = true;
    mosqueGroup.add(minShaft);

    // Balcony 1
    const balc1 = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.45, 1.0, 8), marbleMat);
    balc1.position.set(mx, 15.2, -11);
    mosqueGroup.add(balc1);

    // Upper lantern pavilion
    const pav = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.05, 3.0, 8), zellijMat);
    pav.position.set(mx, 21.4, -11);
    mosqueGroup.add(pav);

    const cap = new THREE.Mesh(new THREE.ConeGeometry(1.15, 2.8, 8), turquoiseDomeMat);
    cap.position.set(mx, 24.3, -11);
    mosqueGroup.add(cap);

    const fin = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 1.8, 6), brassMat);
    fin.position.set(mx, 26.2, -11);
    mosqueGroup.add(fin);

    addBoxCollider(mx, -45, 3.4, 3.4);
  });

  // Arched Colonnades (Riwaq) framing East & West of courtyard
  [-13, 13].forEach((sideX) => {
    for (let z = -3; z <= 9; z += 3.0) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 4.2, 10), marbleMat);
      col.position.set(sideX, 2.1, z);
      col.castShadow = true;
      mosqueGroup.add(col);
    }
    const roof = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.65, 14.5), sandstoneMat);
    roof.position.set(sideX, 4.4, 3);
    roof.castShadow = true;
    mosqueGroup.add(roof);
  });

  // Octagonal Ablution Fountain (Mida'a) with Animated Water & Fountain Jets
  const fountainOuter = new THREE.Mesh(new THREE.CylinderGeometry(2.7, 2.9, 0.9, 8), zellijMat);
  fountainOuter.position.set(0, 0.55, 2.2);
  fountainOuter.castShadow = true;
  fountainOuter.receiveShadow = true;
  mosqueGroup.add(fountainOuter);
  addBoxCollider(0, -31.8, 5.2, 5.2);

  const fountainWater = new THREE.Mesh(new THREE.CylinderGeometry(2.25, 2.25, 0.16, 8), waterMat);
  fountainWater.position.set(0, 0.95, 2.2);
  mosqueGroup.add(fountainWater);
  animatedWaterMeshes.push(fountainWater);

  const fountainPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.44, 1.65, 8), marbleMat);
  fountainPillar.position.set(0, 1.25, 2.2);
  const fountainBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.45, 0.35, 8), marbleMat);
  fountainBowl.position.set(0, 1.95, 2.2);
  mosqueGroup.add(fountainPillar, fountainBowl);

  // Animated Fountain Water Droplets
  const dropCount = 90;
  const dropPos = new Float32Array(dropCount * 3);
  for (let i = 0; i < dropCount; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = 0.25 + Math.random() * 0.7;
    dropPos[i * 3] = Math.cos(a) * r;
    dropPos[i * 3 + 1] = 2.0 + Math.random() * 1.1;
    dropPos[i * 3 + 2] = 2.2 + Math.sin(a) * r;
  }
  const dropGeo = new THREE.BufferGeometry();
  dropGeo.setAttribute('position', new THREE.BufferAttribute(dropPos, 3));
  const fountainDrops = new THREE.Points(
    dropGeo,
    new THREE.PointsMaterial({ color: '#c4f4ff', size: 0.16, transparent: true, opacity: 0.85 })
  );
  mosqueGroup.add(fountainDrops);

  // =========================================================================
  // 4. THE COVERED SOUK (السوق المسقوف) — Pergolas, Sun Shafts, Carpets, Stalls, Spices, Lanterns
  // =========================================================================
  const soukGroup = new THREE.Group();
  soukGroup.position.set(0, 0, 2);
  scene.add(soukGroup);

  // Pergola timber pillars & roof beams filtering golden sunbeams
  for (let z = -9; z <= 9; z += 4.5) {
    [-5.8, 5.8].forEach((px) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 5.2, 8), cedarMat);
      post.position.set(px, 2.6, z);
      post.castShadow = true;
      soukGroup.add(post);
    });
    const crossBeam = new THREE.Mesh(new THREE.BoxGeometry(12.8, 0.3, 0.34), cedarMat);
    crossBeam.position.set(0, 5.25, z);
    crossBeam.castShadow = true;
    soukGroup.add(crossBeam);
  }
  // Slatted cedar pergola planks overhead
  for (let z = -9.6; z <= 9.6; z += 1.2) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(12.6, 0.12, 0.42), cedarMat);
    slat.position.set(0, 5.45, z);
    slat.castShadow = true;
    soukGroup.add(slat);
  }

  // Volumetric Sun Shafts filtering through the pergola roof
  for (let z = -6.5; z <= 6.5; z += 4.3) {
    const shaftMat = new THREE.MeshBasicMaterial({
      color: '#ffe29c',
      transparent: true,
      opacity: 0.085,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    sunShaftMaterials.push(shaftMat);
    const shaft = new THREE.Mesh(new THREE.ConeGeometry(2.4, 5.5, 10, 1, true), shaftMat);
    shaft.position.set(0.3, 2.6, z);
    shaft.rotation.z = -0.18;
    soukGroup.add(shaft);
  }

  // Colorful fabric awnings & merchant stalls on west & east flanks
  const awningColors = ['#b8293d', '#d99826', '#1b6478', '#1f7a4c', '#9e3b22'];
  const spiceColors = ['#d94426', '#e6a832', '#a82234', '#c47b2b', '#4c8a38'];
  const carpetPositions = [
    [-5.6, 3.2, -3.2, Math.PI / 2],
    [5.6, 3.2, 4.2, -Math.PI / 2],
    [-5.6, 3.2, 5.8, Math.PI / 2],
  ];
  carpetPositions.forEach(([cx, cy, cz, ry], idx) => {
    const carpet = new THREE.Mesh(
      new THREE.PlaneGeometry(2.2, 3.2),
      new THREE.MeshStandardMaterial({
        map: textures.carpets[idx % textures.carpets.length],
        side: THREE.DoubleSide,
        roughness: 0.85,
      })
    );
    carpet.position.set(cx, cy, cz);
    carpet.rotation.y = ry;
    carpet.castShadow = true;
    soukGroup.add(carpet);
    hangingCarpets.push(carpet);
  });

  // Merchant Stalls along the Souk
  const stallOffsets = [
    [-7.5, -5.5, 1],
    [-7.5, 1.2, 1],
    [-7.5, 7.6, 1],
    [7.5, -5.5, -1],
    [7.5, 7.6, -1],
  ];
  stallOffsets.forEach(([sx, sz, dir], idx) => {
    const stall = new THREE.Group();
    stall.position.set(sx, 0, sz);

    const counter = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.0, 3.6), cedarMat);
    counter.position.y = 0.5;
    counter.castShadow = true;
    counter.receiveShadow = true;
    stall.add(counter);

    const awning = new THREE.Mesh(
      new THREE.BoxGeometry(3.1, 0.14, 4.0),
      new THREE.MeshStandardMaterial({ color: awningColors[idx % awningColors.length], roughness: 0.8 })
    );
    awning.position.set(dir * 0.4, 3.1, 0);
    awning.rotation.z = dir * -0.18;
    awning.castShadow = true;
    stall.add(awning);

    // 3D Wooden Crates
    const crate = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.72, 0.85), cedarMat);
    crate.position.set(-dir * 0.45, 0.36, -2.2);
    crate.castShadow = true;
    stall.add(crate);

    // Open Spice Sacks filled with vibrant spices
    for (let s = 0; s < 3; s++) {
      const sack = new THREE.Mesh(
        new THREE.CylinderGeometry(0.28, 0.34, 0.46, 10),
        new THREE.MeshStandardMaterial({ color: '#c4a472', roughness: 0.92 })
      );
      sack.position.set(dir * 0.2, 1.22, -1.0 + s * 0.95);
      const spiceMound = new THREE.Mesh(
        new THREE.ConeGeometry(0.25, 0.24, 10),
        new THREE.MeshStandardMaterial({ color: spiceColors[(idx + s) % spiceColors.length], roughness: 0.85 })
      );
      spiceMound.position.set(dir * 0.2, 1.54, -1.0 + s * 0.95);
      stall.add(sack, spiceMound);
    }

    // Glazed Pottery Jars
    const jar = new THREE.Mesh(
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(0.0, 0),
          new THREE.Vector2(0.22, 0),
          new THREE.Vector2(0.32, 0.35),
          new THREE.Vector2(0.14, 0.68),
          new THREE.Vector2(0.18, 0.82),
        ],
        12
      ),
      new THREE.MeshStandardMaterial({ color: '#1b858f', roughness: 0.32, metalness: 0.12 })
    );
    jar.position.set(-dir * 0.35, 0, 2.25);
    jar.castShadow = true;
    stall.add(jar);

    soukGroup.add(stall);
    addBoxCollider(sx, sz + 2, 2.6, 3.8);
  });

  // Hanging Brass Lanterns along Souk center aisle
  [-6.5, 0, 6.5].forEach((lz, idx) => {
    const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.1, 6), brassMat);
    chain.position.set(0, 4.7, lz);
    const body = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), lanternBulbMat);
    body.position.set(0, 4.05, lz);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.28, 6), brassMat);
    cap.position.set(0, 4.42, lz);
    soukGroup.add(chain, body, cap);

    if (idx === 1) {
      const pl = new THREE.PointLight('#ffaa38', 1.2, 18, 1.6);
      pl.position.set(0, 3.8, lz);
      soukGroup.add(pl);
      streetLanternLights.push(pl);
    }
  });

  // =========================================================================
  // 5. PLAYER MARKET STALL (بسطتك التجارية) at (11, 2)
  // =========================================================================
  const pStall = new THREE.Group();
  pStall.position.set(11, 0, 2);
  scene.add(pStall);

  const pCounter = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.05, 2.2), cedarMat);
  pCounter.position.y = 0.52;
  pCounter.castShadow = true;
  pStall.add(pCounter);

  [-1.55, 1.55].forEach((px) => {
    [-0.95, 0.95].forEach((pz) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 3.2, 8), cedarMat);
      pole.position.set(px, 1.6, pz);
      pStall.add(pole);
    });
  });

  const pAwning = new THREE.Mesh(
    new THREE.BoxGeometry(3.9, 0.14, 2.8),
    new THREE.MeshStandardMaterial({ map: textures.carpets[0], roughness: 0.75 })
  );
  pAwning.position.set(0, 3.22, 0);
  pAwning.rotation.x = 0.12;
  pAwning.castShadow = true;
  pStall.add(pAwning);

  const brassScale = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.24, 0.55, 8), brassMat);
  brassScale.position.set(-1.1, 1.32, 0);
  pStall.add(brassScale);

  const playerStallGoodsGroup = new THREE.Group();
  playerStallGoodsGroup.position.set(0, 1.06, 0);
  pStall.add(playerStallGoodsGroup);
  addBoxCollider(11, 2, 3.5, 2.3);

  // =========================================================================
  // 6. BLACKSMITH FORGE (حدادة المدينة) at (-28, -4)
  // =========================================================================
  const forgeGroup = new THREE.Group();
  forgeGroup.position.set(-28, 0, -4);
  scene.add(forgeGroup);

  const forgeBackWall = new THREE.Mesh(new THREE.BoxGeometry(7.2, 4.2, 1.0), mudWallMat);
  forgeBackWall.position.set(0, 2.1, -3.2);
  forgeBackWall.castShadow = true;
  forgeGroup.add(forgeBackWall);
  addBoxCollider(-28, -7.2, 7.2, 1.2);

  const forgeRoof = new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.4, 6.2), cedarMat);
  forgeRoof.position.set(0, 4.3, -0.4);
  forgeRoof.rotation.x = 0.12;
  forgeRoof.castShadow = true;
  forgeGroup.add(forgeRoof);

  // Stone Furnace Hearth + Glowing Embers + Chimney
  const furnace = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.5, 2.2), mudWallMat);
  furnace.position.set(-2.1, 1.25, -1.7);
  furnace.castShadow = true;
  forgeGroup.add(furnace);
  addBoxCollider(-30.1, -5.7, 2.7, 2.3);

  const chimney = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.85, 4.2, 8), mudWallMat);
  chimney.position.set(-2.1, 4.5, -1.9);
  forgeGroup.add(chimney);

  const furnaceEmbers = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.68, 1),
    new THREE.MeshStandardMaterial({
      color: '#ff4800',
      emissive: new THREE.Color('#ff5900'),
      emissiveIntensity: 2.4,
      roughness: 0.4,
    })
  );
  furnaceEmbers.scale.set(1.2, 0.65, 0.9);
  furnaceEmbers.position.set(-2.1, 1.35, -0.5);
  forgeGroup.add(furnaceEmbers);

  const furnaceLight = new THREE.PointLight('#ff6a1a', 3.4, 15, 1.5);
  furnaceLight.position.set(-30.1, 1.9, -4.2);
  scene.add(furnaceLight);

  // Anvil & Oak Stump & Quench Barrel
  const stump = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.52, 0.85, 10), cedarMat);
  stump.position.set(0.8, 0.42, 0.4);
  const anvilMat = new THREE.MeshStandardMaterial({ color: '#333940', metalness: 0.82, roughness: 0.35 });
  const anvilBody = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.42, 0.5), anvilMat);
  anvilBody.position.set(0.8, 1.04, 0.4);
  const anvilHorn = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.52, 8), anvilMat);
  anvilHorn.rotation.z = -Math.PI / 2;
  anvilHorn.position.set(1.55, 1.08, 0.4);
  forgeGroup.add(stump, anvilBody, anvilHorn);
  addBoxCollider(-27.2, -3.6, 1.5, 1.1);

  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.42, 0.95, 10), cedarMat);
  barrel.position.set(2.4, 0.48, -1.6);
  forgeGroup.add(barrel);

  // =========================================================================
  // 7. FERTILE FARM (المزرعة الخصبة) at (-38, 34) with Dynamic Growing Crops
  // =========================================================================
  const farmGroup = new THREE.Group();
  farmGroup.position.set(-38, 0, 34);
  scene.add(farmGroup);

  const farmSoil = new THREE.Mesh(
    new THREE.BoxGeometry(16, 0.16, 14),
    new THREE.MeshStandardMaterial({ color: '#5c4128', roughness: 0.96 })
  );
  farmSoil.position.y = 0.08;
  farmSoil.receiveShadow = true;
  farmGroup.add(farmSoil);

  // Irrigation channels
  const channel = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.18, 14.2), waterMat);
  channel.position.set(0, 0.1, 0);
  farmGroup.add(channel);
  animatedWaterMeshes.push(channel);

  // Furrow ridges
  for (let x = -6; x <= 6; x += 3) {
    if (Math.abs(x) < 1.5) continue;
    const ridge = new THREE.Mesh(
      new THREE.BoxGeometry(1.8, 0.25, 12.2),
      new THREE.MeshStandardMaterial({ color: '#6e4d2e', roughness: 0.95 })
    );
    ridge.position.set(x, 0.16, 0);
    ridge.receiveShadow = true;
    farmGroup.add(ridge);
  }

  // Dynamic Growing Wheat Crops container (populated dynamically when planted/watered/grown!)
  const farmCropGroup = new THREE.Group();
  farmGroup.add(farmCropGroup);

  // =========================================================================
  // 8. FISHING POND (بحيرة الصيد) at (38, 34) with Reflections, Pier & Reeds
  // =========================================================================
  const pondGroup = new THREE.Group();
  pondGroup.position.set(38, 0, 34);
  scene.add(pondGroup);

  const pondWater = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 7.2, 0.14, 24), waterMat);
  pondWater.position.y = 0.09;
  pondWater.receiveShadow = true;
  pondGroup.add(pondWater);
  animatedWaterMeshes.push(pondWater);

  // Stone border rocks around pond
  const rockMat = new THREE.MeshStandardMaterial({ color: '#99866b', roughness: 0.9 });
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.65 + (i % 3) * 0.25, 0), rockMat);
    rock.position.set(Math.cos(a) * 7.5, 0.35, Math.sin(a) * 7.5);
    rock.scale.set(1.2, 0.7, 1.0);
    rock.castShadow = true;
    pondGroup.add(rock);
  }

  // Wooden Fishing Pier
  const pier = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.28, 4.6), cedarMat);
  pier.position.set(-5.6, 0.32, 0);
  pier.castShadow = true;
  pondGroup.add(pier);

  // Swaying Reeds & Lily Pads
  const reedMat = new THREE.MeshStandardMaterial({ color: '#2e7d43', roughness: 0.85 });
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    if (Math.abs(a - Math.PI) < 0.35) continue; // Leave pier clear
    const reed = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.06, 1.55 + (i % 3) * 0.3, 5), reedMat);
    reed.position.set(Math.cos(a) * 6.8, 0.8, Math.sin(a) * 6.8);
    reed.rotation.z = (Math.random() - 0.5) * 0.2;
    pondGroup.add(reed);
  }

  // =========================================================================
  // 9. ARCHERY RANGE (ميدان الرماية) at (42, -26)
  // =========================================================================
  const archeryGroup = new THREE.Group();
  archeryGroup.position.set(42, 0, -26);
  scene.add(archeryGroup);

  const laneFloor = new THREE.Mesh(
    new THREE.BoxGeometry(12, 0.12, 16),
    new THREE.MeshStandardMaterial({ color: '#cfa468', roughness: 0.96 })
  );
  laneFloor.position.y = 0.06;
  laneFloor.receiveShadow = true;
  archeryGroup.add(laneFloor);

  // 3 Straw Targets at staggered distances
  [
    [-3.4, -5.5],
    [0, -7.0],
    [3.4, -5.0],
  ].forEach(([tx, tz]) => {
    const stand = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.0, 0.3), cedarMat);
    stand.position.set(tx, 1.0, tz - 0.25);
    const targetDisk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.92, 0.92, 0.22, 18),
      new THREE.MeshStandardMaterial({ map: textures.strawTarget, roughness: 0.85 })
    );
    targetDisk.rotation.x = Math.PI / 2;
    targetDisk.position.set(tx, 1.45, tz);
    targetDisk.castShadow = true;
    archeryGroup.add(stand, targetDisk);
    archeryTargets.push(targetDisk);
  });

  // =========================================================================
  // 10. STABLES (الإسطبلات) at (-42, -32) with Rideable Camel & Arabian Horse
  // =========================================================================
  const stableGroup = new THREE.Group();
  stableGroup.position.set(-42, 0, -32);
  scene.add(stableGroup);

  const stableRoof = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.38, 5.2), cedarMat);
  stableRoof.position.set(0, 3.6, -2.5);
  stableRoof.rotation.x = 0.1;
  stableRoof.castShadow = true;
  stableGroup.add(stableRoof);

  [-4.6, 0, 4.6].forEach((sx) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 3.6, 8), cedarMat);
    post.position.set(sx, 1.8, -0.2);
    stableGroup.add(post);
  });

  const stableBack = new THREE.Mesh(new THREE.BoxGeometry(10.4, 3.5, 0.6), mudWallMat);
  stableBack.position.set(0, 1.75, -4.9);
  stableBack.castShadow = true;
  stableGroup.add(stableBack);
  addBoxCollider(-42, -36.9, 10.4, 0.9);

  const stableCamel = createCamelMesh();
  stableCamel.position.set(-44.2, 0, -33.2);
  stableCamel.rotation.y = 0.6;
  scene.add(stableCamel);

  const stableHorse = createHorseMesh();
  stableHorse.position.set(-39.6, 0, -33.0);
  stableHorse.rotation.y = 0.5;
  scene.add(stableHorse);

  // =========================================================================
  // 11. GRAND LIBRARY / DAR AL-HIKMA (دار الحكمة) at (26, -8)
  // =========================================================================
  const libGroup = new THREE.Group();
  libGroup.position.set(26, 0, -8);
  scene.add(libGroup);

  const libRoof = buildHall(26, -8, 9.5, 8.5, 5.6, 'w', sandstoneMat);
  const libDome = new THREE.Mesh(new THREE.SphereGeometry(3.4, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.54), turquoiseDomeMat);
  libDome.position.set(26, 5.8, -8);
  libRoof.add(libDome);
  [-2.5, 0, 2.5].forEach((dz) => {
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.7, 2.6, 1.8), cedarMat);
    shelf.position.set(3.9, 1.3, dz);
    libGroup.add(shelf);
  });

  // =========================================================================
  // 12. PUBLIC BATHHOUSE / HAMMAM (الحمام العام) at (-24, 22) with Rising Steam
  // =========================================================================
  const hamGroup = new THREE.Group();
  hamGroup.position.set(-24, 0, 22);
  scene.add(hamGroup);

  const hamRoof = buildHall(-24, 22, 9, 8.2, 5, 'e', sandstoneMat);
  const hamDome = new THREE.Mesh(new THREE.SphereGeometry(3.2, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), marbleMat);
  hamDome.position.set(-24, 5.2, 22);
  hamRoof.add(hamDome);
  const basin = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.5, 0.6, 8), waterMat);
  basin.position.set(-2.4, 0.4, 0);
  hamGroup.add(basin);

  // Rising Steam Particles above Hammam dome
  const steamCount = 55;
  const steamPos = new Float32Array(steamCount * 3);
  for (let i = 0; i < steamCount; i++) {
    steamPos[i * 3] = (Math.random() - 0.5) * 4.5;
    steamPos[i * 3 + 1] = 6.5 + Math.random() * 5.0;
    steamPos[i * 3 + 2] = (Math.random() - 0.5) * 4.5;
  }
  const steamGeo = new THREE.BufferGeometry();
  steamGeo.setAttribute('position', new THREE.BufferAttribute(steamPos, 3));
  const hammamSteam = new THREE.Points(
    steamGeo,
    new THREE.PointsMaterial({ color: '#f2f7f7', size: 1.15, transparent: true, opacity: 0.28, depthWrite: false })
  );
  hamGroup.add(hammamSteam);

  // =========================================================================
  // 13. CARAVANSERAI / KHAN (خان القوافل) at (26, 20)
  // =========================================================================
  const khanGroup = new THREE.Group();
  khanGroup.position.set(26, 0, 20);
  scene.add(khanGroup);

  buildHall(26, 20, 11.5, 10, 5.6, 'w', sandstoneMat);
  [-3, 0, 3].forEach((wz) => {
    const bed = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.5, 1.4), cedarMat);
    bed.position.set(4.2, 0.35, wz);
    khanGroup.add(bed);
  });

  // =========================================================================
  // 14. COURTHOUSE / DAR AL-QADA (-22, -26) & CITY PRISON (-42, -16)
  // =========================================================================
  const courtGroup = new THREE.Group();
  courtGroup.position.set(-22, 0, -26);
  scene.add(courtGroup);

  buildHall(-22, -26, 9.6, 8.2, 5.4, 's', sandstoneMat);
  const bench = new THREE.Mesh(new THREE.BoxGeometry(4, 0.9, 1), cedarMat);
  bench.position.set(0, 0.55, -2.6);
  courtGroup.add(bench);

  const prisonGroup = new THREE.Group();
  prisonGroup.position.set(-42, 0, -16);
  scene.add(prisonGroup);

  const prisonBody = new THREE.Mesh(new THREE.BoxGeometry(8.0, 5.6, 7.6), mudWallMat);
  prisonBody.position.set(0, 2.8, 0);
  prisonBody.castShadow = true;
  prisonGroup.add(prisonBody);
  addBoxCollider(-42, -16, 8.1, 7.7);

  // Iron barred prison window
  const ironMat = new THREE.MeshStandardMaterial({ color: '#2b3036', metalness: 0.85, roughness: 0.4 });
  const pWinBack = new THREE.Mesh(new THREE.BoxGeometry(0.25, 1.3, 1.4), new THREE.MeshStandardMaterial({ color: '#140c08' }));
  pWinBack.position.set(4.02, 3.1, 0);
  prisonGroup.add(pWinBack);
  for (let b = -0.5; b <= 0.5; b += 0.25) {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.35, 6), ironMat);
    bar.position.set(4.12, 3.1, b);
    prisonGroup.add(bar);
  }

  // =========================================================================
  // 15. RESIDENTIAL HOUSES WITH WARM NIGHT WINDOWS + STREET LANTERNS
  // =========================================================================
  const houses = [
    [-16, -42, 7, 5.5, 6.5],
    [18, -42, 7.5, 5.8, 6.5],
    [36, -4, 7.2, 5.2, 7.0],
    [38, 12, 6.8, 5.0, 6.4],
    [-42, 10, 7.4, 5.4, 6.6],
    [-20, 44, 7.0, 4.8, 6.4],
    [24, 44, 7.2, 5.2, 6.8],
    [-16, -12, 5.8, 4.6, 5.4],
    [-50, -44, 7.0, 5.0, 6.5],
    [50, -44, 6.8, 5.2, 6.4],
    [-54, 44, 6.6, 4.9, 6.2],
    [56, 44, 7.0, 5.4, 6.6],
    [-56, -8, 6.4, 4.8, 6.0],
    [56, -50, 7.2, 5.6, 6.8],
  ];
  houses.forEach(([hx, hz, w, h, d]) => {
    const house = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), sandstoneMat);
    house.position.set(hx, h / 2, hz);
    house.castShadow = true;
    house.receiveShadow = true;
    scene.add(house);
    addBoxCollider(hx, hz, w + 0.1, d + 0.1);

    // Rooftop parapet rim
    const parapet = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 0.5, d + 0.3), mudWallMat);
    parapet.position.set(hx, h + 0.25, hz);
    scene.add(parapet);

    // Glowing lattice windows on two faces
    const win1 = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.2, 0.2), sharedWindowMat);
    win1.position.set(hx, h * 0.62, hz + d / 2 + 0.05);
    const win2 = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.2, 1.1), sharedWindowMat);
    win2.position.set(hx + w / 2 + 0.05, h * 0.62, hz);
    scene.add(win1, win2);
  });

  // Street Lantern Posts lighting avenues at night
  const lanternCoords = [
    [-12, -16],
    [12, -16],
    [-14, 14],
    [14, 14],
    [0, 28],
    [-32, 12],
    [32, 12],
    [0, 56],
  ];
  lanternCoords.forEach(([lx, lz], idx) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 3.8, 8), cedarMat);
    post.position.set(lx, 1.9, lz);
    post.castShadow = true;
    const lamp = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), lanternBulbMat);
    lamp.position.set(lx, 3.9, lz);
    scene.add(post, lamp);

    if (idx % 2 === 0) {
      const pl = new THREE.PointLight('#ffaa38', 0.3, 20, 1.5);
      pl.position.set(lx, 4.1, lz);
      scene.add(pl);
      streetLanternLights.push(pl);
    }
  });

  // =========================================================================
  // 16. SWAYING DATE PALM GROVE (واحة النخيل) + CITY PALMS
  // =========================================================================
  const buildPalmTree = (px: number, pz: number, scale = 1.0, addCollider = true) => {
    const palm = new THREE.Group();
    palm.position.set(px, 0, pz);

    const trunkMat = new THREE.MeshStandardMaterial({ color: '#7a5430', roughness: 0.92 });
    const frondMat = new THREE.MeshStandardMaterial({ color: '#2b7a3d', roughness: 0.78, side: THREE.DoubleSide });
    const dateMat = new THREE.MeshStandardMaterial({ color: '#c4751d', roughness: 0.65 });

    let curY = 0;
    let curX = 0;
    for (let seg = 0; seg < 5; seg++) {
      const r = 0.28 - seg * 0.03;
      const segMesh = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.9, r, 1.35 * scale, 7), trunkMat);
      segMesh.position.set(curX, curY + 0.65 * scale, 0);
      segMesh.rotation.z = -0.06 * seg;
      segMesh.castShadow = true;
      palm.add(segMesh);
      curY += 1.28 * scale;
      curX += 0.09 * seg * scale;
    }

    const crown = new THREE.Group();
    crown.position.set(curX, curY, 0);
    for (let f = 0; f < 8; f++) {
      const ang = (f / 8) * Math.PI * 2;
      const frond = new THREE.Mesh(new THREE.ConeGeometry(0.45 * scale, 3.1 * scale, 4), frondMat);
      frond.position.set(Math.cos(ang) * 1.15 * scale, 0.2, Math.sin(ang) * 1.15 * scale);
      frond.rotation.z = -Math.cos(ang) * 1.15;
      frond.rotation.x = Math.sin(ang) * 1.15;
      frond.scale.set(0.55, 1, 1.25);
      frond.castShadow = true;
      crown.add(frond);
    }

    // Golden hanging date bunches
    const dates = new THREE.Mesh(new THREE.SphereGeometry(0.32 * scale, 8, 6), dateMat);
    dates.position.set(0.35, -0.35, 0.2);
    crown.add(dates);

    palm.add(crown);
    scene.add(palm);
    palmTrees.push(palm);
    if (addCollider) addBoxCollider(px, pz, 0.9, 0.9);
  };

  // Date Palm Grove cluster at (0, 46)
  const groveOffsets = [
    [-8, 42], [-4, 47], [4, 48], [8, 43], [-10, 50], [10, 51],
    [-2, 54], [3, 53], [-6, 40], [7, 40], [-12, 45], [12, 46],
  ];
  groveOffsets.forEach(([gx, gz], i) => buildPalmTree(gx, gz, 0.92 + (i % 3) * 0.14));

  // Scenic palms near Mosque, Pond, Farm, and Gates
  [
    [-17, -30], [17, -30],
    [45, 29], [33, 41],
    [-47, 29], [-31, 42],
    [-10, 58], [10, 58],
    [124, 10], [-124, -10],
  ].forEach(([px, pz]) => buildPalmTree(px, pz, 1.05));

  // =========================================================================
  // 16b. OUTER DISTRICTS
  LANDMARK_ZONES.filter((z) => z.category === 'place' || z.id === 'souk_west').forEach((zone, i) => {
    if (['bimaristan', 'kuttab', 'majlis', 'matam', 'sarraf', 'bakery'].includes(zone.id)) {
      const roof = buildHall(zone.x, zone.z, 11, 9, 5, 's', i % 2 ? sandstoneMat : mudWallMat);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(2.6, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), i % 2 ? turquoiseDomeMat : marbleMat);
      dome.position.set(zone.x, 5.4, zone.z);
      roof.add(dome);
      const table = new THREE.Mesh(new THREE.BoxGeometry(4, 0.8, 1.2), cedarMat);
      table.position.set(zone.x, 0.5, zone.z - 2.8);
      scene.add(table);
      addBoxCollider(zone.x, zone.z - 2.8, 4, 1.2);
    } else if (zone.id === 'garden') {
      for (let k = 0; k < 10; k++) buildPalmTree(zone.x + Math.cos(k * 0.628) * 9, zone.z + Math.sin(k * 0.628) * 9, 1);
    } else {
      [-6, 0, 6].forEach((dx, k) => {
        const counter = new THREE.Mesh(new THREE.BoxGeometry(3, 1, 1.8), cedarMat);
        counter.position.set(zone.x + dx, 0.5, zone.z - 5);
        const awning = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.15, 2.8), new THREE.MeshStandardMaterial({ map: textures.carpets[k] }));
        awning.position.set(zone.x + dx, 3.1, zone.z - 5);
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 3.1, 6), cedarMat);
        post.position.set(zone.x + dx, 1.55, zone.z - 6);
        scene.add(counter, awning, post);
        addBoxCollider(zone.x + dx, zone.z - 5, 3, 1.8);
      });
    }
  });

  const houseGeo = new THREE.BoxGeometry(1, 1, 1);
  for (let gx = -102; gx <= 102; gx += 17) {
    for (let gz = -102; gz <= 102; gz += 17) {
      if (Math.max(Math.abs(gx), Math.abs(gz)) < 60 || Math.abs(gx) < 9 || Math.abs(gz) < 9) continue;
      if (LANDMARK_ZONES.some((z) => Math.hypot(z.x - gx, z.z - gz) < 17)) continue;
      const w = 7 + (Math.abs(gx + gz) % 4);
      const h = 4 + (Math.abs(gx * 3 + gz) % 4);
      const house = new THREE.Mesh(houseGeo, (gx + gz) % 2 ? sandstoneMat : mudWallMat);
      house.scale.set(w, h, w - 1);
      house.position.set(gx, h / 2, gz);
      house.castShadow = true;
      house.receiveShadow = true;
      const win = new THREE.Mesh(houseGeo, sharedWindowMat);
      win.scale.set(1.2, 1.2, 0.2);
      win.position.set(gx, h * 0.6, gz + (w - 1) / 2 + 0.05);
      scene.add(house, win);
      addBoxCollider(gx, gz, w, w - 1);
    }
  }

  // 17. OVERHEAD ARABIC LANDMARK SIGNS
  // =========================================================================
  LANDMARK_ZONES.forEach((zone) => {
    const sign = createArabicSignSprite(zone.nameAr, zone.subtitleAr, zone.color);
    sign.position.set(zone.x, zone.category === 'mosque' ? 12.2 : 6.4, zone.z);
    scene.add(sign);
    signs.push(sign);
  });

  // =========================================================================
  // 18. ROAMING WILDLIFE — SOARING BIRDS & STRAY ALLEY CATS
  // =========================================================================
  const birds: WorldRefs['birds'] = [];
  const birdMat = new THREE.MeshStandardMaterial({ color: '#f5efe2', roughness: 0.7 });
  for (let i = 0; i < 12; i++) {
    const bg = new THREE.Group();
    const body = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.55, 5), birdMat);
    body.rotation.x = Math.PI / 2;
    const wingL = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.04, 0.24), birdMat);
    wingL.position.x = -0.35;
    const wingR = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.04, 0.24), birdMat);
    wingR.position.x = 0.35;
    bg.add(body, wingL, wingR);
    scene.add(bg);
    birds.push({
      group: bg,
      wingL,
      wingR,
      radius: 20 + (i % 4) * 14,
      speed: 0.18 + (i % 5) * 0.04,
      angle: (i / 12) * Math.PI * 2,
      height: 18 + (i % 4) * 4.5,
    });
  }

  const cats: CatEntity[] = [
    createStrayCatMesh('cat_1', 'هرة السوق زعفرانة', '#d4873b', -3.5, 9.5),
    createStrayCatMesh('cat_2', 'القط مشمش', '#e0c294', 4.5, -18.5),
    createStrayCatMesh('cat_3', 'القط أبي الهول', '#594a42', -18.5, 11.0),
    createStrayCatMesh('cat_4', 'القط ثلج', '#ede6d8', 16.5, 13.0),
  ];
  cats.forEach((c) => scene.add(c.mesh));

  // =========================================================================
  // 19. STARRY NIGHT SKY + CRESCENT MOON
  // =========================================================================
  const starCount = 650;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI * 0.45;
    const r = 175;
    starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = r * Math.cos(phi) + 12;
    starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starsPoints = new THREE.Points(
    starGeo,
    new THREE.PointsMaterial({ color: '#fff4d4', size: 1.15, transparent: true, opacity: 0 })
  );
  scene.add(starsPoints);

  const crescentMoon = new THREE.Group();
  const moonGlow = new THREE.Mesh(
    new THREE.TorusGeometry(5.2, 1.35, 10, 24, Math.PI * 1.35),
    new THREE.MeshBasicMaterial({ color: '#fff1c2', transparent: true, opacity: 0 })
  );
  crescentMoon.add(moonGlow);
  crescentMoon.position.set(-75, 88, -95);
  scene.add(crescentMoon);

  return {
    interiors,
    signs,
    colliders,
    animatedWaterMeshes,
    fountainDrops,
    hammamSteam,
    furnaceLight,
    furnaceEmbers,
    hangingCarpets,
    nightWindowMaterials,
    streetLanternLights,
    streetLanternBulbs,
    sunShaftMaterials,
    birds,
    cats,
    stableCamel,
    stableHorse,
    farmCropGroup,
    playerStallGoodsGroup,
    archeryTargets,
    palmTrees,
    crescentMoon,
    starsPoints,
  };
}

// Smooth Sliding Circle-vs-AABB Collision Resolution (prevents getting stuck in walls!)
export function resolveWorldCollision(
  x: number,
  z: number,
  radius: number,
  colliders: ColliderBox[]
): { x: number; z: number } {
  let nx = THREE.MathUtils.clamp(x, -175, 175);
  let nz = THREE.MathUtils.clamp(z, -175, 175);

  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < colliders.length; i++) {
      const box = colliders[i];
      const closestX = THREE.MathUtils.clamp(nx, box.minX, box.maxX);
      const closestZ = THREE.MathUtils.clamp(nz, box.minZ, box.maxZ);
      const dx = nx - closestX;
      const dz = nz - closestZ;
      const distSq = dx * dx + dz * dz;

      if (distSq < radius * radius) {
        const dist = Math.sqrt(distSq);
        if (dist > 0.0001) {
          const overlap = radius - dist;
          nx += (dx / dist) * overlap;
          nz += (dz / dist) * overlap;
        } else {
          // Inside box center fallback: push out along shortest axis
          const penLeft = Math.abs(nx - box.minX);
          const penRight = Math.abs(box.maxX - nx);
          const penTop = Math.abs(nz - box.minZ);
          const penBottom = Math.abs(box.maxZ - nz);
          const minPen = Math.min(penLeft, penRight, penTop, penBottom);
          if (minPen === penLeft) nx = box.minX - radius;
          else if (minPen === penRight) nx = box.maxX + radius;
          else if (minPen === penTop) nz = box.minZ - radius;
          else nz = box.maxZ + radius;
        }
      }
    }
  }
  return { x: nx, z: nz };
}
