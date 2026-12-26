import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookMarked,
  CheckCircle2,
  Circle,
  Eye,
  FileUp,
  Mic,
  MicOff,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  DISEASE_GROUPS,
  getDiseaseGroupLabel,
  getRotationById,
  ROTATIONS,
  type DiseaseGroupId,
  type RotationId,
} from '@/config/rotations';
import { useApp } from '@/context/AppContext';
import {
  formatDueSummary,
  getCardStateLabel,
  isCardDue,
  previewFsrsRatings,
  type FsrsGrade,
} from '@/services/fsrsService';
import type { OralExamCard } from '@/types/clinical';

type DeckFilterMode = 'due' | 'active-rotation' | 'all';

interface SpeechRecognitionEventLike {
  results: ArrayLike<{
    isFinal: boolean;
    0: { transcript: string };
  }>;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export const OralExamTab: React.FC = () => {
  const {
    cards,
    activeRotationId,
    reviewCard,
    deleteCard,
    openCreateCardModal,
    openAutoImportModal,
    showToast,
  } = useApp();

  const [filterMode, setFilterMode] = useState<DeckFilterMode>('due');
  const [rotationFilter, setRotationFilter] = useState<RotationId | 'all'>('all');
  const [diseaseFilter, setDiseaseFilter] = useState<DiseaseGroupId | 'all'>('all');

  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  const [answerDraft, setAnswerDraft] = useState('');
  const [revealed, setRevealed] = useState(false);
  const [checkedRubric, setCheckedRubric] = useState<Record<number, boolean>>({});
  const [isListening, setIsListening] = useState(false);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  const activeRotation = getRotationById(activeRotationId);

  const dueCount = useMemo(() => cards.filter((c) => isCardDue(c)).length, [cards]);

  const filteredCards = useMemo(() => {
    const now = new Date();
    return cards
      .filter((card) => {
        if (filterMode === 'due' && !isCardDue(card, now)) return false;
        if (filterMode === 'active-rotation' && card.rotation_id !== activeRotationId) return false;
        if (rotationFilter !== 'all' && card.rotation_id !== rotationFilter) return false;
        if (diseaseFilter !== 'all' && card.disease_group !== diseaseFilter) return false;
        return true;
      })
      .sort((a, b) => new Date(a.fsrs.due).getTime() - new Date(b.fsrs.due).getTime());
  }, [cards, filterMode, activeRotationId, rotationFilter, diseaseFilter]);

  const currentCard: OralExamCard | null = useMemo(() => {
    if (filteredCards.length === 0) return null;
    if (selectedCardId) {
      const found = filteredCards.find((c) => c.id === selectedCardId);
      if (found) return found;
    }
    return filteredCards[0];
  }, [filteredCards, selectedCardId]);

  const ratingOptions = useMemo(() => {
    if (!currentCard) return [];
    return previewFsrsRatings(currentCard.fsrs, new Date());
  }, [currentCard]);

  // Reset per-card UI whenever card switches
  useEffect(() => {
    setAnswerDraft('');
    setRevealed(false);
    setCheckedRubric({});
    if (recognitionRef.current && isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    }
  }, [currentCard?.id]);

  // Stop speech recognition on unmount
  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
  }, []);

  const speechSupported =
    typeof window !== 'undefined' &&
    Boolean(
      (window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown })
        .SpeechRecognition ||
        (window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown })
          .webkitSpeechRecognition
    );

  const toggleVoiceDictation = () => {
    if (!speechSupported) {
      showToast(
        'Trên iPhone, bạn có thể bấm trực tiếp biểu tượng Micro trên bàn phím iOS để đọc chính tả tiếng Việt!',
        'info'
      );
      return;
    }

    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      return;
    }

    const SpeechCtor =
      (window as unknown as { SpeechRecognition?: new () => SpeechRecognitionLike })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => SpeechRecognitionLike })
        .webkitSpeechRecognition;

    if (!SpeechCtor) return;

    const recognition = new SpeechCtor();
    recognition.lang = 'vi-VN';
    recognition.continuous = true;
    recognition.interimResults = false;

    recognition.onresult = (event: SpeechRecognitionEventLike) => {
      let appended = '';
      for (let i = 0; i < event.results.length; i += 1) {
        if (event.results[i].isFinal) {
          appended += `${event.results[i][0].transcript} `;
        }
      }
      if (appended.trim()) {
        setAnswerDraft((prev) => `${prev}${prev ? ' ' : ''}${appended.trim()}`);
      }
    };
    recognition.onerror = () => setIsListening(false);
    recognition.onend = () => setIsListening(false);

    recognitionRef.current = recognition;
    recognition.start();
    setIsListening(true);
  };

  const handleGrade = (rating: FsrsGrade, intervalLabel: string) => {
    if (!currentCard) return;
    reviewCard(currentCard.id, rating);
    showToast(`Đã chấm FSRS · Lịch ôn kế tiếp: ${intervalLabel}`, 'success');
    setSelectedCardId(null);
    setRevealed(false);
    setAnswerDraft('');
    setCheckedRubric({});
  };

  const toggleRubricItem = (idx: number) => {
    setCheckedRubric((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  const hitCount = currentCard
    ? currentCard.rubric_must_have.filter((_, idx) => checkedRubric[idx]).length
    : 0;

  return (
    <div className="space-y-4">
      {/* Header Stats & New Card Button */}
      <div className="rounded-2xl bg-white dark:bg-night-900 border border-slate-200 dark:border-slate-800 p-4 shadow-ios-card">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Luyện Vấn Đáp Lâm Sàng (FSRS 3 Năm)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Đến hạn: <strong className="text-rose-500">{dueCount}</strong> · Tổng kho:{' '}
              <strong>{cards.length}</strong> thẻ
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => openAutoImportModal('oral')}
              className="h-10 px-2.5 rounded-xl border border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-300 text-xs font-bold inline-flex items-center gap-1 active:scale-95 transition"
            >
              <FileUp className="w-3.5 h-3.5" />
              + Nạp tự động
            </button>
            <button
              type="button"
              onClick={() => openCreateCardModal(null)}
              className="h-10 px-3 rounded-xl bg-teal-600 text-white text-xs font-bold inline-flex items-center gap-1 active:scale-95 transition"
            >
              <Plus className="w-4 h-4" />
              Tạo thẻ
            </button>
          </div>
        </div>

        {/* Filter Mode Pills */}
        <div className="mt-3 flex gap-1.5 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => {
              setFilterMode('due');
              setSelectedCardId(null);
            }}
            className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-bold border transition ${
              filterMode === 'due'
                ? 'bg-rose-500 text-white border-rose-500'
                : 'bg-slate-100 dark:bg-night-850 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800'
            }`}
          >
            Đến hạn hôm nay ({dueCount})
          </button>
          <button
            type="button"
            onClick={() => {
              setFilterMode('active-rotation');
              setRotationFilter('all');
              setSelectedCardId(null);
            }}
            className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-bold border transition ${
              filterMode === 'active-rotation'
                ? 'bg-teal-600 text-white border-teal-500'
                : 'bg-slate-100 dark:bg-night-850 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800'
            }`}
          >
            Khoa trực: {activeRotation.name}
          </button>
          <button
            type="button"
            onClick={() => {
              setFilterMode('all');
              setSelectedCardId(null);
            }}
            className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-bold border transition ${
              filterMode === 'all'
                ? 'bg-sky-600 text-white border-sky-500'
                : 'bg-slate-100 dark:bg-night-850 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800'
            }`}
          >
            Tất cả ({cards.length})
          </button>
        </div>

        {/* Optional Rotation & Disease Dropdowns */}
        <div className="mt-2.5 grid grid-cols-2 gap-2">
          <select
            value={rotationFilter}
            onChange={(e) => {
              setRotationFilter(e.target.value as RotationId | 'all');
              setSelectedCardId(null);
            }}
            className="h-9 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-night-950 px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200"
          >
            <option value="all">Lọc 12 khoa: Tất cả</option>
            {ROTATIONS.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>

          <select
            value={diseaseFilter}
            onChange={(e) => {
              setDiseaseFilter(e.target.value as DiseaseGroupId | 'all');
              setSelectedCardId(null);
            }}
            className="h-9 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-night-950 px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200"
          >
            <option value="all">Nhóm bệnh: Tất cả</option>
            {DISEASE_GROUPS.map((g) => (
              <option key={g.id} value={g.id}>
                {g.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Active Study Card */}
      {currentCard ? (
        <div className="rounded-3xl bg-white dark:bg-night-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4 shadow-ios-card">
          {/* Card Metadata Badges */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-sky-500/15 text-sky-600 dark:text-sky-300 border border-sky-500/25">
                {getRotationById(currentCard.rotation_id).name}
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-teal-500/15 text-teal-700 dark:text-teal-300 border border-teal-500/25">
                {getDiseaseGroupLabel(currentCard.disease_group)}
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 dark:bg-night-800 text-slate-500 dark:text-slate-400">
                {getCardStateLabel(currentCard.fsrs.state)} · {currentCard.fsrs.reps} lần ôn
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                if (window.confirm('Xóa thẻ vấn đáp này khỏi kho FSRS?')) {
                  deleteCard(currentCard.id);
                }
              }}
              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 transition"
              title="Xóa thẻ"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-1.5 text-[11px] font-medium text-amber-700 dark:text-amber-300">
            <BookMarked className="w-3.5 h-3.5 shrink-0" />
            <span>{currentCard.guideline_ref}</span>
          </div>

          {/* Case Vignette */}
          <div className="rounded-2xl bg-slate-50 dark:bg-night-950 border border-slate-200/80 dark:border-slate-800 p-3.5 space-y-1.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Tình huống lâm sàng
            </p>
            <p className="text-sm leading-relaxed text-slate-800 dark:text-slate-200">
              {currentCard.case_vignette}
            </p>
          </div>

          {/* Oral Exam Question */}
          <div className="space-y-1">
            <p className="text-[11px] font-bold uppercase tracking-wider text-teal-600 dark:text-teal-400">
              Câu hỏi vấn đáp
            </p>
            <p className="text-[15px] font-bold leading-snug text-slate-900 dark:text-white">
              {currentCard.question}
            </p>
          </div>

          {/* Active Recall Input with iOS Dictation & Web Speech Support */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-bold text-slate-600 dark:text-slate-300">
                Trả lời của bạn (hỗ trợ giọng nói / iOS Dictation)
              </label>
              <button
                type="button"
                onClick={toggleVoiceDictation}
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold inline-flex items-center gap-1 transition active:scale-95 ${
                  isListening
                    ? 'bg-rose-500 text-white animate-pulse'
                    : 'bg-slate-100 dark:bg-night-800 text-slate-700 dark:text-slate-200'
                }`}
              >
                {isListening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                {isListening ? 'Đang nghe...' : 'Nói (Micro)'}
              </button>
            </div>
            <textarea
              rows={3}
              lang="vi"
              value={answerDraft}
              onChange={(e) => setAnswerDraft(e.target.value)}
              placeholder="Gõ nhanh các ý chính hoặc chạm biểu tượng Micro trên bàn phím iPhone (iOS Dictation) để trả lời vấn đáp..."
              className="w-full rounded-2xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-night-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>

          {!revealed ? (
            <button
              type="button"
              onClick={() => setRevealed(true)}
              className="w-full h-12 rounded-2xl bg-slate-900 dark:bg-teal-600 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg active:scale-[0.98] transition"
            >
              <Eye className="w-4 h-4" />
              Xem đáp án &amp; Rubric
            </button>
          ) : (
            <div className="space-y-4 pt-2 border-t border-slate-200 dark:border-slate-800">
              {/* Interactive Rubric Checklist */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold uppercase tracking-wider text-teal-700 dark:text-teal-300">
                    Checklist Rubric bắt buộc (chạm để tự chấm ý đạt)
                  </p>
                  <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-teal-500/15 text-teal-700 dark:text-teal-300">
                    {hitCount}/{currentCard.rubric_must_have.length} ý
                  </span>
                </div>

                <div className="space-y-2">
                  {currentCard.rubric_must_have.map((point, idx) => {
                    const checked = Boolean(checkedRubric[idx]);
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => toggleRubricItem(idx)}
                        className={`w-full text-left p-3 rounded-2xl border flex items-start gap-2.5 transition ${
                          checked
                            ? 'bg-emerald-500/10 border-emerald-500/40 text-slate-900 dark:text-slate-100'
                            : 'bg-slate-50 dark:bg-night-950 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200'
                        }`}
                      >
                        {checked ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                        ) : (
                          <Circle className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                        )}
                        <span className="text-xs sm:text-sm leading-relaxed">{point}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* RED FLAGS BOX */}
              {currentCard.red_flags.length > 0 && (
                <div className="rounded-2xl border-2 border-rose-500/60 bg-rose-500/10 p-3.5 space-y-2">
                  <div className="flex items-center gap-1.5 text-rose-600 dark:text-rose-400 text-xs font-extrabold uppercase tracking-wider">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>Red Flags · Bẫy lâm sàng / Chống chỉ định tuyệt đối</span>
                  </div>
                  <ul className="space-y-1.5">
                    {currentCard.red_flags.map((flag, idx) => (
                      <li
                        key={idx}
                        className="text-xs sm:text-sm leading-relaxed text-rose-900 dark:text-rose-200 flex gap-2"
                      >
                        <span className="font-bold text-rose-500">•</span>
                        <span>{flag}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* 4-Level FSRS Rating Buttons */}
              <div className="space-y-2 pt-1">
                <p className="text-center text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  Tự chấm mức độ nhớ (ts-fsrs tự tính lịch ôn tiếp)
                </p>
                <div className="grid grid-cols-4 gap-2">
                  {ratingOptions.map((opt) => (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => handleGrade(opt.rating, opt.intervalLabel)}
                      className={`py-2.5 px-1.5 rounded-2xl border flex flex-col items-center justify-center transition active:scale-95 ${opt.colorClass}`}
                    >
                      <span className="text-xs font-extrabold">{opt.label}</span>
                      <span className="mt-0.5 text-[10px] font-semibold opacity-85">
                        {opt.intervalLabel}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-3xl bg-white dark:bg-night-900 border border-slate-200 dark:border-slate-800 p-6 text-center space-y-3">
          <div className="mx-auto w-12 h-12 rounded-2xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center">
            <Sparkles className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            {cards.length === 0
              ? 'Kho câu hỏi vấn đáp đang trống'
              : filterMode === 'due'
                ? 'Xuất sắc! Đã hoàn thành hết thẻ đến hạn hôm nay'
                : 'Chưa có thẻ vấn đáp nào trong bộ lọc này'}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            {cards.length === 0
              ? 'Bấm "+ Nạp tự động" để dán ghi chú thô / danh sách câu hỏi hoặc tải file (.txt, .md, .json, .csv), hay tự tạo thẻ mới từ các ca trực đã lưu.'
              : `Bạn có thể chuyển sang xem toàn bộ ${cards.length} thẻ để ôn trước, hoặc nạp thêm thẻ mới.`}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            {cards.length > 0 && filterMode !== 'all' && (
              <button
                type="button"
                onClick={() => {
                  setFilterMode('all');
                  setRotationFilter('all');
                  setDiseaseFilter('all');
                }}
                className="h-10 px-4 rounded-xl bg-slate-100 dark:bg-night-800 text-slate-700 dark:text-slate-200 text-xs font-bold inline-flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Xem tất cả ({cards.length})
              </button>
            )}
            <button
              type="button"
              onClick={() => openAutoImportModal('oral')}
              className="h-10 px-4 rounded-xl bg-sky-600 text-white text-xs font-bold inline-flex items-center gap-1.5 active:scale-95 transition"
            >
              <FileUp className="w-4 h-4" />
              + Nạp tự động
            </button>
            <button
              type="button"
              onClick={() => openCreateCardModal(null)}
              className="h-10 px-4 rounded-xl bg-teal-600 text-white text-xs font-bold inline-flex items-center gap-1.5 active:scale-95 transition"
            >
              <Plus className="w-4 h-4" />
              Tạo thẻ mới
            </button>
          </div>
        </div>
      )}

      {/* Deck Quick Switcher List */}
      {filteredCards.length > 1 && (
        <div className="rounded-2xl bg-white dark:bg-night-900 border border-slate-200 dark:border-slate-800 p-3.5 space-y-2">
          <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
            Danh sách thẻ trong bộ lọc ({filteredCards.length})
          </p>
          <div className="space-y-1.5 max-h-60 overflow-y-auto">
            {filteredCards.map((card) => {
              const isCurrent = currentCard?.id === card.id;
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => setSelectedCardId(card.id)}
                  className={`w-full text-left p-2.5 rounded-xl border transition ${
                    isCurrent
                      ? 'border-teal-500 bg-teal-500/10'
                      : 'border-slate-200/70 dark:border-slate-800 bg-slate-50/70 dark:bg-night-950'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] font-semibold">
                    <span className="text-teal-600 dark:text-teal-400">
                      {getRotationById(card.rotation_id).name} ·{' '}
                      {getDiseaseGroupLabel(card.disease_group)}
                    </span>
                    <span className="text-slate-500 dark:text-slate-400">
                      {formatDueSummary(card.fsrs.due)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs font-medium text-slate-800 dark:text-slate-200 line-clamp-1">
                    {card.question}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
