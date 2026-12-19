"use client";

import { startTransition, useActionState, useRef, useState } from "react";

import type { FormState } from "../lib/types";
import { AiAnalysisOverlay } from "./ai-progress-overlay";

/** 다시 촬영 권장 사진 한 장을 교체한다. 실패하면 고른 사진을 같은 키로 다시 보낸다. */
export function RetakePhotoForm({
  action,
  label,
}: {
  action: (previous: FormState, form: FormData) => Promise<FormState>;
  label: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  const selection = useRef<{ file: File; revision: string } | null>(null);
  const [state, submit, pending] = useActionState(async (previous: FormState, form: FormData) => {
    try {
      return await action(previous, form);
    } catch {
      return { error: "연결이 끊겼어요. 인터넷을 확인하고 다시 시도해 주세요." };
    }
  }, undefined);
  const [fileError, setFileError] = useState<string | null>(null);
  const error = fileError ?? state?.error;

  function replace() {
    if (!selection.current) return;
    const form = new FormData();
    form.set("photo", selection.current.file);
    form.set("revision", selection.current.revision);
    startTransition(() => submit(form));
  }

  function openPicker(camera: boolean) {
    if (camera) input.current?.setAttribute("capture", "environment");
    else input.current?.removeAttribute("capture");
    input.current?.click();
  }

  return (
    <div className="space-y-2" aria-busy={pending}>
      <AiAnalysisOverlay open={pending} preset="photo-review" />
      <input
        ref={input}
        type="file"
        className="hidden"
        accept="image/jpeg,image/png"
        aria-label={`${label} 교체 사진`}
        onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = "";
          if (!file) return;
          if (!["image/jpeg", "image/png"].includes(file.type) || file.size === 0 || file.size > 10 * 1024 * 1024) {
            selection.current = null;
            setFileError("JPEG 또는 PNG 사진을 10MB 이하로 골라 주세요.");
            return;
          }
          // crypto.randomUUID는 HTTP로 접속한 휴대폰에서 쓸 수 없다.
          const revision = Array.from(crypto.getRandomValues(new Uint8Array(16)), (value) =>
            value.toString(16).padStart(2, "0"),
          ).join("");
          selection.current = { file, revision };
          setFileError(null);
          replace();
        }}
      />
      <div className="grid grid-cols-2 gap-2">
        <button className="design-button primary" type="button" disabled={pending} onClick={() => openPicker(true)}>
          다시 촬영
        </button>
        <button className="design-button full" type="button" disabled={pending} onClick={() => openPicker(false)}>
          앨범에서 선택
        </button>
      </div>
      {pending && <p role="status" className="support-text">사진을 교체하고 다시 검토하고 있어요.</p>}
      {!pending && error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      {!pending && !fileError && state?.error && (
        <button className="design-button full" type="button" onClick={replace}>
          선택한 사진으로 다시 시도
        </button>
      )}
    </div>
  );
}
