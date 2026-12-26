import {
  inferDiseaseGroupFromText,
  ROTATIONS,
  type DiseaseGroupId,
  type RotationId,
} from '@/config/rotations';
import type { InternalMedCard, MedCardCategory } from '@/types/clinical';
import { extractClinicalTags, scrubFreeTextPII } from '@/utils/viberParser';

export interface ParsedOralCardDraft {
  tempId: string;
  selected: boolean;
  rotation_id: RotationId;
  disease_group: DiseaseGroupId;
  guideline_ref: string;
  case_vignette: string;
  question: string;
  rubric_must_have: string[];
  red_flags: string[];
  tags: string[];
}

export interface ParsedMedCardDraft {
  tempId: string;
  selected: boolean;
  title: string;
  category: MedCardCategory;
  summary: string;
  protocolSteps: string[];
  egfrNotes: string;
  contraindications: string[];
  tags: string[];
  pinned: boolean;
}

export interface PiiDetectionResult {
  hasPII: boolean;
  reasons: string[];
}

export const SAMPLE_AUTO_IMPORT_ORAL = `Câu 1 [Ngoại 2] #Tắc-ruột #Bevacizumab
Bệnh cảnh: BN nam 58 tuổi, K đại tràng sigma đang dùng FOLFOX + Bevacizumab C4 (cách 10 ngày), vào trực vì tắc ruột hoàn toàn.
Hỏi: Chỉ định mở HMNT và mốc washout Bevacizumab?
Đáp án:
- Ưu tiên mở HMNT kiểu quai giải áp, tránh nối ruột thì đầu do nguy cơ xì miệng nối cao.
- Ngưng Bevacizumab tối thiểu 4-6 tuần trước mổ chương trình và ≥28 ngày sau mổ.
Red flags: Không đặt stent đại tràng khi đang dùng Bevacizumab (nguy cơ thủng ruột cao).

Câu 2 [Nội 1] #Sốt-giảm-BC-hạt
Trắc nghiệm: Thời gian vàng khởi trị kháng sinh tĩnh mạch phổ rộng ở BN sốt giảm bạch cầu hạt?
A. Trong vòng 6 giờ sau khi có kết quả cấy máu
B. Trong vòng 60 phút kể từ khi tiếp nhận
C. Chờ đủ kết quả CTM và X-quang ngực
D. Chỉ dùng kháng sinh uống nếu còn tỉnh táo
Đáp án: B - Khởi trị KS tĩnh mạch phủ Pseudomonas trong vòng 60 phút (Cefepime / Pip-Tazo / Meropenem) sau khi lấy cấy máu, không trì hoãn chờ cận lâm sàng.`;

export const SAMPLE_AUTO_IMPORT_MED = `## Sốt giảm bạch cầu hạt – Ghi chú riêng
Tóm tắt: Sốt ≥38,3°C hoặc ≥38°C >1h kèm ANC <0,5 G/L.
- Lấy 2 bộ cấy máu ngoại biên + catheter trước khi truyền KS.
- Khởi trị ngay trong 60 phút: Cefepime 2g TM q8h hoặc Meropenem 1g TM q8h.
- eGFR <50 mL/phút: giảm liều Cefepime xuống 2g q12h để tránh lú lẫn/bệnh não do thuốc.
- Chống chỉ định: Không thăm trực tràng (DRE) và không trì hoãn liều đầu.
Tags: Sốt giảm BC hạt, Kháng sinh, Cấp cứu

## Dexamethasone trong chèn ép tủy cấp (MSCC)
- Bolus Dexamethasone 10-16 mg TM ngay khi nghi ngờ chèn ép tủy, duy trì 4 mg TM mỗi 6h.
- Kết hợp PPI bảo vệ dạ dày và theo dõi đường huyết mao mạch mỗi 6h (nhất là BN đái tháo đường).
- Chống chỉ định tương đối: loét dạ dày đang chảy máu ồ ạt, nhiễm nấm hệ thống chưa kiểm soát.
Tags: MSCC, Corticoid, Cấp cứu Nội`;

/**
 * Strict PII detector used to BLOCK saving if a patient's name or patient ID is present.
 */
export function detectPotentialPII(text: string): PiiDetectionResult {
  const reasons: string[] = [];
  if (!text.trim()) return { hasPII: false, reasons };

  const { stats } = scrubFreeTextPII(text);
  if (stats.names > 0) {
    reasons.push(`Phát hiện ${stats.names} vị trí nghi là Họ tên bệnh nhân`);
  }
  if (stats.patientIds > 0) {
    reasons.push(`Phát hiện ${stats.patientIds} Mã ID / số hồ sơ (8–10 chữ số)`);
  }
  if (stats.phones > 0) {
    reasons.push(`Phát hiện ${stats.phones} số điện thoại`);
  }

  // Extra strict check for explicit labels like "Họ tên:", "BN:", "Tên:", "ID:"
  if (/(?:họ\s*tên|họ\s*và\s*tên)\s*[:.-]\s*\S+/i.test(text) && stats.names === 0) {
    reasons.push('Phát hiện trường "Họ tên" trong nội dung');
  }
  if (/\b(?:ID|MSBN|SHS|HSBA|Mã\s*BN)\s*[:#-]?\s*\d{5,}/i.test(text) && stats.patientIds === 0) {
    reasons.push('Phát hiện nhãn Mã ID / MSBN kèm dãy số');
  }

  return {
    hasPII: reasons.length > 0,
    reasons,
  };
}

function detectRotationFromText(text: string, fallback: RotationId): RotationId {
  const lower = text.toLowerCase();
  const patterns: Array<{ id: RotationId; re: RegExp }> = [
    { id: 'ngoai-gan-long-nguc', re: /\b(?:ngoại\s*gan\s*lồng\s*ngực|ngoai\s*gan\s*long\s*nguc|ngoại\s*gln|gln)\b/i },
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
  for (const p of patterns) {
    if (p.re.test(lower)) return p.id;
  }
  // Exact id match
  for (const rot of ROTATIONS) {
    if (lower.includes(rot.id)) return rot.id;
  }
  return fallback;
}

function inferMedCategory(text: string): MedCardCategory {
  const lower = text.toLowerCase();
  if (/kháng sinh|cefepime|meropenem|piperacillin|vancomycin|levofloxacin|carbapenem|beta-lactam/i.test(lower)) {
    return 'khang-sinh';
  }
  if (/morphine|opioid|fentanyl|giảm đau|đau ung thư|tramadol|naloxone/i.test(lower)) {
    return 'giam-dau';
  }
  if (/chống nôn|ondansetron|metoclopramide|olanzapine|haloperidol|cinv|buồn nôn/i.test(lower)) {
    return 'chong-non';
  }
  if (/kali|natri|siadh|canxi|điện giải|hạ k|tăng k|hạ na/i.test(lower)) {
    return 'dien-giai';
  }
  if (/phù phổi|ho máu|ho ra máu|xuất huyết|chảy máu|xhth|tranexamic|lovenox|kháng đông/i.test(lower)) {
    return 'ho-hap-chay-mau';
  }
  if (/sốt giảm bạch cầu|febrile neutropenia|ly giải bướu|tls|chèn ép tủy|chèn ép tim|cấp cứu/i.test(lower)) {
    return 'cap-cuu-noi';
  }
  return 'khac';
}

function extractHashtags(text: string): string[] {
  const found: string[] = [];
  const re = /#([A-Za-zÀ-ỹ0-9_-]{2,32})/gu;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    found.push(m[1].replace(/[-_]+/g, ' '));
  }
  return Array.from(new Set(found));
}

function parseCSVRows(raw: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < raw.length; i += 1) {
    const ch = raw[i];
    const next = raw[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',' || ch === ';' || ch === '\t') {
      row.push(field.trim());
      field = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(field.trim());
      if (row.some((cell) => cell.length > 0)) rows.push(row);
      row = [];
      field = '';
      i += 1;
    } else if (ch === '\n' || ch === '\r') {
      row.push(field.trim());
      if (row.some((cell) => cell.length > 0)) rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field.trim());
    if (row.some((cell) => cell.length > 0)) rows.push(row);
  }

  return rows;
}

function splitBullets(raw: string): string[] {
  return raw
    .split(/\r?\n|\s*;\s*(?=\S)/)
    .map((line) => line.replace(/^[-•*⚠️\d.)\s]+/, '').trim())
    .filter(Boolean);
}

/**
 * Auto-imports Oral Exam Cards from JSON, CSV, Markdown, MCQ lists, or raw notes.
 */
export function parseAutoImportOralCards(
  rawInput: string,
  defaultRotation: RotationId,
  fileName = ''
): ParsedOralCardDraft[] {
  const trimmed = rawInput.trim();
  if (!trimmed) return [];

  const lowerName = fileName.toLowerCase();

  // 1. JSON Format
  if (lowerName.endsWith('.json') || trimmed.startsWith('[') || trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed);
      const arr: Record<string, unknown>[] = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed.cards)
          ? parsed.cards
          : Array.isArray(parsed.questions)
            ? parsed.questions
            : [parsed];

      const drafts: ParsedOralCardDraft[] = [];
      arr.forEach((item, idx) => {
        const question = String(
          item.question ?? item.cau_hoi ?? item['Câu hỏi'] ?? item.q ?? item.title ?? ''
        ).trim();
        const vignette = String(
          item.case_vignette ?? item.vignette ?? item.benh_canh ?? item['Bệnh cảnh'] ?? ''
        ).trim();
        const rawRubric =
          item.rubric_must_have ?? item.rubric ?? item.answer ?? item.dap_an ?? item['Đáp án'] ?? [];
        const rubric = Array.isArray(rawRubric)
          ? rawRubric.map((s) => String(s).trim()).filter(Boolean)
          : splitBullets(String(rawRubric));
        const rawFlags = item.red_flags ?? item.redFlags ?? item['Red flags'] ?? [];
        const redFlags = Array.isArray(rawFlags)
          ? rawFlags.map((s) => String(s).trim()).filter(Boolean)
          : splitBullets(String(rawFlags));
        const rotRaw = String(item.rotation_id ?? item.rotation ?? item.khoa ?? item['Khoa'] ?? '');
        const rotation_id = detectRotationFromText(rotRaw || `${question} ${vignette}`, defaultRotation);
        const diseaseRaw = String(item.disease_group ?? item.nhom_benh ?? '');
        const disease_group = inferDiseaseGroupFromText(
          `${diseaseRaw} ${question} ${vignette} ${rubric.join(' ')}`,
          'tieu-hoa'
        );
        const rawTags = item.tags ?? [];
        const tags = Array.isArray(rawTags)
          ? rawTags.map((t) => String(t).trim()).filter(Boolean)
          : extractClinicalTags(`${question} ${vignette} ${rubric.join(' ')}`);

        if (question && rubric.length > 0) {
          drafts.push({
            tempId: `imp-oral-${Date.now()}-${idx}`,
            selected: true,
            rotation_id,
            disease_group,
            guideline_ref: String(item.guideline_ref ?? item.source ?? 'Nạp tự động'),
            case_vignette: vignette || 'Tình huống lâm sàng nạp tự động.',
            question,
            rubric_must_have: rubric,
            red_flags: redFlags,
            tags,
          });
        }
      });

      if (drafts.length > 0) return drafts;
    } catch {
      // fall through to text/CSV parsing
    }
  }

  // 2. CSV Format
  if (lowerName.endsWith('.csv')) {
    const rows = parseCSVRows(trimmed);
    if (rows.length >= 2) {
      const headers = rows[0].map((h) => h.toLowerCase());
      const findCol = (keys: string[]) => headers.findIndex((h) => keys.some((k) => h.includes(k)));
      const qIdx = findCol(['câu hỏi', 'question', 'hỏi', 'q']);
      const aIdx = findCol(['đáp án', 'rubric', 'answer', 'trả lời', 'a']);
      const vIdx = findCol(['bệnh cảnh', 'vignette', 'tình huống', 'case']);
      const fIdx = findCol(['red', 'bẫy', 'chống chỉ định', 'flag']);
      const rIdx = findCol(['khoa', 'rotation']);
      const tIdx = findCol(['tag', 'nhãn']);
      const gIdx = findCol(['guideline', 'nguồn', 'source']);

      const hasHeader = qIdx !== -1 || aIdx !== -1;
      const dataRows = hasHeader ? rows.slice(1) : rows;

      const drafts: ParsedOralCardDraft[] = [];
      dataRows.forEach((cols, idx) => {
        const question = (qIdx !== -1 ? cols[qIdx] : cols[0])?.trim() || '';
        const answer = (aIdx !== -1 ? cols[aIdx] : cols[1])?.trim() || '';
        const vignette = (vIdx !== -1 ? cols[vIdx] : cols[2])?.trim() || '';
        const flagsRaw = (fIdx !== -1 ? cols[fIdx] : '')?.trim() || '';
        const rotRaw = (rIdx !== -1 ? cols[rIdx] : '')?.trim() || '';
        const tagsRaw = (tIdx !== -1 ? cols[tIdx] : '')?.trim() || '';
        const refRaw = (gIdx !== -1 ? cols[gIdx] : '')?.trim() || 'Nạp từ CSV';

        if (!question) return;
        const rubric = splitBullets(answer || 'Cần bổ sung đáp án.');
        const rotation_id = detectRotationFromText(`${rotRaw} ${question}`, defaultRotation);
        const disease_group = inferDiseaseGroupFromText(`${question} ${vignette} ${answer}`);
        const tags = tagsRaw
          ? tagsRaw.split(/[,;|]/).map((s) => s.trim()).filter(Boolean)
          : extractClinicalTags(`${question} ${vignette} ${answer}`);

        drafts.push({
          tempId: `imp-csv-${Date.now()}-${idx}`,
          selected: true,
          rotation_id,
          disease_group,
          guideline_ref: refRaw,
          case_vignette: vignette || 'Tình huống lâm sàng (nạp từ CSV).',
          question,
          rubric_must_have: rubric,
          red_flags: splitBullets(flagsRaw),
          tags,
        });
      });

      if (drafts.length > 0) return drafts;
    }
  }

  // 3. Raw Text / Markdown / MCQ / Numbered List Parser
  // Split into blocks by headings (`## `), `---`, `Câu N`, `Q N`, or blank-line separated sections
  let blocks: string[] = [];

  if (/(?:^|\n)(?:Câu\s*\d+|Q\s*\d+|##\s+)/im.test(trimmed)) {
    blocks = trimmed
      .split(/(?=(?:^|\n)(?:Câu\s*\d+[\s:.\-\[]|Q\s*\d+[\s:.\-\[]|##\s+))/im)
      .map((b) => b.trim())
      .filter(Boolean);
  } else if (/\n---+\n/.test(trimmed)) {
    blocks = trimmed.split(/\n---+\n/).map((b) => b.trim()).filter(Boolean);
  } else if (/\n\s*\n/.test(trimmed)) {
    blocks = trimmed.split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean);
  } else {
    // Line-by-line `Question | Answer` or `Question :: Answer`
    blocks = trimmed.split(/\r?\n/).map((b) => b.trim()).filter(Boolean);
  }

  const drafts: ParsedOralCardDraft[] = [];

  blocks.forEach((block, idx) => {
    // Handle single-line delimiter formats: "Câu hỏi | Đáp án" or "Câu hỏi :: Đáp án"
    if (!block.includes('\n') && (block.includes('::') || block.includes('|'))) {
      const sep = block.includes('::') ? '::' : '|';
      const parts = block.split(sep).map((s) => s.trim());
      if (parts.length >= 2 && parts[0]) {
        const question = parts[0].replace(/^(?:Câu\s*\d+|Q\d+|\d+[.)])\s*[:.-]?\s*/i, '');
        const answer = parts[1];
        const redFlags = parts[2] ? splitBullets(parts[2]) : [];
        const rotation_id = detectRotationFromText(block, defaultRotation);
        drafts.push({
          tempId: `imp-line-${Date.now()}-${idx}`,
          selected: true,
          rotation_id,
          disease_group: inferDiseaseGroupFromText(block),
          guideline_ref: 'Nạp tự động',
          case_vignette: 'Tình huống lâm sàng nạp tự động.',
          question,
          rubric_must_have: splitBullets(answer),
          red_flags: redFlags,
          tags: Array.from(new Set([...extractHashtags(block), ...extractClinicalTags(block)])),
        });
        return;
      }
    }

    const hashtags = extractHashtags(block);
    const cleanedBlock = block.replace(/#[A-Za-zÀ-ỹ0-9_-]+/gu, '').trim();
    const lines = cleanedBlock.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (lines.length === 0) return;

    let caseVignette = '';
    const questionLines: string[] = [];
    const rubricLines: string[] = [];
    const redFlagLines: string[] = [];
    let guidelineRef = 'Nạp tự động';

    let section: 'header' | 'vignette' | 'question' | 'answer' | 'redflag' = 'header';

    for (const rawLine of lines) {
      const line = rawLine.replace(/^##+\s*/, '').trim();

      if (/^(?:Bệnh\s*cảnh|Tình\s*huống|Case)\s*[:.-]\s*/i.test(line)) {
        section = 'vignette';
        caseVignette += `${caseVignette ? ' ' : ''}${line.replace(/^(?:Bệnh\s*cảnh|Tình\s*huống|Case)\s*[:.-]\s*/i, '')}`;
        continue;
      }
      if (/^(?:Nguồn|Guideline|Tham\s*khảo)\s*[:.-]\s*/i.test(line)) {
        guidelineRef = line.replace(/^(?:Nguồn|Guideline|Tham\s*khảo)\s*[:.-]\s*/i, '').trim();
        continue;
      }
      if (/^(?:Red\s*flags?|Bẫy\s*lâm\s*sàng|Chống\s*chỉ\s*định|CCĐ|Cảnh\s*báo)\s*[:.-]?\s*/i.test(line)) {
        section = 'redflag';
        const rest = line.replace(/^(?:Red\s*flags?|Bẫy\s*lâm\s*sàng|Chống\s*chỉ\s*định|CCĐ|Cảnh\s*báo)\s*[:.-]?\s*/i, '').trim();
        if (rest) redFlagLines.push(rest);
        continue;
      }
      if (/^(?:Đáp\s*án|Trả\s*lời|Rubric|Answer|Giải\s*thích|=>)\s*[:.-]?\s*/i.test(line)) {
        section = 'answer';
        const rest = line.replace(/^(?:Đáp\s*án|Trả\s*lời|Rubric|Answer|Giải\s*thích|=>)\s*[:.-]?\s*/i, '').trim();
        if (rest) rubricLines.push(rest);
        continue;
      }
      if (/^(?:Hỏi|Câu\s*hỏi|Trắc\s*nghiệm|Question)\s*[:.-]\s*/i.test(line)) {
        section = 'question';
        questionLines.push(line.replace(/^(?:Hỏi|Câu\s*hỏi|Trắc\s*nghiệm|Question)\s*[:.-]\s*/i, '').trim());
        continue;
      }

      // First line header like "Câu 1 [Ngoại 2]: ..."
      if (section === 'header') {
        const strippedHeader = line
          .replace(/^(?:Câu\s*\d+|Q\s*\d+|\d+[.)])\s*(?:\[[^\]]+\])?\s*[:.-]?\s*/i, '')
          .trim();
        if (strippedHeader) {
          questionLines.push(strippedHeader);
        }
        section = 'question';
        continue;
      }

      if (section === 'vignette') {
        caseVignette += ` ${line}`;
      } else if (section === 'question') {
        // MCQ options A. B. C. D. stay attached to the question so resident sees choices
        if (/^[A-E][.)]\s+/.test(line)) {
          questionLines.push(line);
        } else if (/^[-•*]/.test(line) && questionLines.length > 0) {
          // Bullet points after a title/question automatically become Rubric points!
          section = 'answer';
          rubricLines.push(line.replace(/^[-•*\s]+/, '').trim());
        } else {
          questionLines.push(line);
        }
      } else if (section === 'answer') {
        rubricLines.push(line.replace(/^[-•*\d.)\s]+/, '').trim());
      } else if (section === 'redflag') {
        redFlagLines.push(line.replace(/^[-•*⚠️\d.)\s]+/, '').trim());
      }
    }

    const questionText = questionLines.join('\n').trim();
    if (!questionText) return;

    const finalRubric =
      rubricLines.filter(Boolean).length > 0
        ? rubricLines.filter(Boolean)
        : ['Ghi chú chưa tách đáp án — chạm sửa sau khi nạp nếu cần.'];

    const rotation_id = detectRotationFromText(block, defaultRotation);
    const disease_group = inferDiseaseGroupFromText(`${questionText} ${caseVignette} ${finalRubric.join(' ')}`);
    const tags = Array.from(new Set([...hashtags, ...extractClinicalTags(block)])).slice(0, 6);

    drafts.push({
      tempId: `imp-txt-${Date.now()}-${idx}`,
      selected: true,
      rotation_id,
      disease_group,
      guideline_ref: guidelineRef,
      case_vignette: caseVignette.trim() || 'Tình huống lâm sàng nạp tự động.',
      question: questionText,
      rubric_must_have: finalRubric,
      red_flags: redFlagLines.filter(Boolean),
      tags,
    });
  });

  return drafts;
}

/**
 * Auto-imports Internal Medicine / Drug Reference Cards from JSON, CSV, Markdown, or raw notes.
 */
export function parseAutoImportMedCards(rawInput: string, fileName = ''): ParsedMedCardDraft[] {
  const trimmed = rawInput.trim();
  if (!trimmed) return [];
  const lowerName = fileName.toLowerCase();

  // 1. JSON Format
  if (lowerName.endsWith('.json') || trimmed.startsWith('[') || trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed);
      const arr: Record<string, unknown>[] = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed.medCards)
          ? parsed.medCards
          : Array.isArray(parsed.cards)
            ? parsed.cards
            : [parsed];

      const drafts: ParsedMedCardDraft[] = [];
      arr.forEach((item, idx) => {
        const title = String(item.title ?? item.name ?? item['Tên'] ?? item['Tiêu đề'] ?? '').trim();
        if (!title) return;
        const summary = String(item.summary ?? item['Tóm tắt'] ?? '').trim();
        const rawSteps = item.protocolSteps ?? item.protocol ?? item.steps ?? item['Xử trí'] ?? item['Liều dùng'] ?? [];
        const protocolSteps = Array.isArray(rawSteps)
          ? rawSteps.map((s) => String(s).trim()).filter(Boolean)
          : splitBullets(String(rawSteps));
        const egfrNotes = String(item.egfrNotes ?? item.egfr ?? item['eGFR'] ?? '').trim();
        const rawContra = item.contraindications ?? item['Chống chỉ định'] ?? [];
        const contraindications = Array.isArray(rawContra)
          ? rawContra.map((s) => String(s).trim()).filter(Boolean)
          : splitBullets(String(rawContra));
        const rawTags = item.tags ?? [];
        const tags = Array.isArray(rawTags)
          ? rawTags.map((t) => String(t).trim()).filter(Boolean)
          : extractHashtags(`${title} ${summary}`);

        drafts.push({
          tempId: `imp-med-json-${Date.now()}-${idx}`,
          selected: true,
          title,
          category: (item.category as MedCardCategory) || inferMedCategory(`${title} ${summary} ${protocolSteps.join(' ')}`),
          summary,
          protocolSteps: protocolSteps.length > 0 ? protocolSteps : [summary || 'Ghi chú trực Nội'],
          egfrNotes,
          contraindications,
          tags,
          pinned: Boolean(item.pinned),
        });
      });

      if (drafts.length > 0) return drafts;
    } catch {
      // fall through
    }
  }

  // 2. CSV Format
  if (lowerName.endsWith('.csv')) {
    const rows = parseCSVRows(trimmed);
    if (rows.length >= 2) {
      const headers = rows[0].map((h) => h.toLowerCase());
      const findCol = (keys: string[]) => headers.findIndex((h) => keys.some((k) => h.includes(k)));
      const tIdx = findCol(['tên', 'tiêu đề', 'thuốc', 'title', 'name']);
      const pIdx = findCol(['xử trí', 'liều', 'protocol', 'đáp án', 'nội dung']);
      const eIdx = findCol(['egfr', 'thận', 'crcl']);
      const cIdx = findCol(['chống chỉ định', 'ccđ', 'contra', 'cảnh báo']);
      const tagIdx = findCol(['tag', 'nhãn']);

      const hasHeader = tIdx !== -1 || pIdx !== -1;
      const dataRows = hasHeader ? rows.slice(1) : rows;
      const drafts: ParsedMedCardDraft[] = [];

      dataRows.forEach((cols, idx) => {
        const title = (tIdx !== -1 ? cols[tIdx] : cols[0])?.trim() || '';
        const proto = (pIdx !== -1 ? cols[pIdx] : cols[1])?.trim() || '';
        const egfr = (eIdx !== -1 ? cols[eIdx] : cols[2])?.trim() || '';
        const contra = (cIdx !== -1 ? cols[cIdx] : cols[3])?.trim() || '';
        const tagsRaw = (tagIdx !== -1 ? cols[tagIdx] : '')?.trim() || '';

        if (!title) return;
        drafts.push({
          tempId: `imp-med-csv-${Date.now()}-${idx}`,
          selected: true,
          title,
          category: inferMedCategory(`${title} ${proto}`),
          summary: '',
          protocolSteps: splitBullets(proto || title),
          egfrNotes: egfr,
          contraindications: splitBullets(contra),
          tags: tagsRaw ? tagsRaw.split(/[,;|]/).map((s) => s.trim()).filter(Boolean) : [],
          pinned: false,
        });
      });

      if (drafts.length > 0) return drafts;
    }
  }

  // 3. Markdown / Raw Notes
  let blocks: string[] = [];
  if (/(?:^|\n)##+\s+/m.test(trimmed)) {
    blocks = trimmed.split(/(?=(?:^|\n)##+\s+)/m).map((b) => b.trim()).filter(Boolean);
  } else if (/\n---+\n/.test(trimmed)) {
    blocks = trimmed.split(/\n---+\n/).map((b) => b.trim()).filter(Boolean);
  } else if (/\n\s*\n/.test(trimmed)) {
    blocks = trimmed.split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean);
  } else {
    blocks = [trimmed];
  }

  const drafts: ParsedMedCardDraft[] = [];

  blocks.forEach((block, idx) => {
    const lines = block.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (lines.length === 0) return;

    const title = lines[0]
      .replace(/^##+\s*/, '')
      .replace(/^(?:Thuốc\s*\d+|Thẻ\s*\d+|\d+[.)])\s*[:.-]?\s*/i, '')
      .trim();

    let summary = '';
    const protocolSteps: string[] = [];
    const egfrLines: string[] = [];
    const contraindications: string[] = [];
    const tags: string[] = [...extractHashtags(block)];

    for (let i = 1; i < lines.length; i += 1) {
      const line = lines[i].replace(/^[-•*]\s*/, '').trim();
      if (!line) continue;

      if (/^(?:Tóm\s*tắt|Summary)\s*[:.-]\s*/i.test(line)) {
        summary = line.replace(/^(?:Tóm\s*tắt|Summary)\s*[:.-]\s*/i, '').trim();
      } else if (/^(?:Tags?|Nhãn)\s*[:.-]\s*/i.test(line)) {
        const parsedTags = line
          .replace(/^(?:Tags?|Nhãn)\s*[:.-]\s*/i, '')
          .split(/[,;|#]/)
          .map((t) => t.trim())
          .filter(Boolean);
        tags.push(...parsedTags);
      } else if (/^(?:Chống\s*chỉ\s*định|CCĐ|Cảnh\s*báo|Red\s*flags?|Không\s*dùng)/i.test(line)) {
        contraindications.push(
          line.replace(/^(?:Chống\s*chỉ\s*định|CCĐ|Cảnh\s*báo|Red\s*flags?)\s*[:.-]?\s*/i, '').trim()
        );
      } else if (/\b(?:eGFR|CrCl|suy\s*thận|chỉnh\s*liều\s*thận)\b/i.test(line)) {
        egfrLines.push(line);
      } else {
        protocolSteps.push(line);
      }
    }

    if (!title) return;

    drafts.push({
      tempId: `imp-med-txt-${Date.now()}-${idx}`,
      selected: true,
      title,
      category: inferMedCategory(`${title} ${summary} ${protocolSteps.join(' ')}`),
      summary,
      protocolSteps: protocolSteps.length > 0 ? protocolSteps : [summary || 'Ghi chú trực Nội'],
      egfrNotes: egfrLines.join(' '),
      contraindications,
      tags: Array.from(new Set(tags)).slice(0, 6),
      pinned: false,
    });
  });

  return drafts;
}

export function buildMedCardFromDraft(draft: ParsedMedCardDraft): InternalMedCard {
  const now = new Date().toISOString();
  return {
    id: `med-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title: draft.title.trim(),
    category: draft.category,
    summary: draft.summary.trim(),
    protocolSteps: draft.protocolSteps.map((s) => s.trim()).filter(Boolean),
    egfrNotes: draft.egfrNotes.trim(),
    contraindications: draft.contraindications.map((s) => s.trim()).filter(Boolean),
    tags: draft.tags.map((t) => t.trim()).filter(Boolean),
    pinned: draft.pinned,
    createdAt: now,
    updatedAt: now,
  };
}
