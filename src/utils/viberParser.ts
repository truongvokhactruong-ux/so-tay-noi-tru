import {
  getConsultDepartmentLabel,
  inferDiseaseGroupFromText,
  type ConsultDepartmentId,
  type DiseaseGroupId,
  type RotationId,
} from '@/config/rotations';
import { getTemplateById, XNTP_CHECKLIST_ITEMS } from '@/config/templates';
import type {
  AnonymizedCaseRecord,
  ClinicalReportDraft,
  EphemeralPatientPII,
  PatientGender,
  XntpItemId,
} from '@/types/clinical';

export interface ReportAuditItem {
  id: string;
  level: 'warning' | 'info' | 'ok';
  category: string;
  message: string;
}

export function summarizeXntpChecklist(checklist: Record<XntpItemId, boolean>): {
  checkedCount: number;
  totalCount: number;
  isComplete: boolean;
  missingLabels: string[];
  summaryText: string;
} {
  const missingLabels = XNTP_CHECKLIST_ITEMS.filter((item) => !checklist[item.id]).map(
    (item) => item.label
  );
  const totalCount = XNTP_CHECKLIST_ITEMS.length;
  const checkedCount = totalCount - missingLabels.length;
  const isComplete = missingLabels.length === 0;
  const summaryText = isComplete ? 'XNTP: Đủ' : `XNTP: Thiếu ${missingLabels.join(', ')}`;

  return {
    checkedCount,
    totalCount,
    isComplete,
    missingLabels,
    summaryText,
  };
}

function getCleanDepartmentShortName(id: ConsultDepartmentId): string {
  if (id === 'csgn') return 'CSGN';
  return getConsultDepartmentLabel(id);
}

/**
 * Automatic pre-send clinical completeness & safety audit ("Rà soát thiếu sót").
 */
export function auditClinicalReport(draft: ClinicalReportDraft): ReportAuditItem[] {
  const items: ReportAuditItem[] = [];
  const xntp = summarizeXntpChecklist(draft.xntpChecklist);
  const corpus = `${draft.diagnosis} ${draft.pathology} ${draft.priorTreatment} ${draft.currentStatus} ${draft.paraclinical} ${draft.proposal}`.toLowerCase();

  // 1. Giờ ăn bữa cuối
  if (!draft.lastMealTime.trim()) {
    items.push({
      id: 'last-meal',
      level: 'warning',
      category: 'Ăn bữa cuối',
      message: 'Chưa nhập giờ ăn bữa cuối (cần báo Gây mê đánh giá nhịn ăn trước mổ/thủ thuật).',
    });
  }

  // 2. XNTP & CKBCNK
  if (!xntp.isComplete) {
    items.push({
      id: 'xntp-missing',
      level: 'warning',
      category: 'XNTP',
      message: `Còn thiếu ${xntp.missingLabels.length}/${xntp.totalCount} mục: ${xntp.missingLabels.join(', ')}.`,
    });
  }

  if (draft.ckbcnkStatus !== 'Đủ') {
    items.push({
      id: 'ckbcnk-pending',
      level: 'warning',
      category: 'CKBCNK',
      message: `CKBCNK đang bổ sung${draft.ckbcnkDetail.trim() ? ` (${draft.ckbcnkDetail.trim()})` : ' — nhớ ghi rõ chuyên khoa đang chờ'}.`,
    });
  }

  // 3. Tư vấn / đồng ý mổ
  if (draft.surgeryConsent !== 'Đã tư vấn & đồng ý') {
    items.push({
      id: 'consent',
      level: 'warning',
      category: 'Tư vấn / Đồng ý mổ',
      message: 'Chưa xác nhận đã tư vấn nguy cơ & người nhà/BN đồng ý mổ/thủ thuật.',
    });
  }

  // 4. Tiền sử Bevacizumab / Kháng đông
  const hasBevacizumab = /bevacizumab|anti-?vegf|avastin|ramucirumab|aflibercept/i.test(corpus);
  const hasAnticoagulant =
    /lovenox|enoxaparin|heparin|warfarin|sintrom|xarelto|rivaroxaban|eliquis|apixaban|dabigatran|kháng đông|aspirin|clopidogrel|plavix|ticagrelor|kháng kết tập/i.test(
      corpus
    );

  if (hasBevacizumab) {
    const hasTiming = /(?:cách|ngưng|washout|tuần|ngày|tháng|\d+\s*(?:ng|tuần|w|d))/i.test(
      draft.priorTreatment
    );
    items.push({
      id: 'bevacizumab',
      level: hasTiming ? 'info' : 'warning',
      category: 'Bevacizumab (Anti-VEGF)',
      message: hasTiming
        ? 'Đã ghi nhận Bevacizumab — nhớ lưu ý mốc washout 4–6 tuần & nguy cơ xì rò/thủng ruột.'
        : 'Có dùng Bevacizumab nhưng chưa thấy ngày truyền gần nhất — cần bổ sung để kíp trực đánh giá nguy cơ thủng/xì miệng nối!',
    });
  }

  if (hasAnticoagulant) {
    const hasStopTiming = /(?:ngưng|liều cuối|cách|\d+\s*(?:h|giờ|ngày))/i.test(
      `${draft.priorTreatment} ${draft.currentStatus}`
    );
    items.push({
      id: 'anticoagulant',
      level: hasStopTiming ? 'info' : 'warning',
      category: 'Kháng đông / Kháng tiểu cầu',
      message: hasStopTiming
        ? 'Đã ghi nhận thuốc kháng đông — nhắc hội chẩn Gây mê/Huyết học thời điểm ngưng & tiểu cầu trước thủ thuật.'
        : 'Có thuốc kháng đông/kháng tiểu cầu nhưng chưa rõ giờ dùng liều cuối hoặc thời gian ngưng!',
    });
  }

  if (!hasBevacizumab && !hasAnticoagulant) {
    items.push({
      id: 'med-history-check',
      level: 'info',
      category: 'Bevacizumab / Kháng đông',
      message: 'Chưa thấy ghi nhận tiền sử Bevacizumab hoặc kháng đông trong mục ĐT — nhớ hỏi kỹ trước mổ/thủ thuật.',
    });
  }

  // 5. CLS đặc thù theo nhóm bệnh / thủ thuật
  const clsLower = draft.paraclinical.toLowerCase();
  const statusLower = draft.currentStatus.toLowerCase();

  // 5a. Tắc ruột / Tiêu hóa
  if (
    draft.templateId === 'mo-hmnt' ||
    draft.templateId === 'noi-vi-trang' ||
    /tắc ruột|bán tắc|hẹp môn vị|thủng ruột|rò ruột/i.test(corpus)
  ) {
    const hasAbdomenImaging = /ct\s*bụng|ct\s*ổ\s*bụng|x-?quang\s*bụng|xq\s*bụng|manh tràng|quai ruột|hơi tự do|nội soi/i.test(
      clsLower
    );
    if (!hasAbdomenImaging) {
      items.push({
        id: 'cls-gi',
        level: 'warning',
        category: 'CLS Tiêu hóa / Tắc ruột',
        message: 'Chưa thấy mô tả CT bụng (đường kính quai ruột/manh tràng, hơi tự do) hoặc Nội soi trong mục CLS.',
      });
    }
  }

  // 5b. Khó thở / Đầu cổ / Khai khí đạo
  if (
    draft.templateId === 'khai-khi-dao' ||
    draft.templateId === 'mo-da-day' ||
    /khó thở thanh quản|thở rít|hẹp thanh môn|k thanh quản|hạ hầu|đầu cổ/i.test(corpus)
  ) {
    const missingBits: string[] = [];
    if (draft.templateId === 'khai-khi-dao' || /khó thở|thở rít|thanh quản/i.test(corpus)) {
      if (!/spo2/i.test(statusLower)) missingBits.push('SpO2 khí trời/oxy');
    }
    if (!/nội soi|ct\s*cổ|ct\s*đầu\s*cổ/i.test(clsLower)) {
      missingBits.push('Nội soi TMH/thanh quản hoặc CT cổ');
    }
    if (missingBits.length > 0) {
      items.push({
        id: 'cls-hn',
        level: 'warning',
        category: 'CLS Khó thở / Đầu cổ',
        message: `Nhóm Đầu cổ/Đường thở: nên bổ sung ${missingBits.join(' và ')}.`,
      });
    }
  }

  // 5c. Tràn dịch màng phổi / Màng ngoài tim
  if (
    draft.templateId === 'ipc-dlmp' ||
    draft.templateId === 'mo-mang-ngoai-tim' ||
    /tràn dịch màng phổi|tdmp|ipc|dlmp|tràn dịch màng ngoài tim|chèn ép tim/i.test(corpus)
  ) {
    const missingBits: string[] = [];
    if (!/xq|x-?quang|siêu âm|ct\s*ngực|siêu âm tim/i.test(clsLower)) {
      missingBits.push('XQ ngực / Siêu âm màng phổi (hoặc Siêu âm tim)');
    }
    if (!/spo2|ha\b|huyết áp/i.test(statusLower)) {
      missingBits.push('SpO2 / Sinh hiệu');
    }
    if (missingBits.length > 0) {
      items.push({
        id: 'cls-thorax',
        level: 'warning',
        category: 'CLS Tràn dịch / Lồng ngực',
        message: `Nhóm Tràn dịch: chưa thấy ${missingBits.join(' và ')}.`,
      });
    }
  }

  // 5d. Niệu quản / Mở thận ra da
  if (
    draft.templateId === 'mo-nieu-quan-than' ||
    /thận ứ nước|mở thận ra da|pcn|niệu quản|tụt sonde/i.test(corpus)
  ) {
    const missingBits: string[] = [];
    if (!/siêu âm|ct\s*bụng|ct\s*hệ\s*niệu/i.test(clsLower)) {
      missingBits.push('Siêu âm/CT thận ứ nước');
    }
    if (!/creatinine|cre\b|egfr|kali|k\+/i.test(clsLower)) {
      missingBits.push('Creatinine / Kali máu');
    }
    if (missingBits.length > 0) {
      items.push({
        id: 'cls-uro',
        level: 'warning',
        category: 'CLS Thận / Niệu quản',
        message: `Nhóm Niệu: nên ghi rõ ${missingBits.join(' và ')} trong CLS.`,
      });
    }
  }

  return items;
}

export interface ScrubStats {
  names: number;
  birthYears: number;
  patientIds: number;
  rooms: number;
  phones: number;
}

export interface ParsedViberCase {
  consultDepartment: ConsultDepartmentId;
  diseaseGroup: DiseaseGroupId;
  gender: PatientGender;
  estimatedAge: string;
  diagnosis: string;
  pathology: string;
  priorTreatment: string;
  currentStatus: string;
  paraclinical: string;
  managementDirection: string;
  anonymizedPreview: string;
  scrubStats: ScrubStats;
  tags: string[];
}

export const SAMPLE_VIBER_MESSAGE = `Dạ em báo bệnh khoa Nội 2:
NGUYỄN VĂN HÙNG - Nam - SN 1963 - ID: 2401894512 - P.304
CĐ: Tắc ruột bán hoàn toàn do K đại tràng xuống cT4N1M1 di căn gan
GPB: Carcinôm tuyến đại tràng biệt hóa vừa
ĐT: Đã hóa trị FOLFOX + Bevacizumab C3 (truyền gần nhất cách 14 ngày)
Hiện: Tỉnh, SH ổn, bụng chướng vừa, đau quặn cơn, chưa trung tiện 2 ngày. Cử ăn cuối 18h.
CLS: CT bụng quai ruột giãn 4,8cm, manh tràng 8cm, không hơi tự do.
XNTP: Đủ | CKBCNK: Đủ
Hướng xử trí BS trực: Tạm đặt sonde dạ dày giải áp, nhịn ăn, bù dịch, theo dõi sát 6h; nếu tăng chướng/đề kháng -> mở HMNT kiểu quai, KHÔNG đặt stent đại tràng do mới dùng Bevacizumab.`;

const CLINICAL_ACRONYM_ALLOWLIST = new Set([
  'CĐ',
  'CD',
  'GPB',
  'ĐT',
  'DT',
  'CLS',
  'XNTP',
  'CKBCNK',
  'HMNT',
  'IPC',
  'DLMP',
  'CSGN',
  'CT',
  'MRI',
  'PET',
  'PEG',
  'PCN',
  'ERCP',
  'PTBD',
  'EGFR',
  'HER2',
  'FOLFOX',
  'CAPOX',
  'FOLFIRI',
  'NCCN',
  'ESMO',
  'NSCLC',
  'SCLC',
  'HCC',
  'NPC',
  'TMH',
  'ICU',
  'IMRT',
  'CRT',
  'SH',
  'HA',
  'TDMP',
  'CTC',
  'K',
  'BS',
  'BN',
  'P',
  'T',
  'BHYT',
]);

const CLINICAL_TAG_PATTERNS: Array<{ label: string; pattern: RegExp }> = [
  { label: 'Tắc ruột', pattern: /tắc ruột|bán tắc|manh tràng giãn|bí trung/i },
  { label: 'Rò ruột', pattern: /rò ruột|rò tiêu hóa|xì miệng nối|rò phân/i },
  { label: 'Khó thở thanh quản', pattern: /khó thở thanh quản|thở rít|hẹp thanh môn|khai khí đạo/i },
  { label: 'Tràn dịch màng phổi', pattern: /tràn dịch màng phổi|tdmp|ipc|dlmp/i },
  { label: 'Chèn ép tim', pattern: /chèn ép tim|màng ngoài tim|tamponade/i },
  { label: 'Mở HMNT', pattern: /hmnt|hậu môn nhân tạo/i },
  { label: 'Mở dạ dày', pattern: /mở dạ dày|peg|nuôi ăn/i },
  { label: 'Mở thận ra da', pattern: /mở thận ra da|pcn|niệu quản|thận ứ nước|tụt sonde/i },
  { label: 'Bevacizumab', pattern: /bevacizumab|anti-?vegf|avastin/i },
  { label: 'Hẹp môn vị', pattern: /hẹp môn vị|nối vị tràng|stent tá tràng/i },
  { label: 'Hỗng tràng', pattern: /hỗng tràng/i },
];

export function extractClinicalTags(text: string): string[] {
  const tags: string[] = [];
  for (const item of CLINICAL_TAG_PATTERNS) {
    if (item.pattern.test(text)) {
      tags.push(item.label);
    }
  }
  return Array.from(new Set(tags)).slice(0, 6);
}

export function computeEstimatedAge(birthYearRaw: string, referenceYear = new Date().getFullYear()): string {
  const cleaned = birthYearRaw.trim();
  const match = cleaned.match(/\b(19[1-9]\d|20[0-2]\d)\b/);
  if (!match) {
    const ageNum = cleaned.match(/\b(\d{1,2})\s*(?:tuổi|t)\b/i);
    if (ageNum) {
      return `~${ageNum[1]} tuổi`;
    }
    return 'Không rõ tuổi';
  }
  const year = Number(match[1]);
  const age = referenceYear - year;
  if (age < 1 || age > 115) {
    return 'Không rõ tuổi';
  }
  return `~${age} tuổi`;
}

/**
 * Formats a clean, natural Vietnamese on-call Viber/Zalo message:
 * Dạ e báo bệnh [Khoa] -> CĐ -> GPB -> ĐT -> Hiện/Khám -> CLS -> Chuẩn bị mổ -> [Khoa] mời [thủ thuật/xin định hướng] ạ.
 * Note: PII is ONLY formatted into clipboard string in RAM, never saved.
 */
export function formatViberReport(draft: ClinicalReportDraft, pii: EphemeralPatientPII): string {
  const deptName = getCleanDepartmentShortName(draft.consultDepartment);
  const template = getTemplateById(draft.templateId);

  const identityBits: string[] = [];
  if (pii.fullName.trim()) identityBits.push(pii.fullName.trim().toUpperCase());
  if (pii.gender !== 'Không rõ') identityBits.push(pii.gender);
  if (pii.birthYear.trim()) identityBits.push(`SN ${pii.birthYear.trim()}`);
  if (pii.patientId.trim()) identityBits.push(`ID: ${pii.patientId.trim()}`);

  const xntp = summarizeXntpChecklist(draft.xntpChecklist);
  const ckbcnkText =
    draft.ckbcnkStatus === 'Đủ'
      ? 'CKBCNK: Đủ'
      : `CKBCNK: Đang bổ sung${draft.ckbcnkDetail.trim() ? ` (${draft.ckbcnkDetail.trim()})` : ''}`;

  const prepParts: string[] = [];
  prepParts.push(
    draft.lastMealTime.trim()
      ? `Ăn bữa cuối ${draft.lastMealTime.trim()}`
      : 'Ăn bữa cuối: chưa ghi nhận'
  );
  prepParts.push(xntp.summaryText);
  prepParts.push(ckbcnkText);
  prepParts.push(`Tư vấn/đồng ý mổ: ${draft.surgeryConsent}`);

  const rawProposal = (draft.proposal.trim() || template.defaultProposal)
    .replace(/^(?:em\s*xin\s*hướng|xin\s*hướng)\s*[:.-]?\s*/i, '')
    .replace(/[.!\s]+$/, '')
    .replace(/\s*ạ$/i, '');

  const lines: string[] = [`Dạ e báo bệnh ${deptName}:`];
  if (identityBits.length > 0) {
    lines.push(`- BN: ${identityBits.join(' – ')}`);
  }
  if (draft.diagnosis.trim()) lines.push(`- CĐ: ${draft.diagnosis.trim()}`);
  if (draft.pathology.trim()) lines.push(`- GPB: ${draft.pathology.trim()}`);
  if (draft.priorTreatment.trim()) lines.push(`- ĐT: ${draft.priorTreatment.trim()}`);
  if (draft.currentStatus.trim()) lines.push(`- Hiện/Khám: ${draft.currentStatus.trim()}`);
  if (draft.paraclinical.trim()) lines.push(`- CLS: ${draft.paraclinical.trim()}`);
  lines.push(`- Chuẩn bị mổ: ${prepParts.join(' | ')}`);
  lines.push(`${deptName} mời ${rawProposal} ạ.`);

  return lines.join('\n');
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Strips sensitive identifiers from arbitrary free text as defense-in-depth.
 */
export function scrubFreeTextPII(
  text: string,
  knownPII?: Partial<EphemeralPatientPII>
): { cleaned: string; stats: ScrubStats } {
  const stats: ScrubStats = {
    names: 0,
    birthYears: 0,
    patientIds: 0,
    rooms: 0,
    phones: 0,
  };

  if (!text) return { cleaned: '', stats };

  let out = text;

  // 1. Explicitly strip user-typed RAM PII if present anywhere in text
  if (knownPII?.fullName && knownPII.fullName.trim().length >= 3) {
    const re = new RegExp(escapeRegExp(knownPII.fullName.trim()), 'gi');
    out = out.replace(re, () => {
      stats.names += 1;
      return '[ĐÃ ẨN TÊN]';
    });
  }
  if (knownPII?.patientId && knownPII.patientId.trim().length >= 4) {
    const re = new RegExp(escapeRegExp(knownPII.patientId.trim()), 'gi');
    out = out.replace(re, () => {
      stats.patientIds += 1;
      return '[ĐÃ ẨN ID]';
    });
  }
  if (knownPII?.birthYear && /\d{4}/.test(knownPII.birthYear)) {
    const re = new RegExp(`\\b${escapeRegExp(knownPII.birthYear.trim())}\\b`, 'g');
    out = out.replace(re, () => {
      stats.birthYears += 1;
      return '[ĐÃ ẨN NS]';
    });
  }

  // 2. Scrub Patient IDs: labeled ID / MSBN / SHS / Mã BN or standalone 8-10 digits
  out = out.replace(
    /\b(?:ID|MSBN|SHS|MÃ\s*BN|MÃ\s*HS|SỐ\s*HS|HSBA)\s*[:#-]?\s*[A-Z0-9-]{6,14}\b/gi,
    () => {
      stats.patientIds += 1;
      return '';
    }
  );
  out = out.replace(/\b\d{8,10}\b/g, () => {
    stats.patientIds += 1;
    return '';
  });

  // 3. Scrub Vietnamese phone numbers
  out = out.replace(/(?:\+84|0)(?:3|5|7|8|9)\d{8}\b/g, () => {
    stats.phones += 1;
    return '';
  });

  // 4. Scrub Room / Bed numbers (P.304, Phòng 205, P201, Giường 12, G.04, Buồng 3)
  out = out.replace(
    /(?:^|[\s,–\-|(/])(?:Phòng|Phong|Buồng|Buong|Giường|Giuong|Trại|Trai|P\.?|G\.?)\s*[:#-]?\s*\d{1,4}[A-Z]?(?=\b|[\s,–\-|)/]|$)/gim,
    (match) => {
      // Avoid stripping clinical TNM / P/T abbreviations unless digits follow (digits are required above)
      stats.rooms += 1;
      const prefix = match.match(/^[\s,–\-|(/]/)?.[0] ?? '';
      return prefix;
    }
  );

  // 5. Scrub Birth Years (SN 1958, NS: 1964, sinh năm 1970, (1959), standalone 1920..2019 in patient header context)
  out = out.replace(
    /\b(?:SN|NS|Sinh\s*năm|Năm\s*sinh)\s*[:.-]?\s*(?:19[1-9]\d|20[0-2]\d)\b/gi,
    () => {
      stats.birthYears += 1;
      return '';
    }
  );
  out = out.replace(/\((?:19[1-9]\d|20[0-2]\d)\)/g, () => {
    stats.birthYears += 1;
    return '';
  });

  // 6. Scrub Vietnamese names on labeled lines (BN:, Bệnh nhân:, Họ tên:) or start of line
  const lines = out.split(/\r?\n/);
  const cleanedLines = lines.map((line, index) => {
    let working = line;

    // Case 6a: Labeled patient name (e.g., "BN: NGUYỄN VĂN A - Nam" or "Họ tên: Trần Thị B")
    working = working.replace(
      /^(\s*[-•*]?\s*(?:BN|Bệnh\s*nhân|Họ\s*tên|Họ\s*và\s*tên|Tên)\s*[:.-]\s*)([A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][A-Za-zÀ-ỹ]+(?:\s+[A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][A-Za-zÀ-ỹ]+){1,4})/u,
      (full, label: string, candidate: string) => {
        const words = candidate.trim().split(/\s+/);
        if (words.every((w) => CLINICAL_ACRONYM_ALLOWLIST.has(w.toUpperCase()))) {
          return full;
        }
        stats.names += 1;
        return `${label}[BN ẩn danh]`;
      }
    );

    // Case 6b: Unlabeled ALL CAPS or Title Case Vietnamese name at the start of line (usually lines 0..3)
    if (index <= 4) {
      // ALL CAPS 2-5 words at start of line
      working = working.replace(
        /^(\s*[-•*]?\s*)([A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ]{2,}(?:\s+[A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ]{1,}){1,4})(?=\s*(?:[-–,|/(]|Nam\b|Nữ\b|SN\b|19\d\d|$))/u,
        (full, prefix: string, candidate: string) => {
          const words = candidate.trim().split(/\s+/);
          if (words.some((w) => CLINICAL_ACRONYM_ALLOWLIST.has(w))) {
            return full;
          }
          stats.names += 1;
          return `${prefix}[BN ẩn danh]`;
        }
      );

      // Title Case 2-5 words at start of line followed by gender / SN / year / dash
      working = working.replace(
        /^(\s*[-•*]?\s*)([A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+(?:\s+[A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+){1,4})(?=\s*(?:[-–,|/(]\s*(?:Nam|Nữ|SN|NS|19\d\d|ID)|\s+(?:Nam|Nữ)\b))/u,
        (full, prefix: string, candidate: string) => {
          if (/^(?:Khoa|Dạ\s*em|Báo\s*bệnh|Chẩn\s*đoán|Hiện\s*tại)/i.test(candidate)) {
            return full;
          }
          stats.names += 1;
          return `${prefix}[BN ẩn danh]`;
        }
      );

      // Standalone 4-digit birth year on demographic header line
      working = working.replace(
        /(?<=[\s,\-–(|/])(19[1-9]\d|20[0-1]\d)(?=[\s,\-–)|/]|$)/g,
        () => {
          stats.birthYears += 1;
          return '';
        }
      );
    }

    // Clean double separators created by removals
    return working
      .replace(/\s*[-–|]\s*(?=[-–|]|$)/g, ' ')
      .replace(/\s{2,}/g, ' ')
      .trimEnd();
  });

  return {
    cleaned: cleanedLines.join('\n').replace(/\n{3,}/g, '\n\n').trim(),
    stats,
  };
}

function detectConsultDepartment(rawText: string, fallback: ConsultDepartmentId): ConsultDepartmentId {
  const normalized = rawText.toLowerCase();
  const patterns: Array<{ id: ConsultDepartmentId; re: RegExp }> = [
    { id: 'csgn', re: /\b(?:csgn|chăm sóc giảm nhẹ)\b/i },
    { id: 'ngoai-gan-long-nguc', re: /\b(?:ngoại\s*gan\s*lồng\s*ngực|ngoại\s*gln|gan\s*lồng\s*ngực|gln)\b/i },
    { id: 'ngoai-2', re: /\b(?:ngoại\s*2|ngoai\s*2|ng2)\b/i },
    { id: 'ngoai-3', re: /\b(?:ngoại\s*3|ngoai\s*3|ng3)\b/i },
    { id: 'ngoai-4', re: /\b(?:ngoại\s*4|ngoai\s*4|ng4)\b/i },
    { id: 'ngoai-5', re: /\b(?:ngoại\s*5|ngoai\s*5|ng5)\b/i },
    { id: 'ngoai-6', re: /\b(?:ngoại\s*6|ngoai\s*6|ng6)\b/i },
    { id: 'noi-1', re: /\b(?:nội\s*1|noi\s*1)\b/i },
    { id: 'noi-2', re: /\b(?:nội\s*2|noi\s*2)\b/i },
    { id: 'noi-4', re: /\b(?:nội\s*4|noi\s*4)\b/i },
    { id: 'xa-1', re: /\b(?:xạ\s*1|xa\s*1)\b/i },
    { id: 'xa-2', re: /\b(?:xạ\s*2|xa\s*2)\b/i },
    { id: 'xa-3', re: /\b(?:xạ\s*3|xa\s*3)\b/i },
  ];

  for (const item of patterns) {
    if (item.re.test(normalized)) {
      return item.id;
    }
  }
  return fallback;
}

function detectGender(rawText: string): PatientGender {
  const headerSlice = rawText.slice(0, 320);
  if (/\b(?:nữ|nu)\b/i.test(headerSlice)) return 'Nữ';
  if (/\bnam\b/i.test(headerSlice)) return 'Nam';
  if (/\b(?:nữ)\b/i.test(rawText)) return 'Nữ';
  if (/\bnam\b/i.test(rawText)) return 'Nam';
  return 'Không rõ';
}

function extractBirthYearBeforeScrub(rawText: string): string {
  const labeled = rawText.match(/(?:SN|NS|sinh\s*năm|năm\s*sinh)\s*[:.-]?\s*(19[1-9]\d|20[0-2]\d)/i);
  if (labeled) return labeled[1];
  const headerSlice = rawText.slice(0, 260);
  const standalone = headerSlice.match(/\b(19[2-9]\d|20[0-1]\d)\b/);
  if (standalone) return standalone[1];
  const ageMatch = headerSlice.match(/\b(\d{2})\s*(?:tuổi|t)\b/i);
  if (ageMatch) return `${ageMatch[1]} tuổi`;
  return '';
}

function extractLabeledField(text: string, labels: string[]): string {
  const joined = labels.join('|');
  const stopLookahead =
    '(?=\\n\\s*[-•*]?\\s*(?:CĐ|CD|Chẩn\\s*đoán|GPB|Giải\\s*phẫu\\s*bệnh|ĐT|DT|Đã\\s*điều\\s*trị|Điều\\s*trị|Hiện\\s*tại|Hiện|Lâm\\s*sàng|LS|CLS|Cận\\s*lâm\\s*sàng|XNTP|CKBCNK|Hướng\\s*xử\\s*trí|Xử\\s*trí|BS\\s*trực|Đề\\s*xuất|Xin\\s*hướng|Em\\s*xin\\s*hướng|Hướng|Kết\\s*luận)\\s*[:.-]|$)';
  const re = new RegExp(`(?:^|\\n)\\s*[-•*]?\\s*(?:${joined})\\s*[:.-]\\s*([\\s\\S]*?)${stopLookahead}`, 'i');
  const match = text.match(re);
  return match ? match[1].replace(/\s*\n\s*/g, ' ').trim() : '';
}

/**
 * Mode B: Parse raw pasted Viber message, scrub all PII, and extract structured clinical fields.
 */
export function parseAndScrubViberMessage(
  rawText: string,
  activeRotationId: RotationId
): ParsedViberCase {
  const gender = detectGender(rawText);
  const birthYearRaw = extractBirthYearBeforeScrub(rawText);
  const estimatedAge = computeEstimatedAge(birthYearRaw);
  const consultDepartment = detectConsultDepartment(rawText, activeRotationId);

  const { cleaned, stats } = scrubFreeTextPII(rawText);

  const diagnosis = extractLabeledField(cleaned, ['CĐ', 'CD', 'Chẩn\\s*đoán']);
  const pathology = extractLabeledField(cleaned, ['GPB', 'Giải\\s*phẫu\\s*bệnh', 'Mô\\s*bệnh\\s*học']);
  const priorTreatment = extractLabeledField(cleaned, ['ĐT', 'DT', 'Đã\\s*điều\\s*trị', 'Điều\\s*trị']);
  const currentStatus = extractLabeledField(cleaned, ['Hiện\\s*tại', 'Hiện', 'Lâm\\s*sàng', 'LS', 'Khám']);
  const paraclinical = extractLabeledField(cleaned, ['CLS', 'Cận\\s*lâm\\s*sàng']);
  const managementDirection = extractLabeledField(cleaned, [
    'Hướng\\s*xử\\s*trí\\s*BS\\s*trực',
    'Hướng\\s*xử\\s*trí',
    'Xử\\s*trí\\s*BS\\s*trực',
    'Xử\\s*trí',
    'BS\\s*trực',
    'Em\\s*xin\\s*hướng',
    'Xin\\s*hướng',
    'Đề\\s*xuất',
    'Kết\\s*luận',
    'Hướng',
  ]);

  const combinedForInference = `${diagnosis} ${pathology} ${priorTreatment} ${currentStatus} ${paraclinical} ${managementDirection}`;
  const diseaseGroup = inferDiseaseGroupFromText(combinedForInference || cleaned, 'tieu-hoa');
  const tags = extractClinicalTags(combinedForInference || cleaned);

  return {
    consultDepartment,
    diseaseGroup,
    gender,
    estimatedAge,
    diagnosis,
    pathology,
    priorTreatment,
    currentStatus,
    paraclinical,
    managementDirection,
    anonymizedPreview: cleaned,
    scrubStats: stats,
    tags,
  };
}

/**
 * Mode A: Converts draft + RAM-only PII into a strictly anonymized record for persistence.
 */
export function anonymizeDraftToCase(
  draft: ClinicalReportDraft,
  pii: EphemeralPatientPII,
  activeRotationId: RotationId
): AnonymizedCaseRecord {
  const template = getTemplateById(draft.templateId);
  const estimatedAge = computeEstimatedAge(pii.birthYear);

  const clean = (val: string) => scrubFreeTextPII(val, pii).cleaned;

  const diagnosis = clean(draft.diagnosis);
  const pathology = clean(draft.pathology);
  const priorTreatment = clean(draft.priorTreatment);
  const lastMealCleaned = clean(draft.lastMealTime);
  const currentStatusBase = clean(draft.currentStatus);
  const currentStatus = lastMealCleaned
    ? `${currentStatusBase}${currentStatusBase ? ' | ' : ''}Ăn bữa cuối: ${lastMealCleaned}`
    : currentStatusBase;
  const paraclinical = clean(draft.paraclinical);
  const managementDirection = clean(draft.proposal || template.defaultProposal);
  const personalLesson = clean(draft.personalLesson);

  const xntpSummary = summarizeXntpChecklist(draft.xntpChecklist).summaryText;

  const ckbcnkSummary =
    draft.ckbcnkStatus === 'Đủ'
      ? 'Đủ'
      : `Đang bổ sung${draft.ckbcnkDetail.trim() ? `: ${clean(draft.ckbcnkDetail)}` : ''}`;

  const tagCorpus = `${template.label} ${diagnosis} ${pathology} ${priorTreatment} ${currentStatus} ${paraclinical} ${managementDirection}`;

  return {
    id: `case-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    createdAt: new Date().toISOString(),
    source: 'compose',
    rotationId: activeRotationId,
    consultDepartment: draft.consultDepartment,
    diseaseGroup: draft.diseaseGroup,
    procedureTemplate: template.label,
    gender: pii.gender,
    estimatedAge,
    diagnosis,
    pathology,
    priorTreatment,
    currentStatus,
    paraclinical,
    xntpSummary,
    ckbcnkSummary,
    managementDirection,
    personalLesson,
    tags: extractClinicalTags(tagCorpus),
  };
}
