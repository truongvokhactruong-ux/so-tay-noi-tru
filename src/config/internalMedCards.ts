import type { InternalMedCard, MedCardCategory } from '@/types/clinical';

export interface MedCategoryConfig {
  id: MedCardCategory;
  label: string;
  shortLabel: string;
  badgeClass: string;
}

export const ORIGINAL_NOTE_DOCS_URL =
  'https://docs.google.com/document/d/1IaqgwMHJIx1PtxMbZ33eCnsXp7KNc9hy3B9uXDvWvrg/edit?usp=sharing';

export const MED_CATEGORIES: MedCategoryConfig[] = [
  {
    id: 'ho-hap-chay-mau',
    label: 'Hô hấp – Tuần hoàn – Chảy máu',
    shortLabel: 'Hô hấp / TH / Chảy máu',
    badgeClass: 'bg-rose-500/15 text-rose-600 dark:text-rose-300 border-rose-500/30',
  },
  {
    id: 'cap-cuu-noi',
    label: 'Thần kinh – Nội môi – Điện giải – Cấp cứu UB',
    shortLabel: 'TK / Nội môi / ĐG / CCUB',
    badgeClass: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
  },
  {
    id: 'giam-dau',
    label: 'Tiêu hóa – Tiết niệu – Giảm đau – Triệu chứng',
    shortLabel: 'TH / Niệu / Giảm đau',
    badgeClass: 'bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-500/30',
  },
  {
    id: 'dien-giai',
    label: 'Điện giải (tùy chỉnh)',
    shortLabel: 'Điện giải',
    badgeClass: 'bg-orange-500/15 text-orange-700 dark:text-orange-300 border-orange-500/30',
  },
  {
    id: 'chong-non',
    label: 'Chống nôn (tùy chỉnh)',
    shortLabel: 'Chống nôn',
    badgeClass: 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30',
  },
  {
    id: 'khang-sinh',
    label: 'Kháng sinh & eGFR',
    shortLabel: 'Kháng sinh',
    badgeClass: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
  },
  {
    id: 'khac',
    label: 'Khác',
    shortLabel: 'Khác',
    badgeClass: 'bg-slate-500/15 text-slate-700 dark:text-slate-300 border-slate-500/30',
  },
];

export function getMedCategoryConfig(id: MedCardCategory): MedCategoryConfig {
  return MED_CATEGORIES.find((c) => c.id === id) ?? MED_CATEGORIES[MED_CATEGORIES.length - 1];
}

export interface LabGradeRow {
  grade: string;
  hgb: string;
  plt: string;
  toneClass: string;
}

export const HEME_GRADE_TABLE: LabGradeRow[] = [
  {
    grade: 'Bình thường',
    hgb: '≥ 11 g/dL',
    plt: '≥ 100.000 /µL (100k)',
    toneClass: 'text-emerald-700 dark:text-emerald-300',
  },
  {
    grade: 'Độ 1',
    hgb: '< 11 g/dL (10 – <11)',
    plt: '< 100k (75k – <100k)',
    toneClass: 'text-sky-700 dark:text-sky-300',
  },
  {
    grade: 'Độ 2',
    hgb: '< 10 g/dL (8 – <10)',
    plt: '< 75k (50k – <75k)',
    toneClass: 'text-amber-700 dark:text-amber-300',
  },
  {
    grade: 'Độ 3',
    hgb: '< 8 g/dL (6.5 – <8)',
    plt: '< 50k (25k – <50k)',
    toneClass: 'text-orange-700 dark:text-orange-300',
  },
  {
    grade: 'Độ 4',
    hgb: '< 6.5 g/dL',
    plt: '< 25k',
    toneClass: 'text-rose-600 dark:text-rose-400 font-extrabold',
  },
];

export interface HospitalAntibioticItem {
  brand: string;
  generic: string;
  note: string;
  warning?: string;
}

export const HOSPITAL_ANTIBIOTICS: HospitalAntibioticItem[] = [
  { brand: 'Unasyn 1.5g', generic: 'Ampicillin / Sulbactam', note: 'TM; phủ kỵ khí, đường hô hấp/ổ bụng; chỉnh khoảng cách khi eGFR giảm.' },
  { brand: 'Zidimbiotic 1g', generic: 'Ceftazidime', note: 'Cephalosporin thế hệ 3 phủ Pseudomonas; chỉnh liều theo eGFR.' },
  { brand: 'Tienam / Mixipem 0.5g', generic: 'Imipenem / Cilastatin', note: 'Carbapenem phổ rộng; chỉnh liều theo eGFR, thận trọng ngưỡng co giật.' },
  { brand: 'Fosmycin 1g', generic: 'Fosfomycin (TM)', note: 'Pha NaCl 0.9% 100ml TTM (thường x2 cách 12h); xem eGFR & tải Natri.' },
  { brand: 'Tavanic 250mg/5ml', generic: 'Levofloxacin', note: 'Quinolone hô hấp/tiết niệu; chỉnh liều khi eGFR <50, lưu ý QTc.' },
  { brand: 'Levogold 750mg/150ml', generic: 'Levofloxacin (TTM)', note: 'Chai truyền sẵn 750mg; eGFR 20–49 giãn cách q48h.' },
  { brand: 'Invanz 1g', generic: 'Ertapenem', note: 'Carbapenem 1 lần/ngày (KHÔNG phủ Pseudomonas); eGFR <30 giảm 500mg/ngày.' },
  { brand: 'Metronidazole 500mg', generic: 'Metronidazole (TTM)', note: 'Phủ kỵ khí ổ bụng/áp xe/tiêu chảy nhiễm trùng.' },
  { brand: 'Scanax 500mg', generic: 'Ciprofloxacin (uống)', note: 'Quinolone đường uống; lưu ý chỉnh liều theo eGFR và tương tác thuốc.' },
  { brand: 'Flagyl 250mg', generic: 'Metronidazole (uống)', note: 'Phủ kỵ khí đường uống / tiêu chảy do vi khuẩn kỵ khí.' },
  {
    brand: 'Vinphancin 500mg/2ml',
    generic: 'Amikacin',
    note: '15 mg/kg/ngày, tối đa 1.5g/ngày; kiểm tra eGFR & chức năng thận.',
    warning: 'KHÔNG trộn chung với Beta-lactam trong cùng chai/đường truyền (bất hoạt thuốc).',
  },
  { brand: 'Ceftrion 1g', generic: 'Ceftriaxone', note: 'Cephalosporin thế hệ 3 (không phủ Pseudomonas); ít cần chỉnh liều thận.' },
  { brand: 'Cefepim 2g', generic: 'Cefepime', note: 'Phủ Pseudomonas, đầu tay sốt giảm BC hạt; bắt buộc chỉnh liều khi eGFR <60 tránh độc thần kinh.' },
  {
    brand: 'Vancomycin 1g',
    generic: 'Vancomycin',
    note: '15 mg/kg khởi đầu (truyền chậm ≥60 phút tránh hội chứng người đỏ).',
    warning: 'Bắt buộc chỉnh liều/khoảng cách theo eGFR và theo dõi chức năng thận.',
  },
];

const DEFAULT_TS = '2026-12-27T23:35:00.000Z';

/**
 * 23 thẻ tra cứu y lệnh trực đêm offline trích từ "NOTE TRỰC NỘI" — giữ nguyên biệt dược BV Ung Bướu.
 */
export const DEFAULT_INTERNAL_MED_CARDS: InternalMedCard[] = [
  // =========================================================================
  // NHÓM 1: HÔ HẤP - TUẦN HOÀN - CHẢY MÁU (1 -> 7)
  // =========================================================================
  {
    id: 'note-truc-01-phu-phoi-ho-mau',
    title: '1. Phù phổi cấp – Ho máu',
    category: 'ho-hap-chay-mau',
    summary: 'Cấp cứu hô hấp – tuần hoàn, chăm sóc cấp 1, ổn định oxy và cầm máu khẩn.',
    protocolSteps: [
      'Tư thế đầu cao hoặc đầu thấp tùy theo huyết áp; thở Oxy mask 10 L/phút, gắn monitor theo dõi liên tục, chăm sóc cấp 1.',
      'Xét nghiệm khẩn: ECG, TPTTBM, AST/ALT, Ure/Creatinine, TS/TQ/TCK/INR, XQ phổi tại giường.',
      'Truyền giữ vein: NaCl 0.9% hoặc Lactate Ringer XXX giọt/phút.',
      'Thuốc cấp cứu: Dexamethasone 4mg 1–2 ống TMC; Vinzix (Furosemide) 20mg/2ml 1 ống TMC.',
      'Cầm máu: Trasamin 250mg 2 ống TMC (± pha thêm trong 500ml NaCl 0.9%).',
      'Nếu tăng huyết áp: Taguar 25mg ngậm dưới lưỡi.',
    ],
    egfrNotes: 'Kiểm tra Ure/Cre khẩn để đánh giá chức năng thận trước khi lặp lại Vinzix hoặc Trasamin.',
    contraindications: [
      'Cẩn trọng không dùng Vinzix hoặc hạ áp khi bệnh nhân đang tụt huyết áp hoặc nghi chèn ép tim cấp.',
    ],
    tags: ['Phù phổi cấp', 'Ho máu', 'Vinzix', 'Trasamin', 'Taguar', 'Dexamethasone'],
    pinned: true,
    isDefault: true,
    createdAt: DEFAULT_TS,
    updatedAt: DEFAULT_TS,
  },
  {
    id: 'note-truc-02-kho-tho',
    title: '2. Khó thở',
    category: 'ho-hap-chay-mau',
    summary: 'Thông thoáng đường thở, cung cấp oxy ẩm và phân biệt co thắt vs phù nề/viêm.',
    protocolSteps: [
      'Nằm đầu cao, giữ thông thoáng đường thở; hút đàm nhớt ngay nếu bệnh nhân có mở/khai khí đạo.',
      'Oxy ẩm 3–6 L/phút qua canula mũi, hoặc 10 L/phút qua mask có túi nếu suy hô hấp nặng.',
      'Nếu khó thở do co thắt phế quản: Solumedrol 40mg TTM XL giọt/phút.',
      'Nếu khó thở do viêm / phù nề đường thở: Dexamethasone 4mg 1–2 ống TMC hoặc Hydrocortisone 100mg/2ml 1–2 ống TMC.',
    ],
    egfrNotes: '',
    contraindications: [
      'Đánh giá dấu hiệu khó thở thanh quản (thở rít thì hít vào, co kéo cơ hô hấp phụ) để hội chẩn khai khí đạo kịp thời.',
    ],
    tags: ['Khó thở', 'Solumedrol', 'Dexamethasone', 'Hydrocortisone', 'Oxy', 'Khai khí đạo'],
    pinned: false,
    isDefault: true,
    createdAt: DEFAULT_TS,
    updatedAt: DEFAULT_TS,
  },
  {
    id: 'note-truc-03-dam-nhot',
    title: '3. Đàm nhớt',
    category: 'ho-hap-chay-mau',
    summary: 'Long đàm, làm loãng chất tiết đường hô hấp.',
    protocolSteps: [
      'Acemuc 200mg: 1 gói × 2 lần/ngày (uống).',
      'Hoặc Bromhexin 8mg: 1 viên × 3 lần/ngày (uống, tối đa 6 viên/ngày).',
      'Có thể phối hợp thêm Chlorpheniramine 4mg: 1 viên × 2 lần/ngày (uống) nếu tăng tiết nhiều.',
    ],
    egfrNotes: '',
    contraindications: [
      'Chlorpheniramine gây buồn ngủ — thận trọng ở người già hoặc bệnh nhân đang lơ mơ/dùng Opioid.',
    ],
    tags: ['Đàm nhớt', 'Acemuc', 'Bromhexin', 'Chlorpheniramine'],
    pinned: false,
    isDefault: true,
    createdAt: DEFAULT_TS,
    updatedAt: DEFAULT_TS,
  },
  {
    id: 'note-truc-04-tran-dich-mang-phoi',
    title: '4. Tràn dịch màng phổi',
    category: 'ho-hap-chay-mau',
    summary: 'Đánh giá hình ảnh học, đông máu tiền thủ thuật và chọc dò giải áp an toàn.',
    protocolSteps: [
      'Chỉ định cận lâm sàng: XQ ngực thẳng, CT ngực; làm TS/TQ/TCK nếu dự kiến chọc dò/dẫn lưu màng phổi.',
      'Nếu bệnh nhân có khó thở: xử trí hỗ trợ hô hấp theo mục 2 (Khó thở).',
      'Tràn dịch lượng nhiều gây khó thở: cân nhắc chọc dò giải áp (nên siêu âm màng phổi đánh dấu vị trí chọc nếu không xác định rõ đường Damoiseau).',
    ],
    egfrNotes: '',
    contraindications: [
      'Không chọc dò mù khi chưa kiểm tra đông máu (TS/TQ/TCK, tiểu cầu) hoặc khi không rõ đường Damoiseau / nghi dịch vách hóa.',
    ],
    tags: ['Tràn dịch màng phổi', 'TDMP', 'Damoiseau', 'Chọc dò', 'DLMP', 'IPC'],
    pinned: false,
    isDefault: true,
    createdAt: DEFAULT_TS,
    updatedAt: DEFAULT_TS,
  },
  {
    id: 'note-truc-05-tut-ha-ngung-tim',
    title: '5. Tụt huyết áp – Ngưng tim ngưng thở',
    category: 'ho-hap-chay-mau',
    summary: 'Phân biệt cơ chế tụt HA chọn vận mạch phù hợp; quy trình Báo động đỏ khi ngưng tim.',
    protocolSteps: [
      'Tụt huyết áp: phân biệt nhanh do mất dịch (bù dịch) vs tim co bóp không hiệu quả.',
      'Nếu tụt huyết áp kèm mạch nhanh >130 lần/phút: ưu tiên sử dụng Noradrenaline hơn Adrenaline.',
      'Ngưng tim ngưng thở: kích hoạt BÁO ĐỘNG ĐỎ ngay → kiểm soát A–B–C → nhồi tim ngoài lồng ngực + gắn monitor.',
      'Lập 2 đường truyền NaCl 0.9% 500ml chảy nhanh.',
      'Thuốc cấp cứu ngưng tim: Adrenaline 2 ống tiêm bắp (TB) + 2 ống pha nước muối chảy nhanh (có thể dùng lên tới 10 ống theo đáp ứng hồi sinh).',
    ],
    egfrNotes: '',
    contraindications: [
      'Hạn chế gián đoạn ép tim khi đang lập đường truyền và pha thuốc vận mạch.',
    ],
    tags: ['Tụt huyết áp', 'Ngưng tim', 'Báo động đỏ', 'Noradrenaline', 'Adrenaline', 'CPR'],
    pinned: true,
    isDefault: true,
    createdAt: DEFAULT_TS,
    updatedAt: DEFAULT_TS,
  },
  {
    id: 'note-truc-06-chay-mau-tai-cho',
    title: '6. Chảy máu tại chỗ',
    category: 'ho-hap-chay-mau',
    summary: 'Kiểm soát nguồn chảy tại chỗ, hồi sức dịch và cầm máu toàn thân.',
    protocolSteps: [
      'Tìm và đè trực tiếp điểm chảy: tấn gạc âm đạo (chảy máu phụ khoa), khâu hoặc băng ép vết mổ, đè gạc tẩm Adrenalin + ngậm đá với chảy máu hốc miệng (chỉ khi KHÔNG có vạt vi phẫu).',
      'Lập đường truyền NaCl 0.9% 500ml chảy nhanh C giọt/phút.',
      'Xét nghiệm khẩn: TPTTBM + nhóm máu + TS/TQ/TCK.',
      'Thuốc cầm máu: Adrenoxyl 10mg (uống); Cammic (Tranexamic acid) 250mg/5ml 2 ống TMC + 2 ống pha NaCl 0.9% 500ml truyền giữ vein.',
    ],
    egfrNotes: 'Chỉnh liều Cammic (Tranexamic acid) nếu bệnh nhân suy thận nặng (eGFR <30 mL/phút).',
    contraindications: [
      'CẢNH BÁO AN TOÀN: Chảy máu hốc miệng — TUYỆT ĐỐI KHÔNG đè gạc tẩm Adrenalin hoặc chườm đá trực tiếp nếu bệnh nhân có vạt vi phẫu (nguy cơ co mạch hoại tử vạt)!',
    ],
    tags: ['Chảy máu tại chỗ', 'Cammic', 'Adrenoxyl', 'Adrenalin', 'Vạt vi phẫu', 'Tấn gạc'],
    pinned: false,
    isDefault: true,
    createdAt: DEFAULT_TS,
    updatedAt: DEFAULT_TS,
  },
  {
    id: 'note-truc-07-xhth-tren-tmtq',
    title: '7. Ói máu / Phân đen – Nghi XHTH trên & Giãn vỡ TMTQ',
    category: 'ho-hap-chay-mau',
    summary: 'Đánh giá mất máu cấp, đặt sonde theo dõi, PPI + Sandostatin và hội chẩn nội soi cầm máu.',
    protocolSteps: [
      'Thăm khám Toucher trực tràng đánh giá phân; đặt sonde dạ dày (NG) theo dõi dịch chảy máu + bơm rửa Varogel giữ lạnh.',
      'Xét nghiệm khẩn: TPTTBM, nhóm máu ABO khẩn, TS/TQ/TCK, Ure/Creatinine.',
      'Lập 2 đường truyền Lactate Ringer / NaCl 0.9% 500ml chảy nhanh C giọt/phút hoặc dung dịch cao phân tử; dự trù sẵn 1–2 đơn vị máu cùng nhóm.',
      'Thuốc: Rabeloc (Rabeprazole) TMC; nếu nghi giãn vỡ tĩnh mạch thực quản dùng Octreotide (Sandostatin 0.1mg/1ml) 50 mcg bolus TM + duy trì 50 mcg/giờ.',
      'Mời Nội soi tiêu hóa can thiệp cầm máu khẩn.',
    ],
    egfrNotes: '',
    contraindications: [
      'Lưu ý thận trọng / chống chỉ định dùng Noradrenaline (tránh làm nặng thiếu máu tạng/tăng áp lực cửa khi chưa bù đủ thể tích tuần hoàn).',
    ],
    tags: ['Ói máu', 'Phân đen', 'XHTH', 'Giãn vỡ TMTQ', 'Varogel', 'Rabeloc', 'Sandostatin', 'Octreotide'],
    pinned: false,
    isDefault: true,
    createdAt: DEFAULT_TS,
    updatedAt: DEFAULT_TS,
  },

  // =========================================================================
  // NHÓM 2: THẦN KINH - NỘI MÔI - ĐIỆN GIẢI - CẤP CỨU UNG BƯỚU (8 -> 19)
  // =========================================================================
  {
    id: 'note-truc-08-lo-mo-tri-giac',
    title: '8. Lơ mơ / Rối loạn tri giác',
    category: 'cap-cuu-noi',
    summary: 'Ổn định ABC, loại trừ rối loạn nội môi trước khi tầm soát thần kinh – nhiễm trùng – tim mạch.',
    protocolSteps: [
      'Đo ngay M, HA, SpO2, nhiệt độ; ổn định đường thở, thở Oxy và lập đường truyền tĩnh mạch.',
      'Loại trừ rối loạn nội môi TRƯỚC: bấm ĐHMM tại giường ngay, ion đồ (Na/K/Cl/Ca), ceton máu/niệu nếu có đái tháo đường.',
      'Đánh giá nhiễm trùng huyết: tính qSOFA (GCS <15, nhịp thở ≥22, HATT ≤100) và thang điểm SOFA.',
      'Khám dấu thần kinh định vị (TKĐV) + chỉ định CT sọ 32 lát không cản quang.',
      'Tầm soát tim mạch & thận: ECG, Troponin I, CK-MB; Ure/Cre/eGFR; khai thác kỹ thuốc đang dùng (Opioid, an thần, Cefepime...) và tiền sử chấn thương đầu.',
    ],
    egfrNotes: 'Kiểm tra eGFR tìm hội chứng ure huyết cao hoặc ngộ độc thuốc tích tụ (Morphine, Cefepime).',
    contraindications: [
      'Không đưa bệnh nhân đi chụp CT sọ trước khi đã bấm ĐHMM tại giường và ổn định huyết động/đường thở.',
    ],
    tags: ['Lơ mơ', 'Rối loạn tri giác', 'ĐHMM', 'qSOFA', 'SOFA', 'CT sọ'],
    pinned: false,
    isDefault: true,
    createdAt: DEFAULT_TS,
    updatedAt: DEFAULT_TS,
  },
  {
    id: 'note-truc-09-ha-duong-huyet',
    title: '9. Hạ đường huyết',
    category: 'cap-cuu-noi',
    summary: 'Ngưng thuốc ĐTĐ ngay và bù đường theo mức độ tri giác.',
    protocolSteps: [
      'Ngưng ngay các thuốc hạ đường huyết / Insulin đang sử dụng.',
      'Mức độ nhẹ, bệnh nhân còn tỉnh táo ăn uống được: cho ăn/uống đồ ngọt ngay.',
      'Mức độ nặng (<50 mg/dL hoặc hôn mê/lơ mơ): bolus tĩnh mạch Glucose 20% 50ml, có thể tiêm bắp Glucagon 1mg (1 UI) TB.',
      'Duy trì truyền tĩnh mạch Glucose 10% và thử lại ĐHMM kiểm tra sát.',
    ],
    egfrNotes: 'Bệnh nhân suy thận dễ tái hạ đường huyết muộn do giảm thải trừ Insulin/Sulfonylurea — theo dõi ĐHMM kéo dài.',
    contraindications: [
      'KHÔNG cố đổ nước đường vào miệng khi bệnh nhân lơ mơ/hôn mê (nguy cơ hít sặc).',
    ],
    tags: ['Hạ đường huyết', 'Glucose 20%', 'Glucagon', 'ĐHMM'],
    pinned: false,
    isDefault: true,
    createdAt: DEFAULT_TS,
    updatedAt: DEFAULT_TS,
  },
  {
    id: 'note-truc-10-tang-duong-huyet',
    title: '10. Tăng đường huyết',
    category: 'cap-cuu-noi',
    summary: 'Tiêu chuẩn chẩn đoán và liều Insulin nền khởi đầu dò liều theo HbA1c.',
    protocolSteps: [
      'Tiêu chuẩn chẩn đoán: ĐHMM lúc đói >126 mg/dL (>7.0 mmol/L) hoặc HbA1c >6.5%.',
      'Khởi đầu dò liều Insulin nền: 0.1 UI/kg/ngày nếu HbA1c <9%.',
      'Khởi đầu dò liều Insulin nền: 0.2 UI/kg/ngày nếu HbA1c >9% (dùng Tab Tính Nháp để tính nhanh theo cân nặng).',
      'Nếu ĐHMM rất cao kèm mệt/thở nhanh/mất nước: làm ceton máu/niệu, khí máu, ion đồ để loại trừ DKA/HHS.',
    ],
    egfrNotes: 'Giảm liều dò Insulin ở bệnh nhân suy thận/suy gan hoặc ăn uống kém để tránh tụt đường huyết đêm.',
    contraindications: [
      'Lưu ý bệnh nhân ung thư truyền Corticoid (Dexamethasone/Solumedrol) dễ tăng đường huyết mạnh vào buổi chiều.',
    ],
    tags: ['Tăng đường huyết', 'Insulin', 'HbA1c', 'ĐHMM', 'DKA'],
    pinned: false,
    isDefault: true,
    createdAt: DEFAULT_TS,
    updatedAt: DEFAULT_TS,
  },
  {
    id: 'note-truc-11-tang-kali-mau',
    title: '11. Tăng Kali máu',
    category: 'cap-cuu-noi',
    summary: 'Phân độ nhẹ (5.5–5.9), vừa (6.0–6.4), nặng (≥6.5 mmol/L) — 3 trụ cột: Bảo vệ tim, Đẩy K+ nội bào, Thải K+.',
    protocolSteps: [
      'Đo ECG khẩn ngay để tìm sóng T cao nhọn, PR kéo dài, QRS giãn rộng.',
      'Bảo vệ màng cơ tim: Calci Gluconat 10%/10ml TMC chậm 2 phút (nhắc lại mỗi 15p tối đa 50ml; tiêm thật chậm nếu đang dùng Digoxin) HOẶC 2 ống pha NaCl 0.9% 100ml TTM XL g/p; HOẶC CaCl 10% 1 ống pha G5%/NaCl 500ml TTM XXX g/p.',
      'Đẩy K+ vào tế bào (khi K+ ≥6.5 hoặc ECG biến đổi): Actrapid 10–15 UI pha Glucose 30% 250ml TTM XL g/p + Salbutamol 10mg khí dung (tại BVUB: Ventolin 2.5ml 1 tép khí dung mỗi 4h).',
      'Nếu kèm toan chuyển hóa: Natribicarbonat 4.2% TTM XL g/p hoặc Natribicarbonat 1.4% 250ml × 4 chai TTM XXX g/p.',
      'Thải K+ khỏi cơ thể: Vinzix 40mg 1–2 viên/ngày (hoặc Vinzix 20mg 3 ống × 2 lần TMC cách 2 giờ nếu K+ 7–8) + Kayexalat 15g × 4 lần/ngày (uống) HOẶC 3 gói Kayexalat + 3 gói Sorbitol 5g pha 50ml NaCl bơm trực tràng giữ 2 giờ.',
    ],
    egfrNotes: 'Nếu eGFR rất thấp/vô niệu không đáp ứng nội khoa -> hội chẩn lọc máu cấp cứu sớm.',
    contraindications: [
      'Thận trọng tối đa khi tiêm Calci ở bệnh nhân đang dùng Digoxin (tiêm chậm, theo dõi monitor; chống chỉ định nếu ngộ độc Digoxin).',
      'Theo dõi ĐHMM sát sau khi truyền Actrapid + Glucose 30% (nhất là ở BN suy thận).',
    ],
    tags: ['Tăng Kali', 'Calci Gluconat', 'Actrapid', 'Ventolin', 'Vinzix', 'Kayexalat', 'Sorbitol', 'Natribicarbonat'],
    pinned: true,
    isDefault: true,
    createdAt: DEFAULT_TS,
    updatedAt: DEFAULT_TS,
  },
  {
    id: 'note-truc-12-ha-kali-mau',
    title: '12. Hạ Kali máu',
    category: 'cap-cuu-noi',
    summary: 'Phân độ nhẹ (<3.5), trung bình (2.5–2.9), nặng (<2.5 mmol/L) — đo ECG và bù MgSO4 song song.',
    protocolSteps: [
      'Đo ECG tìm sóng U, sóng T dẹt/đảo, ST chênh xuống, QT kéo dài.',
      'Mức độ nhẹ – trung bình: bù KCl đường uống hoặc truyền tĩnh mạch pha loãng.',
      'Mức độ nặng (<2.5 mmol/L hoặc có biến đổi ECG/liệt cơ): KCl TTM tốc độ 10–20 mmol/giờ (pha trong NaCl 0.9%, không pha trong Glucose).',
      'Bù Magie phối hợp: MgSO4 50% 4ml pha NaCl 0.9% 100ml TTM XX giọt/phút.',
    ],
    egfrNotes: 'Giảm tốc độ bù KCl và kiểm tra lại ion đồ sớm hơn nếu bệnh nhân có suy thận/thiểu niệu.',
    contraindications: [
      'CẢNH BÁO AN TOÀN: Kali uống tính theo gam (g) hoặc mEq/mmol — KIỂM TRA KỸ ĐƠN VỊ trước khi ra y lệnh để tránh nhầm liều!',
      'TUYỆT ĐỐI KHÔNG tiêm bolus tĩnh mạch KCl đậm đặc (gây ngưng tim).',
    ],
    tags: ['Hạ Kali', 'KCl', 'MgSO4', 'Sóng U', 'Điện giải'],
    pinned: false,
    isDefault: true,
    createdAt: DEFAULT_TS,
    updatedAt: DEFAULT_TS,
  },
  {
    id: 'note-truc-13-ha-natri-mau',
    title: '13. Hạ Natri máu',
    category: 'cap-cuu-noi',
    summary: 'Phân biệt nhẹ (<135 mmol/L) và nặng (<120 mmol/L kèm triệu chứng phù não).',
    protocolSteps: [
      'Hạ Natri nhẹ (<135 mmol/L): đánh giá tình trạng dịch (thiếu dịch / SIADH / quá tải dịch) để hạn chế nước hoặc bù NaCl 0.9% phù hợp.',
      'Hạ Natri nặng (<120 mmol/L kèm triệu chứng phù não: lơ mơ, co giật, hôn mê): truyền NaCl 3% liều 1–3 ml/kg TTM trong 30 phút.',
      'Kiểm tra lại Na+ máu sớm và khống chế tốc độ tăng Na+ trong 24 giờ.',
    ],
    egfrNotes: 'Tính Na+ hiệu chỉnh nếu đường huyết tăng cao để tránh chẩn đoán nhầm giả hạ Natri máu.',
    contraindications: [
      'Không nâng Na+ quá nhanh trong hạ Na+ mạn tính (>8–12 mmol/L/24h) để tránh hội chứng hủy myelin cầu não (ODS).',
    ],
    tags: ['Hạ Natri', 'NaCl 3%', 'SIADH', 'Phù não', 'Điện giải'],
    pinned: false,
    isDefault: true,
    createdAt: DEFAULT_TS,
    updatedAt: DEFAULT_TS,
  },
  {
    id: 'note-truc-14-con-tetani-ha-calci',
    title: '14. Cơn Tetani – Hạ Calci máu (sau cắt giáp toàn bộ)',
    category: 'cap-cuu-noi',
    summary: 'Nhận diện dấu Chvostek/Trousseau và cắt cơn hạ Calci cấp sau phẫu thuật tuyến giáp.',
    protocolSteps: [
      'Khám dấu Chvostek (gõ dây VII) và dấu Trousseau (bơm băng đo HA gây bàn tay đỡ đẻ), kiểm tra triệu chứng tê môi/đầu chi, co quắp.',
      'Xử trí cấp: Calci Gluconat 10%/10ml 2 ống pha NaCl 0.9% 100ml TTM XL giọt/phút.',
      'Đánh giá lại lâm sàng sau 30 phút (có thể lặp lại thêm 1–2 ống nếu chưa đỡ cơn).',
      'Khi ổn định: chuyển duy trì đường uống Calcium Sandoz 2 viên × 3 lần/ngày (uống) và thử lại Calci máu / PTH sau 1–2 ngày.',
    ],
    egfrNotes: '',
    contraindications: [
      'Truyền tĩnh mạch chậm, tránh thoát mạch gây hoại tử mô; kiểm tra thêm Magie máu nếu hạ Calci kém đáp ứng.',
    ],
    tags: ['Tetani', 'Hạ Calci', 'Cắt giáp', 'Chvostek', 'Trousseau', 'Calci Gluconat', 'Calcium Sandoz'],
    pinned: false,
    isDefault: true,
    createdAt: DEFAULT_TS,
    updatedAt: DEFAULT_TS,
  },
  {
    id: 'note-truc-15-tang-ap-luc-noi-so',
    title: '15. Tăng áp lực nội sọ',
    category: 'cap-cuu-noi',
    summary: 'Chống phù não cấp ở bệnh nhân di căn não / u não trong tua trực.',
    protocolSteps: [
      'Nằm đầu cao 30°, giữ cổ thẳng trục không gập cản trở hồi lưu tĩnh mạch cảnh, đảm bảo thông khí/oxy.',
      'Chống phù não thẩm thấu: Mannitol 20% 1 g/kg TTM HOẶC NaCl 3% 2 ml/kg TMC rồi duy trì 1 ml/kg/giờ.',
      'An thần nếu kích thích vật vã: nhóm Benzodiazepin.',
      'Chống phù não do u bằng Corticoid: Dexamethasone TMC mỗi 6 giờ (liều chuẩn tính theo mg/liều, VD 4–8mg hay 1–2 ống 4mg mỗi 6h) HOẶC Methylprednisolone (Atisolu 40mg) 3 mg/kg.',
    ],
    egfrNotes: 'Kiểm tra chức năng thận và áp lực thẩm thấu máu khi lặp lại Mannitol 20%.',
    contraindications: [
      'CẢNH BÁO AN TOÀN: Liều Dexamethasone chuẩn tính theo mg/liều (ví dụ 4–8mg hoặc 1–2 ống 4mg TMC mỗi 6h), TUYỆT ĐỐI KHÔNG DÙNG NHẦM 4mg/kg!',
    ],
    tags: ['Tăng áp lực nội sọ', 'Phù não', 'Mannitol', 'NaCl 3%', 'Dexamethasone', 'Atisolu'],
    pinned: true,
    isDefault: true,
    createdAt: DEFAULT_TS,
    updatedAt: DEFAULT_TS,
  },
  {
    id: 'note-truc-16-co-giat',
    title: '16. Co giật',
    category: 'cap-cuu-noi',
    summary: 'Bảo vệ đường thở, cắt cơn bằng Diazepam và tìm nguyên nhân nội môi/nhiễm trùng.',
    protocolSteps: [
      'Đảm bảo an toàn và hỗ trợ hô hấp (nằm nghiêng an toàn, hút đàm nhớt, thở Oxy).',
      'Hạ sốt tích cực nếu có sốt cao kèm theo.',
      'Lấy xét nghiệm ion đồ (Na+, Ca2+, Mg2+), bấm ĐHMM tại giường để loại trừ rối loạn chuyển hóa.',
      'Kháng sinh phổ rộng qua hàng rào máu não nếu nghi ngờ nhiễm trùng hệ thần kinh trung ương.',
      'Cắt cơn co giật bằng Diazepam (theo dõi sát nhịp thở và SpO2 sau tiêm).',
    ],
    egfrNotes: '',
    contraindications: [
      'Không nhét vật cứng vào miệng bệnh nhân đang co giật; chuẩn bị bóng mask đề phòng suy hô hấp do Diazepam.',
    ],
    tags: ['Co giật', 'Diazepam', 'Ion đồ', 'Thần kinh'],
    pinned: false,
    isDefault: true,
    createdAt: DEFAULT_TS,
    updatedAt: DEFAULT_TS,
  },
  {
    id: 'note-truc-17-ly-giai-buou',
    title: '17. Hội chứng ly giải bướu (sau hóa trị / corticoid)',
    category: 'cap-cuu-noi',
    summary: 'Tiêu chuẩn Cairo-Bishop: Acid uric ≥8, K+ ≥6, Phosphat ≥4.5 (NL) / ≥6.5 (TE), Ca ≤7.0 mg/dL, Cre ≥1.5×.',
    protocolSteps: [
      'Đánh giá tiêu chuẩn Cairo-Bishop: Acid uric ≥8 mg/dL, K+ ≥6 mmol/L, Phosphat ≥4.5 mg/dL (người lớn) hoặc ≥6.5 mg/dL (trẻ em), Calci ≤7.0 mg/dL, Creatinine ≥1.5× mức nền.',
      'Bù dịch tích cực: NaCl 0.9% hoặc Lactate Ringer 3 L/m²/24h (100 ml/m²/giờ), theo dõi nước tiểu và dấu quá tải.',
      'Hạ Acid uric: Zyloric (Allopurinol) 300mg 1 viên × 3 lần/ngày (uống) để điều trị, hoặc 1 viên × 2 lần/ngày để dự phòng.',
      'Xử trí hạ Kali máu khẩn: Vinzix, Calci Gluconat, Salbutamol khí dung / Insulin + Glucose (xem mục 11).',
    ],
    egfrNotes: 'Theo dõi Creatinine & điện giải sát mỗi 4–6h; chỉnh liều Zyloric khi suy thận tiến triển.',
    contraindications: [
      'Không bổ sung Kali hoặc Phosphat vào dịch truyền; không bù Calci TM nếu hạ Calci không có triệu chứng.',
    ],
    tags: ['Ly giải bướu', 'TLS', 'Cairo-Bishop', 'Zyloric', 'Allopurinol', 'Vinzix'],
    pinned: false,
    isDefault: true,
    createdAt: DEFAULT_TS,
    updatedAt: DEFAULT_TS,
  },
  {
    id: 'note-truc-18-sot-giam-bc-hat',
    title: '18. Sốt giảm bạch cầu hạt',
    category: 'cap-cuu-noi',
    summary: 'Sốt ≥38.3°C hoặc ≥38°C >1h; NEU độ 1 (1500–2000), độ 2 (1000–1500), độ 3 (500–1000), độ 4 (<500); ngày Nadir 8–12–14.',
    protocolSteps: [
      'Cấy máu / cấy đàm / cấy mủ ổ nhiễm trước kháng sinh, làm CRP và bilan chức năng gan-thận.',
      'Ổn định huyết động + hạ sốt Paracetamol Kabi 1g TTM.',
      'Khởi trị kháng sinh tĩnh mạch TRONG VÒNG 1 GIỜ nếu rối loạn huyết động: phối hợp 2 KS gồm nhóm phủ Pseudomonas (Tienam / Tazocin / Cefepim) + KS theo cơ quan đích (Oxacillin, Tavanic, Unasyn, Fosmicin, Vancomycin chỉnh theo eGFR).',
      'Cân nhắc phủ thêm theo nguy cơ: Bactrim 960mg 1 viên × 2; kháng nấm Fluconazole 150mg; kháng virus Acyclovir 400mg 1 viên × 2.',
      'Kích bạch cầu hạt độ III–IV (KHÔNG phải AML): Filgrastim (Neupogen / Grafeel 300 mcg TDD).',
    ],
    egfrNotes: 'Liều đầu kháng sinh giữ liều chuẩn nếu sốc/nặng, từ liều sau bắt buộc chỉnh theo eGFR (đặc biệt Vancomycin, Cefepim, Tienam, Fosmicin, Tavanic).',
    contraindications: [
      'CẢNH BÁO AN TOÀN / BHYT: Lưu ý quy định thanh toán / xuất toán BHYT đối với Pegfilgrastim (Peg Grafeel 6mg) trước khi chỉ định!',
      'Không dùng kích bạch cầu Filgrastim ở bệnh nhân bạch cầu cấp dòng tủy (AML).',
    ],
    tags: ['Sốt giảm BC hạt', 'Nadir', 'Tienam', 'Tazocin', 'Cefepim', 'Grafeel', 'Neupogen', 'Peg Grafeel', 'Paracetamol Kabi'],
    pinned: true,
    isDefault: true,
    createdAt: DEFAULT_TS,
    updatedAt: DEFAULT_TS,
  },
  {
    id: 'note-truc-19-thuyen-tac-tm-chi-duoi',
    title: '19. Thuyên tắc tĩnh mạch chi dưới (DVT)',
    category: 'cap-cuu-noi',
    summary: 'Phát hiện sớm huyết khối tĩnh mạch sâu chi dưới và khởi trị kháng đông Lovenox.',
    protocolSteps: [
      'Khám mạch chi, đánh giá mức độ phù một bên chân, tím tái, căng đau bắp chân và dấu hiệu thuyên tắc phổi đi kèm (khó thở, đau ngực, tụt SpO2).',
      'Chỉ định cận lâm sàng: TS/TQ/TCK, D-dimer, Siêu âm Doppler tĩnh mạch chi dưới.',
      'Kháng đông điều trị (khi không có chống chỉ định chảy máu): Lovenox 1 mg/kg tiêm dưới da (TDD) × 2 lần/ngày cách 12 giờ.',
    ],
    egfrNotes: 'Nếu eGFR <30 mL/phút: giảm liều Lovenox còn 1 mg/kg mỗi 24 giờ (hoặc chuyển Heparin không phân đoạn) — dùng Tab Tính Nháp để kiểm tra.',
    contraindications: [
      'Kiểm tra tiểu cầu (≥50k), nguy cơ xuất huyết đang hoạt động và hội chẩn Gây mê/Huyết học nếu bệnh nhân sắp làm thủ thuật xâm lấn.',
    ],
    tags: ['Thuyên tắc tĩnh mạch', 'DVT', 'Lovenox', 'D-dimer', 'Doppler'],
    pinned: false,
    isDefault: true,
    createdAt: DEFAULT_TS,
    updatedAt: DEFAULT_TS,
  },

  // =========================================================================
  // NHÓM 3: TIÊU HÓA - TIẾT NIỆU - GIẢM ĐAU - TRIỆU CHỨNG (20 -> 23)
  // =========================================================================
  {
    id: 'note-truc-20-ban-tac-tac-ruot',
    title: '20. Bán tắc ruột – Tắc ruột',
    category: 'giam-dau',
    summary: 'Tứ chứng Đau – Nôn – Bí – Chướng; giải áp, bù dịch, làm đủ bilan tiền phẫu và báo Ngoại.',
    protocolSteps: [
      'Đánh giá tứ chứng Đau – Nôn – Bí – Chướng và khám dấu đề kháng thành bụng / phản ứng dội.',
      'Xử trí ban đầu: tạm nhịn ăn uống, lập đường truyền dịch, đặt sonde dạ dày (NG) giải áp.',
      'Cận lâm sàng khẩn: Siêu âm bụng khẩn, XQ bụng đứng không sửa soạn (KSS) khẩn tìm mực nước hơi / liềm hơi dưới hoành, CT bụng nếu cần.',
      'Xét nghiệm tiền phẫu & nội môi: TPTTBM + nhóm máu ABO + đông máu (TS/TQ/TCK) + Ure/Cre/AST/ALT + ion đồ.',
      'Giảm co thắt: Buscopan 20mg TMC → báo Ngoại hội chẩn kịp thời.',
    ],
    egfrNotes: '',
    contraindications: [
      'Không dùng thuốc kích thích nhu động ruột (Primperan/Metoclopramide) khi nghi ngờ tắc ruột cơ học hoàn toàn.',
    ],
    tags: ['Tắc ruột', 'Bán tắc ruột', 'Buscopan', 'XQ bụng đứng', 'Sonde NG'],
    pinned: false,
    isDefault: true,
    createdAt: DEFAULT_TS,
    updatedAt: DEFAULT_TS,
  },
  {
    id: 'note-truc-21-tieu-chay-tao-bon-ntt',
    title: '21. Tiêu chảy / Táo bón / Nhiễm trùng tiểu',
    category: 'giam-dau',
    summary: 'Xử trí nhanh các triệu chứng tiêu hóa và tiết niệu thường gặp trong tua trực.',
    protocolSteps: [
      'Tiêu chảy: Buscopan 20mg TB hoặc TMC ± Metronidazole 250mg 1 viên × 2 lần/ngày (uống); chú ý bù nước điện giải nếu tiêu lỏng nhiều.',
      'Táo bón: Duphalac 1–3 gói pha 30–50ml nước (uống).',
      'Tiểu gắt buốt (nhiễm trùng tiểu nhẹ): Domidazol 1 viên × 2 lần/ngày (uống).',
      'Nhiễm trùng tiểu nặng / có biến chứng: Fosmicin 1g pha NaCl 0.9% 100ml × 2 lần TTM cách 12 giờ (xem eGFR trước khi dùng).',
    ],
    egfrNotes: 'Kiểm tra eGFR khi dùng Fosmicin 1g TTM cách 12h (cẩn thận quá tải Natri và tích tụ ở BN suy thận).',
    contraindications: [
      'Loại trừ tắc ruột cơ học trước khi cho Duphalac; loại trừ thận ứ nước tắc nghẽn kèm sốt (cấp cứu mở thận ra da) trong nhiễm trùng tiểu nặng.',
    ],
    tags: ['Tiêu chảy', 'Táo bón', 'Nhiễm trùng tiểu', 'Buscopan', 'Metronidazole', 'Duphalac', 'Domidazol', 'Fosmicin'],
    pinned: false,
    isDefault: true,
    createdAt: DEFAULT_TS,
    updatedAt: DEFAULT_TS,
  },
  {
    id: 'note-truc-22-non-oi-nac-cut-kho-ngu',
    title: '22. Nôn ói – Nấc cụt & Khó ngủ',
    category: 'giam-dau',
    summary: 'Các phác đồ chống nôn/nấc cụt và hỗ trợ giấc ngủ thường dùng tại viện.',
    protocolSteps: [
      'Nôn ói / Nấc cụt: Primperan 10mg (uống hoặc TB) + Kagasdine 20mg (uống).',
      'Hoặc chọn nhóm chống nôn đường tiêm: Atozone-S (Ondansetron) 8mg TMC, Sendatron 125 mcg TMC, hoặc Metoran 10mg/2ml TB.',
      'Khó ngủ: Diazepam 5mg 1 viên (uống) HOẶC Amitriptylin 25mg 1/2 viên (uống).',
    ],
    egfrNotes: 'Giảm liều Primperan / Metoran khi eGFR <40 mL/phút để tránh hội chứng ngoại tháp.',
    contraindications: [
      'Tránh Primperan / Metoran nếu nghi tắc ruột cơ học hoàn toàn; thận trọng Diazepam ở người già hoặc bệnh nhân suy hô hấp/đang dùng Opioid liều cao.',
    ],
    tags: ['Nôn ói', 'Nấc cụt', 'Khó ngủ', 'Primperan', 'Kagasdine', 'Atozone-S', 'Sendatron', 'Metoran', 'Diazepam', 'Amitriptylin'],
    pinned: false,
    isDefault: true,
    createdAt: DEFAULT_TS,
    updatedAt: DEFAULT_TS,
  },
  {
    id: 'note-truc-23-giam-dau-morphine-loet-mieng',
    title: '23. Giảm đau bậc thang & Morphine & Loét miệng',
    category: 'giam-dau',
    summary: 'Từ giảm đau bậc 1–2 đến Morphine nền/cứu hộ và chăm sóc viêm loét miệng do hóa xạ.',
    protocolSteps: [
      'Giảm đau bậc 1–2 / thần kinh: Ultracet 1 viên × 3 (uống) ± Neurontin 300mg 1 viên × 2 (uống); Diclofenac 50mg 1 viên × 2 (uống); Paracetamol Kabi 1g TTM C giọt/phút; Tramadol 100mg 1 ống × 2 TB.',
      'Morphine tiêm: Morphine HCl 10mg/10ml — 1/3 ống TMC hoặc TB mỗi 4 giờ.',
      'Morphine uống: Morphine Sulfate 30mg — 1/6 viên (5mg) uống mỗi 4 giờ (6 lần/ngày).',
      'Liều cứu hộ (Breakthrough pain) = 1/5 đến 1/10 tổng liều Morphine/ngày (dùng Tab Tính Nháp để tính nhanh).',
      'Loét miệng (viêm niêm mạc hóa xạ): ngậm Lidocain 1/2 ống + Varogel 1 gói, hoặc bôi Kamistad Gel-N trước khi ăn + súc miệng Betadine / Medoral.',
    ],
    egfrNotes: 'Thận trọng Diclofenac (NSAID) và tích tụ chất chuyển hóa Morphine (M6G) khi eGFR <30 mL/phút.',
    contraindications: [
      'Tránh Diclofenac ở bệnh nhân XHTH, loét dạ dày nặng, giảm tiểu cầu hoặc suy thận; luôn dự phòng táo bón khi kê Morphine.',
    ],
    tags: ['Giảm đau', 'Morphine', 'Ultracet', 'Neurontin', 'Diclofenac', 'Paracetamol Kabi', 'Tramadol', 'Loét miệng', 'Kamistad', 'Varogel', 'Lidocain', 'Medoral'],
    pinned: true,
    isDefault: true,
    createdAt: DEFAULT_TS,
    updatedAt: DEFAULT_TS,
  },
];
