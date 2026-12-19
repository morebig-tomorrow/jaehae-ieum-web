"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";

import type { FormState } from "../lib/types";

const VARIANT = {
  primary: "bg-emerald-700 text-white hover:bg-emerald-800 disabled:bg-emerald-700/60",
  secondary: "border border-stone-300 bg-white text-stone-800 hover:bg-stone-50 disabled:opacity-60",
} as const;

/** 폼 안에서 쓰는 제출 버튼. 전송 중에는 누를 수 없다. */
export function SubmitButton({
  label,
  pendingLabel,
  variant = "primary",
}: {
  label: string;
  pendingLabel: string;
  variant?: keyof typeof VARIANT;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      aria-disabled={pending}
      className={`w-full rounded-xl px-4 py-3.5 text-base font-semibold transition ${VARIANT[variant]}`}
    >
      {pending ? pendingLabel : label}
    </button>
  );
}

export function FormError({ state }: { state: FormState }) {
  return (
    <p aria-live="polite" className="text-sm text-red-700">
      {state?.error}
    </p>
  );
}

/** 입력 없이 Server Action 하나를 부르는 버튼. 실패 문구를 버튼 아래에 보여준다. */
export function ActionButton({
  action,
  label,
  pendingLabel,
  variant = "primary",
}: {
  action: (prev: FormState) => Promise<FormState>;
  label: string;
  pendingLabel: string;
  variant?: keyof typeof VARIANT;
}) {
  const [state, formAction] = useActionState(action, undefined);
  return (
    <form action={formAction} className="space-y-2">
      <SubmitButton label={label} pendingLabel={pendingLabel} variant={variant} />
      <FormError state={state} />
    </form>
  );
}
