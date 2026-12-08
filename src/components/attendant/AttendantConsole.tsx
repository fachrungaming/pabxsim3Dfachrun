import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  BellRing,
  BookUser,
  Edit3,
  Globe,
  History,
  MicOff,
  Moon,
  ParkingSquare,
  PauseCircle,
  PhoneCall,
  PhoneForwarded,
  PhoneIncoming,
  PhoneOff,
  Plus,
  RotateCcw,
  ShieldAlert,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import { findCablePath, isDevicePowered, isPhoneRegistered, usePbxStore } from '../../store/usePbxStore';

type AttendantSubTab = 'blf' | 'phonebook' | 'system' | 'callers';

export const AttendantConsole: React.FC = () => {
  const power = usePbxStore((s) => s.power);
  const cables = usePbxStore((s) => s.cables);
  const extensions = usePbxStore((s) => s.extensions);
  const phones = usePbxStore((s) => s.phones);
  const activeCalls = usePbxStore((s) => s.activeCalls);
  const blfTiles = usePbxStore((s) => s.blfTiles);
  const phonebook = usePbxStore((s) => s.phonebook);
  const callerLogs = usePbxStore((s) => s.callerLogs);
  const nightAnswerActive = usePbxStore((s) => s.nightAnswerActive);

  const attendantAnswerCall = usePbxStore((s) => s.attendantAnswerCall);
  const attendantDial = usePbxStore((s) => s.attendantDial);
  const attendantConsultation = usePbxStore((s) => s.attendantConsultation);
  const attendantToggle = usePbxStore((s) => s.attendantToggle);
  const attendantConsultationBack = usePbxStore((s) => s.attendantConsultationBack);
  const attendantTransfer = usePbxStore((s) => s.attendantTransfer);
  const attendantDisconnect = usePbxStore((s) => s.attendantDisconnect);
  const attendantPark = usePbxStore((s) => s.attendantPark);
  const attendantMuteToggle = usePbxStore((s) => s.attendantMuteToggle);
  const attendantConference = usePbxStore((s) => s.attendantConference);
  const attendantCallback = usePbxStore((s) => s.attendantCallback);
  const attendantOverride = usePbxStore((s) => s.attendantOverride);
  const updateBlfTile = usePbxStore((s) => s.updateBlfTile);
  const addPhonebookEntry = usePbxStore((s) => s.addPhonebookEntry);
  const deletePhonebookEntry = usePbxStore((s) => s.deletePhonebookEntry);
  const clearCallerLogs = usePbxStore((s) => s.clearCallerLogs);
  const toggleNightAnswer = usePbxStore((s) => s.toggleNightAnswer);

  const [subTab, setSubTab] = useState<AttendantSubTab>('blf');
  const [quickDial, setQuickDial] = useState('');
  const [consultTarget, setConsultTarget] = useState('1201');
  const [editingBlfId, setEditingBlfId] = useState<string | null>(null);
  const [blfDraft, setBlfDraft] = useState({ extension: '', label: '' });
  const [showNewPb, setShowNewPb] = useState(false);
  const [pbDraft, setPbDraft] = useState({
    name: '',
    company: 'Bandara Sultan Hasanuddin',
    department: '',
    number: '',
    mobile: '',
    vip: false,
  });
  const [callerFilter, setCallerFilter] = useState<'All' | 'Incoming' | 'Outgoing'>('All');
  const quickDialRef = useRef<HTMLInputElement | null>(null);

  // Spacebar shortcut to focus Quick Dial (SOP 04/SOP/IPABX/2025)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (e.code === 'Space' && tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT') {
        if (usePbxStore.getState().activeTab === 'attendant') {
          e.preventDefault();
          quickDialRef.current?.focus();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const pcOn = isDevicePowered('pc-operator', power);
  const connected =
    pcOn &&
    isDevicePowered('pabx-dc', power) &&
    !!findCablePath('pc-operator', 'pabx-dc', cables, power);

  if (!connected) {
    return (
      <div className="flex h-full flex-col items-center justify-center bg-[#f0f2f5] p-6 text-center text-[#1f2937]">
        <AlertTriangle className="h-9 w-9 text-[#d97706]" />
        <h3 className="mt-3 text-sm font-bold text-[#111827]">OpenScape Business Attendant Offline</h3>
        <p className="mt-1.5 max-w-xs text-xs text-[#4b5563]">
          {!pcOn
            ? 'PC Operator sedang mati (PC-ALL OFF).'
            : 'Hubungkan PC Operator (ETH0) ke Switch Bandara & pastikan PABX-DC menyala.'}
        </p>
      </div>
    );
  }

  const attendantCalls = activeCalls.filter(
    (c) => c.isAtAttendant || c.targetExtensions.includes('1100') || c.connectedExtension === '1100'
  );
  const incomingCalls = attendantCalls.filter((c) => c.status === 'ringing' || c.status === 'recall');
  const activeOrHeld = attendantCalls.find(
    (c) => c.status === 'connected' || c.status === 'held' || c.status === 'parked'
  );

  const getBlfState = (extNo: string): { status: 'ringing' | 'internal' | 'external' | 'idle'; label: string } => {
    const match = activeCalls.find(
      (c) =>
        c.callerNumber === extNo ||
        c.connectedExtension === extNo ||
        c.targetExtensions.includes(extNo) ||
        c.consultTarget === extNo
    );
    if (!match) return { status: 'idle', label: 'IDLE' };
    if (match.status === 'ringing' || match.status === 'recall') return { status: 'ringing', label: 'RING' };
    if (match.originRoute !== 'internal' || match.type === 'external-in' || match.type === 'external-out') {
      return { status: 'external', label: 'EXT' };
    }
    return { status: 'internal', label: 'INT' };
  };

  const openBlfEditor = (id: string, ext: string, label: string) => {
    setEditingBlfId(id);
    setBlfDraft({ extension: ext, label });
  };

  const filteredCallers = callerLogs.filter((log) => {
    if (callerFilter === 'Incoming') return log.direction === 'Incoming' || log.direction === 'Missed';
    if (callerFilter === 'Outgoing') return log.direction === 'Outgoing' || log.direction === 'Transferred';
    return true;
  });

  return (
    <div className="flex h-full flex-col bg-[#edf0f4] text-[#1f2937]">
      {/* Authentic Windows Application Title Bar (SOP 04/SOP/IPABX/2025) */}
      <div className="flex items-center justify-between bg-[#2b2e33] px-3 py-1.5 text-white shrink-0">
        <div className="flex items-center gap-2">
          <span className="px-1.5 py-0.5 bg-[#8dc63f] text-[#111827] font-extrabold text-[9.5px] rounded-[2px]">
            UNIFY
          </span>
          <span className="text-xs font-semibold">OpenScape Business Attendant</span>
        </div>
        <div className="flex items-center gap-2 text-[10.5px] font-mono">
          {nightAnswerActive && (
            <span className="px-1.5 py-0.5 bg-[#f59e0b] text-[#111827] font-bold rounded-[2px]">
              NIGHT ANS
            </span>
          )}
          <span className="text-[#d1d5db]">Ext 1100 · @fachrunhdyt</span>
        </div>
      </div>

      {/* Quick Dial Input Bar ("Enter phone number / name -->") */}
      <div className="flex items-center gap-1.5 border-b border-[#cbd2d9] bg-white px-2.5 py-1.5 shrink-0">
        <span className="text-[10.5px] font-semibold text-[#4b5563] hidden sm:inline whitespace-nowrap">
          Enter phone number / name →
        </span>
        <input
          ref={quickDialRef}
          value={quickDial}
          onChange={(e) => setQuickDial(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && quickDial.trim()) {
              attendantDial(quickDial);
              setQuickDial('');
            }
          }}
          placeholder="[Spasi] Ketik ekstensi (mis. 1201) atau nama..."
          className="flex-1 rounded-[2px] border border-[#b9c0c7] bg-[#f9fafb] px-2 py-1 font-mono text-xs text-[#111827] focus:border-[#8dc63f] focus:bg-white focus:outline-none"
        />
        <button
          type="button"
          onClick={() => {
            if (quickDial.trim()) {
              attendantDial(quickDial);
              setQuickDial('');
            }
          }}
          className="flex items-center gap-1 rounded-[2px] bg-[#8dc63f] hover:bg-[#7eb534] px-2.5 py-1 text-xs font-bold text-white cursor-pointer"
        >
          <PhoneCall className="h-3.5 w-3.5" /> Dial
        </button>
      </div>

      {/* Main Split Area: Left Conversation & Tabs + Right Compact Quick Toolbar (SOP p. 44) */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        <div className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden">
          {/* Top Call Display Panel: Active/Passive + Incoming Calls */}
          <div className="p-2 space-y-2 border-b border-[#cbd2d9] bg-[#f8fafc] shrink-0 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10.5px] font-bold text-[#374151]">Target Consult / Transfer:</span>
              <select
                value={consultTarget}
                onChange={(e) => setConsultTarget(e.target.value)}
                className="rounded-[2px] border border-[#cbd5e1] bg-white px-2 py-0.5 font-mono text-[11px] text-[#111827]"
              >
                {extensions
                  .filter((e) => e.callno !== '1100')
                  .map((e) => (
                    <option key={e.id} value={e.callno}>
                      {e.callno} · {e.displayName}
                    </option>
                  ))}
              </select>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {/* Incoming Calls Queue */}
              <div className="bg-white border border-[#cbd2d9] rounded-[2px] p-2">
                <div className="text-[10px] font-bold text-[#374151] uppercase border-b border-[#e5e7eb] pb-1 mb-1.5 flex justify-between">
                  <span>Incoming calls ({incomingCalls.length})</span>
                  <span className="text-[#6b7280] font-normal">Recall: 12s</span>
                </div>
                {incomingCalls.length === 0 ? (
                  <div className="text-[10.5px] text-[#6b7280]">
                    No incoming calls. Dial 1100 or DID 04113605100.
                  </div>
                ) : (
                  <div className="space-y-1">
                    {incomingCalls.map((c) => (
                      <div
                        key={c.id}
                        className={`flex items-center justify-between px-2 py-1 rounded-[2px] border ${
                          c.status === 'recall'
                            ? 'bg-[#fef2f2] border-[#fca5a5]'
                            : 'bg-[#fefce8] border-[#facc15]'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="font-mono font-bold text-[11px] text-[#111827] flex items-center gap-1 truncate">
                            <PhoneIncoming className="w-3 h-3 text-[#d97706] shrink-0" />
                            {c.callerNumber}
                          </div>
                          <div className="text-[9.5px] text-[#4b5563]">
                            {c.status === 'recall' ? 'RECALL!' : c.originRoute !== 'internal' ? 'External' : 'Internal'}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => attendantAnswerCall(c.id)}
                          className="px-2 py-0.5 bg-[#16a34a] hover:bg-[#15803d] text-white text-[10.5px] font-bold rounded-[2px] cursor-pointer shrink-0"
                        >
                          Answer
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Active / Parked / Held Conversations */}
              <div className="bg-white border border-[#cbd2d9] rounded-[2px] p-2">
                <div className="text-[10px] font-bold text-[#374151] uppercase border-b border-[#e5e7eb] pb-1 mb-1.5">
                  Parked / Held conversations
                </div>
                {activeOrHeld ? (
                  <div className="space-y-1">
                    <div className="flex items-center gap-1.5 font-mono text-[11px] font-bold text-[#111827]">
                      {activeOrHeld.originRoute !== 'internal' ? (
                        <Globe className="w-3.5 h-3.5 text-[#ea580c]" />
                      ) : (
                        <PhoneCall className="w-3.5 h-3.5 text-[#16a34a]" />
                      )}
                      <span>Active: {activeOrHeld.callerNumber}</span>
                    </div>
                    <div className="text-[10px] flex flex-wrap gap-1">
                      {activeOrHeld.status === 'parked' ? (
                        <span className="px-1.5 py-0.5 bg-[#e0f2fe] text-[#0369a1] font-semibold">
                          PARKED (ORBIT)
                        </span>
                      ) : activeOrHeld.status === 'held' ? (
                        <span className="px-1.5 py-0.5 bg-[#fef3c7] text-[#92400e] font-semibold">
                          HELD · Consulting Ext {activeOrHeld.consultTarget}
                        </span>
                      ) : (
                        <span className="px-1.5 py-0.5 bg-[#dcfce7] text-[#166534] font-semibold">
                          CONNECTED ({activeOrHeld.callerName})
                        </span>
                      )}
                      {activeOrHeld.muted && (
                        <span className="px-1.5 py-0.5 bg-[#fee2e2] text-[#991b1b] font-semibold">
                          MUTED
                        </span>
                      )}
                      {activeOrHeld.conferenceParty && (
                        <span className="px-1.5 py-0.5 bg-[#f3e8ff] text-[#6b21a8] font-semibold">
                          CONF + {activeOrHeld.conferenceParty}
                        </span>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="text-[10.5px] text-[#6b7280]">
                    Passive: Ready for operator call handling.
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Bottom Tab Strip: BLF / Telephone book / System / List of callers */}
          <div className="flex gap-0.5 bg-[#e2e8f0] border-b border-[#cbd2d9] px-2 pt-1.5 shrink-0">
            {(
              [
                { id: 'blf', label: 'BLF', icon: Users },
                { id: 'phonebook', label: 'Telephone book', icon: BookUser },
                { id: 'system', label: 'System', icon: PhoneCall },
                { id: 'callers', label: 'List of callers', icon: History },
              ] as const
            ).map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSubTab(t.id)}
                  className={`flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-t-[2px] border-t border-x cursor-pointer ${
                    subTab === t.id
                      ? 'bg-white text-[#111827] border-[#cbd2d9]'
                      : 'bg-[#edf0f4] text-[#4b5563] border-transparent hover:bg-white/60'
                  }`}
                >
                  <Icon className="w-3 h-3" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>

          {/* Bottom Tab Content */}
          <div className="flex-1 min-h-0 overflow-y-auto bg-white p-2.5 text-xs">
            {subTab === 'blf' && (
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between text-[10px] text-[#4b5563] bg-[#f8fafc] px-2 py-1 border border-[#e5e7eb]">
                  <span>Klik untuk Dial/Target · Klik kanan/Edit ubah label (maks 30 kar)</span>
                  <span className="font-semibold">
                    <span className="text-[#ca8a04]">■ Ring</span> ·{' '}
                    <span className="text-[#16a34a]">■ Int</span> ·{' '}
                    <span className="text-[#dc2626]">■ Ext</span>
                  </span>
                </div>

                {editingBlfId && (
                  <div className="p-2 bg-[#f3f7ec] border border-[#8dc63f] rounded-[2px] space-y-1.5">
                    <div className="text-[10.5px] font-bold text-[#365314]">
                      New / Edit BLF Entry (Max 30 chars)
                    </div>
                    <div className="flex gap-1.5">
                      <input
                        value={blfDraft.extension}
                        onChange={(e) => setBlfDraft({ ...blfDraft, extension: e.target.value })}
                        placeholder="Ext"
                        className="w-16 px-2 py-1 bg-white border border-[#cbd5e1] font-mono text-[11px]"
                      />
                      <input
                        maxLength={30}
                        value={blfDraft.label}
                        onChange={(e) => setBlfDraft({ ...blfDraft, label: e.target.value })}
                        placeholder="Unit Label (max 30 chars)"
                        className="flex-1 px-2 py-1 bg-white border border-[#cbd5e1] text-[11px]"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          updateBlfTile(editingBlfId, blfDraft.extension, blfDraft.label);
                          setEditingBlfId(null);
                        }}
                        className="px-2.5 py-1 bg-[#8dc63f] text-white font-bold text-[11px] cursor-pointer"
                      >
                        OK
                      </button>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-1.5">
                  {blfTiles.map((tile) => {
                    const st = getBlfState(tile.extension);
                    const style =
                      st.status === 'ringing'
                        ? 'border-[#eab308] bg-[#fef9c3] text-[#854d0e]'
                        : st.status === 'internal'
                        ? 'border-[#22c55e] bg-[#dcfce7] text-[#166534]'
                        : st.status === 'external'
                        ? 'border-[#ef4444] bg-[#fee2e2] text-[#991b1b]'
                        : 'border-[#cbd5e1] bg-[#f8fafc] text-[#1f2937] hover:border-[#8dc63f]';
                    return (
                      <div
                        key={tile.id}
                        onContextMenu={(e) => {
                          e.preventDefault();
                          openBlfEditor(tile.id, tile.extension, tile.label);
                        }}
                        className={`flex items-center justify-between rounded-[2px] border px-2 py-1.5 transition-colors ${style}`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            if (activeOrHeld) setConsultTarget(tile.extension);
                            else attendantDial(tile.extension);
                          }}
                          className="min-w-0 flex-1 text-left cursor-pointer"
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-mono text-[11.5px] font-bold">{tile.extension}</span>
                            <span className="font-mono text-[9.5px] font-bold opacity-80">{st.label}</span>
                          </div>
                          <div className="truncate text-[10.5px]">{tile.label}</div>
                        </button>
                        <button
                          type="button"
                          onClick={() => openBlfEditor(tile.id, tile.extension, tile.label)}
                          className="ml-1 p-1 text-[#6b7280] hover:text-[#111827] cursor-pointer"
                          title="Edit BLF Label"
                        >
                          <Edit3 className="h-3 w-3" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {subTab === 'phonebook' && (
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-[11px] font-bold text-[#374151]">
                    Directory Entries ({phonebook.length})
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowNewPb((v) => !v)}
                    className="flex items-center gap-1 px-2 py-0.5 bg-[#8dc63f] hover:bg-[#7eb534] text-white text-[10.5px] font-bold rounded-[2px] cursor-pointer"
                  >
                    <Plus className="w-3 h-3" /> New Entry
                  </button>
                </div>

                {showNewPb && (
                  <div className="p-2 bg-[#f3f7ec] border border-[#8dc63f] rounded-[2px] space-y-1.5 text-[11px]">
                    <div className="font-bold text-[#365314]">New / Edit Telephone Book Entry</div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <input
                        placeholder="Name *"
                        value={pbDraft.name}
                        onChange={(e) => setPbDraft({ ...pbDraft, name: e.target.value })}
                        className="px-2 py-1 bg-white border border-[#cbd5e1]"
                      />
                      <input
                        placeholder="Company / Unit"
                        value={pbDraft.department}
                        onChange={(e) => setPbDraft({ ...pbDraft, department: e.target.value })}
                        className="px-2 py-1 bg-white border border-[#cbd5e1]"
                      />
                      <input
                        placeholder="Business No. *"
                        value={pbDraft.number}
                        onChange={(e) => setPbDraft({ ...pbDraft, number: e.target.value })}
                        className="px-2 py-1 bg-white border border-[#cbd5e1] font-mono"
                      />
                      <input
                        placeholder="Mobile (optional)"
                        value={pbDraft.mobile}
                        onChange={(e) => setPbDraft({ ...pbDraft, mobile: e.target.value })}
                        className="px-2 py-1 bg-white border border-[#cbd5e1] font-mono"
                      />
                    </div>
                    <div className="flex items-center justify-between pt-0.5">
                      <label className="flex items-center gap-1 text-[10.5px] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={pbDraft.vip}
                          onChange={(e) => setPbDraft({ ...pbDraft, vip: e.target.checked })}
                        />
                        VIP Contact
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          if (!pbDraft.name.trim() || !pbDraft.number.trim()) return;
                          addPhonebookEntry({
                            name: pbDraft.name,
                            department: pbDraft.department || 'Bandara',
                            company: pbDraft.company,
                            number: pbDraft.number,
                            mobile: pbDraft.mobile,
                            vip: pbDraft.vip,
                          });
                          setPbDraft({
                            name: '',
                            company: 'Bandara Sultan Hasanuddin',
                            department: '',
                            number: '',
                            mobile: '',
                            vip: false,
                          });
                          setShowNewPb(false);
                        }}
                        className="px-2.5 py-0.5 bg-[#8dc63f] text-white font-bold rounded-[2px] cursor-pointer"
                      >
                        Save Entry
                      </button>
                    </div>
                  </div>
                )}

                <div className="divide-y divide-[#e5e7eb] border border-[#cbd5e1]">
                  {phonebook.map((entry) => (
                    <div key={entry.id} className="flex items-center justify-between px-2 py-1.5 hover:bg-[#f9fafb]">
                      <div>
                        <div className="font-semibold text-[#111827] flex items-center gap-1">
                          {entry.name}
                          {entry.vip && (
                            <span className="px-1 bg-[#fef3c7] text-[#92400e] text-[9px] font-bold">VIP</span>
                          )}
                        </div>
                        <div className="text-[10px] text-[#6b7280]">
                          {entry.department} · <span className="font-mono font-semibold text-[#111827]">{entry.number}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => attendantDial(entry.number)}
                          className="px-2 py-0.5 bg-[#8dc63f] hover:bg-[#7eb534] text-white text-[10px] font-bold rounded-[2px] cursor-pointer"
                        >
                          Dial
                        </button>
                        <button
                          type="button"
                          onClick={() => deletePhonebookEntry(entry.id)}
                          className="p-1 text-[#9ca3af] hover:text-[#dc2626] cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {subTab === 'system' && (
              <div className="divide-y divide-[#e5e7eb] border border-[#cbd5e1]">
                {extensions.map((ext) => {
                  const ph = phones.find((p) => p.subscriberNumber === ext.callno);
                  const reg = ph ? isPhoneRegistered(ph, { power, cables, extensions }).registered : true;
                  const blf = getBlfState(ext.callno);
                  return (
                    <div key={ext.id} className="flex items-center justify-between px-2 py-1.5">
                      <div>
                        <span className="font-mono font-bold text-[#111827]">{ext.callno}</span>
                        <span className="mx-1.5 text-[#9ca3af]">·</span>
                        <span>{ext.displayName}</span>
                      </div>
                      <div className="font-mono text-[10.5px]">
                        <span className={reg ? 'text-[#15803d] font-bold' : 'text-[#dc2626] font-bold'}>
                          {reg ? 'ONLINE' : 'OFFLINE'}
                        </span>
                        <span className="mx-1 text-[#9ca3af]">/</span>
                        <span>{blf.label}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {subTab === 'callers' && (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-1.5">
                  <div className="flex gap-1">
                    {(['All', 'Incoming', 'Outgoing'] as const).map((f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => setCallerFilter(f)}
                        className={`px-2 py-0.5 text-[10.5px] font-semibold border rounded-[2px] cursor-pointer ${
                          callerFilter === f
                            ? 'bg-[#8dc63f] text-white border-[#65a30d]'
                            : 'bg-[#f8fafc] text-[#374151] border-[#cbd5e1]'
                        }`}
                      >
                        {f === 'All' ? 'All Journal' : `${f} calls`}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={clearCallerLogs}
                    className="px-2 py-0.5 bg-[#fee2e2] hover:bg-[#fecaca] border border-[#fca5a5] text-[#991b1b] text-[10px] font-semibold rounded-[2px] cursor-pointer"
                  >
                    Delete call journal
                  </button>
                </div>

                {filteredCallers.length === 0 ? (
                  <div className="p-3 text-center text-[#6b7280] border border-[#e5e7eb]">
                    Call journal kosong.
                  </div>
                ) : (
                  <div className="divide-y divide-[#e5e7eb] border border-[#cbd5e1]">
                    {filteredCallers.map((log) => (
                      <div key={log.id} className="flex items-center justify-between px-2 py-1.5">
                        <div>
                          <span className="font-mono font-bold text-[#111827]">{log.number}</span>
                          <span className="mx-1.5 text-[#9ca3af]">·</span>
                          <span>{log.name}</span>
                          <div className="text-[9.5px] text-[#6b7280]">
                            {log.direction} → Ext {log.target}
                          </div>
                        </div>
                        <span className="font-mono text-[10.5px] tabular-nums text-[#6b7280]">
                          {log.timestamp}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Authentic Right-Side Attendant Quick Toolbar (SOP 04/SOP/IPABX/2025 p. 44) */}
        <aside className="w-[82px] shrink-0 bg-[#e2e6ec] border-l border-[#cbd2d9] p-1.5 flex flex-col gap-1 overflow-y-auto">
          <div className="text-[9px] font-bold uppercase text-[#4b5563] text-center border-b border-[#cbd2d9] pb-1">
            Toolbar
          </div>
          <button
            type="button"
            disabled={!activeOrHeld}
            onClick={() => activeOrHeld && attendantTransfer(activeOrHeld.id, consultTarget)}
            className="flex flex-col items-center gap-0.5 p-1.5 rounded-[2px] bg-white hover:bg-[#f3f7ec] border border-[#cbd5e1] text-[9.5px] font-semibold text-[#166534] disabled:opacity-40 cursor-pointer"
          >
            <PhoneForwarded className="w-3.5 h-3.5" />
            <span>Transfer</span>
          </button>
          <button
            type="button"
            disabled={!activeOrHeld && incomingCalls.length === 0}
            onClick={() => {
              const target = activeOrHeld || incomingCalls[0];
              if (target) attendantDisconnect(target.id);
            }}
            className="flex flex-col items-center gap-0.5 p-1.5 rounded-[2px] bg-white hover:bg-[#fef2f2] border border-[#cbd5e1] text-[9.5px] font-semibold text-[#b91c1c] disabled:opacity-40 cursor-pointer"
          >
            <PhoneOff className="w-3.5 h-3.5" />
            <span>Disconnect</span>
          </button>
          <button
            type="button"
            disabled={!activeOrHeld}
            onClick={() => activeOrHeld && attendantConsultation(activeOrHeld.id, consultTarget)}
            className="flex flex-col items-center gap-0.5 p-1.5 rounded-[2px] bg-white hover:bg-[#fefce8] border border-[#cbd5e1] text-[9.5px] font-semibold text-[#92400e] disabled:opacity-40 cursor-pointer"
          >
            <PauseCircle className="w-3.5 h-3.5" />
            <span>Consult</span>
          </button>
          <button
            type="button"
            disabled={!activeOrHeld?.consultTarget}
            onClick={() => activeOrHeld && attendantToggle(activeOrHeld.id)}
            className="flex flex-col items-center gap-0.5 p-1.5 rounded-[2px] bg-white hover:bg-[#eff6ff] border border-[#cbd5e1] text-[9.5px] font-semibold text-[#1d4ed8] disabled:opacity-40 cursor-pointer"
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
            <span>Toggle</span>
          </button>
          <button
            type="button"
            disabled={!activeOrHeld?.consultTarget}
            onClick={() => activeOrHeld && attendantConsultationBack(activeOrHeld.id)}
            className="flex flex-col items-center gap-0.5 p-1.5 rounded-[2px] bg-white hover:bg-[#f5f3ff] border border-[#cbd5e1] text-[9.5px] font-semibold text-[#5b21b6] disabled:opacity-40 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Back</span>
          </button>
          <button
            type="button"
            disabled={!activeOrHeld}
            onClick={() => activeOrHeld && attendantPark(activeOrHeld.id)}
            className={`flex flex-col items-center gap-0.5 p-1.5 rounded-[2px] border text-[9.5px] font-semibold disabled:opacity-40 cursor-pointer ${
              activeOrHeld?.status === 'parked'
                ? 'bg-[#0284c7] text-white border-[#0369a1]'
                : 'bg-white hover:bg-[#f0f9ff] border-[#cbd5e1] text-[#0369a1]'
            }`}
          >
            <ParkingSquare className="w-3.5 h-3.5" />
            <span>Park</span>
          </button>
          <button
            type="button"
            disabled={!activeOrHeld}
            onClick={() => activeOrHeld && attendantConference(activeOrHeld.id, consultTarget)}
            className="flex flex-col items-center gap-0.5 p-1.5 rounded-[2px] bg-white hover:bg-[#faf5ff] border border-[#cbd5e1] text-[9.5px] font-semibold text-[#6b21a8] disabled:opacity-40 cursor-pointer"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Conf</span>
          </button>
          <button
            type="button"
            disabled={!activeOrHeld}
            onClick={() => activeOrHeld && attendantMuteToggle(activeOrHeld.id)}
            className={`flex flex-col items-center gap-0.5 p-1.5 rounded-[2px] border text-[9.5px] font-semibold disabled:opacity-40 cursor-pointer ${
              activeOrHeld?.muted
                ? 'bg-[#dc2626] text-white border-[#b91c1c]'
                : 'bg-white hover:bg-[#fef2f2] border-[#cbd5e1] text-[#374151]'
            }`}
          >
            <MicOff className="w-3.5 h-3.5" />
            <span>Mute</span>
          </button>
          <button
            type="button"
            onClick={() => attendantCallback(consultTarget)}
            className="flex flex-col items-center gap-0.5 p-1.5 rounded-[2px] bg-white hover:bg-[#f3f7ec] border border-[#cbd5e1] text-[9.5px] font-semibold text-[#3f6212] cursor-pointer"
          >
            <BellRing className="w-3.5 h-3.5" />
            <span>Call-back</span>
          </button>
          <button
            type="button"
            disabled={activeCalls.length === 0}
            onClick={() => {
              const target = activeOrHeld || activeCalls[0];
              if (target) attendantOverride(target.id);
            }}
            className="flex flex-col items-center gap-0.5 p-1.5 rounded-[2px] bg-white hover:bg-[#fff7ed] border border-[#cbd5e1] text-[9.5px] font-semibold text-[#c2410c] disabled:opacity-40 cursor-pointer"
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>Override</span>
          </button>
          <button
            type="button"
            onClick={toggleNightAnswer}
            className={`mt-auto flex flex-col items-center gap-0.5 p-1.5 rounded-[2px] border text-[9.5px] font-semibold cursor-pointer ${
              nightAnswerActive
                ? 'bg-[#f59e0b] text-[#111827] border-[#d97706]'
                : 'bg-white text-[#374151] border-[#cbd5e1] hover:bg-[#f3f4f6]'
            }`}
          >
            <Moon className="w-3.5 h-3.5" />
            <span>Night Ans</span>
          </button>
        </aside>
      </div>
    </div>
  );
};
