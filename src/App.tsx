import React, { useEffect } from 'react';
import {
  Award,
  Globe,
  Headphones,
  Phone,
  ReceiptText,
  Server,
} from 'lucide-react';
import { UI_TEXT } from './data/i18n';
import { usePbxStore } from './store/usePbxStore';
import type { RightPanelTab } from './types/pbx';
import { TopNavBar } from './components/layout/TopNavBar';
import { LabCanvas3D } from './scene/LabCanvas3D';
import { QuickCablingPanel } from './components/cabling/QuickCablingPanel';
import { WbmSimulator } from './components/wbm/WbmSimulator';
import { AttendantConsole } from './components/attendant/AttendantConsole';
import { BillingSystem } from './components/billing/BillingSystem';
import { PhoneEmulator } from './components/phone/PhoneEmulator';
import { TrunkTester } from './components/trunk/TrunkTester';
import { ModulesGrader } from './components/modules/ModulesGrader';
import { WelcomeTourModal } from './components/modals/WelcomeTourModal';
import { LabReportModal } from './components/modals/LabReportModal';
import { InfoModal } from './components/modals/InfoModal';
import { SopProvisioningTakeover } from './components/modals/SopProvisioningTakeover';
import { OfflineIndicator } from './components/pwa/PWAInstallButton';

export default function App() {
  const language = usePbxStore((s) => s.language);
  const activeTab = usePbxStore((s) => s.activeTab);
  const showRightPanel = usePbxStore((s) => s.showRightPanel);
  const activeCallsCount = usePbxStore((s) => s.activeCalls.length);
  const setActiveTab = usePbxStore((s) => s.setActiveTab);
  const tickSecond = usePbxStore((s) => s.tickSecond);

  const t = UI_TEXT[language];

  // Virtual PBX 1-second simulation heartbeat (uptime, SIP trunk restart, Attendant Recall)
  useEffect(() => {
    const id = window.setInterval(() => {
      tickSecond();
    }, 1000);
    return () => window.clearInterval(id);
  }, [tickSecond]);

  const tabs: { id: RightPanelTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'wbm', label: t.tabWbm, icon: Server },
    { id: 'attendant', label: t.tabAttendant, icon: Headphones },
    { id: 'billing', label: t.tabBilling, icon: ReceiptText },
    { id: 'phone', label: t.tabPhone, icon: Phone },
    { id: 'trunk', label: t.tabTrunk, icon: Globe },
    { id: 'modules', label: t.tabModules, icon: Award },
  ];

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[#0B1120] text-slate-100">
      {/* 1. Top Navigation & Telemetry Bar */}
      <TopNavBar />

      {/* Main Split Workspace: Left 3D Lab Canvas + Right Multi-Tab Simulator */}
      <main className="no-print flex min-h-0 flex-1 flex-col lg:flex-row">
        {/* 2. Left 3D Virtual Lab Viewport */}
        <section className="relative min-h-[42vh] flex-1 lg:min-h-0">
          <LabCanvas3D />
          {/* 3. Unified Collapsible Bottom Quick Cabling & Camera Dock */}
          <QuickCablingPanel />
        </section>

        {/* 4. Right Software Simulator & Grader Panel */}
        {showRightPanel && (
          <aside className="flex h-[54vh] w-full shrink-0 flex-col border-t border-slate-800 bg-[#0F172A] lg:h-full lg:w-[470px] lg:border-t-0 lg:border-l xl:w-[510px]">
            {/* 6-Tab Workstation Navigation */}
            <nav
              aria-label="Workstation Simulators"
              className="font-montserrat grid shrink-0 grid-cols-3 gap-1 border-b border-slate-800 bg-[#0B1120] p-1.5"
            >
              {tabs.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                const hasCallAlert =
                  activeCallsCount > 0 && (tab.id === 'phone' || tab.id === 'attendant');
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md px-2 py-1.5 text-[11px] font-medium transition-colors ${
                      active
                        ? 'bg-sky-600 text-white'
                        : hasCallAlert
                        ? 'border border-amber-500/60 bg-amber-950/50 text-amber-200 hover:bg-amber-900/60'
                        : 'bg-slate-900 text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{tab.label}</span>
                  </button>
                );
              })}
            </nav>

            {/* Active Simulator Container */}
            <div className="min-h-0 flex-1 overflow-hidden">
              {activeTab === 'wbm' && <WbmSimulator />}
              {activeTab === 'attendant' && <AttendantConsole />}
              {activeTab === 'billing' && <BillingSystem />}
              {activeTab === 'phone' && <PhoneEmulator />}
              {activeTab === 'trunk' && <TrunkTester />}
              {activeTab === 'modules' && <ModulesGrader />}
            </div>
          </aside>
        )}
      </main>

      {/* Modals, Takeover SOP Simulation & PWA Offline Indicator */}
      <WelcomeTourModal />
      <LabReportModal />
      <InfoModal />
      <SopProvisioningTakeover />
      <OfflineIndicator />
    </div>
  );
}
