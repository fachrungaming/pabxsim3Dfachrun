import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  CircleDashed,
  Monitor,
  Phone,
  PhoneCall,
  Play,
  RotateCcw,
  Save,
  Settings,
  ShieldCheck,
  Sliders,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  findCablePath,
  isDevicePowered,
  isPhoneRegistered,
  usePbxStore,
  type SopSimulationPhase,
} from '../../store/usePbxStore';
import type { ClassOfService, ExtensionType } from '../../types/pbx';
import { NEW_BENCH_PRESETS } from '../wbm/NewExtensionSopGuide';
import { SopFeaturesSimulation } from './SopFeaturesSimulation';

type WbmViewStage = 'login' | 'setup-list' | 'setup-form' | 'license';
type PhoneLcdStage =
  | 'idle'
  | 'pin-prompt'
  | 'root'
  | 'network'
  | 'general-ip'
  | 'ipv4'
  | 'system'
  | 'identity'
  | 'gateway';

const DAYS_EN = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
const MONTHS_EN = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

export const SopProvisioningTakeover: React.FC = () => {
  const sopSimulationOpen = usePbxStore((s) => s.sopSimulationOpen);
  const sopSimulationSlotId = usePbxStore((s) => s.sopSimulationSlotId);
  const phase = usePbxStore((s) => s.sopSimulationPhase);
  const setPhase = usePbxStore((s) => s.setSopSimulationPhase);
  const closeSopSimulation = usePbxStore((s) => s.closeSopSimulation);
  const openSopSimulation = usePbxStore((s) => s.openSopSimulation);

  const power = usePbxStore((s) => s.power);
  const cables = usePbxStore((s) => s.cables);
  const wbmSessionUser = usePbxStore((s) => s.wbmSessionUser);
  const extensions = usePbxStore((s) => s.extensions);
  const phones = usePbxStore((s) => s.phones);
  const activeCalls = usePbxStore((s) => s.activeCalls);
  const cdrRecords = usePbxStore((s) => s.cdrRecords);

  const setAllPower = usePbxStore((s) => s.setAllPower);
  const connectCable = usePbxStore((s) => s.connectCable);
  const disconnectCable = usePbxStore((s) => s.disconnectCable);
  const wbmLogin = usePbxStore((s) => s.wbmLogin);
  const upsertExtension = usePbxStore((s) => s.upsertExtension);
  const deleteExtension = usePbxStore((s) => s.deleteExtension);
  const setExtensionLicense = usePbxStore((s) => s.setExtensionLicense);
  const selectPhone = usePbxStore((s) => s.selectPhone);
  const selectDevice = usePbxStore((s) => s.selectDevice);
  const unlockPhoneAdmin = usePbxStore((s) => s.unlockPhoneAdmin);
  const lockPhoneAdmin = usePbxStore((s) => s.lockPhoneAdmin);
  const updatePhoneConfig = usePbxStore((s) => s.updatePhoneConfig);
  const dialFromPhone = usePbxStore((s) => s.dialFromPhone);
  const setCameraPreset = usePbxStore((s) => s.setCameraPreset);

  const [wbmView, setWbmView] = useState<WbmViewStage>('login');
  const [phoneStage, setPhoneStage] = useState<PhoneLcdStage>('idle');
  const [pinEntry, setPinEntry] = useState('');
  const [pinError, setPinError] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [nowClock, setNowClock] = useState(() => new Date());

  // Editable target fields per new slot
  const [callnoBySlot, setCallnoBySlot] = useState<Record<string, string>>({});
  const [firstBySlot, setFirstBySlot] = useState<Record<string, string>>({});
  const [lastBySlot, setLastBySlot] = useState<Record<string, string>>({});
  const [displayBySlot, setDisplayBySlot] = useState<Record<string, string>>({});
  const [didBySlot, setDidBySlot] = useState<Record<string, string>>({});
  const [ipBySlot, setIpBySlot] = useState<Record<string, string>>({});
  const [typeBySlot, setTypeBySlot] = useState<Record<string, ExtensionType>>({});
  const [cosBySlot, setCosBySlot] = useState<Record<string, ClassOfService>>({});

  useEffect(() => {
    if (!sopSimulationOpen) return;
    const t = window.setInterval(() => setNowClock(new Date()), 1000);
    return () => window.clearInterval(t);
  }, [sopSimulationOpen]);

  const preset = useMemo(
    () => NEW_BENCH_PRESETS.find((p) => p.phoneId === sopSimulationSlotId) || NEW_BENCH_PRESETS[0],
    [sopSimulationSlotId]
  );

  // Sync initial WBM / Phone stage cleanly when slot changes or takeover opens
  useEffect(() => {
    if (!sopSimulationOpen) return;
    setWbmView(usePbxStore.getState().wbmSessionUser ? 'setup-list' : 'login');
    setPhoneStage('idle');
    setFeedback(null);
    setPinEntry('');
    setPinError('');
  }, [sopSimulationOpen, sopSimulationSlotId]);

  const targetCallno = (callnoBySlot[preset.phoneId] ?? preset.defaultCallno).trim();
  const targetFirst = (firstBySlot[preset.phoneId] ?? preset.defaultFirstName).trim();
  const targetLast = (lastBySlot[preset.phoneId] ?? preset.defaultLastName).trim();
  const targetDisplay = (displayBySlot[preset.phoneId] ?? preset.defaultDisplayName).trim();
  const targetDid = (didBySlot[preset.phoneId] ?? preset.defaultDid).trim();
  const targetIp = (ipBySlot[preset.phoneId] ?? preset.defaultIp).trim();
  const targetType: ExtensionType = typeBySlot[preset.phoneId] ?? 'System Client';
  const targetCos: ClassOfService = cosBySlot[preset.phoneId] ?? 'Local';

  const phone = phones.find((p) => p.id === preset.phoneId);
  const reg = useMemo(
    () => (phone ? isPhoneRegistered(phone, { power, cables, extensions }) : { registered: false, reason: 'N/A' }),
    [phone, power, cables, extensions]
  );

  // === Live SOP Step Checks (Fase 1: Penambahan Ekstensi WBM) ===
  const cableConnected = useMemo(() => {
    const portId = `${preset.phoneId}:lan`;
    return cables.some((c) => c.fromPortId === portId || c.toPortId === portId);
  }, [cables, preset.phoneId]);

  const pathToPabx = useMemo(
    () => !!findCablePath(preset.phoneId, 'pabx-dc', cables, power),
    [cables, power, preset.phoneId]
  );

  const f1Step1Cable =
    cableConnected &&
    isDevicePowered(preset.phoneId, power) &&
    isDevicePowered('sw-bandara', power) &&
    isDevicePowered('pabx-dc', power) &&
    pathToPabx;

  const f1Step2Login =
    !!wbmSessionUser &&
    (wbmSessionUser.role === 'Enhanced' ||
      wbmSessionUser.role === 'Advanced' ||
      wbmSessionUser.role === 'Expert');

  const f1Step3FormOpened = f1Step2Login && (wbmView === 'setup-form' || wbmView === 'license');

  const matchedExt = useMemo(() => {
    const sub = phone?.subscriberNumber.trim() || '';
    return extensions.find((e) => e.callno === targetCallno || (sub !== '' && e.callno === sub));
  }, [extensions, phone, targetCallno]);

  const f1Step4Saved = !!matchedExt && matchedExt.type !== 'No Port';
  const f1Step5Licensed = !!matchedExt && matchedExt.ipUserLicensed;
  const phase1Complete = f1Step1Cable && f1Step2Login && f1Step4Saved && f1Step5Licensed;

  // === Live SOP Step Checks (Fase 2: Setting IP Phone Endpoint) ===
  const f2Step1Combo = !!phone && (phoneStage !== 'idle' || phone.adminUnlocked || !phone.useDhcp || phone.ipAddress.trim() !== '');
  const f2Step2Unlocked = !!phone && (phone.adminUnlocked || !phone.useDhcp || phone.ipAddress.trim() !== '');
  const f2Step3ManualDhcp = !!phone && !phone.useDhcp && (phone.adminUnlocked || phone.ipAddress.trim() !== '' || phoneStage !== 'idle');
  const f2Step4Ipv4 =
    !!phone &&
    /^172\.16\.(40|20)\.\d{1,3}$/.test(phone.ipAddress.trim()) &&
    phone.subnetMask.trim() === '255.255.255.0' &&
    phone.gatewayIp.trim() === '172.16.40.1';
  const f2Step5Identity = !!phone && phone.terminalNumber.trim() !== '';
  const f2Step6GatewayReg =
    !!phone &&
    phone.serverIp.trim() === '172.16.10.10' &&
    phone.subscriberNumber.trim() !== '' &&
    reg.registered;
  const f2Step7CallTested = useMemo(() => {
    const sub = phone?.subscriberNumber.trim();
    if (!sub) return false;
    return (
      activeCalls.some((c) => c.callerNumber === sub || c.calleeNumber === sub) ||
      cdrRecords.some((r) => r.caller === sub || r.callee === sub)
    );
  }, [phone, activeCalls, cdrRecords]);

  if (!sopSimulationOpen) return null;

  // === Fase 1 Handlers ===
  const handleF1Step1Cable = () => {
    if (!power['PHONE-ALL'] || !power['SW-ALL'] || !power['PABX-DC'] || !power['PC-ALL']) {
      setAllPower(true);
    }
    const portId = `${preset.phoneId}:lan`;
    const exists = cables.some((c) => c.fromPortId === portId || c.toPortId === portId);
    if (!exists) {
      const res = connectCable(portId, preset.switchPortId, 'cyan', 'utp');
      setFeedback(
        res.ok
          ? `Langkah 1.1 selesai: Kabel UTP PoE ${preset.slotLabel} terpasang ke ${preset.switchPortLabel} dan daya aktif.`
          : res.msg
      );
    } else {
      setFeedback(`Langkah 1.1 aktif: Kabel PoE ${preset.slotLabel} sudah terhubung ke switch.`);
    }
  };

  const handleF1Step2Login = () => {
    if (!power['PC-ALL'] || !power['PABX-DC'] || !power['SW-ALL']) {
      setAllPower(true);
    }
    const res = wbmLogin('@fachrunhdyt', 'fachrunhdyt');
    if (res.ok) {
      setWbmView('setup-list');
      setFeedback('Langkah 1.2 selesai: Login WBM berhasil sebagai @fachrunhdyt (Expert). Menu Setup terbuka.');
    } else {
      setFeedback(res.msg);
    }
  };

  const handleF1Step3OpenForm = () => {
    if (!f1Step2Login) handleF1Step2Login();
    setWbmView('setup-form');
    setFeedback('Langkah 1.3 selesai: Navigasi ke Setup → IP Telephones dan membuka form Add Subscriber (No Port).');
  };

  const handleF1Step4SaveExt = () => {
    if (!targetCallno) {
      setFeedback('Nomor Callno ekstensi wajib diisi terlebih dahulu.');
      return;
    }
    if (!f1Step2Login) wbmLogin('@fachrunhdyt', 'fachrunhdyt');
    const currentExt = extensions.find((e) => e.callno === targetCallno);
    const res = upsertExtension({
      id: currentExt?.id,
      callno: targetCallno,
      firstName: targetFirst || preset.defaultFirstName,
      lastName: targetLast || preset.defaultLastName,
      displayName: targetDisplay || preset.defaultDisplayName,
      did: targetDid || preset.defaultDid,
      type: targetType,
      cos: targetCos,
      node: 'PABX-DC',
      ipUserLicensed: currentExt ? currentExt.ipUserLicensed : true,
      keyProgramming: currentExt?.keyProgramming || [
        { keyIndex: 1, fn: 'Speed Dial', value: '1111', label: 'Elban (1111)' },
        { keyIndex: 2, fn: 'None', value: '', label: 'Key 2' },
      ],
    });
    if (res.ok) {
      setWbmView('license');
      setFeedback(`Langkah 1.4 selesai: Ekstensi ${targetCallno} (${targetDisplay}) tersimpan di WBM (Save Data).`);
    } else {
      setFeedback(res.msg);
    }
  };

  const handleF1Step5License = () => {
    const extObj = extensions.find((e) => e.callno === targetCallno);
    if (!extObj) {
      setFeedback('Simpan ekstensi di Langkah 1.4 terlebih dahulu sebelum mengecek IP User License.');
      return;
    }
    if (!extObj.ipUserLicensed) {
      const r = setExtensionLicense(extObj.id, true);
      setFeedback(r.msg);
    } else {
      setFeedback(`Langkah 1.5 selesai: IP User License untuk Ext ${extObj.callno} berstatus AKTIF (OK).`);
    }
    setWbmView('license');
  };

  const handleRunAllPhase1 = () => {
    handleF1Step1Cable();
    wbmLogin('@fachrunhdyt', 'fachrunhdyt');
    const existing = extensions.find((e) => e.callno === targetCallno);
    const res = upsertExtension({
      id: existing?.id,
      callno: targetCallno,
      firstName: targetFirst || preset.defaultFirstName,
      lastName: targetLast || preset.defaultLastName,
      displayName: targetDisplay || preset.defaultDisplayName,
      did: targetDid || preset.defaultDid,
      type: targetType,
      cos: targetCos,
      node: 'PABX-DC',
      ipUserLicensed: true,
      keyProgramming: existing?.keyProgramming || [
        { keyIndex: 1, fn: 'Speed Dial', value: '1111', label: 'Elban (1111)' },
        { keyIndex: 2, fn: 'None', value: '', label: 'Key 2' },
      ],
    });
    if (res.ok && existing && !existing.ipUserLicensed) {
      setExtensionLicense(existing.id, true);
    }
    setWbmView('license');
    setFeedback(
      `Fase 1 selesai: Ekstensi ${targetCallno} (${targetDisplay}) telah ditambahkan di WBM. Lanjutkan ke Fase 2 untuk setting IP Phone.`
    );
  };

  // === Fase 2 Handlers (SOP III.1.1 Setting IP Phone Endpoint) ===
  const handleGoToPhase2 = () => {
    setPhase('phone-endpoint');
    selectPhone(preset.phoneId);
    setPhoneStage(phone?.adminUnlocked ? 'root' : 'idle');
    setFeedback('Fase 2 aktif: Lakukan setting IP Phone (Endpoint) OpenStage 15 T sesuai SOP Pengoperasian.');
  };

  const handleF2Step1Combo = () => {
    if (!power['PHONE-ALL']) setAllPower(true);
    selectPhone(preset.phoneId);
    setPinEntry('');
    setPinError('');
    setPhoneStage('pin-prompt');
    setFeedback('Langkah 2.1: Kombinasi 1 + 0 + 3 ditekan — masukkan Admin Password (fachrunhdyt).');
  };

  const handleF2Step2Pin = (customPin?: string) => {
    const pin = customPin ?? 'fachrunhdyt';
    const ok = unlockPhoneAdmin(preset.phoneId, pin);
    if (!ok) {
      setPinError('Password salah! Gunakan fachrunhdyt.');
      return;
    }
    setPinError('');
    setPhoneStage('root');
    setFeedback('Langkah 2.2 selesai: Menu Admin OpenStage 15 T terbuka (Network / System).');
  };

  const handleF2Step3Manual = () => {
    unlockPhoneAdmin(preset.phoneId, 'fachrunhdyt');
    updatePhoneConfig(preset.phoneId, { useDhcp: false });
    setPhoneStage('general-ip');
    setFeedback('Langkah 2.3 selesai: Network → General IP Configuration → Use DHCP diubah ke Manual (Save & Exit).');
  };

  const handleF2Step4Ipv4 = () => {
    unlockPhoneAdmin(preset.phoneId, 'fachrunhdyt');
    updatePhoneConfig(preset.phoneId, {
      useDhcp: false,
      ipAddress: targetIp || preset.defaultIp,
      subnetMask: '255.255.255.0',
      gatewayIp: '172.16.40.1',
    });
    setPhoneStage('ipv4');
    setFeedback(
      `Langkah 2.4 selesai: IPv4 diatur ke IP ${targetIp}, Mask 255.255.255.0, Default Route 172.16.40.1.`
    );
  };

  const handleF2Step5Identity = () => {
    unlockPhoneAdmin(preset.phoneId, 'fachrunhdyt');
    updatePhoneConfig(preset.phoneId, { terminalNumber: targetCallno });
    setPhoneStage('identity');
    setFeedback(`Langkah 2.5 selesai: System → Identity → Terminal Number diisi ${targetCallno}.`);
  };

  const handleF2Step6Gateway = () => {
    if (!f1Step1Cable) handleF1Step1Cable();
    if (!f1Step4Saved) handleF1Step4SaveExt();
    unlockPhoneAdmin(preset.phoneId, 'fachrunhdyt');
    updatePhoneConfig(preset.phoneId, {
      useDhcp: false,
      ipAddress: targetIp || preset.defaultIp,
      subnetMask: '255.255.255.0',
      gatewayIp: '172.16.40.1',
      serverIp: '172.16.10.10',
      terminalNumber: targetCallno,
      subscriberNumber: targetCallno,
      lcdMessage: 'Registered',
    });
    lockPhoneAdmin(preset.phoneId);
    setPhoneStage('idle');
    setFeedback(`Langkah 2.6 selesai: Gateway 172.16.10.10 & Subscriber ${targetCallno} tersimpan — status REGISTERED.`);
  };

  const handleF2Step7TestCall = () => {
    selectPhone(preset.phoneId);
    dialFromPhone(preset.phoneId, '1111');
    setFeedback(`Langkah 2.7: Panggilan uji dari Ext ${phone?.subscriberNumber || targetCallno} ke 1111 (Elban) aktif!`);
  };

  const handleRunAllPhase2 = () => {
    handleF2Step6Gateway();
    setFeedback(
      `Fase 2 selesai: IP Phone ${preset.slotLabel} berhasil disetting (IP ${targetIp}, Gateway 172.16.10.10, Ext ${targetCallno}) dan berstatus REGISTERED.`
    );
  };

  const handleResetSlot = () => {
    const portId = `${preset.phoneId}:lan`;
    const attached = cables.find((c) => c.fromPortId === portId || c.toPortId === portId);
    if (attached) disconnectCable(attached.id);
    const assigned = phone?.subscriberNumber.trim();
    if (assigned) {
      const extObj = extensions.find((e) => e.callno === assigned);
      if (extObj) deleteExtension(extObj.id);
    }
    updatePhoneConfig(preset.phoneId, {
      useDhcp: false,
      ipAddress: '',
      subnetMask: '',
      gatewayIp: '',
      serverIp: '',
      terminalNumber: '',
      subscriberNumber: '',
      adminUnlocked: false,
      adminMenuPath: [],
      offHook: false,
      dialBuffer: '',
      lcdMessage: 'Kosong · Belum Diinstal',
    });
    setPhase('wbm-extension');
    setWbmView(wbmSessionUser ? 'setup-list' : 'login');
    setPhoneStage('idle');
    setFeedback(`${preset.slotLabel} dikosongkan kembali ke kondisi awal untuk latihan ulang.`);
  };

  const handleFinishAndReturn = () => {
    selectDevice(preset.phoneId, false);
    selectPhone(preset.phoneId);
    setCameraPreset('ip-phone');
    closeSopSimulation();
  };

  const hh = String(nowClock.getHours()).padStart(2, '0');
  const mm = String(nowClock.getMinutes()).padStart(2, '0');
  const sep = nowClock.getSeconds() % 2 === 0 ? ':' : ' ';
  const lcdTime = `${hh}${sep}${mm}`;
  const lcdDate = `${DAYS_EN[nowClock.getDay()]} ${nowClock.getDate()} ${MONTHS_EN[nowClock.getMonth()]} ${String(
    nowClock.getFullYear()
  ).slice(-2)}`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Mode Simulasi SOP Penambahan Ekstensi dan Setting IP Phone"
      className="fixed inset-0 z-50 flex flex-col bg-[#0B1120] text-slate-100"
    >
      {/* Top Takeover Header Bar (Clean 3-Zone Layout) */}
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-4 border-b border-slate-800 bg-[#0F172A] px-4 py-2.5">
        <div className="min-w-0">
          <div className="text-sm font-bold tracking-tight text-white whitespace-nowrap">
            Mode Simulasi SOP Pengoperasian IP-PABX
          </div>
          <div className="text-[11px] text-slate-400 truncate">
            Ekstensi WBM · Setting IP Phone 1+0+3 · Call Group &amp; Call Pickup · Fitur PABX Lainnya
          </div>
        </div>

        {/* Phase Switcher (4 Stages) */}
        <div className="flex flex-wrap items-center gap-1 rounded-lg border border-slate-800 bg-slate-950 p-1">
          <button
            type="button"
            onClick={() => setPhase('wbm-extension')}
            className={`flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              phase === 'wbm-extension'
                ? 'bg-[#8dc63f] text-slate-950'
                : 'text-slate-300 hover:bg-slate-800 hover:text-white'
            }`}
          >
            {phase1Complete ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Monitor className="h-3.5 w-3.5" />}
            1. Ekstensi (WBM)
          </button>
          <button
            type="button"
            onClick={handleGoToPhase2}
            className={`flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              phase === 'phone-endpoint'
                ? 'bg-sky-600 text-white'
                : 'text-slate-300 hover:bg-slate-800 hover:text-white'
            }`}
          >
            {f2Step6GatewayReg ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Phone className="h-3.5 w-3.5" />}
            2. Setting IP Phone
          </button>
          <button
            type="button"
            onClick={() => setPhase('call-group-pickup')}
            className={`flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              phase === 'call-group-pickup'
                ? 'bg-[#8dc63f] text-slate-950'
                : 'text-slate-300 hover:bg-slate-800 hover:text-white'
            }`}
          >
            <Users className="h-3.5 w-3.5" />
            3. Call Group &amp; Pickup
          </button>
          <button
            type="button"
            onClick={() => setPhase('other-features')}
            className={`flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              phase === 'other-features'
                ? 'bg-sky-600 text-white'
                : 'text-slate-300 hover:bg-slate-800 hover:text-white'
            }`}
          >
            <Sliders className="h-3.5 w-3.5" />
            4. Fitur Lainnya
          </button>
        </div>

        {/* Exit / Return Controls */}
        <div className="flex items-center gap-2 shrink-0">
          {(phase === 'wbm-extension' || phase === 'phone-endpoint') && (
            <button
              type="button"
              onClick={handleResetSlot}
              className="flex items-center gap-1 rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Kosongkan Slot
            </button>
          )}
          <button
            type="button"
            onClick={handleFinishAndReturn}
            className="flex items-center gap-1 rounded-md border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-700 whitespace-nowrap cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
            Keluar ke Lab 3D
          </button>
        </div>
      </header>

      {/* Slot Selector & Target Parameters Bar (Phases 1 & 2 only) */}
      {(phase === 'wbm-extension' || phase === 'phone-endpoint') && (
      <div className="shrink-0 border-b border-slate-800 bg-slate-950 px-4 py-2.5">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
          {/* 6 New Front Bench Slots */}
          <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-6">
            {NEW_BENCH_PRESETS.map((slot, idx) => {
              const slotPh = phones.find((p) => p.id === slot.phoneId);
              const slotReg = slotPh
                ? isPhoneRegistered(slotPh, { power, cables, extensions }).registered
                : false;
              const active = slot.phoneId === preset.phoneId;
              const sub = slotPh?.subscriberNumber.trim();
              return (
                <button
                  key={slot.phoneId}
                  type="button"
                  onClick={() => openSopSimulation(slot.phoneId)}
                  className={`rounded-md border px-2.5 py-1.5 text-left transition-colors cursor-pointer tabular-nums ${
                    active
                      ? 'border-sky-400 bg-sky-950/70 text-white'
                      : 'border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-600'
                  }`}
                >
                  <div className="text-[11px] font-semibold whitespace-nowrap">Meja Baru #{idx + 1}</div>
                  <div className="mt-0.5 flex items-center justify-between gap-2 font-mono text-[10px]">
                    <span>{sub || '----'}</span>
                    <span className={slotReg ? 'text-emerald-400' : 'text-slate-500'}>
                      {slotReg ? 'REG' : 'KOSONG'}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Target Config Inputs */}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-5 lg:max-w-[660px] flex-1 tabular-nums">
            <div>
              <label className="block text-[10px] text-slate-400 mb-0.5">Callno (Ext)</label>
              <input
                value={targetCallno}
                onChange={(e) => setCallnoBySlot((p) => ({ ...p, [preset.phoneId]: e.target.value }))}
                className="w-full rounded border border-slate-700 bg-slate-900 px-2 py-1 font-mono text-xs text-white focus:border-sky-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[10px] text-slate-400 mb-0.5">Display Name</label>
              <input
                value={targetDisplay}
                onChange={(e) => setDisplayBySlot((p) => ({ ...p, [preset.phoneId]: e.target.value }))}
                className="w-full rounded border border-slate-700 bg-slate-900 px-2 py-1 text-xs text-white focus:border-sky-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[10px] text-slate-400 mb-0.5">IP Statis Phone</label>
              <input
                value={targetIp}
                onChange={(e) => setIpBySlot((p) => ({ ...p, [preset.phoneId]: e.target.value }))}
                className="w-full rounded border border-slate-700 bg-slate-900 px-2 py-1 font-mono text-xs text-white focus:border-sky-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[10px] text-slate-400 mb-0.5">Type</label>
              <select
                value={targetType}
                onChange={(e) => setTypeBySlot((p) => ({ ...p, [preset.phoneId]: e.target.value as ExtensionType }))}
                className="w-full rounded border border-slate-700 bg-slate-900 px-2 py-1 text-xs text-white focus:border-sky-500 focus:outline-none"
              >
                <option value="System Client">System Client</option>
                <option value="SIP Client">SIP Client</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] text-slate-400 mb-0.5">COS</label>
              <select
                value={targetCos}
                onChange={(e) => setCosBySlot((p) => ({ ...p, [preset.phoneId]: e.target.value as ClassOfService }))}
                className="w-full rounded border border-slate-700 bg-slate-900 px-2 py-1 text-xs text-white focus:border-sky-500 focus:outline-none"
              >
                <option value="Internal">Internal (COS 1)</option>
                <option value="Local">Local (COS 2)</option>
                <option value="National">National (COS 3)</option>
                <option value="International">International (COS 4)</option>
              </select>
            </div>
          </div>
        </div>
      </div>
      )}

      {/* Main Simulation Workspace */}
      <div className="min-h-0 flex-1 overflow-hidden">
        {phase === 'call-group-pickup' || phase === 'other-features' ? (
          <SopFeaturesSimulation
            mode={phase}
            onGoToPhase={(nextPhase: SopSimulationPhase) => setPhase(nextPhase)}
            onFinish={handleFinishAndReturn}
          />
        ) : (
        <div className="mx-auto grid h-full max-w-[1440px] grid-cols-1 lg:grid-cols-12">
          {/* LEFT ZONE: Step-by-Step SOP Instructions */}
          <div className="flex min-h-0 flex-col border-b border-slate-800 bg-[#0F172A] lg:col-span-5 lg:border-b-0 lg:border-r">
            <div className="flex items-center justify-between border-b border-slate-800 px-4 py-2.5">
              <div>
                <div className="text-xs font-bold text-white">
                  {phase === 'wbm-extension'
                    ? 'Langkah-Langkah Penambahan Ekstensi (WBM)'
                    : 'Langkah-Langkah Setting IP Phone Endpoint (1+0+3)'}
                </div>
                <div className="text-[11px] text-slate-400">
                  {phase === 'wbm-extension'
                    ? 'Referensi SOP Pengoperasian PABX — Bab II.2.1.1 (Hal. 5–13)'
                    : 'Referensi SOP Pengoperasian PABX — Bab III.1.1 (Hal. 36–41)'}
                </div>
              </div>
              <button
                type="button"
                onClick={phase === 'wbm-extension' ? handleRunAllPhase1 : handleRunAllPhase2}
                className={`flex items-center gap-1 rounded-md px-2.5 py-1.5 text-[11px] font-semibold whitespace-nowrap cursor-pointer ${
                  phase === 'wbm-extension'
                    ? 'bg-[#8dc63f] text-slate-950 hover:bg-[#7eb534]'
                    : 'bg-sky-600 text-white hover:bg-sky-500'
                }`}
              >
                <Play className="h-3 w-3" />
                {phase === 'wbm-extension' ? 'Jalankan Otomatis Fase 1' : 'Jalankan Otomatis Fase 2'}
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto p-4 space-y-2.5">
              {phase === 'wbm-extension' ? (
                <>
                  {/* Step 1.1 */}
                  <StepRow
                    number="1.1"
                    title="Hubungkan Kabel PoE & Daya Perangkat"
                    done={f1Step1Cable}
                    statusText={f1Step1Cable ? 'TERHUBUNG' : 'BELUM TERPASANG'}
                    desc={`Sambungkan kabel UTP dari OpenStage 15 T (${preset.slotLabel}) ke ${preset.switchPortLabel}, lalu pastikan sakelar SW-ALL, PHONE-ALL, dan PABX-DC aktif.`}
                    actionLabel={f1Step1Cable ? 'Kabel Terpasang' : 'Pasang Kabel PoE'}
                    onAction={handleF1Step1Cable}
                    accent="green"
                  />

                  {/* Step 1.2 */}
                  <StepRow
                    number="1.2"
                    title="Login WBM (https://172.16.10.10)"
                    done={f1Step2Login}
                    statusText={f1Step2Login ? `${wbmSessionUser?.username} (${wbmSessionUser?.role})` : 'BELUM LOGIN'}
                    desc="Masuk melalui browser PC Maintenance menggunakan akun minimal role Enhanced/Advanced/Expert (@fachrunhdyt / fachrunhdyt). Akun Basic tidak dapat menambah subscriber."
                    actionLabel={f1Step2Login ? 'Sudah Login' : 'Login Akun WBM'}
                    onAction={handleF1Step2Login}
                    accent="green"
                  />

                  {/* Step 1.3 */}
                  <StepRow
                    number="1.3"
                    title="Buka Setup → IP Telephones & Add Subscriber"
                    done={f1Step3FormOpened || f1Step4Saved}
                    statusText={f1Step3FormOpened || f1Step4Saved ? 'FORM TERBUKA' : 'SIAP DIBUKA'}
                    desc="Pilih menu Setup → Wizards → Telephones / Subscribers → IP Telephones, pilih slot No Port atau klik tombol Add Subscriber."
                    actionLabel="Buka Form Add Subscriber"
                    onAction={handleF1Step3OpenForm}
                    accent="green"
                  />

                  {/* Step 1.4 */}
                  <StepRow
                    number="1.4"
                    title="Isi Data Subscriber & Klik Save Data"
                    done={f1Step4Saved}
                    statusText={f1Step4Saved ? `EXT ${matchedExt?.callno} TERSIMPAN` : 'BELUM DISIMPAN'}
                    desc={`Masukkan Callno (${targetCallno}), First/Last/Display Name (${targetDisplay}), DID (${targetDid}), Type (${targetType}), COS (${targetCos}), lalu klik Save Data.`}
                    actionLabel="Simpan Data Ekstensi"
                    onAction={handleF1Step4SaveExt}
                    accent="green"
                  />

                  {/* Step 1.5 */}
                  <StepRow
                    number="1.5"
                    title="Verifikasi IP User License Aktif"
                    done={f1Step5Licensed}
                    statusText={f1Step5Licensed ? 'LISENSI OK' : 'PERLU CEKLIS'}
                    desc="Buka License Management → IP User dan pastikan lisensi ekstensi baru berstatus OK agar pesawat IP Phone bisa teregistrasi & melakukan panggilan keluar."
                    actionLabel="Aktifkan Lisensi IP User"
                    onAction={handleF1Step5License}
                    accent="green"
                  />

                  {/* Transition CTA to Phase 2 */}
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={handleGoToPhase2}
                      className="flex w-full items-center justify-center gap-2 rounded-lg bg-sky-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-sky-500 transition-colors cursor-pointer"
                    >
                      <span>Lanjut ke Fase 2: Setting IP Phone (Endpoint)</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </>
              ) : (
                <>
                  {/* Step 2.1 */}
                  <StepRow
                    number="2.1"
                    title="Tekan Kombinasi Tombol 1 + 0 + 3"
                    done={f2Step1Combo}
                    statusText={f2Step1Combo ? 'MENU ADMIN DIPICU' : 'BELUM DITEKAN'}
                    desc={`Pada pesawat OpenStage 15 T (${preset.slotLabel}), tekan tombol angka 1, 0, dan 3 bersamaan untuk membuka prompt akses Administrator.`}
                    actionLabel="Tekan 1 + 0 + 3"
                    onAction={handleF2Step1Combo}
                    accent="blue"
                  />

                  {/* Step 2.2 */}
                  <StepRow
                    number="2.2"
                    title="Masukkan Password Admin (fachrunhdyt)"
                    done={f2Step2Unlocked}
                    statusText={f2Step2Unlocked ? 'TEROTENTIKASI' : 'TERKUNCI'}
                    desc="Ketik password administrator fachrunhdyt lalu konfirmasi OK untuk masuk ke menu pengaturan Network dan System."
                    actionLabel="Masukkan Password"
                    onAction={() => handleF2Step2Pin('fachrunhdyt')}
                    accent="blue"
                  />

                  {/* Step 2.3 */}
                  <StepRow
                    number="2.3"
                    title="Network → General IP Configuration → Manual"
                    done={f2Step3ManualDhcp}
                    statusText={phone && !phone.useDhcp && f2Step3ManualDhcp ? 'MANUAL (NON-DHCP)' : 'DHCP'}
                    desc="Pilih Network → General IP Configuration, ubah Use DHCP dari DHCP menjadi Manual agar IP statis dapat diatur, lalu klik Save & Exit."
                    actionLabel="Set Use DHCP = Manual"
                    onAction={handleF2Step3Manual}
                    accent="blue"
                  />

                  {/* Step 2.4 */}
                  <StepRow
                    number="2.4"
                    title="Network → IPv4 Configuration"
                    done={f2Step4Ipv4}
                    statusText={f2Step4Ipv4 ? `IP ${phone?.ipAddress}` : 'IP BELUM DIATUR'}
                    desc={`Buka Network → IPv4 Configuration, isi IP Address ${targetIp}, Subnet Mask 255.255.255.0, Default Route 172.16.40.1, lalu klik Save & Exit.`}
                    actionLabel="Simpan IPv4 Statis"
                    onAction={handleF2Step4Ipv4}
                    accent="blue"
                  />

                  {/* Step 2.5 */}
                  <StepRow
                    number="2.5"
                    title="System → Identity → Terminal Number"
                    done={f2Step5Identity}
                    statusText={f2Step5Identity ? `TERM NO: ${phone?.terminalNumber}` : 'KOSONG'}
                    desc={`Kembali ke menu utama, masuk ke System → Identity, isi Terminal Number = ${targetCallno}, lalu klik Save & Exit.`}
                    actionLabel="Simpan Terminal Number"
                    onAction={handleF2Step5Identity}
                    accent="blue"
                  />

                  {/* Step 2.6 */}
                  <StepRow
                    number="2.6"
                    title="System → Gateway (172.16.10.10 & Subscriber)"
                    done={f2Step6GatewayReg}
                    statusText={reg.registered ? 'REGISTERED' : reg.reason.toUpperCase()}
                    desc={`Masuk ke System → Gateway, isi IP Address Server PABX 172.16.10.10 dan Subscriber Number ${targetCallno}, lalu Save & Exit hingga status Registered.`}
                    actionLabel="Simpan Gateway & Registrasi"
                    onAction={handleF2Step6Gateway}
                    accent="blue"
                  />

                  {/* Step 2.7 */}
                  <StepRow
                    number="2.7"
                    title="Verifikasi Layar LCD & Uji Panggil ke 1111"
                    done={f2Step7CallTested}
                    statusText={f2Step7CallTested ? 'TERUJI' : 'SIAP UJI'}
                    desc={`Pastikan layar LCD menampilkan jam, tanggal, ${targetCallno} ${targetDisplay}, lalu uji panggil ke Ext 1111 (Elban).`}
                    actionLabel="Uji Panggil 1111"
                    onAction={handleF2Step7TestCall}
                    disabled={!f2Step6GatewayReg}
                    accent="blue"
                  />

                  <div className="flex flex-wrap gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setPhase('wbm-extension')}
                      className="flex items-center gap-1 rounded-md border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-700 cursor-pointer"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      Fase 1
                    </button>
                    <button
                      type="button"
                      onClick={() => setPhase('call-group-pickup')}
                      className="flex flex-1 items-center justify-center gap-1.5 rounded-md bg-[#8dc63f] px-3 py-2 text-xs font-bold text-slate-950 hover:bg-[#7eb534] cursor-pointer whitespace-nowrap"
                    >
                      <span>Lanjut Fase 3: Call Group &amp; Pickup</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={handleFinishAndReturn}
                      className="flex items-center justify-center gap-1.5 rounded-md bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-500 cursor-pointer whitespace-nowrap"
                    >
                      <Check className="h-4 w-4" />
                      Selesai ke Lab 3D
                    </button>
                  </div>
                </>
              )}
            </div>

            {feedback && (
              <div className="border-t border-slate-800 bg-slate-950 px-4 py-2 text-[11px] font-medium text-sky-300">
                {feedback}
              </div>
            )}
          </div>

          {/* RIGHT ZONE: Interactive Live Stage (WBM Browser in Phase 1 / OpenStage 15 T in Phase 2) */}
          <div className="flex min-h-0 flex-col overflow-y-auto bg-[#0B1120] p-4 lg:col-span-7">
            {phase === 'wbm-extension' ? (
              /* === LIVE WBM BROWSER SIMULATION STAGE === */
              <div className="flex flex-1 flex-col overflow-hidden rounded-lg border border-slate-700 bg-[#eef0f2] text-[#1f2937] shadow-lg">
                {/* Browser Top Bar */}
                <div className="flex items-center justify-between border-b border-[#c5cbd3] bg-[#e6e9ed] px-3 py-1.5">
                  <div className="flex items-center gap-2 font-mono text-[11px] text-[#374151]">
                    <span className="font-semibold text-[#b91c1c]">HTTPS</span>
                    <span>https://172.16.10.10/wbm</span>
                  </div>
                  <span className="font-mono text-[10.5px] text-[#4b5563]">
                    PC Maintenance (172.16.10.25)
                  </span>
                </div>

                {/* Unify Header + Lime Subbar */}
                <div className="flex items-center justify-between bg-[#2b2e33] px-3 py-2 text-white">
                  <span className="text-sm font-extrabold tracking-[0.2em]">UNIFY</span>
                  <span className="text-xs font-semibold text-[#e5e7eb]">OpenScape Business Assistant</span>
                </div>
                <div className="flex items-center justify-between bg-[#8dc63f] px-3 py-1 text-[11px] font-semibold text-white">
                  <span>Node 2 (SLAVE · 172.16.10.10)</span>
                  <span className="font-mono">
                    {wbmSessionUser ? `${wbmSessionUser.username} (${wbmSessionUser.role})` : 'Belum Login'}
                  </span>
                </div>

                {/* Simulated WBM Screen Content */}
                <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
                  {/* WBM Navigation Pills */}
                  {f1Step2Login && (
                    <div className="flex flex-wrap gap-1 border-b border-[#cbd5e1] pb-2 text-[11px]">
                      <button
                        type="button"
                        onClick={() => setWbmView('setup-list')}
                        className={`rounded-[2px] border px-2.5 py-1 font-semibold cursor-pointer ${
                          wbmView === 'setup-list'
                            ? 'border-[#65a30d] bg-[#8dc63f] text-white'
                            : 'border-[#cbd5e1] bg-white text-[#374151]'
                        }`}
                      >
                        Setup → IP Telephones
                      </button>
                      <button
                        type="button"
                        onClick={() => setWbmView('setup-form')}
                        className={`rounded-[2px] border px-2.5 py-1 font-semibold cursor-pointer ${
                          wbmView === 'setup-form'
                            ? 'border-[#65a30d] bg-[#8dc63f] text-white'
                            : 'border-[#cbd5e1] bg-white text-[#374151]'
                        }`}
                      >
                        Add Subscriber (No Port)
                      </button>
                      <button
                        type="button"
                        onClick={() => setWbmView('license')}
                        className={`rounded-[2px] border px-2.5 py-1 font-semibold cursor-pointer ${
                          wbmView === 'license'
                            ? 'border-[#65a30d] bg-[#8dc63f] text-white'
                            : 'border-[#cbd5e1] bg-white text-[#374151]'
                        }`}
                      >
                        License Management → IP User
                      </button>
                    </div>
                  )}

                  {/* Stage 1: Login Box */}
                  {(!f1Step2Login || wbmView === 'login') && (
                    <div className="mx-auto max-w-md rounded-[3px] border border-[#cbd5e1] bg-white p-4 shadow-xs">
                      <div className="mb-3 border-b border-[#e5e7eb] pb-2 text-xs font-bold text-[#111827]">
                        Login Web Based Management (SOP Hal. 5–7)
                      </div>
                      <div className="space-y-2.5 text-xs">
                        <div>
                          <label className="block text-[11px] font-medium text-[#4b5563]">User Name</label>
                          <input
                            readOnly
                            value="@fachrunhdyt"
                            className="mt-0.5 w-full rounded-[2px] border border-[#cbd5e1] bg-[#f9fafb] px-2.5 py-1.5 font-mono"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-medium text-[#4b5563]">Password</label>
                          <input
                            readOnly
                            type="password"
                            value="fachrunhdyt"
                            className="mt-0.5 w-full rounded-[2px] border border-[#cbd5e1] bg-[#f9fafb] px-2.5 py-1.5 font-mono"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={handleF1Step2Login}
                          className="w-full rounded-[2px] bg-[#8dc63f] py-2 text-xs font-bold text-white hover:bg-[#7eb534] cursor-pointer"
                        >
                          Login ke OpenScape Business WBM
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Stage 2: Setup -> IP Telephones Table + Add Subscriber Trigger */}
                  {f1Step2Login && wbmView === 'setup-list' && (
                    <div className="rounded-[3px] border border-[#cbd5e1] bg-white">
                      <div className="flex items-center justify-between bg-[#8dc63f] px-3 py-1.5 text-xs font-bold text-white">
                        <span>Setup - Wizards - Telephones / Subscribers - IP Telephones</span>
                        <button
                          type="button"
                          onClick={handleF1Step3OpenForm}
                          className="flex items-center gap-1 rounded-[2px] bg-[#2b2e33] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-black cursor-pointer"
                        >
                          <UserPlus className="h-3 w-3" /> Add Subscriber
                        </button>
                      </div>
                      <div className="overflow-x-auto p-2">
                        <table className="w-full text-left text-[11px] tabular-nums">
                          <thead className="bg-[#e5e7eb] text-[#1f2937]">
                            <tr>
                              <th className="px-2 py-1.5">Callno</th>
                              <th className="px-2 py-1.5">Display Name</th>
                              <th className="px-2 py-1.5">Type</th>
                              <th className="px-2 py-1.5">COS</th>
                              <th className="px-2 py-1.5">License</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#e5e7eb]">
                            {extensions.slice(0, 10).map((ext) => (
                              <tr key={ext.id} className={ext.callno === targetCallno ? 'bg-[#f3f7ec]' : ''}>
                                <td className="px-2 py-1.5 font-mono font-bold">{ext.callno}</td>
                                <td className="px-2 py-1.5">{ext.displayName}</td>
                                <td className="px-2 py-1.5">{ext.type}</td>
                                <td className="px-2 py-1.5">{ext.cos}</td>
                                <td className="px-2 py-1.5 font-semibold text-[#15803d]">
                                  {ext.ipUserLicensed ? 'OK' : 'None'}
                                </td>
                              </tr>
                            ))}
                            {!matchedExt && (
                              <tr className="bg-[#fffbeb]">
                                <td className="px-2 py-1.5 font-mono text-[#92400e]">Slot Kosong</td>
                                <td className="px-2 py-1.5 text-[#92400e]">{preset.slotLabel} (Belum Terdaftar)</td>
                                <td className="px-2 py-1.5 font-mono text-[#92400e]">No Port</td>
                                <td className="px-2 py-1.5">-</td>
                                <td className="px-2 py-1.5">
                                  <button
                                    type="button"
                                    onClick={handleF1Step3OpenForm}
                                    className="rounded-[2px] bg-[#8dc63f] px-2 py-0.5 text-[10px] font-bold text-white cursor-pointer"
                                  >
                                    Tambah Ekstensi →
                                  </button>
                                </td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  {/* Stage 3: Add Subscriber Form (SOP Hal. 12-13) */}
                  {f1Step2Login && wbmView === 'setup-form' && (
                    <div className="rounded-[3px] border border-[#8dc63f] bg-white">
                      <div className="bg-[#8dc63f] px-3 py-1.5 text-xs font-bold text-white">
                        New Subscriber — Penambahan Ekstensi Baru ({preset.slotLabel})
                      </div>
                      <div className="grid grid-cols-2 gap-3 p-3 text-xs">
                        <div>
                          <label className="block text-[10.5px] font-medium text-[#4b5563]">Callno (Nomor Ekstensi) *</label>
                          <input
                            value={targetCallno}
                            onChange={(e) => setCallnoBySlot((p) => ({ ...p, [preset.phoneId]: e.target.value }))}
                            className="mt-0.5 w-full rounded-[2px] border border-[#cbd5e1] px-2 py-1.5 font-mono"
                          />
                        </div>
                        <div>
                          <label className="block text-[10.5px] font-medium text-[#4b5563]">Display Name *</label>
                          <input
                            value={targetDisplay}
                            onChange={(e) => setDisplayBySlot((p) => ({ ...p, [preset.phoneId]: e.target.value }))}
                            className="mt-0.5 w-full rounded-[2px] border border-[#cbd5e1] px-2 py-1.5"
                          />
                        </div>
                        <div>
                          <label className="block text-[10.5px] font-medium text-[#4b5563]">First Name</label>
                          <input
                            value={targetFirst}
                            onChange={(e) => setFirstBySlot((p) => ({ ...p, [preset.phoneId]: e.target.value }))}
                            className="mt-0.5 w-full rounded-[2px] border border-[#cbd5e1] px-2 py-1.5"
                          />
                        </div>
                        <div>
                          <label className="block text-[10.5px] font-medium text-[#4b5563]">Last Name</label>
                          <input
                            value={targetLast}
                            onChange={(e) => setLastBySlot((p) => ({ ...p, [preset.phoneId]: e.target.value }))}
                            className="mt-0.5 w-full rounded-[2px] border border-[#cbd5e1] px-2 py-1.5"
                          />
                        </div>
                        <div>
                          <label className="block text-[10.5px] font-medium text-[#4b5563]">Type</label>
                          <select
                            value={targetType}
                            onChange={(e) =>
                              setTypeBySlot((p) => ({ ...p, [preset.phoneId]: e.target.value as ExtensionType }))
                            }
                            className="mt-0.5 w-full rounded-[2px] border border-[#cbd5e1] bg-white px-2 py-1.5"
                          >
                            <option value="System Client">System Client</option>
                            <option value="SIP Client">SIP Client</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[10.5px] font-medium text-[#4b5563]">Class of Service (COS)</label>
                          <select
                            value={targetCos}
                            onChange={(e) =>
                              setCosBySlot((p) => ({ ...p, [preset.phoneId]: e.target.value as ClassOfService }))
                            }
                            className="mt-0.5 w-full rounded-[2px] border border-[#cbd5e1] bg-white px-2 py-1.5"
                          >
                            <option value="Internal">Internal (COS 1)</option>
                            <option value="Local">Local (COS 2)</option>
                            <option value="National">National (COS 3)</option>
                            <option value="International">International (COS 4)</option>
                          </select>
                        </div>
                        <div className="col-span-2">
                          <label className="block text-[10.5px] font-medium text-[#4b5563]">DID Number</label>
                          <input
                            value={targetDid}
                            onChange={(e) => setDidBySlot((p) => ({ ...p, [preset.phoneId]: e.target.value }))}
                            className="mt-0.5 w-full rounded-[2px] border border-[#cbd5e1] px-2 py-1.5 font-mono"
                          />
                        </div>
                      </div>
                      <div className="flex justify-end gap-2 border-t border-[#e5e7eb] bg-[#f8fafc] px-3 py-2">
                        <button
                          type="button"
                          onClick={() => setWbmView('setup-list')}
                          className="rounded-[2px] border border-[#9ca3af] bg-[#e5e7eb] px-3 py-1 text-xs font-semibold cursor-pointer"
                        >
                          Abort
                        </button>
                        <button
                          type="button"
                          onClick={handleF1Step4SaveExt}
                          className="flex items-center gap-1 rounded-[2px] border border-[#65a30d] bg-[#8dc63f] px-3 py-1 text-xs font-bold text-white hover:bg-[#7eb534] cursor-pointer"
                        >
                          <Save className="h-3.5 w-3.5" /> Save Data
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Stage 4: License Management -> IP User */}
                  {f1Step2Login && wbmView === 'license' && (
                    <div className="rounded-[3px] border border-[#cbd5e1] bg-white">
                      <div className="flex items-center justify-between bg-[#8dc63f] px-3 py-1.5 text-xs font-bold text-white">
                        <span>License Management - IP User Activation</span>
                        <ShieldCheck className="h-4 w-4" />
                      </div>
                      <div className="p-3 space-y-2.5 text-xs">
                        {matchedExt ? (
                          <div className="flex flex-wrap items-center justify-between gap-2 rounded-[2px] border border-[#bbf7d0] bg-[#f0fdf4] p-3">
                            <div>
                              <div className="font-bold text-[#166534]">
                                Ext {matchedExt.callno} · {matchedExt.displayName}
                              </div>
                              <div className="font-mono text-[11px] text-[#15803d]">
                                Type: {matchedExt.type} · COS: {matchedExt.cos} · DID: {matchedExt.did}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={handleF1Step5License}
                              className="rounded-[2px] bg-[#15803d] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#166534] cursor-pointer"
                            >
                              {matchedExt.ipUserLicensed ? 'IP User License: OK' : 'Aktifkan Lisensi'}
                            </button>
                          </div>
                        ) : (
                          <div className="rounded-[2px] border border-[#fde68a] bg-[#fffbeb] p-3 text-[#92400e]">
                            Ekstensi {targetCallno} belum disimpan. Klik &quot;Add Subscriber (No Port)&quot; untuk menambahkan terlebih dahulu.
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              /* === LIVE OPENSTAGE 15 T ENDPOINT SIMULATOR STAGE (FASE 2) === */
              <div className="flex flex-1 flex-col items-center justify-center rounded-lg border border-slate-800 bg-slate-950 p-4">
                <div className="w-full max-w-[540px] rounded-2xl border border-slate-700 bg-slate-900 p-4 shadow-xl">
                  {/* Phone Device Top Info */}
                  <div className="mb-3 flex items-center justify-between border-b border-slate-800 pb-2">
                    <div>
                      <div className="text-sm font-bold text-white">
                        Siemens / Unify OpenStage 15 T ({preset.slotLabel})
                      </div>
                      <div className="font-mono text-[11px] text-slate-400">
                        Port: {preset.switchPortLabel} · IP: {phone?.ipAddress || 'Belum Diatur'} · Server: {phone?.serverIp || '-'}
                      </div>
                    </div>
                    <span
                      className={`font-mono text-xs font-bold ${
                        reg.registered ? 'text-emerald-400' : 'text-amber-300'
                      }`}
                    >
                      {reg.registered ? 'REGISTERED' : reg.reason.toUpperCase()}
                    </span>
                  </div>

                  {/* Authentic OpenStage 15 T Green Backlit LCD */}
                  <div className="mb-3 rounded-lg border-4 border-slate-800 bg-[#a9ba9d] p-3 font-mono text-[#131d12] shadow-inner">
                    {phoneStage === 'idle' && (
                      <div className="space-y-2 py-1">
                        <div className="flex items-center justify-between text-base font-bold tracking-wider tabular-nums">
                          <span>{lcdTime}</span>
                          <span>{lcdDate}</span>
                        </div>
                        <div className="flex items-center justify-between border-t border-[#131d12]/20 pt-1.5 text-base font-bold">
                          <span className="tabular-nums">{phone?.subscriberNumber.trim() || '----'}</span>
                          <span className="truncate pl-3">
                            {reg.registered ? targetDisplay : 'KOSONG / BELUM DIINSTAL'}
                          </span>
                        </div>
                      </div>
                    )}

                    {phoneStage === 'pin-prompt' && (
                      <div className="space-y-2 text-xs">
                        <div className="font-bold">ADMIN ACCESS (1+0+3)</div>
                        <div>Masukkan Password Admin (fachrunhdyt):</div>
                        <div className="flex gap-2">
                          <input
                            type="password"
                            value={pinEntry}
                            onChange={(e) => setPinEntry(e.target.value)}
                            placeholder="fachrunhdyt"
                            className="w-full rounded border border-[#131d12]/40 bg-[#c2d1b7] px-2 py-1 font-mono text-xs text-[#131d12]"
                          />
                          <button
                            type="button"
                            onClick={() => handleF2Step2Pin(pinEntry || 'fachrunhdyt')}
                            className="rounded bg-[#131d12] px-3 py-1 font-bold text-[#c2d1b7] cursor-pointer"
                          >
                            OK
                          </button>
                        </div>
                        {pinError && <div className="text-[11px] font-bold text-red-900">{pinError}</div>}
                      </div>
                    )}

                    {phoneStage === 'root' && (
                      <div className="space-y-1.5 text-xs">
                        <div className="flex justify-between border-b border-[#131d12]/20 pb-1 font-bold">
                          <span>ADMIN MAIN MENU</span>
                          <button type="button" onClick={() => setPhoneStage('idle')} className="underline cursor-pointer">
                            Exit
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => setPhoneStage('network')}
                          className="flex w-full justify-between rounded bg-[#131d12]/10 px-2 py-1 text-left font-bold hover:bg-[#131d12]/20 cursor-pointer"
                        >
                          <span>1. Network (General IP / IPv4)</span>
                          <span>›</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setPhoneStage('system')}
                          className="flex w-full justify-between rounded bg-[#131d12]/10 px-2 py-1 text-left font-bold hover:bg-[#131d12]/20 cursor-pointer"
                        >
                          <span>2. System (Identity / Gateway)</span>
                          <span>›</span>
                        </button>
                      </div>
                    )}

                    {phoneStage === 'network' && (
                      <div className="space-y-1.5 text-xs">
                        <div className="flex justify-between border-b border-[#131d12]/20 pb-1 font-bold">
                          <span>ADMIN → NETWORK</span>
                          <button type="button" onClick={() => setPhoneStage('root')} className="underline cursor-pointer">
                            Back
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => setPhoneStage('general-ip')}
                          className="flex w-full justify-between rounded bg-[#131d12]/10 px-2 py-1 text-left font-bold hover:bg-[#131d12]/20 cursor-pointer"
                        >
                          <span>General IP Configuration ({phone?.useDhcp ? 'DHCP' : 'Manual'})</span>
                          <span>›</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setPhoneStage('ipv4')}
                          className="flex w-full justify-between rounded bg-[#131d12]/10 px-2 py-1 text-left font-bold hover:bg-[#131d12]/20 cursor-pointer"
                        >
                          <span>IPv4 Configuration ({phone?.ipAddress || 'Kosong'})</span>
                          <span>›</span>
                        </button>
                      </div>
                    )}

                    {phoneStage === 'general-ip' && (
                      <div className="space-y-2 text-xs">
                        <div className="flex justify-between font-bold">
                          <span>NETWORK → GENERAL IP</span>
                          <button type="button" onClick={() => setPhoneStage('network')} className="underline cursor-pointer">
                            Back
                          </button>
                        </div>
                        <div className="flex items-center justify-between rounded bg-[#131d12]/10 px-2 py-1.5">
                          <span>Use DHCP</span>
                          <button
                            type="button"
                            onClick={() =>
                              updatePhoneConfig(preset.phoneId, { useDhcp: !phone?.useDhcp })
                            }
                            className="rounded bg-[#131d12] px-2.5 py-0.5 font-bold text-[#c2d1b7] cursor-pointer"
                          >
                            {phone?.useDhcp ? 'DHCP' : 'Manual'}
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            handleF2Step3Manual();
                            setPhoneStage('network');
                          }}
                          className="w-full rounded bg-[#131d12] py-1 font-bold text-[#c2d1b7] cursor-pointer"
                        >
                          Save &amp; Exit
                        </button>
                      </div>
                    )}

                    {phoneStage === 'ipv4' && (
                      <div className="space-y-1.5 text-[11px]">
                        <div className="flex justify-between font-bold">
                          <span>NETWORK → IPv4 CONFIGURATION</span>
                          <button type="button" onClick={() => setPhoneStage('network')} className="underline cursor-pointer">
                            Back
                          </button>
                        </div>
                        <div>IP Address: {phone?.ipAddress || targetIp}</div>
                        <div>Subnet Mask: 255.255.255.0 · Default Route: 172.16.40.1</div>
                        <button
                          type="button"
                          onClick={() => {
                            handleF2Step4Ipv4();
                            setPhoneStage('network');
                          }}
                          className="w-full rounded bg-[#131d12] py-1 font-bold text-[#c2d1b7] cursor-pointer"
                        >
                          Save &amp; Exit
                        </button>
                      </div>
                    )}

                    {phoneStage === 'system' && (
                      <div className="space-y-1.5 text-xs">
                        <div className="flex justify-between border-b border-[#131d12]/20 pb-1 font-bold">
                          <span>ADMIN → SYSTEM</span>
                          <button type="button" onClick={() => setPhoneStage('root')} className="underline cursor-pointer">
                            Back
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => setPhoneStage('identity')}
                          className="flex w-full justify-between rounded bg-[#131d12]/10 px-2 py-1 text-left font-bold hover:bg-[#131d12]/20 cursor-pointer"
                        >
                          <span>Identity (Terminal No: {phone?.terminalNumber || 'Kosong'})</span>
                          <span>›</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setPhoneStage('gateway')}
                          className="flex w-full justify-between rounded bg-[#131d12]/10 px-2 py-1 text-left font-bold hover:bg-[#131d12]/20 cursor-pointer"
                        >
                          <span>Gateway ({phone?.serverIp || '-'} / {phone?.subscriberNumber || '-'})</span>
                          <span>›</span>
                        </button>
                      </div>
                    )}

                    {phoneStage === 'identity' && (
                      <div className="space-y-1.5 text-[11px]">
                        <div className="flex justify-between font-bold">
                          <span>SYSTEM → IDENTITY</span>
                          <button type="button" onClick={() => setPhoneStage('system')} className="underline cursor-pointer">
                            Back
                          </button>
                        </div>
                        <div>Terminal Number: {phone?.terminalNumber || targetCallno}</div>
                        <button
                          type="button"
                          onClick={() => {
                            handleF2Step5Identity();
                            setPhoneStage('system');
                          }}
                          className="w-full rounded bg-[#131d12] py-1 font-bold text-[#c2d1b7] cursor-pointer"
                        >
                          Save &amp; Exit
                        </button>
                      </div>
                    )}

                    {phoneStage === 'gateway' && (
                      <div className="space-y-1.5 text-[11px]">
                        <div className="flex justify-between font-bold">
                          <span>SYSTEM → GATEWAY</span>
                          <button type="button" onClick={() => setPhoneStage('system')} className="underline cursor-pointer">
                            Back
                          </button>
                        </div>
                        <div>IP Server PABX: 172.16.10.10 · Subscriber Number: {targetCallno}</div>
                        <button
                          type="button"
                          onClick={handleF2Step6Gateway}
                          className="w-full rounded bg-[#131d12] py-1 font-bold text-[#c2d1b7] cursor-pointer"
                        >
                          Save &amp; Exit (Registrasi)
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Interactive Hardware Keypad & Quick Controls */}
                  <div className="grid grid-cols-3 gap-2">
                    {['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'].map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => {
                          if (phoneStage === 'pin-prompt') setPinEntry((p) => p + d);
                          else if (d === '1' || d === '0' || d === '3') {
                            setFeedback(`Tombol [${d}] ditekan. Gunakan kombinasi 1+0+3 untuk Menu Admin.`);
                          }
                        }}
                        className="rounded-md border border-slate-700 bg-slate-800 py-2 font-mono text-sm font-bold text-white hover:bg-slate-700 active:bg-sky-700 cursor-pointer"
                      >
                        {d}
                      </button>
                    ))}
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-3">
                    <button
                      type="button"
                      onClick={handleF2Step1Combo}
                      className="flex items-center gap-1.5 rounded-md bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-500 cursor-pointer"
                    >
                      <Settings className="h-3.5 w-3.5" />
                      Kombinasi 1+0+3 Admin
                    </button>
                    <button
                      type="button"
                      onClick={handleF2Step7TestCall}
                      disabled={!f2Step6GatewayReg}
                      className="flex items-center gap-1.5 rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-40 cursor-pointer"
                    >
                      <PhoneCall className="h-3.5 w-3.5" />
                      Uji Panggil 1111 (Elban)
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
        )}
      </div>
    </div>
  );
};

interface StepRowProps {
  number: string;
  title: string;
  done: boolean;
  statusText: string;
  desc: string;
  actionLabel: string;
  onAction: () => void;
  disabled?: boolean;
  accent: 'green' | 'blue';
}

const StepRow: React.FC<StepRowProps> = ({
  number,
  title,
  done,
  statusText,
  desc,
  actionLabel,
  onAction,
  disabled,
  accent,
}) => (
  <div className="rounded-lg border border-slate-800 bg-slate-950/75 p-3">
    <div className="flex flex-wrap items-start justify-between gap-2">
      <div className="flex items-start gap-2.5 min-w-0 flex-1">
        {done ? (
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
        ) : (
          <CircleDashed className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
        )}
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-white">
              {number}. {title}
            </span>
            <span
              className={`font-mono text-[10px] font-semibold ${
                done ? 'text-emerald-400' : 'text-amber-300'
              }`}
            >
              {statusText}
            </span>
          </div>
          <p className="text-[11px] leading-relaxed text-slate-400">{desc}</p>
        </div>
      </div>
      <button
        type="button"
        disabled={disabled}
        onClick={onAction}
        className={`shrink-0 rounded-md px-2.5 py-1.5 text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
          done
            ? 'border border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700'
            : accent === 'green'
            ? 'bg-[#8dc63f] text-slate-950 hover:bg-[#7eb534]'
            : 'bg-sky-600 text-white hover:bg-sky-500'
        }`}
      >
        {actionLabel}
      </button>
    </div>
  </div>
);
