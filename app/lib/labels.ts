import type { Checkpoint, PhotoSubject, ReportStatus } from "./types";

export const STATUS_LABEL: Record<ReportStatus, string> = {
  DRAFT: "작성 중",
  SUBMITTED: "접수됨",
  ASSIGNED: "조사팀 배정",
  IN_PROGRESS: "현장조사 중",
  INSPECTED: "조사 완료",
  CONFIRMED: "담당자 확인",
};

export const SUBJECT_LABEL: Record<PhotoSubject, string> = {
  CLOSE_UP: "피해 부위 근접",
  WHOLE_TREE: "나무 전체",
  FIELD_OVERVIEW: "농지 전경",
  DAMAGE_ZONE: "피해 구역",
  OTHER: "기타",
  UNKNOWN: "대상 미선택",
};

/** 사진을 고를 때 보여줄 순서 */
export const SUBJECT_OPTIONS: PhotoSubject[] = [
  "CLOSE_UP",
  "FIELD_OVERVIEW",
  "WHOLE_TREE",
  "DAMAGE_ZONE",
  "OTHER",
];

export const FIELD_LABEL: Record<string, string> = {
  location: "농지 위치",
  region: "권역(읍면동)",
  cropType: "작물",
  cultivationAreaM2: "경작 면적",
  initialDamageAreaM2: "피해 면적",
  observedAt: "피해를 본 날짜",
};

export const CHECKPOINT_LABEL: Record<Checkpoint["state"], string> = {
  UPCOMING: "예정",
  DUE: "확인 필요",
  RECORDED: "기록 완료",
};

export const COMPARABILITY_LABEL = {
  SAME: "같은 대상을 찍은 사진끼리 비교했습니다",
  DIFFERENT: "다른 대상을 찍은 사진이라 비교하지 않았습니다",
  UNKNOWN: "사진만으로는 비교할 수 없습니다",
} as const;

export const CERTAINTY_LABEL = { OBSERVED: "관찰됨", SUSPECTED: "의심" } as const;

/** 시연 사례(제주 감귤 우박)에 맞춘 증상 선택지 */
export const SYMPTOM_OPTIONS = ["과피 상처", "낙과", "변색", "부패 의심", "가지 꺾임", "잎 손상"];

/** 제주 읍면 권역. 직접 입력도 받는다. */
export const REGION_OPTIONS = [
  "남원읍",
  "표선면",
  "성산읍",
  "안덕면",
  "대정읍",
  "한경면",
  "한림읍",
  "애월읍",
  "조천읍",
  "구좌읍",
  "서귀포시 동지역",
  "제주시 동지역",
];

const DISASTER_LABEL: Record<string, string> = {
  HAIL: "우박",
  FLOODING: "침수",
  COLD_DAMAGE: "냉해",
  STRONG_WIND: "강풍",
  HEAVY_RAIN: "집중호우",
};

export function disasterLabel(code: string) {
  return DISASTER_LABEL[code] ?? "농업재해";
}
