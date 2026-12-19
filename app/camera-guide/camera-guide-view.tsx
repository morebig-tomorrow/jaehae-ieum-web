"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";

import { SUBJECT_LABEL } from "../lib/labels";
import { PHOTO_CHECK_GUIDE, type GuidedPhotoSubject, type PhotoCheck } from "../lib/photo-check";
import { Badge } from "../ui/parts";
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
}: {
  subject: GuidedPhotoSubject;
  disasterEventId: number;
  disabled: boolean;
  onPhoto: (photo: SelectedPhoto | null) => void;
  onChecking: (checking: boolean) => void;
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
    if (!input) return;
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
    }

    request.upload.onprogress = (event) => {
      if (requestRef.current === request && event.lengthComputable && event.total > 0) {
        setProgress({ stage: "upload", percent: Math.round(event.loaded / event.total * 100) });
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
      finish({ status: "UNAVAILABLE", message: "사진을 확인하지 못했어요. 다시 확인하거나 현재 사진으로 진행할 수 있어요." });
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
    const revision = Array.from(crypto.getRandomValues(new Uint8Array(16)), (value) => value.toString(16).padStart(2, "0")).join("");
    const photo = { file, revision, subject };
    photoRef.current = photo;
    onPhoto(photo);
    checkPhoto(photo);
  }

  return (
    <article aria-label={label} className="flex min-w-0 flex-col gap-3 rounded-2xl border border-[var(--line)] bg-white p-4">
      <div>
        <h3 className="font-bold text-[var(--foreground)]">{label}</h3>
        <p className="support-text">{PHOTO_CHECK_GUIDE[subject]}</p>
      </div>
      <input ref={inputRef} type="file" accept="image/jpeg,image/png" hidden onChange={selectPhoto}
        aria-label={`${label} 사진 파일`} disabled={disabled} />
      {preview && (
        <div className="photo-check-preview" aria-busy={progress != null}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={preview} alt={`${label}에 올린 사진`} />
          {progress && (
            <div className={`photo-check-overlay ${progress.stage}`} aria-hidden="true">
              <div className="photo-check-focus">
                {progress.stage === "analysis" && <span className="photo-check-beam" />}
              </div>
              <div className="photo-check-indicator">
                <FigmaIcon name="2d-ai-scan" size={22} />
                {progress.stage === "upload"
                  ? progress.percent == null ? "사진 보내는 중" : `사진 보내는 중 ${progress.percent}%`
                  : "AI 사진 확인 중"}
              </div>
              {progress.stage === "upload" && (
                <div className="photo-check-upload-bar">
                  <span style={{ width: progress.percent == null ? "0%" : `${progress.percent}%` }} />
                </div>
              )}
            </div>
          )}
          {result?.status === "SUITABLE" && (
            <div className="photo-check-result"><Badge tone="green">촬영 적합</Badge></div>
          )}
        </div>
      )}
      {fileError && <p role="alert" className="text-sm text-red-800">{fileError}</p>}
      <div role="status" aria-live="polite" aria-atomic="true">
        {progress && <span className="sr-only">
          {progress.stage === "upload" ? `${label} 사진 보내는 중` : `AI가 ${label} 사진의 초점, 밝기, 촬영 대상을 확인 중이에요`}
        </span>}
        {result && (
          <>
            <span className={result.status === "SUITABLE" ? "sr-only" : undefined}>
              <Badge tone={result.status === "SUITABLE" ? "green" : "amber"}>{CHECK_LABEL[result.status]}</Badge>
            </span>
            <p className="mt-1 text-sm leading-relaxed text-[var(--foreground)]">{result.message}</p>
          </>
        )}
      </div>
      <div className="mt-auto grid grid-cols-2 gap-2">
        <button type="button" disabled={disabled} className="design-button full" onClick={() => openPicker(true)}>
          {preview ? "다시 촬영" : "촬영하기"}
        </button>
        <button type="button" disabled={disabled} className="design-button full" onClick={() => openPicker(false)}>
          {preview ? "사진 교체" : "앨범에서 선택"}
        </button>
        {preview && (
          <button type="button" disabled={disabled} className="design-button ghost" onClick={removePhoto}>
            사진 빼기
          </button>
        )}
        {result?.status === "UNAVAILABLE" && preview && (
          <button type="button" disabled={disabled} className="design-button ghost"
            onClick={() => { if (photoRef.current) void checkPhoto(photoRef.current); }}>
            다시 확인
          </button>
        )}
      </div>
    </article>
  );
}
