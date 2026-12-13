import React, { useMemo, useState } from 'react';
import {
  Cable,
  CheckCircle2,
  CircleDashed,
  KeyRound,
  PhoneCall,
  Play,
  RotateCcw,
  Settings,
  UserPlus,
} from 'lucide-react';
import { findCablePath, isDevicePowered, isPhoneRegistered, usePbxStore } from '../../store/usePbxStore';
import type { ClassOfService, ExtensionType } from '../../types/pbx';

export interface NewSlotPreset {
  phoneId: string;
  slotLabel: string;
  switchPortId: string;
  switchPortLabel: string;
  defaultCallno: string;
  defaultDisplayName: string;
  defaultFirstName: string;
  defaultLastName: string;
  defaultDid: string;
  defaultIp: string;
}

export const NEW_BENCH_PRESETS: NewSlotPreset[] = [
  {
    phoneId: 'phone-new-1',
    slotLabel: 'Meja Baru #1',
    switchPortId: 'sw-bandara:p13-new1',
    switchPortLabel: 'SW Bandara PoE-5',
    defaultCallno: '7101',
    defaultDisplayName: 'Ekstensi Baru 1',
    defaultFirstName: 'Operasional',
    defaultLastName: 'Baru 1',
    defaultDid: '04113605171',
    defaultIp: '172.16.40.21',
  },
  {
    phoneId: 'phone-new-2',
    slotLabel: 'Meja Baru #2',
    switchPortId: 'sw-bandara:p14-new2',
    switchPortLabel: 'SW Bandara PoE-6',
    defaultCallno: '7102',
    defaultDisplayName: 'Ekstensi Baru 2',
    defaultFirstName: 'Operasional',
    defaultLastName: 'Baru 2',
    defaultDid: '04113605172',
    defaultIp: '172.16.40.22',
  },
  {
    phoneId: 'phone-new-3',
    slotLabel: 'Meja Baru #3',
    switchPortId: 'sw-bandara:p15-new3',
    switchPortLabel: 'SW Bandara PoE-7',
    defaultCallno: '7103',
    defaultDisplayName: 'Ekstensi Baru 3',
    defaultFirstName: 'Operasional',
    defaultLastName: 'Baru 3',
    defaultDid: '04113605173',
    defaultIp: '172.16.40.23',
    },
  {
    phoneId: 'phone-new-4',
    slotLabel: 'Meja Baru #4',
    switchPortId: 'sw-bandara:p16-new4',
    switchPortLabel: 'SW Bandara PoE-8',
    defaultCallno: '7104',
    defaultDisplayName: 'Ekstensi Baru 4',
    defaultFirstName: 'Operasional',
    defaultLastName: 'Baru 4',
    defaultDid: '04113605174',
    defaultIp: '172.16.40.24',
  },
  {
    phoneId: 'phone-new-5',
    slotLabel: 'Meja Baru #5',
    switchPortId: 'sw-bandara:p17-new5',
    switchPortLabel: 'SW Bandara PoE-9',
    defaultCallno: '7105',
    defaultDisplayName: 'Ekstensi Baru 5',
    defaultFirstName: 'Operasional',
    defaultLastName: 'Baru 5',
    defaultDid: '04113605175',
    defaultIp: '172.16.40.25',
  },
  {
    phoneId: 'phone-new-6',
    slotLabel: 'Meja Baru #6',
    switchPortId: 'sw-bandara:p18-new6',
    switchPortLabel: 'SW Bandara PoE-10',
    defaultCallno: '7106',
    defaultDisplayName: 'Ekstensi Baru 6',
    defaultFirstName: 'Operasional',
    defaultLastName: 'Baru 6',
    defaultDid: '04113605176',
    defaultIp: '172.16.40.26',
  },
];

interface NewExtensionSopGuideProps {
  mode: 'wbm' | 'phone';
  onFeedback?: (msg: string) => void;
  onOpenWbmAddForm?: (prefill: {
    callno: string;
    firstName: string;
    lastName: string;
    displayName: string;
    did: string;
    type: ExtensionType;
    cos: ClassOfService;
  }) => void;
  onOpenPhoneAdmin?: (phoneId: string) => void;
}

export const NewExtensionSopGuide: React.FC<NewExtensionSopGuideProps> = ({
  mode,
  onFeedback,
  onOpenWbmAddForm,
  onOpenPhoneAdmin,
}) => {
  const power = usePbxStore((s) => s.power);
  const cables = usePbxStore((s) => s.cables);
  const wbmSessionUser = usePbxStore((s) => s.wbmSessionUser);
  const extensions = usePbxStore((s) => s.extensions);
  const phones = usePbxStore((s) => s.phones);
  const selectedPhoneId = usePbxStore((s) => s.selectedPhoneId);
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
  const unlockPhoneAdmin = usePbxStore((s) => s.unlockPhoneAdmin);
  const lockPhoneAdmin = usePbxStore((s) => s.lockPhoneAdmin);
  const updatePhoneConfig = usePbxStore((s) => s.updatePhoneConfig);
  const dialFromPhone = usePbxStore((s) => s.dialFromPhone);
  const openSopSimulation = usePbxStore((s) => s.openSopSimulation);

  const initialSlotId = NEW_BENCH_PRESETS.some((p) => p.phoneId === selectedPhoneId)
    ? selectedPhoneId
    : NEW_BENCH_PRESETS[0].phoneId;

  const [activeSlotId, setActiveSlotId] = useState<string>(initialSlotId);
  const preset = NEW_BENCH_PRESETS.find((p) => p.phoneId === activeSlotId) || NEW_BENCH_PRESETS[0];

  const [callnoBySlot, setCallnoBySlot] = useState<Record<string, string>>({});
  const [nameBySlot, setNameBySlot] = useState<Record<string, string>>({});
  const [ipBySlot, setIpBySlot] = useState<Record<string, string>>({});
  const [cosBySlot, setCosBySlot] = useState<Record<string, ClassOfService>>({});
  const [typeBySlot, setTypeBySlot] = useState<Record<string, ExtensionType>>({});
  const [localNotice, setLocalNotice] = useState<string | null>(null);

  const targetCallno = (callnoBySlot[preset.phoneId] ?? preset.defaultCallno).trim();
  const targetDisplayName = (nameBySlot[preset.phoneId] ?? preset.defaultDisplayName).trim();
  const targetIp = (ipBySlot[preset.phoneId] ?? preset.defaultIp).trim();
  const targetCos: ClassOfService = cosBySlot[preset.phoneId] ?? 'Local';
  const targetType: ExtensionType = typeBySlot[preset.phoneId] ?? 'System Client';

  const phone = phones.find((p) => p.id === preset.phoneId);
  const reg = useMemo(
    () => (phone ? isPhoneRegistered(phone, { power, cables, extensions }) : { registered: false, reason: 'N/A' }),
    [phone, power, cables, extensions]
  );

  // Live SOP stage checks
  const cableConnected = useMemo(() => {
    const portId = `${preset.phoneId}:lan`;
    return cables.some((c) => c.fromPortId === portId || c.toPortId === portId);
  }, [cables, preset.phoneId]);

  const pathToPabx = useMemo(() => {
    return !!findCablePath(preset.phoneId, 'pabx-dc', cables, power);
  }, [cables, power, preset.phoneId]);

  const step1Done =
    cableConnected &&
    isDevicePowered(preset.phoneId, power) &&
    isDevicePowered('sw-bandara', power) &&
    isDevicePowered('pabx-dc', power) &&
    pathToPabx;

  const wbmRoleOk =
    !!wbmSessionUser &&
    (wbmSessionUser.role === 'Enhanced' ||
      wbmSessionUser.role === 'Advanced' ||
      wbmSessionUser.role === 'Expert');

  const existingExt = useMemo(() => {
    const activeCallno = phone?.subscriberNumber.trim() || targetCallno;
    return extensions.find((e) => e.callno === activeCallno || e.callno === targetCallno);
  }, [extensions, phone, targetCallno]);

  const step3Done = !!existingExt && existingExt.type !== 'No Port' && existingExt.ipUserLicensed;

  const step4Done =
    !!phone &&
    !phone.useDhcp &&
    /^172\.16\.(40|20)\.\d{1,3}$/.test(phone.ipAddress.trim()) &&
    phone.serverIp.trim() === '172.16.10.10' &&
    phone.terminalNumber.trim() !== '' &&
    phone.subscriberNumber.trim() !== '' &&
    reg.registered;

  const testCallDone = useMemo(() => {
    if (!phone || !phone.subscriberNumber.trim()) return false;
    const sub = phone.subscriberNumber.trim();
    const inActive = activeCalls.some((c) => c.callerNumber === sub || c.calleeNumber === sub);
    const inCdr = cdrRecords.some((r) => r.caller === sub || r.callee === sub);
    return inActive || inCdr;
  }, [phone, activeCalls, cdrRecords]);

  const notify = (msg: string) => {
    setLocalNotice(msg);
    onFeedback?.(msg);
  };

  const handleSelectSlot = (phoneId: string) => {
    setActiveSlotId(phoneId);
    selectPhone(phoneId);
    setLocalNotice(null);
  };

  const runStep1Cable = () => {
    if (!power['PHONE-ALL'] || !power['SW-ALL'] || !power['PABX-DC'] || !power['PC-ALL']) {
      setAllPower(true);
    }
    const phonePort = `${preset.phoneId}:lan`;
    const already = cables.find((c) => c.fromPortId === phonePort || c.toPortId === phonePort);
    if (already) {
      notify(`${preset.slotLabel}: Kabel UTP PoE sudah terhubung ke switch.`);
      return;
    }
    const res = connectCable(phonePort, preset.switchPortId, 'cyan', 'utp');
    notify(
      res.ok
        ? `Tahap 1 OK: Kabel UTP PoE ${preset.slotLabel} dihubungkan ke ${preset.switchPortLabel}.`
        : res.msg
    );
  };

  const runStep2Login = () => {
    if (!power['PC-ALL'] || !power['PABX-DC'] || !power['SW-ALL']) {
      setAllPower(true);
    }
    const res = wbmLogin('@fachrunhdyt', 'fachrunhdyt');
    notify(res.ok ? `Tahap 2 OK: ${res.msg}` : res.msg);
  };

  const runStep3AddWbmExt = () => {
    if (!targetCallno) {
      notify('Nomor Callno ekstensi wajib diisi.');
      return;
    }
    if (!wbmRoleOk) {
      wbmLogin('@fachrunhdyt', 'fachrunhdyt');
    }
    const matchExisting = extensions.find((e) => e.callno === targetCallno);
    const res = upsertExtension({
      id: matchExisting?.id,
      callno: targetCallno,
      firstName: preset.defaultFirstName,
      lastName: preset.defaultLastName,
      displayName: targetDisplayName || preset.defaultDisplayName,
      did: preset.defaultDid,
      type: targetType,
      cos: targetCos,
      node: 'PABX-DC',
      ipUserLicensed: true,
      keyProgramming: matchExisting?.keyProgramming || [
        { keyIndex: 1, fn: 'Speed Dial', value: '1111', label: 'Elban (1111)' },
        { keyIndex: 2, fn: 'None', value: '', label: 'Key 2' },
      ],
    });
    if (res.ok && matchExisting && !matchExisting.ipUserLicensed) {
      setExtensionLicense(matchExisting.id, true);
    }
    notify(
      res.ok
        ? `Tahap 3 OK (SOP hal. 11–13): Ext ${targetCallno} (${targetDisplayName}) disimpan & IP User License aktif.`
        : res.msg
    );
  };

  const runStep4ProvisionPhone = () => {
    if (!power['PHONE-ALL']) {
      setAllPower(true);
    }
    selectPhone(preset.phoneId);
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
    notify(
      `Tahap 4 OK (SOP 1+0+3): ${preset.slotLabel} diatur IP ${targetIp}, Gateway 172.16.10.10, Ext ${targetCallno}.`
    );
  };

  const runStep5TestCall = () => {
    selectPhone(preset.phoneId);
    dialFromPhone(preset.phoneId, '1111');
    notify(`Tahap 5: Uji panggil dari Ext ${phone?.subscriberNumber || targetCallno} ke 1111 (Elban) dijalankan.`);
  };

  const runAllStagesForSlot = () => {
    runStep1Cable();
    runStep2Login();
    runStep3AddWbmExt();
    runStep4ProvisionPhone();
    notify(
      `Simulasi penuh selesai: ${preset.slotLabel} aktif sebagai Ext ${targetCallno} (${targetDisplayName}) dengan IP ${targetIp}.`
    );
  };

  const resetSlotToEmpty = () => {
    const portId = `${preset.phoneId}:lan`;
    const attached = cables.find((c) => c.fromPortId === portId || c.toPortId === portId);
    if (attached) disconnectCable(attached.id);

    const assignedNum = phone?.subscriberNumber.trim();
    if (assignedNum) {
      const extObj = extensions.find((e) => e.callno === assignedNum);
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
    notify(`${preset.slotLabel} dikembalikan ke status KOSONG (belum terhubung & belum diinstal).`);
  };

  const isDark = mode === 'phone';

  const containerCls = isDark
    ? 'rounded-lg border border-sky-500/30 bg-slate-950/80 p-2.5 text-slate-200 space-y-2.5'
    : 'rounded-[3px] border border-[#b9c0c7] bg-[#f8fafc] p-2.5 text-[#1f2937] space-y-2.5';

  const cardCls = isDark
    ? 'rounded border border-slate-800 bg-slate-900/90 p-2'
    : 'rounded-[2px] border border-[#cbd5e1] bg-white p-2';

  const inputCls = isDark
    ? 'w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-[11px] text-white focus:border-sky-500 focus:outline-none'
    : 'w-full rounded-[2px] border border-[#cbd5e1] bg-white px-2 py-1 font-mono text-[11px] text-[#111827] focus:border-[#65a30d] focus:outline-none';

  const labelCls = isDark ? 'block text-[10px] text-slate-400 mb-0.5' : 'block text-[10px] text-[#4b5563] mb-0.5';

  const secondaryBtnCls = isDark
    ? 'px-2 py-1 rounded border border-slate-700 bg-slate-800 hover:bg-slate-700 text-[10.5px] font-semibold text-slate-200 cursor-pointer whitespace-nowrap'
    : 'px-2 py-1 rounded-[2px] border border-[#9ca3af] bg-[#f3f4f6] hover:bg-[#e5e7eb] text-[10.5px] font-semibold text-[#1f2937] cursor-pointer whitespace-nowrap';

  const primaryBtnCls = isDark
    ? 'px-2.5 py-1 rounded bg-sky-600 hover:bg-sky-500 text-[10.5px] font-semibold text-white cursor-pointer whitespace-nowrap'
    : 'px-2.5 py-1 rounded-[2px] bg-[#8dc63f] hover:bg-[#7eb534] border border-[#65a30d] text-[10.5px] font-semibold text-white cursor-pointer whitespace-nowrap';

  return (
    <div className={containerCls}>
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-2 border-current/10">
        <div>
          <div className={`text-[11.5px] font-bold ${isDark ? 'text-sky-300' : 'text-[#111827]'}`}>
            Panduan & Simulasi Penambahan + Instalasi Ekstensi Baru (SOP Pengoperasian)
          </div>
          <div className={`text-[10px] ${isDark ? 'text-slate-400' : 'text-[#4b5563]'}`}>
            6 perangkat OpenStage 15 T di meja depan berstatus kosong · Ikuti tahapan WBM & Menu 1+0+3 sesuai SOP
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => openSopSimulation(preset.phoneId)}
            className={primaryBtnCls}
          >
            <Play className="w-3 h-3 inline mr-1" />
            Mode Simulasi
          </button>
          <button
            type="button"
            onClick={runAllStagesForSlot}
            className={secondaryBtnCls}
            title="Jalankan cepat di panel ini"
          >
            Simulasi Cepat
          </button>
          <button type="button" onClick={resetSlotToEmpty} className={secondaryBtnCls} title="Kosongkan ulang slot ini">
            <RotateCcw className="w-3 h-3 inline mr-1" />
            Kosongkan
          </button>
        </div>
      </div>

      {/* Slot Selector (6 Meja Depan) */}
      <div className="grid grid-cols-3 sm:grid-cols-6 gap-1 tabular-nums">
        {NEW_BENCH_PRESETS.map((slot, idx) => {
          const slotPhone = phones.find((p) => p.id === slot.phoneId);
          const slotReg = slotPhone
            ? isPhoneRegistered(slotPhone, { power, cables, extensions }).registered
            : false;
          const active = slot.phoneId === preset.phoneId;
          const sub = slotPhone?.subscriberNumber.trim();
          return (
            <button
              key={slot.phoneId}
              type="button"
              onClick={() => handleSelectSlot(slot.phoneId)}
              className={`px-1.5 py-1 text-left rounded-[2px] border text-[10px] transition-colors cursor-pointer ${
                active
                  ? isDark
                    ? 'border-sky-500 bg-sky-500/20 text-white'
                    : 'border-[#65a30d] bg-[#f3f7ec] text-[#111827]'
                  : isDark
                  ? 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-600'
                  : 'border-[#d1d5db] bg-white text-[#374151] hover:bg-[#f9fafb]'
              }`}
            >
              <div className="font-semibold truncate">Slot #{idx + 1}</div>
              <div className="font-mono text-[9.5px] flex items-center justify-between gap-1">
                <span>{sub || '----'}</span>
                <span className={slotReg ? (isDark ? 'text-emerald-400' : 'text-[#15803d]') : isDark ? 'text-amber-400' : 'text-[#9ca3af]'}>
                  {slotReg ? 'REG' : 'KOSONG'}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Target Parameter Editor for Active Slot */}
      <div className={cardCls}>
        <div className={`text-[10.5px] font-bold mb-1.5 ${isDark ? 'text-emerald-300' : 'text-[#365314]'}`}>
          Parameter Target {preset.slotLabel} ({preset.switchPortLabel})
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 tabular-nums">
          <div>
            <label className={labelCls}>Callno (Ext)</label>
            <input
              value={targetCallno}
              onChange={(e) => setCallnoBySlot((prev) => ({ ...prev, [preset.phoneId]: e.target.value }))}
              className={inputCls}
              placeholder={preset.defaultCallno}
            />
          </div>
          <div>
            <label className={labelCls}>Display Name</label>
            <input
              value={targetDisplayName}
              onChange={(e) => setNameBySlot((prev) => ({ ...prev, [preset.phoneId]: e.target.value }))}
              className={inputCls.replace('font-mono ', '')}
              placeholder={preset.defaultDisplayName}
            />
          </div>
          <div>
            <label className={labelCls}>IP Statis Phone</label>
            <input
              value={targetIp}
              onChange={(e) => setIpBySlot((prev) => ({ ...prev, [preset.phoneId]: e.target.value }))}
              className={inputCls}
              placeholder={preset.defaultIp}
            />
          </div>
          <div>
            <label className={labelCls}>Type</label>
            <select
              value={targetType}
              onChange={(e) =>
                setTypeBySlot((prev) => ({ ...prev, [preset.phoneId]: e.target.value as ExtensionType }))
              }
              className={inputCls.replace('font-mono ', '')}
            >
              <option value="System Client">System Client</option>
              <option value="SIP Client">SIP Client</option>
            </select>
          </div>
          <div>
            <label className={labelCls}>COS</label>
            <select
              value={targetCos}
              onChange={(e) =>
                setCosBySlot((prev) => ({ ...prev, [preset.phoneId]: e.target.value as ClassOfService }))
              }
              className={inputCls.replace('font-mono ', '')}
            >
              <option value="Internal">Internal (COS 1)</option>
              <option value="Local">Local (COS 2)</option>
              <option value="National">National (COS 3)</option>
              <option value="International">International (COS 4)</option>
            </select>
          </div>
        </div>
      </div>

      {/* 5 SOP Procedural Steps */}
      <div className="space-y-1.5 text-[10.5px]">
        {/* Stage 1: Physical Cabling & PoE */}
        <div className={cardCls}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-start gap-2 min-w-0 flex-1">
              {step1Done ? (
                <CheckCircle2 className={`w-4 h-4 shrink-0 mt-0.5 ${isDark ? 'text-emerald-400' : 'text-[#15803d]'}`} />
              ) : (
                <CircleDashed className={`w-4 h-4 shrink-0 mt-0.5 ${isDark ? 'text-slate-500' : 'text-[#9ca3af]'}`} />
              )}
              <div className="min-w-0">
                <div className="font-bold">
                  01. Sambungkan Kabel UTP PoE & Daya Perangkat
                  <span className={`ml-2 font-mono text-[9.5px] ${step1Done ? (isDark ? 'text-emerald-400' : 'text-[#15803d]') : isDark ? 'text-amber-400' : 'text-[#b45309]'}`}>
                    {step1Done ? 'TERHUBUNG' : 'BELUM TERPASANG'}
                  </span>
                </div>
                <div className={`text-[10px] leading-snug ${isDark ? 'text-slate-400' : 'text-[#4b5563]'}`}>
                  Hubungkan port LAN/PoE OpenStage 15 T ({preset.slotLabel}) ke {preset.switchPortLabel} dan pastikan sakelar SW-ALL, PHONE-ALL, serta PABX-DC menyala.
                </div>
              </div>
            </div>
            <button type="button" onClick={runStep1Cable} className={secondaryBtnCls}>
              <Cable className="w-3 h-3 inline mr-1" />
              {step1Done ? 'Terpasang' : 'Pasang Kabel PoE'}
            </button>
          </div>
        </div>

        {/* Stage 2: WBM Account Login */}
        <div className={cardCls}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-start gap-2 min-w-0 flex-1">
              {wbmRoleOk ? (
                <CheckCircle2 className={`w-4 h-4 shrink-0 mt-0.5 ${isDark ? 'text-emerald-400' : 'text-[#15803d]'}`} />
              ) : (
                <CircleDashed className={`w-4 h-4 shrink-0 mt-0.5 ${isDark ? 'text-slate-500' : 'text-[#9ca3af]'}`} />
              )}
              <div className="min-w-0">
                <div className="font-bold">
                  02. Login Akun WBM (SOP Hal. 5–7 · Minimal Role Enhanced)
                  <span className={`ml-2 font-mono text-[9.5px] ${wbmRoleOk ? (isDark ? 'text-emerald-400' : 'text-[#15803d]') : isDark ? 'text-amber-400' : 'text-[#b45309]'}`}>
                    {wbmSessionUser ? `${wbmSessionUser.username} (${wbmSessionUser.role})` : 'BELUM LOGIN'}
                  </span>
                </div>
                <div className={`text-[10px] leading-snug ${isDark ? 'text-slate-400' : 'text-[#4b5563]'}`}>
                  Masuk ke https://172.16.10.10 melalui PC Maintenance memakai akun hak akses Enhanced/Advanced/Expert (@fachrunhdyt / fachrunhdyt).
                </div>
              </div>
            </div>
            <button type="button" onClick={runStep2Login} className={secondaryBtnCls}>
              <KeyRound className="w-3 h-3 inline mr-1" />
              {wbmRoleOk ? 'Aktif' : 'Login WBM'}
            </button>
          </div>
        </div>

        {/* Stage 3: Add Subscriber in WBM */}
        <div className={cardCls}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-start gap-2 min-w-0 flex-1">
              {step3Done ? (
                <CheckCircle2 className={`w-4 h-4 shrink-0 mt-0.5 ${isDark ? 'text-emerald-400' : 'text-[#15803d]'}`} />
              ) : (
                <CircleDashed className={`w-4 h-4 shrink-0 mt-0.5 ${isDark ? 'text-slate-500' : 'text-[#9ca3af]'}`} />
              )}
              <div className="min-w-0">
                <div className="font-bold">
                  03. Tambah Ekstensi di WBM (SOP II.2.1.1 Hal. 11–13)
                  <span className={`ml-2 font-mono text-[9.5px] ${step3Done ? (isDark ? 'text-emerald-400' : 'text-[#15803d]') : isDark ? 'text-amber-400' : 'text-[#b45309]'}`}>
                    {step3Done ? `EXT ${existingExt?.callno} READY` : 'BELUM TERDAFTAR'}
                  </span>
                </div>
                <div className={`text-[10px] leading-snug ${isDark ? 'text-slate-400' : 'text-[#4b5563]'}`}>
                  Buka Setup → Wizards → Telephones / Subscribers → IP Telephones, pilih slot No Port / Add Subscriber, isi Callno ({targetCallno}), Display Name, DID ({preset.defaultDid}), Type, COS → Save Data, serta pastikan IP User License aktif.
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1">
              {mode === 'wbm' && onOpenWbmAddForm && (
                <button
                  type="button"
                  onClick={() =>
                    onOpenWbmAddForm({
                      callno: targetCallno,
                      firstName: preset.defaultFirstName,
                      lastName: preset.defaultLastName,
                      displayName: targetDisplayName || preset.defaultDisplayName,
                      did: preset.defaultDid,
                      type: targetType,
                      cos: targetCos,
                    })
                  }
                  className={secondaryBtnCls}
                >
                  Isi Manual Form
                </button>
              )}
              <button type="button" onClick={runStep3AddWbmExt} className={primaryBtnCls}>
                <UserPlus className="w-3 h-3 inline mr-1" />
                Simpan di WBM
              </button>
            </div>
          </div>
        </div>

        {/* Stage 4: IP Phone 1+0+3 Installation */}
        <div className={cardCls}>
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="flex items-start gap-2 min-w-0 flex-1">
              {step4Done ? (
                <CheckCircle2 className={`w-4 h-4 shrink-0 mt-0.5 ${isDark ? 'text-emerald-400' : 'text-[#15803d]'}`} />
              ) : (
                <CircleDashed className={`w-4 h-4 shrink-0 mt-0.5 ${isDark ? 'text-slate-500' : 'text-[#9ca3af]'}`} />
              )}
              <div className="min-w-0 space-y-1">
                <div className="font-bold">
                  04. Instalasi IP Phone Baru via Menu Admin 1+0+3 (SOP III.1.1 Hal. 36–41)
                  <span className={`ml-2 font-mono text-[9.5px] ${step4Done ? (isDark ? 'text-emerald-400' : 'text-[#15803d]') : isDark ? 'text-amber-400' : 'text-[#b45309]'}`}>
                    {reg.registered ? 'REGISTERED' : reg.reason.toUpperCase()}
                  </span>
                </div>
                <ol className={`list-decimal pl-4 space-y-0.5 text-[10px] ${isDark ? 'text-slate-300' : 'text-[#374151]'}`}>
                  <li>
                    Tekan tombol kombinasi <span className="font-mono font-bold">1 + 0 + 3</span>, lalu masukkan password admin <span className="font-mono font-bold">fachrunhdyt</span>.
                  </li>
                  <li>
                    Network → General IP Configuration → ubah Use DHCP ke <span className="font-mono font-bold">Manual</span> ({!phone?.useDhcp ? 'OK: Manual' : 'Masih DHCP'}) → Save & Exit.
                  </li>
                  <li>
                    Network → IPv4 Configuration → IP <span className="font-mono">{phone?.ipAddress || targetIp}</span>, Mask <span className="font-mono">255.255.255.0</span>, Default Route <span className="font-mono">172.16.40.1</span> → Save & Exit.
                  </li>
                  <li>
                    System → Identity → isi Terminal Number <span className="font-mono">{phone?.terminalNumber || targetCallno}</span> → Save & Exit.
                  </li>
                  <li>
                    System → Gateway → IP Server PABX <span className="font-mono">172.16.10.10</span> & Subscriber Number <span className="font-mono">{phone?.subscriberNumber || targetCallno}</span> → Save & Exit.
                  </li>
                </ol>
              </div>
            </div>
            <div className="flex items-center gap-1">
              {mode === 'phone' && onOpenPhoneAdmin && (
                <button type="button" onClick={() => onOpenPhoneAdmin(preset.phoneId)} className={secondaryBtnCls}>
                  Menu 1+0+3
                </button>
              )}
              <button type="button" onClick={runStep4ProvisionPhone} className={primaryBtnCls}>
                <Settings className="w-3 h-3 inline mr-1" />
                Instal Pesawat
              </button>
            </div>
          </div>
        </div>

        {/* Stage 5: Verification Call */}
        <div className={cardCls}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-start gap-2 min-w-0 flex-1">
              {testCallDone ? (
                <CheckCircle2 className={`w-4 h-4 shrink-0 mt-0.5 ${isDark ? 'text-emerald-400' : 'text-[#15803d]'}`} />
              ) : (
                <CircleDashed className={`w-4 h-4 shrink-0 mt-0.5 ${isDark ? 'text-slate-500' : 'text-[#9ca3af]'}`} />
              )}
              <div className="min-w-0">
                <div className="font-bold">
                  05. Verifikasi Registrasi & Uji Panggilan Ekstensi
                  <span className={`ml-2 font-mono text-[9.5px] ${testCallDone ? (isDark ? 'text-emerald-400' : 'text-[#15803d]') : isDark ? 'text-slate-400' : 'text-[#6b7280]'}`}>
                    {testCallDone ? 'TERUJI' : 'SIAP UJI'}
                  </span>
                </div>
                <div className={`text-[10px] leading-snug ${isDark ? 'text-slate-400' : 'text-[#4b5563]'}`}>
                  Setelah status Registered dan layar LCD 3D menampilkan {targetCallno} {targetDisplayName}, lakukan panggilan uji ke Ext 1111 (Elban).
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={runStep5TestCall}
              disabled={!step4Done}
              className={`${secondaryBtnCls} disabled:opacity-45 disabled:cursor-not-allowed`}
            >
              <PhoneCall className="w-3 h-3 inline mr-1" />
              Uji Panggil 1111
            </button>
          </div>
        </div>
      </div>

      {localNotice && (
        <div
          className={`px-2.5 py-1.5 rounded-[2px] border text-[10.5px] font-medium ${
            isDark
              ? 'border-emerald-500/40 bg-emerald-950/60 text-emerald-200'
              : 'border-[#8dc63f] bg-[#f3f7ec] text-[#365314]'
          }`}
        >
          {localNotice}
        </div>
      )}
    </div>
  );
};
