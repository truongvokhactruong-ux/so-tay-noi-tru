import React from 'react';
import { BookOpenCheck, BrainCircuit, ClipboardPlus } from 'lucide-react';

export type ActiveTabId = 'report' | 'oral' | 'journey';

interface BottomNavProps {
  activeTab: ActiveTabId;
  onChangeTab: (tab: ActiveTabId) => void;
  dueCount: number;
  caseCount: number;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  onChangeTab,
  dueCount,
  caseCount,
}) => {
  const items: Array<{
    id: ActiveTabId;
    label: string;
    icon: React.ReactNode;
    badge?: number;
    badgeTone?: string;
  }> = [
    {
      id: 'report',
      label: 'Báo Bệnh',
      icon: <ClipboardPlus className="w-5 h-5" />,
    },
    {
      id: 'oral',
      label: 'Vấn Đáp',
      icon: <BrainCircuit className="w-5 h-5" />,
      badge: dueCount > 0 ? dueCount : undefined,
      badgeTone: 'bg-rose-500 text-white',
    },
    {
      id: 'journey',
      label: 'Hành Trình',
      icon: <BookOpenCheck className="w-5 h-5" />,
      badge: caseCount > 0 ? caseCount : undefined,
      badgeTone: 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200',
    },
  ];

  return (
    <nav
      aria-label="Điều hướng chính"
      className="fixed bottom-0 inset-x-0 z-30 pb-safe border-t border-slate-200/80 dark:border-slate-800/80 bg-white/90 dark:bg-night-950/95 backdrop-blur-xl shadow-ios-bar"
    >
      <div className="mx-auto max-w-xl grid grid-cols-3 px-2 pt-1.5">
        {items.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onChangeTab(item.id)}
              className={`relative flex flex-col items-center justify-center py-1.5 rounded-2xl transition active:scale-95 ${
                isActive
                  ? 'text-teal-600 dark:text-teal-400'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
              }`}
            >
              <div className="relative">
                {item.icon}
                {item.badge !== undefined && (
                  <span
                    className={`absolute -top-1.5 -right-3.5 min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold flex items-center justify-center ${item.badgeTone}`}
                  >
                    {item.badge > 99 ? '99+' : item.badge}
                  </span>
                )}
              </div>
              <span className={`mt-1 text-[11px] ${isActive ? 'font-bold' : 'font-medium'}`}>
                {item.label}
              </span>
              {isActive && (
                <span className="mt-0.5 w-5 h-0.5 rounded-full bg-teal-500 dark:bg-teal-400" />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
};
