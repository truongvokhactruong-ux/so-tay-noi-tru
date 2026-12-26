import React from 'react';
import { Check, Pin, X } from 'lucide-react';
import { ROTATION_BLOCKS, ROTATIONS, type RotationId } from '@/config/rotations';
import { useApp } from '@/context/AppContext';

interface RotationPickerSheetProps {
  open: boolean;
  onClose: () => void;
}

export const RotationPickerSheet: React.FC<RotationPickerSheetProps> = ({ open, onClose }) => {
  const { activeRotationId, setActiveRotationId, cases, cards, showToast } = useApp();

  if (!open) return null;

  const handleSelect = (id: RotationId, name: string) => {
    setActiveRotationId(id);
    showToast(`Đã ghim khoa đang luân chuyển: ${name}`);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/65 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl max-h-[85vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-white dark:bg-night-900 border-t sm:border border-slate-200 dark:border-slate-800 p-5 pb-safe shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-teal-500/15 text-teal-500 flex items-center justify-center">
              <Pin className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Chọn Khoa Đang Luân Chuyển
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Ghim lên đầu màn hình & tự gắn nhãn cho ca trực mới
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-slate-100 dark:bg-night-800 flex items-center justify-center text-slate-500"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-4">
          {ROTATION_BLOCKS.map((block) => {
            const blockRotations = ROTATIONS.filter((r) => r.block === block.id);
            return (
              <div key={block.id}>
                <div className="mb-2 flex items-center justify-between">
                  <span
                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold border ${block.badgeClass}`}
                  >
                    {block.label}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {blockRotations.map((rot) => {
                    const isSelected = rot.id === activeRotationId;
                    const rotCases = cases.filter((c) => c.rotationId === rot.id).length;
                    const rotCards = cards.filter((c) => c.rotation_id === rot.id).length;
                    return (
                      <button
                        key={rot.id}
                        type="button"
                        onClick={() => handleSelect(rot.id, rot.name)}
                        className={`p-3 rounded-2xl border text-left transition active:scale-[0.98] ${
                          isSelected
                            ? 'border-teal-500 bg-teal-500/15 dark:bg-teal-500/15 ring-1 ring-teal-500/40'
                            : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-night-850 hover:border-slate-300 dark:hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-sm font-bold text-slate-900 dark:text-white truncate">
                            {rot.name}
                          </span>
                          {isSelected && (
                            <Check className="w-4 h-4 text-teal-500 shrink-0" />
                          )}
                        </div>
                        <p className="mt-1 text-[11px] leading-snug text-slate-500 dark:text-slate-400 line-clamp-2">
                          {rot.focusSummary}
                        </p>
                        <div className="mt-2 flex items-center gap-2 text-[10px] font-medium text-slate-500 dark:text-slate-400">
                          <span>{rotCases} ca</span>
                          <span>·</span>
                          <span>{rotCards} thẻ FSRS</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
