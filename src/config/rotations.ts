export type RotationBlockId = 'ngoai' | 'noi' | 'xa';

export type RotationId =
  | 'ngoai-2'
  | 'ngoai-3'
  | 'ngoai-4'
  | 'ngoai-5'
  | 'ngoai-6'
  | 'ngoai-gan-long-nguc'
  | 'noi-1'
  | 'noi-2'
  | 'noi-4'
  | 'xa-1'
  | 'xa-2'
  | 'xa-3';

export type ConsultDepartmentId = RotationId | 'csgn';

export type DiseaseGroupId =
  | 'vu'
  | 'phoi'
  | 'tieu-hoa'
  | 'phu-khoa'
  | 'dau-co'
  | 'gan-mat-tuy'
  | 'nieu-phan-mem';

export interface RotationConfig {
  id: RotationId;
  name: string;
  shortName: string;
  block: RotationBlockId;
  blockLabel: string;
  focusSummary: string;
  defaultDiseaseGroups: DiseaseGroupId[];
  dataFile: string;
  accentClass: string;
}

export interface RotationBlock {
  id: RotationBlockId;
  label: string;
  shortLabel: string;
  badgeClass: string;
}

export interface DiseaseGroupConfig {
  id: DiseaseGroupId;
  label: string;
  shortLabel: string;
  keywords: string[];
}

export const ROTATION_BLOCKS: RotationBlock[] = [
  {
    id: 'ngoai',
    label: 'Khối Ngoại (6 khoa)',
    shortLabel: 'Khối Ngoại',
    badgeClass: 'bg-sky-500/15 text-sky-600 dark:text-sky-300 border-sky-500/30',
  },
  {
    id: 'noi',
    label: 'Khối Nội (3 khoa)',
    shortLabel: 'Khối Nội',
    badgeClass: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border-emerald-500/30',
  },
  {
    id: 'xa',
    label: 'Khối Xạ (3 khoa)',
    shortLabel: 'Khối Xạ',
    badgeClass: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
  },
];

export const ROTATIONS: RotationConfig[] = [
  // Khối Ngoại (6 khoa)
  {
    id: 'ngoai-2',
    name: 'Ngoại 2',
    shortName: 'Ngoại 2',
    block: 'ngoai',
    blockLabel: 'Khối Ngoại',
    focusSummary: 'Ngoại Tiêu hóa – Đại trực tràng – Dạ dày – HMNT',
    defaultDiseaseGroups: ['tieu-hoa'],
    dataFile: '/data/rotations/ngoai-2.json',
    accentClass: 'text-sky-500',
  },
  {
    id: 'ngoai-3',
    name: 'Ngoại 3',
    shortName: 'Ngoại 3',
    block: 'ngoai',
    blockLabel: 'Khối Ngoại',
    focusSummary: 'Ngoại Phụ khoa – Cổ tử cung – Buồng trứng – Nội mạc',
    defaultDiseaseGroups: ['phu-khoa'],
    dataFile: '/data/rotations/ngoai-3.json',
    accentClass: 'text-sky-500',
  },
  {
    id: 'ngoai-4',
    name: 'Ngoại 4',
    shortName: 'Ngoại 4',
    block: 'ngoai',
    blockLabel: 'Khối Ngoại',
    focusSummary: 'Ngoại Vú – Tuyến giáp – Phẫu thuật tạo hình',
    defaultDiseaseGroups: ['vu'],
    dataFile: '/data/rotations/ngoai-4.json',
    accentClass: 'text-sky-500',
  },
  {
    id: 'ngoai-5',
    name: 'Ngoại 5',
    shortName: 'Ngoại 5',
    block: 'ngoai',
    blockLabel: 'Khối Ngoại',
    focusSummary: 'Ngoại Đầu Cổ – Thanh quản – Hầu họng – Khai khí đạo',
    defaultDiseaseGroups: ['dau-co'],
    dataFile: '/data/rotations/ngoai-5.json',
    accentClass: 'text-sky-500',
  },
  {
    id: 'ngoai-6',
    name: 'Ngoại 6',
    shortName: 'Ngoại 6',
    block: 'ngoai',
    blockLabel: 'Khối Ngoại',
    focusSummary: 'Ngoại Niệu – Sarcoma Phần mềm – Xương – Mở thận ra da',
    defaultDiseaseGroups: ['nieu-phan-mem'],
    dataFile: '/data/rotations/ngoai-6.json',
    accentClass: 'text-sky-500',
  },
  {
    id: 'ngoai-gan-long-nguc',
    name: 'Ngoại Gan Lồng Ngực',
    shortName: 'Ngoại GLN',
    block: 'ngoai',
    blockLabel: 'Khối Ngoại',
    focusSummary: 'Gan Mật Tụy – Phổi – Trung thất – IPC / DLMP – Màng ngoài tim',
    defaultDiseaseGroups: ['gan-mat-tuy', 'phoi'],
    dataFile: '/data/rotations/ngoai-gan-long-nguc.json',
    accentClass: 'text-sky-500',
  },

  // Khối Nội (3 khoa)
  {
    id: 'noi-1',
    name: 'Nội 1',
    shortName: 'Nội 1',
    block: 'noi',
    blockLabel: 'Khối Nội',
    focusSummary: 'Nội Phổi – Vú – Đầu cổ – Cấp cứu ung bướu & Miễn dịch',
    defaultDiseaseGroups: ['phoi', 'vu'],
    dataFile: '/data/rotations/noi-1.json',
    accentClass: 'text-emerald-500',
  },
  {
    id: 'noi-2',
    name: 'Nội 2',
    shortName: 'Nội 2',
    block: 'noi',
    blockLabel: 'Khối Nội',
    focusSummary: 'Nội Tiêu hóa – Gan mật tụy – Thuốc nhắm trúng đích',
    defaultDiseaseGroups: ['tieu-hoa', 'gan-mat-tuy'],
    dataFile: '/data/rotations/noi-2.json',
    accentClass: 'text-emerald-500',
  },
  {
    id: 'noi-4',
    name: 'Nội 4',
    shortName: 'Nội 4',
    block: 'noi',
    blockLabel: 'Khối Nội',
    focusSummary: 'Nội Phụ khoa – Niệu – Phần mềm – Hóa trị toàn thân',
    defaultDiseaseGroups: ['phu-khoa', 'nieu-phan-mem'],
    dataFile: '/data/rotations/noi-4.json',
    accentClass: 'text-emerald-500',
  },

  // Khối Xạ (3 khoa)
  {
    id: 'xa-1',
    name: 'Xạ 1',
    shortName: 'Xạ 1',
    block: 'xa',
    blockLabel: 'Khối Xạ',
    focusSummary: 'Xạ trị Đầu Cổ – Phổi – Dinh dưỡng & Đường thở trước xạ',
    defaultDiseaseGroups: ['dau-co', 'phoi'],
    dataFile: '/data/rotations/xa-1.json',
    accentClass: 'text-amber-500',
  },
  {
    id: 'xa-2',
    name: 'Xạ 2',
    shortName: 'Xạ 2',
    block: 'xa',
    blockLabel: 'Khối Xạ',
    focusSummary: 'Xạ trị Phụ khoa – Xạ áp sát – Vùng chậu',
    defaultDiseaseGroups: ['phu-khoa'],
    dataFile: '/data/rotations/xa-2.json',
    accentClass: 'text-amber-500',
  },
  {
    id: 'xa-3',
    name: 'Xạ 3',
    shortName: 'Xạ 3',
    block: 'xa',
    blockLabel: 'Khối Xạ',
    focusSummary: 'Xạ trị Vú – Tiêu hóa – Xạ giảm nhẹ cấp cứu (tủy/chảy máu)',
    defaultDiseaseGroups: ['vu', 'tieu-hoa'],
    dataFile: '/data/rotations/xa-3.json',
    accentClass: 'text-amber-500',
  },
];

export interface ConsultDepartmentOption {
  id: ConsultDepartmentId;
  name: string;
  group: string;
}

export const CONSULT_DEPARTMENTS: ConsultDepartmentOption[] = [
  ...ROTATIONS.map((r) => ({
    id: r.id as ConsultDepartmentId,
    name: r.name,
    group: r.blockLabel,
  })),
  {
    id: 'csgn',
    name: 'CSGN (Chăm sóc giảm nhẹ)',
    group: 'Hỗ trợ & Giảm nhẹ',
  },
];

export const DISEASE_GROUPS: DiseaseGroupConfig[] = [
  {
    id: 'vu',
    label: 'Vú',
    shortLabel: 'Vú',
    keywords: ['vú', 'tuyến vú', 'her2', 'tamoxifen', 'mastectomy', 'breast'],
  },
  {
    id: 'phoi',
    label: 'Phổi',
    shortLabel: 'Phổi',
    keywords: [
      'phổi',
      'màng phổi',
      'tràn dịch màng phổi',
      'tdmp',
      'ipc',
      'dlmp',
      'phế quản',
      'trung thất',
      'màng ngoài tim',
      'nsclc',
      'sclc',
      'egfr',
    ],
  },
  {
    id: 'tieu-hoa',
    label: 'Tiêu hóa',
    shortLabel: 'Tiêu hóa',
    keywords: [
      'đại tràng',
      'trực tràng',
      'dạ dày',
      'thực quản',
      'tắc ruột',
      'rò ruột',
      'hmnt',
      'hậu môn nhân tạo',
      'môn vị',
      'vị tràng',
      'hỗng tràng',
      'bevacizumab',
      'folfox',
      'capox',
    ],
  },
  {
    id: 'phu-khoa',
    label: 'Phụ khoa',
    shortLabel: 'Phụ khoa',
    keywords: ['cổ tử cung', 'ctc', 'buồng trứng', 'nội mạc tử cung', 'âm đạo', 'âm hộ', 'tử cung'],
  },
  {
    id: 'dau-co',
    label: 'Đầu cổ',
    shortLabel: 'Đầu cổ',
    keywords: [
      'đầu cổ',
      'thanh quản',
      'hạ hầu',
      'khẩu hầu',
      'vòm hầu',
      'npc',
      'lưỡi',
      'sàn miệng',
      'tuyến giáp',
      'khai khí đạo',
      'khó thở thanh quản',
      'peg',
      'mở dạ dày',
    ],
  },
  {
    id: 'gan-mat-tuy',
    label: 'Gan mật tụy',
    shortLabel: 'Gan mật tụy',
    keywords: ['gan', 'hcc', 'đường mật', 'túi mật', 'tụy', 'đầu tụy', 'vàng da tắc mật', 'ptbd', 'ercp'],
  },
  {
    id: 'nieu-phan-mem',
    label: 'Niệu - Phần mềm',
    shortLabel: 'Niệu - PM',
    keywords: [
      'thận',
      'niệu quản',
      'bàng quang',
      'tiền liệt tuyến',
      'tinh hoàn',
      'pcn',
      'sonde jj',
      'mở thận ra da',
      'sarcoma',
      'phần mềm',
      'xương',
      'hắc tố',
    ],
  },
];

export const DEFAULT_ACTIVE_ROTATION: RotationId = 'ngoai-2';

export function getRotationById(id: string): RotationConfig {
  return ROTATIONS.find((r) => r.id === id) ?? ROTATIONS[0];
}

export function getConsultDepartmentLabel(id: ConsultDepartmentId): string {
  const found = CONSULT_DEPARTMENTS.find((d) => d.id === id);
  return found ? found.name : id;
}

export function getDiseaseGroupLabel(id: DiseaseGroupId): string {
  const found = DISEASE_GROUPS.find((g) => g.id === id);
  return found ? found.label : id;
}

export function inferDiseaseGroupFromText(text: string, fallback: DiseaseGroupId = 'tieu-hoa'): DiseaseGroupId {
  const lower = text.toLowerCase();
  let bestGroup: DiseaseGroupId = fallback;
  let bestScore = 0;

  for (const group of DISEASE_GROUPS) {
    let score = 0;
    for (const kw of group.keywords) {
      if (lower.includes(kw)) {
        score += kw.length > 4 ? 2 : 1;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestGroup = group.id;
    }
  }

  return bestGroup;
}
