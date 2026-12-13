import React from 'react';
import {
  Compass,
  FileText,
  Glasses,
  Info,
  Maximize2,
  PanelRightClose,
  PanelRightOpen,
  Power,
  Tag,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { HARDWARE_DEVICES } from '../../data/hardwareCatalog';
import { LAB_MODULES, UI_TEXT } from '../../data/i18n';
import {
  findCablePath,
  isPhoneRegistered,
  isSipTrunkLinkOperational,
  usePbxStore,
} from '../../store/usePbxStore';
import type { PowerGroupId } from '../../types/pbx';
import { PWAInstallButton } from '../pwa/PWAInstallButton';

const POWER_GROUPS: PowerGroupId[] = [
  'SIP-TRUNK',
  'PABX-EX',
  'PABX-DC',
  'PABX-CAB',
  'SW-ALL',
  'PC-ALL',
  'PHONE-ALL',
];

export const TopNavBar: React.FC = () => {
  const language = usePbxStore((s) => s.language);
  const activeModuleId = usePbxStore((s) => s.activeModuleId);
  const selectedDeviceId = usePbxStore((s) => s.selectedDeviceId);
  const power = usePbxStore((s) => s.power);
  const cables = usePbxStore((s) => s.cables);
  const extensions = usePbxStore((s) => s.extensions);
  const phones = usePbxStore((s) => s.phones);
  const sipTrunk = usePbxStore((s) => s.sipTrunk);
  const show3dLabels = usePbxStore((s) => s.show3dLabels);
  const vrMode = usePbxStore((s) => s.vrMode);
  const showRightPanel = usePbxStore((s) => s.showRightPanel);
  const audioMuted = usePbxStore((s) => s.audioMuted);
  const tourActive = usePbxStore((s) => s.tourActive);

  const setLanguage = usePbxStore((s) => s.setLanguage);
  const togglePower = usePbxStore((s) => s.togglePower);
  const setAllPower = usePbxStore((s) => s.setAllPower);
  const toggle3dLabels = usePbxStore((s) => s.toggle3dLabels);
  const toggleVrMode = usePbxStore((s) => s.toggleVrMode);
  const toggleRightPanel = usePbxStore((s) => s.toggleRightPanel);
  const toggleAudioMuted = usePbxStore((s) => s.toggleAudioMuted);
  const startTour = usePbxStore((s) => s.startTour);
  const endTour = usePbxStore((s) => s.endTour);
  const setShowInfoModal = usePbxStore((s) => s.setShowInfoModal);
  const setShowReportModal = usePbxStore((s) => s.setShowReportModal);

  const t = UI_TEXT[language];
  const selectedDev = HARDWARE_DEVICES.find((d) => d.id === selectedDeviceId) || HARDWARE_DEVICES[1];
  const activeMod = LAB_MODULES.find((m) => m.id === activeModuleId) || LAB_MODULES[0];

  const wanUp = !!findCablePath('sip-trunk', 'pabx-ex', cables, power);
  const lanDcUp = !!findCablePath('pabx-dc', 'sw-bandara', cables, power);
  const sipReg = isSipTrunkLinkOperational({ power, cables, sipTrunk });
  const registeredPhones = phones.filter((p) =>
    isPhoneRegistered(p, { power, cables, extensions }).registered
  ).length;
  const anyOn = Object.values(power).some(Boolean);

  const handleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  return (
    <header className="no-print z-20 flex shrink-0 flex-col border-b border-slate-800 bg-[#0F172A] text-slate-200">
      {/* Row 1: Identity, Live Port Telemetry, Global Utilities */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5">
        {/* Identity & Active Module (Clean unboxed typography with separators) */}
        <div className="flex min-w-0 items-center gap-2 text-xs">
          <span className="whitespace-nowrap font-semibold tracking-tight text-white">PABX-Sim 3D</span>
          <span className="text-slate-600" aria-hidden="true">·</span>
          <span className="hidden truncate font-mono text-[11px] text-sky-400 sm:inline">
            {selectedDev.shortName} ({t.firmware})
          </span>
          <span className="hidden text-slate-600 md:inline" aria-hidden="true">·</span>
          <span className="hidden truncate text-[11px] text-slate-400 lg:inline">
            {activeMod.code}: {language === 'id' ? activeMod.titleId : activeMod.titleEn}
          </span>
        </div>

        {/* Live Port Status Summary */}
        <div className="hidden items-center gap-2 font-mono text-[11px] tabular-nums xl:flex">
          <span className={wanUp ? 'text-emerald-400' : 'text-rose-400'}>WAN:{wanUp ? 'UP' : 'DOWN'}</span>
          <span className="text-slate-700">|</span>
          <span className={lanDcUp ? 'text-emerald-400' : 'text-rose-400'}>LAN-DC:{lanDcUp ? 'UP' : 'DOWN'}</span>
          <span className="text-slate-700">|</span>
          <span className={sipReg ? 'text-emerald-400' : 'text-amber-400'}>
            SIP-TRUNK:{sipReg ? 'REG' : sipTrunk.status === 'Registering' ? 'SYNC' : 'DOWN'}
          </span>
          <span className="text-slate-700">|</span>
          <span className="text-sky-300">IP-PHONE:{registeredPhones}/{phones.length}</span>
        </div>

        {/* Global Utilities */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setLanguage(language === 'id' ? 'en' : 'id')}
            className="whitespace-nowrap rounded border border-slate-700 bg-slate-800 px-2 py-1 font-mono text-[11px] font-medium text-slate-200 hover:bg-slate-700"
            title="Switch Language"
          >
            {language.toUpperCase()}
          </button>
          <button
            type="button"
            onClick={() => (tourActive ? endTour() : startTour())}
            className={`flex items-center gap-1 whitespace-nowrap rounded border px-2 py-1 text-[11px] font-medium ${
              tourActive
                ? 'border-sky-500 bg-sky-600 text-white'
                : 'border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700'
            }`}
          >
            <Compass className={`h-3.5 w-3.5 ${tourActive ? 'text-white' : 'text-sky-400'}`} />
            <span className="hidden sm:inline">{t.tour}</span>
          </button>
          <button
            type="button"
            onClick={() => setShowInfoModal(true)}
            className="flex items-center gap-1 whitespace-nowrap rounded border border-slate-700 bg-slate-800 px-2 py-1 text-[11px] text-slate-200 hover:bg-slate-700"
          >
            <Info className="h-3.5 w-3.5 text-slate-300" />
            <span className="hidden sm:inline">{t.info}</span>
          </button>
          <button
            type="button"
            onClick={() => setShowReportModal(true)}
            className="flex items-center gap-1 whitespace-nowrap rounded border border-slate-700 bg-slate-800 px-2 py-1 text-[11px] text-slate-200 hover:bg-slate-700"
          >
            <FileText className="h-3.5 w-3.5 text-emerald-400" />
            <span className="hidden sm:inline">{t.report}</span>
          </button>
          <button
            type="button"
            onClick={toggle3dLabels}
            className={`flex items-center gap-1 whitespace-nowrap rounded border px-2 py-1 text-[11px] ${
              show3dLabels
                ? 'border-sky-500/60 bg-sky-950/70 text-sky-200'
                : 'border-slate-700 bg-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            <Tag className="h-3.5 w-3.5" />
            <span className="hidden md:inline">{t.labels3d}</span>
          </button>
          <button
            type="button"
            onClick={toggleVrMode}
            className={`flex items-center gap-1 whitespace-nowrap rounded border px-2 py-1 text-[11px] ${
              vrMode
                ? 'border-amber-400 bg-amber-950/80 text-amber-200'
                : 'border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700'
            }`}
          >
            <Glasses className="h-3.5 w-3.5" />
            <span className="hidden md:inline">{t.vrMode}</span>
          </button>
          <button
            type="button"
            onClick={handleFullscreen}
            className="rounded border border-slate-700 bg-slate-800 p-1 text-slate-200 hover:bg-slate-700"
            title={t.fullscreen}
          >
            <Maximize2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={toggleAudioMuted}
            className="rounded border border-slate-700 bg-slate-800 p-1 text-slate-200 hover:bg-slate-700"
            title={audioMuted ? 'Unmute Audio' : 'Mute Audio'}
          >
            {audioMuted ? <VolumeX className="h-3.5 w-3.5 text-rose-400" /> : <Volume2 className="h-3.5 w-3.5 text-sky-400" />}
          </button>
          <PWAInstallButton />
          <button
            type="button"
            onClick={toggleRightPanel}
            className="flex items-center gap-1 whitespace-nowrap rounded border border-slate-700 bg-slate-800 px-2 py-1 text-[11px] text-slate-200 hover:bg-slate-700"
          >
            {showRightPanel ? <PanelRightClose className="h-3.5 w-3.5" /> : <PanelRightOpen className="h-3.5 w-3.5" />}
            <span className="hidden lg:inline">{t.rightPanel}</span>
          </button>
        </div>
      </div>

      {/* Row 2: Hardware Power Control Strip */}
      <div className="flex flex-wrap items-center justify-between gap-1.5 border-t border-slate-800/80 bg-[#0B1120] px-3 py-1">
        <div className="flex flex-wrap items-center gap-1">
          <span className="mr-1 flex items-center gap-1 text-[10px] font-semibold text-slate-400">
            <Power className="h-3 w-3 text-emerald-400" />
            POWER:
          </span>
          {POWER_GROUPS.map((grp) => {
            const on = power[grp];
            return (
              <button
                key={grp}
                type="button"
                onClick={() => togglePower(grp)}
                className={`whitespace-nowrap rounded border px-2 py-0.5 font-mono text-[10px] font-semibold transition-colors ${
                  on
                    ? 'border-emerald-500/40 bg-emerald-950/60 text-emerald-300 hover:bg-emerald-900/70'
                    : 'border-rose-500/40 bg-rose-950/50 text-rose-300 hover:bg-rose-900/60'
                }`}
              >
                {grp}: {on ? 'ON' : 'OFF'}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setAllPower(!anyOn)}
            className={`ml-1 whitespace-nowrap rounded border px-2 py-0.5 font-mono text-[10px] font-semibold ${
              anyOn
                ? 'border-rose-500/50 bg-rose-950/70 text-rose-200 hover:bg-rose-900/80'
                : 'border-emerald-500/50 bg-emerald-700 text-white hover:bg-emerald-600'
            }`}
          >
            {anyOn ? t.allOff : t.allOn}
          </button>
        </div>

        {/* Compact Live Telemetry on smaller screens */}
        <div className="flex items-center gap-2 font-mono text-[10px] tabular-nums text-slate-400 xl:hidden">
          <span className={wanUp ? 'text-emerald-400' : 'text-rose-400'}>WAN:{wanUp ? 'UP' : 'DN'}</span>
          <span>·</span>
          <span className={sipReg ? 'text-emerald-400' : 'text-amber-400'}>SIP:{sipReg ? 'REG' : 'DN'}</span>
          <span>·</span>
          <span className="text-sky-300">PH:{registeredPhones}/{phones.length}</span>
        </div>
      </div>
    </header>
  );
};
