import type { InternalMedCard, MedCardCategory } from '@/types/clinical';

export interface MedCategoryConfig {
  id: MedCardCategory;
  label: string;
  badgeClass: string;
}

export const MED_CATEGORIES: MedCategoryConfig[] = [
  {
    id: 'cap-cuu-noi',
    label: 'Cấp cứu Nội UB',
    badgeClass: 'bg-rose-500/15 text-rose-600 dark:text-rose-300 border-rose-500/30',
  },
  {
    id: 'dien-giai',
    label: 'Điện giải',
    badgeClass: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
  },
  {
    id: 'ho-hap-chay-mau',
    label: 'Hô hấp / Chảy máu',
    badgeClass: 'bg-orange-500/15 text-orange-700 dark:text-orange-300 border-orange-500/30',
  },
  {
    id: 'giam-dau',
    label: 'Giảm đau / Morphine',
    badgeClass: 'bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-500/30',
  },
  {
    id: 'chong-non',
    label: 'Chống nôn',
    badgeClass: 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30',
  },
  {
    id: 'khang-sinh',
    label: 'Kháng sinh & eGFR',
    badgeClass: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
  },
  {
    id: 'khac',
    label: 'Khác',
    badgeClass: 'bg-slate-500/15 text-slate-700 dark:text-slate-300 border-slate-500/30',
  },
];

export function getMedCategoryConfig(id: MedCardCategory): MedCategoryConfig {
  return MED_CATEGORIES.find((c) => c.id === id) ?? MED_CATEGORIES[MED_CATEGORIES.length - 1];
}

const DEFAULT_TS = '2026-01-01T00:00:00.000Z';

export const DEFAULT_INTERNAL_MED_CARDS: InternalMedCard[] = [
  {
    id: 'med-default-febrile-neutropenia',
    title: 'Sốt giảm bạch cầu hạt (Febrile Neutropenia)',
    category: 'cap-cuu-noi',
    summary: 'Nhiệt độ ≥38,3°C một lần hoặc ≥38,0°C kéo dài >1 giờ + ANC <0,5 G/L (hoặc <1,0 G/L dự kiến giảm sâu).',
    protocolSteps: [
      'Cấy máu ngay (2 bộ: ngoại biên ± catheter trung tâm), CTM, CRP/PCT, sinh hóa gan-thận, Lactate, XQ phổi, tổng phân tích nước tiểu.',
      'Đánh giá thang điểm MASCC (<21 điểm = nguy cơ cao) và huyết động (qSOFA / sốc nhiễm khuẩn).',
      'Khởi trị kháng sinh tĩnh mạch phổ rộng phủ Pseudomonas trong VÒNG 60 PHÚT: Cefepime 2g TM mỗi 8h hoặc Piperacillin-Tazobactam 4,5g TM mỗi 6h hoặc Meropenem 1g TM mỗi 8h.',
      'Thêm Vancomycin nếu: nghi nhiễm trùng catheter/da mô mềm, tụt HA/sốc, viêm phổi nặng hoặc tiền sử MRSA.',
    ],
    egfrNotes:
      'Chỉnh liều Cefepime / Meropenem / Pip-Tazo khi eGFR <50 mL/phút (đặc biệt Cefepime dễ gây bệnh não, rung giật cơ, lú lẫn ở BN suy thận).',
    contraindications: [
      'KHÔNG trì hoãn liều kháng sinh đầu tiên để chờ kết quả CTM hoặc X-quang nếu lâm sàng nghi ngờ cao.',
      'KHÔNG thăm trực tràng (DRE) hoặc đặt thuốc hậu môn ở bệnh nhân giảm bạch cầu hạt nặng (nguy cơ rách niêm mạc gây nhiễm khuẩn huyết).',
    ],
    tags: ['Sốt giảm BC hạt', 'MASCC', 'Kháng sinh giờ vàng', 'Cấp cứu'],
    pinned: true,
    isDefault: true,
    createdAt: DEFAULT_TS,
    updatedAt: DEFAULT_TS,
  },
  {
    id: 'med-default-tls',
    title: 'Hội chứng ly giải bướu (Tumor Lysis Syndrome)',
    category: 'cap-cuu-noi',
    summary: 'Tăng Acid uric, Tăng K+, Tăng Phospho, Hạ Canxi máu — thường gặp ở Lymphoma, Leukemia, SCLC khối lớn sau hóa trị.',
    protocolSteps: [
      'Truyền dịch tinh thể tích cực 2–3 L/m²/ngày (duy trì nước tiểu ≥100 mL/m²/giờ), theo dõi sát bilan dịch & dấu quá tải phổi.',
      'Hạ Acid uric: Allopurinol (dự phòng/nguy cơ trung bình) hoặc Rasburicase (nguy cơ cao / TLS thực sự có Acid uric tăng cao).',
      'Theo dõi bộ xét nghiệm TLS mỗi 4–6 giờ: K+, Ca2+ ion hóa, PO4, Acid uric, Creatinine, ECG liên tục nếu tăng K+.',
      'Hội chẩn Thận lọc máu cấp nếu vô niệu, quá tải dịch, tăng K+ kháng trị hoặc toan chuyển hóa nặng.',
    ],
    egfrNotes:
      'Allopurinol cần giảm liều 50% khi eGFR <50 mL/phút và thận trọng khi <20 mL/phút; ưu tiên Rasburicase nếu suy thận tiến triển.',
    contraindications: [
      'CHỐNG CHỈ ĐỊNH tuyệt đối Rasburicase ở bệnh nhân thiếu men G6PD (gây tán huyết nặng & Methemoglobin máu).',
      'KHÔNG bù Canxi tĩnh mạch ở bệnh nhân hạ Canxi KHÔNG triệu chứng (làm tăng lắng đọng Canxi-Phosphat gây suy thận cấp).',
      'Tránh thêm Kali hoặc Phospho vào dịch truyền.',
    ],
    tags: ['TLS', 'Ly giải bướu', 'Acid uric', 'Cấp cứu'],
    pinned: true,
    isDefault: true,
    createdAt: DEFAULT_TS,
    updatedAt: DEFAULT_TS,
  },
  {
    id: 'med-default-potassium',
    title: 'Tăng / Hạ Kali máu cấp',
    category: 'dien-giai',
    summary: 'Tăng K+ ≥5,5 mmol/L đe dọa ngưng tim; Hạ K+ <3,5 mmol/L dễ gây xoắn đỉnh/loạn nhịp thất.',
    protocolSteps: [
      'TĂNG K+ (đặc biệt ≥6,0 hoặc có biến đổi ECG: T cao nhọn, PR kéo dài, QRS giãn): (1) Bảo vệ cơ tim ngay bằng Calcium gluconate 10% 10 mL TM chậm 3–5 phút (lặp lại sau 5–10p nếu ECG chưa về); (2) Đẩy K+ vào tế bào: Insulin nhanh 10 UI + Glucose 30%–50% (theo dõi ĐH mỗi 30–60p) ± Salbutamol khí dung; (3) Thải K+: Furosemide nếu còn tiểu, nhựa trao đổi ion hoặc lọc máu.',
      'HẠ K+ (3,0–3,4 mmol/L): ưu tiên bù KCl đường uống nếu dung nạp. Hạ K+ <3,0 hoặc có loạn nhịp/yếu cơ: truyền KCl tĩnh mạch pha loãng (tốc độ ngoại biên thường ≤10 mEq/giờ, nồng độ ≤40 mEq/L).',
      'Luôn kiểm tra và bù Magie (MgSO4) song song khi hạ Kali kháng trị.',
    ],
    egfrNotes:
      'eGFR <30 mL/phút: tăng K+ rất dễ tái lập -> đánh giá chỉ định lọc máu sớm; khi bù KCl cho BN suy thận phải giảm tốc độ và kiểm tra lại K+ sớm.',
    contraindications: [
      'TUYỆT ĐỐI KHÔNG tiêm bolus tĩnh mạch KCl đậm đặc (gây ngưng tim tức thì).',
      'Không dùng Insulin hạ K+ mà quên theo dõi đường huyết sau 1–2 giờ (nguy cơ hạ đường huyết muộn, nhất là khi eGFR thấp).',
    ],
    tags: ['Tăng Kali', 'Hạ Kali', 'ECG', 'Điện giải'],
    pinned: false,
    isDefault: true,
    createdAt: DEFAULT_TS,
    updatedAt: DEFAULT_TS,
  },
  {
    id: 'med-default-hyponatremia',
    title: 'Hạ Natri máu (SIADH / Ung bướu)',
    category: 'dien-giai',
    summary: 'Hay gặp ở K phổi tế bào nhỏ (SCLC), K đầu cổ, di căn não hoặc do thuốc/nôn ói kéo dài.',
    protocolSteps: [
      'Phân loại theo triệu chứng thần kinh và thể tích tuần hoàn (đẳng tích gặp trong SIADH; giảm thể tích do nôn/tiêu chảy/lợi tiểu).',
      'Triệu chứng nặng (co giật, lơ mơ, hôn mê, nôn vọt): NaCl 3% 100–150 mL TM trong 20 phút (có thể lặp lại 1–2 lần nhằm nâng Na+ nhanh 4–6 mEq/L cắt cơn), hội chẩn Hồi sức.',
      'Hạ Na+ mạn tính không triệu chứng nặng (SIADH): hạn chế dịch (<800–1000 mL/ngày), bổ sung muối đường uống, tìm & xử trí nguyên nhân nền.',
      'Kiểm tra lại Na+ máu mỗi 4–6 giờ trong 24 giờ đầu.',
    ],
    egfrNotes: 'Đánh giá áp lực thẩm thấu máu/niệu và Na+ niệu trước khi truyền dịch để phân biệt SIADH với mất muối.',
    contraindications: [
      'KHÔNG nâng Na+ quá 6–8 mEq/L trong 24 giờ ở hạ Na+ mạn (>48h) — nguy cơ Hội chứng hủy myelin thẩm thấu (ODS) không hồi phục.',
      'Trong SIADH, truyền NaCl 0,9% có thể làm tụt Na+ nặng hơn do hiện tượng bài niệu mất muối.',
    ],
    tags: ['Hạ Natri', 'SIADH', 'NaCl 3%', 'Điện giải'],
    pinned: false,
    isDefault: true,
    createdAt: DEFAULT_TS,
    updatedAt: DEFAULT_TS,
  },
  {
    id: 'med-default-pulmonary-edema-hemoptysis',
    title: 'Phù phổi cấp / Ho ra máu nặng',
    category: 'ho-hap-chay-mau',
    summary: 'Cấp cứu suy hô hấp nguy kịch trong đêm trực Nội Ung bướu.',
    protocolSteps: [
      'PHÙ PHỔI CẤP: Tư thế ngồi Fowler (chân thõng), Oxy lưu lượng cao / NIV (CPAP-BiPAP), Furosemide 20–40 mg TM (tăng liều nếu đang dùng lợi tiểu nền hoặc suy thận), Nitroglycerin truyền/ngậm nếu HA tâm thu ≥100–110 mmHg; loại trừ chèn ép tim cấp bằng siêu âm tại giường!',
      'HO RA MÁU NẶNG / SÉT ĐÁNH: Nằm nghiêng VỀ BÊN PHỔI ĐANG CHẢY MÁU để bảo vệ phổi lành, thở oxy, lập 2 đường truyền lớn + dự trù máu, Tranexamic acid 1g TM (hoặc khí dung 500 mg nếu ho máu lượng vừa), ngưng toàn bộ kháng đông/kháng kết tập tiểu cầu.',
      'Hội chẩn sớm Can thiệp mạch (nút động mạch phế quản – BAE) hoặc Nội soi phế quản / Xạ trị cầm máu.',
    ],
    egfrNotes:
      'eGFR <30 mL/phút: giảm liều/kéo dài khoảng cách Tranexamic acid do thải qua thận; cân nhắc liều Furosemide cao hơn nếu phù phổi cấp trên nền suy thận.',
    contraindications: [
      'KHÔNG dùng Furosemide hoặc Nitroglycerin nếu siêu âm tim phát hiện Chèn ép tim cấp (gây trụy mạch tức thì).',
      'Tránh lạm dụng thuốc giảm ho ức chế trung tâm quá mạnh ở ho máu sét đánh làm bít tắc cục máu đông đường thở.',
    ],
    tags: ['Phù phổi cấp', 'Ho ra máu', 'Tranexamic', 'Hô hấp'],
    pinned: false,
    isDefault: true,
    createdAt: DEFAULT_TS,
    updatedAt: DEFAULT_TS,
  },
  {
    id: 'med-default-gi-bleed',
    title: 'Xuất huyết tiêu hóa / Chảy máu u',
    category: 'ho-hap-chay-mau',
    summary: 'Nôn ra máu, tiêu phân đen/đỏ tươi, hoặc chảy máu từ khối u bề mặt / cổ tử cung / đầu cổ.',
    protocolSteps: [
      'Đánh giá nhanh huyết động (M, HA, mạch quay, tri giác), lập 2 đường truyền kim lớn (16–18G), hồi sức dịch tinh thể, định nhóm máu & dự trù hồng cầu lắng (ngưỡng truyền thường Hb <7 g/dL hoặc <8 g/dL nếu bệnh mạch vành/đang chảy ồ ạt).',
      'XHTH trên: PPI tĩnh mạch liều cao (Esomeprazole/Pantoprazole 80 mg bolus TM rồi 8 mg/h hoặc 40 mg mỗi 12h), cân nhắc Tranexamic acid nếu chảy máu u/đông máu, hội chẩn Nội soi tiêu hóa can thiệp.',
      'Chảy máu u ngoài / âm đạo: ép băng cầm máu tại chỗ (gạc tẩm Adrenaline pha loãng / Tranexamic / đặt mèche âm đạo), hội chẩn Xạ trị cầm máu hoặc Nút mạch.',
      'Kiểm tra ĐMCB (INR, aPTT, Tiểu cầu, Fibrinogen) và đảo ngược kháng đông nếu cần.',
    ],
    egfrNotes: 'Lưu ý hiệu chỉnh liều Tranexamic acid khi eGFR <30 mL/phút; thận trọng truyền quá nhiều dịch ở BN suy thận/suy tim.',
    contraindications: [
      'Ngưng ngay NSAIDs, Aspirin, Clopidogrel và thuốc kháng đông (Lovenox/DOAC/Warfarin) khi đang chảy máu hoạt động.',
      'KHÔNG đặt sonde dạ dày mù thô bạo ở bệnh nhân K thực quản hoặc nghi giãn vỡ tĩnh mạch thực quản.',
    ],
    tags: ['XHTH', 'Chảy máu u', 'PPI', 'Huyết học'],
    pinned: false,
    isDefault: true,
    createdAt: DEFAULT_TS,
    updatedAt: DEFAULT_TS,
  },
  {
    id: 'med-default-morphine-pain',
    title: 'Giảm đau / Morphine (Đau do Ung thư)',
    category: 'giam-dau',
    summary: 'Kiểm soát đau nền liên tục kết hợp liều cứu hộ (Breakthrough pain) theo bậc thang WHO.',
    protocolSteps: [
      'Bệnh nhân chưa dùng Opioid (Opioid-naive): khởi đầu thấp (VD: Morphine uống 5–10 mg mỗi 4h hoặc tiêm dưới da/TM 2–5 mg mỗi 4h), đánh giá lại sau 30–60 phút.',
      'Tính liều cứu hộ (Breakthrough): 1/10 đến 1/6 (hoặc tối đa 1/5 trong đau cấp nặng theo phác đồ khoa) tổng liều Morphine 24 giờ — dùng Tab Bảng tính nháp để ước tính nhanh.',
      'Quy đổi đường dùng tham khảo: Morphine uống : Tiêm dưới da/TM ≈ 3 : 1 (đối chiếu phác đồ khoa khi chuyển đổi).',
      'Bắt buộc kê kèm thuốc nhuận tràng dự phòng táo bón (Senna/Bisacodyl/Lactulose) và dự phòng buồn nôn vài ngày đầu.',
    ],
    egfrNotes:
      'CẢNH BÁO eGFR <30 mL/phút: Morphine tích tụ chất chuyển hóa M6G/M3G gây lơ mơ, giật cơ, suy hô hấp -> ưu tiên chuyển Fentanyl hoặc Hydromorphone liều thấp.',
    contraindications: [
      'Cẩn trọng suy hô hấp khi phối hợp Opioid với Benzodiazepine hoặc Gabapentinoid liều cao; luôn có sẵn Naloxone tại tủ trực.',
      'KHÔNG bẻ/nghiền viên Morphine phóng thích kéo dài (MST / SR) gây phóng thích ồ ạt quá liều.',
    ],
    tags: ['Morphine', 'Giảm đau', 'CSGN', 'Breakthrough'],
    pinned: true,
    isDefault: true,
    createdAt: DEFAULT_TS,
    updatedAt: DEFAULT_TS,
  },
  {
    id: 'med-default-antiemetics',
    title: 'Chống nôn trong Ung bướu (CINV & Tắc ruột)',
    category: 'chong-non',
    summary: 'Chọn đúng nhóm thuốc chống nôn theo cơ chế (hóa trị, tăng áp lực nội sọ, tắc ruột hay do Opioid).',
    protocolSteps: [
      'Nôn do hóa trị (CINV): Ondansetron 8 mg TM/uống (hoặc Palonosetron) + Dexamethasone 4–8 mg ± Olanzapine 2,5–5 mg tối (nếu nôn muộn/kháng trị).',
      'Nôn do liệt dạ dày / giảm nhu động (KHÔNG tắc ruột cơ học): Metoclopramide 10 mg TM chậm/uống mỗi 8h.',
      'Nôn do tắc ruột ác tính (MBO) không mổ được: Haloperidol 0,5–2 mg tiêm dưới da/TM + Dexamethasone + Buscopan/Octreotide giảm tiết dịch tiêu hóa.',
      'Nôn do tăng áp lực nội sọ / di căn não: ưu tiên Dexamethasone tĩnh mạch giảm phù não.',
    ],
    egfrNotes: 'Metoclopramide cần giảm 50% liều khi eGFR <40 mL/phút (nguy cơ hội chứng ngoại tháp/rối loạn trương lực cơ).',
    contraindications: [
      'CHỐNG CHỈ ĐỊNH TUYỆT ĐỐI Metoclopramide ở bệnh nhân tắc ruột cơ học hoàn toàn hoặc thủng/xuất huyết tiêu hóa (làm tăng co bóp gây đau dữ dội và vỡ ruột).',
      'Ondansetron & Haloperidol kéo dài khoảng QT — tránh phối hợp nhiều thuốc kéo dài QT khi K+ hoặc Mg2+ đang thấp.',
    ],
    tags: ['Chống nôn', 'Ondansetron', 'Metoclopramide', 'CINV'],
    pinned: false,
    isDefault: true,
    createdAt: DEFAULT_TS,
    updatedAt: DEFAULT_TS,
  },
  {
    id: 'med-default-antibiotics-egfr',
    title: 'Kháng sinh trực Nội & Chỉnh liều theo eGFR',
    category: 'khang-sinh',
    summary: 'Tóm tắt nhanh nhóm kháng sinh hay dùng trong đêm trực kèm mốc hiệu chỉnh chức năng thận.',
    protocolSteps: [
      'Cefepime (phủ Pseudomonas): eGFR ≥60: 2g q8h; eGFR 30–59: 2g q12h; eGFR 11–29: 2g q24h; <11: 1g q24h.',
      'Meropenem: eGFR >50: 1g q8h; eGFR 26–50: 1g q12h; eGFR 10–25: 500mg q12h; <10: 500mg q24h.',
      'Piperacillin-Tazobactam: eGFR >40: 4,5g q6h (hoặc q8h); eGFR 20–40: 2,25–3,375g q6h; <20: 2,25g q8h.',
      'Levofloxacin: eGFR ≥50: 750mg q24h; eGFR 20–49: 750mg q48h (lưu ý QTc và nguy cơ viêm/đứt gân khi dùng chung Corticoid).',
      'Vancomycin: liều nạp 20–25 mg/kg (nếu nặng), duy trì chỉnh theo eGFR & theo dõi nồng độ đáy (trough/AUC) để tránh độc thận.',
    ],
    egfrNotes:
      'Luôn tính lại eGFR / CrCl từ Creatinine mới nhất trước khi cho liều thứ 2 (liều đầu tiên ở sốc nhiễm khuẩn/sốt giảm BC hạt thường giữ nguyên liều nạp chuẩn!).',
    contraindications: [
      'Kiểm tra kỹ tiền sử dị ứng Beta-lactam / sốc phản vệ trước khi y lệnh Penicillin, Cephalosporin, Carbapenem.',
      'Phối hợp Vancomycin + Piperacillin-Tazobactam làm tăng rõ rệt nguy cơ tổn thương thận cấp (AKI) — cân nhắc đổi Pip-Tazo sang Cefepime/Meropenem nếu cần dùng kèm Vancomycin.',
    ],
    tags: ['Kháng sinh', 'eGFR', 'Cefepime', 'Meropenem', 'Vancomycin'],
    pinned: true,
    isDefault: true,
    createdAt: DEFAULT_TS,
    updatedAt: DEFAULT_TS,
  },
];
