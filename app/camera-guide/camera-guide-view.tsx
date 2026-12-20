"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";

import { SUBJECT_LABEL } from "../lib/labels";
import { PHOTO_CHECK_GUIDE, type GuidedPhotoSubject } from "../lib/photo-check";
import { FigmaIcon } from "../ui/figma-icon";

export type SelectedPhoto = { file: File; revision: string; subject: GuidedPhotoSubject };

export function CameraGuideView({
  hideHeading = false,
  index,
  subject,
  disabled,
  onPhoto,
  presetFile,
}: {
  /** 화면 제목이 촬영 대상을 이미 말할 때 카드 안 제목·안내를 숨긴다 */
  hideHeading?: boolean;
  index?: number;
  subject: GuidedPhotoSubject;
  disabled: boolean;
  onPhoto: (photo: SelectedPhoto | null) => void;
  /** 밖에서 넣어 주는 사진(시연용 사진 넣기). 바뀔 때마다 이 칸의 사진으로 쓴다 */
  presetFile?: File | null;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const previewRef = useRef<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const label = SUBJECT_LABEL[subject];

  useEffect(() => {
    return () => {
      if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    };
  }, []);

  function acceptFile(file: File) {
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
    onPhoto({ file, revision, subject });
  }

  useEffect(() => {
    // 시연용 사진을 받으면 직접 고른 사진과 같은 길로 넣는다. 부모의 사진 목록도 함께 바꿔야 해서 effect에서 처리한다
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (presetFile) acceptFile(presetFile);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [presetFile]);

  function openPicker(camera: boolean) {
    const input = inputRef.current;
    if (!input || disabled) return;
    if (camera) input.setAttribute("capture", "environment");
    else input.removeAttribute("capture");
    input.click();
  }

  function removePhoto() {
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    previewRef.current = null;
    onPhoto(null);
    setPreview(null);
    setFileError(null);
  }

  function selectPhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;
    acceptFile(file);
  }

  return (
    <article
      aria-label={label}
      className={`flex min-w-0 flex-col gap-3 ${
        hideHeading ? "" : "rounded-2xl border border-[var(--line)] bg-white p-4"
      }`}
    >
      {hideHeading ? null : (
        <div className="flex items-start gap-3">
          {index != null && (
            <span
              aria-hidden="true"
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[13px] font-bold ${
                preview ? "bg-[var(--accent)] text-white" : "bg-[var(--fill)] text-[var(--muted)]"
              }`}
            >
              {index}
            </span>
          )}
          <div className="min-w-0 flex-1">
            <h3 className="text-[17px] font-bold text-[var(--foreground)]">{label}</h3>
            <p className="mt-0.5 text-[14px] leading-snug text-[var(--muted)]">{PHOTO_CHECK_GUIDE[subject]}</p>
          </div>
        </div>
      )}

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
        <div className="photo-check-preview">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={preview} alt={`${label}에 올린 사진`} />

          {!disabled && (
            <button
              type="button"
              onClick={removePhoto}
              aria-label={`${label} 사진 빼기`}
              className="photo-check-remove"
              title="사진 빼기"
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          )}
        </div>
      ) : (
        <div className="grid gap-2">
          <button
            type="button"
            disabled={disabled}
            onClick={() => openPicker(true)}
            aria-label={`${label} 사진 찍기`}
            className="flex h-14 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[var(--foreground)] text-[16px] font-bold text-white transition hover:opacity-90 disabled:cursor-wait disabled:opacity-55"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 8h3l2-3h6l2 3h3a1 1 0 011 1v9a1 1 0 01-1 1H4a1 1 0 01-1-1V9a1 1 0 011-1z" />
              <circle cx="12" cy="13" r="3.5" />
            </svg>
            사진 찍기
          </button>
          <button
            type="button"
            disabled={disabled}
            onClick={() => openPicker(false)}
            aria-label={`${label} 앨범에서 고르기`}
            className="flex h-14 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[var(--fill)] text-[16px] font-bold text-[var(--foreground-2)] transition hover:bg-[var(--fill-soft)] disabled:cursor-wait disabled:opacity-55"
          >
            <FigmaIcon name="icon-gallery-muted" size={22} />
            앨범에서 고르기
          </button>
        </div>
      )}

      {fileError && (
        <p role="alert" className="text-[12.5px] font-medium text-red-700">
          {fileError}
        </p>
      )}

      {preview && (
        <div className="mt-auto grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={disabled}
            className="flex h-12 cursor-pointer items-center justify-center rounded-xl bg-[var(--fill)] text-[15px] font-bold text-[var(--foreground-2)] transition hover:bg-[var(--fill-soft)] disabled:cursor-wait disabled:opacity-55"
            onClick={() => openPicker(true)}
          >
            다시 찍기
          </button>
          <button
            type="button"
            disabled={disabled}
            className="flex h-12 cursor-pointer items-center justify-center rounded-xl bg-[var(--fill)] text-[15px] font-bold text-[var(--foreground-2)] transition hover:bg-[var(--fill-soft)] disabled:cursor-wait disabled:opacity-55"
            onClick={() => openPicker(false)}
          >
            앨범에서 바꾸기
          </button>
        </div>
      )}
    </article>
  );
}
