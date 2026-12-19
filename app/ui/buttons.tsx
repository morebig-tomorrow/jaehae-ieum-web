"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";

import type { FormState } from "../lib/types";
import { FormAiProgress, type AiProgressPreset } from "./ai-progress-overlay";

const VARIANT = {
  primary: "primary",
  secondary: "full",
} as const;

/** 폼 안에서 쓰는 제출 버튼. 전송 중에는 누를 수 없다. */
export function SubmitButton({
  label,
  pendingLabel,
  variant = "primary",
  disabled = false,
}: {
  label: string;
  pendingLabel: string;
  variant?: keyof typeof VARIANT;
  disabled?: boolean;
}) {
  const { pending } = useFormStatus();
  const isDisabled = pending || disabled;
  return (
    <button
      type="submit"
      disabled={isDisabled}
      aria-disabled={isDisabled}
      className={`design-button ${VARIANT[variant]}`}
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
  aiPreset,
}: {
  action: (prev: FormState) => Promise<FormState>;
  label: string;
  pendingLabel: string;
  variant?: keyof typeof VARIANT;
  aiPreset?: AiProgressPreset;
}) {
  const [state, formAction] = useActionState(action, undefined);
  return (
    <form action={formAction} className="space-y-2">
      {aiPreset && <FormAiProgress preset={aiPreset} />}
      <SubmitButton label={label} pendingLabel={pendingLabel} variant={variant} />
      <FormError state={state} />
    </form>
  );
}
