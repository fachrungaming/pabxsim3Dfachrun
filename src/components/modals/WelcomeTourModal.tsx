import React from 'react';
import { ArrowLeft, ArrowRight, Compass, Cpu, X } from 'lucide-react';
import { UI_TEXT } from '../../data/i18n';
import { usePbxStore } from '../../store/usePbxStore';
import type { CameraPresetId, RightPanelTab } from '../../types/pbx';

interface TourStepDef {
  titleId: string;
  titleEn: string;
  bodyId: string;
  bodyEn: string;
  camera: CameraPresetId;
  tab?: RightPanelTab;
}

const TOUR_STEPS: TourStepDef[] = [
  {
    titleId: '1. Ruang Laboratorium 3D Unify X8',
    titleEn: '1. Unify X8 3D Virtual Lab',
    bodyId: 'Klik perangkat apa saja di ruang 3D (3 PABX X8, 3 Switch, MDF, 3 PC Workstation, 6 Pesawat Aktif & 6 Pesawat Slot Baru) untuk memilihnya. Putar kamera dengan seret mouse, zoom dengan scroll, atau ganti preset kamera di dock bawah.',
    bodyEn: 'Click any hardware in the 3D room (3 PABX X8 racks, 3 Switches, MDF, 3 Workstations, 6 active + 6 new slot phones) to inspect it. Orbit with mouse drag, zoom with scroll, or switch camera presets in the bottom dock.',
    camera: 'isometric',
  },
  {
    titleId: '2. Sakelar Daya & Pengkabelan Fisik',
    titleEn: '2. Power Controls & Physical Cabling',
    bodyId: 'Gunakan sakelar daya di bilah atas untuk mematikan/menyalakan tiap grup perangkat, dan buka drawer Kabel di bawah untuk memasang/mencabut kabel UTP & tembaga MDF atau klik Auto-Wire.',
    bodyEn: 'Use the top bar power switches to toggle each device group, and open the bottom Cable drawer to manually patch UTP & MDF copper links or click Auto-Wire.',
    camera: 'pabx-rack',
  },
  {
    titleId: '3. Simulator WBM — OpenScape Business Assistant',
    titleEn: '3. WBM Simulator — OpenScape Business Assistant',
    bodyId: 'Di Tab WBM (https://172.16.10.10), login dengan akun Expert (@fachrunhdyt / fachrunhdyt) untuk mengelola RBAC, Ekstensi, Key Programming, Call Group, Pickup, Blacklist, dan Voice Gateway SIP Trunk.',
    bodyEn: 'In the WBM tab (https://172.16.10.10), sign in as Expert (@fachrunhdyt / fachrunhdyt) to configure RBAC, Extensions, Key Programming, Call/Pickup Groups, Blacklist, and SIP Trunk Voice Gateway.',
    camera: 'pc-maintenance',
    tab: 'wbm',
  },
  {
    titleId: '4. Emulator IP Phone CP 200/205 & Menu Admin 1+0+3',
    titleEn: '4. IP Phone CP 200/205 Emulator & 1+0+3 Admin Menu',
    bodyId: 'Di Tab IP Phone & Analog, tekan kombinasi 1+0+3 lalu password fachrunhdyt untuk mengatur IP statis 172.16.40.XX dan Gateway Server 172.16.10.10, lalu lakukan panggilan dengan nada Web Audio realistis.',
    bodyEn: 'In the IP Phone & Analog tab, trigger the 1+0+3 combo with password fachrunhdyt to set static IP 172.16.40.XX and Server Gateway 172.16.10.10, then place calls with procedural Web Audio tones.',
    camera: 'ip-phone',
    tab: 'phone',
  },
  {
    titleId: '5. Attendant Console & Web Billing System',
    titleEn: '5. Attendant Console & Web Billing System',
    bodyId: 'Operasikan panggilan di PC Operator (Hold/Consultation, Transfer, Recall, dan BLF live) lalu audit CDR dan ekspor Personal Summary Report (.xlsx / .csv) di PC Billing.',
    bodyEn: 'Operate calls on PC Operator (Hold/Consultation, Transfer, Recall, live BLF), then audit CDRs and export the Personal Summary Report (.xlsx / .csv) on PC Billing.',
    camera: 'pc-operator',
    tab: 'attendant',
  },
  {
    titleId: '6. 10 Modul Praktikum & Auto-Grader',
    titleEn: '6. 10 Lab Modules & Auto-Grader',
    bodyId: 'Buka Tab Modul & Grader untuk menjalankan praktikum terstruktur Modul 01–10, memeriksa jawaban secara otomatis, dan mencetak Laporan Praktikum di tombol Laporan.',
    bodyEn: 'Open Modules & Grader to complete Modules 01–10 with automated rubric grading, and generate a printable Lab Report from the top Report button.',
    camera: 'room-overview',
    tab: 'modules',
  },
];

export const WelcomeTourModal: React.FC = () => {
  const language = usePbxStore((s) => s.language);
  const showWelcomeModal = usePbxStore((s) => s.showWelcomeModal);
  const tourActive = usePbxStore((s) => s.tourActive);
  const tourStep = usePbxStore((s) => s.tourStep);

  const setShowWelcomeModal = usePbxStore((s) => s.setShowWelcomeModal);
  const startTour = usePbxStore((s) => s.startTour);
  const nextTourStep = usePbxStore((s) => s.nextTourStep);
  const prevTourStep = usePbxStore((s) => s.prevTourStep);
  const endTour = usePbxStore((s) => s.endTour);
  const setCameraPreset = usePbxStore((s) => s.setCameraPreset);
  const setActiveTab = usePbxStore((s) => s.setActiveTab);

  const t = UI_TEXT[language];

  const applyStepFocus = (idx: number) => {
    const st = TOUR_STEPS[idx];
    if (!st) return;
    setCameraPreset(st.camera);
    if (st.tab) setActiveTab(st.tab);
  };

  if (showWelcomeModal) {
    return (
      <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4">
        <div className="w-full max-w-lg rounded-2xl border border-slate-700 bg-[#0F172A] p-6 text-slate-100 shadow-2xl">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-medium text-sky-400">
              <Cpu className="h-4 w-4" />
              <span>Unify OpenScape Business X8 · Virtual 3D Lab</span>
            </div>
            <button
              type="button"
              onClick={() => setShowWelcomeModal(false)}
              className="rounded p-1 text-slate-400 hover:text-white"
              aria-label="Close welcome modal"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <h1 className="mt-3 text-xl font-bold tracking-tight text-white">
            PABX-Sim 3D — Laboratorium Virtual Hybrid IP-PABX
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-300">
            {language === 'id'
              ? 'Simulasi interaktif end-to-end pengoperasian sistem PABX Unify OpenScape Business X8: mulai dari perakitan kabel fisik 3D, konfigurasi WBM (172.16.10.10), keypad IP Phone CP 200/205 (1+0+3), Attendant Console, Web Billing (.xlsx), hingga Auto-Grader 10 Modul Praktikum.'
              : 'Interactive end-to-end 3D laboratory for Unify OpenScape Business X8 Hybrid IP-PABX: physical cabling, WBM (172.16.10.10), IP Phone CP 200/205 (1+0+3), Attendant Console, Web Billing (.xlsx), and 10-module Auto-Grader.'}
          </p>

          <div className="mt-4 grid grid-cols-3 gap-2 border-y border-slate-800 py-3 text-center text-xs">
            <div>
              <div className="font-mono text-base font-bold text-sky-400">22</div>
              <div className="text-[11px] text-slate-400">Perangkat 3D SLD</div>
            </div>
            <div>
              <div className="font-mono text-base font-bold text-emerald-400">10</div>
              <div className="text-[11px] text-slate-400">Modul + Auto-Grader</div>
            </div>
            <div>
              <div className="font-mono text-base font-bold text-amber-400">100%</div>
              <div className="text-[11px] text-slate-400">Offline PWA Ready</div>
            </div>
          </div>

          <div className="mt-5 flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              onClick={() => {
                startTour();
                applyStepFocus(0);
              }}
              className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-sky-500"
            >
              <Compass className="h-4 w-4" />
              <span>{t.welcomeStartTour}</span>
            </button>
            <button
              type="button"
              onClick={() => setShowWelcomeModal(false)}
              className="flex-1 rounded-lg border border-slate-700 bg-slate-900 px-4 py-2.5 text-sm font-medium text-slate-200 hover:bg-slate-800"
            >
              {t.welcomeExplore}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!tourActive) return null;

  const step = TOUR_STEPS[tourStep] || TOUR_STEPS[0];
  return (
    <div className="no-print fixed bottom-20 left-4 z-50 w-full max-w-sm rounded-xl border border-sky-500/60 bg-[#0F172A] p-4 text-slate-100 shadow-2xl">
      <div className="flex items-center justify-between">
        <span className="font-mono text-[11px] font-semibold text-sky-400">
          GUIDED TOUR · {tourStep + 1} / {TOUR_STEPS.length}
        </span>
        <button
          type="button"
          onClick={endTour}
          className="text-slate-400 hover:text-white"
          aria-label="Close tour"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      <h3 className="mt-1.5 text-sm font-semibold text-white">
        {language === 'id' ? step.titleId : step.titleEn}
      </h3>
      <p className="mt-1 text-xs leading-relaxed text-slate-300">
        {language === 'id' ? step.bodyId : step.bodyEn}
      </p>
      <div className="mt-3 flex items-center justify-between">
        <button
          type="button"
          disabled={tourStep === 0}
          onClick={() => {
            const prev = Math.max(0, tourStep - 1);
            prevTourStep();
            applyStepFocus(prev);
          }}
          className="flex items-center gap-1 rounded border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs text-slate-200 hover:bg-slate-800 disabled:opacity-40"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Prev
        </button>
        <button
          type="button"
          onClick={() => {
            if (tourStep >= TOUR_STEPS.length - 1) {
              endTour();
            } else {
              const next = tourStep + 1;
              nextTourStep();
              applyStepFocus(next);
            }
          }}
          className="flex items-center gap-1 rounded bg-sky-600 px-3 py-1 text-xs font-semibold text-white hover:bg-sky-500"
        >
          <span>{tourStep >= TOUR_STEPS.length - 1 ? 'Selesai' : 'Lanjut'}</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
};
