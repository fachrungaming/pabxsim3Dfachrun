import React, { useState } from 'react';
import { ExternalLink, FileText, PhoneCall, ShieldCheck, Wrench, X } from 'lucide-react';
import { usePbxStore } from '../../store/usePbxStore';

const SOP_PEMELIHARAAN_PDF = '/assets/aistudio/SOP_PEMELIHARAAN_PABX_088d6528.pdf';
const SOP_PENGOPERASIAN_PDF = '/assets/aistudio/SOP_PENGOPERASIAN_PABX_7b55acd9.pdf';

export const InfoModal: React.FC = () => {
  const showInfoModal = usePbxStore((s) => s.showInfoModal);
  const setShowInfoModal = usePbxStore((s) => s.setShowInfoModal);
  const [previewPdf, setPreviewPdf] = useState<string | null>(null);

  if (!showInfoModal) return null;

  return (
    <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-slate-700 bg-[#0F172A] text-xs text-slate-300">
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-3 shrink-0">
          <div>
            <h2 className="text-base font-semibold text-white">
              Referensi Teknis &amp; Dokumen SOP Resmi Unify OpenScape Business X8
            </h2>
            <p className="text-slate-400">
              Bandara Internasional Sultan Hasanuddin Makassar · SOP Pengoperasian &amp; SOP Pemeliharaan (03/SOP/IPABX/2024)
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setPreviewPdf(null);
              setShowInfoModal(false);
            }}
            className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="overflow-y-auto p-5 space-y-4">
          {/* Official Attached SOP PDF Documents */}
          <div>
            <h3 className="font-semibold text-sky-300 flex items-center gap-1.5">
              <FileText className="w-4 h-4" /> 1. Dokumen SOP Resmi (PDF Terlampir)
            </h3>
            <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div className="rounded border border-slate-800 bg-slate-900/90 p-2.5 space-y-2">
                <div className="font-semibold text-white">SOP Pengoperasian Sistem PABX</div>
                <div className="text-[11px] text-slate-400">
                  WBM (172.16.10.10), RBAC, Extension, Call Group, Pickup, Blacklist, SIP Trunk, IP Phone, Web Billing, &amp; Attendant Console (04/SOP/IPABX/2025).
                </div>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setPreviewPdf(previewPdf === SOP_PENGOPERASIAN_PDF ? null : SOP_PENGOPERASIAN_PDF)
                    }
                    className="px-2.5 py-1 rounded bg-sky-600 hover:bg-sky-500 text-white font-medium text-[11px] cursor-pointer"
                  >
                    {previewPdf === SOP_PENGOPERASIAN_PDF ? 'Tutup Pratinjau' : 'Baca di Aplikasi'}
                  </button>
                  <a
                    href={SOP_PENGOPERASIAN_PDF}
                    download="SOP_PENGOPERASIAN_PABX.pdf"
                    className="flex items-center gap-1 px-2.5 py-1 rounded border border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px]"
                  >
                    <ExternalLink className="w-3 h-3" /> Unduh PDF
                  </a>
                </div>
              </div>

              <div className="rounded border border-slate-800 bg-slate-900/90 p-2.5 space-y-2">
                <div className="font-semibold text-white">SOP Pemeliharaan PABX (03/SOP/IPABX/2024)</div>
                <div className="text-[11px] text-slate-400">
                  Troubleshooting gangguan outgoing (IP User License, COS, ICMP Ping 172.24.8.1), pesawat mati, &amp; alur eskalasi Contact Support.
                </div>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setPreviewPdf(previewPdf === SOP_PEMELIHARAAN_PDF ? null : SOP_PEMELIHARAAN_PDF)
                    }
                    className="px-2.5 py-1 rounded bg-amber-600 hover:bg-amber-500 text-white font-medium text-[11px] cursor-pointer"
                  >
                    {previewPdf === SOP_PEMELIHARAAN_PDF ? 'Tutup Pratinjau' : 'Baca di Aplikasi'}
                  </button>
                  <a
                    href={SOP_PEMELIHARAAN_PDF}
                    download="SOP_PEMELIHARAAN_PABX.pdf"
                    className="flex items-center gap-1 px-2.5 py-1 rounded border border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px]"
                  >
                    <ExternalLink className="w-3 h-3" /> Unduh PDF
                  </a>
                </div>
              </div>
            </div>

            {previewPdf && (
              <div className="mt-2.5 rounded border border-slate-700 overflow-hidden bg-slate-950">
                <iframe
                  src={previewPdf}
                  title="Pratinjau Dokumen SOP PABX"
                  className="w-full h-[360px] bg-white"
                />
              </div>
            )}
          </div>

          {/* Troubleshooting & Escalation SOP 03/2024 */}
          <div>
            <h3 className="font-semibold text-amber-300 flex items-center gap-1.5">
              <Wrench className="w-4 h-4" /> 2. Panduan Troubleshooting &amp; Eskalasi (SOP 03/SOP/IPABX/2024)
            </h3>
            <div className="mt-1.5 grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
              <div className="rounded border border-slate-800 bg-slate-900/90 p-2.5 space-y-1">
                <div className="font-semibold text-slate-200">Telepon Tidak Bisa Panggilan Keluar (Outgoing)</div>
                <div>1. Cek <strong>License Management → IP User</strong> (pastikan lisensi tercentang).</div>
                <div>2. Cek <strong>Setup → IP Telephones → COS</strong> (bukan Internal).</div>
                <div>3. Cek <strong>Expert mode → IP Diagnostic → Ping 172.24.8.1</strong> (SIP Trunk).</div>
              </div>
              <div className="rounded border border-slate-800 bg-slate-900/90 p-2.5 space-y-1">
                <div className="font-semibold text-slate-200">Alur Eskalasi &amp; Contact Support</div>
                <div>Identifikasi Masalah → Perbaikan Lokal → Hubungi Support → Remote → Onsite → Selesai.</div>
                <div className="pt-1 font-mono text-emerald-300 flex items-center gap-1">
                  <PhoneCall className="w-3 h-3" /> Contact Support: Slamet · 085865233627
                </div>
              </div>
            </div>
          </div>

          {/* Exact WBM RBAC Matrix (SOP Pengoperasian p. 7) */}
          <div>
            <h3 className="font-semibold text-emerald-300 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4" /> 3. Matriks Hak Akses RBAC WBM (SOP Halaman 7)
            </h3>
            <div className="mt-1.5 overflow-x-auto rounded border border-slate-800">
              <table className="w-full text-left text-[11px]">
                <thead className="bg-slate-900 text-slate-200">
                  <tr>
                    <th className="px-2.5 py-1.5">Role</th>
                    <th className="px-2.5 py-1.5">Hak Akses Resmi Unify OpenScape Business</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800 bg-slate-950/60">
                  <tr>
                    <td className="px-2.5 py-1.5 font-mono font-semibold text-slate-200">Basic</td>
                    <td className="px-2.5 py-1.5">Edit Display Name ekstensi &amp; melihat License Management (Read-Only).</td>
                  </tr>
                  <tr>
                    <td className="px-2.5 py-1.5 font-mono font-semibold text-sky-300">Enhanced</td>
                    <td className="px-2.5 py-1.5">+ Tambah/Edit/Hapus ekstensi, Key Programming, &amp; aktivasi IP User License.</td>
                  </tr>
                  <tr>
                    <td className="px-2.5 py-1.5 font-mono font-semibold text-amber-300">Advanced</td>
                    <td className="px-2.5 py-1.5">+ Data Backup SDHC, Call Group, Call Pickup, Blacklist, &amp; Service Center (Restart SIP Trunk).</td>
                  </tr>
                  <tr>
                    <td className="px-2.5 py-1.5 font-mono font-semibold text-emerald-300">Expert</td>
                    <td className="px-2.5 py-1.5">+ Manajemen Akun Administrators &amp; Expert mode (Voice Gateway MSN + IP Diagnostic Ping).</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* IP Addressing & Default Credentials */}
          <div>
            <h3 className="font-semibold text-sky-300">4. Alamat IP &amp; Kredensial Default</h3>
            <div className="mt-1.5 grid grid-cols-1 gap-1.5 font-mono text-[11px] sm:grid-cols-2">
              <div className="rounded border border-slate-800 bg-slate-900/90 p-2">WBM: https://172.16.10.10 (@fachrunhdyt / fachrunhdyt)</div>
              <div className="rounded border border-slate-800 bg-slate-900/90 p-2">Billing: https://172.16.30.15/pabx (@fachrunhdyt / fachrunhdyt)</div>
              <div className="rounded border border-slate-800 bg-slate-900/90 p-2">SIP Trunk Telkom: 172.24.8.1 (UDP 5060)</div>
              <div className="rounded border border-slate-800 bg-slate-900/90 p-2">IP Phone Admin: 1 + 0 + 3 · Pass: fachrunhdyt</div>
              <div className="rounded border border-slate-800 bg-slate-900/90 p-2">DID Range: 0411-360-5100 s.d. 5200</div>
              <div className="rounded border border-slate-800 bg-slate-900/90 p-2">Analog Trunk: 0411554231 (P1) – 0411556733 (P8)</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
