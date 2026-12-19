import type { ReactNode } from "react";

/** 화면 공통 조각. 상태가 없어서 서버와 클라이언트 양쪽에서 쓴다. */

export function Section({ title, description, children }: { title: string; description?: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
      <h2 className="text-lg font-semibold">{title}</h2>
      {description && <p className="mt-1 text-sm text-stone-600">{description}</p>}
      <div className="mt-4 space-y-4">{children}</div>
    </section>
  );
}

const BADGE_TONE = {
  neutral: "bg-stone-100 text-stone-700",
  green: "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200",
  amber: "bg-amber-50 text-amber-900 ring-1 ring-amber-200",
  red: "bg-red-50 text-red-800 ring-1 ring-red-200",
  blue: "bg-sky-50 text-sky-800 ring-1 ring-sky-200",
} as const;

export function Badge({ tone = "neutral", children }: { tone?: keyof typeof BADGE_TONE; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${BADGE_TONE[tone]}`}>
      {children}
    </span>
  );
}

export function Notice({ tone = "amber", children }: { tone?: "amber" | "red" | "green" | "blue"; children: ReactNode }) {
  const style = {
    amber: "border-amber-200 bg-amber-50 text-amber-950",
    red: "border-red-200 bg-red-50 text-red-900",
    green: "border-emerald-200 bg-emerald-50 text-emerald-950",
    blue: "border-sky-200 bg-sky-50 text-sky-950",
  }[tone];
  return <div className={`rounded-xl border px-4 py-3 text-sm leading-relaxed ${style}`}>{children}</div>;
}

export function Field({ label, hint, required, children }: {
  label: string;
  hint?: string;
  required?: boolean;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-stone-800">{label}</span>
      {required && <span aria-hidden="true" className="ml-1 text-red-700">*</span>}
      {hint && <span className="ml-2 text-xs text-stone-500">{hint}</span>}
      <div className="mt-1.5">{children}</div>
    </label>
  );
}

export const inputClass =
  "w-full rounded-xl border border-stone-300 bg-white px-3.5 py-3 text-base outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20";

export function Skeleton({ lines = 3 }: { lines?: number }) {
  return (
    <div className="animate-pulse space-y-3 rounded-2xl border border-stone-200 bg-white p-5" aria-busy="true">
      {Array.from({ length: lines }, (_, i) => (
        <div key={i} className="h-4 rounded bg-stone-200" style={{ width: `${90 - i * 15}%` }} />
      ))}
    </div>
  );
}

/** 새 신고 화면과 같은 밑줄형 입력칸 */
export const lineInputClass =
  "block w-full border-0 border-b-2 border-[var(--line-strong)] bg-transparent px-0 py-2 text-[19px] font-semibold text-[var(--foreground)] outline-none transition placeholder:font-normal placeholder:text-[#c9cfd6] focus:border-[var(--accent)]";

export function LineField({ label, hint, children }: { label: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <label className="block">
      <span className="text-[13px] font-semibold text-[var(--muted)]">{label}</span>
      {children}
      {hint && <span className="mt-1.5 block text-[12.5px] text-[var(--subtle)]">{hint}</span>}
    </label>
  );
}
