import React, { useMemo, useRef, useState } from 'react';
import {
  CalendarHeart,
  Download,
  FileJson,
  FileText,
  Filter,
  Pencil,
  Search,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  DISEASE_GROUPS,
  getConsultDepartmentLabel,
  getDiseaseGroupLabel,
  getRotationById,
  ROTATION_BLOCKS,
  ROTATIONS,
  type DiseaseGroupId,
  type RotationId,
} from '@/config/rotations';
import { useApp } from '@/context/AppContext';
import type { AnonymizedCaseRecord } from '@/types/clinical';
import {
  exportYearbookJSON,
  exportYearbookMarkdown,
  parseImportedBackupJSON,
} from '@/utils/exportYearbook';

type BrowseView = 'rotations' | 'diseases';

const QUICK_SYNDROME_FILTERS = [
  'Tắc ruột',
  'Rò ruột',
  'Khó thở thanh quản',
  'Tràn dịch màng phổi',
  'Mở HMNT',
  'Bevacizumab',
  'Mở thận ra da',
  'Mở dạ dày',
];

export const JourneyTab: React.FC = () => {
  const {
    cases,
    cards,
    rotationSeeds,
    activeRotationId,
    updateCaseLesson,
    deleteCase,
    openCreateCardModal,
    importBackupData,
    showToast,
  } = useApp();

  const [browseView, setBrowseView] = useState<BrowseView>('rotations');
  const [selectedRotation, setSelectedRotation] = useState<RotationId | 'all'>('all');
  const [selectedDisease, setSelectedDisease] = useState<DiseaseGroupId | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [editingLessonId, setEditingLessonId] = useState<string | null>(null);
  const [lessonDraft, setLessonDraft] = useState('');

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // "Ngày này năm xưa" (On This Day in previous years)
  const onThisDayCases = useMemo(() => {
    const today = new Date();
    const todayMonth = today.getMonth();
    const todayDate = today.getDate();
    const currentYear = today.getFullYear();

    return cases.filter((c) => {
      const dt = new Date(c.createdAt);
      return (
        dt.getMonth() === todayMonth &&
        dt.getDate() === todayDate &&
        dt.getFullYear() < currentYear
      );
    });
  }, [cases]);

  const filteredCases = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return cases
      .filter((c) => {
        if (browseView === 'rotations' && selectedRotation !== 'all' && c.rotationId !== selectedRotation) {
          return false;
        }
        if (browseView === 'diseases' && selectedDisease !== 'all' && c.diseaseGroup !== selectedDisease) {
          return false;
        }
        if (q) {
          const corpus = [
            c.diagnosis,
            c.pathology,
            c.priorTreatment,
            c.currentStatus,
            c.paraclinical,
            c.managementDirection,
            c.personalLesson,
            c.procedureTemplate,
            c.tags.join(' '),
            getRotationById(c.rotationId).name,
            getDiseaseGroupLabel(c.diseaseGroup),
          ]
            .join(' ')
            .toLowerCase();
          if (!corpus.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [cases, browseView, selectedRotation, selectedDisease, searchQuery]);

  const selectedRotationSeed = useMemo(() => {
    if (selectedRotation === 'all') return null;
    return rotationSeeds.find((s) => s.rotation_id === selectedRotation) ?? null;
  }, [rotationSeeds, selectedRotation]);

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseImportedBackupJSON(text);
      importBackupData(parsed);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Không đọc được file JSON.';
      showToast(msg, 'error');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const renderCaseCard = (record: AnonymizedCaseRecord) => {
    const rot = getRotationById(record.rotationId);
    const isEditing = editingLessonId === record.id;

    return (
      <article
        key={record.id}
        className="rounded-2xl bg-white dark:bg-night-900 border border-slate-200 dark:border-slate-800 p-4 space-y-2.5 shadow-ios-card"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-sky-500/15 text-sky-600 dark:text-sky-300">
              {rot.name}
            </span>
            <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-teal-500/15 text-teal-700 dark:text-teal-300">
              {getDiseaseGroupLabel(record.diseaseGroup)}
            </span>
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              {new Date(record.createdAt).toLocaleDateString('vi-VN')}
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              if (window.confirm('Xóa ca lâm sàng này khỏi nhật ký?')) {
                deleteCase(record.id);
              }
            }}
            className="p-1 text-slate-400 hover:text-rose-500"
            title="Xóa ca"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>

        <div className="text-xs text-slate-500 dark:text-slate-400">
          <strong className="text-slate-700 dark:text-slate-200">
            {record.gender}, {record.estimatedAge}
          </strong>{' '}
          · Khoa mời: {getConsultDepartmentLabel(record.consultDepartment)} ·{' '}
          {record.procedureTemplate}
        </div>

        <div className="space-y-1 text-xs sm:text-sm leading-relaxed text-slate-800 dark:text-slate-200">
          {record.diagnosis && (
            <p>
              <strong className="text-slate-900 dark:text-white">CĐ:</strong> {record.diagnosis}
            </p>
          )}
          {record.pathology && (
            <p>
              <strong className="text-slate-900 dark:text-white">GPB:</strong> {record.pathology}
            </p>
          )}
          {record.priorTreatment && (
            <p>
              <strong className="text-slate-900 dark:text-white">ĐT:</strong>{' '}
              {record.priorTreatment}
            </p>
          )}
          {record.currentStatus && (
            <p>
              <strong className="text-slate-900 dark:text-white">Hiện tại:</strong>{' '}
              {record.currentStatus}
            </p>
          )}
          {record.paraclinical && (
            <p>
              <strong className="text-slate-900 dark:text-white">CLS:</strong> {record.paraclinical}
            </p>
          )}
          {record.managementDirection && (
            <p className="text-sky-700 dark:text-sky-300">
              <strong>Hướng xử trí:</strong> {record.managementDirection}
            </p>
          )}
        </div>

        {/* Personal Lesson */}
        <div className="rounded-xl bg-amber-500/10 border border-amber-500/25 p-2.5">
          <div className="flex items-center justify-between gap-2 mb-1">
            <span className="text-[11px] font-bold text-amber-800 dark:text-amber-300">
              Bài học rút ra
            </span>
            {!isEditing && (
              <button
                type="button"
                onClick={() => {
                  setEditingLessonId(record.id);
                  setLessonDraft(record.personalLesson || '');
                }}
                className="text-[11px] font-semibold text-amber-700 dark:text-amber-300 inline-flex items-center gap-1"
              >
                <Pencil className="w-3 h-3" />
                Sửa
              </button>
            )}
          </div>
          {isEditing ? (
            <div className="space-y-2">
              <textarea
                rows={2}
                value={lessonDraft}
                onChange={(e) => setLessonDraft(e.target.value)}
                className="w-full rounded-lg border border-amber-500/40 bg-white dark:bg-night-950 px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    updateCaseLesson(record.id, lessonDraft.trim());
                    setEditingLessonId(null);
                  }}
                  className="px-3 py-1 rounded-lg bg-teal-600 text-white text-xs font-bold"
                >
                  Lưu
                </button>
                <button
                  type="button"
                  onClick={() => setEditingLessonId(null)}
                  className="px-3 py-1 rounded-lg bg-slate-200 dark:bg-night-800 text-xs font-semibold"
                >
                  Hủy
                </button>
              </div>
            </div>
          ) : (
            <p className="text-xs leading-relaxed text-amber-950 dark:text-amber-100/90">
              {record.personalLesson || 'Chưa ghi bài học riêng — chạm Sửa để bổ sung.'}
            </p>
          )}
        </div>

        {/* Tags */}
        {record.tags.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {record.tags.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => setSearchQuery(tag)}
                className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-night-850 text-[10px] font-semibold text-slate-600 dark:text-slate-300"
              >
                #{tag}
              </button>
            ))}
          </div>
        )}

        {/* Create Oral Exam Card CTA */}
        <button
          type="button"
          onClick={() => openCreateCardModal(record)}
          className="w-full h-10 rounded-xl border border-teal-500/40 bg-teal-500/10 hover:bg-teal-500/15 text-teal-700 dark:text-teal-300 text-xs font-bold flex items-center justify-center gap-1.5 active:scale-[0.98] transition"
        >
          <Sparkles className="w-3.5 h-3.5" />
          {record.linkedCardId
            ? 'Tạo thêm câu hỏi vấn đáp từ ca trực này'
            : 'Tạo câu hỏi vấn đáp từ ca trực này'}
        </button>
      </article>
    );
  };

  return (
    <div className="space-y-4">
      {/* "Ngày này năm xưa" Hero Card */}
      <section className="rounded-3xl border border-amber-500/35 bg-gradient-to-br from-amber-500/15 via-teal-500/10 to-sky-500/10 p-4 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-amber-500/20 text-amber-600 dark:text-amber-300 flex items-center justify-center">
              <CalendarHeart className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Ngày này năm xưa ({new Date().toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' })})
              </h2>
              <p className="text-[11px] text-slate-600 dark:text-slate-300">
                Nhắc lại kỷ niệm trực cùng ngày các năm trước (2026–2029)
              </p>
            </div>
          </div>
        </div>

        {onThisDayCases.length > 0 ? (
          <div className="space-y-2">
            {onThisDayCases.map((mem) => (
              <div
                key={mem.id}
                className="rounded-2xl bg-white/80 dark:bg-night-900/85 border border-white/60 dark:border-slate-800 p-3 space-y-1"
              >
                <div className="flex items-center justify-between text-[11px] font-bold">
                  <span className="text-amber-700 dark:text-amber-300">
                    Năm {new Date(mem.createdAt).getFullYear()} · {getRotationById(mem.rotationId).name}
                  </span>
                  <span className="text-teal-700 dark:text-teal-300">
                    {getDiseaseGroupLabel(mem.diseaseGroup)}
                  </span>
                </div>
                <p className="text-xs font-semibold text-slate-900 dark:text-white">
                  {mem.diagnosis}
                </p>
                {mem.personalLesson && (
                  <p className="text-xs text-slate-600 dark:text-slate-300 italic">
                    “{mem.personalLesson}”
                  </p>
                )}
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            Chưa có ca trực nào trùng ngày này ở các năm trước. Mỗi ca bạn lưu hôm nay sẽ tự động xuất hiện lại tại đây vào đúng ngày này năm sau!
          </p>
        )}
      </section>

      {/* Export 3-Year Yearbook Bar */}
      <section className="rounded-2xl bg-white dark:bg-night-900 border border-slate-200 dark:border-slate-800 p-3.5 space-y-2.5 shadow-ios-card">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-100">
            <Download className="w-4 h-4 text-teal-500" />
            <span>Xuất Kỷ Yếu 3 Năm (2026–2029)</span>
          </div>
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            {cases.length} ca · {cards.length} thẻ
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => {
              exportYearbookJSON(cases, cards, activeRotationId);
              showToast('Đã tải xuống bản sao lưu Kỷ Yếu (.JSON)!');
            }}
            className="h-10 rounded-xl bg-teal-600 text-white text-xs font-bold flex items-center justify-center gap-1.5 active:scale-95 transition"
          >
            <FileJson className="w-3.5 h-3.5" />
            Xuất JSON
          </button>
          <button
            type="button"
            onClick={() => {
              exportYearbookMarkdown(cases, cards);
              showToast('Đã xuất Kỷ Yếu 3 Năm (.Markdown)!');
            }}
            className="h-10 rounded-xl bg-sky-600 text-white text-xs font-bold flex items-center justify-center gap-1.5 active:scale-95 transition"
          >
            <FileText className="w-3.5 h-3.5" />
            Markdown
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="h-10 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-night-850 text-slate-700 dark:text-slate-200 text-xs font-bold flex items-center justify-center gap-1.5 active:scale-95 transition"
          >
            <Upload className="w-3.5 h-3.5" />
            Khôi phục
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportFile}
            className="hidden"
          />
        </div>
      </section>

      {/* Browse Mode Toggle: 12 Rotations vs Disease Library */}
      <div className="p-1 rounded-2xl bg-slate-200/80 dark:bg-night-850 border border-slate-300/60 dark:border-slate-800 grid grid-cols-2 gap-1">
        <button
          type="button"
          onClick={() => setBrowseView('rotations')}
          className={`h-10 rounded-xl text-xs font-bold transition ${
            browseView === 'rotations'
              ? 'bg-white dark:bg-night-700 text-teal-700 dark:text-teal-300 shadow-sm'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          Hành Trình 12 Khoa
        </button>
        <button
          type="button"
          onClick={() => setBrowseView('diseases')}
          className={`h-10 rounded-xl text-xs font-bold transition ${
            browseView === 'diseases'
              ? 'bg-white dark:bg-night-700 text-teal-700 dark:text-teal-300 shadow-sm'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          Kho Mặt Bệnh
        </button>
      </div>

      {/* Search Bar */}
      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Tìm tắc ruột, rò ruột, khó thở thanh quản, TDMP, Bevacizumab..."
          className="w-full h-11 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-night-900 pl-10 pr-16 text-sm text-slate-900 dark:text-slate-100"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400"
          >
            Xóa
          </button>
        )}
      </div>

      {browseView === 'rotations' ? (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 inline-flex items-center gap-1">
              <Filter className="w-3.5 h-3.5" />
              Chọn khoa để lọc ca trực
            </span>
            {selectedRotation !== 'all' && (
              <button
                type="button"
                onClick={() => setSelectedRotation('all')}
                className="text-xs font-bold text-teal-600 dark:text-teal-400"
              >
                Hiện cả 12 khoa
              </button>
            )}
          </div>

          {ROTATION_BLOCKS.map((block) => {
            const blockRotations = ROTATIONS.filter((r) => r.block === block.id);
            return (
              <div key={block.id} className="space-y-1.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {block.label}
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {blockRotations.map((rot) => {
                    const countCases = cases.filter((c) => c.rotationId === rot.id).length;
                    const countCards = cards.filter((c) => c.rotation_id === rot.id).length;
                    const isSelected = selectedRotation === rot.id;
                    return (
                      <button
                        key={rot.id}
                        type="button"
                        onClick={() =>
                          setSelectedRotation(isSelected ? 'all' : rot.id)
                        }
                        className={`p-2.5 rounded-2xl border text-left transition active:scale-95 ${
                          isSelected
                            ? 'border-teal-500 bg-teal-500/15 ring-1 ring-teal-500/30'
                            : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-night-900'
                        }`}
                      >
                        <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                          {rot.shortName}
                        </p>
                        <p className="text-[10px] text-teal-600 dark:text-teal-400 font-medium truncate">
                          {rot.focusSummary}
                        </p>
                        <p className="mt-0.5 text-[10px] text-slate-500 dark:text-slate-400">
                          {countCases} ca · {countCards} thẻ
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}

          {selectedRotationSeed && (
            <div className="rounded-2xl border border-sky-500/30 bg-sky-500/10 p-3.5 text-xs text-sky-900 dark:text-sky-200 leading-relaxed">
              <strong className="block mb-0.5">
                Kinh nghiệm lâm sàng {selectedRotationSeed.rotation_name}:
              </strong>
              {selectedRotationSeed.clinical_pearl}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {/* 7 Disease Group Pills */}
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedDisease('all')}
              className={`px-3 py-1.5 rounded-full text-xs font-bold border transition ${
                selectedDisease === 'all'
                  ? 'bg-teal-600 text-white border-teal-500'
                  : 'bg-white dark:bg-night-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800'
              }`}
            >
              Tất cả ({cases.length})
            </button>
            {DISEASE_GROUPS.map((g) => {
              const count = cases.filter((c) => c.diseaseGroup === g.id).length;
              const isSelected = selectedDisease === g.id;
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setSelectedDisease(isSelected ? 'all' : g.id)}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold border transition ${
                    isSelected
                      ? 'bg-teal-600 text-white border-teal-500'
                      : 'bg-white dark:bg-night-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800'
                  }`}
                >
                  {g.label} ({count})
                </button>
              );
            })}
          </div>

          {/* Quick Syndrome Filter Chips */}
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
            {QUICK_SYNDROME_FILTERS.map((kw) => {
              const active = searchQuery.toLowerCase() === kw.toLowerCase();
              return (
                <button
                  key={kw}
                  type="button"
                  onClick={() => setSearchQuery(active ? '' : kw)}
                  className={`shrink-0 px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition ${
                    active
                      ? 'bg-amber-500 text-slate-950 border-amber-500'
                      : 'bg-slate-100 dark:bg-night-850 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800'
                  }`}
                >
                  #{kw}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Case Timeline */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Nhật ký ca lâm sàng ({filteredCases.length})
          </h3>
        </div>

        {filteredCases.length > 0 ? (
          <div className="space-y-3">{filteredCases.map(renderCaseCard)}</div>
        ) : (
          <div className="rounded-2xl bg-white dark:bg-night-900 border border-slate-200 dark:border-slate-800 p-6 text-center text-xs text-slate-500 dark:text-slate-400">
            Chưa có ca bệnh nào khớp bộ lọc hiện tại. Hãy lưu ca trực đầu tiên từ Tab 1 (Báo Bệnh)!
          </div>
        )}
      </div>
    </div>
  );
};
