import { disasterLabel } from "./labels";
import type { Disaster, PhotoSubject } from "./types";

export type DisasterFormConfig = {
  code: string;
  label: string;
  formTitle: string;
  summary: string;
  symptoms: readonly string[];
  photoDefaults: PhotoSubject[];
  photoGuide: string;
  voicePlaceholder: string;
  /** public/figma 아래 3D 아이콘 이름 */
  icon: string;
};

const DISASTER_FORMS: Record<string, DisasterFormConfig> = {
  HAIL: {
    code: "HAIL",
    icon: "3d-hail",
    label: "우박",
    formTitle: "우박 피해 신고서",
    summary: "과실 상처·파손·낙과·변색 중심으로 기록해요.",
    symptoms: ["과피 상처", "과실 파손", "낙과", "변색", "부패 의심", "가지 꺾임", "잎 손상"],
    photoDefaults: ["CLOSE_UP", "WHOLE_TREE", "FIELD_OVERVIEW"],
    photoGuide: "과실 가까이, 나무 전체, 밭 전경 순서로 남기면 우박 피해 범위를 확인하기 쉬워요.",
    voicePlaceholder: "예: 우박으로 감귤 껍질에 상처가 생기고 일부 떨어졌어요",
  },
  STRONG_WIND: {
    code: "STRONG_WIND",
    icon: "3d-wind",
    label: "강풍",
    formTitle: "강풍 피해 신고서",
    summary: "낙과·쓰러짐(도복)·가지 꺾임·시설 파손 중심으로 기록해요.",
    symptoms: ["낙과", "가지 꺾임", "쓰러짐(도복)", "비닐·지주 파손", "잎 손상", "과피 상처"],
    photoDefaults: ["DAMAGE_ZONE", "WHOLE_TREE", "FIELD_OVERVIEW"],
    photoGuide: "파손된 시설·지주, 떨어진 열매, 밭 전경 순서로 찍어 주세요.",
    voicePlaceholder: "예: 강풍에 감귤이 많이 떨어지고 방풍망과 가지가 부러졌어요",
  },
  FLOODING: {
    code: "FLOODING",
    icon: "3d-rain",
    label: "침수",
    formTitle: "침수 피해 신고서",
    summary: "침수 흔적·물 고임·뿌리 썩음·토사 유입 중심으로 기록해요.",
    symptoms: ["침수 흔적", "물 고임", "뿌리 썩음 의심", "토사 유입", "쓰러짐(도복)", "잎 변색·시듦"],
    photoDefaults: ["DAMAGE_ZONE", "FIELD_OVERVIEW", "CLOSE_UP"],
    photoGuide: "물이 찬 구역과 수위 흔적, 배수로, 밭 전경을 함께 찍어 주세요.",
    voicePlaceholder: "예: 밭 아래쪽이 물에 잠겨 흙이 밀려오고 잎이 시들고 있어요",
  },
  HEAVY_RAIN: {
    code: "HEAVY_RAIN",
    icon: "3d-rain",
    label: "집중호우",
    formTitle: "집중호우 피해 신고서",
    summary: "침수 흔적·물 고임·토사 유입·쓰러짐 중심으로 기록해요.",
    symptoms: ["침수 흔적", "물 고임", "토사 유입", "쓰러짐(도복)", "뿌리 썩음 의심", "잎 변색·시듦"],
    photoDefaults: ["DAMAGE_ZONE", "FIELD_OVERVIEW", "CLOSE_UP"],
    photoGuide: "침수 구역과 유실된 두둑, 밭 전경 순서로 안전하게 찍어 주세요.",
    voicePlaceholder: "예: 폭우로 배수로가 넘쳐 밭에 물이 고이고 토사가 흘러들었어요",
  },
  COLD_DAMAGE: {
    code: "COLD_DAMAGE",
    icon: "3d-cold",
    label: "냉해",
    formTitle: "냉해 피해 신고서",
    summary: "잎 마름·과실 언 피해·변색·고사 의심 중심으로 기록해요.",
    symptoms: ["잎 마름·갈변", "과실 언 피해", "변색", "낙과", "개화·착과 불량", "고사 의심"],
    photoDefaults: ["CLOSE_UP", "WHOLE_TREE", "FIELD_OVERVIEW"],
    photoGuide: "얼어 변색된 잎·과실 가까이와 나무 전체를 함께 찍어 주세요.",
    voicePlaceholder: "예: 한파 뒤에 감귤이 얼어 물러지고 잎이 갈색으로 말랐어요",
  },
};

export function getDisasterFormConfig(disasterType: string | null | undefined): DisasterFormConfig {
  if (disasterType && DISASTER_FORMS[disasterType]) {
    return DISASTER_FORMS[disasterType];
  }
  const label = disasterType ? disasterLabel(disasterType) : "농업재해";
  return {
    code: disasterType ?? "OTHER",
    icon: "3d-rain",
    label,
    formTitle: `${label} 피해 신고서`,
    summary: "관찰된 피해 증상과 추정 면적, 사진을 함께 기록해요.",
    symptoms: ["과피 상처", "낙과", "변색", "부패 의심", "가지 꺾임", "잎 손상"],
    photoDefaults: ["CLOSE_UP", "WHOLE_TREE", "FIELD_OVERVIEW"],
    photoGuide: "피해 부위 가까이, 나무 전체, 밭 전경 순서로 남기면 확인하기 쉬워요.",
    voicePlaceholder: "예: 피해로 열매와 잎이 상하고 일부 떨어졌어요",
  };
}

export type ReportingPeriodStatus = {
  isOpen: boolean;
  daysRemaining: number;
  badgeText: string;
};

/** KST 날짜(YYYY-MM-DD) 기준으로 재해 최초 신고기간 진행 여부와 D-day를 계산한다. */
export function getReportingPeriodStatus(
  disaster: Pick<Disaster, "reportingDeadline">,
  todayYmd: string,
): ReportingPeriodStatus {
  const deadlineYmd = disaster.reportingDeadline.slice(0, 10);
  const [ty, tm, td] = todayYmd.split("-").map(Number);
  const [dy, dm, dd] = deadlineYmd.split("-").map(Number);
  if (!ty || !tm || !td || !dy || !dm || !dd) {
    return { isOpen: true, daysRemaining: 0, badgeText: "신고 가능" };
  }
  const todayUtc = Date.UTC(ty, tm - 1, td);
  const deadlineUtc = Date.UTC(dy, dm - 1, dd);
  const daysRemaining = Math.round((deadlineUtc - todayUtc) / 86_400_000);

  if (daysRemaining > 0) {
    return { isOpen: true, daysRemaining, badgeText: `D-${daysRemaining}` };
  }
  if (daysRemaining === 0) {
    return { isOpen: true, daysRemaining: 0, badgeText: "오늘 마감" };
  }
  return { isOpen: false, daysRemaining, badgeText: "신고 마감" };
}
