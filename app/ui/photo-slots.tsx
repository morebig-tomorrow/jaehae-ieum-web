"use client";

import { useEffect, useRef, useState } from "react";
import { SUBJECT_LABEL, SUBJECT_OPTIONS } from "../lib/labels";
import type { DamageItem, PhotoSubject } from "../lib/types";
import { FigmaIcon } from "./figma-icon";

export function PhotoSlots({
  defaults,
  damageItems = [],
  guideText = "과실 가까이, 나무 전체, 밭 전경 순서로 남기면 피해 범위를 확인하기 쉬워요.",
  required = false,
}: {
  defaults: PhotoSubject[];
  damageItems?: DamageItem[];
  guideText?: string;
  required?: boolean;
}) {
  const inputs = useRef<(HTMLInputElement | null)[]>([]);
  const dialog = useRef<HTMLDialogElement>(null);
  const urls = useRef<Record<number, string>>({});
  const [photos, setPhotos] = useState<Record<number, string>>({});
  const [error, setError] = useState("");

  useEffect(() => {
    const form = inputs.current[0]?.form;
    const previews = urls.current;
    function reset() {
      Object.values(previews).forEach(URL.revokeObjectURL);
      for (const key of Object.keys(previews)) delete previews[Number(key)];
      setPhotos({});
      setError("");
    }
    form?.addEventListener("reset", reset);
    return () => {
      form?.removeEventListener("reset", reset);
      Object.values(previews).forEach(URL.revokeObjectURL);
    };
  }, []);

  function update(index: number) {
    const input = inputs.current[index];
    const file = input?.files?.[0];
    const previous = urls.current[index];
    if (previous) URL.revokeObjectURL(previous);
    delete urls.current[index];

    if (file && input) {
      if (!["image/jpeg", "image/png"].includes(file.type) || file.size > 10 * 1024 * 1024) {
        setError("JPEG 또는 PNG 사진을 한 장에 10MB 이하로 올려 주세요.");
        input.value = "";
      } else {
        urls.current[index] = URL.createObjectURL(file);
        setError("");
      }
    } else setError("");
    setPhotos({ ...urls.current });
  }

  function selectPhoto(camera: boolean) {
    const input = inputs.current.find((item) => item && !item.files?.length);
    dialog.current?.close();
    if (!input) return;
    if (camera) input.setAttribute("capture", "environment");
    else input.removeAttribute("capture");
    input.click();
  }

  const count = Object.keys(photos).length;
  return (
    <div className="photo-card">
      <header>
        <div className="flex items-center gap-2">
          <strong>피해 사진</strong>
          {required && (
            <span className="rounded-full bg-[var(--peach-soft)] px-2 py-0.5 text-[11px] font-bold text-[var(--accent)]">
              필수 · 1장 이상
            </span>
          )}
        </div>
        <span className="outcome-badge">
          <FigmaIcon name="icon-check-green" size={14} />
          {count}장 첨부됨
        </span>
      </header>
      <div className={count ? "photo-grid" : undefined}>
        {defaults.map((subject, index) => (
          <div key={index} hidden={!photos[index]}>
            <input
              ref={(input) => {
                inputs.current[index] = input;
              }}
              type="file"
              name={`photo${index}`}
              aria-label={`사진 ${index + 1} 파일`}
              accept="image/jpeg,image/png"
              hidden
              onChange={() => update(index)}
            />
            {photos[index] && (
              <div className="photo-preview">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={photos[index]} alt={`첨부한 사진 ${index + 1}`} />
                <button
                  type="button"
                  aria-label={`사진 ${index + 1} 삭제`}
                  onClick={() => {
                    const input = inputs.current[index];
                    if (input) input.value = "";
                    update(index);
                  }}
                >
                  <FigmaIcon name="remove" size={18} />
                </button>
              </div>
            )}
            <select
              name={`photoSubject${index}`}
              aria-label={`사진 ${index + 1} 촬영 대상`}
              defaultValue={subject}
            >
              {subject === "UNKNOWN" && <option value="UNKNOWN">{SUBJECT_LABEL.UNKNOWN}</option>}
              {SUBJECT_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {SUBJECT_LABEL[option]}
                </option>
              ))}
            </select>
            {damageItems.length > 1 && (
              <select name={`photoDamageItem${index}`} aria-label={`사진 ${index + 1} 피해 항목`}>
                <option value="">피해 항목 미지정</option>
                {damageItems.map((item) => (
                  <option key={item.itemNo} value={item.itemNo}>{item.itemNo}. {item.facilityName}</option>
                ))}
              </select>
            )}
          </div>
        ))}
      </div>

      <div className="callout-amber">
        <div className="callout-amber-title">
          <FigmaIcon name="2d-notice-warn" size={22} />
          안전한 곳에서 찍어주세요
        </div>
        <p>{guideText}</p>
      </div>

      {count < defaults.length && (
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            className="flex min-h-[54px] cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[var(--fill)] px-3 py-2.5 text-[14px] font-semibold text-[var(--foreground)] transition hover:bg-[var(--fill-soft)]"
            onClick={() => selectPhoto(true)}
          >
            <FigmaIcon name="2d-camera" size={28} />
            카메라로 촬영
          </button>
          <button
            type="button"
            className="flex min-h-[54px] cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[var(--fill)] px-3 py-2.5 text-[14px] font-semibold text-[var(--foreground)] transition hover:bg-[var(--fill-soft)]"
            onClick={() => selectPhoto(false)}
          >
            <FigmaIcon name="2d-gallery" size={28} />
            앨범에서 고르기
          </button>
        </div>
      )}
      <p className="photo-help">촬영한 사진은 신고 내역에 바로 첨부돼요 · JPEG, PNG (최대 10MB)</p>
      {error && (
        <p className="text-sm text-red-700" role="alert">
          {error}
        </p>
      )}
      <dialog ref={dialog} className="photo-dialog" aria-label="사진 추가">
        <strong className="block text-[20px] font-bold">사진을 어디서 가져올까요?</strong>
        <p className="support-text mt-1">촬영 또는 앨범에서 피해 사진을 선택해 주세요.</p>
        <button type="button" className="photo-source-btn" onClick={() => selectPhoto(true)}>
          <FigmaIcon name="2d-camera" size={42} />
          <span>
            <strong className="block text-[15px]">카메라로 촬영</strong>
            <span className="block text-[12px] text-[var(--muted)]">
              밭이나 과실을 그 자리에서 찍어요
            </span>
          </span>
        </button>
        <button type="button" className="photo-source-btn" onClick={() => selectPhoto(false)}>
          <FigmaIcon name="2d-gallery" size={42} />
          <span>
            <strong className="block text-[15px]">앨범에서 고르기</strong>
            <span className="block text-[12px] text-[var(--muted)]">
              이미 찍어 둔 사진을 사용해요
            </span>
          </span>
        </button>
        <button
          type="button"
          className="design-button ghost mt-3"
          onClick={() => dialog.current?.close()}
        >
          이전으로 돌아가기
        </button>
      </dialog>
    </div>
  );
}
