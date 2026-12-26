import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckSquare,
  CloudUpload,
  FileUp,
  Sparkles,
  Square,
  Upload,
  Wand2,
  X,
} from 'lucide-react';
import { MED_CATEGORIES } from '@/config/internalMedCards';
import {
  getDiseaseGroupLabel,
  ROTATIONS,
  type RotationId,
} from '@/config/rotations';
import { useApp, type AutoImportTarget } from '@/context/AppContext';
import type { MedCardCategory } from '@/types/clinical';
import {
  buildMedCardFromDraft,
  parseAutoImportMedCards,
  parseAutoImportOralCards,
  SAMPLE_AUTO_IMPORT_MED,
  SAMPLE_AUTO_IMPORT_ORAL,
  type ParsedMedCardDraft,
  type ParsedOralCardDraft,
} from '@/utils/autoImporter';

export const AutoImportModal: React.FC = () => {
  const {
    autoImportTarget,
    closeAutoImportModal,
    activeRotationId,
    addCardsBulk,
    addMedCardsBulk,
    showToast,
  } = useApp();

  const [target, setTarget] = useState<AutoImportTarget>('oral');
  const [rawText, setRawText] = useState('');
  const [fileName, setFileName] = useState('');
  const [oralDrafts, setOralDrafts] = useState<ParsedOralCardDraft[]>([]);
  const [medDrafts, setMedDrafts] = useState<ParsedMedCardDraft[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!autoImportTarget) return;
    setTarget(autoImportTarget);
    setRawText('');
    setFileName('');
    setOralDrafts([]);
    setMedDrafts([]);
    setIsSaving(false);
  }, [autoImportTarget]);

  // Auto-parse whenever rawText, target, or fileName changes
  useEffect(() => {
    if (!autoImportTarget) return;
    if (!rawText.trim()) {
      setOralDrafts([]);
      setMedDrafts([]);
      return;
    }
    if (target === 'oral') {
      setOralDrafts(parseAutoImportOralCards(rawText, activeRotationId, fileName));
      setMedDrafts([]);
    } else {
      setMedDrafts(parseAutoImportMedCards(rawText, fileName));
      setOralDrafts([]);
    }
  }, [rawText, target, fileName, activeRotationId, autoImportTarget]);

  const selectedCount = useMemo(() => {
    if (target === 'oral') {
      return oralDrafts.filter((d) => d.selected).length;
    }
    return medDrafts.filter((d) => d.selected).length;
  }, [target, oralDrafts, medDrafts]);

  if (!autoImportTarget) return null;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const content = await file.text();
      setFileName(file.name);
      setRawText(content);
      showToast(`Đã đọc file "${file.name}" — kiểm tra danh sách thẻ xem trước bên dưới!`);
    } catch {
      showToast('Không đọc được nội dung file.', 'error');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleLoadSample = () => {
    setFileName('');
    setRawText(target === 'oral' ? SAMPLE_AUTO_IMPORT_ORAL : SAMPLE_AUTO_IMPORT_MED);
  };

  const handleSaveAll = async () => {
    if (selectedCount === 0) {
      showToast('Chưa có thẻ nào được chọn để lưu.', 'warning');
      return;
    }
    setIsSaving(true);
    try {
      if (target === 'oral') {
        const payloads = oralDrafts
          .filter((d) => d.selected)
          .map((d) => ({
            rotation_id: d.rotation_id,
            disease_group: d.disease_group,
            guideline_ref: d.tags.length > 0 ? `${d.guideline_ref} · #${d.tags.join(' #')}` : d.guideline_ref,
            case_vignette: d.case_vignette,
            question: d.question,
            rubric_must_have: d.rubric_must_have,
            red_flags: d.red_flags,
          }));
        await addCardsBulk(payloads);
      } else {
        const medList = medDrafts.filter((d) => d.selected).map(buildMedCardFromDraft);
        await addMedCardsBulk(medList);
      }
      closeAutoImportModal();
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/75 backdrop-blur-sm"
      onClick={closeAutoImportModal}
    >
      <div
        className="w-full max-w-xl max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-white dark:bg-night-900 border-t sm:border border-slate-200 dark:border-slate-800 p-5 pb-safe shadow-2xl space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-sky-500/15 text-sky-500 flex items-center justify-center">
              <FileUp className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Nạp Tự Động Siêu Nhanh
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Dán ghi chú thô / trắc nghiệm / tự luận hoặc tải .txt, .md, .json, .csv
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={closeAutoImportModal}
            className="w-9 h-9 rounded-full bg-slate-100 dark:bg-night-800 flex items-center justify-center text-slate-500"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Target Switcher */}
        <div className="p-1 rounded-2xl bg-slate-200/80 dark:bg-night-850 border border-slate-300/60 dark:border-slate-800 grid grid-cols-2 gap-1">
          <button
            type="button"
            onClick={() => setTarget('oral')}
            className={`h-9 rounded-xl text-xs font-bold transition ${
              target === 'oral'
                ? 'bg-white dark:bg-night-700 text-teal-700 dark:text-teal-300 shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Nạp vào Kho Vấn Đáp (FSRS)
          </button>
          <button
            type="button"
            onClick={() => setTarget('med')}
            className={`h-9 rounded-xl text-xs font-bold transition ${
              target === 'med'
                ? 'bg-white dark:bg-night-700 text-teal-700 dark:text-teal-300 shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Nạp vào Thẻ Thuốc Trực Nội
          </button>
        </div>

        {/* Upload + Sample Row */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex-1 h-10 px-3 rounded-xl border border-dashed border-sky-500/60 bg-sky-500/10 text-sky-700 dark:text-sky-300 text-xs font-bold inline-flex items-center justify-center gap-1.5 active:scale-95 transition"
          >
            <Upload className="w-4 h-4" />
            {fileName ? `File: ${fileName}` : 'Tải file (.txt, .md, .json, .csv)'}
          </button>
          <button
            type="button"
            onClick={handleLoadSample}
            className="h-10 px-3 rounded-xl bg-slate-100 dark:bg-night-800 text-slate-700 dark:text-slate-200 text-xs font-bold inline-flex items-center gap-1 active:scale-95 transition"
          >
            <Wand2 className="w-3.5 h-3.5" />
            Dán mẫu thử
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".txt,.md,.json,.csv,text/plain,text/markdown,application/json,text/csv"
            onChange={handleFileChange}
            className="hidden"
          />
        </div>

        {/* Raw Textarea */}
        <textarea
          rows={6}
          value={rawText}
          onChange={(e) => {
            setRawText(e.target.value);
            if (!e.target.value.trim()) setFileName('');
          }}
          placeholder={
            target === 'oral'
              ? 'Dán danh sách câu hỏi tự luận/trắc nghiệm (VD: Câu 1 [Ngoại 2] ... Đáp án: ... Red flags: ... hoặc mỗi dòng Câu hỏi | Đáp án)...'
              : 'Dán ghi chú thuốc trực Nội (VD: ## Tên thuốc / Tình huống + gạch đầu dòng xử trí + eGFR + Chống chỉ định + Tags: ...)...'
          }
          className="w-full rounded-2xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-night-950 px-3 py-2.5 text-xs sm:text-sm text-slate-900 dark:text-slate-100"
        />

        {/* Parsed Preview Section */}
        {target === 'oral' && oralDrafts.length > 0 && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs font-bold text-teal-700 dark:text-teal-300">
              <span className="inline-flex items-center gap-1.5">
                <Sparkles className="w-4 h-4" />
                Đã tách tự động {oralDrafts.length} thẻ vấn đáp (chọn {selectedCount})
              </span>
            </div>

            <div className="space-y-2 max-h-64 overflow-y-auto pr-0.5">
              {oralDrafts.map((item) => (
                <div
                  key={item.tempId}
                  className={`rounded-2xl border p-3 space-y-2 transition ${
                    item.selected
                      ? 'border-teal-500/45 bg-teal-500/5'
                      : 'border-slate-200 dark:border-slate-800 opacity-55'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setOralDrafts((prev) =>
                          prev.map((d) =>
                            d.tempId === item.tempId ? { ...d, selected: !d.selected } : d
                          )
                        )
                      }
                      className="flex items-start gap-2 text-left min-w-0 flex-1"
                    >
                      {item.selected ? (
                        <CheckSquare className="w-4 h-4 text-teal-500 shrink-0 mt-0.5" />
                      ) : (
                        <Square className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                      )}
                      <span className="text-xs font-bold text-slate-900 dark:text-white whitespace-pre-line line-clamp-3">
                        {item.question}
                      </span>
                    </button>

                    <select
                      value={item.rotation_id}
                      onChange={(e) =>
                        setOralDrafts((prev) =>
                          prev.map((d) =>
                            d.tempId === item.tempId
                              ? { ...d, rotation_id: e.target.value as RotationId }
                              : d
                          )
                        )
                      }
                      className="h-7 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-night-950 px-1.5 text-[11px] font-semibold text-slate-800 dark:text-slate-200 shrink-0"
                    >
                      {ROTATIONS.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.shortName}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="pl-6 space-y-1 text-[11px] text-slate-600 dark:text-slate-300">
                    <p>
                      <strong className="text-teal-700 dark:text-teal-300">Đáp án ({item.rubric_must_have.length} ý):</strong>{' '}
                      {item.rubric_must_have[0]}
                    </p>
                    {item.red_flags.length > 0 && (
                      <p className="text-rose-600 dark:text-rose-400">
                        <strong>Red flags:</strong> {item.red_flags[0]}
                      </p>
                    )}
                    <div className="flex flex-wrap gap-1 pt-0.5">
                      <span className="px-1.5 py-0.5 rounded bg-slate-200/70 dark:bg-night-800 text-[10px] font-semibold">
                        {getDiseaseGroupLabel(item.disease_group)}
                      </span>
                      {item.tags.map((t) => (
                        <span
                          key={t}
                          className="px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-700 dark:text-sky-300 text-[10px] font-semibold"
                        >
                          #{t}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {target === 'med' && medDrafts.length > 0 && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs font-bold text-emerald-700 dark:text-emerald-300">
              <span className="inline-flex items-center gap-1.5">
                <Sparkles className="w-4 h-4" />
                Đã tách tự động {medDrafts.length} thẻ thuốc trực Nội (chọn {selectedCount})
              </span>
            </div>

            <div className="space-y-2 max-h-64 overflow-y-auto pr-0.5">
              {medDrafts.map((item) => (
                <div
                  key={item.tempId}
                  className={`rounded-2xl border p-3 space-y-2 transition ${
                    item.selected
                      ? 'border-emerald-500/45 bg-emerald-500/5'
                      : 'border-slate-200 dark:border-slate-800 opacity-55'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setMedDrafts((prev) =>
                          prev.map((d) =>
                            d.tempId === item.tempId ? { ...d, selected: !d.selected } : d
                          )
                        )
                      }
                      className="flex items-start gap-2 text-left min-w-0 flex-1"
                    >
                      {item.selected ? (
                        <CheckSquare className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                      ) : (
                        <Square className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                      )}
                      <span className="text-xs font-bold text-slate-900 dark:text-white">
                        {item.title}
                      </span>
                    </button>

                    <select
                      value={item.category}
                      onChange={(e) =>
                        setMedDrafts((prev) =>
                          prev.map((d) =>
                            d.tempId === item.tempId
                              ? { ...d, category: e.target.value as MedCardCategory }
                              : d
                          )
                        )
                      }
                      className="h-7 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-night-950 px-1.5 text-[11px] font-semibold text-slate-800 dark:text-slate-200 shrink-0"
                    >
                      {MED_CATEGORIES.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="pl-6 space-y-1 text-[11px] text-slate-600 dark:text-slate-300">
                    <p>
                      <strong>Xử trí ({item.protocolSteps.length} ý):</strong> {item.protocolSteps[0]}
                    </p>
                    {item.egfrNotes && (
                      <p className="text-sky-700 dark:text-sky-300">
                        <strong>eGFR:</strong> {item.egfrNotes}
                      </p>
                    )}
                    {item.contraindications.length > 0 && (
                      <p className="text-rose-600 dark:text-rose-400">
                        <strong>CCĐ:</strong> {item.contraindications[0]}
                      </p>
                    )}
                    {item.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1 pt-0.5">
                        {item.tags.map((t) => (
                          <span
                            key={t}
                            className="px-1.5 py-0.5 rounded bg-slate-200/70 dark:bg-night-800 text-[10px] font-semibold"
                          >
                            #{t}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Single-Click Save All to Firestore CTA */}
        <button
          type="button"
          disabled={selectedCount === 0 || isSaving}
          onClick={handleSaveAll}
          className="w-full h-12 rounded-2xl bg-gradient-to-r from-teal-600 to-sky-600 hover:from-teal-500 hover:to-sky-500 text-white font-bold text-sm shadow-lg flex items-center justify-center gap-2 disabled:opacity-45 active:scale-[0.98] transition"
        >
          <CloudUpload className="w-4 h-4" />
          {isSaving
            ? 'Đang lưu vào Firestore...'
            : `Lưu tất cả vào Firestore (${selectedCount} thẻ)`}
        </button>
      </div>
    </div>
  );
};
