import * as THREE from 'three';

export interface InteractiveHandle {
  group: THREE.Group;
  hitMesh: THREE.Mesh;
  statusLed?: THREE.Mesh;
  accentMesh?: THREE.Mesh;
  extraMaterials: THREE.Material[];
}

export interface RackBladeHandle {
  id: string;
  group: THREE.Group;
  hitMesh: THREE.Mesh;
  baseZ: number;
  statusLed: THREE.Mesh;
}

export interface ServerRackAssembly {
  root: THREE.Group;
  blades: RackBladeHandle[];
  fans: THREE.Object3D[];
}

function addContactShadow(
  parent: THREE.Group,
  shadowTexture: THREE.Texture,
  width: number,
  depth: number
) {
  const geo = new THREE.PlaneGeometry(width, depth);
  const mat = new THREE.MeshBasicMaterial({
    map: shadowTexture,
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
  });
  const shadow = new THREE.Mesh(geo, mat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.015;
  shadow.receiveShadow = false;
  parent.add(shadow);
}

function makeRoundedChassisGeometry(w: number, h: number, d: number, r = 0.08) {
  const hw = w / 2 - r;
  const hd = d / 2 - r;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, -hd - r);
  shape.lineTo(hw, -hd - r);
  shape.quadraticCurveTo(hw + r, -hd - r, hw + r, -hd);
  shape.lineTo(hw + r, hd);
  shape.quadraticCurveTo(hw + r, hd + r, hw, hd + r);
  shape.lineTo(-hw, hd + r);
  shape.quadraticCurveTo(-hw - r, hd + r, -hw - r, hd);
  shape.lineTo(-hw - r, -hd);
  shape.quadraticCurveTo(-hw - r, -hd - r, -hw, -hd - r);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: h,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.03,
    bevelThickness: 0.03,
  });
  geo.rotateX(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

export function createNetworkNodeModel(
  kind: 'workstation' | 'switch' | 'router' | 'firewall' | 'cloud',
  nodeId: string,
  metalRoughnessMap: THREE.Texture,
  contactShadowMap: THREE.Texture
): InteractiveHandle {
  const group = new THREE.Group();
  group.userData = { interactiveId: nodeId };

  const darkPolymer = new THREE.MeshStandardMaterial({
    color: 0x1e2433,
    roughness: 0.72,
    metalness: 0.12,
  });
  const anodizedMetal = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.28,
    roughnessMap: metalRoughnessMap,
    metalness: 0.86,
  });
  const accentColors: Record<typeof kind, number> = {
    workstation: 0x3b82f6,
    switch: 0x06b6d4,
    router: 0x8b5cf6,
    firewall: 0xf59e0b,
    cloud: 0x10b981,
  };
  const accentMat = new THREE.MeshStandardMaterial({
    color: accentColors[kind],
    roughness: 0.35,
    metalness: 0.45,
  });
  const ledMat = new THREE.MeshStandardMaterial({
    color: 0x22c55e,
    emissive: 0x22c55e,
    emissiveIntensity: 1.4,
    roughness: 0.2,
    metalness: 0.1,
  });

  let statusLed: THREE.Mesh | undefined;

  if (kind === 'workstation') {
    addContactShadow(group, contactShadowMap, 2.2, 1.9);
    // Desk base stand
    const base = new THREE.Mesh(makeRoundedChassisGeometry(0.9, 0.08, 0.65, 0.06), anodizedMetal);
    base.position.y = 0.03;
    base.castShadow = true;
    base.receiveShadow = true;
    group.add(base);

    // Stand neck
    const neck = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.45, 0.12), anodizedMetal);
    neck.position.set(0, 0.33, -0.14);
    neck.castShadow = true;
    group.add(neck);

    // Monitor housing
    const bezel = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.95, 0.09), darkPolymer);
    bezel.position.set(0, 0.88, -0.06);
    bezel.castShadow = true;
    group.add(bezel);

    // Display glass screen
    const screenMat = new THREE.MeshPhysicalMaterial({
      color: 0x0f172a,
      emissive: 0x1d4ed8,
      emissiveIntensity: 0.35,
      roughness: 0.12,
      metalness: 0.1,
      clearcoat: 1.0,
    });
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 0.82), screenMat);
    screen.position.set(0, 0.88, -0.012);
    group.add(screen);

    // Keyboard deck + terminal tower
    const keyboard = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.05, 0.36), darkPolymer);
    keyboard.position.set(-0.15, 0.06, 0.42);
    keyboard.castShadow = true;
    group.add(keyboard);

    const tower = new THREE.Mesh(makeRoundedChassisGeometry(0.38, 0.72, 0.78, 0.05), darkPolymer);
    tower.position.set(0.95, 0.03, 0);
    tower.castShadow = true;
    group.add(tower);

    statusLed = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.03), ledMat);
    statusLed.position.set(0.95, 0.62, 0.41);
    group.add(statusLed);
  } else if (kind === 'switch') {
    addContactShadow(group, contactShadowMap, 2.3, 1.7);
    const body = new THREE.Mesh(makeRoundedChassisGeometry(1.75, 0.34, 1.0, 0.06), anodizedMetal);
    body.position.y = 0.03;
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    const faceplate = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.24, 0.05), darkPolymer);
    faceplate.position.set(0, 0.2, 0.52);
    group.add(faceplate);

    // 8 Ethernet port bays
    for (let i = 0; i < 8; i++) {
      const port = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.09, 0.04), accentMat);
      port.position.set(-0.56 + i * 0.16, 0.2, 0.55);
      group.add(port);
    }

    // Rack mounting ears
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.26, 0.08), anodizedMetal);
      ear.position.set(side * 0.94, 0.19, 0.45);
      group.add(ear);
    }

    statusLed = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 12), ledMat);
    statusLed.position.set(0.75, 0.27, 0.55);
    group.add(statusLed);
  } else if (kind === 'router') {
    addContactShadow(group, contactShadowMap, 2.2, 1.9);
    const body = new THREE.Mesh(makeRoundedChassisGeometry(1.45, 0.38, 1.05, 0.09), darkPolymer);
    body.position.y = 0.03;
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    const topPlate = new THREE.Mesh(makeRoundedChassisGeometry(1.25, 0.06, 0.85, 0.06), anodizedMetal);
    topPlate.position.y = 0.42;
    topPlate.castShadow = true;
    group.add(topPlate);

    const trimBand = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.06, 1.08), accentMat);
    trimBand.position.y = 0.24;
    group.add(trimBand);

    // Dual articulated antennas
    for (const side of [-1, 1]) {
      const pivot = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.12, 12), anodizedMetal);
      pivot.position.set(side * 0.56, 0.44, -0.38);
      group.add(pivot);

      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.04, 0.78, 12), darkPolymer);
      mast.position.set(side * 0.56, 0.84, -0.42);
      mast.rotation.x = -0.14;
      mast.castShadow = true;
      group.add(mast);
    }

    statusLed = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 12), ledMat);
    statusLed.position.set(0, 0.35, 0.55);
    group.add(statusLed);
  } else if (kind === 'firewall') {
    addContactShadow(group, contactShadowMap, 2.1, 1.7);
    const chassis = new THREE.Mesh(makeRoundedChassisGeometry(1.35, 0.65, 0.95, 0.07), darkPolymer);
    chassis.position.y = 0.03;
    chassis.castShadow = true;
    chassis.receiveShadow = true;
    group.add(chassis);

    // Shielded vertical heat-fin array
    for (let i = 0; i < 6; i++) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.56, 0.82), anodizedMetal);
      fin.position.set(-0.45 + i * 0.18, 0.38, 0);
      fin.castShadow = true;
      group.add(fin);
    }

    const shieldBar = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.12, 0.06), accentMat);
    shieldBar.position.set(0, 0.46, 0.49);
    group.add(shieldBar);

    statusLed = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.07, 0.05), ledMat);
    statusLed.position.set(0, 0.25, 0.5);
    group.add(statusLed);
  } else {
    // Cloud server tower cluster
    addContactShadow(group, contactShadowMap, 2.2, 1.9);
    const plinth = new THREE.Mesh(makeRoundedChassisGeometry(1.5, 0.12, 1.2, 0.08), anodizedMetal);
    plinth.position.y = 0.03;
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    group.add(plinth);

    for (const offset of [-0.36, 0.36]) {
      const blade = new THREE.Mesh(makeRoundedChassisGeometry(0.56, 1.25, 0.92, 0.06), darkPolymer);
      blade.position.set(offset, 0.16, 0);
      blade.castShadow = true;
      blade.receiveShadow = true;
      group.add(blade);

      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 0.04), accentMat);
      stripe.position.set(offset, 1.15, 0.48);
      group.add(stripe);
    }

    // Top bridge cap
    const cap = new THREE.Mesh(makeRoundedChassisGeometry(1.38, 0.08, 0.98, 0.06), anodizedMetal);
    cap.position.y = 1.44;
    cap.castShadow = true;
    group.add(cap);

    statusLed = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 12), ledMat);
    statusLed.position.set(0, 1.54, 0.4);
    group.add(statusLed);
  }

  // Invisible raycast proxy box for reliable fast selection
  const hitMesh = new THREE.Mesh(
    new THREE.BoxGeometry(1.9, 1.7, 1.5),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitMesh.position.y = 0.85;
  hitMesh.layers.set(1);
  hitMesh.userData = { interactiveId: nodeId };
  group.add(hitMesh);

  return {
    group,
    hitMesh,
    statusLed,
    extraMaterials: [darkPolymer, anodizedMetal, accentMat, ledMat],
  };
}

export function createServerRackAssembly(
  bladeMeta: Array<{ id: string; colorHex: number }>,
  metalRoughnessMap: THREE.Texture,
  contactShadowMap: THREE.Texture
): ServerRackAssembly {
  const root = new THREE.Group();
  addContactShadow(root, contactShadowMap, 3.6, 3.0);

  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x161b26,
    roughness: 0.72,
    metalness: 0.35,
  });
  const railMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.28,
    roughnessMap: metalRoughnessMap,
    metalness: 0.88,
  });

  // Bottom plinth
  const plinth = new THREE.Mesh(makeRoundedChassisGeometry(2.6, 0.18, 2.0, 0.08), frameMat);
  plinth.position.y = 0.03;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  root.add(plinth);

  // 4 vertical rack posts
  for (const x of [-1.15, 1.15]) {
    for (const z of [-0.85, 0.85]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 3.55, 0.14), railMat);
      post.position.set(x, 1.98, z);
      post.castShadow = true;
      root.add(post);
    }
  }

  // Side panels & backplane
  const backPanel = new THREE.Mesh(new THREE.BoxGeometry(2.35, 3.45, 0.08), frameMat);
  backPanel.position.set(0, 1.95, -0.88);
  backPanel.castShadow = true;
  root.add(backPanel);

  // Top exhaust hood + 2 spinning fans
  const topCap = new THREE.Mesh(makeRoundedChassisGeometry(2.6, 0.2, 2.0, 0.08), frameMat);
  topCap.position.y = 3.74;
  topCap.castShadow = true;
  root.add(topCap);

  const fans: THREE.Object3D[] = [];
  for (const fx of [-0.55, 0.55]) {
    const fanGroup = new THREE.Group();
    fanGroup.position.set(fx, 3.97, 0);
    const shroud = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.04, 10, 24), railMat);
    shroud.rotation.x = Math.PI / 2;
    fanGroup.add(shroud);

    const hub = new THREE.Group();
    const center = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.06, 16), railMat);
    hub.add(center);
    for (let b = 0; b < 5; b++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.02, 0.08), railMat);
      const angle = (b * Math.PI * 2) / 5;
      blade.position.set(Math.cos(angle) * 0.16, 0, Math.sin(angle) * 0.16);
      blade.rotation.y = -angle;
      blade.rotation.x = 0.35;
      hub.add(blade);
    }
    fanGroup.add(hub);
    fans.push(hub);
    root.add(fanGroup);
  }

  // 4 Pull-out Server Blades
  const blades: RackBladeHandle[] = [];
  const startY = 0.62;
  const spacingY = 0.78;

  bladeMeta.forEach((meta, idx) => {
    const bladeGroup = new THREE.Group();
    bladeGroup.position.set(0, startY + idx * spacingY, 0);

    const tray = new THREE.Mesh(makeRoundedChassisGeometry(2.12, 0.44, 1.56, 0.04), frameMat);
    tray.position.y = -0.22;
    tray.castShadow = true;
    tray.receiveShadow = true;
    bladeGroup.add(tray);

    // Internal brushed aluminum heatsink + NVMe array (revealed during exploded view)
    const heatsink = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.18, 0.75), railMat);
    heatsink.position.set(-0.35, 0.12, -0.15);
    bladeGroup.add(heatsink);

    const accentMat = new THREE.MeshStandardMaterial({
      color: meta.colorHex,
      roughness: 0.32,
      metalness: 0.55,
    });
    const frontStrip = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.08, 0.05), accentMat);
    frontStrip.position.set(0, 0.06, 0.8);
    bladeGroup.add(frontStrip);

    // Handle bars
    for (const side of [-1, 1]) {
      const pull = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.24, 0.1), railMat);
      pull.position.set(side * 0.94, 0, 0.84);
      bladeGroup.add(pull);
    }

    const ledMat = new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      emissive: 0x22c55e,
      emissiveIntensity: 1.5,
      roughness: 0.2,
    });
    const statusLed = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 12), ledMat);
    statusLed.position.set(0.75, 0.08, 0.83);
    bladeGroup.add(statusLed);

    const hitMesh = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 0.56, 1.75),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitMesh.layers.set(1);
    hitMesh.userData = { interactiveId: meta.id };
    bladeGroup.add(hitMesh);

    root.add(bladeGroup);
    blades.push({
      id: meta.id,
      group: bladeGroup,
      hitMesh,
      baseZ: 0,
      statusLed,
    });
  });

  return { root, blades, fans };
}

export function createTaskPedestalModel(
  taskId: string,
  colorHex: number,
  completed: boolean,
  metalRoughnessMap: THREE.Texture,
  contactShadowMap: THREE.Texture
): InteractiveHandle {
  const group = new THREE.Group();
  group.userData = { interactiveId: taskId };

  addContactShadow(group, contactShadowMap, 1.8, 1.8);

  const baseMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.28,
    roughnessMap: metalRoughnessMap,
    metalness: 0.86,
  });
  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x1e2433,
    roughness: 0.72,
    metalness: 0.15,
  });
  const rimMat = new THREE.MeshStandardMaterial({
    color: colorHex,
    roughness: 0.35,
    metalness: 0.45,
  });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.76, 0.16, 24), baseMat);
  base.position.y = 0.08;
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  const column = new THREE.Mesh(makeRoundedChassisGeometry(0.86, 0.75, 0.86, 0.09), bodyMat);
  column.position.y = 0.16;
  column.castShadow = true;
  column.receiveShadow = true;
  group.add(column);

  const ring = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.07, 0.92), rimMat);
  ring.position.y = 0.88;
  group.add(ring);

  // Floating/seated polyhedral task core on pedestal
  const ledColor = completed ? 0x10b981 : colorHex;
  const ledMat = new THREE.MeshStandardMaterial({
    color: ledColor,
    emissive: ledColor,
    emissiveIntensity: completed ? 1.5 : 0.7,
    roughness: 0.22,
    metalness: 0.25,
  });
  const statusLed = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), ledMat);
  statusLed.position.y = 1.32;
  statusLed.castShadow = true;
  group.add(statusLed);

  const hitMesh = new THREE.Mesh(
    new THREE.BoxGeometry(1.3, 1.8, 1.3),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitMesh.position.y = 0.9;
  hitMesh.layers.set(1);
  hitMesh.userData = { interactiveId: taskId };
  group.add(hitMesh);

  return {
    group,
    hitMesh,
    statusLed,
    extraMaterials: [baseMat, bodyMat, rimMat, ledMat],
  };
}

export function createLinuxNodeModel(
  nodeId: string,
  colorHex: number,
  secured: boolean,
  metalRoughnessMap: THREE.Texture,
  contactShadowMap: THREE.Texture
): InteractiveHandle {
  const group = new THREE.Group();
  group.userData = { interactiveId: nodeId };
  addContactShadow(group, contactShadowMap, 2.1, 2.1);

  const metalMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.28,
    roughnessMap: metalRoughnessMap,
    metalness: 0.86,
  });
  const chassisMat = new THREE.MeshStandardMaterial({
    color: 0x161b26,
    roughness: 0.72,
    metalness: 0.16,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: colorHex,
    roughness: 0.32,
    metalness: 0.48,
  });

  // Grounded octagonal plinth
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.9, 0.18, 8), metalMat);
  plinth.position.y = 0.09;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  group.add(plinth);

  // Storage spindle housing
  const core = new THREE.Mesh(makeRoundedChassisGeometry(0.92, 1.05, 0.92, 0.09), chassisMat);
  core.position.y = 0.18;
  core.castShadow = true;
  core.receiveShadow = true;
  group.add(core);

  // 3 concentric permission rings (Owner / Group / Public)
  const ringHeights = [0.42, 0.7, 0.98];
  ringHeights.forEach((ry) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.038, 10, 28), accentMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = ry;
    group.add(ring);
  });

  // Top cap + status crystal
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.56, 0.12, 16), metalMat);
  cap.position.y = 1.29;
  cap.castShadow = true;
  group.add(cap);

  const ledColor = secured ? 0x22c55e : 0xef4444;
  const ledMat = new THREE.MeshStandardMaterial({
    color: ledColor,
    emissive: ledColor,
    emissiveIntensity: 1.5,
    roughness: 0.2,
  });
  const statusLed = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), ledMat);
  statusLed.position.y = 1.62;
  statusLed.castShadow = true;
  group.add(statusLed);

  const hitMesh = new THREE.Mesh(
    new THREE.BoxGeometry(1.6, 1.9, 1.6),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitMesh.position.y = 0.95;
  hitMesh.layers.set(1);
  hitMesh.userData = { interactiveId: nodeId };
  group.add(hitMesh);

  return {
    group,
    hitMesh,
    statusLed,
    extraMaterials: [metalMat, chassisMat, accentMat, ledMat],
  };
}

export function createPythonStageModel(
  stageKind: 'source' | 'dict' | 'file' | 'tryexcept',
  stageId: string,
  fixed: boolean,
  metalRoughnessMap: THREE.Texture,
  contactShadowMap: THREE.Texture
): InteractiveHandle {
  const group = new THREE.Group();
  group.userData = { interactiveId: stageId };
  addContactShadow(group, contactShadowMap, 2.1, 1.8);

  const railMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.26,
    roughnessMap: metalRoughnessMap,
    metalness: 0.88,
  });
  const deckMat = new THREE.MeshStandardMaterial({
    color: 0x1e2433,
    roughness: 0.72,
    metalness: 0.14,
  });
  const pyColor = stageKind === 'source' ? 0x3b82f6 : 0xeab308;
  const accentMat = new THREE.MeshStandardMaterial({
    color: pyColor,
    roughness: 0.34,
    metalness: 0.5,
  });

  // Base platform
  const base = new THREE.Mesh(makeRoundedChassisGeometry(1.45, 0.16, 1.15, 0.08), deckMat);
  base.position.y = 0.03;
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  // Side support pylons
  for (const side of [-0.58, 0.58]) {
    const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.05, 0.24), railMat);
    pylon.position.set(side, 0.68, 0);
    pylon.castShadow = true;
    group.add(pylon);
  }

  if (stageKind === 'dict') {
    // Stacked key-value memory plates
    for (let i = 0; i < 3; i++) {
      const plate = new THREE.Mesh(makeRoundedChassisGeometry(0.88, 0.14, 0.72, 0.04), accentMat);
      plate.position.y = 0.32 + i * 0.28;
      plate.castShadow = true;
      group.add(plate);
    }
  } else if (stageKind === 'file') {
    // Context manager vault cylinder
    const vault = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.42, 0.82, 20), deckMat);
    vault.position.y = 0.62;
    vault.castShadow = true;
    group.add(vault);

    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.05, 10, 24), accentMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 0.72;
    group.add(collar);
  } else if (stageKind === 'tryexcept') {
    // Exception catch arch
    const arch = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.08, 12, 24, Math.PI), accentMat);
    arch.position.y = 0.65;
    arch.castShadow = true;
    group.add(arch);
  } else {
    // AST Source block
    const block = new THREE.Mesh(makeRoundedChassisGeometry(0.85, 0.65, 0.72, 0.06), accentMat);
    block.position.y = 0.3;
    block.castShadow = true;
    group.add(block);
  }

  const ledColor = fixed ? 0x22c55e : 0xf59e0b;
  const ledMat = new THREE.MeshStandardMaterial({
    color: ledColor,
    emissive: ledColor,
    emissiveIntensity: 1.5,
    roughness: 0.2,
  });
  const statusLed = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 14), ledMat);
  statusLed.position.set(0, 1.34, 0);
  group.add(statusLed);

  const hitMesh = new THREE.Mesh(
    new THREE.BoxGeometry(1.6, 1.6, 1.3),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitMesh.position.y = 0.8;
  hitMesh.layers.set(1);
  hitMesh.userData = { interactiveId: stageId };
  group.add(hitMesh);

  return {
    group,
    hitMesh,
    statusLed,
    extraMaterials: [railMat, deckMat, accentMat, ledMat],
  };
}

export function createCyberShieldModel(
  layerKind: 'probe' | 'waf' | 'pki' | 'mfa' | 'vault',
  layerId: string,
  hardened: boolean,
  metalRoughnessMap: THREE.Texture,
  contactShadowMap: THREE.Texture
): InteractiveHandle {
  const group = new THREE.Group();
  group.userData = { interactiveId: layerId };
  addContactShadow(group, contactShadowMap, 2.0, 1.8);

  const metalMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.28,
    roughnessMap: metalRoughnessMap,
    metalness: 0.86,
  });
  const armorMat = new THREE.MeshStandardMaterial({
    color: 0x161b26,
    roughness: 0.72,
    metalness: 0.22,
  });
  const accentHex = layerKind === 'probe' ? 0xf43f5e : layerKind === 'vault' ? 0x10b981 : 0x8b5cf6;
  const accentMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    roughness: 0.3,
    metalness: 0.55,
  });

  // Base pedestal
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.85, 0.18, 6), metalMat);
  base.position.y = 0.09;
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  let accentMesh: THREE.Mesh | undefined;
  if (layerKind === 'probe') {
    const consoleBody = new THREE.Mesh(makeRoundedChassisGeometry(1.1, 0.68, 0.82, 0.06), armorMat);
    consoleBody.position.y = 0.18;
    consoleBody.castShadow = true;
    group.add(consoleBody);

    const emitter = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.52, 8), accentMat);
    emitter.rotation.z = -Math.PI / 2;
    emitter.position.set(0.45, 0.65, 0);
    emitter.castShadow = true;
    group.add(emitter);
  } else if (layerKind === 'vault') {
    const vault = new THREE.Mesh(makeRoundedChassisGeometry(1.2, 1.25, 1.0, 0.08), armorMat);
    vault.position.y = 0.18;
    vault.castShadow = true;
    group.add(vault);

    const doorRing = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.055, 12, 24), metalMat);
    doorRing.rotation.y = Math.PI / 2;
    doorRing.position.set(-0.62, 0.8, 0);
    group.add(doorRing);
  } else {
    // Defense Shield Gate (WAF / PKI / MFA)
    const housing = new THREE.Mesh(makeRoundedChassisGeometry(0.7, 0.36, 1.25, 0.06), armorMat);
    housing.position.y = 0.18;
    housing.castShadow = true;
    group.add(housing);

    const glassMat = new THREE.MeshPhysicalMaterial({
      color: hardened ? 0x10b981 : 0xf43f5e,
      emissive: hardened ? 0x059669 : 0xe11d48,
      emissiveIntensity: 0.3,
      roughness: 0.12,
      metalness: 0.1,
      transparent: true,
      opacity: 0.55,
      clearcoat: 1.0,
    });
    const shieldPane = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.05, 1.15), glassMat);
    shieldPane.position.y = 1.02;
    group.add(shieldPane);
    accentMesh = shieldPane;
  }

  const ledColor =
    layerKind === 'probe' ? 0xf43f5e : hardened ? 0x22c55e : 0xf59e0b;
  const ledMat = new THREE.MeshStandardMaterial({
    color: ledColor,
    emissive: ledColor,
    emissiveIntensity: 1.5,
    roughness: 0.2,
  });
  const statusLed = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 12), ledMat);
  statusLed.position.set(0, 1.68, 0);
  group.add(statusLed);

  const hitMesh = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 1.8, 1.5),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitMesh.position.y = 0.9;
  hitMesh.layers.set(1);
  hitMesh.userData = { interactiveId: layerId };
  group.add(hitMesh);

  return {
    group,
    hitMesh,
    statusLed,
    accentMesh,
    extraMaterials: [metalMat, armorMat, accentMat, ledMat],
  };
}
