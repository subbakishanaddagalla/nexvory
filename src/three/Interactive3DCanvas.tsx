import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  createBrushedMetalRoughnessTexture,
  createContactShadowTexture,
  createFloorGridTexture,
} from './textures';
import {
  createCyberShieldModel,
  createLinuxNodeModel,
  createNetworkNodeModel,
  createPythonStageModel,
  createServerRackAssembly,
  createTaskPedestalModel,
  InteractiveHandle,
  ServerRackAssembly,
} from './models';
import { AssignmentItem, SubjectId } from '../types';

export type Scene3DMode = 'network' | 'linux' | 'python' | 'cybersecurity' | 'rack' | 'tasks';
export type CameraPreset = 'overview' | 'front' | 'top';

export interface RackBladeState {
  id: string;
  label: string;
  colorHex: number;
  healthy: boolean;
}

export interface NetworkSimulationState {
  firewallAllowed: boolean;
  vlanConfigured: boolean;
  packetRunId: number;
}

export interface PythonSimulationState {
  dictFixed: boolean;
  fileFixed: boolean;
  tryFixed: boolean;
  runId: number;
}

export interface CyberSimulationState {
  wafHardened: boolean;
  pkiHardened: boolean;
  mfaHardened: boolean;
  probeRunId: number;
}

interface Interactive3DCanvasProps {
  mode: Scene3DMode;
  isDark: boolean;
  selectedId: string | null;
  cameraPreset: CameraPreset;
  cameraPresetTrigger: number;
  explodeAmount: number; // 0 to 1
  networkState: NetworkSimulationState;
  linuxNodesState: Record<string, boolean>;
  pythonState: PythonSimulationState;
  cyberState: CyberSimulationState;
  rackBlades: RackBladeState[];
  assignments: AssignmentItem[];
  onSelectObject: (id: string | null) => void;
  onPacketResult?: (delivered: boolean) => void;
  onPythonResult?: (passed: boolean, failedAt?: string) => void;
  onCyberResult?: (blocked: boolean, blockedBy: string) => void;
}

// Module-level reusable math helpers (zero GC in render loop)
const _vec3 = new THREE.Vector3();
const _targetCam = new THREE.Vector3();
const _targetLook = new THREE.Vector3();
const _raycaster = new THREE.Raycaster();
const _pointer = new THREE.Vector2();

const SUBJECT_COLOR_HEX: Record<SubjectId, number> = {
  networking: 0x3b82f6,
  linux: 0x10b981,
  python: 0xeab308,
  cybersecurity: 0xf43f5e,
  cloud: 0x06b6d4,
  projects: 0x8b5cf6,
};

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function getCameraCoords(
  mode: Scene3DMode,
  preset: CameraPreset
): { pos: [number, number, number]; target: [number, number, number] } {
  if (mode === 'network') {
    if (preset === 'top') return { pos: [0, 12.5, 0.5], target: [0, 0.5, 0] };
    if (preset === 'front') return { pos: [0, 2.4, 9.8], target: [0, 0.7, 0] };
    return { pos: [0, 6.2, 9.6], target: [0, 0.6, 0] };
  }
  if (mode === 'linux') {
    if (preset === 'top') return { pos: [0, 11.5, 0.5], target: [0, 0.6, 0] };
    if (preset === 'front') return { pos: [0, 2.3, 8.8], target: [0, 0.7, 0] };
    return { pos: [0, 5.6, 8.8], target: [0, 0.7, 0] };
  }
  if (mode === 'python') {
    if (preset === 'top') return { pos: [0, 11.8, 0.5], target: [0, 0.6, 0] };
    if (preset === 'front') return { pos: [0, 2.3, 9.2], target: [0, 0.7, 0] };
    return { pos: [0, 5.4, 9.2], target: [0, 0.7, 0] };
  }
  if (mode === 'cybersecurity') {
    if (preset === 'top') return { pos: [0, 12.5, 0.5], target: [0, 0.7, 0] };
    if (preset === 'front') return { pos: [0, 2.4, 9.8], target: [0, 0.8, 0] };
    return { pos: [0, 5.8, 9.8], target: [0, 0.7, 0] };
  }
  if (mode === 'rack') {
    if (preset === 'top') return { pos: [0, 8.5, 3.2], target: [0, 2.0, 0] };
    if (preset === 'front') return { pos: [0, 2.2, 7.2], target: [0, 2.0, 0.4] };
    return { pos: [4.8, 3.3, 6.4], target: [0, 1.9, 0.3] };
  }
  // tasks
  if (preset === 'top') return { pos: [0, 11.5, 1.2], target: [0, 0.8, 0] };
  if (preset === 'front') return { pos: [0, 2.6, 9.2], target: [0, 0.9, 0] };
  return { pos: [5.2, 5.4, 8.2], target: [0, 0.8, 0] };
}

export const Interactive3DCanvas: React.FC<Interactive3DCanvasProps> = ({
  mode,
  isDark,
  selectedId,
  cameraPreset,
  cameraPresetTrigger,
  explodeAmount,
  networkState,
  linuxNodesState,
  pythonState,
  cyberState,
  rackBlades,
  assignments,
  onSelectObject,
  onPacketResult,
  onPythonResult,
  onCyberResult,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);

  // Store latest props in refs so WebGL scene never tears down on UI updates
  const propsRef = useRef({
    mode,
    isDark,
    selectedId,
    cameraPreset,
    explodeAmount,
    networkState,
    linuxNodesState,
    pythonState,
    cyberState,
    rackBlades,
    assignments,
    onSelectObject,
    onPacketResult,
    onPythonResult,
    onCyberResult,
  });
  propsRef.current = {
    mode,
    isDark,
    selectedId,
    cameraPreset,
    explodeAmount,
    networkState,
    linuxNodesState,
    pythonState,
    cyberState,
    rackBlades,
    assignments,
    onSelectObject,
    onPacketResult,
    onPythonResult,
    onCyberResult,
  };

  // Trigger camera transition smoothly when preset or mode changes
  const camTransitionRef = useRef<{ active: boolean; mode: Scene3DMode; preset: CameraPreset }>({
    active: true,
    mode,
    preset: cameraPreset,
  });

  useEffect(() => {
    camTransitionRef.current = {
      active: true,
      mode,
      preset: cameraPreset,
    };
  }, [mode, cameraPreset, cameraPresetTrigger]);

  // Animation state refs
  const packetAnimRef = useRef<{
    active: boolean;
    progress: number;
    lastRunId: number;
    reported: boolean;
  }>({
    active: false,
    progress: 0,
    lastRunId: 0,
    reported: false,
  });

  const pythonAnimRef = useRef<{
    active: boolean;
    progress: number;
    lastRunId: number;
    reported: boolean;
  }>({
    active: false,
    progress: 0,
    lastRunId: 0,
    reported: false,
  });

  const cyberAnimRef = useRef<{
    active: boolean;
    progress: number;
    lastRunId: number;
    reported: boolean;
  }>({
    active: false,
    progress: 0,
    lastRunId: 0,
    reported: false,
  });

  // Dynamic task pedestals rebuild flag
  const taskRebuildRef = useRef<string>('');

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 320);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const initBg = propsRef.current.isDark ? 0x0b0e14 : 0xeaf0f8;
    scene.background = new THREE.Color(initBg);
    scene.fog = new THREE.FogExp2(initBg, 0.032);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTexture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 120);
    const initCoords = getCameraCoords(propsRef.current.mode, propsRef.current.cameraPreset);
    camera.position.set(...initCoords.pos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.minDistance = 3.5;
    controls.maxDistance = 20;
    controls.maxPolarAngle = Math.PI / 2 - 0.06;
    controls.target.set(...initCoords.target);
    controls.update();

    const cancelCamTransition = () => {
      camTransitionRef.current.active = false;
    };
    controls.addEventListener('start', cancelCamTransition);

    // 3-Point Warm/Cool Lighting Rig
    const hemiLight = new THREE.HemisphereLight(0xcbd5e1, 0x1e293b, 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff3e0, 2.2);
    keyLight.position.set(7, 11, 7);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 35;
    const d = 8.5;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x60a5fa, 0.9);
    rimLight.position.set(-7, 5, -6);
    scene.add(rimLight);

    // Procedural Textures
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const darkFloorTex = createFloorGridTexture(maxAniso, true);
    const lightFloorTex = createFloorGridTexture(maxAniso, false);
    const metalRoughTex = createBrushedMetalRoughnessTexture(maxAniso);
    const shadowTex = createContactShadowTexture();

    const floorGeo = new THREE.PlaneGeometry(44, 44);
    const floorMat = new THREE.MeshStandardMaterial({
      map: propsRef.current.isDark ? darkFloorTex : lightFloorTex,
      roughness: 0.85,
      metalness: 0.1,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    // Selection ring highlight
    const selectRingGeo = new THREE.RingGeometry(0.95, 1.12, 32);
    const selectRingMat = new THREE.MeshBasicMaterial({
      color: 0x8b5cf6,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9,
    });
    const selectRing = new THREE.Mesh(selectRingGeo, selectRingMat);
    selectRing.rotation.x = -Math.PI / 2;
    selectRing.position.y = 0.03;
    selectRing.visible = false;
    scene.add(selectRing);

    // -------------------------------------------------------------
    // Scene Group 1: Network Topology Lab
    // -------------------------------------------------------------
    const networkGroup = new THREE.Group();
    scene.add(networkGroup);

    const netDefs: Array<{
      id: string;
      kind: 'workstation' | 'switch' | 'router' | 'firewall' | 'cloud';
      pos: [number, number, number];
    }> = [
      { id: 'net-workstation', kind: 'workstation', pos: [-5.2, 0, 1.2] },
      { id: 'net-switch', kind: 'switch', pos: [-2.6, 0, -0.6] },
      { id: 'net-router', kind: 'router', pos: [0, 0, 0.8] },
      { id: 'net-firewall', kind: 'firewall', pos: [2.7, 0, -0.5] },
      { id: 'net-cloud', kind: 'cloud', pos: [5.3, 0, 0.9] },
    ];

    const netNodes: Record<string, InteractiveHandle> = {};
    const netHitMeshes: THREE.Mesh[] = [];

    for (const def of netDefs) {
      const handle = createNetworkNodeModel(def.kind, def.id, metalRoughTex, shadowTex);
      handle.group.position.set(...def.pos);
      networkGroup.add(handle.group);
      netNodes[def.id] = handle;
      netHitMeshes.push(handle.hitMesh);
    }

    // Build curved 3D fiber links between consecutive network nodes
    const linkPoints = [
      new THREE.Vector3(-5.2, 0.35, 1.2),
      new THREE.Vector3(-3.9, 0.55, 0.3),
      new THREE.Vector3(-2.6, 0.35, -0.6),
      new THREE.Vector3(-1.3, 0.55, 0.1),
      new THREE.Vector3(0, 0.35, 0.8),
      new THREE.Vector3(1.35, 0.55, 0.15),
      new THREE.Vector3(2.7, 0.35, -0.5),
      new THREE.Vector3(4.0, 0.6, 0.2),
      new THREE.Vector3(5.3, 0.45, 0.9),
    ];
    const packetCurve = new THREE.CatmullRomCurve3(linkPoints);
    const cableGeo = new THREE.TubeGeometry(packetCurve, 72, 0.055, 10, false);
    const cableMat = new THREE.MeshStandardMaterial({
      color: 0x3b82f6,
      emissive: 0x1d4ed8,
      emissiveIntensity: 0.45,
      roughness: 0.35,
      metalness: 0.5,
    });
    const cableMesh = new THREE.Mesh(cableGeo, cableMat);
    networkGroup.add(cableMesh);

    const packetMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x38bdf8,
      emissiveIntensity: 2.0,
      roughness: 0.15,
    });
    const packetMesh = new THREE.Mesh(new THREE.SphereGeometry(0.19, 16, 16), packetMat);
    packetMesh.visible = false;
    networkGroup.add(packetMesh);

    // -------------------------------------------------------------
    // Scene Group 2: Cloud & Linux Server Rack
    // -------------------------------------------------------------
    const rackGroup = new THREE.Group();
    scene.add(rackGroup);

    const rackAssembly: ServerRackAssembly = createServerRackAssembly(
      propsRef.current.rackBlades.map((b) => ({ id: b.id, colorHex: b.colorHex })),
      metalRoughTex,
      shadowTex
    );
    rackGroup.add(rackAssembly.root);
    const rackHitMeshes: THREE.Mesh[] = rackAssembly.blades.map((b) => b.hitMesh);

    // -------------------------------------------------------------
    // Scene Group 3: Active Nexvory Tasks in 3D
    // -------------------------------------------------------------
    const tasksGroup = new THREE.Group();
    scene.add(tasksGroup);
    let taskHandles: Record<string, InteractiveHandle> = {};
    let taskHitMeshes: THREE.Mesh[] = [];

    const rebuildTaskPedestals = (list: AssignmentItem[]) => {
      while (tasksGroup.children.length > 0) {
        const child = tasksGroup.children[0];
        tasksGroup.remove(child);
      }
      Object.values(taskHandles).forEach((h) => {
        h.group.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            (obj as THREE.Mesh).geometry.dispose();
          }
        });
        h.extraMaterials.forEach((m) => m.dispose());
      });
      taskHandles = {};
      taskHitMeshes = [];

      const shown = list.slice(0, 8);
      const cols = Math.min(4, Math.max(1, shown.length));
      const rows = Math.ceil(shown.length / 4);

      shown.forEach((item, idx) => {
        const col = idx % 4;
        const row = Math.floor(idx / 4);
        const x = (col - (cols - 1) / 2) * 2.55;
        const z = (row - (rows - 1) / 2) * 2.85;
        const handle = createTaskPedestalModel(
          item.id,
          SUBJECT_COLOR_HEX[item.subject],
          item.completed,
          metalRoughTex,
          shadowTex
        );
        handle.group.position.set(x, 0, z);
        tasksGroup.add(handle.group);
        taskHandles[item.id] = handle;
        taskHitMeshes.push(handle.hitMesh);
      });
    };

    rebuildTaskPedestals(propsRef.current.assignments);
    taskRebuildRef.current = propsRef.current.assignments
      .slice(0, 8)
      .map((a) => `${a.id}:${a.completed ? 1 : 0}`)
      .join('|');

    // -------------------------------------------------------------
    // Scene Group 4: Linux Permissions & Process Vault
    // -------------------------------------------------------------
    const linuxGroup = new THREE.Group();
    scene.add(linuxGroup);

    const linuxDefs: Array<{ id: string; colorHex: number; pos: [number, number, number] }> = [
      { id: 'linux-secrets', colorHex: 0x10b981, pos: [-4.2, 0, 0.4] },
      { id: 'linux-deploy', colorHex: 0x06b6d4, pos: [-1.4, 0, -0.6] },
      { id: 'linux-shadow', colorHex: 0x8b5cf6, pos: [1.4, 0, -0.6] },
      { id: 'linux-service', colorHex: 0x3b82f6, pos: [4.2, 0, 0.4] },
    ];
    const linuxNodes: Record<string, InteractiveHandle> = {};
    const linuxHitMeshes: THREE.Mesh[] = [];

    for (const def of linuxDefs) {
      const handle = createLinuxNodeModel(
        def.id,
        def.colorHex,
        Boolean(propsRef.current.linuxNodesState[def.id]),
        metalRoughTex,
        shadowTex
      );
      handle.group.position.set(...def.pos);
      linuxGroup.add(handle.group);
      linuxNodes[def.id] = handle;
      linuxHitMeshes.push(handle.hitMesh);
    }

    const linuxCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-4.2, 0.16, 0.4),
      new THREE.Vector3(-1.4, 0.16, -0.6),
      new THREE.Vector3(1.4, 0.16, -0.6),
      new THREE.Vector3(4.2, 0.16, 0.4),
    ]);
    const linuxBusMesh = new THREE.Mesh(
      new THREE.TubeGeometry(linuxCurve, 48, 0.05, 10, false),
      new THREE.MeshStandardMaterial({
        color: 0x10b981,
        emissive: 0x059669,
        emissiveIntensity: 0.35,
        roughness: 0.35,
        metalness: 0.6,
      })
    );
    linuxGroup.add(linuxBusMesh);

    // -------------------------------------------------------------
    // Scene Group 5: Python Execution Pipeline Lab
    // -------------------------------------------------------------
    const pythonGroup = new THREE.Group();
    scene.add(pythonGroup);

    const pyDefs: Array<{
      id: string;
      kind: 'source' | 'dict' | 'file' | 'tryexcept';
      pos: [number, number, number];
    }> = [
      { id: 'py-source', kind: 'source', pos: [-4.5, 0, 0] },
      { id: 'py-dict', kind: 'dict', pos: [-1.5, 0, 0] },
      { id: 'py-file', kind: 'file', pos: [1.5, 0, 0] },
      { id: 'py-tryexcept', kind: 'tryexcept', pos: [4.5, 0, 0] },
    ];
    const pyNodes: Record<string, InteractiveHandle> = {};
    const pyHitMeshes: THREE.Mesh[] = [];

    for (const def of pyDefs) {
      const fixed =
        def.kind === 'source'
          ? true
          : def.kind === 'dict'
            ? propsRef.current.pythonState.dictFixed
            : def.kind === 'file'
              ? propsRef.current.pythonState.fileFixed
              : propsRef.current.pythonState.tryFixed;
      const handle = createPythonStageModel(
        def.kind,
        def.id,
        fixed,
        metalRoughTex,
        shadowTex
      );
      handle.group.position.set(...def.pos);
      pythonGroup.add(handle.group);
      pyNodes[def.id] = handle;
      pyHitMeshes.push(handle.hitMesh);
    }

    const pythonCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-4.5, 0.58, 0),
      new THREE.Vector3(-1.5, 0.58, 0),
      new THREE.Vector3(1.5, 0.58, 0),
      new THREE.Vector3(4.5, 0.58, 0),
    ]);
    const pythonRailMesh = new THREE.Mesh(
      new THREE.TubeGeometry(pythonCurve, 48, 0.055, 10, false),
      new THREE.MeshStandardMaterial({
        color: 0xeab308,
        emissive: 0xca8a04,
        emissiveIntensity: 0.35,
        roughness: 0.32,
        metalness: 0.55,
      })
    );
    pythonGroup.add(pythonRailMesh);

    const pyTokenMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xfacc15,
      emissiveIntensity: 1.9,
      roughness: 0.15,
    });
    const pyTokenMesh = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 16), pyTokenMat);
    pyTokenMesh.visible = false;
    pythonGroup.add(pyTokenMesh);

    // -------------------------------------------------------------
    // Scene Group 6: Cybersecurity Zero-Trust Perimeter
    // -------------------------------------------------------------
    const cyberGroup = new THREE.Group();
    scene.add(cyberGroup);

    const cyberDefs: Array<{
      id: string;
      kind: 'probe' | 'waf' | 'pki' | 'mfa' | 'vault';
      pos: [number, number, number];
    }> = [
      { id: 'cyber-probe', kind: 'probe', pos: [-5.0, 0, 0] },
      { id: 'cyber-waf', kind: 'waf', pos: [-2.5, 0, 0] },
      { id: 'cyber-pki', kind: 'pki', pos: [0, 0, 0] },
      { id: 'cyber-mfa', kind: 'mfa', pos: [2.5, 0, 0] },
      { id: 'cyber-vault', kind: 'vault', pos: [5.0, 0, 0] },
    ];
    const cyberNodes: Record<string, InteractiveHandle> = {};
    const cyberHitMeshes: THREE.Mesh[] = [];

    for (const def of cyberDefs) {
      const hardened =
        def.kind === 'waf'
          ? propsRef.current.cyberState.wafHardened
          : def.kind === 'pki'
            ? propsRef.current.cyberState.pkiHardened
            : def.kind === 'mfa'
              ? propsRef.current.cyberState.mfaHardened
              : def.kind === 'vault';
      const handle = createCyberShieldModel(
        def.kind,
        def.id,
        hardened,
        metalRoughTex,
        shadowTex
      );
      handle.group.position.set(...def.pos);
      cyberGroup.add(handle.group);
      cyberNodes[def.id] = handle;
      cyberHitMeshes.push(handle.hitMesh);
    }

    const cyberCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-4.5, 0.68, 0),
      new THREE.Vector3(-2.5, 0.68, 0),
      new THREE.Vector3(0, 0.68, 0),
      new THREE.Vector3(2.5, 0.68, 0),
      new THREE.Vector3(4.4, 0.68, 0),
    ]);
    const cyberBeamRail = new THREE.Mesh(
      new THREE.TubeGeometry(cyberCurve, 54, 0.045, 10, false),
      new THREE.MeshStandardMaterial({
        color: 0x8b5cf6,
        emissive: 0x6d28d9,
        emissiveIntensity: 0.35,
        roughness: 0.35,
        metalness: 0.5,
      })
    );
    cyberGroup.add(cyberBeamRail);

    const probeMat = new THREE.MeshStandardMaterial({
      color: 0xf43f5e,
      emissive: 0xf43f5e,
      emissiveIntensity: 2.0,
      roughness: 0.15,
    });
    const cyberProbeMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.19, 0), probeMat);
    cyberProbeMesh.visible = false;
    cyberGroup.add(cyberProbeMesh);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Raycasting Setup (layer 1 hit proxies only)
    _raycaster.layers.set(1);
    let lastHoverCheck = 0;

    const getInteractiveTargets = () => {
      const m = propsRef.current.mode;
      if (m === 'network') return netHitMeshes;
      if (m === 'linux') return linuxHitMeshes;
      if (m === 'python') return pyHitMeshes;
      if (m === 'cybersecurity') return cyberHitMeshes;
      if (m === 'rack') return rackHitMeshes;
      return taskHitMeshes;
    };

    const updatePointer = (ev: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      _pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      _pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
    };

    let pointerDownPos = { x: 0, y: 0 };
    const onPointerDown = (ev: PointerEvent) => {
      pointerDownPos = { x: ev.clientX, y: ev.clientY };
    };

    const onPointerUp = (ev: PointerEvent) => {
      const dist = Math.hypot(ev.clientX - pointerDownPos.x, ev.clientY - pointerDownPos.y);
      if (dist > 6) return; // Was an orbit drag, not a click
      updatePointer(ev);
      _raycaster.setFromCamera(_pointer, camera);
      const hits = _raycaster.intersectObjects(getInteractiveTargets(), false);
      if (hits.length > 0) {
        const id = hits[0].object.userData?.interactiveId as string | undefined;
        propsRef.current.onSelectObject(id ?? null);
      } else {
        propsRef.current.onSelectObject(null);
      }
    };

    const onPointerMove = (ev: PointerEvent) => {
      const now = performance.now();
      if (now - lastHoverCheck < 50) return;
      lastHoverCheck = now;
      updatePointer(ev);
      _raycaster.setFromCamera(_pointer, camera);
      const hits = _raycaster.intersectObjects(getInteractiveTargets(), false);
      renderer.domElement.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointermove', onPointerMove);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    // ResizeObserver for crisp layout transitions
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(entry.contentRect.width, 320);
        const h = Math.max(entry.contentRect.height, 320);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    resizeObserver.observe(container);

    // Animation Loop with Clock + Software-WebGL Pacing
    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;
    let prevThemeDark = propsRef.current.isDark;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const tick = () => {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.1);
      const elapsed = clock.getElapsedTime();
      const current = propsRef.current;

      // Sync theme background & floor if toggled
      if (current.isDark !== prevThemeDark) {
        prevThemeDark = current.isDark;
        const nextBg = current.isDark ? 0x0b0e14 : 0xeaf0f8;
        (scene.background as THREE.Color).setHex(nextBg);
        if (scene.fog instanceof THREE.FogExp2) {
          scene.fog.color.setHex(nextBg);
        }
        floorMat.map = current.isDark ? darkFloorTex : lightFloorTex;
        floorMat.needsUpdate = true;
      }

      // Toggle visible scene group
      networkGroup.visible = current.mode === 'network';
      linuxGroup.visible = current.mode === 'linux';
      pythonGroup.visible = current.mode === 'python';
      cyberGroup.visible = current.mode === 'cybersecurity';
      rackGroup.visible = current.mode === 'rack';
      tasksGroup.visible = current.mode === 'tasks';

      // Rebuild tasks if assignment completion/order changed
      const sig = current.assignments
        .slice(0, 8)
        .map((a) => `${a.id}:${a.completed ? 1 : 0}`)
        .join('|');
      if (sig !== taskRebuildRef.current) {
        taskRebuildRef.current = sig;
        rebuildTaskPedestals(current.assignments);
      }

      // Smooth exponential camera preset transition
      if (camTransitionRef.current.active) {
        const coords = getCameraCoords(
          camTransitionRef.current.mode,
          camTransitionRef.current.preset
        );
        _targetCam.set(...coords.pos);
        _targetLook.set(...coords.target);
        camera.position.x = THREE.MathUtils.damp(camera.position.x, _targetCam.x, 5, delta);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _targetCam.y, 5, delta);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _targetCam.z, 5, delta);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, _targetLook.x, 5, delta);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, _targetLook.y, 5, delta);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, _targetLook.z, 5, delta);
        if (
          camera.position.distanceTo(_targetCam) < 0.03 &&
          controls.target.distanceTo(_targetLook) < 0.03
        ) {
          camTransitionRef.current.active = false;
        }
      }

      // Network scene LEDs & animated packet traversal
      if (current.mode === 'network') {
        const fwLed = netNodes['net-firewall']?.statusLed;
        if (fwLed) {
          const mat = fwLed.material as THREE.MeshStandardMaterial;
          const color = current.networkState.firewallAllowed ? 0x22c55e : 0xef4444;
          mat.color.setHex(color);
          mat.emissive.setHex(color);
        }
        const swLed = netNodes['net-switch']?.statusLed;
        if (swLed) {
          const mat = swLed.material as THREE.MeshStandardMaterial;
          const color = current.networkState.vlanConfigured ? 0x22c55e : 0xf59e0b;
          mat.color.setHex(color);
          mat.emissive.setHex(color);
        }

        if (current.networkState.packetRunId === 0) {
          packetAnimRef.current = { active: false, progress: 0, lastRunId: 0, reported: false };
          packetMesh.visible = false;
        } else if (current.networkState.packetRunId !== packetAnimRef.current.lastRunId) {
          packetAnimRef.current = {
            active: true,
            progress: 0,
            lastRunId: current.networkState.packetRunId,
            reported: false,
          };
        }

        if (packetAnimRef.current.active) {
          packetMesh.visible = true;
          packetAnimRef.current.progress += delta * 0.42;
          const canPassVlan = current.networkState.vlanConfigured;
          const canPassFw = current.networkState.firewallAllowed;
          const maxT = !canPassVlan ? 0.27 : !canPassFw ? 0.74 : 1.0;

          if (packetAnimRef.current.progress >= maxT) {
            packetAnimRef.current.progress = maxT;
            const blocked = maxT < 1.0;
            packetMat.color.setHex(blocked ? 0xef4444 : 0x22c55e);
            packetMat.emissive.setHex(blocked ? 0xef4444 : 0x22c55e);
            if (!packetAnimRef.current.reported) {
              packetAnimRef.current.reported = true;
              current.onPacketResult?.(!blocked);
            }
            packetAnimRef.current.active = false;
          } else {
            packetMat.color.setHex(0x38bdf8);
            packetMat.emissive.setHex(0x38bdf8);
          }

          packetCurve.getPointAt(packetAnimRef.current.progress, _vec3);
          packetMesh.position.copy(_vec3);
        }
      }

      // Linux scene status crystals
      if (current.mode === 'linux') {
        Object.entries(linuxNodes).forEach(([id, handle], idx) => {
          const secured = Boolean(current.linuxNodesState[id]);
          if (handle.statusLed) {
            const mat = handle.statusLed.material as THREE.MeshStandardMaterial;
            const c = secured ? 0x22c55e : 0xef4444;
            mat.color.setHex(c);
            mat.emissive.setHex(c);
            handle.statusLed.rotation.y = elapsed * (secured ? 1.0 : 2.2) + idx;
            handle.statusLed.position.y = 1.62 + Math.sin(elapsed * 2 + idx) * 0.04;
          }
        });
      }

      // Python execution pipeline LEDs & token run
      if (current.mode === 'python') {
        const pyStatus: Record<string, boolean> = {
          'py-source': true,
          'py-dict': current.pythonState.dictFixed,
          'py-file': current.pythonState.fileFixed,
          'py-tryexcept': current.pythonState.tryFixed,
        };
        Object.entries(pyNodes).forEach(([id, handle]) => {
          const ok = Boolean(pyStatus[id]);
          if (handle.statusLed) {
            const mat = handle.statusLed.material as THREE.MeshStandardMaterial;
            const c = ok ? 0x22c55e : 0xf59e0b;
            mat.color.setHex(c);
            mat.emissive.setHex(c);
          }
        });

        if (current.pythonState.runId === 0) {
          pythonAnimRef.current = { active: false, progress: 0, lastRunId: 0, reported: false };
          pyTokenMesh.visible = false;
        } else if (current.pythonState.runId !== pythonAnimRef.current.lastRunId) {
          pythonAnimRef.current = {
            active: true,
            progress: 0,
            lastRunId: current.pythonState.runId,
            reported: false,
          };
        }

        if (pythonAnimRef.current.active) {
          pyTokenMesh.visible = true;
          pythonAnimRef.current.progress += delta * 0.45;
          let maxT = 1.0;
          let failedAt: string | undefined;
          if (!current.pythonState.dictFixed) {
            maxT = 0.34;
            failedAt = 'KeyError on Dictionary Lookup (py-dict)';
          } else if (!current.pythonState.fileFixed) {
            maxT = 0.67;
            failedAt = 'Unclosed File Handle Leak (py-file)';
          } else if (!current.pythonState.tryFixed) {
            maxT = 0.96;
            failedAt = 'Unhandled Runtime Exception (py-tryexcept)';
          }

          if (pythonAnimRef.current.progress >= maxT) {
            pythonAnimRef.current.progress = maxT;
            const passed = maxT === 1.0;
            pyTokenMat.color.setHex(passed ? 0x22c55e : 0xef4444);
            pyTokenMat.emissive.setHex(passed ? 0x22c55e : 0xef4444);
            if (!pythonAnimRef.current.reported) {
              pythonAnimRef.current.reported = true;
              current.onPythonResult?.(passed, failedAt);
            }
            pythonAnimRef.current.active = false;
          } else {
            pyTokenMat.color.setHex(0xfacc15);
            pyTokenMat.emissive.setHex(0xfacc15);
          }

          pythonCurve.getPointAt(pythonAnimRef.current.progress, _vec3);
          pyTokenMesh.position.copy(_vec3);
        }
      }

      // Cybersecurity shield perimeter & pentest probe
      if (current.mode === 'cybersecurity') {
        const cyberHardened: Record<string, boolean> = {
          'cyber-waf': current.cyberState.wafHardened,
          'cyber-pki': current.cyberState.pkiHardened,
          'cyber-mfa': current.cyberState.mfaHardened,
        };
        Object.entries(cyberHardened).forEach(([id, hardened]) => {
          const handle = cyberNodes[id];
          if (!handle) return;
          if (handle.statusLed) {
            const mat = handle.statusLed.material as THREE.MeshStandardMaterial;
            const c = hardened ? 0x22c55e : 0xf59e0b;
            mat.color.setHex(c);
            mat.emissive.setHex(c);
          }
          if (handle.accentMesh) {
            const glassMat = handle.accentMesh.material as THREE.MeshPhysicalMaterial;
            glassMat.color.setHex(hardened ? 0x10b981 : 0xf43f5e);
            glassMat.emissive.setHex(hardened ? 0x059669 : 0xe11d48);
          }
        });

        if (current.cyberState.probeRunId === 0) {
          cyberAnimRef.current = { active: false, progress: 0, lastRunId: 0, reported: false };
          cyberProbeMesh.visible = false;
        } else if (current.cyberState.probeRunId !== cyberAnimRef.current.lastRunId) {
          cyberAnimRef.current = {
            active: true,
            progress: 0,
            lastRunId: current.cyberState.probeRunId,
            reported: false,
          };
        }

        if (cyberAnimRef.current.active) {
          cyberProbeMesh.visible = true;
          cyberProbeMesh.rotation.y = elapsed * 4;
          cyberAnimRef.current.progress += delta * 0.44;

          let maxT = 1.0;
          let blockedBy = 'None — Core DB Vault breached';
          if (current.cyberState.wafHardened) {
            maxT = 0.22;
            blockedBy = 'WAF Parameterized SQL Filter';
          } else if (current.cyberState.pkiHardened) {
            maxT = 0.5;
            blockedBy = 'TLS 1.3 Certificate Pinning Gate';
          } else if (current.cyberState.mfaHardened) {
            maxT = 0.78;
            blockedBy = 'Hardware TOTP MFA Challenge Gate';
          }

          if (cyberAnimRef.current.progress >= maxT) {
            cyberAnimRef.current.progress = maxT;
            const blocked = maxT < 1.0;
            probeMat.color.setHex(blocked ? 0x22c55e : 0xf43f5e);
            probeMat.emissive.setHex(blocked ? 0x22c55e : 0xf43f5e);
            if (!cyberAnimRef.current.reported) {
              cyberAnimRef.current.reported = true;
              current.onCyberResult?.(blocked, blockedBy);
            }
            cyberAnimRef.current.active = false;
          } else {
            probeMat.color.setHex(0xf43f5e);
            probeMat.emissive.setHex(0xf43f5e);
          }

          cyberCurve.getPointAt(cyberAnimRef.current.progress, _vec3);
          cyberProbeMesh.position.copy(_vec3);
        }
      }

      // Server rack exploded-view damping + spinning top cooling fans
      if (current.mode === 'rack') {
        rackAssembly.fans.forEach((fan) => {
          fan.rotation.y += delta * 6.5;
        });

        rackAssembly.blades.forEach((blade, idx) => {
          const stateItem = current.rackBlades[idx];
          const isSelected = current.selectedId === blade.id;
          const targetZ =
            blade.baseZ +
            current.explodeAmount * (0.4 + idx * 0.48) +
            (isSelected ? 0.45 : 0);
          blade.group.position.z = THREE.MathUtils.damp(blade.group.position.z, targetZ, 7, delta);
          if (stateItem) {
            const ledMat = blade.statusLed.material as THREE.MeshStandardMaterial;
            const c = stateItem.healthy ? 0x22c55e : 0xef4444;
            ledMat.color.setHex(c);
            ledMat.emissive.setHex(c);
          }
        });
      }

      // Task pedestal polyhedron gentle float/spin
      if (current.mode === 'tasks') {
        Object.entries(taskHandles).forEach(([id, handle], idx) => {
          if (handle.statusLed) {
            handle.statusLed.rotation.y = elapsed * 0.9 + idx;
            handle.statusLed.position.y = 1.32 + Math.sin(elapsed * 2 + idx) * 0.05;
          }
          if (current.selectedId === id) {
            selectRing.position.set(handle.group.position.x, 0.03, handle.group.position.z);
          }
        });
      }

      // Update selection ring placement
      if (!current.selectedId) {
        selectRing.visible = false;
      } else if (current.mode === 'network' && netNodes[current.selectedId]) {
        const pos = netNodes[current.selectedId].group.position;
        selectRing.position.set(pos.x, 0.03, pos.z);
        selectRing.visible = true;
      } else if (current.mode === 'linux' && linuxNodes[current.selectedId]) {
        const pos = linuxNodes[current.selectedId].group.position;
        selectRing.position.set(pos.x, 0.03, pos.z);
        selectRing.visible = true;
      } else if (current.mode === 'python' && pyNodes[current.selectedId]) {
        const pos = pyNodes[current.selectedId].group.position;
        selectRing.position.set(pos.x, 0.03, pos.z);
        selectRing.visible = true;
      } else if (current.mode === 'cybersecurity' && cyberNodes[current.selectedId]) {
        const pos = cyberNodes[current.selectedId].group.position;
        selectRing.position.set(pos.x, 0.03, pos.z);
        selectRing.visible = true;
      } else if (current.mode === 'tasks' && taskHandles[current.selectedId]) {
        const pos = taskHandles[current.selectedId].group.position;
        selectRing.position.set(pos.x, 0.03, pos.z);
        selectRing.visible = true;
      } else {
        selectRing.visible = false;
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', cancelCamTransition);
      controls.dispose();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);

      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry.dispose();
          if (Array.isArray(m.material)) {
            m.material.forEach((mat) => mat.dispose());
          } else {
            m.material.dispose();
          }
        }
      });
      darkFloorTex.dispose();
      lightFloorTex.dispose();
      metalRoughTex.dispose();
      shadowTex.dispose();
      envTexture.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div className="relative w-full h-full min-h-[540px] rounded-xl overflow-hidden border border-slate-200 dark:border-zinc-800 bg-[#0B0E14]">
      {/* Dedicated isolated WebGL canvas container */}
      <div ref={mountRef} className="w-full h-full" />

      {contextLost && (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-950/90 text-white p-6 text-center z-20">
          <div className="max-w-sm space-y-2">
            <h2 className="text-lg font-bold">3D Graphics Context Paused</h2>
            <p className="text-xs text-slate-300">
              WebGL context was temporarily suspended by the browser. Reloading restores the 3D scene automatically.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
