import React, { useMemo, useState } from 'react';
import { AutoImportModal } from '@/components/AutoImportModal';
import { BottomNav, type ActiveTabId } from '@/components/BottomNav';
import { CreateCardModal } from '@/components/CreateCardModal';
import { RotationPickerSheet } from '@/components/RotationPickerSheet';
import { SyncSettingsModal } from '@/components/SyncSettingsModal';
import { TopBar } from '@/components/TopBar';
import { InternalCallTab } from '@/components/tabs/InternalCallTab';
import { JourneyTab } from '@/components/tabs/JourneyTab';
import { OralExamTab } from '@/components/tabs/OralExamTab';
import { ReportTab } from '@/components/tabs/ReportTab';
import { AppProvider, useApp } from '@/context/AppContext';
import { isCardDue } from '@/services/fsrsService';

const ToastBanner: React.FC = () => {
  const { toast } = useApp();
  if (!toast) return null;

  const toneClass =
    toast.tone === 'error'
      ? 'bg-rose-600 text-white'
      : toast.tone === 'warning'
        ? 'bg-amber-500 text-slate-950'
        : toast.tone === 'info'
          ? 'bg-slate-800 dark:bg-slate-200 text-white dark:text-slate-900'
          : 'bg-teal-600 text-white';

  return (
    <div className="fixed top-16 inset-x-0 z-50 px-4 pointer-events-none flex justify-center">
      <div
        role="status"
        className={`max-w-md w-full rounded-2xl px-4 py-2.5 text-xs font-bold shadow-xl text-center ${toneClass}`}
      >
        {toast.text}
      </div>
    </div>
  );
};

const MainShell: React.FC = () => {
  const { cards, cases, medCards } = useApp();
  const [activeTab, setActiveTab] = useState<ActiveTabId>('report');
  const [rotationPickerOpen, setRotationPickerOpen] = useState(false);
  const [syncModalOpen, setSyncModalOpen] = useState(false);

  const dueCount = useMemo(() => cards.filter((c) => isCardDue(c)).length, [cards]);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-night-950 text-slate-900 dark:text-slate-100">
      <TopBar
        onOpenRotationPicker={() => setRotationPickerOpen(true)}
        onOpenSyncModal={() => setSyncModalOpen(true)}
      />

      <ToastBanner />

      <main className="mx-auto max-w-xl px-4 pt-4 pb-tabbar">
        {activeTab === 'report' && <ReportTab />}
        {activeTab === 'oral' && <OralExamTab />}
        {activeTab === 'internal' && <InternalCallTab />}
        {activeTab === 'journey' && <JourneyTab />}
      </main>

      <BottomNav
        activeTab={activeTab}
        onChangeTab={setActiveTab}
        dueCount={dueCount}
        caseCount={cases.length}
        medCardCount={medCards.length}
      />

      <RotationPickerSheet
        open={rotationPickerOpen}
        onClose={() => setRotationPickerOpen(false)}
      />
      <SyncSettingsModal open={syncModalOpen} onClose={() => setSyncModalOpen(false)} />
      <CreateCardModal />
      <AutoImportModal />
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <AppProvider>
      <MainShell />
    </AppProvider>
  );
};

export default App;
