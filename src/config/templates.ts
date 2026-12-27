import type { XntpItemId } from '@/types/clinical';
import type { DiseaseGroupId } from './rotations';

export interface XntpChecklistItem {
  id: XntpItemId;
  label: string;
  validity?: string;
}

export const XNTP_CHECKLIST_ITEMS: XntpChecklistItem[] = [
  { id: 'tpttbm', label: 'TPTTBM', validity: 'hạn 1 tháng' },
  { id: 'ast-alt', label: 'AST/ALT', validity: 'hạn 1 tháng' },
  { id: 'creatinine', label: 'Creatinine', validity: 'hạn 1 tháng' },
  { id: 'dong-mau', label: 'Đông máu TQ/TCK', validity: 'hạn 1 tháng' },
  { id: 'viem-gan-hiv', label: 'Viêm gan B/C/HIV', validity: 'hạn 3 tháng' },
  { id: 'xq-ct-nguc', label: 'XQ/CT ngực', validity: 'hạn 3 tháng' },
  { id: 'ecg', label: 'ECG', validity: 'hạn 3 tháng' },
  { id: 'abo-rh', label: 'ABO/Rh' },
];

export function createDefaultXntpChecklist(initialChecked = false): Record<XntpItemId, boolean> {
  return {
    tpttbm: initialChecked,
    'ast-alt': initialChecked,
    creatinine: initialChecked,
    'dong-mau': initialChecked,
    'viem-gan-hiv': initialChecked,
    'xq-ct-nguc': initialChecked,
    ecg: initialChecked,
    'abo-rh': initialChecked,
  };
}

export interface ProcedureTemplate {
  id: string;
  label: string;
  shortLabel: string;
  suggestedDiseaseGroup: DiseaseGroupId;
  defaultStatusHint: string;
  defaultClsHint: string;
  defaultProposal: string;
}

export const PROCEDURE_TEMPLATES: ProcedureTemplate[] = [
  {
    id: 'mo-hmnt',
    label: 'Mở HMNT (dự phòng/cấp cứu)',
    shortLabel: 'Mở HMNT',
    suggestedDiseaseGroup: 'tieu-hoa',
    defaultStatusHint:
      'Tỉnh, SH ổn. Bụng chướng, gõ vang, ấn đau nhẹ/không đề kháng, chưa trung đại tiện __ ngày.',
    defaultClsHint:
      'CT bụng chậu: u đại/trực tràng gây tắc ruột, quai ruột giãn __ cm, không hơi tự do ổ bụng.',
    defaultProposal: 'mở HMNT giải áp cấp cứu / dự phòng trước hóa xạ trị',
  },
  {
    id: 'mo-da-day',
    label: 'Mở dạ dày ra da',
    shortLabel: 'Mở dạ dày',
    suggestedDiseaseGroup: 'dau-co',
    defaultStatusHint:
      'Tỉnh, SH ổn, nuốt nghẹn đặc/lỏng tăng dần, sụt cân __ kg/__ tháng. Bụng mềm.',
    defaultClsHint: 'Nội soi TMH / thực quản: u gây hẹp lòng, không qua được sonde nuôi ăn.',
    defaultProposal: 'mở dạ dày ra da nuôi ăn (mổ mở / PEG push) trước hóa xạ trị',
  },
  {
    id: 'khai-khi-dao',
    label: 'Khai khí đạo',
    shortLabel: 'Khai khí đạo',
    suggestedDiseaseGroup: 'dau-co',
    defaultStatusHint:
      'Tỉnh, khó thở thanh quản độ __, thở rít thì hít vào, SpO2 __% khí trời, co kéo cơ hô hấp phụ.',
    defaultClsHint: 'Nội soi thanh quản: u sùi làm hẹp khe thanh môn >70%, dây thanh cố định.',
    defaultProposal: 'khai khí đạo cấp cứu / dự phòng gây tê tại chỗ',
  },
  {
    id: 'ipc-dlmp',
    label: 'Đặt/Rút IPC - DLMP',
    shortLabel: 'IPC / DLMP',
    suggestedDiseaseGroup: 'phoi',
    defaultStatusHint:
      'Tỉnh, khó thở nhẹ khi gắng sức, SpO2 __%, hội chứng 3 giảm phổi P/T. (Nếu rút IPC: dịch <50 mL x 3 lần liên tiếp).',
    defaultClsHint: 'X-quang ngực / Siêu âm màng phổi: TDMP lượng nhiều / phổi nở tốt, không vách hóa.',
    defaultProposal: 'đặt IPC / DLMP giải áp (hoặc đánh giá rút ống IPC)',
  },
  {
    id: 'mo-nieu-quan-than',
    label: 'Mở niệu quản/thận ra da',
    shortLabel: 'Mở thận / NQ',
    suggestedDiseaseGroup: 'nieu-phan-mem',
    defaultStatusHint:
      'Tỉnh, SH ổn / sốt __°C, đau hông lưng P/T, tiểu ít / tụt sonde mở thận ra da giờ thứ __.',
    defaultClsHint:
      'Siêu âm / CT bụng: thận ứ nước độ __, Creatinine __ µmol/L, Kali __ mmol/L.',
    defaultProposal: 'đặt lại sonde qua đường hầm / mở thận ra da giải áp cấp cứu',
  },
  {
    id: 'mo-mang-ngoai-tim',
    label: 'Mở màng ngoài tim',
    shortLabel: 'Mở MNT',
    suggestedDiseaseGroup: 'phoi',
    defaultStatusHint:
      'Tỉnh, khó thở phải ngồi, HA __/__ mmHg, mạch __ l/p, tĩnh mạch cổ nổi, tiếng tim mờ.',
    defaultClsHint:
      'Siêu âm tim tại giường: tràn dịch màng ngoài tim lượng nhiều __ mm, đè sụp nhĩ P / thất P.',
    defaultProposal: 'hội chẩn chọc hút giải áp cấp cứu / mở cửa sổ màng ngoài tim dẫn lưu',
  },
  {
    id: 'sua-ong-hong-trang',
    label: 'Sửa ống mở hỗng tràng',
    shortLabel: 'Sửa ống HT',
    suggestedDiseaseGroup: 'tieu-hoa',
    defaultStatusHint:
      'Tỉnh, SH ổn, ống mở hỗng tràng bị tụt / tắc / rò dịch tiêu hóa quanh chân ống giờ thứ __. Bụng mềm, không đề kháng.',
    defaultClsHint: 'Chụp kiểm tra bơm thuốc cản quang qua ống / Siêu âm bụng không tụ dịch ổ bụng.',
    defaultProposal: 'đặt lại / sửa ống mở hỗng tràng nuôi ăn',
  },
  {
    id: 'noi-vi-trang',
    label: 'Nối vị tràng',
    shortLabel: 'Nối vị tràng',
    suggestedDiseaseGroup: 'tieu-hoa',
    defaultStatusHint:
      'Tỉnh, nôn ói dịch thức ăn cũ sau ăn, ăn uống kém, bụng chướng vùng thượng vị, dấu óc ách (+). Đã đặt sonde dạ dày giải áp.',
    defaultClsHint:
      'Nội soi dạ dày / CT bụng: u vùng hang môn vị / đầu tụy xâm lấn tá tràng gây hẹp môn vị hoàn toàn.',
    defaultProposal: 'phẫu thuật nối vị tràng giảm nhẹ / hội chẩn đặt stent tá tràng',
  },
  {
    id: 'xin-dinh-huong',
    label: 'Xin định hướng / Bàn giao kíp trực',
    shortLabel: 'Xin định hướng',
    suggestedDiseaseGroup: 'tieu-hoa',
    defaultStatusHint: 'Tỉnh, tiếp xúc tốt, SH ổn (M __, HA __, T __, SpO2 __%). Khám lâm sàng: __.',
    defaultClsHint: 'CT / Siêu âm / Xét nghiệm nổi bật: __.',
    defaultProposal: 'hội chẩn xin định hướng xử trí tiếp theo / bàn giao kíp trực',
  },
];

export function getTemplateById(id: string): ProcedureTemplate {
  return PROCEDURE_TEMPLATES.find((t) => t.id === id) ?? PROCEDURE_TEMPLATES[0];
}
