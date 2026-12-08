import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CABLE_COLOR_HEX, HARDWARE_DEVICES } from '../data/hardwareCatalog';
import { isDevicePowered, isPhoneRegistered, usePbxStore } from '../store/usePbxStore';
import type { CameraPresetId } from '../types/pbx';
import { buildHardwareDeviceRig, buildLabRoomEnvironment, type DeviceMeshRig } from './labModels';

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
  const [labels, setLabels] = useState<ProjectedLabel[]>([]);
  const [webglError, setWebglError] = useState<string | null>(null);

  const show3dLabels = usePbxStore((s) => s.show3dLabels);
  const vrMode = usePbxStore((s) => s.vrMode);
  const selectDevice = usePbxStore((s) => s.selectDevice);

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
      0.1,
      90
    );
    camera.position.set(...CAMERA_PRESETS.isometric.pos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.maxPolarAngle = Math.PI / 2 - 0.04;
    controls.minDistance = 2.0;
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
    let vrDragging = false;
    let vrLastX = 0;
    let vrLastY = 0;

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

      // Update Device LEDs, Screens, Ringing Halos, Selection Rings
      const pulseWave = 0.5 + 0.5 * Math.sin(now * 0.008);
      rigs.forEach((rig) => {
        const powered = isDevicePowered(rig.deviceId, state.power);
        rig.powerLeds.forEach((m) => {
          m.emissiveIntensity = powered ? 1.5 : 0.0;
          m.color.setHex(powered ? 0x10b981 : 0x1e293b);
        });
        rig.activityLeds.forEach((m) => {
          m.emissiveIntensity = powered ? 0.5 + pulseWave * 1.1 : 0.0;
        });
        if (rig.screenMat) {
          rig.screenMat.emissiveIntensity = powered ? 0.65 : 0.0;
          rig.screenMat.color.setHex(powered ? 0xffffff : 0x0f172a);
        }
        rig.selectRing.visible = state.selectedDeviceId === rig.deviceId;

        if (rig.ringHalo) {
          const ph = state.phones.find((p) => p.deviceId === rig.deviceId);
          const isRinging = !!(ph && ringingExts.has(ph.subscriberNumber) && powered);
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
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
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

      {/* Projected 3D Labels (solid rgba surface, no backdrop-filter over WebGL) */}
      {show3dLabels && (
        <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
          {labels.map(
            (lbl) =>
              lbl.visible && (
                <button
                  key={lbl.id}
                  type="button"
                  onClick={() => selectDevice(lbl.id, true)}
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
