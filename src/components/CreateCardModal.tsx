import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckSquare, Sparkles, X } from 'lucide-react';
import {
  DISEASE_GROUPS,
  getRotationById,
  ROTATIONS,
  type DiseaseGroupId,
  type RotationId,
} from '@/config/rotations';
import { useApp } from '@/context/AppContext';

export const CreateCardModal: React.FC = () => {
  const {
    cardModalOpen,
    cardDraftSourceCase,
    closeCreateCardModal,
    activeRotationId,
    addCard,
  } = useApp();

  const [rotationId, setRotationId] = useState<RotationId>(activeRotationId);
  const [diseaseGroup, setDiseaseGroup] = useState<DiseaseGroupId>('tieu-hoa');
  const [guidelineRef, setGuidelineRef] = useState('');
  const [caseVignette, setCaseVignette] = useState('');
  const [question, setQuestion] = useState('');
  const [rubricText, setRubricText] = useState('');
  const [redFlagsText, setRedFlagsText] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!cardModalOpen) return;
    setError(null);
    if (cardDraftSourceCase) {
      const rot = getRotationById(cardDraftSourceCase.rotationId);
      setRotationId(cardDraftSourceCase.rotationId);
      setDiseaseGroup(cardDraftSourceCase.diseaseGroup);
      setGuidelineRef(`Kinh nghiệm trực ${rot.name}`);

      const parts: string[] = [
        `Bệnh nhân ${cardDraftSourceCase.gender.toLowerCase()}, ${cardDraftSourceCase.estimatedAge}.`,
      ];
      if (cardDraftSourceCase.diagnosis) parts.push(`CĐ: ${cardDraftSourceCase.diagnosis}.`);
      if (cardDraftSourceCase.pathology) parts.push(`GPB: ${cardDraftSourceCase.pathology}.`);
      if (cardDraftSourceCase.priorTreatment)
        parts.push(`ĐT: ${cardDraftSourceCase.priorTreatment}.`);
      if (cardDraftSourceCase.currentStatus)
        parts.push(`Hiện tại: ${cardDraftSourceCase.currentStatus}.`);
      if (cardDraftSourceCase.paraclinical)
        parts.push(`CLS: ${cardDraftSourceCase.paraclinical}.`);

      setCaseVignette(parts.join(' '));
      setQuestion(
        `Với bệnh cảnh trên (${cardDraftSourceCase.procedureTemplate || 'ca lâm sàng'}), hãy nêu chỉ định xử trí, bước chuẩn bị bắt buộc và các nguy cơ cần tránh?`
      );
      const initialRubric = [
        cardDraftSourceCase.managementDirection
          ? `Hướng xử trí thực tế: ${cardDraftSourceCase.managementDirection}`
          : '',
        cardDraftSourceCase.personalLesson
          ? `Bài học lâm sàng: ${cardDraftSourceCase.personalLesson}`
          : '',
      ]
        .filter(Boolean)
        .join('\n');
      setRubricText(initialRubric);
      setRedFlagsText('');
    } else {
      const rot = getRotationById(activeRotationId);
      setRotationId(activeRotationId);
      setDiseaseGroup(rot.defaultDiseaseGroups[0] || 'tieu-hoa');
      setGuidelineRef(`NCCN / Kinh nghiệm trực ${rot.name}`);
      setCaseVignette('');
      setQuestion('');
      setRubricText('');
      setRedFlagsText('');
    }
  }, [cardModalOpen, cardDraftSourceCase, activeRotationId]);

  if (!cardModalOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const rubricList = rubricText
      .split(/\r?\n/)
      .map((s) => s.replace(/^[-•*\d.)\s]+/, '').trim())
      .filter(Boolean);
    const redFlagsList = redFlagsText
      .split(/\r?\n/)
      .map((s) => s.replace(/^[-•*⚠️\d.)\s]+/, '').trim())
      .filter(Boolean);

    if (!caseVignette.trim() || !question.trim()) {
      setError('Vui lòng nhập đầy đủ Bệnh cảnh lâm sàng và Câu hỏi vấn đáp.');
      return;
    }
    if (rubricList.length === 0) {
      setError('Vui lòng nhập ít nhất 1 ý bắt buộc trong Rubric đáp án.');
      return;
    }

    addCard({
      rotation_id: rotationId,
      disease_group: diseaseGroup,
      guideline_ref: guidelineRef || 'Kinh nghiệm trực',
      case_vignette: caseVignette,
      question,
      rubric_must_have: rubricList,
      red_flags: redFlagsList,
      source_case_id: cardDraftSourceCase?.id,
    });
    closeCreateCardModal();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/70 backdrop-blur-sm"
      onClick={closeCreateCardModal}
    >
      <div
        className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-white dark:bg-night-900 border-t sm:border border-slate-200 dark:border-slate-800 p-5 pb-safe shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-2xl bg-teal-500/15 text-teal-500 flex items-center justify-center">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {cardDraftSourceCase
                  ? 'Tạo Thẻ Vấn Đáp Từ Ca Trực'
                  : 'Tạo Thẻ Vấn Đáp Lâm Sàng Mới'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Tự động xếp lịch lặp lại ngắt quãng FSRS (2026–2029)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={closeCreateCardModal}
            className="w-9 h-9 rounded-full bg-slate-100 dark:bg-night-800 flex items-center justify-center text-slate-500"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Khoa lâm sàng (12 khoa)
              </label>
              <select
                value={rotationId}
                onChange={(e) => setRotationId(e.target.value as RotationId)}
                className="w-full h-11 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-night-950 px-3 text-sm text-slate-900 dark:text-slate-100"
              >
                {ROTATIONS.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name} ({r.blockLabel})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Nhóm bệnh lý
              </label>
              <select
                value={diseaseGroup}
                onChange={(e) => setDiseaseGroup(e.target.value as DiseaseGroupId)}
                className="w-full h-11 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-night-950 px-3 text-sm text-slate-900 dark:text-slate-100"
              >
                {DISEASE_GROUPS.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Nguồn Guideline / Tham khảo
            </label>
            <input
              type="text"
              value={guidelineRef}
              onChange={(e) => setGuidelineRef(e.target.value)}
              placeholder="Ví dụ: NCCN Colon Cancer 2026 / Kinh nghiệm trực Ngoại 2"
              className="w-full h-11 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-night-950 px-3 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Tình huống lâm sàng (Case Vignette – đã ẩn danh)
            </label>
            <textarea
              rows={3}
              value={caseVignette}
              onChange={(e) => setCaseVignette(e.target.value)}
              placeholder="Bệnh nhân nam ~60 tuổi, CĐ..., GPB..., ĐT..., hiện tại..."
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-night-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Câu hỏi vấn đáp
            </label>
            <textarea
              rows={2}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ví dụ: Hãy trình bày chỉ định thủ thuật, thời điểm an toàn và theo dõi hậu phẫu?"
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-night-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="flex items-center gap-1.5 text-xs font-semibold text-teal-700 dark:text-teal-300 mb-1">
              <CheckSquare className="w-3.5 h-3.5" />
              Rubric bắt buộc phải nêu (mỗi ý 1 dòng)
            </label>
            <textarea
              rows={4}
              value={rubricText}
              onChange={(e) => setRubricText(e.target.value)}
              placeholder={'Ý bắt buộc 1...\nÝ bắt buộc 2...\nÝ bắt buộc 3...'}
              className="w-full rounded-xl border border-teal-500/40 bg-teal-500/5 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="flex items-center gap-1.5 text-xs font-semibold text-rose-600 dark:text-rose-400 mb-1">
              <AlertTriangle className="w-3.5 h-3.5" />
              Red Flags — Bẫy lâm sàng / Chống chỉ định tuyệt đối (mỗi ý 1 dòng)
            </label>
            <textarea
              rows={3}
              value={redFlagsText}
              onChange={(e) => setRedFlagsText(e.target.value)}
              placeholder={'Chống chỉ định tuyệt đối 1...\nBẫy trực cần tránh 2...'}
              className="w-full rounded-xl border border-rose-500/40 bg-rose-500/5 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>

          {error && (
            <p className="text-xs font-medium text-rose-500">{error}</p>
          )}

          <button
            type="submit"
            className="w-full h-12 rounded-2xl bg-teal-600 hover:bg-teal-500 text-white font-bold text-sm shadow-lg shadow-teal-600/20 active:scale-[0.98] transition"
          >
            Lưu Thẻ Vấn Đáp Vào Lịch FSRS
          </button>
        </form>
      </div>
    </div>
  );
};
