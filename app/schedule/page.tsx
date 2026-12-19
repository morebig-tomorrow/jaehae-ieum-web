import Link from "next/link";
import { Suspense } from "react";
import { api } from "../lib/api";
import { DEMO_FARMER_ID } from "../lib/demo";
import { formatDate, formatShortDate } from "../lib/format";
import { ClockControls } from "../ui/clock-controls";
import { DesignHeader, FarmerNav, FarmerPcFooter } from "../ui/design-shell";
import { FigmaIcon } from "../ui/figma-icon";
import { Skeleton } from "../ui/parts";
import { Day3Guide, Day5Guide } from "./day-guides";

async function ScheduleContent({ searchParams }: Pick<PageProps<"/schedule">, "searchParams">) {
  const [reports, clock, { reportId }] = await Promise.all([
    api.myReports(DEMO_FARMER_ID),
    api.clock(),
    searchParams,
  ]);
  const submitted = reports.filter(({ status }) => status !== "DRAFT");
  const activeReport = submitted.find(({ id }) => String(id) === reportId) ?? submitted[0];
  const timeline = activeReport ? await api.timeline(activeReport.id) : null;
  const checkpoints = timeline?.checkpoints ?? [];
  const cropLine = activeReport
    ? [
        activeReport.region ?? "남원읍",
        activeReport.cropType ?? "노지감귤",
      ].join(" ")
    : "남원읍 노지감귤";

  const day3 = checkpoints.find((c) => c.dayNumber === 3) ?? checkpoints[0];
  const day5 = checkpoints.find((c) => c.dayNumber === 5) ?? checkpoints[1];

  return (
    <div className="space-y-5">
      {/* Top header on mobile / 2-column date cards on PC (Figma 88:804 & 152:1859) */}
      <div className="farmer-mobile-only">
        <h1 className="screen-title">다시 살펴볼 날짜</h1>
        <p className="support-text">관찰할 피해 신고를 선택해 일정을 확인하세요.</p>
      </div>

      {submitted.length > 0 && (
        <nav aria-label="관찰할 피해 신고" className="flex flex-wrap gap-2">
          {submitted.map((report, index) => (
            <Link key={report.id} href={`/schedule?reportId=${report.id}`}
              aria-current={report.id === activeReport?.id ? "page" : undefined}
              className={`design-button ${report.id === activeReport?.id ? "primary" : ""}`}>
              피해 {index + 1} · {report.cropType ?? report.region ?? "농지"}
            </Link>
          ))}
        </nav>
      )}
      {activeReport && checkpoints.length > 0 ? (
        <>
          <ul className="grid gap-3">
            {checkpoints.map((cp) => {
              const isDue = cp.state === "DUE";
              const isRecorded = cp.state === "RECORDED";
              return (
                <li key={cp.dayNumber}>
                  <Link
                    href={`/schedule/${cp.dayNumber}?reportId=${activeReport.id}`}
                    className={`schedule-card ${isDue ? "border-[var(--accent)]! bg-[var(--surface)]!" : ""}`}
                  >
                    <FigmaIcon name="2d-calendar" size={40} />
                    <span className="min-w-0 flex-1 space-y-0.5">
                      <strong
                        className={`block text-[16px] font-bold ${
                          isDue
                            ? "text-[var(--active)]"
                            : "text-[var(--foreground)]"
                        }`}
                      >
                        {formatShortDate(cp.dueDate)} · {cp.dayNumber}일 차
                      </strong>
                      <span className="block text-[13px] text-[var(--muted)]">
                        {cp.tasks} ·{" "}
                        {isRecorded
                          ? "기록 완료"
                          : isDue
                            ? "오늘"
                            : "관찰 일정"}
                      </span>
                    </span>
                    <FigmaIcon name="icon-chevron-muted" size={18} />
                  </Link>
                </li>
              );
            })}
          </ul>

          {/* PC 2-column detailed 3일 차 · 5일 차 안내 (Figma 152:1859). 모바일은 날짜를 눌러 16·17 화면으로 간다. */}
          <div className="farmer-pc-only">
            <div className="farmer-two-col space-y-4 lg:space-y-0">
              {day3 && (
                <section className="farmer-page-card">
                  <Day3Guide
                    checkpoint={day3}
                    cropLine={cropLine}
                    reportedAt={activeReport.reportedAt}
                  />
                </section>
              )}
              {day5 && (
                <section className="farmer-page-card">
                  <Day5Guide checkpoint={day5} cropLine={cropLine} />
                  <Link href="/reports" className="design-button primary mt-auto">
                    내 신고 보기
                  </Link>
                </section>
              )}
            </div>
          </div>
        </>
      ) : (
        <div className="farmer-page-card">
          <div className="callout-neutral">
            <div className="callout-neutral-title">
              <FigmaIcon name="2d-calendar" size={24} />
              예정된 관찰 일정이 아직 없어요
            </div>
            <p>
              최초 피해 신고를 제출하면 3일 차·5일 차 재관찰 일정이 자동으로
              안내돼요.
            </p>
            <Link href="/reports/new" className="design-button primary mt-2">
              새 피해 신고하기
            </Link>
          </div>
        </div>
      )}

      <p className="demo-notice">
        예정된 관찰 날짜에 맞춰 피해 변화를 이어서 기록하세요.
      </p>

      <details className="demo-clock">
        <summary>관찰 날짜 이동 · 현재 {formatDate(clock.today)}</summary>
        <ClockControls />
      </details>
    </div>
  );
}

export default function Page({ searchParams }: PageProps<"/schedule">) {
  return (
    <>
      <DesignHeader
        back="/farmer"
        title="관찰 일정"
        borderless
        farmerNavActive="schedule"
      />
      <div className="farmer-home-surface">
        <main className="farmer-width farmer-responsive-width farmer-main farmer-responsive-main">
          <Suspense fallback={<Skeleton />}>
            <ScheduleContent searchParams={searchParams} />
          </Suspense>
        </main>
      </div>
      <FarmerPcFooter />
      <FarmerNav active="schedule" />
    </>
  );
}
