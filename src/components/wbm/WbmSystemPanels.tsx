import React, { useRef, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Cloud,
  Cpu,
  Download,
  HardDrive,
  KeyRound,
  Network,
  RefreshCw,
  RotateCcw,
  Trash2,
  Upload,
  Voicemail,
} from 'lucide-react';
import { findCablePath, isDevicePowered, usePbxStore } from '../../store/usePbxStore';

export type WbmSystemPanelType =
  | 'basic-install'
  | 'uc-smart'
  | 'unified-dir'
  | 'cloud-services'
  | 'backup'
  | 'license'
  | 'networking'
  | 'hw-status';

interface Props {
  panel: WbmSystemPanelType;
  isEnhanced: boolean;
  isAdvanced: boolean;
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

export const WbmSystemPanels: React.FC<Props> = ({
  panel,
  isEnhanced,
  showToast,
}) => {
  const power = usePbxStore((s) => s.power);
  const cables = usePbxStore((s) => s.cables);
  const extensions = usePbxStore((s) => s.extensions);
  const basicInstall = usePbxStore((s) => s.basicInstall);
  const ucSmart = usePbxStore((s) => s.ucSmart);
  const phonebook = usePbxStore((s) => s.phonebook);
  const cloudServices = usePbxStore((s) => s.cloudServices);
  const licenseQuota = usePbxStore((s) => s.licenseQuota);
  const lastBackupTimestamp = usePbxStore((s) => s.lastBackupTimestamp);
  const backupSnapshots = usePbxStore((s) => s.backupSnapshots);
  const multiNodeSyncStatus = usePbxStore((s) => s.multiNodeSyncStatus);
  const updateBasicInstall = usePbxStore((s) => s.updateBasicInstall);
  const clearSystemErrorLogs = usePbxStore((s) => s.clearSystemErrorLogs);
  const updateUcSmart = usePbxStore((s) => s.updateUcSmart);
  const addPhonebookEntry = usePbxStore((s) => s.addPhonebookEntry);
  const deletePhonebookEntry = usePbxStore((s) => s.deletePhonebookEntry);
  const updateCloudServices = usePbxStore((s) => s.updateCloudServices);
  const setExtensionLicense = usePbxStore((s) => s.setExtensionLicense);
  const activateLicenseQuota = usePbxStore((s) => s.activateLicenseQuota);
  const runDataBackup = usePbxStore((s) => s.runDataBackup);
  const restoreBackupSnapshot = usePbxStore((s) => s.restoreBackupSnapshot);
  const importBackupJson = usePbxStore((s) => s.importBackupJson);
  const forceMultiNodeSync = usePbxStore((s) => s.forceMultiNodeSync);
  const restartSipTrunk = usePbxStore((s) => s.restartSipTrunk);

  const [basicTab, setBasicTab] = useState<'initial' | 'basic' | 'net' | 'errors'>('initial');
  const [dirName, setDirName] = useState('');
  const [dirNum, setDirNum] = useState('');
  const [dirDept, setDirDept] = useState('Terminal Ops');
  const [backupLabel, setBackupLabel] = useState('');
  const [lacInput, setLacInput] = useState('OSBIZ-UPG-IP10');
  const [lacQty, setLacQty] = useState(5);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // === 1. SETUP -> BASIC INSTALLATION ===
  if (panel === 'basic-install') {
    return (
      <WizardFrame
        title="Setup - Basic Installation & System Parameters"
        footer={
          <span className="text-[10px] text-[#4b5563]">
            Node Role: <strong>{basicInstall.nodeRole}</strong> (Node ID {basicInstall.nodeId}) · Prefix Luar: {basicInstall.dialOutPrefix}
          </span>
        }
      >
        <div className="space-y-2.5 text-[11px]">
          <div className="flex flex-wrap border-b border-[#cbd5e1] gap-0.5">
            {(
              [
                { id: 'initial', label: 'Initial Installation' },
                { id: 'basic', label: 'Basic Installation' },
                { id: 'net', label: 'Networking Config' },
                { id: 'errors', label: `Error Management (${basicInstall.errorLogs.length})` },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                onClick={() => setBasicTab(t.id)}
                className={`px-2.5 py-1 font-semibold border-t border-x rounded-t-[2px] cursor-pointer ${
                  basicTab === t.id
                    ? 'bg-white text-[#111827] border-[#cbd5e1]'
                    : 'bg-[#f3f4f6] text-[#6b7280] border-transparent'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {basicTab === 'initial' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[10px] text-[#4b5563]">System IP Address</label>
                <input
                  value={basicInstall.systemIp}
                  onChange={(e) => updateBasicInstall({ systemIp: e.target.value })}
                  className="w-full px-2 py-1 bg-white border border-[#cbd5e1] font-mono"
                />
              </div>
              <div>
                <label className="block text-[10px] text-[#4b5563]">Country Localization</label>
                <input
                  value={basicInstall.country}
                  onChange={(e) => updateBasicInstall({ country: e.target.value })}
                  className="w-full px-2 py-1 bg-white border border-[#cbd5e1]"
                />
              </div>
              <div>
                <label className="block text-[10px] text-[#4b5563]">DHCP Pool Range</label>
                <input
                  value={`${basicInstall.dhcpRangeStart} - ${basicInstall.dhcpRangeEnd}`}
                  readOnly
                  className="w-full px-2 py-1 bg-[#f3f4f6] border border-[#cbd5e1] font-mono"
                />
              </div>
              <div className="flex items-end pb-1">
                <label className="flex items-center gap-1.5 font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={basicInstall.dhcpEnabled}
                    onChange={(e) => updateBasicInstall({ dhcpEnabled: e.target.checked })}
                  />
                  Enable Internal DHCP Server for IP Phones
                </label>
              </div>
            </div>
          )}

          {basicTab === 'basic' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[10px] text-[#4b5563]">External Dial Prefix (DOD)</label>
                <input
                  value={basicInstall.dialOutPrefix}
                  onChange={(e) => updateBasicInstall({ dialOutPrefix: e.target.value })}
                  className="w-full px-2 py-1 bg-white border border-[#cbd5e1] font-mono"
                />
              </div>
              <div>
                <label className="block text-[10px] text-[#4b5563]">Master Node IP</label>
                <input
                  value={basicInstall.masterIp}
                  onChange={(e) => updateBasicInstall({ masterIp: e.target.value })}
                  className="w-full px-2 py-1 bg-white border border-[#cbd5e1] font-mono"
                />
              </div>
            </div>
          )}

          {basicTab === 'net' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[10px] text-[#4b5563]">Networking Node Role</label>
                <select
                  value={basicInstall.nodeRole}
                  onChange={(e) => updateBasicInstall({ nodeRole: e.target.value as 'Master' | 'Slave' })}
                  className="w-full px-2 py-1 bg-white border border-[#cbd5e1]"
                >
                  <option value="Slave">Slave (DC Baru · 172.16.10.10)</option>
                  <option value="Master">Master (Terminal Existing · 172.16.20.11)</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] text-[#4b5563]">Node ID</label>
                <input
                  type="number"
                  value={basicInstall.nodeId}
                  onChange={(e) => updateBasicInstall({ nodeId: Number(e.target.value) })}
                  className="w-full px-2 py-1 bg-white border border-[#cbd5e1] font-mono"
                />
              </div>
            </div>
          )}

          {basicTab === 'errors' && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-1.5 font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={basicInstall.tracesEnabled}
                    onChange={(e) => updateBasicInstall({ tracesEnabled: e.target.checked })}
                  />
                  Enable SIP / Telephony System Traces
                </label>
                <button
                  onClick={() => {
                    clearSystemErrorLogs();
                    showToast('Log Error Management dibersihkan.');
                  }}
                  className="px-2 py-0.5 bg-[#fee2e2] border border-[#fca5a5] text-[#991b1b] text-[10px] cursor-pointer"
                >
                  Clear Logs
                </button>
              </div>
              <div className="bg-[#111827] text-[#d1fae5] font-mono text-[10px] p-2 rounded-[2px] max-h-44 overflow-y-auto space-y-1">
                {basicInstall.errorLogs.length === 0 ? (
                  <div className="text-[#9ca3af]">No system error records.</div>
                ) : (
                  basicInstall.errorLogs.map((log) => (
                    <div key={log.id} className="border-b border-[#374151] pb-1 last:border-0">
                      <span className="text-[#9ca3af]">[{log.timestamp}]</span>{' '}
                      <span
                        className={
                          log.level === 'ERROR'
                            ? 'text-[#f87171] font-bold'
                            : log.level === 'WARN'
                            ? 'text-[#fbbf24] font-bold'
                            : 'text-[#4ade80]'
                        }
                      >
                        {log.level}:
                      </span>{' '}
                      {log.message}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </WizardFrame>
    );
  }

  // === 2. SETUP -> UC SMART ===
  if (panel === 'uc-smart') {
    return (
      <WizardFrame
        title="Setup - UC Smart (Voicemail, Greeting & Call Recording)"
        footer={
          <span className="text-[10px] text-[#4b5563]">
            Panggilan yang dialihkan ke &quot;Voicemail&quot; oleh Call Forwarding akan tersimpan pada Voicemail Inbox di bawah.
          </span>
        }
      >
        <div className="space-y-3 text-[11px]">
          <div className="p-2.5 bg-[#f9fafb] border border-[#d1d5db] space-y-2">
            <div className="flex flex-wrap gap-4">
              <label className="flex items-center gap-1.5 font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={ucSmart.voicemailEnabled}
                  onChange={(e) => updateUcSmart({ voicemailEnabled: e.target.checked })}
                />
                Enable UC Smart Voicemail Box
              </label>
              <label className="flex items-center gap-1.5 font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={ucSmart.recordingEnabled}
                  onChange={(e) => updateUcSmart({ recordingEnabled: e.target.checked })}
                />
                Enable Automatic Call Recording
              </label>
            </div>
            <div>
              <label className="block text-[10px] text-[#4b5563]">System Voicemail Greeting Text</label>
              <input
                value={ucSmart.greetingText}
                onChange={(e) => updateUcSmart({ greetingText: e.target.value })}
                className="w-full px-2 py-1 bg-white border border-[#cbd5e1]"
              />
            </div>
          </div>

          <div>
            <div className="font-bold text-[#111827] mb-1 flex items-center gap-1.5">
              <Voicemail className="w-3.5 h-3.5 text-[#65a30d]" /> Voicemail Inbox ({ucSmart.messages.length})
            </div>
            <div className="border border-[#d1d5db] divide-y divide-[#e5e7eb]">
              {ucSmart.messages.length === 0 ? (
                <div className="p-3 text-center text-[#6b7280]">Belum ada pesan Voicemail masuk.</div>
              ) : (
                ucSmart.messages.map((vm) => (
                  <div key={vm.id} className="p-2 bg-white flex items-center justify-between gap-2">
                    <div>
                      <div className="font-semibold text-[#111827]">
                        Box Ext {vm.forExt} ← {vm.fromNumber}
                      </div>
                      <div className="text-[10px] text-[#4b5563]">
                        {vm.timestamp} · {vm.durationSec}s · {vm.note}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </WizardFrame>
    );
  }

  // === 3. SETUP -> UNIFIED DIRECTORY ===
  if (panel === 'unified-dir') {
    return (
      <WizardFrame
        title="Setup - Unified Directory (Synced with Attendant Console Phonebook)"
        footer={
          <span className="text-[10px] text-[#4b5563]">
            Perubahan di Unified Directory langsung tersinkron ke Phonebook PC Operator.
          </span>
        }
      >
        <div className="space-y-3 text-[11px]">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-1.5 p-2 bg-[#f3f7ec] border border-[#8dc63f]">
            <input
              value={dirName}
              onChange={(e) => setDirName(e.target.value)}
              placeholder="Nama Kontak"
              className="px-2 py-1 bg-white border border-[#cbd5e1]"
            />
            <input
              value={dirNum}
              onChange={(e) => setDirNum(e.target.value)}
              placeholder="Nomor / Ext"
              className="px-2 py-1 bg-white border border-[#cbd5e1] font-mono"
            />
            <input
              value={dirDept}
              onChange={(e) => setDirDept(e.target.value)}
              placeholder="Departemen"
              className="px-2 py-1 bg-white border border-[#cbd5e1]"
            />
            <button
              onClick={() => {
                if (!dirName.trim() || !dirNum.trim()) return;
                addPhonebookEntry({ name: dirName.trim(), number: dirNum.trim(), department: dirDept.trim() || 'Umum' });
                setDirName('');
                setDirNum('');
                showToast('Entri ditambahkan ke Unified Directory & Phonebook Operator.');
              }}
              className="px-3 py-1 bg-[#8dc63f] hover:bg-[#7eb534] text-white font-semibold cursor-pointer"
            >
              + Add Entry
            </button>
          </div>

          <div className="border border-[#d1d5db] divide-y divide-[#e5e7eb] max-h-60 overflow-y-auto">
            {phonebook.map((pb) => (
              <div key={pb.id} className="px-2.5 py-1.5 bg-white flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <BookOpen className="w-3.5 h-3.5 text-[#65a30d]" />
                  <div>
                    <div className="font-semibold text-[#111827]">{pb.name}</div>
                    <div className="text-[10px] font-mono text-[#4b5563]">
                      {pb.number} · {pb.department}
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => deletePhonebookEntry(pb.id)}
                  className="px-1.5 py-0.5 bg-[#fee2e2] text-[#991b1b] border border-[#fca5a5] text-[10px] cursor-pointer"
                >
                  <Trash2 className="w-3 h-3 inline" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </WizardFrame>
    );
  }

  // === 4. SETUP -> CLOUD SERVICES & MORE DATA ===
  if (panel === 'cloud-services') {
    const items: { key: keyof typeof cloudServices; label: string; desc: string }[] = [
      { key: 'ucSmart', label: 'UC Smart', desc: 'Unified Communications Smart Server & Voicemail' },
      { key: 'appLauncher', label: 'Application Launcher', desc: 'Desktop CTI & CRM Screen-Pop Connector' },
      { key: 'cstaConnector', label: 'CSTA Connector', desc: 'Computer-Supported Telecommunications Applications XML' },
      { key: 'openDirectory', label: 'OpenDirectory Service', desc: 'LDAP / Corporate Phonebook Synchronization' },
      { key: 'ucSuiteXmpp', label: 'UC Suite / XMPP Presence', desc: 'Instant Messaging & Presence Status Federation' },
      { key: 'gateView', label: 'Gate View', desc: 'Airport Gate / Door Intercom Video Integration' },
      { key: 'webCollaboration', label: 'Web Collaboration', desc: 'Browser-based Screen Sharing & Audio Conferencing' },
    ];
    return (
      <WizardFrame
        title="Setup - Cloud Services & More Data (Applications)"
        footer={
          <span className="text-[10px] text-[#4b5563]">
            Status toggle di sini langsung tercermin pada ubin &quot;Applications&quot; di Home Dashboard WBM.
          </span>
        }
      >
        <div className="space-y-1.5 text-[11px]">
          {items.map((it) => (
            <label
              key={it.key}
              className="p-2 bg-[#f9fafb] border border-[#d1d5db] flex items-center justify-between gap-2 cursor-pointer hover:bg-[#f3f7ec]"
            >
              <div className="flex items-center gap-2">
                <Cloud className="w-3.5 h-3.5 text-[#65a30d]" />
                <div>
                  <div className="font-bold text-[#111827]">{it.label}</div>
                  <div className="text-[10px] text-[#4b5563]">{it.desc}</div>
                </div>
              </div>
              <input
                type="checkbox"
                checked={cloudServices[it.key]}
                onChange={(e) => {
                  updateCloudServices({ [it.key]: e.target.checked });
                  showToast(`${it.label} ${e.target.checked ? 'diaktifkan' : 'dinonaktifkan'}.`);
                }}
                className="w-4 h-4 accent-[#8dc63f] cursor-pointer"
              />
            </label>
          ))}
        </div>
      </WizardFrame>
    );
  }

  // === 5. DATA BACKUP & RESTORE ===
  if (panel === 'backup') {
    const handleBackupDownload = () => {
      const res = runDataBackup(backupLabel);
      showToast(res.msg);
      if (res.ok && res.snapshotJson) {
        const blob = new Blob([res.snapshotJson], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `osbiz_x8_backup_${Date.now()}.json`;
        a.click();
        URL.revokeObjectURL(url);
        setBackupLabel('');
      }
    };

    const handleUploadRestore = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const res = importBackupJson(String(reader.result || ''));
        showToast(res.msg);
      };
      reader.readAsText(file);
      e.target.value = '';
    };

    return (
      <WizardFrame
        title="Data Backup - SDHC Card Configuration Backup & Restore"
        footer={
          <div className="flex items-center justify-between w-full gap-2">
            <button
              onClick={() => fileInputRef.current?.click()}
              className="px-2.5 py-1 bg-[#e5e7eb] hover:bg-[#d1d5db] border border-[#9ca3af] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" /> Restore from JSON File
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,.bak"
              onChange={handleUploadRestore}
              className="hidden"
            />
            <button
              onClick={handleBackupDownload}
              className="px-3 py-1 bg-[#8dc63f] hover:bg-[#7eb534] text-white text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <HardDrive className="w-3.5 h-3.5" /> Backup &amp; Download (.json)
            </button>
          </div>
        }
      >
        <div className="space-y-3 text-[11px]">
          <div className="p-2.5 bg-[#f9fafb] border border-[#d1d5db] grid grid-cols-2 gap-2">
            <div>
              <div className="text-[10px] text-[#6b7280]">SDHC Media Status</div>
              <div className="font-bold text-[#15803d] flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> Mounted &amp; Healthy (32 GB)
              </div>
            </div>
            <div>
              <div className="text-[10px] text-[#6b7280]">Last Successful Backup</div>
              <div className="font-mono font-bold text-[#111827]">{lastBackupTimestamp}</div>
            </div>
          </div>

          <div className="flex gap-1.5">
            <input
              value={backupLabel}
              onChange={(e) => setBackupLabel(e.target.value)}
              placeholder="Label Snapshot (opsional, mis. Pre-Maintenance)"
              className="flex-1 px-2 py-1 bg-white border border-[#cbd5e1]"
            />
            <button
              onClick={() => {
                const res = runDataBackup(backupLabel);
                showToast(res.msg);
                setBackupLabel('');
              }}
              className="px-3 py-1 bg-[#32363c] hover:bg-[#1f2226] text-white font-semibold cursor-pointer"
            >
              Save Snapshot Only
            </button>
          </div>

          <div>
            <div className="font-bold text-[#111827] mb-1">
              SDHC Saved Snapshots ({backupSnapshots.length})
            </div>
            <div className="border border-[#d1d5db] divide-y divide-[#e5e7eb]">
              {backupSnapshots.length === 0 ? (
                <div className="p-3 text-center text-[#6b7280]">
                  Belum ada snapshot di sesi ini. Klik &quot;Backup &amp; Download&quot; atau &quot;Save Snapshot Only&quot;.
                </div>
              ) : (
                backupSnapshots.map((snap) => (
                  <div key={snap.id} className="p-2 bg-white flex items-center justify-between gap-2">
                    <div>
                      <div className="font-bold text-[#111827]">{snap.label}</div>
                      <div className="text-[10px] font-mono text-[#4b5563]">
                        {snap.timestamp} · {snap.extensions.length} Ext · osbiz_v2_R7.1.0
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => {
                          const blob = new Blob([JSON.stringify(snap, null, 2)], { type: 'application/json' });
                          const url = URL.createObjectURL(blob);
                          const a = document.createElement('a');
                          a.href = url;
                          a.download = `${snap.id}.json`;
                          a.click();
                          URL.revokeObjectURL(url);
                        }}
                        className="px-2 py-0.5 bg-[#f3f4f6] border border-[#cbd5e1] text-[10px] inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Download className="w-3 h-3" />
                      </button>
                      <button
                        onClick={() => {
                          const res = restoreBackupSnapshot(snap.id);
                          showToast(res.msg);
                        }}
                        className="px-2 py-0.5 bg-[#8dc63f] hover:bg-[#7eb534] text-white text-[10px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" /> Restore
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </WizardFrame>
    );
  }

  // === 6. LICENSE MANAGEMENT (QUOTA POOL + ACTIVATION) ===
  if (panel === 'license') {
    const ipExts = extensions.filter((e) => e.type === 'System Client' || e.type === 'SIP Client');
    const usedIp = ipExts.filter((e) => e.ipUserLicensed).length;
    const pct = Math.min(100, Math.round((usedIp / Math.max(1, licenseQuota.maxIpUserLicenses)) * 100));

    return (
      <WizardFrame
        title="License Management - License Quota Pool & IP User Allocation"
        footer={
          <>
            <span className="text-[10px] text-[#4b5563]">
              IP User Quota Used: <strong>{usedIp}/{licenseQuota.maxIpUserLicenses}</strong>
              {!isEnhanced && ' · (Mode Basic: Read-Only)'}
            </span>
            <span className="text-[10px] font-mono text-[#15803d]">LAC: {licenseQuota.lacKey}</span>
          </>
        }
      >
        <div className="space-y-2.5 text-[11px]">
          <div className="p-2.5 bg-[#f9fafb] border border-[#d1d5db] space-y-2">
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="p-1.5 bg-white border border-[#e5e7eb]">
                <div className="text-[9.5px] text-[#6b7280]">IP User Pool</div>
                <div className="font-mono font-bold text-[#111827]">
                  {usedIp} / {licenseQuota.maxIpUserLicenses}
                </div>
              </div>
              <div className="p-1.5 bg-white border border-[#e5e7eb]">
                <div className="text-[9.5px] text-[#6b7280]">UC Smart Pool</div>
                <div className="font-mono font-bold text-[#15803d]">{licenseQuota.maxUcSmartLicenses}</div>
              </div>
              <div className="p-1.5 bg-white border border-[#e5e7eb]">
                <div className="text-[9.5px] text-[#6b7280]">Locking ID</div>
                <div className="font-mono font-bold text-[#0369a1] text-[10px]">{licenseQuota.lockingId}</div>
              </div>
            </div>
            <div className="h-2 bg-[#e5e7eb] rounded overflow-hidden">
              <div
                className={`h-full ${pct >= 100 ? 'bg-[#ef4444]' : 'bg-[#8dc63f]'}`}
                style={{ width: `${pct}%` }}
              />
            </div>

            {isEnhanced && (
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <KeyRound className="w-3.5 h-3.5 text-[#65a30d]" />
                <input
                  value={lacInput}
                  onChange={(e) => setLacInput(e.target.value)}
                  placeholder="License Activation Code"
                  className="flex-1 min-w-[120px] px-2 py-0.5 bg-white border border-[#cbd5e1] font-mono text-[10.5px]"
                />
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={lacQty}
                  onChange={(e) => setLacQty(Number(e.target.value))}
                  className="w-14 px-1.5 py-0.5 bg-white border border-[#cbd5e1] font-mono text-[10.5px]"
                />
                <button
                  onClick={() => {
                    const res = activateLicenseQuota(lacQty, lacInput);
                    showToast(res.msg);
                  }}
                  className="px-2.5 py-0.5 bg-[#8dc63f] hover:bg-[#7eb534] text-white font-semibold text-[10.5px] cursor-pointer"
                >
                  + Activate Quota
                </button>
              </div>
            )}
          </div>

          <div className="overflow-x-auto border border-[#d1d5db]">
            <table className="w-full text-[11px] text-left tabular-nums">
              <thead className="bg-[#e5e7eb] text-[#1f2937]">
                <tr>
                  <th className="px-2 py-1.5">Callno</th>
                  <th className="px-2 py-1.5">Subscriber Name</th>
                  <th className="px-2 py-1.5">Station Type</th>
                  <th className="px-2 py-1.5 text-center">IP User License</th>
                  <th className="px-2 py-1.5 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e5e7eb]">
                {ipExts.map((ext) => (
                  <tr key={ext.id} className="bg-white hover:bg-[#f9fafb]">
                    <td className="px-2 py-1.5 font-mono font-bold">{ext.callno}</td>
                    <td className="px-2 py-1.5">{ext.displayName}</td>
                    <td className="px-2 py-1.5 text-[#4b5563]">{ext.type}</td>
                    <td className="px-2 py-1.5 text-center">
                      <input
                        type="checkbox"
                        disabled={!isEnhanced}
                        checked={ext.ipUserLicensed}
                        onChange={(e) => {
                          const res = setExtensionLicense(ext.id, e.target.checked);
                          showToast(res.msg);
                        }}
                        className="w-3.5 h-3.5 accent-[#8dc63f] cursor-pointer disabled:cursor-not-allowed"
                      />
                    </td>
                    <td className="px-2 py-1.5 text-center">
                      <span
                        className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[2px] text-[10px] font-semibold ${
                          ext.ipUserLicensed
                            ? 'bg-[#dcfce7] text-[#166534]'
                            : 'bg-[#fee2e2] text-[#991b1b]'
                        }`}
                      >
                        <span
                          className={`w-2 h-2 rounded-full ${
                            ext.ipUserLicensed ? 'bg-[#22c55e]' : 'bg-[#ef4444]'
                          }`}
                        />
                        {ext.ipUserLicensed ? 'Licensed' : 'Unlicensed'}
                      </span>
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

  // === 7. NETWORKING (3-NODE SYNC + FORCE SYNC) ===
  if (panel === 'networking') {
    return (
      <WizardFrame
        title="Networking - Multi-Node OpenScape Business X8 Synchronization"
        footer={
          <>
            <span className="text-[10px] text-[#4b5563]">
              Sync State:{' '}
              <strong
                className={
                  multiNodeSyncStatus === 'Data in sync' ? 'text-[#15803d]' : 'text-[#d97706]'
                }
              >
                {multiNodeSyncStatus}
              </strong>
            </span>
            <button
              onClick={() => {
                const res = forceMultiNodeSync();
                showToast(res.msg);
              }}
              className="px-3 py-1 bg-[#8dc63f] hover:bg-[#7eb534] text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
            >
              <RefreshCw className="w-3 h-3" /> Force Multi-Node Sync
            </button>
          </>
        }
      >
        <div className="space-y-2 text-[11px]">
          {[
            {
              id: 'pabx-ex',
              name: 'Node 1 — PABX Unify Terminal Existing (MASTER)',
              ip: 'LAN 172.16.20.11/24 · WAN 172.24.8.2/30',
              link: !!findCablePath('pabx-ex', 'pabx-dc', cables, power),
            },
            {
              id: 'pabx-dc',
              name: 'Node 2 — PABX Unify Terminal Selatan & Utama (SLAVE / WBM Host)',
              ip: 'LAN 172.16.10.10/24',
              link: isDevicePowered('pabx-dc', power),
            },
            {
              id: 'pabx-cab',
              name: 'Node 3 — PABX Unify Kantor Cabang (SLAVE / Hybrid UP0)',
              ip: 'LAN 172.16.20.12/24 · MDF Analog/UP0',
              link: !!findCablePath('pabx-cab', 'pabx-dc', cables, power),
            },
          ].map((node) => (
            <div
              key={node.id}
              className="p-2.5 bg-[#f9fafb] border border-[#d1d5db] flex items-center justify-between gap-2"
            >
              <div className="flex items-center gap-2">
                <Network className="w-4 h-4 text-[#4b5563] shrink-0" />
                <div>
                  <div className="font-bold text-[#111827]">{node.name}</div>
                  <div className="text-[10px] font-mono text-[#4b5563]">{node.ip}</div>
                </div>
              </div>
              <span
                className={`px-2 py-0.5 font-mono text-[10px] font-bold ${
                  node.link && multiNodeSyncStatus === 'Data in sync'
                    ? 'bg-[#dcfce7] text-[#166534]'
                    : node.link
                    ? 'bg-[#fef3c7] text-[#92400e]'
                    : 'bg-[#fee2e2] text-[#991b1b]'
                }`}
              >
                {!node.link ? 'OFFLINE' : multiNodeSyncStatus === 'Data in sync' ? 'DATA IN SYNC' : 'OUT OF SYNC'}
              </span>
            </div>
          ))}
        </div>
      </WizardFrame>
    );
  }

  // === 8. SERVICE CENTER -> HW STATUS TAB ===
  const hwBoards = [
    { slot: 'Slot 0', board: 'OSBiz X8 Mainboard (OCCB)', status: isDevicePowered('pabx-dc', power) ? 'Active / OK' : 'OFF', temp: '41°C' },
    { slot: 'Slot 1', board: 'SLMA / UP0 Hybrid Line Card (PABX-CAB)', status: isDevicePowered('pabx-cab', power) ? 'Active / OK' : 'OFF', temp: '38°C' },
    { slot: 'Slot 2', board: 'LAN / WAN Gigabit Interface', status: findCablePath('pabx-dc', 'sw-bandara', cables, power) ? 'Link UP 1Gbps' : 'No Link', temp: '36°C' },
    { slot: 'Media', board: 'SDHC System Card 32GB (osbiz_v2_R7.1.0)', status: 'Mounted / Healthy', temp: '33°C' },
  ];

  return (
    <div className="space-y-2 text-[11px]">
      <div className="overflow-x-auto border border-[#d1d5db]">
        <table className="w-full text-[10.5px] text-left">
          <thead className="bg-[#e5e7eb]">
            <tr>
              <th className="px-2 py-1">Slot</th>
              <th className="px-2 py-1">Hardware Module</th>
              <th className="px-2 py-1">Temp</th>
              <th className="px-2 py-1">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#e5e7eb]">
            {hwBoards.map((hw) => (
              <tr key={hw.slot} className="bg-white">
                <td className="px-2 py-1 font-mono font-bold flex items-center gap-1">
                  <Cpu className="w-3 h-3 text-[#65a30d]" /> {hw.slot}
                </td>
                <td className="px-2 py-1">{hw.board}</td>
                <td className="px-2 py-1 font-mono text-[#4b5563]">{hw.temp}</td>
                <td className="px-2 py-1">
                  <span
                    className={`px-1.5 py-0.5 rounded-[2px] font-semibold ${
                      hw.status.includes('OK') || hw.status.includes('UP') || hw.status.includes('Healthy')
                        ? 'bg-[#dcfce7] text-[#166534]'
                        : 'bg-[#fee2e2] text-[#991b1b]'
                    }`}
                  >
                    {hw.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <button
        onClick={() => {
          restartSipTrunk(true);
          showToast('Hardware board diagnostic check selesai — semua modul normal.');
        }}
        className="px-2.5 py-1 bg-[#e5e7eb] hover:bg-[#d1d5db] border border-[#9ca3af] text-[10.5px] font-semibold cursor-pointer"
      >
        Run HW Self-Test
      </button>
    </div>
  );
};
