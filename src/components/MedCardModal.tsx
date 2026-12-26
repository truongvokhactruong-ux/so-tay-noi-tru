import React, { useEffect, useState } from 'react';
import { AlertTriangle, Pin, Pill, X } from 'lucide-react';
import { MED_CATEGORIES } from '@/config/internalMedCards';
import { useApp } from '@/context/AppContext';
import type { InternalMedCard, MedCardCategory } from '@/types/clinical';

interface MedCardModalProps {
  open: boolean;
  editingCard: InternalMedCard | null;
  onClose: () => void;
}

export const MedCardModal: React.FC<MedCardModalProps> = ({ open, editingCard, onClose }) => {
  const { addMedCard, updateMedCard } = useApp();

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<MedCardCategory>('cap-cuu-noi');
  const [summary, setSummary] = useState('');
  const [stepsText, setStepsText] = useState('');
  const [egfrNotes, setEgfrNotes] = useState('');
  const [contraText, setContraText] = useState('');
  const [tagsText, setTagsText] = useState('');
  const [pinned, setPinned] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (editingCard) {
      setTitle(editingCard.title);
      setCategory(editingCard.category);
      setSummary(editingCard.summary);
      setStepsText(editingCard.protocolSteps.join('\n'));
      setEgfrNotes(editingCard.egfrNotes);
      setContraText(editingCard.contraindications.join('\n'));
      setTagsText(editingCard.tags.join(', '));
      setPinned(editingCard.pinned);
    } else {
      setTitle('');
      setCategory('cap-cuu-noi');
      setSummary('');
      setStepsText('');
      setEgfrNotes('');
      setContraText('');
      setTagsText('');
      setPinned(false);
    }
  }, [open, editingCard]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const steps = stepsText
      .split(/\r?\n/)
      .map((s) => s.replace(/^[-•*\d.)\s]+/, '').trim())
      .filter(Boolean);
    const contras = contraText
      .split(/\r?\n/)
      .map((s) => s.replace(/^[-•*⚠️\d.)\s]+/, '').trim())
      .filter(Boolean);
    const tags = tagsText
      .split(/[,;|]/)
      .map((t) => t.trim())
      .filter(Boolean);

    if (!title.trim()) {
      setError('Vui lòng nhập Tên thuốc hoặc Tình huống cấp cứu.');
      return;
    }
    if (steps.length === 0 && !summary.trim()) {
      setError('Vui lòng nhập ít nhất 1 bước xử trí / liều dùng.');
      return;
    }

    if (editingCard) {
      updateMedCard({
        ...editingCard,
        title: title.trim(),
        category,
        summary: summary.trim(),
        protocolSteps: steps.length > 0 ? steps : [summary.trim()],
        egfrNotes: egfrNotes.trim(),
        contraindications: contras,
        tags,
        pinned,
      });
    } else {
      addMedCard({
        title: title.trim(),
        category,
        summary: summary.trim(),
        protocolSteps: steps.length > 0 ? steps : [summary.trim()],
        egfrNotes: egfrNotes.trim(),
        contraindications: contras,
        tags,
        pinned,
      });
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/70 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-white dark:bg-night-900 border-t sm:border border-slate-200 dark:border-slate-800 p-5 pb-safe shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-2xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center">
              <Pill className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {editingCard ? 'Sửa Thẻ Thuốc / Xử Trí Trực Nội' : 'Thêm Thẻ Thuốc / Cấp Cứu Mới'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Tự động đồng bộ lên Firestore riêng của bạn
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

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
              Tên thuốc / Tình huống cấp cứu
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="VD: Chèn ép tĩnh mạch chủ trên (SVCS) / Meropenem..."
              className="w-full h-11 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-night-950 px-3 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>

          <div className="grid grid-cols-12 gap-2.5 items-end">
            <div className="col-span-8">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                Nhóm tra cứu
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as MedCardCategory)}
                className="w-full h-11 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-night-950 px-3 text-sm text-slate-900 dark:text-slate-100"
              >
                {MED_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-span-4">
              <button
                type="button"
                onClick={() => setPinned((p) => !p)}
                className={`w-full h-11 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-1.5 transition ${
                  pinned
                    ? 'border-amber-500 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                    : 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-night-950 text-slate-600 dark:text-slate-300'
                }`}
              >
                <Pin className="w-3.5 h-3.5" />
                {pinned ? 'Đã ghim' : 'Ghim đầu'}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
              Tóm tắt / Tiêu chuẩn nhận diện (tùy chọn)
            </label>
            <input
              type="text"
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="VD: Dấu hiệu nhận diện nhanh hoặc chỉ định chính..."
              className="w-full h-10 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-night-950 px-3 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-teal-700 dark:text-teal-300 mb-1">
              Các bước xử trí / Liều dùng (mỗi ý 1 dòng)
            </label>
            <textarea
              rows={4}
              value={stepsText}
              onChange={(e) => setStepsText(e.target.value)}
              placeholder={'Bước 1...\nBước 2...\nLiều dùng tham khảo...'}
              className="w-full rounded-xl border border-teal-500/40 bg-teal-500/5 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-sky-700 dark:text-sky-300 mb-1">
              Lưu ý eGFR / Chức năng thận (tùy chọn)
            </label>
            <textarea
              rows={2}
              value={egfrNotes}
              onChange={(e) => setEgfrNotes(e.target.value)}
              placeholder="VD: eGFR <30 mL/phút cần giảm 50% liều hoặc kéo dài khoảng cách..."
              className="w-full rounded-xl border border-sky-500/35 bg-sky-500/5 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="flex items-center gap-1.5 text-xs font-bold text-rose-600 dark:text-rose-400 mb-1">
              <AlertTriangle className="w-3.5 h-3.5" />
              Chống chỉ định / Cảnh báo đỏ (mỗi ý 1 dòng)
            </label>
            <textarea
              rows={2}
              value={contraText}
              onChange={(e) => setContraText(e.target.value)}
              placeholder={'Chống chỉ định tuyệt đối...\nTương tác nguy hiểm...'}
              className="w-full rounded-xl border border-rose-500/40 bg-rose-500/5 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
              Tags (phân cách bằng dấu phẩy)
            </label>
            <input
              type="text"
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
              placeholder="VD: Kháng sinh, eGFR, Cấp cứu"
              className="w-full h-10 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-night-950 px-3 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>

          {error && <p className="text-xs font-semibold text-rose-500">{error}</p>}

          <button
            type="submit"
            className="w-full h-12 rounded-2xl bg-teal-600 hover:bg-teal-500 text-white font-bold text-sm shadow-lg active:scale-[0.98] transition"
          >
            {editingCard ? 'Lưu Thay Đổi Vào Firestore' : 'Lưu Thẻ Thuốc Mới'}
          </button>
        </form>
      </div>
    </div>
  );
};
