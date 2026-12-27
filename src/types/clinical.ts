import type { ConsultDepartmentId, DiseaseGroupId, RotationId } from '@/config/rotations';

export type PatientGender = 'Nam' | 'Nữ' | 'Không rõ';

export type ReadinessStatus = 'Đủ' | 'Thiếu' | 'Đang bổ sung';

/**
 * RAM-only patient identifiers.
 * STRICT RULE: Never persist to localStorage, IndexedDB, or Firebase Firestore.
 */
export interface EphemeralPatientPII {
  fullName: string;
  birthYear: string;
  gender: PatientGender;
  patientId: string;
}

export type XntpItemId =
  | 'tpttbm'
  | 'ast-alt'
  | 'creatinine'
  | 'dong-mau'
  | 'viem-gan-hiv'
  | 'xq-ct-nguc'
  | 'ecg'
  | 'abo-rh';

export type SurgeryConsentStatus = 'Đã tư vấn & đồng ý' | 'Chưa / Đang tư vấn';

export interface ClinicalReportDraft {
  consultDepartment: ConsultDepartmentId;
  templateId: string;
  diseaseGroup: DiseaseGroupId;
  diagnosis: string; // CĐ
  pathology: string; // GPB
  priorTreatment: string; // ĐT
  currentStatus: string; // Hiện/Khám (Sinh hiệu, khám lâm sàng)
  lastMealTime: string; // Ăn bữa cuối (tách riêng, VD: 08:00 hoặc 8h)
  paraclinical: string; // CLS (CT/Nội soi/Siêu âm)
  xntpChecklist: Record<XntpItemId, boolean>;
  ckbcnkStatus: 'Đủ' | 'Đang bổ sung';
  ckbcnkDetail: string;
  surgeryConsent: SurgeryConsentStatus;
  proposal: string; // Đề xuất / Mời thủ thuật / Xin định hướng
  personalLesson: string; // Ghi chú bài học riêng (không xuất vào tin Viber)
}

/**
 * Strictly anonymized clinical case record persisted across devices for 3 years.
 * Structurally excludes fullName, birthYear, patientId, and roomNumber.
 */
export interface AnonymizedCaseRecord {
  id: string;
  createdAt: string; // ISO string
  source: 'compose' | 'viber-paste' | 'seed';
  rotationId: RotationId; // Khoa đang luân chuyển lúc ghi nhận
  consultDepartment: ConsultDepartmentId; // Khoa mời
  diseaseGroup: DiseaseGroupId;
  procedureTemplate: string;
  gender: PatientGender;
  estimatedAge: string; // Ví dụ: "~62 tuổi" hoặc "Không rõ"
  diagnosis: string; // CĐ
  pathology: string; // GPB
  priorTreatment: string; // ĐT
  currentStatus: string; // Hiện tại
  paraclinical: string; // CLS
  xntpSummary: string;
  ckbcnkSummary: string;
  managementDirection: string; // Đề xuất / Hướng xử trí thực tế của BS trực
  personalLesson: string; // Bài học rút ra của tôi
  tags: string[];
  linkedCardId?: string;
}

/**
 * JSON-safe serialized ts-fsrs Card state.
 */
export interface SerializedFsrsCard {
  due: string; // ISO date string
  stability: number;
  difficulty: number;
  elapsed_days: number;
  scheduled_days: number;
  reps: number;
  lapses: number;
  state: number; // ts-fsrs State enum (0=New, 1=Learning, 2=Review, 3=Relearning)
  learning_steps?: number;
  last_review?: string; // ISO date string
}

export interface OralExamCard {
  id: string;
  rotation_id: RotationId;
  disease_group: DiseaseGroupId;
  guideline_ref: string;
  case_vignette: string;
  question: string;
  rubric_must_have: string[];
  red_flags: string[];
  source_case_id?: string;
  isSeed?: boolean;
  createdAt: string;
  updatedAt: string;
  fsrs: SerializedFsrsCard;
}

export interface RotationSeedFile {
  rotation_id: RotationId;
  rotation_name: string;
  block: 'ngoai' | 'noi' | 'xa';
  clinical_pearl: string;
  common_procedures: string[];
  sample_questions: Array<{
    id: string;
    rotation_id: RotationId;
    disease_group: DiseaseGroupId;
    guideline_ref: string;
    case_vignette: string;
    question: string;
    rubric_must_have: string[];
    red_flags: string[];
  }>;
  sample_cases?: AnonymizedCaseRecord[];
}

export interface UserPreferences {
  activeRotationId: RotationId;
  theme: 'dark' | 'light';
  updatedAt: string;
}

export type MedCardCategory =
  | 'cap-cuu-noi'
  | 'dien-giai'
  | 'ho-hap-chay-mau'
  | 'giam-dau'
  | 'chong-non'
  | 'khang-sinh'
  | 'khac';

export interface InternalMedCard {
  id: string;
  title: string;
  category: MedCardCategory;
  summary: string;
  protocolSteps: string[];
  egfrNotes: string;
  contraindications: string[];
  tags: string[];
  pinned: boolean;
  isDefault?: boolean;
  createdAt: string;
  updatedAt: string;
}

