import React, { useState } from 'react';
import {
  ArrowLeft,
  Delete,
  KeyRound,
  Phone,
  PhoneCall,
  PhoneIncoming,
  PhoneOff,
  Settings,
  Volume2,
} from 'lucide-react';
import { audioEngine } from '../../engine/audioEngine';
import { isPhoneRegistered, usePbxStore } from '../../store/usePbxStore';
import { NewExtensionSopGuide } from '../wbm/NewExtensionSopGuide';

type AdminSubMenu = 'root' | 'network' | 'general-ip' | 'ipv4' | 'system' | 'identity' | 'gateway';

export const PhoneEmulator: React.FC = () => {
  const power = usePbxStore((s) => s.power);
  const cables = usePbxStore((s) => s.cables);
  const extensions = usePbxStore((s) => s.extensions);
  const pickupGroups = usePbxStore((s) => s.pickupGroups);
  const phones = usePbxStore((s) => s.phones);
  const selectedPhoneId = usePbxStore((s) => s.selectedPhoneId);
  const activeCalls = usePbxStore((s) => s.activeCalls);
  const lastCallNotice = usePbxStore((s) => s.lastCallNotice);

  const selectPhone = usePbxStore((s) => s.selectPhone);
  const unlockPhoneAdmin = usePbxStore((s) => s.unlockPhoneAdmin);
  const lockPhoneAdmin = usePbxStore((s) => s.lockPhoneAdmin);
  const updatePhoneConfig = usePbxStore((s) => s.updatePhoneConfig);
  const pressPhoneDigit = usePbxStore((s) => s.pressPhoneDigit);
  const togglePhoneOffHook = usePbxStore((s) => s.togglePhoneOffHook);
  const dialFromPhone = usePbxStore((s) => s.dialFromPhone);
  const answerCallOnPhone = usePbxStore((s) => s.answerCallOnPhone);
  const hangupOnPhone = usePbxStore((s) => s.hangupOnPhone);
  const triggerPhonePickupKey = usePbxStore((s) => s.triggerPhonePickupKey);

  // Admin 1+0+3 combo & PIN state
  const [comboHeld, setComboHeld] = useState<string[]>([]);
  const [showPinPrompt, setShowPinPrompt] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');
  const [adminMenu, setAdminMenu] = useState<AdminSubMenu>('root');
  const [showSopGuide, setShowSopGuide] = useState(false);

  const phone = phones.find((p) => p.id === selectedPhoneId) || phones[0];
  const reg = isPhoneRegistered(phone, { power, cables, extensions });
  const extObj = extensions.find((e) => e.callno === phone.subscriberNumber);

  // Active calls involving this phone
  const ringingMe = activeCalls.find(
    (c) => c.status === 'ringing' && c.targetExtensions.includes(phone.subscriberNumber)
  );
  const connectedMe = activeCalls.find(
    (c) =>
      c.status === 'connected' &&
      (c.callerNumber === phone.subscriberNumber || c.connectedExtension === phone.subscriberNumber)
  );

  // Check if any pickup group peer is ringing
  const myPickupPeers = new Set(
    pickupGroups
      .filter((pg) => pg.members.includes(phone.subscriberNumber))
      .flatMap((pg) => pg.members)
  );
  const peerRinging = activeCalls.find(
    (c) =>
      c.status === 'ringing' &&
      c.targetExtensions.some((t) => myPickupPeers.has(t) && t !== phone.subscriberNumber)
  );

  const handleDigitClick = (d: string) => {
    if (showPinPrompt) {
      audioEngine.playDtmf(d);
      setPinInput((prev) => prev + d);
      return;
    }
    pressPhoneDigit(phone.id, d);
  };

  const handleToggleComboDigit = (d: '1' | '0' | '3') => {
    audioEngine.playDtmf(d);
    const next = comboHeld.includes(d) ? comboHeld.filter((x) => x !== d) : [...comboHeld, d];
    setComboHeld(next);
    if (next.includes('1') && next.includes('0') && next.includes('3')) {
      setShowPinPrompt(true);
      setPinInput('');
      setPinError('');
      setComboHeld([]);
    }
  };

  const triggerDirectCombo = () => {
    audioEngine.playDtmf('1');
    setTimeout(() => audioEngine.playDtmf('0'), 90);
    setTimeout(() => audioEngine.playDtmf('3'), 180);
    setShowPinPrompt(true);
    setPinInput('');
    setPinError('');
  };

  const submitPin = () => {
    const ok = unlockPhoneAdmin(phone.id, pinInput);
    if (ok) {
      setShowPinPrompt(false);
      setPinError('');
      setAdminMenu('root');
    } else {
      setPinError('Password salah! Gunakan password: fachrunhdyt');
      audioEngine.playRejectedTone();
    }
  };

  return (
    <div className="flex h-full flex-col bg-slate-950 p-3 text-slate-100">
      {/* Endpoint Selector Bar */}
      <div className="mb-2.5 flex flex-wrap items-center gap-1">
        {phones.map((p) => {
          const st = isPhoneRegistered(p, { power, cables, extensions });
          const subNum = p.subscriberNumber.trim();
          const isRinging =
            !!subNum &&
            activeCalls.some((c) => c.status === 'ringing' && c.targetExtensions.includes(subNum));
          const isNewSlot = p.id.startsWith('phone-new-');
          const slotTag = isNewSlot ? `B${p.id.replace('phone-new-', '')}` : '';
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                selectPhone(p.id);
                setShowPinPrompt(false);
                setAdminMenu('root');
              }}
              className={`rounded border px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                p.id === phone.id
                  ? 'border-sky-500 bg-sky-950/70 text-white'
                  : isRinging
                  ? 'border-amber-400 bg-amber-950/70 text-amber-200'
                  : 'border-slate-800 bg-slate-900 text-slate-400 hover:text-white'
              }`}
            >
              <span className="font-mono">{subNum || slotTag}</span>
              <span className="ml-1 text-[10px] opacity-75">
                {isRinging ? 'RING' : st.registered ? 'OK' : !subNum ? 'KOSONG' : 'OFF'}
              </span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setShowSopGuide((v) => !v)}
          className={`ml-auto rounded border px-2 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
            showSopGuide
              ? 'border-emerald-500 bg-emerald-950/70 text-emerald-200'
              : 'border-sky-700/70 bg-sky-950/50 text-sky-200 hover:border-sky-500'
          }`}
        >
          {showSopGuide ? 'Tutup Panduan SOP' : 'Panduan & Simulasi Baru (SOP)'}
        </button>
      </div>

      {/* Desk Phone Hardware Bezel */}
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto rounded-xl border border-slate-800 bg-slate-900 p-3">
        {showSopGuide && (
          <div className="mb-3">
            <NewExtensionSopGuide
              mode="phone"
              onOpenPhoneAdmin={(targetId) => {
                selectPhone(targetId);
                triggerDirectCombo();
              }}
            />
          </div>
        )}

        <div className="mb-2 flex items-center justify-between">
          <div>
            <div className="text-xs font-semibold text-white">{phone.name}</div>
            <div className="font-mono text-[11px] text-slate-400">
              {phone.zone} · IP {phone.ipAddress || 'Belum Diatur'}
            </div>
          </div>
          <div className={`font-mono text-[11px] font-semibold ${reg.registered ? 'text-emerald-400' : 'text-rose-400'}`}>
            {reg.registered ? 'REGISTERED' : reg.reason.toUpperCase()}
          </div>
        </div>

        {/* Backlit LCD Display */}
        <div
          className={`rounded-lg border p-3 font-mono ${
            !power['PHONE-ALL']
              ? 'border-slate-800 bg-slate-950 text-slate-700'
              : ringingMe
              ? 'border-amber-400 bg-amber-950/80 text-amber-100'
              : 'border-sky-500/50 bg-[#082f49] text-sky-50'
          }`}
        >
          {!power['PHONE-ALL'] ? (
            <div className="py-6 text-center text-xs">POWER OFF (PoE / PSU Disabled)</div>
          ) : showPinPrompt ? (
            <div className="space-y-2 text-xs">
              <div className="font-semibold text-amber-300">ADMIN MENU ACCESS (1+0+3)</div>
              <div className="text-[11px] text-sky-200">Masukkan Admin Password (fachrunhdyt):</div>
              <div className="flex gap-2">
                <input
                  type="password"
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value)}
                  placeholder="fachrunhdyt"
                  className="w-full rounded border border-sky-400/50 bg-slate-950 px-2 py-1 text-xs text-white"
                />
                <button
                  type="button"
                  onClick={submitPin}
                  className="rounded bg-emerald-600 px-3 py-1 text-xs font-semibold text-white"
                >
                  OK
                </button>
              </div>
              {pinError && <div className="text-[11px] text-rose-300">{pinError}</div>}
              <button
                type="button"
                onClick={() => setShowPinPrompt(false)}
                className="text-[11px] text-sky-300 underline"
              >
                Batal
              </button>
            </div>
          ) : phone.adminUnlocked && phone.hardwareType !== 'ANALOG' ? (
            /* Hierarchical LCD Admin Menu */
            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between border-b border-sky-400/30 pb-1">
                <span className="font-semibold text-amber-300">
                  Admin → {adminMenu === 'root' ? 'Main Menu' : adminMenu.toUpperCase()}
                </span>
                <div className="flex items-center gap-2">
                  {adminMenu !== 'root' && (
                    <button
                      type="button"
                      onClick={() =>
                        setAdminMenu(
                          adminMenu === 'ipv4' || adminMenu === 'general-ip'
                            ? 'network'
                            : adminMenu === 'identity' || adminMenu === 'gateway'
                            ? 'system'
                            : 'root'
                        )
                      }
                      className="flex items-center gap-0.5 text-[11px] text-sky-200 hover:underline"
                    >
                      <ArrowLeft className="h-3 w-3" /> Back
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => lockPhoneAdmin(phone.id)}
                    className="text-[11px] text-rose-300 hover:underline"
                  >
                    Exit
                  </button>
                </div>
              </div>

              {adminMenu === 'root' && (
                <div className="space-y-1">
                  <button
                    type="button"
                    onClick={() => setAdminMenu('network')}
                    className="flex w-full justify-between rounded bg-sky-900/70 px-2.5 py-1.5 text-left hover:bg-sky-800"
                  >
                    <span>1. Network (DHCP / IPv4)</span>
                    <span>›</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setAdminMenu('system')}
                    className="flex w-full justify-between rounded bg-sky-900/70 px-2.5 py-1.5 text-left hover:bg-sky-800"
                  >
                    <span>2. System (Identity / Gateway 172.16.10.10)</span>
                    <span>›</span>
                  </button>
                </div>
              )}

              {adminMenu === 'network' && (
                <div className="space-y-1.5">
                  <button
                    type="button"
                    onClick={() => setAdminMenu('general-ip')}
                    className="flex w-full justify-between rounded bg-sky-900/70 px-2.5 py-1.5 hover:bg-sky-800"
                  >
                    <span>General IP Configuration ({phone.useDhcp ? 'DHCP' : 'Manual'})</span>
                    <span>›</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setAdminMenu('ipv4')}
                    className="flex w-full justify-between rounded bg-sky-900/70 px-2.5 py-1.5 hover:bg-sky-800"
                  >
                    <span>IPv4 Configuration ({phone.ipAddress})</span>
                    <span>›</span>
                  </button>
                </div>
              )}

              {adminMenu === 'general-ip' && (
                <div className="space-y-2 text-[11px]">
                  <div className="flex items-center justify-between rounded bg-sky-900/60 px-2 py-1.5">
                    <span>Use DHCP</span>
                    <button
                      type="button"
                      onClick={() => updatePhoneConfig(phone.id, { useDhcp: !phone.useDhcp })}
                      className="rounded bg-sky-700 px-2 py-0.5 text-[11px] text-white"
                    >
                      {phone.useDhcp ? 'DHCP' : 'Manual'}
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAdminMenu('network')}
                    className="w-full rounded bg-emerald-600 py-1 text-center font-semibold text-white hover:bg-emerald-500"
                  >
                    Save &amp; Exit
                  </button>
                </div>
              )}

              {adminMenu === 'ipv4' && (
                <div className="space-y-1.5 text-[11px]">
                  <label className="block">
                    <span className="text-sky-200">IP Address (172.16.40.XX)</span>
                    <input
                      value={phone.ipAddress}
                      onChange={(e) => updatePhoneConfig(phone.id, { ipAddress: e.target.value })}
                      className="mt-0.5 w-full rounded bg-slate-950 px-2 py-1 text-white"
                    />
                  </label>
                  <label className="block">
                    <span className="text-sky-200">Subnet Mask</span>
                    <input
                      value={phone.subnetMask}
                      onChange={(e) => updatePhoneConfig(phone.id, { subnetMask: e.target.value })}
                      className="mt-0.5 w-full rounded bg-slate-950 px-2 py-1 text-white"
                    />
                  </label>
                  <label className="block">
                    <span className="text-sky-200">Default Route (172.16.40.1)</span>
                    <input
                      value={phone.gatewayIp}
                      onChange={(e) => updatePhoneConfig(phone.id, { gatewayIp: e.target.value })}
                      className="mt-0.5 w-full rounded bg-slate-950 px-2 py-1 text-white"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => setAdminMenu('network')}
                    className="w-full rounded bg-emerald-600 py-1 text-center font-semibold text-white hover:bg-emerald-500"
                  >
                    Save &amp; Exit
                  </button>
                </div>
              )}

              {adminMenu === 'system' && (
                <div className="space-y-1.5">
                  <button
                    type="button"
                    onClick={() => setAdminMenu('identity')}
                    className="flex w-full justify-between rounded bg-sky-900/70 px-2.5 py-1.5 hover:bg-sky-800"
                  >
                    <span>Identity (Terminal No: {phone.terminalNumber})</span>
                    <span>›</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setAdminMenu('gateway')}
                    className="flex w-full justify-between rounded bg-sky-900/70 px-2.5 py-1.5 hover:bg-sky-800"
                  >
                    <span>Gateway (IP: {phone.serverIp} / Ext {phone.subscriberNumber})</span>
                    <span>›</span>
                  </button>
                </div>
              )}

              {adminMenu === 'identity' && (
                <div className="space-y-1.5 text-[11px]">
                  <label className="block">
                    <span className="text-sky-200">Terminal Number</span>
                    <input
                      value={phone.terminalNumber}
                      onChange={(e) => updatePhoneConfig(phone.id, { terminalNumber: e.target.value })}
                      className="mt-0.5 w-full rounded bg-slate-950 px-2 py-1 text-white"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => setAdminMenu('system')}
                    className="w-full rounded bg-emerald-600 py-1 text-center font-semibold text-white hover:bg-emerald-500"
                  >
                    Save &amp; Exit
                  </button>
                </div>
              )}

              {adminMenu === 'gateway' && (
                <div className="space-y-1.5 text-[11px]">
                  <label className="block">
                    <span className="text-sky-200">IP Address (PABX WBM: 172.16.10.10)</span>
                    <input
                      value={phone.serverIp}
                      onChange={(e) => updatePhoneConfig(phone.id, { serverIp: e.target.value })}
                      className="mt-0.5 w-full rounded bg-slate-950 px-2 py-1 text-white"
                    />
                  </label>
                  <label className="block">
                    <span className="text-sky-200">Subscriber Number (Ext)</span>
                    <input
                      value={phone.subscriberNumber}
                      onChange={(e) => updatePhoneConfig(phone.id, { subscriberNumber: e.target.value })}
                      className="mt-0.5 w-full rounded bg-slate-950 px-2 py-1 text-white"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => setAdminMenu('system')}
                    className="w-full rounded bg-emerald-600 py-1 text-center font-semibold text-white hover:bg-emerald-500"
                  >
                    Save &amp; Exit
                  </button>
                </div>
              )}
            </div>
          ) : (
            /* Normal Phone LCD Screen */
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] text-sky-300">
                <span>EXT {phone.subscriberNumber || '----'}</span>
                <div className="flex items-center gap-1.5">
                  {phone.hardwareType !== 'ANALOG' && extObj && (
                    <span
                      className={`px-1 rounded text-[9.5px] font-bold ${
                        extObj.ipUserLicensed
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-rose-500/30 text-rose-200'
                      }`}
                    >
                      {extObj.ipUserLicensed ? 'LIC OK' : 'NO LIC'}
                    </span>
                  )}
                  <span>{extObj?.cos || 'KOSONG'}</span>
                </div>
              </div>
              <div className="text-sm font-semibold text-white">
                {reg.registered ? extObj?.displayName || phone.name : reg.reason}
              </div>
              {ringingMe ? (
                <div className="rounded bg-amber-500/20 px-2 py-1 text-xs font-semibold text-amber-200">
                  Incoming: {ringingMe.callerNumber} ({ringingMe.callerName})
                </div>
              ) : connectedMe ? (
                <div className="rounded bg-emerald-500/20 px-2 py-1 text-xs font-semibold text-emerald-200">
                  Connected ↔ {connectedMe.callerNumber === phone.subscriberNumber ? connectedMe.calleeNumber : connectedMe.callerNumber}
                </div>
              ) : (
                <div className="flex items-center justify-between text-xs text-sky-200">
                  <span>{phone.dialBuffer || phone.lcdMessage}</span>
                  {phone.offHook && <Volume2 className="h-3.5 w-3.5 text-emerald-400" />}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Programmable Function Keys (CP 200/205) */}
        {phone.hardwareType !== 'ANALOG' && (
          <div className="mt-2.5 grid grid-cols-2 gap-1.5">
            {(extObj?.keyProgramming || []).map((slot) => {
              const isPickup = slot.fn === 'Pickup - group';
              const alertActive = isPickup && !!peerRinging;
              return (
                <button
                  key={slot.keyIndex}
                  type="button"
                  onClick={() => {
                    if (isPickup) triggerPhonePickupKey(phone.id);
                  }}
                  className={`flex items-center justify-between rounded border px-2 py-1.5 text-[11px] font-medium ${
                    alertActive
                      ? 'border-amber-400 bg-amber-600/30 text-amber-100'
                      : isPickup
                      ? 'border-emerald-600/60 bg-emerald-950/50 text-emerald-200 hover:bg-emerald-900/60'
                      : 'border-slate-700 bg-slate-800/70 text-slate-400'
                  }`}
                >
                  <span className="truncate">
                    F{slot.keyIndex}: {slot.fn === 'None' ? 'Unassigned' : slot.fn}
                  </span>
                  {alertActive && <span className="font-mono text-[10px] text-amber-300">PICK!</span>}
                </button>
              );
            })}
          </div>
        )}

        {/* Primary Call Controls */}
        <div className="mt-2.5 grid grid-cols-3 gap-1.5">
          {ringingMe ? (
            <button
              type="button"
              onClick={() => answerCallOnPhone(phone.id)}
              className="col-span-2 flex items-center justify-center gap-1.5 rounded bg-emerald-600 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
            >
              <PhoneIncoming className="h-3.5 w-3.5" />
              Angkat Panggilan
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                if (phone.dialBuffer.trim()) dialFromPhone(phone.id);
                else togglePhoneOffHook(phone.id);
              }}
              className="col-span-2 flex items-center justify-center gap-1.5 rounded bg-emerald-600 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
            >
              <PhoneCall className="h-3.5 w-3.5" />
              {phone.dialBuffer.trim() ? `Panggil ${phone.dialBuffer}` : phone.offHook ? 'Dial Tone Aktif' : 'Angkat Gagang'}
            </button>
          )}
          <button
            type="button"
            onClick={() => hangupOnPhone(phone.id)}
            className="flex items-center justify-center gap-1 rounded bg-rose-600 py-2 text-xs font-semibold text-white hover:bg-rose-500"
          >
            <PhoneOff className="h-3.5 w-3.5" />
            Tutup
          </button>
        </div>

        {/* Physical DTMF Keypad */}
        <div className="mt-2.5 grid grid-cols-3 gap-1.5">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'].map((digit) => (
            <button
              key={digit}
              type="button"
              onClick={() => handleDigitClick(digit)}
              className="rounded border border-slate-700 bg-slate-800 py-2 font-mono text-sm font-semibold text-white hover:bg-slate-700 active:bg-sky-700"
            >
              {digit}
            </button>
          ))}
        </div>

        {/* Utility Row: Clear + Admin 1+0+3 Combo */}
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-1.5 border-t border-slate-800 pt-2.5">
          <button
            type="button"
            onClick={() => updatePhoneConfig(phone.id, { dialBuffer: phone.dialBuffer.slice(0, -1) })}
            className="flex items-center gap-1 rounded border border-slate-700 bg-slate-800 px-2.5 py-1 text-[11px] text-slate-300 hover:bg-slate-700"
          >
            <Delete className="h-3 w-3" />
            Hapus
          </button>

          {phone.hardwareType !== 'ANALOG' && (
            <div className="flex items-center gap-1">
              {(['1', '0', '3'] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => handleToggleComboDigit(k)}
                  className={`rounded border px-2 py-1 font-mono text-[11px] ${
                    comboHeld.includes(k)
                      ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                      : 'border-slate-700 bg-slate-950 text-slate-400 hover:text-white'
                  }`}
                  title="Tahan tombol 1, 0, dan 3 bersamaan untuk Menu Admin"
                >
                  Hold {k}
                </button>
              ))}
              <button
                type="button"
                onClick={triggerDirectCombo}
                className="flex items-center gap-1 rounded bg-sky-600/80 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-sky-500"
              >
                <Settings className="h-3 w-3" />
                1+0+3 Admin
              </button>
            </div>
          )}
        </div>

        {/* Quick Dial Hints */}
        <div className="mt-2.5 rounded border border-slate-800 bg-slate-950/80 p-2 text-[11px] text-slate-400">
          <div className="flex items-center gap-1 text-slate-300">
            <Phone className="h-3 w-3 text-sky-400" />
            <span>Status Sistem: {lastCallNotice}</span>
          </div>
          <div className="mt-1 flex flex-wrap gap-1.5">
            {Array.from(
              new Set([
                '1111',
                '2222',
                '3333',
                '4444',
                '5555',
                '6666',
                '1000',
                '1100',
                ...extensions.map((e) => e.callno),
                '90411554231',
                '9001800555',
              ])
            ).map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => dialFromPhone(phone.id, n)}
                className="rounded border border-slate-800 bg-slate-900 px-1.5 py-0.5 font-mono text-[10px] text-sky-300 hover:border-sky-500 cursor-pointer"
              >
                Dial {n}
              </button>
            ))}
          </div>
          {phone.hardwareType !== 'ANALOG' && (
            <div className="mt-1 flex items-center gap-1 text-[10px] text-slate-500">
              <KeyRound className="h-3 w-3" />
              <span>Admin Menu: tekan 1+0+3 lalu password fachrunhdyt</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
