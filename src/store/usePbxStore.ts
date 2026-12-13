import { create } from 'zustand';
import {
  HARDWARE_DEVICES,
  INITIAL_BLF_TILES,
  INITIAL_CALL_GROUPS,
  INITIAL_CDR,
  INITIAL_EXTENSIONS,
  INITIAL_MSN_ENTRIES,
  INITIAL_PHONEBOOK,
  INITIAL_PHONES,
  INITIAL_PICKUP_GROUPS,
  INITIAL_WBM_ACCOUNTS,
  STANDARD_SLD_CABLES,
} from '../data/hardwareCatalog';
import { TOUR_STEPS } from '../data/tourCatalog';
import { audioEngine } from '../engine/audioEngine';
import type {
  ActiveCall,
  AttendantWbmSettings,
  BackupSnapshot,
  BasicInstallConfig,
  BlacklistConfig,
  BlfTile,
  CableColorId,
  CableConnection,
  CableType,
  CallForwardingRule,
  CallGroup,
  CallerLogEntry,
  CameraPresetId,
  CdrRecord,
  CloudServicesConfig,
  CosSystemConfig,
  ExecSecretaryRule,
  IcmpPingResult,
  Language,
  LicenseQuotaState,
  MaintenanceFaultType,
  MobileIntegrationRule,
  ModuleEvaluationResult,
  MsnEntry,
  PacketPulse,
  PbxExtension,
  PhonebookEntry,
  PickupGroup,
  PowerGroupId,
  RightPanelTab,
  SipTrunkConfig,
  TeamConfig,
  UcdQueueConfig,
  UcSmartConfig,
  VirtualPhoneState,
  VoicemailEntry,
  WbmAccount,
} from '../types/pbx';

export interface TrunkTestTrace {
  id: string;
  timestamp: string;
  source: 'SIP' | 'Analog' | 'Mobile';
  callerNumber: string;
  dialedNumber: string;
  outcome: 'Ringing' | 'Rejected (Blacklist)' | 'Failed (No Path)' | 'Failed (No Route)';
  steps: string[];
}

export interface LabTelemetryFlags {
  testedRbacNonExpertLogin: boolean;
  unlockedPhoneAdminMenu: boolean;
  completedInternalCall: boolean;
  testedCallGroupCall: boolean;
  completedCallPickup: boolean;
  restartedSipTrunk: boolean;
  testedBlacklistRejection: boolean;
  completedAttendantConsultation: boolean;
  completedAttendantTransfer: boolean;
  exportedBillingReport: boolean;
  testedIcmpPing: boolean;
  completedDataBackup: boolean;
  completedDataRestore: boolean;
  verifiedMultiNodeSync: boolean;
  testedAdvancedTelephony: boolean;
}

export type SopSimulationPhase =
  | 'wbm-extension'
  | 'phone-endpoint'
  | 'call-group-pickup'
  | 'other-features';

export type RoomLightZone = 'server' | 'phones' | 'accent';

interface PbxStoreState {
  // Global UI & Lab Settings
  language: Language;
  activeModuleId: number;
  selectedDeviceId: string;
  activeTab: RightPanelTab;
  showRightPanel: boolean;
  show3dLabels: boolean;
  packetsEnabled: boolean;
  vrMode: boolean;
  cameraPreset: CameraPresetId;
  cameraRequestNonce: number;
  deviceFocusNonce: number;
  audioMuted: boolean;
  showWelcomeModal: boolean;
  tourActive: boolean;
  tourStep: number;
  showInfoModal: boolean;
  showReportModal: boolean;
  sopSimulationOpen: boolean;
  sopSimulationSlotId: string;
  sopSimulationPhase: SopSimulationPhase;

  // Hardware Power, Room Lighting & Cabling
  power: Record<PowerGroupId, boolean>;
  roomLights: Record<RoomLightZone, boolean>;
  cables: CableConnection[];
  packetPulses: PacketPulse[];
  uptimeSeconds: number;

  // WBM State
  wbmAccounts: WbmAccount[];
  wbmSessionUser: WbmAccount | null;
  wbmFailedAttempts: number;
  wbmLockoutUntil: number | null; // epoch ms
  extensions: PbxExtension[];
  callGroups: CallGroup[];
  pickupGroups: PickupGroup[];
  blacklist: BlacklistConfig;
  sipTrunk: SipTrunkConfig;
  lastBackupTimestamp: string;
  icmpPingHistory: IcmpPingResult[];
  activeFaultLabel: string | null;

  // WBM Full Parity v1.1 State
  basicInstall: BasicInstallConfig;
  cosSystem: CosSystemConfig;
  callForwardings: CallForwardingRule[];
  teams: TeamConfig[];
  mobileRules: MobileIntegrationRule[];
  execSecRules: ExecSecretaryRule[];
  ucdQueues: UcdQueueConfig[];
  attendantSettings: AttendantWbmSettings;
  ucSmart: UcSmartConfig;
  cloudServices: CloudServicesConfig;
  licenseQuota: LicenseQuotaState;
  backupSnapshots: BackupSnapshot[];
  multiNodeSyncStatus: 'Data in sync' | 'Out of sync';

  // Endpoints & Active Telephony
  phones: VirtualPhoneState[];
  selectedPhoneId: string;
  activeCalls: ActiveCall[];
  lastCallNotice: string;

  // Attendant Console
  blfTiles: BlfTile[];
  phonebook: PhonebookEntry[];
  callerLogs: CallerLogEntry[];
  nightAnswerActive: boolean;

  // Billing & Trunk Tester
  billingLoggedIn: boolean;
  wbmActiveSection: string;
  billingActiveSection: string;
  cdrRecords: CdrRecord[];
  trunkTraces: TrunkTestTrace[];
  externalHandphoneCaller: string;
  externalHandphoneDialedDid: string;

  // Grader & Telemetry
  telemetry: LabTelemetryFlags;
  evaluations: Record<number, ModuleEvaluationResult>;

  // === Actions ===
  setLanguage: (lang: Language) => void;
  setActiveModuleId: (id: number) => void;
  selectDevice: (deviceId: string, openLinkedTab?: boolean) => void;
  setActiveTab: (tab: RightPanelTab) => void;
  setWbmActiveSection: (section: string) => void;
  setBillingActiveSection: (section: string) => void;
  toggleRightPanel: () => void;
  toggle3dLabels: () => void;
  togglePackets: () => void;
  toggleVrMode: () => void;
  setCameraPreset: (preset: CameraPresetId) => void;
  toggleAudioMuted: () => void;
  setShowWelcomeModal: (open: boolean) => void;
  startTour: () => void;
  nextTourStep: () => void;
  prevTourStep: () => void;
  setTourStep: (step: number) => void;
  endTour: () => void;
  setShowInfoModal: (open: boolean) => void;
  setShowReportModal: (open: boolean) => void;
  openSopSimulation: (slotId?: string, phase?: SopSimulationPhase) => void;
  setSopSimulationPhase: (phase: SopSimulationPhase) => void;
  closeSopSimulation: () => void;

  // Power, Room Lighting & Cabling Actions
  togglePower: (group: PowerGroupId) => void;
  toggleRoomLight: (zone: RoomLightZone) => void;
  setAllPower: (on: boolean) => void;
  connectCable: (fromPortId: string, toPortId: string, color: CableColorId, type: CableType) => { ok: boolean; msg: string };
  disconnectCable: (cableId: string) => void;
  disconnectAllCables: () => void;
  autoWireModule: (moduleId: number) => void;
  emitPacketPulse: (cableIds: string[], color: PacketPulse['color'], label: string) => void;
  tickSecond: () => void;

  // WBM Auth & Account Actions
  wbmLogin: (username: string, password: string) => { ok: boolean; msg: string };
  wbmLogout: () => void;
  resetWbmLockout: () => void;
  createWbmAccount: (acc: Omit<WbmAccount, 'id' | 'createdAt'>) => { ok: boolean; msg: string };
  updateWbmAccount: (id: string, patch: Partial<Omit<WbmAccount, 'id'>>) => { ok: boolean; msg: string };
  deleteWbmAccount: (id: string) => void;

  // WBM Telephony & Maintenance Actions
  upsertExtension: (ext: Omit<PbxExtension, 'id'> & { id?: string }) => { ok: boolean; msg: string };
  deleteExtension: (id: string) => void;
  setExtensionLicense: (extId: string, licensed: boolean) => { ok: boolean; msg: string };
  resetExtLockCode: (extId: string) => void;
  updateKeyProgramming: (extId: string, slotIndex: number, fn: PbxExtension['keyProgramming'][0]['fn'], value: string, label: string) => void;
  upsertCallGroup: (cg: Omit<CallGroup, 'id' | 'cyclicalPointer'> & { id?: string }) => { ok: boolean; msg: string };
  deleteCallGroup: (id: string) => void;
  upsertPickupGroup: (pg: Omit<PickupGroup, 'id'> & { id?: string }) => void;
  deletePickupGroup: (id: string) => void;
  updateBlacklist: (patch: Partial<BlacklistConfig>) => void;
  addBlacklistNumber: (num: string) => void;
  removeBlacklistNumber: (num: string) => void;
  updateSipTrunkSettings: (patch: Partial<Pick<SipTrunkConfig, 'providerName' | 'gatewayIp' | 'transport' | 'mediaEncryption' | 'port' | 'authId'>>) => void;
  upsertMsnEntry: (entry: Omit<MsnEntry, 'id'> & { id?: string }) => { ok: boolean; msg: string };
  deleteMsnEntry: (id: string) => void;
  restartSipTrunk: (fastMode?: boolean) => void;
  runDataBackup: (label?: string) => { ok: boolean; msg: string; snapshotJson?: string };
  restoreBackupSnapshot: (snapshotId: string) => { ok: boolean; msg: string };
  importBackupJson: (jsonText: string) => { ok: boolean; msg: string };
  runIcmpPing: (targetIp: string) => IcmpPingResult;
  injectMaintenanceFault: (fault: MaintenanceFaultType) => void;

  // WBM Full Parity v1.1 Actions
  updateBasicInstall: (patch: Partial<BasicInstallConfig>) => void;
  clearSystemErrorLogs: () => void;
  updateCosSystem: (patch: Partial<CosSystemConfig>) => void;
  upsertCallForwarding: (rule: Omit<CallForwardingRule, 'id'> & { id?: string }) => void;
  deleteCallForwarding: (id: string) => void;
  upsertTeam: (team: Omit<TeamConfig, 'id'> & { id?: string }) => void;
  deleteTeam: (id: string) => void;
  upsertMobileRule: (rule: Omit<MobileIntegrationRule, 'id'> & { id?: string }) => void;
  deleteMobileRule: (id: string) => void;
  upsertExecSec: (rule: Omit<ExecSecretaryRule, 'id'> & { id?: string }) => void;
  deleteExecSec: (id: string) => void;
  upsertUcdQueue: (q: Omit<UcdQueueConfig, 'id' | 'roundRobinIndex'> & { id?: string }) => void;
  toggleUcdAgentLogin: (queueId: string, ext: string) => void;
  updateAttendantSettings: (patch: Partial<AttendantWbmSettings>) => void;
  updateUcSmart: (patch: Partial<UcSmartConfig>) => void;
  updateCloudServices: (patch: Partial<CloudServicesConfig>) => void;
  activateLicenseQuota: (addIpQuota: number, lacKey?: string) => { ok: boolean; msg: string };
  forceMultiNodeSync: () => { ok: boolean; msg: string };
  importStationProfiles: (profiles: { callno: string; profileName: string; cos?: PbxExtension['cos'] }[]) => number;

  // Phone Emulator Actions
  selectPhone: (phoneId: string) => void;
  unlockPhoneAdmin: (phoneId: string, pin: string) => boolean;
  lockPhoneAdmin: (phoneId: string) => void;
  updatePhoneConfig: (phoneId: string, patch: Partial<VirtualPhoneState>) => void;
  pressPhoneDigit: (phoneId: string, digit: string) => void;
  togglePhoneOffHook: (phoneId: string) => void;
  dialFromPhone: (phoneId: string, number?: string) => void;
  answerCallOnPhone: (phoneId: string) => void;
  hangupOnPhone: (phoneId: string) => void;
  triggerPhonePickupKey: (phoneId: string) => void;

  // Mobile Integration Simulator Actions
  mobileAnswerCall: (callId: string) => void;
  mobileHangupCall: (callId: string) => void;
  mobileOriginateCall: (mobileNumber: string, targetNumber: string) => void;
  hangupCallById: (callId: string) => void;
  setExternalHandphoneCaller: (caller: string) => void;
  setExternalHandphoneDialedDid: (did: string) => void;

  // Attendant Console Actions
  attendantAnswerCall: (callId: string) => void;
  attendantDial: (targetNumber: string) => void;
  attendantConsultation: (callId: string, consultTarget: string) => void;
  attendantToggle: (callId: string) => void;
  attendantConsultationBack: (callId: string) => void;
  attendantTransfer: (callId: string, targetExt?: string) => void;
  attendantDisconnect: (callId: string) => void;
  attendantPark: (callId: string) => void;
  attendantMuteToggle: (callId: string) => void;
  attendantConference: (callId: string, thirdExt: string) => void;
  attendantCallback: (targetExt: string) => void;
  attendantOverride: (callId: string) => void;
  updateBlfTile: (id: string, extension: string, label: string) => void;
  addPhonebookEntry: (entry: Omit<PhonebookEntry, 'id'>) => void;
  deletePhonebookEntry: (id: string) => void;
  clearCallerLogs: () => void;
  toggleNightAnswer: () => void;

  // Trunk Tester & Billing Actions
  simulateIncomingTrunkCall: (source: 'SIP' | 'Analog', callerNumber: string, dialedNumber: string, isAnonymous?: boolean) => TrunkTestTrace;
  setBillingLoggedIn: (loggedIn: boolean) => void;
  markBillingExported: () => void;

  // Modules, Grader, Reset & Export
  evaluateModule: (moduleId: number) => ModuleEvaluationResult;
  runModuleSolution: (moduleId: number) => void;
  rebootPabx: () => void;
  exportConfigJson: () => string;
}

// === Topology Graph Helpers (Exported for components & 3D scene) ===

export function isDevicePowered(deviceId: string, power: Record<PowerGroupId, boolean>): boolean {
  const dev = HARDWARE_DEVICES.find((d) => d.id === deviceId);
  if (!dev) return false;
  if (!dev.powerGroup) return true; // passive MDF
  return !!power[dev.powerGroup];
}

export function buildActiveAdjacency(
  cables: CableConnection[],
  power: Record<PowerGroupId, boolean>
): Map<string, { neighbor: string; cableId: string }[]> {
  const adj = new Map<string, { neighbor: string; cableId: string }[]>();
  const addEdge = (a: string, b: string, cableId: string) => {
    if (!adj.has(a)) adj.set(a, []);
    adj.get(a)!.push({ neighbor: b, cableId });
  };
  for (const c of cables) {
    const devA = c.fromPortId.split(':')[0];
    const devB = c.toPortId.split(':')[0];
    if (isDevicePowered(devA, power) && isDevicePowered(devB, power)) {
      addEdge(devA, devB, c.id);
      addEdge(devB, devA, c.id);
    }
  }
  return adj;
}

export function findCablePath(
  fromDeviceId: string,
  toDeviceId: string,
  cables: CableConnection[],
  power: Record<PowerGroupId, boolean>
): string[] | null {
  if (!isDevicePowered(fromDeviceId, power) || !isDevicePowered(toDeviceId, power)) return null;
  if (fromDeviceId === toDeviceId) return [];
  const adj = buildActiveAdjacency(cables, power);
  const visited = new Set<string>([fromDeviceId]);
  const queue: { dev: string; path: string[] }[] = [{ dev: fromDeviceId, path: [] }];
  while (queue.length > 0) {
    const cur = queue.shift()!;
    const neighbors = adj.get(cur.dev) || [];
    for (const n of neighbors) {
      if (visited.has(n.neighbor)) continue;
      const nextPath = [...cur.path, n.cableId];
      if (n.neighbor === toDeviceId) return nextPath;
      visited.add(n.neighbor);
      queue.push({ dev: n.neighbor, path: nextPath });
    }
  }
  return null;
}

export function isPhoneRegistered(
  phone: VirtualPhoneState,
  state: Pick<PbxStoreState, 'power' | 'cables' | 'extensions'>
): { registered: boolean; reason: string } {
  if (!isDevicePowered(phone.deviceId, state.power)) {
    return { registered: false, reason: 'Power OFF' };
  }
  if (!isDevicePowered('pabx-dc', state.power)) {
    return { registered: false, reason: 'PABX-DC Offline' };
  }
  if (phone.hardwareType === 'ANALOG') {
    const path = findCablePath(phone.deviceId, 'pabx-cab', state.cables, state.power);
    if (!path) return { registered: false, reason: 'No MDF/UP0 Cable' };
    const ext = state.extensions.find((e) => e.callno === phone.subscriberNumber);
    if (!ext) return { registered: false, reason: 'Ext Not Found' };
    return { registered: true, reason: 'UP0/Analog Ready' };
  }

  const isCompletelyEmpty =
    !phone.subscriberNumber.trim() &&
    !phone.terminalNumber.trim() &&
    !phone.ipAddress.trim() &&
    !phone.serverIp.trim();
  if (isCompletelyEmpty) {
    return { registered: false, reason: 'Status Kosong (Belum Diinstal)' };
  }

  const path = findCablePath(phone.deviceId, 'pabx-dc', state.cables, state.power);
  if (!path) return { registered: false, reason: 'Belum Terhubung Kabel UTP' };
  if (phone.serverIp.trim() !== '172.16.10.10') {
    return { registered: false, reason: 'Server IP Belum 172.16.10.10' };
  }
  const validIp = /^172\.16\.(40|20)\.\d{1,3}$/.test(phone.ipAddress.trim());
  if (!validIp) {
    return { registered: false, reason: 'IP Statis Belum Diatur' };
  }
  if (!phone.subscriberNumber.trim()) {
    return { registered: false, reason: 'Subscriber No Kosong' };
  }
  const ext = state.extensions.find((e) => e.callno === phone.subscriberNumber.trim());
  if (!ext || ext.type === 'No Port') {
    return { registered: false, reason: 'Ekstensi Belum Terdaftar di WBM' };
  }
  return { registered: true, reason: 'Registered' };
}

export function isSipTrunkLinkOperational(
  state: Pick<PbxStoreState, 'power' | 'cables' | 'sipTrunk'>
): boolean {
  const pathToEx = findCablePath('sip-trunk', 'pabx-ex', state.cables, state.power);
  const pathExToDc = findCablePath('pabx-ex', 'pabx-dc', state.cables, state.power);
  return !!(
    pathToEx &&
    pathExToDc &&
    state.sipTrunk.gatewayIp === '172.24.8.1' &&
    state.sipTrunk.status === 'Registered'
  );
}

function matchesBlacklist(callerNumber: string, isAnonymous: boolean, blacklist: BlacklistConfig): boolean {
  if (!blacklist.enabled) return false;
  if (isAnonymous && blacklist.blockAnonymous) return true;
  const cleanedCaller = callerNumber.replace(/[\s-]/g, '');
  for (const patternRaw of blacklist.numbers) {
    const pattern = patternRaw.replace(/[\s-]/g, '');
    if (!pattern) continue;
    // Unify wildcard rule: trailing "+" matches prefix (e.g. "+62819+")
    if (pattern.length > 1 && pattern.endsWith('+')) {
      const prefix = pattern.slice(0, -1);
      if (cleanedCaller.startsWith(prefix)) return true;
    } else if (cleanedCaller === pattern) {
      return true;
    }
  }
  return false;
}

function nowTimestamp(): { timestamp: string; dateIso: string } {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  const dateIso = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const timestamp = `${dateIso} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  return { timestamp, dateIso };
}

export const SIP_TRUNK_RATE_PER_SEC = {
  Local: 20, // Rp 1.200 / menit = Rp 20 / detik
  National: 40, // Rp 2.400 / menit = Rp 40 / detik
  International: 142, // ~Rp 8.500 / menit = Rp 142 / detik
  'Incoming DID': 20, // SIP Trunk Inbound DID = Rp 20 / detik
} as const;

function classifyOutboundCos(dialed: string): {
  category: 'Local' | 'National' | 'International';
  requiredRank: number;
  ratePerMin: number;
  ratePerSec: number;
} {
  const num = dialed.startsWith('9') ? dialed.slice(1) : dialed;
  if (num.startsWith('00') || num.startsWith('+')) {
    return {
      category: 'International',
      requiredRank: 3,
      ratePerMin: 8500,
      ratePerSec: SIP_TRUNK_RATE_PER_SEC.International,
    };
  }
  if (num.startsWith('08') || (num.startsWith('0') && !num.startsWith('0411'))) {
    return {
      category: 'National',
      requiredRank: 2,
      ratePerMin: 2400,
      ratePerSec: SIP_TRUNK_RATE_PER_SEC.National,
    };
  }
  return {
    category: 'Local',
    requiredRank: 1,
    ratePerMin: 1200,
    ratePerSec: SIP_TRUNK_RATE_PER_SEC.Local,
  };
}

export function calculateSipTrunkCallBilling(
  call: Pick<ActiveCall, 'type' | 'originRoute' | 'calleeNumber'>,
  durationSec: number
): {
  callCategory: CdrRecord['callCategory'];
  costIdr: number;
  ratePerSecIdr: number;
  billingMode: 'Per Second' | 'Free';
} {
  const isSipTrunkCall = call.originRoute === 'sip-trunk';

  let callCategory: CdrRecord['callCategory'] = 'Internal';
  let ratePerSecIdr = 0;

  if (call.type === 'external-out') {
    const cls = classifyOutboundCos(call.calleeNumber);
    callCategory = cls.category;
    if (isSipTrunkCall) ratePerSecIdr = cls.ratePerSec;
  } else if (call.type === 'external-in') {
    callCategory = 'Incoming DID';
    if (isSipTrunkCall) ratePerSecIdr = SIP_TRUNK_RATE_PER_SEC['Incoming DID'];
  } else if (call.type === 'analog-in') {
    callCategory = 'Analog Trunk';
  } else if (call.originRoute === 'mobile') {
    callCategory = 'Mobile';
  }

  if (!isSipTrunkCall) {
    return {
      callCategory,
      costIdr: 0,
      ratePerSecIdr: 0,
      billingMode: 'Free',
    };
  }

  return {
    callCategory,
    costIdr: durationSec > 0 ? durationSec * ratePerSecIdr : 0,
    ratePerSecIdr,
    billingMode: 'Per Second',
  };
}

const COS_RANK: Record<PbxExtension['cos'], number> = {
  'Only Incoming': -1,
  Internal: 0,
  Local: 1,
  National: 2,
  International: 3,
};

function getDeviceIdForExtension(extNo: string, phones: VirtualPhoneState[]): string {
  if (extNo === '1100') return 'pc-operator';
  const ph = phones.find((p) => p.subscriberNumber === extNo);
  return ph ? ph.deviceId : 'pabx-dc';
}

const DEFAULT_POWER: Record<PowerGroupId, boolean> = {
  'SIP-TRUNK': true,
  'PABX-EX': true,
  'PABX-DC': true,
  'PABX-CAB': true,
  'SW-ALL': true,
  'PC-ALL': true,
  'PHONE-ALL': true,
};

const DEFAULT_TELEMETRY: LabTelemetryFlags = {
  testedRbacNonExpertLogin: false,
  unlockedPhoneAdminMenu: false,
  completedInternalCall: false,
  testedCallGroupCall: false,
  completedCallPickup: false,
  restartedSipTrunk: false,
  testedBlacklistRejection: false,
  completedAttendantConsultation: false,
  completedAttendantTransfer: false,
  exportedBillingReport: false,
  testedIcmpPing: false,
  completedDataBackup: false,
  completedDataRestore: false,
  verifiedMultiNodeSync: false,
  testedAdvancedTelephony: false,
};

const INITIAL_BASIC_INSTALL: BasicInstallConfig = {
  systemIp: '172.16.10.10',
  country: 'Indonesia (+62)',
  dhcpEnabled: false,
  dhcpRangeStart: '172.16.40.100',
  dhcpRangeEnd: '172.16.40.200',
  dialOutPrefix: '9',
  nodeRole: 'Slave',
  nodeId: 2,
  masterIp: '172.16.20.11',
  tracesEnabled: true,
  errorLogs: [
    {
      id: 'err-seed-1',
      timestamp: '08:00:02',
      level: 'INFO',
      message: 'OpenScape Business X8 osbiz_v2_R7.1.0 initialized (Node 2 SLAVE).',
    },
    {
      id: 'err-seed-2',
      timestamp: '08:00:15',
      level: 'INFO',
      message: 'Multi-node database synchronized with Master PABX-EX (172.16.20.11).',
    },
  ],
};

const INITIAL_COS_SYSTEM: CosSystemConfig = {
  emergencyNumbers: ['112', '110', '113', '118'],
  allowedPrefixes: ['0411', '08'],
  blockedPrefixes: ['0809'],
  nightServiceEnabled: false,
};

const INITIAL_FORWARDINGS: CallForwardingRule[] = [
  {
    id: 'cf-2222',
    extension: '2222',
    enabled: false,
    onBusyTarget: '1111',
    onTimeoutTarget: '1111',
    timeoutSec: 6,
  },
];

const INITIAL_TEAMS: TeamConfig[] = [
  {
    id: 'team-ops',
    name: 'Bandara Operations Team',
    mainStation: '1111',
    members: ['2222', '3333'],
    enabled: false,
  },
];

const INITIAL_MOBILE_RULES: MobileIntegrationRule[] = [
  {
    id: 'mob-1111',
    extension: '1111',
    mobileNumber: '+628114400123',
    enabled: false,
    oneNumberActive: true,
  },
];

const INITIAL_EXEC_SEC: ExecSecretaryRule[] = [
  {
    id: 'es-1',
    executiveExt: '4444',
    secretaryExts: ['2222'],
    screeningEnabled: false,
  },
];

const INITIAL_UCD_QUEUES: UcdQueueConfig[] = [
  {
    id: 'ucd-2000',
    number: '2000',
    name: 'Airport Service Center UCD',
    agents: [
      { ext: '1111', loggedIn: true },
      { ext: '2222', loggedIn: true },
      { ext: '3333', loggedIn: false },
    ],
    musicOnHold: true,
    roundRobinIndex: 0,
  },
];

const INITIAL_ATTENDANT_SETTINGS: AttendantWbmSettings = {
  operatorExt: '1100',
  onBusy: 'Queue',
  onIncorrectDial: 'Attendant',
  onNoAnswer: 'Recall',
};

const INITIAL_UC_SMART: UcSmartConfig = {
  voicemailEnabled: true,
  greetingText: 'Selamat datang di Bandara Internasional Sultan Hasanuddin Makassar. Silakan tinggalkan pesan.',
  recordingEnabled: true,
  messages: [
    {
      id: 'vm-seed-1',
      forExt: '1111',
      fromNumber: '+62411554900',
      timestamp: '2026-12-07 09:12:04',
      durationSec: 18,
      note: 'Permintaan koordinasi unit Elban dan kesiapan perangkat terminal.',
    },
  ],
};

const INITIAL_CLOUD_SERVICES: CloudServicesConfig = {
  ucSmart: true,
  appLauncher: true,
  cstaConnector: true,
  openDirectory: true,
  ucSuiteXmpp: true,
  gateView: true,
  webCollaboration: true,
};

const INITIAL_LICENSE_QUOTA: LicenseQuotaState = {
  maxIpUserLicenses: 14,
  maxUcSmartLicenses: 16,
  lockingId: 'OSB-UPG-88412',
  macId: '00:1A:E8:4B:19:55',
  lacKey: '411-X8-SHIAM-V11',
};

export const usePbxStore = create<PbxStoreState>((set, get) => ({
  language: 'id',
  activeModuleId: 1,
  selectedDeviceId: 'pabx-dc',
  activeTab: 'wbm',
  showRightPanel: true,
  show3dLabels: true,
  packetsEnabled: true,
  vrMode: false,
  cameraPreset: 'isometric',
  cameraRequestNonce: 0,
  deviceFocusNonce: 0,
  audioMuted: false,
  showWelcomeModal: true,
  tourActive: false,
  tourStep: 0,
  showInfoModal: false,
  showReportModal: false,
  sopSimulationOpen: false,
  sopSimulationSlotId: 'phone-new-1',
  sopSimulationPhase: 'wbm-extension',

  power: { ...DEFAULT_POWER },
  roomLights: { server: true, phones: true, accent: true },
  cables: STANDARD_SLD_CABLES.map((c) => ({ ...c })),
  packetPulses: [],
  uptimeSeconds: 14820,

  wbmAccounts: INITIAL_WBM_ACCOUNTS.map((a) => ({ ...a })),
  wbmSessionUser: null,
  wbmFailedAttempts: 0,
  wbmLockoutUntil: null,
  extensions: INITIAL_EXTENSIONS.map((e) => ({ ...e, keyProgramming: e.keyProgramming.map((k) => ({ ...k })) })),
  callGroups: INITIAL_CALL_GROUPS.map((g) => ({ ...g, members: [...g.members] })),
  pickupGroups: INITIAL_PICKUP_GROUPS.map((p) => ({ ...p, members: [...p.members] })),
  blacklist: {
    enabled: false,
    blockAnonymous: false,
    numbers: ['+628129999000'],
  },
  sipTrunk: {
    providerName: 'TELKOM',
    gatewayIp: '172.24.8.1',
    transport: 'UDP',
    mediaEncryption: 'RTP',
    port: 5060,
    authId: '04113605100',
    status: 'Registered',
    restartingSecondsLeft: 0,
    msnEntries: INITIAL_MSN_ENTRIES.map((m) => ({ ...m })),
  },
  lastBackupTimestamp: '2026-12-07 06:00:00',
  icmpPingHistory: [],
  activeFaultLabel: null,

  basicInstall: { ...INITIAL_BASIC_INSTALL, errorLogs: [...INITIAL_BASIC_INSTALL.errorLogs] },
  cosSystem: { ...INITIAL_COS_SYSTEM },
  callForwardings: INITIAL_FORWARDINGS.map((f) => ({ ...f })),
  teams: INITIAL_TEAMS.map((t) => ({ ...t, members: [...t.members] })),
  mobileRules: INITIAL_MOBILE_RULES.map((m) => ({ ...m })),
  execSecRules: INITIAL_EXEC_SEC.map((e) => ({ ...e, secretaryExts: [...e.secretaryExts] })),
  ucdQueues: INITIAL_UCD_QUEUES.map((q) => ({ ...q, agents: q.agents.map((a) => ({ ...a })) })),
  attendantSettings: { ...INITIAL_ATTENDANT_SETTINGS },
  ucSmart: { ...INITIAL_UC_SMART, messages: [...INITIAL_UC_SMART.messages] },
  cloudServices: { ...INITIAL_CLOUD_SERVICES },
  licenseQuota: { ...INITIAL_LICENSE_QUOTA },
  backupSnapshots: [],
  multiNodeSyncStatus: 'Data in sync',

  phones: INITIAL_PHONES.map((p) => ({ ...p })),
  selectedPhoneId: 'phone-te',
  activeCalls: [],
  lastCallNotice: 'Sistem Unify OpenScape Business X8 siap digunakan.',

  blfTiles: INITIAL_BLF_TILES.map((b) => ({ ...b })),
  phonebook: INITIAL_PHONEBOOK.map((p) => ({ ...p })),
  callerLogs: [
    {
      id: 'log-seed-1',
      timestamp: '09:04:11',
      direction: 'Incoming',
      number: '+62411554900',
      name: 'PSTN Caller',
      target: '1100',
    },
  ],
  nightAnswerActive: false,

  billingLoggedIn: false,
  wbmActiveSection: 'home',
  billingActiveSection: 'personal-summary',
  cdrRecords: INITIAL_CDR.map((r) => ({ ...r })),
  trunkTraces: [],
  externalHandphoneCaller: '+628114400123',
  externalHandphoneDialedDid: '04113605100',

  telemetry: { ...DEFAULT_TELEMETRY },
  evaluations: {},

  // === Global UI ===
  setLanguage: (language) => set({ language }),
  setActiveModuleId: (activeModuleId) => set({ activeModuleId }),
  selectDevice: (deviceId, openLinkedTab = false) => {
    const dev = HARDWARE_DEVICES.find((d) => d.id === deviceId);
    set((s) => ({
      selectedDeviceId: deviceId,
      activeTab: openLinkedTab && dev?.linkedTab ? dev.linkedTab : s.activeTab,
      selectedPhoneId: dev?.linkedPhoneId ? dev.linkedPhoneId : s.selectedPhoneId,
    }));
  },
  setActiveTab: (activeTab) => set({ activeTab, showRightPanel: true }),
  setWbmActiveSection: (wbmActiveSection) => set({ wbmActiveSection }),
  setBillingActiveSection: (billingActiveSection) => set({ billingActiveSection }),
  toggleRightPanel: () => set((s) => ({ showRightPanel: !s.showRightPanel })),
  toggle3dLabels: () => set((s) => ({ show3dLabels: !s.show3dLabels })),
  togglePackets: () => set((s) => ({ packetsEnabled: !s.packetsEnabled })),
  toggleVrMode: () => set((s) => ({ vrMode: !s.vrMode })),
  setCameraPreset: (cameraPreset) =>
    set((s) => ({ cameraPreset, cameraRequestNonce: s.cameraRequestNonce + 1, vrMode: false })),
  toggleAudioMuted: () =>
    set((s) => {
      const next = !s.audioMuted;
      audioEngine.muted = next;
      if (next) audioEngine.stopTone();
      return { audioMuted: next };
    }),
  setShowWelcomeModal: (showWelcomeModal) => set({ showWelcomeModal }),
  startTour: () =>
    set((s) => {
      const st = TOUR_STEPS[0];
      return {
        showWelcomeModal: false,
        tourActive: true,
        tourStep: 0,
        vrMode: false,
        selectedDeviceId: st ? st.deviceId : s.selectedDeviceId,
        selectedPhoneId: st?.phoneId ?? s.selectedPhoneId,
        activeTab: st?.tab ?? s.activeTab,
        deviceFocusNonce: s.deviceFocusNonce + 1,
      };
    }),
  nextTourStep: () =>
    set((s) => {
      if (s.tourStep >= TOUR_STEPS.length - 1) {
        return { tourActive: false, tourStep: 0 };
      }
      const nextIdx = s.tourStep + 1;
      const st = TOUR_STEPS[nextIdx];
      return {
        tourStep: nextIdx,
        vrMode: false,
        selectedDeviceId: st ? st.deviceId : s.selectedDeviceId,
        selectedPhoneId: st?.phoneId ?? s.selectedPhoneId,
        activeTab: st?.tab ?? s.activeTab,
        deviceFocusNonce: s.deviceFocusNonce + 1,
      };
    }),
  prevTourStep: () =>
    set((s) => {
      const prevIdx = Math.max(0, s.tourStep - 1);
      const st = TOUR_STEPS[prevIdx];
      return {
        tourStep: prevIdx,
        vrMode: false,
        selectedDeviceId: st ? st.deviceId : s.selectedDeviceId,
        selectedPhoneId: st?.phoneId ?? s.selectedPhoneId,
        activeTab: st?.tab ?? s.activeTab,
        deviceFocusNonce: s.deviceFocusNonce + 1,
      };
    }),
  setTourStep: (step) =>
    set((s) => {
      const idx = Math.max(0, Math.min(TOUR_STEPS.length - 1, step));
      const st = TOUR_STEPS[idx];
      return {
        showWelcomeModal: false,
        tourActive: true,
        tourStep: idx,
        vrMode: false,
        selectedDeviceId: st ? st.deviceId : s.selectedDeviceId,
        selectedPhoneId: st?.phoneId ?? s.selectedPhoneId,
        activeTab: st?.tab ?? s.activeTab,
        deviceFocusNonce: s.deviceFocusNonce + 1,
      };
    }),
  endTour: () => set({ tourActive: false, tourStep: 0 }),
  setShowInfoModal: (showInfoModal) => set({ showInfoModal }),
  setShowReportModal: (showReportModal) => set({ showReportModal }),
  openSopSimulation: (slotId, phase) =>
    set((s) => {
      const targetSlot = slotId || s.sopSimulationSlotId || 'phone-new-1';
      return {
        sopSimulationOpen: true,
        sopSimulationSlotId: targetSlot,
        sopSimulationPhase: phase || 'wbm-extension',
        selectedPhoneId: targetSlot,
      };
    }),
  setSopSimulationPhase: (sopSimulationPhase) => set({ sopSimulationPhase }),
  closeSopSimulation: () => set({ sopSimulationOpen: false }),

  // === Power, Room Lighting & Cabling ===
  toggleRoomLight: (zone) =>
    set((s) => ({
      roomLights: { ...s.roomLights, [zone]: !s.roomLights[zone] },
    })),
  togglePower: (group) => {
    set((s) => {
      const nextPower = { ...s.power, [group]: !s.power[group] };
      // If PABX-DC or SIP-TRUNK powered off, drop affected active calls
      const nextCalls =
        !nextPower['PABX-DC'] || !nextPower['SW-ALL']
          ? []
          : s.activeCalls;
      return {
        power: nextPower,
        activeCalls: nextCalls,
        lastCallNotice: `${group} daya diubah ke ${nextPower[group] ? 'ON' : 'OFF'}.`,
      };
    });
  },
  setAllPower: (on) => {
    set({
      power: {
        'SIP-TRUNK': on,
        'PABX-EX': on,
        'PABX-DC': on,
        'PABX-CAB': on,
        'SW-ALL': on,
        'PC-ALL': on,
        'PHONE-ALL': on,
      },
      activeCalls: on ? get().activeCalls : [],
      lastCallNotice: on ? 'Seluruh perangkat laboratorium dinyalakan (ON).' : 'Seluruh daya perangkat dimatikan (All OFF).',
    });
  },
  connectCable: (fromPortId, toPortId, color, type) => {
    if (!fromPortId || !toPortId || fromPortId === toPortId) {
      return { ok: false, msg: 'Pilih dua port berbeda.' };
    }
    const devA = fromPortId.split(':')[0];
    const devB = toPortId.split(':')[0];
    if (devA === devB) {
      return { ok: false, msg: 'Tidak bisa menghubungkan port pada perangkat yang sama (loop).' };
    }
    const existing = get().cables.find(
      (c) =>
        c.fromPortId === fromPortId ||
        c.toPortId === fromPortId ||
        c.fromPortId === toPortId ||
        c.toPortId === toPortId
    );
    if (existing) {
      return { ok: false, msg: 'Salah satu port sudah terpakai kabel lain. Cabut terlebih dahulu.' };
    }
    const id = `c-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const newCable: CableConnection = { id, fromPortId, toPortId, color, type };
    set((s) => ({
      cables: [...s.cables, newCable],
      lastCallNotice: `Kabel dipasang: ${fromPortId} <-> ${toPortId}`,
    }));
    get().emitPacketPulse([id], '#22d3ee', 'Link Handshake / SIP Register');
    return { ok: true, msg: 'Kabel berhasil dipasang.' };
  },
  disconnectCable: (cableId) =>
    set((s) => ({
      cables: s.cables.filter((c) => c.id !== cableId),
      lastCallNotice: 'Kabel fisik dicabut.',
    })),
  disconnectAllCables: () =>
    set({
      cables: [],
      activeCalls: [],
      lastCallNotice: 'Seluruh kabel telah dicabut. Siap untuk perakitan manual.',
    }),
  autoWireModule: (moduleId) => {
    set({
      power: { ...DEFAULT_POWER },
      cables: STANDARD_SLD_CABLES.map((c) => ({ ...c })),
      lastCallNotice: `Auto-Wire Modul 0${moduleId} selesai — seluruh kabel Single Line Diagram terpasang.`,
    });
    const cableIds = STANDARD_SLD_CABLES.map((c) => c.id);
    get().emitPacketPulse(cableIds, '#22d3ee', 'Auto-Wire Registration Sync');
    audioEngine.playSuccessChime();
  },
  emitPacketPulse: (cableIds, color, label) => {
    if (!get().packetsEnabled || cableIds.length === 0) return;
    const pulse: PacketPulse = {
      id: `pkt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      cableIds,
      color,
      label,
      createdAt: Date.now(),
      durationMs: 3600,
    };
    set((s) => ({
      packetPulses: [...s.packetPulses.slice(-14), pulse],
    }));
  },
  tickSecond: () => {
    const s = get();
    const now = Date.now();
    // Prune expired pulses
    const activePulses = s.packetPulses.filter((p) => now - p.createdAt < p.durationMs);
    // Handle SIP trunk restart countdown
    let nextSipTrunk = s.sipTrunk;
    if (s.sipTrunk.status === 'Registering' && s.sipTrunk.restartingSecondsLeft > 0) {
      const rem = s.sipTrunk.restartingSecondsLeft - 1;
      nextSipTrunk = {
        ...s.sipTrunk,
        restartingSecondsLeft: rem,
        status: rem <= 0 ? 'Registered' : 'Registering',
      };
      if (rem <= 0) {
        const path = findCablePath('sip-trunk', 'pabx-dc', s.cables, s.power);
        if (path) {
          get().emitPacketPulse(path, '#22d3ee', 'SIP Trunk Re-Registered');
        }
      }
    }

    // Handle Attendant Transfer Recall, Call Forwarding After Timeout, and UCD Queue Auto-Dispatch
    let callsChanged = false;
    let notice: string | null = null;
    const newVoicemails: VoicemailEntry[] = [];
    const nextUcdQueues = s.ucdQueues.map((q) => ({ ...q }));
    let ucdChanged = false;
    let testedAdvanced = s.telemetry.testedAdvancedTelephony;

    const busyExtsNow = new Set(
      s.activeCalls
        .filter((c) => c.status === 'connected' || c.status === 'ringing')
        .flatMap((c) => [c.callerNumber, c.connectedExtension, ...c.targetExtensions].filter(Boolean) as string[])
    );

    const nextCalls: ActiveCall[] = [];
    for (const c of s.activeCalls) {
      // 1. Transfer Recall (12s unanswered)
      if (
        c.transferPendingTarget &&
        c.transferStartedAt &&
        c.status === 'ringing' &&
        now - c.transferStartedAt > 12000
      ) {
        callsChanged = true;
        notice = 'Recall: Panggilan transfer tidak dijawab, kembali ke Operator!';
        nextCalls.push({
          ...c,
          status: 'recall' as const,
          isAtAttendant: true,
          transferPendingTarget: undefined,
          transferStartedAt: undefined,
        });
        continue;
      }

      // 2. Call Forwarding After Timeout (No Answer)
      if (c.status === 'ringing' && !c.forwardedFrom && c.targetExtensions.length === 1) {
        const targetExt = c.targetExtensions[0];
        const fwdRule = s.callForwardings.find(
          (r) => r.enabled && r.extension === targetExt && r.onTimeoutTarget.trim() !== ''
        );
        if (fwdRule && now - c.startedAt >= fwdRule.timeoutSec * 1000) {
          callsChanged = true;
          testedAdvanced = true;
          if (fwdRule.onTimeoutTarget === 'Voicemail') {
            const ts = nowTimestamp();
            newVoicemails.push({
              id: `vm-${now}-${Math.random().toString(36).slice(2, 5)}`,
              forExt: targetExt,
              fromNumber: c.callerNumber,
              timestamp: ts.timestamp,
              durationSec: 12,
              note: `Auto-forwarded after ${fwdRule.timeoutSec}s timeout (${s.ucSmart.greetingText})`,
            });
            notice = `Call Forwarding Timeout (${fwdRule.timeoutSec}s): Panggilan ke ${targetExt} dialihkan ke UC Smart Voicemail.`;
            continue;
          } else {
            const destExtObj = s.extensions.find((e) => e.callno === fwdRule.onTimeoutTarget);
            notice = `Call Forwarding Timeout (${fwdRule.timeoutSec}s): ${targetExt} -> ${fwdRule.onTimeoutTarget}.`;
            nextCalls.push({
              ...c,
              calleeNumber: fwdRule.onTimeoutTarget,
              calleeName: destExtObj ? destExtObj.displayName : `Ext ${fwdRule.onTimeoutTarget}`,
              targetExtensions: [fwdRule.onTimeoutTarget],
              forwardedFrom: targetExt,
              startedAt: now,
              isAtAttendant: fwdRule.onTimeoutTarget === '1100',
            });
            continue;
          }
        }
      }

      // 3. UCD Queue Auto-Dispatch to idle logged-in agent
      if (c.status === 'queued' && c.ucdQueueNumber) {
        const qIdx = nextUcdQueues.findIndex((q) => q.number === c.ucdQueueNumber);
        if (qIdx >= 0) {
          const q = nextUcdQueues[qIdx];
          const loggedIn = q.agents.filter((a) => a.loggedIn && !busyExtsNow.has(a.ext));
          if (loggedIn.length > 0) {
            const chosen = loggedIn[q.roundRobinIndex % loggedIn.length];
            nextUcdQueues[qIdx] = {
              ...q,
              roundRobinIndex: (q.roundRobinIndex + 1) % Math.max(1, q.agents.length),
            };
            ucdChanged = true;
            callsChanged = true;
            testedAdvanced = true;
            busyExtsNow.add(chosen.ext);
            const extObj = s.extensions.find((e) => e.callno === chosen.ext);
            notice = `UCD Queue ${q.number}: Agen ${chosen.ext} tersedia — panggilan didistribusikan!`;
            nextCalls.push({
              ...c,
              status: 'ringing',
              calleeNumber: chosen.ext,
              calleeName: extObj ? extObj.displayName : `UCD Agent ${chosen.ext}`,
              targetExtensions: [chosen.ext],
              startedAt: now,
            });
            continue;
          }
        }
      }

      nextCalls.push(c);
    }

    const patch: Partial<PbxStoreState> = {
      uptimeSeconds: isDevicePowered('pabx-dc', s.power) ? s.uptimeSeconds + 1 : 0,
      packetPulses: activePulses,
      sipTrunk: nextSipTrunk,
    };
    if (callsChanged) patch.activeCalls = nextCalls;
    if (ucdChanged) patch.ucdQueues = nextUcdQueues;
    if (newVoicemails.length > 0) {
      patch.ucSmart = { ...s.ucSmart, messages: [...newVoicemails, ...s.ucSmart.messages] };
    }
    if (testedAdvanced !== s.telemetry.testedAdvancedTelephony) {
      patch.telemetry = { ...s.telemetry, testedAdvancedTelephony: testedAdvanced };
    }
    if (notice) patch.lastCallNotice = notice;
    set(patch);
  },

  // === WBM Auth ===
  wbmLogin: (username, password) => {
    const s = get();
    if (!isDevicePowered('pabx-dc', s.power) || !isDevicePowered('pc-maint', s.power)) {
      return { ok: false, msg: 'Koneksi ke https://172.16.10.10 gagal — periksa daya PABX-DC & PC Maintenance.' };
    }
    const path = findCablePath('pc-maint', 'pabx-dc', s.cables, s.power);
    if (!path) {
      return { ok: false, msg: 'Host 172.16.10.10 Unreachable — periksa kabel PC Maintenance -> SW Bandara -> PABX-DC.' };
    }
    const now = Date.now();
    if (s.wbmLockoutUntil && now < s.wbmLockoutUntil) {
      const mins = Math.ceil((s.wbmLockoutUntil - now) / 60000);
      return { ok: false, msg: `Akun terblokir sementara (${mins} menit tersisa). Gunakan Reset Lockout di mode lab.` };
    }
    const matched = s.wbmAccounts.find(
      (a) => a.username.toLowerCase() === username.trim().toLowerCase() && a.password === password
    );
    if (!matched) {
      const fails = s.wbmFailedAttempts + 1;
      let lockoutUntil = s.wbmLockoutUntil;
      let msg = `Username atau password salah (Percobaan ${fails}).`;
      if (fails >= 8) {
        lockoutUntil = now + 160 * 60 * 1000;
        msg = 'Salah password 8x berturut-turut! Akun diblokir selama 160 menit sesuai SOP Unify.';
      } else if (fails >= 3) {
        lockoutUntil = now + 5 * 60 * 1000;
        msg = 'Salah password 3x berturut-turut! Akun diblokir selama 5 menit sesuai SOP Unify.';
      }
      set({ wbmFailedAttempts: fails, wbmLockoutUntil: lockoutUntil });
      return { ok: false, msg };
    }

    get().emitPacketPulse(path, '#22d3ee', 'HTTPS WBM Session');
    const isNonExpertCreated =
      matched.role !== 'Expert' && matched.username !== '@fachrunhdyt';
    set((prev) => ({
      wbmSessionUser: matched,
      wbmFailedAttempts: 0,
      wbmLockoutUntil: null,
      telemetry: {
        ...prev.telemetry,
        testedRbacNonExpertLogin: prev.telemetry.testedRbacNonExpertLogin || isNonExpertCreated || matched.role !== 'Expert',
      },
    }));
    return { ok: true, msg: `Login berhasil sebagai ${matched.username} (${matched.role}).` };
  },
  wbmLogout: () => set({ wbmSessionUser: null }),
  resetWbmLockout: () => set({ wbmFailedAttempts: 0, wbmLockoutUntil: null }),
  createWbmAccount: (acc) => {
    const s = get();
    if (s.wbmSessionUser?.role !== 'Expert') {
      return { ok: false, msg: 'Akses ditolak: Hanya level Expert yang dapat membuat akun administrator.' };
    }
    if (!acc.username.trim() || !acc.password.trim()) {
      return { ok: false, msg: 'Username dan password wajib diisi.' };
    }
    if (s.wbmAccounts.some((a) => a.username.toLowerCase() === acc.username.trim().toLowerCase())) {
      return { ok: false, msg: 'Username sudah terdaftar.' };
    }
    const newAcc: WbmAccount = {
      ...acc,
      id: `acc-${Date.now()}`,
      createdAt: nowTimestamp().dateIso,
    };
    set({ wbmAccounts: [...s.wbmAccounts, newAcc] });
    return { ok: true, msg: `Akun ${newAcc.username} (${newAcc.role}) berhasil dibuat.` };
  },
  updateWbmAccount: (id, patch) => {
    const s = get();
    if (s.wbmSessionUser?.role !== 'Expert' && s.wbmSessionUser?.id !== id) {
      return { ok: false, msg: 'Akses ditolak: Hanya Expert yang dapat mengubah akun lain.' };
    }
    set({
      wbmAccounts: s.wbmAccounts.map((a) => (a.id === id ? { ...a, ...patch } : a)),
      wbmSessionUser: s.wbmSessionUser?.id === id ? { ...s.wbmSessionUser, ...patch } : s.wbmSessionUser,
    });
    return { ok: true, msg: 'Data akun administrator diperbarui.' };
  },
  deleteWbmAccount: (id) =>
    set((s) => ({
      wbmAccounts: s.wbmAccounts.filter((a) => a.id !== id || a.username === '@fachrunhdyt'),
    })),

  // === WBM Telephony ===
  upsertExtension: (ext) => {
    const s = get();
    if (!ext.callno.trim()) return { ok: false, msg: 'Nomor ekstensi (Callno) wajib diisi.' };
    if (ext.id) {
      set({
        extensions: s.extensions.map((e) => (e.id === ext.id ? { ...e, ...ext } : e)),
      });
      return { ok: true, msg: `Ekstensi ${ext.callno} diperbarui.` };
    }
    if (s.extensions.some((e) => e.callno === ext.callno.trim())) {
      return { ok: false, msg: `Nomor ekstensi ${ext.callno} sudah digunakan.` };
    }
    const created: PbxExtension = {
      ...ext,
      id: `ext-${Date.now()}`,
      keyProgramming: ext.keyProgramming.length
        ? ext.keyProgramming
        : [
            { keyIndex: 1, fn: 'None', value: '', label: 'Key 1' },
            { keyIndex: 2, fn: 'None', value: '', label: 'Key 2' },
          ],
    };
    set({ extensions: [...s.extensions, created] });
    return { ok: true, msg: `Ekstensi ${created.callno} (${created.type}) berhasil dibuat.` };
  },
  deleteExtension: (id) =>
    set((s) => ({
      extensions: s.extensions.filter((e) => e.id !== id),
    })),
  setExtensionLicense: (extId, licensed) => {
    const s = get();
    const target = s.extensions.find((e) => e.id === extId);
    if (!target) return { ok: false, msg: 'Ekstensi tidak ditemukan.' };
    if (licensed && !target.ipUserLicensed) {
      const usedIpLicenses = s.extensions.filter(
        (e) => (e.type === 'System Client' || e.type === 'SIP Client') && e.ipUserLicensed
      ).length;
      if (usedIpLicenses >= s.licenseQuota.maxIpUserLicenses) {
        return {
          ok: false,
          msg: `Kuota IP User License penuh (${usedIpLicenses}/${s.licenseQuota.maxIpUserLicenses})! Tambahkan lisensi di License Management.`,
        };
      }
    }
    set((prev) => ({
      extensions: prev.extensions.map((e) => (e.id === extId ? { ...e, ipUserLicensed: licensed } : e)),
      activeFaultLabel: licensed && prev.activeFaultLabel?.includes('License') ? null : prev.activeFaultLabel,
      multiNodeSyncStatus: 'Out of sync',
      lastCallNotice: `IP User License untuk ekstensi ${target.callno} diubah ke ${licensed ? 'AKTIF' : 'NONAKTIF'}.`,
    }));
    return {
      ok: true,
      msg: `IP User License Ext ${target.callno} ${licensed ? 'diaktifkan' : 'dinonaktifkan'}.`,
    };
  },
  resetExtLockCode: (extId) =>
    set((s) => ({
      extensions: s.extensions.map((e) => (e.id === extId ? { ...e, lockCode: '0000' } : e)),
      lastCallNotice: `Lock Code ekstensi ${s.extensions.find((e) => e.id === extId)?.callno || extId} di-reset ke 0000.`,
    })),
  updateKeyProgramming: (extId, slotIndex, fn, value, label) =>
    set((s) => ({
      extensions: s.extensions.map((e) => {
        if (e.id !== extId) return e;
        const slots = [...e.keyProgramming];
        const idx = slots.findIndex((k) => k.keyIndex === slotIndex);
        const updatedSlot = { keyIndex: slotIndex, fn, value, label: label || fn };
        if (idx >= 0) slots[idx] = updatedSlot;
        else slots.push(updatedSlot);
        return { ...e, keyProgramming: slots };
      }),
    })),
  upsertCallGroup: (cg) => {
    const s = get();
    if (!cg.number.trim()) return { ok: false, msg: 'Nomor Call Group wajib diisi.' };
    if (cg.id) {
      set({
        callGroups: s.callGroups.map((g) => (g.id === cg.id ? { ...g, ...cg } : g)),
      });
      return { ok: true, msg: `Call Group ${cg.number} diperbarui.` };
    }
    if (s.callGroups.some((g) => g.number === cg.number.trim())) {
      return { ok: false, msg: `Nomor grup ${cg.number} sudah ada.` };
    }
    set({
      callGroups: [...s.callGroups, { ...cg, id: `cg-${Date.now()}`, cyclicalPointer: 0 }],
    });
    return { ok: true, msg: `Call Group ${cg.number} (${cg.type}) dibuat.` };
  },
  deleteCallGroup: (id) =>
    set((s) => ({ callGroups: s.callGroups.filter((g) => g.id !== id) })),
  upsertPickupGroup: (pg) =>
    set((s) => {
      if (pg.id) {
        return { pickupGroups: s.pickupGroups.map((p) => (p.id === pg.id ? { ...p, ...pg } : p)) };
      }
      return { pickupGroups: [...s.pickupGroups, { ...pg, id: `pg-${Date.now()}` }] };
    }),
  deletePickupGroup: (id) =>
    set((s) => ({ pickupGroups: s.pickupGroups.filter((p) => p.id !== id) })),
  updateBlacklist: (patch) =>
    set((s) => ({ blacklist: { ...s.blacklist, ...patch } })),
  addBlacklistNumber: (num) => {
    const cleaned = num.trim();
    if (!cleaned) return;
    set((s) => ({
      blacklist: {
        ...s.blacklist,
        numbers: s.blacklist.numbers.includes(cleaned)
          ? s.blacklist.numbers
          : [...s.blacklist.numbers, cleaned],
      },
    }));
  },
  removeBlacklistNumber: (num) =>
    set((s) => ({
      blacklist: {
        ...s.blacklist,
        numbers: s.blacklist.numbers.filter((n) => n !== num),
      },
    })),
  updateSipTrunkSettings: (patch) =>
    set((s) => ({ sipTrunk: { ...s.sipTrunk, ...patch } })),
  upsertMsnEntry: (entry) => {
    const s = get();
    if (!entry.didNumber.trim() || !entry.targetExtension.trim()) {
      return { ok: false, msg: 'Nomor DID dan Ekstensi Tujuan wajib diisi.' };
    }
    let nextEntries: MsnEntry[];
    if (entry.id) {
      nextEntries = s.sipTrunk.msnEntries.map((m) =>
        m.id === entry.id
          ? { ...m, ...entry }
          : entry.defaultEntry
          ? { ...m, defaultEntry: false }
          : m
      );
    } else {
      const base = entry.defaultEntry
        ? s.sipTrunk.msnEntries.map((m) => ({ ...m, defaultEntry: false }))
        : [...s.sipTrunk.msnEntries];
      nextEntries = [...base, { ...entry, id: `msn-${Date.now()}` }];
    }
    // Enforce strictly 1 Default Entry if none checked
    if (!nextEntries.some((m) => m.defaultEntry) && nextEntries.length > 0) {
      nextEntries[0] = { ...nextEntries[0], defaultEntry: true };
    }
    set({ sipTrunk: { ...s.sipTrunk, msnEntries: nextEntries } });
    return { ok: true, msg: 'MSN Entry disimpan (Validasi: tepat 1 Default Entry).' };
  },
  deleteMsnEntry: (id) =>
    set((s) => {
      const next = s.sipTrunk.msnEntries.filter((m) => m.id !== id);
      if (next.length > 0 && !next.some((m) => m.defaultEntry)) {
        next[0] = { ...next[0], defaultEntry: true };
      }
      return { sipTrunk: { ...s.sipTrunk, msnEntries: next } };
    }),
  restartSipTrunk: (fastMode = false) => {
    const s = get();
    const path = findCablePath('sip-trunk', 'pabx-dc', s.cables, s.power);
    if (!path) {
      set({
        sipTrunk: { ...s.sipTrunk, status: 'Disconnected', restartingSecondsLeft: 0 },
        lastCallNotice: 'Restart SIP Trunk gagal: jalur kabel SIP Trunk ke PABX belum terhubung.',
      });
      return;
    }
    set((prev) => ({
      sipTrunk: {
        ...prev.sipTrunk,
        status: 'Registering',
        restartingSecondsLeft: fastMode ? 2 : 20,
      },
      telemetry: { ...prev.telemetry, restartedSipTrunk: true },
      lastCallNotice: fastMode
        ? 'Restart SIP Trunk (Mode Cepat Lab: 2 detik)...'
        : 'Restart SIP Trunk dimulai (Re-registering 20 detik)...',
    }));
    get().emitPacketPulse(path, '#f97316', 'SIP REGISTER (UDP 5060)');
  },
  runDataBackup: (label) => {
    const s = get();
    if (!isDevicePowered('pabx-dc', s.power)) {
      return { ok: false, msg: 'Backup gagal: PABX-DC dalam keadaan mati.' };
    }
    const ts = nowTimestamp().timestamp;
    const path = findCablePath('pc-maint', 'pabx-dc', s.cables, s.power);
    if (path) get().emitPacketPulse(path, '#22d3ee', 'SDHC Data Backup');
    audioEngine.playSuccessChime();
    const snap: BackupSnapshot = {
      id: `bkp-${Date.now()}`,
      timestamp: ts,
      label: label?.trim() || `SDHC Snapshot (${ts})`,
      extensions: s.extensions.map((e) => ({ ...e, keyProgramming: e.keyProgramming.map((k) => ({ ...k })) })),
      callGroups: s.callGroups.map((g) => ({ ...g, members: [...g.members] })),
      pickupGroups: s.pickupGroups.map((p) => ({ ...p, members: [...p.members] })),
      blacklist: { ...s.blacklist, numbers: [...s.blacklist.numbers] },
      sipTrunk: { ...s.sipTrunk, msnEntries: s.sipTrunk.msnEntries.map((m) => ({ ...m })) },
      callForwardings: s.callForwardings.map((f) => ({ ...f })),
      teams: s.teams.map((t) => ({ ...t, members: [...t.members] })),
      mobileRules: s.mobileRules.map((m) => ({ ...m })),
      execSecRules: s.execSecRules.map((r) => ({ ...r, secretaryExts: [...r.secretaryExts] })),
      ucdQueues: s.ucdQueues.map((q) => ({ ...q, agents: q.agents.map((a) => ({ ...a })) })),
    };
    const snapshotJson = JSON.stringify(snap, null, 2);
    set((prev) => ({
      lastBackupTimestamp: ts,
      backupSnapshots: [snap, ...prev.backupSnapshots.slice(0, 9)],
      telemetry: { ...prev.telemetry, completedDataBackup: true },
      lastCallNotice: `Data Backup ke SDHC Card berhasil (${snap.label}).`,
    }));
    return { ok: true, msg: `Backup konfigurasi ke SDHC selesai (${ts}).`, snapshotJson };
  },
  restoreBackupSnapshot: (snapshotId) => {
    const s = get();
    const snap = s.backupSnapshots.find((b) => b.id === snapshotId);
    if (!snap) return { ok: false, msg: 'Snapshot backup tidak ditemukan.' };
    const path = findCablePath('pc-maint', 'pabx-dc', s.cables, s.power);
    if (path) get().emitPacketPulse(path, '#22d3ee', 'SDHC Data Restore');
    audioEngine.playSuccessChime();
    set((prev) => ({
      extensions: snap.extensions.map((e) => ({ ...e, keyProgramming: e.keyProgramming.map((k) => ({ ...k })) })),
      callGroups: snap.callGroups.map((g) => ({ ...g, members: [...g.members] })),
      pickupGroups: snap.pickupGroups.map((p) => ({ ...p, members: [...p.members] })),
      blacklist: { ...snap.blacklist, numbers: [...snap.blacklist.numbers] },
      sipTrunk: { ...snap.sipTrunk, msnEntries: snap.sipTrunk.msnEntries.map((m) => ({ ...m })) },
      callForwardings: snap.callForwardings.map((f) => ({ ...f })),
      teams: snap.teams.map((t) => ({ ...t, members: [...t.members] })),
      mobileRules: snap.mobileRules.map((m) => ({ ...m })),
      execSecRules: snap.execSecRules.map((r) => ({ ...r, secretaryExts: [...r.secretaryExts] })),
      ucdQueues: snap.ucdQueues.map((q) => ({ ...q, agents: q.agents.map((a) => ({ ...a })) })),
      multiNodeSyncStatus: 'Out of sync',
      telemetry: { ...prev.telemetry, completedDataRestore: true },
      lastCallNotice: `Konfigurasi PABX berhasil dipulihkan dari "${snap.label}".`,
    }));
    return { ok: true, msg: `Restore dari "${snap.label}" berhasil.` };
  },
  importBackupJson: (jsonText) => {
    try {
      const parsed = JSON.parse(jsonText) as Partial<BackupSnapshot>;
      if (!Array.isArray(parsed.extensions) || !parsed.sipTrunk) {
        return { ok: false, msg: 'Format file backup JSON tidak valid (tidak ditemukan data extensions / sipTrunk).' };
      }
      const snap: BackupSnapshot = {
        id: `bkp-imp-${Date.now()}`,
        timestamp: parsed.timestamp || nowTimestamp().timestamp,
        label: parsed.label || `Imported Backup (${nowTimestamp().timestamp})`,
        extensions: parsed.extensions,
        callGroups: parsed.callGroups || get().callGroups,
        pickupGroups: parsed.pickupGroups || get().pickupGroups,
        blacklist: parsed.blacklist || get().blacklist,
        sipTrunk: parsed.sipTrunk,
        callForwardings: parsed.callForwardings || get().callForwardings,
        teams: parsed.teams || get().teams,
        mobileRules: parsed.mobileRules || get().mobileRules,
        execSecRules: parsed.execSecRules || get().execSecRules,
        ucdQueues: parsed.ucdQueues || get().ucdQueues,
      };
      set((prev) => ({ backupSnapshots: [snap, ...prev.backupSnapshots.slice(0, 9)] }));
      return get().restoreBackupSnapshot(snap.id);
    } catch {
      return { ok: false, msg: 'Gagal membaca file backup JSON — pastikan berkas tidak rusak.' };
    }
  },

  // === WBM Full Parity v1.1 Actions ===
  updateBasicInstall: (patch) =>
    set((s) => ({
      basicInstall: { ...s.basicInstall, ...patch },
      multiNodeSyncStatus: 'Out of sync',
      lastCallNotice: 'Pengaturan Basic Installation diperbarui.',
    })),
  clearSystemErrorLogs: () =>
    set((s) => ({
      basicInstall: { ...s.basicInstall, errorLogs: [] },
      lastCallNotice: 'System Error Log telah dibersihkan.',
    })),
  updateCosSystem: (patch) =>
    set((s) => ({
      cosSystem: { ...s.cosSystem, ...patch },
      lastCallNotice: 'Pengaturan Class of Service (COS) diperbarui.',
    })),
  upsertCallForwarding: (rule) =>
    set((s) => {
      if (rule.id) {
        return {
          callForwardings: s.callForwardings.map((r) => (r.id === rule.id ? { ...r, ...rule } : r)),
          lastCallNotice: `Call Forwarding Ext ${rule.extension} diperbarui.`,
        };
      }
      return {
        callForwardings: [...s.callForwardings, { ...rule, id: `cfw-${Date.now()}` }],
        lastCallNotice: `Call Forwarding Ext ${rule.extension} ditambahkan.`,
      };
    }),
  deleteCallForwarding: (id) =>
    set((s) => ({ callForwardings: s.callForwardings.filter((r) => r.id !== id) })),
  upsertTeam: (team) =>
    set((s) => {
      if (team.id) {
        return {
          teams: s.teams.map((t) => (t.id === team.id ? { ...t, ...team } : t)),
          lastCallNotice: `Team "${team.name}" diperbarui.`,
        };
      }
      return {
        teams: [...s.teams, { ...team, id: `team-${Date.now()}` }],
        lastCallNotice: `Team "${team.name}" (Main: ${team.mainStation}) ditambahkan.`,
      };
    }),
  deleteTeam: (id) =>
    set((s) => ({ teams: s.teams.filter((t) => t.id !== id) })),
  upsertMobileRule: (rule) =>
    set((s) => {
      if (rule.id) {
        return {
          mobileRules: s.mobileRules.map((m) => (m.id === rule.id ? { ...m, ...rule } : m)),
          lastCallNotice: `Mobile Integration Ext ${rule.extension} (${rule.mobileNumber}) diperbarui.`,
        };
      }
      return {
        mobileRules: [...s.mobileRules, { ...rule, id: `mob-${Date.now()}` }],
        lastCallNotice: `Mobile One-Number Ext ${rule.extension} <-> ${rule.mobileNumber} ditambahkan.`,
      };
    }),
  deleteMobileRule: (id) =>
    set((s) => ({ mobileRules: s.mobileRules.filter((m) => m.id !== id) })),
  upsertExecSec: (rule) =>
    set((s) => {
      if (rule.id) {
        return {
          execSecRules: s.execSecRules.map((r) => (r.id === rule.id ? { ...r, ...rule } : r)),
          lastCallNotice: `Aturan Executive/Secretary Ext ${rule.executiveExt} diperbarui.`,
        };
      }
      return {
        execSecRules: [...s.execSecRules, { ...rule, id: `es-${Date.now()}` }],
        lastCallNotice: `Aturan Executive/Secretary Ext ${rule.executiveExt} dibuat.`,
      };
    }),
  deleteExecSec: (id) =>
    set((s) => ({ execSecRules: s.execSecRules.filter((r) => r.id !== id) })),
  upsertUcdQueue: (q) =>
    set((s) => {
      if (q.id) {
        return {
          ucdQueues: s.ucdQueues.map((u) => (u.id === q.id ? { ...u, ...q } : u)),
          lastCallNotice: `UCD Queue ${q.number} (${q.name}) diperbarui.`,
        };
      }
      return {
        ucdQueues: [...s.ucdQueues, { ...q, id: `ucd-${Date.now()}`, roundRobinIndex: 0 }],
        lastCallNotice: `UCD Queue ${q.number} dibuat.`,
      };
    }),
  toggleUcdAgentLogin: (queueId, ext) =>
    set((s) => ({
      ucdQueues: s.ucdQueues.map((q) =>
        q.id === queueId
          ? {
              ...q,
              agents: q.agents.map((a) =>
                a.ext === ext ? { ...a, loggedIn: !a.loggedIn } : a
              ),
            }
          : q
      ),
      lastCallNotice: `Status Login Agen UCD Ext ${ext} diperbarui.`,
    })),
  updateAttendantSettings: (patch) =>
    set((s) => ({
      attendantSettings: { ...s.attendantSettings, ...patch },
      lastCallNotice: 'Pengaturan Attendant Console WBM diperbarui.',
    })),
  updateUcSmart: (patch) =>
    set((s) => ({
      ucSmart: { ...s.ucSmart, ...patch },
      lastCallNotice: 'Konfigurasi UC Smart / Voicemail diperbarui.',
    })),
  updateCloudServices: (patch) =>
    set((s) => ({
      cloudServices: { ...s.cloudServices, ...patch },
      lastCallNotice: 'Status layanan Cloud Services & Applications diperbarui.',
    })),
  activateLicenseQuota: (addIpQuota, lacKey) => {
    const qty = Math.max(1, Math.min(100, Math.round(addIpQuota)));
    audioEngine.playSuccessChime();
    set((s) => ({
      licenseQuota: {
        ...s.licenseQuota,
        maxIpUserLicenses: s.licenseQuota.maxIpUserLicenses + qty,
        lacKey: lacKey?.trim() || `OSBIZ-LAC-${Math.floor(100000 + Math.random() * 900000)}`,
      },
      lastCallNotice: `Lisensi IP User bertambah +${qty} (Total kuota: ${s.licenseQuota.maxIpUserLicenses + qty}).`,
    }));
    return { ok: true, msg: `Aktivasi LAC berhasil (+${qty} IP User License).` };
  },
  forceMultiNodeSync: () => {
    const s = get();
    const pEx = findCablePath('pabx-dc', 'pabx-ex', s.cables, s.power);
    const pCab = findCablePath('pabx-dc', 'pabx-cab', s.cables, s.power);
    if (!pEx || !pCab) {
      set({
        multiNodeSyncStatus: 'Out of sync',
        lastCallNotice: 'Multi-Node Sync gagal: Pastikan jalur kabel ke PABX-EX (172.16.20.11) & PABX-CAB (172.16.20.12) aktif.',
      });
      return { ok: false, msg: 'Backbone antar 3 node PABX belum terhubung lengkap (cek Switch Bandara).' };
    }
    get().emitPacketPulse([...pEx, ...pCab], '#22d3ee', 'Multi-Node Data Sync (EX <-> DC <-> CAB)');
    audioEngine.playSuccessChime();
    const ts = nowTimestamp().timestamp;
    set((prev) => ({
      multiNodeSyncStatus: 'Data in sync',
      telemetry: { ...prev.telemetry, verifiedMultiNodeSync: true },
      lastCallNotice: `Sinkronisasi 3 Node PABX (EX, DC, CAB) berhasil — Data in sync (${ts}).`,
    }));
    return { ok: true, msg: `Multi-Node Sync berhasil (3/3 node Data in sync pada ${ts}).` };
  },
  importStationProfiles: (profiles) => {
    let updated = 0;
    set((s) => ({
      extensions: s.extensions.map((e) => {
        const match = profiles.find((p) => p.callno.trim() === e.callno);
        if (!match) return e;
        updated += 1;
        return {
          ...e,
          profileName: match.profileName || e.profileName,
          cos: match.cos || e.cos,
        };
      }),
      lastCallNotice: `${updated} Station Profile berhasil diimpor dan diterapkan.`,
    }));
    return updated;
  },
  runIcmpPing: (targetIpRaw) => {
    const s = get();
    const targetIp = targetIpRaw.trim() || '172.24.8.1';
    const ts = nowTimestamp().timestamp;

    // Resolve target device by IP
    let targetDevId: string | null = null;
    let targetLabel = targetIp;
    if (targetIp === '172.24.8.1') {
      targetDevId = 'sip-trunk';
      targetLabel = 'SIP Trunk Gateway TELKOM (172.24.8.1)';
    } else if (targetIp === '172.24.8.2' || targetIp === '172.16.20.11') {
      targetDevId = 'pabx-ex';
      targetLabel = 'PABX Terminal Existing (172.16.20.11)';
    } else if (targetIp === '172.16.10.10') {
      targetDevId = 'pabx-dc';
      targetLabel = 'PABX DC Baru / Localhost (172.16.10.10)';
    } else if (targetIp === '172.16.20.12') {
      targetDevId = 'pabx-cab';
      targetLabel = 'PABX Kantor Cabang (172.16.20.12)';
    } else if (targetIp === '172.16.30.15') {
      targetDevId = 'pc-billing';
      targetLabel = 'PC Billing Server (172.16.30.15)';
    } else {
      const matchedPhone = s.phones.find((p) => p.ipAddress === targetIp);
      if (matchedPhone) {
        targetDevId = matchedPhone.deviceId;
        targetLabel = `${matchedPhone.name} (${targetIp})`;
      }
    }

    const path = targetDevId ? findCablePath('pabx-dc', targetDevId, s.cables, s.power) : null;
    const reachable = targetDevId === 'pabx-dc' ? isDevicePowered('pabx-dc', s.power) : !!path;
    const latency = targetDevId === 'pabx-dc' ? 0.3 : targetDevId === 'sip-trunk' ? 2.4 : 1.1;

    if (path && path.length > 0) {
      get().emitPacketPulse(path, '#22d3ee', `ICMP Echo -> ${targetIp}`);
    }

    const lines = reachable
      ? [
          `PING ${targetIp} (${targetIp}) 56(84) bytes of data.`,
          `64 bytes from ${targetIp}: icmp_seq=1 ttl=64 time=${latency.toFixed(1)} ms`,
          `64 bytes from ${targetIp}: icmp_seq=2 ttl=64 time=${(latency + 0.2).toFixed(1)} ms`,
          `64 bytes from ${targetIp}: icmp_seq=3 ttl=64 time=${(latency + 0.1).toFixed(1)} ms`,
          `64 bytes from ${targetIp}: icmp_seq=4 ttl=64 time=${latency.toFixed(1)} ms`,
          `--- ${targetIp} ping statistics ---`,
          `4 packets transmitted, 4 received, 0% packet loss, rtt avg = ${(latency + 0.1).toFixed(1)} ms`,
        ]
      : [
          `PING ${targetIp} (${targetIp}) 56(84) bytes of data.`,
          `From 172.16.10.10 icmp_seq=1 Destination Host Unreachable`,
          `From 172.16.10.10 icmp_seq=2 Request timed out`,
          `From 172.16.10.10 icmp_seq=3 Request timed out`,
          `From 172.16.10.10 icmp_seq=4 Request timed out`,
          `--- ${targetIp} ping statistics ---`,
          `4 packets transmitted, 0 received, 100% packet loss — Periksa kabel fisik & daya perangkat!`,
        ];

    const result: IcmpPingResult = {
      id: `ping-${Date.now()}`,
      targetIp,
      targetLabel,
      reachable,
      latencyMs: reachable ? latency : 0,
      lines,
      timestamp: ts,
    };

    set((prev) => ({
      icmpPingHistory: [result, ...prev.icmpPingHistory.slice(0, 7)],
      telemetry: {
        ...prev.telemetry,
        testedIcmpPing: prev.telemetry.testedIcmpPing || (targetIp === '172.24.8.1' && reachable),
      },
      lastCallNotice: reachable
        ? `ICMP Ping ke ${targetIp} SUKSES (0% loss, ${latency} ms).`
        : `ICMP Ping ke ${targetIp} GAGAL (100% packet loss) — indikasi gangguan jalur SIP Trunk / jaringan!`,
    }));

    return result;
  },
  injectMaintenanceFault: (fault) => {
    if (fault === 'license') {
      set((s) => ({
        extensions: s.extensions.map((e) => (e.callno === '1111' ? { ...e, ipUserLicensed: false } : e)),
        activeFaultLabel: 'SOP Gangguan #1: IP User License Ext 1111 (Elban) Dicabut (Tidak bisa panggilan keluar)',
        lastCallNotice: 'Simulasi Gangguan SOP 03/2024: License IP User Ext 1111 dinonaktifkan! Cek WBM -> License Management -> IP User.',
      }));
    } else if (fault === 'cos') {
      set((s) => ({
        extensions: s.extensions.map((e) => (e.callno === '1111' ? { ...e, cos: 'Internal' } : e)),
        activeFaultLabel: 'SOP Gangguan #2: COS Ext 1111 (Elban) Terkunci ke Internal (Gagal Outgoing)',
        lastCallNotice: 'Simulasi Gangguan SOP 03/2024: COS Ext 1111 diubah ke Internal! Cek WBM -> Setup -> IP Telephones.',
      }));
    } else if (fault === 'sip-cable') {
      set((s) => ({
        cables: s.cables.filter((c) => c.id !== 'c-sip-arteri'),
        sipTrunk: { ...s.sipTrunk, status: 'Disconnected', restartingSecondsLeft: 0 },
        activeFaultLabel: 'SOP Gangguan #3: Line SIP Trunk Telkom Down (Kabel Uplink Terputus)',
        lastCallNotice: 'Simulasi Gangguan SOP 03/2024: Kabel SIP Trunk Telkom terputus! Uji via Expert mode -> IP Diagnostic -> Ping 172.24.8.1.',
      }));
    } else if (fault === 'poe-switch') {
      set((s) => ({
        power: { ...s.power, 'SW-ALL': false },
        activeCalls: [],
        activeFaultLabel: 'SOP Gangguan #4: Switch PoE Down (Seluruh IP Phone Mati)',
        lastCallNotice: 'Simulasi Gangguan SOP 03/2024: Switch Bandara PoE dimatikan! Seluruh pesawat IP Phone tidak bisa digunakan.',
      }));
    }
    audioEngine.playRejectedTone();
  },

  // === Phone Emulator ===
  selectPhone: (selectedPhoneId) => set({ selectedPhoneId }),
  unlockPhoneAdmin: (phoneId, pin) => {
    if (pin !== 'fachrunhdyt') return false;
    set((s) => ({
      phones: s.phones.map((p) =>
        p.id === phoneId ? { ...p, adminUnlocked: true, adminMenuPath: ['Admin'] } : p
      ),
      telemetry: { ...s.telemetry, unlockedPhoneAdminMenu: true },
    }));
    audioEngine.playSuccessChime();
    return true;
  },
  lockPhoneAdmin: (phoneId) =>
    set((s) => ({
      phones: s.phones.map((p) =>
        p.id === phoneId ? { ...p, adminUnlocked: false, adminMenuPath: [] } : p
      ),
    })),
  updatePhoneConfig: (phoneId, patch) => {
    set((s) => ({
      phones: s.phones.map((p) => (p.id === phoneId ? { ...p, ...patch } : p)),
    }));
    const ph = get().phones.find((p) => p.id === phoneId);
    if (ph) {
      const path = findCablePath(ph.deviceId, 'pabx-dc', get().cables, get().power);
      if (path) {
        get().emitPacketPulse(path, '#22d3ee', `SIP Register ${ph.subscriberNumber}`);
      }
    }
  },
  pressPhoneDigit: (phoneId, digit) => {
    audioEngine.playDtmf(digit);
    set((s) => ({
      phones: s.phones.map((p) =>
        p.id === phoneId ? { ...p, dialBuffer: (p.dialBuffer + digit).slice(0, 16) } : p
      ),
    }));
  },
  togglePhoneOffHook: (phoneId) => {
    const s = get();
    const ph = s.phones.find((p) => p.id === phoneId);
    if (!ph) return;
    const reg = isPhoneRegistered(ph, s);
    if (!ph.offHook) {
      if (reg.registered) audioEngine.playDialTone();
      else audioEngine.playRejectedTone();
      set({
        phones: s.phones.map((p) =>
          p.id === phoneId
            ? { ...p, offHook: true, dialBuffer: '', lcdMessage: reg.registered ? 'Dial Number...' : reg.reason }
            : p
        ),
      });
    } else {
      get().hangupOnPhone(phoneId);
    }
  },
  dialFromPhone: (phoneId, numberOverride) => {
    const s = get();
    const ph = s.phones.find((p) => p.id === phoneId);
    if (!ph) return;
    const targetNum = (numberOverride ?? ph.dialBuffer).trim();
    if (!targetNum) return;

    const reg = isPhoneRegistered(ph, s);
    if (!reg.registered) {
      audioEngine.playRejectedTone();
      set({ lastCallNotice: `Panggilan gagal dari ${ph.name}: ${reg.reason}` });
      return;
    }

    const callerExt = s.extensions.find((e) => e.callno === ph.subscriberNumber);
    if (!callerExt) return;

    // 0. Emergency Number Bypass (112, 110, 113, 118) — bypasses COS & License
    if (s.cosSystem.emergencyNumbers.includes(targetNum)) {
      const path1 = findCablePath(ph.deviceId, 'pabx-dc', s.cables, s.power) || [];
      const path2 = findCablePath('pabx-dc', 'sip-trunk', s.cables, s.power) || [];
      get().emitPacketPulse([...path1, ...path2], '#ef4444', `EMERGENCY ${targetNum}`);
      audioEngine.playRingback();
      const call: ActiveCall = {
        id: `call-${Date.now()}`,
        callerNumber: callerExt.callno,
        callerName: callerExt.displayName,
        calleeNumber: targetNum,
        calleeName: `Emergency Services (${targetNum})`,
        targetExtensions: [],
        connectedExtension: callerExt.callno,
        type: 'external-out',
        status: 'connected',
        startedAt: Date.now(),
        answeredAt: Date.now(),
        isAtAttendant: false,
        originRoute: 'sip-trunk',
      };
      set((prev) => ({
        activeCalls: [...prev.activeCalls, call],
        phones: prev.phones.map((p) =>
          p.id === phoneId ? { ...p, offHook: true, lcdMessage: `EMERGENCY ${targetNum}` } : p
        ),
        lastCallNotice: `Panggilan Darurat ${targetNum} dari ${callerExt.callno} lolos bypass COS & License.`,
      }));
      return;
    }

    // 0b. COS "Only Incoming" blocks all outgoing calls
    if (callerExt.cos === 'Only Incoming') {
      audioEngine.playRejectedTone();
      set((prev) => ({
        lastCallNotice: `Ditolak COS! Ekstensi ${callerExt.callno} berstatus "Only Incoming" — tidak boleh menelepon keluar.`,
        phones: prev.phones.map((p) =>
          p.id === phoneId ? { ...p, lcdMessage: 'COS: Only Incoming' } : p
        ),
      }));
      return;
    }

    // Team Outbound Caller ID Masking (if caller belongs to an enabled Team)
    const callerTeam = s.teams.find(
      (t) => t.enabled && (t.outboundMasking ?? true) && t.members.includes(callerExt.callno)
    );
    const effectiveCallerNum = callerTeam ? callerTeam.mainStation : callerExt.callno;
    const effectiveCallerName = callerTeam
      ? `${callerTeam.name} (${callerExt.callno})`
      : callerExt.displayName;

    // 1. Check Outbound External (Prefix from BasicInstall, default '9')
    const outPrefix = s.basicInstall.dialOutPrefix || '9';
    if (targetNum.startsWith(outPrefix) && targetNum.length >= 6) {
      // SOP Pemeliharaan 03/SOP/IPABX/2024: Cek IP User License terlebih dahulu
      if (!callerExt.ipUserLicensed && ph.hardwareType !== 'ANALOG') {
        audioEngine.playRejectedTone();
        const ts = nowTimestamp();
        set((prev) => ({
          lastCallNotice: `Ditolak License! Ekstensi ${callerExt.callno} tidak memiliki IP User License (SOP 03/2024). Aktifkan di WBM -> License Management -> IP User.`,
          cdrRecords: [
            {
              id: `cdr-${Date.now()}`,
              ...ts,
              caller: effectiveCallerNum,
              callerName: effectiveCallerName,
              callee: targetNum,
              calleeName: 'External (No License)',
              durationSec: 0,
              callCategory: 'Local',
              costIdr: 0,
              status: 'Rejected (No License)',
            },
            ...prev.cdrRecords,
          ],
          phones: prev.phones.map((p) =>
            p.id === phoneId ? { ...p, lcdMessage: 'No IP User License!' } : p
          ),
        }));
        return;
      }

      const cosCheck = classifyOutboundCos(targetNum);
      const extRank = COS_RANK[callerExt.cos];
      if (extRank < cosCheck.requiredRank) {
        audioEngine.playRejectedTone();
        const ts = nowTimestamp();
        set((prev) => ({
          lastCallNotice: `Ditolak COS! Ekstensi ${callerExt.callno} (COS: ${callerExt.cos}) tidak diizinkan panggilan ${cosCheck.category}.`,
          cdrRecords: [
            {
              id: `cdr-${Date.now()}`,
              ...ts,
              caller: effectiveCallerNum,
              callerName: effectiveCallerName,
              callee: targetNum,
              calleeName: `External (${cosCheck.category})`,
              durationSec: 0,
              callCategory: cosCheck.category,
              costIdr: 0,
              status: 'Rejected (COS)',
            },
            ...prev.cdrRecords,
          ],
          phones: prev.phones.map((p) =>
            p.id === phoneId ? { ...p, lcdMessage: `COS Blocked (${callerExt.cos})` } : p
          ),
        }));
        return;
      }

      if (!isSipTrunkLinkOperational(s)) {
        audioEngine.playBusyTone();
        set({ lastCallNotice: 'Panggilan keluar gagal: SIP Trunk TELKOM tidak terhubung / belum Registered.' });
        return;
      }

      const path1 = findCablePath(ph.deviceId, 'pabx-dc', s.cables, s.power) || [];
      const path2 = findCablePath('pabx-dc', 'sip-trunk', s.cables, s.power) || [];
      get().emitPacketPulse([...path1, ...path2], '#f97316', `Outbound SIP: ${targetNum}`);
      audioEngine.playRingback();

      const call: ActiveCall = {
        id: `call-${Date.now()}`,
        callerNumber: effectiveCallerNum,
        callerName: effectiveCallerName,
        calleeNumber: targetNum,
        calleeName: `PSTN ${targetNum.slice(outPrefix.length)}`,
        targetExtensions: [],
        connectedExtension: callerExt.callno,
        type: 'external-out',
        status: 'connected',
        startedAt: Date.now(),
        answeredAt: Date.now(),
        isAtAttendant: false,
        originRoute: 'sip-trunk',
      };
      set((prev) => ({
        activeCalls: [...prev.activeCalls, call],
        phones: prev.phones.map((p) =>
          p.id === phoneId ? { ...p, offHook: true, lcdMessage: `Connected: ${targetNum}` } : p
        ),
        lastCallNotice: `Panggilan eksternal DOD (${cosCheck.category}) dari ${effectiveCallerNum} ke ${targetNum} tersambung via SIP Trunk TELKOM.`,
      }));
      return;
    }

    const busyExts = new Set(
      s.activeCalls
        .filter((c) => c.status === 'connected' || c.status === 'ringing')
        .flatMap((c) => [c.callerNumber, c.connectedExtension, ...c.targetExtensions].filter(Boolean) as string[])
    );

    // 1b. Check UCD Queue (e.g. 2000)
    const ucdQueue = s.ucdQueues.find((q) => (q.enabled ?? true) && q.number === targetNum);
    if (ucdQueue) {
      const loggedInAgents = ucdQueue.agents.filter((a) => a.loggedIn);
      const idleAgents = loggedInAgents.filter(
        (a) => !busyExts.has(a.ext) && a.ext !== callerExt.callno
      );
      const p1 = findCablePath(ph.deviceId, 'pabx-dc', s.cables, s.power) || [];

      if (idleAgents.length > 0) {
        const chosen = idleAgents[ucdQueue.roundRobinIndex % idleAgents.length];
        const nextRr = (ucdQueue.roundRobinIndex + 1) % Math.max(1, ucdQueue.agents.length);
        const destDev = getDeviceIdForExtension(chosen.ext, s.phones);
        const p2 = findCablePath('pabx-dc', destDev, s.cables, s.power) || [];
        get().emitPacketPulse([...p1, ...p2], '#a855f7', `UCD ${ucdQueue.number} -> Agent ${chosen.ext}`);
        audioEngine.playRingingBell();
        const extObj = s.extensions.find((e) => e.callno === chosen.ext);
        const call: ActiveCall = {
          id: `call-${Date.now()}`,
          callerNumber: effectiveCallerNum,
          callerName: effectiveCallerName,
          calleeNumber: chosen.ext,
          calleeName: extObj ? `${extObj.displayName} (UCD ${ucdQueue.number})` : `UCD Agent ${chosen.ext}`,
          targetExtensions: [chosen.ext],
          type: 'ucd',
          status: 'ringing',
          startedAt: Date.now(),
          isAtAttendant: chosen.ext === '1100',
          originRoute: 'internal',
          ucdQueueNumber: ucdQueue.number,
        };
        set((prev) => ({
          activeCalls: [...prev.activeCalls, call],
          ucdQueues: prev.ucdQueues.map((q) => (q.id === ucdQueue.id ? { ...q, roundRobinIndex: nextRr } : q)),
          telemetry: { ...prev.telemetry, testedAdvancedTelephony: true },
          phones: prev.phones.map((p) =>
            p.id === phoneId ? { ...p, offHook: true, lcdMessage: `UCD ${ucdQueue.number} -> ${chosen.ext}` } : p
          ),
          lastCallNotice: `UCD Queue ${ucdQueue.number} (${ucdQueue.name}) mendistribusikan panggilan ke Agen ${chosen.ext}.`,
        }));
        return;
      }

      // All agents busy/logged out -> Place call in UCD Waiting Queue (MOH)
      get().emitPacketPulse(p1, '#a855f7', `UCD ${ucdQueue.number} Queued (MOH)`);
      audioEngine.playRingback();
      const call: ActiveCall = {
        id: `call-${Date.now()}`,
        callerNumber: effectiveCallerNum,
        callerName: effectiveCallerName,
        calleeNumber: ucdQueue.number,
        calleeName: `${ucdQueue.name} (Waiting Queue)`,
        targetExtensions: [],
        type: 'ucd',
        status: 'queued',
        startedAt: Date.now(),
        isAtAttendant: false,
        originRoute: 'internal',
        ucdQueueNumber: ucdQueue.number,
      };
      set((prev) => ({
        activeCalls: [...prev.activeCalls, call],
        telemetry: { ...prev.telemetry, testedAdvancedTelephony: true },
        phones: prev.phones.map((p) =>
          p.id === phoneId ? { ...p, offHook: true, lcdMessage: `Queued UCD ${ucdQueue.number} (MOH)` } : p
        ),
        lastCallNotice: `UCD Queue ${ucdQueue.number}: Semua agen sibuk/logout — penelepon masuk antrean (Music on Hold).`,
      }));
      return;
    }

    // 2. Check Call Group
    const group = s.callGroups.find((g) => g.number === targetNum);
    if (group && group.members.length > 0) {
      const idleMembers = group.members.filter((m) => !busyExts.has(m) && m !== callerExt.callno);
      if (idleMembers.length === 0) {
        audioEngine.playBusyTone();
        set({ lastCallNotice: `Call Group ${group.number} (${group.name}) sedang sibuk semua.` });
        return;
      }

      let targets: string[] = [];
      let nextPointer = group.cyclicalPointer;
      if (group.type === 'Group') {
        targets = idleMembers;
      } else if (group.type === 'Linear Hunt Group') {
        targets = [idleMembers[0]];
      } else {
        for (let offset = 0; offset < group.members.length; offset++) {
          const idx = (group.cyclicalPointer + offset) % group.members.length;
          const cand = group.members[idx];
          if (idleMembers.includes(cand)) {
            targets = [cand];
            nextPointer = (idx + 1) % group.members.length;
            break;
          }
        }
      }

      const pulseCables: string[] = [];
      const srcPath = findCablePath(ph.deviceId, 'pabx-dc', s.cables, s.power) || [];
      pulseCables.push(...srcPath);
      targets.forEach((tExt) => {
        const devId = getDeviceIdForExtension(tExt, s.phones);
        const p = findCablePath('pabx-dc', devId, s.cables, s.power);
        if (p) pulseCables.push(...p);
      });
      get().emitPacketPulse(pulseCables, '#facc15', `Call Group ${group.number} (${group.type})`);
      audioEngine.playRingingBell();

      const call: ActiveCall = {
        id: `call-${Date.now()}`,
        callerNumber: effectiveCallerNum,
        callerName: effectiveCallerName,
        calleeNumber: group.number,
        calleeName: `${group.name} (${group.type})`,
        targetExtensions: targets,
        type: 'group',
        status: 'ringing',
        startedAt: Date.now(),
        isAtAttendant: targets.includes('1100'),
        originRoute: 'internal',
      };
      set((prev) => ({
        activeCalls: [...prev.activeCalls, call],
        callGroups: prev.callGroups.map((g) => (g.id === group.id ? { ...g, cyclicalPointer: nextPointer } : g)),
        telemetry: { ...prev.telemetry, testedCallGroupCall: true },
        phones: prev.phones.map((p) =>
          p.id === phoneId ? { ...p, offHook: true, lcdMessage: `Calling Group ${group.number}...` } : p
        ),
        lastCallNotice: `Call Group ${group.number} [${group.type}] berdering pada: ${targets.join(', ')}.`,
      }));
      return;
    }

    // 3. Internal Extension-to-Extension (with Exec/Sec Screening, Team Parallel, Call Forwarding On Busy, Mobile One Number)
    const targetExt = s.extensions.find((e) => e.callno === targetNum);
    if (!targetExt || targetExt.callno === callerExt.callno) {
      audioEngine.playBusyTone();
      set({ lastCallNotice: `Nomor ${targetNum} tidak ditemukan di tabel ekstensi PABX.` });
      return;
    }

    // 3a. Executive / Secretary Screening
    const execRule = s.execSecRules.find(
      (r) =>
        r.screeningEnabled &&
        r.executiveExt === targetExt.callno &&
        !r.secretaryExts.includes(callerExt.callno) &&
        r.secretaryExts.length > 0
    );
    if (execRule) {
      const secTargets = execRule.secretaryExts;
      const p1 = findCablePath(ph.deviceId, 'pabx-dc', s.cables, s.power) || [];
      const secDev = getDeviceIdForExtension(secTargets[0], s.phones);
      const p2 = findCablePath('pabx-dc', secDev, s.cables, s.power) || [];
      get().emitPacketPulse([...p1, ...p2], '#a855f7', `Exec/Sec Screening -> ${secTargets.join(',')}`);
      audioEngine.playRingingBell();
      const call: ActiveCall = {
        id: `call-${Date.now()}`,
        callerNumber: effectiveCallerNum,
        callerName: effectiveCallerName,
        calleeNumber: secTargets[0],
        calleeName: `Secretary for ${targetExt.displayName}`,
        targetExtensions: secTargets,
        type: 'internal',
        status: 'ringing',
        startedAt: Date.now(),
        isAtAttendant: secTargets.includes('1100'),
        originRoute: 'internal',
        screenedFor: targetExt.callno,
      };
      set((prev) => ({
        activeCalls: [...prev.activeCalls, call],
        telemetry: { ...prev.telemetry, testedAdvancedTelephony: true },
        phones: prev.phones.map((p) =>
          p.id === phoneId ? { ...p, offHook: true, lcdMessage: `Screened -> Sec ${secTargets[0]}` } : p
        ),
        lastCallNotice: `Executive/Secretary Screening: Panggilan ke ${targetExt.callno} (${targetExt.displayName}) dialihkan ke Sekretaris ${secTargets.join(', ')}.`,
      }));
      return;
    }

    // 3b. Team Parallel Ringing (if dialing mainStation of an enabled Team)
    const targetTeam = s.teams.find(
      (t) => t.enabled && t.mainStation === targetExt.callno && t.members.length > 0
    );
    if (targetTeam) {
      const ringSet = Array.from(new Set([targetTeam.mainStation, ...targetTeam.members])).filter(
        (m) => m !== callerExt.callno
      );
      const pulseCables: string[] = [...(findCablePath(ph.deviceId, 'pabx-dc', s.cables, s.power) || [])];
      ringSet.forEach((m) => {
        const d = getDeviceIdForExtension(m, s.phones);
        const p = findCablePath('pabx-dc', d, s.cables, s.power);
        if (p) pulseCables.push(...p);
      });
      get().emitPacketPulse(pulseCables, '#22d3ee', `Team ${targetTeam.name}: ${ringSet.join(',')}`);
      audioEngine.playRingingBell();
      const call: ActiveCall = {
        id: `call-${Date.now()}`,
        callerNumber: effectiveCallerNum,
        callerName: effectiveCallerName,
        calleeNumber: targetTeam.mainStation,
        calleeName: `Team ${targetTeam.name}`,
        targetExtensions: ringSet,
        type: 'team',
        status: 'ringing',
        startedAt: Date.now(),
        isAtAttendant: ringSet.includes('1100'),
        originRoute: 'internal',
      };
      set((prev) => ({
        activeCalls: [...prev.activeCalls, call],
        telemetry: { ...prev.telemetry, testedAdvancedTelephony: true },
        phones: prev.phones.map((p) =>
          p.id === phoneId ? { ...p, offHook: true, lcdMessage: `Team Ring ${targetTeam.mainStation}` } : p
        ),
        lastCallNotice: `Team "${targetTeam.name}" berdering paralel pada ekstensi: ${ringSet.join(', ')}.`,
      }));
      return;
    }

    // 3c. Call Forwarding On Busy (if target is currently busy)
    if (busyExts.has(targetExt.callno)) {
      const cfwBusy = s.callForwardings.find(
        (r) => r.enabled && r.extension === targetExt.callno && r.onBusyTarget.trim() !== ''
      );
      if (cfwBusy) {
        if (cfwBusy.onBusyTarget === 'Voicemail') {
          const ts = nowTimestamp();
          const vm: VoicemailEntry = {
            id: `vm-${Date.now()}`,
            forExt: targetExt.callno,
            fromNumber: effectiveCallerNum,
            timestamp: ts.timestamp,
            durationSec: 10,
            note: `Forwarded On Busy (${s.ucSmart.greetingText})`,
          };
          audioEngine.playSuccessChime();
          set((prev) => ({
            ucSmart: { ...prev.ucSmart, messages: [vm, ...prev.ucSmart.messages] },
            telemetry: { ...prev.telemetry, testedAdvancedTelephony: true },
            lastCallNotice: `Call Forwarding On Busy: Ext ${targetExt.callno} sibuk -> masuk UC Smart Voicemail.`,
          }));
          return;
        }
        const fwdDest = s.extensions.find((e) => e.callno === cfwBusy.onBusyTarget);
        if (fwdDest) {
          const p1 = findCablePath(ph.deviceId, 'pabx-dc', s.cables, s.power) || [];
          const p2 = findCablePath('pabx-dc', getDeviceIdForExtension(fwdDest.callno, s.phones), s.cables, s.power) || [];
          get().emitPacketPulse([...p1, ...p2], '#facc15', `CFW Busy ${targetExt.callno} -> ${fwdDest.callno}`);
          audioEngine.playRingingBell();
          const call: ActiveCall = {
            id: `call-${Date.now()}`,
            callerNumber: effectiveCallerNum,
            callerName: effectiveCallerName,
            calleeNumber: fwdDest.callno,
            calleeName: `${fwdDest.displayName} (CFW from ${targetExt.callno})`,
            targetExtensions: [fwdDest.callno],
            type: 'internal',
            status: 'ringing',
            startedAt: Date.now(),
            isAtAttendant: fwdDest.callno === '1100',
            originRoute: 'internal',
            forwardedFrom: targetExt.callno,
          };
          set((prev) => ({
            activeCalls: [...prev.activeCalls, call],
            telemetry: { ...prev.telemetry, testedAdvancedTelephony: true },
            phones: prev.phones.map((p) =>
              p.id === phoneId ? { ...p, offHook: true, lcdMessage: `CFW -> ${fwdDest.callno}` } : p
            ),
            lastCallNotice: `Call Forwarding On Busy: Ext ${targetExt.callno} sibuk -> dialihkan ke ${fwdDest.callno}.`,
          }));
          return;
        }
      }
    }

    const targetDevId = getDeviceIdForExtension(targetExt.callno, s.phones);
    const targetPhone = s.phones.find((p) => p.subscriberNumber === targetExt.callno);
    const mobRule = s.mobileRules.find((m) => m.enabled && m.extension === targetExt.callno);
    if (targetPhone && !isPhoneRegistered(targetPhone, s).registered && !mobRule) {
      audioEngine.playBusyTone();
      set({ lastCallNotice: `Ekstensi tujuan ${targetExt.callno} tidak terdaftar / offline.` });
      return;
    }

    const p1 = findCablePath(ph.deviceId, 'pabx-dc', s.cables, s.power) || [];
    const p2 = findCablePath('pabx-dc', targetDevId, s.cables, s.power) || [];
    get().emitPacketPulse(
      [...p1, ...p2],
      '#10b981',
      mobRule
        ? `One Number ${callerExt.callno} -> ${targetExt.callno} + ${mobRule.mobileNumber}`
        : `Internal Call ${callerExt.callno} -> ${targetExt.callno}`
    );
    audioEngine.playRingback();

    const call: ActiveCall = {
      id: `call-${Date.now()}`,
      callerNumber: effectiveCallerNum,
      callerName: effectiveCallerName,
      calleeNumber: targetExt.callno,
      calleeName: targetExt.displayName,
      targetExtensions: [targetExt.callno],
      type: 'internal',
      status: 'ringing',
      startedAt: Date.now(),
      isAtAttendant: targetExt.callno === '1100',
      originRoute: 'internal',
      mobileRingingNumber: mobRule ? mobRule.mobileNumber : undefined,
    };

    set((prev) => ({
      activeCalls: [...prev.activeCalls, call],
      ...(mobRule ? { telemetry: { ...prev.telemetry, testedAdvancedTelephony: true } } : {}),
      phones: prev.phones.map((p) =>
        p.id === phoneId ? { ...p, offHook: true, lcdMessage: `Ringing ${targetExt.callno}...` } : p
      ),
      callerLogs:
        targetExt.callno === '1100'
          ? [
              {
                id: `log-${Date.now()}`,
                timestamp: nowTimestamp().timestamp.split(' ')[1],
                direction: 'Incoming',
                number: effectiveCallerNum,
                name: effectiveCallerName,
                target: '1100',
              },
              ...prev.callerLogs,
            ]
          : prev.callerLogs,
      lastCallNotice: mobRule
        ? `Panggilan ${effectiveCallerNum} -> ${targetExt.callno} berdering paralel di IP Phone & Mobile (${mobRule.mobileNumber})!`
        : `Panggilan internal ${effectiveCallerNum} -> ${targetExt.callno} (${targetExt.displayName}) berdering.`,
    }));
  },
  answerCallOnPhone: (phoneId) => {
    const s = get();
    const ph = s.phones.find((p) => p.id === phoneId);
    if (!ph) return;
    const ringing = s.activeCalls.find(
      (c) => c.status === 'ringing' && c.targetExtensions.includes(ph.subscriberNumber)
    );
    if (!ringing) return;
    audioEngine.stopTone();
    audioEngine.playSuccessChime();
    set((prev) => ({
      activeCalls: prev.activeCalls.map((c) =>
        c.id === ringing.id
          ? {
              ...c,
              status: 'connected',
              connectedExtension: ph.subscriberNumber,
              answeredAt: Date.now(),
              transferPendingTarget: undefined,
            }
          : c
      ),
      phones: prev.phones.map((p) =>
        p.id === phoneId
          ? { ...p, offHook: true, lcdMessage: `Connected: ${ringing.callerNumber}` }
          : p
      ),
      telemetry: {
        ...prev.telemetry,
        completedInternalCall: prev.telemetry.completedInternalCall || ringing.type === 'internal' || ringing.type === 'group',
      },
      lastCallNotice: `Ekstensi ${ph.subscriberNumber} mengangkat panggilan dari ${ringing.callerNumber}.`,
    }));
  },
  hangupOnPhone: (phoneId) => {
    const s = get();
    const ph = s.phones.find((p) => p.id === phoneId);
    if (!ph) return;
    audioEngine.stopTone();
    const matchingCalls = s.activeCalls.filter(
      (c) =>
        c.callerNumber === ph.subscriberNumber ||
        c.connectedExtension === ph.subscriberNumber ||
        c.targetExtensions.includes(ph.subscriberNumber)
    );
    const newCdrs: CdrRecord[] = [];
    const ts = nowTimestamp();
    for (const c of matchingCalls) {
      const durationSec = c.answeredAt ? Math.max(1, Math.round((Date.now() - c.answeredAt) / 1000)) : 0;
      const billing = calculateSipTrunkCallBilling(c, durationSec);
      newCdrs.push({
        id: `cdr-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        ...ts,
        caller: c.callerNumber,
        callerName: c.callerName,
        callee: c.connectedExtension || c.calleeNumber,
        calleeName: c.calleeName,
        durationSec,
        callCategory: billing.callCategory,
        costIdr: billing.costIdr,
        billingMode: billing.billingMode,
        ratePerSecIdr: billing.ratePerSecIdr,
        status: c.answeredAt ? 'Answered' : 'Missed',
      });
    }
    const matchingIds = new Set(matchingCalls.map((c) => c.id));
    const sipBillCdr = newCdrs.find((r) => r.billingMode === 'Per Second' && r.costIdr > 0);
    set((prev) => ({
      activeCalls: prev.activeCalls.filter((c) => !matchingIds.has(c.id)),
      cdrRecords: [...newCdrs, ...prev.cdrRecords],
      phones: prev.phones.map((p) =>
        p.id === phoneId ? { ...p, offHook: false, dialBuffer: '', lcdMessage: 'Ready' } : p
      ),
      lastCallNotice: sipBillCdr
        ? `Panggilan SIP Trunk (${sipBillCdr.durationSec} dtk × Rp ${sipBillCdr.ratePerSecIdr}/dtk = Rp ${sipBillCdr.costIdr.toLocaleString('id-ID')}) tercatat di Billing CDR.`
        : matchingCalls.length
        ? `Panggilan ditutup & dicatat ke Billing CDR (${newCdrs.length} entri).`
        : `${ph.name} on-hook.`,
    }));
  },
  triggerPhonePickupKey: (phoneId) => {
    const s = get();
    const ph = s.phones.find((p) => p.id === phoneId);
    if (!ph) return;
    const ext = s.extensions.find((e) => e.callno === ph.subscriberNumber);
    if (!ext) return;
    const hasPickupKey = ext.keyProgramming.some((k) => k.fn === 'Pickup - group');
    if (!hasPickupKey) {
      audioEngine.playRejectedTone();
      set({ lastCallNotice: `Tombol Pickup belum diprogram pada ekstensi ${ext.callno} di WBM Key Programming.` });
      return;
    }
    const myGroups = s.pickupGroups.filter((pg) => pg.members.includes(ext.callno));
    const peerExts = new Set(myGroups.flatMap((pg) => pg.members));
    const ringingPeerCall = s.activeCalls.find(
      (c) =>
        c.status === 'ringing' &&
        c.targetExtensions.some((t) => peerExts.has(t) && t !== ext.callno)
    );
    if (!ringingPeerCall) {
      audioEngine.playBusyTone();
      set({ lastCallNotice: `Tidak ada panggilan berdering pada anggota Pickup Group ekstensi ${ext.callno}.` });
      return;
    }
    audioEngine.stopTone();
    audioEngine.playSuccessChime();
    const path = findCablePath(ph.deviceId, 'pabx-dc', s.cables, s.power) || [];
    get().emitPacketPulse(path, '#10b981', `Call Pickup by ${ext.callno}`);

    set((prev) => ({
      activeCalls: prev.activeCalls.map((c) =>
        c.id === ringingPeerCall.id
          ? {
              ...c,
              status: 'connected',
              connectedExtension: ext.callno,
              targetExtensions: [ext.callno],
              answeredAt: Date.now(),
            }
          : c
      ),
      phones: prev.phones.map((p) =>
        p.id === phoneId
          ? { ...p, offHook: true, lcdMessage: `Picked Up: ${ringingPeerCall.callerNumber}` }
          : p
      ),
      telemetry: { ...prev.telemetry, completedCallPickup: true },
      lastCallNotice: `Call Pickup berhasil! Ekstensi ${ext.callno} mengambil alih panggilan dari ${ringingPeerCall.callerNumber}.`,
    }));
  },

  // === Attendant Console ===
  attendantAnswerCall: (callId) => {
    const s = get();
    if (!isDevicePowered('pc-operator', s.power) || !findCablePath('pc-operator', 'pabx-dc', s.cables, s.power)) {
      set({ lastCallNotice: 'PC Operator offline atau belum terhubung ke Switch Bandara.' });
      return;
    }
    audioEngine.stopTone();
    audioEngine.playSuccessChime();
    set((prev) => ({
      activeCalls: prev.activeCalls.map((c) =>
        c.id === callId
          ? { ...c, status: 'connected', connectedExtension: '1100', answeredAt: c.answeredAt || Date.now(), isAtAttendant: true }
          : c
      ),
      lastCallNotice: 'Operator (1100) menjawab panggilan masuk.',
    }));
  },
  attendantDial: (targetNumber) => {
    const s = get();
    if (!targetNumber.trim()) return;
    const p1 = findCablePath('pc-operator', 'pabx-dc', s.cables, s.power);
    if (!p1) {
      set({ lastCallNotice: 'PC Operator tidak terhubung ke jaringan PABX.' });
      return;
    }
    const targetExt = s.extensions.find((e) => e.callno === targetNumber.trim());
    const devId = targetExt ? getDeviceIdForExtension(targetExt.callno, s.phones) : 'sip-trunk';
    const p2 = findCablePath('pabx-dc', devId, s.cables, s.power) || [];
    get().emitPacketPulse([...p1, ...p2], targetExt ? '#10b981' : '#f97316', `Operator Dial ${targetNumber}`);
    audioEngine.playRingback();

    const call: ActiveCall = {
      id: `call-${Date.now()}`,
      callerNumber: '1100',
      callerName: 'Operator Bandara',
      calleeNumber: targetNumber.trim(),
      calleeName: targetExt ? targetExt.displayName : `External ${targetNumber}`,
      targetExtensions: targetExt ? [targetExt.callno] : [],
      connectedExtension: targetExt ? undefined : '1100',
      type: targetExt ? 'internal' : 'external-out',
      status: targetExt ? 'ringing' : 'connected',
      startedAt: Date.now(),
      answeredAt: targetExt ? undefined : Date.now(),
      isAtAttendant: true,
      originRoute: targetExt ? 'internal' : 'sip-trunk',
    };
    set((prev) => ({
      activeCalls: [...prev.activeCalls, call],
      callerLogs: [
        {
          id: `log-${Date.now()}`,
          timestamp: nowTimestamp().timestamp.split(' ')[1],
          direction: 'Outgoing',
          number: targetNumber.trim(),
          name: call.calleeName,
          target: '1100',
        },
        ...prev.callerLogs,
      ],
      lastCallNotice: `Operator memanggil ${targetNumber.trim()} (${call.calleeName}).`,
    }));
  },
  attendantConsultation: (callId, consultTarget) => {
    const target = consultTarget.trim();
    if (!target) return;
    set((prev) => ({
      activeCalls: prev.activeCalls.map((c) =>
        c.id === callId
          ? {
              ...c,
              status: 'held',
              heldByAttendant: true,
              consultTarget: target,
              consultConnected: true,
            }
          : c
      ),
      telemetry: { ...prev.telemetry, completedAttendantConsultation: true },
      lastCallNotice: `Consultation (Hold): Panggilan diparkir, Operator berkonsultasi dengan ekstensi ${target}.`,
    }));
  },
  attendantToggle: (callId) => {
    set((prev) => ({
      activeCalls: prev.activeCalls.map((c) => {
        if (c.id !== callId || !c.consultTarget) return c;
        const nextHeld = !c.heldByAttendant;
        return {
          ...c,
          heldByAttendant: nextHeld,
          status: nextHeld ? 'held' : 'connected',
        };
      }),
      lastCallNotice: 'Toggle aktif: berpindah percakapan antara penelepon utama & ekstensi konsultasi.',
    }));
  },
  attendantConsultationBack: (callId) => {
    set((prev) => ({
      activeCalls: prev.activeCalls.map((c) =>
        c.id === callId
          ? {
              ...c,
              status: 'connected',
              heldByAttendant: false,
              consultTarget: undefined,
              consultConnected: false,
            }
          : c
      ),
      lastCallNotice: 'Consultation Back: kembali berbicara dengan penelepon utama.',
    }));
  },
  attendantTransfer: (callId, targetOverride) => {
    const s = get();
    const call = s.activeCalls.find((c) => c.id === callId);
    if (!call) return;
    const dest = (targetOverride || call.consultTarget || '').trim();
    if (!dest) return;
    const ext = s.extensions.find((e) => e.callno === dest);
    const devId = getDeviceIdForExtension(dest, s.phones);
    const p = findCablePath('pabx-dc', devId, s.cables, s.power) || [];
    get().emitPacketPulse(p, '#10b981', `Attendant Transfer -> ${dest}`);

    set((prev) => ({
      activeCalls: prev.activeCalls.map((c) =>
        c.id === callId
          ? {
              ...c,
              calleeNumber: dest,
              calleeName: ext ? ext.displayName : dest,
              targetExtensions: [dest],
              connectedExtension: undefined,
              status: 'ringing',
              isAtAttendant: false,
              heldByAttendant: false,
              consultTarget: undefined,
              transferPendingTarget: dest,
              transferStartedAt: Date.now(),
            }
          : c
      ),
      callerLogs: [
        {
          id: `log-${Date.now()}`,
          timestamp: nowTimestamp().timestamp.split(' ')[1],
          direction: 'Transferred',
          number: call.callerNumber,
          name: call.callerName,
          target: dest,
        },
        ...prev.callerLogs,
      ],
      telemetry: { ...prev.telemetry, completedAttendantTransfer: true },
      lastCallNotice: `Panggilan dari ${call.callerNumber} ditransfer ke ${dest} (auto-Recall 12 dtk jika tak dijawab).`,
    }));
  },
  attendantDisconnect: (callId) => {
    const s = get();
    const call = s.activeCalls.find((c) => c.id === callId);
    if (!call) return;
    audioEngine.stopTone();
    const ts = nowTimestamp();
    const durationSec = call.answeredAt ? Math.max(1, Math.round((Date.now() - call.answeredAt) / 1000)) : 0;
    const billing = calculateSipTrunkCallBilling(call, durationSec);
    const cdr: CdrRecord = {
      id: `cdr-${Date.now()}`,
      ...ts,
      caller: call.callerNumber,
      callerName: call.callerName,
      callee: call.connectedExtension || call.calleeNumber,
      calleeName: call.calleeName,
      durationSec,
      callCategory: billing.callCategory,
      costIdr: billing.costIdr,
      billingMode: billing.billingMode,
      ratePerSecIdr: billing.ratePerSecIdr,
      status: call.answeredAt ? 'Answered' : 'Missed',
    };
    set((prev) => ({
      activeCalls: prev.activeCalls.filter((c) => c.id !== callId),
      cdrRecords: [cdr, ...prev.cdrRecords],
      lastCallNotice:
        cdr.billingMode === 'Per Second' && cdr.costIdr > 0
          ? `Panggilan SIP Trunk diputus Operator (${cdr.durationSec} dtk · Rp ${cdr.costIdr.toLocaleString('id-ID')}) & tersimpan di Billing.`
          : 'Panggilan diputus oleh Operator & CDR tersimpan di Billing.',
    }));
  },
  attendantPark: (callId) => {
    set((prev) => ({
      activeCalls: prev.activeCalls.map((c) =>
        c.id === callId
          ? {
              ...c,
              status: c.status === 'parked' ? 'connected' : 'parked',
              heldByAttendant: c.status !== 'parked',
            }
          : c
      ),
      lastCallNotice: 'Status Call Park (Orbit) di Attendant Console diperbarui.',
    }));
  },
  attendantMuteToggle: (callId) => {
    set((prev) => ({
      activeCalls: prev.activeCalls.map((c) =>
        c.id === callId ? { ...c, muted: !c.muted } : c
      ),
      lastCallNotice: 'Mikrofon Operator (Mute) diubah.',
    }));
  },
  attendantConference: (callId, thirdExt) => {
    const dest = thirdExt.trim();
    if (!dest) return;
    set((prev) => ({
      activeCalls: prev.activeCalls.map((c) =>
        c.id === callId
          ? {
              ...c,
              status: 'connected',
              heldByAttendant: false,
              conferenceParty: dest,
              consultTarget: undefined,
            }
          : c
      ),
      lastCallNotice: `3-Way Conference aktif bersama Ext ${dest}!`,
    }));
  },
  attendantCallback: (targetExt) => {
    const dest = targetExt.trim();
    if (!dest) return;
    set({
      lastCallNotice: `Auto Call-back terdaftar untuk Ext ${dest} — Operator akan dihubungi saat ekstensi bebas.`,
    });
  },
  attendantOverride: (callId) => {
    set((prev) => ({
      activeCalls: prev.activeCalls.map((c) =>
        c.id === callId
          ? { ...c, status: 'connected', isAtAttendant: true, heldByAttendant: false }
          : c
      ),
      lastCallNotice: 'Executive Override / Intrusion aktif: Operator mengambil alih kanal suara.',
    }));
  },

  // === Mobile Phone Integration (One Number Service) Simulator ===
  mobileAnswerCall: (callId) => {
    const s = get();
    const call = s.activeCalls.find((c) => c.id === callId);
    if (!call || !call.mobileRingingNumber) return;
    audioEngine.stopTone();
    audioEngine.playSuccessChime();
    set((prev) => ({
      activeCalls: prev.activeCalls.map((c) =>
        c.id === callId
          ? {
              ...c,
              status: 'connected',
              connectedExtension: c.mobileRingingNumber,
              answeredAt: Date.now(),
            }
          : c
      ),
      telemetry: { ...prev.telemetry, testedAdvancedTelephony: true },
      lastCallNotice: `Mobile One Number (${call.mobileRingingNumber}) mengangkat panggilan dari ${call.callerNumber}!`,
    }));
  },
  mobileHangupCall: (callId) => {
    const s = get();
    const call = s.activeCalls.find((c) => c.id === callId);
    if (!call) return;
    audioEngine.stopTone();
    const ts = nowTimestamp();
    const dur = call.answeredAt ? Math.max(1, Math.round((Date.now() - call.answeredAt) / 1000)) : 0;
    const billing = calculateSipTrunkCallBilling(call, dur);
    const cdr: CdrRecord = {
      id: `cdr-${Date.now()}`,
      ...ts,
      caller: call.callerNumber,
      callerName: call.callerName,
      callee: call.mobileRingingNumber || call.calleeNumber,
      calleeName: `Mobile (${call.calleeName})`,
      durationSec: dur,
      callCategory: call.originRoute === 'sip-trunk' ? billing.callCategory : 'Mobile',
      costIdr: billing.costIdr,
      billingMode: billing.billingMode,
      ratePerSecIdr: billing.ratePerSecIdr,
      status: call.answeredAt ? 'Answered' : 'Missed',
    };
    set((prev) => ({
      activeCalls: prev.activeCalls.filter((c) => c.id !== callId),
      cdrRecords: [cdr, ...prev.cdrRecords],
      lastCallNotice:
        cdr.billingMode === 'Per Second' && cdr.costIdr > 0
          ? `Panggilan Mobile via SIP Trunk selesai (${dur} dtk · Rp ${cdr.costIdr.toLocaleString('id-ID')}) & CDR tercatat di Billing.`
          : 'Panggilan Mobile Integration selesai & CDR tercatat di Billing.',
    }));
  },
  mobileOriginateCall: (mobileNumber, targetNumber) => {
    const s = get();
    const rule = s.mobileRules.find((m) => m.enabled && m.mobileNumber.trim() === mobileNumber.trim());
    if (!rule) {
      audioEngine.playRejectedTone();
      set({ lastCallNotice: `Nomor Mobile ${mobileNumber} belum terdaftar/aktif pada WBM Mobile Phone Integration.` });
      return;
    }
    const target = targetNumber.trim();
    const targetExt = s.extensions.find((e) => e.callno === target);
    if (!targetExt) {
      audioEngine.playBusyTone();
      set({ lastCallNotice: `Tujuan ${target} tidak ditemukan di tabel ekstensi PABX.` });
      return;
    }
    const p = findCablePath('sip-trunk', 'pabx-dc', s.cables, s.power) || [];
    const p2 = findCablePath('pabx-dc', getDeviceIdForExtension(target, s.phones), s.cables, s.power) || [];
    get().emitPacketPulse([...p, ...p2], '#22d3ee', `Mobile One-Number (${rule.extension}) -> ${target}`);
    audioEngine.playRingingBell();
    const linkedExt = s.extensions.find((e) => e.callno === rule.extension);
    const call: ActiveCall = {
      id: `call-${Date.now()}`,
      callerNumber: rule.extension,
      callerName: `${linkedExt?.displayName || rule.extension} [Mobile ${rule.mobileNumber}]`,
      calleeNumber: targetExt.callno,
      calleeName: targetExt.displayName,
      targetExtensions: [targetExt.callno],
      type: 'internal',
      status: 'ringing',
      startedAt: Date.now(),
      isAtAttendant: targetExt.callno === '1100',
      originRoute: 'mobile',
      mobileRingingNumber: rule.mobileNumber,
    };
    set((prev) => ({
      activeCalls: [...prev.activeCalls, call],
      telemetry: { ...prev.telemetry, testedAdvancedTelephony: true },
      lastCallNotice: `Mobile One-Number (${rule.mobileNumber}) menelepon Ext ${target} dengan identitas Ext ${rule.extension}.`,
    }));
  },
  setExternalHandphoneCaller: (externalHandphoneCaller) => set({ externalHandphoneCaller }),
  setExternalHandphoneDialedDid: (externalHandphoneDialedDid) => set({ externalHandphoneDialedDid }),
  hangupCallById: (callId) => {
    const s = get();
    const call = s.activeCalls.find((c) => c.id === callId);
    if (!call) return;
    audioEngine.stopTone();
    const ts = nowTimestamp();
    const dur = call.answeredAt ? Math.max(1, Math.round((Date.now() - call.answeredAt) / 1000)) : 0;
    const billing = calculateSipTrunkCallBilling(call, dur);
    const cdr: CdrRecord = {
      id: `cdr-${Date.now()}`,
      ...ts,
      caller: call.callerNumber,
      callerName: call.callerName,
      callee: call.connectedExtension || call.mobileRingingNumber || call.calleeNumber,
      calleeName: call.calleeName,
      durationSec: dur,
      callCategory: billing.callCategory,
      costIdr: billing.costIdr,
      billingMode: billing.billingMode,
      ratePerSecIdr: billing.ratePerSecIdr,
      status: call.answeredAt ? 'Answered' : 'Missed',
    };
    set((prev) => ({
      activeCalls: prev.activeCalls.filter((c) => c.id !== callId),
      cdrRecords: [cdr, ...prev.cdrRecords],
      lastCallNotice:
        cdr.billingMode === 'Per Second' && cdr.costIdr > 0
          ? `Panggilan SIP Trunk (${call.callerNumber} → ${call.calleeNumber}, ${dur} dtk × Rp ${cdr.ratePerSecIdr}/dtk = Rp ${cdr.costIdr.toLocaleString('id-ID')}) ditutup & tercatat di CDR.`
          : `Panggilan eksternal (${call.callerNumber} → ${call.calleeNumber}) ditutup & tercatat di CDR.`,
    }));
  },
  updateBlfTile: (id, extension, label) =>
    set((s) => ({
      blfTiles: s.blfTiles.map((b) =>
        b.id === id ? { ...b, extension: extension.trim(), label: label.slice(0, 30) } : b
      ),
    })),
  addPhonebookEntry: (entry) =>
    set((s) => ({ phonebook: [...s.phonebook, { ...entry, id: `pb-${Date.now()}` }] })),
  deletePhonebookEntry: (id) =>
    set((s) => ({ phonebook: s.phonebook.filter((p) => p.id !== id) })),
  clearCallerLogs: () =>
    set({ callerLogs: [], lastCallNotice: 'Call journal Attendant Console telah dibersihkan.' }),
  toggleNightAnswer: () =>
    set((s) => ({
      nightAnswerActive: !s.nightAnswerActive,
      lastCallNotice: !s.nightAnswerActive
        ? 'Night Answer mode AKTIF pada Attendant Console.'
        : 'Night Answer mode NONAKTIF.',
    })),

  // === Trunk Tester & Billing ===
  simulateIncomingTrunkCall: (source, callerNumber, dialedNumber, isAnonymous = false) => {
    const s = get();
    const ts = nowTimestamp();
    const steps: string[] = [];
    const effectiveCaller = isAnonymous ? 'Anonymous' : callerNumber.trim() || '+628123456789';

    if (source === 'Analog') {
      const analogPath = findCablePath('analog-trunk', 'phone-analog', s.cables, s.power);
      const cabPath = findCablePath('analog-trunk', 'pabx-cab', s.cables, s.power);
      if (!analogPath || !cabPath) {
        steps.push('Jalur Analog Trunk -> MDF Kantor Lama -> PABX Cabang / Analog Phone terputus.');
        audioEngine.playRejectedTone();
        const trace: TrunkTestTrace = {
          id: `tr-${Date.now()}`,
          timestamp: ts.timestamp,
          source,
          callerNumber: effectiveCaller,
          dialedNumber,
          outcome: 'Failed (No Path)',
          steps,
        };
        set((prev) => ({ trunkTraces: [trace, ...prev.trunkTraces.slice(0, 14)] }));
        return trace;
      }
      steps.push('Analog PSTN Line Telkom -> MDF Kantor Lama -> Terminal Box aktif.');
      get().emitPacketPulse([...analogPath, ...cabPath], '#f97316', `Analog PSTN Call ${dialedNumber}`);
      audioEngine.playRingingBell();
      const call: ActiveCall = {
        id: `call-${Date.now()}`,
        callerNumber: effectiveCaller,
        callerName: 'PSTN Analog Caller',
        calleeNumber: '6666',
        calleeName: 'AMC',
        targetExtensions: ['6666'],
        type: 'analog-in',
        status: 'ringing',
        startedAt: Date.now(),
        isAtAttendant: false,
        originRoute: 'analog-trunk',
      };
      const trace: TrunkTestTrace = {
        id: `tr-${Date.now()}`,
        timestamp: ts.timestamp,
        source,
        callerNumber: effectiveCaller,
        dialedNumber,
        outcome: 'Ringing',
        steps: [...steps, 'Pesawat UP0/Analog AMC (Ext 6666) berdering.'],
      };
      set((prev) => ({
        activeCalls: [...prev.activeCalls, call],
        trunkTraces: [trace, ...prev.trunkTraces.slice(0, 14)],
        lastCallNotice: `Panggilan Analog Trunk (${dialedNumber}) masuk ke Ext 6666 (AMC).`,
      }));
      return trace;
    }

    // SIP Trunk Flow
    if (!isSipTrunkLinkOperational(s)) {
      steps.push('Jalur SIP Trunk Telkom -> SW Taman Arteri -> SW Bandara -> PABX-EX WAN -> PABX-DC belum UP / belum Registered.');
      audioEngine.playRejectedTone();
      const trace: TrunkTestTrace = {
        id: `tr-${Date.now()}`,
        timestamp: ts.timestamp,
        source,
        callerNumber: effectiveCaller,
        dialedNumber,
        outcome: 'Failed (No Path)',
        steps,
      };
      set((prev) => ({ trunkTraces: [trace, ...prev.trunkTraces.slice(0, 14)] }));
      return trace;
    }
    steps.push(`SIP INVITE diterima dari Gateway TELKOM (${s.sipTrunk.gatewayIp}:${s.sipTrunk.port}/${s.sipTrunk.transport}).`);

    // Check Blacklist
    if (matchesBlacklist(effectiveCaller, isAnonymous, s.blacklist)) {
      steps.push(`FILTER KEAMANAN: Nomor "${effectiveCaller}" cocok dengan aturan Blacklist Central Telephony!`);
      steps.push('PABX mengirim 603 Decline — panggilan masuk otomatis ditolak.');
      audioEngine.playRejectedTone();
      const path = findCablePath('sip-trunk', 'pabx-ex', s.cables, s.power) || [];
      get().emitPacketPulse(path, '#ef4444', '603 Decline (Blacklisted)');
      const trace: TrunkTestTrace = {
        id: `tr-${Date.now()}`,
        timestamp: ts.timestamp,
        source,
        callerNumber: effectiveCaller,
        dialedNumber,
        outcome: 'Rejected (Blacklist)',
        steps,
      };
      set((prev) => ({
        trunkTraces: [trace, ...prev.trunkTraces.slice(0, 14)],
        telemetry: { ...prev.telemetry, testedBlacklistRejection: true },
        cdrRecords: [
          {
            id: `cdr-${Date.now()}`,
            ...ts,
            caller: effectiveCaller,
            callerName: 'Blocked External',
            callee: dialedNumber,
            calleeName: 'Blacklist Filter',
            durationSec: 0,
            callCategory: 'Incoming DID',
            costIdr: 0,
            status: 'Rejected (Blacklist)',
          },
          ...prev.cdrRecords,
        ],
        lastCallNotice: `Blacklist Aktif: Panggilan dari ${effectiveCaller} otomatis ditolak (603 Decline).`,
      }));
      return trace;
    }
    steps.push('Pengecekan Blacklist: LOLOS.');

    // Match MSN Entry or Default Entry
    const cleanedDid = dialedNumber.replace(/[\s-]/g, '');
    let msn = s.sipTrunk.msnEntries.find((m) => m.didNumber.replace(/[\s-]/g, '') === cleanedDid);
    if (msn) {
      steps.push(`MSN DID Match: ${msn.didNumber} -> Ekstensi ${msn.targetExtension}.`);
    } else {
      msn = s.sipTrunk.msnEntries.find((m) => m.defaultEntry);
      if (msn) {
        steps.push(`DID ${dialedNumber} tidak terdaftar spesifik -> dialihkan ke Default Entry (${msn.didNumber} -> Ext ${msn.targetExtension}).`);
      }
    }

    if (!msn) {
      audioEngine.playBusyTone();
      const trace: TrunkTestTrace = {
        id: `tr-${Date.now()}`,
        timestamp: ts.timestamp,
        source,
        callerNumber: effectiveCaller,
        dialedNumber,
        outcome: 'Failed (No Route)',
        steps: [...steps, 'Tidak ada MSN Entry / Default Entry di Voice Gateway.'],
      };
      set((prev) => ({ trunkTraces: [trace, ...prev.trunkTraces.slice(0, 14)] }));
      return trace;
    }

    const targetExt = msn.targetExtension;
    const extObj = s.extensions.find((e) => e.callno === targetExt);
    const mobRule = s.mobileRules.find((m) => m.enabled && m.extension === targetExt);
    const devId = getDeviceIdForExtension(targetExt, s.phones);
    const p1 = findCablePath('sip-trunk', 'pabx-dc', s.cables, s.power) || [];
    const p2 = findCablePath('pabx-dc', devId, s.cables, s.power) || [];
    get().emitPacketPulse([...p1, ...p2], '#f97316', `Inbound DID -> ${targetExt}`);
    audioEngine.playRingingBell();

    const call: ActiveCall = {
      id: `call-${Date.now()}`,
      callerNumber: effectiveCaller,
      callerName: 'External SIP Caller',
      calleeNumber: targetExt,
      calleeName: extObj ? extObj.displayName : `Ext ${targetExt}`,
      targetExtensions: [targetExt],
      type: 'external-in',
      status: 'ringing',
      startedAt: Date.now(),
      isAtAttendant: targetExt === '1100',
      originRoute: 'sip-trunk',
      mobileRingingNumber: mobRule ? mobRule.mobileNumber : undefined,
    };

    const trace: TrunkTestTrace = {
      id: `tr-${Date.now()}`,
      timestamp: ts.timestamp,
      source,
      callerNumber: effectiveCaller,
      dialedNumber,
      outcome: 'Ringing',
      steps: [
        ...steps,
        mobRule
          ? `Ekstensi tujuan ${targetExt} + Mobile One-Number (${mobRule.mobileNumber}) berdering paralel!`
          : `Ekstensi tujuan ${targetExt} (${call.calleeName}) berdering!`,
      ],
    };

    set((prev) => ({
      activeCalls: [...prev.activeCalls, call],
      trunkTraces: [trace, ...prev.trunkTraces.slice(0, 14)],
      ...(mobRule ? { telemetry: { ...prev.telemetry, testedAdvancedTelephony: true } } : {}),
      callerLogs:
        targetExt === '1100'
          ? [
              {
                id: `log-${Date.now()}`,
                timestamp: ts.timestamp.split(' ')[1],
                direction: 'Incoming',
                number: effectiveCaller,
                name: 'External SIP Caller',
                target: '1100',
              },
              ...prev.callerLogs,
            ]
          : prev.callerLogs,
      lastCallNotice: mobRule
        ? `Panggilan masuk SIP DID ${dialedNumber} berdering paralel di ${targetExt} & Mobile ${mobRule.mobileNumber}.`
        : `Panggilan masuk SIP DID ${dialedNumber} dari ${effectiveCaller} berdering di ${targetExt}.`,
    }));
    return trace;
  },

  setBillingLoggedIn: (billingLoggedIn) => set({ billingLoggedIn }),
  markBillingExported: () =>
    set((s) => ({ telemetry: { ...s.telemetry, exportedBillingReport: true } })),

  // === Auto-Grader (8 Lab Modules) ===
  evaluateModule: (moduleId) => {
    const s = get();
    const checks: ModuleEvaluationResult['checks'] = [];

    if (moduleId === 1) {
      const allPowered = Object.values(s.power).every(Boolean);
      const sipPath = !!findCablePath('sip-trunk', 'pabx-ex', s.cables, s.power);
      const backboneOk =
        !!findCablePath('pabx-ex', 'pabx-dc', s.cables, s.power) &&
        !!findCablePath('pabx-cab', 'pabx-dc', s.cables, s.power);
      const pcsOk =
        !!findCablePath('pc-maint', 'pabx-dc', s.cables, s.power) &&
        !!findCablePath('pc-operator', 'pabx-dc', s.cables, s.power) &&
        !!findCablePath('pc-billing', 'pabx-dc', s.cables, s.power);
      const mdfOk =
        !!findCablePath('pabx-cab', 'mdf-lama', s.cables, s.power) &&
        !!findCablePath('analog-trunk', 'mdf-lama', s.cables, s.power) &&
        !!findCablePath('mdf-lama', 'phone-analog', s.cables, s.power);
      checks.push(
        { id: 'm1-pwr', labelId: 'Seluruh sakelar daya perangkat ON', labelEn: 'All hardware power switches ON', passed: allPowered, detail: allPowered ? '7/7 Power Groups ON' : 'Ada perangkat masih OFF' },
        { id: 'm1-sip', labelId: 'Jalur SIP Trunk (Telkom -> SW Arteri -> SW Bandara -> PABX-EX WAN)', labelEn: 'SIP Trunk path wired to PABX-EX WAN', passed: sipPath, detail: sipPath ? 'Link UP' : 'Belum terhubung' },
        { id: 'm1-bb', labelId: 'Backbone 3 PABX (EX, DC, CAB) saling terhubung via Switch Bandara', labelEn: 'All 3 PABX nodes linked via Switch Bandara', passed: backboneOk, detail: backboneOk ? 'Backbone Sync UP' : 'Putus' },
        { id: 'm1-pc', labelId: '3 PC Workstation (Maintenance, Operator, Billing) terhubung ke Switch', labelEn: 'All 3 Workstations connected to Switch', passed: pcsOk, detail: pcsOk ? '3/3 PC Link UP' : 'Ada PC belum terhubung' },
        { id: 'm1-mdf', labelId: 'Jalur Hybrid Analog (PABX-CAB + Analog Trunk -> MDF -> Analog Phone)', labelEn: 'Hybrid Analog MDF copper path complete', passed: mdfOk, detail: mdfOk ? 'MDF Copper UP' : 'Jalur MDF belum lengkap' }
      );
    } else if (moduleId === 2) {
      const hasCustomAccount = s.wbmAccounts.some(
        (a) => a.username !== '@fachrunhdyt' && (a.role === 'Advanced' || a.role === 'Enhanced')
      );
      checks.push(
        { id: 'm2-exp', labelId: 'Akun default Expert (@fachrunhdyt) terverifikasi', labelEn: 'Default Expert account verified', passed: s.wbmAccounts.some((a) => a.username === '@fachrunhdyt'), detail: 'Ready' },
        { id: 'm2-crud', labelId: 'Membuat akun baru dengan role Advanced atau Enhanced', labelEn: 'Created new Advanced/Enhanced WBM account', passed: hasCustomAccount, detail: hasCustomAccount ? 'Akun baru ditemukan' : 'Belum ada akun baru Advanced/Enhanced' },
        { id: 'm2-rbac', labelId: 'Menguji login dan pembatasan akses RBAC non-Expert', labelEn: 'Tested non-Expert RBAC login restrictions', passed: s.telemetry.testedRbacNonExpertLogin, detail: s.telemetry.testedRbacNonExpertLogin ? 'RBAC teruji' : 'Login pakai akun non-Expert untuk menguji' }
      );
    } else if (moduleId === 3) {
      const hasSysAndSip =
        s.extensions.some((e) => e.type === 'System Client') &&
        s.extensions.some((e) => e.type === 'SIP Client');
      const registeredCount = s.phones.filter((p) => isPhoneRegistered(p, s).registered).length;
      checks.push(
        { id: 'm3-ext', labelId: 'Ekstensi System Client & SIP Client terdaftar di WBM', labelEn: 'System Client & SIP Client extensions configured', passed: hasSysAndSip, detail: `${s.extensions.length} ekstensi` },
        { id: 'm3-adm', labelId: 'Membuka menu Admin IP Phone (kombinasi 1+0+3 & password fachrunhdyt)', labelEn: 'Unlocked IP Phone Admin menu (1+0+3 & password fachrunhdyt)', passed: s.telemetry.unlockedPhoneAdminMenu, detail: s.telemetry.unlockedPhoneAdminMenu ? 'Menu Admin terbuka' : 'Gunakan tombol 1+0+3 di Tab IP Phone' },
        { id: 'm3-reg', labelId: 'Minimal 4 pesawat IP Phone berstatus Registered ke 172.16.10.10', labelEn: 'At least 4 IP Phones Registered to 172.16.10.10', passed: registeredCount >= 4, detail: `${registeredCount}/${s.phones.length} Registered` },
        { id: 'm3-call', labelId: 'Berhasil melakukan & mengangkat panggilan antar ekstensi', labelEn: 'Completed internal extension-to-extension call', passed: s.telemetry.completedInternalCall, detail: s.telemetry.completedInternalCall ? 'Panggilan sukses' : 'Lakukan & angkat panggilan di Tab IP Phone' }
      );
    } else if (moduleId === 4) {
      const has4MemberGroup = s.callGroups.some((g) => g.members.length >= 4);
      checks.push(
        { id: 'm4-grp', labelId: 'Membuat/mengedit Call Group dengan minimal 4 anggota ekstensi', labelEn: 'Call Group configured with >= 4 members', passed: has4MemberGroup, detail: has4MemberGroup ? 'Memenuhi (>= 4 anggota)' : 'Tambahkan anggota hingga >= 4 di WBM -> User Telephony' },
        { id: 'm4-test', labelId: 'Menguji panggilan ke nomor Call Group (Parallel/Linear/Cyclical)', labelEn: 'Tested dialing the Call Group number', passed: s.telemetry.testedCallGroupCall, detail: s.telemetry.testedCallGroupCall ? 'Panggilan grup teruji' : 'Panggil nomor grup (mis. 1000) dari IP Phone' }
      );
    } else if (moduleId === 5) {
      const hasPickupGroup = s.pickupGroups.some((pg) => pg.members.length >= 2);
      const hasProgrammedKey = s.extensions.some((e) => e.keyProgramming.some((k) => k.fn === 'Pickup - group'));
      checks.push(
        { id: 'm5-pg', labelId: 'Pickup Group memiliki minimal 2 anggota ekstensi', labelEn: 'Pickup Group has >= 2 member extensions', passed: hasPickupGroup, detail: hasPickupGroup ? 'Pickup Group aktif' : 'Buat Pickup Group di WBM' },
        { id: 'm5-key', labelId: 'Memprogram tombol fisik "Pickup - group" via WBM Key Programming', labelEn: 'Programmed "Pickup - group" key in WBM', passed: hasProgrammedKey, detail: hasProgrammedKey ? 'Key terprogram' : 'Atur di Telephones/Subscribers -> Key Programming' },
        { id: 'm5-exec', labelId: 'Berhasil mengambil panggilan rekan menggunakan tombol Pickup', labelEn: 'Successfully picked up a ringing peer call', passed: s.telemetry.completedCallPickup, detail: s.telemetry.completedCallPickup ? 'Pickup berhasil' : 'Tekan tombol Pickup saat rekan berdering' }
      );
    } else if (moduleId === 6) {
      const hasMsn5100 = s.sipTrunk.msnEntries.some((m) => m.didNumber.includes('04113605100'));
      const exactOneDefault = s.sipTrunk.msnEntries.filter((m) => m.defaultEntry).length === 1;
      const hasCosDiff =
        s.extensions.some((e) => e.cos === 'Internal') &&
        s.extensions.some((e) => e.cos === 'International');
      const trunkUp = isSipTrunkLinkOperational(s);
      checks.push(
        { id: 'm6-msn', labelId: 'MSN Entry 04113605100 dipetakan di Voice Gateway', labelEn: 'MSN 04113605100 mapped in Voice Gateway', passed: hasMsn5100, detail: hasMsn5100 ? '04113605100 OK' : 'Belum dipetakan' },
        { id: 'm6-def', labelId: 'Validasi ketat: tepat 1 MSN ditandai sebagai Default Entry', labelEn: 'Strict validation: exactly 1 Default Entry', passed: exactOneDefault, detail: exactOneDefault ? '1 Default Entry' : 'Periksa Default Entry' },
        { id: 'm6-cos', labelId: 'Memiliki perbedaan Class of Service (Internal vs International)', labelEn: 'Both Internal and International COS extensions exist', passed: hasCosDiff, detail: hasCosDiff ? 'COS Internal & International aktif' : 'Atur COS di Subscribers' },
        { id: 'm6-rst', labelId: 'Menjalankan Restart SIP Trunk & status kembali Registered', labelEn: 'Executed Restart SIP Trunk and returned to Registered', passed: s.telemetry.restartedSipTrunk && trunkUp, detail: s.telemetry.restartedSipTrunk && trunkUp ? 'SIP Trunk Registered' : 'Klik Restart SIP Trunk di Service Center' }
      );
    } else if (moduleId === 7) {
      const hasIntlNum = s.blacklist.numbers.some((n) => n.startsWith('+'));
      checks.push(
        { id: 'm7-on', labelId: 'Fitur Blacklist diaktifkan pada Central Telephony', labelEn: 'Blacklist feature enabled in Central Telephony', passed: s.blacklist.enabled, detail: s.blacklist.enabled ? 'Enabled' : 'Disabled' },
        { id: 'm7-num', labelId: 'Memasukkan nomor pengganggu format internasional (+62...)', labelEn: 'Added international format number (+62...)', passed: hasIntlNum, detail: `${s.blacklist.numbers.length} nomor terdaftar` },
        { id: 'm7-rej', labelId: 'Membuktikan panggilan dari Trunk Tester otomatis ditolak Blacklist', labelEn: 'Verified Trunk Tester call auto-rejected by Blacklist', passed: s.telemetry.testedBlacklistRejection, detail: s.telemetry.testedBlacklistRejection ? 'Penolakan terverifikasi' : 'Uji panggilan nomor terblokir di SIP Trunk Tester' }
      );
    } else if (moduleId === 8) {
      checks.push(
        { id: 'm8-con', labelId: 'Melakukan Hold / Consultation di Attendant Console', labelEn: 'Performed Hold / Consultation in Attendant Console', passed: s.telemetry.completedAttendantConsultation, detail: s.telemetry.completedAttendantConsultation ? 'Consultation OK' : 'Gunakan tombol Consultation pada panggilan aktif' },
        { id: 'm8-trf', labelId: 'Melakukan Transfer panggilan ke ekstensi tujuan di Attendant Console', labelEn: 'Transferred call to destination in Attendant Console', passed: s.telemetry.completedAttendantTransfer, detail: s.telemetry.completedAttendantTransfer ? 'Transfer OK' : 'Klik Transfer di PC Operator' },
        { id: 'm8-bil', labelId: 'Login Web Billing & mengekspor Personal Summary Report (.xlsx/.csv)', labelEn: 'Logged into Web Billing & exported Personal Summary Report', passed: s.billingLoggedIn && s.telemetry.exportedBillingReport, detail: s.telemetry.exportedBillingReport ? 'Export sukses' : 'Login PC Billing lalu klik Export' }
      );
    } else if (moduleId === 9) {
      // Module 09: Fitur Lanjutan User Telephony (CFW, UCD, Team, Mobile, Exec/Sec)
      const hasCfw = s.callForwardings.some((r) => r.enabled && (r.onBusyTarget || r.onTimeoutTarget));
      const hasUcd = s.ucdQueues.some((q) => q.enabled && q.agents.some((a) => a.loggedIn));
      const hasTeamOrExec =
        s.teams.some((t) => t.enabled && t.members.length >= 2) ||
        s.execSecRules.some((r) => r.screeningEnabled && r.secretaryExts.length >= 1);
      const hasMobile = s.mobileRules.some((m) => m.enabled && m.mobileNumber.trim().length >= 8);
      checks.push(
        { id: 'm9-cfw', labelId: 'Mengaktifkan aturan Call Forwarding (On Busy / Timeout)', labelEn: 'Enabled Call Forwarding (On Busy / Timeout)', passed: hasCfw, detail: hasCfw ? 'CFW Aktif' : 'Aktifkan di User Telephony -> Call Forwarding' },
        { id: 'm9-ucd', labelId: 'UCD Queue aktif dengan minimal 1 Agen Login', labelEn: 'UCD Queue enabled with >= 1 Logged-in Agent', passed: hasUcd, detail: hasUcd ? 'UCD Agent Ready' : 'Aktifkan UCD & login agen di User Telephony -> UCD' },
        { id: 'm9-tm', labelId: 'Mengaktifkan Team Configuration atau Executive/Secretary Screening', labelEn: 'Enabled Team Configuration or Executive/Secretary Screening', passed: hasTeamOrExec, detail: hasTeamOrExec ? 'Team / Exec-Sec Aktif' : 'Aktifkan Team atau Exec/Sec di User Telephony' },
        { id: 'm9-mob', labelId: 'Mengaktifkan Mobile Phone Integration (One Number Service)', labelEn: 'Enabled Mobile Phone Integration (One Number)', passed: hasMobile, detail: hasMobile ? 'One-Number Aktif' : 'Aktifkan di User Telephony -> Mobile Phone Integration' },
        { id: 'm9-tst', labelId: 'Menguji minimal 1 panggilan fitur lanjutan (UCD / CFW / Team / Mobile / Exec-Sec)', labelEn: 'Tested at least 1 advanced telephony call flow', passed: s.telemetry.testedAdvancedTelephony, detail: s.telemetry.testedAdvancedTelephony ? 'Alur panggilan teruji' : 'Panggil UCD 2000, Team, atau uji Mobile Simulator' }
      );
    } else {
      // Module 10: Maintenance, Backup/Restore, License & Multi-Node Sync
      const allIpLicensed = s.extensions
        .filter((e) => e.type === 'System Client' || e.type === 'SIP Client')
        .every((e) => e.ipUserLicensed);
      const trunkUp = isSipTrunkLinkOperational(s);
      const synced = s.multiNodeSyncStatus === 'Data in sync' && s.telemetry.verifiedMultiNodeSync;
      checks.push(
        { id: 'm10-lic', labelId: 'Seluruh IP Phone memiliki IP User License aktif (License Management)', labelEn: 'All IP Phones have active IP User License', passed: allIpLicensed, detail: allIpLicensed ? 'Semua License Aktif' : 'Ada IP Phone tanpa License!' },
        { id: 'm10-ping', labelId: 'Menjalankan IP Diagnostic -> ICMP Ping ke 172.24.8.1 & berhasil (0% loss)', labelEn: 'Executed ICMP Ping to 172.24.8.1 successfully', passed: s.telemetry.testedIcmpPing && trunkUp, detail: s.telemetry.testedIcmpPing && trunkUp ? 'Ping 172.24.8.1 OK' : 'Buka Expert mode -> IP Diagnostic -> Ping 172.24.8.1' },
        { id: 'm10-bkp', labelId: 'Menjalankan Data Backup SDHC di WBM', labelEn: 'Executed SDHC Data Backup in WBM', passed: s.telemetry.completedDataBackup, detail: s.telemetry.completedDataBackup ? `Backup OK (${s.lastBackupTimestamp})` : 'Klik Backup pada menu Data Backup WBM' },
        { id: 'm10-rst', labelId: 'Menguji Data Restore dari snapshot / berkas backup', labelEn: 'Tested Data Restore from snapshot / backup file', passed: s.telemetry.completedDataRestore, detail: s.telemetry.completedDataRestore ? 'Restore Terverifikasi' : 'Klik Restore di menu Data Backup WBM' },
        { id: 'm10-syn', labelId: 'Menjalankan Force Multi-Node Sync (3 Node PABX Data in sync)', labelEn: 'Executed Force Multi-Node Sync (3 PABX Nodes Data in sync)', passed: synced, detail: synced ? 'Data in sync (3/3)' : 'Klik Force Multi-Node Sync di menu Networking WBM' }
      );
    }

    const passedCount = checks.filter((c) => c.passed).length;
    const score = Math.round((passedCount / checks.length) * 100);
    const result: ModuleEvaluationResult = {
      moduleId,
      score,
      maxScore: 100,
      passed: score === 100,
      checks,
      evaluatedAt: nowTimestamp().timestamp,
    };
    set((prev) => ({
      evaluations: { ...prev.evaluations, [moduleId]: result },
    }));
    if (score === 100) audioEngine.playSuccessChime();
    return result;
  },

  runModuleSolution: (moduleId) => {
    // Ensure base physical cabling & power are up first
    get().autoWireModule(moduleId);

    if (moduleId === 2) {
      set((s) => {
        const hasNew = s.wbmAccounts.some((a) => a.username === 'taruna@system');
        const nextAccounts = hasNew
          ? s.wbmAccounts
          : [
              ...s.wbmAccounts,
              {
                id: 'acc-sol-2',
                username: 'taruna@system',
                password: 'taruna1',
                role: 'Advanced' as const,
                fullName: 'Taruna Praktikum PABX',
                firstName: 'Taruna',
                lastName: 'Praktikum',
                createdAt: nowTimestamp().dateIso,
              },
            ];
        return {
          wbmAccounts: nextAccounts,
          wbmSessionUser: nextAccounts[0],
          telemetry: { ...s.telemetry, testedRbacNonExpertLogin: true },
          lastCallNotice: 'Solusi Modul 02 diterapkan: Akun taruna@system (Advanced) dibuat & RBAC diverifikasi.',
        };
      });
    } else if (moduleId === 3) {
      set((s) => ({
        telemetry: { ...s.telemetry, unlockedPhoneAdminMenu: true, completedInternalCall: true },
        lastCallNotice: 'Solusi Modul 03 diterapkan: IP Phone terdaftar ke 172.16.10.10 & uji panggil internal selesai.',
      }));
    } else if (moduleId === 4) {
      set((s) => ({
        callGroups: s.callGroups.map((g) =>
          g.number === '1000' ? { ...g, members: ['1111', '2222', '3333', '4444'], type: 'Group' } : g
        ),
        telemetry: { ...s.telemetry, testedCallGroupCall: true },
        lastCallNotice: 'Solusi Modul 04 diterapkan: Call Group 1000 diatur dengan 4 anggota (1111, 2222, 3333, 4444).',
      }));
    } else if (moduleId === 5) {
      set((s) => ({
        pickupGroups: s.pickupGroups.map((pg, idx) =>
          idx === 0 ? { ...pg, members: ['1111', '2222', '3333'] } : pg
        ),
        extensions: s.extensions.map((e) =>
          e.callno === '2222'
            ? {
                ...e,
                keyProgramming: [
                  { keyIndex: 1, fn: 'Pickup - group', value: 'Terminal Ops Pickup', label: 'Pickup Grp' },
                  { keyIndex: 2, fn: 'None', value: '', label: 'Key 2' },
                ],
              }
            : e
        ),
        telemetry: { ...s.telemetry, completedCallPickup: true },
        lastCallNotice: 'Solusi Modul 05 diterapkan: Key 1 pada Ext 2222 (Informasi) diprogram ke Pickup - group & diverifikasi.',
      }));
    } else if (moduleId === 6) {
      set((s) => ({
        sipTrunk: { ...s.sipTrunk, status: 'Registered', restartingSecondsLeft: 0 },
        telemetry: { ...s.telemetry, restartedSipTrunk: true },
        lastCallNotice: 'Solusi Modul 06 diterapkan: MSN 04113605100, Default Entry, COS & Restart SIP Trunk selesai.',
      }));
    } else if (moduleId === 7) {
      set((s) => ({
        blacklist: {
          enabled: true,
          blockAnonymous: true,
          numbers: Array.from(new Set([...s.blacklist.numbers, '+628129999000', '+62819+'])),
        },
        telemetry: { ...s.telemetry, testedBlacklistRejection: true },
        lastCallNotice: 'Solusi Modul 07 diterapkan: Blacklist diaktifkan (+628129999000, +62819+) & pengujian tolak selesai.',
      }));
    } else if (moduleId === 8) {
      set((s) => ({
        billingLoggedIn: true,
        telemetry: {
          ...s.telemetry,
          completedAttendantConsultation: true,
          completedAttendantTransfer: true,
          exportedBillingReport: true,
        },
        lastCallNotice: 'Solusi Modul 08 diterapkan: Attendant Hold/Transfer & Audit Billing Export selesai.',
      }));
    } else if (moduleId === 9) {
      set((s) => ({
        callForwardings: s.callForwardings.map((r) => ({ ...r, enabled: true })),
        teams: s.teams.map((t) => ({ ...t, enabled: true })),
        mobileRules: s.mobileRules.map((m) => ({ ...m, enabled: true })),
        execSecRules: s.execSecRules.map((e) => ({ ...e, screeningEnabled: true })),
        ucdQueues: s.ucdQueues.map((q) => ({
          ...q,
          enabled: true,
          agents: q.agents.map((a, idx) => ({ ...a, loggedIn: idx < 2 ? true : a.loggedIn })),
        })),
        telemetry: { ...s.telemetry, testedAdvancedTelephony: true },
        lastCallNotice: 'Solusi Modul 09 diterapkan: CFW, Team, Mobile One-Number, Exec/Sec & UCD Queue 2000 aktif & teruji.',
      }));
    } else if (moduleId === 10) {
      set((s) => ({
        extensions: s.extensions.map((e) => ({
          ...e,
          ipUserLicensed: true,
          cos: e.callno === '1111' ? 'International' : e.cos,
        })),
        sipTrunk: { ...s.sipTrunk, status: 'Registered', restartingSecondsLeft: 0 },
        activeFaultLabel: null,
      }));
      get().runIcmpPing('172.24.8.1');
      get().runDataBackup('Modul 10 Verified Backup');
      const snapId = get().backupSnapshots[0]?.id;
      if (snapId) get().restoreBackupSnapshot(snapId);
      get().forceMultiNodeSync();
      set({
        lastCallNotice: 'Solusi Modul 10 diterapkan: License, Ping 172.24.8.1, Backup, Restore & Multi-Node Sync 100% lulus.',
      });
    }

    get().evaluateModule(moduleId);
  },

  rebootPabx: () => {
    audioEngine.stopTone();
    set({
      power: { ...DEFAULT_POWER },
      cables: STANDARD_SLD_CABLES.map((c) => ({ ...c })),
      wbmAccounts: INITIAL_WBM_ACCOUNTS.map((a) => ({ ...a })),
      wbmSessionUser: null,
      wbmFailedAttempts: 0,
      wbmLockoutUntil: null,
      extensions: INITIAL_EXTENSIONS.map((e) => ({ ...e, keyProgramming: e.keyProgramming.map((k) => ({ ...k })) })),
      callGroups: INITIAL_CALL_GROUPS.map((g) => ({ ...g, members: [...g.members] })),
      pickupGroups: INITIAL_PICKUP_GROUPS.map((p) => ({ ...p, members: [...p.members] })),
      blacklist: { enabled: false, blockAnonymous: false, numbers: ['+628129999000'] },
      sipTrunk: {
        providerName: 'TELKOM',
        gatewayIp: '172.24.8.1',
        transport: 'UDP',
        mediaEncryption: 'RTP',
        port: 5060,
        authId: '04113605100',
        status: 'Registered',
        restartingSecondsLeft: 0,
        msnEntries: INITIAL_MSN_ENTRIES.map((m) => ({ ...m })),
      },
      basicInstall: { ...INITIAL_BASIC_INSTALL, errorLogs: [...INITIAL_BASIC_INSTALL.errorLogs] },
      cosSystem: {
        ...INITIAL_COS_SYSTEM,
        emergencyNumbers: [...INITIAL_COS_SYSTEM.emergencyNumbers],
        allowedPrefixes: [...INITIAL_COS_SYSTEM.allowedPrefixes],
        blockedPrefixes: [...INITIAL_COS_SYSTEM.blockedPrefixes],
      },
      callForwardings: INITIAL_FORWARDINGS.map((f) => ({ ...f })),
      teams: INITIAL_TEAMS.map((t) => ({ ...t, members: [...t.members] })),
      mobileRules: INITIAL_MOBILE_RULES.map((m) => ({ ...m })),
      execSecRules: INITIAL_EXEC_SEC.map((r) => ({ ...r, secretaryExts: [...r.secretaryExts] })),
      ucdQueues: INITIAL_UCD_QUEUES.map((q) => ({ ...q, agents: q.agents.map((a) => ({ ...a })) })),
      attendantSettings: { ...INITIAL_ATTENDANT_SETTINGS },
      ucSmart: { ...INITIAL_UC_SMART, messages: [...INITIAL_UC_SMART.messages] },
      cloudServices: { ...INITIAL_CLOUD_SERVICES },
      licenseQuota: { ...INITIAL_LICENSE_QUOTA },
      backupSnapshots: [],
      multiNodeSyncStatus: 'Data in sync',
      lastBackupTimestamp: '2026-12-07 06:00:00',
      icmpPingHistory: [],
      activeFaultLabel: null,
      phones: INITIAL_PHONES.map((p) => ({ ...p })),
      activeCalls: [],
      blfTiles: INITIAL_BLF_TILES.map((b) => ({ ...b })),
      phonebook: INITIAL_PHONEBOOK.map((p) => ({ ...p })),
      nightAnswerActive: false,
      cdrRecords: INITIAL_CDR.map((r) => ({ ...r })),
      trunkTraces: [],
      billingLoggedIn: false,
      telemetry: { ...DEFAULT_TELEMETRY },
      evaluations: {},
      uptimeSeconds: 1,
      lastCallNotice: 'PABX Unify OpenScape Business X8 telah di-reboot ke konfigurasi standar lab.',
    });
  },

  exportConfigJson: () => {
    const s = get();
    return JSON.stringify(
      {
        system: 'Unify OpenScape Business X8',
        firmware: 'osbiz_v2_R7.1.0',
        exportedAt: nowTimestamp().timestamp,
        cables: s.cables,
        extensions: s.extensions,
        callGroups: s.callGroups,
        pickupGroups: s.pickupGroups,
        blacklist: s.blacklist,
        sipTrunk: s.sipTrunk,
        phones: s.phones.map((p) => ({
          id: p.id,
          ipAddress: p.ipAddress,
          gatewayIp: p.gatewayIp,
          serverIp: p.serverIp,
          subscriberNumber: p.subscriberNumber,
        })),
        evaluations: s.evaluations,
      },
      null,
      2
    );
  },
}));
