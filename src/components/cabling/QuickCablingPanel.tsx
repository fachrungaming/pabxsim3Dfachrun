import React, { useState } from 'react';
import {
  Activity,
  Cable,
  Camera,
  ChevronDown,
  ChevronUp,
  PlugZap,
  Unplug,
  X,
} from 'lucide-react';
import { ALL_PORTS, CABLE_COLOR_HEX } from '../../data/hardwareCatalog';
import { UI_TEXT } from '../../data/i18n';
import { usePbxStore } from '../../store/usePbxStore';
import type { CableColorId, CameraPresetId } from '../../types/pbx';

const COLOR_OPTIONS: { id: CableColorId; label: string; type: 'utp' | 'rj11' }[] = [
  { id: 'blue', label: 'UTP Biru', type: 'utp' },
  { id: 'yellow', label: 'UTP Kuning', type: 'utp' },
  { id: 'green', label: 'UTP Hijau', type: 'utp' },
  { id: 'cyan', label: 'UTP Cyan', type: 'utp' },
  { id: 'gray', label: 'UTP Abu', type: 'utp' },
  { id: 'copper', label: 'RJ11 / MDF', type: 'rj11' },
];

export const QuickCablingPanel: React.FC = () => {
  const language = usePbxStore((s) => s.language);
  const activeModuleId = usePbxStore((s) => s.activeModuleId);
  const cables = usePbxStore((s) => s.cables);
  const cameraPreset = usePbxStore((s) => s.cameraPreset);
  const packetsEnabled = usePbxStore((s) => s.packetsEnabled);

  const setCameraPreset = usePbxStore((s) => s.setCameraPreset);
  const togglePackets = usePbxStore((s) => s.togglePackets);
  const autoWireModule = usePbxStore((s) => s.autoWireModule);
  const disconnectAllCables = usePbxStore((s) => s.disconnectAllCables);
  const connectCable = usePbxStore((s) => s.connectCable);
  const disconnectCable = usePbxStore((s) => s.disconnectCable);

  const t = UI_TEXT[language];
  const [expanded, setExpanded] = useState(false);
  const [showCableList, setShowCableList] = useState(false);
  const [fromPort, setFromPort] = useState('sip-trunk:eth0');
  const [toPort, setToPort] = useState('sw-arteri:uplink');
  const [color, setColor] = useState<CableColorId>('blue');
  const [feedback, setFeedback] = useState('');

  const cameraOptions: { id: CameraPresetId; label: string }[] = [
    { id: 'isometric', label: t.camIsometric },
    { id: 'room-overview', label: t.camOverview },
    { id: 'top-down', label: t.camTopDown },
    { id: 'pabx-rack', label: t.camPabxRack },
    { id: 'mdf-analog', label: t.camMdfAnalog },
    { id: 'pc-maintenance', label: t.camPcMaint },
    { id: 'pc-operator', label: t.camPcOperator },
    { id: 'pc-billing', label: t.camPcBilling },
    { id: 'ip-phone', label: t.camIpPhone },
  ];

  const handleConnect = () => {
    const type = color === 'copper' ? 'rj11' : 'utp';
    const res = connectCable(fromPort, toPort, color, type);
    setFeedback(res.msg);
  };

  return (
    <div className="no-print pointer-events-none absolute inset-x-3 bottom-3 z-20 flex flex-col items-center">
      {/* Compact Unified Bottom Dock (Zero Viewport Occlusion, no backdrop-filter over WebGL) */}
      <div className="pointer-events-auto w-full max-w-[780px] rounded-xl border border-slate-700/80 bg-[#0F172A]/95 text-slate-200 shadow-2xl">
        {/* Top Compact Bar: Camera Presets + Packets + Auto-Wire + Toggle Cabling Drawer */}
        <div className="font-montserrat flex flex-wrap items-center justify-between gap-1.5 px-2.5 py-2 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <div className="flex items-center gap-1 rounded border border-slate-700 bg-slate-900 px-2 py-1">
              <Camera className="h-3.5 w-3.5 text-sky-400" />
              <select
                aria-label="Camera Preset"
                value={cameraPreset}
                onChange={(e) => setCameraPreset(e.target.value as CameraPresetId)}
                className="bg-transparent text-[11px] font-medium text-slate-200 focus:outline-none"
              >
                {cameraOptions.map((c) => (
                  <option key={c.id} value={c.id} className="bg-slate-900 text-slate-200">
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={togglePackets}
              className={`flex items-center gap-1 whitespace-nowrap rounded border px-2 py-1 text-[11px] font-medium ${
                packetsEnabled
                  ? 'border-sky-500/60 bg-sky-950/70 text-sky-200'
                  : 'border-slate-700 bg-slate-900 text-slate-400'
              }`}
            >
              <Activity className="h-3.5 w-3.5" />
              <span>{packetsEnabled ? t.packetsActive : t.packetsPaused}</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => autoWireModule(activeModuleId)}
              className="flex items-center gap-1 whitespace-nowrap rounded bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-500"
            >
              <PlugZap className="h-3.5 w-3.5" />
              <span>{t.autoWire} M0{activeModuleId}</span>
            </button>
            <button
              type="button"
              onClick={disconnectAllCables}
              className="flex items-center gap-1 whitespace-nowrap rounded border border-rose-500/40 bg-rose-950/60 px-2 py-1 text-[11px] font-medium text-rose-300 hover:bg-rose-900/70"
            >
              <Unplug className="h-3.5 w-3.5" />
              <span>{t.unplugAll}</span>
            </button>
            <button
              type="button"
              onClick={() => setExpanded(!expanded)}
              className="flex items-center gap-1 whitespace-nowrap rounded border border-slate-700 bg-slate-800 px-2.5 py-1 text-[11px] font-medium text-slate-200 hover:bg-slate-700"
            >
              <Cable className="h-3.5 w-3.5 text-sky-400" />
              <span>Kabel ({cables.length})</span>
              {expanded ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronUp className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>

        {/* Expandable Manual Cabling Drawer */}
        {expanded && (
          <div className="border-t border-slate-800 px-3 py-2.5 text-xs">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-12 sm:items-end">
              <div className="sm:col-span-4">
                <label className="text-[10px] text-slate-400">{t.sourcePort}</label>
                <select
                  value={fromPort}
                  onChange={(e) => setFromPort(e.target.value)}
                  className="mt-0.5 w-full rounded border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] text-slate-200"
                >
                  {ALL_PORTS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.deviceName} · {p.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="hidden text-center font-mono text-slate-500 sm:col-span-1 sm:block">══▶</div>
              <div className="sm:col-span-4">
                <label className="text-[10px] text-slate-400">{t.targetPort}</label>
                <select
                  value={toPort}
                  onChange={(e) => setToPort(e.target.value)}
                  className="mt-0.5 w-full rounded border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] text-slate-200"
                >
                  {ALL_PORTS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.deviceName} · {p.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-3">
                <button
                  type="button"
                  onClick={handleConnect}
                  className="w-full rounded bg-sky-600 py-1.5 text-xs font-semibold text-white hover:bg-sky-500"
                >
                  {t.connectCable}
                </button>
              </div>
            </div>

            {/* Cable Color Picker + Active Cables Toggle */}
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1">
                {COLOR_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setColor(opt.id)}
                    className={`flex items-center gap-1 rounded border px-2 py-0.5 text-[10px] ${
                      color === opt.id
                        ? 'border-white bg-slate-800 font-semibold text-white'
                        : 'border-slate-700 bg-slate-900 text-slate-400'
                    }`}
                  >
                    <span
                      className="inline-block h-2.5 w-2.5 rounded-sm"
                      style={{ backgroundColor: CABLE_COLOR_HEX[opt.id] }}
                    />
                    <span>{opt.label}</span>
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setShowCableList(!showCableList)}
                className="text-[11px] font-medium text-sky-400 hover:underline"
              >
                {showCableList ? 'Sembunyikan Daftar Kabel' : `${t.activeCables} (${cables.length})`}
              </button>
            </div>

            {feedback && <div className="mt-1.5 text-[11px] text-amber-300">{feedback}</div>}

            {showCableList && (
              <div className="mt-2 max-h-32 space-y-1 overflow-y-auto border-t border-slate-800 pt-2">
                {cables.length === 0 ? (
                  <div className="text-[11px] text-slate-500">Belum ada kabel terpasang.</div>
                ) : (
                  cables.map((c) => (
                    <div
                      key={c.id}
                      className="flex items-center justify-between rounded bg-slate-900 px-2 py-1 font-mono text-[10px]"
                    >
                      <div className="flex items-center gap-1.5 truncate text-slate-300">
                        <span
                          className="inline-block h-2 w-2 shrink-0 rounded-sm"
                          style={{ backgroundColor: CABLE_COLOR_HEX[c.color] }}
                        />
                        <span className="truncate">
                          {c.fromPortId} ══▶ {c.toPortId}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => disconnectCable(c.id)}
                        className="ml-2 text-rose-400 hover:text-rose-300"
                        title="Cabut kabel"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
