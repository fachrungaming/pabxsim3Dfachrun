import * as THREE from 'three';
import type { HardwareDevice } from '../types/pbx';

export interface DeviceMeshRig {
  deviceId: string;
  group: THREE.Group;
  hitBox: THREE.Mesh;
  powerLeds: THREE.MeshStandardMaterial[];
  activityLeds: THREE.MeshStandardMaterial[];
  screenMat?: THREE.MeshStandardMaterial;
  screenOnTexture?: THREE.CanvasTexture;
  ringHalo?: THREE.Mesh;
  selectRing: THREE.Mesh;
  portAnchors: Map<string, THREE.Vector3>;
  labelOffset: THREE.Vector3;
}

// === Procedural Canvas Textures (Zero external images, SRGBColorSpace) ===

export function createFloorTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#111827';
  ctx.fillRect(0, 0, 512, 512);

  // Anti-static server room raised floor tiles
  const step = 128;
  for (let y = 0; y < 512; y += step) {
    for (let x = 0; x < 512; x += step) {
      const shade = ((x / step + y / step) % 2 === 0) ? '#151e2e' : '#131b2a';
      ctx.fillStyle = shade;
      ctx.fillRect(x + 2, y + 2, step - 4, step - 4);
      // Subtle speckle
      ctx.fillStyle = 'rgba(148,163,184,0.04)';
      ctx.fillRect(x + 12, y + 12, step - 24, step - 24);
    }
  }
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 3;
  for (let i = 0; i <= 512; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 6);
  tex.anisotropy = maxAniso;
  return tex;
}

function createMonitorScreenTexture(kind: 'wbm' | 'attendant' | 'billing', maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d')!;

  if (kind === 'wbm') {
    // Authentic Unify OpenScape Business Assistant (Charcoal + Lime-Green #8dc63f Metro Tiles)
    ctx.fillStyle = '#eef0f2';
    ctx.fillRect(0, 0, 512, 320);
    // Charcoal Brand Header
    ctx.fillStyle = '#2b2e33';
    ctx.fillRect(0, 0, 512, 30);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText('UNIFY', 14, 21);
    ctx.font = '13px sans-serif';
    ctx.fillStyle = '#e5e7eb';
    ctx.fillText('OpenScape Business Assistant', 310, 20);
    // Signature Lime-Green Bar
    ctx.fillStyle = '#8dc63f';
    ctx.fillRect(0, 30, 512, 18);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px monospace';
    ctx.fillText('Node 2 (SLAVE · 172.16.10.10)        @fachrunhdyt    [Logout]', 14, 43);
    // White Top Menu Bar
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 48, 512, 22);
    ctx.fillStyle = '#374151';
    ctx.font = 'bold 10px sans-serif';
    ctx.fillText('Home   Administrators   Setup   Expert mode   Backup   License   Service', 12, 63);
    // Metro Tiles Row 1: OpenScape Business X8 (Dark) + Licensing (Light Gray)
    ctx.fillStyle = '#32363c';
    ctx.fillRect(14, 80, 290, 108);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText('OpenScape Business X8', 24, 102);
    ctx.fillStyle = '#8dc63f';
    ctx.font = '11px monospace';
    ctx.fillText('IP: 172.16.10.10 | SLAVE | SYNC OK', 24, 126);
    ctx.fillStyle = '#d1d5db';
    ctx.fillText('Customer: Bandara Sultan Hasanuddin', 24, 148);
    ctx.fillText('SDHC Health: Last Backup OK', 24, 170);

    ctx.fillStyle = '#d9dde2';
    ctx.fillRect(316, 80, 182, 108);
    ctx.fillStyle = '#1f2937';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText('Licensing', 328, 102);
    ctx.font = '11px monospace';
    ctx.fillText('ID: OSB-UPG-88412', 328, 128);
    ctx.fillStyle = '#15803d';
    ctx.fillText('IP User: ACTIVE', 328, 154);

    // Metro Tiles Row 2: Green Checkmark + Green Inventory + Dark Software
    ctx.fillStyle = '#8dc63f';
    ctx.fillRect(14, 200, 140, 106);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(58, 252);
    ctx.lineTo(78, 272);
    ctx.lineTo(116, 228);
    ctx.stroke();

    ctx.fillStyle = '#8dc63f';
    ctx.fillRect(166, 200, 154, 106);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText('Inventory', 178, 222);
    ctx.font = '11px monospace';
    ctx.fillText('Subscribers: 7', 178, 246);
    ctx.fillText('IP Phones: 6/6', 178, 266);
    ctx.fillText('Call Groups: 1', 178, 286);

    ctx.fillStyle = '#32363c';
    ctx.fillRect(332, 200, 166, 106);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText('Software', 344, 222);
    ctx.fillStyle = '#a3e635';
    ctx.font = '11px monospace';
    ctx.fillText('osbiz_v2_R7.1.0', 344, 250);
    ctx.fillStyle = '#8dc63f';
    ctx.fillText('TELKOM: REG', 344, 276);
  } else if (kind === 'attendant') {
    // Authentic Light Windows OpenScape Business Attendant (SOP 04/SOP/IPABX/2025)
    ctx.fillStyle = '#edf0f4';
    ctx.fillRect(0, 0, 512, 320);
    ctx.fillStyle = '#2b2e33';
    ctx.fillRect(0, 0, 512, 32);
    ctx.fillStyle = '#8dc63f';
    ctx.fillRect(10, 7, 46, 18);
    ctx.fillStyle = '#111827';
    ctx.font = 'bold 11px sans-serif';
    ctx.fillText('UNIFY', 15, 20);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText('OpenScape Business Attendant · Ext 1100', 66, 21);

    // Dial bar
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(10, 40, 412, 26);
    ctx.strokeStyle = '#cbd2d9';
    ctx.strokeRect(10, 40, 412, 26);
    ctx.fillStyle = '#4b5563';
    ctx.font = '11px monospace';
    ctx.fillText('Enter phone number / name -> [Spacebar Quick Dial]', 18, 57);

    // Incoming & Parked panes
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(10, 74, 200, 74);
    ctx.fillRect(220, 74, 202, 74);
    ctx.strokeRect(10, 74, 200, 74);
    ctx.strokeRect(220, 74, 202, 74);
    ctx.fillStyle = '#1f2937';
    ctx.font = 'bold 11px sans-serif';
    ctx.fillText('Incoming calls', 18, 92);
    ctx.fillText('Parked / Held conversations', 228, 92);

    // BLF Grid (Yellow/Green/Red/Gray)
    const blfColors = ['#dcfce7', '#fef9c3', '#fee2e2', '#f8fafc'];
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 4; c++) {
        ctx.fillStyle = blfColors[(r * 4 + c) % 4];
        ctx.fillRect(10 + c * 104, 162 + r * 70, 96, 58);
        ctx.strokeStyle = '#cbd5e1';
        ctx.strokeRect(10 + c * 104, 162 + r * 70, 96, 58);
        ctx.fillStyle = '#111827';
        ctx.font = 'bold 12px monospace';
        ctx.fillText(`Ext ${1201 + r * 100 + c}`, 18 + c * 104, 194 + r * 70);
      }
    }

    // Right Toolbar
    ctx.fillStyle = '#dde2e8';
    ctx.fillRect(432, 32, 80, 288);
    ['Transfer', 'Disconn', 'Consult', 'Toggle', 'Night'].forEach((lbl, idx) => {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(440, 44 + idx * 50, 64, 40);
      ctx.strokeStyle = '#cbd5e1';
      ctx.strokeRect(440, 44 + idx * 50, 64, 40);
      ctx.fillStyle = '#1f2937';
      ctx.font = 'bold 10px sans-serif';
      ctx.fillText(lbl, 448, 68 + idx * 50);
    });
  } else {
    // Authentic Coral-Red + White Web Billing System (SOP pp. 41-42)
    ctx.fillStyle = '#f4f6f9';
    ctx.fillRect(0, 0, 512, 320);
    // Coral-Red Header (#e14d43)
    ctx.fillStyle = '#e14d43';
    ctx.fillRect(0, 0, 512, 38);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText('PABX Billing · Bandara Sultan Hasanuddin', 14, 24);
    // Left White Sidebar
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 38, 118, 282);
    ctx.fillStyle = '#6b7280';
    ctx.font = 'bold 9px sans-serif';
    ctx.fillText('MAIN NAVIGATION', 10, 58);
    ['Home', 'Calls History', 'Personal Summary', 'Information'].forEach((nav, i) => {
      ctx.fillStyle = i === 2 ? '#e14d43' : '#f3f4f6';
      ctx.fillRect(8, 68 + i * 30, 102, 22);
      ctx.fillStyle = i === 2 ? '#ffffff' : '#374151';
      ctx.font = 'bold 10px sans-serif';
      ctx.fillText(nav, 14, 83 + i * 30);
    });
    // White CDR Table Card
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(130, 50, 368, 256);
    ctx.fillStyle = '#e14d43';
    ctx.fillRect(130, 50, 368, 4);
    ctx.fillStyle = '#111827';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText('PERSONAL (EXT) SUMMARY · CALLS HISTORY', 140, 74);
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = i === 0 ? '#e5e7eb' : i % 2 === 0 ? '#f9fafb' : '#ffffff';
      ctx.fillRect(140, 86 + i * 34, 348, 28);
      ctx.fillStyle = '#1f2937';
      ctx.font = '11px monospace';
      ctx.fillText(
        i === 0 ? 'TIME     EXT   DEST        DUR   BILL' : `09:1${i}    1201  04113605   01:05 Rp 1.450`,
        148,
        104 + i * 34
      );
      if (i > 0) {
        ctx.fillStyle = '#16a34a';
        ctx.fillRect(442, 92 + i * 34, 38, 16);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 9px sans-serif';
        ctx.fillText('Detail', 448, 103 + i * 34);
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createPhoneLcdTexture(extLabel: string, maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#0c4a6e';
  ctx.fillRect(0, 0, 256, 128);
  ctx.fillStyle = '#e0f2fe';
  ctx.font = 'bold 26px monospace';
  ctx.fillText(extLabel, 18, 48);
  ctx.fillStyle = '#7dd3fc';
  ctx.font = '18px monospace';
  ctx.fillText('UNIFY CP205', 18, 84);
  ctx.fillStyle = '#34d399';
  ctx.fillText('REGISTERED', 18, 112);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createFaceplateTexture(title: string, subtitle: string, accent: string, maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#1e2430';
  ctx.fillRect(0, 0, 512, 128);
  // Brushed slots
  ctx.fillStyle = '#0f172a';
  for (let i = 0; i < 14; i++) {
    ctx.fillRect(18 + i * 14, 24, 8, 80);
  }
  // Accent stripe
  ctx.fillStyle = accent;
  ctx.fillRect(230, 18, 6, 92);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText(title, 250, 56);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '18px monospace';
  ctx.fillText(subtitle, 250, 92);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

// === Room Architecture & Static Lab Furniture ===

export function buildLabRoomEnvironment(scene: THREE.Scene, maxAniso: number): void {
  const roomGroup = new THREE.Group();
  roomGroup.name = 'lab-room';

  // Anti-static raised floor (y = 0)
  const floorTex = createFloorTexture(maxAniso);
  const floorMat = new THREE.MeshStandardMaterial({
    map: floorTex,
    roughness: 0.55,
    metalness: 0.15,
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(28, 22), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  roomGroup.add(floor);

  // Architectural back wall & subtle side wall panels
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x161f30, roughness: 0.85, metalness: 0.05 });
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(24, 5.4, 0.2), wallMat);
  backWall.position.set(0, 2.7, -4.65);
  backWall.receiveShadow = true;
  roomGroup.add(backWall);

  // Wall header rail strip
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.6 });
  const trim = new THREE.Mesh(new THREE.BoxGeometry(24, 0.08, 0.25), trimMat);
  trim.position.set(0, 4.2, -4.6);
  roomGroup.add(trim);

  // Two 19-inch Enterprise Server Racks (Left: PABX Rack, Center: Switch Rack)
  const buildServerRack = (cx: number, cz: number, label: string) => {
    const rack = new THREE.Group();
    rack.position.set(cx, 0, cz);
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.45, metalness: 0.72 });
    const railMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.3, metalness: 0.85 });

    // Base plinth
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.14, 1.45), frameMat);
    base.position.y = 0.07;
    base.castShadow = true;
    base.receiveShadow = true;
    rack.add(base);

    // Top cap
    const top = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.14, 1.45), frameMat);
    top.position.y = 3.15;
    top.castShadow = true;
    rack.add(top);

    // 4 Corner uprights
    const corners: [number, number][] = [
      [-1.18, -0.65],
      [1.18, -0.65],
      [-1.18, 0.65],
      [1.18, 0.65],
    ];
    corners.forEach(([px, pz]) => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.1, 3.1, 0.1), railMat);
      post.position.set(px, 1.6, pz);
      post.castShadow = true;
      rack.add(post);
    });

    // Side perforated panels
    const sideMat = new THREE.MeshStandardMaterial({ color: 0x182234, roughness: 0.65, metalness: 0.4 });
    [-1.22, 1.22].forEach((sx) => {
      const panel = new THREE.Mesh(new THREE.BoxGeometry(0.04, 2.95, 1.32), sideMat);
      panel.position.set(sx, 1.6, 0);
      rack.add(panel);
    });

    // Back panel
    const back = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.95, 0.05), sideMat);
    back.position.set(0, 1.6, -0.68);
    rack.add(back);

    // Rack top nameplate
    const plateTex = createFaceplateTexture(label, '19" TELECOM RACK', '#0ea5e9', maxAniso);
    const plate = new THREE.Mesh(
      new THREE.PlaneGeometry(2.2, 0.24),
      new THREE.MeshStandardMaterial({ map: plateTex, roughness: 0.4, metalness: 0.3 })
    );
    plate.position.set(0, 3.15, 0.74);
    rack.add(plate);

    roomGroup.add(rack);
  };

  buildServerRack(-5.2, -3.4, 'RACK A · UNIFY PABX X8');
  buildServerRack(-1.4, -3.4, 'RACK B · CORE SWITCHES');

  // Provider Equipment Pedestal (Left of Rack A for Telkom SIP ONT)
  const pedMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55, metalness: 0.45 });
  const pedestal = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.05, 1.2), pedMat);
  pedestal.position.set(-8.2, 1.025, -3.2);
  pedestal.castShadow = true;
  pedestal.receiveShadow = true;
  roomGroup.add(pedestal);

  // Lab Workbench Builder (grounded legs at y=0, tabletop at y=0.88)
  const buildBench = (cx: number, cz: number, width: number, depth: number) => {
    const bench = new THREE.Group();
    bench.position.set(cx, 0, cz);
    const topMat = new THREE.MeshStandardMaterial({ color: 0x263244, roughness: 0.42, metalness: 0.12 });
    const legMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5, metalness: 0.75 });
    const edgeMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.35, metalness: 0.5 });

    const tabletop = new THREE.Mesh(new THREE.BoxGeometry(width, 0.08, depth), topMat);
    tabletop.position.y = 0.88;
    tabletop.castShadow = true;
    tabletop.receiveShadow = true;
    bench.add(tabletop);

    const edgeStrip = new THREE.Mesh(new THREE.BoxGeometry(width + 0.02, 0.04, 0.04), edgeMat);
    edgeStrip.position.set(0, 0.88, depth / 2 + 0.01);
    bench.add(edgeStrip);

    const legX = width / 2 - 0.25;
    const legZ = depth / 2 - 0.2;
    [
      [-legX, -legZ],
      [legX, -legZ],
      [-legX, legZ],
      [legX, legZ],
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.84, 0.09), legMat);
      leg.position.set(lx, 0.42, lz);
      leg.castShadow = true;
      bench.add(leg);
    });

    // Crossbar
    const crossbar = new THREE.Mesh(new THREE.BoxGeometry(width - 0.5, 0.06, 0.06), legMat);
    crossbar.position.set(0, 0.22, -legZ);
    bench.add(crossbar);

    roomGroup.add(bench);
  };

  // Mid Workbench (3 PC Workstations)
  buildBench(-0.8, 0.7, 11.4, 1.75);
  // Front Endpoint Workbench (6 Telephones)
  buildBench(0.5, 3.7, 14.4, 1.45);

  // Cable tray overhead bridge between racks and MDF
  const trayMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5, metalness: 0.7 });
  const tray = new THREE.Mesh(new THREE.BoxGeometry(15.2, 0.08, 0.45), trayMat);
  tray.position.set(-1.0, 3.45, -3.55);
  roomGroup.add(tray);

  scene.add(roomGroup);
}

// === Composite Procedural Hardware Models (3-12 distinct parts per device) ===

export function buildHardwareDeviceRig(device: HardwareDevice, maxAniso: number): DeviceMeshRig {
  const group = new THREE.Group();
  group.name = `device-${device.id}`;
  group.position.set(...device.position);
  if (device.rotationY) group.rotation.y = device.rotationY;

  const powerLeds: THREE.MeshStandardMaterial[] = [];
  const activityLeds: THREE.MeshStandardMaterial[] = [];
  const portAnchors = new Map<string, THREE.Vector3>();
  let screenMat: THREE.MeshStandardMaterial | undefined;
  let screenOnTexture: THREE.CanvasTexture | undefined;
  let ringHalo: THREE.Mesh | undefined;
  let labelOffset = new THREE.Vector3(0, 0.65, 0);
  let hitSize: [number, number, number] = [1.4, 0.6, 1.0];
  let selectRadius = 0.85;

  const darkChassis = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.48, metalness: 0.65 });
  const brushedMetal = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.24, metalness: 0.88 });
  const mattePlastic = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.72, metalness: 0.1 });
  const silverAccent = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.28, metalness: 0.82 });

  const addLed = (x: number, y: number, z: number, colorHex: number, isActivity = false) => {
    const mat = new THREE.MeshStandardMaterial({
      color: colorHex,
      emissive: colorHex,
      emissiveIntensity: 1.4,
      roughness: 0.2,
    });
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 10), mat);
    led.position.set(x, y, z);
    group.add(led);
    if (isActivity) activityLeds.push(mat);
    else powerLeds.push(mat);
  };

  if (device.category === 'core-pabx') {
    // Unify OpenScape Business X8 4U Chassis (8 parts)
    hitSize = [2.25, 0.68, 1.28];
    labelOffset = new THREE.Vector3(0, 0.46, 0.65);
    selectRadius = 1.25;

    const body = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.58, 1.16), darkChassis);
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    // Front brushed faceplate with Unify markings
    const faceTex = createFaceplateTexture(device.shortName, device.ip || 'X8 NODE', '#10b981', maxAniso);
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(2.02, 0.46),
      new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.35, metalness: 0.55 })
    );
    face.position.set(0, 0.02, 0.585);
    group.add(face);

    // Rack mounting ears (left & right)
    [-1.12, 1.12].forEach((ex) => {
      const ear = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.58, 0.08), brushedMetal);
      ear.position.set(ex, 0, 0.55);
      group.add(ear);
    });

    // Bottom expansion module tray
    const modTray = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.14, 0.08), mattePlastic);
    modTray.position.set(0, -0.18, 0.58);
    group.add(modTray);

    // Power rocker switch
    const pwrSwitch = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.12, 0.06), new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 }));
    pwrSwitch.position.set(0.92, -0.18, 0.6);
    group.add(pwrSwitch);

    // Status LEDs (Power, Sync, SDHC/Health)
    addLed(-0.88, 0.18, 0.6, 0x10b981, false);
    addLed(-0.76, 0.18, 0.6, 0x38bdf8, true);
    addLed(-0.64, 0.18, 0.6, 0x22c55e, false);

    // Port sockets
    device.ports.forEach((p, idx) => {
      const px = -0.55 + idx * 0.42;
      const py = -0.18;
      const pz = 0.62;
      const socket = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.06), silverAccent);
      socket.position.set(px, py, pz);
      group.add(socket);
      portAnchors.set(p.id, new THREE.Vector3(px, py, pz + 0.04));
    });
  } else if (device.category === 'network-switch') {
    // Enterprise Managed Switch 1U (7 parts)
    hitSize = [2.25, 0.42, 1.15];
    labelOffset = new THREE.Vector3(0, 0.34, 0.62);
    selectRadius = 1.2;

    const body = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.34, 1.08), darkChassis);
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    const bezel = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.28, 0.05), brushedMetal);
    bezel.position.set(0, 0, 0.53);
    group.add(bezel);

    // Port block strip
    const portStrip = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.14, 0.06), mattePlastic);
    portStrip.position.set(0.15, -0.02, 0.56);
    group.add(portStrip);

    // Status LEDs
    addLed(-0.88, 0.05, 0.58, 0x10b981, false);
    addLed(-0.78, 0.05, 0.58, 0x38bdf8, true);
    addLed(-0.68, 0.05, 0.58, 0xf59e0b, true);

    const portCount = device.ports.length;
    device.ports.forEach((p, idx) => {
      const span = Math.min(1.32, Math.max(0.4, (portCount - 1) * 0.12));
      const px = portCount === 1 ? 0.15 : 0.15 - span / 2 + (idx / (portCount - 1)) * span;
      const py = -0.02;
      const pz = 0.59;
      const jack = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.075, 0.04), silverAccent);
      jack.position.set(px, py, pz);
      group.add(jack);
      portAnchors.set(p.id, new THREE.Vector3(px, py, pz + 0.03));
    });
  } else if (device.category === 'provider-trunk') {
    // Telkom SIP Gateway ONT OR Analog 8-Port Box
    hitSize = [1.3, 0.55, 0.9];
    labelOffset = new THREE.Vector3(0, 0.5, 0);
    selectRadius = 0.8;

    const isAnalog = device.id === 'analog-trunk';
    const bodyColor = isAnalog ? 0x334155 : 0x1e293b;
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(isAnalog ? 1.25 : 1.15, isAnalog ? 0.45 : 0.32, isAnalog ? 0.28 : 0.78),
      new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.42, metalness: 0.5 })
    );
    body.castShadow = true;
    group.add(body);

    // Accent strip (Telkom crimson-amber)
    const accent = new THREE.Mesh(
      new THREE.BoxGeometry(isAnalog ? 1.2 : 1.1, 0.05, isAnalog ? 0.3 : 0.8),
      new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.35, metalness: 0.3 })
    );
    accent.position.y = isAnalog ? 0.18 : 0.14;
    group.add(accent);

    if (!isAnalog) {
      // Twin telemetry antennas on SIP ONT
      [-0.4, 0.4].forEach((ax) => {
        const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.52, 8), mattePlastic);
        ant.position.set(ax, 0.38, -0.25);
        group.add(ant);
      });
    } else {
      // 8 Analog port blocks
      for (let i = 0; i < 8; i++) {
        const blk = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.12, 0.05), silverAccent);
        blk.position.set(-0.44 + i * 0.125, -0.05, 0.15);
        group.add(blk);
      }
    }

    addLed(-0.42, 0.04, isAnalog ? 0.16 : 0.41, 0x10b981, false);
    addLed(-0.3, 0.04, isAnalog ? 0.16 : 0.41, 0xf97316, true);

    device.ports.forEach((p, idx) => {
      const px = idx * 0.25;
      const py = -0.06;
      const pz = isAnalog ? 0.18 : 0.42;
      portAnchors.set(p.id, new THREE.Vector3(px, py, pz));
    });
  } else if (device.category === 'passive-mdf') {
    // Wall-mounted Krone MDF Frame + Terminal Box
    hitSize = [1.8, 1.25, 0.45];
    labelOffset = new THREE.Vector3(0, 0.72, 0.2);
    selectRadius = 1.05;

    const cabinet = new THREE.Mesh(
      new THREE.BoxGeometry(1.55, 1.05, 0.22),
      new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.5, metalness: 0.6 })
    );
    cabinet.castShadow = true;
    group.add(cabinet);

    // 4 White Krone LSA-PLUS punch-down strips
    const kroneMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.55, metalness: 0.05 });
    for (let i = 0; i < 4; i++) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.12, 0.09), kroneMat);
      strip.position.set(0, 0.3 - i * 0.21, 0.14);
      group.add(strip);
    }

    // Companion Terminal Box on right side
    const tbox = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.42, 0.18),
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.6 })
    );
    tbox.position.set(1.1, -0.25, 0.02);
    group.add(tbox);

    portAnchors.set('mdf-lama:in-pabx', new THREE.Vector3(-0.45, 0.3, 0.2));
    portAnchors.set('mdf-lama:in-pstn', new THREE.Vector3(0.45, 0.3, 0.2));
    portAnchors.set('mdf-lama:out-tb', new THREE.Vector3(1.1, -0.25, 0.14));
  } else if (device.category === 'workstation-pc') {
    // Workstation PC (Monitor + Stand + Screen + Tower + Keyboard + Mouse + Headset for Operator)
    hitSize = [2.1, 1.25, 1.35];
    labelOffset = new THREE.Vector3(0, 1.22, 0);
    selectRadius = 1.1;

    const screenKind =
      device.id === 'pc-maint' ? 'wbm' : device.id === 'pc-operator' ? 'attendant' : 'billing';
    screenOnTexture = createMonitorScreenTexture(screenKind, maxAniso);

    // Monitor Stand Base & Arm
    const standBase = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.04, 0.36), brushedMetal);
    standBase.position.set(0, 0.02, -0.15);
    group.add(standBase);

    const standNeck = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.38, 0.08), brushedMetal);
    standNeck.position.set(0, 0.22, -0.24);
    group.add(standNeck);

    // Monitor Housing
    const bezel = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.82, 0.07), mattePlastic);
    bezel.position.set(0, 0.65, -0.2);
    bezel.castShadow = true;
    group.add(bezel);

    // Glowing Procedural Screen
    screenMat = new THREE.MeshStandardMaterial({
      map: screenOnTexture,
      emissive: 0xffffff,
      emissiveMap: screenOnTexture,
      emissiveIntensity: 0.65,
      roughness: 0.22,
      metalness: 0.05,
    });
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.24, 0.74), screenMat);
    screen.position.set(0, 0.65, -0.16);
    group.add(screen);

    // Desktop PC Tower on right side
    const tower = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.84, 0.78), darkChassis);
    tower.position.set(0.95, 0.42, -0.15);
    tower.castShadow = true;
    group.add(tower);

    addLed(0.95, 0.72, 0.25, 0x38bdf8, false);
    addLed(0.95, 0.64, 0.25, 0x10b981, true);

    // Keyboard & Mouse
    const kb = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.04, 0.28), mattePlastic);
    kb.position.set(-0.08, 0.02, 0.34);
    group.add(kb);

    const mouse = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 0.22), mattePlastic);
    mouse.position.set(0.5, 0.02, 0.34);
    group.add(mouse);

    // Operator Headset on PC Operator
    if (device.id === 'pc-operator') {
      const headsetBand = new THREE.Mesh(
        new THREE.TorusGeometry(0.14, 0.022, 8, 18, Math.PI),
        new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.35 })
      );
      headsetBand.position.set(-0.85, 0.22, 0.1);
      group.add(headsetBand);
      const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.09, 0.36, 12), brushedMetal);
      stand.position.set(-0.85, 0.18, 0.1);
      group.add(stand);
    }

    portAnchors.set(`${device.id}:eth0`, new THREE.Vector3(0.95, 0.16, -0.56));
  } else {
    // Endpoint Telephone (Unify CP 200/205, SIP 3rd-Party, or Analog UP0)
    hitSize = [1.05, 0.55, 0.95];
    labelOffset = new THREE.Vector3(0, 0.62, 0);
    selectRadius = 0.65;

    const isAnalog = device.id === 'phone-analog';
    const isSip3p = device.id === 'phone-tu';
    const bodyCol = isAnalog ? 0x334155 : isSip3p ? 0x1e293b : 0x172033;

    // Sloped Desk Phone Chassis
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(0.76, 0.16, 0.64),
      new THREE.MeshStandardMaterial({ color: bodyCol, roughness: 0.52, metalness: 0.22 })
    );
    base.position.set(0, 0.1, 0);
    base.rotation.x = 0.22;
    base.castShadow = true;
    group.add(base);

    // Sculpted Handset (Bridge + Ear + Mouth cups)
    const handsetGroup = new THREE.Group();
    handsetGroup.position.set(-0.24, 0.22, -0.02);
    handsetGroup.rotation.x = 0.22;
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.07, 0.54), mattePlastic);
    const ear = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.08, 14), mattePlastic);
    ear.position.set(0, -0.02, -0.22);
    const mouth = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.08, 14), mattePlastic);
    mouth.position.set(0, -0.02, 0.22);
    handsetGroup.add(grip, ear, mouth);
    group.add(handsetGroup);

    // Backlit LCD Screen (for IP Phones)
    if (!isAnalog) {
      const extLabel = device.shortName.match(/\d{4}/)?.[0] || 'CP205';
      screenOnTexture = createPhoneLcdTexture(extLabel, maxAniso);
      screenMat = new THREE.MeshStandardMaterial({
        map: screenOnTexture,
        emissive: 0x38bdf8,
        emissiveMap: screenOnTexture,
        emissiveIntensity: 0.6,
        roughness: 0.25,
      });
      const lcd = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.2), screenMat);
      lcd.position.set(0.12, 0.22, -0.14);
      lcd.rotation.x = -Math.PI / 2 + 0.22;
      group.add(lcd);
    }

    // Keypad Grid (12 tactile keys)
    const keyMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.4, metalness: 0.3 });
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 3; c++) {
        const key = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.025, 0.045), keyMat);
        key.position.set(0.02 + c * 0.095, 0.17 - r * 0.014, 0.04 + r * 0.068);
        key.rotation.x = 0.22;
        group.add(key);
      }
    }

    // LED indicator
    addLed(0.31, 0.24, -0.24, 0x10b981, true);

    // Ringing yellow halo (visible when phone is ringing!)
    ringHalo = new THREE.Mesh(
      new THREE.RingGeometry(0.46, 0.58, 28),
      new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
    );
    ringHalo.rotation.x = -Math.PI / 2;
    ringHalo.position.y = 0.02;
    ringHalo.visible = false;
    group.add(ringHalo);

    const port = device.ports[0];
    portAnchors.set(port.id, new THREE.Vector3(0, 0.1, -0.34));
  }

  // Selection Indicator Ring on base
  const selectRing = new THREE.Mesh(
    new THREE.RingGeometry(selectRadius * 0.9, selectRadius, 32),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
  );
  selectRing.rotation.x = -Math.PI / 2;
  selectRing.position.y = device.category === 'core-pabx' || device.category === 'network-switch' ? -0.28 : 0.015;
  selectRing.visible = false;
  group.add(selectRing);

  // Invisible simplified proxy hitbox for high-performance raycasting
  const hitBox = new THREE.Mesh(
    new THREE.BoxGeometry(...hitSize),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitBox.position.y = device.category === 'workstation-pc' ? 0.55 : device.category === 'endpoint-phone' ? 0.2 : 0;
  hitBox.userData.deviceId = device.id;
  group.add(hitBox);

  return {
    deviceId: device.id,
    group,
    hitBox,
    powerLeds,
    activityLeds,
    screenMat,
    screenOnTexture,
    ringHalo,
    selectRing,
    portAnchors,
    labelOffset,
  };
}
