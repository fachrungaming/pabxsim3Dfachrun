import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  CircleDashed,
  DatabaseBackup,
  Forward,
  Globe,
  HardDriveDownload,
  KeyRound,
  Network,
  PhoneCall,
  PhoneForwarded,
  PhoneIncoming,
  PhoneOff,
  Play,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Trash2,
  UserCheck,
  Users,
} from 'lucide-react';
import { isPhoneRegistered, usePbxStore, type TrunkTestTrace } from '../../store/usePbxStore';
import type { CallGroupType, ClassOfService } from '../../types/pbx';

interface SopFeaturesSimulationProps {
  mode: 'call-group-pickup' | 'other-features';
  onGoToPhase?: (phase: 'wbm-extension' | 'phone-endpoint' | 'call-group-pickup' | 'other-features') => void;
  onFinish?: () => void;
}

type GroupPickupSubTab = 'call-group' | 'call-pickup';
type OtherFeatureId =
  | 'blacklist'
  | 'voice-gateway'
  | 'call-forward'
  | 'cos'
  | 'team-ucd'
  | 'backup-sync';
type AdvancedSubId = 'team' | 'exec-sec' | 'mobile' | 'ucd';

export const SopFeaturesSimulation: React.FC<SopFeaturesSimulationProps> = ({
  mode,
  onGoToPhase,
  onFinish,
}) => {
  const power = usePbxStore((s) => s.power);
  const cables = usePbxStore((s) => s.cables);
  const wbmSessionUser = usePbxStore((s) => s.wbmSessionUser);
  const extensions = usePbxStore((s) => s.extensions);
  const phones = usePbxStore((s) => s.phones);
  const callGroups = usePbxStore((s) => s.callGroups);
  const pickupGroups = usePbxStore((s) => s.pickupGroups);
  const blacklist = usePbxStore((s) => s.blacklist);
  const sipTrunk = usePbxStore((s) => s.sipTrunk);
  const callForwardings = usePbxStore((s) => s.callForwardings);
  const ucSmart = usePbxStore((s) => s.ucSmart);
  const cosSystem = usePbxStore((s) => s.cosSystem);
  const teams = usePbxStore((s) => s.teams);
  const execSecRules = usePbxStore((s) => s.execSecRules);
  const mobileRules = usePbxStore((s) => s.mobileRules);
  const ucdQueues = usePbxStore((s) => s.ucdQueues);
  const backupSnapshots = usePbxStore((s) => s.backupSnapshots);
  const lastBackupTimestamp = usePbxStore((s) => s.lastBackupTimestamp);
  const multiNodeSyncStatus = usePbxStore((s) => s.multiNodeSyncStatus);
  const activeCalls = usePbxStore((s) => s.activeCalls);
  const trunkTraces = usePbxStore((s) => s.trunkTraces);
  const icmpPingHistory = usePbxStore((s) => s.icmpPingHistory);
  const lastCallNotice = usePbxStore((s) => s.lastCallNotice);

  const setAllPower = usePbxStore((s) => s.setAllPower);
  const wbmLogin = usePbxStore((s) => s.wbmLogin);
  const upsertCallGroup = usePbxStore((s) => s.upsertCallGroup);
  const deleteCallGroup = usePbxStore((s) => s.deleteCallGroup);
  const upsertPickupGroup = usePbxStore((s) => s.upsertPickupGroup);
  const deletePickupGroup = usePbxStore((s) => s.deletePickupGroup);
  const updateKeyProgramming = usePbxStore((s) => s.updateKeyProgramming);
  const dialFromPhone = usePbxStore((s) => s.dialFromPhone);
  const answerCallOnPhone = usePbxStore((s) => s.answerCallOnPhone);
  const hangupOnPhone = usePbxStore((s) => s.hangupOnPhone);
  const triggerPhonePickupKey = usePbxStore((s) => s.triggerPhonePickupKey);

  const updateBlacklist = usePbxStore((s) => s.updateBlacklist);
  const addBlacklistNumber = usePbxStore((s) => s.addBlacklistNumber);
  const removeBlacklistNumber = usePbxStore((s) => s.removeBlacklistNumber);
  const simulateIncomingTrunkCall = usePbxStore((s) => s.simulateIncomingTrunkCall);
  const upsertMsnEntry = usePbxStore((s) => s.upsertMsnEntry);
  const deleteMsnEntry = usePbxStore((s) => s.deleteMsnEntry);
  const restartSipTrunk = usePbxStore((s) => s.restartSipTrunk);
  const upsertCallForwarding = usePbxStore((s) => s.upsertCallForwarding);
  const deleteCallForwarding = usePbxStore((s) => s.deleteCallForwarding);
  const upsertExtension = usePbxStore((s) => s.upsertExtension);
  const upsertTeam = usePbxStore((s) => s.upsertTeam);
  const upsertExecSec = usePbxStore((s) => s.upsertExecSec);
  const upsertMobileRule = usePbxStore((s) => s.upsertMobileRule);
  const mobileAnswerCall = usePbxStore((s) => s.mobileAnswerCall);
  const mobileHangupCall = usePbxStore((s) => s.mobileHangupCall);
  const mobileOriginateCall = usePbxStore((s) => s.mobileOriginateCall);
  const toggleUcdAgentLogin = usePbxStore((s) => s.toggleUcdAgentLogin);
  const runDataBackup = usePbxStore((s) => s.runDataBackup);
  const restoreBackupSnapshot = usePbxStore((s) => s.restoreBackupSnapshot);
  const forceMultiNodeSync = usePbxStore((s) => s.forceMultiNodeSync);
  const runIcmpPing = usePbxStore((s) => s.runIcmpPing);

  const [notice, setNotice] = useState<string | null>(null);

  // === Fase 3 State: Call Group & Call Pickup ===
  const [gpTab, setGpTab] = useState<GroupPickupSubTab>('call-group');
  const [cgNum, setCgNum] = useState('1005');
  const [cgName, setCgName] = useState('Operasional Bandara Baru');
  const [cgType, setCgType] = useState<CallGroupType>('Linear Hunt Group');
  const [cgMembers, setCgMembers] = useState<string[]>(['1111', '2222', '4444']);
  const [cgMailbox, setCgMailbox] = useState(true);
  const [cgRecording, setCgRecording] = useState(false);
  const [cgCallerPhoneId, setCgCallerPhoneId] = useState('phone-tu');
  const [cgSavedOnce, setCgSavedOnce] = useState(false);
  const [cgTestedOnce, setCgTestedOnce] = useState(false);

  const [pgName, setPgName] = useState('Grup Pickup Ops Terminal');
  const [pgMembers, setPgMembers] = useState<string[]>(['1111', '2222', '3333']);
  const [pgTargetExt, setPgTargetExt] = useState('1111');
  const [pgKeySlot, setPgKeySlot] = useState<number>(2);
  const [pgSavedOnce, setPgSavedOnce] = useState(false);
  const [pgKeySavedOnce, setPgKeySavedOnce] = useState(false);
  const [pgTestedOnce, setPgTestedOnce] = useState(false);

  // === Fase 4 State: Fitur Lainnya ===
  const [featureId, setFeatureId] = useState<OtherFeatureId>('blacklist');
  const [blInput, setBlInput] = useState('+62819+');
  const [blTestCaller, setBlTestCaller] = useState('+62819888777');
  const [lastTrace, setLastTrace] = useState<TrunkTestTrace | null>(null);

  const [msnDid, setMsnDid] = useState('04113605177');
  const [msnTarget, setMsnTarget] = useState('1111');
  const [msnDesc, setMsnDesc] = useState('DID Line Tambahan Ops');
  const [msnMakeDefault, setMsnMakeDefault] = useState(false);

  const [cfwExt, setCfwExt] = useState('2222');
  const [cfwBusyTarget, setCfwBusyTarget] = useState('Voicemail');
  const [cfwTimeoutTarget, setCfwTimeoutTarget] = useState('1111');
  const [cfwTimeoutSec, setCfwTimeoutSec] = useState(15);

  const [cosExtCallno, setCosExtCallno] = useState('1111');
  const [cosTargetLevel, setCosTargetLevel] = useState<ClassOfService>('National');

  const [advTab, setAdvTab] = useState<AdvancedSubId>('team');
  const [teamName, setTeamName] = useState('Tim Koordinasi Elban-Info');
  const [teamMain, setTeamMain] = useState('1111');
  const [teamMembers, setTeamMembers] = useState<string[]>(['2222', '3333']);
  const [teamMask, setTeamMask] = useState(true);

  const [esExec, setEsExec] = useState('4444');
  const [esSec, setEsSec] = useState('2222');

  const [mobExt, setMobExt] = useState('1111');
  const [mobNumber, setMobNumber] = useState('+62811444555');

  const [backupLabel, setBackupLabel] = useState('Backup SOP Harian');

  const ensureReadyWbm = () => {
    if (!power['PC-ALL'] || !power['PABX-DC'] || !power['SW-ALL'] || !power['PHONE-ALL']) {
      setAllPower(true);
    }
    if (!wbmSessionUser || wbmSessionUser.role === 'Basic' || wbmSessionUser.role === 'Enhanced') {
      wbmLogin('@fachrunhdyt', 'fachrunhdyt');
    }
  };

  const isExpert = !!wbmSessionUser && wbmSessionUser.role === 'Expert';
  const isAdvanced = !!wbmSessionUser && (wbmSessionUser.role === 'Advanced' || wbmSessionUser.role === 'Expert');

  const registeredPhones = useMemo(
    () =>
      phones.filter(
        (p) =>
          p.subscriberNumber.trim() !== '' &&
          isPhoneRegistered(p, { power, cables, extensions }).registered
      ),
    [phones, power, cables, extensions]
  );

  // Active call matching Call Group or Pickup test
  const cgActiveCall = useMemo(
    () => activeCalls.find((c) => c.calleeNumber === cgNum || c.type === 'group'),
    [activeCalls, cgNum]
  );

  const pickupMemberPhones = useMemo(
    () =>
      phones.filter(
        (p) => p.subscriberNumber.trim() !== '' && pgMembers.includes(p.subscriberNumber.trim())
      ),
    [phones, pgMembers]
  );

  const targetPickupExtObj = extensions.find((e) => e.callno === pgTargetExt);
  const hasPickupKeyConfigured =
    !!targetPickupExtObj && targetPickupExtObj.keyProgramming.some((k) => k.fn === 'Pickup - group');

  // === Handlers for Call Group ===
  const handleSaveCallGroup = () => {
    ensureReadyWbm();
    if (!cgNum.trim() || cgMembers.length === 0) {
      setNotice('Nomor Call Group dan minimal 1 anggota ekstensi wajib diisi.');
      return;
    }
    const existing = callGroups.find((g) => g.number === cgNum.trim());
    const res = upsertCallGroup({
      id: existing?.id,
      number: cgNum.trim(),
      name: cgName.trim() || `Group ${cgNum.trim()}`,
      type: cgType,
      members: cgMembers,
      ucMailbox: cgMailbox,
      recording: cgRecording,
    });
    if (res.ok) {
      setCgSavedOnce(true);
      setNotice(`Call Group [${cgNum.trim()}] "${cgName}" (${cgType}) tersimpan di WBM.`);
    } else {
      setNotice(res.msg);
    }
  };

  const handleTestCallGroup = () => {
    ensureReadyWbm();
    if (!callGroups.some((g) => g.number === cgNum.trim())) {
      handleSaveCallGroup();
    }
    const callerPhone = registeredPhones.find((p) => p.id === cgCallerPhoneId) || registeredPhones[0];
    if (!callerPhone) {
      setNotice('Pastikan ada pesawat IP Phone yang teregistrasi untuk menguji panggilan.');
      return;
    }
    dialFromPhone(callerPhone.id, cgNum.trim());
    setCgTestedOnce(true);
    setNotice(`Uji panggil dari Ext ${callerPhone.subscriberNumber} ke Call Group ${cgNum.trim()} (${cgType}).`);
  };

  // === Handlers for Call Pickup ===
  const handleSavePickupGroup = () => {
    ensureReadyWbm();
    if (pgMembers.length < 2) {
      setNotice('Pilih minimal 2 anggota ekstensi dalam Pickup Group agar fitur penjemputan berfungsi.');
      return;
    }
    const existing = pickupGroups.find((pg) => pg.name === pgName.trim());
    upsertPickupGroup({
      id: existing?.id,
      name: pgName.trim() || 'Pickup Group Baru',
      members: pgMembers,
    });
    setPgSavedOnce(true);
    setNotice(`Pickup Group "${pgName}" (${pgMembers.join(', ')}) tersimpan di WBM.`);
  };

  const handleSavePickupKey = () => {
    ensureReadyWbm();
    const extObj = extensions.find((e) => e.callno === pgTargetExt);
    if (!extObj) {
      setNotice(`Ekstensi ${pgTargetExt} tidak ditemukan.`);
      return;
    }
    updateKeyProgramming(extObj.id, pgKeySlot, 'Pickup - group', pgName.trim(), 'Pickup Grp');
    setPgKeySavedOnce(true);
    setNotice(`Key ${pgKeySlot} pada Ext ${extObj.callno} (${extObj.displayName}) diprogram sebagai "Pickup - group".`);
  };

  const handleSimulateRingPeerForPickup = () => {
    ensureReadyWbm();
    // Pick a peer in pgMembers different from pgTargetExt, and a caller outside or another phone
    const peerExt = pgMembers.find((m) => m !== pgTargetExt) || '2222';
    const callerPh =
      registeredPhones.find(
        (p) => p.subscriberNumber !== pgTargetExt && p.subscriberNumber !== peerExt
      ) || registeredPhones.find((p) => p.subscriberNumber !== peerExt);
    if (!callerPh) {
      setNotice('Tidak ada pesawat pemanggil tersedia.');
      return;
    }
    dialFromPhone(callerPh.id, peerExt);
    setNotice(`Simulasi: Ext ${callerPh.subscriberNumber} memanggil rekan grup Ext ${peerExt} (Sedang berdering!).`);
  };

  const handleTriggerPickup = () => {
    const pickerPhone = phones.find((p) => p.subscriberNumber === pgTargetExt);
    if (!pickerPhone) {
      setNotice(`Pesawat fisik untuk Ext ${pgTargetExt} tidak ditemukan.`);
      return;
    }
    triggerPhonePickupKey(pickerPhone.id);
    setPgTestedOnce(true);
    setNotice(usePbxStore.getState().lastCallNotice);
  };

  // === Handlers for Fase 4 Features ===
  const handleRunBlacklistTest = (anon = false) => {
    ensureReadyWbm();
    const trace = simulateIncomingTrunkCall('SIP', blTestCaller, '1100', anon);
    setLastTrace(trace);
    setNotice(`Hasil Uji Blacklist (${anon ? 'Anonymous' : blTestCaller}): ${trace.outcome}`);
  };

  const handleRunMsnTest = (did: string) => {
    ensureReadyWbm();
    const trace = simulateIncomingTrunkCall('SIP', '+62811000222', did);
    setLastTrace(trace);
    setNotice(`Hasil Uji Routing DID ${did}: ${trace.outcome}`);
  };

  const handleSaveCosForExt = (cos: ClassOfService) => {
    ensureReadyWbm();
    const extObj = extensions.find((e) => e.callno === cosExtCallno);
    if (!extObj) return;
    upsertExtension({ ...extObj, cos });
    setCosTargetLevel(cos);
    setNotice(`Class of Service Ext ${extObj.callno} (${extObj.displayName}) diubah ke ${cos}.`);
  };

  const handleTestCosDial = (dialDigits: string) => {
    ensureReadyWbm();
    const ph = phones.find((p) => p.subscriberNumber === cosExtCallno);
    if (!ph) {
      setNotice(`Pesawat untuk Ext ${cosExtCallno} belum terpasang.`);
      return;
    }
    dialFromPhone(ph.id, dialDigits);
    setNotice(usePbxStore.getState().lastCallNotice);
  };

  // ==================== RENDER MODE 1: CALL GROUP & CALL PICKUP ====================
  if (mode === 'call-group-pickup') {
    const cgGroupExists = callGroups.some((g) => g.number === cgNum.trim());
    const cgRingingTargets = cgActiveCall?.targetExtensions || [];

    return (
      <div className="mx-auto grid h-full max-w-[1440px] grid-cols-1 lg:grid-cols-12">
        {/* LEFT COLUMN: SOP Steps */}
        <div className="flex min-h-0 flex-col border-b border-slate-800 bg-[#0F172A] lg:col-span-5 lg:border-b-0 lg:border-r">
          {/* Sub-Tab Selector: Call Group vs Call Pickup */}
          <div className="flex items-center justify-between gap-2 border-b border-slate-800 px-4 py-2.5">
            <div className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 p-1">
              <button
                type="button"
                onClick={() => setGpTab('call-group')}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  gpTab === 'call-group'
                    ? 'bg-sky-600 text-white font-bold'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                3A. Call Group / Hunt
              </button>
              <button
                type="button"
                onClick={() => setGpTab('call-pickup')}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  gpTab === 'call-pickup'
                    ? 'bg-sky-600 text-white font-bold'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                3B. Call Pickup &amp; Key
              </button>
            </div>
            <span className="font-mono text-[10.5px] text-slate-400 whitespace-nowrap">
              {gpTab === 'call-group' ? 'SOP II.2.2 (Hal. 21–24)' : 'SOP II.2.3 (Hal. 25–26)'}
            </span>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto p-4 space-y-2.5">
            {gpTab === 'call-group' ? (
              <>
                <SimStepCard
                  step="3A.1"
                  title="Login WBM & Buka Setup → Group Call / Hunt"
                  done={isAdvanced}
                  badge={isAdvanced ? `${wbmSessionUser?.username} (${wbmSessionUser?.role})` : 'BELUM LOGIN'}
                  desc="Masuk ke WBM minimal role Advanced/Expert, lalu buka Setup → Wizards → User Telephony → Group Call / Hunt Group."
                  actionLabel={isAdvanced ? 'WBM Aktif' : 'Login Expert WBM'}
                  onAction={() => {
                    ensureReadyWbm();
                    setNotice('WBM Expert aktif pada menu Group Call / Hunt Group.');
                  }}
                />

                <div className="rounded-lg border border-slate-800 bg-slate-900 p-3 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-100">3A.2. Parameter Call Group / Hunt Baru</span>
                    <span className="font-mono text-[10px] text-sky-400">Tipe: {cgType}</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 tabular-nums">
                    <div>
                      <label className="block text-[10px] text-slate-400 mb-0.5">Group Number</label>
                      <input
                        value={cgNum}
                        onChange={(e) => setCgNum(e.target.value)}
                        className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-xs text-slate-100"
                      />
                    </div>
                    <div className="col-span-2">
                      <label className="block text-[10px] text-slate-400 mb-0.5">Group Name</label>
                      <input
                        value={cgName}
                        onChange={(e) => setCgName(e.target.value)}
                        className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-100"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-400 mb-0.5">Mode Distribusi Dering (SOP Hal. 22)</label>
                    <select
                      value={cgType}
                      onChange={(e) => setCgType(e.target.value as CallGroupType)}
                      className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-100"
                    >
                      <option value="Group">Group (Parallel Ring — semua berdering serentak)</option>
                      <option value="Linear Hunt Group">Linear Hunt Group (berurutan dari atas)</option>
                      <option value="Cyclical Hunt Group">Cyclical Hunt Group (bergilir / rotating)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-400 mb-1">
                      Pilih Anggota Ekstensi ({cgMembers.length} dipilih)
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {extensions.map((ext) => {
                        const sel = cgMembers.includes(ext.callno);
                        return (
                          <button
                            key={ext.id}
                            type="button"
                            onClick={() =>
                              setCgMembers((p) =>
                                p.includes(ext.callno) ? p.filter((x) => x !== ext.callno) : [...p, ext.callno]
                              )
                            }
                            className={`rounded border px-2 py-0.5 font-mono text-[11px] cursor-pointer ${
                              sel
                                ? 'border-sky-400 bg-sky-600 text-white font-bold'
                                : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-sky-500'
                            }`}
                          >
                            {sel ? '✓ ' : ''}
                            {ext.callno}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-300">
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={cgMailbox}
                        onChange={(e) => setCgMailbox(e.target.checked)}
                        className="accent-sky-500"
                      />
                      UC Smart Mailbox
                    </label>
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={cgRecording}
                        onChange={(e) => setCgRecording(e.target.checked)}
                        className="accent-sky-500"
                      />
                      Call Recording
                    </label>
                  </div>
                </div>

                <SimStepCard
                  step="3A.3"
                  title="Simpan Call Group (Save Data)"
                  done={cgGroupExists && cgSavedOnce}
                  badge={cgGroupExists ? `GRUP [${cgNum}] AKTIF` : 'BELUM DISIMPAN'}
                  desc={`Simpan grup [${cgNum}] dengan ${cgMembers.length} anggota ke sistem PABX OpenScape Business.`}
                  actionLabel="Save Call Group"
                  onAction={handleSaveCallGroup}
                />

                <div className="rounded-lg border border-slate-800 bg-slate-900 p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-100">3A.4. Uji Panggil Call Group Live</span>
                    <span className="font-mono text-[10px] text-emerald-400">
                      {cgTestedOnce ? 'TERUJI' : 'SIAP UJI'}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={cgCallerPhoneId}
                      onChange={(e) => setCgCallerPhoneId(e.target.value)}
                      className="flex-1 rounded border border-slate-700 bg-slate-950 px-2 py-1.5 font-mono text-xs text-slate-100"
                    >
                      {registeredPhones.map((p) => (
                        <option key={p.id} value={p.id}>
                          Dari Ext {p.subscriberNumber} ({p.zone})
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={handleTestCallGroup}
                      className="flex items-center gap-1.5 rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-500 whitespace-nowrap cursor-pointer"
                    >
                      <PhoneCall className="h-3.5 w-3.5" />
                      Panggil {cgNum}
                    </button>
                  </div>
                </div>

                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => setGpTab('call-pickup')}
                    className="flex w-full items-center justify-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-xs font-bold text-white hover:bg-sky-500 cursor-pointer"
                  >
                    <span>Lanjut ke 3B: Simulasi Call Pickup &amp; Key Programming</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="rounded-lg border border-slate-800 bg-slate-900 p-3 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-100">3B.1. Buat Pickup Group (Setup → Call Pickup)</span>
                    <span className={`font-mono text-[10px] ${pgSavedOnce ? 'text-emerald-400' : 'text-amber-400'}`}>
                      {pgSavedOnce ? 'TERSIMPAN' : 'SIAP BUAT'}
                    </span>
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-400 mb-0.5">Pickup Group Name</label>
                    <input
                      value={pgName}
                      onChange={(e) => setPgName(e.target.value)}
                      className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-400 mb-1">
                      Anggota Pickup Group (minimal 2 ekstensi seruangan/operasional):
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {extensions.map((ext) => {
                        const sel = pgMembers.includes(ext.callno);
                        return (
                          <button
                            key={ext.id}
                            type="button"
                            onClick={() =>
                              setPgMembers((p) =>
                                p.includes(ext.callno) ? p.filter((x) => x !== ext.callno) : [...p, ext.callno]
                              )
                            }
                            className={`rounded border px-2 py-0.5 font-mono text-[11px] cursor-pointer ${
                              sel
                                ? 'border-sky-400 bg-sky-600 text-white font-bold'
                                : 'border-slate-700 bg-slate-950 text-slate-300'
                            }`}
                          >
                            {sel ? '✓ ' : ''}
                            {ext.callno}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleSavePickupGroup}
                    className="w-full rounded-md bg-sky-600 py-1.5 text-xs font-bold text-white hover:bg-sky-500 cursor-pointer"
                  >
                    Simpan Pickup Group (Save Data)
                  </button>
                </div>

                <div className="rounded-lg border border-slate-800 bg-slate-900 p-3 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-100">3B.2. Key Programming (Pickup - group)</span>
                    <span
                      className={`font-mono text-[10px] ${
                        hasPickupKeyConfigured || pgKeySavedOnce ? 'text-emerald-400' : 'text-amber-400'
                      }`}
                    >
                      {hasPickupKeyConfigured ? 'KEY TERPROGRAM' : 'BELUM DIATUR'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-300">
                    SOP Hal. 26: Setelah membuat Pickup Group, buka Setup → Telephones → Key Programming dan atur tombol pada IP Phone penjemput menjadi <span className="font-mono text-sky-300">Pickup - group</span>.
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[10px] text-slate-400 mb-0.5">Ekstensi Penjemput</label>
                      <select
                        value={pgTargetExt}
                        onChange={(e) => setPgTargetExt(e.target.value)}
                        className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-xs text-slate-100"
                      >
                        {pgMembers.map((m) => (
                          <option key={m} value={m}>
                            Ext {m}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] text-slate-400 mb-0.5">Slot Tombol Fisik</label>
                      <select
                        value={pgKeySlot}
                        onChange={(e) => setPgKeySlot(Number(e.target.value))}
                        className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-100"
                      >
                        <option value={1}>Key 1</option>
                        <option value={2}>Key 2 (Rekomendasi)</option>
                      </select>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleSavePickupKey}
                    className="w-full rounded-md bg-sky-600 py-1.5 text-xs font-bold text-white hover:bg-sky-500 cursor-pointer"
                  >
                    Program Key {pgKeySlot} = Pickup - group pada Ext {pgTargetExt}
                  </button>
                </div>

                <div className="rounded-lg border border-slate-800 bg-slate-900 p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-100">3B.3. Uji Simulasi Call Pickup Live</span>
                    <span className={`font-mono text-[10px] ${pgTestedOnce ? 'text-emerald-400' : 'text-slate-400'}`}>
                      {pgTestedOnce ? 'PICKUP BERHASIL' : 'SIAP UJI'}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={handleSimulateRingPeerForPickup}
                      className="flex items-center justify-center gap-1.5 rounded-md border border-amber-500/50 bg-amber-950/40 px-2.5 py-2 text-xs font-semibold text-amber-200 hover:bg-amber-900/50 cursor-pointer"
                    >
                      <PhoneIncoming className="h-3.5 w-3.5" />
                      1) Deringkan Rekan Grup
                    </button>
                    <button
                      type="button"
                      onClick={handleTriggerPickup}
                      className="flex items-center justify-center gap-1.5 rounded-md bg-emerald-600 px-2.5 py-2 text-xs font-bold text-white hover:bg-emerald-500 cursor-pointer"
                    >
                      <PhoneForwarded className="h-3.5 w-3.5" />
                      2) Tekan Pickup ({pgTargetExt})
                    </button>
                  </div>
                </div>

                {onGoToPhase && (
                  <button
                    type="button"
                    onClick={() => onGoToPhase('other-features')}
                    className="flex w-full items-center justify-center gap-2 rounded-lg border border-emerald-500/50 bg-emerald-600/20 px-4 py-2 text-xs font-bold text-emerald-300 hover:bg-emerald-600/30 cursor-pointer"
                  >
                    <span>Lanjut ke Fase 4: Fitur PABX Lainnya</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                )}
              </>
            )}
          </div>

          {(notice || lastCallNotice) && (
            <div className="border-t border-slate-800 bg-slate-900 px-4 py-2 text-[11px] font-medium text-sky-300">
              {notice || lastCallNotice}
            </div>
          )}
        </div>

        {/* RIGHT STAGE: Live WBM Preview + Multi-Phone Status Monitor */}
        <div className="flex min-h-0 flex-col gap-3 overflow-y-auto bg-[#0B1120] p-4 lg:col-span-7">
          {gpTab === 'call-group' ? (
            <>
              {/* Simulated WBM Call Group List */}
              <div className="rounded-lg border border-slate-700 bg-[#eef0f2] text-[#1f2937] overflow-hidden">
                <div className="flex items-center justify-between bg-[#2b2e33] px-3 py-1.5 text-white text-xs">
                  <span className="font-bold tracking-wider">UNIFY WBM · Setup → User Telephony → Group Call / Hunt</span>
                  <span className="font-mono text-[10px] text-[#8dc63f]">
                    {callGroups.length} Group Aktif
                  </span>
                </div>
                <div className="p-3 space-y-2 text-xs">
                  {callGroups.map((cg) => (
                    <div
                      key={cg.id}
                      className={`flex flex-wrap items-center justify-between gap-2 rounded-[2px] border p-2.5 ${
                        cg.number === cgNum ? 'border-[#65a30d] bg-[#f3f7ec]' : 'border-[#cbd5e1] bg-white'
                      }`}
                    >
                      <div>
                        <div className="font-bold text-[#111827]">
                          [{cg.number}] {cg.name}
                          <span className="ml-2 rounded-[2px] bg-[#dcfce7] px-1.5 py-0.5 text-[10px] font-semibold text-[#166534]">
                            {cg.type}
                          </span>
                        </div>
                        <div className="font-mono text-[10.5px] text-[#4b5563]">
                          Anggota: {cg.members.join(' → ')} · Pointer saat ini: #{cg.cyclicalPointer + 1}
                        </div>
                      </div>
                      {cg.number !== '1000' && (
                        <button
                          type="button"
                          onClick={() => deleteCallGroup(cg.id)}
                          className="rounded-[2px] border border-[#fca5a5] bg-[#fee2e2] px-2 py-0.5 text-[10px] font-semibold text-[#991b1b] cursor-pointer"
                        >
                          Hapus
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Live Phone Ringing Stage */}
              <div className="flex-1 rounded-lg border border-slate-800 bg-slate-900/70 p-4 space-y-3">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <div>
                    <div className="text-xs font-bold text-slate-100">Monitor Dering Anggota Call Group [{cgNum}]</div>
                    <div className="text-[11px] text-slate-400">
                      Menunjukkan ekstensi anggota yang sedang berdering/terhubung secara langsung sesuai tipe Hunt/Group.
                    </div>
                  </div>
                  {cgActiveCall && (
                    <span className="rounded bg-amber-500/20 px-2.5 py-1 font-mono text-[11px] font-bold text-amber-300">
                      {cgActiveCall.status.toUpperCase()} ({cgActiveCall.callerNumber} → {cgActiveCall.calleeNumber})
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  {cgMembers.map((extNo, idx) => {
                    const extObj = extensions.find((e) => e.callno === extNo);
                    const ph = phones.find((p) => p.subscriberNumber === extNo);
                    const isRingingHere =
                      !!cgActiveCall &&
                      cgActiveCall.status === 'ringing' &&
                      cgRingingTargets.includes(extNo);
                    const isConnectedHere =
                      !!cgActiveCall &&
                      cgActiveCall.status === 'connected' &&
                      cgActiveCall.connectedExtension === extNo;
                    return (
                      <div
                        key={extNo}
                        className={`rounded-lg border p-3 transition-colors ${
                          isConnectedHere
                            ? 'border-emerald-500 bg-emerald-950/35'
                            : isRingingHere
                            ? 'border-amber-400 bg-amber-950/40'
                            : 'border-slate-800 bg-slate-950'
                        }`}
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-mono font-bold text-slate-100">
                            #{idx + 1} · Ext {extNo}
                          </span>
                          <span
                            className={`font-mono text-[10px] font-bold ${
                              isConnectedHere
                                ? 'text-emerald-400'
                                : isRingingHere
                                ? 'text-amber-300'
                                : 'text-slate-500'
                            }`}
                          >
                            {isConnectedHere ? 'CONNECTED' : isRingingHere ? 'BERDERING' : ph ? 'IDLE' : 'NO PHONE'}
                          </span>
                        </div>
                        <div className="mt-1 text-[11px] text-slate-400 truncate">
                          {extObj?.displayName || 'Ekstensi'}
                        </div>
                        {ph && (
                          <div className="mt-2 flex gap-1.5">
                            {isRingingHere && (
                              <button
                                type="button"
                                onClick={() => answerCallOnPhone(ph.id)}
                                className="flex-1 rounded bg-emerald-600 py-1 text-[11px] font-bold text-white hover:bg-emerald-500 cursor-pointer"
                              >
                                Angkat
                              </button>
                            )}
                            {(isRingingHere || isConnectedHere) && (
                              <button
                                type="button"
                                onClick={() => hangupOnPhone(ph.id)}
                                className="flex-1 rounded bg-rose-700 py-1 text-[11px] font-bold text-white hover:bg-rose-600 cursor-pointer"
                              >
                                Tutup
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          ) : (
            <>
              {/* Simulated WBM Call Pickup + Key Programming Stage */}
              <div className="rounded-lg border border-slate-700 bg-[#eef0f2] text-[#1f2937] overflow-hidden">
                <div className="flex items-center justify-between bg-[#2b2e33] px-3 py-1.5 text-white text-xs">
                  <span className="font-bold tracking-wider">
                    UNIFY WBM · Call Pickup &amp; Key Programming
                  </span>
                  <span className="font-mono text-[10px] text-[#8dc63f]">
                    {pickupGroups.length} Pickup Group
                  </span>
                </div>
                <div className="p-3 space-y-2 text-xs">
                  {pickupGroups.map((pg) => (
                    <div
                      key={pg.id}
                      className="flex items-center justify-between rounded-[2px] border border-[#cbd5e1] bg-white p-2"
                    >
                      <div>
                        <div className="font-bold text-[#111827]">{pg.name}</div>
                        <div className="font-mono text-[10.5px] text-[#4b5563]">
                          Anggota: {pg.members.join(', ')}
                        </div>
                      </div>
                      {pg.id !== 'pg-1' && (
                        <button
                          type="button"
                          onClick={() => deletePickupGroup(pg.id)}
                          className="rounded-[2px] border border-[#fca5a5] bg-[#fee2e2] px-2 py-0.5 text-[10px] font-semibold text-[#991b1b] cursor-pointer"
                        >
                          Hapus
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Interactive Call Pickup Live Stage */}
              <div className="flex-1 rounded-lg border border-slate-800 bg-slate-900/70 p-4 space-y-3">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <div>
                    <div className="text-xs font-bold text-slate-100">
                      Simulasi Penjemputan Panggilan (Call Pickup Stage)
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Saat rekan dalam Pickup Group berdering, tekan tombol terprogram &quot;Pickup - group&quot; di pesawat penjemput.
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {pickupMemberPhones.slice(0, 4).map((ph) => {
                    const extObj = extensions.find((e) => e.callno === ph.subscriberNumber);
                    const ringingCall = activeCalls.find(
                      (c) => c.status === 'ringing' && c.targetExtensions.includes(ph.subscriberNumber)
                    );
                    const connectedCall = activeCalls.find(
                      (c) => c.status === 'connected' && c.connectedExtension === ph.subscriberNumber
                    );
                    const pickupKey = extObj?.keyProgramming.find((k) => k.fn === 'Pickup - group');
                    const isPicker = ph.subscriberNumber === pgTargetExt;
                    return (
                      <div
                        key={ph.id}
                        className={`rounded-lg border p-3 ${
                          connectedCall
                            ? 'border-emerald-500 bg-emerald-950/35'
                            : ringingCall
                            ? 'border-amber-400 bg-amber-950/40'
                            : isPicker
                            ? 'border-sky-500/60 bg-slate-950'
                            : 'border-slate-800 bg-slate-950'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-xs font-bold text-slate-100">
                            Ext {ph.subscriberNumber} · {extObj?.displayName}
                          </span>
                          <span
                            className={`font-mono text-[10px] font-bold ${
                              connectedCall
                                ? 'text-emerald-400'
                                : ringingCall
                                ? 'text-amber-300'
                                : 'text-slate-500'
                            }`}
                          >
                            {connectedCall
                              ? 'PICKED UP / AKTIF'
                              : ringingCall
                              ? `BERDERING (${ringingCall.callerNumber})`
                              : 'STANDBY'}
                          </span>
                        </div>

                        <div className="mt-2 rounded bg-[#a9ba9d] px-2.5 py-1.5 font-mono text-[11px] font-bold text-[#131d12]">
                          {connectedCall
                            ? `TERHUBUNG: ${connectedCall.callerNumber}`
                            : ringingCall
                            ? `INCOMING: ${ringingCall.callerNumber}`
                            : ph.lcdMessage}
                        </div>

                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {pickupKey && (
                            <button
                              type="button"
                              onClick={() => {
                                triggerPhonePickupKey(ph.id);
                                setPgTestedOnce(true);
                                setNotice(usePbxStore.getState().lastCallNotice);
                              }}
                              className="flex-1 rounded bg-emerald-600 px-2 py-1 text-[11px] font-bold text-white hover:bg-emerald-500 cursor-pointer"
                            >
                              Key {pickupKey.keyIndex}: {pickupKey.label || 'Pickup Grp'}
                            </button>
                          )}
                          {(ringingCall || connectedCall) && (
                            <button
                              type="button"
                              onClick={() => hangupOnPhone(ph.id)}
                              className="rounded bg-rose-700 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-rose-600 cursor-pointer"
                            >
                              Tutup
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    );
  }

  // ==================== RENDER MODE 2: FITUR PABX LAINNYA ====================
  const featureMenu: { id: OtherFeatureId; label: string; ref: string }[] = [
    { id: 'blacklist', label: 'Blacklist Incoming', ref: 'SOP II.2.4' },
    { id: 'voice-gateway', label: 'SIP Trunk & MSN', ref: 'SOP II.2.5' },
    { id: 'call-forward', label: 'Call Forward & VM', ref: 'User Telephony' },
    { id: 'cos', label: 'Class of Service', ref: 'COS Filter' },
    { id: 'team-ucd', label: 'Team / Exec / UCD', ref: 'Advanced' },
    { id: 'backup-sync', label: 'Backup & Multi-Node', ref: 'SOP Hal. 34' },
  ];

  const latestPing = icmpPingHistory[0];

  return (
    <div className="flex h-full flex-col">
      {/* Feature Selector Strip */}
      <div className="shrink-0 border-b border-slate-800 bg-slate-900 px-4 py-2">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {featureMenu.map((f) => {
              const active = featureId === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => {
                    setFeatureId(f.id);
                    setNotice(null);
                  }}
                  className={`rounded-md border px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'border-sky-400 bg-sky-600 text-white font-bold'
                      : 'border-slate-700 bg-slate-900/70 text-slate-300 hover:border-slate-500 hover:text-white'
                  }`}
                >
                  {f.label} <span className="ml-1 opacity-75 text-[10px]">({f.ref})</span>
                </button>
              );
            })}
          </div>
          {onFinish && (
            <button
              type="button"
              onClick={onFinish}
              className="rounded-md border border-emerald-500/50 bg-emerald-600/20 px-3 py-1.5 text-xs font-bold text-emerald-300 hover:bg-emerald-600/30 whitespace-nowrap cursor-pointer"
            >
              Selesai &amp; Kembali ke Lab 3D
            </button>
          )}
        </div>
      </div>

      {/* Main Two-Column Feature Simulation Area */}
      <div className="min-h-0 flex-1 overflow-hidden">
        <div className="mx-auto grid h-full max-w-[1440px] grid-cols-1 lg:grid-cols-12">
          {/* LEFT: SOP Walkthrough & Live Config Controls */}
          <div className="flex min-h-0 flex-col border-b border-slate-800 bg-[#0F172A] lg:col-span-5 lg:border-b-0 lg:border-r">
            <div className="min-h-0 flex-1 overflow-y-auto p-4 space-y-3">
              {/* 1. BLACKLIST */}
              {featureId === 'blacklist' && (
                <>
                  <div className="text-xs font-bold text-slate-100">
                    Simulasi Blacklist for Incoming Calls (SOP Bab II.2.4 · Hal. 27–28)
                  </div>
                  <SimStepCard
                    step="1"
                    title="Aktifkan Blacklist & Blokir Anonymous"
                    done={blacklist.enabled}
                    badge={blacklist.enabled ? 'BLACKLIST AKTIF' : 'NONAKTIF'}
                    desc="Buka Setup → Central Telephony → Blacklist for Incoming Calls, lalu centang Activate Blacklist."
                    actionLabel={blacklist.enabled ? 'Matikan Blacklist' : 'Aktifkan Blacklist'}
                    onAction={() => {
                      ensureReadyWbm();
                      updateBlacklist({ enabled: !blacklist.enabled });
                      setNotice(`Blacklist ${!blacklist.enabled ? 'diaktifkan' : 'dinonaktifkan'}.`);
                    }}
                  />
                  <div className="rounded-lg border border-slate-800 bg-slate-900 p-3 space-y-2">
                    <div className="text-xs font-bold text-slate-100">2. Tambahkan Pola Nomor / Wildcard (+62819+)</div>
                    <p className="text-[11px] text-slate-300">
                      SOP Hal. 28: Gunakan awalan kode negara (+62...) dan akhiri dengan tanda <span className="font-mono text-sky-300">+</span> untuk memblokir seluruh awalan prefix.
                    </p>
                    <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={blacklist.blockAnonymous}
                        onChange={(e) => {
                          ensureReadyWbm();
                          updateBlacklist({ blockAnonymous: e.target.checked });
                        }}
                        className="accent-sky-500"
                      />
                      Block Anonymous Calls (Nomor Tersembunyi)
                    </label>
                    <div className="flex gap-1.5">
                      <input
                        value={blInput}
                        onChange={(e) => setBlInput(e.target.value)}
                        className="flex-1 rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-xs text-slate-100"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          ensureReadyWbm();
                          if (!blInput.trim()) return;
                          addBlacklistNumber(blInput.trim());
                          setNotice(`Pola ${blInput.trim()} ditambahkan ke daftar Blacklist.`);
                        }}
                        className="rounded-md bg-sky-600 px-3 py-1 text-xs font-bold text-white hover:bg-sky-500 cursor-pointer"
                      >
                        + Add Number
                      </button>
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-800 bg-slate-900 p-3 space-y-2">
                    <div className="text-xs font-bold text-slate-100">3. Uji Panggilan Masuk SIP Trunk</div>
                    <div className="flex gap-1.5">
                      <input
                        value={blTestCaller}
                        onChange={(e) => setBlTestCaller(e.target.value)}
                        className="flex-1 rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-xs text-slate-100"
                      />
                      <button
                        type="button"
                        onClick={() => handleRunBlacklistTest(false)}
                        className="rounded-md bg-emerald-600 px-3 py-1 text-xs font-bold text-white hover:bg-emerald-500 cursor-pointer"
                      >
                        Uji Caller
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRunBlacklistTest(true)}
                        className="rounded-md border border-slate-700 bg-slate-950 px-2.5 py-1 text-xs font-semibold text-slate-200 hover:bg-slate-800 cursor-pointer"
                      >
                        Uji Anonymous
                      </button>
                    </div>
                  </div>
                </>
              )}

              {/* 2. VOICE GATEWAY / ITSP & MSN */}
              {featureId === 'voice-gateway' && (
                <>
                  <div className="text-xs font-bold text-slate-100">
                    Simulasi Voice Gateway / ITSP &amp; MSN (SOP Bab II.2.5 · Hal. 29–34)
                  </div>
                  <SimStepCard
                    step="1"
                    title="Login Expert Mode & Buka Voice Gateway - ITSP"
                    done={isExpert}
                    badge={isExpert ? 'EXPERT MODE' : 'PERLU EXPERT'}
                    desc="SOP Hal. 29: Konfigurasi SIP Trunk TELKOM (172.24.8.1, UDP 5060, RTP) hanya tersedia di Expert Mode."
                    actionLabel={isExpert ? 'Expert Aktif' : 'Aktifkan Expert'}
                    onAction={ensureReadyWbm}
                  />
                  <div className="rounded-lg border border-slate-800 bg-slate-900 p-3 space-y-2">
                    <div className="text-xs font-bold text-slate-100">2. Tambah / Atur Routing DID (MSN Entry)</div>
                    <p className="text-[11px] text-slate-300">
                      SOP Hal. 32: Tepat 1 baris MSN wajib ditandai <span className="font-mono text-sky-300">Default Entry</span> sebagai tujuan fallback panggilan PSTN masuk.
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        value={msnDid}
                        onChange={(e) => setMsnDid(e.target.value)}
                        placeholder="DID Number"
                        className="rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-xs text-slate-100"
                      />
                      <select
                        value={msnTarget}
                        onChange={(e) => setMsnTarget(e.target.value)}
                        className="rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-xs text-slate-100"
                      >
                        {extensions.map((e) => (
                          <option key={e.id} value={e.callno}>
                            Ext {e.callno} ({e.displayName})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <label className="flex items-center gap-1.5 text-xs text-slate-200 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={msnMakeDefault}
                          onChange={(e) => setMsnMakeDefault(e.target.checked)}
                          className="accent-sky-500"
                        />
                        Jadikan Default Entry
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          ensureReadyWbm();
                          const res = upsertMsnEntry({
                            didNumber: msnDid.trim(),
                            targetExtension: msnTarget,
                            defaultEntry: msnMakeDefault,
                            description: msnDesc,
                          });
                          setNotice(res.msg);
                        }}
                        className="rounded-md bg-sky-600 px-3 py-1 text-xs font-bold text-white hover:bg-sky-500 cursor-pointer"
                      >
                        + Tambah MSN
                      </button>
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-800 bg-slate-900 p-3 space-y-2">
                    <div className="text-xs font-bold text-slate-100">3. Apply &amp; Restart SIP Trunk + Uji DID</div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          ensureReadyWbm();
                          restartSipTrunk(true);
                          setNotice('Apply & Restart SIP Trunk TELKOM dijalankan (Registered).');
                        }}
                        className="flex items-center gap-1 rounded-md border border-sky-500/60 bg-sky-950/50 px-3 py-1.5 text-xs font-bold text-sky-200 hover:bg-sky-900/60 cursor-pointer"
                      >
                        <RefreshCw className="h-3.5 w-3.5" /> Apply &amp; Restart Trunk
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRunMsnTest(msnDid.trim() || '04113605100')}
                        className="flex items-center gap-1 rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-500 cursor-pointer"
                      >
                        <PhoneIncoming className="h-3.5 w-3.5" /> Uji Call Masuk DID
                      </button>
                    </div>
                  </div>
                </>
              )}

              {/* 3. CALL FORWARDING & VOICEMAIL */}
              {featureId === 'call-forward' && (
                <>
                  <div className="text-xs font-bold text-slate-100">
                    Simulasi Call Forwarding &amp; UC Smart Voicemail
                  </div>
                  <div className="rounded-lg border border-slate-800 bg-slate-900 p-3 space-y-2">
                    <div className="text-xs font-bold text-slate-100">1. Tambah / Aktifkan Aturan Call Forwarding</div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[10px] text-slate-400 mb-0.5">Ekstensi Asal</label>
                        <select
                          value={cfwExt}
                          onChange={(e) => setCfwExt(e.target.value)}
                          className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-xs text-slate-100"
                        >
                          {extensions.map((e) => (
                            <option key={e.id} value={e.callno}>
                              {e.callno} — {e.displayName}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] text-slate-400 mb-0.5">Timeout (detik)</label>
                        <input
                          type="number"
                          min={5}
                          max={60}
                          value={cfwTimeoutSec}
                          onChange={(e) => setCfwTimeoutSec(Number(e.target.value))}
                          className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-xs text-slate-100"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] text-slate-400 mb-0.5">Saat Sibuk (On Busy)</label>
                        <select
                          value={cfwBusyTarget}
                          onChange={(e) => setCfwBusyTarget(e.target.value)}
                          className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-xs text-slate-100"
                        >
                          <option value="Voicemail">UC Smart Voicemail</option>
                          {extensions.map((e) => (
                            <option key={e.id} value={e.callno}>
                              Forward → {e.callno}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] text-slate-400 mb-0.5">Saat Tidak Dijawab</label>
                        <select
                          value={cfwTimeoutTarget}
                          onChange={(e) => setCfwTimeoutTarget(e.target.value)}
                          className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-xs text-slate-100"
                        >
                          <option value="Voicemail">UC Smart Voicemail</option>
                          {extensions.map((e) => (
                            <option key={e.id} value={e.callno}>
                              Forward → {e.callno}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        ensureReadyWbm();
                        const existing = callForwardings.find((f) => f.extension === cfwExt);
                        upsertCallForwarding({
                          id: existing?.id,
                          extension: cfwExt,
                          enabled: true,
                          onBusyTarget: cfwBusyTarget,
                          onTimeoutTarget: cfwTimeoutTarget,
                          timeoutSec: cfwTimeoutSec,
                        });
                        setNotice(`Call Forwarding Ext ${cfwExt} (Busy → ${cfwBusyTarget}, Timeout → ${cfwTimeoutTarget}) aktif.`);
                      }}
                      className="w-full rounded-md bg-sky-600 py-1.5 text-xs font-bold text-white hover:bg-sky-500 cursor-pointer"
                    >
                      Simpan &amp; Aktifkan Call Forwarding
                    </button>
                  </div>

                  <div className="rounded-lg border border-slate-800 bg-slate-900 p-3 space-y-2">
                    <div className="text-xs font-bold text-slate-100">2. Uji Pengalihan Saat Ekstensi Sibuk</div>
                    <p className="text-[11px] text-slate-300">
                      Klik tombol di bawah untuk membuat panggilan uji ke Ext {cfwExt}, lalu panggil lagi dari pesawat lain untuk memicu pengalihan otomatis On Busy.
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          ensureReadyWbm();
                          const targetPh = phones.find((p) => p.subscriberNumber === cfwExt);
                          const peerPh = registeredPhones.find((p) => p.subscriberNumber !== cfwExt);
                          if (targetPh && peerPh) {
                            dialFromPhone(targetPh.id, peerPh.subscriberNumber);
                            setNotice(`Ext ${cfwExt} dibuat sibuk menelepon ${peerPh.subscriberNumber}. Sekarang klik "Uji Panggil ke ${cfwExt}".`);
                          }
                        }}
                        className="rounded-md border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-800 cursor-pointer"
                      >
                        1) Buat Ext {cfwExt} Sibuk
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          ensureReadyWbm();
                          const callerPh =
                            registeredPhones.find(
                              (p) => p.subscriberNumber !== cfwExt && p.subscriberNumber !== cfwBusyTarget
                            ) || registeredPhones[0];
                          if (callerPh) {
                            dialFromPhone(callerPh.id, cfwExt);
                            setNotice(usePbxStore.getState().lastCallNotice);
                          }
                        }}
                        className="rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-500 cursor-pointer"
                      >
                        2) Uji Panggil ke {cfwExt}
                      </button>
                    </div>
                  </div>
                </>
              )}

              {/* 4. CLASS OF SERVICE (COS) */}
              {featureId === 'cos' && (
                <>
                  <div className="text-xs font-bold text-slate-100">
                    Simulasi Class of Service (COS) &amp; Emergency Bypass
                  </div>
                  <div className="rounded-lg border border-slate-800 bg-slate-900 p-3 space-y-2.5">
                    <div>
                      <label className="block text-[10px] text-slate-400 mb-0.5">Pilih Ekstensi Target</label>
                      <select
                        value={cosExtCallno}
                        onChange={(e) => {
                          setCosExtCallno(e.target.value);
                          const ext = extensions.find((x) => x.callno === e.target.value);
                          if (ext) setCosTargetLevel(ext.cos);
                        }}
                        className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-xs text-slate-100"
                      >
                        {extensions.map((e) => (
                          <option key={e.id} value={e.callno}>
                            {e.callno} — {e.displayName} (Saat ini: {e.cos})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] text-slate-400 mb-1">Set Level Izin Panggilan Keluar:</label>
                      <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                        {(['Only Incoming', 'Internal', 'Local', 'National', 'International'] as ClassOfService[]).map(
                          (lvl) => (
                            <button
                              key={lvl}
                              type="button"
                              onClick={() => handleSaveCosForExt(lvl)}
                              className={`rounded border px-2 py-1.5 text-[11px] font-semibold cursor-pointer ${
                                cosTargetLevel === lvl
                                  ? 'border-sky-400 bg-sky-600 text-white font-bold'
                                  : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-sky-500'
                              }`}
                            >
                              {lvl}
                            </button>
                          )
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-800 bg-slate-900 p-3 space-y-2">
                    <div className="text-xs font-bold text-slate-100">Uji Penegakan COS (Dial Test)</div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleTestCosDial('2222')}
                        className="rounded border border-slate-700 bg-slate-950 px-2 py-1.5 text-[11px] font-semibold text-slate-200 hover:bg-slate-800 cursor-pointer"
                      >
                        Panggil Internal (2222)
                      </button>
                      <button
                        type="button"
                        onClick={() => handleTestCosDial('90411554231')}
                        className="rounded border border-slate-700 bg-slate-950 px-2 py-1.5 text-[11px] font-semibold text-slate-200 hover:bg-slate-800 cursor-pointer"
                      >
                        Panggil Lokal (90411...)
                      </button>
                      <button
                        type="button"
                        onClick={() => handleTestCosDial('9001800555')}
                        className="rounded border border-slate-700 bg-slate-950 px-2 py-1.5 text-[11px] font-semibold text-slate-200 hover:bg-slate-800 cursor-pointer"
                      >
                        Panggil SLI (9001...)
                      </button>
                      <button
                        type="button"
                        onClick={() => handleTestCosDial('112')}
                        className="rounded border border-rose-500/70 bg-rose-950/65 px-2 py-1.5 text-[11px] font-bold text-rose-100 hover:bg-rose-900/75 cursor-pointer"
                      >
                        Darurat 112 (Bypass)
                      </button>
                    </div>
                  </div>
                </>
              )}

              {/* 5. TEAM / EXEC-SEC / MOBILE / UCD */}
              {featureId === 'team-ucd' && (
                <>
                  <div className="flex flex-wrap gap-1 rounded-lg border border-slate-800 bg-slate-900 p-1">
                    {(
                      [
                        { id: 'team', label: 'Team Parallel' },
                        { id: 'exec-sec', label: 'Exec / Sec' },
                        { id: 'mobile', label: 'Mobile 1-No' },
                        { id: 'ucd', label: 'UCD Queue' },
                      ] as { id: AdvancedSubId; label: string }[]
                    ).map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setAdvTab(t.id)}
                        className={`flex-1 rounded px-2 py-1 text-[11px] font-semibold cursor-pointer ${
                          advTab === t.id ? 'bg-sky-600 text-white font-bold' : 'text-slate-300 hover:bg-slate-800'
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>

                  {advTab === 'team' && (
                    <div className="rounded-lg border border-slate-800 bg-slate-900 p-3 space-y-2.5">
                      <div className="text-xs font-bold text-slate-100">Team Parallel Ring &amp; Outbound Caller ID Masking</div>
                      <input
                        value={teamName}
                        onChange={(e) => setTeamName(e.target.value)}
                        className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-100"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[10px] text-slate-400">Main Station</label>
                          <select
                            value={teamMain}
                            onChange={(e) => setTeamMain(e.target.value)}
                            className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-xs text-slate-100"
                          >
                            {extensions.map((e) => (
                              <option key={e.id} value={e.callno}>
                                {e.callno} — {e.displayName}
                              </option>
                            ))}
                          </select>
                        </div>
                        <label className="flex items-end gap-1.5 pb-1 text-xs text-slate-200 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={teamMask}
                            onChange={(e) => setTeamMask(e.target.checked)}
                            className="accent-sky-500"
                          />
                          Caller ID Masking
                        </label>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {extensions.slice(0, 8).map((e) => {
                          const sel = teamMembers.includes(e.callno);
                          return (
                            <button
                              key={e.id}
                              type="button"
                              onClick={() =>
                                setTeamMembers((p) =>
                                  p.includes(e.callno) ? p.filter((x) => x !== e.callno) : [...p, e.callno]
                                )
                              }
                              className={`rounded border px-2 py-0.5 font-mono text-[10.5px] cursor-pointer ${
                                sel ? 'border-sky-400 bg-sky-600 text-white font-bold' : 'border-slate-700 bg-slate-950 text-slate-300'
                              }`}
                            >
                              {e.callno}
                            </button>
                          );
                        })}
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            ensureReadyWbm();
                            upsertTeam({
                              name: teamName,
                              mainStation: teamMain,
                              members: teamMembers,
                              outboundMasking: teamMask,
                              enabled: true,
                            });
                            setNotice(`Team "${teamName}" aktif (Main ${teamMain}).`);
                          }}
                          className="flex-1 rounded bg-sky-600 py-1.5 text-xs font-bold text-white hover:bg-sky-500 cursor-pointer"
                        >
                          Simpan Team
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            ensureReadyWbm();
                            const caller = registeredPhones.find((p) => p.subscriberNumber !== teamMain);
                            if (caller) {
                              dialFromPhone(caller.id, teamMain);
                              setNotice(usePbxStore.getState().lastCallNotice);
                            }
                          }}
                          className="rounded border border-emerald-500/50 bg-emerald-600/20 px-3 py-1.5 text-xs font-bold text-emerald-300 hover:bg-emerald-600/30 cursor-pointer"
                        >
                          Uji Call {teamMain}
                        </button>
                      </div>
                    </div>
                  )}

                  {advTab === 'exec-sec' && (
                    <div className="rounded-lg border border-slate-800 bg-slate-900 p-3 space-y-2.5">
                      <div className="text-xs font-bold text-slate-100">Executive / Secretary Call Screening</div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[10px] text-slate-400">Executive Ext</label>
                          <select
                            value={esExec}
                            onChange={(e) => setEsExec(e.target.value)}
                            className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-xs text-slate-100"
                          >
                            {extensions.map((e) => (
                              <option key={e.id} value={e.callno}>
                                {e.callno} ({e.displayName})
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-[10px] text-slate-400">Secretary Ext</label>
                          <select
                            value={esSec}
                            onChange={(e) => setEsSec(e.target.value)}
                            className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-xs text-slate-100"
                          >
                            {extensions
                              .filter((e) => e.callno !== esExec)
                              .map((e) => (
                                <option key={e.id} value={e.callno}>
                                  {e.callno} ({e.displayName})
                                </option>
                              ))}
                          </select>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            ensureReadyWbm();
                            upsertExecSec({
                              executiveExt: esExec,
                              secretaryExts: [esSec],
                              screeningEnabled: true,
                            });
                            setNotice(`Screening aktif: Panggilan ke ${esExec} dialihkan ke Sekretaris ${esSec}.`);
                          }}
                          className="flex-1 rounded bg-sky-600 py-1.5 text-xs font-bold text-white hover:bg-sky-500 cursor-pointer"
                        >
                          Aktifkan Screening
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            ensureReadyWbm();
                            const caller = registeredPhones.find(
                              (p) => p.subscriberNumber !== esExec && p.subscriberNumber !== esSec
                            );
                            if (caller) {
                              dialFromPhone(caller.id, esExec);
                              setNotice(usePbxStore.getState().lastCallNotice);
                            }
                          }}
                          className="rounded border border-emerald-500/50 bg-emerald-600/20 px-3 py-1.5 text-xs font-bold text-emerald-300 hover:bg-emerald-600/30 cursor-pointer"
                        >
                          Uji Call {esExec}
                        </button>
                      </div>
                    </div>
                  )}

                  {advTab === 'mobile' && (
                    <div className="rounded-lg border border-slate-800 bg-slate-900 p-3 space-y-2.5">
                      <div className="text-xs font-bold text-slate-100">Mobile Integration (One Number Service)</div>
                      <div className="grid grid-cols-2 gap-2">
                        <select
                          value={mobExt}
                          onChange={(e) => setMobExt(e.target.value)}
                          className="rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-xs text-slate-100"
                        >
                          {extensions.map((e) => (
                            <option key={e.id} value={e.callno}>
                              Office Ext {e.callno}
                            </option>
                          ))}
                        </select>
                        <input
                          value={mobNumber}
                          onChange={(e) => setMobNumber(e.target.value)}
                          className="rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-xs text-slate-100"
                        />
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            ensureReadyWbm();
                            upsertMobileRule({
                              extension: mobExt,
                              mobileNumber: mobNumber.trim(),
                              label: 'Mobile One-Number SOP',
                              enabled: true,
                              oneNumberActive: true,
                            });
                            setNotice(`One Number: Ext ${mobExt} ↔ ${mobNumber} aktif.`);
                          }}
                          className="rounded bg-sky-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-sky-500 cursor-pointer"
                        >
                          Bind Mobile
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            ensureReadyWbm();
                            const caller = registeredPhones.find((p) => p.subscriberNumber !== mobExt);
                            if (caller) {
                              dialFromPhone(caller.id, mobExt);
                              setNotice(usePbxStore.getState().lastCallNotice);
                            }
                          }}
                          className="rounded border border-sky-500/60 bg-sky-950/50 px-3 py-1.5 text-xs font-bold text-sky-200 hover:bg-sky-900/60 cursor-pointer"
                        >
                          Uji Dering Paralel
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            ensureReadyWbm();
                            mobileOriginateCall(mobNumber.trim(), '2222');
                            setNotice(usePbxStore.getState().lastCallNotice);
                          }}
                          className="rounded border border-emerald-500/50 bg-emerald-600/20 px-3 py-1.5 text-xs font-bold text-emerald-300 hover:bg-emerald-600/30 cursor-pointer"
                        >
                          Call dari HP → 2222
                        </button>
                      </div>
                    </div>
                  )}

                  {advTab === 'ucd' && (
                    <div className="rounded-lg border border-slate-800 bg-slate-900 p-3 space-y-2.5">
                      <div className="text-xs font-bold text-slate-100">UCD Queue &amp; Round-Robin Agent</div>
                      {ucdQueues.map((q) => (
                        <div key={q.id} className="space-y-2 rounded border border-slate-800 bg-slate-950 p-2.5">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-bold text-slate-100">
                              [{q.number}] {q.name}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                ensureReadyWbm();
                                const caller = registeredPhones.find((p) => p.subscriberNumber !== q.number);
                                if (caller) {
                                  dialFromPhone(caller.id, q.number);
                                  setNotice(usePbxStore.getState().lastCallNotice);
                                }
                              }}
                              className="rounded bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-500 cursor-pointer"
                            >
                              Uji Call {q.number}
                            </button>
                          </div>
                          <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                            {q.agents.map((ag) => (
                              <div
                                key={ag.ext}
                                className="flex items-center justify-between rounded border border-slate-800 bg-slate-900 px-2 py-1 text-xs"
                              >
                                <span className="font-mono text-slate-200">Agen {ag.ext}</span>
                                <button
                                  type="button"
                                  onClick={() => toggleUcdAgentLogin(q.id, ag.ext)}
                                  className={`rounded px-2 py-0.5 text-[10px] font-bold cursor-pointer ${
                                    ag.loggedIn ? 'bg-emerald-600 text-white' : 'bg-rose-800 text-rose-100'
                                  }`}
                                >
                                  {ag.loggedIn ? 'LOGGED IN' : 'LOGGED OUT'}
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}

              {/* 6. BACKUP & MULTI-NODE SYNC */}
              {featureId === 'backup-sync' && (
                <>
                  <div className="text-xs font-bold text-slate-100">
                    Simulasi Data Backup SDHC &amp; Multi-Node Sync (SOP Hal. 34–35)
                  </div>
                  <div className="rounded-lg border border-slate-800 bg-slate-900 p-3 space-y-2">
                    <div className="text-xs font-bold text-slate-100">1. Backup Data Konfigurasi ke Kartu SDHC</div>
                    <div className="flex gap-1.5">
                      <input
                        value={backupLabel}
                        onChange={(e) => setBackupLabel(e.target.value)}
                        className="flex-1 rounded border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-100"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          ensureReadyWbm();
                          const res = runDataBackup(backupLabel.trim() || 'Backup Manual SOP');
                          setNotice(res.msg);
                        }}
                        className="flex items-center gap-1 rounded-md bg-sky-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-sky-500 cursor-pointer"
                      >
                        <DatabaseBackup className="h-3.5 w-3.5" /> Backup Now
                      </button>
                    </div>
                    <div className="font-mono text-[10.5px] text-slate-400">
                      Backup terakhir: {lastBackupTimestamp}
                    </div>
                  </div>

                  <div className="rounded-lg border border-slate-800 bg-slate-900 p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-100">2. Multi-Node Networking Sync (EX ↔ DC ↔ CAB)</span>
                      <span
                        className={`font-mono text-[10px] font-bold ${
                          multiNodeSyncStatus === 'Data in sync' ? 'text-emerald-400' : 'text-amber-300'
                        }`}
                      >
                        {multiNodeSyncStatus.toUpperCase()}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          ensureReadyWbm();
                          const res = forceMultiNodeSync();
                          setNotice(res.msg);
                        }}
                        className="flex items-center gap-1 rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-500 cursor-pointer"
                      >
                        <Network className="h-3.5 w-3.5" /> Sync 3 Node PABX
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          ensureReadyWbm();
                          const res = runIcmpPing('172.24.8.1');
                          setNotice(res.reachable ? 'Ping 172.24.8.1 SUKSES (0% loss).' : 'Ping 172.24.8.1 GAGAL.');
                        }}
                        className="rounded-md border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-800 cursor-pointer"
                      >
                        ICMP Ping 172.24.8.1
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>

            {(notice || lastCallNotice) && (
              <div className="border-t border-slate-800 bg-slate-900 px-4 py-2 text-[11px] font-medium text-sky-300">
                {notice || lastCallNotice}
              </div>
            )}
          </div>

          {/* RIGHT: Live Feature Verification Stage */}
          <div className="flex min-h-0 flex-col gap-3 overflow-y-auto bg-[#0B1120] p-4 lg:col-span-7">
            {/* Blacklist Right Stage */}
            {featureId === 'blacklist' && (
              <div className="space-y-3">
                <div className="rounded-lg border border-slate-700 bg-[#eef0f2] text-[#1f2937] overflow-hidden">
                  <div className="flex items-center justify-between bg-[#2b2e33] px-3 py-1.5 text-white text-xs">
                    <span className="font-bold">WBM · Blacklist for Incoming Calls</span>
                    <span className="font-mono text-[10px] text-[#8dc63f]">
                      {blacklist.enabled ? 'ENABLED' : 'DISABLED'} · Block Anon: {blacklist.blockAnonymous ? 'ON' : 'OFF'}
                    </span>
                  </div>
                  <div className="p-3 space-y-1.5 text-xs">
                    {blacklist.numbers.map((num) => (
                      <div key={num} className="flex items-center justify-between rounded border border-[#cbd5e1] bg-white px-2.5 py-1.5">
                        <span className="font-mono font-bold text-[#991b1b]">{num}</span>
                        <button
                          type="button"
                          onClick={() => removeBlacklistNumber(num)}
                          className="rounded border border-[#fca5a5] bg-[#fee2e2] px-2 py-0.5 text-[10px] font-semibold text-[#991b1b] cursor-pointer"
                        >
                          <Trash2 className="h-3 w-3 inline mr-0.5" /> Hapus
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
                <TraceBox trace={lastTrace || trunkTraces[0] || null} />
              </div>
            )}

            {/* Voice Gateway / MSN Right Stage */}
            {featureId === 'voice-gateway' && (
              <div className="space-y-3">
                <div className="rounded-lg border border-slate-700 bg-[#eef0f2] text-[#1f2937] overflow-hidden">
                  <div className="flex items-center justify-between bg-[#2b2e33] px-3 py-1.5 text-white text-xs">
                    <span className="font-bold">
                      WBM · ITSP {sipTrunk.providerName} ({sipTrunk.gatewayIp}:{sipTrunk.port})
                    </span>
                    <span className="font-mono text-[10px] text-[#8dc63f]">{sipTrunk.status}</span>
                  </div>
                  <div className="overflow-x-auto p-3">
                    <table className="w-full text-left text-[11px] tabular-nums">
                      <thead className="bg-[#e5e7eb] text-[#1f2937]">
                        <tr>
                          <th className="px-2 py-1.5">DID / MSN</th>
                          <th className="px-2 py-1.5">Target Ext</th>
                          <th className="px-2 py-1.5">Default</th>
                          <th className="px-2 py-1.5 text-right">Aksi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#e5e7eb] bg-white">
                        {sipTrunk.msnEntries.map((m) => (
                          <tr key={m.id}>
                            <td className="px-2 py-1.5 font-mono font-bold">{m.didNumber}</td>
                            <td className="px-2 py-1.5 font-mono">{m.targetExtension}</td>
                            <td className="px-2 py-1.5">
                              <button
                                type="button"
                                onClick={() => upsertMsnEntry({ ...m, defaultEntry: true })}
                                className={`rounded px-1.5 py-0.5 text-[10px] font-semibold cursor-pointer ${
                                  m.defaultEntry
                                    ? 'bg-[#8dc63f] text-white'
                                    : 'border border-[#cbd5e1] bg-[#f3f4f6] text-[#374151]'
                                }`}
                              >
                                {m.defaultEntry ? '✓ Default' : 'Set Default'}
                              </button>
                            </td>
                            <td className="px-2 py-1.5 text-right space-x-1">
                              <button
                                type="button"
                                onClick={() => handleRunMsnTest(m.didNumber)}
                                className="rounded bg-sky-600 px-2 py-0.5 text-[10px] font-semibold text-white cursor-pointer"
                              >
                                Uji DID
                              </button>
                              <button
                                type="button"
                                onClick={() => deleteMsnEntry(m.id)}
                                className="rounded bg-[#fee2e2] px-1.5 py-0.5 text-[10px] text-[#991b1b] cursor-pointer"
                              >
                                Del
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
                <TraceBox trace={lastTrace || trunkTraces[0] || null} />
              </div>
            )}

            {/* Call Forwarding & Voicemail Right Stage */}
            {featureId === 'call-forward' && (
              <div className="space-y-3">
                <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-4 space-y-2.5">
                  <div className="text-xs font-bold text-slate-100 flex items-center gap-1.5">
                    <Forward className="h-4 w-4 text-sky-400" />
                    Aturan Call Forwarding Aktif
                  </div>
                  {callForwardings.map((r) => (
                    <div
                      key={r.id}
                      className="flex items-center justify-between rounded border border-slate-800 bg-slate-950 px-3 py-2 text-xs"
                    >
                      <div className="font-mono text-slate-200">
                        Ext {r.extension} · Busy → {r.onBusyTarget} · Timeout ({r.timeoutSec}s) → {r.onTimeoutTarget}
                      </div>
                      <button
                        type="button"
                        onClick={() => deleteCallForwarding(r.id)}
                        className="rounded bg-rose-900/75 px-2 py-0.5 text-[10px] text-rose-100 cursor-pointer"
                      >
                        Hapus
                      </button>
                    </div>
                  ))}
                </div>
                <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-4 space-y-2">
                  <div className="text-xs font-bold text-slate-100">
                    Kotak Masuk UC Smart Voicemail ({ucSmart.messages.length} pesan)
                  </div>
                  {ucSmart.messages.slice(0, 5).map((vm) => (
                    <div key={vm.id} className="rounded border border-slate-800 bg-slate-950 p-2.5 text-xs">
                      <div className="flex justify-between font-mono text-[11px] text-sky-300">
                        <span>Untuk Ext {vm.forExt} ← Dari {vm.fromNumber}</span>
                        <span>{vm.timestamp}</span>
                      </div>
                      <div className="mt-1 text-slate-300">{vm.note}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* COS Right Stage */}
            {featureId === 'cos' && (
              <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-4 space-y-3">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <div className="text-xs font-bold text-slate-100">Matriks Izin Class of Service (COS) &amp; Darurat</div>
                  <span className="font-mono text-[11px] text-emerald-400">
                    Bypass Darurat: {cosSystem.emergencyNumbers.join(', ')}
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {extensions.map((e) => (
                    <div
                      key={e.id}
                      className={`flex items-center justify-between rounded border px-3 py-2 text-xs ${
                        e.callno === cosExtCallno
                          ? 'border-sky-500/60 bg-sky-950/30'
                          : 'border-slate-800 bg-slate-950'
                      }`}
                    >
                      <div>
                        <span className="font-mono font-bold text-slate-100">{e.callno}</span>{' '}
                        <span className="text-slate-400">{e.displayName}</span>
                      </div>
                      <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-[10.5px] font-semibold text-amber-300">
                        {e.cos}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Team / Exec / Mobile / UCD Right Stage */}
            {featureId === 'team-ucd' && (
              <div className="space-y-3">
                <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-4 space-y-2.5">
                  <div className="text-xs font-bold text-slate-100 flex items-center gap-1.5">
                    <Users className="h-4 w-4 text-sky-400" />
                    Status Layanan Lanjutan Aktif
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 text-xs">
                    <div className="rounded border border-slate-800 bg-slate-950 p-2.5">
                      <div className="font-bold text-slate-100 mb-1">Teams ({teams.length})</div>
                      {teams.map((t) => (
                        <div key={t.id} className="font-mono text-[11px] text-slate-300">
                          {t.name} (Main {t.mainStation}): {t.members.join(', ')}
                        </div>
                      ))}
                    </div>
                    <div className="rounded border border-slate-800 bg-slate-950 p-2.5">
                      <div className="font-bold text-slate-100 mb-1 flex items-center gap-1">
                        <UserCheck className="h-3.5 w-3.5 text-sky-400" /> Exec/Secretary ({execSecRules.length})
                      </div>
                      {execSecRules.map((r) => (
                        <div key={r.id} className="font-mono text-[11px] text-slate-300">
                          Exec {r.executiveExt} → Sec {r.secretaryExts.join(', ')} ({r.screeningEnabled ? 'ON' : 'OFF'})
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Live Mobile & Active Calls Stage */}
                <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-4 space-y-2.5">
                  <div className="text-xs font-bold text-slate-100 flex items-center gap-1.5">
                    <Smartphone className="h-4 w-4 text-emerald-400" />
                    Panggilan Aktif &amp; Mobile One-Number ({mobileRules.length} binding)
                  </div>
                  {activeCalls.length === 0 ? (
                    <div className="rounded border border-slate-800 bg-slate-950 p-3 text-xs text-slate-400">
                      Belum ada panggilan aktif. Klik tombol Uji pada panel kiri untuk melihat rute dering Team, Screening, Mobile, atau UCD secara real-time.
                    </div>
                  ) : (
                    activeCalls.map((c) => (
                      <div
                        key={c.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded border border-emerald-500/40 bg-emerald-950/25 p-2.5 text-xs"
                      >
                        <div>
                          <div className="font-mono font-bold text-slate-100">
                            {c.callerNumber} → {c.calleeNumber} ({c.status.toUpperCase()})
                          </div>
                          <div className="text-[11px] text-slate-300">
                            Target: {c.targetExtensions.join(', ') || 'Queue MOH'}
                            {c.mobileRingingNumber ? ` · Mobile: ${c.mobileRingingNumber}` : ''}
                          </div>
                        </div>
                        <div className="flex gap-1.5">
                          {c.mobileRingingNumber && c.status === 'ringing' && (
                            <button
                              type="button"
                              onClick={() => mobileAnswerCall(c.id)}
                              className="rounded bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white cursor-pointer"
                            >
                              Angkat di HP
                            </button>
                          )}
                          {c.mobileRingingNumber && (
                            <button
                              type="button"
                              onClick={() => mobileHangupCall(c.id)}
                              className="rounded bg-rose-700 px-2.5 py-1 text-[11px] font-bold text-white cursor-pointer"
                            >
                              <PhoneOff className="h-3 w-3 inline mr-1" /> Tutup
                            </button>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* Backup & Multi-Node Sync Right Stage */}
            {featureId === 'backup-sync' && (
              <div className="space-y-3">
                <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-4 space-y-2.5">
                  <div className="text-xs font-bold text-slate-100 flex items-center gap-1.5">
                    <HardDriveDownload className="h-4 w-4 text-sky-400" />
                    Riwayat Snapshot SDHC Backup ({backupSnapshots.length})
                  </div>
                  {backupSnapshots.length === 0 ? (
                    <div className="rounded border border-slate-800 bg-slate-950 p-3 text-xs text-slate-400">
                      Belum ada snapshot pada sesi ini. Klik &quot;Backup Now&quot; di kiri untuk membuat snapshot SDHC.
                    </div>
                  ) : (
                    backupSnapshots.map((snap) => (
                      <div
                        key={snap.id}
                        className="flex items-center justify-between rounded border border-slate-800 bg-slate-950 px-3 py-2 text-xs"
                      >
                        <div>
                          <div className="font-bold text-slate-100">{snap.label}</div>
                          <div className="font-mono text-[10.5px] text-slate-400">{snap.timestamp}</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const r = restoreBackupSnapshot(snap.id);
                            setNotice(r.msg);
                          }}
                          className="rounded bg-sky-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-sky-500 cursor-pointer"
                        >
                          Restore
                        </button>
                      </div>
                    ))
                  )}
                </div>

                <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-100 flex items-center gap-1.5">
                      <Globe className="h-4 w-4 text-emerald-400" />
                      Status Sinkronisasi 3 Node &amp; ICMP Diagnostic
                    </span>
                    <span className="font-mono text-[11px] text-emerald-400">{multiNodeSyncStatus}</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 font-mono text-[11px]">
                    <div className="rounded border border-slate-800 bg-slate-950 p-2 text-center">
                      <div className="font-bold text-slate-100">PABX-EX</div>
                      <div className="text-slate-400">172.16.20.11</div>
                    </div>
                    <div className="rounded border border-emerald-500/40 bg-emerald-950/30 p-2 text-center">
                      <div className="font-bold text-emerald-300">PABX-DC</div>
                      <div className="text-slate-300">172.16.10.10</div>
                    </div>
                    <div className="rounded border border-slate-800 bg-slate-950 p-2 text-center">
                      <div className="font-bold text-slate-100">PABX-CAB</div>
                      <div className="text-slate-400">172.16.20.12</div>
                    </div>
                  </div>
                  {latestPing && (
                    <pre className="mt-2 overflow-x-auto rounded border border-slate-800 bg-slate-950 p-2.5 font-mono text-[10.5px] text-emerald-300">
                      {latestPing.lines.join('\n')}
                    </pre>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

interface SimStepCardProps {
  step: string;
  title: string;
  done: boolean;
  badge: string;
  desc: string;
  actionLabel: string;
  onAction: () => void;
}

const SimStepCard: React.FC<SimStepCardProps> = ({
  step,
  title,
  done,
  badge,
  desc,
  actionLabel,
  onAction,
}) => (
  <div className="rounded-lg border border-slate-800 bg-slate-900 p-3">
    <div className="flex flex-wrap items-start justify-between gap-2">
      <div className="flex items-start gap-2 min-w-0 flex-1">
        {done ? (
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
        ) : (
          <CircleDashed className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
        )}
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-slate-100">
              {step}. {title}
            </span>
            <span className={`font-mono text-[10px] font-semibold ${done ? 'text-emerald-400' : 'text-amber-300'}`}>
              {badge}
            </span>
          </div>
          <p className="text-[11px] leading-relaxed text-slate-300">{desc}</p>
        </div>
      </div>
      <button
        type="button"
        onClick={onAction}
        className={`shrink-0 rounded-md px-2.5 py-1.5 text-[11px] font-bold whitespace-nowrap cursor-pointer ${
          done
            ? 'border border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700'
            : 'bg-sky-600 text-white hover:bg-sky-500'
        }`}
      >
        {actionLabel}
      </button>
    </div>
  </div>
);

const TraceBox: React.FC<{ trace: TrunkTestTrace | null }> = ({ trace }) => (
  <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-3.5 space-y-2">
    <div className="flex items-center justify-between text-xs font-bold text-slate-100">
      <span className="flex items-center gap-1.5">
        {trace?.outcome === 'Rejected (Blacklist)' ? (
          <ShieldAlert className="h-4 w-4 text-rose-400" />
        ) : (
          <ShieldCheck className="h-4 w-4 text-emerald-400" />
        )}
        Trace Uji Panggilan Trunk Masuk
      </span>
      {trace && (
        <span
          className={`font-mono text-[11px] ${
            trace.outcome === 'Ringing' ? 'text-emerald-400' : 'text-rose-400'
          }`}
        >
          {trace.outcome.toUpperCase()}
        </span>
      )}
    </div>
    {!trace ? (
      <div className="text-[11px] text-slate-400">
        Klik tombol Uji pada panel kiri untuk melihat log routing &amp; pemblokiran secara langsung.
      </div>
    ) : (
      <div className="space-y-1 font-mono text-[11px] text-slate-300">
        <div className="text-slate-100">
          [{trace.timestamp}] {trace.source} · Caller {trace.callerNumber} → Dial {trace.dialedNumber}
        </div>
        {trace.steps.map((st, idx) => (
          <div key={idx} className="text-slate-400">
            • {st}
          </div>
        ))}
      </div>
    )}
  </div>
);
