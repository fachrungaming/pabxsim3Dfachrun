export type Language = 'id' | 'en';

export type PowerGroupId =
  | 'SIP-TRUNK'
  | 'PABX-EX'
  | 'PABX-DC'
  | 'PABX-CAB'
  | 'SW-ALL'
  | 'PC-ALL'
  | 'PHONE-ALL';

export type DeviceCategory =
  | 'core-pabx'
  | 'provider-trunk'
  | 'network-switch'
  | 'passive-mdf'
  | 'workstation-pc'
  | 'endpoint-phone'
  | 'mobile-handphone';

export type RightPanelTab =
  | 'wbm'
  | 'attendant'
  | 'billing'
  | 'phone'
  | 'trunk'
  | 'modules';

export type CameraPresetId =
  | 'isometric'
  | 'room-overview'
  | 'top-down'
  | 'pabx-rack'
  | 'mdf-analog'
  | 'pc-maintenance'
  | 'pc-operator'
  | 'pc-billing'
  | 'ip-phone';

export type CableColorId = 'blue' | 'yellow' | 'green' | 'cyan' | 'gray' | 'copper';
export type CableType = 'utp' | 'rj11';

export interface DevicePort {
  id: string; // e.g. "pabx-ex:wan"
  deviceId: string;
  label: string;
  kind: 'wan' | 'lan' | 'trunk' | 'poe' | 'eth' | 'up0' | 'rj11' | 'mdf';
  ipHint?: string;
}

export interface HardwareDevice {
  id: string;
  name: string;
  shortName: string;
  category: DeviceCategory;
  powerGroup: PowerGroupId | null;
  model: string;
  ip?: string;
  subnet?: string;
  role: string;
  position: [number, number, number];
  rotationY?: number;
  ports: DevicePort[];
  linkedTab?: RightPanelTab;
  linkedPhoneId?: string;
}

export interface CableConnection {
  id: string;
  fromPortId: string;
  toPortId: string;
  color: CableColorId;
  type: CableType;
}

export type WbmRole = 'Basic' | 'Enhanced' | 'Advanced' | 'Expert';

export interface WbmAccount {
  id: string;
  username: string;
  password: string;
  role: WbmRole;
  fullName: string;
  firstName?: string;
  lastName?: string;
  createdAt: string;
}

export type ExtensionType =
  | 'No Port'
  | 'System Client'
  | 'SIP Client'
  | 'Deskshare User'
  | 'Analog/UP0'
  | 'DECT Phone'
  | 'ISDN Device';
export type ClassOfService = 'Internal' | 'Only Incoming' | 'Local' | 'National' | 'International';
export type KeyProgramFunction =
  | 'None'
  | 'Pickup - group'
  | 'Call Forwarding'
  | 'Voicemail'
  | 'Direct Call'
  | 'Redial'
  | 'Speed Dial'
  | 'BLF Monitor'
  | 'Call Forward';

export interface KeyProgrammingSlot {
  keyIndex: number; // 1..4
  fn: KeyProgramFunction;
  value: string;
  label: string;
}

export interface PbxExtension {
  id: string;
  callno: string;
  firstName: string;
  lastName: string;
  displayName: string;
  did: string;
  faxCallno?: string;
  faxDid?: string;
  lockCode?: string;
  profileName?: string;
  type: ExtensionType;
  cos: ClassOfService;
  node: 'PABX-DC' | 'PABX-EX' | 'PABX-CAB';
  ipUserLicensed: boolean;
  keyProgramming: KeyProgrammingSlot[];
}

export interface IcmpPingResult {
  id: string;
  targetIp: string;
  targetLabel: string;
  reachable: boolean;
  latencyMs: number;
  lines: string[];
  timestamp: string;
}

export type MaintenanceFaultType = 'license' | 'cos' | 'sip-cable' | 'poe-switch';

export type CallGroupType = 'Group' | 'Linear Hunt Group' | 'Cyclical Hunt Group';

export interface CallGroup {
  id: string;
  number: string;
  name: string;
  type: CallGroupType;
  members: string[]; // callnos
  cyclicalPointer: number;
  ucMailbox?: boolean;
  recording?: boolean;
}

export interface PickupGroup {
  id: string;
  name: string;
  members: string[]; // callnos
}

export interface BlacklistConfig {
  enabled: boolean;
  blockAnonymous: boolean;
  numbers: string[]; // e.g. "+628123456789", "+62811+"
}

export interface MsnEntry {
  id: string;
  didNumber: string; // e.g. "04113605100"
  targetExtension: string; // callno or group number
  defaultEntry: boolean;
  description: string;
}

export interface SipTrunkConfig {
  providerName: string; // TELKOM
  gatewayIp: string; // 172.24.8.1
  transport: 'UDP' | 'TCP' | 'TLS';
  mediaEncryption: 'RTP' | 'SRTP';
  port: number; // 5060
  authId: string; // 04113605100
  status: 'Registered' | 'Registering' | 'Disconnected';
  restartingSecondsLeft: number;
  msnEntries: MsnEntry[];
}

export interface BasicInstallConfig {
  systemIp: string;
  country: string;
  dhcpEnabled: boolean;
  dhcpRangeStart: string;
  dhcpRangeEnd: string;
  dialOutPrefix: string;
  nodeRole: 'Master' | 'Slave';
  nodeId: number;
  masterIp: string;
  tracesEnabled: boolean;
  errorLogs: { id: string; timestamp: string; level: 'INFO' | 'WARN' | 'ERROR'; message: string }[];
}

export interface CosSystemConfig {
  emergencyNumbers: string[];
  allowedPrefixes: string[];
  blockedPrefixes: string[];
  nightServiceEnabled: boolean;
}

export interface CallForwardingRule {
  id: string;
  extension: string;
  enabled: boolean;
  onBusyTarget: string; // ext or "Voicemail"
  onTimeoutTarget: string; // ext or "Voicemail"
  timeoutSec: number;
}

export interface TeamConfig {
  id: string;
  name: string;
  mainStation: string;
  members: string[];
  enabled: boolean;
  outboundMasking?: boolean;
}

export interface MobileIntegrationRule {
  id: string;
  extension: string;
  mobileNumber: string;
  enabled: boolean;
  oneNumberActive: boolean;
  label?: string;
}

export interface ExecSecretaryRule {
  id: string;
  executiveExt: string;
  secretaryExts: string[];
  screeningEnabled: boolean;
}

export interface UcdAgent {
  ext: string;
  loggedIn: boolean;
}

export interface UcdQueueConfig {
  id: string;
  number: string;
  name: string;
  agents: UcdAgent[];
  musicOnHold: boolean;
  roundRobinIndex: number;
  enabled?: boolean;
}

export interface AttendantWbmSettings {
  operatorExt: string;
  onBusy: 'Queue' | 'Voicemail' | 'Forward';
  onIncorrectDial: 'Attendant' | 'Disconnect';
  onNoAnswer: 'Recall' | 'Voicemail';
}

export interface VoicemailEntry {
  id: string;
  forExt: string;
  fromNumber: string;
  timestamp: string;
  durationSec: number;
  note: string;
}

export interface UcSmartConfig {
  voicemailEnabled: boolean;
  greetingText: string;
  recordingEnabled: boolean;
  messages: VoicemailEntry[];
}

export interface CloudServicesConfig {
  ucSmart: boolean;
  appLauncher: boolean;
  cstaConnector: boolean;
  openDirectory: boolean;
  ucSuiteXmpp: boolean;
  gateView: boolean;
  webCollaboration: boolean;
}

export interface LicenseQuotaState {
  maxIpUserLicenses: number;
  maxUcSmartLicenses: number;
  lockingId: string;
  macId: string;
  lacKey: string;
}

export interface BackupSnapshot {
  id: string;
  timestamp: string;
  label: string;
  extensions: PbxExtension[];
  callGroups: CallGroup[];
  pickupGroups: PickupGroup[];
  callForwardings: CallForwardingRule[];
  teams: TeamConfig[];
  mobileRules: MobileIntegrationRule[];
  execSecRules: ExecSecretaryRule[];
  ucdQueues: UcdQueueConfig[];
  blacklist: BlacklistConfig;
  sipTrunk: SipTrunkConfig;
}

export interface VirtualPhoneState {
  id: string;
  deviceId: string;
  name: string;
  zone: string;
  hardwareType: 'CP200' | 'SIP3P' | 'ANALOG';
  useDhcp: boolean;
  ipAddress: string;
  subnetMask: string;
  gatewayIp: string;
  serverIp: string;
  terminalNumber: string;
  subscriberNumber: string;
  offHook: boolean;
  dialBuffer: string;
  adminUnlocked: boolean;
  adminMenuPath: string[];
  lcdMessage: string;
}

export type CallType = 'internal' | 'external-in' | 'external-out' | 'analog-in' | 'group' | 'ucd' | 'team';
export type CallStatus = 'ringing' | 'connected' | 'held' | 'recall' | 'queued' | 'parked';

export interface ActiveCall {
  id: string;
  callerNumber: string;
  callerName: string;
  calleeNumber: string;
  calleeName: string;
  targetExtensions: string[]; // multiple if parallel call group / team
  connectedExtension?: string;
  type: CallType;
  status: CallStatus;
  startedAt: number;
  answeredAt?: number;
  isAtAttendant: boolean;
  heldByAttendant?: boolean;
  consultTarget?: string;
  consultConnected?: boolean;
  transferPendingTarget?: string;
  transferStartedAt?: number;
  originRoute: 'internal' | 'sip-trunk' | 'analog-trunk' | 'mobile';
  mobileRingingNumber?: string;
  forwardedFrom?: string;
  screenedFor?: string;
  ucdQueueNumber?: string;
  conferenceParty?: string;
  muted?: boolean;
}

export interface BlfTile {
  id: string;
  extension: string;
  label: string; // max 30 chars
}

export interface PhonebookEntry {
  id: string;
  name: string;
  department: string;
  number: string;
  company?: string;
  mobile?: string;
  vip?: boolean;
}

export interface CallerLogEntry {
  id: string;
  timestamp: string;
  direction: 'Incoming' | 'Outgoing' | 'Transferred' | 'Missed';
  number: string;
  name: string;
  target: string;
}

export interface CdrRecord {
  id: string;
  timestamp: string;
  dateIso: string; // YYYY-MM-DD
  caller: string;
  callerName: string;
  callee: string;
  calleeName: string;
  durationSec: number;
  callCategory: 'Internal' | 'Local' | 'National' | 'International' | 'Incoming DID' | 'Analog Trunk' | 'Mobile';
  costIdr: number;
  billingMode?: 'Per Second' | 'Free';
  ratePerSecIdr?: number;
  status: 'Answered' | 'Rejected (Blacklist)' | 'Rejected (COS)' | 'Rejected (No License)' | 'Missed';
}

export interface PacketPulse {
  id: string;
  cableIds: string[];
  color: '#22d3ee' | '#10b981' | '#f97316' | '#facc15' | '#ef4444' | '#a855f7';
  label: string;
  createdAt: number;
  durationMs: number;
}

export interface GraderCheckItem {
  id: string;
  labelId: string;
  labelEn: string;
  passed: boolean;
  detail: string;
}

export interface ModuleEvaluationResult {
  moduleId: number;
  score: number;
  maxScore: number;
  passed: boolean;
  checks: GraderCheckItem[];
  evaluatedAt: string;
}
