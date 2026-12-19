"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";

import { SUBJECT_LABEL } from "../lib/labels";
import { PHOTO_CHECK_GUIDE, type GuidedPhotoSubject, type PhotoCheck } from "../lib/photo-check";
import { FigmaIcon } from "../ui/figma-icon";

type PhotoProgress = { stage: "upload"; percent: number | null } | { stage: "analysis" };

export type SelectedPhoto = { file: File; revision: string; subject: GuidedPhotoSubject };

const CHECK_LABEL = {
  SUITABLE: "촬영 적합",
  RETAKE: "다시 촬영 권장",
  UNAVAILABLE: "확인하지 못함",
} as const;

export function CameraGuideView({
  subject,
  disasterEventId,
  disabled,
  onPhoto,
  onChecking,
  onStatusChange,
}: {
  subject: GuidedPhotoSubject;
  disasterEventId: number;
  disabled: boolean;
  onPhoto: (photo: SelectedPhoto | null) => void;
  onChecking: (checking: boolean) => void;
  onStatusChange?: (status: PhotoCheck["status"] | null) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const requestRef = useRef<XMLHttpRequest | null>(null);
  const previewRef = useRef<string | null>(null);
  const photoRef = useRef<SelectedPhoto | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [result, setResult] = useState<PhotoCheck | null>(null);
  const [progress, setProgress] = useState<PhotoProgress | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const label = SUBJECT_LABEL[subject];

  useEffect(() => {
    return () => {
      const request = requestRef.current;
      requestRef.current = null;
      request?.abort();
      if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    };
  }, []);

  function openPicker(camera: boolean) {
    const input = inputRef.current;
    if (!input || disabled) return;
    if (camera) input.setAttribute("capture", "environment");
    else input.removeAttribute("capture");
    input.click();
  }

  function checkPhoto(photo: SelectedPhoto) {
    const previous = requestRef.current;
    const request = new XMLHttpRequest();
    requestRef.current = request;
    previous?.abort();
    setProgress({ stage: "upload", percent: null });
    onChecking(true);
    setResult(null);
    onStatusChange?.(null);

    const form = new FormData();
    form.set("file", photo.file);
    form.set("subject", photo.subject);
    form.set("disasterEventId", String(disasterEventId));

    function finish(next: PhotoCheck) {
      if (requestRef.current !== request) return;
      requestRef.current = null;
      setProgress(null);
      onChecking(false);
      setResult(next);
      onStatusChange?.(next.status);
    }

    request.upload.onprogress = (event) => {
      if (requestRef.current === request && event.lengthComputable && event.total > 0) {
        setProgress({ stage: "upload", percent: Math.round((event.loaded / event.total) * 100) });
      }
    };
    request.upload.onload = () => {
      if (requestRef.current === request) setProgress({ stage: "analysis" });
    };
    request.open("POST", "/api/evidences/check");
    request.responseType = "json";
    request.timeout = 60_000;
    request.onload = () => {
      const response = request.response as PhotoCheck | null;
      if (response && Object.hasOwn(CHECK_LABEL, response.status) && typeof response.message === "string") {
        finish(response);
      } else {
        fail();
      }
    };
    function fail() {
      finish({
        status: "UNAVAILABLE",
        message: "사진을 확인하지 못했어요. 다시 확인하거나 현재 사진으로 진행할 수 있어요.",
      });
    }
    request.onerror = fail;
    request.ontimeout = fail;
    request.send(form);
  }

  function removePhoto() {
    const controller = requestRef.current;
    requestRef.current = null;
    controller?.abort();
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    previewRef.current = null;
    photoRef.current = null;
    onPhoto(null);
    onChecking(false);
    onStatusChange?.(null);
    setPreview(null);
    setProgress(null);
    setResult(null);
    setFileError(null);
  }

  function selectPhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;
    if (!["image/jpeg", "image/png"].includes(file.type) || file.size === 0 || file.size > 10 * 1024 * 1024) {
      setFileError("JPEG 또는 PNG 사진을 10MB 이하로 골라 주세요.");
      return;
    }
    setFileError(null);
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    previewRef.current = URL.createObjectURL(file);
    setPreview(previewRef.current);
    const revision = Array.from(crypto.getRandomValues(new Uint8Array(16)), (value) =>
      value.toString(16).padStart(2, "0"),
    ).join("");
    const photo = { file, revision, subject };
    photoRef.current = photo;
    onPhoto(photo);
    checkPhoto(photo);
  }

  const previewToneClass =
    progress != null
      ? "checking"
      : result?.status === "SUITABLE"
        ? "suitable"
        : result?.status === "RETAKE"
          ? "retake"
          : result?.status === "UNAVAILABLE"
            ? "unavailable"
            : "";

  const headerChip = progress
    ? {
        text: progress.stage === "upload" ? "전송 중" : "AI 확인 중",
        cls: "bg-[#ecf2fe] text-[#0b50d0]",
      }
    : result?.status === "SUITABLE"
      ? { text: "✓ 촬영 적합", cls: "bg-[#edfaf6] text-[#075445]" }
      : result?.status === "RETAKE"
        ? { text: "재촬영 권장", cls: "bg-[#fff3d8] text-[#715100]" }
        : result?.status === "UNAVAILABLE"
          ? { text: "확인 불가", cls: "bg-[#f3f4f5] text-[#555d6d]" }
          : null;

  return (
    <article
      aria-label={label}
      className="flex min-w-0 flex-col gap-2.5 rounded-xl border border-[#dee2e6] bg-white p-[13px]"
    >
      <div className="grid gap-2">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-[17px] font-bold text-[#20252b]">{label}</h3>
          {headerChip && (
            <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${headerChip.cls}`}>
              {headerChip.text}
            </span>
          )}
        </div>
        {!headerChip && <p className="text-[13px] font-bold text-[#4d5661]">사진 대기</p>}
        <p className="text-[14px] leading-snug text-[#4d5661]">{PHOTO_CHECK_GUIDE[subject]}</p>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png"
        hidden
        onChange={selectPhoto}
        aria-label={`${label} 사진 파일`}
        disabled={disabled}
      />

      {preview ? (
        <div className={`photo-check-preview ${previewToneClass}`} aria-busy={progress != null}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={preview} alt={`${label}에 올린 사진`} />

          {!progress && !disabled && (
            <button
              type="button"
              onClick={removePhoto}
              aria-label={`${label} 사진 빼기`}
              className="photo-check-remove"
              title="사진 빼기"
            >
              <FigmaIcon name="remove" size={16} />
            </button>
          )}

          {progress && (
            <div className={`photo-check-overlay ${progress.stage}`} aria-hidden="true">
              <div className="photo-check-focus">
                {progress.stage === "analysis" && <span className="photo-check-beam" />}
              </div>
              <div className="photo-check-indicator">
                <FigmaIcon name="2d-ai-scan" size={22} />
                {progress.stage === "upload"
                  ? progress.percent == null
                    ? "사진 보내는 중"
                    : `사진 보내는 중 ${progress.percent}%`
                  : "AI 사진 확인 중"}
              </div>
              {progress.stage === "upload" && (
                <div className="photo-check-upload-bar">
                  <span style={{ width: progress.percent == null ? "12%" : `${progress.percent}%` }} />
                </div>
              )}
            </div>
          )}

          {!progress && result && (
            <div className="photo-check-result-overlay">
              <span className={`photo-check-status-pill ${result.status.toLowerCase()}`}>
                {result.status === "SUITABLE" && (
                  <FigmaIcon name="icon-check-green" size={14} />
                )}
                {result.status === "RETAKE" && (
                  <FigmaIcon name="icon-warning-amber" size={14} />
                )}
                {CHECK_LABEL[result.status]}
              </span>
            </div>
          )}
        </div>
      ) : (
        <button
          type="button"
          disabled={disabled}
          onClick={() => openPicker(false)}
          className="photo-check-empty"
          aria-label={`${label} 사진 올리기`}
        >
          사진 올리기
        </button>
      )}

      {fileError && (
        <p role="alert" className="text-[12.5px] font-medium text-red-700">
          {fileError}
        </p>
      )}

      {/* AI 확인 결과 상세 안내 */}
      <div role="status" aria-live="polite" aria-atomic="true" className="empty:sr-only">
        {progress && (
          <p className="text-[12.5px] font-medium text-[#0b50d0]">
            {progress.stage === "upload"
              ? `${label} 사진을 안전하게 올리고 있어요...`
              : `AI가 ${label} 사진의 초점·밝기·대상을 확인하고 있어요...`}
          </p>
        )}
        {!progress && result && (
          <div
            className={`rounded-xl px-3 py-2.5 text-[12.5px] leading-relaxed ${
              result.status === "SUITABLE"
                ? "bg-[#edfaf6] text-[#075445]"
                : result.status === "RETAKE"
                  ? "bg-[#fff7de] text-[#4f3e1f]"
                  : "bg-[#f3f4f5] text-[#4d5a69]"
            }`}
          >
            <p>{result.message}</p>
            {result.status === "UNAVAILABLE" && preview && (
              <button
                type="button"
                disabled={disabled}
                onClick={() => {
                  if (photoRef.current) void checkPhoto(photoRef.current);
                }}
                className="mt-1.5 cursor-pointer text-[12px] font-bold text-[#0b50d0] underline"
              >
                AI 사진 다시 확인하기
              </button>
            )}
          </div>
        )}
      </div>

      {/* Figma 240:382 / 250:1552 보조 액션 버튼 */}
      <div className="mt-auto grid grid-cols-2 gap-2">
        <button
          type="button"
          disabled={disabled}
          className="photo-slot-btn"
          onClick={() => openPicker(true)}
        >
          {preview ? "다시 촬영" : "촬영하기"}
        </button>
        <button
          type="button"
          disabled={disabled}
          className="photo-slot-btn"
          onClick={() => openPicker(false)}
        >
          {preview ? "사진 교체" : "앨범 선택"}
        </button>
      </div>
    </article>
  );
}
