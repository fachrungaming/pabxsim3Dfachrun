import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Compass,
  Cpu,
  Pause,
  Play,
  RotateCcw,
  X,
} from 'lucide-react';
import { TOUR_STEPS } from '../../data/tourCatalog';
import { UI_TEXT } from '../../data/i18n';
import { usePbxStore } from '../../store/usePbxStore';

type TourPace = 'slow' | 'normal' | 'fast';

const PACE_MS: Record<TourPace, number> = {
  slow: 18000,
  normal: 14000,
  fast: 9000,
};

export const WelcomeTourModal: React.FC = () => {
  const language = usePbxStore((s) => s.language);
  const showWelcomeModal = usePbxStore((s) => s.showWelcomeModal);
  const tourActive = usePbxStore((s) => s.tourActive);
  const tourStep = usePbxStore((s) => s.tourStep);

  const setShowWelcomeModal = usePbxStore((s) => s.setShowWelcomeModal);
  const startTour = usePbxStore((s) => s.startTour);
  const nextTourStep = usePbxStore((s) => s.nextTourStep);
  const prevTourStep = usePbxStore((s) => s.prevTourStep);
  const setTourStep = usePbxStore((s) => s.setTourStep);
  const endTour = usePbxStore((s) => s.endTour);

  const [paused, setPaused] = useState(false);
  const [pace, setPace] = useState<TourPace>('normal');
  const [elapsedMs, setElapsedMs] = useState(0);
  const elapsedRef = useRef(0);

  const t = UI_TEXT[language];
  const isLastStep = tourStep >= TOUR_STEPS.length - 1;
  const durationMs = PACE_MS[pace];

  // Reset elapsed dwell timer whenever step, active state, or pace changes
  useEffect(() => {
    elapsedRef.current = 0;
    setElapsedMs(0);
  }, [tourStep, tourActive, pace]);

  // Reset pause when entering tour mode fresh
  useEffect(() => {
    if (tourActive) {
      setPaused(false);
    }
  }, [tourActive]);

  // Calm unhurried automatic advance across each hardware stop
  useEffect(() => {
    if (!tourActive || showWelcomeModal || paused || isLastStep) return;

    const tickMs = 100;
    const id = window.setInterval(() => {
      const next = elapsedRef.current + tickMs;
      if (next >= durationMs) {
        elapsedRef.current = 0;
        setElapsedMs(0);
        nextTourStep();
      } else {
        elapsedRef.current = next;
        setElapsedMs(next);
      }
    }, tickMs);

    return () => window.clearInterval(id);
  }, [tourActive, showWelcomeModal, paused, isLastStep, durationMs, nextTourStep]);

  if (showWelcomeModal) {
    return (
      <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
        <div className="w-full max-w-lg rounded-2xl border border-slate-700 bg-slate-900 p-6 text-slate-100 shadow-2xl">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-semibold text-sky-400">
              <Cpu className="h-4 w-4" />
              <span>Unify OpenScape Business X8 · Airport Technology Lab</span>
            </div>
            <button
              type="button"
              onClick={() => setShowWelcomeModal(false)}
              className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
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
              ? 'Simulasi interaktif end-to-end pengoperasian sistem PABX Unify OpenScape Business X8: mulai dari pengkabelan fisik 3D, konfigurasi WBM (172.16.10.10), keypad IP Phone (1+0+3), Attendant Console, Web Billing (.xlsx), hingga Auto-Grader 10 Modul Praktikum.'
              : 'Interactive end-to-end 3D laboratory for Unify OpenScape Business X8 Hybrid IP-PABX: physical cabling, WBM (172.16.10.10), IP Phone (1+0+3), Attendant Console, Web Billing (.xlsx), and 10-module Auto-Grader.'}
          </p>

          <div className="mt-4 grid grid-cols-3 gap-2 border-y border-slate-800 py-3 text-center text-xs">
            <div>
              <div className="font-mono text-base font-bold text-sky-400 tabular-nums">20</div>
              <div className="text-[11px] text-slate-400">
                {language === 'id' ? 'Perhentian Tur 3D' : '3D Equipment Stops'}
              </div>
            </div>
            <div>
              <div className="font-mono text-base font-bold text-emerald-400 tabular-nums">10</div>
              <div className="text-[11px] text-slate-400">Modul + Auto-Grader</div>
            </div>
            <div>
              <div className="font-mono text-base font-bold text-amber-400 tabular-nums">100%</div>
              <div className="text-[11px] text-slate-400">Offline PWA Ready</div>
            </div>
          </div>

          <div className="mt-5 flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              onClick={startTour}
              className="flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-sky-500"
            >
              <Compass className="h-4 w-4" />
              <span>{t.welcomeStartTour}</span>
            </button>
            <button
              type="button"
              onClick={() => setShowWelcomeModal(false)}
              className="flex-1 whitespace-nowrap rounded-lg border border-slate-700 bg-slate-800 px-4 py-2.5 text-sm font-semibold text-slate-200 hover:bg-slate-700"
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
  const progressPct = isLastStep ? 100 : Math.min(100, (elapsedMs / durationMs) * 100);
  const remainingSec = Math.max(0, Math.ceil((durationMs - elapsedMs) / 1000));

  return (
    <div className="no-print fixed bottom-20 left-4 z-50 max-h-[72vh] w-[calc(100vw-2rem)] max-w-md overflow-y-auto rounded-xl border border-sky-500/40 bg-slate-900/95 p-4 text-slate-100 shadow-2xl">
      {/* Header Metadata & Close */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2 font-mono text-[11px] text-sky-400 tabular-nums">
          <Compass className="h-3.5 w-3.5 shrink-0" />
          <span>
            {language === 'id' ? 'TUR PERALATAN' : 'EQUIPMENT TOUR'} ·{' '}
            {String(tourStep + 1).padStart(2, '0')} / {TOUR_STEPS.length}
          </span>
        </div>
        <button
          type="button"
          onClick={endTour}
          className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
          aria-label="Tutup tur"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Dwell Progress Bar */}
      <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-slate-800">
        <div
          className={`h-full transition-[width] duration-100 ease-linear ${
            paused ? 'bg-amber-400' : isLastStep ? 'bg-emerald-400' : 'bg-sky-400'
          }`}
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Equipment Title & Technical Spec Line */}
      <h3 className="mt-2.5 text-sm font-semibold leading-snug text-white">
        {tourStep + 1}. {language === 'id' ? step.titleId : step.titleEn}
      </h3>
      <div className="mt-0.5 font-mono text-[11px] font-medium text-emerald-300 tabular-nums">
        {step.specLine}
      </div>

      {/* Educational Description */}
      <p className="mt-2 text-xs leading-relaxed text-slate-300">
        {language === 'id' ? step.bodyId : step.bodyEn}
      </p>
      <p className="mt-1.5 border-t border-slate-800 pt-1.5 text-[11px] leading-relaxed text-amber-300/95">
        {language === 'id' ? step.tipId : step.tipEn}
      </p>

      {/* Pacing & Direct Equipment Jump */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-2.5 text-[11px]">
        <span className="font-mono text-slate-400 tabular-nums">
          {isLastStep
            ? language === 'id'
              ? 'Perhentian terakhir tur'
              : 'Final tour stop'
            : paused
            ? language === 'id'
              ? 'Tur dijeda sementara'
              : 'Tour paused'
            : language === 'id'
            ? `Lanjut otomatis · ${remainingSec} dtk`
            : `Next stop in ${remainingSec}s`}
        </span>

        <div className="flex items-center gap-1">
          {(['slow', 'normal', 'fast'] as TourPace[]).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPace(p)}
              className={`whitespace-nowrap rounded border px-1.5 py-0.5 font-mono text-[10px] transition-colors ${
                pace === p
                  ? 'border-sky-500/60 bg-sky-600/30 text-sky-200'
                  : 'border-slate-700 bg-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              {p === 'slow'
                ? language === 'id'
                  ? 'Pelan 18d'
                  : 'Slow 18s'
                : p === 'normal'
                ? language === 'id'
                  ? 'Normal 14d'
                  : 'Normal 14s'
                : language === 'id'
                ? 'Cepat 9d'
                : 'Fast 9s'}
            </button>
          ))}
        </div>
      </div>

      {/* Equipment Jump Selector + Controls */}
      <div className="mt-2.5 flex items-center justify-between gap-1.5">
        <select
          aria-label={language === 'id' ? 'Pilih peralatan tur' : 'Select tour equipment'}
          value={tourStep}
          onChange={(e) => setTourStep(Number(e.target.value))}
          className="min-w-0 flex-1 rounded border border-slate-700 bg-slate-800 px-2 py-1 text-[11px] text-slate-200 focus:border-sky-500 focus:outline-none"
        >
          {TOUR_STEPS.map((st, idx) => (
            <option key={st.deviceId} value={idx} className="bg-slate-900 text-slate-100">
              {idx + 1}. {language === 'id' ? st.titleId : st.titleEn}
            </option>
          ))}
        </select>

        {!isLastStep ? (
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            className="flex shrink-0 items-center gap-1 whitespace-nowrap rounded border border-slate-700 bg-slate-800 px-2 py-1 text-[11px] font-medium text-slate-200 hover:bg-slate-700"
          >
            {paused ? <Play className="h-3 w-3 text-emerald-400" /> : <Pause className="h-3 w-3 text-amber-400" />}
            <span>{paused ? (language === 'id' ? 'Lanjut' : 'Resume') : language === 'id' ? 'Jeda' : 'Pause'}</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setTourStep(0)}
            className="flex shrink-0 items-center gap-1 whitespace-nowrap rounded border border-slate-700 bg-slate-800 px-2 py-1 text-[11px] font-medium text-slate-200 hover:bg-slate-700"
          >
            <RotateCcw className="h-3 w-3 text-sky-400" />
            <span>{language === 'id' ? 'Ulangi' : 'Restart'}</span>
          </button>
        )}
      </div>

      <div className="mt-2 flex items-center justify-between gap-2">
        <button
          type="button"
          disabled={tourStep === 0}
          onClick={prevTourStep}
          className="flex items-center gap-1 whitespace-nowrap rounded border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-200 hover:bg-slate-700 disabled:opacity-40"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>{language === 'id' ? 'Sebelumnya' : 'Prev'}</span>
        </button>

        <button
          type="button"
          onClick={() => (isLastStep ? endTour() : nextTourStep())}
          className="flex items-center gap-1 whitespace-nowrap rounded bg-sky-600 px-3 py-1 text-xs font-semibold text-white hover:bg-sky-500"
        >
          <span>
            {isLastStep
              ? language === 'id'
                ? 'Selesai Tur'
                : 'Finish Tour'
              : language === 'id'
              ? 'Perangkat Berikutnya'
              : 'Next Device'}
          </span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
};
