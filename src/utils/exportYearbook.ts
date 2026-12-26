import {
  getConsultDepartmentLabel,
  getDiseaseGroupLabel,
  getRotationById,
  ROTATIONS,
  type RotationId,
} from '@/config/rotations';
import { getCardStateLabel } from '@/services/fsrsService';
import type { AnonymizedCaseRecord, OralExamCard } from '@/types/clinical';

export interface YearbookBackupPayload {
  schemaVersion: string;
  exportedAt: string;
  program: string;
  activeRotationId: RotationId;
  cases: AnonymizedCaseRecord[];
  cards: OralExamCard[];
}

function triggerDownload(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportYearbookJSON(
  cases: AnonymizedCaseRecord[],
  cards: OralExamCard[],
  activeRotationId: RotationId
) {
  const payload: YearbookBackupPayload = {
    schemaVersion: '1.0.0',
    exportedAt: new Date().toISOString(),
    program: 'Sổ Tay & Vấn Đáp Nội Trú Ung Bướu (2026–2029)',
    activeRotationId,
    cases,
    cards,
  };
  const stamp = new Date().toISOString().slice(0, 10);
  triggerDownload(
    `KyYeu_NoiTru_UngBuou_2026-2029_${stamp}.json`,
    JSON.stringify(payload, null, 2),
    'application/json;charset=utf-8'
  );
}

export function exportYearbookMarkdown(
  cases: AnonymizedCaseRecord[],
  cards: OralExamCard[]
) {
  const stamp = new Date().toISOString().slice(0, 10);
  const lines: string[] = [
    '# KỶ YẾU NỘI TRÚ UNG BƯỚU (2026–2029)',
    '',
    `> Xuất bản ngày: ${new Date().toLocaleString('vi-VN')}  `,
    `> Tổng số ca lâm sàng ẩn danh: **${cases.length}** | Tổng số thẻ vấn đáp FSRS: **${cards.length}**`,
    '',
    '---',
    '',
    '## PHẦN I — NHẬT KÝ CA LÂM SÀNG THEO 12 KHOA',
    '',
  ];

  for (const rotation of ROTATIONS) {
    const rotCases = cases.filter((c) => c.rotationId === rotation.id);
    if (rotCases.length === 0) continue;

    lines.push(`### ${rotation.name} (${rotation.blockLabel}) — ${rotCases.length} ca`);
    lines.push('');

    for (const c of rotCases) {
      const dateStr = new Date(c.createdAt).toLocaleDateString('vi-VN');
      lines.push(
        `#### [${dateStr}] ${c.procedureTemplate || 'Ca lâm sàng'} · ${getDiseaseGroupLabel(c.diseaseGroup)}`
      );
      lines.push(
        `- **Bệnh nhân (đã ẩn danh):** ${c.gender}, ${c.estimatedAge} | **Khoa mời:** ${getConsultDepartmentLabel(c.consultDepartment)}`
      );
      if (c.diagnosis) lines.push(`- **CĐ:** ${c.diagnosis}`);
      if (c.pathology) lines.push(`- **GPB:** ${c.pathology}`);
      if (c.priorTreatment) lines.push(`- **ĐT:** ${c.priorTreatment}`);
      if (c.currentStatus) lines.push(`- **Hiện tại:** ${c.currentStatus}`);
      if (c.paraclinical) lines.push(`- **CLS:** ${c.paraclinical}`);
      if (c.managementDirection) lines.push(`- **Hướng xử trí:** ${c.managementDirection}`);
      if (c.personalLesson) lines.push(`- **Bài học rút ra:** *${c.personalLesson}*`);
      if (c.tags.length > 0) lines.push(`- **Nhãn:** ${c.tags.map((t) => `\`${t}\``).join(' ')}`);
      lines.push('');
    }
  }

  lines.push('---', '', '## PHẦN II — NGÂN HÀNG VẤN ĐÁP LÂM SÀNG (FSRS)', '');

  for (const card of cards) {
    const rot = getRotationById(card.rotation_id);
    lines.push(`### [${rot.name} · ${getDiseaseGroupLabel(card.disease_group)}] ${card.guideline_ref}`);
    lines.push('');
    lines.push(`**Bệnh cảnh:** ${card.case_vignette}`);
    lines.push('');
    lines.push(`**Câu hỏi vấn đáp:** ${card.question}`);
    lines.push('');
    lines.push('**Rubric bắt buộc:**');
    card.rubric_must_have.forEach((item, idx) => {
      lines.push(`${idx + 1}. ${item}`);
    });
    lines.push('');
    lines.push('**Red Flags (Bẫy lâm sàng / Chống chỉ định tuyệt đối):**');
    card.red_flags.forEach((flag) => {
      lines.push(`- ⚠️ ${flag}`);
    });
    lines.push('');
    lines.push(
      `> *Trạng thái FSRS:* ${getCardStateLabel(card.fsrs.state)} | Số lần ôn: ${card.fsrs.reps} | Lịch ôn tiếp: ${new Date(card.fsrs.due).toLocaleDateString('vi-VN')}`
    );
    lines.push('');
  }

  triggerDownload(
    `KyYeu_NoiTru_UngBuou_2026-2029_${stamp}.md`,
    lines.join('\n'),
    'text/markdown;charset=utf-8'
  );
}

export function parseImportedBackupJSON(rawText: string): {
  cases: AnonymizedCaseRecord[];
  cards: OralExamCard[];
  activeRotationId?: RotationId;
} {
  const parsed = JSON.parse(rawText) as Partial<YearbookBackupPayload>;
  if (!Array.isArray(parsed.cases) || !Array.isArray(parsed.cards)) {
    throw new Error('File JSON không đúng định dạng Kỷ Yếu Nội Trú.');
  }
  return {
    cases: parsed.cases,
    cards: parsed.cards,
    activeRotationId: parsed.activeRotationId,
  };
}
