import React, { useState } from 'react';
import { Printer, X } from 'lucide-react';
import { LAB_MODULES } from '../../data/i18n';
import { isPhoneRegistered, usePbxStore } from '../../store/usePbxStore';

export const LabReportModal: React.FC = () => {
  const showReportModal = usePbxStore((s) => s.showReportModal);
  const setShowReportModal = usePbxStore((s) => s.setShowReportModal);
  const evaluations = usePbxStore((s) => s.evaluations);
  const evaluateModule = usePbxStore((s) => s.evaluateModule);
  const cables = usePbxStore((s) => s.cables);
  const extensions = usePbxStore((s) => s.extensions);
  const phones = usePbxStore((s) => s.phones);
  const power = usePbxStore((s) => s.power);
  const cdrRecords = usePbxStore((s) => s.cdrRecords);

  const [studentName, setStudentName] = useState('Taruna Elektronika Bandara');
  const [studentId, setStudentId] = useState('NIT-2026-001');
  const [instructor, setInstructor] = useState('Instruktur Telekomunikasi');

  if (!showReportModal) return null;

  const evaluateAll = () => {
    LAB_MODULES.forEach((m) => evaluateModule(m.id));
  };

  const avgScore = Math.round(
    LAB_MODULES.reduce((acc, m) => acc + (evaluations[m.id]?.score || 0), 0) / LAB_MODULES.length
  );

  const regCount = phones.filter((p) => isPhoneRegistered(p, { power, cables, extensions }).registered).length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 print:static print:bg-white print:p-0">
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-slate-700 bg-[#0F172A] text-slate-200 print:max-h-none print:border-0 print:bg-white print:text-slate-900">
        {/* Modal Header */}
        <div className="no-print flex items-center justify-between border-b border-slate-800 px-5 py-3">
          <div>
            <h2 className="text-base font-semibold text-white">Laporan Praktikum PABX-Sim 3D</h2>
            <p className="text-xs text-slate-400">Ringkasan evaluasi Auto-Grader & konfigurasi Unify OpenScape Business X8</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={evaluateAll}
              className="rounded border border-emerald-500/40 bg-emerald-600/20 px-3 py-1.5 text-xs font-medium text-emerald-300 hover:bg-emerald-600/30"
            >
              Nilai Semua Modul
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="flex items-center gap-1.5 rounded bg-sky-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-sky-500"
            >
              <Printer className="h-3.5 w-3.5" />
              Cetak / Simpan PDF
            </button>
            <button
              type="button"
              onClick={() => setShowReportModal(false)}
              className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Printable Report Body */}
        <div className="overflow-y-auto p-5 text-xs">
          <div className="border-b border-slate-800 pb-4 print:border-slate-300">
            <div className="text-sm font-bold text-white print:text-slate-900">
              LAPORAN HASIL PRAKTIKUM LABORATORIUM VIRTUAL 3D IP-PABX
            </div>
            <div className="mt-0.5 text-slate-400 print:text-slate-600">
              Sistem: Hybrid IP-PABX Unify OpenScape Business X8 (osbiz_v2_R7.1.0) · Tanggal: {new Date().toLocaleDateString('id-ID')}
            </div>

            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
              <div>
                <label className="text-[10px] text-slate-400 print:text-slate-600">Nama Taruna / Mahasiswa</label>
                <input
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  className="mt-0.5 w-full rounded border border-slate-700 bg-slate-900 px-2 py-1 text-xs text-white print:border-0 print:bg-transparent print:px-0 print:font-semibold print:text-slate-900"
                />
              </div>
              <div>
                <label className="text-[10px] text-slate-400 print:text-slate-600">NIT / NIM</label>
                <input
                  value={studentId}
                  onChange={(e) => setStudentId(e.target.value)}
                  className="mt-0.5 w-full rounded border border-slate-700 bg-slate-900 px-2 py-1 font-mono text-xs text-white print:border-0 print:bg-transparent print:px-0 print:font-semibold print:text-slate-900"
                />
              </div>
              <div>
                <label className="text-[10px] text-slate-400 print:text-slate-600">Instruktur / Dosen</label>
                <input
                  value={instructor}
                  onChange={(e) => setInstructor(e.target.value)}
                  className="mt-0.5 w-full rounded border border-slate-700 bg-slate-900 px-2 py-1 text-xs text-white print:border-0 print:bg-transparent print:px-0 print:font-semibold print:text-slate-900"
                />
              </div>
            </div>
          </div>

          {/* Summary KPI */}
          <div className="mt-4 grid grid-cols-4 gap-2">
            <div className="rounded border border-slate-800 bg-slate-900/60 p-2.5 print:border-slate-300 print:bg-slate-50">
              <div className="text-[10px] text-slate-400 print:text-slate-600">Rata-rata Nilai</div>
              <div className="font-mono text-lg font-bold tabular-nums text-emerald-400 print:text-slate-900">{avgScore}%</div>
            </div>
            <div className="rounded border border-slate-800 bg-slate-900/60 p-2.5 print:border-slate-300 print:bg-slate-50">
              <div className="text-[10px] text-slate-400 print:text-slate-600">Kabel Fisik Aktif</div>
              <div className="font-mono text-lg font-bold tabular-nums text-sky-400 print:text-slate-900">{cables.length}</div>
            </div>
            <div className="rounded border border-slate-800 bg-slate-900/60 p-2.5 print:border-slate-300 print:bg-slate-50">
              <div className="text-[10px] text-slate-400 print:text-slate-600">Station Registered</div>
              <div className="font-mono text-lg font-bold tabular-nums text-white print:text-slate-900">
                {regCount}/{phones.length}
              </div>
            </div>
            <div className="rounded border border-slate-800 bg-slate-900/60 p-2.5 print:border-slate-300 print:bg-slate-50">
              <div className="text-[10px] text-slate-400 print:text-slate-600">Tercatat di Billing CDR</div>
              <div className="font-mono text-lg font-bold tabular-nums text-amber-400 print:text-slate-900">{cdrRecords.length}</div>
            </div>
          </div>

          {/* Module Results Table */}
          <div className="mt-4 overflow-hidden rounded border border-slate-800 print:border-slate-300">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-900 text-slate-300 print:bg-slate-100 print:text-slate-700">
                <tr>
                  <th className="px-3 py-2">Modul</th>
                  <th className="px-3 py-2">Judul Praktikum</th>
                  <th className="px-3 py-2 text-right">Skor</th>
                  <th className="px-3 py-2 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 print:divide-slate-200">
                {LAB_MODULES.map((m) => {
                  const ev = evaluations[m.id];
                  return (
                    <tr key={m.id}>
                      <td className="px-3 py-2 font-mono font-semibold">{m.code}</td>
                      <td className="px-3 py-2">{m.titleId}</td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums">
                        {ev ? `${ev.score}/100` : 'Belum dinilai'}
                      </td>
                      <td className="px-3 py-2 text-right font-mono">
                        {ev ? (
                          <span className={ev.passed ? 'text-emerald-400 print:text-emerald-700' : 'text-amber-400 print:text-amber-700'}>
                            {ev.passed ? 'LULUS' : 'PROSES'}
                          </span>
                        ) : (
                          <span className="text-slate-500">-</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
