import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CABLE_COLOR_HEX, HARDWARE_DEVICES } from '../data/hardwareCatalog';
import { audioEngine } from '../engine/audioEngine';
import {
  findCablePath,
  isDevicePowered,
  isPhoneRegistered,
  isSipTrunkLinkOperational,
  type RoomLightZone,
  usePbxStore,
} from '../store/usePbxStore';
import type { CameraPresetId, PowerGroupId } from '../types/pbx';
import {
  buildFirstPersonLeftEarHandset,
  buildHardwareDeviceRig,
  buildLabRoomEnvironment,
  createDynamicCoiledCordMesh,
  drawLaptopAttendantScreen,
  drawLaptopBillingScreen,
  drawLaptopWbmScreen,
  drawMobileHandphoneScreen,
  drawOpenStage15TLcd,
  updateDynamicCoiledCordMesh,
  type DeviceMeshRig,
  type InteractiveControl,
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
  incomingCaller?: string;
  connectedPeer?: string;
  registered?: boolean;
}

const CAMERA_PRESETS: Record<CameraPresetId, { pos: [number, number, number]; target: [number, number, number] }> = {
  isometric: { pos: [0.6, 5.4, 15.6], target: [0.4, 1.05, 1.8] },
  'room-overview': { pos: [13.2, 5.2, 15.4], target: [-0.8, 1.1, 1.2] },
  'top-down': { pos: [0.5, 6.3, 4.4], target: [0.5, 0.7, 2.5] },
  'pabx-rack': { pos: [-3.4, 2.2, 1.8], target: [-3.4, 1.6, -3.4] },
  'mdf-analog': { pos: [5.4, 2.2, -0.4], target: [5.4, 1.7, -4.3] },
  'pc-maintenance': { pos: [-4.6, 2.0, 2.85], target: [-4.6, 1.5, 0.4] },
  'pc-operator': { pos: [-0.8, 2.0, 2.85], target: [-0.8, 1.5, 0.4] },
  'pc-billing': { pos: [3.0, 2.0, 2.85], target: [3.0, 1.5, 0.4] },
  'ip-phone': { pos: [-1.4, 3.6, 13.8], target: [0.4, 1.05, 5.8] },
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
    case 'mobile-handphone':
      return {
        pos: [x, y + 0.72, z + 1.28],
        target: [x, y + 0.36, z - 0.04],
      };
    case 'endpoint-phone':
      return {
        pos: [x + 0.12, y + 0.84, z + 1.04],
        target: [x + 0.08, y + 0.19, z - 0.08],
      };
    case 'core-pabx':
      return {
        pos: [x + 0.55, y + 0.24, z + 3.15],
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
  const labelBtnRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const toastTimerRef = useRef<number | null>(null);
  const [labels, setLabels] = useState<ProjectedLabel[]>([]);
  const [hoveredControlTip, setHoveredControlTip] = useState<string | null>(null);
  const [actionToast, setActionToast] = useState<string | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);

  const show3dLabels = usePbxStore((s) => s.show3dLabels);
  const vrMode = usePbxStore((s) => s.vrMode);
  const selectDevice = usePbxStore((s) => s.selectDevice);
  const selectedDeviceId = usePbxStore((s) => s.selectedDeviceId);
  const phones = usePbxStore((s) => s.phones);
  const extensions = usePbxStore((s) => s.extensions);
  const activeCalls = usePbxStore((s) => s.activeCalls);
  const togglePhoneOffHook = usePbxStore((s) => s.togglePhoneOffHook);
  const answerCallOnPhone = usePbxStore((s) => s.answerCallOnPhone);
  const hangupOnPhone = usePbxStore((s) => s.hangupOnPhone);

  const activeOffHookPhone = phones.find((p) => p.offHook);
  const selectedPhone = phones.find((p) => p.deviceId === selectedDeviceId);
  const ringingPhone = phones.find((p) => {
    const sub = p.subscriberNumber.trim();
    return (
      !!sub &&
      activeCalls.some(
        (c) => (c.status === 'ringing' || c.status === 'recall') && c.targetExtensions.includes(sub)
      )
    );
  });
  const hudPhone = activeOffHookPhone || selectedPhone || ringingPhone;

  const formatCallParty = (num: string, fallbackName?: string) => {
    const cleanNum = num.trim();
    const extDisp = cleanNum ? extensions.find((e) => e.callno === cleanNum)?.displayName : undefined;
    const name = (extDisp || fallbackName || '').trim();
    if (name && name.toLowerCase() !== cleanNum.toLowerCase()) {
      return `${cleanNum} (${name})`;
    }
    return cleanNum || name;
  };

  const hudSub = hudPhone?.subscriberNumber.trim() || '';
  const hudIncomingCall = hudSub
    ? activeCalls.find(
        (c) => (c.status === 'ringing' || c.status === 'recall') && c.targetExtensions.includes(hudSub)
      )
    : undefined;
  const hudConnectedCall = hudSub
    ? activeCalls.find(
        (c) =>
          c.status === 'connected' &&
          (c.callerNumber === hudSub ||
            c.connectedExtension === hudSub ||
            (!c.connectedExtension && c.calleeNumber === hudSub) ||
            c.conferenceParty === hudSub)
      )
    : undefined;
  const hudIncomingCaller = hudIncomingCall
    ? formatCallParty(hudIncomingCall.callerNumber, hudIncomingCall.callerName)
    : '';
  const hudConnectedPeer = hudConnectedCall
    ? hudConnectedCall.callerNumber === hudSub
      ? formatCallParty(
          hudConnectedCall.connectedExtension || hudConnectedCall.calleeNumber,
          hudConnectedCall.calleeName
        )
      : formatCallParty(hudConnectedCall.callerNumber, hudConnectedCall.callerName)
    : '';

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
    renderer.toneMappingExposure = 0.88;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate = false;
    renderer.setSize(container.clientWidth || 800, container.clientHeight || 600);
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b1120);
    scene.fog = new THREE.FogExp2(0x0b1120, 0.011);
    scene.environmentIntensity = 0.38;

    // Mandatory studio environment reflection (softened via scene.environmentIntensity for zero glare)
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

    // Calibrated Anti-Glare Indoor Studio Lighting Rig
    const hemiLight = new THREE.HemisphereLight(0xb8c4d4, 0x0b1120, 0.52);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff8ee, 0.68);
    keyLight.position.set(7.5, 12.5, 8.5);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.left = -16;
      keyLight.shadow.camera.right = 16;
      keyLight.shadow.camera.top = 14;
      keyLight.shadow.camera.bottom = -12;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.22);
    rimLight.position.set(-9, 6, -8);
    scene.add(rimLight);

    // Build Enclosed Lab Room, Interactive Lamps/Switches & All Hardware Device Rigs
    const maxAniso = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    const {
      roomGroup,
      floorMesh,
      roomControls,
      zoneLights,
      switchLedMats,
      pabxRackDoorPivot,
      floorLanOutlets,
    } = buildLabRoomEnvironment(scene, maxAniso);
    let pabxRackOpen = false;
    const syncRackDoorLabels = () => {
      const lbl = pabxRackOpen
        ? 'Rak Server PABX (Terbuka) · Klik untuk Tutup Pintu'
        : 'Rak Server PABX (Tertutup) · Klik untuk Buka Pintu';
      for (let i = 0; i < roomControls.length; i++) {
        if (roomControls[i].actionType === 'rack-door-toggle') {
          roomControls[i].label = lbl;
        }
      }
    };
    syncRackDoorLabels();

    // Subtle floor target reticle & click pulse ring for floor-click POV teleport
    const floorReticleGroup = new THREE.Group();
    floorReticleGroup.visible = false;
    const reticleOuterMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.75,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const reticleOuter = new THREE.Mesh(new THREE.RingGeometry(0.22, 0.28, 32), reticleOuterMat);
    reticleOuter.rotation.x = -Math.PI / 2;
    const reticleInnerMat = new THREE.MeshBasicMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const reticleInner = new THREE.Mesh(new THREE.CircleGeometry(0.055, 20), reticleInnerMat);
    reticleInner.rotation.x = -Math.PI / 2;
    floorReticleGroup.add(reticleOuter, reticleInner);
    floorReticleGroup.position.y = 0.015;
    scene.add(floorReticleGroup);

    const floorPulseMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const floorPulseRing = new THREE.Mesh(new THREE.RingGeometry(0.18, 0.25, 32), floorPulseMat);
    floorPulseRing.rotation.x = -Math.PI / 2;
    floorPulseRing.visible = false;
    scene.add(floorPulseRing);
    let floorPulseStart = 0;
    let floorPulseActive = false;

    const rigs = new Map<string, DeviceMeshRig>();
    const hitBoxes: THREE.Object3D[] = [];
    const allInteractiveControls: InteractiveControl[] = [...roomControls];
    const roomControlHitMeshes: THREE.Object3D[] = roomControls.map((c) => c.hitMesh);
    const controlHitMeshes: THREE.Object3D[] = [...roomControlHitMeshes];
    const portWorldPositions = new Map<string, THREE.Vector3>();

    HARDWARE_DEVICES.forEach((dev) => {
      const rig = buildHardwareDeviceRig(dev, maxAniso);
      scene.add(rig.group);
      rig.group.updateMatrixWorld(true);
      rigs.set(dev.id, rig);
      hitBoxes.push(rig.hitBox);

      rig.interactiveControls.forEach((ctrl) => {
        allInteractiveControls.push(ctrl);
        controlHitMeshes.push(ctrl.hitMesh);
      });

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

    let lastCablesRef = usePbxStore.getState().cables;
    let lastCableSig = '';
    const rebuildCables = () => {
      const cables = usePbxStore.getState().cables;
      if (lastCableSig !== '' && cables === lastCablesRef) return;
      lastCablesRef = cables;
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

      const activeOutletCableByDev = new Map<string, string>();

      cables.forEach((c, idx) => {
        const pA = portWorldPositions.get(c.fromPortId);
        const pB = portWorldPositions.get(c.toPortId);
        if (!pA || !pB) return;

        const devA = c.fromPortId.split(':')[0];
        const devB = c.toPortId.split(':')[0];
        const laneIdx = (idx % 5) - 2;
        const laneX = laneIdx * 0.042;
        const laneY = ((idx % 3) - 1) * 0.018;

        let pts: THREE.Vector3[];

        const isPabxToSwitch =
          (devA.startsWith('pabx-') && devB.startsWith('sw-')) ||
          (devB.startsWith('pabx-') && devA.startsWith('sw-'));
        const isSwitchToSwitch = devA.startsWith('sw-') && devB.startsWith('sw-');
        const isSipToArteri =
          (devA === 'sip-trunk' && devB === 'sw-arteri') ||
          (devB === 'sip-trunk' && devA === 'sw-arteri');
        const isPabxToMdf =
          (devA.startsWith('pabx-') && devB === 'mdf-lama') ||
          (devB.startsWith('pabx-') && devA === 'mdf-lama');
        const isMdfToPhone =
          (devA === 'mdf-lama' && floorLanOutlets.has(devB)) ||
          (devB === 'mdf-lama' && floorLanOutlets.has(devA));

        if (isPabxToSwitch) {
          const fromIsServer = devA.startsWith('pabx-');
          const srvPt = (fromIsServer ? pA : pB).clone();
          const swPt = (fromIsServer ? pB : pA).clone();
          const ordered = [
            srvPt,
            new THREE.Vector3(-4.52 + laneX, srvPt.y + 0.03, -4.07),
            new THREE.Vector3(-4.52 + laneX, 2.8, -4.05),
            new THREE.Vector3(-4.52 + laneX, 3.23 + laneY, -4.04),
            new THREE.Vector3(-2.36 + laneX, 3.23 + laneY, -4.04),
            new THREE.Vector3(-2.36 + laneX, 2.48, -4.01),
            new THREE.Vector3(swPt.x, swPt.y + 0.04, -4.03),
            swPt,
          ];
          pts = fromIsServer ? ordered : ordered.reverse();
        } else if (isSwitchToSwitch) {
          pts = [
            pA.clone(),
            new THREE.Vector3(pA.x, pA.y - 0.03, -4.04),
            new THREE.Vector3(pB.x, pB.y + 0.05, -4.04),
            pB.clone(),
          ];
        } else if (isSipToArteri) {
          const fromIsSip = devA === 'sip-trunk';
          const sipPt = (fromIsSip ? pA : pB).clone();
          const swPt = (fromIsSip ? pB : pA).clone();
          const ordered = [
            sipPt,
            new THREE.Vector3(-8.2, 2.32, -4.06),
            new THREE.Vector3(-8.0, 3.25, -4.06),
            new THREE.Vector3(-2.36, 3.25, -4.06),
            new THREE.Vector3(swPt.x, swPt.y + 0.04, -4.04),
            swPt,
          ];
          pts = fromIsSip ? ordered : ordered.reverse();
        } else if (isPabxToMdf) {
          const fromIsPabx = devA.startsWith('pabx-');
          const pabxPt = (fromIsPabx ? pA : pB).clone();
          const mdfPt = (fromIsPabx ? pB : pA).clone();
          const ordered = [
            pabxPt,
            new THREE.Vector3(-4.44, pabxPt.y + 0.04, -4.11),
            new THREE.Vector3(-4.44, 3.22, -4.15),
            new THREE.Vector3(4.95, 3.22, -4.15),
            new THREE.Vector3(mdfPt.x, mdfPt.y + 0.14, -4.18),
            mdfPt,
          ];
          pts = fromIsPabx ? ordered : ordered.reverse();
        } else if (isMdfToPhone) {
          const fromIsMdf = devA === 'mdf-lama';
          const mdfPt = (fromIsMdf ? pA : pB).clone();
          const epPt = (fromIsMdf ? pB : pA).clone();
          const epDevId = fromIsMdf ? devB : devA;
          const outlet = floorLanOutlets.get(epDevId)!;
          activeOutletCableByDev.set(epDevId, c.color);
          const floorY = 0.06 + (idx % 4) * 0.018;
          const ordered = [
            mdfPt,
            new THREE.Vector3(mdfPt.x, 0.14, -3.85),
            new THREE.Vector3(outlet.rearEntryWorld.x, floorY, -2.1),
            new THREE.Vector3(outlet.rearEntryWorld.x, 0.024, outlet.rearEntryWorld.z - 0.06),
            outlet.rearEntryWorld.clone(),
            outlet.frontPlugWorld.clone(),
            new THREE.Vector3(outlet.frontPlugWorld.x, 0.11, outlet.frontPlugWorld.z + 0.08),
            new THREE.Vector3(outlet.frontPlugWorld.x, 0.12, epPt.z - 0.21),
            new THREE.Vector3(epPt.x, 0.86, epPt.z - 0.38),
            new THREE.Vector3(epPt.x, 1.02, epPt.z - 0.2),
            epPt,
          ];
          pts = fromIsMdf ? ordered : ordered.reverse();
        } else if (devA.startsWith('sw-') || devB.startsWith('sw-')) {
          const fromIsSw = devA.startsWith('sw-');
          const swPt = (fromIsSw ? pA : pB).clone();
          const epPt = (fromIsSw ? pB : pA).clone();
          const epDevId = fromIsSw ? devB : devA;
          const outlet = floorLanOutlets.get(epDevId);
          const ductX = epPt.x < -1.4 ? -2.44 : -0.36;
          const floorY = 0.06 + (idx % 4) * 0.018;

          if (outlet) {
            activeOutletCableByDev.set(epDevId, c.color);
            const ordered: THREE.Vector3[] = [
              swPt,
              new THREE.Vector3(ductX, swPt.y - 0.03, -2.84),
              new THREE.Vector3(ductX, floorY, -2.84),
              new THREE.Vector3(outlet.rearEntryWorld.x + laneX * 0.35, floorY, -2.1),
            ];
            if (epPt.z > 6.0) {
              ordered.push(new THREE.Vector3(outlet.rearEntryWorld.x + laneX * 0.35, floorY, 5.8));
            }
            ordered.push(
              new THREE.Vector3(outlet.rearEntryWorld.x, 0.024, outlet.rearEntryWorld.z - 0.06),
              outlet.rearEntryWorld.clone(),
              outlet.frontPlugWorld.clone(),
              new THREE.Vector3(outlet.frontPlugWorld.x, 0.11, outlet.frontPlugWorld.z + 0.08),
              new THREE.Vector3(outlet.frontPlugWorld.x, 0.12, epPt.z - 0.21),
              new THREE.Vector3(epPt.x, 0.86, epPt.z - 0.38),
              new THREE.Vector3(epPt.x, 1.02, epPt.z - 0.2),
              epPt
            );
            pts = fromIsSw ? ordered : ordered.reverse();
          } else {
            const ordered = [
              swPt,
              new THREE.Vector3(ductX, swPt.y - 0.03, -2.84),
              new THREE.Vector3(ductX, floorY, -2.84),
              new THREE.Vector3(epPt.x + laneX, floorY, -2.1),
              new THREE.Vector3(epPt.x + laneX, floorY, epPt.z - 0.25),
              epPt,
            ];
            pts = fromIsSw ? ordered : ordered.reverse();
          }
        } else {
          const mid1 = pA.clone().lerp(pB, 0.3);
          const mid2 = pA.clone().lerp(pB, 0.7);
          const isBackWall = pA.z < -2.0 && pB.z < -2.0;
          if (isBackWall) {
            mid1.y = Math.max(pA.y, pB.y) + 0.18;
            mid2.y = Math.max(pA.y, pB.y) + 0.18;
          } else {
            mid1.y = 0.07 + (idx % 3) * 0.02;
            mid2.y = 0.07 + (idx % 3) * 0.02;
          }
          pts = [pA.clone(), mid1, mid2, pB.clone()];
        }

        const curve = new THREE.CatmullRomCurve3(pts);
        cableCurves.set(c.id, curve);

        const tubeGeo = new THREE.TubeGeometry(curve, 52, c.type === 'rj11' ? 0.02 : 0.025, 6, false);
        const hex = CABLE_COLOR_HEX[c.color] || '#38bdf8';
        const tubeMat = new THREE.MeshStandardMaterial({
          color: hex,
          roughness: 0.45,
          metalness: 0.15,
        });
        const mesh = new THREE.Mesh(tubeGeo, tubeMat);
        cablesGroup.add(mesh);
      });

      // Sync pop-up floor LAN outlets underneath every PABX telephone unit
      floorLanOutlets.forEach((outlet, devId) => {
        const activeColor = activeOutletCableByDev.get(devId);
        const isActive = !!activeColor;
        outlet.active = isActive;
        outlet.popPivot.rotation.x = isActive ? -0.92 : 0;
        outlet.socketHousing.visible = isActive;
        outlet.plugMesh.visible = isActive;
        if (activeColor) {
          outlet.plugMat.color.set(CABLE_COLOR_HEX[activeColor] || '#38bdf8');
        }
      });
    };

    rebuildCables();

    // Camera transition state
    let transitioning = false;
    let lastNonce = usePbxStore.getState().cameraRequestNonce;
    let lastDeviceFocusNonce = usePbxStore.getState().deviceFocusNonce;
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

    // Raycasting (interactive 3D physical buttons/switches first, then device body selection)
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerDownX = 0;
    let pointerDownY = 0;
    let lastHoverTime = 0;
    let hoveredControl: InteractiveControl | null = null;
    let activeDownControl: InteractiveControl | null = null;

    const showToast = (msg: string) => {
      setActionToast(msg);
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      toastTimerRef.current = window.setTimeout(() => {
        setActionToast(null);
      }, 2200);
    };

    const updatePointer = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const candidateControlMeshes: THREE.Object3D[] = [];
    const pickVisibleControl = (deviceHits?: THREE.Intersection[]): InteractiveControl | null => {
      const boxHits = deviceHits ?? raycaster.intersectObjects(hitBoxes, false);
      const nearestBoxDist = boxHits.length > 0 ? boxHits[0].distance : Infinity;

      candidateControlMeshes.length = 0;
      for (let i = 0; i < boxHits.length; i++) {
        const devId = boxHits[i].object.userData.deviceId as string | undefined;
        if (
          !pabxRackOpen &&
          (devId === 'pabx-ex' || devId === 'pabx-dc' || devId === 'pabx-cab')
        ) {
          continue;
        }
        const rig = devId ? rigs.get(devId) : undefined;
        if (rig && rig.interactiveControls.length > 0) {
          for (let j = 0; j < rig.interactiveControls.length; j++) {
            candidateControlMeshes.push(rig.interactiveControls[j].hitMesh);
          }
        }
      }

      const findFirstVisible = (hits: THREE.Intersection[]): THREE.Intersection | null => {
        for (const h of hits) {
          let cur: THREE.Object3D | null = h.object;
          let vis = true;
          while (cur) {
            if (!cur.visible) {
              vis = false;
              break;
            }
            cur = cur.parent;
          }
          if (vis && h.object.userData.controlRef) {
            return h;
          }
        }
        return null;
      };

      const devHit =
        candidateControlMeshes.length > 0
          ? findFirstVisible(raycaster.intersectObjects(candidateControlMeshes, false))
          : null;
      const roomHit =
        roomControlHitMeshes.length > 0
          ? findFirstVisible(raycaster.intersectObjects(roomControlHitMeshes, false))
          : null;

      if (devHit && roomHit) {
        return (
          (devHit.distance <= roomHit.distance ? devHit : roomHit).object.userData
            .controlRef as InteractiveControl
        );
      }
      if (devHit) {
        return devHit.object.userData.controlRef as InteractiveControl;
      }
      if (roomHit && roomHit.distance <= nearestBoxDist + 0.05) {
        return roomHit.object.userData.controlRef as InteractiveControl;
      }
      return null;
    };

    const pickVisibleFloorPoint = (): THREE.Vector3 | null => {
      const roomHits = raycaster.intersectObjects(roomGroup.children, true);
      if (roomHits.length === 0 || roomHits[0].object !== floorMesh) return null;
      const p = roomHits[0].point;
      // Keep POV inside the spacious enclosed lab room bounds
      if (p.z < -4.1 || p.z > 16.4 || p.x < -15.0 || p.x > 15.0) return null;
      return p;
    };

    const movePovAboveFloor = (pt: THREE.Vector3) => {
      const px = THREE.MathUtils.clamp(pt.x, -15.0, 15.0);
      const pz = THREE.MathUtils.clamp(pt.z, -4.1, 16.2);
      const eyeY = 1.85;
      const stNow = usePbxStore.getState();

      // Determine horizontal forward gaze vector (preserve current heading unless steep top-down)
      let fx = 0;
      let fz = -1;
      if (stNow.vrMode) {
        fx = Math.sin(vrYaw);
        fz = -Math.cos(vrYaw);
      } else {
        const dx = controls.target.x - camera.position.x;
        const dz = controls.target.z - camera.position.z;
        const horizLen = Math.hypot(dx, dz);
        if (horizLen > 0.45) {
          fx = dx / horizLen;
          fz = dz / horizLen;
        } else {
          // From top-down view, look toward the center of the lab room
          const cx = 0 - px;
          const cz = 0.5 - pz;
          const cLen = Math.hypot(cx, cz);
          if (cLen > 0.2) {
            fx = cx / cLen;
            fz = cz / cLen;
          }
        }
      }

      const lookDist = 2.6;
      const targetX = px + fx * lookDist;
      const targetY = 1.22;
      const targetZ = pz + fz * lookDist;

      _camGoalPos.set(px, eyeY, pz);
      _camGoalTarget.set(targetX, targetY, targetZ);

      const gdx = targetX - px;
      const gdy = targetY - eyeY;
      const gdz = targetZ - pz;
      const gHoriz = Math.hypot(gdx, gdz) || 0.001;
      vrGoalYaw = Math.atan2(gdx, -gdz);
      vrGoalPitch = THREE.MathUtils.clamp(Math.atan2(gdy, gHoriz), -1.1, 0.85);
      transitioning = true;

      floorPulseRing.position.set(px, 0.018, pz);
      floorPulseRing.scale.set(1, 1, 1);
      floorPulseMat.opacity = 0.85;
      floorPulseRing.visible = true;
      floorPulseStart = performance.now();
      floorPulseActive = true;

      showToast(`POV diarahkan ke atas lantai (X ${px.toFixed(1)}, Z ${pz.toFixed(1)})`);
    };

    const getEditableLaptopInput = (): HTMLInputElement | HTMLTextAreaElement | null => {
      const aside = document.querySelector('aside');
      if (!aside) return null;
      const activeEl = document.activeElement;
      if (activeEl instanceof HTMLInputElement || activeEl instanceof HTMLTextAreaElement) {
        if (aside.contains(activeEl) && !activeEl.disabled && !activeEl.readOnly) {
          return activeEl;
        }
      }
      const candidates = aside.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(
        'input:not([type="hidden"]):not([type="checkbox"]):not([type="radio"]):not([type="file"]):not([type="range"]):not([type="date"]):not([disabled]):not([readonly]), textarea:not([disabled]):not([readonly])'
      );
      for (const el of candidates) {
        if (el.offsetParent !== null) return el;
      }
      return null;
    };

    const insertTextIntoLaptopInput = (text: string): boolean => {
      const el = getEditableLaptopInput();
      if (!el) return false;
      const start = el.selectionStart ?? el.value.length;
      const end = el.selectionEnd ?? el.value.length;
      const nextVal = el.value.slice(0, start) + text + el.value.slice(end);
      const proto =
        el instanceof HTMLTextAreaElement
          ? HTMLTextAreaElement.prototype
          : HTMLInputElement.prototype;
      const nativeSetter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
      if (nativeSetter) {
        nativeSetter.call(el, nextVal);
      } else {
        el.value = nextVal;
      }
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.focus({ preventScroll: true });
      const caret = start + text.length;
      try {
        el.setSelectionRange(caret, caret);
      } catch {
        // Ignore selectionRange on input types that do not support it
      }
      return true;
    };

    const executeControlAction = (ctrl: InteractiveControl) => {
      const st = usePbxStore.getState();

      if (ctrl.actionType === 'rack-door-toggle') {
        audioEngine.playMechanicalClick(true);
        pabxRackOpen = !pabxRackOpen;
        syncRackDoorLabels();
        showToast(
          pabxRackOpen
            ? 'Pintu Rak PABX dibuka — klik unit PABX atau klik pintu untuk menutup'
            : 'Pintu Rak PABX ditutup'
        );
        return;
      }

      if (ctrl.actionType === 'room-light-toggle') {
        audioEngine.playMechanicalClick(true);
        const zone = (ctrl.payload || 'server') as RoomLightZone;
        const wasOn = st.roomLights[zone];
        st.toggleRoomLight(zone);
        const zoneName =
          zone === 'server'
            ? 'Lampu Zona A (Server & PC)'
            : zone === 'phones'
            ? 'Lampu Zona B (Area Telepon)'
            : 'Lampu Zona C (Aksen Dinding)';
        showToast(`${zoneName}: ${wasOn ? 'DIMATIKAN (OFF)' : 'DINYALAKAN (ON)'}`);
        return;
      }

      const dev = HARDWARE_DEVICES.find((d) => d.id === ctrl.deviceId);
      const devName = dev?.shortName || ctrl.deviceId;
      st.selectDevice(ctrl.deviceId, true);

      if (ctrl.actionType === 'power-toggle') {
        audioEngine.playMechanicalClick(true);
        const grp = (ctrl.payload || dev?.powerGroup) as PowerGroupId | undefined;
        if (grp) {
          const wasOn = st.power[grp];
          st.togglePower(grp);
          showToast(`${devName}: Daya ${wasOn ? 'DIMATIKAN (OFF)' : 'DINYALAKAN (ON)'}`);
        }
        return;
      }

      if (ctrl.actionType === 'pabx-sync') {
        audioEngine.playMechanicalClick(true);
        if (!isDevicePowered(ctrl.deviceId, st.power)) {
          showToast(`${devName} sedang OFF — nyalakan sakelar daya dulu`);
          return;
        }
        if (ctrl.deviceId === 'pabx-ex') {
          st.restartSipTrunk(true);
          showToast(`${devName}: Restart SIP Trunk (172.24.8.1) dipicu`);
        } else {
          const res = st.forceMultiNodeSync();
          showToast(`${devName}: ${res.msg}`);
        }
        return;
      }

      if (ctrl.actionType === 'laptop-key') {
        audioEngine.playMechanicalClick(false);
        if (!isDevicePowered(ctrl.deviceId, st.power)) {
          showToast(`${devName} dalam keadaan OFF`);
          return;
        }
        const keyChar = (ctrl.payload || '').replace(/^key-/, '').slice(0, 1);
        if (keyChar) {
          const typedNow = insertTextIntoLaptopInput(keyChar);
          if (!typedNow) {
            requestAnimationFrame(() => {
              insertTextIntoLaptopInput(keyChar);
            });
          }
          showToast(`${devName}: Mengetik [${keyChar.toUpperCase()}]`);
        } else {
          showToast(`${devName}: ${ctrl.label} ditekan`);
        }
        return;
      }

      if (ctrl.actionType === 'laptop-enter') {
        audioEngine.playMechanicalClick(false);
        if (!isDevicePowered(ctrl.deviceId, st.power)) {
          showToast(`${devName} dalam keadaan OFF`);
          return;
        }
        if (ctrl.deviceId === 'pc-maint' && !st.wbmSessionUser) {
          const res = st.wbmLogin('@fachrunhdyt', 'fachrunhdyt');
          showToast(res.ok ? 'PC Maintenance: Login WBM (@fachrunhdyt) berhasil' : res.msg);
        } else if (ctrl.deviceId === 'pc-billing' && !st.billingLoggedIn) {
          st.setBillingLoggedIn(true);
          showToast('PC Billing: Login Portal Billing (@fachrunhdyt) berhasil');
        } else {
          requestAnimationFrame(() => {
            const el = getEditableLaptopInput();
            if (el) {
              if (el.form) {
                el.form.requestSubmit();
              } else {
                el.dispatchEvent(
                  new KeyboardEvent('keydown', {
                    key: 'Enter',
                    code: 'Enter',
                    bubbles: true,
                    cancelable: true,
                  })
                );
              }
              el.focus({ preventScroll: true });
            }
          });
          showToast(`${devName}: Tombol [ENTER] ditekan`);
        }
        return;
      }

      if (ctrl.actionType === 'mobile-call') {
        audioEngine.playMechanicalClick(true);
        const trace = st.simulateIncomingTrunkCall(
          'SIP',
          st.externalHandphoneCaller,
          st.externalHandphoneDialedDid,
          false
        );
        showToast(
          trace.outcome === 'Ringing'
            ? `Handphone (${st.externalHandphoneCaller}) memanggil DID ${st.externalHandphoneDialedDid}!`
            : `Handphone → ${st.externalHandphoneDialedDid}: ${trace.outcome}`
        );
        return;
      }

      if (ctrl.actionType === 'mobile-answer') {
        audioEngine.playMechanicalClick(true);
        const ringingMobileCall = st.activeCalls.find(
          (c) => c.status === 'ringing' && !!c.mobileRingingNumber
        );
        if (ringingMobileCall) {
          st.mobileAnswerCall(ringingMobileCall.id);
          showToast(`Handphone One-Number (${ringingMobileCall.mobileRingingNumber}) menjawab panggilan!`);
        } else {
          showToast('Tidak ada panggilan One-Number yang berdering di Handphone');
        }
        return;
      }

      if (ctrl.actionType === 'mobile-hangup') {
        audioEngine.playMechanicalClick(true);
        const extCall = st.activeCalls.find(
          (c) =>
            c.callerNumber === st.externalHandphoneCaller ||
            c.type === 'external-in' ||
            !!c.mobileRingingNumber
        );
        if (extCall) {
          st.hangupCallById(extCall.id);
          showToast(`Handphone: Panggilan (${extCall.callerNumber} → ${extCall.calleeNumber}) ditutup`);
        } else {
          showToast('Handphone standby — tidak ada panggilan eksternal aktif');
        }
        return;
      }

      // OpenStage 15 T Telephone Interactive Controls
      const ph = st.phones.find((p) => p.deviceId === ctrl.deviceId);
      if (!ph) return;
      const phonePowered = isDevicePowered(ctrl.deviceId, st.power);
      if (!phonePowered) {
        audioEngine.playMechanicalClick(false);
        showToast(`${devName} mati (OFF) — nyalakan daya telepon terlebih dahulu`);
        return;
      }

      const incomingRinging = st.activeCalls.some(
        (c) => c.status === 'ringing' && c.targetExtensions.includes(ph.subscriberNumber)
      );

      switch (ctrl.actionType) {
        case 'phone-digit': {
          const digit = ctrl.payload || '0';
          st.pressPhoneDigit(ph.id, digit);
          showToast(`Ext ${ph.subscriberNumber}: Tombol [${digit}] ditekan`);
          break;
        }
        case 'phone-ok': {
          audioEngine.playMechanicalClick(false);
          if (incomingRinging) {
            st.answerCallOnPhone(ph.id);
            showToast(`Ext ${ph.subscriberNumber}: Panggilan masuk dijawab [OK]`);
          } else if (ph.dialBuffer.trim().length > 0) {
            const target = ph.dialBuffer.trim();
            st.dialFromPhone(ph.id);
            showToast(`Ext ${ph.subscriberNumber}: Memanggil ${target}...`);
          } else {
            st.togglePhoneOffHook(ph.id);
            showToast(`Ext ${ph.subscriberNumber}: ${ph.offHook ? 'Gagang ditutup' : 'Gagang diangkat'}`);
          }
          break;
        }
        case 'phone-down': {
          audioEngine.playMechanicalClick(false);
          if (ph.dialBuffer.length > 0) {
            st.updatePhoneConfig(ph.id, { dialBuffer: ph.dialBuffer.slice(0, -1) });
            showToast(`Ext ${ph.subscriberNumber}: Hapus 1 digit terakhir`);
          } else {
            showToast(`Ext ${ph.subscriberNumber}: Navigasi Bawah (▼)`);
          }
          break;
        }
        case 'phone-up': {
          audioEngine.playMechanicalClick(false);
          if (ph.dialBuffer.length === 0) {
            st.updatePhoneConfig(ph.id, { dialBuffer: '1100' });
            showToast(`Ext ${ph.subscriberNumber}: Quick-fill Operator 1100 (tekan OK)`);
          } else {
            showToast(`Ext ${ph.subscriberNumber}: Navigasi Atas (▲)`);
          }
          break;
        }
        case 'phone-speaker': {
          audioEngine.playMechanicalClick(false);
          if (incomingRinging) {
            st.answerCallOnPhone(ph.id);
            showToast(`Ext ${ph.subscriberNumber}: Jawab via Speakerphone`);
          } else {
            st.togglePhoneOffHook(ph.id);
            showToast(`Ext ${ph.subscriberNumber}: Speakerphone ${ph.offHook ? 'OFF' : 'ON'}`);
          }
          break;
        }
        case 'phone-handset': {
          audioEngine.playMechanicalClick(true);
          if (incomingRinging && !ph.offHook) {
            st.answerCallOnPhone(ph.id);
            showToast(`Ext ${ph.subscriberNumber}: Gagang diangkat — panggilan dijawab`);
          } else {
            st.togglePhoneOffHook(ph.id);
            showToast(`Ext ${ph.subscriberNumber}: ${ph.offHook ? 'Gagang ditutup (On-Hook)' : 'Gagang diangkat (Off-Hook)'}`);
          }
          break;
        }
        case 'phone-vol-down':
        case 'phone-vol-up': {
          const extTag = ph.subscriberNumber ? `Ext ${ph.subscriberNumber}` : ph.name;
          audioEngine.playMechanicalClick(false);
          showToast(`${extTag}: Volume ${ctrl.actionType === 'phone-vol-up' ? 'Naik (+)' : 'Turun (−)'}`);
          break;
        }
        case 'phone-messages': {
          const extTag = ph.subscriberNumber ? `Ext ${ph.subscriberNumber}` : ph.name;
          audioEngine.playMechanicalClick(false);
          showToast(`${extTag}: Kotak Pesan (${st.ucSmart.messages.length} Voicemail)`);
          break;
        }
        case 'phone-menu': {
          const extTag = ph.subscriberNumber ? `Ext ${ph.subscriberNumber}` : ph.name;
          audioEngine.playMechanicalClick(false);
          showToast(`${extTag}: Menu Pengaturan OpenStage 15 T`);
          break;
        }
        case 'phone-prog-key': {
          const extTag = ph.subscriberNumber ? `Ext ${ph.subscriberNumber}` : ph.name;
          audioEngine.playMechanicalClick(false);
          const idx = Number(ctrl.payload ?? '0');
          if (idx === 0) {
            st.togglePhoneOffHook(ph.id);
            showToast(`${extTag}: Line 1 ${ph.offHook ? 'Ditutup' : 'Aktif'}`);
          } else if (idx === 1) {
            st.hangupOnPhone(ph.id);
            showToast(`${extTag}: Panggilan diakhiri (Line 2)`);
          } else if (idx === 2) {
            st.dialFromPhone(ph.id, '1100');
            showToast(`${extTag}: Speed Dial Operator (1100)`);
          } else if (idx === 3) {
            st.dialFromPhone(ph.id, '4444');
            showToast(`${extTag}: Speed Dial Tower PK (4444)`);
          } else if (idx === 4) {
            showToast(`${extTag}: Mode Transfer dibuka di Panel Telepon`);
          } else if (idx === 5) {
            st.triggerPhonePickupKey(ph.id);
            showToast(`${extTag}: Call Pickup Grup dipicu`);
          } else if (idx === 6) {
            st.setActiveTab('wbm');
            showToast(`${extTag}: Membuka Call Forwarding (WBM)`);
          } else {
            st.updatePhoneConfig(ph.id, { dialBuffer: '' });
            showToast(`${extTag}: Dial buffer dibersihkan`);
          }
          break;
        }
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownX = e.clientX;
      pointerDownY = e.clientY;
      if (usePbxStore.getState().vrMode) {
        vrDragging = true;
        vrLastX = e.clientX;
        vrLastY = e.clientY;
      }
      updatePointer(e);
      raycaster.setFromCamera(pointer, camera);
      const hitCtrl = pickVisibleControl();
      if (hitCtrl) {
        activeDownControl = hitCtrl;
        hitCtrl.isDown = true;
        if (hitCtrl.actionType === 'laptop-key' || hitCtrl.actionType === 'laptop-enter') {
          e.preventDefault();
        }
      }
    };

    const onMouseDown = (e: MouseEvent) => {
      if (
        activeDownControl &&
        (activeDownControl.actionType === 'laptop-key' || activeDownControl.actionType === 'laptop-enter')
      ) {
        e.preventDefault();
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (activeDownControl && Math.hypot(e.clientX - pointerDownX, e.clientY - pointerDownY) > 6) {
        activeDownControl.isDown = false;
        activeDownControl = null;
      }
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
      const boxHits = raycaster.intersectObjects(hitBoxes, false);
      const hitCtrl = pickVisibleControl(boxHits);
      if (hitCtrl !== hoveredControl) {
        hoveredControl = hitCtrl;
        setHoveredControlTip(hitCtrl ? hitCtrl.label : null);
      }
      if (hitCtrl) {
        floorReticleGroup.visible = false;
        renderer.domElement.style.cursor = 'pointer';
        return;
      }
      if (boxHits.length > 0) {
        floorReticleGroup.visible = false;
        renderer.domElement.style.cursor = 'pointer';
        return;
      }
      const floorPt = pickVisibleFloorPoint();
      if (floorPt) {
        floorReticleGroup.position.set(floorPt.x, 0.015, floorPt.z);
        floorReticleGroup.visible = true;
        renderer.domElement.style.cursor = 'pointer';
      } else {
        floorReticleGroup.visible = false;
        renderer.domElement.style.cursor = 'grab';
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      vrDragging = false;
      const downCtrl = activeDownControl;
      if (activeDownControl) {
        activeDownControl.isDown = false;
        activeDownControl = null;
      }
      const dist = Math.hypot(e.clientX - pointerDownX, e.clientY - pointerDownY);
      if (dist > 6) return;

      updatePointer(e);
      raycaster.setFromCamera(pointer, camera);
      const boxHits = raycaster.intersectObjects(hitBoxes, false);
      const hitCtrl = pickVisibleControl(boxHits) || downCtrl;
      if (hitCtrl) {
        hitCtrl.pulseUntil = performance.now() + 160;
        executeControlAction(hitCtrl);
        return;
      }

      if (boxHits.length > 0) {
        const deviceId = boxHits[0].object.userData.deviceId as string;
        if (deviceId) {
          if (
            !pabxRackOpen &&
            (deviceId === 'pabx-ex' || deviceId === 'pabx-dc' || deviceId === 'pabx-cab')
          ) {
            audioEngine.playMechanicalClick(true);
            pabxRackOpen = true;
            syncRackDoorLabels();
            showToast('Pintu Rak PABX dibuka — klik unit PABX atau klik pintu untuk menutup');
            return;
          }
          usePbxStore.getState().selectDevice(deviceId, true);
          focusOnDevice(deviceId);
          if (deviceId === 'pc-maint' || deviceId === 'pc-operator' || deviceId === 'pc-billing') {
            requestAnimationFrame(() => {
              const el = getEditableLaptopInput();
              el?.focus({ preventScroll: true });
            });
          }
        }
        return;
      }

      const floorPt = pickVisibleFloorPoint();
      if (floorPt) {
        movePovAboveFloor(floorPt);
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('mousedown', onMouseDown);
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
      renderer.shadowMap.needsUpdate = true;
    }

    // Animation Loop (paced properly for software WebGL via afterDraw)
    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();

    // Reference-cached state snapshots for zero-GC, high-FPS tick execution
    const ringingExts = new Set<string>();
    const ringingCallerByExt = new Map<string, string>();
    const connectedPeerByExt = new Map<string, string>();
    const phoneByDeviceId = new Map<string, (typeof phones)[number]>();
    const extByCallno = new Map<string, ReturnType<typeof usePbxStore.getState>['extensions'][number]>();
    let cachedActiveCallsRef: unknown = null;
    let cachedPhonesRef: unknown = null;
    let cachedExtensionsRef: unknown = null;
    let cachedReachCablesRef: unknown = null;
    let cachedReachPowerRef: unknown = null;
    let reachableWbm = true;
    let connectedAtt = true;
    let connectedBill = true;
    let lastCordSig = '';
    let prevPoolCount = 0;
    let lastLabelMetaSig = '';
    let lastClockSecKey = -1;
    let cachedTimeStr = '13:15';
    let cachedDateStr = 'TUE 8 DEC 26';
    let shadowDirty = !isSoftwareGl;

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

      // Check programmatic equipment focus (Guided Equipment Tour)
      if (state.deviceFocusNonce !== lastDeviceFocusNonce) {
        lastDeviceFocusNonce = state.deviceFocusNonce;
        if (
          state.tourActive &&
          (state.selectedDeviceId === 'pabx-ex' ||
            state.selectedDeviceId === 'pabx-dc' ||
            state.selectedDeviceId === 'pabx-cab')
        ) {
          pabxRackOpen = true;
          syncRackDoorLabels();
        }
        focusOnDevice(state.selectedDeviceId);
      }

      // VR 360° mode toggle handling
      if (state.vrMode !== lastVrMode) {
        lastVrMode = state.vrMode;
        controls.enabled = !state.vrMode;
        if (state.vrMode) {
          camera.position.set(0, 1.9, 2.2);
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
        camera.position.x = THREE.MathUtils.clamp(camera.position.x, -15.1, 15.1);
        camera.position.y = THREE.MathUtils.clamp(camera.position.y, 0.65, 6.38);
        camera.position.z = THREE.MathUtils.clamp(camera.position.z, -4.1, 16.6);
        const lx = Math.sin(vrYaw) * Math.cos(vrPitch);
        const ly = Math.sin(vrPitch);
        const lz = -Math.cos(vrYaw) * Math.cos(vrPitch);
        _vec3A.set(camera.position.x + lx, camera.position.y + ly, camera.position.z + lz);
        camera.lookAt(_vec3A);
      } else {
        if (transitioning) {
          const camDamp = state.tourActive ? 1.85 : 5.5;
          camera.position.x = THREE.MathUtils.damp(camera.position.x, _camGoalPos.x, camDamp, dt);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, _camGoalPos.y, camDamp, dt);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, _camGoalPos.z, camDamp, dt);
          controls.target.x = THREE.MathUtils.damp(controls.target.x, _camGoalTarget.x, camDamp, dt);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, _camGoalTarget.y, camDamp, dt);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, _camGoalTarget.z, camDamp, dt);
          if (
            camera.position.distanceTo(_camGoalPos) < 0.04 &&
            controls.target.distanceTo(_camGoalTarget) < 0.04
          ) {
            transitioning = false;
          }
        }
        controls.update();
        // Keep camera strictly inside the spacious lab room walls and below ceiling beams
        camera.position.x = THREE.MathUtils.clamp(camera.position.x, -15.1, 15.1);
        camera.position.y = THREE.MathUtils.clamp(camera.position.y, 0.65, 6.38);
        camera.position.z = THREE.MathUtils.clamp(camera.position.z, -4.1, 16.6);
      }

      // Dynamic Indoor Room Lighting (3 Switchable Zones: Server, Phones, Accent)
      const { server: srvLightOn, phones: phLightOn, accent: accLightOn } = state.roomLights;
      const srvLightTarget = srvLightOn ? 24 : 0;
      const phLightTarget = phLightOn ? 24 : 0;
      const accLightTarget = accLightOn ? 12 : 0;

      for (let i = 0; i < zoneLights.server.length; i++) {
        zoneLights.server[i].intensity = THREE.MathUtils.damp(zoneLights.server[i].intensity, srvLightTarget, 12, dt);
      }
      for (let i = 0; i < zoneLights.phones.length; i++) {
        zoneLights.phones[i].intensity = THREE.MathUtils.damp(zoneLights.phones[i].intensity, phLightTarget, 12, dt);
      }
      for (let i = 0; i < zoneLights.accent.length; i++) {
        zoneLights.accent[i].intensity = THREE.MathUtils.damp(zoneLights.accent[i].intensity, accLightTarget, 12, dt);
      }

      const srvSwitchHex = srvLightOn ? 0x10b981 : 0xf59e0b;
      const phSwitchHex = phLightOn ? 0x10b981 : 0xf59e0b;
      const accSwitchHex = accLightOn ? 0x10b981 : 0xf59e0b;
      for (let i = 0; i < switchLedMats.server.length; i++) {
        const m = switchLedMats.server[i];
        m.color.setHex(srvSwitchHex);
        m.emissive.setHex(srvSwitchHex);
        m.emissiveIntensity = srvLightOn ? 1.0 : 0.42;
      }
      for (let i = 0; i < switchLedMats.phones.length; i++) {
        const m = switchLedMats.phones[i];
        m.color.setHex(phSwitchHex);
        m.emissive.setHex(phSwitchHex);
        m.emissiveIntensity = phLightOn ? 1.0 : 0.42;
      }
      for (let i = 0; i < switchLedMats.accent.length; i++) {
        const m = switchLedMats.accent[i];
        m.color.setHex(accSwitchHex);
        m.emissive.setHex(accSwitchHex);
        m.emissiveIntensity = accLightOn ? 1.0 : 0.42;
      }

      const targetHemi = srvLightOn || phLightOn ? 0.52 : accLightOn ? 0.26 : 0.15;
      const targetKey = srvLightOn && phLightOn ? 0.68 : srvLightOn || phLightOn ? 0.38 : 0.06;
      const targetEnv = srvLightOn || phLightOn ? 0.38 : accLightOn ? 0.2 : 0.11;
      const targetRim = accLightOn ? 0.26 : 0.12;
      hemiLight.intensity = THREE.MathUtils.damp(hemiLight.intensity, targetHemi, 8, dt);
      keyLight.intensity = THREE.MathUtils.damp(keyLight.intensity, targetKey, 8, dt);
      scene.environmentIntensity = THREE.MathUtils.damp(scene.environmentIntensity, targetEnv, 8, dt);
      rimLight.intensity = THREE.MathUtils.damp(rimLight.intensity, targetRim, 8, dt);

      // Sync reference-cached Maps & Reachability ONLY when store slices change (zero per-frame GC!)
      const extsChanged = state.extensions !== cachedExtensionsRef;
      if (extsChanged) {
        cachedExtensionsRef = state.extensions;
        extByCallno.clear();
        for (let i = 0; i < state.extensions.length; i++) {
          extByCallno.set(state.extensions[i].callno, state.extensions[i]);
        }
      }
      if (state.activeCalls !== cachedActiveCallsRef || extsChanged) {
        cachedActiveCallsRef = state.activeCalls;
        ringingExts.clear();
        ringingCallerByExt.clear();
        connectedPeerByExt.clear();
        for (let i = 0; i < state.activeCalls.length; i++) {
          const c = state.activeCalls[i];
          const callerDisp = extByCallno.get(c.callerNumber)?.displayName || c.callerName || '';
          const callerIdentity =
            callerDisp && callerDisp.toLowerCase() !== c.callerNumber.toLowerCase()
              ? `${c.callerNumber} ${callerDisp}`
              : c.callerNumber;

          if (c.status === 'ringing' || c.status === 'recall') {
            for (let j = 0; j < c.targetExtensions.length; j++) {
              const tgt = c.targetExtensions[j];
              ringingExts.add(tgt);
              if (!ringingCallerByExt.has(tgt)) {
                ringingCallerByExt.set(tgt, callerIdentity);
              }
            }
          } else if (c.status === 'connected') {
            const ansExt = c.connectedExtension || c.calleeNumber;
            const ansDisp =
              (c.connectedExtension && extByCallno.get(c.connectedExtension)?.displayName) ||
              extByCallno.get(ansExt)?.displayName ||
              c.calleeName ||
              '';
            const ansIdentity =
              ansDisp && ansDisp.toLowerCase() !== ansExt.toLowerCase()
                ? `${ansExt} ${ansDisp}`
                : ansExt;

            if (c.callerNumber) {
              connectedPeerByExt.set(c.callerNumber, ansIdentity);
            }
            if (ansExt) {
              connectedPeerByExt.set(ansExt, callerIdentity);
            }
            if (c.conferenceParty) {
              connectedPeerByExt.set(c.conferenceParty, callerIdentity);
            }
          }
        }
      }
      if (state.phones !== cachedPhonesRef) {
        cachedPhonesRef = state.phones;
        phoneByDeviceId.clear();
        for (let i = 0; i < state.phones.length; i++) {
          phoneByDeviceId.set(state.phones[i].deviceId, state.phones[i]);
        }
      }
      if (state.cables !== cachedReachCablesRef || state.power !== cachedReachPowerRef) {
        cachedReachCablesRef = state.cables;
        cachedReachPowerRef = state.power;
        const dcOn = isDevicePowered('pabx-dc', state.power);
        reachableWbm = dcOn && !!findCablePath('pc-maint', 'pabx-dc', state.cables, state.power);
        connectedAtt = dcOn && !!findCablePath('pc-operator', 'pabx-dc', state.cables, state.power);
        connectedBill = dcOn && !!findCablePath('pc-billing', 'pabx-dc', state.cables, state.power);
      }

      // Update Device LEDs, Screens, OpenStage 15 T Live LCDs, Ringing Halos, Selection Rings
      const pulseWave = 0.5 + 0.5 * Math.sin(now * 0.008);
      const clockSecKey = Math.floor(Date.now() / 1000);
      if (clockSecKey !== lastClockSecKey) {
        lastClockSecKey = clockSecKey;
        const formatted = formatPhoneClockOpenStage(new Date());
        cachedTimeStr = formatted.timeStr;
        cachedDateStr = formatted.dateStr;
      }

      // Detect active off-hook phone for immersive Left-Ear Handset POV + Live Connected Coiled Cord
      let liftedPhone: (typeof phones)[number] | undefined;
      for (let i = 0; i < state.phones.length; i++) {
        if (state.phones[i].offHook) {
          liftedPhone = state.phones[i];
          break;
        }
      }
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
        const swayX = Math.sin(now * 0.0021) * 0.003 * handsetLiftT;
        const swayY = Math.cos(now * 0.0017) * 0.0025 * handsetLiftT;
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

        camera.updateMatrixWorld(true);
        const liftedRig = rigs.get(activeCordDeviceId);
        if (liftedRig?.handsetBaseJackLocal) {
          fpCordAnchor.getWorldPosition(_cordStart);
          _cordEnd.copy(liftedRig.handsetBaseJackLocal).applyMatrix4(liftedRig.group.matrixWorld);
          const cordSig = `${_cordStart.x.toFixed(3)},${_cordStart.y.toFixed(3)},${_cordStart.z.toFixed(3)}|${activeCordDeviceId}`;
          if (cordSig !== lastCordSig) {
            lastCordSig = cordSig;
            updateDynamicCoiledCordMesh(liveHandsetCord, _cordStart, _cordEnd);
          }
          liveHandsetCord.visible = true;
        } else {
          liveHandsetCord.visible = false;
        }
      } else {
        fpHandset.visible = false;
        liveHandsetCord.visible = false;
        activeCordDeviceId = null;
        lastCordSig = '';
      }

      rigs.forEach((rig) => {
        const powered = isDevicePowered(rig.deviceId, state.power);
        const ph = rig.phoneLcd || rig.ringHalo ? phoneByDeviceId.get(rig.deviceId) : undefined;
        const isRinging = !!(ph && ringingExts.has(ph.subscriberNumber) && powered);

        // Hide desk handset & resting coiled cord while lifted to user's left ear (replaced by live stretched cord)
        const isHandsetActive = !!(
          ph &&
          (ph.offHook || (rig.deviceId === activeCordDeviceId && handsetLiftT > 0.01))
        );
        if (rig.handsetMesh && ph) {
          const nextVis = !isHandsetActive;
          if (rig.handsetMesh.visible !== nextVis) {
            rig.handsetMesh.visible = nextVis;
            shadowDirty = true;
          }
        }
        if (rig.restingCoilMesh && ph) {
          rig.restingCoilMesh.visible = !isHandsetActive;
        }

        for (let i = 0; i < rig.powerLeds.length; i++) {
          const m = rig.powerLeds[i];
          m.emissiveIntensity = powered ? 0.85 : 0.0;
          if (!rig.phoneLcd) {
            m.color.setHex(powered ? 0x10b981 : 0x1e293b);
          }
        }
        for (let i = 0; i < rig.activityLeds.length; i++) {
          rig.activityLeds[i].emissiveIntensity = powered ? 0.32 + pulseWave * 0.45 : 0.0;
        }

        // Live OpenStage 15 T LCD Screen (Exact Reference 2-Line Template, Anti-Glare)
        if (rig.phoneLcd && ph) {
          const ext = extByCallno.get(ph.subscriberNumber);
          const reg = isPhoneRegistered(ph, state);
          const extNumber = ph.subscriberNumber.trim() || '----';
          const isUnconfigured = !ph.subscriberNumber.trim() && !ph.ipAddress.trim() && !ph.serverIp.trim();
          const extName = isUnconfigured ? 'KOSONG / BELUM DIINSTAL' : ext?.displayName || ph.name;
          const incomingCaller = isRinging ? ringingCallerByExt.get(ph.subscriberNumber) || '' : '';
          const connectedPeer = powered ? connectedPeerByExt.get(ph.subscriberNumber) || '' : '';
          const lcdKey = `${clockSecKey}|${powered ? 1 : 0}|${isRinging ? 1 : 0}|${incomingCaller}|${connectedPeer}|${ph.offHook ? 1 : 0}|${ph.dialBuffer}|${reg.registered ? 1 : 0}|${extNumber}|${extName}`;
          if (rig.phoneLcd.lastKey !== lcdKey) {
            rig.phoneLcd.lastKey = lcdKey;
            drawOpenStage15TLcd(rig.phoneLcd.ctx, rig.phoneLcd.canvas.width, rig.phoneLcd.canvas.height, {
              timeStr: cachedTimeStr,
              dateStr: cachedDateStr,
              extNumber,
              extName,
              powered,
              registered: reg.registered,
              ringing: isRinging,
              incomingCaller,
              connectedPeer,
              offHook: ph.offHook,
              dialBuffer: ph.dialBuffer,
            });
            rig.phoneLcd.texture.needsUpdate = true;
          }
        }

        // Live Synchronized 3D Handphone OLED Screen (External PSTN & One-Number Simulator)
        let isMobileRinging = false;
        if (rig.mobileScreen) {
          const signalUp = isSipTrunkLinkOperational(state);
          const extActive = state.activeCalls.find(
            (c) =>
              c.callerNumber === state.externalHandphoneCaller ||
              c.type === 'external-in' ||
              !!c.mobileRingingNumber
          );
          const lastTrace = state.trunkTraces[0];
          const recentBlocked =
            !extActive &&
            lastTrace &&
            lastTrace.outcome === 'Rejected (Blacklist)' &&
            lastTrace.callerNumber === state.externalHandphoneCaller;
          let callState: 'idle' | 'ringing-out' | 'ringing-in' | 'connected' | 'blocked' = 'idle';
          let remoteInfo = signalUp
            ? 'Siap uji DID SIP Trunk & Blacklist'
            : 'Jalur SIP Trunk PABX belum UP';
          if (extActive) {
            if (extActive.status === 'connected') {
              callState = 'connected';
              remoteInfo = `Terhubung: ${extActive.calleeName} (${extActive.connectedExtension || extActive.calleeNumber})`;
            } else if (extActive.mobileRingingNumber && extActive.type === 'internal') {
              callState = 'ringing-in';
              remoteInfo = `One-Number dari Ext ${extActive.callerNumber}`;
              isMobileRinging = true;
            } else {
              callState = 'ringing-out';
              remoteInfo = `Dering tujuan: Ext ${extActive.calleeNumber}`;
              isMobileRinging = true;
            }
          } else if (recentBlocked) {
            callState = 'blocked';
            remoteInfo = 'Ditolak oleh Blacklist WBM PABX';
          }
          const hhmm = cachedTimeStr.replace(' ', ':');
          const mobKey = `${hhmm}|${signalUp ? 1 : 0}|${state.externalHandphoneCaller}|${state.externalHandphoneDialedDid}|${callState}|${remoteInfo}`;
          if (rig.mobileScreen.lastKey !== mobKey) {
            rig.mobileScreen.lastKey = mobKey;
            drawMobileHandphoneScreen(
              rig.mobileScreen.ctx,
              rig.mobileScreen.canvas.width,
              rig.mobileScreen.canvas.height,
              {
                timeStr: hhmm,
                signalUp,
                callerNumber: state.externalHandphoneCaller,
                dialedDid: state.externalHandphoneDialedDid,
                callState,
                remoteInfo,
              }
            );
            rig.mobileScreen.texture.needsUpdate = true;
          }
        }

        // Live Synchronized 3D Laptop Displays (mirrors right-hand WBM, Attendant, and Billing panels 1:1)
        if (rig.laptopScreen && powered) {
          const ls = rig.laptopScreen;
          if (ls.kind === 'wbm') {
            const regPhones = state.phones.filter((p) => isPhoneRegistered(p, state).registered).length;
            const licensedIpUsers = state.extensions.filter((e) => e.ipUserLicensed).length;
            const sess = state.wbmSessionUser;
            const wbmKey = [
              reachableWbm ? 1 : 0,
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
              state.extensions,
            ].length; // check reference key below
            const wbmRefKey = `${reachableWbm ? 1 : 0}|${sess ? `${sess.username}:${sess.role}` : 'ANON'}|${state.wbmActiveSection}|${regPhones}|${state.callGroups.length}|${state.sipTrunk.status}|${state.lastBackupTimestamp}|${state.wbmAccounts.length}|${licensedIpUsers}|${state.licenseQuota.maxIpUserLicenses}|${state.extensions === cachedExtensionsRef ? 'E' : state.extensions.length}|${wbmKey}`;
            const wbmExtTag = `${state.extensions.map((e) => `${e.callno}:${e.displayName}:${e.cos}`).join(',')}`;
            const fullWbmKey = `${wbmRefKey}|${wbmExtTag}`;
            if (ls.lastKey !== fullWbmKey) {
              ls.lastKey = fullWbmKey;
              drawLaptopWbmScreen(ls.ctx, ls.canvas.width, ls.canvas.height, {
                reachable: reachableWbm,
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
            const attKey = `${connectedAtt ? 1 : 0}|${state.nightAnswerActive ? 1 : 0}|${state.activeCalls.length}|${state.blfTiles.length}|${state.activeCalls.map((c) => `${c.id}:${c.status}:${c.connectedExtension}`).join(',')}|${state.blfTiles.map((b) => `${b.extension}:${b.label}`).join(',')}`;
            if (ls.lastKey !== attKey) {
              ls.lastKey = attKey;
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
              drawLaptopAttendantScreen(ls.ctx, ls.canvas.width, ls.canvas.height, {
                connected: connectedAtt,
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
            const billKey = `${connectedBill ? 1 : 0}|${state.billingLoggedIn ? 1 : 0}|${state.billingActiveSection}|${state.cdrRecords.length}|${state.cdrRecords[0]?.id || ''}`;
            if (ls.lastKey !== billKey) {
              ls.lastKey = billKey;
              const totalCostIdr = state.cdrRecords.reduce((acc, r) => acc + r.costIdr, 0);
              drawLaptopBillingScreen(ls.ctx, ls.canvas.width, ls.canvas.height, {
                connected: connectedBill,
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
            rig.screenMat.emissiveIntensity = powered ? (isRinging ? 0.56 : 0.44) : 0.0;
            rig.screenMat.color.setHex(powered ? 0x889485 : 0x3b4239);
          } else if (rig.mobileScreen) {
            rig.screenMat.emissiveIntensity = isMobileRinging ? 0.58 : 0.46;
            rig.screenMat.color.setHex(0xffffff);
          } else {
            rig.screenMat.emissiveIntensity = powered ? 0.68 : 0.0;
            rig.screenMat.color.setHex(powered ? 0x1a1f28 : 0x0b0e13);
          }
        }
        if (rig.keyboardMat) {
          rig.keyboardMat.emissiveIntensity = powered ? 0.42 : 0.0;
        }
        rig.selectRing.visible = state.selectedDeviceId === rig.deviceId;

        if (rig.ringHalo) {
          const haloActive = isRinging || isMobileRinging;
          rig.ringHalo.visible = haloActive;
          if (haloActive) {
            const s = 1.0 + 0.14 * Math.sin(now * 0.015);
            rig.ringHalo.scale.set(s, s, 1);
          }
        }
      });

      // Animate Physical Depression, Spring-Back, Rocker Tilt & Hover/Press Glow on ALL Interactive 3D Controls
      for (let i = 0; i < allInteractiveControls.length; i++) {
        const ctrl = allInteractiveControls[i];
        const pressed = ctrl.isDown || now < ctrl.pulseUntil;
        const hovered = hoveredControl === ctrl;

        if (ctrl.pressAxis === 'rotX') {
          const isRoomSwitch = ctrl.actionType === 'room-light-toggle';
          const switchOn = isRoomSwitch
            ? !!state.roomLights[(ctrl.payload || 'server') as RoomLightZone]
            : isDevicePowered(ctrl.deviceId, state.power);
          const baseTilt = isRoomSwitch ? (switchOn ? -0.24 : 0.24) : switchOn ? 0.26 : -0.26;
          const pressNudge = pressed ? (baseTilt > 0 ? -0.16 : 0.16) : 0;
          ctrl.currentOffset = THREE.MathUtils.damp(ctrl.currentOffset, baseTilt + pressNudge, 24, dt);
          ctrl.mesh.rotation.x = ctrl.restValue + ctrl.currentOffset;
        } else {
          let extraLift = 0;
          if (ctrl.payload === 'hookswitch') {
            const ph = phoneByDeviceId.get(ctrl.deviceId);
            if (ph?.offHook) extraLift = 0.011;
          }
          const targetOffset = pressed ? ctrl.pressTravel : extraLift;
          ctrl.currentOffset = THREE.MathUtils.damp(ctrl.currentOffset, targetOffset, 30, dt);
          if (ctrl.pressAxis === 'y') {
            ctrl.mesh.position.y = ctrl.restValue + ctrl.currentOffset;
          } else {
            ctrl.mesh.position.z = ctrl.restValue + ctrl.currentOffset;
          }
        }

        if (ctrl.highlightMat) {
          if (ctrl.actionType === 'room-light-toggle') {
            const zoneOn = !!state.roomLights[(ctrl.payload || 'server') as RoomLightZone];
            if (ctrl.baseEmissiveIntensity > 0) {
              const restIntensity = zoneOn ? ctrl.baseEmissiveIntensity : 0.03;
              if (pressed) {
                ctrl.highlightMat.emissive.setHex(0x38bdf8);
                ctrl.highlightMat.emissiveIntensity = 0.55;
              } else if (hovered) {
                ctrl.highlightMat.emissive.setHex(0x38bdf8);
                ctrl.highlightMat.emissiveIntensity = zoneOn ? 1.0 : 0.25;
              } else {
                ctrl.highlightMat.emissive.setHex(ctrl.baseEmissiveHex);
                ctrl.highlightMat.emissiveIntensity = THREE.MathUtils.damp(
                  ctrl.highlightMat.emissiveIntensity,
                  restIntensity,
                  12,
                  dt
                );
              }
            } else if (pressed) {
              ctrl.highlightMat.emissive.setHex(0x38bdf8);
              ctrl.highlightMat.emissiveIntensity = 0.42;
            } else if (hovered) {
              ctrl.highlightMat.emissive.setHex(0x38bdf8);
              ctrl.highlightMat.emissiveIntensity = 0.2;
            } else {
              ctrl.highlightMat.emissive.setHex(0x000000);
              ctrl.highlightMat.emissiveIntensity = 0;
            }
          } else if (pressed) {
            ctrl.highlightMat.emissive.setHex(0x38bdf8);
            ctrl.highlightMat.emissiveIntensity = 0.42;
          } else if (hovered) {
            ctrl.highlightMat.emissive.setHex(0x38bdf8);
            ctrl.highlightMat.emissiveIntensity = 0.2;
          } else {
            ctrl.highlightMat.emissive.setHex(ctrl.baseEmissiveHex);
            ctrl.highlightMat.emissiveIntensity = ctrl.baseEmissiveIntensity;
          }
        }
      }

      // Animate Signal Packets along active cables
      let poolIdx = 0;
      if (state.packetsEnabled) {
        const epochNow = Date.now();
        for (let i = 0; i < state.packetPulses.length; i++) {
          const p = state.packetPulses[i];
          const age = epochNow - p.createdAt;
          if (age > p.durationMs) continue;
          const progress = (age % 1200) / 1200;
          for (let j = 0; j < p.cableIds.length; j++) {
            if (poolIdx >= packetPool.length) break;
            const curve = cableCurves.get(p.cableIds[j]);
            if (!curve) continue;
            const orb = packetPool[poolIdx++];
            curve.getPointAt(progress, _vec3B);
            orb.position.copy(_vec3B);
            (orb.material as THREE.MeshBasicMaterial).color.set(p.color);
            orb.visible = true;
          }
        }
        if (state.activeCalls.length > 0 && poolIdx < packetPool.length) {
          const callT = (now * 0.00085) % 1;
          const colorHex = state.activeCalls.some((c) => c.type === 'group')
            ? '#facc15'
            : state.activeCalls.some((c) => c.originRoute !== 'internal')
            ? '#f97316'
            : '#10b981';
          const maxAmbient = Math.min(6, state.cables.length);
          for (let i = 0; i < maxAmbient; i++) {
            if (poolIdx >= packetPool.length) break;
            const curve = cableCurves.get(state.cables[i].id);
            if (!curve) continue;
            const orb = packetPool[poolIdx++];
            curve.getPointAt(callT, _vec3B);
            orb.position.copy(_vec3B);
            (orb.material as THREE.MeshBasicMaterial).color.set(colorHex);
            orb.visible = true;
          }
        }
      }
      for (let i = poolIdx; i < prevPoolCount; i++) {
        packetPool[i].visible = false;
      }
      prevPoolCount = poolIdx;

      floorLanOutlets.forEach((outlet, devId) => {
        const linkUp =
          outlet.active &&
          !!state.power['PHONE-ALL'] &&
          (devId === 'phone-analog' || !!state.power['SW-ALL']);
        outlet.linkLedMat.emissive.setHex(linkUp ? 0x22c55e : 0x000000);
        outlet.linkLedMat.emissiveIntensity = linkUp ? 1.4 : 0;
      });

      const targetDoorRot = pabxRackOpen ? -1.72 : 0;
      if (Math.abs(targetDoorRot - pabxRackDoorPivot.rotation.y) > 0.002) {
        pabxRackDoorPivot.rotation.y = THREE.MathUtils.damp(
          pabxRackDoorPivot.rotation.y,
          targetDoorRot,
          9.5,
          dt
        );
        shadowDirty = true;
      } else if (pabxRackDoorPivot.rotation.y !== targetDoorRot) {
        pabxRackDoorPivot.rotation.y = targetDoorRot;
        shadowDirty = true;
      }

      if (shadowDirty && !isSoftwareGl) {
        renderer.shadowMap.needsUpdate = true;
        shadowDirty = false;
      }

      if (floorPulseActive) {
        const pulseElapsed = (now - floorPulseStart) / 550;
        if (pulseElapsed >= 1) {
          floorPulseActive = false;
          floorPulseRing.visible = false;
        } else {
          const s = 1 + pulseElapsed * 2.1;
          floorPulseRing.scale.set(s, s, 1);
          floorPulseMat.opacity = 0.85 * (1 - pulseElapsed);
        }
      }

      renderer.render(scene, camera);

      // Zero-Re-Render Direct DOM Label Positioning at Native Refresh Rate
      if (state.show3dLabels) {
        const w = container?.clientWidth || 1;
        const h = container?.clientHeight || 1;
        let metaSig = '';
        let metaChanged = false;

        for (let i = 0; i < HARDWARE_DEVICES.length; i++) {
          const dev = HARDWARE_DEVICES[i];
          const rig = rigs.get(dev.id);
          if (!rig) continue;
          _vec3A.copy(rig.group.position).add(rig.labelOffset);
          _vec3A.project(camera);
          const inFront = _vec3A.z < 1 && _vec3A.z > -1;
          const sx = ((_vec3A.x + 1) / 2) * w;
          const sy = ((-_vec3A.y + 1) / 2) * h;
          const vis = inFront && sx > 20 && sx < w - 20 && sy > 20 && sy < h - 20;

          const btn = labelBtnRefs.current[dev.id];
          if (btn) {
            btn.style.display = vis ? '' : 'none';
            if (vis) {
              btn.style.transform = `translate3d(${Math.round(sx)}px, ${Math.round(sy)}px, 0) translate(-50%, -100%)`;
            }
          }

          const ph = phoneByDeviceId.get(dev.id);
          const reg = ph ? isPhoneRegistered(ph, state).registered : undefined;
          const isRinging = !!(ph && ringingExts.has(ph.subscriberNumber));
          const powered = isDevicePowered(dev.id, state.power);
          const selected = state.selectedDeviceId === dev.id;
          const extNumLabel = ph?.subscriberNumber.trim() || '';
          const extDispLabel = extNumLabel ? extByCallno.get(extNumLabel)?.displayName || '' : '';
          const incCallerLabel = isRinging && extNumLabel ? ringingCallerByExt.get(extNumLabel) || '' : '';
          const connPeerLabel = powered && extNumLabel ? connectedPeerByExt.get(extNumLabel) || '' : '';
          metaSig += `${dev.id}:${powered ? 1 : 0}:${selected ? 1 : 0}:${isRinging ? 1 : 0}:${incCallerLabel}:${connPeerLabel}:${reg === undefined ? 2 : reg ? 1 : 0}:${extNumLabel}:${extDispLabel};`;
        }

        if (metaSig !== lastLabelMetaSig) {
          lastLabelMetaSig = metaSig;
          metaChanged = true;
        }

        if (metaChanged) {
          const nextLabels: ProjectedLabel[] = [];
          for (let i = 0; i < HARDWARE_DEVICES.length; i++) {
            const dev = HARDWARE_DEVICES[i];
            const rig = rigs.get(dev.id);
            if (!rig) continue;
            _vec3A.copy(rig.group.position).add(rig.labelOffset);
            _vec3A.project(camera);
            const inFront = _vec3A.z < 1 && _vec3A.z > -1;
            const sx = ((_vec3A.x + 1) / 2) * w;
            const sy = ((-_vec3A.y + 1) / 2) * h;
            const ph = phoneByDeviceId.get(dev.id);
            const reg = ph ? isPhoneRegistered(ph, state).registered : undefined;
            const powered = isDevicePowered(dev.id, state.power);
            const isRinging = !!(ph && ringingExts.has(ph.subscriberNumber));
            const subNum = ph?.subscriberNumber.trim() || '';
            const incomingCaller = isRinging && subNum ? ringingCallerByExt.get(subNum) || '' : '';
            const connectedPeer = powered && subNum ? connectedPeerByExt.get(subNum) || '' : '';
            let labelShort = dev.shortName;
            if (ph && dev.id.startsWith('phone-new-')) {
              const slotIdx = dev.id.replace('phone-new-', '');
              const sub = ph.subscriberNumber.trim();
              if (sub) {
                const matchedExt = extByCallno.get(sub);
                labelShort = `${matchedExt?.displayName || `Slot Baru #${slotIdx}`} (${sub})`;
              } else {
                labelShort = `Slot Baru #${slotIdx} (Kosong)`;
              }
            }
            nextLabels.push({
              id: dev.id,
              shortName: labelShort,
              x: sx,
              y: sy,
              visible: inFront && sx > 20 && sx < w - 20 && sy > 20 && sy < h - 20,
              powered,
              selected: state.selectedDeviceId === dev.id,
              ringing: isRinging,
              incomingCaller: incomingCaller || undefined,
              connectedPeer: connectedPeer || undefined,
              registered: reg,
            });
          }
          setLabels(nextLabels);
        }
      }

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    }

    tick();

    return () => {
      disposed = true;
      focusDeviceRef.current = null;
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('mousedown', onMouseDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      liveHandsetCord.geometry.dispose();
      (liveHandsetCord.material as THREE.Material).dispose();
      reticleOuter.geometry.dispose();
      reticleOuterMat.dispose();
      reticleInner.geometry.dispose();
      reticleInnerMat.dispose();
      floorPulseRing.geometry.dispose();
      floorPulseMat.dispose();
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
        <div className="max-w-md rounded-xl border border-slate-700 bg-slate-900 p-6">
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
        <div className="pointer-events-none absolute top-3 left-1/2 z-10 -translate-x-1/2 rounded-md border border-sky-500/40 bg-slate-900/95 px-3 py-1 text-xs font-medium text-sky-300">
          Mode VR / 360° Aktif — Seret mouse/sentuh untuk melihat sekeliling ruangan lab
        </div>
      )}

      {/* Live Interactive 3D Button Hover / Press Feedback Badge */}
      {(actionToast || hoveredControlTip) && (
        <div className="pointer-events-none absolute bottom-14 left-1/2 z-20 -translate-x-1/2 whitespace-nowrap rounded-md border border-sky-500/45 bg-slate-900/95 px-3 py-1 text-xs font-medium text-sky-200 shadow-lg">
          {actionToast || `${hoveredControlTip} · Klik untuk tekan`}
        </div>
      )}

      {/* Quick Handset Lift/Lower & Call Status Action for Selected or Active OpenStage 15 T Phone */}
      {hudPhone && (
        <div className="pointer-events-auto absolute bottom-3 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2 rounded-lg border border-slate-700/90 bg-slate-900/95 px-3 py-1.5 shadow-lg">
          <span className="font-mono text-xs font-semibold text-sky-300">
            {hudPhone.subscriberNumber.trim() ? `Ext ${hudPhone.subscriberNumber}` : hudPhone.name}
          </span>
          {hudIncomingCaller && (
            <span className="rounded bg-amber-500/20 px-2 py-0.5 font-mono text-[11px] font-semibold text-amber-300">
              Masuk: {hudIncomingCaller}
            </span>
          )}
          {!hudIncomingCaller && hudConnectedPeer && (
            <span className="rounded bg-emerald-500/20 px-2 py-0.5 font-mono text-[11px] font-semibold text-emerald-300">
              Terhubung: {hudConnectedPeer}
            </span>
          )}
          {hudIncomingCall ? (
            <button
              type="button"
              onClick={() => answerCallOnPhone(hudPhone.id)}
              className="rounded-md bg-emerald-600 px-3 py-1 text-xs font-semibold text-white transition-colors hover:bg-emerald-500"
            >
              Angkat ({hudIncomingCaller})
            </button>
          ) : hudConnectedCall ? (
            <button
              type="button"
              onClick={() => hangupOnPhone(hudPhone.id)}
              className="rounded-md bg-rose-600 px-3 py-1 text-xs font-semibold text-white transition-colors hover:bg-rose-500"
            >
              Tutup ({hudConnectedPeer})
            </button>
          ) : (
            <button
              type="button"
              onClick={() => togglePhoneOffHook(hudPhone.id)}
              className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors ${
                hudPhone.offHook
                  ? 'bg-rose-600 text-white hover:bg-rose-500'
                  : 'bg-sky-600 text-white hover:bg-sky-500'
              }`}
            >
              {hudPhone.offHook ? 'Tutup Gagang (On-Hook)' : 'Angkat Gagang (Off-Hook)'}
            </button>
          )}
        </div>
      )}

      {/* Projected 3D Labels (solid rgba surface, direct DOM transform for zero-churn 60+ fps) */}
      {show3dLabels && (
        <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
          {labels.map((lbl) => (
            <button
              key={lbl.id}
              ref={(el) => {
                labelBtnRefs.current[lbl.id] = el;
              }}
              type="button"
              onClick={() => {
                selectDevice(lbl.id, true);
                focusDeviceRef.current?.(lbl.id);
              }}
              style={{
                display: lbl.visible ? undefined : 'none',
                transform: `translate3d(${Math.round(lbl.x)}px, ${Math.round(lbl.y)}px, 0) translate(-50%, -100%)`,
              }}
              className={`pointer-events-auto absolute top-0 left-0 whitespace-nowrap rounded border px-1.5 py-0.5 text-[10px] font-medium transition-colors ${
                lbl.ringing
                  ? 'border-amber-400 bg-amber-950/95 text-amber-200'
                  : lbl.connectedPeer
                  ? 'border-emerald-400 bg-emerald-950/95 text-emerald-200'
                  : lbl.selected
                  ? 'border-sky-400 bg-slate-900/95 text-sky-200'
                  : lbl.powered
                  ? 'border-slate-700 bg-slate-900/90 text-slate-200 hover:border-sky-400'
                  : 'border-slate-800 bg-slate-950/90 text-slate-500'
              }`}
            >
              <span>{lbl.shortName}</span>
              {lbl.ringing && (
                <span className="ml-1 text-amber-300">
                  · {lbl.incomingCaller ? `MASUK: ${lbl.incomingCaller}` : 'RING'}
                </span>
              )}
              {!lbl.ringing && lbl.connectedPeer && (
                <span className="ml-1 text-emerald-300">· {`TERHUBUNG: ${lbl.connectedPeer}`}</span>
              )}
              {!lbl.powered && <span className="ml-1 text-rose-400">· OFF</span>}
              {lbl.powered && lbl.registered === false && (
                <span className="ml-1 text-amber-400">· UNREG</span>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
