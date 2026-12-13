import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronRight,
  Globe,
  Lock,
  LogOut,
  Minus,
  MoreVertical,
  Pencil,
  Plus,
  RefreshCw,
  RotateCw,
  ShieldAlert,
  Square,
  Terminal,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import {
  findCablePath,
  isDevicePowered,
  isPhoneRegistered,
  isSipTrunkLinkOperational,
  usePbxStore,
} from '../../store/usePbxStore';
import type {
  CallGroupType,
  ClassOfService,
  ExtensionType,
  KeyProgramFunction,
  PbxExtension,
  WbmAccount,
  WbmRole,
} from '../../types/pbx';
import {
  WbmAdvancedUserTelephony,
  type AdvancedUserTelephonySub,
} from './WbmAdvancedUserTelephony';
import { WbmSystemPanels } from './WbmSystemPanels';
import { NewExtensionSopGuide } from './NewExtensionSopGuide';

type TopSection =
  | 'home'
  | 'administrators'
  | 'setup'
  | 'expert'
  | 'backup'
  | 'license'
  | 'service'
  | 'networking';

type SetupSub =
  | 'basic-install'
  | 'ip-phones'
  | 'up0-analog'
  | 'key-prog'
  | 'call-group'
  | 'call-pickup'
  | 'blacklist'
  | 'uc-smart'
  | 'unified-dir'
  | 'cloud-services'
  | AdvancedUserTelephonySub;
type ExpertSub = 'voice-gateway' | 'ip-diagnostic';
type ServiceSub = 'status' | 'restart';

const ROLE_RANK: Record<WbmRole, number> = {
  Basic: 1,
  Enhanced: 2,
  Advanced: 3,
  Expert: 4,
};

function hasRole(user: WbmAccount | null, minRole: WbmRole): boolean {
  if (!user) return false;
  return ROLE_RANK[user.role] >= ROLE_RANK[minRole];
}

const WizardFrame: React.FC<{
  title: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}> = ({ title, children, footer }) => (
  <div className="bg-white border border-[#b9c0c7] shadow-sm rounded-[3px] overflow-hidden">
    <div className="bg-[#8dc63f] text-white px-2.5 py-1.5 flex items-center justify-between">
      <span className="text-[11px] font-bold tracking-tight truncate">{title}</span>
      <span className="w-4 h-4 rounded-[2px] bg-[#c9302c] text-white text-[10px] font-bold flex items-center justify-center leading-none">
        ×
      </span>
    </div>
    <div className="p-2.5 text-[#22252a]">{children}</div>
    {footer && (
      <div className="px-2.5 py-1.5 bg-[#f0f2f5] border-t border-[#d4d8dd] flex items-center justify-between gap-2">
        {footer}
      </div>
    )}
  </div>
);

const WbmUptimeClock: React.FC = () => {
  const uptimeSeconds = usePbxStore((s) => s.uptimeSeconds);
  const days = Math.floor(uptimeSeconds / 86400);
  const h = Math.floor((uptimeSeconds % 86400) / 3600);
  const m = Math.floor((uptimeSeconds % 3600) / 60);
  const s = uptimeSeconds % 60;
  return (
    <div className="font-mono text-right tabular-nums">
      {days}d {String(h).padStart(2, '0')}:{String(m).padStart(2, '0')}:{String(s).padStart(2, '0')}
    </div>
  );
};

export const WbmSimulator: React.FC = () => {
  const power = usePbxStore((s) => s.power);
  const cables = usePbxStore((s) => s.cables);
  const wbmAccounts = usePbxStore((s) => s.wbmAccounts);
  const wbmSessionUser = usePbxStore((s) => s.wbmSessionUser);
  const wbmFailedAttempts = usePbxStore((s) => s.wbmFailedAttempts);
  const wbmLockoutUntil = usePbxStore((s) => s.wbmLockoutUntil);
  const extensions = usePbxStore((s) => s.extensions);
  const callGroups = usePbxStore((s) => s.callGroups);
  const pickupGroups = usePbxStore((s) => s.pickupGroups);
  const blacklist = usePbxStore((s) => s.blacklist);
  const sipTrunk = usePbxStore((s) => s.sipTrunk);
  const phones = usePbxStore((s) => s.phones);
  const lastBackupTimestamp = usePbxStore((s) => s.lastBackupTimestamp);
  const icmpPingHistory = usePbxStore((s) => s.icmpPingHistory);
  const activeFaultLabel = usePbxStore((s) => s.activeFaultLabel);
  const lastCallNotice = usePbxStore((s) => s.lastCallNotice);
  const cloudServices = usePbxStore((s) => s.cloudServices);
  const licenseQuota = usePbxStore((s) => s.licenseQuota);
  const multiNodeSyncStatus = usePbxStore((s) => s.multiNodeSyncStatus);
  const mobileRules = usePbxStore((s) => s.mobileRules);
  const wbmLogin = usePbxStore((s) => s.wbmLogin);
  const wbmLogout = usePbxStore((s) => s.wbmLogout);
  const resetWbmLockout = usePbxStore((s) => s.resetWbmLockout);
  const createWbmAccount = usePbxStore((s) => s.createWbmAccount);
  const updateWbmAccount = usePbxStore((s) => s.updateWbmAccount);
  const deleteWbmAccount = usePbxStore((s) => s.deleteWbmAccount);
  const upsertExtension = usePbxStore((s) => s.upsertExtension);
  const deleteExtension = usePbxStore((s) => s.deleteExtension);
  const updateKeyProgramming = usePbxStore((s) => s.updateKeyProgramming);
  const upsertCallGroup = usePbxStore((s) => s.upsertCallGroup);
  const deleteCallGroup = usePbxStore((s) => s.deleteCallGroup);
  const upsertPickupGroup = usePbxStore((s) => s.upsertPickupGroup);
  const deletePickupGroup = usePbxStore((s) => s.deletePickupGroup);
  const updateBlacklist = usePbxStore((s) => s.updateBlacklist);
  const addBlacklistNumber = usePbxStore((s) => s.addBlacklistNumber);
  const removeBlacklistNumber = usePbxStore((s) => s.removeBlacklistNumber);
  const updateSipTrunkSettings = usePbxStore((s) => s.updateSipTrunkSettings);
  const upsertMsnEntry = usePbxStore((s) => s.upsertMsnEntry);
  const deleteMsnEntry = usePbxStore((s) => s.deleteMsnEntry);
  const restartSipTrunk = usePbxStore((s) => s.restartSipTrunk);
  const runIcmpPing = usePbxStore((s) => s.runIcmpPing);
  const setShowInfoModal = usePbxStore((s) => s.setShowInfoModal);
  const openSopSimulation = usePbxStore((s) => s.openSopSimulation);

  // Login Form
  const [loginUser, setLoginUser] = useState('@fachrunhdyt');
  const [loginPass, setLoginPass] = useState('fachrunhdyt');
  const [loginFeedback, setLoginFeedback] = useState<string | null>(null);

  // Navigation State (synced to store so 3D PC Maintenance laptop display mirrors active view)
  const setWbmActiveSection = usePbxStore((s) => s.setWbmActiveSection);
  const [topSection, setTopSectionState] = useState<TopSection>('home');
  const setTopSection = (sec: TopSection) => {
    setTopSectionState(sec);
    setWbmActiveSection(sec);
  };
  const [setupSub, setSetupSub] = useState<SetupSub>('ip-phones');
  const [expertSub, setExpertSub] = useState<ExpertSub>('voice-gateway');
  const [serviceSub, setServiceSub] = useState<ServiceSub>('status');
  const [diagTab, setDiagTab] = useState<'station' | 'itsp' | 'hw'>('station');
  const [showNewExtSop, setShowNewExtSop] = useState(true);
  const [actionToast, setActionToast] = useState<string | null>(null);

  // Administrators CRUD Form
  const [editingAccId, setEditingAccId] = useState<string | null>(null);
  const [showAccForm, setShowAccForm] = useState(false);
  const [accUsername, setAccUsername] = useState('');
  const [accFirstName, setAccFirstName] = useState('');
  const [accLastName, setAccLastName] = useState('');
  const [accPass, setAccPass] = useState('');
  const [accPassConfirm, setAccPassConfirm] = useState('');
  const [accRole, setAccRole] = useState<WbmRole>('Advanced');

  // Extension Form
  const [editingExtId, setEditingExtId] = useState<string | null>(null);
  const [showExtForm, setShowExtForm] = useState(false);
  const [extCallno, setExtCallno] = useState('');
  const [extFirst, setExtFirst] = useState('');
  const [extLast, setExtLast] = useState('');
  const [extDisplay, setExtDisplay] = useState('');
  const [extDid, setExtDid] = useState('');
  const [extFaxCallno, setExtFaxCallno] = useState('');
  const [extType, setExtType] = useState<ExtensionType>('System Client');
  const [extCos, setExtCos] = useState<ClassOfService>('Local');
  const [extNode, setExtNode] = useState<'PABX-DC' | 'PABX-EX' | 'PABX-CAB'>('PABX-DC');

  // Key Programming
  const [kpExtId, setKpExtId] = useState<string>(extensions[2]?.id || extensions[0]?.id || '');
  const [kpSlot, setKpSlot] = useState<number>(1);
  const [kpFn, setKpFn] = useState<KeyProgramFunction>('Pickup - group');
  const [kpVal, setKpVal] = useState('Terminal Ops Pickup');
  const [kpLabel, setKpLabel] = useState('Pickup Grp');

  // Call Group Form
  const [cgEditId, setCgEditId] = useState<string | null>(null);
  const [cgNum, setCgNum] = useState('1000');
  const [cgName, setCgName] = useState('Airport Information Desk');
  const [cgType, setCgType] = useState<CallGroupType>('Group');
  const [cgMembers, setCgMembers] = useState<string[]>(['1111', '2222', '3333', '4444']);
  const [cgMailbox, setCgMailbox] = useState(false);
  const [cgRecording, setCgRecording] = useState(false);

  // Pickup Group Form
  const [pgName, setPgName] = useState('Terminal Ops Pickup');
  const [pgMembers, setPgMembers] = useState<string[]>(['1111', '2222']);

  // Blacklist Form
  const [blInput, setBlInput] = useState('+62819+');

  // MSN Form
  const [msnDid, setMsnDid] = useState('04113605105');
  const [msnTarget, setMsnTarget] = useState('2222');
  const [msnDefault, setMsnDefault] = useState(false);
  const [msnDesc, setMsnDesc] = useState('Gate Selatan DID');

  // ICMP Ping Diagnostic Form
  const [pingTarget, setPingTarget] = useState('172.24.8.1');

  const isWbmReachable = useMemo(() => {
    if (!isDevicePowered('pabx-dc', power) || !isDevicePowered('pc-maint', power)) return false;
    return !!findCablePath('pc-maint', 'pabx-dc', cables, power);
  }, [power, cables]);

  const trunkOperational = useMemo(
    () => isSipTrunkLinkOperational({ power, cables, sipTrunk }),
    [power, cables, sipTrunk]
  );

  const registeredPhonesCount = useMemo(
    () => phones.filter((p) => isPhoneRegistered(p, { power, cables, extensions }).registered).length,
    [phones, power, cables, extensions]
  );

  const licensedIpCount = useMemo(
    () => extensions.filter((e) => (e.type === 'System Client' || e.type === 'SIP Client') && e.ipUserLicensed).length,
    [extensions]
  );
  const totalIpExts = useMemo(
    () => extensions.filter((e) => e.type === 'System Client' || e.type === 'SIP Client').length,
    [extensions]
  );

  const showToast = (msg: string) => {
    setActionToast(msg);
    setTimeout(() => setActionToast(null), 4000);
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const res = wbmLogin(loginUser, loginPass);
    setLoginFeedback(res.ok ? null : res.msg);
    if (res.ok) setTopSection('home');
  };

  const openEditExt = (ext: PbxExtension) => {
    setEditingExtId(ext.id);
    setExtCallno(ext.callno);
    setExtFirst(ext.firstName);
    setExtLast(ext.lastName);
    setExtDisplay(ext.displayName);
    setExtDid(ext.did);
    setExtFaxCallno(ext.faxCallno || '');
    setExtType(ext.type);
    setExtCos(ext.cos);
    setExtNode(ext.node);
    setShowExtForm(true);
  };

  const openNewExt = (prefill?: {
    callno: string;
    firstName: string;
    lastName: string;
    displayName: string;
    did: string;
    type: ExtensionType;
    cos: ClassOfService;
  }) => {
    setEditingExtId(null);
    setExtCallno(prefill?.callno || '');
    setExtFirst(prefill?.firstName || '');
    setExtLast(prefill?.lastName || '');
    setExtDisplay(prefill?.displayName || '');
    setExtDid(prefill?.did || '04113605171');
    setExtFaxCallno('');
    setExtType(prefill?.type || 'System Client');
    setExtCos(prefill?.cos || 'Local');
    setExtNode('PABX-DC');
    setShowExtForm(true);
  };

  const handleSaveExt = () => {
    if (!wbmSessionUser) return;
    if (wbmSessionUser.role === 'Basic') {
      if (!editingExtId) {
        showToast('Akses ditolak: Role Basic hanya dapat mengedit Display Name.');
        return;
      }
      const existing = extensions.find((e) => e.id === editingExtId);
      if (!existing) return;
      const res = upsertExtension({ ...existing, displayName: extDisplay });
      showToast(res.msg);
      if (res.ok) setShowExtForm(false);
      return;
    }
    const existing = editingExtId ? extensions.find((e) => e.id === editingExtId) : null;
    const res = upsertExtension({
      id: editingExtId || undefined,
      callno: extCallno.trim(),
      firstName: extFirst.trim() || 'User',
      lastName: extLast.trim() || extCallno.trim(),
      displayName: extDisplay.trim() || `${extFirst} ${extLast}`.trim() || `Ext ${extCallno}`,
      did: extDid.trim(),
      faxCallno: extFaxCallno.trim() || undefined,
      type: extType,
      cos: extCos,
      node: extNode,
      ipUserLicensed: existing ? existing.ipUserLicensed : true,
      keyProgramming: existing?.keyProgramming || [],
    });
    showToast(res.msg);
    if (res.ok) {
      setShowExtForm(false);
      setEditingExtId(null);
    }
  };

  const handleSaveAccount = () => {
    if (!accUsername.trim()) {
      showToast('Login Name wajib diisi.');
      return;
    }
    if (!editingAccId && (!accPass.trim() || accPass !== accPassConfirm)) {
      showToast('Password & Confirm Password wajib sama.');
      return;
    }
    if (editingAccId && accPass && accPass !== accPassConfirm) {
      showToast('Confirm Password tidak cocok.');
      return;
    }
    const fullName = `${accFirstName.trim()} ${accLastName.trim()}`.trim() || accUsername.trim();
    if (editingAccId) {
      const res = updateWbmAccount(editingAccId, {
        username: accUsername.trim(),
        firstName: accFirstName.trim(),
        lastName: accLastName.trim(),
        fullName,
        role: accRole,
        ...(accPass ? { password: accPass } : {}),
      });
      showToast(res.msg);
      if (res.ok) setShowAccForm(false);
    } else {
      const res = createWbmAccount({
        username: accUsername.trim(),
        password: accPass,
        role: accRole,
        firstName: accFirstName.trim(),
        lastName: accLastName.trim(),
        fullName,
      });
      showToast(res.msg);
      if (res.ok) {
        setShowAccForm(false);
        setAccUsername('');
        setAccFirstName('');
        setAccLastName('');
        setAccPass('');
        setAccPassConfirm('');
      }
    }
  };

  const selectKpExtension = (extId: string) => {
    setKpExtId(extId);
    const ext = extensions.find((e) => e.id === extId);
    const existingSlot = ext?.keyProgramming.find((k) => k.keyIndex === kpSlot);
    if (existingSlot) {
      setKpFn(existingSlot.fn);
      setKpVal(existingSlot.value);
      setKpLabel(existingSlot.label);
    }
  };

  const selectKpSlot = (slot: number) => {
    setKpSlot(slot);
    const ext = extensions.find((e) => e.id === kpExtId);
    const existingSlot = ext?.keyProgramming.find((k) => k.keyIndex === slot);
    if (existingSlot) {
      setKpFn(existingSlot.fn);
      setKpVal(existingSlot.value);
      setKpLabel(existingSlot.label);
    } else {
      setKpFn('Pickup - group');
      setKpVal('Terminal Ops Pickup');
      setKpLabel(`Key ${slot}`);
    }
  };

  const lockedOut = !!(wbmLockoutUntil && Date.now() < wbmLockoutUntil);
  const lockoutMinutes = lockedOut ? Math.ceil((wbmLockoutUntil! - Date.now()) / 60000) : 0;

  const isExpert = hasRole(wbmSessionUser, 'Expert');
  const isAdvanced = hasRole(wbmSessionUser, 'Advanced');
  const isEnhanced = hasRole(wbmSessionUser, 'Enhanced');

  const selectedKpExt = extensions.find((e) => e.id === kpExtId) || extensions[0];

  return (
    <div className="flex flex-col h-full bg-[#eef0f2] text-[#22252a] select-text">
      {/* Windows Chrome Browser Frame Header (SOP Pengoperasian p. 5) */}
      <div className="shrink-0 bg-[#dee1e6] border-b border-[#dadce0] select-none">
        {/* Chrome Windows Tab Strip + Window Caption Controls */}
        <div className="flex items-end justify-between pl-2 pt-1 gap-1">
          <div className="flex items-end gap-1 min-w-0">
            {/* Active Chrome Tab */}
            <div className="flex items-center gap-1.5 bg-white text-[#202124] rounded-t-[8px] px-2.5 py-1 text-[10.5px] font-medium max-w-[230px] shadow-[0_-1px_2px_rgba(0,0,0,0.05)]">
              <Globe className="w-3 h-3 text-[#5f6368] shrink-0" />
              <span className="truncate">OpenScape Business Assistant</span>
              <X className="w-3 h-3 text-[#5f6368] shrink-0 ml-1 rounded-full hover:bg-[#e8eaed]" />
            </div>
            <span
              className="mb-1 flex h-5 w-5 items-center justify-center rounded-full text-[#5f6368] hover:bg-[#cfd4dc]"
              aria-hidden="true"
            >
              <Plus className="w-3 h-3" />
            </span>
          </div>

          {/* Windows Minimize / Maximize / Close Buttons */}
          <div className="flex items-center self-stretch -mt-1 text-[#3c4043]">
            <span className="flex h-7 w-8 items-center justify-center hover:bg-[#cfd4dc]" aria-hidden="true">
              <Minus className="w-3 h-3" />
            </span>
            <span className="flex h-7 w-8 items-center justify-center hover:bg-[#cfd4dc]" aria-hidden="true">
              <Square className="w-2.5 h-2.5" />
            </span>
            <span
              className="flex h-7 w-9 items-center justify-center hover:bg-[#e81123] hover:text-white transition-colors"
              aria-hidden="true"
            >
              <X className="w-3.5 h-3.5" />
            </span>
          </div>
        </div>

        {/* Chrome Navigation + Omnibox Toolbar */}
        <div className="flex items-center gap-1.5 bg-white px-2 py-1 border-t border-[#e8eaed]">
          <div className="flex items-center gap-0.5 text-[#5f6368] shrink-0">
            <span className="flex h-6 w-6 items-center justify-center rounded-full hover:bg-[#f1f3f4]" aria-hidden="true">
              <ArrowLeft className="w-3.5 h-3.5" />
            </span>
            <span className="flex h-6 w-6 items-center justify-center rounded-full text-[#bdc1c6]" aria-hidden="true">
              <ArrowRight className="w-3.5 h-3.5" />
            </span>
            <span className="flex h-6 w-6 items-center justify-center rounded-full hover:bg-[#f1f3f4]" aria-hidden="true">
              <RotateCw className="w-3 h-3" />
            </span>
          </div>

          {/* Chrome Pill Omnibox */}
          <div className="flex-1 flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#f1f3f4] border border-transparent focus-within:border-[#1a73e8] focus-within:bg-white text-[10.5px] font-sans text-[#3c4043] overflow-hidden select-text">
            <span className="text-[#d93025] font-medium shrink-0 flex items-center gap-1">
              <AlertTriangle className="w-3 h-3" /> Not secure
            </span>
            <span className="text-[#9aa0a6]">|</span>
            <span className="truncate text-[#202124]">
              172.16.10.10
              <span className="text-[#5f6368]">/management/admin/jsp/SiteMain.jsp</span>
            </span>
          </div>

          <span
            className={`text-[10px] font-mono px-1.5 py-0.5 rounded font-semibold shrink-0 ${
              isWbmReachable
                ? 'bg-[#dcfce7] text-[#166534] border border-[#86efac]'
                : 'bg-[#fee2e2] text-[#991b1b] border border-[#fca5a5]'
            }`}
          >
            {isWbmReachable ? 'OK' : 'OFFLINE'}
          </span>
          <span className="flex h-6 w-5 items-center justify-center rounded-full text-[#5f6368] hover:bg-[#f1f3f4] shrink-0" aria-hidden="true">
            <MoreVertical className="w-3.5 h-3.5" />
          </span>
        </div>
      </div>

      {/* Physical Unreachable State */}
      {!isWbmReachable ? (
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center bg-[#f3f4f6]">
          <div className="w-12 h-12 rounded-full bg-[#fee2e2] border border-[#fca5a5] flex items-center justify-center mb-3">
            <XCircle className="w-6 h-6 text-[#dc2626]" />
          </div>
          <h3 className="text-sm font-bold text-[#1f2937] mb-1">
            This site can&apos;t be reached — 172.16.10.10
          </h3>
          <p className="text-xs text-[#4b5563] max-w-xs leading-relaxed">
            Pastikan daya <strong className="text-[#111827]">PABX-DC</strong>,{' '}
            <strong className="text-[#111827]">SW-ALL</strong>, dan{' '}
            <strong className="text-[#111827]">PC-ALL</strong> dalam posisi ON serta kabel UTP{' '}
            <span className="font-mono">PC Maintenance ↔ SW Bandara ↔ PABX-DC</span> terhubung di Lab 3D.
          </p>
        </div>
      ) : !wbmSessionUser ? (
        /* === AUTHENTIC UNIFY LOGIN SCREEN (SOP Pengoperasian pp. 5–6) === */
        <div className="flex-1 flex flex-col justify-between bg-[#2b2e33] text-white p-5 overflow-y-auto">
          {/* Top-right Language Indicator */}
          <div className="flex items-center justify-end">
            <span className="px-2 py-0.5 text-[10px] font-semibold bg-[#3a3e45] border border-[#525861] text-[#d1d5db]">
              EN
            </span>
          </div>

          {/* Center-Left Unify Brand & Inline Login Form */}
          <div className="my-auto max-w-lg mx-auto w-full py-4">
            <div className="flex items-stretch gap-3 mb-5">
              <div className="w-2.5 bg-[#8dc63f] shrink-0" />
              <div>
                <div className="text-[22px] font-light leading-tight text-[#8dc63f] tracking-tight">
                  OpenScape
                </div>
                <div className="text-[22px] font-normal leading-tight text-[#8dc63f] tracking-tight">
                  Business Assistant
                </div>
              </div>
            </div>

            <form onSubmit={handleLogin} className="space-y-3 pl-5">
              <div className="text-xs font-semibold text-[#e5e7eb]">Login</div>
              <div className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-2">
                <div>
                  <label className="block text-[10px] text-[#9ca3af] mb-1">User name</label>
                  <input
                    type="text"
                    value={loginUser}
                    onChange={(e) => setLoginUser(e.target.value)}
                    placeholder="@fachrunhdyt"
                    className="w-full px-2.5 py-1.5 text-xs font-mono bg-white text-[#111827] border border-[#6b7280] focus:outline-none focus:border-[#8dc63f]"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-[#9ca3af] mb-1">Password</label>
                  <input
                    type="password"
                    value={loginPass}
                    onChange={(e) => setLoginPass(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-2.5 py-1.5 text-xs font-mono bg-white text-[#111827] border border-[#6b7280] focus:outline-none focus:border-[#8dc63f]"
                  />
                </div>
                <div className="flex items-end">
                  <button
                    type="submit"
                    disabled={lockedOut}
                    className="w-full sm:w-auto px-4 py-1.5 text-xs font-semibold bg-[#e5e7eb] hover:bg-white text-[#1f2937] border border-[#9ca3af] cursor-pointer disabled:opacity-50"
                  >
                    Login
                  </button>
                </div>
              </div>

              <div className="text-[10.5px] text-[#9ca3af]">
                Password forgotten? Please contact your system administrator.
              </div>

              {loginFeedback && (
                <div className="p-2 bg-[#7f1d1d]/60 border border-[#ef4444]/60 text-[11px] text-[#fecaca] flex items-start gap-2">
                  <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-[#f87171]" />
                  <span>{loginFeedback}</span>
                </div>
              )}

              {lockedOut && (
                <div className="p-2 bg-[#78350f]/60 border border-[#f59e0b]/60 text-[11px] text-[#fde68a] flex items-center justify-between gap-2">
                  <span>Account locked ({lockoutMinutes} min remaining · Failed: {wbmFailedAttempts}x)</span>
                  <button
                    type="button"
                    onClick={() => {
                      resetWbmLockout();
                      setLoginFeedback(null);
                    }}
                    className="px-2 py-0.5 bg-[#f59e0b] text-[#111827] font-bold text-[10px] cursor-pointer shrink-0"
                  >
                    Lab Reset Timer
                  </button>
                </div>
              )}

              {/* Lab Quick Credential Hints */}
              <div className="pt-3 border-t border-[#3f444d] space-y-1.5">
                <div className="text-[10px] text-[#9ca3af] uppercase tracking-wider">
                  SOP Lab Credentials (Bandara Sultan Hasanuddin)
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setLoginUser('@fachrunhdyt');
                      setLoginPass('fachrunhdyt');
                      setLoginFeedback(null);
                    }}
                    className="px-2 py-1 bg-[#3a3e45] hover:bg-[#494f59] border border-[#525861] text-[10.5px] font-mono text-[#e5e7eb] cursor-pointer"
                  >
                    @fachrunhdyt / fachrunhdyt (Expert)
                  </button>
                </div>
                <div className="text-[10px] text-[#9ca3af]">
                  Lockout Policy SOP: 3x salah = blokir 5 menit · 8x salah = blokir 160 menit.
                </div>
              </div>
            </form>
          </div>

          {/* Bottom-Left UNIFY Wordmark */}
          <div className="pt-4 flex items-end justify-between border-t border-[#3a3e45]/60">
            <div>
              <div className="text-lg font-extrabold tracking-[0.22em] text-white leading-none">
                UNIFY
              </div>
              <div className="text-[7.5px] tracking-[0.28em] text-[#9ca3af] mt-0.5">
                COMMUNICATE BETTER
              </div>
            </div>
            <div className="text-[10px] font-mono text-[#9ca3af]">
              osbiz_v2_R7.1.0_019 · SLAVE Node
            </div>
          </div>
        </div>
      ) : (
        /* === AUTHENTICATED UNIFY WBM INTERFACE (SOP Pengoperasian pp. 6–35 & SOP Pemeliharaan p. 4) === */
        <div className="flex-1 flex flex-col min-h-0 overflow-hidden bg-[#eef0f2]">
          {/* 1. Dark Charcoal Brand Header */}
          <div className="bg-[#2b2e33] text-white px-3 py-1.5 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2">
              <span className="text-sm font-extrabold tracking-[0.2em] text-white">UNIFY</span>
              <span className="text-[9px] text-[#9ca3af] hidden sm:inline tracking-widest">
                COMMUNICATE BETTER
              </span>
            </div>
            <div className="text-xs font-semibold text-[#e5e7eb]">
              OpenScape Business Assistant
            </div>
          </div>

          {/* 2. Signature Lime-Green Sub-Bar (#8dc63f) */}
          <div className="bg-[#8dc63f] text-white px-3 py-1 flex items-center justify-between text-[11px] shrink-0">
            <div className="flex items-center gap-2 font-semibold truncate">
              <span>Node 2 (SLAVE · 172.16.10.10)</span>
              <span className="px-1.5 py-0.2 bg-black/20 rounded text-[10px] font-mono">
                Role: {wbmSessionUser.role}
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className="font-mono text-[10.5px] hidden sm:inline">{wbmSessionUser.username}</span>
              <button
                onClick={wbmLogout}
                className="flex items-center gap-1 px-2 py-0.5 bg-[#2b2e33] hover:bg-[#1f2226] text-white rounded-[2px] text-[10.5px] font-semibold cursor-pointer"
              >
                <LogOut className="w-3 h-3" /> Logout
              </button>
            </div>
          </div>

          {/* 3. White Main Top Navigation Bar (Exact 8 Unify Items) */}
          <div className="bg-white border-b border-[#c5cbd3] px-2 flex items-center gap-0.5 overflow-x-auto shrink-0">
            {(
              [
                { id: 'home', label: 'Home', minRole: 'Basic' as WbmRole },
                { id: 'administrators', label: 'Administrators', minRole: 'Expert' as WbmRole },
                { id: 'setup', label: 'Setup', minRole: 'Basic' as WbmRole },
                { id: 'expert', label: 'Expert mode', minRole: 'Expert' as WbmRole },
                { id: 'backup', label: 'Data Backup', minRole: 'Advanced' as WbmRole },
                { id: 'license', label: 'License Management', minRole: 'Basic' as WbmRole },
                { id: 'service', label: 'Service Center', minRole: 'Advanced' as WbmRole },
                { id: 'networking', label: 'Networking', minRole: 'Basic' as WbmRole },
              ] as const
            ).map((item) => {
              const allowed = hasRole(wbmSessionUser, item.minRole);
              const active = topSection === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    if (!allowed) {
                      showToast(`Akses ditolak (RBAC): Menu "${item.label}" memerlukan role minimal ${item.minRole}.`);
                      return;
                    }
                    setTopSection(item.id);
                  }}
                  className={`px-2 py-1.5 text-[11px] font-semibold whitespace-nowrap border-b-2 transition-colors flex items-center gap-1 cursor-pointer ${
                    active
                      ? 'border-[#8dc63f] text-[#111827] bg-[#f3f7ec]'
                      : allowed
                      ? 'border-transparent text-[#374151] hover:bg-[#f3f4f6] hover:text-[#111827]'
                      : 'border-transparent text-[#9ca3af] hover:bg-[#f9fafb]'
                  }`}
                >
                  {!allowed && <Lock className="w-2.5 h-2.5 text-[#9ca3af]" />}
                  {item.label}
                </button>
              );
            })}
          </div>

          {/* Toast Feedback Banner */}
          {actionToast && (
            <div className="mx-2.5 mt-2 px-2.5 py-1.5 bg-[#f3f7ec] border border-[#8dc63f] text-[11px] text-[#365314] font-medium flex items-center justify-between gap-2 shrink-0">
              <span>{actionToast}</span>
              <button
                onClick={() => setActionToast(null)}
                className="text-[10px] font-bold text-[#365314] cursor-pointer"
              >
                ×
              </button>
            </div>
          )}

          {/* 4. Main Two-Column Unify Workspace (Left Navigation Tree + Right Content Pane) */}
          <div className="flex-1 flex flex-col sm:flex-row min-h-0 overflow-hidden">
            {/* Left Navigation Tree (Visible on non-Home sections or compact summary on Home) */}
            {topSection !== 'home' && (
              <aside className="sm:w-[158px] shrink-0 bg-[#f6f7f9] border-b sm:border-b-0 sm:border-r border-[#cbd2d9] overflow-y-auto p-1.5 space-y-1">
                <div className="px-2 py-1 bg-[#4b5058] text-white text-[10.5px] font-bold rounded-[2px] flex items-center justify-between">
                  <span className="capitalize">{topSection === 'expert' ? 'Expert mode' : topSection === 'backup' ? 'Data Backup' : topSection === 'license' ? 'License Mgmt' : topSection === 'service' ? 'Service Center' : topSection}</span>
                  <ChevronDown className="w-3 h-3" />
                </div>

                {topSection === 'administrators' && (
                  <div className="space-y-0.5 text-[11px]">
                    <div className="px-2 py-1 rounded-[2px] bg-[#8dc63f] text-white font-semibold">
                      Administrators
                    </div>
                  </div>
                )}

                {topSection === 'setup' && (
                  <div className="space-y-1 text-[10.5px]">
                    <div className="px-1.5 pt-0.5 text-[9.5px] font-bold uppercase text-[#6b7280]">
                      Basic Installation
                    </div>
                    <button
                      onClick={() => {
                        if (!isAdvanced) {
                          showToast('Menu Basic Installation membutuhkan role minimal Advanced.');
                          return;
                        }
                        setSetupSub('basic-install');
                      }}
                      className={`w-full text-left px-2 py-1 rounded-[2px] flex items-center gap-1 cursor-pointer ${
                        setupSub === 'basic-install'
                          ? 'bg-[#8dc63f] text-white font-semibold'
                          : isAdvanced
                          ? 'text-[#374151] hover:bg-[#e5e7eb]'
                          : 'text-[#9ca3af]'
                      }`}
                    >
                      {isAdvanced ? <ChevronRight className="w-3 h-3 shrink-0" /> : <Lock className="w-2.5 h-2.5 shrink-0" />}
                      Initial / Basic / Errors
                    </button>

                    <div className="px-1.5 pt-1 text-[9.5px] font-bold uppercase text-[#6b7280]">
                      Telephones / Subscribers
                    </div>
                    {(
                      [
                        { id: 'ip-phones', label: 'IP / DECT / ISDN' },
                        { id: 'up0-analog', label: 'UP0 / Analog Device' },
                        { id: 'key-prog', label: 'Key Programming' },
                      ] as const
                    ).map((n) => (
                      <button
                        key={n.id}
                        onClick={() => setSetupSub(n.id)}
                        className={`w-full text-left px-2 py-1 rounded-[2px] flex items-center gap-1 cursor-pointer ${
                          setupSub === n.id
                            ? 'bg-[#8dc63f] text-white font-semibold'
                            : 'text-[#374151] hover:bg-[#e5e7eb]'
                        }`}
                      >
                        <ChevronRight className="w-3 h-3 shrink-0" /> {n.label}
                      </button>
                    ))}

                    <div className="px-1.5 pt-1 text-[9.5px] font-bold uppercase text-[#6b7280]">
                      User Telephony (11)
                    </div>
                    {(
                      [
                        { id: 'cos', label: 'Class of Service (COS)', minRole: 'Advanced' as WbmRole },
                        { id: 'station-release', label: 'Station Name / Release', minRole: 'Enhanced' as WbmRole },
                        { id: 'call-group', label: 'Group Call / Hunt', minRole: 'Advanced' as WbmRole },
                        { id: 'call-fwd', label: 'Call Forwarding', minRole: 'Advanced' as WbmRole },
                        { id: 'call-pickup', label: 'Call Pickup', minRole: 'Advanced' as WbmRole },
                        { id: 'team', label: 'Team Configuration', minRole: 'Advanced' as WbmRole },
                        { id: 'mobile', label: 'Mobile Integration', minRole: 'Advanced' as WbmRole },
                        { id: 'exec-sec', label: 'Executive / Secretary', minRole: 'Advanced' as WbmRole },
                        { id: 'ucd', label: 'UCD Queue', minRole: 'Advanced' as WbmRole },
                        { id: 'attendant-cfg', label: 'Attendant Console', minRole: 'Advanced' as WbmRole },
                        { id: 'station-profiles', label: 'Station Profiles', minRole: 'Advanced' as WbmRole },
                      ] as const
                    ).map((n) => {
                      const ok = hasRole(wbmSessionUser, n.minRole);
                      return (
                        <button
                          key={n.id}
                          onClick={() => {
                            if (!ok) {
                              showToast(`Menu ${n.label} membutuhkan role minimal ${n.minRole}.`);
                              return;
                            }
                            setSetupSub(n.id);
                          }}
                          className={`w-full text-left px-2 py-0.5 rounded-[2px] flex items-center gap-1 cursor-pointer ${
                            setupSub === n.id
                              ? 'bg-[#8dc63f] text-white font-semibold'
                              : ok
                              ? 'text-[#374151] hover:bg-[#e5e7eb]'
                              : 'text-[#9ca3af]'
                          }`}
                        >
                          {ok ? <ChevronRight className="w-3 h-3 shrink-0" /> : <Lock className="w-2.5 h-2.5 shrink-0" />}
                          <span className="truncate">{n.label}</span>
                        </button>
                      );
                    })}

                    <div className="px-1.5 pt-1 text-[9.5px] font-bold uppercase text-[#6b7280]">
                      Central &amp; UC Services
                    </div>
                    {(
                      [
                        { id: 'blacklist', label: 'Blacklist Incoming', minRole: 'Advanced' as WbmRole },
                        { id: 'uc-smart', label: 'UC Smart / Voicemail', minRole: 'Advanced' as WbmRole },
                        { id: 'unified-dir', label: 'Unified Directory', minRole: 'Enhanced' as WbmRole },
                        { id: 'cloud-services', label: 'Cloud Services & Data', minRole: 'Advanced' as WbmRole },
                      ] as const
                    ).map((n) => {
                      const ok = hasRole(wbmSessionUser, n.minRole);
                      return (
                        <button
                          key={n.id}
                          onClick={() => {
                            if (!ok) {
                              showToast(`Menu ${n.label} membutuhkan role minimal ${n.minRole}.`);
                              return;
                            }
                            setSetupSub(n.id);
                          }}
                          className={`w-full text-left px-2 py-0.5 rounded-[2px] flex items-center gap-1 cursor-pointer ${
                            setupSub === n.id
                              ? 'bg-[#8dc63f] text-white font-semibold'
                              : ok
                              ? 'text-[#374151] hover:bg-[#e5e7eb]'
                              : 'text-[#9ca3af]'
                          }`}
                        >
                          {ok ? <ChevronRight className="w-3 h-3 shrink-0" /> : <Lock className="w-2.5 h-2.5 shrink-0" />}
                          <span className="truncate">{n.label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {topSection === 'expert' && (
                  <div className="space-y-1 text-[10.5px]">
                    <div className="px-1.5 pt-1 text-[9.5px] font-bold uppercase text-[#6b7280]">
                      Telephony Server
                    </div>
                    <button
                      onClick={() => setExpertSub('voice-gateway')}
                      className={`w-full text-left px-2 py-1 rounded-[2px] flex items-center gap-1 cursor-pointer ${
                        expertSub === 'voice-gateway'
                          ? 'bg-[#8dc63f] text-white font-semibold'
                          : 'text-[#374151] hover:bg-[#e5e7eb]'
                      }`}
                    >
                      <ChevronRight className="w-3 h-3 shrink-0" /> Voice Gateway (ITSP)
                    </button>

                    <div className="px-1.5 pt-1.5 text-[9.5px] font-bold uppercase text-[#6b7280]">
                      Maintenance
                    </div>
                    <button
                      onClick={() => setExpertSub('ip-diagnostic')}
                      className={`w-full text-left px-2 py-1 rounded-[2px] flex items-center gap-1 cursor-pointer ${
                        expertSub === 'ip-diagnostic'
                          ? 'bg-[#8dc63f] text-white font-semibold'
                          : 'text-[#374151] hover:bg-[#e5e7eb]'
                      }`}
                    >
                      <ChevronRight className="w-3 h-3 shrink-0" /> IP Diagnostic (Ping)
                    </button>
                  </div>
                )}

                {topSection === 'backup' && (
                  <div className="px-2 py-1 rounded-[2px] bg-[#8dc63f] text-white text-[11px] font-semibold">
                    SDHC Backup / Restore
                  </div>
                )}

                {topSection === 'license' && (
                  <div className="space-y-0.5 text-[11px]">
                    <div className="px-2 py-1 rounded-[2px] bg-[#8dc63f] text-white font-semibold">
                      IP User
                    </div>
                    <div className="px-2 py-1 text-[10px] text-[#6b7280]">
                      SOP 03/2024: Ceklis IP User License agar IP Phone dapat melakukan panggilan keluar.
                    </div>
                  </div>
                )}

                {topSection === 'service' && (
                  <div className="space-y-1 text-[10.5px]">
                    <div className="px-1.5 pt-1 text-[9.5px] font-bold uppercase text-[#6b7280]">
                      Diagnostics
                    </div>
                    <button
                      onClick={() => setServiceSub('status')}
                      className={`w-full text-left px-2 py-1 rounded-[2px] flex items-center gap-1 cursor-pointer ${
                        serviceSub === 'status'
                          ? 'bg-[#8dc63f] text-white font-semibold'
                          : 'text-[#374151] hover:bg-[#e5e7eb]'
                      }`}
                    >
                      <ChevronRight className="w-3 h-3 shrink-0" /> Status (Station/ITSP)
                    </button>
                    <button
                      onClick={() => setServiceSub('restart')}
                      className={`w-full text-left px-2 py-1 rounded-[2px] flex items-center gap-1 cursor-pointer ${
                        serviceSub === 'restart'
                          ? 'bg-[#8dc63f] text-white font-semibold'
                          : 'text-[#374151] hover:bg-[#e5e7eb]'
                      }`}
                    >
                      <ChevronRight className="w-3 h-3 shrink-0" /> Restart / Reload
                    </button>
                  </div>
                )}

                {topSection === 'networking' && (
                  <div className="px-2 py-1 rounded-[2px] bg-[#8dc63f] text-white text-[11px] font-semibold">
                    Node Synchronization
                  </div>
                )}
              </aside>
            )}

            {/* Right Workspace Pane */}
            <div className="flex-1 overflow-y-auto p-2.5 space-y-2.5">
              {/* === HOME: AUTHENTIC UNIFY METRO TILE DASHBOARD (SOP Pengoperasian p. 6) === */}
              {topSection === 'home' && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-[11px] text-[#4b5563] border-b border-[#cbd2d9] pb-1">
                    <span className="font-bold text-[#1f2937]">System Status and Account</span>
                    <span className="font-mono text-[10px]">
                      Signed in: {wbmSessionUser.username} ({wbmSessionUser.role})
                    </span>
                  </div>

                  {/* Metro Tile Grid */}
                  <div className="grid grid-cols-12 gap-2">
                    {/* Tile 1: OpenScape Business X8 (Dark Charcoal, 7 cols) */}
                    <div className="col-span-12 md:col-span-7 bg-[#32363c] text-white p-3 rounded-[2px] shadow-xs flex flex-col justify-between">
                      <div className="flex items-center justify-between border-b border-white/15 pb-1.5 mb-2">
                        <span className="text-xs font-bold tracking-tight">OpenScape Business X8</span>
                        <span className="text-[10px] font-mono text-[#8dc63f]">SLAVE · Node 2</span>
                      </div>
                      <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[10.5px]">
                        <div className="text-[#9ca3af]">IP Address</div>
                        <div className="font-mono text-right">172.16.10.10</div>
                        <div className="text-[#9ca3af]">MAC ID</div>
                        <div className="font-mono text-right text-[10px]">00:1A:E8:44:2B:10</div>
                        <div className="text-[#9ca3af]">Customer Name</div>
                        <div className="text-right truncate">Bandara Sultan Hasanuddin</div>
                        <div className="text-[#9ca3af]">Sync. State</div>
                        <div
                          className={`text-right font-semibold ${
                            multiNodeSyncStatus === 'Data in sync' ? 'text-[#8dc63f]' : 'text-[#fbbf24]'
                          }`}
                        >
                          {multiNodeSyncStatus}
                        </div>
                        <div className="text-[#9ca3af]">Uptime</div>
                        <WbmUptimeClock />
                        <div className="text-[#9ca3af]">SDHC Health Status</div>
                        <div className="text-right text-[#a3e635] text-[10px]">
                          OK · {lastBackupTimestamp}
                        </div>
                      </div>
                    </div>

                    {/* Tile 2: Licensing (Light Gray, 5 cols) */}
                    <div
                      onClick={() => setTopSection('license')}
                      className="col-span-7 md:col-span-5 bg-[#e2e5e9] hover:bg-[#d7dce2] text-[#1f2937] p-3 rounded-[2px] cursor-pointer transition-colors flex flex-col justify-between"
                    >
                      <div className="text-xs font-bold border-b border-[#c5cbd3] pb-1 mb-1.5">
                        Licensing
                      </div>
                      <div className="space-y-1 text-[10.5px]">
                        <div className="flex justify-between">
                          <span className="text-[#4b5563]">Locking ID</span>
                          <span className="font-mono font-semibold">OSB-UPG-88412</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-[#4b5563]">System ID</span>
                          <span className="font-mono font-semibold">9041155</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-[#4b5563]">IP User Quota</span>
                          <span
                            className={`font-mono font-bold ${
                              licensedIpCount < totalIpExts ? 'text-[#dc2626]' : 'text-[#15803d]'
                            }`}
                          >
                            {licensedIpCount}/{licenseQuota.maxIpUserLicenses}
                          </span>
                        </div>
                      </div>
                      <div className="text-[10px] text-[#3f6212] font-semibold mt-1.5">
                        Open License Management →
                      </div>
                    </div>

                    {/* Tile 3: System Health Checkmark (Signature Lime Green #8dc63f, 4 cols) */}
                    <div
                      onClick={() => {
                        if (isAdvanced) {
                          setTopSection('service');
                          setServiceSub('status');
                        }
                      }}
                      className={`col-span-5 md:col-span-4 p-3 rounded-[2px] text-white flex flex-col items-center justify-center cursor-pointer transition-colors ${
                        activeFaultLabel || !trunkOperational || licensedIpCount < totalIpExts
                          ? 'bg-[#d97706]'
                          : 'bg-[#8dc63f] hover:bg-[#7eb534]'
                      }`}
                    >
                      {activeFaultLabel || !trunkOperational || licensedIpCount < totalIpExts ? (
                        <>
                          <AlertTriangle className="w-10 h-10 text-white stroke-[2.2]" />
                          <div className="text-[11px] font-bold mt-1">Attention</div>
                          <div className="text-[9.5px] opacity-90 text-center">
                            {!trunkOperational
                              ? 'SIP Trunk Down'
                              : licensedIpCount < totalIpExts
                              ? 'Missing IP License'
                              : 'Active Lab Fault'}
                          </div>
                        </>
                      ) : (
                        <>
                          <Check className="w-12 h-12 text-white stroke-[3]" />
                          <div className="text-[11px] font-bold">System Health OK</div>
                        </>
                      )}
                    </div>

                    {/* Tile 4: Inventory (Lime Green #8dc63f, 4 cols) */}
                    <div
                      onClick={() => {
                        setTopSection('setup');
                        setSetupSub('ip-phones');
                      }}
                      className="col-span-6 md:col-span-4 bg-[#8dc63f] hover:bg-[#7eb534] text-white p-3 rounded-[2px] cursor-pointer transition-colors"
                    >
                      <div className="text-xs font-bold border-b border-white/25 pb-1 mb-1">
                        Inventory
                      </div>
                      <div className="space-y-0.5 text-[10px] tabular-nums">
                        <div className="flex justify-between">
                          <span>Active Users</span>
                          <span className="font-mono font-bold">{extensions.length}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>IP Clients (Reg.)</span>
                          <span className="font-mono font-bold">{totalIpExts} ({registeredPhonesCount})</span>
                        </div>
                        <div className="flex justify-between">
                          <span>UP0 / Analog</span>
                          <span className="font-mono font-bold">
                            {extensions.filter((e) => e.type === 'Analog/UP0').length}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span>DECT / Deskshare</span>
                          <span className="font-mono font-bold">
                            {extensions.filter((e) => e.type === 'DECT Phone').length}/
                            {extensions.filter((e) => e.type === 'Deskshare User').length}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span>Mobility / HBS</span>
                          <span className="font-mono font-bold">
                            {mobileRules.filter((m) => m.enabled).length}/1
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Tile 5: Software (Dark Charcoal, 4 cols) */}
                    <div className="col-span-6 md:col-span-4 bg-[#32363c] text-white p-3 rounded-[2px] flex flex-col justify-between">
                      <div className="text-xs font-bold border-b border-white/15 pb-1 mb-1.5">
                        Software
                      </div>
                      <div className="space-y-1 text-[10.5px]">
                        <div className="text-[#9ca3af] text-[9.5px]">SW Version</div>
                        <div className="font-mono text-[#a3e635] font-semibold">osbiz_v2_R7.1.0_019</div>
                        <div className="text-[#9ca3af] text-[9.5px] pt-1">SIP Trunk TELKOM</div>
                        <div
                          className={`font-mono font-semibold ${
                            trunkOperational ? 'text-[#8dc63f]' : 'text-[#f87171]'
                          }`}
                        >
                          {trunkOperational ? 'Registered (172.24.8.1)' : 'Disconnected'}
                        </div>
                      </div>
                    </div>

                    {/* Tile 6: Applications (Dark Charcoal, 6 cols — synced with Cloud Services) */}
                    <div
                      onClick={() => {
                        if (isAdvanced) {
                          setTopSection('setup');
                          setSetupSub('cloud-services');
                        }
                      }}
                      className="col-span-12 md:col-span-6 bg-[#32363c] hover:bg-[#3a3f46] text-white p-3 rounded-[2px] cursor-pointer transition-colors"
                    >
                      <div className="text-xs font-bold border-b border-white/15 pb-1 mb-1.5 flex items-center justify-between">
                        <span>Applications &amp; Cloud Services</span>
                        <span className="text-[9.5px] text-[#8dc63f]">Configure →</span>
                      </div>
                      <div className="grid grid-cols-2 gap-1 text-[10px]">
                        {[
                          { lbl: 'UC Smart', on: cloudServices.ucSmart },
                          { lbl: 'App Launcher', on: cloudServices.appLauncher },
                          { lbl: 'CSTA Connector', on: cloudServices.cstaConnector },
                          { lbl: 'OpenDirectory', on: cloudServices.openDirectory },
                          { lbl: 'UC Suite / XMPP', on: cloudServices.ucSuiteXmpp },
                          { lbl: 'Gate View / Collab', on: cloudServices.gateView || cloudServices.webCollaboration },
                        ].map((svc) => (
                          <div key={svc.lbl} className="flex items-center gap-1.5">
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                svc.on ? 'bg-[#8dc63f]' : 'bg-[#6b7280]'
                              }`}
                            />
                            <span className={svc.on ? 'text-[#e5e7eb]' : 'text-[#9ca3af] line-through'}>
                              {svc.lbl}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Tile 7: Documents & Notifications (6 cols) */}
                    <div className="col-span-12 md:col-span-6 grid grid-cols-2 gap-2">
                      <button
                        onClick={() => setShowInfoModal(true)}
                        className="bg-[#8dc63f] hover:bg-[#7eb534] text-white p-2.5 rounded-[2px] text-left cursor-pointer"
                      >
                        <div className="text-xs font-bold mb-1">Documents</div>
                        <div className="text-[10px] leading-snug opacity-95">
                          SOP Pengoperasian &amp; SOP Pemeliharaan (03/2024)
                        </div>
                      </button>
                      <div className="bg-[#e2e5e9] text-[#1f2937] p-2.5 rounded-[2px]">
                        <div className="text-xs font-bold mb-1">Notifications</div>
                        <div className="text-[10px] leading-snug text-[#374151] line-clamp-3">
                          {activeFaultLabel || lastCallNotice}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* === ADMINISTRATORS (EXPERT ONLY — SOP Pengoperasian pp. 8–10) === */}
              {topSection === 'administrators' && isExpert && (
                <WizardFrame
                  title="Administrators — User Account Management (RBAC)"
                  footer={
                    <>
                      <span className="text-[10px] text-[#4b5563]">
                        Total: {wbmAccounts.length} Accounts · Lockout 3x=5m / 8x=160m
                      </span>
                      <button
                        onClick={() => {
                          setEditingAccId(null);
                          setAccUsername('');
                          setAccFirstName('');
                          setAccLastName('');
                          setAccPass('');
                          setAccPassConfirm('');
                          setAccRole('Advanced');
                          setShowAccForm(true);
                        }}
                        className="px-2.5 py-1 bg-[#e5e7eb] hover:bg-[#d1d5db] border border-[#9ca3af] text-[11px] font-semibold text-[#111827] flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-3 h-3" /> Add
                      </button>
                    </>
                  }
                >
                  <div className="space-y-2.5">
                    <div className="overflow-x-auto border border-[#d1d5db]">
                      <table className="w-full text-[11px] text-left">
                        <thead className="bg-[#e5e7eb] text-[#1f2937]">
                          <tr>
                            <th className="px-2 py-1.5">Login Name</th>
                            <th className="px-2 py-1.5">Full Name</th>
                            <th className="px-2 py-1.5">User Role</th>
                            <th className="px-2 py-1.5 text-right">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#e5e7eb]">
                          {wbmAccounts.map((acc) => (
                            <tr key={acc.id} className="hover:bg-[#f9fafb]">
                              <td className="px-2 py-1.5 font-mono font-semibold text-[#111827]">{acc.username}</td>
                              <td className="px-2 py-1.5 text-[#374151]">{acc.fullName}</td>
                              <td className="px-2 py-1.5">
                                <span
                                  className={`px-1.5 py-0.5 rounded-[2px] text-[10px] font-semibold ${
                                    acc.role === 'Expert'
                                      ? 'bg-[#dcfce7] text-[#166534]'
                                      : acc.role === 'Advanced'
                                      ? 'bg-[#dbeafe] text-[#1e40af]'
                                      : acc.role === 'Enhanced'
                                      ? 'bg-[#fef3c7] text-[#92400e]'
                                      : 'bg-[#f3f4f6] text-[#374151]'
                                  }`}
                                >
                                  {acc.role}
                                </span>
                              </td>
                              <td className="px-2 py-1.5 text-right space-x-1">
                                <button
                                  onClick={() => {
                                    setEditingAccId(acc.id);
                                    setAccUsername(acc.username);
                                    setAccFirstName(acc.firstName || acc.fullName.split(' ')[0] || '');
                                    setAccLastName(acc.lastName || acc.fullName.split(' ').slice(1).join(' ') || '');
                                    setAccPass('');
                                    setAccPassConfirm('');
                                    setAccRole(acc.role);
                                    setShowAccForm(true);
                                  }}
                                  className="px-1.5 py-0.5 bg-[#f3f4f6] hover:bg-[#e5e7eb] border border-[#cbd5e1] text-[10px] cursor-pointer"
                                >
                                  Edit
                                </button>
                                {acc.username !== '@fachrunhdyt' && (
                                  <button
                                    onClick={() => {
                                      deleteWbmAccount(acc.id);
                                      showToast(`Akun ${acc.username} dihapus.`);
                                    }}
                                    className="px-1.5 py-0.5 bg-[#fee2e2] hover:bg-[#fecaca] border border-[#fca5a5] text-[#991b1b] text-[10px] cursor-pointer"
                                  >
                                    Delete
                                  </button>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {showAccForm && (
                      <div className="p-2.5 bg-[#f9fafb] border border-[#8dc63f] rounded-[2px] space-y-2">
                        <div className="text-[11px] font-bold text-[#365314]">
                          {editingAccId ? 'Edit Administrators' : 'Add Administrator Account'}
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-[11px]">
                          <div>
                            <label className="block text-[10px] text-[#4b5563]">Login Name *</label>
                            <input
                              value={accUsername}
                              onChange={(e) => setAccUsername(e.target.value)}
                              placeholder="taruna@system"
                              className="w-full px-2 py-1 bg-white border border-[#cbd5e1] font-mono text-[11px]"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] text-[#4b5563]">User Role *</label>
                            <select
                              value={accRole}
                              onChange={(e) => setAccRole(e.target.value as WbmRole)}
                              className="w-full px-2 py-1 bg-white border border-[#cbd5e1] text-[11px]"
                            >
                              <option value="Basic">Basic</option>
                              <option value="Enhanced">Enhanced</option>
                              <option value="Advanced">Advanced</option>
                              <option value="Expert">Expert</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-[10px] text-[#4b5563]">First Name</label>
                            <input
                              value={accFirstName}
                              onChange={(e) => setAccFirstName(e.target.value)}
                              placeholder="Taruna"
                              className="w-full px-2 py-1 bg-white border border-[#cbd5e1] text-[11px]"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] text-[#4b5563]">Last Name</label>
                            <input
                              value={accLastName}
                              onChange={(e) => setAccLastName(e.target.value)}
                              placeholder="Elektronika"
                              className="w-full px-2 py-1 bg-white border border-[#cbd5e1] text-[11px]"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] text-[#4b5563]">
                              Password {editingAccId ? '(optional)' : '*'}
                            </label>
                            <input
                              type="password"
                              value={accPass}
                              onChange={(e) => setAccPass(e.target.value)}
                              placeholder="••••••••"
                              className="w-full px-2 py-1 bg-white border border-[#cbd5e1] font-mono text-[11px]"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] text-[#4b5563]">Confirm Password</label>
                            <input
                              type="password"
                              value={accPassConfirm}
                              onChange={(e) => setAccPassConfirm(e.target.value)}
                              placeholder="••••••••"
                              className="w-full px-2 py-1 bg-white border border-[#cbd5e1] font-mono text-[11px]"
                            />
                          </div>
                        </div>
                        <div className="flex justify-end gap-1.5 pt-1">
                          <button
                            onClick={() => setShowAccForm(false)}
                            className="px-3 py-1 bg-[#e5e7eb] hover:bg-[#d1d5db] border border-[#9ca3af] text-[11px] font-semibold cursor-pointer"
                          >
                            Abort
                          </button>
                          <button
                            onClick={handleSaveAccount}
                            className="px-3 py-1 bg-[#8dc63f] hover:bg-[#7eb534] text-white border border-[#65a30d] text-[11px] font-semibold cursor-pointer"
                          >
                            OK &amp; Next
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </WizardFrame>
              )}

              {/* === SETUP -> IP TELEPHONES / UP0 & ANALOG === */}
              {topSection === 'setup' && (setupSub === 'ip-phones' || setupSub === 'up0-analog') && (
                <WizardFrame
                  title={`Setup - Wizards - Telephones / Subscribers - ${
                    setupSub === 'ip-phones' ? 'IP Telephones' : 'UP0 / Analog Device'
                  }`}
                  footer={
                    <>
                      <span className="text-[10px] text-[#4b5563]">
                        {wbmSessionUser.role === 'Basic'
                          ? 'Mode Basic: Hanya Display Name dapat diedit.'
                          : 'Klik ikon Edit untuk mengubah COS, DID, atau Type.'}
                      </span>
                      {isEnhanced && (
                        <div className="flex items-center gap-1.5">
                          {setupSub === 'ip-phones' && (
                            <button
                              type="button"
                              onClick={() => setShowNewExtSop((v) => !v)}
                              className="px-2.5 py-1 bg-[#e5e7eb] hover:bg-[#d1d5db] border border-[#9ca3af] text-[#111827] text-[11px] font-semibold cursor-pointer"
                            >
                              {showNewExtSop ? 'Tutup Panduan SOP' : 'Panduan Ekstensi Baru (SOP)'}
                            </button>
                          )}
                          <button
                            onClick={() => openNewExt()}
                            className="px-2.5 py-1 bg-[#8dc63f] hover:bg-[#7eb534] text-white text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                          >
                            <Plus className="w-3 h-3" /> Add Subscriber
                          </button>
                        </div>
                      )}
                    </>
                  }
                >
                  <div className="space-y-2.5">
                    {setupSub === 'ip-phones' && showNewExtSop && (
                      <NewExtensionSopGuide
                        mode="wbm"
                        onFeedback={showToast}
                        onOpenWbmAddForm={(prefill) => openNewExt(prefill)}
                      />
                    )}
                    <div className="overflow-x-auto border border-[#d1d5db]">
                      <table className="w-full text-[11px] text-left tabular-nums">
                        <thead className="bg-[#e5e7eb] text-[#1f2937]">
                          <tr>
                            <th className="px-2 py-1.5">Callno</th>
                            <th className="px-2 py-1.5">Display Name</th>
                            <th className="px-2 py-1.5">Type</th>
                            <th className="px-2 py-1.5">COS</th>
                            <th className="px-2 py-1.5">License</th>
                            <th className="px-2 py-1.5 text-right">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#e5e7eb]">
                          {extensions
                            .filter((e) =>
                              setupSub === 'up0-analog'
                                ? e.type === 'Analog/UP0'
                                : e.type !== 'Analog/UP0'
                            )
                            .map((ext) => (
                              <tr key={ext.id} className="hover:bg-[#f9fafb]">
                                <td className="px-2 py-1.5 font-mono font-bold text-[#111827]">{ext.callno}</td>
                                <td className="px-2 py-1.5">
                                  <div className="font-medium text-[#111827]">{ext.displayName}</div>
                                  <div className="text-[9.5px] font-mono text-[#6b7280]">DID: {ext.did || '-'}</div>
                                </td>
                                <td className="px-2 py-1.5 text-[10.5px] text-[#374151]">{ext.type}</td>
                                <td className="px-2 py-1.5">
                                  <span
                                    className={`px-1.5 py-0.5 rounded-[2px] text-[10px] font-semibold ${
                                      ext.cos === 'Internal'
                                        ? 'bg-[#fef3c7] text-[#92400e]'
                                        : 'bg-[#dcfce7] text-[#166534]'
                                    }`}
                                  >
                                    {ext.cos}
                                  </span>
                                </td>
                                <td className="px-2 py-1.5">
                                  <span
                                    className={`inline-flex items-center gap-1 text-[10px] font-semibold ${
                                      ext.ipUserLicensed ? 'text-[#15803d]' : 'text-[#dc2626]'
                                    }`}
                                  >
                                    <span
                                      className={`w-2 h-2 rounded-full ${
                                        ext.ipUserLicensed ? 'bg-[#22c55e]' : 'bg-[#ef4444]'
                                      }`}
                                    />
                                    {ext.ipUserLicensed ? 'OK' : 'None'}
                                  </span>
                                </td>
                                <td className="px-2 py-1.5 text-right whitespace-nowrap space-x-1">
                                  <button
                                    onClick={() => openEditExt(ext)}
                                    className="px-1.5 py-0.5 bg-[#f3f4f6] hover:bg-[#e5e7eb] border border-[#cbd5e1] text-[10px] cursor-pointer"
                                    title="Edit Subscriber"
                                  >
                                    <Pencil className="w-3 h-3 inline" />
                                  </button>
                                  {isEnhanced && ext.callno !== '1100' && (
                                    <button
                                      onClick={() => {
                                        deleteExtension(ext.id);
                                        showToast(`Ekstensi ${ext.callno} dihapus.`);
                                      }}
                                      className="px-1.5 py-0.5 bg-[#fee2e2] hover:bg-[#fecaca] border border-[#fca5a5] text-[#991b1b] text-[10px] cursor-pointer"
                                      title="Delete"
                                    >
                                      <Trash2 className="w-3 h-3 inline" />
                                    </button>
                                  )}
                                </td>
                              </tr>
                            ))}
                        </tbody>
                      </table>
                    </div>

                    {showExtForm && (
                      <div className="p-2.5 bg-[#f9fafb] border border-[#8dc63f] rounded-[2px] space-y-2">
                        <div className="text-[11px] font-bold text-[#365314]">
                          {editingExtId ? `Edit Subscriber (${extCallno})` : 'New Subscriber'}
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-[11px]">
                          <div>
                            <label className="block text-[10px] text-[#4b5563]">Callno (Ext)</label>
                            <input
                              value={extCallno}
                              disabled={wbmSessionUser.role === 'Basic'}
                              onChange={(e) => setExtCallno(e.target.value)}
                              placeholder="7101"
                              className="w-full px-2 py-1 bg-white border border-[#cbd5e1] font-mono disabled:bg-[#e5e7eb]"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] text-[#4b5563]">Display Name</label>
                            <input
                              value={extDisplay}
                              onChange={(e) => setExtDisplay(e.target.value)}
                              placeholder="Ekstensi Baru 1"
                              className="w-full px-2 py-1 bg-white border border-[#cbd5e1]"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] text-[#4b5563]">First Name</label>
                            <input
                              value={extFirst}
                              disabled={wbmSessionUser.role === 'Basic'}
                              onChange={(e) => setExtFirst(e.target.value)}
                              className="w-full px-2 py-1 bg-white border border-[#cbd5e1] disabled:bg-[#e5e7eb]"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] text-[#4b5563]">Last Name</label>
                            <input
                              value={extLast}
                              disabled={wbmSessionUser.role === 'Basic'}
                              onChange={(e) => setExtLast(e.target.value)}
                              className="w-full px-2 py-1 bg-white border border-[#cbd5e1] disabled:bg-[#e5e7eb]"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] text-[#4b5563]">Type</label>
                            <select
                              value={extType}
                              disabled={wbmSessionUser.role === 'Basic'}
                              onChange={(e) => setExtType(e.target.value as ExtensionType)}
                              className="w-full px-2 py-1 bg-white border border-[#cbd5e1] disabled:bg-[#e5e7eb]"
                            >
                              <option value="System Client">System Client</option>
                              <option value="SIP Client">SIP Client</option>
                              <option value="DECT Phone">DECT Phone</option>
                              <option value="ISDN Device">ISDN Device</option>
                              <option value="Deskshare User">Deskshare User</option>
                              <option value="Analog/UP0">Analog/UP0</option>
                              <option value="No Port">No Port</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-[10px] text-[#4b5563]">Class of Service (COS)</label>
                            <select
                              value={extCos}
                              disabled={wbmSessionUser.role === 'Basic'}
                              onChange={(e) => setExtCos(e.target.value as ClassOfService)}
                              className="w-full px-2 py-1 bg-white border border-[#cbd5e1] disabled:bg-[#e5e7eb]"
                            >
                              <option value="Only Incoming">Only Incoming (COS 0)</option>
                              <option value="Internal">Internal (COS 1)</option>
                              <option value="Local">Local (COS 2)</option>
                              <option value="National">National (COS 3)</option>
                              <option value="International">International (COS 4)</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-[10px] text-[#4b5563]">DID Number</label>
                            <input
                              value={extDid}
                              disabled={wbmSessionUser.role === 'Basic'}
                              onChange={(e) => setExtDid(e.target.value)}
                              className="w-full px-2 py-1 bg-white border border-[#cbd5e1] font-mono disabled:bg-[#e5e7eb]"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] text-[#4b5563]">Fax Callno (Opsional)</label>
                            <input
                              value={extFaxCallno}
                              disabled={wbmSessionUser.role === 'Basic'}
                              onChange={(e) => setExtFaxCallno(e.target.value)}
                              placeholder="mis. 1699"
                              className="w-full px-2 py-1 bg-white border border-[#cbd5e1] font-mono disabled:bg-[#e5e7eb]"
                            />
                          </div>
                          <div className="col-span-2">
                            <label className="block text-[10px] text-[#4b5563]">PABX Node</label>
                            <select
                              value={extNode}
                              disabled={wbmSessionUser.role === 'Basic'}
                              onChange={(e) => setExtNode(e.target.value as 'PABX-DC' | 'PABX-EX' | 'PABX-CAB')}
                              className="w-full px-2 py-1 bg-white border border-[#cbd5e1] disabled:bg-[#e5e7eb]"
                            >
                              <option value="PABX-DC">PABX-DC (172.16.10.10)</option>
                              <option value="PABX-EX">PABX-EX (172.16.20.11)</option>
                              <option value="PABX-CAB">PABX-CAB (172.16.20.12)</option>
                            </select>
                          </div>
                        </div>
                        <div className="flex justify-end gap-1.5 pt-1">
                          <button
                            onClick={() => setShowExtForm(false)}
                            className="px-3 py-1 bg-[#e5e7eb] hover:bg-[#d1d5db] border border-[#9ca3af] text-[11px] font-semibold cursor-pointer"
                          >
                            Abort
                          </button>
                          <button
                            onClick={handleSaveExt}
                            className="px-3 py-1 bg-[#8dc63f] hover:bg-[#7eb534] text-white border border-[#65a30d] text-[11px] font-semibold cursor-pointer"
                          >
                            Save Data
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </WizardFrame>
              )}

              {/* === SETUP -> VISUAL KEY PROGRAMMING (SOP Pengoperasian p. 26) === */}
              {topSection === 'setup' && setupSub === 'key-prog' && (
                <WizardFrame
                  title="Setup - Wizards - Telephones / Subscribers - Key Programming"
                  footer={
                    <>
                      <span className="text-[10px] text-[#4b5563]">
                        OpenScape Desk Phone CP 200/205 Visual Key Assignment
                      </span>
                      <button
                        disabled={!isEnhanced}
                        onClick={() => {
                          if (!kpExtId) return;
                          updateKeyProgramming(kpExtId, kpSlot, kpFn, kpVal, kpLabel);
                          showToast(`Key ${kpSlot} (${kpFn}) disimpan pada Ext ${selectedKpExt?.callno}.`);
                        }}
                        className="px-3 py-1 bg-[#8dc63f] hover:bg-[#7eb534] disabled:opacity-50 text-white text-[11px] font-semibold cursor-pointer"
                      >
                        Save
                      </button>
                    </>
                  }
                >
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <label className="text-[11px] font-semibold text-[#374151] shrink-0">
                        Select Subscriber:
                      </label>
                      <select
                        value={kpExtId}
                        onChange={(e) => selectKpExtension(e.target.value)}
                        className="flex-1 px-2 py-1 text-[11px] bg-white border border-[#cbd5e1]"
                      >
                        {extensions
                          .filter((e) => e.type !== 'Analog/UP0')
                          .map((e) => (
                            <option key={e.id} value={e.id}>
                              {e.callno} — {e.displayName} ({e.type})
                            </option>
                          ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {/* Left: Visual OpenScape CP 200/205 Programmable Keys */}
                      <div className="bg-[#2b2e33] text-white p-3 rounded-[3px] border border-[#4b5058]">
                        <div className="text-[10px] text-[#9ca3af] uppercase tracking-wider mb-2 flex items-center justify-between">
                          <span>OpenScape Desk Phone CP 200/205</span>
                          <span className="font-mono text-[#8dc63f]">Ext {selectedKpExt?.callno}</span>
                        </div>
                        <div className="space-y-1.5">
                          {[1, 2, 3, 4].map((slotIdx) => {
                            const existing = selectedKpExt?.keyProgramming.find((k) => k.keyIndex === slotIdx);
                            const isSelected = kpSlot === slotIdx;
                            return (
                              <button
                                key={slotIdx}
                                type="button"
                                onClick={() => selectKpSlot(slotIdx)}
                                className={`w-full px-2.5 py-1.5 rounded-[2px] border text-left flex items-center justify-between cursor-pointer transition-colors ${
                                  isSelected
                                    ? 'bg-[#8dc63f]/25 border-[#8dc63f] text-white'
                                    : 'bg-[#3a3e45] border-[#525861] text-[#d1d5db] hover:border-[#8dc63f]'
                                }`}
                              >
                                <div className="flex items-center gap-2">
                                  <span
                                    className={`w-2 h-2 rounded-full ${
                                      existing && existing.fn !== 'None' ? 'bg-[#8dc63f]' : 'bg-[#6b7280]'
                                    }`}
                                  />
                                  <span className="text-[11px] font-semibold">Key {slotIdx}</span>
                                </div>
                                <span className="text-[10px] font-mono text-[#a3e635]">
                                  {existing ? existing.fn : 'Unassigned'}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Right: Choose Function List (SOP p. 26) */}
                      <div className="bg-[#f9fafb] border border-[#cbd5e1] p-2.5 rounded-[2px] space-y-2">
                        <div className="text-[11px] font-bold text-[#1f2937]">
                          Choose Function (Key {kpSlot})
                        </div>
                        <div className="space-y-1">
                          {(
                            [
                              'Pickup - group',
                              'Call Forwarding',
                              'Voicemail',
                              'Direct Call',
                              'Redial',
                              'Speed Dial',
                              'BLF Monitor',
                              'None',
                            ] as KeyProgramFunction[]
                          ).map((fnOption) => (
                            <button
                              key={fnOption}
                              type="button"
                              onClick={() => {
                                setKpFn(fnOption);
                                if (fnOption === 'Pickup - group') setKpLabel('Pickup Grp');
                                else if (fnOption === 'Speed Dial') setKpLabel('Speed Dial');
                                else if (fnOption === 'Voicemail') setKpLabel('Voicemail');
                                else if (fnOption === 'Call Forwarding') setKpLabel('Call Fwd');
                              }}
                              className={`w-full text-left px-2 py-1 text-[11px] rounded-[2px] border cursor-pointer ${
                                kpFn === fnOption
                                  ? 'bg-[#8dc63f] text-white border-[#65a30d] font-semibold'
                                  : 'bg-white text-[#374151] border-[#d1d5db] hover:bg-[#f3f4f6]'
                              }`}
                            >
                              {fnOption}
                            </button>
                          ))}
                        </div>
                        <div className="grid grid-cols-2 gap-1.5 pt-1">
                          <div>
                            <label className="block text-[9.5px] text-[#4b5563]">Label</label>
                            <input
                              value={kpLabel}
                              onChange={(e) => setKpLabel(e.target.value)}
                              className="w-full px-2 py-1 bg-white border border-[#cbd5e1] text-[11px]"
                            />
                          </div>
                          <div>
                            <label className="block text-[9.5px] text-[#4b5563]">Target / Group</label>
                            <input
                              value={kpVal}
                              onChange={(e) => setKpVal(e.target.value)}
                              className="w-full px-2 py-1 bg-white border border-[#cbd5e1] text-[11px]"
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </WizardFrame>
              )}

              {/* === SETUP -> GROUP CALL / HUNT GROUP (SOP Pengoperasian pp. 21–24) === */}
              {topSection === 'setup' && setupSub === 'call-group' && isAdvanced && (
                <WizardFrame
                  title="Setup - Wizards - User Telephony - Group Call / Hunt Group"
                  footer={
                    <>
                      <span className="text-[10px] text-[#4b5563]">
                        Group = Parallel Ring · Linear = Top-Down · Cyclical = Rotating
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openSopSimulation(undefined, 'call-group-pickup')}
                          className="px-2.5 py-1 bg-[#2b2e33] hover:bg-black text-white text-[10.5px] font-semibold cursor-pointer whitespace-nowrap"
                        >
                          Mode Simulasi
                        </button>
                        <button
                          onClick={() => {
                            const res = upsertCallGroup({
                              id: cgEditId || undefined,
                              number: cgNum,
                              name: cgName,
                              type: cgType,
                              members: cgMembers,
                              ucMailbox: cgMailbox,
                              recording: cgRecording,
                            });
                            showToast(res.msg);
                            setCgEditId(null);
                          }}
                          className="px-3 py-1 bg-[#8dc63f] hover:bg-[#7eb534] text-white text-[11px] font-semibold cursor-pointer"
                        >
                          Save Data
                        </button>
                      </div>
                    </>
                  }
                >
                  <div className="space-y-2.5">
                    <div className="space-y-1.5">
                      {callGroups.map((cg) => (
                        <div
                          key={cg.id}
                          className="p-2 bg-[#f9fafb] border border-[#d1d5db] flex items-center justify-between gap-2 text-[11px]"
                        >
                          <div>
                            <div className="font-bold text-[#111827]">
                              [{cg.number}] {cg.name}{' '}
                              <span className="px-1.5 py-0.5 ml-1 bg-[#dcfce7] text-[#166534] text-[9.5px] font-semibold">
                                {cg.type}
                              </span>
                            </div>
                            <div className="text-[10px] font-mono text-[#4b5563]">
                              Members ({cg.members.length}): {cg.members.join(', ')}
                            </div>
                          </div>
                          <div className="flex gap-1">
                            <button
                              onClick={() => {
                                setCgEditId(cg.id);
                                setCgNum(cg.number);
                                setCgName(cg.name);
                                setCgType(cg.type);
                                setCgMembers([...cg.members]);
                              }}
                              className="px-2 py-0.5 bg-white border border-[#cbd5e1] text-[10px] cursor-pointer"
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => deleteCallGroup(cg.id)}
                              className="px-2 py-0.5 bg-[#fee2e2] border border-[#fca5a5] text-[#991b1b] text-[10px] cursor-pointer"
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="p-2.5 bg-[#f3f7ec] border border-[#8dc63f] space-y-2 text-[11px]">
                      <div className="font-bold text-[#365314]">
                        {cgEditId ? `Edit Call Group ${cgNum}` : 'Create / Edit Call Group'}
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        <div>
                          <label className="block text-[10px] text-[#4b5563]">Group Number</label>
                          <input
                            value={cgNum}
                            onChange={(e) => setCgNum(e.target.value)}
                            className="w-full px-2 py-1 bg-white border border-[#cbd5e1] font-mono"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] text-[#4b5563]">Group Name</label>
                          <input
                            value={cgName}
                            onChange={(e) => setCgName(e.target.value)}
                            className="w-full px-2 py-1 bg-white border border-[#cbd5e1]"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] text-[#4b5563]">Type</label>
                          <select
                            value={cgType}
                            onChange={(e) => setCgType(e.target.value as CallGroupType)}
                            className="w-full px-2 py-1 bg-white border border-[#cbd5e1]"
                          >
                            <option value="Group">Group (Parallel)</option>
                            <option value="Linear Hunt Group">Linear Hunt Group</option>
                            <option value="Cyclical Hunt Group">Cyclical Hunt Group</option>
                          </select>
                        </div>
                      </div>
                      <div>
                        <label className="block text-[10px] text-[#4b5563] mb-1">
                          Select Group Members (Selected: {cgMembers.length})
                        </label>
                        <div className="flex flex-wrap gap-1.5">
                          {extensions.map((ext) => {
                            const checked = cgMembers.includes(ext.callno);
                            return (
                              <button
                                key={ext.id}
                                type="button"
                                onClick={() =>
                                  setCgMembers((prev) =>
                                    prev.includes(ext.callno)
                                      ? prev.filter((x) => x !== ext.callno)
                                      : [...prev, ext.callno]
                                  )
                                }
                                className={`px-2 py-0.5 text-[10.5px] font-mono border cursor-pointer ${
                                  checked
                                    ? 'bg-[#8dc63f] text-white border-[#65a30d] font-bold'
                                    : 'bg-white text-[#374151] border-[#cbd5e1]'
                                }`}
                              >
                                {checked ? '✓ ' : ''}
                                {ext.callno}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-4 pt-1">
                        <label className="flex items-center gap-1.5 cursor-pointer font-semibold">
                          <input
                            type="checkbox"
                            checked={cgMailbox}
                            onChange={(e) => setCgMailbox(e.target.checked)}
                          />
                          UC Smart Mailbox
                        </label>
                        <label className="flex items-center gap-1.5 cursor-pointer font-semibold">
                          <input
                            type="checkbox"
                            checked={cgRecording}
                            onChange={(e) => setCgRecording(e.target.checked)}
                          />
                          Call Recording
                        </label>
                      </div>
                    </div>
                  </div>
                </WizardFrame>
              )}

              {/* === SETUP -> ADVANCED USER TELEPHONY (9 FULL-PARITY SUB-MODULES) === */}
              {topSection === 'setup' &&
                (setupSub === 'cos' ||
                  setupSub === 'station-release' ||
                  setupSub === 'call-fwd' ||
                  setupSub === 'team' ||
                  setupSub === 'mobile' ||
                  setupSub === 'exec-sec' ||
                  setupSub === 'ucd' ||
                  setupSub === 'attendant-cfg' ||
                  setupSub === 'station-profiles') && (
                  <WbmAdvancedUserTelephony sub={setupSub} showToast={showToast} />
                )}

              {/* === SETUP -> BASIC INSTALL / UC SMART / UNIFIED DIR / CLOUD SERVICES === */}
              {topSection === 'setup' &&
                (setupSub === 'basic-install' ||
                  setupSub === 'uc-smart' ||
                  setupSub === 'unified-dir' ||
                  setupSub === 'cloud-services') && (
                  <WbmSystemPanels
                    panel={setupSub}
                    isEnhanced={isEnhanced}
                    isAdvanced={isAdvanced}
                    showToast={showToast}
                  />
                )}

              {/* === SETUP -> CALL PICKUP (SOP Pengoperasian pp. 25–26) === */}
              {topSection === 'setup' && setupSub === 'call-pickup' && isAdvanced && (
                <WizardFrame
                  title="Setup - Wizards - User Telephony - Call Pickup"
                  footer={
                    <>
                      <span className="text-[10px] text-[#4b5563]">
                        Setelah membuat Pickup Group, program tombol Pickup di Key Programming.
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openSopSimulation(undefined, 'call-group-pickup')}
                          className="px-2.5 py-1 bg-[#2b2e33] hover:bg-black text-white text-[10.5px] font-semibold cursor-pointer whitespace-nowrap"
                        >
                          Mode Simulasi
                        </button>
                        <button
                          onClick={() => {
                            upsertPickupGroup({ name: pgName, members: pgMembers });
                            showToast(`Pickup Group "${pgName}" disimpan.`);
                          }}
                          className="px-3 py-1 bg-[#8dc63f] hover:bg-[#7eb534] text-white text-[11px] font-semibold cursor-pointer"
                        >
                          Save Data
                        </button>
                      </div>
                    </>
                  }
                >
                  <div className="space-y-2.5 text-[11px]">
                    {pickupGroups.map((pg) => (
                      <div
                        key={pg.id}
                        className="p-2 bg-[#f9fafb] border border-[#d1d5db] flex items-center justify-between"
                      >
                        <div>
                          <div className="font-bold text-[#111827]">{pg.name}</div>
                          <div className="text-[10px] font-mono text-[#4b5563]">
                            Members: {pg.members.join(', ')}
                          </div>
                        </div>
                        <button
                          onClick={() => deletePickupGroup(pg.id)}
                          className="px-2 py-0.5 bg-[#fee2e2] border border-[#fca5a5] text-[#991b1b] text-[10px] cursor-pointer"
                        >
                          Delete
                        </button>
                      </div>
                    ))}

                    <div className="p-2.5 bg-[#f3f7ec] border border-[#8dc63f] space-y-2">
                      <div>
                        <label className="block text-[10px] text-[#4b5563]">Pickup Group Name</label>
                        <input
                          value={pgName}
                          onChange={(e) => setPgName(e.target.value)}
                          className="w-full px-2 py-1 bg-white border border-[#cbd5e1]"
                        />
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {extensions.map((ext) => {
                          const checked = pgMembers.includes(ext.callno);
                          return (
                            <button
                              key={ext.id}
                              type="button"
                              onClick={() =>
                                setPgMembers((prev) =>
                                  prev.includes(ext.callno)
                                    ? prev.filter((x) => x !== ext.callno)
                                    : [...prev, ext.callno]
                                )
                              }
                              className={`px-2 py-0.5 font-mono text-[10.5px] border cursor-pointer ${
                                checked
                                  ? 'bg-[#8dc63f] text-white border-[#65a30d] font-bold'
                                  : 'bg-white text-[#374151] border-[#cbd5e1]'
                              }`}
                            >
                              {checked ? '✓ ' : ''}
                              {ext.callno}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </WizardFrame>
              )}

              {/* === SETUP -> BLACKLIST (SOP Pengoperasian pp. 27–28) === */}
              {topSection === 'setup' && setupSub === 'blacklist' && isAdvanced && (
                <WizardFrame
                  title="Setup - Wizards - Central Telephony - Blacklist for Incoming Calls"
                  footer={
                    <span className="text-[10px] text-[#4b5563]">
                      Gunakan format internasional (+62...) atau akhiri dengan + untuk wildcard prefix (mis. +62819+).
                    </span>
                  }
                >
                  <div className="space-y-2.5 text-[11px]">
                    <div className="flex flex-wrap items-center gap-4 p-2 bg-[#f9fafb] border border-[#d1d5db]">
                      <label className="flex items-center gap-1.5 font-semibold cursor-pointer">
                        <input
                          type="checkbox"
                          checked={blacklist.enabled}
                          onChange={(e) => {
                            updateBlacklist({ enabled: e.target.checked });
                            showToast(`Blacklist ${e.target.checked ? 'diaktifkan' : 'dinonaktifkan'}.`);
                          }}
                        />
                        Activate Blacklist for Incoming Calls
                      </label>
                      <label className="flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={blacklist.blockAnonymous}
                          onChange={(e) => updateBlacklist({ blockAnonymous: e.target.checked })}
                        />
                        Block Anonymous Calls
                      </label>
                    </div>

                    <div className="flex gap-1.5">
                      <input
                        value={blInput}
                        onChange={(e) => setBlInput(e.target.value)}
                        placeholder="+628129999000 atau +62819+"
                        className="flex-1 px-2 py-1 bg-white border border-[#cbd5e1] font-mono"
                      />
                      <button
                        onClick={() => {
                          addBlacklistNumber(blInput);
                          showToast(`Nomor ${blInput} ditambahkan ke Blacklist.`);
                          setBlInput('');
                        }}
                        className="px-3 py-1 bg-[#8dc63f] hover:bg-[#7eb534] text-white font-semibold cursor-pointer"
                      >
                        Add Number
                      </button>
                    </div>

                    <div className="border border-[#d1d5db] divide-y divide-[#e5e7eb]">
                      {blacklist.numbers.length === 0 ? (
                        <div className="p-2 text-[#6b7280] text-center">Belum ada nomor diblokir.</div>
                      ) : (
                        blacklist.numbers.map((num) => (
                          <div key={num} className="px-2.5 py-1.5 flex items-center justify-between bg-white">
                            <span className="font-mono font-semibold text-[#991b1b]">{num}</span>
                            <button
                              onClick={() => removeBlacklistNumber(num)}
                              className="px-2 py-0.5 bg-[#fee2e2] border border-[#fca5a5] text-[#991b1b] text-[10px] cursor-pointer"
                            >
                              Remove
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </WizardFrame>
              )}

              {/* === EXPERT MODE -> VOICE GATEWAY / ITSP TELKOM (SOP Pengoperasian pp. 29–34) === */}
              {topSection === 'expert' && expertSub === 'voice-gateway' && isExpert && (
                <WizardFrame
                  title="Expert mode - Telephony Server - Voice Gateway - ITSP (TELKOM) - MSNs"
                  footer={
                    <>
                      <span className="text-[10px] text-[#4b5563]">
                        Validasi SOP: Tepat 1 MSN Entry wajib ditandai Default Entry.
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openSopSimulation(undefined, 'other-features')}
                          className="px-2.5 py-1 bg-[#2b2e33] hover:bg-black text-white text-[10.5px] font-semibold cursor-pointer whitespace-nowrap"
                        >
                          Mode Simulasi
                        </button>
                        <button
                          onClick={() => {
                            restartSipTrunk(true);
                            showToast('Apply & Restart SIP Trunk dijalankan...');
                          }}
                          className="px-3 py-1 bg-[#8dc63f] hover:bg-[#7eb534] text-white text-[11px] font-semibold cursor-pointer"
                        >
                          Apply
                        </button>
                      </div>
                    </>
                  }
                >
                  <div className="space-y-3 text-[11px]">
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-2 bg-[#f9fafb] border border-[#d1d5db]">
                      <div>
                        <label className="block text-[9.5px] text-[#4b5563]">Provider Name</label>
                        <input
                          value={sipTrunk.providerName}
                          onChange={(e) => updateSipTrunkSettings({ providerName: e.target.value })}
                          className="w-full px-2 py-1 bg-white border border-[#cbd5e1] font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-[9.5px] text-[#4b5563]">Gateway IP</label>
                        <input
                          value={sipTrunk.gatewayIp}
                          onChange={(e) => updateSipTrunkSettings({ gatewayIp: e.target.value })}
                          className="w-full px-2 py-1 bg-white border border-[#cbd5e1] font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-[9.5px] text-[#4b5563]">Transport / Media / Port</label>
                        <div className="flex gap-1">
                          <select
                            value={sipTrunk.transport}
                            onChange={(e) =>
                              updateSipTrunkSettings({ transport: e.target.value as 'UDP' | 'TCP' | 'TLS' })
                            }
                            className="px-1 py-1 bg-white border border-[#cbd5e1] font-mono text-[10px]"
                          >
                            <option value="UDP">UDP</option>
                            <option value="TCP">TCP</option>
                            <option value="TLS">TLS</option>
                          </select>
                          <select
                            value={sipTrunk.mediaEncryption}
                            onChange={(e) =>
                              updateSipTrunkSettings({ mediaEncryption: e.target.value as 'RTP' | 'SRTP' })
                            }
                            className="px-1 py-1 bg-white border border-[#cbd5e1] font-mono text-[10px]"
                          >
                            <option value="RTP">RTP</option>
                            <option value="SRTP">SRTP</option>
                          </select>
                          <input
                            type="number"
                            value={sipTrunk.port}
                            onChange={(e) => updateSipTrunkSettings({ port: Number(e.target.value) })}
                            className="w-14 px-1 py-1 bg-white border border-[#cbd5e1] font-mono text-[10px]"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-[9.5px] text-[#4b5563]">Trunk Status</label>
                        <div
                          className={`px-2 py-1 font-mono font-bold text-center border ${
                            trunkOperational
                              ? 'bg-[#dcfce7] text-[#166534] border-[#86efac]'
                              : 'bg-[#fee2e2] text-[#991b1b] border-[#fca5a5]'
                          }`}
                        >
                          {sipTrunk.status}
                        </div>
                      </div>
                    </div>

                    {/* MSN Entries Table */}
                    <div className="overflow-x-auto border border-[#d1d5db]">
                      <table className="w-full text-[11px] text-left">
                        <thead className="bg-[#e5e7eb] text-[#1f2937]">
                          <tr>
                            <th className="px-2 py-1.5">DID / MSN Number</th>
                            <th className="px-2 py-1.5">Target Ext</th>
                            <th className="px-2 py-1.5">Default Entry</th>
                            <th className="px-2 py-1.5 text-right">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#e5e7eb]">
                          {sipTrunk.msnEntries.map((m) => (
                            <tr key={m.id} className="bg-white">
                              <td className="px-2 py-1.5 font-mono font-semibold">{m.didNumber}</td>
                              <td className="px-2 py-1.5 font-mono">{m.targetExtension}</td>
                              <td className="px-2 py-1.5">
                                <button
                                  onClick={() => {
                                    upsertMsnEntry({ ...m, defaultEntry: true });
                                    showToast(`MSN ${m.didNumber} ditetapkan sebagai Default Entry.`);
                                  }}
                                  className={`px-1.5 py-0.5 text-[10px] font-semibold cursor-pointer ${
                                    m.defaultEntry
                                      ? 'bg-[#8dc63f] text-white'
                                      : 'bg-[#f3f4f6] text-[#4b5563] border border-[#cbd5e1]'
                                  }`}
                                >
                                  {m.defaultEntry ? '✓ Default' : 'Set Default'}
                                </button>
                              </td>
                              <td className="px-2 py-1.5 text-right">
                                <button
                                  onClick={() => deleteMsnEntry(m.id)}
                                  className="px-1.5 py-0.5 bg-[#fee2e2] text-[#991b1b] border border-[#fca5a5] text-[10px] cursor-pointer"
                                >
                                  Del
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {/* Add MSN Row */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-2 bg-[#f3f7ec] border border-[#8dc63f]">
                      <input
                        value={msnDid}
                        onChange={(e) => setMsnDid(e.target.value)}
                        placeholder="04113605105"
                        className="px-2 py-1 bg-white border border-[#cbd5e1] font-mono"
                      />
                      <input
                        value={msnTarget}
                        onChange={(e) => setMsnTarget(e.target.value)}
                        placeholder="Ext Target"
                        className="px-2 py-1 bg-white border border-[#cbd5e1] font-mono"
                      />
                      <label className="flex items-center gap-1 text-[10.5px] px-1 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={msnDefault}
                          onChange={(e) => setMsnDefault(e.target.checked)}
                        />
                        Default Entry
                      </label>
                      <button
                        onClick={() => {
                          const res = upsertMsnEntry({
                            didNumber: msnDid,
                            targetExtension: msnTarget,
                            defaultEntry: msnDefault,
                            description: msnDesc,
                          });
                          showToast(res.msg);
                        }}
                        className="px-2.5 py-1 bg-[#8dc63f] hover:bg-[#7eb534] text-white font-semibold cursor-pointer"
                      >
                        + Add MSN
                      </button>
                    </div>
                  </div>
                </WizardFrame>
              )}

              {/* === EXPERT MODE -> MAINTENANCE -> IP DIAGNOSTIC -> ICMP PING (SOP Pemeliharaan p. 4) === */}
              {topSection === 'expert' && expertSub === 'ip-diagnostic' && isExpert && (
                <WizardFrame
                  title="Expert mode - Maintenance - IP Diagnostic - ICMP Request - Ping"
                  footer={
                    <span className="text-[10px] text-[#4b5563]">
                      SOP Pemeliharaan 03/SOP/IPABX/2024: Uji Ping ke IP Gateway SIP Trunk (172.24.8.1).
                    </span>
                  }
                >
                  <div className="space-y-2.5 text-[11px]">
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="font-semibold text-[#374151]">Destination IP:</label>
                      <input
                        value={pingTarget}
                        onChange={(e) => setPingTarget(e.target.value)}
                        placeholder="172.24.8.1"
                        className="flex-1 min-w-[130px] px-2 py-1 bg-white border border-[#cbd5e1] font-mono"
                      />
                      <button
                        onClick={() => {
                          const r = runIcmpPing(pingTarget);
                          showToast(
                            r.reachable
                              ? `Ping ${r.targetIp} berhasil (${r.latencyMs} ms)`
                              : `Ping ${r.targetIp} gagal — 100% packet loss!`
                          );
                        }}
                        className="px-3 py-1 bg-[#8dc63f] hover:bg-[#7eb534] text-white font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        <Terminal className="w-3.5 h-3.5" /> Ping
                      </button>
                    </div>

                    {/* Quick Targets */}
                    <div className="flex flex-wrap gap-1">
                      {[
                        { ip: '172.24.8.1', lbl: 'SIP Trunk TELKOM (172.24.8.1)' },
                        { ip: '172.16.20.11', lbl: 'PABX-EX (172.16.20.11)' },
                        { ip: '172.16.20.12', lbl: 'PABX-CAB (172.16.20.12)' },
                        { ip: '172.16.40.11', lbl: 'IP Phone Elban (172.16.40.11)' },
                      ].map((t) => (
                        <button
                          key={t.ip}
                          type="button"
                          onClick={() => {
                            setPingTarget(t.ip);
                            runIcmpPing(t.ip);
                          }}
                          className="px-2 py-0.5 bg-[#f3f4f6] hover:bg-[#e5e7eb] border border-[#cbd5e1] text-[10px] font-mono cursor-pointer"
                        >
                          {t.lbl}
                        </button>
                      ))}
                    </div>

                    {/* Console Output */}
                    <div className="bg-[#111827] text-[#e5e7eb] font-mono text-[10.5px] p-2.5 rounded-[2px] min-h-[145px] max-h-[220px] overflow-y-auto space-y-2">
                      {icmpPingHistory.length === 0 ? (
                        <div className="text-[#9ca3af]">
                          # Klik tombol &quot;Ping&quot; untuk mengirim ICMP Echo Request dari PABX-DC (172.16.10.10)...
                        </div>
                      ) : (
                        icmpPingHistory.map((res) => (
                          <div key={res.id} className="border-b border-[#374151] pb-2 last:border-0">
                            <div className="flex items-center justify-between text-[10px] mb-1">
                              <span className="text-[#9ca3af]">[{res.timestamp}] {res.targetLabel}</span>
                              <span className={res.reachable ? 'text-[#4ade80] font-bold' : 'text-[#f87171] font-bold'}>
                                {res.reachable ? 'REACHABLE' : 'UNREACHABLE'}
                              </span>
                            </div>
                            {res.lines.map((ln, idx) => (
                              <div key={idx} className={res.reachable ? 'text-[#d1fae5]' : 'text-[#fecaca]'}>
                                {ln}
                              </div>
                            ))}
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </WizardFrame>
              )}

              {/* === LICENSE MANAGEMENT (QUOTA POOL + ACTIVATION) === */}
              {topSection === 'license' && (
                <WbmSystemPanels
                  panel="license"
                  isEnhanced={isEnhanced}
                  isAdvanced={isAdvanced}
                  showToast={showToast}
                />
              )}

              {/* === DATA BACKUP & RESTORE (ADVANCED+) === */}
              {topSection === 'backup' && isAdvanced && (
                <WbmSystemPanels
                  panel="backup"
                  isEnhanced={isEnhanced}
                  isAdvanced={isAdvanced}
                  showToast={showToast}
                />
              )}

              {/* === SERVICE CENTER (ADVANCED+ — SOP Pengoperasian pp. 34–35) === */}
              {topSection === 'service' && isAdvanced && (
                <WizardFrame
                  title={
                    serviceSub === 'status'
                      ? 'Service Center - Diagnostics - Status'
                      : 'Service Center - Restart / Reload'
                  }
                  footer={
                    serviceSub === 'status' ? (
                      <>
                        <span className="text-[10px] text-[#4b5563]">
                          ITSP TELKOM: <strong>{sipTrunk.status}</strong>
                          {sipTrunk.restartingSecondsLeft > 0 && ` (${sipTrunk.restartingSecondsLeft}s)`}
                        </span>
                        <div className="flex gap-1.5">
                          <button
                            onClick={() => {
                              restartSipTrunk(false);
                              showToast('Restart SIP Trunk (20s SOP cycle) dimulai.');
                            }}
                            className="px-2.5 py-1 bg-[#e5e7eb] hover:bg-[#d1d5db] border border-[#9ca3af] text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                          >
                            <RefreshCw className="w-3 h-3" /> Restart (20s)
                          </button>
                          <button
                            onClick={() => {
                              restartSipTrunk(true);
                              showToast('Fast Lab Restart SIP Trunk (2s) dimulai.');
                            }}
                            className="px-2.5 py-1 bg-[#8dc63f] hover:bg-[#7eb534] text-white text-[11px] font-semibold cursor-pointer"
                          >
                            Fast Restart (2s)
                          </button>
                        </div>
                      </>
                    ) : undefined
                  }
                >
                  {serviceSub === 'status' ? (
                    <div className="space-y-2.5 text-[11px]">
                      <div className="flex border-b border-[#cbd5e1]">
                        <button
                          onClick={() => setDiagTab('station')}
                          className={`px-3 py-1 font-semibold border-t border-x rounded-t-[2px] cursor-pointer ${
                            diagTab === 'station'
                              ? 'bg-white text-[#111827] border-[#cbd5e1]'
                              : 'bg-[#f3f4f6] text-[#6b7280] border-transparent'
                          }`}
                        >
                          Station Status
                        </button>
                        <button
                          onClick={() => setDiagTab('itsp')}
                          className={`px-3 py-1 font-semibold border-t border-x rounded-t-[2px] cursor-pointer ${
                            diagTab === 'itsp'
                              ? 'bg-white text-[#111827] border-[#cbd5e1]'
                              : 'bg-[#f3f4f6] text-[#6b7280] border-transparent'
                          }`}
                        >
                          ITSP Status
                        </button>
                        <button
                          onClick={() => setDiagTab('hw')}
                          className={`px-3 py-1 font-semibold border-t border-x rounded-t-[2px] cursor-pointer ${
                            diagTab === 'hw'
                              ? 'bg-white text-[#111827] border-[#cbd5e1]'
                              : 'bg-[#f3f4f6] text-[#6b7280] border-transparent'
                          }`}
                        >
                          HW Status
                        </button>
                      </div>

                      {diagTab === 'station' ? (
                        <div className="overflow-x-auto border border-[#d1d5db]">
                          <table className="w-full text-[10.5px] text-left tabular-nums">
                            <thead className="bg-[#e5e7eb]">
                              <tr>
                                <th className="px-2 py-1">Ext</th>
                                <th className="px-2 py-1">Device</th>
                                <th className="px-2 py-1">IP Address</th>
                                <th className="px-2 py-1">Status</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[#e5e7eb]">
                              {phones.map((ph) => {
                                const st = isPhoneRegistered(ph, { power, cables, extensions });
                                return (
                                  <tr key={ph.id} className="bg-white">
                                    <td className="px-2 py-1 font-mono font-bold">
                                      {ph.subscriberNumber || <span className="text-[#9ca3af] font-normal">Kosong</span>}
                                    </td>
                                    <td className="px-2 py-1">{ph.name}</td>
                                    <td className="px-2 py-1 font-mono">
                                      {ph.ipAddress || <span className="text-[#9ca3af]">Belum Diatur</span>}
                                    </td>
                                    <td className="px-2 py-1">
                                      <span
                                        className={`px-1.5 py-0.5 rounded-[2px] font-semibold ${
                                          st.registered
                                            ? 'bg-[#dcfce7] text-[#166534]'
                                            : 'bg-[#fee2e2] text-[#991b1b]'
                                        }`}
                                      >
                                        {st.reason}
                                      </span>
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      ) : diagTab === 'itsp' ? (
                        <div className="p-3 bg-[#f9fafb] border border-[#d1d5db] space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <div>
                              <div className="font-bold text-[#111827]">
                                ITSP Provider: {sipTrunk.providerName}
                              </div>
                              <div className="text-[10px] font-mono text-[#4b5563]">
                                Gateway {sipTrunk.gatewayIp}:{sipTrunk.port} ({sipTrunk.transport}/{sipTrunk.mediaEncryption}) · Auth ID: {sipTrunk.authId}
                              </div>
                            </div>
                            <span
                              className={`px-2 py-1 font-mono font-bold text-[10.5px] ${
                                trunkOperational
                                  ? 'bg-[#dcfce7] text-[#166534]'
                                  : sipTrunk.status === 'Registering'
                                  ? 'bg-[#fef3c7] text-[#92400e]'
                                  : 'bg-[#fee2e2] text-[#991b1b]'
                              }`}
                            >
                              {sipTrunk.status}
                              {sipTrunk.restartingSecondsLeft > 0 ? ` (${sipTrunk.restartingSecondsLeft}s)` : ''}
                            </span>
                          </div>
                          <div className="pt-1 flex gap-1.5">
                            <button
                              onClick={() => {
                                const res = runIcmpPing(sipTrunk.gatewayIp);
                                showToast(
                                  res.reachable
                                    ? `Diagnose ITSP OK: ${sipTrunk.gatewayIp} reachable (${res.latencyMs}ms)`
                                    : `Diagnose ITSP GAGAL: ${sipTrunk.gatewayIp} tidak dapat dijangkau!`
                                );
                              }}
                              className="px-2.5 py-1 bg-[#e5e7eb] hover:bg-[#d1d5db] border border-[#9ca3af] text-[10.5px] font-semibold cursor-pointer"
                            >
                              Diagnose ITSP ({sipTrunk.gatewayIp})
                            </button>
                          </div>
                        </div>
                      ) : (
                        <WbmSystemPanels
                          panel="hw-status"
                          isEnhanced={isEnhanced}
                          isAdvanced={isAdvanced}
                          showToast={showToast}
                        />
                      )}
                    </div>
                  ) : (
                    <div className="space-y-2 text-[11px]">
                      <p className="text-[#4b5563]">
                        Gunakan tombol di bawah untuk memulai ulang layanan SIP Trunk atau menyegarkan registrasi ekstensi.
                      </p>
                      <button
                        onClick={() => {
                          restartSipTrunk(true);
                          showToast('Reload layanan ITSP SIP Trunk selesai.');
                        }}
                        className="px-3 py-1.5 bg-[#8dc63f] hover:bg-[#7eb534] text-white font-semibold cursor-pointer"
                      >
                        Reload SIP Gateway Service
                      </button>
                    </div>
                  )}
                </WizardFrame>
              )}

              {/* === NETWORKING (3-NODE SYNC + FORCE SYNC) === */}
              {topSection === 'networking' && (
                <WbmSystemPanels
                  panel="networking"
                  isEnhanced={isEnhanced}
                  isAdvanced={isAdvanced}
                  showToast={showToast}
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
