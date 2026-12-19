"use client";

import { useActionState } from "react";
import { decideSupplement } from "../actions";
import type { FormState } from "../lib/types";
import { Notice } from "../ui/parts";

export function SupplementDecision({ reportId, supplementId }: { reportId: number; supplementId: number }) {
  const [state, action, pending] = useActionState(
    (_state: FormState, form: FormData) => decideSupplement(reportId, supplementId, String(form.get("status"))),
    undefined,
  );

  return (
    <form action={action} className="space-y-3">
      {state?.error && <Notice tone="red">{state.error}</Notice>}
      <div className="flex flex-wrap gap-2">
        <button className="design-button blue-primary" name="status" value="NEEDS_REVIEW" disabled={pending}>추가 확인으로 기록</button>
        <button className="design-button blue-outline" name="status" value="ACCEPTED" disabled={pending}>자료 수용</button>
        <button className="design-button" name="status" value="DEFERRED" disabled={pending}>검토 보류</button>
      </div>
      {pending && <p role="status" className="support-text">검토 결과를 저장하는 중입니다.</p>}
    </form>
  );
}
