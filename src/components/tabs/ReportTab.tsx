import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  CheckSquare,
  ClipboardCheck,
  ClipboardCopy,
  ClipboardPaste,
  Clock,
  Eye,
  EyeOff,
  Info,
  Lock,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Square,
  Wand2,
} from 'lucide-react';
import {
  CONSULT_DEPARTMENTS,
  DISEASE_GROUPS,
  getDiseaseGroupLabel,
  getRotationById,
  type ConsultDepartmentId,
  type DiseaseGroupId,
} from '@/config/rotations';
import {
  createDefaultXntpChecklist,
  getTemplateById,
  PROCEDURE_TEMPLATES,
  XNTP_CHECKLIST_ITEMS,
} from '@/config/templates';
import { useApp } from '@/context/AppContext';
import type {
  AnonymizedCaseRecord,
  ClinicalReportDraft,
  EphemeralPatientPII,
  PatientGender,
  SurgeryConsentStatus,
  XntpItemId,
} from '@/types/clinical';
import {
  anonymizeDraftToCase,
  auditClinicalReport,
  formatViberReport,
  parseAndScrubViberMessage,
  SAMPLE_VIBER_MESSAGE,
  summarizeXntpChecklist,
} from '@/utils/viberParser';

type ReportMode = 'compose' | 'paste';

const LAST_MEAL_PRESETS = ['06:00', '08:00', '12:00', '18:00', 'Nhịn >8h'];

async function copyTextSafe(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fall through to textarea fallback for iOS Safari
  }
  try {
    const el = document.createElement('textarea');
    el.value = text;
    el.setAttribute('readonly', '');
    el.style.position = 'fixed';
    el.style.opacity = '0';
    document.body.appendChild(el);
    el.select();
    el.setSelectionRange(0, text.length);
    const ok = document.execCommand('copy');
    document.body.removeChild(el);
    return ok;
  } catch {
    return false;
  }
}

export const ReportTab: React.FC = () => {
  const { activeRotationId, addCase, showToast, openCreateCardModal } = useApp();
  const activeRotation = getRotationById(activeRotationId);

  const [mode, setMode] = useState<ReportMode>('compose');

  // === MODE A: RAM-ONLY PII STATE (NEVER SAVED TO STORAGE OR FIREBASE) ===
  const [pii, setPii] = useState<EphemeralPatientPII>({
    fullName: '',
    birthYear: '',
    gender: 'Nam',
    patientId: '',
  });

  const [draft, setDraft] = useState<ClinicalReportDraft>(() => {
    const firstTpl = PROCEDURE_TEMPLATES[0];
    return {
      consultDepartment: activeRotationId,
      templateId: firstTpl.id,
      diseaseGroup: activeRotation.defaultDiseaseGroups[0] || firstTpl.suggestedDiseaseGroup,
      diagnosis: '',
      pathology: '',
      priorTreatment: '',
      currentStatus: '',
      lastMealTime: '',
      paraclinical: '',
      xntpChecklist: createDefaultXntpChecklist(false),
      ckbcnkStatus: 'Đủ',
      ckbcnkDetail: '',
      surgeryConsent: 'Đã tư vấn & đồng ý',
      proposal: firstTpl.defaultProposal,
      personalLesson: '',
    };
  });

  const [showPreview, setShowPreview] = useState(true);
  const [highlightMissingMeal, setHighlightMissingMeal] = useState(false);
  const [lastSavedCase, setLastSavedCase] = useState<AnonymizedCaseRecord | null>(null);

  // === MODE B: PASTE FROM VIBER ===
  const [rawViber, setRawViber] = useState('');
  const [viberOverrides, setViberOverrides] = useState<{
    consultDepartment?: ConsultDepartmentId;
    diseaseGroup?: DiseaseGroupId;
    diagnosis?: string;
    pathology?: string;
    priorTreatment?: string;
    currentStatus?: string;
    paraclinical?: string;
    managementDirection?: string;
    personalLesson: string;
  }>({ personalLesson: '' });

  const xntpSummary = useMemo(
    () => summarizeXntpChecklist(draft.xntpChecklist),
    [draft.xntpChecklist]
  );

  const auditItems = useMemo(() => auditClinicalReport(draft), [draft]);
  const warningAuditCount = useMemo(
    () => auditItems.filter((item) => item.level === 'warning').length,
    [auditItems]
  );

  const viberPreviewText = useMemo(() => formatViberReport(draft, pii), [draft, pii]);

  const parsedViber = useMemo(() => {
    if (!rawViber.trim()) return null;
    return parseAndScrubViberMessage(rawViber, activeRotationId);
  }, [rawViber, activeRotationId]);

  const handleSelectTemplate = (templateId: string) => {
    const tpl = getTemplateById(templateId);
    setDraft((prev) => ({
      ...prev,
      templateId: tpl.id,
      diseaseGroup: tpl.suggestedDiseaseGroup,
      proposal: tpl.defaultProposal,
      currentStatus: prev.currentStatus.trim() ? prev.currentStatus : tpl.defaultStatusHint,
      paraclinical: prev.paraclinical.trim() ? prev.paraclinical : tpl.defaultClsHint,
    }));
  };

  const toggleXntpItem = (id: XntpItemId) => {
    setDraft((prev) => ({
      ...prev,
      xntpChecklist: {
        ...prev.xntpChecklist,
        [id]: !prev.xntpChecklist[id],
      },
    }));
  };

  const setAllXntpItems = (checked: boolean) => {
    setDraft((prev) => ({
      ...prev,
      xntpChecklist: createDefaultXntpChecklist(checked),
    }));
  };

  const handleResetModeA = () => {
    const tpl = getTemplateById(draft.templateId);
    setPii({ fullName: '', birthYear: '', gender: 'Nam', patientId: '' });
    setHighlightMissingMeal(false);
    setDraft({
      consultDepartment: activeRotationId,
      templateId: tpl.id,
      diseaseGroup: tpl.suggestedDiseaseGroup,
      diagnosis: '',
      pathology: '',
      priorTreatment: '',
      currentStatus: '',
      lastMealTime: '',
      paraclinical: '',
      xntpChecklist: createDefaultXntpChecklist(false),
      ckbcnkStatus: 'Đủ',
      ckbcnkDetail: '',
      surgeryConsent: 'Đã tư vấn & đồng ý',
      proposal: tpl.defaultProposal,
      personalLesson: '',
    });
    showToast('Đã làm sạch form báo bệnh (và xóa RAM hành chính).', 'info');
  };

  const handleCopyOnlyCleanMessage = async () => {
    const missingMeal = !draft.lastMealTime.trim();
    setHighlightMissingMeal(missingMeal);

    const copied = await copyTextSafe(viberPreviewText);
    if (!copied) {
      showToast('Không thể copy tự động — hãy chọn đoạn văn trong khung xem trước.', 'warning');
      setShowPreview(true);
      return;
    }

    if (missingMeal) {
      showToast('Đã copy tin nhắn! Nhắc nhẹ: ô "Ăn bữa cuối" vẫn đang trống.', 'warning');
    } else {
      showToast('Đã copy tin nhắn sạch sẵn sàng dán gửi Viber/Zalo!', 'success');
    }
  };

  const handleCopyAndSaveModeA = async () => {
    if (!draft.diagnosis.trim() && !draft.currentStatus.trim()) {
      showToast('Hãy nhập ít nhất Chẩn đoán (CĐ) hoặc Hiện/Khám trước khi báo bệnh.', 'warning');
      return;
    }

    const missingMeal = !draft.lastMealTime.trim();
    setHighlightMissingMeal(missingMeal);

    const reportText = formatViberReport(draft, pii);
    const copied = await copyTextSafe(reportText);

    // Strip all PII strictly before creating persisted record (RAM-only guarantee)
    const anonymizedRecord = anonymizeDraftToCase(draft, pii, activeRotationId);
    addCase(anonymizedRecord);
    setLastSavedCase(anonymizedRecord);

    // Immediately wipe RAM-only PII
    setPii({ fullName: '', birthYear: '', gender: pii.gender, patientId: '' });

    if (copied) {
      if (missingMeal) {
        showToast(
          'Đã copy gửi Viber/Zalo & lưu ca ẩn danh! Nhắc nhẹ: bạn chưa điền giờ "Ăn bữa cuối".',
          'warning'
        );
      } else {
        showToast('Đã copy tin gửi Viber/Zalo & lưu ca ẩn danh (đã xóa sạch Tên/NS/ID)!', 'success');
      }
    } else {
      showToast('Đã lưu ca ẩn danh! Hãy bấm Xem trước để copy tin nhắn thủ công.', 'warning');
      setShowPreview(true);
    }
  };

  const handlePasteFromClipboard = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        setRawViber(text);
        setViberOverrides({ personalLesson: '' });
        showToast('Đã dán tin nhắn từ Clipboard & chạy bộ lọc ẩn danh!');
      } else {
        showToast('Clipboard đang trống.', 'info');
      }
    } catch {
      showToast('Trình duyệt không cho đọc Clipboard tự động — hãy nhấn giữ ô bên dưới để dán.', 'info');
    }
  };

  const handleLoadSampleViber = () => {
    setRawViber(SAMPLE_VIBER_MESSAGE);
    setViberOverrides({
      personalLesson:
        'Không đặt stent kim loại đại tràng trên BN mới dùng Bevacizumab; nếu tăng chướng/nguy cơ vỡ manh tràng -> mở HMNT kiểu quai an toàn.',
    });
  };

  const handleSaveModeB = () => {
    if (!parsedViber) {
      showToast('Hãy dán tin nhắn báo bệnh từ Viber trước.', 'warning');
      return;
    }

    const diagnosis = viberOverrides.diagnosis ?? parsedViber.diagnosis;
    const pathology = viberOverrides.pathology ?? parsedViber.pathology;
    const priorTreatment = viberOverrides.priorTreatment ?? parsedViber.priorTreatment;
    const currentStatus = viberOverrides.currentStatus ?? parsedViber.currentStatus;
    const paraclinical = viberOverrides.paraclinical ?? parsedViber.paraclinical;
    const managementDirection =
      viberOverrides.managementDirection ?? parsedViber.managementDirection;

    const newRecord: AnonymizedCaseRecord = {
      id: `case-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      createdAt: new Date().toISOString(),
      source: 'viber-paste',
      rotationId: activeRotationId,
      consultDepartment: viberOverrides.consultDepartment ?? parsedViber.consultDepartment,
      diseaseGroup: viberOverrides.diseaseGroup ?? parsedViber.diseaseGroup,
      procedureTemplate: 'Ca hay từ nhóm trực Viber',
      gender: parsedViber.gender,
      estimatedAge: parsedViber.estimatedAge,
      diagnosis: diagnosis || 'Ca hội chẩn từ nhóm trực',
      pathology,
      priorTreatment,
      currentStatus,
      paraclinical,
      xntpSummary: '',
      ckbcnkSummary: '',
      managementDirection,
      personalLesson: viberOverrides.personalLesson.trim(),
      tags: parsedViber.tags,
    };

    addCase(newRecord);
    setLastSavedCase(newRecord);
    setRawViber('');
    setViberOverrides({ personalLesson: '' });
    showToast('Đã ẩn danh hóa & lưu ca hay vào Nhật ký + Kho bệnh lý!');
  };

  return (
    <div className="space-y-4">
      {/* iOS Segmented Control: Mode A / Mode B */}
      <div className="p-1 rounded-2xl bg-slate-200/80 dark:bg-night-850 border border-slate-300/60 dark:border-slate-800 grid grid-cols-2 gap-1">
        <button
          type="button"
          onClick={() => setMode('compose')}
          className={`h-10 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 ${
            mode === 'compose'
              ? 'bg-white dark:bg-night-700 text-teal-700 dark:text-teal-300 shadow-sm'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          <ClipboardCopy className="w-3.5 h-3.5" />
          A · Soạn Báo Bệnh Trực
        </button>
        <button
          type="button"
          onClick={() => setMode('paste')}
          className={`h-10 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 ${
            mode === 'paste'
              ? 'bg-white dark:bg-night-700 text-teal-700 dark:text-teal-300 shadow-sm'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          <ClipboardPaste className="w-3.5 h-3.5" />
          B · Dán Ca Hay Viber
        </button>
      </div>

      {/* Instant Convert-to-Oral-Exam Banner after saving a case */}
      {lastSavedCase && (
        <div className="rounded-2xl border border-teal-500/40 bg-teal-500/10 p-3.5 flex flex-col gap-2.5">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2 text-teal-700 dark:text-teal-300">
              <Check className="w-4 h-4 shrink-0" />
              <span className="text-xs font-bold">
                Đã lưu ca ẩn danh ({lastSavedCase.gender}, {lastSavedCase.estimatedAge} ·{' '}
                {getDiseaseGroupLabel(lastSavedCase.diseaseGroup)})
              </span>
            </div>
            <button
              type="button"
              onClick={() => setLastSavedCase(null)}
              className="text-[11px] text-slate-500 underline"
            >
              Ẩn
            </button>
          </div>
          <button
            type="button"
            onClick={() => openCreateCardModal(lastSavedCase)}
            className="w-full h-10 rounded-xl bg-teal-600 text-white text-xs font-bold flex items-center justify-center gap-1.5 active:scale-[0.98] transition"
          >
            <Sparkles className="w-4 h-4" />
            Tạo câu hỏi vấn đáp từ ca trực này
          </button>
        </div>
      )}

      {mode === 'compose' ? (
        <div className="space-y-4">
          {/* Quick Procedure / Consult Template Chips */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Mẫu thủ thuật / Hội chẩn nhanh
              </span>
              <button
                type="button"
                onClick={handleResetModeA}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
              >
                <RotateCcw className="w-3 h-3" />
                Xóa trắng
              </button>
            </div>
            <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1 -mx-4 px-4">
              {PROCEDURE_TEMPLATES.map((tpl) => {
                const selected = draft.templateId === tpl.id;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => handleSelectTemplate(tpl.id)}
                    className={`shrink-0 px-3 py-2 rounded-xl text-xs font-semibold border transition active:scale-95 ${
                      selected
                        ? 'bg-teal-600 text-white border-teal-500 shadow-sm'
                        : 'bg-white dark:bg-night-850 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    {tpl.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Khoa mời & Nhóm bệnh lý */}
          <div className="rounded-2xl bg-white dark:bg-night-900 border border-slate-200 dark:border-slate-800 p-4 space-y-3 shadow-ios-card">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                  Khoa mời hội chẩn
                </label>
                <select
                  value={draft.consultDepartment}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      consultDepartment: e.target.value as ConsultDepartmentId,
                    }))
                  }
                  className="w-full h-11 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-night-950 px-3 text-sm font-medium text-slate-900 dark:text-slate-100"
                >
                  {CONSULT_DEPARTMENTS.map((dept) => (
                    <option key={dept.id} value={dept.id}>
                      {dept.displayLabel}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                  Nhóm bệnh lý (gắn nhãn lưu kho)
                </label>
                <select
                  value={draft.diseaseGroup}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      diseaseGroup: e.target.value as DiseaseGroupId,
                    }))
                  }
                  className="w-full h-11 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-night-950 px-3 text-sm font-medium text-slate-900 dark:text-slate-100"
                >
                  {DISEASE_GROUPS.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* RAM-ONLY PII SHIELD */}
          <div className="rounded-2xl border border-emerald-500/35 bg-emerald-500/[0.06] dark:bg-emerald-500/[0.08] p-4 space-y-3">
            <div className="flex items-start gap-2">
              <Lock className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-bold text-emerald-800 dark:text-emerald-300">
                  Hành chính tạm (RAM-only · Không gửi lên server/Firebase)
                </p>
                <p className="text-[11px] text-emerald-700/80 dark:text-emerald-200/75">
                  Chỉ dùng để xuất tin copy Viber/Zalo — tự động xóa sạch Tên, Năm sinh, ID khi lưu kỷ niệm.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-12 gap-2.5">
              <div className="col-span-8">
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Họ tên BN
                </label>
                <input
                  type="text"
                  autoComplete="off"
                  value={pii.fullName}
                  onChange={(e) => setPii((p) => ({ ...p, fullName: e.target.value }))}
                  placeholder="NGUYỄN VĂN A"
                  className="w-full h-10 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-night-950 px-3 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>
              <div className="col-span-4">
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Giới
                </label>
                <div className="grid grid-cols-2 h-10 rounded-xl border border-slate-300 dark:border-slate-700 overflow-hidden bg-white dark:bg-night-950">
                  {(['Nam', 'Nữ'] as PatientGender[]).map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setPii((p) => ({ ...p, gender: g }))}
                      className={`text-xs font-bold transition ${
                        pii.gender === g
                          ? 'bg-teal-600 text-white'
                          : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {g}
                    </button>
                  ))}
                </div>
              </div>
              <div className="col-span-5">
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Năm sinh
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  maxLength={4}
                  value={pii.birthYear}
                  onChange={(e) =>
                    setPii((p) => ({ ...p, birthYear: e.target.value.replace(/\D/g, '') }))
                  }
                  placeholder="1964"
                  className="w-full h-10 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-night-950 px-3 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>
              <div className="col-span-7">
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Mã ID (8–10 số)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  value={pii.patientId}
                  onChange={(e) => setPii((p) => ({ ...p, patientId: e.target.value }))}
                  placeholder="2401234567"
                  className="w-full h-10 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-night-950 px-3 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>
          </div>

          {/* Clinical Form Fields */}
          <div className="rounded-2xl bg-white dark:bg-night-900 border border-slate-200 dark:border-slate-800 p-4 space-y-3 shadow-ios-card">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                CĐ (Chẩn đoán)
              </label>
              <input
                type="text"
                value={draft.diagnosis}
                onChange={(e) => setDraft((d) => ({ ...d, diagnosis: e.target.value }))}
                placeholder="VD: Tắc ruột do K đại tràng sigma cT4N1M1 di căn gan"
                className="w-full h-11 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-night-950 px-3 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                  GPB (Giải phẫu bệnh)
                </label>
                <input
                  type="text"
                  value={draft.pathology}
                  onChange={(e) => setDraft((d) => ({ ...d, pathology: e.target.value }))}
                  placeholder="VD: Carcinôm tuyến biệt hóa vừa"
                  className="w-full h-11 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-night-950 px-3 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                  ĐT (Đã điều trị / Bevacizumab / Kháng đông)
                </label>
                <input
                  type="text"
                  value={draft.priorTreatment}
                  onChange={(e) => setDraft((d) => ({ ...d, priorTreatment: e.target.value }))}
                  placeholder="VD: FOLFOX + Bevacizumab C4 (cách 10 ngày), không dùng kháng đông"
                  className="w-full h-11 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-night-950 px-3 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                Hiện / Khám lâm sàng (Sinh hiệu, SpO2, khám bụng/phổi/đường thở)
              </label>
              <textarea
                rows={3}
                value={draft.currentStatus}
                onChange={(e) => setDraft((d) => ({ ...d, currentStatus: e.target.value }))}
                placeholder="Tỉnh, SH ổn (M, HA, T, SpO2), khám lâm sàng..."
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-night-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                CLS (CT / Nội soi / Siêu âm / XQ)
              </label>
              <textarea
                rows={2}
                value={draft.paraclinical}
                onChange={(e) => setDraft((d) => ({ ...d, paraclinical: e.target.value }))}
                placeholder="CT bụng / Nội soi TMH / Siêu âm màng phổi / XN nổi bật..."
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-night-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          {/* PRE-OP PREPARATION CARD: Ăn bữa cuối + XNTP 8-item Checklist + CKBCNK + Tư vấn mổ */}
          <div className="rounded-2xl bg-white dark:bg-night-900 border border-slate-200 dark:border-slate-800 p-4 space-y-4 shadow-ios-card">
            <h3 className="text-xs font-bold uppercase tracking-wider text-teal-700 dark:text-teal-300 flex items-center gap-1.5">
              <ClipboardCheck className="w-4 h-4" />
              Chuẩn bị mổ / Thủ thuật
            </h3>

            {/* 1. Dedicated Last Meal Time Field */}
            <div
              className={`rounded-xl border p-3 space-y-2 transition ${
                highlightMissingMeal && !draft.lastMealTime.trim()
                  ? 'border-amber-500 bg-amber-500/10 ring-1 ring-amber-500/40'
                  : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-night-950'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-amber-500" />
                  Ăn bữa cuối (giờ / thời điểm ăn cuối)
                </label>
                {!draft.lastMealTime.trim() && (
                  <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400">
                    Chưa nhập
                  </span>
                )}
              </div>

              <input
                type="text"
                value={draft.lastMealTime}
                onChange={(e) => {
                  setDraft((d) => ({ ...d, lastMealTime: e.target.value }));
                  if (e.target.value.trim()) setHighlightMissingMeal(false);
                }}
                placeholder="Nhập nhanh VD: 08:00, 8h, 18h30 hoặc Nhịn >8h"
                className="w-full h-10 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-night-900 px-3 text-sm text-slate-900 dark:text-slate-100"
              />

              <div className="flex flex-wrap gap-1.5">
                {LAST_MEAL_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      setDraft((d) => ({ ...d, lastMealTime: preset }));
                      setHighlightMissingMeal(false);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition active:scale-95 ${
                      draft.lastMealTime === preset
                        ? 'bg-teal-600 text-white border-teal-500'
                        : 'bg-white dark:bg-night-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            {/* 2. Fixed 8-Item XNTP Checklist */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
                    Checklist XNTP tiền phẫu ({xntpSummary.checkedCount}/{xntpSummary.totalCount})
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setAllXntpItems(true)}
                    className="px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold active:scale-95 transition"
                  >
                    Chọn đủ 8/8
                  </button>
                  {xntpSummary.checkedCount > 0 && (
                    <button
                      type="button"
                      onClick={() => setAllXntpItems(false)}
                      className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-night-800 text-slate-500 dark:text-slate-400 text-[11px] font-semibold"
                    >
                      Bỏ hết
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {XNTP_CHECKLIST_ITEMS.map((item) => {
                  const checked = Boolean(draft.xntpChecklist[item.id]);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => toggleXntpItem(item.id)}
                      className={`p-2.5 rounded-xl border text-left flex items-start gap-2 transition active:scale-[0.98] ${
                        checked
                          ? 'border-emerald-500/50 bg-emerald-500/10 text-slate-900 dark:text-white'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-night-950 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {checked ? (
                        <CheckSquare className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                      ) : (
                        <Square className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                      )}
                      <div className="min-w-0">
                        <p className="text-xs font-bold leading-tight">{item.label}</p>
                        {item.validity && (
                          <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                            {item.validity}
                          </p>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Auto-generated XNTP summary badge */}
              <div
                className={`rounded-xl px-3 py-2 text-xs font-semibold border ${
                  xntpSummary.isComplete
                    ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300'
                    : 'border-amber-500/40 bg-amber-500/10 text-amber-900 dark:text-amber-200'
                }`}
              >
                {xntpSummary.summaryText}
              </div>
            </div>

            {/* 3. CKBCNK & Tư vấn / Đồng ý mổ */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-night-950 p-2.5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                    CKBCNK
                  </span>
                  <div className="flex gap-1">
                    {(['Đủ', 'Đang bổ sung'] as const).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setDraft((d) => ({ ...d, ckbcnkStatus: st }))}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
                          draft.ckbcnkStatus === st
                            ? st === 'Đủ'
                              ? 'bg-emerald-600 text-white'
                              : 'bg-amber-500 text-slate-950'
                            : 'bg-slate-200 dark:bg-night-800 text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>
                {draft.ckbcnkStatus === 'Đang bổ sung' && (
                  <input
                    type="text"
                    value={draft.ckbcnkDetail}
                    onChange={(e) => setDraft((d) => ({ ...d, ckbcnkDetail: e.target.value }))}
                    placeholder="VD: Đang mời Nội tim mạch / Gây mê..."
                    className="w-full h-9 rounded-lg border border-amber-500/40 bg-white dark:bg-night-900 px-2.5 text-xs text-slate-900 dark:text-slate-100"
                  />
                )}
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-night-950 p-2.5 space-y-2">
                <span className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                  Tư vấn / Đồng ý mổ
                </span>
                <div className="grid grid-cols-2 gap-1">
                  {(['Đã tư vấn & đồng ý', 'Chưa / Đang tư vấn'] as SurgeryConsentStatus[]).map(
                    (st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setDraft((d) => ({ ...d, surgeryConsent: st }))}
                        className={`px-2 py-1.5 rounded-lg text-[11px] font-bold transition ${
                          draft.surgeryConsent === st
                            ? st === 'Đã tư vấn & đồng ý'
                              ? 'bg-emerald-600 text-white'
                              : 'bg-amber-500 text-slate-950'
                            : 'bg-slate-200 dark:bg-night-800 text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        {st === 'Đã tư vấn & đồng ý' ? 'Đã đồng ý' : 'Chưa / Đang TV'}
                      </button>
                    )
                  )}
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                Nội dung mời thủ thuật / Xin định hướng (cuối tin nhắn)
              </label>
              <textarea
                rows={2}
                value={draft.proposal}
                onChange={(e) => setDraft((d) => ({ ...d, proposal: e.target.value }))}
                placeholder="VD: mở HMNT giải áp cấp cứu / hội chẩn xin định hướng..."
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-night-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-teal-700 dark:text-teal-300 mb-1">
                Ghi chú bài học riêng (tùy chọn · chỉ lưu vào sổ tay, không gửi Viber/Zalo)
              </label>
              <input
                type="text"
                value={draft.personalLesson}
                onChange={(e) => setDraft((d) => ({ ...d, personalLesson: e.target.value }))}
                placeholder="VD: Lưu ý mốc ngưng Bevacizumab 4–6 tuần..."
                className="w-full h-10 rounded-xl border border-teal-500/35 bg-teal-500/5 px-3 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          {/* AUTOMATIC AUDIT PANEL ("Rà soát thiếu sót") */}
          <section className="rounded-2xl border border-amber-500/40 bg-white dark:bg-night-900 p-4 space-y-2.5 shadow-ios-card">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                <AlertTriangle
                  className={`w-4 h-4 ${warningAuditCount > 0 ? 'text-amber-500' : 'text-emerald-500'}`}
                />
                Rà soát thiếu sót tự động
              </h3>
              <span
                className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                  warningAuditCount > 0
                    ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                    : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                }`}
              >
                {warningAuditCount > 0 ? `${warningAuditCount} cần bổ sung` : 'Đầy đủ cơ bản'}
              </span>
            </div>

            {auditItems.length === 0 ? (
              <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 p-3 flex items-center gap-2 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Thông tin chuẩn bị mổ và CLS đặc thù đã đầy đủ!</span>
              </div>
            ) : (
              <div className="space-y-1.5">
                {auditItems.map((item) => (
                  <div
                    key={item.id}
                    className={`rounded-xl border px-3 py-2 text-xs leading-relaxed flex items-start gap-2 ${
                      item.level === 'warning'
                        ? 'border-amber-500/40 bg-amber-500/10 text-amber-950 dark:text-amber-200'
                        : 'border-sky-500/30 bg-sky-500/10 text-sky-900 dark:text-sky-200'
                    }`}
                  >
                    {item.level === 'warning' ? (
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                    ) : (
                      <Info className="w-3.5 h-3.5 text-sky-500 shrink-0 mt-0.5" />
                    )}
                    <div>
                      <span className="font-bold">{item.category}: </span>
                      <span>{item.message}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Live Clean Viber/Zalo Preview */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-night-900 overflow-hidden shadow-ios-card">
            <div className="px-4 py-3 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setShowPreview((v) => !v)}
                className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-200"
              >
                {showPreview ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                Xem trước tin nhắn sạch (Viber / Zalo)
              </button>
              <button
                type="button"
                onClick={handleCopyOnlyCleanMessage}
                className="px-2.5 py-1 rounded-lg bg-sky-500/15 text-sky-700 dark:text-sky-300 text-[11px] font-bold inline-flex items-center gap-1 active:scale-95 transition"
              >
                <ClipboardCopy className="w-3.5 h-3.5" />
                Copy nhanh
              </button>
            </div>
            {showPreview && (
              <div className="px-4 pb-4">
                <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed rounded-xl bg-slate-100 dark:bg-night-950 border border-slate-200 dark:border-slate-800 p-3 text-slate-800 dark:text-slate-200">
                  {viberPreviewText}
                </pre>
              </div>
            )}
          </div>

          {/* Primary 1-Hand CTA */}
          <button
            type="button"
            onClick={handleCopyAndSaveModeA}
            className="w-full h-14 rounded-2xl bg-gradient-to-r from-teal-600 to-sky-600 hover:from-teal-500 hover:to-sky-500 text-white font-bold text-sm shadow-lg shadow-teal-600/25 flex items-center justify-center gap-2 active:scale-[0.98] transition"
          >
            <ClipboardCopy className="w-5 h-5" />
            Copy gửi Viber/Zalo &amp; Lưu kỷ niệm
          </button>
        </div>
      ) : (
        /* === MODE B: PASTE GOOD CASE FROM VIBER === */
        <div className="space-y-4">
          <div className="rounded-2xl bg-white dark:bg-night-900 border border-slate-200 dark:border-slate-800 p-4 space-y-3 shadow-ios-card">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-200">
                Dán tin nhắn báo bệnh từ nhóm trực Viber
              </label>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handlePasteFromClipboard}
                  className="px-2.5 py-1.5 rounded-lg bg-teal-500/15 text-teal-700 dark:text-teal-300 text-[11px] font-bold inline-flex items-center gap-1 active:scale-95 transition"
                >
                  <ClipboardPaste className="w-3.5 h-3.5" />
                  Dán nhanh
                </button>
                <button
                  type="button"
                  onClick={handleLoadSampleViber}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-night-800 text-slate-600 dark:text-slate-300 text-[11px] font-bold inline-flex items-center gap-1 active:scale-95 transition"
                >
                  <Wand2 className="w-3.5 h-3.5" />
                  Tin mẫu
                </button>
              </div>
            </div>

            <textarea
              rows={6}
              value={rawViber}
              onChange={(e) => {
                setRawViber(e.target.value);
                setViberOverrides({ personalLesson: viberOverrides.personalLesson });
              }}
              placeholder="Dán nguyên văn tin nhắn từ nhóm trực Viber vào đây. Bộ lọc Regex sẽ tự động nhận diện và xóa sạch Họ tên, Năm sinh, Mã ID (8–10 số), Số phòng trước khi lưu..."
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-night-950 px-3 py-2.5 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>

          {parsedViber && (
            <div className="space-y-3.5">
              {/* Regex Scrub Audit Bar */}
              <div className="rounded-2xl border border-emerald-500/35 bg-emerald-500/10 p-3.5 space-y-2">
                <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300 text-xs font-bold">
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span>Bộ lọc Regex đã tự động ẩn danh hóa dữ liệu bệnh nhân</span>
                </div>
                <div className="flex flex-wrap gap-1.5 text-[11px] font-semibold">
                  <span className="px-2 py-0.5 rounded-full bg-white/70 dark:bg-night-900/70 text-emerald-700 dark:text-emerald-300">
                    Tên đã xóa: {parsedViber.scrubStats.names}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-white/70 dark:bg-night-900/70 text-emerald-700 dark:text-emerald-300">
                    Năm sinh: {parsedViber.scrubStats.birthYears}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-white/70 dark:bg-night-900/70 text-emerald-700 dark:text-emerald-300">
                    Mã ID: {parsedViber.scrubStats.patientIds}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-white/70 dark:bg-night-900/70 text-emerald-700 dark:text-emerald-300">
                    Số phòng: {parsedViber.scrubStats.rooms}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-teal-600/15 text-teal-700 dark:text-teal-300">
                    Giữ lại: {parsedViber.gender} · {parsedViber.estimatedAge}
                  </span>
                </div>
              </div>

              {/* Extracted Editable Clinical Fields */}
              <div className="rounded-2xl bg-white dark:bg-night-900 border border-slate-200 dark:border-slate-800 p-4 space-y-3 shadow-ios-card">
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">
                      Khoa mời (tự nhận diện)
                    </label>
                    <select
                      value={viberOverrides.consultDepartment ?? parsedViber.consultDepartment}
                      onChange={(e) =>
                        setViberOverrides((o) => ({
                          ...o,
                          consultDepartment: e.target.value as ConsultDepartmentId,
                        }))
                      }
                      className="w-full h-10 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-night-950 px-2.5 text-xs font-semibold text-slate-900 dark:text-slate-100"
                    >
                      {CONSULT_DEPARTMENTS.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.displayLabel}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">
                      Nhóm bệnh lý (tự phân loại)
                    </label>
                    <select
                      value={viberOverrides.diseaseGroup ?? parsedViber.diseaseGroup}
                      onChange={(e) =>
                        setViberOverrides((o) => ({
                          ...o,
                          diseaseGroup: e.target.value as DiseaseGroupId,
                        }))
                      }
                      className="w-full h-10 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-night-950 px-2.5 text-xs font-semibold text-slate-900 dark:text-slate-100"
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
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                    CĐ (bóc tách tự động)
                  </label>
                  <input
                    type="text"
                    value={viberOverrides.diagnosis ?? parsedViber.diagnosis}
                    onChange={(e) => setViberOverrides((o) => ({ ...o, diagnosis: e.target.value }))}
                    className="w-full h-10 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-night-950 px-3 text-sm text-slate-900 dark:text-slate-100"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                      GPB
                    </label>
                    <input
                      type="text"
                      value={viberOverrides.pathology ?? parsedViber.pathology}
                      onChange={(e) =>
                        setViberOverrides((o) => ({ ...o, pathology: e.target.value }))
                      }
                      className="w-full h-10 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-night-950 px-3 text-sm text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                      ĐT (Đã điều trị)
                    </label>
                    <input
                      type="text"
                      value={viberOverrides.priorTreatment ?? parsedViber.priorTreatment}
                      onChange={(e) =>
                        setViberOverrides((o) => ({ ...o, priorTreatment: e.target.value }))
                      }
                      className="w-full h-10 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-night-950 px-3 text-sm text-slate-900 dark:text-slate-100"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                    Hướng xử trí thực tế của BS trực
                  </label>
                  <textarea
                    rows={3}
                    value={viberOverrides.managementDirection ?? parsedViber.managementDirection}
                    onChange={(e) =>
                      setViberOverrides((o) => ({ ...o, managementDirection: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-night-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-teal-700 dark:text-teal-300 mb-1">
                    Bài học rút ra của tôi
                  </label>
                  <textarea
                    rows={2}
                    value={viberOverrides.personalLesson}
                    onChange={(e) =>
                      setViberOverrides((o) => ({ ...o, personalLesson: e.target.value }))
                    }
                    placeholder="Ghi lại điểm hay, kinh nghiệm chỉ định hoặc bẫy lâm sàng rút ra từ ca này..."
                    className="w-full rounded-xl border border-teal-500/40 bg-teal-500/5 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                  />
                </div>

                <details className="text-xs">
                  <summary className="cursor-pointer font-semibold text-slate-500 dark:text-slate-400">
                    Kiểm tra văn bản sau khi lọc sạch PII
                  </summary>
                  <pre className="mt-2 whitespace-pre-wrap font-sans rounded-xl bg-slate-100 dark:bg-night-950 p-3 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800">
                    {parsedViber.anonymizedPreview}
                  </pre>
                </details>
              </div>

              <button
                type="button"
                onClick={handleSaveModeB}
                className="w-full h-14 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-bold text-sm shadow-lg shadow-emerald-600/20 flex items-center justify-center gap-2 active:scale-[0.98] transition"
              >
                <ShieldAlert className="w-5 h-5" />
                Lưu Ca Ẩn Danh Vào Kho Bệnh Lý
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
