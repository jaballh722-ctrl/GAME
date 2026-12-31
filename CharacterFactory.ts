import * as THREE from 'three';
import { CharacterAppearance, NPCRole } from '../types/game';

export interface CharacterRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  weaponMesh?: THREE.Object3D;
  walkPhase: number;
}

// Shared unit geometries for crisp performance across 25+ characters
const sharedGeo = {
  head: new THREE.SphereGeometry(0.22, 14, 12),
  eye: new THREE.SphereGeometry(0.028, 8, 8),
  torso: new THREE.CylinderGeometry(0.24, 0.29, 0.72, 12),
  robeSkirt: new THREE.CylinderGeometry(0.28, 0.38, 0.68, 12),
  sash: new THREE.CylinderGeometry(0.295, 0.305, 0.14, 12),
  sleeve: new THREE.CylinderGeometry(0.085, 0.07, 0.56, 8),
  hand: new THREE.SphereGeometry(0.068, 8, 8),
  shoe: new THREE.BoxGeometry(0.13, 0.09, 0.22),
  beardTrimmed: new THREE.BoxGeometry(0.18, 0.11, 0.11),
  beardFull: new THREE.SphereGeometry(0.145, 10, 8),
  beardLong: new THREE.ConeGeometry(0.13, 0.28, 8),
};

export function createCharacterRig(
  appearance: CharacterAppearance,
  role: NPCRole | 'player' = 'citizen'
): CharacterRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const skinMat = new THREE.MeshStandardMaterial({ color: appearance.skinTone, roughness: 0.78 });
  const robePrimaryMat = new THREE.MeshStandardMaterial({ color: appearance.robePrimary, roughness: 0.82 });
  const robeSecondaryMat = new THREE.MeshStandardMaterial({ color: appearance.robeSecondary, roughness: 0.75 });
  const sashMat = new THREE.MeshStandardMaterial({ color: appearance.sashColor, roughness: 0.65, metalness: 0.1 });
  const turbanMat = new THREE.MeshStandardMaterial({ color: appearance.turbanColor, roughness: 0.8 });
  const turbanAccentMat = new THREE.MeshStandardMaterial({ color: appearance.turbanAccent, roughness: 0.65 });
  const beardMat = new THREE.MeshStandardMaterial({ color: appearance.beardColor, roughness: 0.9 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: '#3b2414', roughness: 0.85 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: '#1a120d', roughness: 0.3 });

  // Lower robe skirt
  const skirt = new THREE.Mesh(sharedGeo.robeSkirt, robePrimaryMat);
  skirt.position.y = 0.48;
  skirt.castShadow = true;
  skirt.receiveShadow = true;
  bodyGroup.add(skirt);

  // Upper torso tunic
  const torso = new THREE.Mesh(sharedGeo.torso, robePrimaryMat);
  torso.position.y = 1.12;
  torso.castShadow = true;
  bodyGroup.add(torso);

  // Over-mantle / cloak lapel accent
  const cloak = new THREE.Mesh(
    new THREE.CylinderGeometry(0.26, 0.32, 0.42, 12),
    robeSecondaryMat
  );
  cloak.position.y = 1.24;
  cloak.castShadow = true;
  bodyGroup.add(cloak);

  // Waist sash (Hizam)
  const sash = new THREE.Mesh(sharedGeo.sash, sashMat);
  sash.position.y = 0.84;
  sash.castShadow = true;
  bodyGroup.add(sash);

  // Legs (peeking beneath robe)
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.12, 0.35, 0);
  const leftShoe = new THREE.Mesh(sharedGeo.shoe, shoeMat);
  leftShoe.position.set(0, -0.29, 0.04);
  leftLeg.add(leftShoe);
  bodyGroup.add(leftLeg);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.12, 0.35, 0);
  const rightShoe = new THREE.Mesh(sharedGeo.shoe, shoeMat);
  rightShoe.position.set(0, -0.29, 0.04);
  rightLeg.add(rightShoe);
  bodyGroup.add(rightLeg);

  // Arms
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.33, 1.38, 0);
  const leftSleeve = new THREE.Mesh(sharedGeo.sleeve, robePrimaryMat);
  leftSleeve.position.y = -0.25;
  leftSleeve.castShadow = true;
  const leftHand = new THREE.Mesh(sharedGeo.hand, skinMat);
  leftHand.position.y = -0.54;
  leftArm.add(leftSleeve, leftHand);
  bodyGroup.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.33, 1.38, 0);
  const rightSleeve = new THREE.Mesh(sharedGeo.sleeve, robePrimaryMat);
  rightSleeve.position.y = -0.25;
  rightSleeve.castShadow = true;
  const rightHand = new THREE.Mesh(sharedGeo.hand, skinMat);
  rightHand.position.y = -0.54;
  rightArm.add(rightSleeve, rightHand);
  bodyGroup.add(rightArm);

  // Head group
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.66, 0);
  bodyGroup.add(headGroup);

  const head = new THREE.Mesh(sharedGeo.head, skinMat);
  head.castShadow = true;
  headGroup.add(head);

  // Eyes & eyebrows
  const leftEye = new THREE.Mesh(sharedGeo.eye, eyeMat);
  leftEye.position.set(-0.075, 0.03, 0.195);
  const rightEye = new THREE.Mesh(sharedGeo.eye, eyeMat);
  rightEye.position.set(0.075, 0.03, 0.195);
  headGroup.add(leftEye, rightEye);

  // Beard styling
  if (appearance.gender === 'male' && appearance.beardStyle !== 'none') {
    if (appearance.beardStyle === 'trimmed') {
      const b = new THREE.Mesh(sharedGeo.beardTrimmed, beardMat);
      b.position.set(0, -0.1, 0.14);
      headGroup.add(b);
    } else if (appearance.beardStyle === 'full') {
      const b = new THREE.Mesh(sharedGeo.beardFull, beardMat);
      b.position.set(0, -0.11, 0.11);
      b.scale.set(1.05, 0.95, 0.85);
      headGroup.add(b);
    } else if (appearance.beardStyle === 'scholar_long') {
      const b = new THREE.Mesh(sharedGeo.beardLong, beardMat);
      b.position.set(0, -0.19, 0.12);
      b.rotation.x = Math.PI;
      headGroup.add(b);
    }
  }

  // Unique Headwear
  if (appearance.headwear === 'imamah_turban' || appearance.headwear === 'scholar_turban') {
    const isScholar = appearance.headwear === 'scholar_turban';
    const baseWrap = new THREE.Mesh(
      new THREE.TorusGeometry(isScholar ? 0.2 : 0.18, isScholar ? 0.095 : 0.08, 8, 16),
      turbanMat
    );
    baseWrap.rotation.x = Math.PI / 2;
    baseWrap.position.y = 0.15;
    baseWrap.castShadow = true;
    headGroup.add(baseWrap);

    const accentWrap = new THREE.Mesh(
      new THREE.TorusGeometry(isScholar ? 0.19 : 0.17, 0.048, 8, 16),
      turbanAccentMat
    );
    accentWrap.rotation.x = Math.PI / 2 + 0.14;
    accentWrap.position.y = 0.2;
    headGroup.add(accentWrap);

    const crown = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), turbanMat);
    crown.position.y = 0.18;
    crown.scale.set(1, 0.72, 1);
    headGroup.add(crown);
  } else if (appearance.headwear === 'kufiyah') {
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.245, 12, 10), turbanMat);
    dome.position.y = 0.07;
    dome.scale.set(1.04, 0.96, 1.05);
    headGroup.add(dome);

    // Draped side tails
    const drape = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.3, 0.34, 10, 1, true, Math.PI * 0.35, Math.PI * 1.3),
      turbanMat
    );
    drape.position.y = -0.07;
    headGroup.add(drape);

    // Agal cord
    const agal = new THREE.Mesh(
      new THREE.TorusGeometry(0.215, 0.032, 8, 16),
      new THREE.MeshStandardMaterial({ color: '#1b1614', roughness: 0.7 })
    );
    agal.rotation.x = Math.PI / 2;
    agal.position.y = 0.17;
    headGroup.add(agal);
  } else if (appearance.headwear === 'cap') {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.16, 12), turbanMat);
    cap.position.y = 0.18;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.215, 0.03, 8, 14), turbanAccentMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.12;
    headGroup.add(cap, rim);
  } else if (appearance.headwear === 'guard_helm') {
    const steelMat = new THREE.MeshStandardMaterial({ color: '#9ba6b0', metalness: 0.78, roughness: 0.32 });
    const helm = new THREE.Mesh(new THREE.SphereGeometry(0.245, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.58), steelMat);
    helm.position.y = 0.08;
    helm.castShadow = true;
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.14, 6), steelMat);
    spike.position.y = 0.36;
    const cloth = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.055, 8, 14), turbanAccentMat);
    cloth.rotation.x = Math.PI / 2;
    cloth.position.y = 0.12;
    headGroup.add(helm, spike, cloth);
  } else if (appearance.headwear === 'hijab_modest') {
    const veilMat = new THREE.MeshStandardMaterial({ color: appearance.turbanColor, roughness: 0.78 });
    const outer = new THREE.Mesh(new THREE.SphereGeometry(0.255, 14, 12), veilMat);
    outer.position.set(0, 0.02, -0.02);
    outer.scale.set(1.04, 1.06, 1.04);
    headGroup.add(outer);

    const trimBand = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.028, 8, 16), turbanAccentMat);
    trimBand.position.set(0, 0.06, 0.06);
    trimBand.rotation.x = Math.PI / 2 - 0.25;
    headGroup.add(trimBand);

    // Flowing modest shawl over shoulders
    const shawl = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.42, 0.65, 12), veilMat);
    shawl.position.set(0, -0.34, -0.03);
    shawl.castShadow = true;
    headGroup.add(shawl);
  }

  // Role-specific props
  if (role === 'guard') {
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.026, 0.026, 2.25, 6),
      new THREE.MeshStandardMaterial({ color: '#5c3b1e', roughness: 0.8 })
    );
    shaft.position.set(0, -0.25, 0.14);
    const tip = new THREE.Mesh(
      new THREE.ConeGeometry(0.06, 0.34, 6),
      new THREE.MeshStandardMaterial({ color: '#c4cdd4', metalness: 0.85, roughness: 0.25 })
    );
    tip.position.set(0, 0.95, 0.14);
    rightArm.add(shaft, tip);

    const shield = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.32, 0.04, 14),
      new THREE.MeshStandardMaterial({ color: '#8f2534', metalness: 0.3, roughness: 0.5 })
    );
    shield.rotation.z = Math.PI / 2;
    shield.position.set(-0.12, -0.3, 0.12);
    leftArm.add(shield);
  } else if (role === 'crier') {
    const horn = new THREE.Mesh(
      new THREE.ConeGeometry(0.09, 0.42, 10),
      new THREE.MeshStandardMaterial({ color: '#e0aa3e', metalness: 0.8, roughness: 0.28 })
    );
    horn.rotation.x = Math.PI / 2.2;
    horn.position.set(0, -0.52, 0.2);
    rightArm.add(horn);
  } else if (role === 'scholar') {
    const book = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.06, 0.3),
      new THREE.MeshStandardMaterial({ color: '#7d2028', roughness: 0.65 })
    );
    book.position.set(0.06, -0.45, 0.18);
    rightArm.add(book);
  } else if (role === 'bandit') {
    const blade = new THREE.Mesh(
      new THREE.BoxGeometry(0.05, 0.68, 0.08),
      new THREE.MeshStandardMaterial({ color: '#b4bec7', metalness: 0.85, roughness: 0.25 })
    );
    blade.position.set(0, -0.62, 0.26);
    blade.rotation.x = Math.PI / 2.6;
    rightArm.add(blade);
  }

  // Apply distinct height & body build scale
  root.scale.set(appearance.buildScale, appearance.heightScale, appearance.buildScale);

  return {
    root,
    bodyGroup,
    headGroup,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    walkPhase: Math.random() * Math.PI * 2,
  };
}

export function attachPlayerWeaponMesh(rig: CharacterRig, weaponId: string | null): void {
  if (rig.weaponMesh) {
    rig.rightArm.remove(rig.weaponMesh);
    rig.weaponMesh = undefined;
  }
  if (!weaponId) return;

  const isSword = weaponId === 'forged_sword';
  const group = new THREE.Group();
  const bladeMat = new THREE.MeshStandardMaterial({
    color: isSword ? '#dce4eb' : '#c0cad4',
    metalness: 0.9,
    roughness: 0.2,
  });
  const hiltMat = new THREE.MeshStandardMaterial({ color: '#c9932c', metalness: 0.75, roughness: 0.3 });

  const bladeLen = isSword ? 0.92 : 0.48;
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.04, bladeLen, 0.08), bladeMat);
  blade.position.set(0, -0.54, 0.12 + bladeLen * 0.48);
  blade.rotation.x = Math.PI / 2.2;

  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.05, 0.06), hiltMat);
  guard.position.set(0, -0.54, 0.12);

  group.add(blade, guard);
  rig.rightArm.add(group);
  rig.weaponMesh = group;
}

export function updatePlayerRobeColors(rig: CharacterRig, robeId: string): void {
  let primary = '#d9c5a0';
  let secondary = '#1c6373';
  let sash = '#b57a22';
  if (robeId === 'fine_silk_robe') {
    primary = '#8f1f32';
    secondary = '#e6b143';
    sash = '#f4c861';
  } else if (robeId === 'scholar_robe') {
    primary = '#164663';
    secondary = '#f0e4cb';
    sash = '#218a91';
  }

  rig.bodyGroup.children.forEach((child) => {
    if (child instanceof THREE.Mesh && child.material instanceof THREE.MeshStandardMaterial) {
      if (child.position.y === 0.48 || child.position.y === 1.12) {
        child.material.color.set(primary);
      } else if (child.position.y === 1.24) {
        child.material.color.set(secondary);
      } else if (child.position.y === 0.84) {
        child.material.color.set(sash);
      }
    }
  });
}

export function animateCharacterRig(
  rig: CharacterRig,
  dt: number,
  isMoving: boolean,
  speedMultiplier: number,
  lookAtTargetYaw?: number,
  attackSwing = 0
): void {
  if (isMoving) {
    rig.walkPhase += dt * 8.2 * speedMultiplier;
    const swing = Math.sin(rig.walkPhase) * 0.58;
    rig.leftLeg.rotation.x = swing;
    rig.rightLeg.rotation.x = -swing;
    rig.leftArm.rotation.x = -swing * 0.72;
    rig.rightArm.rotation.x = swing * 0.72;
    rig.bodyGroup.position.y = Math.abs(Math.sin(rig.walkPhase)) * 0.055;
  } else {
    rig.walkPhase += dt * 1.8;
    rig.leftLeg.rotation.x *= 0.85;
    rig.rightLeg.rotation.x *= 0.85;
    rig.leftArm.rotation.x *= 0.85;
    rig.rightArm.rotation.x *= 0.85;
    rig.bodyGroup.position.y = Math.sin(rig.walkPhase) * 0.015;
  }

  // Attack strike swing
  if (attackSwing > 0) {
    rig.rightArm.rotation.x = -1.4 * Math.sin(attackSwing * Math.PI);
  }

  // Smooth head turning
  if (lookAtTargetYaw !== undefined) {
    const rel = THREE.MathUtils.euclideanModulo(lookAtTargetYaw - rig.root.rotation.y + Math.PI, Math.PI * 2) - Math.PI;
    const clamped = THREE.MathUtils.clamp(rel, -0.95, 0.95);
    rig.headGroup.rotation.y = THREE.MathUtils.lerp(rig.headGroup.rotation.y, clamped, Math.min(1, dt * 8));
  } else {
    rig.headGroup.rotation.y = THREE.MathUtils.lerp(rig.headGroup.rotation.y, 0, Math.min(1, dt * 5));
  }
}

export function createCamelMesh(): THREE.Group {
  const g = new THREE.Group();
  const fur = new THREE.MeshStandardMaterial({ color: '#c89b5e', roughness: 0.9 });
  const darkFur = new THREE.MeshStandardMaterial({ color: '#8a6234', roughness: 0.9 });
  const saddleMat = new THREE.MeshStandardMaterial({ color: '#9e2632', roughness: 0.7 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.95, 2.05), fur);
  body.position.y = 1.55;
  body.castShadow = true;
  g.add(body);

  const hump = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 8), darkFur);
  hump.position.set(0, 2.1, -0.1);
  hump.scale.set(0.9, 1.05, 1.1);
  hump.castShadow = true;
  g.add(hump);

  const saddle = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.2, 0.95), saddleMat);
  saddle.position.set(0, 2.02, 0.05);
  g.add(saddle);

  // Neck & Head
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.28, 1.25, 8), fur);
  neck.position.set(0, 2.1, 1.2);
  neck.rotation.x = 0.55;
  neck.castShadow = true;
  g.add(neck);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.36, 0.72), fur);
  head.position.set(0, 2.55, 1.62);
  head.castShadow = true;
  g.add(head);

  // 4 Legs
  const legPositions = [
    [-0.4, 0.72, 0.72],
    [0.4, 0.72, 0.72],
    [-0.4, 0.72, -0.72],
    [0.4, 0.72, -0.72],
  ];
  legPositions.forEach(([x, y, z]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 1.44, 8), fur);
    leg.position.set(x, y, z);
    leg.castShadow = true;
    g.add(leg);
  });

  return g;
}

export function createHorseMesh(): THREE.Group {
  const g = new THREE.Group();
  const coat = new THREE.MeshStandardMaterial({ color: '#6b3b1e', roughness: 0.65 });
  const maneMat = new THREE.MeshStandardMaterial({ color: '#1f1612', roughness: 0.85 });
  const saddleMat = new THREE.MeshStandardMaterial({ color: '#1b5f73', roughness: 0.6 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.76, 1.85), coat);
  body.position.y = 1.3;
  body.castShadow = true;
  g.add(body);

  const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.16, 0.78), saddleMat);
  saddle.position.set(0, 1.72, 0.05);
  g.add(saddle);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.25, 0.92, 8), coat);
  neck.position.set(0, 1.76, 0.96);
  neck.rotation.x = 0.48;
  neck.castShadow = true;
  g.add(neck);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.32, 0.66), coat);
  head.position.set(0, 2.12, 1.3);
  head.rotation.x = 0.25;
  head.castShadow = true;
  g.add(head);

  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 0.85, 6), maneMat);
  tail.position.set(0, 1.15, -1.04);
  tail.rotation.x = -0.3;
  g.add(tail);

  [
    [-0.3, 0.55, 0.65],
    [0.3, 0.55, 0.65],
    [-0.3, 0.55, -0.65],
    [0.3, 0.55, -0.65],
  ].forEach(([x, y, z]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.075, 1.1, 8), coat);
    leg.position.set(x, y, z);
    leg.castShadow = true;
    g.add(leg);
  });

  return g;
}

export interface CatEntity {
  id: string;
  nameAr: string;
  mesh: THREE.Group;
  homeX: number;
  homeZ: number;
  angle: number;
  petCooldown: number;
}

export function createStrayCatMesh(
  id: string,
  nameAr: string,
  coatColor: string,
  homeX: number,
  homeZ: number
): CatEntity {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: coatColor, roughness: 0.85 });
  const earMat = new THREE.MeshStandardMaterial({ color: '#e8b5a0', roughness: 0.8 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.48), mat);
  body.position.y = 0.24;
  body.castShadow = true;
  g.add(body);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), mat);
  head.position.set(0, 0.37, 0.26);
  head.castShadow = true;
  g.add(head);

  const earL = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.1, 4), earMat);
  earL.position.set(-0.07, 0.5, 0.26);
  const earR = earL.clone();
  earR.position.x = 0.07;
  g.add(earL, earR);

  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.36, 6), mat);
  tail.position.set(0, 0.38, -0.32);
  tail.rotation.x = -0.5;
  g.add(tail);

  g.position.set(homeX, 0, homeZ);

  return {
    id,
    nameAr,
    mesh: g,
    homeX,
    homeZ,
    angle: Math.random() * Math.PI * 2,
    petCooldown: 0,
  };
}
