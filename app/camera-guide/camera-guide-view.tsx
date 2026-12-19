"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";

import { SUBJECT_LABEL } from "../lib/labels";
import { PHOTO_CHECK_GUIDE, type GuidedPhotoSubject } from "../lib/photo-check";
import { FigmaIcon } from "../ui/figma-icon";

export type SelectedPhoto = { file: File; revision: string; subject: GuidedPhotoSubject };

export function CameraGuideView({
  subject,
  disabled,
  onPhoto,
}: {
  subject: GuidedPhotoSubject;
  disabled: boolean;
  onPhoto: (photo: SelectedPhoto | null) => void;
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

  return (
    <article
      aria-label={label}
      className="flex min-w-0 flex-col gap-2.5 rounded-xl border border-[#dee2e6] bg-white p-[13px]"
    >
      <div className="grid gap-2">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-[17px] font-bold text-[#20252b]">{label}</h3>
        </div>
        <p className="text-[13px] font-bold text-[#4d5661]">{preview ? "사진 선택됨" : "사진 대기"}</p>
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
              <FigmaIcon name="remove" size={16} />
            </button>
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
