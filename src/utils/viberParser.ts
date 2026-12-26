import {
  getConsultDepartmentLabel,
  inferDiseaseGroupFromText,
  type ConsultDepartmentId,
  type DiseaseGroupId,
  type RotationId,
} from '@/config/rotations';
import { getTemplateById } from '@/config/templates';
import type {
  AnonymizedCaseRecord,
  ClinicalReportDraft,
  EphemeralPatientPII,
  PatientGender,
} from '@/types/clinical';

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
 * Formats a concise, authentic Vietnamese on-call Viber message.
 * Note: PII is ONLY formatted into clipboard string in RAM, never saved.
 */
export function formatViberReport(draft: ClinicalReportDraft, pii: EphemeralPatientPII): string {
  const deptLabel = getConsultDepartmentLabel(draft.consultDepartment);
  const template = getTemplateById(draft.templateId);

  const identityBits: string[] = [];
  if (pii.fullName.trim()) identityBits.push(pii.fullName.trim().toUpperCase());
  if (pii.gender !== 'Không rõ') identityBits.push(pii.gender);
  if (pii.birthYear.trim()) identityBits.push(`SN ${pii.birthYear.trim()}`);
  if (pii.patientId.trim()) identityBits.push(`ID: ${pii.patientId.trim()}`);

  const xntpText =
    draft.xntpStatus === 'Đủ'
      ? 'Đủ'
      : `Thiếu${draft.xntpDetail.trim() ? ` (${draft.xntpDetail.trim()})` : ''}`;

  const ckbcnkText =
    draft.ckbcnkStatus === 'Đủ'
      ? 'Đủ'
      : `Đang bổ sung${draft.ckbcnkDetail.trim() ? ` (${draft.ckbcnkDetail.trim()})` : ''}`;

  const lines: string[] = [`Dạ em báo bệnh khoa ${deptLabel} (${template.label}):`];
  if (identityBits.length > 0) {
    lines.push(`- BN: ${identityBits.join(' – ')}`);
  }
  if (draft.diagnosis.trim()) lines.push(`- CĐ: ${draft.diagnosis.trim()}`);
  if (draft.pathology.trim()) lines.push(`- GPB: ${draft.pathology.trim()}`);
  if (draft.priorTreatment.trim()) lines.push(`- ĐT: ${draft.priorTreatment.trim()}`);
  if (draft.currentStatus.trim()) lines.push(`- Hiện: ${draft.currentStatus.trim()}`);
  if (draft.paraclinical.trim()) lines.push(`- CLS: ${draft.paraclinical.trim()}`);
  lines.push(`- XNTP: ${xntpText} | CKBCNK: ${ckbcnkText}`);
  lines.push(
    `- Em xin hướng: ${draft.proposal.trim() || template.defaultProposal}`
  );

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
  const currentStatus = clean(draft.currentStatus);
  const paraclinical = clean(draft.paraclinical);
  const managementDirection = clean(draft.proposal || template.defaultProposal);
  const personalLesson = clean(draft.personalLesson);

  const xntpSummary =
    draft.xntpStatus === 'Đủ'
      ? 'Đủ'
      : `Thiếu${draft.xntpDetail.trim() ? `: ${clean(draft.xntpDetail)}` : ''}`;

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
