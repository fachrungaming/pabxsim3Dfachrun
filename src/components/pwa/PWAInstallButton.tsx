import React, { useState } from 'react';
import { Download, WifiOff } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="flex items-center gap-1 whitespace-nowrap rounded bg-sky-600 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-sky-500"
      >
        <Download className="h-3.5 w-3.5" />
        <span>Install PWA</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="flex items-center gap-1 whitespace-nowrap rounded border border-slate-700 bg-slate-800 px-2 py-1 text-[11px] font-medium text-slate-200 hover:bg-slate-700"
        >
          <Download className="h-3 w-3" />
          <span>Install iOS</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
            <div className="w-full max-w-sm rounded-xl border border-slate-700 bg-slate-900 p-5 text-slate-100">
              <h3 className="text-sm font-semibold text-white">Install PABX-Sim 3D di iPhone / iPad</h3>
              <p className="mt-2 text-xs leading-relaxed text-slate-300">
                1. Ketuk tombol <strong>Share</strong> di bilah alat Safari.<br />
                2. Gulir ke bawah lalu pilih <strong>Add to Home Screen</strong>.
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-4 w-full rounded bg-slate-800 py-2 text-xs font-medium text-white hover:bg-slate-700"
              >
                Tutup
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 flex items-center gap-2 rounded-lg border border-amber-500/40 bg-amber-950 px-3 py-1.5 text-xs font-medium text-amber-200">
      <WifiOff className="h-3.5 w-3.5 text-amber-400" />
      <span>Offline Mode — Simulasi Lab 3D berjalan lokal (PWA)</span>
    </div>
  );
};
