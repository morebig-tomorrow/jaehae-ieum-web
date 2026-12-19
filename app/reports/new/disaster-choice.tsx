import Link from "next/link";

import { getDisasterFormConfig, getReportingPeriodStatus } from "@/app/lib/disaster-forms";
import { formatShortDate } from "@/app/lib/format";
import type { Disaster } from "@/app/lib/types";
import { FigmaIcon } from "@/app/ui/figma-icon";

/**
 * 신고 기간이 열린 재해가 둘 이상일 때 신고서 앞에 두는 선택 화면.
 * 고른 재해의 id를 붙여 같은 신고서(/reports/new)로 보낸다. 다른 쿼리(농지, 단계)는 그대로 넘긴다.
 */
export function DisasterChoice({
  disasters,
  todayYmd,
  carry,
}: {
  disasters: Disaster[];
  todayYmd: string;
  carry: Record<string, string | undefined>;
}) {
  function hrefFor(id: number) {
    const query = new URLSearchParams();
    query.set("disasterId", String(id));
    for (const [key, value] of Object.entries(carry)) if (value) query.set(key, value);
    return `/reports/new?${query.toString()}`;
  }

  return (
    <div className="flex min-h-dvh flex-col bg-white">
      <div className="mobile-app-bar">
        <div className="mobile-app-bar-inner relative">
          <div className="flex w-9 items-center">
            <Link
              href="/farmer"
              aria-label="신고자 홈으로"
              className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--foreground)] transition hover:bg-[var(--fill)]"
            >
              <FigmaIcon name="icon-arrow-left" size={22} />
            </Link>
          </div>
          <span className="pointer-events-none absolute inset-x-0 text-center text-[16px] font-bold text-[var(--foreground)]">
            재해 선택
          </span>
          <div className="w-9" aria-hidden="true" />
        </div>
      </div>

      <main className="mobile-app-body">
        <div className="toss-step-panel space-y-5">
          <div>
            <h1 className="screen-title leading-[1.35]">어떤 재해로 피해를 입었나요?</h1>
            <p className="support-text mt-1.5">
              지금 신고를 받고 있는 재해예요. 피해를 준 재해를 골라 주세요.
            </p>
          </div>

          <ul className="space-y-2.5" aria-label="신고할 수 있는 재해">
            {disasters.map((disaster) => {
              const form = getDisasterFormConfig(disaster.disasterType);
              const period = getReportingPeriodStatus(disaster, todayYmd);
              const urgent = period.daysRemaining <= 3;
              return (
                <li key={disaster.id}>
                  <Link
                    href={hrefFor(disaster.id)}
                    className="flex w-full items-center gap-3.5 rounded-2xl border border-[var(--line)] bg-white p-4 transition hover:bg-[var(--fill)] active:scale-[0.99]"
                  >
                    <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#F2F4F6]">
                      <FigmaIcon name={form.icon} size={44} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <strong className="text-[17px] font-bold text-[var(--foreground)]">{form.label}</strong>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[12px] font-bold ${
                            urgent ? "bg-[#fdecec] text-[#d93025]" : "bg-[var(--fill)] text-[var(--foreground-2)]"
                          }`}
                        >
                          {period.badgeText}
                        </span>
                      </span>
                      <span className="mt-0.5 block text-[13.5px] text-[var(--muted)]">
                        {formatShortDate(disaster.occurredAt)} 발생 · {formatShortDate(disaster.reportingDeadline)}까지
                      </span>
                      <span className="mt-1 block text-[13px] leading-snug text-[var(--foreground-2)]">{form.summary}</span>
                    </span>
                    <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#b0b8c1" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
                      <path d="M9 6l6 6-6 6" />
                    </svg>
                  </Link>
                </li>
              );
            })}
          </ul>

        </div>
      </main>
    </div>
  );
}
