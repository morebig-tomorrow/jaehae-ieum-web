import Link from "next/link";
import { Suspense } from "react";
import { api } from "../lib/api";
import { DEMO_FARMER_ID } from "../lib/demo";
import { formatDate, formatShortDate } from "../lib/format";
import { ClockControls } from "../ui/clock-controls";
import { DesignHeader, FarmerNav } from "../ui/design-shell";
import { FigmaIcon } from "../ui/figma-icon";
import { Skeleton } from "../ui/parts";

async function ScheduleContent() {
  const [reports, clock] = await Promise.all([api.myReports(DEMO_FARMER_ID), api.clock()]);
  const activeReport = reports.find(({ status }) => status !== "DRAFT");
  const timeline = activeReport ? await api.timeline(activeReport.id) : null;
  const checkpoints = timeline?.checkpoints ?? [];
  const farmLabel = activeReport
    ? `${activeReport.region ?? "남원읍"} ${activeReport.cropType?.includes("감귤") ? "감귤밭" : activeReport.cropType ?? "농지"}`
    : "남원읍 감귤밭";

  return (
    <div className="farmer-home-grid space-y-4 lg:space-y-0">
      <div className="farmer-page-card farmer-card-mobile-plain">
        <div>
          <h1 className="screen-title">다시 살펴볼 날짜</h1>
          <p className="support-text">{farmLabel}의 관찰 일정을 선택하세요.</p>
        </div>

        {activeReport && checkpoints.length > 0 ? (
          <ul className="space-y-3">
            {checkpoints.map((cp) => {
              const isDue = cp.state === "DUE";
              const isRecorded = cp.state === "RECORDED";
              return (
                <li key={cp.dayNumber}>
                  <Link
                    href={`/reports/${activeReport.id}/observations/new`}
                    className={isDue ? "schedule-card due" : "schedule-card"}
                  >
                    <FigmaIcon name="2d-calendar" size={40} />
                    <span className="min-w-0 flex-1 space-y-0.5">
                      <strong
                        className={`block text-[16px] font-bold ${
                          isDue ? "text-[var(--active)]" : "text-[var(--foreground)]"
                        }`}
                      >
                        {formatShortDate(cp.dueDate)} · {cp.dayNumber}일 차
                      </strong>
                      <span className="block text-[13px] text-[var(--muted)]">{cp.tasks}</span>
                      <span className="block text-[12px] font-medium text-[var(--subtle)]">
                        {isRecorded ? "기록 완료" : isDue ? "오늘 확인할 차례" : "시연 일정"}
                      </span>
                    </span>
                    <FigmaIcon name="icon-chevron-muted" size={18} />
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="callout-neutral">
            <div className="callout-neutral-title">
              <FigmaIcon name="2d-calendar" size={24} />
              예정된 관찰 일정이 아직 없어요
            </div>
            <p>최초 피해 신고를 제출하면 3일 차·5일 차 재관찰 일정이 자동으로 안내돼요.</p>
            <Link href="/reports/new" className="design-button primary mt-2">
              새 피해 신고하기
            </Link>
          </div>
        )}

        <p className="demo-notice">시연 일정 · 실제 문자나 자동 알림은 연결되지 않아요.</p>
      </div>

      <aside className="flex flex-col gap-4">
        <div className="farmer-page-card flex-row items-center gap-3.5">
          <FigmaIcon name="2d-citrus" size={42} />
          <div className="min-w-0 flex-1">
            <strong className="block text-[15px] font-bold text-[var(--foreground)]">
              원본 신고는 그대로 보존돼요
            </strong>
            <p className="mt-0.5 text-[13px] text-[var(--muted)]">
              3일·5일 차에 달라진 증상과 사진만 이어서 남기면 같은 신고번호에 누적돼요.
            </p>
          </div>
        </div>

        <div className="farmer-page-card">
          <details className="demo-clock p-0" open>
            <summary className="font-semibold text-[var(--foreground-2)]">
              시연 날짜 이동 · 현재 {formatDate(clock.today)}
            </summary>
            <ClockControls />
          </details>
        </div>
      </aside>
    </div>
  );
}

export default function Page() {
  return (
    <>
      <DesignHeader back="/farmer" title="관찰 일정" borderless farmerNavActive="schedule" />
      <div className="farmer-home-surface">
        <main className="farmer-width farmer-responsive-width farmer-main farmer-responsive-main">
          <Suspense fallback={<Skeleton />}>
            <ScheduleContent />
          </Suspense>
        </main>
      </div>
      <FarmerNav active="schedule" />
    </>
  );
}
