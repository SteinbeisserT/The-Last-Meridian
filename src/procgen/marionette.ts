import * as THREE from 'three';

export type MarionetteState = 'idle' | 'walk' | 'run' | 'sit' | 'work' | 'talk' | 'fall';
export type FaceExpression = 'neutral' | 'curious' | 'happy' | 'worried' | 'stern' | 'weary';

export interface MarionetteCharacterSpec {
  id: string;
  scale?: number;
  shoulderWidth?: number;
  coatColor: string;
  trimColor: string;
  skinColor?: string;
  accessory:
    | 'vesper_watch'
    | 'apron_hammer'
    | 'flat_cap'
    | 'courier_satchel'
    | 'spectacles_tome'
    | 'velvet_collar'
    | 'crown_comb'
    | 'feathered_cloak'
    | 'kerchief_keys'
    | 'sea_compass'
    | 'fuse_satchel'
    | 'med_bag'
    | 'scroll_glasses'
    | 'stiff_collar'
    | 'automaton_optic'
    | 'ether_core'
    | 'blindfold_fork'
    | 'townsfolk';
}

export interface MarionetteRig {
  root: THREE.Group;
  pelvis: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftForearm: THREE.Group;
  rightForearm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftShin: THREE.Group;
  rightShin: THREE.Group;
  eyeLeft: THREE.Mesh;
  eyeRight: THREE.Mesh;
  mouth: THREE.Mesh;
  outlineMeshes: THREE.Mesh[];
  setExpression: (expr: FaceExpression) => void;
  setHighlighted: (highlighted: boolean) => void;
  updateAnimation: (state: MarionetteState, dt: number, phaseOffset?: number) => void;
  dispose: () => void;
}

const CHARACTER_SPECS: Record<string, MarionetteCharacterSpec> = {
  player: {
    id: 'player',
    scale: 1.0,
    shoulderWidth: 0.44,
    coatColor: '#2d3748',
    trimColor: '#d4a84f',
    accessory: 'vesper_watch',
  },
  brun: {
    id: 'brun',
    scale: 1.06,
    shoulderWidth: 0.56,
    coatColor: '#6d3f28',
    trimColor: '#e08a4b',
    accessory: 'apron_hammer',
  },
  pip: {
    id: 'pip',
    scale: 0.86,
    shoulderWidth: 0.37,
    coatColor: '#4c5743',
    trimColor: '#d9b75b',
    accessory: 'flat_cap',
  },
  mathilde: {
    id: 'mathilde',
    scale: 0.99,
    shoulderWidth: 0.48,
    coatColor: '#755c44',
    trimColor: '#f0dec0',
    accessory: 'kerchief_keys',
  },
  fenn: {
    id: 'fenn',
    scale: 0.96,
    shoulderWidth: 0.42,
    coatColor: '#3a4a44',
    trimColor: '#9ad0c2',
    accessory: 'med_bag',
  },
  grau: {
    id: 'grau',
    scale: 1.03,
    shoulderWidth: 0.47,
    coatColor: '#2c3545',
    trimColor: '#98a6bd',
    accessory: 'stiff_collar',
  },
  seraphine: {
    id: 'seraphine',
    scale: 1.02,
    shoulderWidth: 0.41,
    coatColor: '#4d1f33',
    trimColor: '#e0b75e',
    accessory: 'crown_comb',
  },
  casimir: {
    id: 'casimir',
    scale: 1.01,
    shoulderWidth: 0.44,
    coatColor: '#4c2b59',
    trimColor: '#d4a84f',
    accessory: 'feathered_cloak',
  },
  isolde: {
    id: 'isolde',
    scale: 0.99,
    shoulderWidth: 0.4,
    coatColor: '#1f3554',
    trimColor: '#9ad0e6',
    accessory: 'feathered_cloak',
  },
  cato: {
    id: 'cato',
    scale: 0.98,
    shoulderWidth: 0.41,
    coatColor: '#2a2d3d',
    trimColor: '#c9c2b2',
    accessory: 'velvet_collar',
  },
  roth: {
    id: 'roth',
    scale: 1.04,
    shoulderWidth: 0.49,
    coatColor: '#524438',
    trimColor: '#d4a84f',
    accessory: 'stiff_collar',
  },
  mags: {
    id: 'mags',
    scale: 1.03,
    shoulderWidth: 0.48,
    coatColor: '#21453e',
    trimColor: '#63a388',
    accessory: 'sea_compass',
  },
  barnabas: {
    id: 'barnabas',
    scale: 0.97,
    shoulderWidth: 0.45,
    coatColor: '#36444a',
    trimColor: '#d4a84f',
    accessory: 'sea_compass',
  },
  yara: {
    id: 'yara',
    scale: 0.96,
    shoulderWidth: 0.41,
    coatColor: '#2e4752',
    trimColor: '#82b8c9',
    accessory: 'courier_satchel',
  },
  pell: {
    id: 'pell',
    scale: 0.98,
    shoulderWidth: 0.43,
    coatColor: '#4a4134',
    trimColor: '#c7a45a',
    accessory: 'spectacles_tome',
  },
  edda: {
    id: 'edda',
    scale: 1.0,
    shoulderWidth: 0.42,
    coatColor: '#393259',
    trimColor: '#b5a2ed',
    accessory: 'scroll_glasses',
  },
  fenwick: {
    id: 'fenwick',
    scale: 0.96,
    shoulderWidth: 0.4,
    coatColor: '#2b384f',
    trimColor: '#8ba4cc',
    accessory: 'spectacles_tome',
  },
  marta: {
    id: 'marta',
    scale: 0.99,
    shoulderWidth: 0.42,
    coatColor: '#4e3c33',
    trimColor: '#d6a16b',
    accessory: 'blindfold_fork',
  },
  vesper: {
    id: 'vesper',
    scale: 1.06,
    shoulderWidth: 0.48,
    coatColor: '#5c241d',
    trimColor: '#f2c35e',
    accessory: 'vesper_watch',
  },
  lenore: {
    id: 'lenore',
    scale: 0.91,
    shoulderWidth: 0.37,
    coatColor: '#3d4f63',
    trimColor: '#f2c35e',
    accessory: 'apron_hammer',
  },
  fruehere: {
    id: 'fruehere',
    scale: 1.05,
    shoulderWidth: 0.46,
    coatColor: '#8f6c30',
    trimColor: '#f2c35e',
    skinColor: '#b58d46',
    accessory: 'automaton_optic',
  },
};

export function getMarionetteSpec(id: string): MarionetteCharacterSpec {
  return (
    CHARACTER_SPECS[id] ?? {
      id,
      scale: 0.96,
      shoulderWidth: 0.42,
      coatColor: '#353c48',
      trimColor: '#9aa4b2',
      accessory: 'townsfolk',
    }
  );
}

/**
 * Builds an articulated clockwork marionette with visible brass hinge joints,
 * toon-shaded paper/cloth body parts, silhouette outline, and expressive face.
 */
export function createMarionette(
  spec: MarionetteCharacterSpec,
  toonGradient: THREE.DataTexture,
  paperGrain: THREE.CanvasTexture,
  contactShadowTex: THREE.CanvasTexture,
): MarionetteRig {
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const scale = spec.scale ?? 1;
  const shoulderW = spec.shoulderWidth ?? 0.44;
  const root = new THREE.Group();
  root.scale.setScalar(scale);

  // Ground contact shadow
  const shadowGeo = track(new THREE.PlaneGeometry(0.95, 0.95));
  const shadowMat = track(
    new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    }),
  );
  const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.02;
  root.add(shadowPlane);

  // Materials
  const coatMat = track(
    new THREE.MeshToonMaterial({
      color: new THREE.Color(spec.coatColor),
      gradientMap: toonGradient,
      map: paperGrain,
    }),
  );
  const trimMat = track(
    new THREE.MeshToonMaterial({
      color: new THREE.Color(spec.trimColor),
      gradientMap: toonGradient,
    }),
  );
  const skinMat = track(
    new THREE.MeshToonMaterial({
      color: new THREE.Color(spec.skinColor ?? '#e3cfb4'),
      gradientMap: toonGradient,
      map: paperGrain,
    }),
  );
  const brassHingeMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xd4a84f,
      metalness: 0.85,
      roughness: 0.24,
    }),
  );
  const darkMat = track(
    new THREE.MeshToonMaterial({
      color: 0x161922,
      gradientMap: toonGradient,
    }),
  );
  const outlineMat = track(
    new THREE.MeshBasicMaterial({
      color: 0x0b0c10,
      side: THREE.BackSide,
    }),
  );

  const outlineMeshes: THREE.Mesh[] = [];
  const addWithOutline = (
    parent: THREE.Object3D,
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    pos: [number, number, number],
    outlineScale = 1.06,
  ): THREE.Mesh => {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(...pos);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);

    const out = new THREE.Mesh(geo, outlineMat);
    out.position.set(...pos);
    out.scale.setScalar(outlineScale);
    parent.add(out);
    outlineMeshes.push(out);
    return mesh;
  };

  // Pelvis (center of gravity at y ~ 0.85)
  const pelvis = new THREE.Group();
  pelvis.position.set(0, 0.85, 0);
  root.add(pelvis);

  const pelvisGeo = track(new THREE.CylinderGeometry(0.16, 0.19, 0.2, 8));
  addWithOutline(pelvis, pelvisGeo, darkMat, [0, 0, 0]);

  // Brass waist hinge
  const jointGeo = track(new THREE.SphereGeometry(0.055, 10, 8));
  const waistJoint = new THREE.Mesh(jointGeo, brassHingeMat);
  waistJoint.position.set(0, 0.12, 0);
  pelvis.add(waistJoint);

  // Torso
  const torso = new THREE.Group();
  torso.position.set(0, 0.14, 0);
  pelvis.add(torso);

  const torsoGeo = track(new THREE.CylinderGeometry(shoulderW * 0.48, 0.19, 0.56, 8));
  addWithOutline(torso, torsoGeo, coatMat, [0, 0.28, 0]);

  // Coat tail / apron skirt
  const skirtGeo = track(new THREE.CylinderGeometry(0.2, 0.26, 0.36, 8, 1, true));
  const skirt = new THREE.Mesh(skirtGeo, coatMat);
  skirt.position.set(0, -0.05, 0);
  torso.add(skirt);

  // Neck hinge & Head
  const neckJoint = new THREE.Mesh(jointGeo, brassHingeMat);
  neckJoint.position.set(0, 0.6, 0);
  torso.add(neckJoint);

  const head = new THREE.Group();
  head.position.set(0, 0.65, 0);
  torso.add(head);

  const headGeo = track(new THREE.DodecahedronGeometry(0.18, 0));
  addWithOutline(head, headGeo, skinMat, [0, 0.13, 0]);

  // Expressive geometric face (+Z is forward)
  const eyeGeo = track(new THREE.BoxGeometry(0.042, 0.045, 0.02));
  const eyeMat = track(
    new THREE.MeshBasicMaterial({
      color: spec.accessory === 'automaton_optic' ? 0xf5b841 : 0x171923,
    }),
  );
  const eyeLeft = new THREE.Mesh(eyeGeo, eyeMat);
  eyeLeft.position.set(-0.06, 0.15, 0.165);
  const eyeRight = new THREE.Mesh(eyeGeo, eyeMat);
  eyeRight.position.set(0.06, 0.15, 0.165);
  head.add(eyeLeft, eyeRight);

  const mouthGeo = track(new THREE.BoxGeometry(0.075, 0.02, 0.02));
  const mouth = new THREE.Mesh(mouthGeo, darkMat);
  mouth.position.set(0, 0.065, 0.168);
  head.add(mouth);

  // Character-specific silhouettes & accessories
  addCharacterAccessory(spec, torso, head, trimMat, brassHingeMat, darkMat, track);

  // Arms
  const upperArmGeo = track(new THREE.CylinderGeometry(0.055, 0.048, 0.28, 7));
  const forearmGeo = track(new THREE.CylinderGeometry(0.046, 0.038, 0.26, 7));
  const handGeo = track(new THREE.DodecahedronGeometry(0.05, 0));

  const buildArm = (side: -1 | 1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * (shoulderW * 0.56), 0.5, 0);
    torso.add(shoulder);

    const sJoint = new THREE.Mesh(jointGeo, brassHingeMat);
    shoulder.add(sJoint);
    addWithOutline(shoulder, upperArmGeo, coatMat, [0, -0.15, 0]);

    const forearm = new THREE.Group();
    forearm.position.set(0, -0.3, 0);
    shoulder.add(forearm);

    const eJoint = new THREE.Mesh(jointGeo, brassHingeMat);
    eJoint.scale.setScalar(0.8);
    forearm.add(eJoint);
    addWithOutline(forearm, forearmGeo, coatMat, [0, -0.14, 0]);
    addWithOutline(forearm, handGeo, skinMat, [0, -0.29, 0]);

    return { shoulder, forearm };
  };

  const left = buildArm(-1);
  const right = buildArm(1);

  // Legs
  const thighGeo = track(new THREE.CylinderGeometry(0.075, 0.062, 0.36, 7));
  const shinGeo = track(new THREE.CylinderGeometry(0.058, 0.045, 0.36, 7));
  const bootGeo = track(new THREE.BoxGeometry(0.11, 0.08, 0.18));

  const buildLeg = (side: -1 | 1) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.11, -0.06, 0);
    pelvis.add(hip);

    const hJoint = new THREE.Mesh(jointGeo, brassHingeMat);
    hip.add(hJoint);
    addWithOutline(hip, thighGeo, darkMat, [0, -0.19, 0]);

    const shin = new THREE.Group();
    shin.position.set(0, -0.38, 0);
    hip.add(shin);

    const kJoint = new THREE.Mesh(jointGeo, brassHingeMat);
    kJoint.scale.setScalar(0.85);
    shin.add(kJoint);
    addWithOutline(shin, shinGeo, darkMat, [0, -0.19, 0]);
    addWithOutline(shin, bootGeo, darkMat, [0, -0.38, 0.03]);

    return { hip, shin };
  };

  const legL = buildLeg(-1);
  const legR = buildLeg(1);

  // Animation & facial expression state
  let animTime = 0;
  let blinkTimer = 2.4;

  const setExpression = (expr: FaceExpression) => {
    eyeLeft.scale.set(1, 1, 1);
    eyeRight.scale.set(1, 1, 1);
    mouth.scale.set(1, 1, 1);
    mouth.rotation.z = 0;
    if (expr === 'happy') {
      mouth.scale.set(1.3, 1.4, 1);
    } else if (expr === 'worried') {
      eyeLeft.scale.set(1, 1.25, 1);
      eyeRight.scale.set(1, 1.25, 1);
      mouth.scale.set(0.75, 1.3, 1);
    } else if (expr === 'stern') {
      eyeLeft.scale.set(1.1, 0.7, 1);
      eyeRight.scale.set(1.1, 0.7, 1);
      mouth.scale.set(1.1, 0.8, 1);
    } else if (expr === 'curious') {
      eyeRight.scale.set(1.15, 1.25, 1);
      mouth.scale.set(0.55, 1.4, 1);
    } else if (expr === 'weary') {
      eyeLeft.scale.set(1, 0.55, 1);
      eyeRight.scale.set(1, 0.55, 1);
    }
  };

  const setHighlighted = (highlighted: boolean) => {
    outlineMat.color.setHex(highlighted ? 0xf2c35e : 0x0b0c10);
  };

  const updateAnimation = (state: MarionetteState, dt: number, phaseOffset = 0) => {
    animTime += dt;
    const t = animTime + phaseOffset;

    // Eye blinking
    blinkTimer -= dt;
    if (blinkTimer <= 0) {
      eyeLeft.scale.y = 0.15;
      eyeRight.scale.y = 0.15;
      if (blinkTimer <= -0.11) {
        eyeLeft.scale.y = 1;
        eyeRight.scale.y = 1;
        blinkTimer = 2.6 + (phaseOffset % 2);
      }
    }

    // Reset baseline before applying state
    pelvis.position.y = 0.85;
    pelvis.rotation.set(0, 0, 0);
    torso.rotation.set(0, 0, 0);
    head.rotation.set(0, 0, 0);

    if (state === 'idle') {
      const breathe = Math.sin(t * 2.1) * 0.015;
      torso.position.y = 0.14 + breathe;
      left.shoulder.rotation.set(0.06, 0, 0.1);
      right.shoulder.rotation.set(-0.04, 0, -0.1);
      left.forearm.rotation.set(-0.22, 0, 0);
      right.forearm.rotation.set(-0.22, 0, 0);
      legL.hip.rotation.set(0, 0, 0);
      legR.hip.rotation.set(0, 0, 0);
      legL.shin.rotation.set(0, 0, 0);
      legR.shin.rotation.set(0, 0, 0);
      head.rotation.y = Math.sin(t * 0.7) * 0.08;
    } else if (state === 'walk' || state === 'run') {
      const freq = state === 'run' ? 11.5 : 6.8;
      const amp = state === 'run' ? 0.72 : 0.48;
      const swing = Math.sin(t * freq);
      pelvis.position.y = 0.85 + Math.abs(Math.cos(t * freq)) * (state === 'run' ? 0.065 : 0.035);
      torso.rotation.x = state === 'run' ? 0.16 : 0.06;
      legL.hip.rotation.x = swing * amp;
      legR.hip.rotation.x = -swing * amp;
      legL.shin.rotation.x = Math.max(0, -swing * amp * 0.9);
      legR.shin.rotation.x = Math.max(0, swing * amp * 0.9);
      left.shoulder.rotation.set(-swing * amp * 0.85, 0, 0.08);
      right.shoulder.rotation.set(swing * amp * 0.85, 0, -0.08);
      left.forearm.rotation.x = -0.35;
      right.forearm.rotation.x = -0.35;
    } else if (state === 'sit') {
      pelvis.position.y = 0.56;
      legL.hip.rotation.x = -Math.PI * 0.48;
      legR.hip.rotation.x = -Math.PI * 0.48;
      legL.shin.rotation.x = Math.PI * 0.46;
      legR.shin.rotation.x = Math.PI * 0.46;
      left.shoulder.rotation.set(-0.3, 0, 0.12);
      right.shoulder.rotation.set(-0.3, 0, -0.12);
      left.forearm.rotation.x = -0.4;
      right.forearm.rotation.x = -0.4;
    } else if (state === 'work') {
      const pulse = Math.sin(t * 4.5);
      torso.rotation.x = 0.18 + pulse * 0.05;
      right.shoulder.rotation.set(-0.9 + pulse * 0.45, 0, -0.1);
      right.forearm.rotation.x = -0.65 + pulse * 0.25;
      left.shoulder.rotation.set(-0.45, 0, 0.12);
      left.forearm.rotation.x = -0.5;
      legL.hip.rotation.set(0, 0, 0);
      legR.hip.rotation.set(0, 0, 0);
      legL.shin.rotation.set(0, 0, 0);
      legR.shin.rotation.set(0, 0, 0);
    } else if (state === 'talk') {
      const gesture = Math.sin(t * 4.2);
      right.shoulder.rotation.set(-0.55 + gesture * 0.2, 0, -0.22);
      right.forearm.rotation.x = -0.75 + gesture * 0.15;
      left.shoulder.rotation.set(-0.35 - gesture * 0.1, 0, 0.18);
      left.forearm.rotation.x = -0.55;
      head.rotation.x = Math.sin(t * 3.1) * 0.08;
      legL.hip.rotation.set(0, 0, 0);
      legR.hip.rotation.set(0, 0, 0);
      legL.shin.rotation.set(0, 0, 0);
      legR.shin.rotation.set(0, 0, 0);
    } else if (state === 'fall') {
      pelvis.position.y = 0.42;
      pelvis.rotation.x = -0.85;
      left.shoulder.rotation.set(-1.3, 0, 0.6);
      right.shoulder.rotation.set(-1.1, 0, -0.6);
      legL.hip.rotation.x = 0.4;
      legR.hip.rotation.x = -0.25;
    }
  };

  return {
    root,
    pelvis,
    torso,
    head,
    leftArm: left.shoulder,
    rightArm: right.shoulder,
    leftForearm: left.forearm,
    rightForearm: right.forearm,
    leftLeg: legL.hip,
    rightLeg: legR.hip,
    leftShin: legL.shin,
    rightShin: legR.shin,
    eyeLeft,
    eyeRight,
    mouth,
    outlineMeshes,
    setExpression,
    setHighlighted,
    updateAnimation,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}

function addCharacterAccessory(
  spec: MarionetteCharacterSpec,
  torso: THREE.Group,
  head: THREE.Group,
  trimMat: THREE.Material,
  brassMat: THREE.Material,
  darkMat: THREE.Material,
  track: <T extends { dispose: () => void }>(item: T) => T,
): void {
  if (spec.accessory === 'vesper_watch') {
    // Long vest trim + pocket watch chain
    const chainGeo = track(new THREE.TorusGeometry(0.11, 0.012, 6, 14, Math.PI));
    const chain = new THREE.Mesh(chainGeo, brassMat);
    chain.position.set(0.05, 0.14, 0.19);
    chain.rotation.z = Math.PI;
    torso.add(chain);

    const hatBrim = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.24, 0.24, 0.025, 10)),
      darkMat,
    );
    hatBrim.position.set(0, 0.29, 0);
    head.add(hatBrim);
  } else if (spec.accessory === 'apron_hammer') {
    const apron = new THREE.Mesh(track(new THREE.BoxGeometry(0.36, 0.48, 0.05)), trimMat);
    apron.position.set(0, 0.18, 0.19);
    torso.add(apron);
  } else if (spec.accessory === 'flat_cap') {
    const cap = new THREE.Mesh(track(new THREE.CylinderGeometry(0.19, 0.2, 0.08, 10)), trimMat);
    cap.position.set(0, 0.29, 0.02);
    head.add(cap);
    const visor = new THREE.Mesh(track(new THREE.BoxGeometry(0.18, 0.02, 0.12)), darkMat);
    visor.position.set(0, 0.26, 0.17);
    head.add(visor);
  } else if (
    spec.accessory === 'courier_satchel' ||
    spec.accessory === 'med_bag' ||
    spec.accessory === 'fuse_satchel'
  ) {
    const bag = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 0.22, 0.24)), trimMat);
    bag.position.set(-0.24, 0.18, 0.02);
    torso.add(bag);
  } else if (spec.accessory === 'spectacles_tome' || spec.accessory === 'scroll_glasses') {
    const glassRing = track(new THREE.TorusGeometry(0.04, 0.008, 6, 12));
    const gL = new THREE.Mesh(glassRing, brassMat);
    gL.position.set(-0.06, 0.15, 0.185);
    const gR = new THREE.Mesh(glassRing, brassMat);
    gR.position.set(0.06, 0.15, 0.185);
    head.add(gL, gR);
  } else if (spec.accessory === 'velvet_collar' || spec.accessory === 'stiff_collar') {
    const collar = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.22, 0.26, 0.14, 10, 1, true)),
      trimMat,
    );
    collar.position.set(0, 0.56, -0.02);
    torso.add(collar);
  } else if (spec.accessory === 'crown_comb') {
    const comb = new THREE.Mesh(track(new THREE.ConeGeometry(0.12, 0.16, 6)), trimMat);
    comb.position.set(0, 0.34, -0.02);
    head.add(comb);
  } else if (spec.accessory === 'feathered_cloak') {
    const feather = new THREE.Mesh(track(new THREE.ConeGeometry(0.04, 0.26, 5)), trimMat);
    feather.position.set(0.12, 0.34, 0);
    feather.rotation.z = -0.4;
    head.add(feather);
  } else if (spec.accessory === 'automaton_optic') {
    const antenna = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.015, 0.015, 0.22, 6)),
      brassMat,
    );
    antenna.position.set(0, 0.38, 0);
    head.add(antenna);
    const chestPlate = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.11, 0.11, 0.06, 8)),
      brassMat,
    );
    chestPlate.rotation.x = Math.PI / 2;
    chestPlate.position.set(0, 0.34, 0.21);
    torso.add(chestPlate);
  } else if (spec.accessory === 'ether_core') {
    const core = new THREE.Mesh(
      track(new THREE.OctahedronGeometry(0.09, 0)),
      track(
        new THREE.MeshStandardMaterial({
          color: 0xff8c42,
          emissive: 0xd96b43,
          emissiveIntensity: 1.4,
        }),
      ),
    );
    core.position.set(0, 0.34, 0.2);
    torso.add(core);
  } else if (spec.accessory === 'blindfold_fork') {
    const band = new THREE.Mesh(track(new THREE.CylinderGeometry(0.185, 0.185, 0.06, 10)), trimMat);
    band.position.set(0, 0.15, 0);
    head.add(band);
  } else if (spec.accessory === 'sea_compass') {
    const compass = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.06, 0.06, 0.03, 10)),
      brassMat,
    );
    compass.rotation.x = Math.PI / 2;
    compass.position.set(0.12, 0.18, 0.21);
    torso.add(compass);
  } else if (spec.accessory === 'kerchief_keys') {
    const kerchief = new THREE.Mesh(track(new THREE.ConeGeometry(0.2, 0.16, 8)), trimMat);
    kerchief.position.set(0, 0.28, -0.02);
    head.add(kerchief);
  }
}
