import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertOctagon,
  AlertTriangle,
  BookOpen,
  Calculator,
  ClipboardCopy,
  ExternalLink,
  FileUp,
  Pencil,
  Pill,
  Pin,
  Plus,
  Search,
  ShieldAlert,
  ShieldCheck,
  Syringe,
  Trash2,
} from 'lucide-react';
import {
  getMedCategoryConfig,
  HEME_GRADE_TABLE,
  HOSPITAL_ANTIBIOTICS,
  MED_CATEGORIES,
  ORIGINAL_NOTE_DOCS_URL,
} from '@/config/internalMedCards';
import {
  DISEASE_GROUPS,
  getRotationById,
  inferDiseaseGroupFromText,
  type DiseaseGroupId,
} from '@/config/rotations';
import { useApp } from '@/context/AppContext';
import { MedCardModal } from '@/components/MedCardModal';
import type { AnonymizedCaseRecord, InternalMedCard, MedCardCategory, PatientGender } from '@/types/clinical';
import { detectPotentialPII } from '@/utils/autoImporter';
import { extractClinicalTags } from '@/utils/viberParser';

type InternalSubView = 'cards' | 'tables' | 'calculators';

async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fallback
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

export const InternalCallTab: React.FC = () => {
  const {
    medCards,
    activeRotationId,
    togglePinMedCard,
    deleteMedCard,
    addCase,
    openAutoImportModal,
    showToast,
  } = useApp();

  const [subView, setSubView] = useState<InternalSubView>('cards');
  const [searchQuery, setSearchQuery] = useState('');
  const [abxSearchQuery, setAbxSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<MedCardCategory | 'all'>('all');
  const [medModalOpen, setMedModalOpen] = useState(false);
  const [editingMedCard, setEditingMedCard] = useState<InternalMedCard | null>(null);

  // === CALCULATOR STATES ===
  // 1. Morphine rescue
  const [morphineTotal24h, setMorphineTotal24h] = useState('');
  const [morphineRoute, setMorphineRoute] = useState<'PO' | 'IV/SC'>('PO');

  // 2. Lovenox / Anticoagulant
  const [lovenoxWeight, setLovenoxWeight] = useState('');
  const [lovenoxMode, setLovenoxMode] = useState<'treatment' | 'prophylaxis'>('treatment');
  const [lovenoxLowEgfr, setLovenoxLowEgfr] = useState(false);

  // 3. Basal Insulin
  const [insulinWeight, setInsulinWeight] = useState('');
  const [hba1cTier, setHba1cTier] = useState<'lt9' | 'gte9'>('lt9');

  // 4. Electrolytes / Renal / Glucose quick alert
  const [egfrInput, setEgfrInput] = useState('');
  const [potassiumInput, setPotassiumInput] = useState('');
  const [sodiumInput, setSodiumInput] = useState('');
  const [glucoseInput, setGlucoseInput] = useState('');

  // Quick Anonymous Shift Case Saver (with strict PII blocker)
  const [quickGender, setQuickGender] = useState<PatientGender>('Nam');
  const [quickEstAge, setQuickEstAge] = useState('');
  const [quickDiseaseGroup, setQuickDiseaseGroup] = useState<DiseaseGroupId>('phoi');
  const [quickNote, setQuickNote] = useState('');
  const [piiBlockReasons, setPiiBlockReasons] = useState<string[]>([]);

  // Filtered & pinned-first med cards (natural numeric order for 1..23)
  const filteredMedCards = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...medCards]
      .filter((c) => {
        if (categoryFilter !== 'all' && c.category !== categoryFilter) return false;
        if (!q) return true;
        const corpus = [
          c.title,
          c.summary,
          c.protocolSteps.join(' '),
          c.egfrNotes,
          c.contraindications.join(' '),
          c.tags.join(' '),
        ]
          .join(' ')
          .toLowerCase();
        return corpus.includes(q);
      })
      .sort((a, b) => {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
        return a.title.localeCompare(b.title, 'vi', { numeric: true });
      });
  }, [medCards, searchQuery, categoryFilter]);

  const filteredAntibiotics = useMemo(() => {
    const q = abxSearchQuery.trim().toLowerCase();
    if (!q) return HOSPITAL_ANTIBIOTICS;
    return HOSPITAL_ANTIBIOTICS.filter((item) =>
      `${item.brand} ${item.generic} ${item.note} ${item.warning || ''}`
        .toLowerCase()
        .includes(q)
    );
  }, [abxSearchQuery]);

  // === LIVE CALCULATOR OUTPUTS ===
  const morphineCalc = useMemo(() => {
    const total = parseFloat(morphineTotal24h);
    if (!Number.isFinite(total) || total <= 0) return null;
    const oneTenth = Math.round((total / 10) * 10) / 10;
    const oneFifth = Math.round((total / 5) * 10) / 10;
    return { total, oneTenth, oneFifth };
  }, [morphineTotal24h]);

  const lovenoxCalc = useMemo(() => {
    const kg = parseFloat(lovenoxWeight);
    if (!Number.isFinite(kg) || kg <= 0) return null;
    const treatmentQ12 = Math.round(kg * 1); // 1 mg/kg q12h
    const treatmentQ24 = Math.round(kg * 1.5); // 1.5 mg/kg q24h
    const lowEgfrTreatment = Math.round(kg * 1); // 1 mg/kg q24h if eGFR <30
    const prophylaxis = lovenoxLowEgfr ? '20–30 mg TDD q24h' : kg >= 100 ? '40 mg TDD q12h hoặc 60 mg q24h' : '40 mg TDD q24h';
    return { kg, treatmentQ12, treatmentQ24, lowEgfrTreatment, prophylaxis };
  }, [lovenoxWeight, lovenoxLowEgfr]);

  const insulinCalc = useMemo(() => {
    const kg = parseFloat(insulinWeight);
    if (!Number.isFinite(kg) || kg <= 0) return null;
    const minRate = hba1cTier === 'lt9' ? 0.1 : 0.2;
    const maxRate = hba1cTier === 'lt9' ? 0.2 : 0.3;
    const minUnits = Math.max(4, Math.round(kg * minRate));
    const maxUnits = Math.max(6, Math.round(kg * maxRate));
    return { kg, minRate, maxRate, minUnits, maxUnits };
  }, [insulinWeight, hba1cTier]);

  const labAlerts = useMemo(() => {
    const alerts: Array<{ level: 'critical' | 'warning' | 'ok'; label: string; detail: string }> = [];

    const egfr = parseFloat(egfrInput);
    if (Number.isFinite(egfr)) {
      if (egfr < 15) {
        alerts.push({
          level: 'critical',
          label: `eGFR ${egfr} mL/phút — Suy thận giai đoạn cuối`,
          detail: 'Chỉnh liều toàn bộ kháng sinh/thuốc thải thận; tránh Morphine kéo dài, NSAID, thuốc cản quang; hội chẩn Thận lọc máu.',
        });
      } else if (egfr < 30) {
        alerts.push({
          level: 'critical',
          label: `eGFR ${egfr} mL/phút — Suy thận nặng (<30)`,
          detail: 'Giảm liều Cefepime (tránh bệnh não), Meropenem, Lovenox (1 mg/kg q24h hoặc UFH), tránh tích tụ Morphine (M6G).',
        });
      } else if (egfr < 60) {
        alerts.push({
          level: 'warning',
          label: `eGFR ${egfr} mL/phút — Giảm chức năng thận`,
          detail: 'Kiểm tra chỉnh liều kháng sinh (Cefepime/Pip-Tazo/Levofloxacin) & hóa chất độc thận (Cisplatin).',
        });
      } else {
        alerts.push({
          level: 'ok',
          label: `eGFR ${egfr} mL/phút — Chức năng thận tạm ổn`,
          detail: 'Vẫn đối chiếu cân nặng & chức năng gan trước khi y lệnh.',
        });
      }
    }

    const k = parseFloat(potassiumInput);
    if (Number.isFinite(k)) {
      if (k >= 6.5) {
        alerts.push({
          level: 'critical',
          label: `K+ ${k} mmol/L — TĂNG KALI NGUY KỊCH`,
          detail: 'Đo ECG cấp cứu NGAY! Bảo vệ cơ tim bằng Calcium gluconate 10% TM nếu ECG biến đổi + Insulin/Glucose + loại trừ TLS/suy thận.',
        });
      } else if (k >= 5.5) {
        alerts.push({
          level: 'warning',
          label: `K+ ${k} mmol/L — Tăng Kali máu`,
          detail: 'Đo ECG 12 chuyển đạo, ngưng dịch chứa K+, cân nhắc Insulin+Glucose / lợi tiểu / kiểm tra lại mẫu tán huyết.',
        });
      } else if (k < 3.0) {
        alerts.push({
          level: 'critical',
          label: `K+ ${k} mmol/L — HẠ KALI NẶNG (<3,0)`,
          detail: 'Nguy cơ xoắn đỉnh/loạn nhịp thất! Đo ECG, bù KCl tĩnh mạch pha loãng kiểm soát tốc độ + bù MgSO4 song song.',
        });
      } else if (k < 3.5) {
        alerts.push({
          level: 'warning',
          label: `K+ ${k} mmol/L — Hạ Kali nhẹ`,
          detail: 'Ưu tiên bù KCl đường uống nếu dung nạp và kiểm tra Mg2+.',
        });
      } else {
        alerts.push({
          level: 'ok',
          label: `K+ ${k} mmol/L — Bình thường (3,5–5,0)`,
          detail: 'Trong giới hạn an toàn.',
        });
      }
    }

    const na = parseFloat(sodiumInput);
    if (Number.isFinite(na)) {
      if (na < 120) {
        alerts.push({
          level: 'critical',
          label: `Na+ ${na} mmol/L — HẠ NATRI NẶNG (<120)`,
          detail: 'Nguy cơ phù não/co giật! Nếu có triệu chứng thần kinh nặng -> NaCl 3% bolus; GIỚI HẠN tăng Na+ ≤6–8 mEq/L/24h tránh ODS.',
        });
      } else if (na < 135) {
        alerts.push({
          level: 'warning',
          label: `Na+ ${na} mmol/L — Hạ Natri máu`,
          detail: 'Đánh giá thể tích tuần hoàn & SIADH (đặc biệt K phổi/đầu cổ); tránh truyền NaCl 0,9% đại trà nếu SIADH.',
        });
      } else if (na > 145) {
        alerts.push({
          level: 'warning',
          label: `Na+ ${na} mmol/L — Tăng Natri máu`,
          detail: 'Đánh giá mất nước tự do, tính thiếu hụt nước, hạ Na+ từ từ ≤8–10 mEq/L/24h.',
        });
      } else {
        alerts.push({
          level: 'ok',
          label: `Na+ ${na} mmol/L — Bình thường (135–145)`,
          detail: 'Trong giới hạn an toàn.',
        });
      }
    }

    const glu = parseFloat(glucoseInput);
    if (Number.isFinite(glu)) {
      const mgDl = Math.round(glu * 18);
      if (glu < 3.9) {
        alerts.push({
          level: 'critical',
          label: `ĐH ${glu} mmol/L (~${mgDl} mg/dL) — HẠ ĐƯỜNG HUYẾT`,
          detail: 'Xử trí ngay Glucose 30% TM (nếu lơ mơ/không uống được) hoặc uống đường nhanh, đo lại sau 15 phút!',
        });
      } else if (glu >= 14.0) {
        alerts.push({
          level: 'critical',
          label: `ĐH ${glu} mmol/L (~${mgDl} mg/dL) — TĂNG ĐH NẶNG`,
          detail: 'Kiểm tra khí máu / Ceton loại trừ DKA-HHS, bù dịch, hội chẩn/dùng Insulin chỉnh theo phác đồ (lưu ý BN dùng Corticoid).',
        });
      } else if (glu >= 10.0) {
        alerts.push({
          level: 'warning',
          label: `ĐH ${glu} mmol/L (~${mgDl} mg/dL) — Tăng đường huyết`,
          detail: 'Theo dõi đường huyết mao mạch định kỳ, đặc biệt nếu đang truyền Dexamethasone/Methylprednisolone.',
        });
      } else {
        alerts.push({
          level: 'ok',
          label: `ĐH ${glu} mmol/L (~${mgDl} mg/dL) — Ổn định`,
          detail: 'Trong ngưỡng mục tiêu nội viện tham khảo.',
        });
      }
    }

    return alerts;
  }, [egfrInput, potassiumInput, sodiumInput, glucoseInput]);

  // Build concise clinical snippet for Viber/Zalo
  const buildShiftMessageSnippet = () => {
    const lines: string[] = [`[Ghi chú trực Nội · ${getRotationById(activeRotationId).name}]`];
    if (quickNote.trim()) {
      lines.push(`- Tình huống/Xử trí: ${quickNote.trim()}`);
    }
    if (morphineCalc) {
      lines.push(
        `- Morphine cứu hộ (${morphineRoute}, tổng ${morphineCalc.total} mg/24h): gợi ý 1/10 = ${morphineCalc.oneTenth} mg | 1/5 = ${morphineCalc.oneFifth} mg.`
      );
    }
    if (lovenoxCalc) {
      const doseTxt =
        lovenoxMode === 'treatment'
          ? lovenoxLowEgfr
            ? `~${lovenoxCalc.lowEgfrTreatment} mg TDD q24h (eGFR <30 -> cân nhắc UFH)`
            : `~${lovenoxCalc.treatmentQ12} mg TDD q12h (hoặc ${lovenoxCalc.treatmentQ24} mg q24h)`
          : lovenoxCalc.prophylaxis;
      lines.push(
        `- Lovenox (${lovenoxCalc.kg} kg · ${lovenoxMode === 'treatment' ? 'Điều trị' : 'Dự phòng'}): nháp ${doseTxt}. [Nhắc hội chẩn Gây mê/Huyết học trước thủ thuật]`
      );
    }
    if (insulinCalc) {
      lines.push(
        `- Insulin nền (${insulinCalc.kg} kg, HbA1c ${hba1cTier === 'lt9' ? '<9%' : '≥9%'}): nháp khởi đầu ${insulinCalc.minUnits}–${insulinCalc.maxUnits} UI/ngày (${insulinCalc.minRate}–${insulinCalc.maxRate} UI/kg).`
      );
    }
    const labBits: string[] = [];
    if (egfrInput.trim()) labBits.push(`eGFR ${egfrInput}`);
    if (potassiumInput.trim()) labBits.push(`K+ ${potassiumInput}`);
    if (sodiumInput.trim()) labBits.push(`Na+ ${sodiumInput}`);
    if (glucoseInput.trim()) labBits.push(`ĐH ${glucoseInput} mmol/L`);
    if (labBits.length > 0) {
      lines.push(`- XN nhanh: ${labBits.join(' | ')}`);
    }
    const crit = labAlerts.filter((a) => a.level !== 'ok').map((a) => a.label);
    if (crit.length > 0) {
      lines.push(`- Cảnh báo: ${crit.join('; ')}`);
    }
    lines.push('(*Tính nháp tham khảo — cần đối chiếu y lệnh & phác đồ khoa*)');
    return lines.join('\n');
  };

  const handleCopyToShiftMessage = async () => {
    const snippet = buildShiftMessageSnippet();
    const ok = await copyTextToClipboard(snippet);
    if (ok) {
      showToast('Đã copy đoạn ghi chú trực sang Clipboard — sẵn sàng dán vào Viber/Zalo!');
    } else {
      showToast('Không thể truy cập Clipboard tự động.', 'warning');
    }
  };

  const handleCopyMedCardToShiftMessage = async (card: InternalMedCard) => {
    const lines = [
      `[Tra cứu trực Nội] ${card.title}`,
      ...card.protocolSteps.slice(0, 3).map((s, i) => `${i + 1}. ${s}`),
    ];
    if (card.egfrNotes) lines.push(`- Lưu ý eGFR: ${card.egfrNotes}`);
    if (card.contraindications[0]) lines.push(`- CCĐ/Lưu ý đỏ: ${card.contraindications[0]}`);
    lines.push('(*Đối chiếu y lệnh/phác đồ khoa trước khi thực hiện*)');

    const ok = await copyTextToClipboard(lines.join('\n'));
    if (ok) {
      showToast(`Đã copy tóm tắt "${card.title}" sang Viber/Zalo!`);
    }
  };

  const handleSaveAnonymousInternalCase = () => {
    const snippet = buildShiftMessageSnippet();
    const piiCheck = detectPotentialPII(quickNote);

    if (piiCheck.hasPII) {
      setPiiBlockReasons(piiCheck.reasons);
      showToast('CHẶN LƯU: Phát hiện nghi ngờ Tên hoặc Mã ID bệnh nhân! Hãy xóa trước khi lưu.', 'error');
      return;
    }

    setPiiBlockReasons([]);
    if (!quickNote.trim() && !morphineCalc && !lovenoxCalc && !insulinCalc && labAlerts.length === 0) {
      showToast('Hãy nhập ghi chú xử trí hoặc thông số tính nháp trước khi lưu ca.', 'warning');
      return;
    }

    const inferredDisease = quickNote.trim()
      ? inferDiseaseGroupFromText(quickNote, quickDiseaseGroup)
      : quickDiseaseGroup;

    const record: AnonymizedCaseRecord = {
      id: `case-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      createdAt: new Date().toISOString(),
      source: 'compose',
      rotationId: activeRotationId,
      consultDepartment: activeRotationId,
      diseaseGroup: inferredDisease,
      procedureTemplate: 'Xử trí trực Nội & Thuốc',
      gender: quickGender,
      estimatedAge: quickEstAge.trim() ? `~${quickEstAge.replace(/\D/g, '')} tuổi` : 'Không rõ tuổi',
      diagnosis: quickNote.trim().split('\n')[0] || 'Ca xử trí trực Nội Ung bướu',
      pathology: '',
      priorTreatment: '',
      currentStatus: labAlerts.map((a) => a.label).join('; '),
      paraclinical: '',
      xntpSummary: '',
      ckbcnkSummary: '',
      managementDirection: snippet,
      personalLesson: '',
      tags: Array.from(new Set(['Trực Nội', ...extractClinicalTags(snippet)])),
    };

    addCase(record);
    setQuickNote('');
    showToast('Đã lưu ca trực Nội ẩn danh vào Hành trình & Firestore!');
  };

  return (
    <div className="space-y-4">
      {/* Header + Action Buttons */}
      <div className="rounded-2xl bg-white dark:bg-night-900 border border-slate-200 dark:border-slate-800 p-4 shadow-ios-card space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
              <Syringe className="w-4 h-4 text-emerald-500" />
              Trực Nội &amp; Thuốc Ung Bướu
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {medCards.length} thẻ y lệnh offline (NOTE TRỰC NỘI) · Bảng tra cứu &amp; Tính nháp
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => openAutoImportModal('med')}
              className="h-9 px-2.5 rounded-xl border border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-300 text-xs font-bold inline-flex items-center gap-1 active:scale-95 transition"
            >
              <FileUp className="w-3.5 h-3.5" />
              + Nạp
            </button>
            <button
              type="button"
              onClick={() => {
                setEditingMedCard(null);
                setMedModalOpen(true);
              }}
              className="h-9 px-2.5 rounded-xl bg-teal-600 text-white text-xs font-bold inline-flex items-center gap-1 active:scale-95 transition"
            >
              <Plus className="w-3.5 h-3.5" />
              Thẻ mới
            </button>
          </div>
        </div>

        {/* Quick Link to Original Google Docs */}
        <a
          href={ORIGINAL_NOTE_DOCS_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="w-full h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-night-850 text-xs font-semibold text-sky-700 dark:text-sky-300 flex items-center justify-between active:scale-[0.99] transition"
        >
          <span className="inline-flex items-center gap-1.5 truncate">
            <BookOpen className="w-3.5 h-3.5 shrink-0" />
            Mở file Google Docs &ldquo;NOTE TRỰC NỘI&rdquo; gốc
          </span>
          <ExternalLink className="w-3.5 h-3.5 shrink-0" />
        </a>

        {/* 3-Part Sub-view Segmented Control */}
        <div className="p-1 rounded-2xl bg-slate-200/80 dark:bg-night-850 border border-slate-300/60 dark:border-slate-800 grid grid-cols-3 gap-1">
          <button
            type="button"
            onClick={() => setSubView('cards')}
            className={`h-9 rounded-xl text-[11px] sm:text-xs font-bold transition flex items-center justify-center gap-1 ${
              subView === 'cards'
                ? 'bg-white dark:bg-night-700 text-teal-700 dark:text-teal-300 shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <Pill className="w-3.5 h-3.5" />
            Y Lệnh ({medCards.length})
          </button>
          <button
            type="button"
            onClick={() => setSubView('tables')}
            className={`h-9 rounded-xl text-[11px] sm:text-xs font-bold transition flex items-center justify-center gap-1 ${
              subView === 'tables'
                ? 'bg-white dark:bg-night-700 text-teal-700 dark:text-teal-300 shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            Bảng Tra Cứu
          </button>
          <button
            type="button"
            onClick={() => setSubView('calculators')}
            className={`h-9 rounded-xl text-[11px] sm:text-xs font-bold transition flex items-center justify-center gap-1 ${
              subView === 'calculators'
                ? 'bg-white dark:bg-night-700 text-teal-700 dark:text-teal-300 shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <Calculator className="w-3.5 h-3.5" />
            Tính Nháp
          </button>
        </div>
      </div>

      {subView === 'cards' ? (
        <div className="space-y-3">
          {/* Search + Category Chips */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm nhanh biệt dược: Vinzix, Trasamin, Cammic, Sandostatin, Atisolu, Grafeel, Buscopan..."
              className="w-full h-11 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-night-900 pl-10 pr-14 text-sm text-slate-900 dark:text-slate-100"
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

          <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1 -mx-4 px-4">
            <button
              type="button"
              onClick={() => setCategoryFilter('all')}
              className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-bold border transition ${
                categoryFilter === 'all'
                  ? 'bg-teal-600 text-white border-teal-500'
                  : 'bg-white dark:bg-night-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800'
              }`}
            >
              Tất cả ({medCards.length})
            </button>
            {MED_CATEGORIES.filter(
              (cat) =>
                cat.id === 'ho-hap-chay-mau' ||
                cat.id === 'cap-cuu-noi' ||
                cat.id === 'giam-dau' ||
                medCards.some((c) => c.category === cat.id)
            ).map((cat) => {
              const count = medCards.filter((c) => c.category === cat.id).length;
              const selected = categoryFilter === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategoryFilter(selected ? 'all' : cat.id)}
                  className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-bold border transition ${
                    selected
                      ? 'bg-teal-600 text-white border-teal-500'
                      : 'bg-white dark:bg-night-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800'
                  }`}
                >
                  {cat.shortLabel} ({count})
                </button>
              );
            })}
          </div>

          {/* Emergency & Drug Cards List */}
          <div className="space-y-3">
            {filteredMedCards.map((card) => {
              const cat = getMedCategoryConfig(card.category);
              return (
                <article
                  key={card.id}
                  className={`rounded-2xl bg-white dark:bg-night-900 border p-4 space-y-2.5 shadow-ios-card ${
                    card.pinned
                      ? 'border-amber-500/45 ring-1 ring-amber-500/20'
                      : 'border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${cat.badgeClass}`}
                        >
                          {cat.label}
                        </span>
                        {card.pinned && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300 inline-flex items-center gap-0.5">
                            <Pin className="w-2.5 h-2.5" />
                            Ghim
                          </span>
                        )}
                      </div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white leading-snug">
                        {card.title}
                      </h3>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => togglePinMedCard(card.id)}
                        className={`p-1.5 rounded-lg transition ${
                          card.pinned
                            ? 'text-amber-500 bg-amber-500/15'
                            : 'text-slate-400 hover:text-amber-500'
                        }`}
                        title={card.pinned ? 'Bỏ ghim' : 'Ghim lên đầu'}
                      >
                        <Pin className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingMedCard(card);
                          setMedModalOpen(true);
                        }}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-sky-500"
                        title="Sửa thẻ"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm(`Xóa thẻ "${card.title}"?`)) {
                            deleteMedCard(card.id);
                          }
                        }}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500"
                        title="Xóa thẻ"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {card.summary && (
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {card.summary}
                    </p>
                  )}

                  <ul className="space-y-1.5 text-xs sm:text-[13px] leading-relaxed text-slate-800 dark:text-slate-200">
                    {card.protocolSteps.map((step, i) => (
                      <li key={i} className="flex gap-2">
                        <span className="font-bold text-teal-600 dark:text-teal-400 shrink-0">
                          {i + 1}.
                        </span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ul>

                  {card.egfrNotes && (
                    <div className="rounded-xl border border-sky-500/30 bg-sky-500/10 p-2.5 text-xs text-sky-900 dark:text-sky-200 leading-relaxed">
                      <strong className="text-sky-700 dark:text-sky-300">Lưu ý eGFR / Thận: </strong>
                      {card.egfrNotes}
                    </div>
                  )}

                  {card.contraindications.length > 0 && (
                    <div
                      className={`rounded-xl p-3 space-y-1.5 ${
                        card.contraindications.some((c) => c.includes('CẢNH BÁO AN TOÀN'))
                          ? 'border-2 border-rose-500 bg-rose-500/15 shadow-sm'
                          : 'border border-rose-500/40 bg-rose-500/10'
                      }`}
                    >
                      <p className="text-[11px] font-extrabold uppercase tracking-wide text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
                        {card.contraindications.some((c) => c.includes('CẢNH BÁO AN TOÀN')) ? (
                          <AlertOctagon className="w-4 h-4 shrink-0" />
                        ) : (
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                        )}
                        {card.contraindications.some((c) => c.includes('CẢNH BÁO AN TOÀN'))
                          ? 'Cảnh báo an toàn lâm sàng / Chống chỉ định'
                          : 'Chống chỉ định / Lưu ý đỏ'}
                      </p>
                      {card.contraindications.map((c, i) => (
                        <p
                          key={i}
                          className={`text-xs leading-relaxed ${
                            c.includes('CẢNH BÁO AN TOÀN')
                              ? 'font-bold text-rose-950 dark:text-rose-100'
                              : 'text-rose-900 dark:text-rose-200'
                          }`}
                        >
                          • {c}
                        </p>
                      ))}
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <div className="flex flex-wrap gap-1">
                      {card.tags.map((t) => (
                        <span
                          key={t}
                          className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-night-850 text-[10px] font-semibold text-slate-500 dark:text-slate-400"
                        >
                          #{t}
                        </span>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopyMedCardToShiftMessage(card)}
                      className="shrink-0 px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-night-850 hover:bg-teal-500/15 text-slate-700 dark:text-teal-300 text-[11px] font-bold inline-flex items-center gap-1 active:scale-95 transition"
                    >
                      <ClipboardCopy className="w-3.5 h-3.5" />
                      Gắn tin trực
                    </button>
                  </div>
                </article>
              );
            })}

            {filteredMedCards.length === 0 && (
              <div className="rounded-2xl bg-white dark:bg-night-900 border border-slate-200 dark:border-slate-800 p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                Không tìm thấy thẻ thuốc khớp bộ lọc. Bạn có thể bấm <strong>+ Thẻ mới</strong> hoặc{' '}
                <strong>+ Nạp</strong> để thêm!
              </div>
            )}
          </div>
        </div>
      ) : subView === 'tables' ? (
        /* === QUICK REFERENCE TABLES SUB-VIEW (HGB/PLT + 14 HOSPITAL ANTIBIOTICS + GOOGLE DOCS) === */
        <div className="space-y-4">
          {/* 1. Anemia (Hgb) & Thrombocytopenia (PLT) Grading Table */}
          <section className="rounded-2xl bg-white dark:bg-night-900 border border-slate-200 dark:border-slate-800 p-4 space-y-3 shadow-ios-card">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
              <Activity className="w-4 h-4 text-rose-500" />
              Bảng phân độ Thiếu máu (Hgb) &amp; Giảm tiểu cầu (PLT)
            </h3>
            <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100 dark:bg-night-850 text-slate-600 dark:text-slate-300">
                    <th className="py-2 px-3 font-bold">Mức độ</th>
                    <th className="py-2 px-3 font-bold">Thiếu máu (Hgb)</th>
                    <th className="py-2 px-3 font-bold">Giảm tiểu cầu (PLT)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {HEME_GRADE_TABLE.map((row) => (
                    <tr key={row.grade} className="bg-white dark:bg-night-900">
                      <td className={`py-2 px-3 font-bold ${row.toneClass}`}>{row.grade}</td>
                      <td className="py-2 px-3 text-slate-800 dark:text-slate-200">{row.hgb}</td>
                      <td className="py-2 px-3 text-slate-800 dark:text-slate-200">{row.plt}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* 2. Hospital Antibiotics Quick Lookup Table */}
          <section className="rounded-2xl bg-white dark:bg-night-900 border border-slate-200 dark:border-slate-800 p-4 space-y-3 shadow-ios-card">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                <Pill className="w-4 h-4" />
                Kháng sinh thường dùng tại BV Ung Bướu ({HOSPITAL_ANTIBIOTICS.length})
              </h3>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={abxSearchQuery}
                onChange={(e) => setAbxSearchQuery(e.target.value)}
                placeholder="Tìm Unasyn, Zidimbiotic, Tienam, Fosmycin, Levogold, Vinphancin, Vancomycin..."
                className="w-full h-10 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-night-950 pl-9 pr-12 text-xs sm:text-sm text-slate-900 dark:text-slate-100"
              />
              {abxSearchQuery && (
                <button
                  type="button"
                  onClick={() => setAbxSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400"
                >
                  Xóa
                </button>
              )}
            </div>

            <div className="space-y-2">
              {filteredAntibiotics.map((abx) => (
                <div
                  key={abx.brand}
                  className={`rounded-xl border p-3 space-y-1 ${
                    abx.warning
                      ? 'border-amber-500/45 bg-amber-500/5'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-night-950'
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white">
                      {abx.brand}
                    </span>
                    <span className="text-[11px] font-semibold text-teal-700 dark:text-teal-300">
                      {abx.generic}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {abx.note}
                  </p>
                  {abx.warning && (
                    <p className="text-xs font-bold text-rose-600 dark:text-rose-400 flex items-start gap-1 pt-0.5">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      <span>{abx.warning}</span>
                    </p>
                  )}
                </div>
              ))}
            </div>
          </section>

          {/* 3. Direct Google Docs Card */}
          <a
            href={ORIGINAL_NOTE_DOCS_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full p-4 rounded-2xl border border-sky-500/40 bg-sky-500/10 flex items-center justify-between gap-3 active:scale-[0.99] transition"
          >
            <div className="min-w-0">
              <p className="text-xs font-bold text-sky-800 dark:text-sky-200">
                Mở tài liệu gốc &ldquo;NOTE TRỰC NỘI&rdquo; trên Google Docs
              </p>
              <p className="text-[11px] text-sky-700/80 dark:text-sky-300/80 truncate">
                docs.google.com/document/d/1IaqgwMHJIx1PtxMbZ33eCnsXp7KNc9hy3B9uXDvWvrg
              </p>
            </div>
            <ExternalLink className="w-5 h-5 text-sky-600 dark:text-sky-400 shrink-0" />
          </a>
        </div>
      ) : (
        /* === CALCULATORS SUB-VIEW === */
        <div className="space-y-4">
          {/* Mandatory Safety Banner */}
          <div className="rounded-2xl border-2 border-amber-500/50 bg-amber-500/10 p-3.5 flex gap-2.5">
            <AlertOctagon className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <p className="text-xs leading-relaxed font-semibold text-amber-950 dark:text-amber-200">
              Bảng tính nháp hỗ trợ tham khảo nhanh trong tua trực — LUÔN đối chiếu lại y lệnh,
              phác đồ khoa và đánh giá lâm sàng thực tế trước khi thực hiện!
            </p>
          </div>

          {/* 1. Morphine Rescue Calculator */}
          <section className="rounded-2xl bg-white dark:bg-night-900 border border-slate-200 dark:border-slate-800 p-4 space-y-3 shadow-ios-card">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-purple-700 dark:text-purple-300">
                1. Morphine cứu hộ (Breakthrough Pain)
              </h3>
              <div className="flex rounded-lg border border-slate-300 dark:border-slate-700 overflow-hidden text-[11px] font-bold">
                {(['PO', 'IV/SC'] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setMorphineRoute(r)}
                    className={`px-2.5 py-1 ${
                      morphineRoute === r
                        ? 'bg-purple-600 text-white'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Tổng liều Morphine / 24 giờ ({morphineRoute}, mg)
              </label>
              <input
                type="number"
                inputMode="decimal"
                value={morphineTotal24h}
                onChange={(e) => setMorphineTotal24h(e.target.value)}
                placeholder="VD: 60"
                className="w-full h-11 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-night-950 px-3 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>

            {morphineCalc && (
              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-xl border border-purple-500/35 bg-purple-500/10 p-3">
                  <p className="text-[11px] font-semibold text-purple-700 dark:text-purple-300">
                    Liều cứu hộ 1/10 (thận trọng)
                  </p>
                  <p className="mt-0.5 text-lg font-extrabold text-slate-900 dark:text-white">
                    {morphineCalc.oneTenth} mg{' '}
                    <span className="text-xs font-semibold text-slate-500">{morphineRoute}</span>
                  </p>
                </div>
                <div className="rounded-xl border border-purple-500/35 bg-purple-500/10 p-3">
                  <p className="text-[11px] font-semibold text-purple-700 dark:text-purple-300">
                    Liều cứu hộ 1/5 (đau nặng)
                  </p>
                  <p className="mt-0.5 text-lg font-extrabold text-slate-900 dark:text-white">
                    {morphineCalc.oneFifth} mg{' '}
                    <span className="text-xs font-semibold text-slate-500">{morphineRoute}</span>
                  </p>
                </div>
                <p className="col-span-2 text-[11px] text-slate-500 dark:text-slate-400">
                  * Lưu ý: Đánh giá lại đau sau {morphineRoute === 'PO' ? '60 phút' : '30 phút'}. Nếu eGFR &lt;30 mL/phút, tránh tích tụ M6G (cân nhắc Fentanyl). Đối chiếu phác đồ khoa.
                </p>
              </div>
            )}
          </section>

          {/* 2. Lovenox / Anticoagulant Calculator */}
          <section className="rounded-2xl bg-white dark:bg-night-900 border border-slate-200 dark:border-slate-800 p-4 space-y-3 shadow-ios-card">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-rose-700 dark:text-rose-300">
                2. Lovenox (Enoxaparin) / Kháng đông
              </h3>
              <div className="flex rounded-lg border border-slate-300 dark:border-slate-700 overflow-hidden text-[11px] font-bold">
                <button
                  type="button"
                  onClick={() => setLovenoxMode('treatment')}
                  className={`px-2.5 py-1 ${
                    lovenoxMode === 'treatment'
                      ? 'bg-rose-600 text-white'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Điều trị
                </button>
                <button
                  type="button"
                  onClick={() => setLovenoxMode('prophylaxis')}
                  className={`px-2.5 py-1 ${
                    lovenoxMode === 'prophylaxis'
                      ? 'bg-rose-600 text-white'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Dự phòng
                </button>
              </div>
            </div>

            <div className="grid grid-cols-12 gap-2.5 items-end">
              <div className="col-span-7">
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Cân nặng bệnh nhân (kg)
                </label>
                <input
                  type="number"
                  inputMode="decimal"
                  value={lovenoxWeight}
                  onChange={(e) => setLovenoxWeight(e.target.value)}
                  placeholder="VD: 55"
                  className="w-full h-11 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-night-950 px-3 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>
              <div className="col-span-5">
                <button
                  type="button"
                  onClick={() => setLovenoxLowEgfr((v) => !v)}
                  className={`w-full h-11 rounded-xl border text-xs font-bold transition ${
                    lovenoxLowEgfr
                      ? 'border-rose-500 bg-rose-500/15 text-rose-600 dark:text-rose-300'
                      : 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-night-950 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  eGFR &lt; 30: {lovenoxLowEgfr ? 'CÓ' : 'Không'}
                </button>
              </div>
            </div>

            {lovenoxCalc && (
              <div className="space-y-2">
                <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs sm:text-sm text-slate-900 dark:text-white">
                  {lovenoxMode === 'treatment' ? (
                    lovenoxLowEgfr ? (
                      <p>
                        <strong>Liều nháp (eGFR &lt;30):</strong> ~<strong>{lovenoxCalc.lowEgfrTreatment} mg</strong> TDD mỗi <strong>24 giờ</strong> (1 mg/kg/24h) — hoặc cân nhắc Heparin không phân đoạn (UFH) theo phác đồ khoa.
                      </p>
                    ) : (
                      <p>
                        <strong>Liều nháp điều trị:</strong> ~<strong>{lovenoxCalc.treatmentQ12} mg</strong> TDD mỗi <strong>12 giờ</strong> (1 mg/kg q12h) <em>hoặc</em> ~<strong>{lovenoxCalc.treatmentQ24} mg</strong> mỗi 24 giờ (1,5 mg/kg/ngày).
                      </p>
                    )
                  ) : (
                    <p>
                      <strong>Liều nháp dự phòng VTE:</strong> <strong>{lovenoxCalc.prophylaxis}</strong>.
                    </p>
                  )}
                </div>

                {/* Mandatory Anesth / Hematology Consult Flag */}
                <div className="rounded-xl border-2 border-rose-500/60 bg-rose-500/10 p-2.5 flex gap-2 text-xs text-rose-900 dark:text-rose-200">
                  <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                  <span>
                    <strong>CỜ NHẮC THỦ THUẬT:</strong> Hội chẩn <strong>Gây mê / Huyết học</strong> trước thủ thuật xâm lấn (gây tê trục thần kinh, chọc dịch màng phổi/màng tim, mở thận ra da, mổ cấp cứu) — lưu ý khoảng ngưng ≥12h (dự phòng) / ≥24h (điều trị) và tiểu cầu ≥50 G/L.
                  </span>
                </div>
              </div>
            )}
          </section>

          {/* 3. Basal Insulin Calculator */}
          <section className="rounded-2xl bg-white dark:bg-night-900 border border-slate-200 dark:border-slate-800 p-4 space-y-3 shadow-ios-card">
            <h3 className="text-sm font-bold text-sky-700 dark:text-sky-300">
              3. Insulin nền khởi đầu (Basal Insulin)
            </h3>

            <div className="grid grid-cols-12 gap-2.5 items-end">
              <div className="col-span-6">
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Cân nặng (kg)
                </label>
                <input
                  type="number"
                  inputMode="decimal"
                  value={insulinWeight}
                  onChange={(e) => setInsulinWeight(e.target.value)}
                  placeholder="VD: 58"
                  className="w-full h-11 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-night-950 px-3 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>
              <div className="col-span-6">
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Mức HbA1c
                </label>
                <div className="grid grid-cols-2 h-11 rounded-xl border border-slate-300 dark:border-slate-700 overflow-hidden text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => setHba1cTier('lt9')}
                    className={
                      hba1cTier === 'lt9'
                        ? 'bg-sky-600 text-white'
                        : 'text-slate-600 dark:text-slate-300'
                    }
                  >
                    &lt; 9%
                  </button>
                  <button
                    type="button"
                    onClick={() => setHba1cTier('gte9')}
                    className={
                      hba1cTier === 'gte9'
                        ? 'bg-sky-600 text-white'
                        : 'text-slate-600 dark:text-slate-300'
                    }
                  >
                    ≥ 9%
                  </button>
                </div>
              </div>
            </div>

            {insulinCalc && (
              <div className="rounded-xl border border-sky-500/35 bg-sky-500/10 p-3 space-y-1">
                <p className="text-sm font-extrabold text-slate-900 dark:text-white">
                  Gợi ý khởi đầu: {insulinCalc.minUnits} – {insulinCalc.maxUnits} UI/ngày{' '}
                  <span className="text-xs font-semibold text-sky-700 dark:text-sky-300">
                    ({insulinCalc.minRate}–{insulinCalc.maxRate} UI/kg/ngày)
                  </span>
                </p>
                <p className="text-[11px] text-slate-600 dark:text-slate-300">
                  * Nếu BN suy thận/ăn uống kém/lớn tuổi ưu tiên khởi đầu mức thấp (0,1 UI/kg); nếu đang dùng Corticoid liều cao cần theo dõi thêm đường huyết chiều/sau ăn và đối chiếu y lệnh Nội tiết.
                </p>
              </div>
            )}
          </section>

          {/* 4. Electrolytes / Renal / Glucose Quick Alert */}
          <section className="rounded-2xl bg-white dark:bg-night-900 border border-slate-200 dark:border-slate-800 p-4 space-y-3 shadow-ios-card">
            <h3 className="text-sm font-bold text-teal-700 dark:text-teal-300 flex items-center gap-1.5">
              <Activity className="w-4 h-4" />
              4. Điện giải / Thận / Đường huyết (Cảnh báo nhanh)
            </h3>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  eGFR (mL/phút)
                </label>
                <input
                  type="number"
                  inputMode="decimal"
                  value={egfrInput}
                  onChange={(e) => setEgfrInput(e.target.value)}
                  placeholder="VD: 28"
                  className="w-full h-10 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-night-950 px-3 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  K+ (mmol/L)
                </label>
                <input
                  type="number"
                  inputMode="decimal"
                  step="0.1"
                  value={potassiumInput}
                  onChange={(e) => setPotassiumInput(e.target.value)}
                  placeholder="VD: 6.2"
                  className="w-full h-10 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-night-950 px-3 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Na+ (mmol/L)
                </label>
                <input
                  type="number"
                  inputMode="decimal"
                  value={sodiumInput}
                  onChange={(e) => setSodiumInput(e.target.value)}
                  placeholder="VD: 118"
                  className="w-full h-10 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-night-950 px-3 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Đường huyết (mmol/L)
                </label>
                <input
                  type="number"
                  inputMode="decimal"
                  step="0.1"
                  value={glucoseInput}
                  onChange={(e) => setGlucoseInput(e.target.value)}
                  placeholder="VD: 16.5"
                  className="w-full h-10 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-night-950 px-3 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            {labAlerts.length > 0 && (
              <div className="space-y-2 pt-1">
                {labAlerts.map((alert, idx) => (
                  <div
                    key={idx}
                    className={`rounded-xl border p-2.5 text-xs leading-relaxed ${
                      alert.level === 'critical'
                        ? 'border-rose-500/60 bg-rose-500/15 text-rose-900 dark:text-rose-200'
                        : alert.level === 'warning'
                          ? 'border-amber-500/50 bg-amber-500/10 text-amber-900 dark:text-amber-200'
                          : 'border-emerald-500/35 bg-emerald-500/10 text-emerald-900 dark:text-emerald-200'
                    }`}
                  >
                    <p className="font-bold">{alert.label}</p>
                    <p className="mt-0.5 opacity-90">{alert.detail}</p>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Quick Anonymous Case Note + Copy to Shift Message + Save (with PII Block) */}
          <section className="rounded-2xl bg-white dark:bg-night-900 border border-slate-200 dark:border-slate-800 p-4 space-y-3 shadow-ios-card">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-500" />
                Ghi chú ca trực ẩn danh &amp; Gắn tin nhắn trực
              </h3>
            </div>

            <div className="grid grid-cols-12 gap-2">
              <div className="col-span-4">
                <select
                  value={quickGender}
                  onChange={(e) => setQuickGender(e.target.value as PatientGender)}
                  className="w-full h-10 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-night-950 px-2.5 text-xs font-semibold text-slate-900 dark:text-slate-100"
                >
                  <option value="Nam">Nam</option>
                  <option value="Nữ">Nữ</option>
                  <option value="Không rõ">Không rõ</option>
                </select>
              </div>
              <div className="col-span-3">
                <input
                  type="text"
                  inputMode="numeric"
                  value={quickEstAge}
                  onChange={(e) => setQuickEstAge(e.target.value.replace(/\D/g, ''))}
                  placeholder="Tuổi (~)"
                  className="w-full h-10 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-night-950 px-2.5 text-xs text-slate-900 dark:text-slate-100"
                />
              </div>
              <div className="col-span-5">
                <select
                  value={quickDiseaseGroup}
                  onChange={(e) => setQuickDiseaseGroup(e.target.value as DiseaseGroupId)}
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

            <textarea
              rows={3}
              value={quickNote}
              onChange={(e) => {
                setQuickNote(e.target.value);
                if (piiBlockReasons.length > 0) setPiiBlockReasons([]);
              }}
              placeholder="Ghi tóm tắt diễn tiến / xử trí trực Nội (KHÔNG nhập Họ tên hoặc Mã ID bệnh nhân — hệ thống sẽ chặn lưu nếu phát hiện PII)..."
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-night-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            />

            {piiBlockReasons.length > 0 && (
              <div className="rounded-xl border-2 border-rose-500 bg-rose-500/15 p-3 space-y-1 text-xs text-rose-700 dark:text-rose-200">
                <p className="font-extrabold flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4 shrink-0" />
                  ĐÃ CHẶN LƯU ĐỂ BẢO VỆ THÔNG TIN BỆNH NHÂN:
                </p>
                {piiBlockReasons.map((r, i) => (
                  <p key={i}>• {r}</p>
                ))}
                <p className="pt-0.5 text-[11px] opacity-90">
                  Vui lòng xóa Họ tên / Mã ID bệnh nhân khỏi ô ghi chú rồi bấm Lưu lại.
                </p>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleCopyToShiftMessage}
                className="h-12 rounded-2xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-md active:scale-[0.98] transition"
              >
                <ClipboardCopy className="w-4 h-4" />
                Gắn vào tin nhắn trực (Viber/Zalo)
              </button>
              <button
                type="button"
                onClick={handleSaveAnonymousInternalCase}
                className="h-12 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-md active:scale-[0.98] transition"
              >
                <ShieldCheck className="w-4 h-4" />
                Lưu ca trực ẩn danh
              </button>
            </div>
          </section>
        </div>
      )}

      <MedCardModal
        open={medModalOpen}
        editingCard={editingMedCard}
        onClose={() => {
          setMedModalOpen(false);
          setEditingMedCard(null);
        }}
      />
    </div>
  );
};
