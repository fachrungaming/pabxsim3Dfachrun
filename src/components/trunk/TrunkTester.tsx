import React, { useState } from 'react';
import {
  Globe,
  PhoneCall,
  PhoneIncoming,
  PhoneOff,
  Radio,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { ANALOG_TRUNK_PORTS } from '../../data/hardwareCatalog';
import { isSipTrunkLinkOperational, usePbxStore } from '../../store/usePbxStore';

export const TrunkTester: React.FC = () => {
  const power = usePbxStore((s) => s.power);
  const cables = usePbxStore((s) => s.cables);
  const sipTrunk = usePbxStore((s) => s.sipTrunk);
  const blacklist = usePbxStore((s) => s.blacklist);
  const trunkTraces = usePbxStore((s) => s.trunkTraces);
  const mobileRules = usePbxStore((s) => s.mobileRules);
  const activeCalls = usePbxStore((s) => s.activeCalls);
  const extensions = usePbxStore((s) => s.extensions);
  const callerNumber = usePbxStore((s) => s.externalHandphoneCaller);
  const dialedDid = usePbxStore((s) => s.externalHandphoneDialedDid);
  const setCallerNumber = usePbxStore((s) => s.setExternalHandphoneCaller);
  const setDialedDid = usePbxStore((s) => s.setExternalHandphoneDialedDid);
  const simulateIncomingTrunkCall = usePbxStore((s) => s.simulateIncomingTrunkCall);
  const mobileAnswerCall = usePbxStore((s) => s.mobileAnswerCall);
  const mobileHangupCall = usePbxStore((s) => s.mobileHangupCall);
  const mobileOriginateCall = usePbxStore((s) => s.mobileOriginateCall);
  const hangupCallById = usePbxStore((s) => s.hangupCallById);

  const [source, setSource] = useState<'SIP' | 'Analog' | 'Mobile'>('SIP');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [analogPortNumber, setAnalogPortNumber] = useState(ANALOG_TRUNK_PORTS[0].number);
  const [selectedMobile, setSelectedMobile] = useState(mobileRules[0]?.mobileNumber || '+628114400123');
  const [mobileDialTarget, setMobileDialTarget] = useState('1100');

  const sipUp = isSipTrunkLinkOperational({ power, cables, sipTrunk });
  const mobileActiveCalls = activeCalls.filter((c) => !!c.mobileRingingNumber);
  const externalActiveCalls = activeCalls.filter(
    (c) => c.type === 'external-in' || c.type === 'analog-in' || !!c.mobileRingingNumber
  );

  const handleTestCall = () => {
    if (source === 'Mobile') return;
    const target = source === 'SIP' ? dialedDid : analogPortNumber;
    simulateIncomingTrunkCall(source, callerNumber, target, isAnonymous);
  };

  return (
    <div className="flex h-full flex-col bg-[#0B1120] p-3 text-xs text-slate-200">
      <div className="mb-2.5 flex items-center justify-between">
        <div>
          <div className="font-semibold text-white">SIP / Analog / Mobile One-Number Tester</div>
          <div className="text-[11px] text-slate-400">
            Uji DID SIP Trunk, Blacklist, Analog MDF 8-Port, serta Mobile Phone Integration (One Number).
          </div>
        </div>
      </div>

      {/* Mode Switch (3 Modes) */}
      <div className="mb-3 grid grid-cols-3 gap-1 rounded border border-slate-800 bg-slate-900 p-1">
        <button
          type="button"
          onClick={() => setSource('SIP')}
          className={`flex items-center justify-center gap-1 rounded py-1.5 text-[11px] font-medium cursor-pointer ${
            source === 'SIP' ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Globe className="h-3.5 w-3.5" />
          SIP Trunk
        </button>
        <button
          type="button"
          onClick={() => setSource('Analog')}
          className={`flex items-center justify-center gap-1 rounded py-1.5 text-[11px] font-medium cursor-pointer ${
            source === 'Analog' ? 'bg-amber-600 text-white' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Radio className="h-3.5 w-3.5" />
          Analog (8P)
        </button>
        <button
          type="button"
          onClick={() => setSource('Mobile')}
          className={`flex items-center justify-center gap-1 rounded py-1.5 text-[11px] font-medium cursor-pointer ${
            source === 'Mobile' ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Smartphone className="h-3.5 w-3.5" />
          Mobile ({mobileActiveCalls.length})
        </button>
      </div>

      {source === 'Mobile' ? (
        <div className="space-y-3 min-h-0 flex-1 overflow-y-auto">
          {/* Active Mobile Integration Rules */}
          <div className="rounded-lg border border-emerald-500/30 bg-slate-900/70 p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-emerald-300 flex items-center gap-1.5">
                <Smartphone className="h-3.5 w-3.5" /> Virtual Smartphone (One Number Service)
              </span>
              <span className="text-[10px] font-mono text-slate-400">
                {mobileRules.filter((m) => m.enabled).length} aktif di WBM
              </span>
            </div>

            {mobileRules.length === 0 ? (
              <div className="text-[11px] text-slate-400">
                Belum ada pasangan Mobile Integration di WBM → Setup → User Telephony → Mobile Integration.
              </div>
            ) : (
              <div className="space-y-1">
                {mobileRules.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setSelectedMobile(m.mobileNumber)}
                    className={`w-full rounded border px-2.5 py-1.5 text-left flex items-center justify-between cursor-pointer ${
                      selectedMobile === m.mobileNumber
                        ? 'border-emerald-500/60 bg-emerald-950/30 text-white'
                        : 'border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <div>
                      <div className="font-mono font-bold text-[11px]">
                        {m.mobileNumber} ↔ Ext {m.extension}
                      </div>
                      <div className="text-[10px] text-slate-400">{m.label}</div>
                    </div>
                    <span
                      className={`px-1.5 py-0.5 rounded font-mono text-[9.5px] font-bold ${
                        m.enabled ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-800 text-slate-500'
                      }`}
                    >
                      {m.enabled ? 'ACTIVE' : 'OFF'}
                    </span>
                  </button>
                ))}
              </div>
            )}

            {/* Incoming / Active Mobile Call Display */}
            <div className="rounded border border-slate-800 bg-slate-950 p-2.5 space-y-2">
              <div className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-400">
                Status Layar Ponsel
              </div>
              {mobileActiveCalls.length === 0 ? (
                <div className="text-[11px] text-slate-500">
                  Standby — Aktifkan Mobile Integration di WBM lalu panggil ekstensi terkait (mis. Ext 1111 Elban) atau DID 04113605111 untuk melihat dering paralel di sini.
                </div>
              ) : (
                mobileActiveCalls.map((c) => (
                  <div
                    key={c.id}
                    className={`rounded border p-2.5 space-y-2 ${
                      c.status === 'ringing'
                        ? 'border-amber-500/50 bg-amber-950/30'
                        : 'border-emerald-500/50 bg-emerald-950/30'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="font-mono font-bold text-white">
                          {c.status === 'ringing' ? 'Dering Paralel: ' : 'Tersambung: '}
                          {c.callerNumber} → {c.mobileRingingNumber}
                        </div>
                        <div className="text-[10px] text-slate-300">
                          {c.callerName} (Office Ext {c.calleeNumber})
                        </div>
                      </div>
                      <span className="font-mono text-[10px] uppercase font-bold text-amber-300">
                        {c.status}
                      </span>
                    </div>
                    <div className="flex gap-1.5">
                      {c.status === 'ringing' && (
                        <button
                          type="button"
                          onClick={() => mobileAnswerCall(c.id)}
                          className="flex-1 flex items-center justify-center gap-1 rounded bg-emerald-600 hover:bg-emerald-500 py-1.5 text-[11px] font-semibold text-white cursor-pointer"
                        >
                          <PhoneCall className="h-3.5 w-3.5" /> Answer on Mobile
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => mobileHangupCall(c.id)}
                        className="flex-1 flex items-center justify-center gap-1 rounded bg-rose-600 hover:bg-rose-500 py-1.5 text-[11px] font-semibold text-white cursor-pointer"
                      >
                        <PhoneOff className="h-3.5 w-3.5" /> Hangup
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Originate Call from Mobile */}
            <div className="border-t border-slate-800 pt-2.5 space-y-1.5">
              <label className="block text-[11px] text-slate-300">
                Panggil Ekstensi Kantor dari Ponsel (Caller ID → Office Ext):
              </label>
              <div className="flex gap-1.5">
                <select
                  value={mobileDialTarget}
                  onChange={(e) => setMobileDialTarget(e.target.value)}
                  className="flex-1 rounded border border-slate-700 bg-slate-950 px-2 py-1.5 font-mono text-xs text-white"
                >
                  {extensions.map((e) => (
                    <option key={e.id} value={e.callno}>
                      Ext {e.callno} — {e.displayName}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => mobileOriginateCall(selectedMobile, mobileDialTarget)}
                  className="flex items-center gap-1 rounded bg-sky-600 hover:bg-sky-500 px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
                >
                  <PhoneCall className="h-3.5 w-3.5" /> Dial
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <>
          {/* Form Card */}
          <div className="space-y-2.5 rounded-lg border border-slate-800 bg-slate-900/70 p-3">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-slate-400">Status Jalur SIP Trunk:</span>
              <span className={`font-mono font-semibold ${sipUp ? 'text-emerald-400' : 'text-rose-400'}`}>
                {sipUp ? 'UP · REGISTERED' : 'DOWN / UNREGISTERED'}
              </span>
            </div>

            <div>
              <label className="text-[11px] text-slate-300">Nomor Penelepon Luar (Caller ID Format Internasional)</label>
              <input
                disabled={isAnonymous}
                value={callerNumber}
                onChange={(e) => setCallerNumber(e.target.value)}
                placeholder="+628123456789"
                className="mt-1 w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 font-mono text-xs text-white disabled:opacity-40"
              />
              <div className="mt-1.5 flex flex-wrap gap-1">
                {[
                  { label: 'Normal (+62811...)', val: '+628114400123' },
                  { label: 'Blocked (+628129999000)', val: '+628129999000' },
                  { label: 'Wildcard (+62819777888)', val: '+62819777888' },
                ].map((p) => (
                  <button
                    key={p.val}
                    type="button"
                    onClick={() => {
                      setIsAnonymous(false);
                      setCallerNumber(p.val);
                    }}
                    className="rounded border border-slate-700 bg-slate-800 px-2 py-0.5 text-[10px] text-slate-300 hover:border-slate-500 cursor-pointer"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
              <label className="mt-2 flex cursor-pointer items-center gap-1.5 text-[11px] text-slate-300">
                <input
                  type="checkbox"
                  checked={isAnonymous}
                  onChange={(e) => setIsAnonymous(e.target.checked)}
                />
                <span>Sembunyikan Caller ID (Anonymous Call)</span>
              </label>
            </div>

            {source === 'SIP' ? (
              <div>
                <label className="text-[11px] text-slate-300">Nomor Tujuan DID (0411-360-5100 s.d. 5200)</label>
                <div className="mt-1 flex gap-1.5">
                  <input
                    value={dialedDid}
                    onChange={(e) => setDialedDid(e.target.value)}
                    className="flex-1 rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 font-mono text-xs text-white"
                  />
                  <select
                    value={dialedDid}
                    onChange={(e) => setDialedDid(e.target.value)}
                    className="rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-[11px] text-slate-200"
                  >
                    {sipTrunk.msnEntries.map((m) => (
                      <option key={m.id} value={m.didNumber}>
                        {m.didNumber} → {m.targetExtension}
                      </option>
                    ))}
                    <option value="04113605199">04113605199 (Unmapped → Default)</option>
                  </select>
                </div>
              </div>
            ) : (
              <div>
                <label className="text-[11px] text-slate-300">Pilih Port Analog Trunk Telkom (1–8)</label>
                <select
                  value={analogPortNumber}
                  onChange={(e) => setAnalogPortNumber(e.target.value)}
                  className="mt-1 w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 font-mono text-xs text-white"
                >
                  {ANALOG_TRUNK_PORTS.map((p) => (
                    <option key={p.port} value={p.number}>
                      {p.number} — {p.label}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="flex items-center justify-between rounded border border-slate-800 bg-slate-950/60 px-2.5 py-1.5 text-[11px]">
              <span className="text-slate-400">Blacklist WBM:</span>
              <span className={blacklist.enabled ? 'text-amber-300' : 'text-slate-500'}>
                {blacklist.enabled ? `AKTIF (${blacklist.numbers.length} nomor)` : 'NONAKTIF'}
              </span>
            </div>

            <button
              type="button"
              onClick={handleTestCall}
              className="flex w-full items-center justify-center gap-1.5 rounded bg-sky-600 py-2 text-xs font-semibold text-white hover:bg-sky-500 cursor-pointer"
            >
              <PhoneIncoming className="h-4 w-4" />
              Simulasikan Panggilan Masuk ({source})
            </button>
          </div>

          {externalActiveCalls.length > 0 && (
            <div className="mt-2.5 space-y-1.5 rounded-lg border border-sky-500/40 bg-sky-950/35 p-2.5">
              <div className="flex items-center justify-between text-[11px] font-semibold text-sky-300">
                <span className="flex items-center gap-1.5">
                  <Smartphone className="h-3.5 w-3.5" /> Panggilan Handphone Eksternal Aktif ({externalActiveCalls.length})
                </span>
              </div>
              {externalActiveCalls.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between gap-2 rounded border border-slate-700/80 bg-slate-900/90 px-2.5 py-1.5"
                >
                  <div className="min-w-0">
                    <div className="truncate font-mono text-[11px] font-semibold text-white">
                      {c.callerNumber} → {c.connectedExtension || c.calleeNumber}
                    </div>
                    <div className="text-[10px] text-slate-400">
                      Status: <span className="uppercase text-amber-300">{c.status}</span> · {c.calleeName}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    {c.mobileRingingNumber && c.status === 'ringing' && (
                      <button
                        type="button"
                        onClick={() => mobileAnswerCall(c.id)}
                        className="flex items-center gap-1 rounded bg-emerald-600 px-2 py-1 text-[10.5px] font-semibold text-white hover:bg-emerald-500 cursor-pointer"
                      >
                        <PhoneCall className="h-3 w-3" /> Jawab
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => hangupCallById(c.id)}
                      className="flex items-center gap-1 rounded bg-rose-600 px-2 py-1 text-[10.5px] font-semibold text-white hover:bg-rose-500 cursor-pointer"
                    >
                      <PhoneOff className="h-3 w-3" /> Tutup
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Diagnostic Trace Log */}
          <div className="mt-3 min-h-0 flex-1 overflow-y-auto space-y-2">
            <div className="text-[11px] font-semibold text-slate-400">Diagnostic Call Routing Trace</div>
        {trunkTraces.length === 0 ? (
          <div className="rounded border border-slate-800 bg-slate-900/40 p-3 text-center text-[11px] text-slate-500">
            Belum ada pengujian panggilan eksternal. Klik tombol di atas untuk menguji DID, Default Hunting, atau Blacklist.
          </div>
        ) : (
          trunkTraces.map((tr) => (
            <div
              key={tr.id}
              className={`rounded border p-2.5 ${
                tr.outcome === 'Ringing'
                  ? 'border-emerald-500/40 bg-emerald-950/20'
                  : tr.outcome === 'Rejected (Blacklist)'
                  ? 'border-rose-500/40 bg-rose-950/20'
                  : 'border-amber-500/40 bg-amber-950/20'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 font-mono text-xs font-semibold text-white">
                  {tr.outcome === 'Ringing' ? (
                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <ShieldAlert className="h-3.5 w-3.5 text-rose-400" />
                  )}
                  <span>
                    {tr.callerNumber} → {tr.dialedNumber}
                  </span>
                </div>
                <span className="font-mono text-[10px] text-slate-400">{tr.timestamp.split(' ')[1]}</span>
              </div>
              <div className="mt-1 space-y-0.5 text-[11px] text-slate-300">
                {tr.steps.map((st, idx) => (
                  <div key={idx}>• {st}</div>
                ))}
              </div>
            </div>
          ))
        )}
          </div>
        </>
      )}
    </div>
  );
};
