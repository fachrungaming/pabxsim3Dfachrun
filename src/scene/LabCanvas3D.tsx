import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CABLE_COLOR_HEX, HARDWARE_DEVICES } from '../data/hardwareCatalog';
import { findCablePath, isDevicePowered, isPhoneRegistered, usePbxStore } from '../store/usePbxStore';
import type { CameraPresetId } from '../types/pbx';
import {
  buildFirstPersonLeftEarHandset,
  buildHardwareDeviceRig,
  buildLabRoomEnvironment,
  createDynamicCoiledCordMesh,
  drawLaptopAttendantScreen,
  drawLaptopBillingScreen,
  drawLaptopWbmScreen,
  drawOpenStage15TLcd,
  updateDynamicCoiledCordMesh,
  type DeviceMeshRig,
} from './labModels';

const LCD_DAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
const LCD_MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

function formatPhoneClockOpenStage(d: Date): { timeStr: string; dateStr: string } {
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const sep = d.getSeconds() % 2 === 0 ? ':' : ' ';
  const dayName = LCD_DAYS[d.getDay()];
  const dayNum = d.getDate();
  const monthName = LCD_MONTHS[d.getMonth()];
  const yy = String(d.getFullYear()).slice(-2);
  return {
    timeStr: `${hh}${sep}${mm}`,
    dateStr: `${dayName} ${dayNum} ${monthName} ${yy}`,
  };
}

interface ProjectedLabel {
  id: string;
  shortName: string;
  x: number;
  y: number;
  visible: boolean;
  powered: boolean;
  selected: boolean;
  ringing: boolean;
  registered?: boolean;
}

const CAMERA_PRESETS: Record<CameraPresetId, { pos: [number, number, number]; target: [number, number, number] }> = {
  isometric: { pos: [0.6, 8.8, 12.2], target: [0.0, 1.1, 0.2] },
  'room-overview': { pos: [11.5, 8.2, 11.8], target: [-0.4, 1.3, -0.3] },
  'top-down': { pos: [0.0, 17.5, 0.8], target: [0.0, 0.8, 0.2] },
  'pabx-rack': { pos: [-3.4, 2.2, 1.8], target: [-3.4, 1.6, -3.4] },
  'mdf-analog': { pos: [5.4, 2.2, -0.4], target: [5.4, 1.7, -4.3] },
  'pc-maintenance': { pos: [-4.6, 2.0, 3.0], target: [-4.6, 1.5, 0.5] },
  'pc-operator': { pos: [-0.8, 2.0, 3.0], target: [-0.8, 1.5, 0.5] },
  'pc-billing': { pos: [3.0, 2.0, 3.0], target: [3.0, 1.5, 0.5] },
  'ip-phone': { pos: [-2.8, 2.35, 6.2], target: [-2.8, 1.05, 3.65] },
};

// Pre-allocated math helpers (zero GC inside animation loop)
const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _camGoalPos = new THREE.Vector3();
const _camGoalTarget = new THREE.Vector3();
const _cordStart = new THREE.Vector3();
const _cordEnd = new THREE.Vector3();

function getDeviceFocusView(deviceId: string): { pos: [number, number, number]; target: [number, number, number] } | null {
  const dev = HARDWARE_DEVICES.find((d) => d.id === deviceId);
  if (!dev) return null;
  const [x, y, z] = dev.position;

  switch (dev.category) {
    case 'workstation-pc':
      return {
        pos: [x, y + 1.05, z + 2.05],
        target: [x, y + 0.42, z - 0.12],
      };
    case 'endpoint-phone':
      return {
        pos: [x + 0.12, y + 0.84, z + 1.04],
        target: [x + 0.08, y + 0.19, z - 0.08],
      };
    case 'core-pabx':
      return {
        pos: [x + 0.25, y + 0.35, z + 3.0],
        target: [x, y + 0.05, z],
      };
    case 'network-switch':
      return {
        pos: [x + 0.2, y + 0.35, z + 2.9],
        target: [x, y + 0.05, z],
      };
    case 'provider-trunk':
      return {
        pos: [x + (x < 0 ? 0.35 : 0), y + 0.25, z + 2.85],
        target: [x, y, z],
      };
    case 'passive-mdf':
      return {
        pos: [x, y + 0.28, z + 2.9],
        target: [x, y + 0.05, z],
      };
    default:
      return {
        pos: [x, y + 1.0, z + 3.0],
        target: [x, y, z],
      };
  }
}

function detectSoftwareGl(): boolean {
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

export const LabCanvas3D: React.FC = () => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const focusDeviceRef = useRef<((deviceId: string) => void) | null>(null);
  const [labels, setLabels] = useState<ProjectedLabel[]>([]);
  const [webglError, setWebglError] = useState<string | null>(null);

  const show3dLabels = usePbxStore((s) => s.show3dLabels);
  const vrMode = usePbxStore((s) => s.vrMode);
  const selectDevice = usePbxStore((s) => s.selectDevice);
  const selectedDeviceId = usePbxStore((s) => s.selectedDeviceId);
  const phones = usePbxStore((s) => s.phones);
  const togglePhoneOffHook = usePbxStore((s) => s.togglePhoneOffHook);

  const activeOffHookPhone = phones.find((p) => p.offHook);
  const selectedPhone = phones.find((p) => p.deviceId === selectedDeviceId);
  const hudPhone = activeOffHookPhone || selectedPhone;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError('WebGL tidak tersedia pada perangkat ini.');
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth || 800, container.clientHeight || 600);
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b1120);
    scene.fog = new THREE.FogExp2(0x0b1120, 0.022);

    // Mandatory studio environment reflection
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(
      46,
      (container.clientWidth || 800) / (container.clientHeight || 600),
      0.05,
      90
    );
    camera.position.set(...CAMERA_PRESETS.isometric.pos);
    scene.add(camera);

    // First-person left-ear OpenStage 15 T handset + live stretched coiled cord to desk phone base
    const { root: fpHandset, cordAnchor: fpCordAnchor } = buildFirstPersonLeftEarHandset();
    camera.add(fpHandset);
    const liveHandsetCord = createDynamicCoiledCordMesh();
    scene.add(liveHandsetCord);
    let handsetLiftT = 0;
    let lastOffHookDeviceId: string | null = null;
    let activeCordDeviceId: string | null = null;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.maxPolarAngle = Math.PI / 2 - 0.04;
    controls.minDistance = 0.85;
    controls.maxDistance = 24.0;
    controls.target.set(...CAMERA_PRESETS.isometric.target);
    controls.update();

    // Balanced 3-Point Studio Lighting Rig
    const hemiLight = new THREE.HemisphereLight(0xcbd5e1, 0x0f172a, 0.9);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff4e6, 1.55);
    keyLight.position.set(7.5, 12.5, 8.5);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.left = -12;
      keyLight.shadow.camera.right = 12;
      keyLight.shadow.camera.top = 10;
      keyLight.shadow.camera.bottom = -10;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.55);
    rimLight.position.set(-9, 6, -8);
    scene.add(rimLight);

    // Build Room & All 16 Hardware Device Rigs
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    buildLabRoomEnvironment(scene, maxAniso);

    const rigs = new Map<string, DeviceMeshRig>();
    const hitBoxes: THREE.Object3D[] = [];
    const portWorldPositions = new Map<string, THREE.Vector3>();

    HARDWARE_DEVICES.forEach((dev) => {
      const rig = buildHardwareDeviceRig(dev, maxAniso);
      scene.add(rig.group);
      rig.group.updateMatrixWorld(true);
      rigs.set(dev.id, rig);
      hitBoxes.push(rig.hitBox);

      rig.portAnchors.forEach((localPos, portId) => {
        const worldPos = localPos.clone().applyMatrix4(rig.group.matrixWorld);
        portWorldPositions.set(portId, worldPos);
      });
    });

    // Cable & Packet Groups
    const cablesGroup = new THREE.Group();
    scene.add(cablesGroup);
    const cableCurves = new Map<string, THREE.CatmullRomCurve3>();

    const packetsGroup = new THREE.Group();
    scene.add(packetsGroup);
    const packetPool: THREE.Mesh[] = [];
    const packetGeo = new THREE.SphereGeometry(0.085, 10, 10);
    for (let i = 0; i < 48; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: 0x22d3ee });
      const m = new THREE.Mesh(packetGeo, mat);
      m.visible = false;
      packetsGroup.add(m);
      packetPool.push(m);
    }

    let lastCableSig = '';
    const rebuildCables = () => {
      const cables = usePbxStore.getState().cables;
      const sig = cables.map((c) => `${c.id}:${c.fromPortId}:${c.toPortId}:${c.color}`).join('|');
      if (sig === lastCableSig) return;
      lastCableSig = sig;

      // Clear previous cables
      while (cablesGroup.children.length > 0) {
        const child = cablesGroup.children.pop() as THREE.Mesh;
        child.geometry.dispose();
        (child.material as THREE.Material).dispose();
      }
      cableCurves.clear();

      cables.forEach((c, idx) => {
        const pA = portWorldPositions.get(c.fromPortId);
        const pB = portWorldPositions.get(c.toPortId);
        if (!pA || !pB) return;

        // Clean architectural cable routing with gentle sag/arc
        const mid1 = pA.clone().lerp(pB, 0.28);
        const mid2 = pA.clone().lerp(pB, 0.72);
        const isRackToRack = pA.z < -2.0 && pB.z < -2.0;
        const arcOffset = ((idx % 5) - 2) * 0.08;
        if (isRackToRack) {
          mid1.y = Math.max(mid1.y, 2.95) + arcOffset;
          mid2.y = Math.max(mid2.y, 2.95) + arcOffset;
        } else {
          mid1.y = 0.25 + (idx % 4) * 0.04;
          mid2.y = 0.25 + (idx % 4) * 0.04;
          mid1.x += arcOffset;
          mid2.x -= arcOffset;
        }

        const curve = new THREE.CatmullRomCurve3([pA.clone(), mid1, mid2, pB.clone()]);
        cableCurves.set(c.id, curve);

        const tubeGeo = new THREE.TubeGeometry(curve, 24, c.type === 'rj11' ? 0.022 : 0.028, 6, false);
        const hex = CABLE_COLOR_HEX[c.color] || '#38bdf8';
        const tubeMat = new THREE.MeshStandardMaterial({
          color: hex,
          roughness: 0.45,
          metalness: 0.15,
        });
        const mesh = new THREE.Mesh(tubeGeo, tubeMat);
        cablesGroup.add(mesh);
      });
    };

    rebuildCables();

    // Camera transition state
    let transitioning = false;
    let lastNonce = usePbxStore.getState().cameraRequestNonce;
    let lastVrMode = usePbxStore.getState().vrMode;
    let vrYaw = 0;
    let vrPitch = -0.15;
    let vrGoalYaw = 0;
    let vrGoalPitch = -0.15;
    let vrDragging = false;
    let vrLastX = 0;
    let vrLastY = 0;

    const focusOnDevice = (deviceId: string) => {
      const view = getDeviceFocusView(deviceId);
      if (!view) return;
      _camGoalPos.set(...view.pos);
      _camGoalTarget.set(...view.target);
      const dx = view.target[0] - view.pos[0];
      const dy = view.target[1] - view.pos[1];
      const dz = view.target[2] - view.pos[2];
      const horiz = Math.hypot(dx, dz) || 0.001;
      vrGoalYaw = Math.atan2(dx, -dz);
      vrGoalPitch = THREE.MathUtils.clamp(Math.atan2(dy, horiz), -1.1, 0.85);
      transitioning = true;
    };
    focusDeviceRef.current = focusOnDevice;

    controls.addEventListener('start', () => {
      transitioning = false;
    });

    // Raycasting (click to select device + throttled hover cursor)
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerDownX = 0;
    let pointerDownY = 0;
    let lastHoverTime = 0;

    const updatePointer = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownX = e.clientX;
      pointerDownY = e.clientY;
      if (usePbxStore.getState().vrMode) {
        vrDragging = true;
        vrLastX = e.clientX;
        vrLastY = e.clientY;
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (usePbxStore.getState().vrMode && vrDragging) {
        transitioning = false;
        vrYaw -= (e.clientX - vrLastX) * 0.0045;
        vrPitch = THREE.MathUtils.clamp(vrPitch - (e.clientY - vrLastY) * 0.0035, -1.1, 0.85);
        vrLastX = e.clientX;
        vrLastY = e.clientY;
        return;
      }
      const now = performance.now();
      if (now - lastHoverTime < 65) return;
      lastHoverTime = now;
      updatePointer(e);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(hitBoxes, false);
      renderer.domElement.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
    };

    const onPointerUp = (e: PointerEvent) => {
      vrDragging = false;
      const dist = Math.hypot(e.clientX - pointerDownX, e.clientY - pointerDownY);
      if (dist > 6) return;
      updatePointer(e);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(hitBoxes, false);
      if (hits.length > 0) {
        const deviceId = hits[0].object.userData.deviceId as string;
        if (deviceId) {
          usePbxStore.getState().selectDevice(deviceId, true);
          focusOnDevice(deviceId);
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    // Resize Observer
    const resizeObserver = new ResizeObserver(() => {
      if (!container) return;
      const w = container.clientWidth || 1;
      const h = container.clientHeight || 1;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Animation Loop (paced properly for software WebGL via afterDraw)
    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let lastLabelSync = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.1, (now - lastTime) / 1000);
      lastTime = now;

      const state = usePbxStore.getState();

      // Rebuild cables if changed
      rebuildCables();

      // Check camera preset change
      if (state.cameraRequestNonce !== lastNonce) {
        lastNonce = state.cameraRequestNonce;
        const preset = CAMERA_PRESETS[state.cameraPreset] || CAMERA_PRESETS.isometric;
        _camGoalPos.set(...preset.pos);
        _camGoalTarget.set(...preset.target);
        transitioning = true;
      }

      // VR 360° mode toggle handling
      if (state.vrMode !== lastVrMode) {
        lastVrMode = state.vrMode;
        controls.enabled = !state.vrMode;
        if (state.vrMode) {
          camera.position.set(0, 2.2, 0.2);
          vrYaw = 0;
          vrPitch = -0.1;
          transitioning = false;
        } else {
          const preset = CAMERA_PRESETS[state.cameraPreset];
          _camGoalPos.set(...preset.pos);
          _camGoalTarget.set(...preset.target);
          transitioning = true;
        }
      }

      if (state.vrMode) {
        if (transitioning) {
          camera.position.x = THREE.MathUtils.damp(camera.position.x, _camGoalPos.x, 4.5, dt);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, _camGoalPos.y, 4.5, dt);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, _camGoalPos.z, 4.5, dt);
          // Shortest angular delta for yaw
          const yawDelta = Math.atan2(Math.sin(vrGoalYaw - vrYaw), Math.cos(vrGoalYaw - vrYaw));
          vrYaw += yawDelta * (1 - Math.exp(-5.0 * dt));
          vrPitch = THREE.MathUtils.damp(vrPitch, vrGoalPitch, 5.0, dt);
          if (
            camera.position.distanceTo(_camGoalPos) < 0.04 &&
            Math.abs(yawDelta) < 0.01 &&
            Math.abs(vrGoalPitch - vrPitch) < 0.01
          ) {
            transitioning = false;
          }
        }
        const lx = Math.sin(vrYaw) * Math.cos(vrPitch);
        const ly = Math.sin(vrPitch);
        const lz = -Math.cos(vrYaw) * Math.cos(vrPitch);
        _vec3A.set(camera.position.x + lx, camera.position.y + ly, camera.position.z + lz);
        camera.lookAt(_vec3A);
      } else {
        if (transitioning) {
          camera.position.x = THREE.MathUtils.damp(camera.position.x, _camGoalPos.x, 5.5, dt);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, _camGoalPos.y, 5.5, dt);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, _camGoalPos.z, 5.5, dt);
          controls.target.x = THREE.MathUtils.damp(controls.target.x, _camGoalTarget.x, 5.5, dt);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, _camGoalTarget.y, 5.5, dt);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, _camGoalTarget.z, 5.5, dt);
          if (
            camera.position.distanceTo(_camGoalPos) < 0.04 &&
            controls.target.distanceTo(_camGoalTarget) < 0.04
          ) {
            transitioning = false;
          }
        }
        controls.update();
      }

      // Determine ringing phone device IDs
      const ringingExts = new Set(
        state.activeCalls.filter((c) => c.status === 'ringing').flatMap((c) => c.targetExtensions)
      );

      // Update Device LEDs, Screens, OpenStage 15 T Live LCDs, Ringing Halos, Selection Rings
      const pulseWave = 0.5 + 0.5 * Math.sin(now * 0.008);
      const clockNow = new Date();
      const clockSecKey = Math.floor(clockNow.getTime() / 1000);
      const { timeStr, dateStr } = formatPhoneClockOpenStage(clockNow);

      // Detect active off-hook phone for immersive Left-Ear Handset POV + Live Connected Coiled Cord
      const liftedPhone = state.phones.find((p) => p.offHook);
      const liftedDevId = liftedPhone ? liftedPhone.deviceId : null;
      if (liftedDevId) {
        activeCordDeviceId = liftedDevId;
        if (liftedDevId !== lastOffHookDeviceId) {
          focusOnDevice(liftedDevId);
        }
      }
      lastOffHookDeviceId = liftedDevId;

      const targetLift = liftedDevId ? 1 : 0;
      handsetLiftT = THREE.MathUtils.damp(handsetLiftT, targetLift, 7.5, dt);
      if (handsetLiftT > 0.01 && activeCordDeviceId) {
        fpHandset.visible = true;
        const swayX = Math.sin(now * 0.0021) * 0.0035 * handsetLiftT;
        const swayY = Math.cos(now * 0.0017) * 0.003 * handsetLiftT;
        // Sweep from below-left (-0.40, -0.48, -0.28) up into natural left-ear holding pose
        fpHandset.position.set(
          THREE.MathUtils.lerp(-0.4, -0.23, handsetLiftT) + swayX,
          THREE.MathUtils.lerp(-0.48, -0.055, handsetLiftT) + swayY,
          THREE.MathUtils.lerp(-0.28, -0.175, handsetLiftT)
        );
        fpHandset.rotation.set(
          THREE.MathUtils.lerp(-0.85, -0.36, handsetLiftT),
          THREE.MathUtils.lerp(0.18, -0.22, handsetLiftT),
          THREE.MathUtils.lerp(0.35, 0.08, handsetLiftT)
        );

        // Update camera world matrix first so the coiled cord stays 100% welded to mouthpiece with 0-frame lag
        camera.updateMatrixWorld(true);
        const liftedRig = rigs.get(activeCordDeviceId);
        if (liftedRig?.handsetBaseJackLocal) {
          fpCordAnchor.getWorldPosition(_cordStart);
          _cordEnd.copy(liftedRig.handsetBaseJackLocal).applyMatrix4(liftedRig.group.matrixWorld);
          updateDynamicCoiledCordMesh(liveHandsetCord, _cordStart, _cordEnd);
          liveHandsetCord.visible = true;
        } else {
          liveHandsetCord.visible = false;
        }
      } else {
        fpHandset.visible = false;
        liveHandsetCord.visible = false;
        activeCordDeviceId = null;
      }

      rigs.forEach((rig) => {
        const powered = isDevicePowered(rig.deviceId, state.power);
        const ph = rig.phoneLcd || rig.ringHalo ? state.phones.find((p) => p.deviceId === rig.deviceId) : undefined;
        const isRinging = !!(ph && ringingExts.has(ph.subscriberNumber) && powered);

        // Hide desk handset & resting coiled cord while lifted to user's left ear (replaced by live stretched cord)
        const isHandsetActive = !!(
          ph &&
          (ph.offHook || (rig.deviceId === activeCordDeviceId && handsetLiftT > 0.01))
        );
        if (rig.handsetMesh && ph) {
          rig.handsetMesh.visible = !isHandsetActive;
        }
        if (rig.restingCoilMesh && ph) {
          rig.restingCoilMesh.visible = !isHandsetActive;
        }

        rig.powerLeds.forEach((m) => {
          m.emissiveIntensity = powered ? 1.5 : 0.0;
          if (!rig.phoneLcd) {
            m.color.setHex(powered ? 0x10b981 : 0x1e293b);
          }
        });
        rig.activityLeds.forEach((m) => {
          m.emissiveIntensity = powered ? 0.5 + pulseWave * 1.1 : 0.0;
        });

        // Live OpenStage 15 T LCD Screen (Exact Reference 2-Line Template)
        if (rig.phoneLcd && ph) {
          const ext = state.extensions.find((e) => e.callno === ph.subscriberNumber);
          const reg = isPhoneRegistered(ph, state);
          const extNumber = ph.subscriberNumber || '----';
          const extName = ext?.displayName || ph.name;
          const lcdKey = `${clockSecKey}|${powered ? 1 : 0}|${isRinging ? 1 : 0}|${ph.offHook ? 1 : 0}|${ph.dialBuffer}|${reg.registered ? 1 : 0}|${extNumber}|${extName}`;
          if (rig.phoneLcd.lastKey !== lcdKey) {
            rig.phoneLcd.lastKey = lcdKey;
            drawOpenStage15TLcd(rig.phoneLcd.ctx, rig.phoneLcd.canvas.width, rig.phoneLcd.canvas.height, {
              timeStr,
              dateStr,
              extNumber,
              extName,
              powered,
              registered: reg.registered,
              ringing: isRinging,
              offHook: ph.offHook,
              dialBuffer: ph.dialBuffer,
            });
            rig.phoneLcd.texture.needsUpdate = true;
          }
        }

        // Live Synchronized 3D Laptop Displays (mirrors right-hand WBM, Attendant, and Billing panels 1:1)
        if (rig.laptopScreen && powered) {
          const ls = rig.laptopScreen;
          if (ls.kind === 'wbm') {
            const reachable =
              isDevicePowered('pabx-dc', state.power) &&
              !!findCablePath('pc-maint', 'pabx-dc', state.cables, state.power);
            const regPhones = state.phones.filter((p) => isPhoneRegistered(p, state).registered).length;
            const licensedIpUsers = state.extensions.filter((e) => e.ipUserLicensed).length;
            const sess = state.wbmSessionUser;
            const wbmKey = [
              reachable ? 1 : 0,
              sess ? `${sess.username}:${sess.role}` : 'ANON',
              state.wbmActiveSection,
              state.extensions.length,
              regPhones,
              state.callGroups.length,
              state.sipTrunk.status,
              state.lastBackupTimestamp,
              state.wbmAccounts.length,
              licensedIpUsers,
              state.licenseQuota.maxIpUserLicenses,
              state.extensions.map((e) => `${e.callno}:${e.displayName}:${e.cos}`).join(','),
            ].join('|');
            if (ls.lastKey !== wbmKey) {
              ls.lastKey = wbmKey;
              drawLaptopWbmScreen(ls.ctx, ls.canvas.width, ls.canvas.height, {
                reachable,
                sessionUser: sess ? { username: sess.username, role: sess.role } : null,
                activeSection: state.wbmActiveSection,
                extensionsCount: state.extensions.length,
                registeredPhones: regPhones,
                totalPhones: state.phones.length,
                callGroupsCount: state.callGroups.length,
                sipStatus: state.sipTrunk.status,
                lastBackup: state.lastBackupTimestamp,
                accounts: state.wbmAccounts.map((a) => ({ username: a.username, role: a.role })),
                extensions: state.extensions.map((e) => ({
                  callno: e.callno,
                  displayName: e.displayName,
                  type: e.type,
                  cos: e.cos,
                })),
                licenseUsed: licensedIpUsers,
                licenseTotal: state.licenseQuota.maxIpUserLicenses,
              });
              ls.texture.needsUpdate = true;
            }
          } else if (ls.kind === 'attendant') {
            const connected =
              isDevicePowered('pabx-dc', state.power) &&
              !!findCablePath('pc-operator', 'pabx-dc', state.cables, state.power);
            const attCalls = state.activeCalls.filter(
              (c) => c.isAtAttendant || c.targetExtensions.includes('1100') || c.connectedExtension === '1100'
            );
            const incoming = attCalls
              .filter((c) => c.status === 'ringing' || c.status === 'recall')
              .map((c) => ({ callerNumber: c.callerNumber, target: c.targetExtensions[0] || '1100' }));
            const activeOrHeld = attCalls.find(
              (c) => c.status === 'connected' || c.status === 'held' || c.status === 'parked'
            );
            const blfRendered = state.blfTiles.map((b) => {
              const match = state.activeCalls.find(
                (c) =>
                  c.callerNumber === b.extension ||
                  c.connectedExtension === b.extension ||
                  c.targetExtensions.includes(b.extension) ||
                  c.consultTarget === b.extension
              );
              const status: 'ringing' | 'internal' | 'external' | 'idle' = !match
                ? 'idle'
                : match.status === 'ringing' || match.status === 'recall'
                ? 'ringing'
                : match.originRoute !== 'internal' || match.type === 'external-in' || match.type === 'external-out'
                ? 'external'
                : 'internal';
              return { extension: b.extension, label: b.label, status };
            });
            const attKey = [
              connected ? 1 : 0,
              state.nightAnswerActive ? 1 : 0,
              incoming.map((c) => `${c.callerNumber}>${c.target}`).join(','),
              activeOrHeld ? `${activeOrHeld.callerNumber}:${activeOrHeld.connectedExtension}:${activeOrHeld.status}` : 'NONE',
              blfRendered.map((b) => `${b.extension}:${b.label}:${b.status}`).join(','),
            ].join('|');
            if (ls.lastKey !== attKey) {
              ls.lastKey = attKey;
              drawLaptopAttendantScreen(ls.ctx, ls.canvas.width, ls.canvas.height, {
                connected,
                nightAnswerActive: state.nightAnswerActive,
                incomingCalls: incoming,
                activeCall: activeOrHeld
                  ? {
                      callerNumber: activeOrHeld.callerNumber,
                      callee: activeOrHeld.connectedExtension || activeOrHeld.targetExtensions[0] || '1100',
                      status: activeOrHeld.status,
                    }
                  : null,
                blfTiles: blfRendered,
              });
              ls.texture.needsUpdate = true;
            }
          } else {
            const connected =
              isDevicePowered('pabx-dc', state.power) &&
              !!findCablePath('pc-billing', 'pabx-dc', state.cables, state.power);
            const totalCostIdr = state.cdrRecords.reduce((acc, r) => acc + r.costIdr, 0);
            const billKey = [
              connected ? 1 : 0,
              state.billingLoggedIn ? 1 : 0,
              state.billingActiveSection,
              state.cdrRecords.length,
              totalCostIdr,
              state.cdrRecords[0]?.id || '',
            ].join('|');
            if (ls.lastKey !== billKey) {
              ls.lastKey = billKey;
              drawLaptopBillingScreen(ls.ctx, ls.canvas.width, ls.canvas.height, {
                connected,
                loggedIn: state.billingLoggedIn,
                activeSection: state.billingActiveSection,
                totalCalls: state.cdrRecords.length,
                totalCostIdr,
                recentCdrs: state.cdrRecords.slice(0, 7).map((r) => ({
                  time: r.timestamp.split(' ')[1] || r.timestamp,
                  caller: r.caller,
                  callee: r.callee,
                  durSec: r.durationSec,
                  costIdr: r.costIdr,
                })),
              });
              ls.texture.needsUpdate = true;
            }
          }
        }

        if (rig.screenMat) {
          if (rig.phoneLcd) {
            rig.screenMat.emissiveIntensity = powered ? (isRinging ? 1.0 : 0.88) : 0.0;
            rig.screenMat.color.setHex(powered ? 0xffffff : 0x475045);
          } else {
            rig.screenMat.emissiveIntensity = powered ? 0.95 : 0.0;
            rig.screenMat.color.setHex(powered ? 0xffffff : 0x0b0e13);
          }
        }
        if (rig.keyboardMat) {
          rig.keyboardMat.emissiveIntensity = powered ? 0.85 : 0.0;
        }
        rig.selectRing.visible = state.selectedDeviceId === rig.deviceId;

        if (rig.ringHalo) {
          rig.ringHalo.visible = isRinging;
          if (isRinging) {
            const s = 1.0 + 0.16 * Math.sin(now * 0.015);
            rig.ringHalo.scale.set(s, s, 1);
          }
        }
      });

      // Animate Signal Packets along active cables
      let poolIdx = 0;
      if (state.packetsEnabled) {
        const epochNow = Date.now();
        // 1. User-triggered event pulses
        for (const p of state.packetPulses) {
          const age = epochNow - p.createdAt;
          if (age > p.durationMs) continue;
          const progress = (age % 1200) / 1200;
          for (const cid of p.cableIds) {
            if (poolIdx >= packetPool.length) break;
            const curve = cableCurves.get(cid);
            if (!curve) continue;
            const orb = packetPool[poolIdx++];
            curve.getPointAt(progress, _vec3B);
            orb.position.copy(_vec3B);
            (orb.material as THREE.MeshBasicMaterial).color.set(p.color);
            orb.visible = true;
          }
        }
        // 2. Live ambient call traffic on active calls
        if (state.activeCalls.length > 0 && poolIdx < packetPool.length) {
          const callT = ((now * 0.00085) % 1);
          const colorHex = state.activeCalls.some((c) => c.type === 'group')
            ? '#facc15'
            : state.activeCalls.some((c) => c.originRoute !== 'internal')
            ? '#f97316'
            : '#10b981';
          state.cables.slice(0, 6).forEach((c) => {
            if (poolIdx >= packetPool.length) return;
            const curve = cableCurves.get(c.id);
            if (!curve) return;
            const orb = packetPool[poolIdx++];
            curve.getPointAt(callT, _vec3B);
            orb.position.copy(_vec3B);
            (orb.material as THREE.MeshBasicMaterial).color.set(colorHex);
            orb.visible = true;
          });
        }
      }
      for (let i = poolIdx; i < packetPool.length; i++) {
        packetPool[i].visible = false;
      }

      renderer.render(scene, camera);

      // Update projected 3D labels ~12fps for smooth, low-CPU DOM sync
      if (state.show3dLabels && now - lastLabelSync > 85) {
        lastLabelSync = now;
        const w = container?.clientWidth || 1;
        const h = container?.clientHeight || 1;
        const nextLabels: ProjectedLabel[] = [];
        HARDWARE_DEVICES.forEach((dev) => {
          const rig = rigs.get(dev.id);
          if (!rig) return;
          _vec3A.copy(rig.group.position).add(rig.labelOffset);
          _vec3A.project(camera);
          const inFront = _vec3A.z < 1 && _vec3A.z > -1;
          const sx = ((_vec3A.x + 1) / 2) * w;
          const sy = ((-_vec3A.y + 1) / 2) * h;
          const ph = state.phones.find((p) => p.deviceId === dev.id);
          const reg = ph ? isPhoneRegistered(ph, state).registered : undefined;
          const isRinging = !!(ph && ringingExts.has(ph.subscriberNumber));
          nextLabels.push({
            id: dev.id,
            shortName: dev.shortName,
            x: sx,
            y: sy,
            visible: inFront && sx > 20 && sx < w - 20 && sy > 20 && sy < h - 20,
            powered: isDevicePowered(dev.id, state.power),
            selected: state.selectedDeviceId === dev.id,
            ringing: isRinging,
            registered: reg,
          });
        });
        setLabels(nextLabels);
      }

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    }

    tick();

    return () => {
      disposed = true;
      focusDeviceRef.current = null;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      liveHandsetCord.geometry.dispose();
      (liveHandsetCord.material as THREE.Material).dispose();
      controls.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (webglError) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-[#0B1120] p-6 text-center text-slate-300">
        <div className="max-w-md rounded-xl border border-slate-800 bg-slate-900 p-6">
          <p className="text-base font-semibold text-white">3D WebGL Fallback</p>
          <p className="mt-2 text-sm text-slate-400">{webglError}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#0B1120]">
      {/* Dedicated isolated WebGL mount container */}
      <div ref={mountRef} className="h-full w-full" />

      {/* VR 360° Indicator */}
      {vrMode && (
        <div className="pointer-events-none absolute top-3 left-1/2 z-10 -translate-x-1/2 rounded-md border border-sky-500/40 bg-[#0F172A]/95 px-3 py-1 text-xs font-medium text-sky-300">
          Mode VR / 360° Aktif — Seret mouse/sentuh untuk melihat sekeliling ruangan lab
        </div>
      )}

      {/* Quick Handset Lift/Lower Action for Selected or Off-Hook OpenStage 15 T Phone */}
      {hudPhone && (
        <div className="pointer-events-auto absolute bottom-3 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2 rounded-lg border border-slate-700 bg-slate-900/95 px-3 py-1.5 shadow-lg">
          <span className="font-mono text-xs font-semibold text-slate-200">
            Ext {hudPhone.subscriberNumber}
          </span>
          <button
            type="button"
            onClick={() => togglePhoneOffHook(hudPhone.id)}
            className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors ${
              hudPhone.offHook
                ? 'bg-rose-600 text-white hover:bg-rose-500'
                : 'bg-emerald-600 text-white hover:bg-emerald-500'
            }`}
          >
            {hudPhone.offHook ? 'Tutup Gagang (On-Hook)' : 'Angkat Gagang (Off-Hook)'}
          </button>
        </div>
      )}

      {/* Projected 3D Labels (solid rgba surface, no backdrop-filter over WebGL) */}
      {show3dLabels && (
        <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
          {labels.map(
            (lbl) =>
              lbl.visible && (
                <button
                  key={lbl.id}
                  type="button"
                  onClick={() => {
                    selectDevice(lbl.id, true);
                    focusDeviceRef.current?.(lbl.id);
                  }}
                  style={{
                    transform: `translate3d(${Math.round(lbl.x)}px, ${Math.round(lbl.y)}px, 0) translate(-50%, -100%)`,
                  }}
                  className={`pointer-events-auto absolute top-0 left-0 whitespace-nowrap rounded border px-1.5 py-0.5 text-[10px] font-medium transition-colors ${
                    lbl.ringing
                      ? 'border-amber-400 bg-amber-950/95 text-amber-200'
                      : lbl.selected
                      ? 'border-sky-400 bg-sky-950/95 text-sky-100'
                      : lbl.powered
                      ? 'border-slate-700 bg-slate-900/90 text-slate-200 hover:border-sky-500'
                      : 'border-rose-900/70 bg-slate-950/90 text-slate-500'
                  }`}
                >
                  <span>{lbl.shortName}</span>
                  {lbl.ringing && <span className="ml-1 text-amber-300">· RING</span>}
                  {!lbl.powered && <span className="ml-1 text-rose-400">· OFF</span>}
                  {lbl.powered && lbl.registered === false && (
                    <span className="ml-1 text-amber-400">· UNREG</span>
                  )}
                </button>
              )
          )}
        </div>
      )}
    </div>
  );
};
