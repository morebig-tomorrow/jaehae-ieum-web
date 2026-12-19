"use client";

import { useActionState } from "react";
import type { FormState } from "../lib/types";
import { inputClass, Notice } from "../ui/parts";

export function DocumentForm({ action, intent, defaultOpinion }: {
  action: (previous: FormState, form: FormData) => Promise<FormState>;
  intent: "create" | "revise" | "confirm";
  defaultOpinion?: string;
}) {
  const [state, submit, pending] = useActionState(action, undefined);
  const label = { create: "조사대장 초안 만들기", revise: "의견을 새 버전으로 저장", confirm: "검토 내용 저장" }[intent];
  return (
    <form action={submit} className="space-y-3">
      <input type="hidden" name="intent" value={intent} />
      {intent === "revise" && <label className="block space-y-2">
        <span className="font-bold">담당자 조사 의견</span>
        <textarea name="opinion" defaultValue={defaultOpinion} required rows={4} maxLength={2000} className={inputClass} />
      </label>}
      {state?.error && <Notice tone="red">{state.error}</Notice>}
      <button type="submit" className="design-button blue-primary" disabled={pending}>{pending ? "처리하는 중입니다" : label}</button>
    </form>
  );
}
