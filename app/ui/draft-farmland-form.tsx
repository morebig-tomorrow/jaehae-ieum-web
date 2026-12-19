"use client";

import { useActionState, useState } from "react";
import type { FarmlandDirectory, FormState } from "../lib/types";
import { FormAiProgress } from "./ai-progress-overlay";
import { SubmitButton } from "./buttons";
import { FarmlandPicker } from "./farmland-picker";
import { Notice } from "./parts";

export function DraftFarmlandForm({
  directory,
  action,
}: {
  directory: FarmlandDirectory;
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  const [selectedId, setSelectedId] = useState<string>();

  return (
    <form action={formAction} className="space-y-3">
      <FormAiProgress preset="draft-update" />
      <h2 className="text-[15px] font-bold text-[var(--foreground)]">피해가 생긴 곳 선택</h2>
      <FarmlandPicker
        directory={directory}
        selectedId={selectedId}
        disabled={pending}
        onSelect={(parcel) => setSelectedId(parcel.id)}
      />
      {state?.error && <Notice tone="red">{state.error}</Notice>}
      {selectedId && (
        <>
          <input type="hidden" name="parcelId" value={selectedId} />
          <SubmitButton
            label="선택한 농지 적용하기"
            pendingLabel="농지 정보와 사진 분석을 반영하는 중입니다"
            variant="secondary"
          />
        </>
      )}
    </form>
  );
}
