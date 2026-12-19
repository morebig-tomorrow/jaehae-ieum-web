import type { PhotoAnalysis, PhotoSubject } from "./types";

export const PHOTO_CHECK_GUIDE = {
  CLOSE_UP: "상처나 파손 부위가 보이게 가까이 촬영해요.",
  WHOLE_TREE: "나무나 시설 전체가 나오도록 촬영해요.",
  FIELD_OVERVIEW: "밭 경계와 주변이 함께 보이게 촬영해요.",
  DAMAGE_ZONE: "피해 구역과 주변이 함께 나오도록 촬영해요.",
} as const satisfies Partial<Record<PhotoSubject, string>>;

export type GuidedPhotoSubject = keyof typeof PHOTO_CHECK_GUIDE;

const RETAKE_ISSUE_GUIDE: Record<PhotoAnalysis["issues"][number], string> = {
  FOCUS: "휴대폰을 고정하고 초점을 맞춘 뒤 다시 찍어 주세요.",
  BRIGHTNESS: "밝은 곳에서 그림자를 피해 다시 찍어 주세요.",
  SUBJECT_MISMATCH: "촬영 대상이 화면에 담기도록 다시 찍어 주세요.",
  COVERAGE: "촬영 대상 전체가 화면에 들어오도록 다시 찍어 주세요.",
};

/** AI가 보낸 안내를 먼저 쓰고, 없으면 첫 번째 문제에 맞춘 고정 문구를 쓴다. */
export function retakeMessage(photo: PhotoAnalysis) {
  return photo.message?.trim() || RETAKE_ISSUE_GUIDE[photo.issues?.[0] ?? "FOCUS"];
}
