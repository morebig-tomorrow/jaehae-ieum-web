"use client";

import { useEffect, useRef, useState } from "react";
import { SUBJECT_LABEL, SUBJECT_OPTIONS } from "../lib/labels";
import type { PhotoSubject } from "../lib/types";
import { FigmaIcon } from "./figma-icon";

export function PhotoSlots({ defaults }: { defaults: PhotoSubject[] }) {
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
      <header><strong>피해 사진</strong><span>{count}장 첨부됨</span></header>
      <div className={count ? "photo-grid" : undefined}>
        {defaults.map((subject, index) => (
          <div key={index} hidden={!photos[index]}>
            <input
              ref={(input) => { inputs.current[index] = input; }}
              type="file" name={`photo${index}`} aria-label={`사진 ${index + 1} 파일`}
              accept="image/jpeg,image/png" hidden onChange={() => update(index)}
            />
            {photos[index] && (
              <div className="photo-preview">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={photos[index]} alt={`첨부한 사진 ${index + 1}`} />
                <button type="button" aria-label={`사진 ${index + 1} 삭제`} onClick={() => {
                  const input = inputs.current[index];
                  if (input) input.value = "";
                  update(index);
                }}><FigmaIcon name="remove" size={20} /></button>
              </div>
            )}
            <select name={`photoSubject${index}`} aria-label={`사진 ${index + 1} 촬영 대상`} defaultValue={subject}>
              {SUBJECT_OPTIONS.map((option) => <option key={option} value={option}>{SUBJECT_LABEL[option]}</option>)}
            </select>
          </div>
        ))}
      </div>
      {count < defaults.length && (
        <button type="button" className="design-button" onClick={() => dialog.current?.showModal()}><FigmaIcon name="plus-small" size={18} />사진 추가</button>
      )}
      <p className="photo-help">JPEG, PNG · 한 장에 최대 10MB</p>
      {error && <p className="text-sm text-red-700" role="alert">{error}</p>}
      <dialog ref={dialog} className="photo-dialog" aria-label="사진 추가">
        <strong className="text-xl">사진 추가</strong>
        <button type="button" onClick={() => selectPhoto(true)}><FigmaIcon name="source-camera" />카메라로 촬영</button>
        <button type="button" onClick={() => selectPhoto(false)}><FigmaIcon name="source-gallery" />앨범에서 선택</button>
        <button type="button" onClick={() => dialog.current?.close()}>닫기</button>
      </dialog>
    </div>
  );
}
