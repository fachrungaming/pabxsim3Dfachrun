import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Download,
  Play,
  RotateCcw,
  Wrench,
  XCircle,
} from 'lucide-react';
import { LAB_MODULES, UI_TEXT } from '../../data/i18n';
import { usePbxStore } from '../../store/usePbxStore';

export const ModulesGrader: React.FC = () => {
  const language = usePbxStore((s) => s.language);
  const activeModuleId = usePbxStore((s) => s.activeModuleId);
  const evaluations = usePbxStore((s) => s.evaluations);
  const activeFaultLabel = usePbxStore((s) => s.activeFaultLabel);

  const setActiveModuleId = usePbxStore((s) => s.setActiveModuleId);
  const evaluateModule = usePbxStore((s) => s.evaluateModule);
  const runModuleSolution = usePbxStore((s) => s.runModuleSolution);
  const injectMaintenanceFault = usePbxStore((s) => s.injectMaintenanceFault);
  const rebootPabx = usePbxStore((s) => s.rebootPabx);
  const exportConfigJson = usePbxStore((s) => s.exportConfigJson);

  const t = UI_TEXT[language];
  const currentModule = LAB_MODULES.find((m) => m.id === activeModuleId) || LAB_MODULES[0];
  const evalResult = evaluations[activeModuleId];

  const handleExportConfig = () => {
    const json = exportConfigJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `OpenScape_X8_Config_M${String(activeModuleId).padStart(2, '0')}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const completedCount = Object.values(evaluations).filter((e) => e.passed).length;

  return (
    <div className="flex h-full flex-col bg-[#0B1120] p-3 text-xs text-slate-200">
      {/* Module Strip */}
      <div className="mb-2 flex items-center justify-between">
        <span className="font-semibold text-white">
          {language === 'id' ? `Kurikulum Praktikum (${LAB_MODULES.length} Modul)` : `Lab Curriculum (${LAB_MODULES.length} Modules)`}
        </span>
        <span className="font-mono text-[11px] tabular-nums text-emerald-400">
          {language === 'id' ? 'Lulus' : 'Passed'}: {completedCount}/{LAB_MODULES.length}
        </span>
      </div>

      <div className="mb-3 grid grid-cols-5 gap-1">
        {LAB_MODULES.map((m) => {
          const ev = evaluations[m.id];
          const isActive = m.id === activeModuleId;
          const code = `M${String(m.id).padStart(2, '0')}`;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => setActiveModuleId(m.id)}
              className={`rounded border px-1.5 py-1.5 text-center font-mono text-[10.5px] font-medium transition-colors cursor-pointer ${
                isActive
                  ? 'border-sky-500 bg-sky-600/25 text-white'
                  : ev?.passed
                  ? 'border-emerald-500/40 bg-emerald-950/30 text-emerald-300'
                  : 'border-slate-800 bg-slate-900/70 text-slate-400 hover:border-slate-700 hover:text-slate-200'
              }`}
            >
              {code}
              {ev ? ` · ${ev.score}%` : ''}
            </button>
          );
        })}
      </div>

      {/* Selected Module Brief & Checklist */}
      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto">
        <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-3">
          <div className="text-[11px] font-semibold text-sky-400">{currentModule.code}</div>
          <h3 className="mt-0.5 text-sm font-semibold text-white">
            {language === 'id' ? currentModule.titleId : currentModule.titleEn}
          </h3>
          <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
            {language === 'id' ? currentModule.summaryId : currentModule.summaryEn}
          </p>

          <div className="mt-2.5 space-y-1.5 border-t border-slate-800 pt-2.5">
            <div className="text-[11px] font-semibold text-slate-300">
              {language === 'id' ? 'Langkah Kerja Praktikum:' : 'Lab Procedure Steps:'}
            </div>
            {(language === 'id' ? currentModule.stepsId : currentModule.stepsEn).map((st, idx) => (
              <div key={idx} className="flex gap-2 text-[11px] text-slate-300">
                <span className="font-mono text-sky-400">{idx + 1}.</span>
                <span>{st}</span>
              </div>
            ))}
          </div>
        </div>

        {/* SOP Pemeliharaan 03/SOP/IPABX/2024 Interactive Fault Injection Drill */}
        <div className="rounded-lg border border-amber-500/30 bg-amber-950/20 p-2.5 space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-amber-300">
              <Wrench className="h-3.5 w-3.5" />
              <span>Simulasi Gangguan (SOP 03/SOP/IPABX/2024)</span>
            </div>
          </div>
          {activeFaultLabel && (
            <div className="flex items-start gap-1.5 rounded bg-rose-950/60 border border-rose-500/40 px-2 py-1.5 text-[10.5px] text-rose-200">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5 text-rose-400" />
              <span>{activeFaultLabel}</span>
            </div>
          )}
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => injectMaintenanceFault('license')}
              className="rounded border border-amber-500/30 bg-slate-900/90 px-2 py-1.5 text-left text-[10.5px] text-amber-200 hover:bg-amber-950/50 cursor-pointer"
            >
              1. Cabut IP User License (1111)
            </button>
            <button
              type="button"
              onClick={() => injectMaintenanceFault('cos')}
              className="rounded border border-amber-500/30 bg-slate-900/90 px-2 py-1.5 text-left text-[10.5px] text-amber-200 hover:bg-amber-950/50 cursor-pointer"
            >
              2. Kunci COS ke Internal (1111)
            </button>
            <button
              type="button"
              onClick={() => injectMaintenanceFault('sip-cable')}
              className="rounded border border-amber-500/30 bg-slate-900/90 px-2 py-1.5 text-left text-[10.5px] text-amber-200 hover:bg-amber-950/50 cursor-pointer"
            >
              3. Putus Kabel SIP Trunk
            </button>
            <button
              type="button"
              onClick={() => injectMaintenanceFault('poe-switch')}
              className="rounded border border-amber-500/30 bg-slate-900/90 px-2 py-1.5 text-left text-[10.5px] text-amber-200 hover:bg-amber-950/50 cursor-pointer"
            >
              4. Matikan Switch PoE
            </button>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => evaluateModule(activeModuleId)}
            className="flex items-center justify-center gap-1.5 rounded bg-sky-600 px-3 py-2 text-xs font-semibold text-white hover:bg-sky-500 cursor-pointer"
          >
            <ClipboardCheck className="h-4 w-4" />
            {t.checkAnswers}
          </button>
          <button
            type="button"
            onClick={() => runModuleSolution(activeModuleId)}
            className="flex items-center justify-center gap-1.5 rounded border border-emerald-500/40 bg-emerald-600/20 px-3 py-2 text-xs font-semibold text-emerald-300 hover:bg-emerald-600/30 cursor-pointer"
          >
            <Play className="h-3.5 w-3.5" />
            {t.runSolution} {String(activeModuleId).padStart(2, '0')}
          </button>
        </div>

        {/* Auto-Grader Results */}
        {evalResult && (
          <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-3">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <span className="font-semibold text-white">Hasil Auto-Grader · {currentModule.code}</span>
              <span
                className={`font-mono text-sm font-bold tabular-nums ${
                  evalResult.passed ? 'text-emerald-400' : 'text-amber-400'
                }`}
              >
                {evalResult.score} / {evalResult.maxScore}
              </span>
            </div>
            <div className="mt-2 space-y-1.5">
              {evalResult.checks.map((c) => (
                <div key={c.id} className="flex items-start gap-2 rounded border border-slate-800/80 bg-slate-950/60 px-2.5 py-1.5">
                  {c.passed ? (
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                  ) : (
                    <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-400" />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="text-[11px] text-slate-200">
                      {language === 'id' ? c.labelId : c.labelEn}
                    </div>
                    <div className="font-mono text-[10px] text-slate-400">{c.detail}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* System Utilities: Reboot / Reset & Export Config */}
        <div className="flex gap-2 border-t border-slate-800 pt-2">
          <button
            type="button"
            onClick={rebootPabx}
            className="flex flex-1 items-center justify-center gap-1.5 rounded border border-rose-500/30 bg-rose-950/30 px-2.5 py-1.5 text-xs font-medium text-rose-300 hover:bg-rose-950/50 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            {t.rebootPabx}
          </button>
          <button
            type="button"
            onClick={handleExportConfig}
            className="flex flex-1 items-center justify-center gap-1.5 rounded border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            {t.exportConfig}
          </button>
        </div>
      </div>
    </div>
  );
};
