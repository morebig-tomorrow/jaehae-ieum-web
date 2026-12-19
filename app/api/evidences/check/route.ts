import { api, ApiError } from "@/app/lib/api";
import { PHOTO_CHECK_GUIDE, type GuidedPhotoSubject } from "@/app/lib/photo-check";

export async function POST(request: Request) {
  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  const subject = form?.get("subject");
  const disasterEventId = Number(form?.get("disasterEventId"));
  if (!(file instanceof File) || !file.size ||
      !["image/jpeg", "image/png"].includes(file.type) || file.size > 10 * 1024 * 1024) {
    return Response.json({ status: "RETAKE", message: "JPEG 또는 PNG 사진을 10MB 이하로 골라 주세요." }, { status: 400 });
  }
  if (typeof subject !== "string" || !Object.hasOwn(PHOTO_CHECK_GUIDE, subject) ||
      !Number.isSafeInteger(disasterEventId) || disasterEventId < 1) {
    return Response.json({ status: "UNAVAILABLE", message: "촬영 대상과 재해 사건을 다시 확인해 주세요." }, { status: 400 });
  }

  try {
    return Response.json(await api.checkPhoto(file, subject as GuidedPhotoSubject, disasterEventId, request.signal));
  } catch (error) {
    return Response.json({
      status: "UNAVAILABLE",
      message: error instanceof ApiError ? error.message : "사진을 확인하지 못했어요. 다시 시도해 주세요.",
    }, { status: 502 });
  }
}
