import React, { useMemo, useState } from 'react';
import * as XLSX from 'xlsx';
import {
  AlertTriangle,
  Download,
  FileSpreadsheet,
  FileText,
  Home,
  Info,
  LogOut,
  PhoneCall,
  Search,
  Settings,
} from 'lucide-react';
import {
  calculateSipTrunkCallBilling,
  findCablePath,
  isDevicePowered,
  usePbxStore,
} from '../../store/usePbxStore';
import type { CdrRecord } from '../../types/pbx';

type BillingSection = 'home' | 'calls-history' | 'personal-summary' | 'information';

export const BillingSystem: React.FC = () => {
  const power = usePbxStore((s) => s.power);
  const cables = usePbxStore((s) => s.cables);
  const billingLoggedIn = usePbxStore((s) => s.billingLoggedIn);
  const cdrRecords = usePbxStore((s) => s.cdrRecords);
  const activeCalls = usePbxStore((s) => s.activeCalls);
  const uptimeSeconds = usePbxStore((s) => s.uptimeSeconds);
  const setBillingLoggedIn = usePbxStore((s) => s.setBillingLoggedIn);
  const markBillingExported = usePbxStore((s) => s.markBillingExported);

  const [user, setUser] = useState('@fachrunhdyt');
  const [pass, setPass] = useState('fachrunhdyt');
  const [authErr, setAuthErr] = useState('');

  const setBillingActiveSection = usePbxStore((s) => s.setBillingActiveSection);
  const [section, setSectionState] = useState<BillingSection>('personal-summary');
  const setSection = (sec: BillingSection) => {
    setSectionState(sec);
    setBillingActiveSection(sec);
  };
  const [fromDate, setFromDate] = useState('2026-01-01');
  const [toDate, setToDate] = useState('2026-12-31');
  const [extFilter, setExtFilter] = useState('');
  const [searched, setSearched] = useState(true);
  const [exportNotice, setExportNotice] = useState('');
  const [detailRecord, setDetailRecord] = useState<CdrRecord | null>(null);

  const pcOn = isDevicePowered('pc-billing', power);
  const connected =
    pcOn &&
    isDevicePowered('pabx-dc', power) &&
    !!findCablePath('pc-billing', 'pabx-dc', cables, power);

  const filteredCdrs = useMemo(() => {
    if (!searched) return [];
    return cdrRecords.filter((r) => {
      const dateOk = r.dateIso >= fromDate && r.dateIso <= toDate;
      const extOk =
        !extFilter.trim() ||
        r.caller.includes(extFilter.trim()) ||
        r.callee.includes(extFilter.trim());
      return dateOk && extOk;
    });
  }, [cdrRecords, fromDate, toDate, extFilter, searched]);

  const totalDuration = filteredCdrs.reduce((acc, r) => acc + r.durationSec, 0);
  const totalCost = filteredCdrs.reduce((acc, r) => acc + r.costIdr, 0);

  const liveSipTrunkBills = useMemo(() => {
    // Re-evaluated each uptimeSeconds tick while SIP Trunk calls are active
    void uptimeSeconds;
    const now = Date.now();
    return activeCalls
      .filter((c) => c.originRoute === 'sip-trunk' && c.status === 'connected' && !!c.answeredAt)
      .map((c) => {
        const elapsedSec = Math.max(1, Math.round((now - (c.answeredAt || now)) / 1000));
        const billing = calculateSipTrunkCallBilling(c, elapsedSec);
        return {
          call: c,
          elapsedSec,
          ...billing,
        };
      });
  }, [activeCalls, uptimeSeconds]);

  if (!connected) {
    return (
      <div className="flex h-full flex-col items-center justify-center bg-[#f3f4f6] p-6 text-center text-[#1f2937]">
        <AlertTriangle className="h-9 w-9 text-[#d97706]" />
        <h3 className="mt-3 text-sm font-bold text-[#111827]">https://172.16.30.15/pabx Unreachable</h3>
        <p className="mt-1.5 max-w-xs text-xs text-[#4b5563]">
          {!pcOn
            ? 'PC Billing sedang mati (PC-ALL OFF).'
            : 'Hubungkan kabel ETH0 PC Billing ke Switch Bandara & pastikan PABX-DC menyala.'}
        </p>
      </div>
    );
  }

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (user.trim().toLowerCase() === '@fachrunhdyt' && pass === 'fachrunhdyt') {
      setBillingLoggedIn(true);
      setAuthErr('');
      setSection('personal-summary');
    } else {
      setAuthErr('Login gagal. Gunakan akun Billing: @fachrunhdyt / fachrunhdyt');
    }
  };

  const handleExportXlsx = () => {
    const rows = filteredCdrs.map((r, idx) => {
      const isPerSec = r.billingMode === 'Per Second' || (r.costIdr > 0 && r.callCategory !== 'Internal');
      return {
        No: idx + 1,
        Date: r.dateIso,
        Time: r.timestamp.split(' ')[1] || '',
        NoTrunk: r.callCategory === 'Internal' ? 'INT' : r.callCategory === 'Analog Trunk' ? 'ANA-01' : 'SIP-TRK',
        Extension: r.caller,
        CallerName: r.callerName,
        Destination: r.callee,
        DurationSec: r.durationSec,
        Category: r.callCategory,
        BillingMode: isPerSec ? 'Per Second' : 'Free',
        RatePerSecIDR: r.ratePerSecIdr ?? (isPerSec ? Math.round(r.costIdr / Math.max(1, r.durationSec)) : 0),
        Pulse: isPerSec ? r.durationSec : 0,
        TotalBillIDR: r.costIdr,
        Status: r.status,
      };
    });
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Personal Summary');
    XLSX.writeFile(wb, `PABX_Billing_Personal_Summary_${new Date().toISOString().slice(0, 10)}.xlsx`);
    markBillingExported();
    setExportNotice('Berhasil mengekspor file Excel (.xlsx) Personal Summary Report!');
  };

  const handleExportCsv = () => {
    const headers = [
      'No',
      'Date',
      'Time',
      'Extensions',
      'Destination',
      'DurationSec',
      'Category',
      'BillingMode',
      'TotalBillIDR',
      'Status',
    ];
    const csvLines = [
      headers.join(','),
      ...filteredCdrs.map((r, idx) =>
        [
          idx + 1,
          r.dateIso,
          r.timestamp.split(' ')[1] || '',
          r.caller,
          r.callee,
          r.durationSec,
          r.callCategory,
          r.billingMode || (r.costIdr > 0 ? 'Per Second' : 'Free'),
          r.costIdr,
          `"${r.status}"`,
        ].join(',')
      ),
    ];
    const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `PABX_Billing_Personal_Summary_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    markBillingExported();
    setExportNotice('Berhasil mengekspor file CSV (.csv) Personal Summary Report!');
  };

  return (
    <div className="flex h-full flex-col bg-[#f4f6f9] text-[#1f2937]">
      {/* Authentic Browser Bar */}
      <div className="px-2.5 py-1.5 bg-[#e6e9ed] border-b border-[#c5cbd3] flex items-center gap-2 shrink-0">
        <div className="flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-full bg-[#ff5f56]" />
          <span className="w-2.5 h-2.5 rounded-full bg-[#ffbd2e]" />
          <span className="w-2.5 h-2.5 rounded-full bg-[#27c93f]" />
        </div>
        <div className="flex-1 flex items-center gap-1.5 px-2 py-0.5 rounded bg-white border border-[#c5cbd3] text-[10.5px] font-mono text-[#374151] overflow-hidden">
          <span className="text-[#b91c1c] font-semibold shrink-0">Not secure</span>
          <span className="text-[#9ca3af]">|</span>
          <span className="truncate">https://172.16.30.15/pabx</span>
        </div>
      </div>

      {!billingLoggedIn ? (
        /* === AUTHENTIC BANDARA SULTAN HASANUDDIN BILLING LOGIN (SOP p. 40) === */
        <div className="flex-1 flex flex-col items-center justify-center bg-[#3e4a82] p-5 overflow-y-auto">
          <div className="text-center mb-4">
            <div className="text-base font-bold text-white tracking-tight">
              Bandara Sultan Hasanuddin Makassar
            </div>
            <div className="text-[11px] text-[#c7d2fe]">
              PABX Billing &amp; Call Accounting System
            </div>
          </div>

          <form
            onSubmit={handleLogin}
            className="w-full max-w-xs bg-white rounded-[3px] shadow-lg p-5 space-y-3 border border-[#cbd5e1]"
          >
            <div className="text-center text-xs text-[#4b5563] border-b border-[#e5e7eb] pb-2">
              Sign in to start your session
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[#374151] mb-1">Username</label>
              <input
                value={user}
                onChange={(e) => setUser(e.target.value)}
                placeholder="@fachrunhdyt"
                className="w-full px-2.5 py-1.5 text-xs font-mono border border-[#cbd5e1] rounded-[2px] text-[#111827] focus:outline-none focus:border-[#e14d43]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[#374151] mb-1">Password</label>
              <input
                type="password"
                value={pass}
                onChange={(e) => setPass(e.target.value)}
                placeholder="••••••••"
                className="w-full px-2.5 py-1.5 text-xs font-mono border border-[#cbd5e1] rounded-[2px] text-[#111827] focus:outline-none focus:border-[#e14d43]"
              />
            </div>

            {authErr && (
              <div className="p-2 bg-[#fee2e2] border border-[#fca5a5] text-[11px] text-[#991b1b]">
                {authErr}
              </div>
            )}

            <button
              type="submit"
              className="w-full py-2 bg-[#e14d43] hover:bg-[#c93e35] text-white text-xs font-bold rounded-[2px] cursor-pointer"
            >
              Sign In
            </button>

            <div className="text-[10.5px] text-[#6b7280] text-center pt-1">
              Billing Login: <span className="font-mono font-semibold text-[#111827]">@fachrunhdyt</span> /{' '}
              <span className="font-mono font-semibold text-[#111827]">fachrunhdyt</span>
            </div>
          </form>
        </div>
      ) : (
        /* === AUTHENTIC CORAL-RED + WHITE BILLING PORTAL (SOP pp. 41–42) === */
        <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
          {/* Coral-Red Header Bar (#e14d43) */}
          <div className="bg-[#e14d43] text-white px-3 py-1.5 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2">
              <span className="text-xs font-extrabold tracking-tight">PABX Billing</span>
              <span className="text-[10px] text-white/85 hidden sm:inline">
                Bandara Sultan Hasanuddin Makassar
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[10.5px] font-mono">@fachrunhdyt</span>
              <button
                type="button"
                onClick={() => setBillingLoggedIn(false)}
                className="flex items-center gap-1 px-2 py-0.5 bg-black/20 hover:bg-black/35 rounded-[2px] text-[10.5px] font-semibold cursor-pointer"
              >
                <LogOut className="w-3 h-3" /> Logout
              </button>
            </div>
          </div>

          <div className="flex-1 flex flex-col sm:flex-row min-h-0 overflow-hidden">
            {/* Left Sidebar: MAIN NAVIGATION */}
            <aside className="sm:w-[142px] shrink-0 bg-white border-b sm:border-b-0 sm:border-r border-[#d1d5db] p-1.5 space-y-0.5 text-[11px]">
              <div className="px-2 py-1 text-[9.5px] font-bold text-[#6b7280] uppercase tracking-wider">
                MAIN NAVIGATION
              </div>
              {(
                [
                  { id: 'home', label: 'Home', icon: Home },
                  { id: 'calls-history', label: 'Calls History', icon: PhoneCall },
                  { id: 'personal-summary', label: 'Personal Summary', icon: FileText },
                  { id: 'information', label: 'Information', icon: Info },
                ] as const
              ).map((nav) => {
                const Icon = nav.icon;
                const active = section === nav.id;
                return (
                  <button
                    key={nav.id}
                    type="button"
                    onClick={() => setSection(nav.id)}
                    className={`w-full text-left px-2 py-1.5 rounded-[2px] flex items-center gap-1.5 cursor-pointer ${
                      active
                        ? 'bg-[#e14d43] text-white font-semibold'
                        : 'text-[#374151] hover:bg-[#f3f4f6]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{nav.label}</span>
                  </button>
                );
              })}
              <div className="px-2 pt-2 text-[9.5px] text-[#9ca3af] flex items-center gap-1">
                <Settings className="w-3 h-3" /> Utility: Auto-CDR
              </div>
            </aside>

            {/* Right White Content Pane */}
            <div className="flex-1 flex flex-col min-h-0 overflow-y-auto p-2.5 space-y-2.5 text-xs">
              {section === 'home' && (
                <div className="space-y-2.5">
                  <div className="bg-white border border-[#d1d5db] p-3 rounded-[2px]">
                    <div className="text-xs font-bold text-[#111827] border-b border-[#e5e7eb] pb-1.5 mb-2">
                      Dashboard Summary — Bandara Sultan Hasanuddin
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <div className="p-2 bg-[#fef2f2] border border-[#fecaca] rounded-[2px]">
                        <div className="text-[10px] text-[#991b1b]">Total Calls (CDR)</div>
                        <div className="font-mono text-base font-bold tabular-nums text-[#7f1d1d]">
                          {cdrRecords.length}
                        </div>
                      </div>
                      <div className="p-2 bg-[#eff6ff] border border-[#bfdbfe] rounded-[2px]">
                        <div className="text-[10px] text-[#1e40af]">Total Duration</div>
                        <div className="font-mono text-base font-bold tabular-nums text-[#1e3a8a]">
                          {totalDuration}s
                        </div>
                      </div>
                      <div className="p-2 bg-[#f0fdf4] border border-[#bbf7d0] rounded-[2px]">
                        <div className="text-[10px] text-[#166534]">Total Billing</div>
                        <div className="font-mono text-sm font-bold tabular-nums text-[#14532d]">
                          Rp {totalCost.toLocaleString('id-ID')}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {section === 'information' && (
                <div className="bg-white border border-[#d1d5db] p-3 rounded-[2px] space-y-2 text-[11px]">
                  <div className="font-bold text-[#111827]">Informasi Sistem Billing PABX</div>
                  <p className="text-[#4b5563]">
                    Server Billing (<span className="font-mono">172.16.30.15</span>) menerima Call Detail Record (CDR) secara real-time dari Unify OpenScape Business X8 (<span className="font-mono">172.16.10.10</span>) untuk panggilan Internal, Lokal, Nasional, Internasional, DID Masuk, dan Analog Trunk.
                  </p>
                  <div className="bg-[#f8fafc] border border-[#e2e8f0] p-2 rounded-[2px] text-[10.5px] text-[#334155]">
                    <div className="font-bold text-[#0f172a] mb-1">Tarif Billing SIP Trunk (Per Second):</div>
                    <ul className="list-disc pl-4 space-y-0.5 font-mono text-[10px]">
                      <li>Local / Incoming DID via SIP Trunk: Rp 20 / detik</li>
                      <li>National via SIP Trunk: Rp 40 / detik</li>
                      <li>International via SIP Trunk: Rp 142 / detik</li>
                      <li>Internal Ekstensi PABX: Rp 0 (Gratis)</li>
                    </ul>
                  </div>
                </div>
              )}

              {(section === 'personal-summary' || section === 'calls-history') && (
                <>
                  {/* Filter Bar matching SOP p. 42 PERSONAL (EXT) SUMMARY REPORT */}
                  <div className="bg-white border border-[#d1d5db] border-t-2 border-t-[#e14d43] p-2.5 rounded-[2px]">
                    <div className="font-bold text-[#111827] text-[11.5px] mb-2">
                      {section === 'calls-history'
                        ? 'CALLS HISTORY (LIVE CDR LOG)'
                        : 'PERSONAL (EXT) SUMMARY REPORT'}
                    </div>

                    <div className="grid grid-cols-3 gap-1.5">
                      <div>
                        <label className="text-[10px] font-semibold text-[#4b5563]">From Date</label>
                        <input
                          type="date"
                          value={fromDate}
                          onChange={(e) => setFromDate(e.target.value)}
                          className="mt-0.5 w-full rounded-[2px] border border-[#cbd5e1] bg-white px-1.5 py-1 font-mono text-[10.5px] text-[#111827]"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-semibold text-[#4b5563]">To Date</label>
                        <input
                          type="date"
                          value={toDate}
                          onChange={(e) => setToDate(e.target.value)}
                          className="mt-0.5 w-full rounded-[2px] border border-[#cbd5e1] bg-white px-1.5 py-1 font-mono text-[10.5px] text-[#111827]"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-semibold text-[#4b5563]">Extensions</label>
                        <input
                          placeholder="All Ext"
                          value={extFilter}
                          onChange={(e) => setExtFilter(e.target.value)}
                          className="mt-0.5 w-full rounded-[2px] border border-[#cbd5e1] bg-white px-2 py-1 font-mono text-[10.5px] text-[#111827]"
                        />
                      </div>
                    </div>

                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setSearched(true)}
                        className="flex items-center gap-1 rounded-[2px] bg-[#2563eb] hover:bg-[#1d4ed8] px-2.5 py-1 text-[11px] font-semibold text-white cursor-pointer"
                      >
                        <Search className="h-3 w-3" /> Search Data
                      </button>
                      <button
                        type="button"
                        onClick={handleExportXlsx}
                        className="flex items-center gap-1 rounded-[2px] bg-[#16a34a] hover:bg-[#15803d] px-2.5 py-1 text-[11px] font-semibold text-white cursor-pointer"
                      >
                        <FileSpreadsheet className="h-3 w-3" /> Export Data (.xlsx)
                      </button>
                      <button
                        type="button"
                        onClick={handleExportCsv}
                        className="flex items-center gap-1 rounded-[2px] border border-[#cbd5e1] bg-[#f3f4f6] hover:bg-[#e5e7eb] px-2 py-1 text-[11px] font-semibold text-[#374151] cursor-pointer"
                      >
                        <Download className="h-3 w-3" /> CSV
                      </button>
                    </div>

                    {exportNotice && (
                      <div className="mt-2 px-2 py-1 bg-[#dcfce7] border border-[#86efac] text-[10.5px] text-[#166534] font-medium">
                        {exportNotice}
                      </div>
                    )}
                  </div>

                  {/* Live Active SIP Trunk Per-Second Billing Ticker */}
                  {liveSipTrunkBills.length > 0 && (
                    <div className="bg-[#ecfdf5] border border-[#6ee7b7] p-2 rounded-[2px] space-y-1">
                      <div className="text-[10.5px] font-bold text-[#065f46] flex items-center justify-between">
                        <span>LIVE SIP TRUNK BILLING (PER SECOND)</span>
                        <span className="font-mono text-[10px]">{liveSipTrunkBills.length} panggilan aktif</span>
                      </div>
                      {liveSipTrunkBills.map((b) => (
                        <div
                          key={b.call.id}
                          className="flex items-center justify-between font-mono text-[10.5px] bg-white px-2 py-1 rounded-[2px] border border-[#a7f3d0]"
                        >
                          <span className="text-[#111827] font-semibold truncate">
                            {b.call.callerNumber} → {b.call.connectedExtension || b.call.calleeNumber} ({b.callCategory})
                          </span>
                          <span className="text-[#047857] font-bold shrink-0 ml-2">
                            {b.elapsedSec}s × Rp {b.ratePerSecIdr}/dtk = Rp {b.costIdr.toLocaleString('id-ID')}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* CDR Table matching SOP p. 41 Columns */}
                  <div className="bg-white border border-[#d1d5db] rounded-[2px] overflow-x-auto flex-1">
                    <table className="w-full text-left text-[10.5px] tabular-nums">
                      <thead className="bg-[#f3f4f6] text-[#374151] border-b border-[#d1d5db]">
                        <tr>
                          <th className="px-1.5 py-1.5">No</th>
                          <th className="px-1.5 py-1.5">Date / Time</th>
                          <th className="px-1.5 py-1.5">Ext → Dest</th>
                          <th className="px-1.5 py-1.5 text-right">Dur</th>
                          <th className="px-1.5 py-1.5 text-right">Total Bill</th>
                          <th className="px-1.5 py-1.5 text-center">Act</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#e5e7eb]">
                        {filteredCdrs.map((r, idx) => (
                          <tr key={r.id} className="hover:bg-[#f9fafb]">
                            <td className="px-1.5 py-1.5 font-mono text-[#6b7280]">{idx + 1}</td>
                            <td className="px-1.5 py-1.5 font-mono text-[10px] whitespace-nowrap text-[#374151]">
                              <div>{r.dateIso}</div>
                              <div className="text-[#6b7280]">{r.timestamp.split(' ')[1]}</div>
                            </td>
                            <td className="px-1.5 py-1.5">
                              <div className="font-mono font-semibold text-[#111827]">
                                {r.caller} → {r.callee}
                              </div>
                              <div className="text-[9.5px]">
                                <span className="text-[#4b5563]">{r.callCategory}</span> ·{' '}
                                <span
                                  className={
                                    r.status === 'Answered'
                                      ? 'text-[#15803d] font-semibold'
                                      : 'text-[#dc2626] font-semibold'
                                  }
                                >
                                  {r.status}
                                </span>
                                {(r.billingMode === 'Per Second' || r.costIdr > 0) && (
                                  <span className="ml-1 text-[#0369a1] font-mono">
                                    · {r.ratePerSecIdr ?? Math.round(r.costIdr / Math.max(1, r.durationSec))}/dtk
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="px-1.5 py-1.5 text-right font-mono">{r.durationSec}s</td>
                            <td className="px-1.5 py-1.5 text-right font-mono font-semibold text-[#15803d]">
                              Rp {r.costIdr.toLocaleString('id-ID')}
                            </td>
                            <td className="px-1.5 py-1.5 text-center">
                              <button
                                type="button"
                                onClick={() => setDetailRecord(r)}
                                className="px-1.5 py-0.5 bg-[#16a34a] hover:bg-[#15803d] text-white text-[9.5px] font-semibold rounded-[2px] cursor-pointer"
                              >
                                Detail
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Inline CDR Detail Box */}
                  {detailRecord && (
                    <div className="bg-[#f9fafb] border border-[#16a34a] p-2 rounded-[2px] text-[10.5px] flex items-center justify-between gap-2">
                      <div>
                        <span className="font-bold text-[#111827]">Detail CDR:</span>{' '}
                        <span className="font-mono">
                          {detailRecord.caller} ({detailRecord.callerName}) → {detailRecord.callee} ({detailRecord.calleeName})
                        </span>{' '}
                        · Status: <strong>{detailRecord.status}</strong> · Mode:{' '}
                        <strong>
                          {detailRecord.billingMode === 'Per Second' || detailRecord.costIdr > 0
                            ? `Per-Second (${detailRecord.durationSec} dtk × Rp ${
                                detailRecord.ratePerSecIdr ??
                                Math.round(detailRecord.costIdr / Math.max(1, detailRecord.durationSec))
                              }/dtk)`
                            : 'Free (Internal/No Charge)'}
                        </strong>
                      </div>
                      <button
                        type="button"
                        onClick={() => setDetailRecord(null)}
                        className="px-2 py-0.5 bg-white border border-[#cbd5e1] text-[10px] font-semibold cursor-pointer"
                      >
                        Close
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
