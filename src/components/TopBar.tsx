import React from 'react';
import { ChevronDown, Cloud, CloudOff, Moon, Pin, RefreshCw, Sun } from 'lucide-react';
import { getRotationById } from '@/config/rotations';
import { useApp } from '@/context/AppContext';

interface TopBarProps {
  onOpenRotationPicker: () => void;
  onOpenSyncModal: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({ onOpenRotationPicker, onOpenSyncModal }) => {
  const { activeRotationId, theme, toggleTheme, user, syncStatus } = useApp();
  const activeRotation = getRotationById(activeRotationId);

  return (
    <header className="sticky top-0 z-30 pt-safe border-b border-slate-200/80 dark:border-slate-800/80 bg-white/85 dark:bg-night-950/85 backdrop-blur-xl">
      <div className="mx-auto max-w-xl px-4 pb-2.5 pt-1.5 flex items-center justify-between gap-2">
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-teal-600 dark:text-teal-400">
            Nội Trú Ung Bướu · 2026–2029
          </p>
          <button
            type="button"
            onClick={onOpenRotationPicker}
            className="mt-0.5 inline-flex items-center gap-1.5 rounded-full bg-teal-500/15 dark:bg-teal-400/15 border border-teal-500/30 px-2.5 py-1 text-left transition active:scale-[0.98]"
            aria-label="Đổi khoa đang luân chuyển"
          >
            <Pin className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 shrink-0" />
            <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
              Đang trực: {activeRotation.name}
            </span>
            <span className="hidden sm:inline text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[160px]">
              ({activeRotation.focusSummary})
            </span>
            <ChevronDown className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 shrink-0" />
          </button>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onOpenSyncModal}
            className="relative flex items-center gap-1.5 h-10 px-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100/80 dark:bg-night-850 text-xs font-medium text-slate-700 dark:text-slate-200 active:scale-95 transition"
            aria-label="Đồng bộ đám mây Firebase"
          >
            {syncStatus === 'syncing' ? (
              <RefreshCw className="w-4 h-4 text-sky-500 animate-spin" />
            ) : syncStatus === 'error' ? (
              <CloudOff className="w-4 h-4 text-rose-500" />
            ) : user ? (
              <Cloud className="w-4 h-4 text-emerald-500" />
            ) : (
              <CloudOff className="w-4 h-4 text-slate-400" />
            )}
            <span className="hidden xs:inline">
              {syncStatus === 'error' ? 'Lỗi Sync' : user ? 'Cloud' : 'Sync'}
            </span>
            {syncStatus === 'error' ? (
              <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
            ) : user ? (
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
            ) : null}
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            className="flex items-center justify-center w-10 h-10 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100/80 dark:bg-night-850 text-slate-700 dark:text-amber-300 active:scale-95 transition"
            aria-label={theme === 'dark' ? 'Chuyển sang chế độ Sáng' : 'Chuyển sang chế độ Đêm trực'}
            title={theme === 'dark' ? 'Chế độ Sáng' : 'Chế độ Đêm trực'}
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </header>
  );
};
