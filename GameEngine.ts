import * as THREE from 'three';
import {
  FarmPlotState,
  LandmarkZone,
  NearbyInteraction,
  NPCData,
  PlayerState,
  StallListing,
  WeatherType,
} from '../types/game';
import { ITEMS, LANDMARK_ZONES } from '../data/gameData';
import { createProceduralTextures } from './TextureFactory';
import {
  animateCharacterRig,
  attachPlayerWeaponMesh,
  CharacterRig,
  createCharacterRig,
  updatePlayerRobeColors,
} from './CharacterFactory';
import { buildAncientIslamicWorld, resolveWorldCollision, WorldRefs } from './WorldBuilder';
import { soundEngine } from '../audio/SoundEngine';

export interface EngineCallbacks {
  onInteractNPC: (npcId: string) => void;
  onInteractZone: (zone: LandmarkZone) => void;
  onPetCat: (catNameAr: string) => void;
  onNpcStrikeResult: (result: {
    npcId: string;
    npcNameAr: string;
    npcFled: boolean;
    npcFoughtBack: boolean;
    damageToPlayer: number;
    npcDefeated: boolean;
  }) => void;
  onGuardCatchPlayer: () => void;
  onBanditAttackPlayer: (damage: number, banditNameAr: string) => void;
  onProximityChange: (nearby: NearbyInteraction[], currentZoneNameAr: string) => void;
  onPlayerMoveSync: (x: number, z: number, rotY: number, dt: number, isSprinting: boolean, isMoving: boolean) => void;
  onArcheryResult: (points: number, hitLabelAr: string) => void;
}

interface ActiveArrow {
  mesh: THREE.Group;
  vx: number;
  vy: number;
  vz: number;
  life: number;
}

export class GameEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private world: WorldRefs;
  private callbacks: EngineCallbacks;

  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private fog: THREE.FogExp2;
  private sandParticles: THREE.Points;

  private playerRig: CharacterRig;
  private playerMountMesh: THREE.Group | null = null;
  private mountedType: 'camel' | 'horse' | null = null;
  private lastEquippedWeapon: string | null = null;
  private lastEquippedRobe = '';

  private npcRigs = new Map<string, CharacterRig>();
  private npcRuntime = new Map<
    string,
    {
      data: NPCData;
      attackCooldown: number;
      attackSwing: number;
      wanderAngle: number;
    }
  >();

  // Input & Camera state
  private keys = new Set<string>();
  private touchMove = { x: 0, z: 0 };
  private isPointerDragging = false;
  private lastPointer = { x: 0, y: 0 };
  private camYaw = 0;
  private camPitch = 0.13;
  private camDist = 7.4;
  private targetCamYaw = 0;
  private targetCamPitch = 0.13;
  private targetCamDist = 7.4;
  private smoothLookTarget = new THREE.Vector3(0, 3.2, 16);

  private insideBlend = 0;
  private paused = false;
  private titleOrbit = true;
  private disposed = false;
  private animFrameId = 0;
  private clock = new THREE.Clock();
  private elapsed = 0;
  private proximityTimer = 0;
  private playerAttackSwing = 0;

  private currentHour = 7.5;
  private currentWeather: WeatherType = 'clear';
  private activeArrows: ActiveArrow[] = [];

  constructor(container: HTMLElement, callbacks: EngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;

    // 1. Renderer with capped pixel ratio & soft shadows
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    container.appendChild(this.renderer.domElement);

    // 2. Scene & Fog
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#e8c790');
    this.fog = new THREE.FogExp2('#e2be84', 0.0052);
    this.scene.fog = this.fog;

    // 3. Camera
    const aspect = (container.clientWidth || window.innerWidth) / Math.max(1, container.clientHeight || window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(56, aspect, 0.25, 520);
    this.camera.position.set(0, 14, 34);

    // 4. Lighting (Hemisphere Bounce + Shadow-Casting Sun + Warm Desert Rim Light)
    this.hemiLight = new THREE.HemisphereLight('#fff5db', '#b88248', 0.82);
    this.scene.add(this.hemiLight);

    const rimLight = new THREE.DirectionalLight('#ffb766', 0.55);
    rimLight.position.set(-55, 24, -48);
    this.scene.add(rimLight);

    this.sunLight = new THREE.DirectionalLight('#ffefbf', 2.1);
    this.sunLight.position.set(45, 65, 32);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.width = 2048;
    this.sunLight.shadow.mapSize.height = 2048;
    this.sunLight.shadow.camera.near = 5;
    this.sunLight.shadow.camera.far = 210;
    const d = 76;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0006;
    this.scene.add(this.sunLight);

    // 5. Build Procedural World
    const textures = createProceduralTextures();
    this.world = buildAncientIslamicWorld(this.scene, textures);

    // 6. Desert Sandstorm Particles (hidden when clear, swirling when sandstorm)
    const pCount = 500;
    const pPos = new Float32Array(pCount * 3);
    for (let i = 0; i < pCount; i++) {
      pPos[i * 3] = (Math.random() - 0.5) * 140;
      pPos[i * 3 + 1] = Math.random() * 14;
      pPos[i * 3 + 2] = (Math.random() - 0.5) * 140;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    this.sandParticles = new THREE.Points(
      pGeo,
      new THREE.PointsMaterial({ color: '#e0ba7d', size: 0.34, transparent: true, opacity: 0, depthWrite: false })
    );
    this.scene.add(this.sandParticles);

    // 7. Player Character Rig
    this.playerRig = createCharacterRig(
      {
        heightScale: 1.03,
        buildScale: 1.02,
        skinTone: '#c99369',
        robePrimary: '#d9c5a0',
        robeSecondary: '#1c6373',
        sashColor: '#b57a22',
        turbanColor: '#f5ebd6',
        turbanAccent: '#1c6373',
        beardStyle: 'trimmed',
        beardColor: '#261c16',
        headwear: 'imamah_turban',
        gender: 'male',
      },
      'player'
    );
    this.playerRig.root.position.set(0, 0, 16);
    this.playerRig.root.rotation.y = Math.PI;
    this.scene.add(this.playerRig.root);

    // 8. Listeners
    this.bindEvents();
    this.clock.start();
    this.loop();
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);
    dom.addEventListener('wheel', this.handleWheel, { passive: true });
    dom.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  private handleResize = (): void => {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    const tag = (e.target as HTMLElement)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    soundEngine.unlock();
    this.keys.add(e.code);
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private handlePointerDown = (e: PointerEvent): void => {
    soundEngine.unlock();
    if (this.paused || this.titleOrbit) return;
    this.isPointerDragging = true;
    this.lastPointer.x = e.clientX;
    this.lastPointer.y = e.clientY;
  };

  private handlePointerMove = (e: PointerEvent): void => {
    if (!this.isPointerDragging || this.paused || this.titleOrbit) return;
    const dx = e.clientX - this.lastPointer.x;
    const dy = e.clientY - this.lastPointer.y;
    this.lastPointer.x = e.clientX;
    this.lastPointer.y = e.clientY;
    this.targetCamYaw -= dx * 0.0068;
    this.targetCamPitch = THREE.MathUtils.clamp(this.targetCamPitch + dy * 0.0048, 0.14, 1.08);
  };

  private handlePointerUp = (): void => {
    this.isPointerDragging = false;
  };

  private handleWheel = (e: WheelEvent): void => {
    if (this.paused || this.titleOrbit) return;
    this.targetCamDist = THREE.MathUtils.clamp(this.targetCamDist + e.deltaY * 0.0055, 4.4, 18.5);
  };

  // Public API for React UI & Touch Controls
  public setTitleOrbit(active: boolean): void {
    this.titleOrbit = active;
    this.playerRig.root.visible = !active;
    if (!active) {
      const px = this.playerRig.root.position.x;
      const pz = this.playerRig.root.position.z;
      this.camYaw = 0;
      this.targetCamYaw = 0;
      this.camPitch = 0.13;
      this.targetCamPitch = 0.13;
      this.camDist = 7.4;
      this.targetCamDist = 7.4;
      this.smoothLookTarget.set(px, 3.25, pz);
      this.camera.position.set(px, 4.2, pz + 7.4);
      this.camera.lookAt(this.smoothLookTarget);
    }
  }

  public setPaused(p: boolean): void {
    this.paused = p;
    if (p) this.keys.clear();
  }

  public setTouchMove(x: number, z: number): void {
    this.touchMove.x = x;
    this.touchMove.z = z;
  }

  public addTouchCameraDelta(dx: number, dy: number): void {
    if (this.paused || this.titleOrbit) return;
    this.targetCamYaw -= dx * 0.009;
    this.targetCamPitch = THREE.MathUtils.clamp(this.targetCamPitch + dy * 0.007, 0.14, 1.08);
  }

  public setCameraPreset(preset: 'follow' | 'close' | 'wide' | 'aerial'): void {
    if (preset === 'follow') {
      this.targetCamDist = 7.6;
      this.targetCamPitch = 0.21;
    } else if (preset === 'close') {
      this.targetCamDist = 4.8;
      this.targetCamPitch = 0.16;
    } else if (preset === 'wide') {
      this.targetCamDist = 13.5;
      this.targetCamPitch = 0.36;
    } else if (preset === 'aerial') {
      this.targetCamDist = 18.5;
      this.targetCamPitch = 0.85;
    }
  }

  public teleportPlayer(x: number, z: number): void {
    const safe = resolveWorldCollision(x, z, 0.72, this.world.colliders);
    this.playerRig.root.position.set(safe.x, 0, safe.z);
    this.smoothLookTarget.set(safe.x, 1.8, safe.z);
  }

  public syncPlayerVisuals(player: PlayerState): void {
    this.currentHour = player.hour;
    this.playerRig.root.position.x = player.x;
    this.playerRig.root.position.z = player.z;
    this.playerRig.root.rotation.y = player.rotationY;

    if (player.equippedWeaponId !== this.lastEquippedWeapon) {
      this.lastEquippedWeapon = player.equippedWeaponId;
      attachPlayerWeaponMesh(this.playerRig, player.equippedWeaponId);
    }
    if (player.equippedRobeId !== this.lastEquippedRobe) {
      this.lastEquippedRobe = player.equippedRobeId;
      updatePlayerRobeColors(this.playerRig, player.equippedRobeId);
    }

    // Sync Mount visual
    if (player.mountedAnimal !== this.mountedType) {
      this.mountedType = player.mountedAnimal;
      if (this.playerMountMesh) {
        this.scene.remove(this.playerMountMesh);
        this.playerMountMesh = null;
      }
      if (player.mountedAnimal) {
        // Clone stable mount mesh for smooth riding
        const src = player.mountedAnimal === 'camel' ? this.world.stableCamel : this.world.stableHorse;
        this.playerMountMesh = src.clone();
        this.scene.add(this.playerMountMesh);
      }
    }
  }

  public syncNPCs(npcs: NPCData[]): void {
    const activeIds = new Set<string>();
    for (const npc of npcs) {
      activeIds.add(npc.id);
      let rig = this.npcRigs.get(npc.id);
      if (!rig) {
        rig = createCharacterRig(npc.appearance, npc.role);
        rig.root.position.set(npc.x, 0, npc.z);
        rig.root.rotation.y = npc.rotationY;
        this.scene.add(rig.root);
        this.npcRigs.set(npc.id, rig);
      }
      const rt = this.npcRuntime.get(npc.id);
      this.npcRuntime.set(npc.id, {
        data: npc,
        attackCooldown: rt?.attackCooldown ?? 0,
        attackSwing: rt?.attackSwing ?? 0,
        wanderAngle: rt?.wanderAngle ?? Math.random() * Math.PI * 2,
      });
    }

    // Remove deleted NPCs
    for (const [id, rig] of this.npcRigs.entries()) {
      if (!activeIds.has(id)) {
        this.scene.remove(rig.root);
        this.npcRigs.delete(id);
        this.npcRuntime.delete(id);
      }
    }
  }

  public syncFarmVisuals(farm: FarmPlotState): void {
    const grp = this.world.farmCropGroup;
    while (grp.children.length > 0) grp.remove(grp.children[0]);

    if (!farm.owned || farm.stage === 'empty') return;

    const isGrown = farm.stage === 'grown';
    const isWatered = farm.stage === 'watered';
    const stalkHeight = isGrown ? 1.35 : isWatered ? 0.68 : 0.35;
    const stalkColor = isGrown ? '#e6b43c' : isWatered ? '#2f9e4c' : '#5e8c42';
    const mat = new THREE.MeshStandardMaterial({ color: stalkColor, roughness: 0.85 });

    [-6, -3, 3, 6].forEach((x) => {
      for (let z = -5; z <= 5; z += 1.6) {
        const stalk = new THREE.Mesh(new THREE.ConeGeometry(0.18, stalkHeight, 5), mat);
        stalk.position.set(x + (Math.random() - 0.5) * 0.4, stalkHeight / 2 + 0.15, z);
        stalk.castShadow = true;
        grp.add(stalk);
      }
    });
  }

  public syncPlayerStallVisuals(listings: StallListing[]): void {
    const grp = this.world.playerStallGoodsGroup;
    while (grp.children.length > 0) grp.remove(grp.children[0]);

    listings.slice(0, 6).forEach((slot, i) => {
      const item = ITEMS[slot.itemId];
      const x = -0.9 + (i % 3) * 0.9;
      const z = i < 3 ? -0.42 : 0.42;
      const color =
        item?.category === 'weapon'
          ? '#b8c4cf'
          : item?.category === 'clothing'
          ? '#b8293d'
          : item?.category === 'book'
          ? '#1b5f7a'
          : item?.category === 'food'
          ? '#d99830'
          : '#1f8a7c';
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(0.54, 0.36, 0.54),
        new THREE.MeshStandardMaterial({ color, roughness: 0.65 })
      );
      box.position.set(x, 0.18, z);
      box.castShadow = true;
      grp.add(box);
    });
  }

  public triggerPlayerStrike(targetNpcId: string): void {
    const rt = this.npcRuntime.get(targetNpcId);
    const rig = this.npcRigs.get(targetNpcId);
    if (!rt || !rig) return;

    soundEngine.playStrike();
    this.playerAttackSwing = 1.0;

    // Face target
    const px = this.playerRig.root.position.x;
    const pz = this.playerRig.root.position.z;
    const nx = rig.root.position.x;
    const nz = rig.root.position.z;
    const dist = Math.hypot(nx - px, nz - pz);
    if (dist > 3.6) return;

    this.playerRig.root.rotation.y = Math.atan2(nx - px, nz - pz);

    const playerWeapon = this.lastEquippedWeapon ? ITEMS[this.lastEquippedWeapon] : null;
    const playerDamage = 22 + (playerWeapon?.attackBonus ?? 0);
    rt.data.health = Math.max(0, rt.data.health - playerDamage);
    rt.data.isEnemy = true;
    rt.data.affection = Math.max(0, rt.data.affection - 40);

    const npcDefeated = rt.data.health <= 0;
    const strong = rt.data.attackPower >= 15;

    if (npcDefeated) {
      rt.data.isFighting = false;
      rt.data.isFleeing = false;
      rig.root.rotation.x = -Math.PI / 2;
      rig.root.position.y = 0.25;
    } else if (strong && rt.data.role !== 'guard') {
      rt.data.isFighting = true;
      rt.data.isFleeing = false;
    } else {
      rt.data.isFleeing = true;
      rt.data.isFighting = false;
    }

    const npcFoughtBack = !npcDefeated && rt.data.isFighting;
    const damageToPlayer = npcFoughtBack ? Math.round(rt.data.attackPower * 0.72) : 0;

    this.callbacks.onNpcStrikeResult({
      npcId: targetNpcId,
      npcNameAr: rt.data.nameAr,
      npcFled: rt.data.isFleeing,
      npcFoughtBack,
      damageToPlayer,
      npcDefeated,
    });
  }

  public triggerCatPet(catId: string): void {
    const cat = this.world.cats.find((c) => c.id === catId);
    if (!cat || cat.petCooldown > 0) return;
    cat.petCooldown = 25;
    soundEngine.playPetCat();
    this.callbacks.onPetCat(cat.nameAr);
  }

  public shootArcheryArrow(aimOffsetX: number, aimOffsetY: number): void {
    // Position archer near the range firing line (42, -16)
    const startX = 42;
    const startZ = -16.5;
    this.playerRig.root.position.set(startX, 0, startZ);
    this.playerRig.root.rotation.y = Math.PI;

    const arrowGroup = new THREE.Group();
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.025, 0.95, 6),
      new THREE.MeshStandardMaterial({ color: '#7a4f24' })
    );
    shaft.rotation.x = Math.PI / 2;
    const tip = new THREE.Mesh(
      new THREE.ConeGeometry(0.06, 0.16, 5),
      new THREE.MeshStandardMaterial({ color: '#c4cdd4', metalness: 0.85 })
    );
    tip.rotation.x = -Math.PI / 2;
    tip.position.z = -0.52;
    arrowGroup.add(shaft, tip);
    arrowGroup.position.set(startX, 1.5, startZ - 0.6);
    this.scene.add(arrowGroup);

    // Aim toward target center z = -32.5
    const dist = 15.5;
    const speed = 26;
    const tFlight = dist / speed;
    const vx = aimOffsetX / tFlight;
    const vy = (aimOffsetY + 0.5 * 5.8 * tFlight * tFlight) / tFlight;
    const vz = -speed;

    this.activeArrows.push({
      mesh: arrowGroup,
      vx,
      vy,
      vz,
      life: 1.4,
    });
  }

  public getWorldRefs(): WorldRefs {
    return this.world;
  }

  // =========================================================================
  // MAIN RENDER & SIMULATION LOOP
  // =========================================================================
  private loop = (): void => {
    if (this.disposed) return;
    this.animFrameId = requestAnimationFrame(this.loop);

    const rawDt = this.clock.getDelta();
    const dt = Math.min(rawDt, 0.05);
    this.elapsed += dt;

    // 1. Dynamic Day/Night Lighting, Sky, Shadows, Weather
    this.updateAtmosphere(dt);

    // 2. Environmental Animations (Water, Fountain, Steam, Furnace, Carpets, Birds, Cats, Palms, Arrows)
    this.updateEnvironmentAnimations(dt);

    // 3. Player Movement & Camera
    if (this.titleOrbit) {
      // Cinematic sweeping golden-hour orbit over the Ancient Islamic City!
      const a = this.elapsed * 0.14;
      const r = 46;
      this.camera.position.set(Math.cos(a) * r, 22 + Math.sin(a * 0.7) * 3.5, Math.sin(a) * r - 6);
      this.camera.lookAt(0, 4, -14);
    } else if (!this.paused) {
      this.updatePlayerMovement(dt);
      this.updateCameraFollow(dt);
    }

    // 4. Living NPC Movement, Schedules, Combat, Fleeing & Guard Chase
    if (!this.titleOrbit && !this.paused) {
      this.updateNPCs(dt);
    }

    // 5. Periodic Proximity Detection for HUD Context Actions & Mini-Map
    if (!this.titleOrbit) {
      this.proximityTimer -= dt;
      if (this.proximityTimer <= 0) {
        this.proximityTimer = 0.16;
        this.computeProximity();
      }
    }

    this.renderer.render(this.scene, this.camera);
  };

  private updateAtmosphere(dt: number): void {
    const h = this.currentHour;
    // Sun angle across 24 hours (sunrise at 6, zenith at 12, sunset at 18)
    const sunPhase = ((h - 6) / 12) * Math.PI;
    const daylight = THREE.MathUtils.clamp(Math.sin(sunPhase), -0.35, 1.0);
    const isNight = daylight < 0.05;

    // Position Sun / Moon Directional Light
    const sunX = Math.cos(sunPhase) * 80;
    const sunY = Math.max(12, Math.sin(sunPhase) * 75);
    const sunZ = 26;
    this.sunLight.position.set(
      this.sunLight.target.position.x + (isNight ? -45 : sunX),
      isNight ? 55 : sunY,
      this.sunLight.target.position.z + (isNight ? -35 : sunZ)
    );

    // Smooth Sky & Sun Color Palette (Dawn rose-gold -> Noon desert azure -> Sunset saffron -> Starry indigo)
    const skyColor = new THREE.Color();
    const sunColor = new THREE.Color();
    const fogColor = new THREE.Color();

    if (h >= 5 && h < 8) {
      // Dawn
      const t = (h - 5) / 3;
      skyColor.set('#2c2440').lerp(new THREE.Color('#f0a868'), t).lerp(new THREE.Color('#8ec5d6'), t * 0.45);
      sunColor.set('#ff8f4d').lerp(new THREE.Color('#ffdba8'), t);
      fogColor.copy(skyColor).lerp(new THREE.Color('#e6bd88'), 0.4);
    } else if (h >= 8 && h < 16.5) {
      // Harsh Desert Noon & Afternoon
      skyColor.set('#6db3cc').lerp(new THREE.Color('#e3c898'), 0.32);
      sunColor.set('#fff4d6');
      fogColor.set('#dfbe8a');
    } else if (h >= 16.5 && h < 19.5) {
      // Golden Sunset & Maghrib
      const t = (h - 16.5) / 3;
      skyColor.set('#e6a555').lerp(new THREE.Color('#b5453a'), t * 0.65).lerp(new THREE.Color('#191a36'), t * 0.72);
      sunColor.set('#ffb152').lerp(new THREE.Color('#e05b2e'), t);
      fogColor.copy(skyColor);
    } else {
      // Starry Islamic Night
      skyColor.set('#0d1229');
      sunColor.set('#8ba8d9');
      fogColor.set('#141830');
    }

    // Weather influence (Sandstorm haze)
    const targetFogDensity = this.currentWeather === 'sandstorm' ? 0.017 : isNight ? 0.0072 : 0.0046;
    this.fog.density = THREE.MathUtils.lerp(this.fog.density, targetFogDensity, dt * 1.5);
    if (this.currentWeather === 'sandstorm') {
      skyColor.lerp(new THREE.Color('#c79858'), 0.6);
      fogColor.lerp(new THREE.Color('#c79858'), 0.72);
    }

    this.scene.background = skyColor;
    this.fog.color.copy(fogColor);
    this.sunLight.color.copy(sunColor);
    this.sunLight.intensity = isNight ? 0.38 : THREE.MathUtils.clamp(daylight * 2.15 + 0.3, 0.4, 2.35);
    this.hemiLight.intensity = isNight ? 0.25 : THREE.MathUtils.clamp(daylight * 0.75 + 0.3, 0.28, 0.92);
    this.hemiLight.color.set(isNight ? '#3d5180' : '#fff3d6');

    // Nighttime warm windows, street lanterns, stars & crescent moon
    const nightGlow = isNight ? 1.0 : h >= 17.5 || h < 6.2 ? 0.55 : 0.0;
    for (const mat of this.world.nightWindowMaterials) {
      mat.emissiveIntensity = THREE.MathUtils.lerp(mat.emissiveIntensity, nightGlow * 1.65 + 0.05, dt * 3);
    }
    for (const mat of this.world.streetLanternBulbs) {
      mat.emissiveIntensity = THREE.MathUtils.lerp(mat.emissiveIntensity, nightGlow * 2.1 + 0.15, dt * 3);
    }
    const flicker = 0.92 + Math.sin(this.elapsed * 9.5) * 0.08;
    for (const pl of this.world.streetLanternLights) {
      pl.intensity = THREE.MathUtils.lerp(pl.intensity, (nightGlow * 2.4 + 0.15) * flicker, dt * 4);
    }

    const starMat = this.world.starsPoints.material as THREE.PointsMaterial;
    starMat.opacity = THREE.MathUtils.lerp(starMat.opacity, isNight ? 0.92 : 0, dt * 2.5);
    const moonMat = (this.world.crescentMoon.children[0] as THREE.Mesh).material as THREE.MeshBasicMaterial;
    moonMat.opacity = starMat.opacity;

    // Souk volumetric sun shafts visible in daylight
    for (const sm of this.world.sunShaftMaterials) {
      sm.opacity = isNight ? 0 : this.currentWeather === 'sandstorm' ? 0.03 : 0.095;
    }

    // Sandstorm drifting particles
    const sandMat = this.sandParticles.material as THREE.PointsMaterial;
    sandMat.opacity = THREE.MathUtils.lerp(sandMat.opacity, this.currentWeather === 'sandstorm' ? 0.55 : 0, dt * 2);
    if (sandMat.opacity > 0.02) {
      const pos = this.sandParticles.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < pos.count; i++) {
        let px = pos.getX(i) + dt * 16;
        let py = pos.getY(i) - dt * 1.4;
        if (px > 70) px = -70;
        if (py < 0.2) py = 13;
        pos.setXYZ(i, px, py, pos.getZ(i));
      }
      pos.needsUpdate = true;
    }
  }

  private updateEnvironmentAnimations(dt: number): void {
    // Water shimmer scroll
    for (const w of this.world.animatedWaterMeshes) {
      const mat = w.material as THREE.MeshStandardMaterial;
      if (mat.map) {
        mat.map.offset.x = (this.elapsed * 0.045) % 1;
        mat.map.offset.y = (this.elapsed * 0.03) % 1;
      }
    }

    // Mosque Fountain animated jets
    const dropAttr = this.world.fountainDrops.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < dropAttr.count; i++) {
      let y = dropAttr.getY(i) + dt * (1.8 - ((i % 5) * 0.2));
      if (y > 3.1 || y < 0.95) y = 1.95;
      dropAttr.setY(i, y);
    }
    dropAttr.needsUpdate = true;

    // Hammam rising steam
    const steamAttr = this.world.hammamSteam.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < steamAttr.count; i++) {
      let y = steamAttr.getY(i) + dt * 1.1;
      if (y > 11.8) y = 6.4;
      steamAttr.setY(i, y);
    }
    steamAttr.needsUpdate = true;

    // Blacksmith glowing furnace pulse
    const fPulse = 0.85 + Math.sin(this.elapsed * 7.2) * 0.15 + Math.cos(this.elapsed * 13) * 0.08;
    this.world.furnaceLight.intensity = 3.2 * fPulse;
    (this.world.furnaceEmbers.material as THREE.MeshStandardMaterial).emissiveIntensity = 2.2 * fPulse;

    // Hanging carpets gently swaying in desert breeze
    this.world.hangingCarpets.forEach((c, idx) => {
      c.rotation.x = Math.sin(this.elapsed * 1.7 + idx) * 0.045;
    });

    // Swaying date palms
    this.world.palmTrees.forEach((p, idx) => {
      p.rotation.z = Math.sin(this.elapsed * 1.15 + idx * 0.7) * 0.025;
    });

    // Soaring Birds in the sky
    this.world.birds.forEach((b, idx) => {
      b.angle += dt * b.speed;
      const bx = Math.cos(b.angle) * b.radius;
      const bz = Math.sin(b.angle) * b.radius - 10;
      b.group.position.set(bx, b.height + Math.sin(this.elapsed * 1.5 + idx) * 0.8, bz);
      b.group.rotation.y = -b.angle;
      const flap = Math.sin(this.elapsed * 8.5 + idx * 1.4) * 0.55;
      b.wingL.rotation.z = flap;
      b.wingR.rotation.z = -flap;
    });

    // Stray Alley Cats wandering & purring
    this.world.cats.forEach((cat) => {
      if (cat.petCooldown > 0) cat.petCooldown -= dt;
      cat.angle += (Math.random() - 0.5) * dt * 0.8;
      const distFromHome = Math.hypot(cat.mesh.position.x - cat.homeX, cat.mesh.position.z - cat.homeZ);
      if (distFromHome > 4.2) {
        cat.angle = Math.atan2(cat.homeX - cat.mesh.position.x, cat.homeZ - cat.mesh.position.z);
      }
      const speed = cat.petCooldown > 20 ? 0 : 0.65;
      if (speed > 0) {
        const nx = cat.mesh.position.x + Math.sin(cat.angle) * speed * dt;
        const nz = cat.mesh.position.z + Math.cos(cat.angle) * speed * dt;
        const safe = resolveWorldCollision(nx, nz, 0.35, this.world.colliders);
        cat.mesh.position.set(safe.x, Math.abs(Math.sin(this.elapsed * 7)) * 0.04, safe.z);
        cat.mesh.rotation.y = cat.angle;
      }
    });

    // Active Archery Arrows Physics
    for (let i = this.activeArrows.length - 1; i >= 0; i--) {
      const a = this.activeArrows[i];
      a.life -= dt;
      a.vy -= 5.8 * dt;
      a.mesh.position.x += a.vx * dt;
      a.mesh.position.y += a.vy * dt;
      a.mesh.position.z += a.vz * dt;
      a.mesh.lookAt(a.mesh.position.x + a.vx, a.mesh.position.y + a.vy, a.mesh.position.z + a.vz);

      if (a.mesh.position.z <= -32.0 || a.mesh.position.y <= 0.2 || a.life <= 0) {
        // Score hit against nearest target at z = -32.5
        const targetsX = [38.6, 42.0, 45.4];
        let bestPts = 0;
        for (const tx of targetsX) {
          const d = Math.hypot(a.mesh.position.x - tx, a.mesh.position.y - 1.45);
          if (d < 0.28) bestPts = Math.max(bestPts, 50);
          else if (d < 0.6) bestPts = Math.max(bestPts, 30);
          else if (d < 0.98) bestPts = Math.max(bestPts, 15);
        }
        soundEngine.playBowAndHit(bestPts > 0);
        this.callbacks.onArcheryResult(
          bestPts,
          bestPts === 50
            ? 'إصابة في عين الهدف! (50 نقطة)'
            : bestPts === 30
            ? 'إصابة ممتازة! (30 نقطة)'
            : bestPts === 15
            ? 'إصابة خارجية (15 نقطة)'
            : 'أخطأت الهدف، حاول ضبط التصويب!'
        );
        this.scene.remove(a.mesh);
        this.activeArrows.splice(i, 1);
      }
    }
  }

  private updatePlayerMovement(dt: number): void {
    let inputForward = 0;
    let inputRight = 0;

    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) inputForward += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) inputForward -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) inputRight += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) inputRight -= 1;

    // Merge touch joystick
    inputForward += this.touchMove.z;
    inputRight += this.touchMove.x;

    const mag = Math.hypot(inputForward, inputRight);
    const isMoving = mag > 0.08;
    const isSprinting = (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight')) && isMoving;

    let finalSpeed = 0;
    if (isMoving) {
      const normF = inputForward / Math.max(1, mag);
      const normR = inputRight / Math.max(1, mag);

      // Camera-relative movement direction
      const camForwardX = -Math.sin(this.camYaw);
      const camForwardZ = -Math.cos(this.camYaw);
      const camRightX = Math.cos(this.camYaw);
      const camRightZ = -Math.sin(this.camYaw);

      const moveX = camForwardX * normF + camRightX * normR;
      const moveZ = camForwardZ * normF + camRightZ * normR;

      const baseSpeed = this.mountedType === 'horse' ? 11.2 : this.mountedType === 'camel' ? 8.6 : 5.8;
      finalSpeed = isSprinting ? baseSpeed * 1.55 : baseSpeed;

      const curX = this.playerRig.root.position.x;
      const curZ = this.playerRig.root.position.z;
      const nextPos = resolveWorldCollision(
        curX + moveX * finalSpeed * dt,
        curZ + moveZ * finalSpeed * dt,
        this.mountedType ? 1.15 : 0.72,
        this.world.colliders
      );

      this.playerRig.root.position.x = nextPos.x;
      this.playerRig.root.position.z = nextPos.z;

      const desiredYaw = Math.atan2(moveX, moveZ);
      let diff = desiredYaw - this.playerRig.root.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.playerRig.root.rotation.y += diff * Math.min(1, dt * 11);

      const onStone = Math.abs(nextPos.x) < 112 && Math.abs(nextPos.z) < 112;
      soundEngine.playFootstep(dt, isSprinting || Boolean(this.mountedType), onStone);
    }

    // Position mounted camel/horse beneath player if riding
    if (this.playerMountMesh) {
      this.playerMountMesh.position.set(
        this.playerRig.root.position.x,
        0,
        this.playerRig.root.position.z
      );
      this.playerMountMesh.rotation.y = this.playerRig.root.rotation.y;
      this.playerRig.root.position.y = this.mountedType === 'camel' ? 1.55 : 1.25;
    } else {
      this.playerRig.root.position.y = 0;
    }

    if (this.playerAttackSwing > 0) {
      this.playerAttackSwing = Math.max(0, this.playerAttackSwing - dt * 3.8);
    }

    animateCharacterRig(
      this.playerRig,
      dt,
      isMoving,
      isSprinting ? 1.45 : 1.0,
      undefined,
      this.playerAttackSwing
    );

    this.callbacks.onPlayerMoveSync(
      this.playerRig.root.position.x,
      this.playerRig.root.position.z,
      this.playerRig.root.rotation.y,
      dt,
      isSprinting,
      isMoving
    );
  }

  private updateCameraFollow(dt: number): void {
    // Smooth damped orbit parameters
    this.camYaw = THREE.MathUtils.lerp(this.camYaw, this.targetCamYaw, Math.min(1, dt * 10));
    this.camPitch = THREE.MathUtils.lerp(this.camPitch, this.targetCamPitch, Math.min(1, dt * 10));
    this.camDist = THREE.MathUtils.lerp(this.camDist, this.targetCamDist, Math.min(1, dt * 10));

    const px = this.playerRig.root.position.x;
    const py = this.playerRig.root.position.y + 3.25;
    const pz = this.playerRig.root.position.z;

    this.smoothLookTarget.lerp(new THREE.Vector3(px, py, pz), Math.min(1, dt * 12));

    // Inside a building: lift the roof and look down into the room
    let inside = false;
    for (const it of this.world.interiors) {
      const here = px > it.box.minX && px < it.box.maxX && pz > it.box.minZ && pz < it.box.maxZ;
      it.roof.visible = !here;
      inside = inside || here;
    }
    for (const sign of this.world.signs) sign.visible = !inside;
    this.insideBlend = THREE.MathUtils.lerp(this.insideBlend, inside ? 1 : 0, Math.min(1, dt * 5));
    const pitch = THREE.MathUtils.lerp(this.camPitch, Math.max(this.camPitch, 1.0), this.insideBlend);
    const dist = THREE.MathUtils.lerp(this.camDist, 10, this.insideBlend);
    const horiz = Math.cos(pitch) * dist;
    const vert = Math.sin(pitch) * dist;

    // Keep shadows centred on the player across the big city
    this.sunLight.target.position.set(px, 0, pz);
    this.sunLight.target.updateMatrixWorld();

    const camX = this.smoothLookTarget.x + Math.sin(this.camYaw) * horiz;
    const camY = Math.max(1.2, this.smoothLookTarget.y + vert);
    const camZ = this.smoothLookTarget.z + Math.cos(this.camYaw) * horiz;

    this.camera.position.lerp(new THREE.Vector3(camX, camY, camZ), Math.min(1, dt * 12));
    this.camera.lookAt(this.smoothLookTarget);
  }

  private getZoneCenter(zoneId: string): { x: number; z: number } {
    const found = LANDMARK_ZONES.find((z) => z.id === zoneId);
    if (found) return { x: found.x, z: found.z };
    return { x: 0, z: 2 };
  }

  private updateNPCs(dt: number): void {
    const px = this.playerRig.root.position.x;
    const pz = this.playerRig.root.position.z;
    const isNight = this.currentHour >= 20 || this.currentHour < 5.5;

    for (const [id, rt] of this.npcRuntime.entries()) {
      const rig = this.npcRigs.get(id);
      if (!rig) continue;
      const npc = rt.data;
      if (npc.health <= 0) continue;

      if (rt.attackCooldown > 0) rt.attackCooldown -= dt;
      if (rt.attackSwing > 0) rt.attackSwing = Math.max(0, rt.attackSwing - dt * 3.5);

      const nx = rig.root.position.x;
      const nz = rig.root.position.z;
      const distToPlayer = Math.hypot(px - nx, pz - nz);

      // 1. City Guard Chase when Player is Wanted!
      if (npc.role === 'guard' && this.lastWantedLevel > 0 && Math.abs(px) < 113 && Math.abs(pz) < 113) {
        if (distToPlayer < 2.25) {
          this.callbacks.onGuardCatchPlayer();
          continue;
        }
        if (distToPlayer < 38) {
          const ang = Math.atan2(px - nx, pz - nz);
          const chaseSpeed = 4.9;
          const safe = resolveWorldCollision(
            nx + Math.sin(ang) * chaseSpeed * dt,
            nz + Math.cos(ang) * chaseSpeed * dt,
            0.65,
            this.world.colliders
          );
          rig.root.position.set(safe.x, 0, safe.z);
          rig.root.rotation.y = ang;
          animateCharacterRig(rig, dt, true, 1.35, ang);
          continue;
        }
      }

      // 2. Desert Bandit Ambush outside City Walls (especially fierce at night!)
      if (npc.role === 'bandit') {
        const outsideWalls = Math.abs(px) > 113 || Math.abs(pz) > 113;
        if (outsideWalls && distToPlayer < (isNight ? 24 : 14)) {
          if (distToPlayer < 2.2 && rt.attackCooldown <= 0) {
            rt.attackCooldown = 1.9;
            rt.attackSwing = 1.0;
            const playerWeapon = this.lastEquippedWeapon ? ITEMS[this.lastEquippedWeapon] : null;
            const def = playerWeapon?.defenseBonus ?? 0;
            const dmg = Math.max(6, Math.round((npc.attackPower + (isNight ? 8 : 0)) * (1 - def / 100)));
            soundEngine.playStrike();
            this.callbacks.onBanditAttackPlayer(dmg, npc.nameAr);
          } else if (distToPlayer >= 2.0) {
            const ang = Math.atan2(px - nx, pz - nz);
            const safe = resolveWorldCollision(
              nx + Math.sin(ang) * 4.4 * dt,
              nz + Math.cos(ang) * 4.4 * dt,
              0.65,
              this.world.colliders
            );
            rig.root.position.set(safe.x, 0, safe.z);
            rig.root.rotation.y = ang;
            animateCharacterRig(rig, dt, true, 1.25, ang);
            continue;
          }
        }
      }

      // 3. NPC Fighting back when provoked
      if (npc.isFighting) {
        if (distToPlayer > 14) {
          npc.isFighting = false;
        } else if (distToPlayer < 2.2 && rt.attackCooldown <= 0) {
          rt.attackCooldown = 1.8;
          rt.attackSwing = 1.0;
          soundEngine.playStrike();
          this.callbacks.onBanditAttackPlayer(Math.round(npc.attackPower * 0.55), npc.nameAr);
        } else {
          const ang = Math.atan2(px - nx, pz - nz);
          const safe = resolveWorldCollision(
            nx + Math.sin(ang) * 3.9 * dt,
            nz + Math.cos(ang) * 3.9 * dt,
            0.65,
            this.world.colliders
          );
          rig.root.position.set(safe.x, 0, safe.z);
          rig.root.rotation.y = ang;
          animateCharacterRig(rig, dt, true, 1.2, ang, rt.attackSwing);
          continue;
        }
      }

      // 4. NPC Fleeing when weak & attacked
      if (npc.isFleeing) {
        const awayAng = Math.atan2(nx - px, nz - pz);
        const safe = resolveWorldCollision(
          nx + Math.sin(awayAng) * 5.6 * dt,
          nz + Math.cos(awayAng) * 5.6 * dt,
          0.62,
          this.world.colliders
        );
        rig.root.position.set(safe.x, 0, safe.z);
        rig.root.rotation.y = awayAng;
        if (distToPlayer > 22) npc.isFleeing = false;
        animateCharacterRig(rig, dt, true, 1.5, awayAng);
        continue;
      }

      // 5. Free will: each person chooses what to do next
      let plan = this.plans.get(id);
      if (!plan || this.elapsed > plan.until) {
        plan = this.choosePlan(npc);
        this.plans.set(id, plan);
        npc.activityAr = plan.label;
      }
      let destX = plan.x;
      let destZ = plan.z;
      if (plan.friendId) {
        const other = this.npcRigs.get(plan.friendId);
        if (other) {
          destX = other.root.position.x + 1.4;
          destZ = other.root.position.z;
        }
      }
      // Use the doorway when entering or leaving a building
      for (const it of this.world.interiors) {
        const has = (x: number, z: number) => x > it.box.minX && x < it.box.maxX && z > it.box.minZ && z < it.box.maxZ;
        if (has(destX, destZ) !== has(nx, nz) && Math.hypot(it.door.x - nx, it.door.z - nz) > 1.2) {
          destX = it.door.x;
          destZ = it.door.z;
          break;
        }
      }

      const talking = distToPlayer < 4;
      if (!talking && Math.hypot(destX - nx, destZ - nz) > 1.8) {
        const stuck = this.stuck.get(id) ?? { time: 0, side: 1, detour: 0 };
        let ang = Math.atan2(destX - nx, destZ - nz);
        if (stuck.detour > 0) {
          stuck.detour -= dt;
          ang += stuck.side * 1.7;
        }
        const speed = npc.role === 'guard' ? 2.1 : npc.age > 50 ? 1.3 : 1.9;
        const safe = resolveWorldCollision(nx + Math.sin(ang) * speed * dt, nz + Math.cos(ang) * speed * dt, 0.5, this.world.colliders);
        stuck.time = Math.hypot(safe.x - nx, safe.z - nz) < speed * dt * 0.5 ? stuck.time + dt : 0;
        if (stuck.time > 0.4) {
          stuck.time = 0;
          stuck.detour = 1.1;
          stuck.side = Math.random() > 0.5 ? 1 : -1;
        }
        this.stuck.set(id, stuck);
        rig.root.position.set(safe.x, 0, safe.z);
        rig.root.rotation.y = ang;
        npc.isWalking = true;
      } else {
        npc.isWalking = false;
      }
      npc.x = rig.root.position.x;
      npc.z = rig.root.position.z;

      const lookYaw = distToPlayer < 4.8 ? Math.atan2(px - nx, pz - nz) : undefined;
      if (lookYaw !== undefined && !npc.isWalking) rig.root.rotation.y = lookYaw;
      rig.root.visible = distToPlayer < 85;
      if (rig.root.visible) animateCharacterRig(rig, dt, npc.isWalking, 0.9, lookYaw, rt.attackSwing);
      this.updateBubble(id, npc, rig);
    }
  }

  private plans = new Map<string, { x: number; z: number; until: number; label: string; friendId?: string }>();
  private stuck = new Map<string, { time: number; side: number; detour: number }>();
  private bubbles = new Map<string, { sprite: THREE.Sprite; until: number }>();

  private choosePlan(npc: NPCData) {
    const until = this.elapsed + 25 + Math.random() * 60;
    const at = (zoneId: string, label: string) => {
      const c = this.getZoneCenter(zoneId);
      return { x: c.x + Math.random() * 6 - 3, z: c.z + Math.random() * 6 - 3, until, label };
    };
    const name = (zoneId: string) => LANDMARK_ZONES.find((z) => z.id === zoneId)?.nameAr ?? 'المدينة';
    const h = this.currentHour;
    if (npc.role === 'bandit') return { x: npc.x, z: npc.z, until, label: 'يترصد' };
    if (npc.role !== 'citizen') {
      // People with duties keep their posts during working hours
      const zone = h >= 7 && h < 18 ? npc.schedule.workZone : npc.schedule.nightZone;
      return at(zone, `في ${name(zone)}`);
    }
    if (h >= 22 || h < 5) return at(npc.schedule.nightZone, 'يستريح');
    const roll = Math.random();
    const friends = npc.relations?.filter((r) => r.kind !== 'خصم') ?? [];
    if (roll < 0.22 && friends.length) {
      const f = friends[Math.floor(Math.random() * friends.length)];
      return { x: npc.x, z: npc.z, until, label: 'يزور أحبابه', friendId: f.id };
    }
    if (roll < 0.55) return at(npc.schedule.workZone, `يعمل في ${name(npc.schedule.workZone)}`);
    const options = LANDMARK_ZONES.filter((z) => !['prison', 'player_stall'].includes(z.id));
    const likes = npc.personality === 'pious' ? 'mosque' : npc.personality === 'greedy' ? 'souk' : npc.personality === 'wise' ? 'library' : null;
    const zone = likes && roll < 0.75 ? likes : options[Math.floor(Math.random() * options.length)].id;
    return at(zone, `ذاهب إلى ${name(zone)}`);
  }

  // Speech bubbles when related people meet each other
  private updateBubble(id: string, npc: NPCData, rig: CharacterRig): void {
    const current = this.bubbles.get(id);
    if (current) {
      current.sprite.position.set(rig.root.position.x, 3, rig.root.position.z);
      if (this.elapsed > current.until + 14) this.bubbles.delete(id);
      if (this.elapsed > current.until) {
        this.scene.remove(current.sprite);
        current.sprite.material.map?.dispose();
        current.sprite.material.dispose();
      }
      return;
    }
    if (!rig.root.visible || !npc.relations?.length) return;
    for (const rel of npc.relations) {
      const other = this.npcRigs.get(rel.id);
      if (!other || other.root.position.distanceTo(rig.root.position) > 4) continue;
      const lines =
        rel.kind === 'خصم'
          ? ['أعطني حقي!', 'لن أسامحك', 'ابتعد عني']
          : rel.kind === 'صديق'
          ? ['السلام عليكم!', 'أين كنت؟', 'هيا إلى السوق']
          : ['كيف حال الدار؟', 'لا تتأخر الليلة', 'بارك الله فيك'];
      const canvas = document.createElement('canvas');
      canvas.width = 256;
      canvas.height = 64;
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = 'rgba(255,245,220,0.95)';
      ctx.fillRect(0, 0, 256, 64);
      ctx.fillStyle = '#2a1608';
      ctx.font = 'bold 30px Cairo';
      ctx.textAlign = 'center';
      ctx.direction = 'rtl';
      ctx.fillText(lines[Math.floor(Math.random() * lines.length)], 128, 43);
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(canvas) }));
      sprite.scale.set(2.4, 0.6, 1);
      this.scene.add(sprite);
      this.bubbles.set(id, { sprite, until: this.elapsed + 4 });
      break;
    }
  }

  private lastWantedLevel = 0;
  public setWantedLevel(level: number): void {
    if (level > this.lastWantedLevel) {
      soundEngine.playGuardWhistle();
    }
    this.lastWantedLevel = level;
  }

  public setWeather(weather: WeatherType): void {
    this.currentWeather = weather;
  }

  private computeProximity(): void {
    const px = this.playerRig.root.position.x;
    const pz = this.playerRig.root.position.z;
    const nearby: NearbyInteraction[] = [];

    // 1. Nearby Living NPCs
    for (const [id, rt] of this.npcRuntime.entries()) {
      const rig = this.npcRigs.get(id);
      if (!rig || rt.data.health <= 0) continue;
      const d = Math.hypot(rig.root.position.x - px, rig.root.position.z - pz);
      if (d <= 4.2) {
        nearby.push({
          type: 'npc',
          id,
          labelAr: rt.data.nameAr,
          sublabelAr: rt.data.titleAr,
          distance: d,
          npcData: rt.data,
        });
      }
    }

    // 2. Nearby Alley Cats
    for (const cat of this.world.cats) {
      const d = Math.hypot(cat.mesh.position.x - px, cat.mesh.position.z - pz);
      if (d <= 3.0 && cat.petCooldown <= 0) {
        nearby.push({
          type: 'cat',
          id: cat.id,
          labelAr: cat.nameAr,
          sublabelAr: 'داعب القط بلطف',
          distance: d,
        });
      }
    }

    // 3. Nearby Landmark Zones
    let currentZoneNameAr =
      Math.abs(px) > 112 || Math.abs(pz) > 112 ? 'الصحراء ودرب القوافل' : 'أزقة حاضرة القوافل';

    for (const zone of LANDMARK_ZONES) {
      const d = Math.hypot(zone.x - px, zone.z - pz);
      if (d <= zone.radius) {
        currentZoneNameAr = zone.nameAr;
        nearby.push({
          type: 'zone',
          id: zone.id,
          labelAr: zone.nameAr,
          sublabelAr: zone.subtitleAr,
          distance: Math.max(0, d - zone.radius * 0.5),
          zoneData: zone,
        });
      }
    }

    nearby.sort((a, b) => a.distance - b.distance);
    this.callbacks.onProximityChange(nearby.slice(0, 4), currentZoneNameAr);
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.animFrameId);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.handlePointerDown);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);
    dom.removeEventListener('wheel', this.handleWheel);
    this.renderer.dispose();
    if (dom.parentElement === this.container) {
      this.container.removeChild(dom);
    }
  }
}
