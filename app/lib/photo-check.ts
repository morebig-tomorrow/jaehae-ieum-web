import type { PhotoSubject } from "./types";

export const PHOTO_CHECK_GUIDE = {
  CLOSE_UP: "흔적이 보이는 잎, 열매 또는 파손 부위를 가까이에서 찍어 주세요.",
  WHOLE_TREE: "한 걸음 물러나 나무나 시설의 전체 모습이 나오게 찍어 주세요.",
  FIELD_OVERVIEW: "안전한 위치에서 밭의 경계와 전체 모습이 보이게 넓게 찍어 주세요.",
  DAMAGE_ZONE: "피해가 있는 구역과 바로 주변이 함께 나오게 찍어 주세요.",
} as const satisfies Partial<Record<PhotoSubject, string>>;

export type GuidedPhotoSubject = keyof typeof PHOTO_CHECK_GUIDE;

export type PhotoCheck = {
  status: "SUITABLE" | "RETAKE" | "UNAVAILABLE";
  message: string;
};
