import * as THREE from 'three';
import { HARDWARE_DEVICES } from '../data/hardwareCatalog';
import type { HardwareDevice } from '../types/pbx';

export interface PhoneLcdSurface {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  texture: THREE.CanvasTexture;
  lastKey: string;
}

export interface LaptopScreenSurface {
  kind: 'wbm' | 'attendant' | 'billing';
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  texture: THREE.CanvasTexture;
  lastKey: string;
}

export interface MobileScreenSurface {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  texture: THREE.CanvasTexture;
  lastKey: string;
}

export type InteractiveControlAction =
  | 'phone-digit'
  | 'phone-ok'
  | 'phone-up'
  | 'phone-down'
  | 'phone-speaker'
  | 'phone-vol-down'
  | 'phone-vol-up'
  | 'phone-messages'
  | 'phone-menu'
  | 'phone-prog-key'
  | 'phone-handset'
  | 'power-toggle'
  | 'pabx-sync'
  | 'laptop-key'
  | 'laptop-enter'
  | 'mobile-call'
  | 'mobile-answer'
  | 'mobile-hangup'
  | 'room-light-toggle'
  | 'rack-door-toggle';

export interface InteractiveControl {
  id: string;
  deviceId: string;
  label: string;
  mesh: THREE.Object3D;
  hitMesh: THREE.Mesh;
  actionType: InteractiveControlAction;
  payload?: string;
  pressAxis: 'y' | 'z' | 'rotX';
  pressTravel: number;
  restValue: number;
  currentOffset: number;
  isDown: boolean;
  pulseUntil: number;
  highlightMat?: THREE.MeshStandardMaterial;
  baseEmissiveHex: number;
  baseEmissiveIntensity: number;
}

export interface DeviceMeshRig {
  deviceId: string;
  group: THREE.Group;
  hitBox: THREE.Mesh;
  powerLeds: THREE.MeshStandardMaterial[];
  activityLeds: THREE.MeshStandardMaterial[];
  screenMat?: THREE.MeshStandardMaterial;
  screenOnTexture?: THREE.CanvasTexture;
  laptopScreen?: LaptopScreenSurface;
  phoneLcd?: PhoneLcdSurface;
  mobileScreen?: MobileScreenSurface;
  handsetMesh?: THREE.Mesh;
  hookSwitchMesh?: THREE.Mesh;
  restingCoilMesh?: THREE.Mesh;
  handsetBaseJackLocal?: THREE.Vector3;
  keyboardMat?: THREE.MeshStandardMaterial;
  ringHalo?: THREE.Mesh;
  selectRing: THREE.Mesh;
  portAnchors: Map<string, THREE.Vector3>;
  labelOffset: THREE.Vector3;
  interactiveControls: InteractiveControl[];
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
  tex.repeat.set(14, 10);
  tex.anisotropy = maxAniso;
  return tex;
}

export interface MobileHandphoneScreenData {
  timeStr: string;
  signalUp: boolean;
  callerNumber: string;
  dialedDid: string;
  callState: 'idle' | 'ringing-out' | 'ringing-in' | 'connected' | 'blocked';
  remoteInfo: string;
}

export function drawMobileHandphoneScreen(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  data: MobileHandphoneScreenData
): void {
  // Deep OLED night backdrop (calibrated anti-glare contrast)
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  if (data.callState === 'connected') {
    bg.addColorStop(0, '#072a24');
    bg.addColorStop(1, '#09151d');
  } else if (data.callState === 'ringing-in' || data.callState === 'ringing-out') {
    bg.addColorStop(0, '#2a1f08');
    bg.addColorStop(1, '#0d1526');
  } else if (data.callState === 'blocked') {
    bg.addColorStop(0, '#330d16');
    bg.addColorStop(1, '#0f172a');
  } else {
    bg.addColorStop(0, '#0f1b33');
    bg.addColorStop(1, '#090e1a');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Top Status Bar
  ctx.fillStyle = '#e2e8f0';
  ctx.font = 'bold 17px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(data.timeStr, 22, 34);

  // Dynamic Island pill
  ctx.fillStyle = '#020617';
  ctx.beginPath();
  ctx.roundRect(w / 2 - 48, 20, 96, 26, 13);
  ctx.fill();

  // Carrier & 5G signal bars
  for (let b = 0; b < 4; b++) {
    ctx.fillStyle = data.signalUp ? '#34d399' : '#475569';
    ctx.fillRect(w - 112 + b * 10, 39 - (b + 1) * 4, 6, (b + 1) * 4);
  }
  ctx.fillStyle = data.signalUp ? '#34d399' : '#f87171';
  ctx.font = 'bold 15px monospace';
  ctx.textAlign = 'right';
  ctx.fillText(data.signalUp ? '5G' : 'NO', w - 22, 34);

  // Carrier banner
  ctx.textAlign = 'center';
  ctx.fillStyle = '#94a3b8';
  ctx.font = 'bold 15px monospace';
  ctx.fillText('TELKOMSEL · PSTN EKSTERNAL', w / 2, 82);

  // Caller Avatar Circle
  ctx.fillStyle =
    data.callState === 'connected'
      ? '#10b981'
      : data.callState === 'blocked'
      ? '#ef4444'
      : data.callState === 'ringing-in' || data.callState === 'ringing-out'
      ? '#f59e0b'
      : '#0284c7';
  ctx.beginPath();
  ctx.arc(w / 2, 168, 48, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText('📱', w / 2, 170);

  // State Badge
  const stateLabel =
    data.callState === 'connected'
      ? 'TERHUBUNG KE PABX'
      : data.callState === 'ringing-in'
      ? 'DERING MASUK (ONE-NO)'
      : data.callState === 'ringing-out'
      ? 'MEMANGGIL DID PABX...'
      : data.callState === 'blocked'
      ? 'DIBLOKIR (603 DECLINE)'
      : 'SIAP PANGGIL EKSTERNAL';
  ctx.fillStyle =
    data.callState === 'connected'
      ? '#34d399'
      : data.callState === 'blocked'
      ? '#fca5a5'
      : data.callState === 'ringing-in' || data.callState === 'ringing-out'
      ? '#fde047'
      : '#38bdf8';
  ctx.font = 'bold 19px monospace';
  ctx.fillText(stateLabel, w / 2, 246);

  // Caller ID Card
  ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(24, 276, w - 48, 128, 16);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#94a3b8';
  ctx.font = 'bold 13px monospace';
  ctx.fillText('IDENTITAS HANDPHONE (CALLER ID)', 40, 304);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 23px monospace';
  ctx.fillText(data.callerNumber.slice(0, 18), 40, 336);
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '15px sans-serif';
  ctx.fillText(data.remoteInfo.slice(0, 30), 40, 376);

  // Target DID Box
  ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
  ctx.strokeStyle = 'rgba(249, 115, 22, 0.45)';
  ctx.beginPath();
  ctx.roundRect(24, 422, w - 48, 116, 16);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#fdba74';
  ctx.font = 'bold 13px monospace';
  ctx.fillText('TUJUAN DID SIP TRUNK PABX', 40, 450);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 28px monospace';
  ctx.fillText(data.dialedDid.slice(0, 16), 40, 492);

  // Bottom Soft Hint matching the 3 hardware dock buttons directly below screen
  ctx.textAlign = 'center';
  ctx.fillStyle = '#94a3b8';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText('GUNAKAN TOMBOL DI BAWAH LAYAR', w / 2, 578);

  const btnLabels = [
    { x: 76, lbl: 'CALL DID', col: '#10b981' },
    { x: w / 2, lbl: 'JAWAB', col: '#06b6d4' },
    { x: w - 76, lbl: 'TUTUP', col: '#ef4444' },
  ];
  btnLabels.forEach((b) => {
    ctx.fillStyle = b.col;
    ctx.beginPath();
    ctx.roundRect(b.x - 48, 610, 96, 48, 12);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText(b.lbl, b.x, 635);
  });

  // Home indicator bar
  ctx.fillStyle = '#64748b';
  ctx.beginPath();
  ctx.roundRect(w / 2 - 58, h - 24, 116, 6, 3);
  ctx.fill();
}

export interface LaptopWbmScreenData {
  reachable: boolean;
  sessionUser: { username: string; role: string } | null;
  activeSection: string;
  extensionsCount: number;
  registeredPhones: number;
  totalPhones: number;
  callGroupsCount: number;
  sipStatus: string;
  lastBackup: string;
  accounts: { username: string; role: string }[];
  extensions: { callno: string; displayName: string; type: string; cos: string }[];
  licenseUsed: number;
  licenseTotal: number;
}

export interface LaptopAttendantScreenData {
  connected: boolean;
  nightAnswerActive: boolean;
  incomingCalls: { callerNumber: string; target: string }[];
  activeCall: { callerNumber: string; callee: string; status: string } | null;
  blfTiles: { extension: string; label: string; status: 'ringing' | 'internal' | 'external' | 'idle' }[];
}

export interface LaptopBillingScreenData {
  connected: boolean;
  loggedIn: boolean;
  activeSection: string;
  totalCalls: number;
  totalCostIdr: number;
  recentCdrs: { time: string; caller: string; callee: string; durSec: number; costIdr: number }[];
}

function drawBrowserChrome(
  ctx: CanvasRenderingContext2D,
  w: number,
  url: string,
  badgeText?: string,
  badgeOk?: boolean
): void {
  ctx.fillStyle = '#e6e9ed';
  ctx.fillRect(0, 0, w, 34);
  ctx.fillStyle = '#c5cbd3';
  ctx.fillRect(0, 33, w, 1);

  // macOS/browser traffic dots
  const dots = ['#ff5f56', '#ffbd2e', '#27c93f'];
  dots.forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(18 + i * 16, 17, 5, 0, Math.PI * 2);
    ctx.fill();
  });

  // URL bar
  const barW = badgeText ? w - 210 : w - 82;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.roundRect(68, 6, barW, 22, 4);
  ctx.fill();
  ctx.strokeStyle = '#c5cbd3';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#b91c1c';
  ctx.font = 'bold 12px monospace';
  ctx.fillText('Not secure', 78, 17);
  ctx.fillStyle = '#9ca3af';
  ctx.fillText('|', 158, 17);
  ctx.fillStyle = '#374151';
  ctx.font = '12px monospace';
  ctx.fillText(url, 170, 17);

  if (badgeText) {
    ctx.fillStyle = badgeOk ? '#15803d' : '#b91c1c';
    ctx.beginPath();
    ctx.roundRect(w - 134, 7, 124, 20, 3);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(badgeText, w - 72, 17);
  }
}

export function drawLaptopWbmScreen(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  data: LaptopWbmScreenData
): void {
  drawBrowserChrome(ctx, w, 'https://172.16.10.10', data.reachable ? '172.16.10.10 OK' : 'OFFLINE', data.reachable);

  if (!data.reachable) {
    ctx.fillStyle = '#f3f4f6';
    ctx.fillRect(0, 34, w, h - 34);
    ctx.fillStyle = '#fee2e2';
    ctx.beginPath();
    ctx.arc(w / 2, 195, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(w / 2 - 12, 183);
    ctx.lineTo(w / 2 + 12, 207);
    ctx.moveTo(w / 2 + 12, 183);
    ctx.lineTo(w / 2 - 12, 207);
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#1f2937';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText("This site can't be reached — 172.16.10.10", w / 2, 258);
    ctx.fillStyle = '#4b5563';
    ctx.font = '14px sans-serif';
    ctx.fillText('Pastikan daya PABX-DC, SW-ALL, PC-ALL ON & kabel UTP terhubung.', w / 2, 290);
    return;
  }

  if (!data.sessionUser) {
    // Exact Authentic Unify OpenScape Business Login Screen (matches WbmSimulator.tsx!)
    ctx.fillStyle = '#2b2e33';
    ctx.fillRect(0, 34, w, h - 34);

    // Top-right EN badge
    ctx.fillStyle = '#3a3e45';
    ctx.fillRect(w - 58, 50, 38, 22);
    ctx.strokeStyle = '#525861';
    ctx.strokeRect(w - 58, 50, 38, 22);
    ctx.fillStyle = '#d1d5db';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('EN', w - 39, 61);

    // Lime-green vertical brand bar + OpenScape Business Assistant
    ctx.fillStyle = '#8dc63f';
    ctx.fillRect(92, 118, 12, 68);
    ctx.textAlign = 'left';
    ctx.font = '300 30px sans-serif';
    ctx.fillText('OpenScape', 118, 136);
    ctx.font = '400 30px sans-serif';
    ctx.fillText('Business Assistant', 118, 170);

    // Inline Login form
    ctx.fillStyle = '#e5e7eb';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText('Login', 118, 214);

    ctx.fillStyle = '#9ca3af';
    ctx.font = '12px sans-serif';
    ctx.fillText('User name', 118, 236);
    ctx.fillText('Password', 346, 236);

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(118, 248, 214, 34);
    ctx.fillRect(346, 248, 214, 34);
    ctx.fillStyle = '#111827';
    ctx.font = '14px monospace';
    ctx.fillText('@fachrunhdyt', 128, 266);
    ctx.fillText('•••••••••••', 356, 266);

    // Login button
    ctx.fillStyle = '#e5e7eb';
    ctx.fillRect(574, 248, 86, 34);
    ctx.fillStyle = '#1f2937';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Login', 617, 266);

    // SOP Credential Hint chip
    ctx.textAlign = 'left';
    ctx.fillStyle = '#9ca3af';
    ctx.font = '12px sans-serif';
    ctx.fillText('SOP Lab Credentials (Bandara Sultan Hasanuddin)', 118, 314);
    ctx.fillStyle = '#3a3e45';
    ctx.fillRect(118, 328, 284, 28);
    ctx.strokeStyle = '#525861';
    ctx.strokeRect(118, 328, 284, 28);
    ctx.fillStyle = '#e5e7eb';
    ctx.font = '13px monospace';
    ctx.fillText('@fachrunhdyt / fachrunhdyt (Expert)', 130, 342);

    // Bottom UNIFY wordmark footer
    ctx.fillStyle = '#3a3e45';
    ctx.fillRect(28, h - 68, w - 56, 1);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 22px sans-serif';
    ctx.fillText('U N I F Y', 28, h - 42);
    ctx.fillStyle = '#9ca3af';
    ctx.font = '10px sans-serif';
    ctx.fillText('COMMUNICATE BETTER', 28, h - 22);
    ctx.textAlign = 'right';
    ctx.font = '12px monospace';
    ctx.fillText('osbiz_v2_R7.1.0_019 · SLAVE Node', w - 28, h - 32);
    return;
  }

  // Authenticated Unify WBM Dashboard (matches WbmSimulator.tsx!)
  ctx.fillStyle = '#eef0f2';
  ctx.fillRect(0, 34, w, h - 34);

  // 1. Dark Charcoal Brand Header
  ctx.fillStyle = '#2b2e33';
  ctx.fillRect(0, 34, w, 34);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText('UNIFY', 18, 51);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#e5e7eb';
  ctx.font = '14px sans-serif';
  ctx.fillText('OpenScape Business Assistant', w - 18, 51);

  // 2. Signature Lime-Green Status Strip
  ctx.fillStyle = '#8dc63f';
  ctx.fillRect(0, 68, w, 24);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px monospace';
  ctx.fillText('Node 2 (SLAVE · 172.16.10.10) · Bandara Sultan Hasanuddin', 18, 80);
  ctx.textAlign = 'right';
  ctx.fillText(`${data.sessionUser.username} (${data.sessionUser.role})  [Logout]`, w - 18, 80);

  // 3. White Top Navigation Bar with Active Section Highlight
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 92, w, 30);
  ctx.fillStyle = '#d1d5db';
  ctx.fillRect(0, 121, w, 1);

  const navItems: [string, string][] = [
    ['home', 'Home'],
    ['administrators', 'Admins'],
    ['basic-installation', 'Basic'],
    ['setup', 'Setup'],
    ['expert', 'Expert'],
    ['backup', 'Backup'],
    ['license', 'License'],
    ['service', 'Service'],
  ];
  const tabW = (w - 24) / navItems.length;
  navItems.forEach(([id, label], idx) => {
    const tx = 12 + idx * tabW;
    const active = data.activeSection === id;
    if (active) {
      ctx.fillStyle = '#f0fdf4';
      ctx.fillRect(tx, 93, tabW - 2, 27);
      ctx.fillStyle = '#8dc63f';
      ctx.fillRect(tx, 118, tabW - 2, 3);
    }
    ctx.textAlign = 'center';
    ctx.fillStyle = active ? '#15803d' : '#374151';
    ctx.font = active ? 'bold 12px sans-serif' : '600 12px sans-serif';
    ctx.fillText(label, tx + tabW / 2, 107);
  });

  // 4. Dynamic Active Section Content
  const bodyY = 136;
  ctx.textAlign = 'left';

  if (data.activeSection === 'home') {
    // Authentic 5-Tile Metro Layout with LIVE store metrics
    // Tile 1: OpenScape Business X8 (Dark Charcoal)
    ctx.fillStyle = '#32363c';
    ctx.fillRect(18, bodyY, 444, 152);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('OpenScape Business X8', 34, bodyY + 30);
    ctx.fillStyle = '#8dc63f';
    ctx.font = 'bold 14px monospace';
    ctx.fillText('IP: 172.16.10.10 | SLAVE | DATA IN SYNC', 34, bodyY + 62);
    ctx.fillStyle = '#d1d5db';
    ctx.font = '14px monospace';
    ctx.fillText('Customer: Bandara Sultan Hasanuddin', 34, bodyY + 94);
    ctx.fillText(`Last Backup: ${data.lastBackup}`, 34, bodyY + 124);

    // Tile 2: Licensing (Light Gray)
    ctx.fillStyle = '#d9dde2';
    ctx.fillRect(478, bodyY, 272, 152);
    ctx.fillStyle = '#1f2937';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('Licensing', 494, bodyY + 30);
    ctx.font = '14px monospace';
    ctx.fillText('ID: OSB-UPG-88412', 494, bodyY + 66);
    ctx.fillStyle = '#15803d';
    ctx.font = 'bold 15px monospace';
    ctx.fillText(`IP User: ${data.licenseUsed}/${data.licenseTotal} ACTIVE`, 494, bodyY + 104);

    // Row 2 Tiles
    const r2Y = bodyY + 168;
    // Tile 3: Green Health Checkmark
    ctx.fillStyle = '#8dc63f';
    ctx.fillRect(18, r2Y, 206, 156);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(86, r2Y + 80);
    ctx.lineTo(114, r2Y + 108);
    ctx.lineTo(164, r2Y + 50);
    ctx.stroke();

    // Tile 4: Green Inventory (Live counts)
    ctx.fillStyle = '#8dc63f';
    ctx.fillRect(240, r2Y, 242, 156);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 19px sans-serif';
    ctx.fillText('Inventory', 256, r2Y + 30);
    ctx.font = 'bold 15px monospace';
    ctx.fillText(`Subscribers : ${data.extensionsCount}`, 256, r2Y + 66);
    ctx.fillText(`IP Phones   : ${data.registeredPhones}/${data.totalPhones}`, 256, r2Y + 98);
    ctx.fillText(`Call Groups : ${data.callGroupsCount}`, 256, r2Y + 130);

    // Tile 5: Dark Software & Trunk
    ctx.fillStyle = '#32363c';
    ctx.fillRect(498, r2Y, 252, 156);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 19px sans-serif';
    ctx.fillText('Software', 514, r2Y + 30);
    ctx.fillStyle = '#a3e635';
    ctx.font = 'bold 15px monospace';
    ctx.fillText('osbiz_v2_R7.1.0', 514, r2Y + 72);
    ctx.fillStyle = data.sipStatus === 'Registered' ? '#8dc63f' : '#f59e0b';
    ctx.fillText(`SIP TRUNK: ${data.sipStatus.toUpperCase()}`, 514, r2Y + 114);
  } else {
    // Clean white card view for Setup / Expert / Administrators / Backup / License / Service
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(18, bodyY, w - 36, h - bodyY - 18);
    ctx.fillStyle = '#8dc63f';
    ctx.fillRect(18, bodyY, w - 36, 5);

    const titles: Record<string, string> = {
      administrators: 'ADMINISTRATORS & RBAC ACCOUNTS',
      'basic-installation': 'BASIC INSTALLATION · SYSTEM SETUP',
      setup: 'SETUP · EXTENSIONS & IP PHONES',
      expert: 'EXPERT MODE · SIP TRUNK & TELEPHONY',
      backup: 'DATA BACKUP & SDHC SNAPSHOTS',
      license: 'LICENSE MANAGEMENT · QUOTA',
      service: 'SERVICE CENTER · DIAGNOSTICS & PING',
    };
    ctx.fillStyle = '#111827';
    ctx.font = 'bold 17px sans-serif';
    ctx.fillText(titles[data.activeSection] || data.activeSection.toUpperCase(), 34, bodyY + 30);

    if (data.activeSection === 'administrators') {
      data.accounts.slice(0, 6).forEach((acc, i) => {
        const ry = bodyY + 58 + i * 40;
        ctx.fillStyle = i % 2 === 0 ? '#f9fafb' : '#ffffff';
        ctx.fillRect(34, ry, w - 68, 34);
        ctx.fillStyle = '#111827';
        ctx.font = 'bold 14px monospace';
        ctx.fillText(`${acc.username}`, 46, ry + 18);
        ctx.fillStyle = '#15803d';
        ctx.fillText(`ROLE: ${acc.role.toUpperCase()}`, 320, ry + 18);
      });
    } else if (data.activeSection === 'setup') {
      data.extensions.slice(0, 7).forEach((ext, i) => {
        const ry = bodyY + 54 + i * 36;
        ctx.fillStyle = i % 2 === 0 ? '#f9fafb' : '#ffffff';
        ctx.fillRect(34, ry, w - 68, 30);
        ctx.fillStyle = '#111827';
        ctx.font = 'bold 13px monospace';
        ctx.fillText(`${ext.callno}`, 44, ry + 16);
        ctx.font = '13px sans-serif';
        ctx.fillText(ext.displayName, 118, ry + 16);
        ctx.fillStyle = '#4b5563';
        ctx.font = '12px monospace';
        ctx.fillText(`${ext.type} · ${ext.cos}`, 420, ry + 16);
      });
    } else {
      // Live status summary lines for Expert / Backup / License / Basic / Service
      const lines = [
        `SIP Trunk Gateway (TELKOM) : 172.24.8.1 · ${data.sipStatus}`,
        `Active Extensions Configured : ${data.extensionsCount} Subscribers`,
        `Registered IP Phones         : ${data.registeredPhones} / ${data.totalPhones} Online`,
        `Call Groups Configured       : ${data.callGroupsCount} Groups`,
        `IP User License Allocation   : ${data.licenseUsed} / ${data.licenseTotal} Active`,
        `Last SDHC Data Backup        : ${data.lastBackup}`,
      ];
      lines.forEach((line, i) => {
        const ry = bodyY + 62 + i * 40;
        ctx.fillStyle = i % 2 === 0 ? '#f3f4f6' : '#ffffff';
        ctx.fillRect(34, ry, w - 68, 34);
        ctx.fillStyle = '#1f2937';
        ctx.font = 'bold 14px monospace';
        ctx.fillText(line, 48, ry + 18);
      });
    }
  }
}

export function drawLaptopAttendantScreen(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  data: LaptopAttendantScreenData
): void {
  if (!data.connected) {
    ctx.fillStyle = '#f0f2f5';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#d97706';
    ctx.beginPath();
    ctx.moveTo(w / 2, 165);
    ctx.lineTo(w / 2 - 34, 224);
    ctx.lineTo(w / 2 + 34, 224);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 34px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('!', w / 2, 204);
    ctx.fillStyle = '#111827';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('OpenScape Business Attendant Offline', w / 2, 260);
    ctx.fillStyle = '#4b5563';
    ctx.font = '14px sans-serif';
    ctx.fillText('Hubungkan PC Operator (ETH0) ke Switch Bandara & pastikan PABX-DC menyala.', w / 2, 292);
    return;
  }

  ctx.fillStyle = '#edf0f4';
  ctx.fillRect(0, 0, w, h);

  // Title Bar (matches AttendantConsole.tsx!)
  ctx.fillStyle = '#2b2e33';
  ctx.fillRect(0, 0, w, 40);
  ctx.fillStyle = '#8dc63f';
  ctx.fillRect(14, 9, 58, 22);
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#111827';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('UNIFY', 43, 20);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText('OpenScape Business Attendant', 84, 20);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#d1d5db';
  ctx.font = '13px monospace';
  ctx.fillText('Ext 1100 · @fachrunhdyt', w - 16, 20);

  if (data.nightAnswerActive) {
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(w - 300, 10, 92, 20);
    ctx.fillStyle = '#111827';
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('NIGHT ANS', w - 254, 20);
  }

  // Quick Dial bar
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(14, 52, 622, 34);
  ctx.strokeStyle = '#cbd2d9';
  ctx.strokeRect(14, 52, 622, 34);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#4b5563';
  ctx.font = '13px monospace';
  ctx.fillText('Enter phone number / name → [Spasi] Ketik ekstensi atau nama...', 24, 69);

  // Incoming & Active/Parked Call Panes
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(14, 98, 304, 114);
  ctx.fillRect(332, 98, 304, 114);
  ctx.strokeStyle = '#cbd2d9';
  ctx.strokeRect(14, 98, 304, 114);
  ctx.strokeRect(332, 98, 304, 114);

  ctx.fillStyle = '#1f2937';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText(`Incoming calls (${data.incomingCalls.length})`, 26, 118);
  ctx.fillText('Active / Parked conversations', 344, 118);

  if (data.incomingCalls.length === 0) {
    ctx.fillStyle = '#9ca3af';
    ctx.font = '13px sans-serif';
    ctx.fillText('Tidak ada panggilan masuk', 26, 158);
  } else {
    data.incomingCalls.slice(0, 2).forEach((c, i) => {
      ctx.fillStyle = '#fef3c7';
      ctx.fillRect(24, 134 + i * 34, 284, 28);
      ctx.fillStyle = '#92400e';
      ctx.font = 'bold 13px monospace';
      ctx.fillText(`RING: ${c.callerNumber} → ${c.target}`, 32, 148 + i * 34);
    });
  }

  if (!data.activeCall) {
    ctx.fillStyle = '#9ca3af';
    ctx.font = '13px sans-serif';
    ctx.fillText('Belum ada panggilan aktif', 344, 158);
  } else {
    ctx.fillStyle = '#dcfce7';
    ctx.fillRect(342, 138, 284, 46);
    ctx.fillStyle = '#166534';
    ctx.font = 'bold 14px monospace';
    ctx.fillText(`${data.activeCall.callerNumber} ↔ ${data.activeCall.callee}`, 352, 156);
    ctx.font = '12px monospace';
    ctx.fillText(`STATUS: ${data.activeCall.status.toUpperCase()}`, 352, 174);
  }

  // Live BLF Grid (real extensions & real status colors!)
  const tiles = data.blfTiles.slice(0, 8);
  tiles.forEach((tile, idx) => {
    const r = Math.floor(idx / 4);
    const c = idx % 4;
    const tx = 14 + c * 158;
    const ty = 228 + r * 116;
    const bgHex =
      tile.status === 'ringing'
        ? '#fef3c7'
        : tile.status === 'internal'
        ? '#dcfce7'
        : tile.status === 'external'
        ? '#fee2e2'
        : '#ffffff';
    const borderHex =
      tile.status === 'ringing'
        ? '#f59e0b'
        : tile.status === 'internal'
        ? '#22c55e'
        : tile.status === 'external'
        ? '#ef4444'
        : '#cbd5e1';
    ctx.fillStyle = bgHex;
    ctx.fillRect(tx, ty, 148, 102);
    ctx.strokeStyle = borderHex;
    ctx.lineWidth = 2;
    ctx.strokeRect(tx, ty, 148, 102);
    ctx.lineWidth = 1;

    ctx.fillStyle = '#111827';
    ctx.font = 'bold 18px monospace';
    ctx.fillText(`Ext ${tile.extension}`, tx + 12, ty + 32);
    ctx.fillStyle = '#4b5563';
    ctx.font = '12px sans-serif';
    ctx.fillText(tile.label.slice(0, 18), tx + 12, ty + 58);
    ctx.fillStyle = tile.status === 'idle' ? '#64748b' : '#111827';
    ctx.font = 'bold 11px monospace';
    ctx.fillText(tile.status.toUpperCase(), tx + 12, ty + 84);
  });

  // Right Vertical Action Toolbar
  ctx.fillStyle = '#dde2e8';
  ctx.fillRect(650, 40, w - 650, h - 40);
  ['Transfer', 'Disconn', 'Consult', 'Toggle', 'Night'].forEach((lbl, idx) => {
    const isNightBtn = lbl === 'Night' && data.nightAnswerActive;
    ctx.fillStyle = isNightBtn ? '#f59e0b' : '#ffffff';
    ctx.fillRect(662, 56 + idx * 80, 94, 66);
    ctx.strokeStyle = '#cbd5e1';
    ctx.strokeRect(662, 56 + idx * 80, 94, 66);
    ctx.fillStyle = isNightBtn ? '#111827' : '#1f2937';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(lbl, 709, 89 + idx * 80);
  });
}

export function drawLaptopBillingScreen(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  data: LaptopBillingScreenData
): void {
  drawBrowserChrome(ctx, w, 'https://172.16.30.15/pabx');

  if (!data.connected) {
    ctx.fillStyle = '#f3f4f6';
    ctx.fillRect(0, 34, w, h - 34);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#d97706';
    ctx.font = 'bold 42px sans-serif';
    ctx.fillText('▲', w / 2, 196);
    ctx.fillStyle = '#111827';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('https://172.16.30.15/pabx Unreachable', w / 2, 248);
    ctx.fillStyle = '#4b5563';
    ctx.font = '14px sans-serif';
    ctx.fillText('Hubungkan kabel ETH0 PC Billing ke Switch Bandara & pastikan PABX-DC menyala.', w / 2, 280);
    return;
  }

  if (!data.loggedIn) {
    // Exact Bandara Sultan Hasanuddin Blue Billing Login Screen (matches BillingSystem.tsx!)
    ctx.fillStyle = '#3e4a82';
    ctx.fillRect(0, 34, w, h - 34);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText('Bandara Sultan Hasanuddin Makassar', w / 2, 92);
    ctx.fillStyle = '#c7d2fe';
    ctx.font = '15px sans-serif';
    ctx.fillText('PABX Billing & Call Accounting System', w / 2, 120);

    // Centered white login card
    const cardW = 350;
    const cardX = (w - cardW) / 2;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(cardX, 148, cardW, 278, 4);
    ctx.fill();

    ctx.fillStyle = '#4b5563';
    ctx.font = '14px sans-serif';
    ctx.fillText('Sign in to start your session', w / 2, 178);
    ctx.fillStyle = '#e5e7eb';
    ctx.fillRect(cardX + 22, 196, cardW - 44, 1);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#374151';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText('Username', cardX + 24, 218);
    ctx.strokeStyle = '#cbd5e1';
    ctx.strokeRect(cardX + 24, 230, cardW - 48, 34);
    ctx.fillStyle = '#111827';
    ctx.font = '14px monospace';
    ctx.fillText('@fachrunhdyt', cardX + 34, 248);

    ctx.fillStyle = '#374151';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText('Password', cardX + 24, 286);
    ctx.strokeRect(cardX + 24, 298, cardW - 48, 34);
    ctx.fillStyle = '#111827';
    ctx.font = '14px monospace';
    ctx.fillText('•••••••••••', cardX + 34, 316);

    // Coral-Red Sign In button
    ctx.fillStyle = '#e14d43';
    ctx.beginPath();
    ctx.roundRect(cardX + 24, 354, cardW - 48, 38, 3);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Sign In', w / 2, 373);
    return;
  }

  // Authenticated Coral-Red + White Web Billing System (matches BillingSystem.tsx!)
  ctx.fillStyle = '#f4f6f9';
  ctx.fillRect(0, 34, w, h - 34);

  // Coral-Red Header (#e14d43)
  ctx.fillStyle = '#e14d43';
  ctx.fillRect(0, 34, w, 46);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText('PABX Billing · Bandara Sultan Hasanuddin', 18, 57);
  ctx.textAlign = 'right';
  ctx.font = '13px monospace';
  ctx.fillText('@fachrunhdyt', w - 18, 57);

  // Left White Sidebar
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 80, 174, h - 80);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#6b7280';
  ctx.font = 'bold 11px sans-serif';
  ctx.fillText('MAIN NAVIGATION', 14, 104);

  const navs: [string, string][] = [
    ['home', 'Home'],
    ['calls-history', 'Calls History'],
    ['personal-summary', 'Personal Summary'],
    ['information', 'Information'],
  ];
  navs.forEach(([id, label], i) => {
    const active = data.activeSection === id;
    ctx.fillStyle = active ? '#e14d43' : '#f3f4f6';
    ctx.fillRect(10, 120 + i * 42, 154, 32);
    ctx.fillStyle = active ? '#ffffff' : '#374151';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText(label, 20, 136 + i * 42);
  });

  // Main White CDR Table Card with Coral-Red Top Accent
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(190, 94, w - 206, h - 110);
  ctx.fillStyle = '#e14d43';
  ctx.fillRect(190, 94, w - 206, 5);

  ctx.fillStyle = '#111827';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText(`PERSONAL SUMMARY · ${data.totalCalls} CALLS`, 206, 122);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#e14d43';
  ctx.font = 'bold 15px monospace';
  ctx.fillText(`Total: Rp ${data.totalCostIdr.toLocaleString('id-ID')}`, w - 30, 122);

  // Header Row + Live CDR Rows
  ctx.textAlign = 'left';
  ctx.fillStyle = '#e5e7eb';
  ctx.fillRect(206, 144, w - 238, 34);
  ctx.fillStyle = '#111827';
  ctx.font = 'bold 13px monospace';
  ctx.fillText('TIME      EXT    DEST          DUR    BILL', 216, 161);

  data.recentCdrs.slice(0, 7).forEach((rec, i) => {
    const ry = 180 + i * 38;
    ctx.fillStyle = i % 2 === 0 ? '#ffffff' : '#f9fafb';
    ctx.fillRect(206, ry, w - 238, 34);
    ctx.fillStyle = '#1f2937';
    ctx.font = '13px monospace';
    const mm = String(Math.floor(rec.durSec / 60)).padStart(2, '0');
    const ss = String(rec.durSec % 60).padStart(2, '0');
    const rowStr = `${rec.time.slice(0, 8).padEnd(9)} ${rec.caller.padEnd(6)} ${rec.callee.slice(0, 12).padEnd(13)} ${mm}:${ss}  Rp ${rec.costIdr.toLocaleString('id-ID')}`;
    ctx.fillText(rowStr, 216, ry + 18);

    ctx.fillStyle = '#16a34a';
    ctx.fillRect(w - 92, ry + 7, 52, 20);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Detail', w - 66, ry + 17);
    ctx.textAlign = 'left';
  });
}

function createTufFrontBezelTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 640;
  const ctx = canvas.getContext('2d')!;

  // Matte Bonfire Black bezel
  ctx.fillStyle = '#15181e';
  ctx.fillRect(0, 0, 1024, 640);

  // Subtle inner screen recess border
  ctx.fillStyle = '#090b0f';
  ctx.fillRect(28, 28, 968, 530);

  // Top webcam & dual microphone dots
  ctx.fillStyle = '#0b0e13';
  ctx.beginPath();
  ctx.arc(512, 14, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1e3a5f';
  ctx.beginPath();
  ctx.arc(512, 14, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.arc(482, 14, 2.2, 0, Math.PI * 2);
  ctx.arc(542, 14, 2.2, 0, Math.PI * 2);
  ctx.fill();

  // Bottom bezel chin slight brushed hairline
  const chinGrad = ctx.createLinearGradient(0, 560, 0, 640);
  chinGrad.addColorStop(0, '#1a1e26');
  chinGrad.addColorStop(1, '#12151b');
  ctx.fillStyle = chinGrad;
  ctx.fillRect(0, 560, 1024, 80);

  // Centered glossy dark-silver ASUS wordmark on bottom chin
  ctx.fillStyle = '#64748b';
  ctx.font = '900 28px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('ASUS', 512, 608);

  // Bottom-left 144Hz | Adaptive SYNC dark/gold sticker (matching front reference)
  ctx.save();
  ctx.translate(34, 574);
  ctx.fillStyle = '#181412';
  ctx.beginPath();
  ctx.moveTo(8, 0);
  ctx.lineTo(192, 0);
  ctx.lineTo(202, 16);
  ctx.lineTo(192, 42);
  ctx.lineTo(8, 42);
  ctx.lineTo(0, 26);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#d49a56';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#f5d0a9';
  ctx.font = 'italic bold 21px sans-serif';
  ctx.fillText('144', 14, 28);
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('Hz', 56, 28);
  ctx.strokeStyle = '#9a6b3d';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(84, 9);
  ctx.lineTo(78, 33);
  ctx.stroke();
  ctx.fillStyle = '#e5c199';
  ctx.font = 'bold 12px sans-serif';
  ctx.fillText('Adaptive', 92, 19);
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('SYNC', 92, 34);
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createTufBackLidTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 680;
  const ctx = canvas.getContext('2d')!;

  // Base Bonfire / Graphite Black brushed metal lid
  const bg = ctx.createLinearGradient(0, 0, 1024, 680);
  bg.addColorStop(0, '#1c2026');
  bg.addColorStop(0.5, '#13161b');
  bg.addColorStop(1, '#1a1e25');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1024, 680);

  // Subtle diagonal brushed metal hairlines
  ctx.strokeStyle = 'rgba(255,255,255,0.025)';
  ctx.lineWidth = 1;
  for (let i = -680; i < 1400; i += 5) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 420, 680);
    ctx.stroke();
  }

  // Lower-left and lower-right micro-dot textured wings
  ctx.fillStyle = 'rgba(255,255,255,0.055)';
  for (let y = 260; y < 670; y += 9) {
    for (let x = 14; x < 340; x += 9) {
      if (x < (y - 160) * 0.72) {
        ctx.fillRect(x, y, 3, 3);
      }
    }
    for (let x = 684; x < 1010; x += 9) {
      if (1024 - x < (y - 160) * 0.72) {
        ctx.fillRect(x, y, 3, 3);
      }
    }
  }

  // Angular X-facet stealth panel lines & trapezoidal lower panel (matching back reference)
  ctx.fillStyle = 'rgba(10,12,16,0.45)';
  ctx.beginPath();
  ctx.moveTo(350, 445);
  ctx.lineTo(674, 445);
  ctx.lineTo(830, 680);
  ctx.lineTo(194, 680);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(148,163,184,0.22)';
  ctx.lineWidth = 3;
  // Upper-left diagonal crease + bright chamfer highlight
  ctx.beginPath();
  ctx.moveTo(0, 118);
  ctx.lineTo(350, 445);
  ctx.lineTo(194, 680);
  ctx.stroke();
  // Upper-right diagonal crease
  ctx.beginPath();
  ctx.moveTo(1024, 118);
  ctx.lineTo(674, 445);
  ctx.lineTo(830, 680);
  ctx.stroke();
  // Center horizontal bridge crease
  ctx.beginPath();
  ctx.moveTo(350, 445);
  ctx.lineTo(674, 445);
  ctx.stroke();

  // Sharp metallic chamfer groove glints (iconic FA506 lid ridges)
  ctx.strokeStyle = 'rgba(226,232,240,0.45)';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(148, 256);
  ctx.lineTo(324, 420);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(876, 256);
  ctx.lineTo(700, 420);
  ctx.stroke();

  // Glossy Dark Metallic TUF Winged Shield Emblem (centered at 512, 338)
  ctx.save();
  ctx.translate(512, 338);
  const metalGrad = ctx.createLinearGradient(-70, -60, 70, 60);
  metalGrad.addColorStop(0, '#090b0e');
  metalGrad.addColorStop(0.45, '#334155');
  metalGrad.addColorStop(0.55, '#0f172a');
  metalGrad.addColorStop(1, '#475569');
  ctx.fillStyle = metalGrad;
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 2;

  // Left wing
  ctx.beginPath();
  ctx.moveTo(-72, -52);
  ctx.lineTo(-36, -32);
  ctx.lineTo(-36, 18);
  ctx.lineTo(-72, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Center-left chevron bar
  ctx.beginPath();
  ctx.moveTo(-28, -28);
  ctx.lineTo(-4, -14);
  ctx.lineTo(-4, 62);
  ctx.lineTo(-28, 42);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Center-right chevron bar
  ctx.beginPath();
  ctx.moveTo(4, -14);
  ctx.lineTo(28, -28);
  ctx.lineTo(28, 42);
  ctx.lineTo(4, 62);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Right split wing (top + bottom)
  ctx.beginPath();
  ctx.moveTo(36, -32);
  ctx.lineTo(72, -52);
  ctx.lineTo(72, -26);
  ctx.lineTo(36, -8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(36, -2);
  ctx.lineTo(72, -18);
  ctx.lineTo(72, 2);
  ctx.lineTo(36, 18);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Centered "You Noob" Sticker right above the TUF Logo (matching back reference)
  ctx.save();
  ctx.translate(512, 178);
  // White die-cut sticker outline
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.roundRect(-146, -48, 292, 96, 26);
  ctx.fill();

  // "You" bold black text on left half
  ctx.fillStyle = '#111827';
  ctx.font = '900 58px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('You', -78, 3);

  // Red YouTube-style rounded pill on right half with white "Noob"
  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.roundRect(-12, -39, 148, 78, 20);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 52px sans-serif';
  ctx.fillText('Noob', 62, 3);
  ctx.restore();

  // Bottom hinge cutout visual trim
  ctx.fillStyle = '#090b0f';
  ctx.beginPath();
  ctx.moveTo(180, 680);
  ctx.lineTo(212, 636);
  ctx.lineTo(812, 636);
  ctx.lineTo(844, 680);
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createTufRearVentTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#111419';
  ctx.fillRect(0, 0, 512, 64);

  // Dual sculpted honeycomb exhaust vents (left & right)
  const drawHexVent = (startX: number, endX: number) => {
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.fillStyle = '#05070a';
    ctx.beginPath();
    ctx.roundRect(startX, 12, endX - startX, 40, 8);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2.2;
    for (let x = startX + 12; x < endX - 10; x += 22) {
      ctx.beginPath();
      ctx.moveTo(x, 16);
      ctx.lineTo(x + 9, 24);
      ctx.lineTo(x + 9, 40);
      ctx.lineTo(x, 48);
      ctx.lineTo(x - 9, 40);
      ctx.lineTo(x - 9, 24);
      ctx.closePath();
      ctx.stroke();
    }
  };
  drawHexVent(28, 198);
  drawHexVent(314, 484);

  // Center micro-slat vent grill
  ctx.fillStyle = '#05070a';
  ctx.fillRect(216, 22, 80, 20);
  ctx.fillStyle = '#475569';
  for (let x = 222; x < 292; x += 6) {
    ctx.fillRect(x, 25, 2.5, 14);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createTufKeyboardDeckTexture(maxAniso: number): {
  albedo: THREE.CanvasTexture;
  emissive: THREE.CanvasTexture;
} {
  const W = 1024;
  const H = 680;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  const emCanvas = document.createElement('canvas');
  emCanvas.width = W;
  emCanvas.height = H;
  const ectx = emCanvas.getContext('2d')!;
  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, W, H);

  // Brushed hairline dark aluminum deck
  const deckGrad = ctx.createLinearGradient(0, 0, 0, H);
  deckGrad.addColorStop(0, '#1e2229');
  deckGrad.addColorStop(0.5, '#15181e');
  deckGrad.addColorStop(1, '#1a1e24');
  ctx.fillStyle = deckGrad;
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = 'rgba(255,255,255,0.03)';
  ctx.lineWidth = 1;
  for (let y = 0; y < H; y += 3) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }

  // Top rear vent slats & "TUF GAMING" embossed plate
  ctx.fillStyle = '#0c0e12';
  for (let x = 230; x < 700; x += 14) {
    ctx.fillRect(x, 26, 8, 22);
  }
  ctx.fillStyle = '#252a33';
  ctx.fillRect(620, 6, 220, 20);
  ctx.fillStyle = '#64748b';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('TUF GAMING', 670, 20);

  // Hexagonal Power Button (top right)
  ctx.save();
  ctx.translate(925, 36);
  ctx.fillStyle = '#1f242d';
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    const px = Math.cos(a) * 16;
    const py = Math.sin(a) * 12;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 5.5, -Math.PI * 0.3, Math.PI * 1.3);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, -7);
  ctx.lineTo(0, 0);
  ctx.stroke();
  ctx.restore();

  // Power button glow on emissive map
  ectx.fillStyle = '#93c5fd';
  ectx.beginPath();
  ectx.arc(925, 36, 7, 0, Math.PI * 2);
  ectx.fill();

  // Recessed Keyboard Well
  ctx.fillStyle = '#0a0c10';
  ctx.beginPath();
  ctx.roundRect(42, 68, 940, 355, 8);
  ctx.fill();

  // Draw Full-Size Keyboard + Numpad with signature translucent white WASD keys
  const drawKey = (
    x: number,
    y: number,
    w: number,
    h: number,
    label: string,
    isWasd = false
  ) => {
    ctx.fillStyle = isWasd ? '#e2e8f0' : '#181b21';
    ctx.strokeStyle = isWasd ? '#ffffff' : 'rgba(203,213,225,0.68)';
    ctx.lineWidth = isWasd ? 2.5 : 1.5;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 4);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = isWasd ? '#0f172a' : '#e2e8f0';
    ctx.font = `bold ${label.length > 2 ? 10 : 14}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x + w / 2, y + h / 2);

    // Subtle crisp white/ice-blue keyboard backlight outline on emissive map
    ectx.strokeStyle = isWasd ? '#f8fafc' : '#94a3b8';
    ectx.lineWidth = isWasd ? 3 : 1.6;
    ectx.strokeRect(x + 1, y + 1, w - 2, h - 2);
    if (isWasd) {
      ectx.fillStyle = 'rgba(226,232,240,0.45)';
      ectx.fillRect(x + 2, y + 2, w - 4, h - 4);
    }
  };

  // Row 0: Function keys
  const fKeys = ['ESC', 'F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'F8', 'F9', 'F10', 'F11', 'F12', 'DEL'];
  fKeys.forEach((k, i) => drawKey(56 + i * 50, 78, 44, 34, k));
  // Numpad top row
  ['HOME', 'PGUP', 'PGDN', 'END'].forEach((k, i) => drawKey(772 + i * 50, 78, 44, 34, k));

  // Row 1: Numbers
  const r1 = ['`', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '='];
  r1.forEach((k, i) => drawKey(56 + i * 48, 120, 42, 46, k));
  drawKey(56 + 13 * 48, 120, 74, 46, 'BKSP');
  ['NUM', '/', '*', '-'].forEach((k, i) => drawKey(772 + i * 50, 120, 44, 46, k));

  // Row 2: QWERTY (with W highlighted)
  drawKey(56, 174, 68, 46, 'TAB');
  const r2 = ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P', '[', ']', '\\'];
  r2.forEach((k, i) => drawKey(130 + i * 48, 174, 42, 46, k, k === 'W'));
  ['7', '8', '9', '+'].forEach((k, i) => drawKey(772 + i * 50, 174, 44, i === 3 ? 100 : 46, k));

  // Row 3: ASDF (with A, S, D highlighted!)
  drawKey(56, 228, 80, 46, 'CAPS');
  const r3 = ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', ';', "'"];
  r3.forEach((k, i) =>
    drawKey(142 + i * 48, 228, 42, 46, k, k === 'A' || k === 'S' || k === 'D')
  );
  drawKey(142 + 11 * 48, 228, 84, 46, 'ENTER');
  ['4', '5', '6'].forEach((k, i) => drawKey(772 + i * 50, 228, 44, 46, k));

  // Row 4: ZXCV
  drawKey(56, 282, 102, 46, 'SHIFT');
  const r4 = ['Z', 'X', 'C', 'V', 'B', 'N', 'M', ',', '.', '/'];
  r4.forEach((k, i) => drawKey(164 + i * 48, 282, 42, 46, k));
  drawKey(164 + 10 * 48, 282, 110, 46, 'SHIFT');
  ['1', '2', '3', 'ENT'].forEach((k, i) => drawKey(772 + i * 50, 282, 44, i === 3 ? 100 : 46, k));

  // Row 5: Bottom modifiers + Spacebar + Arrows
  drawKey(56, 336, 56, 46, 'CTRL');
  drawKey(118, 336, 46, 46, 'FN');
  drawKey(170, 336, 46, 46, 'WIN');
  drawKey(222, 336, 50, 46, 'ALT');
  drawKey(278, 336, 232, 46, '');
  drawKey(516, 336, 46, 46, 'ALT');
  drawKey(568, 336, 46, 46, 'CTRL');
  // Arrow cluster
  drawKey(668, 336, 42, 22, '▲');
  drawKey(622, 360, 42, 22, '◀');
  drawKey(668, 360, 42, 22, '▼');
  drawKey(714, 360, 42, 22, '▶');
  // Numpad 0 & .
  drawKey(772, 336, 94, 46, '0');
  drawKey(872, 336, 44, 46, '.');

  // Precision Touchpad + Two Physical Click Buttons (center-left)
  ctx.fillStyle = '#0f1217';
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(356, 444, 272, 166, 6);
  ctx.fill();
  ctx.stroke();
  // Physical left & right click buttons below touchpad
  ctx.fillStyle = '#1b2029';
  ctx.strokeStyle = '#475569';
  ctx.fillRect(356, 614, 134, 40);
  ctx.strokeRect(356, 614, 134, 40);
  ctx.fillRect(494, 614, 134, 40);
  ctx.strokeRect(494, 614, 134, 40);

  // LEFT PALMREST: Gomu Gomu no Mi Die-Cut Vinyl Sticker (Sculpted Violet Fruit + T-Curly Olive Stem per Reference)
  ctx.save();
  ctx.translate(184, 560);

  // Helper to draw an Archimedes spiral path
  const traceSpiral = (
    cx: number,
    cy: number,
    maxR: number,
    turns: number,
    rotOffset: number,
    dir: 1 | -1
  ) => {
    ctx.beginPath();
    const steps = 42;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const r = maxR * (1 - t * 0.86);
      const a = rotOffset + dir * t * turns * Math.PI * 2;
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
  };

  // Subtle drop shadow under vinyl die-cut sticker
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 4;

  // White die-cut vinyl backing (round bumpy body + T-stem silhouette)
  ctx.fillStyle = '#f8fafc';
  ctx.strokeStyle = '#f8fafc';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.ellipse(0, 14, 66, 61, 0, 0, Math.PI * 2);
  ctx.fill();

  // Stem die-cut white halo
  ctx.lineWidth = 20;
  ctx.beginPath();
  ctx.moveTo(0, -40);
  ctx.lineTo(0, -64);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-42, -70);
  ctx.quadraticCurveTo(-8, -62, 24, -74);
  ctx.bezierCurveTo(50, -84, 62, -62, 48, -50);
  ctx.bezierCurveTo(38, -42, 26, -54, 34, -63);
  ctx.stroke();
  ctx.restore();

  // Round Sculpted Devil Fruit Base with subtle scalloped perimeter lobes
  ctx.save();
  ctx.beginPath();
  const lobes = 12;
  for (let i = 0; i <= 96; i++) {
    const a = (i / 96) * Math.PI * 2;
    const bump = 1 + 0.045 * Math.cos(a * lobes);
    const rx = Math.cos(a) * 56 * bump;
    const ry = 14 + Math.sin(a) * 52 * bump;
    if (i === 0) ctx.moveTo(rx, ry);
    else ctx.lineTo(rx, ry);
  }
  ctx.closePath();

  const fruitGrad = ctx.createRadialGradient(-16, -4, 6, 2, 16, 62);
  fruitGrad.addColorStop(0, '#9e72db');
  fruitGrad.addColorStop(0.42, '#784cb5');
  fruitGrad.addColorStop(0.78, '#532c88');
  fruitGrad.addColorStop(1, '#311757');
  ctx.fillStyle = fruitGrad;
  ctx.fill();
  ctx.strokeStyle = '#241042';
  ctx.lineWidth = 2.6;
  ctx.stroke();
  ctx.clip();

  // Packed interlocking 3D sculpted spirals (deep indigo crevice + raised violet-lavender ridge)
  const swirlSpec: Array<[number, number, number, number, 1 | -1]> = [
    [-33, -10, 17, 0.2, 1],
    [14, -14, 17, 2.2, -1],
    [-11, 10, 19, 0.8, 1],
    [35, 11, 16, 1.4, -1],
    [-40, 26, 16, 2.7, 1],
    [9, 36, 18, 0.4, -1],
    [-19, 48, 15, 1.9, 1],
    [36, 42, 14, 2.9, -1],
    [-2, -32, 13, 1.1, 1],
  ];
  swirlSpec.forEach(([sx, sy, sr, rot, dir]) => {
    // Raised soft highlight halo inside spiral ring
    const sg = ctx.createRadialGradient(sx - 3, sy - 3, 2, sx, sy, sr);
    sg.addColorStop(0, 'rgba(182, 142, 232, 0.42)');
    sg.addColorStop(0.7, 'rgba(116, 72, 176, 0.16)');
    sg.addColorStop(1, 'rgba(42, 18, 76, 0.32)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();

    // Soft bevel highlight groove offset slightly upper-left
    ctx.strokeStyle = 'rgba(205, 172, 246, 0.55)';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    traceSpiral(sx - 0.9, sy - 0.9, sr * 0.9, 1.7, rot, dir);
    ctx.stroke();

    // Deep recessed dark-plum swirl crease
    ctx.strokeStyle = '#261047';
    ctx.lineWidth = 2.8;
    traceSpiral(sx, sy, sr * 0.9, 1.7, rot, dir);
    ctx.stroke();
  });

  // Top recessed dimple pocket around stem insertion
  const dimpleGrad = ctx.createRadialGradient(0, -34, 2, 0, -34, 15);
  dimpleGrad.addColorStop(0, '#1e0b38');
  dimpleGrad.addColorStop(1, 'rgba(45, 20, 82, 0)');
  ctx.fillStyle = dimpleGrad;
  ctx.beginPath();
  ctx.ellipse(0, -33, 15, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Iconic Olive-Green T-Shaped Curly Stem (Flared Calyx + Vertical Neck + Cut Left Stump + Right Spiral Curl)
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Flared calyx root inside fruit dimple
  ctx.fillStyle = '#5c6b24';
  ctx.strokeStyle = '#2d3610';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-10, -34);
  ctx.quadraticCurveTo(-4, -39, -3.5, -48);
  ctx.lineTo(3.5, -48);
  ctx.quadraticCurveTo(4, -39, 10, -34);
  ctx.quadraticCurveTo(0, -30, -10, -34);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Stem dark outline pass
  ctx.strokeStyle = '#2c350f';
  ctx.lineWidth = 10.5;
  ctx.beginPath();
  ctx.moveTo(0, -38);
  ctx.lineTo(0, -64);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-41, -70);
  ctx.quadraticCurveTo(-8, -61, 24, -74);
  ctx.bezierCurveTo(49, -84, 62, -62, 48, -50);
  ctx.bezierCurveTo(38, -42, 26, -54, 34, -63);
  ctx.stroke();

  // Stem olive-green body fill pass
  const stemGrad = ctx.createLinearGradient(-42, -80, 52, -48);
  stemGrad.addColorStop(0, '#8d9e44');
  stemGrad.addColorStop(0.5, '#6e7e2e');
  stemGrad.addColorStop(1, '#586721');
  ctx.strokeStyle = stemGrad;
  ctx.lineWidth = 7.6;
  ctx.beginPath();
  ctx.moveTo(0, -38);
  ctx.lineTo(0, -64);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-41, -70);
  ctx.quadraticCurveTo(-8, -61, 24, -74);
  ctx.bezierCurveTo(49, -84, 62, -62, 48, -50);
  ctx.bezierCurveTo(38, -42, 26, -54, 34, -63);
  ctx.stroke();

  // Subtle pale-olive top ridge highlight along T-stem & curl
  ctx.strokeStyle = 'rgba(196, 214, 114, 0.72)';
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(-39, -71.5);
  ctx.quadraticCurveTo(-8, -63, 24, -75.5);
  ctx.bezierCurveTo(47, -85, 59, -64, 47, -52);
  ctx.stroke();

  // Bevel-cut circular wood stump face on left end of T-stem
  ctx.fillStyle = '#bcc97e';
  ctx.strokeStyle = '#3f4c16';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(-42, -70, 4.2, 5.4, -0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  ctx.restore();

  // Small white Office/Windows square sticker next to touchpad
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(290, 598, 46, 52);
  ctx.fillStyle = '#ea580c';
  ctx.fillRect(296, 604, 16, 16);
  ctx.fillStyle = '#334155';
  ctx.fillRect(296, 626, 34, 4);
  ctx.fillRect(296, 634, 26, 4);

  // RIGHT PALMREST: ASUS TUF GAMING A15 Spec Sticker (matching front reference!)
  ctx.save();
  ctx.translate(648, 466);
  ctx.fillStyle = '#101216';
  ctx.strokeStyle = '#78716c';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(0, 0, 224, 184, 6);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#f8fafc';
  ctx.font = '900 13px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('ASUS TUF GAMING A15', 12, 24);
  ctx.fillStyle = '#f97316';
  ctx.font = '900 16px sans-serif';
  ctx.fillText('dts', 158, 24);
  ctx.fillStyle = '#84cc16';
  ctx.fillRect(190, 12, 22, 16);

  // Feature badges grid inside TUF sticker
  const badgeCols = ['#38bdf8', '#f59e0b', '#a855f7', '#e2e8f0', '#22d3ee', '#eab308'];
  for (let i = 0; i < 6; i++) {
    const bx = 26 + (i % 3) * 68;
    const by = 64 + Math.floor(i / 3) * 62;
    ctx.strokeStyle = badgeCols[i];
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(bx, by, 14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(bx - 18, by + 22, 36, 4);
    ctx.fillRect(bx - 12, by + 30, 24, 3);
  }
  ctx.restore();

  // Far-Right AMD RYZEN Black & Orange Badge
  ctx.save();
  ctx.translate(888, 586);
  ctx.fillStyle = '#18181b';
  ctx.strokeStyle = '#ea580c';
  ctx.lineWidth = 2.5;
  ctx.fillRect(0, 0, 72, 64);
  ctx.strokeRect(0, 0, 72, 64);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('AMD', 8, 18);
  ctx.font = '900 14px sans-serif';
  ctx.fillText('RYZEN', 8, 36);
  ctx.fillStyle = '#f97316';
  ctx.fillRect(8, 46, 56, 10);
  ctx.restore();

  const albedo = new THREE.CanvasTexture(canvas);
  albedo.colorSpace = THREE.SRGBColorSpace;
  albedo.anisotropy = maxAniso;

  const emissive = new THREE.CanvasTexture(emCanvas);
  emissive.colorSpace = THREE.SRGBColorSpace;
  emissive.anisotropy = maxAniso;

  return { albedo, emissive };
}

export interface OpenStageLcdInfo {
  timeStr: string;
  dateStr: string;
  extNumber: string;
  extName: string;
  powered: boolean;
  registered?: boolean;
  ringing?: boolean;
  incomingCaller?: string;
  connectedPeer?: string;
  offHook?: boolean;
  dialBuffer?: string;
}

export function drawOpenStage15TLcd(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  info: OpenStageLcdInfo
): void {
  if (!info.powered) {
    // Unlit dark olive-grey monochrome LCD glass
    const offGrad = ctx.createLinearGradient(0, 0, w, h);
    offGrad.addColorStop(0, '#3a4237');
    offGrad.addColorStop(1, '#2a3028');
    ctx.fillStyle = offGrad;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#1b201a';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, w - 8, h - 8);
    return;
  }

  // Exact Siemens/Unify OpenStage 15 T pale green-grey reflective monochrome LCD (per photo reference)
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  if (info.ringing) {
    bg.addColorStop(0, '#f2e6a4');
    bg.addColorStop(1, '#dfd07d');
  } else if (info.connectedPeer) {
    bg.addColorStop(0, '#bfe0c4');
    bg.addColorStop(0.5, '#cce7d0');
    bg.addColorStop(1, '#add4b3');
  } else {
    bg.addColorStop(0, '#c7d4bc');
    bg.addColorStop(0.5, '#d0dcc5');
    bg.addColorStop(1, '#bdcbae');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle recessed glass top/left inner shadow (authentic bezel depth)
  const topShadow = ctx.createLinearGradient(0, 0, 0, 22);
  topShadow.addColorStop(0, 'rgba(18, 26, 18, 0.28)');
  topShadow.addColorStop(1, 'rgba(18, 26, 18, 0)');
  ctx.fillStyle = topShadow;
  ctx.fillRect(0, 0, w, 22);

  const leftShadow = ctx.createLinearGradient(0, 0, 18, 0);
  leftShadow.addColorStop(0, 'rgba(18, 26, 18, 0.22)');
  leftShadow.addColorStop(1, 'rgba(18, 26, 18, 0)');
  ctx.fillStyle = leftShadow;
  ctx.fillRect(0, 0, 18, h);

  // Crisp inner glass frame border
  ctx.strokeStyle = 'rgba(20, 30, 20, 0.42)';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, w - 4, h - 4);

  // Authentic tall dot-matrix LCD ink (#0f1710) with high contrast for clarity from every angle
  ctx.fillStyle = '#0f1710';
  ctx.textBaseline = 'middle';

  // === LINE 1: Current Time (Left, e.g. "13:15" / "13 15") + Date or Call State (Right) ===
  ctx.save();
  ctx.scale(0.86, 1.0);
  const sw = w / 0.86;

  ctx.textAlign = 'left';
  ctx.font = 'bold 64px "Courier New", Courier, monospace';
  ctx.fillText(info.timeStr, 30, 66);

  ctx.textAlign = 'right';
  ctx.font = 'bold 60px "Courier New", Courier, monospace';
  const topRightText = info.ringing
    ? 'TELP MASUK'
    : info.connectedPeer
    ? 'TERHUBUNG'
    : info.dateStr.toUpperCase();
  ctx.fillText(topRightText, sw - 30, 66);

  // === LINE 2: Extension Number (Left, e.g. "1201") + Remote/Status Identity (Center/Right) ===
  ctx.textAlign = 'left';
  ctx.font = 'bold 64px "Courier New", Courier, monospace';
  const leftText = info.extNumber;
  ctx.fillText(leftText, 30, 162);

  // Dynamic second-column text (incoming caller -> connected peer -> dial buffer -> off-hook -> extension name)
  const rightRaw = info.ringing
    ? info.incomingCaller
      ? info.incomingCaller.toUpperCase()
      : 'RINGING...'
    : info.connectedPeer
    ? info.connectedPeer.toUpperCase()
    : info.offHook && info.dialBuffer
    ? `DIAL ${info.dialBuffer}`
    : info.offHook
    ? info.extNumber === '----'
      ? 'BELUM DIINSTAL (OFF-HOOK)'
      : `${info.extName.toUpperCase()} (OFF-HOOK)`
    : info.registered === false
    ? info.extNumber === '----'
      ? 'KOSONG / BELUM DIINSTAL'
      : `${info.extName.toUpperCase()} [NO LINK]`
    : info.extName.toUpperCase();

  const nameStartX = 232;
  const maxNameWidth = sw - nameStartX - 68;
  let nameFontPx = 56;
  ctx.font = `bold ${nameFontPx}px "Courier New", Courier, monospace`;
  while (ctx.measureText(rightRaw).width > maxNameWidth && nameFontPx > 24) {
    nameFontPx -= 2;
    ctx.font = `bold ${nameFontPx}px "Courier New", Courier, monospace`;
  }
  ctx.fillText(rightRaw, nameStartX, 162);
  ctx.restore();

  // Signature OpenStage 15 T stacked up/down scroll indicator arrows (▲ / ▼) on bottom-right
  const arrowX = w - 34;
  ctx.fillStyle = '#0f1710';
  // Up triangle ▲
  ctx.beginPath();
  ctx.moveTo(arrowX, 134);
  ctx.lineTo(arrowX - 11, 149);
  ctx.lineTo(arrowX + 11, 149);
  ctx.closePath();
  ctx.fill();
  // Down triangle ▼
  ctx.beginPath();
  ctx.moveTo(arrowX, 184);
  ctx.lineTo(arrowX - 11, 169);
  ctx.lineTo(arrowX + 11, 169);
  ctx.closePath();
  ctx.fill();
}

function createOpenStageHandsetGeometry(handsetWidth = 0.155): THREE.ExtrudeGeometry {
  const hsShape = new THREE.Shape();
  // Shape in (u = local +Z mouthpiece, v = local +Y outer curved spine)
  hsShape.moveTo(-0.335, 0.01);
  hsShape.lineTo(-0.345, 0.075);
  hsShape.quadraticCurveTo(-0.31, 0.118, -0.22, 0.125);
  hsShape.quadraticCurveTo(0.0, 0.148, 0.22, 0.122);
  hsShape.quadraticCurveTo(0.315, 0.11, 0.345, 0.068);
  hsShape.lineTo(0.33, 0.01);
  hsShape.lineTo(0.22, 0.015);
  hsShape.quadraticCurveTo(0.18, 0.058, 0.11, 0.072);
  hsShape.quadraticCurveTo(0.0, 0.088, -0.11, 0.072);
  hsShape.quadraticCurveTo(-0.18, 0.058, -0.22, 0.015);
  hsShape.closePath();

  const hsGeo = new THREE.ExtrudeGeometry(hsShape, {
    depth: handsetWidth,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.012,
    bevelSegments: 3,
  });
  hsGeo.translate(0, 0, -handsetWidth / 2);
  hsGeo.rotateY(-Math.PI / 2);
  return hsGeo;
}

/**
 * First-person OpenStage 15 T handset rig attached to the camera when a phone is lifted (off-hook),
 * positioned naturally at the user's left ear with mouthpiece curving into the lower-left foreground
 * and an RJ9 cordAnchor so a live coiled cord connects continuously to the desk phone base.
 */
export function buildFirstPersonLeftEarHandset(): { root: THREE.Group; cordAnchor: THREE.Object3D } {
  const root = new THREE.Group();
  root.visible = false;

  const handsetMat = new THREE.MeshStandardMaterial({
    color: 0x242930,
    roughness: 0.34,
    metalness: 0.28,
  });
  const innerDarkMat = new THREE.MeshStandardMaterial({
    color: 0x12151a,
    roughness: 0.6,
    metalness: 0.15,
  });
  const silverRingMat = new THREE.MeshStandardMaterial({
    color: 0x8b95a3,
    roughness: 0.3,
    metalness: 0.65,
  });

  // Pivot puts speaker/mic face (+X inward toward left ear/mouth) & mouthpiece forward (-Z)
  const pivot = new THREE.Group();
  pivot.rotation.y = Math.PI;
  root.add(pivot);

  const hsGeo = createOpenStageHandsetGeometry(0.16);
  const hsMesh = new THREE.Mesh(hsGeo, handsetMat);
  hsMesh.rotation.z = -Math.PI / 2;
  pivot.add(hsMesh);

  // Subtle recessed mouthpiece microphone grille on inner face (visible in lower-left foreground)
  const micRecess = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.008, 16), innerDarkMat);
  micRecess.rotation.z = Math.PI / 2;
  micRecess.position.set(-0.014, 0, 0.275);
  pivot.add(micRecess);

  const micTrim = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.004, 8, 20), silverRingMat);
  micTrim.rotation.y = Math.PI / 2;
  micTrim.position.set(-0.014, 0, 0.275);
  pivot.add(micTrim);

  // Subtle earpiece speaker acoustic disc at rear (tucked against left ear)
  const earRecess = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.008, 16), innerDarkMat);
  earRecess.rotation.z = Math.PI / 2;
  earRecess.position.set(-0.014, 0, -0.265);
  pivot.add(earRecess);

  // RJ9 strain-relief cord boot + live world-space cord attachment anchor at bottom of mouthpiece
  const rj9Boot = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.01, 0.036, 10), innerDarkMat);
  rj9Boot.rotation.x = Math.PI / 2;
  rj9Boot.position.set(0.032, 0, 0.352);
  pivot.add(rj9Boot);

  const cordAnchor = new THREE.Object3D();
  cordAnchor.position.set(0.032, 0, 0.365);
  pivot.add(cordAnchor);

  // Base first-person scale & ergonomic left-ear tilt
  root.scale.setScalar(0.56);
  return { root, cordAnchor };
}

// === Zero-GC Dynamic 3D Coiled Handset Cord (connects lifted handset to desk phone base) ===
const CORD_SEGMENTS = 112;
const CORD_RADIAL = 6;
const _cMid = new THREE.Vector3();
const _cPos = new THREE.Vector3();
const _cTan = new THREE.Vector3();
const _cNorm = new THREE.Vector3();
const _cBino = new THREE.Vector3();
const _cUp = new THREE.Vector3(0, 1, 0);
const _cAltUp = new THREE.Vector3(1, 0, 0);
const _cCenter = new THREE.Vector3();

export function createDynamicCoiledCordMesh(): THREE.Mesh {
  const vertCount = (CORD_SEGMENTS + 1) * (CORD_RADIAL + 1);
  const positions = new Float32Array(vertCount * 3);
  const indices: number[] = [];

  for (let i = 0; i < CORD_SEGMENTS; i++) {
    for (let j = 0; j < CORD_RADIAL; j++) {
      const a = i * (CORD_RADIAL + 1) + j;
      const b = (i + 1) * (CORD_RADIAL + 1) + j;
      const c = (i + 1) * (CORD_RADIAL + 1) + (j + 1);
      const d = i * (CORD_RADIAL + 1) + (j + 1);
      indices.push(a, b, d, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setIndex(indices);

  const mat = new THREE.MeshStandardMaterial({
    color: 0x161a20,
    roughness: 0.52,
    metalness: 0.16,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.visible = false;
  mesh.frustumCulled = false;
  mesh.castShadow = false;
  return mesh;
}

export function updateDynamicCoiledCordMesh(
  mesh: THREE.Mesh,
  startWorld: THREE.Vector3,
  endWorld: THREE.Vector3
): void {
  const posAttr = mesh.geometry.getAttribute('position') as THREE.BufferAttribute;
  const arr = posAttr.array as Float32Array;

  const dist = startWorld.distanceTo(endWorld);
  // Natural gravity catenary sag with slight outward-left loop so cord clears the phone deck
  _cMid.copy(startWorld).lerp(endWorld, 0.52);
  _cMid.y = Math.max(endWorld.y + 0.02, _cMid.y - Math.min(0.28, dist * 0.28));
  _cMid.x -= 0.08;
  _cMid.z += 0.05;

  const turns = 15;
  const maxCoilR = 0.015;
  const tubeR = 0.0052;

  let vIdx = 0;
  for (let i = 0; i <= CORD_SEGMENTS; i++) {
    const t = i / CORD_SEGMENTS;
    const inv = 1 - t;

    // Quadratic Bezier center point: (1-t)^2*P0 + 2*(1-t)*t*P1 + t^2*P2
    _cPos.set(
      inv * inv * startWorld.x + 2 * inv * t * _cMid.x + t * t * endWorld.x,
      inv * inv * startWorld.y + 2 * inv * t * _cMid.y + t * t * endWorld.y,
      inv * inv * startWorld.z + 2 * inv * t * _cMid.z + t * t * endWorld.z
    );

    // Quadratic Bezier tangent: 2*(1-t)*(P1-P0) + 2*t*(P2-P1)
    _cTan
      .set(
        2 * inv * (_cMid.x - startWorld.x) + 2 * t * (endWorld.x - _cMid.x),
        2 * inv * (_cMid.y - startWorld.y) + 2 * t * (endWorld.y - _cMid.y),
        2 * inv * (_cMid.z - startWorld.z) + 2 * t * (endWorld.z - _cMid.z)
      )
      .normalize();

    const refUp = Math.abs(_cTan.y) > 0.92 ? _cAltUp : _cUp;
    _cNorm.crossVectors(_cTan, refUp).normalize();
    _cBino.crossVectors(_cTan, _cNorm).normalize();

    // Smooth taper to 0 at both RJ9 sockets so both ends plug cleanly straight into handset & phone base
    const endFade = Math.min(1, t * 10) * Math.min(1, (1 - t) * 10);
    const coilR = maxCoilR * endFade;
    const coilAng = t * turns * Math.PI * 2;
    const cosC = Math.cos(coilAng);
    const sinC = Math.sin(coilAng);

    _cCenter.set(
      _cPos.x + (_cNorm.x * cosC + _cBino.x * sinC) * coilR,
      _cPos.y + (_cNorm.y * cosC + _cBino.y * sinC) * coilR,
      _cPos.z + (_cNorm.z * cosC + _cBino.z * sinC) * coilR
    );

    for (let j = 0; j <= CORD_RADIAL; j++) {
      const phi = (j / CORD_RADIAL) * Math.PI * 2;
      const cosP = Math.cos(phi);
      const sinP = Math.sin(phi);
      arr[vIdx++] = _cCenter.x + (_cNorm.x * cosP + _cBino.x * sinP) * tubeR;
      arr[vIdx++] = _cCenter.y + (_cNorm.y * cosP + _cBino.y * sinP) * tubeR;
      arr[vIdx++] = _cCenter.z + (_cNorm.z * cosP + _cBino.z * sinP) * tubeR;
    }
  }

  posAttr.needsUpdate = true;
  mesh.geometry.computeVertexNormals();
}

const openStageKeyMatCache = new Map<string, THREE.MeshStandardMaterial>();

function getOpenStageKeyTopMaterial(
  mainText: string,
  subText: string,
  maxAniso: number,
  darkVariant = false
): THREE.MeshStandardMaterial {
  const cacheKey = `${mainText}|${subText}|${darkVariant}`;
  const existing = openStageKeyMatCache.get(cacheKey);
  if (existing) return existing;

  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 64);
  if (darkVariant) {
    grad.addColorStop(0, '#4b525c');
    grad.addColorStop(1, '#2f353d');
  } else {
    grad.addColorStop(0, '#e5e9ef');
    grad.addColorStop(0.55, '#cfd5de');
    grad.addColorStop(1, '#adb5c1');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 64);

  // Subtle rim highlight
  ctx.strokeStyle = darkVariant ? '#1f242a' : '#f8fafc';
  ctx.lineWidth = 3;
  ctx.strokeRect(2, 2, 124, 60);

  ctx.textBaseline = 'middle';
  ctx.fillStyle = darkVariant ? '#f1f5f9' : '#11161d';
  if (subText) {
    ctx.textAlign = 'left';
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText(mainText, 16, 33);
    ctx.fillStyle = '#334155';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText(subText, 54, 35);
  } else {
    ctx.textAlign = 'center';
    ctx.font = mainText.length > 2 ? 'bold 24px sans-serif' : 'bold 32px sans-serif';
    ctx.fillText(mainText, 64, 33);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;

  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.56,
    metalness: 0.22,
    envMapIntensity: 0.42,
  });
  openStageKeyMatCache.set(cacheKey, mat);
  return mat;
}

let cachedPaperStripTex: THREE.CanvasTexture | null = null;

function getOpenStagePaperStripTexture(maxAniso: number): THREE.CanvasTexture {
  if (cachedPaperStripTex) return cachedPaperStripTex;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Glossy white/cool-grey 8-row OpenStage 15 T paper designation card
  ctx.fillStyle = '#eef2f6';
  ctx.fillRect(0, 0, 256, 512);
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, 250, 506);

  const labels = [
    'Line 1',
    'Line 2',
    'Operator 1100',
    'Tower PK 4444',
    'Transfer',
    'Call Pickup',
    'Call Forward',
    'Redial / DND',
  ];
  const rowH = 512 / 8;
  ctx.textBaseline = 'middle';
  for (let i = 0; i < 8; i++) {
    const y = i * rowH;
    if (i > 0) {
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(8, y - 1, 240, 2);
    }
    ctx.fillStyle = '#1e293b';
    ctx.font = 'bold 22px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(labels[i], 18, y + rowH / 2 + 1);
  }

  cachedPaperStripTex = new THREE.CanvasTexture(canvas);
  cachedPaperStripTex.colorSpace = THREE.SRGBColorSpace;
  cachedPaperStripTex.anisotropy = maxAniso;
  return cachedPaperStripTex;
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

function createPerforatedMeshTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 256);
  ctx.fillStyle = '#181c22';
  ctx.fillRect(0, 0, 256, 256);

  // Staggered hexagonal/circular mesh cutouts (punch transparent holes)
  ctx.globalCompositeOperation = 'destination-out';
  const stepX = 16;
  const stepY = 14;
  for (let row = 0; row < 20; row++) {
    const offset = row % 2 === 0 ? 0 : stepX / 2;
    for (let col = -1; col < 18; col++) {
      ctx.beginPath();
      ctx.arc(col * stepX + offset, row * stepY, 5.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalCompositeOperation = 'source-over';

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 10);
  tex.anisotropy = maxAniso;
  return tex;
}

function createRackRailTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#202630';
  ctx.fillRect(0, 0, 64, 512);
  ctx.fillStyle = '#090c10';
  for (let y = 8; y < 508; y += 16) {
    ctx.fillRect(14, y, 14, 9);
    ctx.fillRect(38, y, 12, 9);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 5);
  tex.anisotropy = maxAniso;
  return tex;
}

function createRackCautionStickerTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#e5e7eb';
  ctx.fillRect(0, 0, 256, 64);
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 3;
  ctx.strokeRect(2, 2, 252, 60);
  // Caution triangle
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.moveTo(32, 12);
  ctx.lineTo(14, 50);
  ctx.lineTo(50, 50);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#111827';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#111827';
  ctx.font = 'bold 24px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('!', 32, 44);
  ctx.textAlign = 'left';
  ctx.font = 'bold 14px monospace';
  ctx.fillText('GROUNDING / 42U', 64, 28);
  ctx.font = '11px monospace';
  ctx.fillStyle = '#334155';
  ctx.fillText('CAUTION · TELECOM RACK', 64, 48);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function create2UServerFaceTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  // Brushed silver-grey bezel
  ctx.fillStyle = '#8b95a3';
  ctx.fillRect(0, 0, 512, 128);
  ctx.fillStyle = '#1e242c';
  ctx.fillRect(14, 14, 446, 100);
  // 4 Hot-swap drive bay grilles
  for (let i = 0; i < 4; i++) {
    const bx = 24 + i * 108;
    ctx.fillStyle = '#2d343e';
    ctx.fillRect(bx, 22, 98, 84);
    ctx.fillStyle = '#11151b';
    for (let r = 0; r < 6; r++) {
      ctx.fillRect(bx + 10, 32 + r * 11, 78, 5);
    }
  }
  // Yellow asset tags matching reference photo
  ctx.fillStyle = '#e5c535';
  ctx.fillRect(236, 16, 76, 16);
  ctx.fillRect(334, 16, 62, 16);
  ctx.fillStyle = '#111827';
  ctx.font = 'bold 10px monospace';
  ctx.fillText('NODE-SRV', 242, 27);
  ctx.fillText('STORAGE', 340, 27);
  // Right ear status LEDs
  ctx.fillStyle = '#22c55e';
  ctx.beginPath();
  ctx.arc(482, 34, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#84cc16';
  ctx.beginPath();
  ctx.arc(496, 34, 5, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createUpperSwitchFaceTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#18202c';
  ctx.fillRect(0, 0, 512, 64);
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 2;
  ctx.strokeRect(2, 2, 508, 60);

  // Left label badge
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(10, 10, 128, 44);
  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 11px monospace';
  ctx.fillText('UPPER SW · AGG', 18, 28);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '10px monospace';
  ctx.fillText('REAR TRUNK 24P', 18, 44);

  // 24 RJ45 ports + 4 SFP+ uplink cages
  for (let i = 0; i < 24; i++) {
    const px = 148 + i * 11;
    ctx.fillStyle = '#0b1017';
    ctx.fillRect(px, 22, 8, 22);
    ctx.fillStyle = i % 3 === 0 ? '#22c55e' : '#38bdf8';
    ctx.fillRect(px + 2, 16, 4, 4);
  }
  for (let s = 0; s < 4; s++) {
    const sx = 426 + s * 18;
    ctx.fillStyle = '#475569';
    ctx.fillRect(sx, 18, 14, 28);
    ctx.fillStyle = '#10b981';
    ctx.fillRect(sx + 4, 12, 6, 4);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createUnifyWingTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 384;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 256, 0);
  grad.addColorStop(0, '#8ec61b');
  grad.addColorStop(0.55, '#99d124');
  grad.addColorStop(1, '#79ac12');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 384);

  // Subtle top & side bevel edges matching molded lime-green front wing
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.fillRect(0, 0, 256, 5);
  ctx.fillRect(0, 0, 6, 384);
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.fillRect(248, 0, 8, 384);
  ctx.fillRect(0, 378, 256, 6);

  // Iconic 5x13 crisp black square perforations on upper-left portion of green wing (matching reference)
  ctx.fillStyle = '#0d1208';
  const startX = 28;
  const startY = 18;
  for (let row = 0; row < 13; row++) {
    for (let col = 0; col < 5; col++) {
      const vx = startX + col * 20;
      const vy = startY + row * 17;
      ctx.fillRect(vx, vy, 12, 11);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createUnifyX8FrontTexture(title: string, subtitle: string, maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 320;
  const ctx = canvas.getContext('2d')!;

  // Matte anthracite-slate steel front panel across full chassis width
  const bg = ctx.createLinearGradient(0, 0, 640, 320);
  bg.addColorStop(0, '#363b42');
  bg.addColorStop(0.55, '#3b4048');
  bg.addColorStop(1, '#2f343b');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 640, 320);

  // Outer edge bevel highlight & bottom shadow
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(0, 0, 640, 4);
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.fillRect(0, 315, 640, 5);

  // Geometric white "UNIFY" wordmark top-right (matching reference photo)
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 26px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('UNIFY', 540, 46);

  // Clean white rectangular identification sticker label below UNIFY
  ctx.fillStyle = '#f1f5f9';
  ctx.fillRect(468, 72, 146, 26);
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(468, 72, 146, 26);

  ctx.fillStyle = '#1e293b';
  ctx.font = 'bold 12px monospace';
  ctx.textAlign = 'center';
  const labelLine = title ? title.replace(/\s*\(.*?\)/g, '').slice(0, 18) : 'PABX SYSTEM';
  ctx.fillText(`${labelLine} · ${subtitle.slice(0, 12)}`.slice(0, 20), 541, 85);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createX8EarTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 384;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 64, 0);
  grad.addColorStop(0, '#aeb7c4');
  grad.addColorStop(0.5, '#cbd3de');
  grad.addColorStop(1, '#9ca6b5');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 384);

  // 6 oval rack-mount slots evenly spaced vertically (matching reference)
  ctx.fillStyle = '#1f2630';
  for (let i = 0; i < 6; i++) {
    const sy = 26 + i * 64;
    ctx.beginPath();
    ctx.roundRect(20, sy, 24, 14, 7);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

// === Room Architecture & Static Lab Furniture ===

export interface FloorLanOutletRig {
  deviceId: string;
  group: THREE.Group;
  popPivot: THREE.Group;
  socketHousing: THREE.Group;
  plugMesh: THREE.Group;
  plugMat: THREE.MeshStandardMaterial;
  linkLedMat: THREE.MeshStandardMaterial;
  rearEntryWorld: THREE.Vector3;
  frontPlugWorld: THREE.Vector3;
  active: boolean;
}

export interface RoomEnvironmentRig {
  roomGroup: THREE.Group;
  floorMesh: THREE.Mesh;
  roomControls: InteractiveControl[];
  zoneLights: {
    server: THREE.PointLight[];
    phones: THREE.PointLight[];
    accent: THREE.PointLight[];
  };
  lampLensMats: {
    server: THREE.MeshStandardMaterial[];
    phones: THREE.MeshStandardMaterial[];
    accent: THREE.MeshStandardMaterial[];
  };
  switchLedMats: {
    server: THREE.MeshStandardMaterial[];
    phones: THREE.MeshStandardMaterial[];
    accent: THREE.MeshStandardMaterial[];
  };
  pabxRackDoorPivot: THREE.Group;
  floorLanOutlets: Map<string, FloorLanOutletRig>;
}

function createFloorLanPlateTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Brushed stainless steel top flap background
  const grad = ctx.createLinearGradient(0, 0, 256, 256);
  grad.addColorStop(0, '#dde3ea');
  grad.addColorStop(0.5, '#cbd3dc');
  grad.addColorStop(1, '#dce2e8');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle horizontal brushed-metal grain
  for (let y = 0; y < 256; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.04)';
    ctx.fillRect(0, y, 256, 1.5);
  }

  // Engraved inner groove
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 4;
  ctx.strokeRect(14, 14, 228, 228);

  // RJ45 keystone icon + CAT6 LAN engraving
  ctx.fillStyle = '#334155';
  ctx.fillRect(102, 74, 52, 42);
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(110, 82, 36, 24);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(121, 102, 14, 10);

  ctx.fillStyle = '#1e293b';
  ctx.font = 'bold 24px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('LAN · CAT6', 128, 152);

  ctx.fillStyle = '#475569';
  ctx.font = 'bold 14px monospace';
  ctx.fillText('PABX FLOOR OUTLET', 128, 182);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createSwitchPlateTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 504, 248);

  // Header strip
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(16, 14, 480, 44);
  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 24px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('SAKLAR LAMPU RUANGAN LAB', 256, 36);

  // 3 Switch bay labels at top of each gang
  const labels = ['ZONA A\nSERVER & PC', 'ZONA B\nTELEPON', 'ZONA C\nAKSEN'];
  const xs = [98, 256, 414];
  labels.forEach((lbl, idx) => {
    const [top, sub] = lbl.split('\n');
    const x = xs[idx];
    ctx.fillStyle = '#1e293b';
    ctx.font = 'bold 19px sans-serif';
    ctx.fillText(top, x, 78);
    ctx.fillStyle = '#475569';
    ctx.font = 'bold 14px monospace';
    ctx.fillText(sub, x, 99);
    // Recessed switch bay border
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 3;
    ctx.strokeRect(x - 58, 114, 116, 120);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

export function buildLabRoomEnvironment(
  scene: THREE.Scene,
  maxAniso: number
): RoomEnvironmentRig {
  const roomGroup = new THREE.Group();
  roomGroup.name = 'lab-room';

  const roomControls: InteractiveControl[] = [];
  const zoneLights: RoomEnvironmentRig['zoneLights'] = { server: [], phones: [], accent: [] };
  const lampLensMats: RoomEnvironmentRig['lampLensMats'] = { server: [], phones: [], accent: [] };
  const switchLedMats: RoomEnvironmentRig['switchLedMats'] = { server: [], phones: [], accent: [] };
  let pabxRackDoorPivot = new THREE.Group();

  const registerRoomControl = (
    id: string,
    label: string,
    mesh: THREE.Object3D,
    hitMesh: THREE.Mesh,
    pressAxis: 'y' | 'z' | 'rotX',
    pressTravel: number,
    payload: string,
    highlightMat?: THREE.MeshStandardMaterial,
    actionType: InteractiveControlAction = 'room-light-toggle'
  ) => {
    const restValue =
      pressAxis === 'y'
        ? mesh.position.y
        : pressAxis === 'z'
        ? mesh.position.z
        : mesh.rotation.x;
    const ctrl: InteractiveControl = {
      id: `room:${id}`,
      deviceId: 'lab-room',
      label,
      mesh,
      hitMesh,
      actionType,
      payload,
      pressAxis,
      pressTravel,
      restValue,
      currentOffset: 0,
      isDown: false,
      pulseUntil: 0,
      highlightMat,
      baseEmissiveHex: highlightMat ? highlightMat.emissive.getHex() : 0x000000,
      baseEmissiveIntensity: highlightMat ? highlightMat.emissiveIntensity : 0,
    };
    hitMesh.userData.controlRef = ctrl;
    hitMesh.userData.deviceId = 'lab-room';
    roomControls.push(ctrl);
  };

  // Spacious Enclosed Lab Room Footprint: X [-16.0 .. +16.0], Z [-4.65 .. +17.35], Height 6.8m
  const roomW = 32.0;
  const roomD = 22.0;
  const roomH = 6.8;
  const roomCenterZ = 6.35;

  // Anti-static raised floor (y = 0)
  const floorTex = createFloorTexture(maxAniso);
  const floorMat = new THREE.MeshStandardMaterial({
    map: floorTex,
    roughness: 0.82,
    metalness: 0.04,
    envMapIntensity: 0.25,
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(roomW, roomD), floorMat);
  floor.name = 'lab-floor';
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, roomCenterZ);
  floor.receiveShadow = true;
  roomGroup.add(floor);

  // Room Wall Materials
  const wallMat = new THREE.MeshStandardMaterial({
    color: 0xf5f5dc,
    roughness: 0.9,
    metalness: 0.04,
    envMapIntensity: 0.22,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.55,
    metalness: 0.45,
    envMapIntensity: 0.38,
  });
  const baseboardMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.72,
    metalness: 0.25,
  });

  // Back Wall (z = -4.65, keeps MDF & Cable Tray mounted cleanly)
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(roomW, roomH, 0.2), wallMat);
  backWall.position.set(0, roomH / 2, -4.65);
  backWall.receiveShadow = true;
  roomGroup.add(backWall);

  const trim = new THREE.Mesh(new THREE.BoxGeometry(roomW, 0.08, 0.24), trimMat);
  trim.position.set(0, 4.4, -4.58);
  roomGroup.add(trim);

  const backBase = new THREE.Mesh(new THREE.BoxGeometry(roomW, 0.16, 0.24), baseboardMat);
  backBase.position.set(0, 0.08, -4.58);
  roomGroup.add(backBase);

  // Lab Room Header Signage above Server Racks
  const signCanvas = document.createElement('canvas');
  signCanvas.width = 1024;
  signCanvas.height = 160;
  const sctx = signCanvas.getContext('2d')!;
  sctx.fillStyle = '#0f172a';
  sctx.fillRect(0, 0, 1024, 160);
  sctx.strokeStyle = '#38bdf8';
  sctx.lineWidth = 6;
  sctx.strokeRect(8, 8, 1008, 144);
  sctx.fillStyle = '#38bdf8';
  sctx.fillRect(28, 28, 10, 104);
  sctx.fillRect(986, 28, 10, 104);
  sctx.fillStyle = '#f8fafc';
  sctx.font = 'bold 68px sans-serif';
  sctx.textAlign = 'center';
  sctx.textBaseline = 'middle';
  sctx.fillText('Airport Technology', 512, 82);

  const signTex = new THREE.CanvasTexture(signCanvas);
  signTex.colorSpace = THREE.SRGBColorSpace;
  signTex.anisotropy = maxAniso;

  const signBoard = new THREE.Mesh(
    new THREE.PlaneGeometry(7.6, 1.15),
    new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.48, metalness: 0.2 })
  );
  signBoard.position.set(-1.8, 5.15, -4.53);
  roomGroup.add(signBoard);

  // Left Wall (x = -16.0) + Cable Dado + Frosted Observation Windows
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.2, roomH, roomD), wallMat);
  leftWall.position.set(-16.0, roomH / 2, roomCenterZ);
  leftWall.receiveShadow = true;
  roomGroup.add(leftWall);

  const leftTrim = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, roomD), trimMat);
  leftTrim.position.set(-15.95, 1.15, roomCenterZ);
  roomGroup.add(leftTrim);

  const leftBase = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, roomD), baseboardMat);
  leftBase.position.set(-15.95, 0.08, roomCenterZ);
  roomGroup.add(leftBase);

  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x1e3a5f,
    emissive: 0x0f1f38,
    emissiveIntensity: 0.24,
    roughness: 0.68,
    metalness: 0.12,
    envMapIntensity: 0.18,
  });
  [-0.4, 6.2, 12.6].forEach((wz) => {
    const winFrame = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.7, 3.9), trimMat);
    winFrame.position.set(-15.88, 2.7, wz);
    roomGroup.add(winFrame);
    const winPane = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.52, 3.72), glassMat);
    winPane.position.set(-15.87, 2.7, wz);
    roomGroup.add(winPane);
  });

  // Right Wall (x = +16.0) + Cable Dado + Lab Entrance Door
  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.2, roomH, roomD), wallMat);
  rightWall.position.set(16.0, roomH / 2, roomCenterZ);
  rightWall.receiveShadow = true;
  roomGroup.add(rightWall);

  const rightTrim = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, roomD), trimMat);
  rightTrim.position.set(15.95, 1.15, roomCenterZ);
  roomGroup.add(rightTrim);

  const rightBase = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, roomD), baseboardMat);
  rightBase.position.set(15.95, 0.08, roomCenterZ);
  roomGroup.add(rightBase);

  // Framed Lab Glass Door on Right Wall (z = 12.6)
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.8, 1.75), trimMat);
  doorFrame.position.set(15.88, 1.4, 12.6);
  roomGroup.add(doorFrame);
  const doorLeaf = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.65, 1.58), baseboardMat);
  doorLeaf.position.set(15.87, 1.33, 12.6);
  roomGroup.add(doorLeaf);
  const doorGlass = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.35, 0.9), glassMat);
  doorGlass.position.set(15.86, 1.78, 12.6);
  roomGroup.add(doorGlass);
  const doorHandle = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.45, 0.05), trimMat);
  doorHandle.position.set(15.78, 1.24, 12.02);
  roomGroup.add(doorHandle);

  // Front Entrance Wall behind Camera (z = +17.35) so 360°/VR & backward views stay indoors
  const frontWall = new THREE.Mesh(new THREE.BoxGeometry(roomW, roomH, 0.2), wallMat);
  frontWall.position.set(0, roomH / 2, 17.35);
  frontWall.receiveShadow = true;
  roomGroup.add(frontWall);

  const frontBase = new THREE.Mesh(new THREE.BoxGeometry(roomW, 0.16, 0.24), baseboardMat);
  frontBase.position.set(0, 0.08, 17.28);
  roomGroup.add(frontBase);

  const frontDoorFrame = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.9, 0.12), trimMat);
  frontDoorFrame.position.set(0.4, 1.45, 17.24);
  roomGroup.add(frontDoorFrame);
  const frontDoorGlass = new THREE.Mesh(new THREE.BoxGeometry(2.85, 2.7, 0.14), glassMat);
  frontDoorGlass.position.set(0.4, 1.36, 17.23);
  roomGroup.add(frontDoorGlass);

  // Acoustic Ceiling (y = 6.8, castShadow = false so room keyLight stays clean) + Structural Beams
  const ceilingMat = new THREE.MeshStandardMaterial({
    color: 0x1b2538,
    roughness: 0.92,
    metalness: 0.05,
    envMapIntensity: 0.18,
  });
  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(roomW, roomD), ceilingMat);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(0, roomH, roomCenterZ);
  ceiling.castShadow = false;
  ceiling.receiveShadow = false;
  roomGroup.add(ceiling);

  const beamMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.65,
    metalness: 0.45,
  });
  [-1.6, 3.6, 8.8, 14.0].forEach((bz) => {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(roomW, 0.16, 0.24), beamMat);
    beam.position.set(0, roomH - 0.08, bz);
    roomGroup.add(beam);
  });

  // === Interactive Ceiling LED Panel Lamps (Zona A: Server/PC, Zona B: Telepon) ===
  const addCeilingLamp = (
    id: string,
    cx: number,
    cz: number,
    zone: 'server' | 'phones',
    zoneLabel: string
  ) => {
    const lamp = new THREE.Group();
    lamp.position.set(cx, roomH - 0.05, cz);

    const frame = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.07, 0.72), trimMat);
    lamp.add(frame);

    const lensMat = new THREE.MeshStandardMaterial({
      color: zone === 'server' ? 0xe2e8f0 : 0xfef3c7,
      emissive: zone === 'server' ? 0xf8fafc : 0xfef08a,
      emissiveIntensity: 0.9,
      roughness: 0.65,
      metalness: 0.0,
      envMapIntensity: 0.1,
    });
    lampLensMats[zone].push(lensMat);

    const lens = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.04, 0.58), lensMat);
    lens.position.y = -0.032;
    lamp.add(lens);

    roomGroup.add(lamp);
    registerRoomControl(
      id,
      `Lampu Plafon ${zoneLabel} · Klik untuk On/Off`,
      lamp,
      lens,
      'y',
      0.015,
      zone,
      lensMat
    );
  };

  // Zona A Lamps (Server Racks, PCs & Handphone)
  [
    [-5.8, -0.6],
    [5.8, -0.6],
    [-5.8, 1.8],
    [5.8, 1.8],
  ].forEach(([lx, lz], i) => {
    addCeilingLamp(`lamp-srv-${i}`, lx, lz, 'server', 'Zona A (Server & PC)');
  });
  const srvLightL = new THREE.PointLight(0xf1f5f9, 24, 30, 1.5);
  srvLightL.position.set(-5.2, 6.1, 0.6);
  const srvLightR = new THREE.PointLight(0xf1f5f9, 24, 30, 1.5);
  srvLightR.position.set(5.4, 6.1, 0.6);
  roomGroup.add(srvLightL, srvLightR);
  zoneLights.server.push(srvLightL, srvLightR);

  // Zona B Lamps (Row 1, Row 2 Telephones & Open Walkway)
  [
    [-5.8, 5.2],
    [5.8, 5.2],
    [-5.8, 10.4],
    [5.8, 10.4],
  ].forEach(([lx, lz], i) => {
    addCeilingLamp(`lamp-ph-${i}`, lx, lz, 'phones', 'Zona B (Area Telepon)');
  });
  const phLightL = new THREE.PointLight(0xfffbeb, 24, 32, 1.5);
  phLightL.position.set(-5.2, 6.1, 7.8);
  const phLightR = new THREE.PointLight(0xfffbeb, 24, 32, 1.5);
  phLightR.position.set(5.4, 6.1, 7.8);
  roomGroup.add(phLightL, phLightR);
  zoneLights.phones.push(phLightL, phLightR);

  // Zona C: Architectural Wall Sconces (Left, Right & Back Wall Rack Accent)
  const addWallSconce = (
    id: string,
    x: number,
    y: number,
    z: number,
    rotY: number,
    horizontal = false
  ) => {
    const sconce = new THREE.Group();
    sconce.position.set(x, y, z);
    sconce.rotation.y = rotY;

    const housing = new THREE.Mesh(
      new THREE.BoxGeometry(horizontal ? 3.6 : 0.18, horizontal ? 0.12 : 0.72, 0.1),
      trimMat
    );
    sconce.add(housing);

    const lensMat = new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.92,
      roughness: 0.5,
      metalness: 0.0,
    });
    lampLensMats.accent.push(lensMat);

    const lens = new THREE.Mesh(
      new THREE.BoxGeometry(horizontal ? 3.45 : 0.12, horizontal ? 0.08 : 0.6, 0.12),
      lensMat
    );
    lens.position.z = 0.025;
    sconce.add(lens);

    roomGroup.add(sconce);
    registerRoomControl(
      id,
      'Lampu Aksen Dinding (Zona C) · Klik untuk On/Off',
      sconce,
      lens,
      'z',
      -0.01,
      'accent',
      lensMat
    );
  };

  addWallSconce('sconce-l1', -15.86, 3.35, -1.6, Math.PI / 2);
  addWallSconce('sconce-l2', -15.86, 3.35, 3.2, Math.PI / 2);
  addWallSconce('sconce-l3', -15.86, 3.35, 9.4, Math.PI / 2);
  addWallSconce('sconce-r1', 15.86, 3.35, -1.6, -Math.PI / 2);
  addWallSconce('sconce-r2', 15.86, 3.35, 7.6, -Math.PI / 2);
  addWallSconce('sconce-back', -1.8, 4.46, -4.52, 0, true);

  const accLightL = new THREE.PointLight(0x38bdf8, 12, 24, 1.5);
  accLightL.position.set(-13.4, 3.4, 5.2);
  const accLightR = new THREE.PointLight(0x38bdf8, 12, 24, 1.5);
  accLightR.position.set(13.4, 3.4, 5.2);
  roomGroup.add(accLightL, accLightR);
  zoneLights.accent.push(accLightL, accLightR);

  // === 3 Synchronized 3-Gang Interactive Wall Light Switch Panels ===
  const switchPlateTex = createSwitchPlateTexture(maxAniso);
  const switchPlateMat = new THREE.MeshStandardMaterial({
    map: switchPlateTex,
    roughness: 0.45,
    metalness: 0.18,
  });
  const switchFrameMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.5,
    metalness: 0.5,
  });

  const buildWallSwitchPanel = (
    panelId: string,
    x: number,
    y: number,
    z: number,
    rotY: number
  ) => {
    const panel = new THREE.Group();
    panel.position.set(x, y, z);
    panel.rotation.y = rotY;

    const backBox = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.48, 0.05), switchFrameMat);
    panel.add(backBox);

    const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.43), switchPlateMat);
    plate.position.z = 0.027;
    panel.add(plate);

    const gangs: { zone: 'server' | 'phones' | 'accent'; xs: number; title: string }[] = [
      { zone: 'server', xs: -0.265, title: 'Saklar Lampu Zona A (Server & PC)' },
      { zone: 'phones', xs: 0.0, title: 'Saklar Lampu Zona B (Area Telepon)' },
      { zone: 'accent', xs: 0.265, title: 'Saklar Lampu Zona C (Aksen Dinding)' },
    ];

    gangs.forEach((g) => {
      const rockerPivot = new THREE.Group();
      rockerPivot.position.set(g.xs, -0.055, 0.036);
      panel.add(rockerPivot);

      const rockerMat = new THREE.MeshStandardMaterial({
        color: 0xf1f5f9,
        roughness: 0.38,
        metalness: 0.12,
      });
      const rockerMesh = new THREE.Mesh(new THREE.BoxGeometry(0.175, 0.185, 0.038), rockerMat);
      rockerPivot.add(rockerMesh);

      const ledMat = new THREE.MeshStandardMaterial({
        color: 0x10b981,
        emissive: 0x10b981,
        emissiveIntensity: 1.0,
        roughness: 0.25,
      });
      switchLedMats[g.zone].push(ledMat);
      const ledBar = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.02, 0.012), ledMat);
      ledBar.position.set(0, 0.058, 0.021);
      rockerPivot.add(ledBar);

      registerRoomControl(
        `${panelId}-${g.zone}`,
        `${g.title} · Klik untuk Saklar`,
        rockerPivot,
        rockerMesh,
        'rotX',
        0.35,
        g.zone,
        rockerMat
      );
    });

    roomGroup.add(panel);
  };

  // Back-Right Wall Panel (immediately visible from default room view!), Right Wall Panel, Left Wall Panel
  buildWallSwitchPanel('sw-back', 11.4, 1.78, -4.52, 0);
  buildWallSwitchPanel('sw-right', 15.86, 1.65, 5.2, -Math.PI / 2);
  buildWallSwitchPanel('sw-left', -15.86, 1.65, 5.2, Math.PI / 2);

  // Two 19-inch Enterprise Server Racks (Left: Open-Door Unify PABX Rack matching reference, Center: Switch Rack)
  const buildPabxServerRack = (cx: number, cz: number, label: string) => {
    const rack = new THREE.Group();
    rack.position.set(cx, 0, cz);

    const blackSteelMat = new THREE.MeshStandardMaterial({
      color: 0x15181e,
      roughness: 0.48,
      metalness: 0.58,
      envMapIntensity: 0.45,
    });
    const sideSkinMat = new THREE.MeshStandardMaterial({
      color: 0x1b2028,
      roughness: 0.5,
      metalness: 0.52,
      envMapIntensity: 0.48,
    });
    const railMat = new THREE.MeshStandardMaterial({
      map: createRackRailTexture(maxAniso),
      color: 0x3f4754,
      roughness: 0.44,
      metalness: 0.65,
    });
    const chromeMat = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      roughness: 0.25,
      metalness: 0.88,
      envMapIntensity: 0.7,
    });

    // 4 Rubber/Steel Leveling Feet
    [
      [-1.12, -0.66],
      [1.12, -0.66],
      [-1.12, 0.66],
      [1.12, 0.66],
    ].forEach(([fx, fz]) => {
      const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.06, 12), blackSteelMat);
      foot.position.set(fx, 0.03, fz);
      rack.add(foot);
    });

    // Heavy Plinth Base + Metallic Corner Brackets + Front Grounding Caution Sticker
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.52, 0.12, 1.56), blackSteelMat);
    base.position.y = 0.11;
    base.castShadow = true;
    base.receiveShadow = true;
    rack.add(base);

    [-1.21, 1.21].forEach((bx) => {
      const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.12, 0.09), chromeMat);
      bracket.position.set(bx, 0.11, 0.75);
      rack.add(bracket);
    });

    const cautionTex = createRackCautionStickerTexture(maxAniso);
    const baseSticker = new THREE.Mesh(
      new THREE.PlaneGeometry(0.56, 0.095),
      new THREE.MeshStandardMaterial({ map: cautionTex, roughness: 0.55, metalness: 0.08 })
    );
    baseSticker.position.set(-0.22, 0.11, 0.785);
    rack.add(baseSticker);

    // Top Cap (42U Roof Module)
    const top = new THREE.Mesh(new THREE.BoxGeometry(2.54, 0.14, 1.58), blackSteelMat);
    top.position.y = 3.27;
    top.castShadow = true;
    rack.add(top);

    // 4 Vertical Frame Uprights & 19" Slotted Inner Rails
    [
      [-1.19, -0.71],
      [1.19, -0.71],
      [-1.19, 0.71],
      [1.19, 0.71],
    ].forEach(([px, pz]) => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 3.06, 0.12), blackSteelMat);
      post.position.set(px, 1.69, pz);
      post.castShadow = true;
      rack.add(post);
    });

    [-1.09, 1.09].forEach((rx) => {
      const innerRail = new THREE.Mesh(new THREE.BoxGeometry(0.09, 3.02, 0.045), railMat);
      innerRail.position.set(rx, 1.68, 0.525);
      rack.add(innerRail);
    });

    // Inner Left Caution Label
    const innerCaution = new THREE.Mesh(
      new THREE.PlaneGeometry(0.18, 0.06),
      new THREE.MeshStandardMaterial({ map: cautionTex, roughness: 0.55 })
    );
    innerCaution.rotation.z = Math.PI / 2;
    innerCaution.position.set(-1.17, 2.38, 0.775);
    rack.add(innerCaution);

    // Split Side Panels (Upper & Lower Halves + Recessed Latch Pockets like reference)
    [-1.25, 1.25].forEach((sx) => {
      const upperSide = new THREE.Mesh(new THREE.BoxGeometry(0.035, 1.48, 1.46), sideSkinMat);
      upperSide.position.set(sx, 2.45, 0);
      rack.add(upperSide);
      const lowerSide = new THREE.Mesh(new THREE.BoxGeometry(0.035, 1.48, 1.46), sideSkinMat);
      lowerSide.position.set(sx, 0.93, 0);
      rack.add(lowerSide);

      // 4 Recessed Latch Pockets on side panel
      [
        [2.96, -0.45],
        [2.96, 0.45],
        [1.44, -0.45],
        [1.44, 0.45],
      ].forEach(([ly, lz]) => {
        const latch = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.09, 0.06), blackSteelMat);
        latch.position.set(sx, ly, lz);
        rack.add(latch);
      });
    });

    // Perforated Mesh Rear Frame (so rear server cabling & vertical cable spine stay visible!)
    const meshTex = createPerforatedMeshTexture(maxAniso);
    const meshDoorMat = new THREE.MeshStandardMaterial({
      map: meshTex,
      alphaTest: 0.45,
      side: THREE.DoubleSide,
      roughness: 0.45,
      metalness: 0.65,
    });
    const rearMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.14, 2.84), meshDoorMat);
    rearMesh.position.set(0, 1.68, -0.74);
    rack.add(rearMesh);
    [
      [0, 3.13, 2.38, 0.12],
      [0, 0.24, 2.38, 0.12],
    ].forEach(([bx, by, bw, bh]) => {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, 0.05), blackSteelMat);
      bar.position.set(bx, by, -0.74);
      rack.add(bar);
    });

    // Rear Vertical Cable Management Ladder / Spine inside Rack A (z = -0.66 local => -4.06 world)
    const rearSpine = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.98, 0.04), sideSkinMat);
    rearSpine.position.set(0.68, 1.68, -0.66);
    rack.add(rearSpine);
    for (let ry = 0.52; ry <= 3.05; ry += 0.36) {
      const tieBar = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.03, 0.07), railMat);
      tieBar.position.set(0.68, ry, -0.64);
      rack.add(tieBar);
    }

    // Lower 2U Vented UPS / Blanking Panel below PABX-CAB (y = 0.27)
    const lowerFiller = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.18, 0.92), blackSteelMat);
    lowerFiller.position.set(0, 0.27, 0.12);
    rack.add(lowerFiller);
    const lowerFillerFace = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.16, 0.03), sideSkinMat);
    lowerFillerFace.position.set(0, 0.27, 0.575);
    rack.add(lowerFillerFace);

    // === Upper Rack Equipment Above the 3 Unify X8 Units ===
    // 1) 1U Upper Rack Aggregation Switch (y = 2.80) — receives rear cables from servers below!
    const upperSwBody = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.095, 1.06), blackSteelMat);
    upperSwBody.position.set(0, 2.8, 0.09);
    rack.add(upperSwBody);
    const upperSwTex = createUpperSwitchFaceTexture(maxAniso);
    const upperSwFront = new THREE.Mesh(
      new THREE.PlaneGeometry(2.04, 0.088),
      new THREE.MeshStandardMaterial({ map: upperSwTex, roughness: 0.38, metalness: 0.45 })
    );
    upperSwFront.position.set(0, 2.8, 0.625);
    rack.add(upperSwFront);

    // Rear Trunk Ports on Upper Rack Switch (z = -0.45 local => -3.85 world)
    const upperRearPlate = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.08, 0.04), railMat);
    upperRearPlate.position.set(0.1, 2.8, -0.45);
    rack.add(upperRearPlate);
    for (let rp = 0; rp < 8; rp++) {
      const jack = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.055, 0.04), chromeMat);
      jack.position.set(-0.42 + rp * 0.15, 2.8, -0.475);
      rack.add(jack);
    }

    // 2) 2U Silver-Bezel Rack Server (y = 2.97)
    const srvBody = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.18, 1.04), blackSteelMat);
    srvBody.position.set(0, 2.97, 0.09);
    rack.add(srvBody);
    const srvFaceTex = create2UServerFaceTexture(maxAniso);
    const srvFace = new THREE.Mesh(
      new THREE.PlaneGeometry(2.04, 0.165),
      new THREE.MeshStandardMaterial({ map: srvFaceTex, roughness: 0.36, metalness: 0.65 })
    );
    srvFace.position.set(0, 2.97, 0.625);
    rack.add(srvFace);

    // Rear NIC ports on 2U Server & short rear patch cords dropping into Upper Rack Switch (y = 2.80)
    const srvRearPlate = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.11, 0.04), chromeMat);
    srvRearPlate.position.set(0.35, 2.97, -0.44);
    rack.add(srvRearPlate);
    const rearBlueMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.42, metalness: 0.12 });
    const rearCyanMat = new THREE.MeshStandardMaterial({ color: 0x06b6d4, roughness: 0.42, metalness: 0.12 });
    [0.24, 0.46].forEach((rx, idx) => {
      const cord = new THREE.CatmullRomCurve3([
        new THREE.Vector3(rx, 2.97, -0.47),
        new THREE.Vector3(rx + 0.06, 2.92, -0.57),
        new THREE.Vector3(rx + 0.06, 2.84, -0.56),
        new THREE.Vector3(rx, 2.8, -0.48),
      ]);
      rack.add(
        new THREE.Mesh(
          new THREE.TubeGeometry(cord, 14, 0.015, 6, false),
          idx === 0 ? rearBlueMat : rearCyanMat
        )
      );
    });

    // 3) 1U Top PDU / Monitoring Unit with Yellow Label Tags & Red Indicator (y = 3.12)
    const pduBar = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.08, 0.8), blackSteelMat);
    pduBar.position.set(0, 3.12, 0.22);
    rack.add(pduBar);
    const yellowTagMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.5 });
    [-0.25, 0.18, 0.52].forEach((tx) => {
      const tag = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.036, 0.02), yellowTagMat);
      tag.position.set(tx, 3.12, 0.625);
      rack.add(tag);
    });
    const topLedMat = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xdc2626,
      emissiveIntensity: 0.9,
      roughness: 0.3,
    });
    const topRedLed = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.03, 0.02), topLedMat);
    topRedLed.position.set(0.22, 3.19, 0.45);
    rack.add(topRedLed);

    // Yellow-Green Grounding Wire on Upper-Right Frame
    const gndMat = new THREE.MeshStandardMaterial({ color: 0xa3e635, roughness: 0.5 });
    const gndCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.95, 3.14, 0.62),
      new THREE.Vector3(1.06, 3.04, 0.64),
      new THREE.Vector3(1.12, 2.86, 0.62),
    ]);
    rack.add(new THREE.Mesh(new THREE.TubeGeometry(gndCurve, 10, 0.011, 6, false), gndMat));

    // === Left-Hinged Perforated Mesh Front Door (Closed by Default per Reference; Click to Open/Close) ===
    const doorPivot = new THREE.Group();
    doorPivot.position.set(-1.24, 0, 0.77);
    doorPivot.rotation.y = 0; // Starts CLOSED until user clicks the rack
    rack.add(doorPivot);
    pabxRackDoorPivot = doorPivot;

    const doorW = 2.48;
    const doorH = 3.04;
    // Door Outer Perimeter Frame + Middle Horizontal Bar
    const doorLeftStile = new THREE.Mesh(new THREE.BoxGeometry(0.11, doorH, 0.055), blackSteelMat);
    doorLeftStile.position.set(0.055, 1.69, 0);
    doorPivot.add(doorLeftStile);
    const doorRightStile = new THREE.Mesh(new THREE.BoxGeometry(0.13, doorH, 0.055), blackSteelMat);
    doorRightStile.position.set(doorW - 0.065, 1.69, 0);
    doorPivot.add(doorRightStile);
    [3.16, 1.69, 0.22].forEach((by, idx) => {
      const bar = new THREE.Mesh(
        new THREE.BoxGeometry(doorW, idx === 1 ? 0.14 : 0.11, 0.055),
        blackSteelMat
      );
      bar.position.set(doorW / 2, by, 0);
      doorPivot.add(bar);
    });

    // 3 Left Exterior Steel Hinges (matching reference closed rack photo)
    [2.86, 1.69, 0.52].forEach((hy) => {
      const hinge = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.14, 0.075), blackSteelMat);
      hinge.position.set(-0.02, hy, 0.012);
      doorPivot.add(hinge);
    });

    // Upper & Lower Perforated Mesh Panels
    [2.43, 0.95].forEach((my) => {
      const meshPanel = new THREE.Mesh(new THREE.PlaneGeometry(doorW - 0.24, 1.35), meshDoorMat);
      meshPanel.position.set(doorW / 2 - 0.01, my, 0);
      doorPivot.add(meshPanel);
    });

    // Vertical Matte-Black Swing-Handle Key Lock (matching closed reference) + Grounding Jumper Wire
    const latchMat = new THREE.MeshStandardMaterial({
      color: 0x11151b,
      roughness: 0.36,
      metalness: 0.55,
    });
    const doorLatch = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.36, 0.048), latchMat);
    doorLatch.position.set(doorW - 0.065, 1.69, 0.036);
    doorPivot.add(doorLatch);

    const keyCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.022, 12), chromeMat);
    keyCyl.rotation.x = Math.PI / 2;
    keyCyl.position.set(0, -0.11, 0.022);
    doorLatch.add(keyCyl);

    // Invisible Full-Door Click Collider so clicking anywhere on the closed door/handle opens or closes it
    const doorHitMesh = new THREE.Mesh(
      new THREE.BoxGeometry(doorW, doorH, 0.09),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
    );
    doorHitMesh.position.set(doorW / 2, 1.69, 0.01);
    doorPivot.add(doorHitMesh);
    registerRoomControl(
      'pabx-rack-door',
      'Rak Server PABX · Klik untuk Buka/Tutup Pintu',
      doorLatch,
      doorHitMesh,
      'z',
      -0.012,
      'pabx-rack',
      latchMat,
      'rack-door-toggle'
    );

    const doorGndCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.06, 2.86, 0.03),
      new THREE.Vector3(0.24, 2.74, -0.06),
      new THREE.Vector3(0.42, 2.9, -0.02),
    ]);
    doorPivot.add(new THREE.Mesh(new THREE.TubeGeometry(doorGndCurve, 10, 0.01, 6, false), gndMat));

    // Rack Top Nameplate (also toggles rack door when clicked)
    const plateTex = createFaceplateTexture(label, '42U UNIFY X8 CABINET', '#8dc63f', maxAniso);
    const plate = new THREE.Mesh(
      new THREE.PlaneGeometry(2.2, 0.18),
      new THREE.MeshStandardMaterial({ map: plateTex, roughness: 0.4, metalness: 0.3 })
    );
    plate.position.set(0, 3.27, 0.8);
    rack.add(plate);
    registerRoomControl(
      'pabx-rack-plate',
      'Rak Server PABX · Klik untuk Buka/Tutup Pintu',
      doorLatch,
      plate,
      'z',
      -0.012,
      'pabx-rack',
      latchMat,
      'rack-door-toggle'
    );

    roomGroup.add(rack);
  };

  const buildServerRack = (cx: number, cz: number, label: string) => {
    const rack = new THREE.Group();
    rack.position.set(cx, 0, cz);
    const frameMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.55,
      metalness: 0.55,
      envMapIntensity: 0.4,
    });
    const railMat = new THREE.MeshStandardMaterial({
      color: 0x475569,
      roughness: 0.45,
      metalness: 0.65,
      envMapIntensity: 0.45,
    });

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

    // Framed Perforated Mesh Rear Panel (so rear switch distribution cables remain clearly inspectable)
    const swMeshTex = createPerforatedMeshTexture(maxAniso);
    const swRearMeshMat = new THREE.MeshStandardMaterial({
      map: swMeshTex,
      alphaTest: 0.45,
      side: THREE.DoubleSide,
      roughness: 0.48,
      metalness: 0.6,
    });
    const backMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.16, 2.82), swRearMeshMat);
    backMesh.position.set(0, 1.6, -0.68);
    rack.add(backMesh);

    // Vertical Rear Distribution Cable Spines & Side Access Ducts inside Switch Rack
    [-0.96, 0.96].forEach((rx) => {
      const rearDuct = new THREE.Mesh(new THREE.BoxGeometry(0.11, 2.86, 0.045), railMat);
      rearDuct.position.set(rx, 1.6, -0.6);
      rack.add(rearDuct);
      const frontDuct = new THREE.Mesh(new THREE.BoxGeometry(0.09, 2.86, 0.05), railMat);
      frontDuct.position.set(rx * 1.1, 1.6, 0.56);
      rack.add(frontDuct);
    });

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

  buildPabxServerRack(-5.2, -3.4, 'RACK A · UNIFY PABX X8');
  buildServerRack(-1.4, -3.4, 'RACK B · CORE SWITCHES');

  // Overhead Ladder Cable Tray Bridge (connects Telkom ONT -> Rack A Rear -> Rack B Upper Switch -> MDF Wall)
  const trayMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.48, metalness: 0.68 });
  const buildOverheadCableTray = (xStart: number, xEnd: number, y: number, z: number) => {
    const len = Math.abs(xEnd - xStart);
    const midX = (xStart + xEnd) / 2;
    [-0.14, 0.14].forEach((dz) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(len, 0.045, 0.03), trayMat);
      rail.position.set(midX, y, z + dz);
      roomGroup.add(rail);
    });
    for (let rx = Math.min(xStart, xEnd) + 0.2; rx <= Math.max(xStart, xEnd) - 0.15; rx += 0.35) {
      const rung = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.02, 0.28), trayMat);
      rung.position.set(rx, y - 0.01, z);
      roomGroup.add(rung);
    }
  };
  // Main inter-rack bridge tray behind/above Rack A & Rack B
  buildOverheadCableTray(-8.3, 5.4, 3.24, -4.04);
  // Wall support brackets for rear cable tray
  [-8.0, -5.2, -3.3, -1.4, 1.8, 5.1].forEach((bx) => {
    const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 0.56), trayMat);
    bracket.position.set(bx, 3.21, -4.28);
    roomGroup.add(bracket);
  });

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
    const topMat = new THREE.MeshStandardMaterial({
      color: 0x263244,
      roughness: 0.74,
      metalness: 0.05,
      envMapIntensity: 0.28,
    });
    const legMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.62,
      metalness: 0.5,
      envMapIntensity: 0.35,
    });
    const edgeMat = new THREE.MeshStandardMaterial({
      color: 0x475569,
      roughness: 0.55,
      metalness: 0.35,
      envMapIntensity: 0.35,
    });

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
  buildBench(-0.8, 0.55, 11.4, 1.75);
  // Dedicated Side Desk for External Handphone (clear 1.3m aisle from PC bench)
  buildBench(7.4, 0.55, 2.4, 1.65);
  // Front Endpoint Workbench Row 1 (6 Existing Telephones, 2.1m clear aisle from Mid Bench)
  buildBench(0.5, 4.25, 15.2, 1.45);
  // Front Endpoint Workbench Row 2 (6 New Unconfigured Telephones, 2.25m clear aisle from Row 1)
  buildBench(0.5, 7.95, 15.2, 1.45);

  // === Pop-Up Stainless Floor LAN Outlet Boxes ("Colokan LAN Lantai") underneath every PABX Telephone ===
  const floorLanOutlets = new Map<string, FloorLanOutletRig>();
  const outletPlateTex = createFloorLanPlateTexture(maxAniso);

  const outletStainlessMat = new THREE.MeshStandardMaterial({
    color: 0xd8dee6,
    roughness: 0.28,
    metalness: 0.82,
    envMapIntensity: 0.55,
  });
  const outletLidTopMat = new THREE.MeshStandardMaterial({
    map: outletPlateTex,
    roughness: 0.32,
    metalness: 0.72,
    envMapIntensity: 0.45,
  });
  const outletWellMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.74,
    metalness: 0.16,
  });
  const outletLatchMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.36,
    metalness: 0.72,
  });
  const outletScrewMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.35,
    metalness: 0.8,
  });
  const outletKeystoneMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.45,
    metalness: 0.12,
  });
  const outletShieldMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.26,
    metalness: 0.85,
  });
  const outletCavityMat = new THREE.MeshStandardMaterial({
    color: 0x020617,
    roughness: 0.85,
    metalness: 0.05,
  });
  const outletGoldPinMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    roughness: 0.3,
    metalness: 0.88,
  });

  // Shared Geometries across all 12 floor LAN outlets
  const outBezelGeo = new THREE.BoxGeometry(0.28, 0.012, 0.28);
  const outStepGeo = new THREE.BoxGeometry(0.23, 0.015, 0.23);
  const outScrewGeo = new THREE.CylinderGeometry(0.007, 0.007, 0.005, 10);
  const outLatchGeo = new THREE.BoxGeometry(0.048, 0.008, 0.022);
  const outWellGeo = new THREE.BoxGeometry(0.195, 0.014, 0.195);
  const outGrommetGeo = new THREE.BoxGeometry(0.06, 0.026, 0.04);
  const outLidGeo = new THREE.BoxGeometry(0.192, 0.01, 0.192);
  const outHingeGeo = new THREE.CylinderGeometry(0.006, 0.006, 0.18, 8);
  const outWedgeGeo = new THREE.BoxGeometry(0.175, 0.078, 0.105);
  const outKeystoneGeo = new THREE.BoxGeometry(0.046, 0.048, 0.016);
  const outShieldGeo = new THREE.BoxGeometry(0.036, 0.036, 0.014);
  const outCavityGeo = new THREE.BoxGeometry(0.026, 0.026, 0.012);
  const outPinStripGeo = new THREE.BoxGeometry(0.02, 0.005, 0.008);
  const outLedGeo = new THREE.BoxGeometry(0.014, 0.007, 0.008);
  const outPlugHeadGeo = new THREE.BoxGeometry(0.024, 0.024, 0.026);
  const outPlugBootGeo = new THREE.CylinderGeometry(0.013, 0.017, 0.038, 10);

  HARDWARE_DEVICES.filter((d) => d.category === 'endpoint-phone').forEach((dev) => {
    const ox = dev.position[0];
    const oz = dev.position[2] - 0.12;

    const outletGroup = new THREE.Group();
    outletGroup.name = `floor-lan:${dev.id}`;
    outletGroup.position.set(ox, 0, oz);

    const outerBezel = new THREE.Mesh(outBezelGeo, outletStainlessMat);
    outerBezel.position.y = 0.006;
    outerBezel.receiveShadow = true;
    outletGroup.add(outerBezel);

    const bevelStep = new THREE.Mesh(outStepGeo, outletStainlessMat);
    bevelStep.position.y = 0.0075;
    outletGroup.add(bevelStep);

    [
      [-0.115, -0.115],
      [0.115, -0.115],
      [-0.115, 0.115],
      [0.115, 0.115],
    ].forEach(([sx, sz]) => {
      const screw = new THREE.Mesh(outScrewGeo, outletScrewMat);
      screw.position.set(sx, 0.0135, sz);
      outletGroup.add(screw);
    });

    // Slide / push pop-up release latch button on front edge
    const latchBtn = new THREE.Mesh(outLatchGeo, outletLatchMat);
    latchBtn.position.set(0, 0.014, 0.12);
    outletGroup.add(latchBtn);

    const innerWell = new THREE.Mesh(outWellGeo, outletWellMat);
    innerWell.position.y = 0.009;
    outletGroup.add(innerWell);

    // Rear underfloor cable feed collar
    const rearGrommet = new THREE.Mesh(outGrommetGeo, outletWellMat);
    rearGrommet.position.set(0, 0.013, -0.13);
    outletGroup.add(rearGrommet);

    // Pop-up hinged stainless lid (rotates open on X when active)
    const popPivot = new THREE.Group();
    popPivot.position.set(0, 0.015, -0.095);
    outletGroup.add(popPivot);

    const hingeBar = new THREE.Mesh(outHingeGeo, outletScrewMat);
    hingeBar.rotation.z = Math.PI / 2;
    popPivot.add(hingeBar);

    const lidMatArray = [
      outletStainlessMat,
      outletStainlessMat,
      outletLidTopMat,
      outletStainlessMat,
      outletStainlessMat,
      outletStainlessMat,
    ];
    const lidPlate = new THREE.Mesh(outLidGeo, lidMatArray);
    lidPlate.position.set(0, 0.003, 0.096);
    lidPlate.castShadow = true;
    popPivot.add(lidPlate);

    // Inner angled dual-RJ45 module block (revealed inside the open pop-up well)
    const socketHousing = new THREE.Group();
    socketHousing.position.set(0, 0.036, 0.012);
    socketHousing.rotation.x = -0.35;
    socketHousing.visible = false;
    outletGroup.add(socketHousing);

    const wedgeBody = new THREE.Mesh(outWedgeGeo, outletWellMat);
    socketHousing.add(wedgeBody);

    // Dual RJ45 Cat6 keystones side-by-side (Primary Port 1 at x = -0.036, Spare Port 2 at x = +0.036)
    [-0.036, 0.036].forEach((kx) => {
      const ks = new THREE.Mesh(outKeystoneGeo, outletKeystoneMat);
      ks.position.set(kx, 0.002, 0.05);
      socketHousing.add(ks);

      const shield = new THREE.Mesh(outShieldGeo, outletShieldMat);
      shield.position.set(kx, 0.002, 0.054);
      socketHousing.add(shield);

      const cavity = new THREE.Mesh(outCavityGeo, outletCavityMat);
      cavity.position.set(kx, 0.001, 0.057);
      socketHousing.add(cavity);

      const pins = new THREE.Mesh(outPinStripGeo, outletGoldPinMat);
      pins.position.set(kx, 0.009, 0.058);
      socketHousing.add(pins);
    });

    const linkLedMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      emissive: 0x22c55e,
      emissiveIntensity: 0,
      roughness: 0.3,
    });
    const linkLed = new THREE.Mesh(outLedGeo, linkLedMat);
    linkLed.position.set(-0.036, 0.027, 0.056);
    socketHousing.add(linkLed);

    // Inserted RJ45 plug + colored boot into Primary Port 1 (x = -0.036)
    const plugMesh = new THREE.Group();
    plugMesh.position.set(-0.036, 0.002, 0.068);
    plugMesh.visible = false;
    socketHousing.add(plugMesh);

    const plugHead = new THREE.Mesh(outPlugHeadGeo, outletKeystoneMat);
    plugMesh.add(plugHead);

    const plugMat = new THREE.MeshStandardMaterial({
      color: 0x06b6d4,
      roughness: 0.42,
      metalness: 0.15,
    });
    const plugBoot = new THREE.Mesh(outPlugBootGeo, plugMat);
    plugBoot.rotation.x = Math.PI / 2;
    plugBoot.position.set(0, 0, 0.025);
    plugMesh.add(plugBoot);

    roomGroup.add(outletGroup);

    // Compute exact world positions for cable entry (rear grommet) & exit (plugged-in RJ45 boot)
    const rearEntryWorld = new THREE.Vector3(ox, 0.024, oz - 0.13);
    // Plug boot tip in socketHousing space is (-0.036, 0.002, 0.105)
    const frontPlugWorld = new THREE.Vector3(-0.036, 0.002, 0.105)
      .applyAxisAngle(new THREE.Vector3(1, 0, 0), -0.35)
      .add(new THREE.Vector3(ox, 0.036, oz + 0.012));

    floorLanOutlets.set(dev.id, {
      deviceId: dev.id,
      group: outletGroup,
      popPivot,
      socketHousing,
      plugMesh,
      plugMat,
      linkLedMat,
      rearEntryWorld,
      frontPlugWorld,
      active: false,
    });
  });

  scene.add(roomGroup);
  return {
    roomGroup,
    floorMesh: floor,
    roomControls,
    zoneLights,
    lampLensMats,
    switchLedMats,
    pabxRackDoorPivot,
    floorLanOutlets,
  };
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
  const interactiveControls: InteractiveControl[] = [];
  let screenMat: THREE.MeshStandardMaterial | undefined;
  let screenOnTexture: THREE.CanvasTexture | undefined;
  let mobileScreen: MobileScreenSurface | undefined;
  let keyboardMat: THREE.MeshStandardMaterial | undefined;
  let ringHalo: THREE.Mesh | undefined;
  let hookSwitchMesh: THREE.Mesh | undefined;
  let labelOffset = new THREE.Vector3(0, 0.65, 0);

  const registerControl = (
    id: string,
    label: string,
    mesh: THREE.Object3D,
    hitMesh: THREE.Mesh,
    actionType: InteractiveControlAction,
    pressAxis: 'y' | 'z' | 'rotX',
    pressTravel: number,
    payload?: string,
    highlightMat?: THREE.MeshStandardMaterial
  ) => {
    const restValue =
      pressAxis === 'y'
        ? mesh.position.y
        : pressAxis === 'z'
        ? mesh.position.z
        : mesh.rotation.x;
    const ctrl: InteractiveControl = {
      id: `${device.id}:${id}`,
      deviceId: device.id,
      label,
      mesh,
      hitMesh,
      actionType,
      payload,
      pressAxis,
      pressTravel,
      restValue,
      currentOffset: 0,
      isDown: false,
      pulseUntil: 0,
      highlightMat,
      baseEmissiveHex: highlightMat ? highlightMat.emissive.getHex() : 0x000000,
      baseEmissiveIntensity: highlightMat ? highlightMat.emissiveIntensity : 0,
    };
    hitMesh.userData.controlRef = ctrl;
    hitMesh.userData.deviceId = device.id;
    interactiveControls.push(ctrl);
  };
  let hitSize: [number, number, number] = [1.4, 0.6, 1.0];
  let selectRadius = 0.85;

  const darkChassis = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.58,
    metalness: 0.45,
    envMapIntensity: 0.4,
  });
  const brushedMetal = new THREE.MeshStandardMaterial({
    color: 0x475569,
    roughness: 0.42,
    metalness: 0.68,
    envMapIntensity: 0.45,
  });
  const mattePlastic = new THREE.MeshStandardMaterial({
    color: 0x111827,
    roughness: 0.78,
    metalness: 0.08,
    envMapIntensity: 0.25,
  });
  const silverAccent = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.45,
    metalness: 0.55,
    envMapIntensity: 0.42,
  });

  const addLed = (x: number, y: number, z: number, colorHex: number, isActivity = false) => {
    const mat = new THREE.MeshStandardMaterial({
      color: colorHex,
      emissive: colorHex,
      emissiveIntensity: 0.85,
      roughness: 0.35,
    });
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), mat);
    led.position.set(x, y, z);
    group.add(led);
    if (isActivity) activityLeds.push(mat);
    else powerLeds.push(mat);
  };

  if (device.category === 'core-pabx') {
    // Unify OpenScape Business X8 Chassis (8U tall proportions matching reference photo)
    hitSize = [2.25, 0.76, 1.36];
    labelOffset = new THREE.Vector3(0, 0.44, 0.7);
    selectRadius = 1.28;

    const x8BodyMat = new THREE.MeshStandardMaterial({
      color: 0x1b1f26,
      roughness: 0.56,
      metalness: 0.48,
      envMapIntensity: 0.4,
    });
    const x8EarTex = createX8EarTexture(maxAniso);
    const x8EarMat = new THREE.MeshStandardMaterial({
      map: x8EarTex,
      color: 0xcbd5e1,
      roughness: 0.34,
      metalness: 0.72,
      envMapIntensity: 0.55,
    });

    const body = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.72, 1.14), x8BodyMat);
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    // Full Matte Anthracite-Slate Front Cover (visible on left of green wing AND wide right side with UNIFY + sticker)
    const faceTex = createUnifyX8FrontTexture(device.shortName, device.ip || 'PABX SYSTEM', maxAniso);
    const frontCover = new THREE.Mesh(
      new THREE.BoxGeometry(1.98, 0.72, 0.045),
      new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.48, metalness: 0.25, envMapIntensity: 0.38 })
    );
    frontCover.position.set(0, 0, 0.578);
    group.add(frontCover);

    // Iconic Lime-Green Vertical Wing (positioned ~20%..48% from left, protruding forward & slightly taller than slate panel)
    const wingTex = createUnifyWingTexture(maxAniso);
    const wingMat = new THREE.MeshStandardMaterial({
      map: wingTex,
      roughness: 0.36,
      metalness: 0.12,
      envMapIntensity: 0.35,
    });
    const greenWing = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.745, 0.082), wingMat);
    greenWing.position.set(-0.37, 0, 0.602);
    greenWing.castShadow = true;
    group.add(greenWing);

    // Subtle Internal Red Status Glow Strip along green-wing / dark-cover seam
    const seamGlowMat = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xef4444,
      emissiveIntensity: 0.7,
      roughness: 0.3,
    });
    const seamGlow = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.16, 0.028), seamGlowMat);
    seamGlow.position.set(-0.075, -0.05, 0.606);
    group.add(seamGlow);
    activityLeds.push(seamGlowMat);

    // Symmetric Brushed Steel Left & Right Slotted Rack-Mounting Ears with Top/Bottom Phillips Screws
    [-1.045, 1.045].forEach((ex) => {
      const ear = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.71, 0.045), x8EarMat);
      ear.position.set(ex, 0, 0.575);
      group.add(ear);
      [-0.305, 0.305].forEach((sy) => {
        const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.022, 10), silverAccent);
        screw.rotation.x = Math.PI / 2;
        screw.position.set(ex, sy, 0.604);
        group.add(screw);
      });
    });

    // Compact Recessed Control Strip tucked neatly in Bottom-Right Corner
    const ctrlStrip = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.11, 0.035), mattePlastic);
    ctrlStrip.position.set(0.65, -0.28, 0.598);
    group.add(ctrlStrip);

    // Hinged Red Power Rocker Switch (Physically toggles ON/OFF with tilt!)
    const rockerBezel = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.095, 0.03), mattePlastic);
    rockerBezel.position.set(0.87, -0.28, 0.61);
    group.add(rockerBezel);

    const rockerPivot = new THREE.Group();
    rockerPivot.position.set(0.87, -0.28, 0.622);
    group.add(rockerPivot);

    const pwrSwitchMat = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0x7f1d1d,
      emissiveIntensity: 0.35,
      roughness: 0.35,
      metalness: 0.15,
    });
    const pwrSwitch = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.082, 0.042), pwrSwitchMat);
    pwrSwitch.position.set(0, 0, 0.01);
    rockerPivot.add(pwrSwitch);
    registerControl(
      'power-rocker',
      `Sakelar Daya ${device.shortName} (ON/OFF)`,
      rockerPivot,
      pwrSwitch,
      'power-toggle',
      'rotX',
      -0.28,
      device.powerGroup || undefined,
      pwrSwitchMat
    );

    // Front Tactile Sync / Restart Push Button
    const syncCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.035, 0.02, 16), brushedMetal);
    syncCollar.rotation.x = Math.PI / 2;
    syncCollar.position.set(0.45, -0.28, 0.61);
    group.add(syncCollar);

    const syncBtnMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.45,
      roughness: 0.28,
      metalness: 0.45,
    });
    const syncBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.026, 0.034, 16), syncBtnMat);
    syncBtn.rotation.x = Math.PI / 2;
    syncBtn.position.set(0.45, -0.28, 0.622);
    group.add(syncBtn);
    registerControl(
      'sync-btn',
      device.id === 'pabx-ex'
        ? `Tombol Restart SIP Trunk (${device.shortName})`
        : `Tombol Sync Node (${device.shortName})`,
      syncBtn,
      syncBtn,
      'pabx-sync',
      'z',
      -0.02,
      device.id,
      syncBtnMat
    );

    // Status LEDs (Power, Sync, Health)
    addLed(0.56, -0.28, 0.618, 0x10b981, false);
    addLed(0.65, -0.28, 0.618, 0x38bdf8, true);
    addLed(0.74, -0.28, 0.618, 0x22c55e, false);

    // Rear I/O Patch Plate + Cooling Fan Grilles + Rear Network/Trunk Port Sockets
    const rearPlate = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.56, 0.03), brushedMetal);
    rearPlate.position.set(0, 0, -0.575);
    group.add(rearPlate);

    [-0.58, -0.24].forEach((fx) => {
      const fanRing = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.025, 16), mattePlastic);
      fanRing.rotation.x = Math.PI / 2;
      fanRing.position.set(fx, 0.06, -0.59);
      group.add(fanRing);
    });

    device.ports.forEach((p, idx) => {
      const px = 0.22 + idx * 0.24;
      const py = 0.02;
      const pz = -0.59;
      const socket = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.085, 0.045), silverAccent);
      socket.position.set(px, py, pz);
      group.add(socket);
      addLed(px, py + 0.075, pz - 0.01, 0x22c55e, true);
      portAnchors.set(p.id, new THREE.Vector3(px, py, pz - 0.03));
    });
  } else if (device.category === 'network-switch') {
    // Enterprise Managed Switch 1U (7 parts)
    hitSize = [2.25, 0.42, 1.28];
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

    // Front Tactile Power Push Button on Switch
    const swBtnCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.042, 0.024, 14), mattePlastic);
    swBtnCollar.rotation.x = Math.PI / 2;
    swBtnCollar.position.set(-0.98, -0.02, 0.56);
    group.add(swBtnCollar);
    const swBtnMat = new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x065f46,
      emissiveIntensity: 0.5,
      roughness: 0.3,
      metalness: 0.35,
    });
    const swBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.03, 0.036, 14), swBtnMat);
    swBtn.rotation.x = Math.PI / 2;
    swBtn.position.set(-0.98, -0.02, 0.576);
    group.add(swBtn);
    registerControl(
      'sw-power',
      `Tombol Daya ${device.shortName} (ON/OFF)`,
      swBtn,
      swBtn,
      'power-toggle',
      'z',
      -0.018,
      device.powerGroup || 'SW-ALL',
      swBtnMat
    );

    // Status LEDs
    addLed(-0.88, 0.05, 0.58, 0x10b981, false);
    addLed(-0.78, 0.05, 0.58, 0x38bdf8, true);
    addLed(-0.68, 0.05, 0.58, 0xf59e0b, true);

    // Rear Trunk / Backbone Uplink Port Plate on Switch
    const rearSwPlate = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.22, 0.03), brushedMetal);
    rearSwPlate.position.set(0, 0, -0.545);
    group.add(rearSwPlate);

    const rearPorts = device.ports.filter((p) => p.kind === 'trunk' || p.kind === 'wan' || p.kind === 'lan');
    const frontPorts = device.ports.filter((p) => p.kind !== 'trunk' && p.kind !== 'wan' && p.kind !== 'lan');

    // Keep front PoE / access strip jacks visible for access ports & workstations
    const frontVisualCount = Math.max(frontPorts.length, 6);
    for (let i = 0; i < frontVisualCount; i++) {
      const span = Math.min(1.32, Math.max(0.45, (frontVisualCount - 1) * 0.11));
      const px = frontVisualCount === 1 ? 0.15 : 0.15 - span / 2 + (i / (frontVisualCount - 1)) * span;
      const jack = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.075, 0.04), silverAccent);
      jack.position.set(px, -0.02, 0.59);
      group.add(jack);
      if (i < frontPorts.length) {
        portAnchors.set(frontPorts[i].id, new THREE.Vector3(px, -0.02, 0.62));
      }
    }

    // Rear trunk / server uplink jacks (receive distributed cables from upper switch & PABX rear)
    rearPorts.forEach((p, idx) => {
      const count = rearPorts.length;
      const span = Math.min(1.16, Math.max(0.28, (count - 1) * 0.24));
      const px = count === 1 ? 0 : -span / 2 + (idx / (count - 1)) * span;
      const py = 0.0;
      const pz = -0.565;
      const jack = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.085, 0.04), silverAccent);
      jack.position.set(px, py, pz);
      group.add(jack);
      addLed(px, py + 0.065, pz - 0.015, 0x38bdf8, true);
      portAnchors.set(p.id, new THREE.Vector3(px, py, pz - 0.03));
    });
  } else if (device.category === 'provider-trunk') {
    // Telkom SIP Gateway ONT OR Analog 8-Port Box
    hitSize = [1.3, 0.55, 0.98];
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

    if (!isAnalog) {
      const ontBtnMat = new THREE.MeshStandardMaterial({
        color: 0xf97316,
        emissive: 0x9a3412,
        emissiveIntensity: 0.45,
        roughness: 0.35,
        metalness: 0.25,
      });
      const ontBtn = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.075, 0.045), ontBtnMat);
      ontBtn.position.set(0.42, -0.02, 0.405);
      group.add(ontBtn);
      registerControl(
        'ont-power',
        `Tombol Daya ${device.shortName} (ON/OFF)`,
        ontBtn,
        ontBtn,
        'power-toggle',
        'z',
        -0.018,
        device.powerGroup || 'SIP-TRUNK',
        ontBtnMat
      );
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
  }

  let laptopScreen: LaptopScreenSurface | undefined;

  if (device.category === 'workstation-pc') {
    // ASUS TUF Gaming A15 (FA506) 3D Laptop Workstation (Front & Back Reference Parity + Live App Screen Sync)
    hitSize = [2.0, 1.15, 1.35];
    labelOffset = new THREE.Vector3(0, 1.18, -0.15);
    selectRadius = 1.05;

    const screenKind: 'wbm' | 'attendant' | 'billing' =
      device.id === 'pc-maint' ? 'wbm' : device.id === 'pc-operator' ? 'attendant' : 'billing';
    const screenCanvas = document.createElement('canvas');
    screenCanvas.width = 768;
    screenCanvas.height = 480;
    const screenCtx = screenCanvas.getContext('2d')!;
    const screenTex = new THREE.CanvasTexture(screenCanvas);
    screenTex.colorSpace = THREE.SRGBColorSpace;
    screenTex.anisotropy = maxAniso;
    screenOnTexture = screenTex;
    laptopScreen = {
      kind: screenKind,
      canvas: screenCanvas,
      ctx: screenCtx,
      texture: screenTex,
      lastKey: '',
    };

    const tufBodyMat = new THREE.MeshStandardMaterial({
      color: 0x171a20,
      roughness: 0.54,
      metalness: 0.30,
      envMapIntensity: 0.42,
    });
    const tufMatteTrim = new THREE.MeshStandardMaterial({
      color: 0x111318,
      roughness: 0.72,
      metalness: 0.14,
      envMapIntensity: 0.28,
    });
    const tufGlossEmblem = new THREE.MeshStandardMaterial({
      color: 0x262c36,
      roughness: 0.28,
      metalness: 0.75,
      envMapIntensity: 0.5,
    });

    // 1. Laptop Lower Chassis Base (grounded flush on desk y = 0)
    const baseChassis = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.068, 1.06), tufBodyMat);
    baseChassis.position.set(0, 0.034, 0.05);
    baseChassis.castShadow = true;
    baseChassis.receiveShadow = true;
    group.add(baseChassis);

    // Subtle beveled front chin lip
    const frontLip = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.032, 0.05), tufMatteTrim);
    frontLip.position.set(0, 0.022, 0.59);
    group.add(frontLip);

    // 2. Top Keyboard Deck with Backlit WASD + Gomu Gomu no Mi & TUF/Ryzen Stickers
    const kbTextures = createTufKeyboardDeckTexture(maxAniso);
    keyboardMat = new THREE.MeshStandardMaterial({
      map: kbTextures.albedo,
      emissive: 0xdbeafe,
      emissiveMap: kbTextures.emissive,
      emissiveIntensity: 0.42,
      roughness: 0.65,
      metalness: 0.12,
      envMapIntensity: 0.28,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    const kbDeck = new THREE.Mesh(new THREE.PlaneGeometry(1.52, 1.02), keyboardMat);
    kbDeck.rotation.x = -Math.PI / 2;
    kbDeck.position.set(0, 0.0705, 0.05);
    group.add(kbDeck);

    // Physical Pressable 3D Hexagonal TUF Power Button (top-right of keyboard deck)
    const lpPwrMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.45,
      roughness: 0.3,
      metalness: 0.65,
    });
    const lpPwrBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.028, 0.014, 6), lpPwrMat);
    lpPwrBtn.position.set(0.612, 0.077, -0.405);
    group.add(lpPwrBtn);
    registerControl(
      'laptop-power',
      `Tombol Power Laptop ${device.shortName} (ON/OFF)`,
      lpPwrBtn,
      lpPwrBtn,
      'power-toggle',
      'y',
      -0.007,
      device.powerGroup || 'PC-ALL',
      lpPwrMat
    );

    // Physical Pressable 3D Signature Translucent WASD & ENTER Keycaps on TUF Keyboard
    const tufKeySpecs: { id: string; label: string; x: number; z: number; w: number; d: number; action: InteractiveControlAction; bright: boolean }[] = [
      { id: 'key-w', label: 'Tombol Keyboard [W]', x: -0.46, z: -0.155, w: 0.06, d: 0.06, action: 'laptop-key', bright: true },
      { id: 'key-a', label: 'Tombol Keyboard [A]', x: -0.515, z: -0.075, w: 0.06, d: 0.06, action: 'laptop-key', bright: true },
      { id: 'key-s', label: 'Tombol Keyboard [S]', x: -0.443, z: -0.075, w: 0.06, d: 0.06, action: 'laptop-key', bright: true },
      { id: 'key-d', label: 'Tombol Keyboard [D]', x: -0.371, z: -0.075, w: 0.06, d: 0.06, action: 'laptop-key', bright: true },
      { id: 'key-enter', label: `Tombol [ENTER] · Login Cepat ${device.shortName}`, x: 0.295, z: -0.075, w: 0.125, d: 0.06, action: 'laptop-enter', bright: false },
    ];
    tufKeySpecs.forEach((ks) => {
      const kMat = new THREE.MeshStandardMaterial({
        color: ks.bright ? 0xe2e8f0 : 0x262b35,
        emissive: ks.bright ? 0x64748b : 0x1e293b,
        emissiveIntensity: ks.bright ? 0.35 : 0.15,
        roughness: 0.32,
        metalness: 0.2,
      });
      const kMesh = new THREE.Mesh(new THREE.BoxGeometry(ks.w, 0.012, ks.d), kMat);
      kMesh.position.set(ks.x, 0.076, ks.z);
      group.add(kMesh);
      registerControl(ks.id, ks.label, kMesh, kMesh, ks.action, 'y', -0.0065, ks.id, kMat);
    });

    // 3. Rear Honeycomb Dual Exhaust Vent Bar (visible from back POV)
    const rearVentTex = createTufRearVentTexture(maxAniso);
    const rearVentMat = new THREE.MeshStandardMaterial({
      map: rearVentTex,
      roughness: 0.5,
      metalness: 0.35,
    });
    const rearVent = new THREE.Mesh(new THREE.PlaneGeometry(1.52, 0.064), rearVentMat);
    rearVent.rotation.y = Math.PI;
    rearVent.position.set(0, 0.035, -0.484);
    group.add(rearVent);

    // 4. Raised Hinge Bridge + 3 TUF Status LEDs
    const hingeLeft = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.048, 0.09), tufMatteTrim);
    hingeLeft.position.set(-0.56, 0.08, -0.42);
    group.add(hingeLeft);
    const hingeRight = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.048, 0.09), tufMatteTrim);
    hingeRight.position.set(0.56, 0.08, -0.42);
    group.add(hingeRight);

    // 3 status LEDs visible through lid trapezoid cutout
    addLed(-0.08, 0.078, -0.44, 0xf8fafc, false);
    addLed(0.0, 0.078, -0.44, 0x38bdf8, false);
    addLed(0.08, 0.078, -0.44, 0x10b981, true);

    // 5. Left-Side RJ45 Ethernet Port Housing (where UTP cable plugs in)
    const ethPort = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.032, 0.085), tufMatteTrim);
    ethPort.position.set(-0.785, 0.036, -0.18);
    group.add(ethPort);

    // 6. Articulated TUF Gaming A15 Display Lid Group (tilted open ~101 deg)
    const lidGroup = new THREE.Group();
    lidGroup.position.set(0, 0.076, -0.44);
    lidGroup.rotation.x = -0.19;
    group.add(lidGroup);

    // Main brushed metal lid housing
    const lidBody = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.94, 0.034), tufBodyMat);
    lidBody.position.set(0, 0.47, 0);
    lidBody.castShadow = true;
    lidGroup.add(lidBody);

    // Signature raised trapezoidal top webcam notch lip
    const notchShape = new THREE.Shape();
    notchShape.moveTo(-0.2, 0);
    notchShape.lineTo(0.2, 0);
    notchShape.lineTo(0.16, 0.028);
    notchShape.lineTo(-0.16, 0.028);
    notchShape.closePath();
    const notchGeo = new THREE.ExtrudeGeometry(notchShape, { depth: 0.032, bevelEnabled: false });
    notchGeo.translate(0, 0.94, -0.016);
    const webcamNotch = new THREE.Mesh(notchGeo, tufBodyMat);
    lidGroup.add(webcamNotch);

    // Front Bezel Plane (ASUS wordmark + 144Hz Adaptive SYNC sticker)
    const frontBezelTex = createTufFrontBezelTexture(maxAniso);
    const frontBezelMat = new THREE.MeshStandardMaterial({
      map: frontBezelTex,
      roughness: 0.62,
      metalness: 0.15,
      envMapIntensity: 0.3,
    });
    const frontBezel = new THREE.Mesh(new THREE.PlaneGeometry(1.55, 0.935), frontBezelMat);
    frontBezel.position.set(0, 0.47, 0.019);
    lidGroup.add(frontBezel);

    // Live Procedural Anti-Glare IPS Display Screen (WBM / Attendant / Billing)
    // Suppressed diffuse albedo (0x1a1f28) + matte roughness (0.82) prevents overhead light glare & double-exposed white clipping
    screenMat = new THREE.MeshStandardMaterial({
      color: 0x1a1f28,
      map: screenOnTexture,
      emissive: 0xffffff,
      emissiveMap: screenOnTexture,
      emissiveIntensity: 0.68,
      roughness: 0.82,
      metalness: 0.0,
      envMapIntensity: 0.06,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.44, 0.775), screenMat);
    screen.position.set(0, 0.505, 0.025);
    lidGroup.add(screen);

    // Back Lid Plate ("You Noob" sticker + X-facet brushed metal + micro-dot wings + TUF emblem)
    const backLidTex = createTufBackLidTexture(maxAniso);
    const backLidMat = new THREE.MeshStandardMaterial({
      map: backLidTex,
      roughness: 0.5,
      metalness: 0.38,
      envMapIntensity: 0.4,
    });
    const backLid = new THREE.Mesh(new THREE.PlaneGeometry(1.55, 0.935), backLidMat);
    backLid.rotation.y = Math.PI;
    backLid.position.set(0, 0.47, -0.0195);
    lidGroup.add(backLid);

    // Subtle 3D Raised Glossy Metallic TUF Shield Center Accents on Back Lid
    const tufShieldL = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.11, 0.008), tufGlossEmblem);
    tufShieldL.position.set(-0.04, 0.46, -0.024);
    tufShieldL.rotation.z = -0.08;
    const tufShieldR = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.11, 0.008), tufGlossEmblem);
    tufShieldR.position.set(0.04, 0.46, -0.024);
    tufShieldR.rotation.z = 0.08;
    lidGroup.add(tufShieldL, tufShieldR);

    // 7. Companion Gaming Mouse beside the TUF Laptop
    const mouseBody = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.052, 0.25), tufMatteTrim);
    mouseBody.position.set(0.95, 0.026, 0.16);
    mouseBody.castShadow = true;
    group.add(mouseBody);
    const mouseWheel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.014, 0.014, 0.02, 10),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 0.9 })
    );
    mouseWheel.rotation.z = Math.PI / 2;
    mouseWheel.position.set(0.95, 0.052, 0.09);
    group.add(mouseWheel);

    // Operator Headset next to PC Operator
    if (device.id === 'pc-operator') {
      const headsetBand = new THREE.Mesh(
        new THREE.TorusGeometry(0.14, 0.022, 8, 18, Math.PI),
        new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.35 })
      );
      headsetBand.position.set(-1.02, 0.22, 0.08);
      group.add(headsetBand);
      const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.09, 0.36, 12), brushedMetal);
      stand.position.set(-1.02, 0.18, 0.08);
      group.add(stand);
    }

    portAnchors.set(`${device.id}:eth0`, new THREE.Vector3(-0.79, 0.036, -0.18));
  }

  let phoneLcd: PhoneLcdSurface | undefined;
  let handsetMesh: THREE.Mesh | undefined;
  let restingCoilMesh: THREE.Mesh | undefined;
  let handsetBaseJackLocal: THREE.Vector3 | undefined;

  if (device.category === 'endpoint-phone') {
    // Siemens / Unify OpenStage 15 T Digital Handset (Lava Black & Satin Silver Reference Parity)
    hitSize = [1.18, 0.56, 1.02];
    labelOffset = new THREE.Vector3(0, 0.64, -0.05);
    selectRadius = 0.68;

    const lavaBodyMat = new THREE.MeshStandardMaterial({
      color: 0x262a30,
      roughness: 0.58,
      metalness: 0.16,
      envMapIntensity: 0.32,
    });
    const lavaDarkMat = new THREE.MeshStandardMaterial({
      color: 0x171a1f,
      roughness: 0.72,
      metalness: 0.12,
      envMapIntensity: 0.25,
    });
    const silverTrimMat = new THREE.MeshStandardMaterial({
      color: 0x9aa2ad,
      roughness: 0.48,
      metalness: 0.48,
      envMapIntensity: 0.42,
    });
    const keySideMat = new THREE.MeshStandardMaterial({
      color: 0xbac2cd,
      roughness: 0.48,
      metalness: 0.32,
      envMapIntensity: 0.38,
    });

    // 1. Sculpted OpenStage 15 T Wedge + Curved Waterfall Stand Body (ExtrudeGeometry)
    const bodyWidth = 0.96;
    const bodyProfile = new THREE.Shape();
    // Profile in (u = world +Z front, v = world +Y up)
    bodyProfile.moveTo(0.42, 0.0);
    bodyProfile.lineTo(0.42, 0.055);
    bodyProfile.lineTo(-0.27, 0.282);
    bodyProfile.quadraticCurveTo(-0.355, 0.305, -0.39, 0.215);
    bodyProfile.lineTo(-0.425, 0.025);
    bodyProfile.lineTo(-0.405, 0.0);
    bodyProfile.lineTo(-0.32, 0.0);
    bodyProfile.lineTo(-0.275, 0.145);
    bodyProfile.quadraticCurveTo(-0.18, 0.17, 0.08, 0.038);
    bodyProfile.lineTo(0.16, 0.0);
    bodyProfile.closePath();

    const bodyGeo = new THREE.ExtrudeGeometry(bodyProfile, {
      depth: bodyWidth,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.01,
      bevelSegments: 3,
    });
    bodyGeo.translate(0, 0, -bodyWidth / 2);
    bodyGeo.rotateY(-Math.PI / 2);
    const bodyMesh = new THREE.Mesh(bodyGeo, lavaBodyMat);
    bodyMesh.castShadow = true;
    bodyMesh.receiveShadow = true;
    group.add(bodyMesh);

    // Signature OpenStage satin-silver side accent bands (matching reference right/left profile)
    const sideAccentShape = new THREE.Shape();
    sideAccentShape.moveTo(0.405, 0.018);
    sideAccentShape.lineTo(0.405, 0.044);
    sideAccentShape.lineTo(-0.265, 0.264);
    sideAccentShape.quadraticCurveTo(-0.34, 0.285, -0.372, 0.205);
    sideAccentShape.lineTo(-0.404, 0.032);
    sideAccentShape.lineTo(-0.378, 0.032);
    sideAccentShape.lineTo(-0.348, 0.196);
    sideAccentShape.quadraticCurveTo(-0.322, 0.256, -0.258, 0.24);
    sideAccentShape.lineTo(0.405, 0.018);
    const sideAccentGeo = new THREE.ExtrudeGeometry(sideAccentShape, {
      depth: 0.01,
      bevelEnabled: false,
    });
    sideAccentGeo.rotateY(-Math.PI / 2);

    const rightAccent = new THREE.Mesh(sideAccentGeo, silverTrimMat);
    rightAccent.position.set(bodyWidth / 2 + 0.011, 0, 0);
    group.add(rightAccent);

    const leftAccent = new THREE.Mesh(sideAccentGeo, silverTrimMat);
    leftAccent.position.set(-bodyWidth / 2 - 0.001, 0, 0);
    group.add(leftAccent);

    // Front satin-silver lower chin trim strip + pinhole microphone dot
    const frontSilverStrip = new THREE.Mesh(new THREE.BoxGeometry(bodyWidth - 0.02, 0.024, 0.016), silverTrimMat);
    frontSilverStrip.position.set(0, 0.028, 0.426);
    group.add(frontSilverStrip);
    const micHole = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.01, 8), lavaDarkMat);
    micHole.rotation.x = Math.PI / 2;
    micHole.position.set(0.38, 0.028, 0.435);
    group.add(micHole);

    // 2. Sloped Control Deck Group (100% flush with the chassis top slope!)
    const deckAngle = Math.atan2(0.282 - 0.055, 0.42 - -0.27); // ~0.3178 rad
    const deckGroup = new THREE.Group();
    deckGroup.position.set(0, 0.1685, 0.075);
    deckGroup.rotation.x = deckAngle;
    group.add(deckGroup);

    // Subtle dark satin recessed control field on right half
    const controlField = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.006, 0.67), lavaDarkMat);
    controlField.position.set(0.13, 0.003, 0.0);
    deckGroup.add(controlField);

    // Metallic grey horizontal accent bar underneath LCD (holds the 5 feature keys)
    const featureBar = new THREE.Mesh(new THREE.BoxGeometry(0.61, 0.009, 0.068), silverTrimMat);
    featureBar.position.set(0.13, 0.006, -0.092);
    deckGroup.add(featureBar);

    // 3. Raised Angled OpenStage 15 T LCD Housing Pod + Live Dynamic Monochrome LCD
    const lcdPodGroup = new THREE.Group();
    lcdPodGroup.position.set(0.13, 0.028, -0.232);
    lcdPodGroup.rotation.x = 0.16; // Slightly steeper angle toward user for effortless reading
    deckGroup.add(lcdPodGroup);

    const lcdPodOuter = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.056, 0.195), lavaBodyMat);
    lcdPodOuter.castShadow = true;
    lcdPodGroup.add(lcdPodOuter);

    const lcdBezelInset = new THREE.Mesh(new THREE.BoxGeometry(0.495, 0.012, 0.168), lavaDarkMat);
    lcdBezelInset.position.set(0, 0.026, 0.003);
    lcdPodGroup.add(lcdBezelInset);

    // High-Res Dynamic Live LCD Canvas (768x224) matching exact OpenStage 15 T 2-line template
    const lcdCanvas = document.createElement('canvas');
    lcdCanvas.width = 768;
    lcdCanvas.height = 224;
    const lcdCtx = lcdCanvas.getContext('2d')!;
    const extMatch = device.shortName.match(/\d{4}/)?.[0] || (device.id.startsWith('phone-new-') ? '----' : '1111');
    drawOpenStage15TLcd(lcdCtx, 768, 224, {
      timeStr: '13:15',
      dateStr: 'TUE 8 DEC 26',
      extNumber: extMatch,
      extName: device.name,
      powered: true,
      registered: true,
    });
    const lcdTexture = new THREE.CanvasTexture(lcdCanvas);
    lcdTexture.colorSpace = THREE.SRGBColorSpace;
    lcdTexture.anisotropy = maxAniso;
    screenOnTexture = lcdTexture;
    phoneLcd = {
      canvas: lcdCanvas,
      ctx: lcdCtx,
      texture: lcdTexture,
      lastKey: '',
    };

    screenMat = new THREE.MeshStandardMaterial({
      color: 0x889485,
      map: lcdTexture,
      emissive: 0xffffff,
      emissiveMap: lcdTexture,
      emissiveIntensity: 0.44,
      roughness: 0.78,
      metalness: 0.0,
      envMapIntensity: 0.08,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const lcdPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.49, 0.152), screenMat);
    lcdPlane.rotation.x = -Math.PI / 2;
    lcdPlane.position.set(0, 0.035, 0.003);
    lcdPodGroup.add(lcdPlane);

    // Helper to place a tactile 3D metallic silver key with crisp printed legend on top & physical press animation
    const addSilverKey = (
      x: number,
      z: number,
      w: number,
      d: number,
      mainText: string,
      subText = '',
      actionType: InteractiveControlAction = 'phone-digit',
      payload?: string,
      controlLabel?: string,
      darkVariant = false
    ) => {
      const baseTopMat = getOpenStageKeyTopMaterial(mainText, subText, maxAniso, darkVariant);
      // Clone material (shares GPU CanvasTexture, isolates per-button emissive hover/press highlight!)
      const topMat = baseTopMat.clone();
      const sideMat = darkVariant ? lavaDarkMat : keySideMat;
      const keyMesh = new THREE.Mesh(new THREE.BoxGeometry(w, 0.017, d), [
        sideMat,
        sideMat,
        topMat,
        sideMat,
        sideMat,
        sideMat,
      ]);
      keyMesh.position.set(x, 0.0145, z);
      keyMesh.castShadow = false;
      deckGroup.add(keyMesh);

      registerControl(
        `key-${mainText}-${x.toFixed(2)}`,
        controlLabel || `Tombol [${mainText}] · ${device.shortName}`,
        keyMesh,
        keyMesh,
        actionType,
        'y',
        -0.0105,
        payload ?? mainText,
        topMat
      );
    };

    // 4. Upper Horizontal Feature Keys (Volume -, Speakerphone, Volume +, Messages, Menu)
    addSilverKey(-0.105, -0.092, 0.082, 0.034, '−', '', 'phone-vol-down', '-', `Volume Turun (−) · ${device.shortName}`);
    addSilverKey(-0.008, -0.092, 0.082, 0.034, '🔊', '', 'phone-speaker', 'speaker', `Speakerphone / Angkat · ${device.shortName}`);
    addSilverKey(0.089, -0.092, 0.082, 0.034, '+', '', 'phone-vol-up', '+', `Volume Naik (+) · ${device.shortName}`);
    addSilverKey(0.242, -0.092, 0.098, 0.034, '✉', '', 'phone-messages', 'messages', `Pesan / Voicemail (✉) · ${device.shortName}`);
    addSilverKey(0.354, -0.092, 0.098, 0.034, '≡', '', 'phone-menu', 'menu', `Menu Pengaturan (≡) · ${device.shortName}`);

    // 5. Standard 12-Key Silver Metallic Dialpad (3 x 4)
    const keypadRows: [string, string][][] = [
      [
        ['1', ''],
        ['2', 'abc'],
        ['3', 'def'],
      ],
      [
        ['4', 'ghi'],
        ['5', 'jkl'],
        ['6', 'mno'],
      ],
      [
        ['7', 'pqrs'],
        ['8', 'tuv'],
        ['9', 'wxyz'],
      ],
      [
        ['*', ''],
        ['0', '+'],
        ['#', ''],
      ],
    ];
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 3; c++) {
        const [main, sub] = keypadRows[r][c];
        addSilverKey(
          -0.105 + c * 0.097,
          -0.012 + r * 0.058,
          0.082,
          0.042,
          main,
          sub,
          'phone-digit',
          main,
          `Tombol Dial [${main}] · ${device.shortName}`
        );
      }
    }

    // 6. Bottom 3 Navigation Keys (▲, OK, ▼)
    addSilverKey(-0.105, 0.242, 0.082, 0.036, '▲', '', 'phone-up', 'up', `Navigasi Atas (▲) / Redial · ${device.shortName}`);
    addSilverKey(-0.008, 0.242, 0.082, 0.036, 'OK', '', 'phone-ok', 'ok', `Tombol [OK] / Panggil · ${device.shortName}`);
    addSilverKey(0.089, 0.242, 0.082, 0.036, '▼', '', 'phone-down', 'down', `Navigasi Bawah (▼) / Hapus Digit · ${device.shortName}`);

    // 7. Right Side: 8-Row White Paper Designation Strip + 8 Pressable Programmable Keys with Attached Red LEDs
    const paperStripTex = getOpenStagePaperStripTexture(maxAniso);
    const paperStripMat = new THREE.MeshStandardMaterial({
      map: paperStripTex,
      roughness: 0.32,
      metalness: 0.06,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    const paperStrip = new THREE.Mesh(new THREE.PlaneGeometry(0.155, 0.285), paperStripMat);
    paperStrip.rotation.x = -Math.PI / 2;
    paperStrip.position.set(0.258, 0.0095, 0.118);
    deckGroup.add(paperStrip);

    const progLabels = [
      'Line 1 (Angkat/Tutup)',
      'Line 2 (Tutup Panggilan)',
      'Speed Dial Operator 1100',
      'Speed Dial Tower PK (4444)',
      'Transfer / Panel Telepon',
      'Call Pickup Grup',
      'Call Forward / WBM',
      'Clear / Redial',
    ];
    // 8 Programmable Feature Keys beside paper strip + integrated red LEDs (LED travels down WITH the key!)
    for (let i = 0; i < 8; i++) {
      const kz = -0.01 + i * 0.0365;
      const pKeyMat = keySideMat.clone();
      const pKey = new THREE.Mesh(new THREE.BoxGeometry(0.064, 0.016, 0.022), pKeyMat);
      pKey.position.set(0.382, 0.0135, kz);
      deckGroup.add(pKey);

      const ledMat = new THREE.MeshStandardMaterial({
        color: i < 2 ? 0xef4444 : 0x3b1717,
        emissive: 0xef4444,
        emissiveIntensity: i === 0 ? 1.4 : i === 1 ? 0.65 : 0.0,
        roughness: 0.2,
      });
      if (i === 0) powerLeds.push(ledMat);
      if (i === 1) activityLeds.push(ledMat);
      const keyLed = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.006, 0.008), ledMat);
      keyLed.position.set(-0.02, 0.0085, 0);
      pKey.add(keyLed);

      registerControl(
        `prog-${i}`,
        `Tombol F${i + 1}: ${progLabels[i]} · ${device.shortName}`,
        pKey,
        pKey,
        'phone-prog-key',
        'y',
        -0.010,
        String(i),
        pKeyMat
      );
    }

    // 8. Left Recessed Handset Cradle (with interactive hookswitch plunger that pops UP when off-hook!)
    const cradleBay = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.012, 0.65), lavaDarkMat);
    cradleBay.position.set(-0.33, 0.003, 0.0);
    deckGroup.add(cradleBay);

    const hookSwitchMat = lavaBodyMat.clone();
    hookSwitchMesh = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.024, 0.048), hookSwitchMat);
    hookSwitchMesh.position.set(-0.33, 0.012, -0.15);
    deckGroup.add(hookSwitchMesh);
    registerControl(
      'hookswitch',
      `Tutup Gagang (Hookswitch) · ${device.shortName}`,
      hookSwitchMesh,
      hookSwitchMesh,
      'phone-handset',
      'y',
      -0.01,
      'hookswitch',
      hookSwitchMat
    );

    // Sculpted arched handset spine (clickable directly in 3D to lift to left ear!)
    const hsGeo = createOpenStageHandsetGeometry(0.155);
    const handsetMat = new THREE.MeshStandardMaterial({
      color: 0x22262c,
      roughness: 0.38,
      metalness: 0.26,
    });
    handsetMesh = new THREE.Mesh(hsGeo, handsetMat);
    handsetMesh.position.set(-0.33, 0.004, 0.0);
    handsetMesh.castShadow = true;
    deckGroup.add(handsetMesh);
    registerControl(
      'handset',
      `Angkat Gagang Telepon · ${device.shortName}`,
      handsetMesh,
      handsetMesh,
      'phone-handset',
      'y',
      0.018,
      'handset',
      handsetMat
    );

    // Left-flank RJ9 handset cord socket boot on the phone base (anchor for both resting & lifted cords)
    handsetBaseJackLocal = new THREE.Vector3(-0.485, 0.055, -0.02);
    const baseCordSocket = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.026, 0.034), lavaDarkMat);
    baseCordSocket.position.copy(handsetBaseJackLocal);
    group.add(baseCordSocket);

    // 9. Iconic Black Coiled Spiral Handset Cord looping from lower-left mouthpiece into left RJ9 socket
    const coilPoints: THREE.Vector3[] = [];
    const totalTurns = 10;
    const totalSamples = 88;
    for (let i = 0; i <= totalSamples; i++) {
      const t = i / totalSamples;
      // Path curves from handset bottom jack (-0.36, 0.06, 0.36) out to left (-0.56) and back into RJ9 socket (-0.485, 0.055, -0.02)
      const cx = -0.36 - Math.sin(t * Math.PI) * 0.19 - t * 0.125;
      const cy = 0.055 + Math.sin(t * Math.PI) * 0.022;
      const cz = 0.36 - t * 0.38;
      const coilRadius = t > 0.08 && t < 0.92 ? 0.03 : 0.005;
      const angle = t * totalTurns * Math.PI * 2;
      coilPoints.push(
        new THREE.Vector3(
          cx + Math.cos(angle) * coilRadius * 0.65,
          cy + Math.sin(angle) * coilRadius,
          cz + Math.cos(angle) * coilRadius * 0.45
        )
      );
    }
    const coilCurve = new THREE.CatmullRomCurve3(coilPoints);
    const coilGeo = new THREE.TubeGeometry(coilCurve, 80, 0.0085, 6, false);
    restingCoilMesh = new THREE.Mesh(coilGeo, lavaDarkMat);
    restingCoilMesh.castShadow = false;
    group.add(restingCoilMesh);

    // Ringing yellow halo (visible when phone is ringing!)
    ringHalo = new THREE.Mesh(
      new THREE.RingGeometry(0.56, 0.68, 32),
      new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide, transparent: true, opacity: 0.55 })
    );
    ringHalo.rotation.x = -Math.PI / 2;
    ringHalo.position.y = 0.018;
    ringHalo.visible = false;
    group.add(ringHalo);

    const port = device.ports[0];
    portAnchors.set(port.id, new THREE.Vector3(0, 0.08, -0.41));
  } else if (device.category === 'mobile-handphone') {
    hitSize = [0.76, 1.05, 0.72];
    selectRadius = 0.54;
    labelOffset = new THREE.Vector3(0, 1.12, 0);

    // Brushed aluminum smartphone desk dock stand
    const dockBase = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.04, 0.52), brushedMetal);
    dockBase.position.set(0, 0.02, 0.04);
    dockBase.castShadow = true;
    dockBase.receiveShadow = true;
    group.add(dockBase);

    const dockBackProp = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.42, 0.05), darkChassis);
    dockBackProp.position.set(0, 0.22, -0.11);
    dockBackProp.rotation.x = -0.34;
    dockBackProp.castShadow = true;
    group.add(dockBackProp);

    // Angled smartphone body resting on the cradle
    const phoneGroup = new THREE.Group();
    phoneGroup.position.set(0, 0.48, 0.01);
    phoneGroup.rotation.x = -0.34;
    group.add(phoneGroup);

    const frameMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.36,
      metalness: 0.72,
      envMapIntensity: 0.48,
    });
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.88, 0.044), frameMat);
    chassis.castShadow = true;
    phoneGroup.add(chassis);

    // Front glass bezel
    const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(0.43, 0.85, 0.008), mattePlastic);
    frontGlass.position.set(0, 0, 0.022);
    phoneGroup.add(frontGlass);

    // Rear camera island + 3 lenses (for 360° / back view fidelity)
    const camBump = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.22, 0.018), darkChassis);
    camBump.position.set(-0.11, 0.28, -0.028);
    phoneGroup.add(camBump);
    const lensMat = new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.25, metalness: 0.8 });
    [-0.055, 0.0, 0.055].forEach((ly) => {
      const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.01, 14), lensMat);
      lens.rotation.x = Math.PI / 2;
      lens.position.set(-0.12, 0.28 + ly, -0.039);
      phoneGroup.add(lens);
    });

    // Side power & volume keys
    const sideBtn = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.11, 0.014), silverAccent);
    sideBtn.position.set(0.234, 0.1, 0);
    phoneGroup.add(sideBtn);

    // Live Dynamic OLED Display (384x768 anti-glare)
    const mobCanvas = document.createElement('canvas');
    mobCanvas.width = 384;
    mobCanvas.height = 768;
    const mobCtx = mobCanvas.getContext('2d')!;
    drawMobileHandphoneScreen(mobCtx, 384, 768, {
      timeStr: '13:15',
      signalUp: true,
      callerNumber: '+628114400123',
      dialedDid: '04113605100',
      callState: 'idle',
      remoteInfo: 'Siap uji DID SIP Trunk & Blacklist',
    });
    const mobTex = new THREE.CanvasTexture(mobCanvas);
    mobTex.colorSpace = THREE.SRGBColorSpace;
    mobTex.anisotropy = maxAniso;
    screenOnTexture = mobTex;
    mobileScreen = {
      canvas: mobCanvas,
      ctx: mobCtx,
      texture: mobTex,
      lastKey: '',
    };
    screenMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: mobTex,
      emissive: 0xffffff,
      emissiveMap: mobTex,
      emissiveIntensity: 0.48,
      roughness: 0.78,
      metalness: 0.0,
      envMapIntensity: 0.08,
    });
    const oledPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.8), screenMat);
    oledPlane.position.set(0, 0, 0.0275);
    phoneGroup.add(oledPlane);

    // 3 Tactile Interactive Buttons on Dock Front Apron (CALL DID / JAWAB / TUTUP)
    const addDockButton = (
      x: number,
      hex: number,
      id: string,
      label: string,
      actionType: InteractiveControlAction
    ) => {
      const btnMat = new THREE.MeshStandardMaterial({
        color: hex,
        emissive: hex,
        emissiveIntensity: 0.25,
        roughness: 0.42,
        metalness: 0.15,
      });
      const btnMesh = new THREE.Mesh(new THREE.BoxGeometry(0.135, 0.036, 0.11), btnMat);
      btnMesh.position.set(x, 0.048, 0.22);
      group.add(btnMesh);
      registerControl(id, label, btnMesh, btnMesh, actionType, 'y', -0.014, undefined, btnMat);
    };

    addDockButton(
      -0.165,
      0x10b981,
      'mob-call',
      'Handphone: Panggil DID PABX Eksternal',
      'mobile-call'
    );
    addDockButton(
      0.0,
      0x06b6d4,
      'mob-answer',
      'Handphone: Jawab Panggilan One-Number',
      'mobile-answer'
    );
    addDockButton(
      0.165,
      0xef4444,
      'mob-hangup',
      'Handphone: Tutup Panggilan Eksternal',
      'mobile-hangup'
    );

    ringHalo = new THREE.Mesh(
      new THREE.RingGeometry(0.36, 0.45, 32),
      new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide, transparent: true, opacity: 0.6 })
    );
    ringHalo.rotation.x = -Math.PI / 2;
    ringHalo.position.y = 0.018;
    ringHalo.visible = false;
    group.add(ringHalo);
  }

  // Selection Indicator Ring on base
  const selectRing = new THREE.Mesh(
    new THREE.RingGeometry(selectRadius * 0.9, selectRadius, 32),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.6 })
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
  hitBox.position.y =
    device.category === 'workstation-pc'
      ? 0.55
      : device.category === 'mobile-handphone'
      ? 0.45
      : device.category === 'endpoint-phone'
      ? 0.2
      : 0;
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
    laptopScreen,
    phoneLcd,
    mobileScreen,
    handsetMesh,
    hookSwitchMesh,
    restingCoilMesh,
    handsetBaseJackLocal,
    keyboardMat,
    ringHalo,
    selectRing,
    portAnchors,
    labelOffset,
    interactiveControls,
  };
}
