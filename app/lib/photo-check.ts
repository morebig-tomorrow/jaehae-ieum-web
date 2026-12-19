import type { PhotoSubject } from "./types";

export const PHOTO_CHECK_GUIDE = {
  CLOSE_UP: "상처나 파손 부위가 보이게 가까이 촬영해요.",
  WHOLE_TREE: "나무나 시설 전체가 나오도록 촬영해요.",
  FIELD_OVERVIEW: "밭 경계와 주변이 함께 보이게 촬영해요.",
  DAMAGE_ZONE: "피해 구역과 주변이 함께 나오도록 촬영해요.",
} as const satisfies Partial<Record<PhotoSubject, string>>;

export type GuidedPhotoSubject = keyof typeof PHOTO_CHECK_GUIDE;

export type PhotoCheck = {
  status: "SUITABLE" | "RETAKE" | "UNAVAILABLE";
  message: string;
};
