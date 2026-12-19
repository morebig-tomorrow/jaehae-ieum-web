/**
 * 백엔드 응답 타입. 백엔드 저장소 ARCHITECTURE.md의 데이터 계약과 AI 계약 v0.2를 따른다.
 * 서버와 클라이언트 컴포넌트가 함께 쓰므로 server-only를 붙이지 않는다.
 */

export type ReportStatus =
  | "DRAFT"
  | "SUBMITTED"
  | "ASSIGNED"
  | "IN_PROGRESS"
  | "INSPECTED"
  | "CONFIRMED";

export type PhotoSubject =
  | "CLOSE_UP"
  | "WHOLE_TREE"
  | "FIELD_OVERVIEW"
  | "DAMAGE_ZONE"
  | "OTHER"
  | "UNKNOWN";

export type Clock = { now: string; today: string };

export type Disaster = {
  id: number;
  disasterType: string;
  name: string;
  occurredAt: string;
  reportingDeadline: string;
};

export type DamageQuantity = { value: number | null; unit: string | null };

export type DamageItem = {
  itemNo: number;
  facilityName: string;
  totalAreaM2: number | null;
  reportedQuantity: DamageQuantity | null;
};

export type ItemEstimate = { itemNo: number; reportedQuantity: DamageQuantity };

export type Report = {
  id: number;
  reportNumber: string | null;
  disasterEventId: number;
  farmerId: string;
  location: string | null;
  region: string | null;
  cropType: string | null;
  cultivationAreaM2: number | null;
  initialDamageAreaM2: number | null;
  damageItems?: DamageItem[];
  reportedAt: string | null;
  status: ReportStatus;
  monitoringStatus: string;
  supplementUnavailableReason: string | null;
  createdAt: string;
};

export type Evidence = {
  id: number;
  observationId: number | null;
  url: string;
  originalFilename: string | null;
  contentType: string;
  capturedAt: string | null;
  uploadedAt: string;
  source: "FARMER" | "INSPECTOR";
  subject: PhotoSubject;
  damageItemNo?: number | null;
};

export type Observation = {
  id: number;
  reportId: number;
  observationType: "INITIAL" | "FOLLOW_UP";
  observedAt: string | null;
  submittedAt: string | null;
  description: string | null;
  symptoms: string[];
  estimatedDamageAreaM2: number | null;
  itemEstimates?: ItemEstimate[];
  afterDeadline: boolean;
  evidences: Evidence[];
};

/** AI 결과의 관찰 현상. 사진에서 보이는 것만 담는다. */
export type Finding = {
  phenomenon: string;
  damage_item_no?: number | null;
  description?: string;
  certainty?: "OBSERVED" | "SUSPECTED";
  source?: "AI_PHOTO" | "FARMER_REPORT" | "INSPECTOR";
  evidence_ids?: string[];
};

type Quality = "GOOD" | "POOR" | "UNKNOWN";

/** 신고 검토(v0.9)의 사진 한 장 분석 결과. */
export type PhotoAnalysis = {
  evidence_id: string;
  subject: PhotoSubject;
  subject_match: "MATCH" | "MISMATCH" | "UNKNOWN";
  crop_identifiable: Quality;
  focus: Quality;
  brightness: Quality;
  coverage: Quality;
  status: "SUITABLE" | "RETAKE";
  issues: ("FOCUS" | "BRIGHTNESS" | "SUBJECT_MISMATCH" | "COVERAGE")[];
  message: string | null;
  findings: Finding[];
  reused: boolean;
};

export type ReviewResult = {
  /** v0.9 이전에 저장한 검토 결과에는 없다. */
  photos?: PhotoAnalysis[];
  observed_damage?: Finding[];
  consistency?: { status?: string; explanation?: string; evidence_ids?: string[] };
  satisfied_evidence?: { type: PhotoSubject; label: string; evidence_ids?: string[]; damage_item_no?: number | null }[];
  missing_evidence?: { type: PhotoSubject; label: string; reason?: string; damage_item_no?: number | null }[];
  guidance?: { target: PhotoSubject; instruction: string; damage_item_no?: number | null }[];
  farmer_message?: string;
  review_items?: { item: string; reason?: string; evidence_ids?: string[]; damage_item_no?: number | null }[];
};

export type TemporalResult = {
  current_observation_id?: string;
  compared_observation_ids?: string[];
  new_observations?: Finding[];
  persistent_observations?: Finding[];
  comparability?: "SAME" | "DIFFERENT" | "UNKNOWN";
  comparability_reason?: string;
  uncertainty?: string[];
  supplement_recommended?: boolean;
  supplement_reason?: string;
  area_changes?: {
    damage_item_no: number;
    facility_name: string | null;
    before: DamageQuantity | null;
    after: DamageQuantity | null;
    increased: boolean | null;
  }[];
  area_change?: {
    before_m2: number | null;
    after_m2: number | null;
    source?: string;
    is_official?: boolean;
  };
};

export type Analysis = {
  id: number;
  reportId: number;
  observationId: number;
  agentType: "REVIEW" | "TEMPORAL" | "PLAN" | "DOCUMENT" | "MONITOR";
  status: "PENDING" | "PROCESSING" | "COMPLETED" | "FAILED";
  source: "LIVE" | null;
  nextAction: string | null;
  result: ReviewResult | TemporalResult | null;
  errorMessage: string | null;
  evidenceIds: number[];
  comparedObservationIds: number[];
  createdAt: string;
  completedAt: string | null;
};

export type ReportDetail = {
  report: Report;
  initialObservation: Observation;
  latestReview: Analysis | null;
  missingFields: string[];
};

export type Checkpoint = {
  dayNumber: number;
  dueDate: string;
  tasks: string;
  state: "UPCOMING" | "DUE" | "RECORDED";
  observationId: number | null;
};

export type Timeline = {
  report: Report;
  today: string;
  entries: { observation: Observation; analyses: Analysis[] }[];
  checkpoints: Checkpoint[];
};

/** Server Action이 폼에 돌려주는 상태 */
export type FormState = {
  error?: string;
  values?: Record<string, string>;
} | undefined;

/** 농지 제공처의 응답을 신고 화면에서 쓰는 값으로 변환한 형식. 면적 단위는 제곱미터다. */
export type Farmland = {
  id: string;
  name: string;
  address: string;
  region: string;
  cropType: string;
  cultivationAreaM2: number | null;
};

export type FarmlandDirectory = {
  source: "demo" | "public-mydata";
  parcels: readonly Farmland[];
};

export type Supplement = {
  id: number;
  reportId: number;
  observationId: number;
  analysisId: number | null;
  reviewStatus: "PENDING" | "ACCEPTED" | "DEFERRED" | "NEEDS_REVIEW";
  document?: {
    aiSource?: string;
    aiOpinion?: { change_summary?: string; recommendation?: string; disclaimer?: string };
  } | null;
  createdAt: string;
  reviewedAt: string | null;
};

export type InspectionPlan = {
  estimatedMinutes: number;
  changeRequired: boolean;
  afterDeadlineEvidence: boolean;
  reviewRequiredAfterInspection: boolean;
  source: string | null;
  plan?: {
    checklist?: {
      item_id: string;
      label: string;
      input_type: string;
      reason?: string;
      damage_item_no?: number | null;
    }[];
    priority_reasons?: { description: string }[];
  } | null;
};

export type InspectionChecklistResult = {
  itemId: string;
  label: string;
  value: "MATCH" | "MISMATCH" | "CONFIRMED" | "NOT_CONFIRMED" | "NOT_APPLICABLE" | "UNABLE_TO_CONFIRM" | null;
  measuredValue?: number | null;
  measuredUnit?: string | null;
  damageItemNo?: number | null;
  memo?: string;
};

export type InspectionInput = {
  inspectorName: string;
  checklistResults: InspectionChecklistResult[];
  inspectedDamageAreaM2: number | null;
  relevanceNote: string;
  itemResults: { damageItemNo: number; inspectedQuantity: DamageQuantity | null; evidenceIds: number[] }[];
};

/** 표본 나무 한 그루의 낙과·착과 사진 카운트. suggestion은 AI 제안값이고 confirmed가 조사자 확정값이다. */
export type FruitCount = {
  id: number;
  zoneNo: number;
  treeNo: number;
  damageItemNo: number | null;
  frontEvidenceId: number;
  backEvidenceId: number;
  groundEvidenceId: number;
  status: Analysis["status"];
  nextAction: "CONFIRM_MEASUREMENT" | "RETAKE_PHOTOS" | "MANUAL_INPUT" | null;
  suggestion: {
    fallen_count: number | null;
    attached_count: number | null;
    photos?: { evidence_id: string; status?: string; message?: string | null }[];
  } | null;
  confirmed: { fallenCount: number; attachedCount: number } | null;
};

export type InspectionDocument = {
  id: number;
  version: number;
  confirmedAt: string | null;
  content: {
    inspection?: {
      inspectedDamageAreaM2: number | null;
      itemResults?: InspectionInput["itemResults"];
      evidenceIds?: number[];
    };
    farmerEstimates?: { estimatedDamageAreaM2: number | null; observedAt?: string }[];
    opinion?: { text: string; evidence_ids?: string[] }[];
    officerOpinion?: string[];
    unconfirmedItems?: { item_id?: string; label: string; damage_item_no?: number | null; reason?: string }[];
    aiSource?: string;
  };
};

export type Team = { id: number; name: string; availableMinutes: number; permittedRegions: string[] };

export type AllocationVisit = {
  reportId: number;
  teamId: number;
  estimatedMinutes: number;
  visitOrder: number;
  changeObservationId: number | null;
  afterDeadline: boolean;
};

export type Allocation = {
  id: number;
  status: "PROPOSED" | "CONFIRMED";
  scheduledDate: string;
  assignments: AllocationVisit[];
  unassignedReportIds: number[];
};

export type FruitCountRecord = {
  id: number;
  reportId: number;
  damageItemNo: number | null;
  zoneNo: number;
  treeNo: number;
  growthStage: string | null;
  frontEvidenceId: number;
  backEvidenceId: number;
  groundEvidenceId: number;
  status: "COMPLETED" | "FAILED" | "PENDING";
  nextAction: string | null;
  suggestion: {
    fallen_count?: number | null;
    attached_count?: number | null;
    fallen_rate_percent?: number | null;
    confidence?: string | null;
    notes?: string | null;
  } | null;
  source: string | null;
  errorMessage: string | null;
  confirmed: {
    fallenCount: number;
    attachedCount: number;
    fallenRate: number | null;
    confirmedAt: string;
  } | null;
  createdAt: string;
};
