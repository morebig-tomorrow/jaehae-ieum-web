"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";

import { advanceClock, resetClock } from "../actions";

function SmallButton({ children }: { children: React.ReactNode }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="rounded-lg bg-white/15 px-2.5 py-1 text-xs font-semibold text-white hover:bg-white/25 disabled:opacity-50"
    >
      {children}
    </button>
  );
}

/** 시연용 날짜 진행. 실제 알림과 스케줄러 대신 쓴다. */
export function ClockControls() {
  const [advanceState, advance] = useActionState(advanceClock, undefined);
  const [resetState, reset] = useActionState(resetClock, undefined);
  const error = advanceState?.error ?? resetState?.error;
  return (
    <div className="flex items-center gap-1.5">
      <form action={advance}>
        <input type="hidden" name="days" value="1" />
        <SmallButton>+1일</SmallButton>
      </form>
      <form action={reset}>
        <SmallButton>처음으로</SmallButton>
      </form>
      {error && <span className="text-xs text-amber-200">{error}</span>}
    </div>
  );
}
