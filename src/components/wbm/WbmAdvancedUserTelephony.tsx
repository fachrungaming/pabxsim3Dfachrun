import React, { useState } from 'react';
import {
  Download,
  PhoneForwarded,
  Plus,
  Shield,
  Smartphone,
  Trash2,
  Upload,
  UserCheck,
  Users,
} from 'lucide-react';
import { usePbxStore } from '../../store/usePbxStore';
import type { ClassOfService } from '../../types/pbx';

export type AdvancedUserTelephonySub =
  | 'cos'
  | 'station-release'
  | 'call-fwd'
  | 'team'
  | 'mobile'
  | 'exec-sec'
  | 'ucd'
  | 'attendant-cfg'
  | 'station-profiles';

interface Props {
  sub: AdvancedUserTelephonySub;
  showToast: (msg: string) => void;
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

export const WbmAdvancedUserTelephony: React.FC<Props> = ({ sub, showToast }) => {
  const extensions = usePbxStore((s) => s.extensions);
  const cosSystem = usePbxStore((s) => s.cosSystem);
  const callForwardings = usePbxStore((s) => s.callForwardings);
  const teams = usePbxStore((s) => s.teams);
  const mobileRules = usePbxStore((s) => s.mobileRules);
  const execSecRules = usePbxStore((s) => s.execSecRules);
  const ucdQueues = usePbxStore((s) => s.ucdQueues);
  const attendantSettings = usePbxStore((s) => s.attendantSettings);
  const activeCalls = usePbxStore((s) => s.activeCalls);
  const upsertExtension = usePbxStore((s) => s.upsertExtension);
  const resetExtLockCode = usePbxStore((s) => s.resetExtLockCode);
  const updateCosSystem = usePbxStore((s) => s.updateCosSystem);
  const upsertCallForwarding = usePbxStore((s) => s.upsertCallForwarding);
  const deleteCallForwarding = usePbxStore((s) => s.deleteCallForwarding);
  const upsertTeam = usePbxStore((s) => s.upsertTeam);
  const deleteTeam = usePbxStore((s) => s.deleteTeam);
  const upsertMobileRule = usePbxStore((s) => s.upsertMobileRule);
  const deleteMobileRule = usePbxStore((s) => s.deleteMobileRule);
  const upsertExecSec = usePbxStore((s) => s.upsertExecSec);
  const deleteExecSec = usePbxStore((s) => s.deleteExecSec);
  const upsertUcdQueue = usePbxStore((s) => s.upsertUcdQueue);
  const toggleUcdAgentLogin = usePbxStore((s) => s.toggleUcdAgentLogin);
  const updateAttendantSettings = usePbxStore((s) => s.updateAttendantSettings);
  const importStationProfiles = usePbxStore((s) => s.importStationProfiles);

  // COS emergency input
  const [newEmergency, setNewEmergency] = useState('');

  // Station Name inline state
  const [nameDrafts, setNameDrafts] = useState<Record<string, string>>({});

  // Call Forwarding Form
  const [cfwExt, setCfwExt] = useState('1111');
  const [cfwBusy, setCfwBusy] = useState('2222');
  const [cfwTimeout, setCfwTimeout] = useState('Voicemail');
  const [cfwSec, setCfwSec] = useState(10);

  // Team Form
  const [teamName, setTeamName] = useState('Ramp Control Team');
  const [teamMain, setTeamMain] = useState('2222');
  const [teamMembers, setTeamMembers] = useState<string[]>(['2222', '3333']);
  const [teamMask, setTeamMask] = useState(true);

  // Mobile Form
  const [mobExt, setMobExt] = useState('2222');
  const [mobNum, setMobNum] = useState('+628114102200');
  const [mobLabel, setMobLabel] = useState('HP Duty Manager Terminal');

  // Exec/Sec Form
  const [esExec, setEsExec] = useState('4444');
  const [esSecs, setEsSecs] = useState<string[]>(['1100']);

  // Station Profile Import
  const [profileImportText, setProfileImportText] = useState(
    '1111,Elban_Profile,International\n2222,Informasi_Ops,National\n3333,Costumer_Service,Local'
  );

  // === 1. CLASS OF SERVICE (COS) ===
  if (sub === 'cos') {
    return (
      <WizardFrame
        title="Setup - Wizards - User Telephony - Class of Service (COS)"
        footer={
          <span className="text-[10px] text-[#4b5563]">
            Emergency Numbers (112, 110, 113, 118) selalu melewati filter COS &amp; License.
          </span>
        }
      >
        <div className="space-y-3 text-[11px]">
          <div className="p-2 bg-[#f9fafb] border border-[#d1d5db] space-y-2">
            <div className="font-bold text-[#111827] flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5 text-[#65a30d]" /> Emergency Numbers Bypass List
            </div>
            <div className="flex flex-wrap gap-1.5">
              {cosSystem.emergencyNumbers.map((num) => (
                <span
                  key={num}
                  className="px-2 py-0.5 bg-[#fee2e2] border border-[#fca5a5] text-[#991b1b] font-mono font-bold text-[10.5px] inline-flex items-center gap-1"
                >
                  {num}
                  <button
                    onClick={() =>
                      updateCosSystem({
                        emergencyNumbers: cosSystem.emergencyNumbers.filter((n) => n !== num),
                      })
                    }
                    className="text-[#991b1b] hover:text-black cursor-pointer"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
            <div className="flex gap-1.5">
              <input
                value={newEmergency}
                onChange={(e) => setNewEmergency(e.target.value)}
                placeholder="Tambah nomor darurat (mis. 119)"
                className="flex-1 px-2 py-1 bg-white border border-[#cbd5e1] font-mono"
              />
              <button
                onClick={() => {
                  const v = newEmergency.trim();
                  if (!v) return;
                  if (!cosSystem.emergencyNumbers.includes(v)) {
                    updateCosSystem({ emergencyNumbers: [...cosSystem.emergencyNumbers, v] });
                    showToast(`Nomor darurat ${v} ditambahkan.`);
                  }
                  setNewEmergency('');
                }}
                className="px-3 py-1 bg-[#8dc63f] hover:bg-[#7eb534] text-white font-semibold cursor-pointer"
              >
                + Add
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 p-2 bg-[#f9fafb] border border-[#d1d5db]">
            <div>
              <label className="block text-[10px] text-[#4b5563]">Blocked Outbound Prefixes (CSV)</label>
              <input
                value={cosSystem.blockedPrefixes.join(', ')}
                onChange={(e) =>
                  updateCosSystem({
                    blockedPrefixes: e.target.value
                      .split(',')
                      .map((x) => x.trim())
                      .filter(Boolean),
                  })
                }
                className="w-full px-2 py-1 bg-white border border-[#cbd5e1] font-mono"
              />
            </div>
            <div className="flex items-end">
              <label className="flex items-center gap-1.5 font-semibold cursor-pointer pb-1">
                <input
                  type="checkbox"
                  checked={cosSystem.nightServiceEnabled}
                  onChange={(e) => updateCosSystem({ nightServiceEnabled: e.target.checked })}
                />
                Enforce Night Service COS Restriction
              </label>
            </div>
          </div>

          <div className="overflow-x-auto border border-[#d1d5db]">
            <table className="w-full text-[11px] text-left">
              <thead className="bg-[#e5e7eb]">
                <tr>
                  <th className="px-2 py-1.5">Ext</th>
                  <th className="px-2 py-1.5">Display Name</th>
                  <th className="px-2 py-1.5">Class of Service Profile</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e5e7eb]">
                {extensions.map((ext) => (
                  <tr key={ext.id} className="bg-white">
                    <td className="px-2 py-1 font-mono font-bold">{ext.callno}</td>
                    <td className="px-2 py-1">{ext.displayName}</td>
                    <td className="px-2 py-1">
                      <select
                        value={ext.cos}
                        onChange={(e) => {
                          upsertExtension({ ...ext, cos: e.target.value as ClassOfService });
                          showToast(`COS Ext ${ext.callno} diubah ke ${e.target.value}.`);
                        }}
                        className="px-2 py-0.5 bg-white border border-[#cbd5e1] text-[10.5px]"
                      >
                        <option value="Only Incoming">Only Incoming (Blocked Outgoing)</option>
                        <option value="Internal">Internal Only</option>
                        <option value="Local">Local</option>
                        <option value="National">National (SLJJ)</option>
                        <option value="International">International (SLI)</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </WizardFrame>
    );
  }

  // === 2. STATION NAME AND RELEASE ===
  if (sub === 'station-release') {
    return (
      <WizardFrame
        title="Setup - Wizards - User Telephony - Station Name and Release"
        footer={
          <span className="text-[10px] text-[#4b5563]">
            Ubah Display Name secara massal atau reset PIN Lock Code pesawat ekstensi ke 0000.
          </span>
        }
      >
        <div className="overflow-x-auto border border-[#d1d5db] text-[11px]">
          <table className="w-full text-left">
            <thead className="bg-[#e5e7eb]">
              <tr>
                <th className="px-2 py-1.5">Ext</th>
                <th className="px-2 py-1.5">Display Name</th>
                <th className="px-2 py-1.5">Lock Code</th>
                <th className="px-2 py-1.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e5e7eb]">
              {extensions.map((ext) => {
                const draft = nameDrafts[ext.id] ?? ext.displayName;
                return (
                  <tr key={ext.id} className="bg-white">
                    <td className="px-2 py-1.5 font-mono font-bold">{ext.callno}</td>
                    <td className="px-2 py-1.5">
                      <input
                        value={draft}
                        onChange={(e) => setNameDrafts((p) => ({ ...p, [ext.id]: e.target.value }))}
                        className="w-full px-2 py-0.5 border border-[#cbd5e1] bg-white"
                      />
                    </td>
                    <td className="px-2 py-1.5 font-mono text-[#4b5563]">{ext.lockCode || '0000'}</td>
                    <td className="px-2 py-1.5 text-right whitespace-nowrap space-x-1">
                      <button
                        onClick={() => {
                          upsertExtension({ ...ext, displayName: draft.trim() || ext.displayName });
                          showToast(`Display Name Ext ${ext.callno} disimpan.`);
                        }}
                        className="px-2 py-0.5 bg-[#8dc63f] text-white font-semibold text-[10px] cursor-pointer"
                      >
                        Save
                      </button>
                      <button
                        onClick={() => {
                          resetExtLockCode(ext.id);
                          showToast(`Lock Code Ext ${ext.callno} di-reset ke 0000.`);
                        }}
                        className="px-2 py-0.5 bg-[#f3f4f6] border border-[#cbd5e1] text-[10px] cursor-pointer"
                      >
                        Reset Lock
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </WizardFrame>
    );
  }

  // === 3. CALL FORWARDING ===
  if (sub === 'call-fwd') {
    return (
      <WizardFrame
        title="Setup - Wizards - User Telephony - Call Forwarding"
        footer={
          <span className="text-[10px] text-[#4b5563]">
            Panggilan akan otomatis dialihkan saat ekstensi Busy atau tidak dijawab selama N detik.
          </span>
        }
      >
        <div className="space-y-3 text-[11px]">
          <div className="space-y-1.5">
            {callForwardings.map((r) => (
              <div
                key={r.id}
                className="p-2 bg-[#f9fafb] border border-[#d1d5db] flex flex-wrap items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={r.enabled}
                    onChange={(e) => {
                      upsertCallForwarding({ ...r, enabled: e.target.checked });
                      showToast(`CFW Ext ${r.extension} ${e.target.checked ? 'diaktifkan' : 'dinonaktifkan'}.`);
                    }}
                    className="accent-[#8dc63f] cursor-pointer"
                  />
                  <div>
                    <div className="font-bold text-[#111827] flex items-center gap-1">
                      <PhoneForwarded className="w-3.5 h-3.5 text-[#65a30d]" />
                      Ext {r.extension}
                      <span
                        className={`px-1.5 py-0.2 text-[9.5px] font-semibold ${
                          r.enabled ? 'bg-[#dcfce7] text-[#166534]' : 'bg-[#e5e7eb] text-[#4b5563]'
                        }`}
                      >
                        {r.enabled ? 'ACTIVE' : 'OFF'}
                      </span>
                    </div>
                    <div className="text-[10px] font-mono text-[#4b5563]">
                      On Busy → {r.onBusyTarget || '-'} · After {r.timeoutSec}s → {r.onTimeoutTarget || '-'}
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => deleteCallForwarding(r.id)}
                  className="px-2 py-0.5 bg-[#fee2e2] border border-[#fca5a5] text-[#991b1b] text-[10px] cursor-pointer"
                >
                  <Trash2 className="w-3 h-3 inline" />
                </button>
              </div>
            ))}
          </div>

          <div className="p-2.5 bg-[#f3f7ec] border border-[#8dc63f] space-y-2">
            <div className="font-bold text-[#365314]">Add / Update Call Forwarding Rule</div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <div>
                <label className="block text-[10px] text-[#4b5563]">Source Ext</label>
                <select
                  value={cfwExt}
                  onChange={(e) => setCfwExt(e.target.value)}
                  className="w-full px-2 py-1 bg-white border border-[#cbd5e1] font-mono"
                >
                  {extensions.map((e) => (
                    <option key={e.id} value={e.callno}>
                      {e.callno} ({e.displayName})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[10px] text-[#4b5563]">On Busy Target</label>
                <input
                  value={cfwBusy}
                  onChange={(e) => setCfwBusy(e.target.value)}
                  placeholder="2222 atau Voicemail"
                  className="w-full px-2 py-1 bg-white border border-[#cbd5e1] font-mono"
                />
              </div>
              <div>
                <label className="block text-[10px] text-[#4b5563]">On Timeout Target</label>
                <input
                  value={cfwTimeout}
                  onChange={(e) => setCfwTimeout(e.target.value)}
                  placeholder="Voicemail atau 1100"
                  className="w-full px-2 py-1 bg-white border border-[#cbd5e1] font-mono"
                />
              </div>
              <div>
                <label className="block text-[10px] text-[#4b5563]">Timeout (sec)</label>
                <input
                  type="number"
                  min={3}
                  max={60}
                  value={cfwSec}
                  onChange={(e) => setCfwSec(Number(e.target.value))}
                  className="w-full px-2 py-1 bg-white border border-[#cbd5e1] font-mono"
                />
              </div>
            </div>
            <button
              onClick={() => {
                upsertCallForwarding({
                  extension: cfwExt,
                  enabled: true,
                  onBusyTarget: cfwBusy.trim(),
                  onTimeoutTarget: cfwTimeout.trim(),
                  timeoutSec: cfwSec,
                });
                showToast(`Aturan Call Forwarding Ext ${cfwExt} diaktifkan.`);
              }}
              className="px-3 py-1 bg-[#8dc63f] hover:bg-[#7eb534] text-white font-semibold cursor-pointer inline-flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> Save Forwarding Rule
            </button>
          </div>
        </div>
      </WizardFrame>
    );
  }

  // === 4. TEAM CONFIGURATION ===
  if (sub === 'team') {
    return (
      <WizardFrame
        title="Setup - Wizards - User Telephony - Team Configuration"
        footer={
          <span className="text-[10px] text-[#4b5563]">
            Panggilan ke Main Station Team berdering paralel ke seluruh anggota &amp; mendukung Outbound Caller ID Masking.
          </span>
        }
      >
        <div className="space-y-3 text-[11px]">
          {teams.map((t) => (
            <div
              key={t.id}
              className="p-2 bg-[#f9fafb] border border-[#d1d5db] flex items-center justify-between gap-2"
            >
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={t.enabled}
                  onChange={(e) => {
                    upsertTeam({ ...t, enabled: e.target.checked });
                    showToast(`Team "${t.name}" ${e.target.checked ? 'diaktifkan' : 'dinonaktifkan'}.`);
                  }}
                  className="accent-[#8dc63f] cursor-pointer"
                />
                <div>
                  <div className="font-bold text-[#111827] flex items-center gap-1">
                    <Users className="w-3.5 h-3.5 text-[#65a30d]" />
                    {t.name} (Main: {t.mainStation})
                    {t.outboundMasking && (
                      <span className="px-1.5 py-0.2 bg-[#e0f2fe] text-[#0369a1] text-[9.5px] font-semibold">
                        ID Masking
                      </span>
                    )}
                  </div>
                  <div className="text-[10px] font-mono text-[#4b5563]">
                    Members: {t.members.join(', ')}
                  </div>
                </div>
              </div>
              <button
                onClick={() => deleteTeam(t.id)}
                className="px-2 py-0.5 bg-[#fee2e2] border border-[#fca5a5] text-[#991b1b] text-[10px] cursor-pointer"
              >
                Del
              </button>
            </div>
          ))}

          <div className="p-2.5 bg-[#f3f7ec] border border-[#8dc63f] space-y-2">
            <div className="font-bold text-[#365314]">Create Team</div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <div>
                <label className="block text-[10px] text-[#4b5563]">Team Name</label>
                <input
                  value={teamName}
                  onChange={(e) => setTeamName(e.target.value)}
                  className="w-full px-2 py-1 bg-white border border-[#cbd5e1]"
                />
              </div>
              <div>
                <label className="block text-[10px] text-[#4b5563]">Main Station</label>
                <select
                  value={teamMain}
                  onChange={(e) => setTeamMain(e.target.value)}
                  className="w-full px-2 py-1 bg-white border border-[#cbd5e1] font-mono"
                >
                  {extensions.map((e) => (
                    <option key={e.id} value={e.callno}>
                      {e.callno} — {e.displayName}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex items-end pb-1">
                <label className="flex items-center gap-1.5 cursor-pointer font-semibold">
                  <input
                    type="checkbox"
                    checked={teamMask}
                    onChange={(e) => setTeamMask(e.target.checked)}
                  />
                  Outbound Caller ID Masking
                </label>
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {extensions.map((e) => {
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
                    className={`px-2 py-0.5 font-mono text-[10.5px] border cursor-pointer ${
                      sel
                        ? 'bg-[#8dc63f] text-white border-[#65a30d] font-bold'
                        : 'bg-white text-[#374151] border-[#cbd5e1]'
                    }`}
                  >
                    {sel ? '✓ ' : ''}
                    {e.callno}
                  </button>
                );
              })}
            </div>
            <button
              onClick={() => {
                upsertTeam({
                  name: teamName,
                  mainStation: teamMain,
                  members: teamMembers,
                  outboundMasking: teamMask,
                  enabled: true,
                });
                showToast(`Team "${teamName}" disimpan & diaktifkan.`);
              }}
              className="px-3 py-1 bg-[#8dc63f] hover:bg-[#7eb534] text-white font-semibold cursor-pointer"
            >
              + Save Team
            </button>
          </div>
        </div>
      </WizardFrame>
    );
  }

  // === 5. MOBILE PHONE INTEGRATION ===
  if (sub === 'mobile') {
    return (
      <WizardFrame
        title="Setup - Wizards - User Telephony - Mobile Phone Integration (One Number)"
        footer={
          <span className="text-[10px] text-[#4b5563]">
            Uji dering paralel &amp; panggilan keluar dari ponsel pada Tab &quot;SIP/Analog/Mobile&quot; → Mode Mobile.
          </span>
        }
      >
        <div className="space-y-3 text-[11px]">
          {mobileRules.map((m) => (
            <div
              key={m.id}
              className="p-2 bg-[#f9fafb] border border-[#d1d5db] flex items-center justify-between gap-2"
            >
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={m.enabled}
                  onChange={(e) => {
                    upsertMobileRule({ ...m, enabled: e.target.checked });
                    showToast(`Mobile One-Number Ext ${m.extension} ${e.target.checked ? 'AKTIF' : 'OFF'}.`);
                  }}
                  className="accent-[#8dc63f] cursor-pointer"
                />
                <div>
                  <div className="font-bold text-[#111827] flex items-center gap-1">
                    <Smartphone className="w-3.5 h-3.5 text-[#65a30d]" />
                    Ext {m.extension} ↔ <span className="font-mono text-[#0369a1]">{m.mobileNumber}</span>
                  </div>
                  <div className="text-[10px] text-[#4b5563]">
                    {m.label || 'One Number Service'}
                  </div>
                </div>
              </div>
              <button
                onClick={() => deleteMobileRule(m.id)}
                className="px-2 py-0.5 bg-[#fee2e2] border border-[#fca5a5] text-[#991b1b] text-[10px] cursor-pointer"
              >
                Del
              </button>
            </div>
          ))}

          <div className="p-2.5 bg-[#f3f7ec] border border-[#8dc63f] grid grid-cols-1 sm:grid-cols-4 gap-2">
            <div>
              <label className="block text-[10px] text-[#4b5563]">Office Ext</label>
              <select
                value={mobExt}
                onChange={(e) => setMobExt(e.target.value)}
                className="w-full px-2 py-1 bg-white border border-[#cbd5e1] font-mono"
              >
                {extensions.map((e) => (
                  <option key={e.id} value={e.callno}>
                    {e.callno}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[10px] text-[#4b5563]">Mobile Number</label>
              <input
                value={mobNum}
                onChange={(e) => setMobNum(e.target.value)}
                className="w-full px-2 py-1 bg-white border border-[#cbd5e1] font-mono"
              />
            </div>
            <div>
              <label className="block text-[10px] text-[#4b5563]">Label</label>
              <input
                value={mobLabel}
                onChange={(e) => setMobLabel(e.target.value)}
                className="w-full px-2 py-1 bg-white border border-[#cbd5e1]"
              />
            </div>
            <div className="flex items-end">
              <button
                onClick={() => {
                  upsertMobileRule({
                    extension: mobExt,
                    mobileNumber: mobNum.trim(),
                    label: mobLabel.trim() || 'Mobile One-Number',
                    enabled: true,
                    oneNumberActive: true,
                  });
                  showToast(`One-Number Ext ${mobExt} ↔ ${mobNum} ditambahkan.`);
                }}
                className="w-full px-3 py-1 bg-[#8dc63f] hover:bg-[#7eb534] text-white font-semibold cursor-pointer"
              >
                + Bind Mobile
              </button>
            </div>
          </div>
        </div>
      </WizardFrame>
    );
  }

  // === 6. EXECUTIVE / SECRETARY ===
  if (sub === 'exec-sec') {
    return (
      <WizardFrame
        title="Setup - Wizards - User Telephony - Executive / Secretary"
        footer={
          <span className="text-[10px] text-[#4b5563]">
            Saat Screening aktif, semua panggilan ke Executive dialihkan otomatis ke Secretary untuk penyaringan.
          </span>
        }
      >
        <div className="space-y-3 text-[11px]">
          {execSecRules.map((r) => (
            <div
              key={r.id}
              className="p-2 bg-[#f9fafb] border border-[#d1d5db] flex items-center justify-between gap-2"
            >
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={r.screeningEnabled}
                  onChange={(e) => {
                    upsertExecSec({ ...r, screeningEnabled: e.target.checked });
                    showToast(`Call Screening Ext ${r.executiveExt} ${e.target.checked ? 'AKTIF' : 'OFF'}.`);
                  }}
                  className="accent-[#8dc63f] cursor-pointer"
                />
                <div>
                  <div className="font-bold text-[#111827] flex items-center gap-1">
                    <UserCheck className="w-3.5 h-3.5 text-[#65a30d]" />
                    Executive Ext {r.executiveExt} → Secretary: {r.secretaryExts.join(', ')}
                  </div>
                  <div className="text-[10px] text-[#4b5563]">
                    Status: {r.screeningEnabled ? 'Call Screening ON' : 'Bypass (Direct Ring)'}
                  </div>
                </div>
              </div>
              <button
                onClick={() => deleteExecSec(r.id)}
                className="px-2 py-0.5 bg-[#fee2e2] border border-[#fca5a5] text-[#991b1b] text-[10px] cursor-pointer"
              >
                Del
              </button>
            </div>
          ))}

          <div className="p-2.5 bg-[#f3f7ec] border border-[#8dc63f] space-y-2">
            <div className="font-bold text-[#365314]">Assign Executive &amp; Secretary Pair</div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] text-[#4b5563]">Executive Extension</label>
                <select
                  value={esExec}
                  onChange={(e) => setEsExec(e.target.value)}
                  className="w-full px-2 py-1 bg-white border border-[#cbd5e1] font-mono"
                >
                  {extensions.map((e) => (
                    <option key={e.id} value={e.callno}>
                      {e.callno} — {e.displayName}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[10px] text-[#4b5563]">Secretary Extension(s)</label>
                <div className="flex flex-wrap gap-1 pt-0.5">
                  {extensions
                    .filter((e) => e.callno !== esExec)
                    .map((e) => {
                      const sel = esSecs.includes(e.callno);
                      return (
                        <button
                          key={e.id}
                          type="button"
                          onClick={() =>
                            setEsSecs((p) =>
                              p.includes(e.callno) ? p.filter((x) => x !== e.callno) : [...p, e.callno]
                            )
                          }
                          className={`px-1.5 py-0.5 font-mono text-[10px] border cursor-pointer ${
                            sel ? 'bg-[#8dc63f] text-white border-[#65a30d] font-bold' : 'bg-white border-[#cbd5e1]'
                          }`}
                        >
                          {e.callno}
                        </button>
                      );
                    })}
                </div>
              </div>
            </div>
            <button
              onClick={() => {
                if (esSecs.length === 0) return;
                upsertExecSec({ executiveExt: esExec, secretaryExts: esSecs, screeningEnabled: true });
                showToast(`Exec/Sec Ext ${esExec} → ${esSecs.join(', ')} diaktifkan.`);
              }}
              className="px-3 py-1 bg-[#8dc63f] hover:bg-[#7eb534] text-white font-semibold cursor-pointer"
            >
              + Save Exec/Secretary Pair
            </button>
          </div>
        </div>
      </WizardFrame>
    );
  }

  // === 7. UCD (UNIFORM CALL DISTRIBUTION) ===
  if (sub === 'ucd') {
    const queuedCount = activeCalls.filter((c) => c.status === 'queued').length;
    return (
      <WizardFrame
        title="Setup - Wizards - User Telephony - UCD (Uniform Call Distribution)"
        footer={
          <span className="text-[10px] text-[#4b5563]">
            Panggil nomor Queue (mis. 2000) dari IP Phone untuk menguji distribusi Round-Robin &amp; antrean MOH.
          </span>
        }
      >
        <div className="space-y-3 text-[11px]">
          <div className="p-2 bg-[#f3f7ec] border border-[#8dc63f] flex items-center justify-between">
            <span className="font-semibold text-[#365314]">
              Active Calls Waiting in UCD Queue: <strong className="font-mono">{queuedCount}</strong>
            </span>
            <span className="text-[10px] font-mono text-[#4b5563]">Dispatch Mode: Fair Round-Robin</span>
          </div>

          {ucdQueues.map((q) => (
            <div key={q.id} className="p-2.5 bg-[#f9fafb] border border-[#d1d5db] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="flex items-center gap-2 font-bold text-[#111827] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={q.enabled ?? true}
                    onChange={(e) => {
                      upsertUcdQueue({ ...q, enabled: e.target.checked });
                      showToast(`UCD Queue ${q.number} ${e.target.checked ? 'diaktifkan' : 'dinonaktifkan'}.`);
                    }}
                    className="accent-[#8dc63f]"
                  />
                  [{q.number}] {q.name}
                </label>
                <span className="text-[10px] font-mono text-[#4b5563]">
                  MOH: {q.musicOnHold ? 'Enabled' : 'Off'}
                </span>
              </div>

              <div>
                <div className="text-[10px] font-bold text-[#374151] mb-1">
                  UCD Agents (Klik tombol Login/Logout untuk simulasi kesiapan agen):
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                  {q.agents.map((ag) => {
                    const extObj = extensions.find((e) => e.callno === ag.ext);
                    return (
                      <div
                        key={ag.ext}
                        className="p-1.5 bg-white border border-[#cbd5e1] flex items-center justify-between"
                      >
                        <div>
                          <div className="font-mono font-bold text-[#111827]">Ext {ag.ext}</div>
                          <div className="text-[9.5px] text-[#6b7280]">{extObj?.displayName || 'UCD Agent'}</div>
                        </div>
                        <button
                          onClick={() => {
                            toggleUcdAgentLogin(q.id, ag.ext);
                            showToast(`Agent ${ag.ext} ${ag.loggedIn ? 'Logged Out' : 'Logged In'}.`);
                          }}
                          className={`px-2 py-0.5 text-[10px] font-bold cursor-pointer ${
                            ag.loggedIn
                              ? 'bg-[#dcfce7] text-[#166534] border border-[#86efac]'
                              : 'bg-[#fee2e2] text-[#991b1b] border border-[#fca5a5]'
                          }`}
                        >
                          {ag.loggedIn ? 'LOGGED IN' : 'LOGGED OUT'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          ))}
        </div>
      </WizardFrame>
    );
  }

  // === 8. ATTENDANT CONSOLE SETTINGS ===
  if (sub === 'attendant-cfg') {
    return (
      <WizardFrame
        title="Setup - Wizards - User Telephony - Attendant Console Routing"
        footer={
          <button
            onClick={() => showToast('Konfigurasi Attendant Console WBM tersimpan.')}
            className="px-3 py-1 bg-[#8dc63f] hover:bg-[#7eb534] text-white text-[11px] font-semibold cursor-pointer ml-auto"
          >
            Save Data
          </button>
        }
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[11px]">
          <div>
            <label className="block text-[10px] text-[#4b5563]">Primary Operator Extension</label>
            <input
              value={attendantSettings.operatorExt}
              onChange={(e) => updateAttendantSettings({ operatorExt: e.target.value })}
              className="w-full px-2 py-1 bg-white border border-[#cbd5e1] font-mono"
            />
          </div>
          <div>
            <label className="block text-[10px] text-[#4b5563]">On Busy Routing</label>
            <select
              value={attendantSettings.onBusy}
              onChange={(e) =>
                updateAttendantSettings({
                  onBusy: e.target.value as typeof attendantSettings.onBusy,
                })
              }
              className="w-full px-2 py-1 bg-white border border-[#cbd5e1]"
            >
              <option value="Queue">Hold in Attendant Queue</option>
              <option value="Voicemail">Redirect to UC Smart Voicemail</option>
              <option value="Forward">Forward to Fallback</option>
            </select>
          </div>
          <div>
            <label className="block text-[10px] text-[#4b5563]">Incorrect Dial Routing</label>
            <select
              value={attendantSettings.onIncorrectDial}
              onChange={(e) =>
                updateAttendantSettings({
                  onIncorrectDial: e.target.value as typeof attendantSettings.onIncorrectDial,
                })
              }
              className="w-full px-2 py-1 bg-white border border-[#cbd5e1]"
            >
              <option value="Attendant">Route to Attendant (1100)</option>
              <option value="Disconnect">Disconnect Immediately</option>
            </select>
          </div>
          <div>
            <label className="block text-[10px] text-[#4b5563]">On No Answer</label>
            <select
              value={attendantSettings.onNoAnswer}
              onChange={(e) =>
                updateAttendantSettings({
                  onNoAnswer: e.target.value as typeof attendantSettings.onNoAnswer,
                })
              }
              className="w-full px-2 py-1 bg-white border border-[#cbd5e1]"
            >
              <option value="Recall">Recall back to Attendant (12s)</option>
              <option value="Voicemail">Redirect to UC Smart Voicemail</option>
            </select>
          </div>
        </div>
      </WizardFrame>
    );
  }

  // === 9. STATION PROFILES (IMPORT / EXPORT) ===
  const handleExportCsv = () => {
    const csv = [
      'callno,profileName,cos',
      ...extensions.map((e) => `${e.callno},${e.profileName || 'Standard_User'},${e.cos}`),
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'unify_station_profiles.csv';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Station Profiles diekspor ke unify_station_profiles.csv.');
  };

  const handleImportCsv = () => {
    const lines = profileImportText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l && !l.toLowerCase().startsWith('callno'));
    const parsed = lines.map((ln) => {
      const [callno, profileName, cos] = ln.split(',').map((s) => s.trim());
      return {
        callno,
        profileName: profileName || 'Standard_User',
        cos: cos as ClassOfService | undefined,
      };
    });
    const count = importStationProfiles(parsed);
    showToast(`${count} profil ekstensi berhasil diterapkan dari CSV.`);
  };

  return (
    <WizardFrame
      title="Setup - Wizards - User Telephony - Station Profiles (Import / Export)"
      footer={
        <div className="flex items-center justify-between w-full">
          <button
            onClick={handleExportCsv}
            className="px-2.5 py-1 bg-[#e5e7eb] hover:bg-[#d1d5db] border border-[#9ca3af] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Export CSV
          </button>
          <button
            onClick={handleImportCsv}
            className="px-3 py-1 bg-[#8dc63f] hover:bg-[#7eb534] text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" /> Apply Bulk Import
          </button>
        </div>
      }
    >
      <div className="space-y-2.5 text-[11px]">
        <div className="overflow-x-auto border border-[#d1d5db]">
          <table className="w-full text-left">
            <thead className="bg-[#e5e7eb]">
              <tr>
                <th className="px-2 py-1">Ext</th>
                <th className="px-2 py-1">Display Name</th>
                <th className="px-2 py-1">Assigned Profile</th>
                <th className="px-2 py-1">COS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e5e7eb]">
              {extensions.map((e) => (
                <tr key={e.id} className="bg-white">
                  <td className="px-2 py-1 font-mono font-bold">{e.callno}</td>
                  <td className="px-2 py-1">{e.displayName}</td>
                  <td className="px-2 py-1 font-mono text-[#365314]">{e.profileName || 'Standard_User'}</td>
                  <td className="px-2 py-1">{e.cos}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div>
          <label className="block text-[10px] font-bold text-[#374151] mb-1">
            Bulk Import CSV (<span className="font-mono">callno,profileName,cos</span>):
          </label>
          <textarea
            rows={3}
            value={profileImportText}
            onChange={(e) => setProfileImportText(e.target.value)}
            className="w-full p-2 bg-white border border-[#cbd5e1] font-mono text-[10.5px]"
          />
        </div>
      </div>
    </WizardFrame>
  );
};
