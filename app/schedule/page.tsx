import Link from "next/link";
import { Suspense } from "react";
import { api } from "../lib/api";
import { DEMO_FARMER_ID } from "../lib/demo";
import { formatDate, formatShortDate } from "../lib/format";
import { ClockControls } from "../ui/clock-controls";
import { DesignHeader, FarmerNav, FarmerPcFooter } from "../ui/design-shell";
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
  const cropLine = activeReport
    ? [activeReport.region ?? "남원읍", activeReport.cropType ?? "노지감귤"].join(" ")
    : "남원읍 노지감귤";

  const day3 = checkpoints.find((c) => c.dayNumber === 3) ?? checkpoints[0];
  const day5 = checkpoints.find((c) => c.dayNumber === 5) ?? checkpoints[1];

  return (
    <div className="space-y-5">
      {/* Top header on mobile / 2-column date cards on PC (Figma 88:804 & 152:1859) */}
      <div className="farmer-mobile-only">
        <h1 className="screen-title">다시 살펴볼 날짜</h1>
        <p className="support-text">{farmLabel}의 관찰 날짜를 선택하세요.</p>
      </div>

      {activeReport && checkpoints.length > 0 ? (
        <>
          <ul className="grid gap-3 min-[900px]:grid-cols-2">
            {checkpoints.map((cp) => {
              const isDue = cp.state === "DUE";
              const isRecorded = cp.state === "RECORDED";
              return (
                <li key={cp.dayNumber}>
                  <Link
                    href={`/reports/${activeReport.id}/observations/new`}
                    className={`schedule-card ${isDue ? "border-[var(--accent)]! bg-[var(--surface)]!" : ""}`}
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
                      <span className="block text-[13px] text-[var(--muted)]">
                        {cp.tasks} ·{" "}
                        {isRecorded ? "기록 완료" : isDue ? "오늘" : "관찰 일정"}
                      </span>
                    </span>
                    <FigmaIcon name="icon-chevron-muted" size={18} />
                  </Link>
                </li>
              );
            })}
          </ul>

          {/* PC 2-column detailed 3일 차 · 5일 차 안내 (Figma 152:1859) */}
          <div className="farmer-two-col space-y-4 lg:space-y-0">
            {day3 && (
              <section className="farmer-page-card">
                <div>
                  <p className="text-[13px] font-medium text-[var(--muted)]">
                    {formatShortDate(day3.dueDate)} · {cropLine}
                  </p>
                  <h2 className="mt-1 text-[22px] font-bold text-[var(--foreground)]">
                    같은 감귤을 다시 봐주세요
                  </h2>
                </div>

                <div className="flex items-start gap-3 rounded-2xl bg-[var(--fill)] p-4">
                  <FigmaIcon name="2d-citrus" size={34} />
                  <div className="min-w-0 flex-1">
                    <strong className="block text-[14px] font-bold text-[var(--foreground)]">
                      오늘 확인할 것
                    </strong>
                    <p className="mt-0.5 text-[13px] leading-relaxed text-[var(--muted)]">
                      {formatShortDate(activeReport.reportedAt)}에 찍은 과실의 상처가 그대로인지 살펴보세요. 같은 대상인지 알기 어려우면 메모에 남겨주세요.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="aspect-[4/3] overflow-hidden rounded-2xl border border-black/5">
                    <div
                      role="img"
                      aria-label="과실 상처 참고"
                      className="sample-photo-crop"
                      style={{ backgroundPositionX: "0%" }}
                    />
                  </div>
                  <div className="aspect-[4/3] overflow-hidden rounded-2xl border border-black/5">
                    <div
                      role="img"
                      aria-label="농지 참고"
                      className="sample-photo-crop"
                      style={{ backgroundPositionX: "50%" }}
                    />
                  </div>
                </div>

                <div className="flex items-center gap-3 rounded-2xl bg-[var(--success-bg)] px-4 py-3.5">
                  <FigmaIcon name="2d-check-complete" size={28} />
                  <div className="min-w-0 flex-1">
                    <strong className="block text-[14px] font-bold text-[var(--success-text)]">
                      관찰 기록 · 상처 재확인
                    </strong>
                    <p className="text-[12px] text-[var(--success-text)]/90">
                      {day3.state === "RECORDED"
                        ? "기존 상처를 재확인하고 사진을 남겼어요."
                        : "3일 차 관찰을 남기면 같은 신고번호에 연결돼요."}
                    </p>
                  </div>
                </div>
              </section>
            )}

            {day5 && (
              <section className="farmer-page-card">
                <div>
                  <p className="text-[13px] font-semibold text-[var(--active)]">
                    {formatShortDate(day5.dueDate)} · {cropLine}
                  </p>
                  <h2 className="mt-1 text-[22px] font-bold text-[var(--foreground)]">
                    변색과 낙과를 확인해요
                  </h2>
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  <figure className="space-y-1">
                    <div className="aspect-square overflow-hidden rounded-2xl border border-black/5">
                      <div
                        role="img"
                        aria-label="과실 상태"
                        className="sample-photo-crop"
                        style={{ backgroundPositionX: "0%" }}
                      />
                    </div>
                    <figcaption className="text-[12px] text-[var(--muted)]">과실 상태</figcaption>
                  </figure>
                  <figure className="space-y-1">
                    <div className="aspect-square overflow-hidden rounded-2xl border border-black/5">
                      <div
                        role="img"
                        aria-label="밭 전경"
                        className="sample-photo-crop"
                        style={{ backgroundPositionX: "50%" }}
                      />
                    </div>
                    <figcaption className="text-[12px] text-[var(--muted)]">밭 전경</figcaption>
                  </figure>
                  <figure className="space-y-1">
                    <div className="aspect-square overflow-hidden rounded-2xl border border-black/5">
                      <div
                        role="img"
                        aria-label="떨어진 감귤"
                        className="sample-photo-crop"
                        style={{ backgroundPositionX: "100%" }}
                      />
                    </div>
                    <figcaption className="text-[12px] text-[var(--muted)]">떨어진 감귤</figcaption>
                  </figure>
                </div>

                <div className="flex items-start gap-3 rounded-2xl bg-[var(--fill)] p-4">
                  <FigmaIcon name="2d-report" size={32} />
                  <div className="min-w-0 flex-1">
                    <strong className="block text-[14px] font-bold text-[var(--foreground)]">
                      사진과 추정 면적을 함께 기록해요
                    </strong>
                    <p className="mt-0.5 text-[12px] text-[var(--muted)]">
                      처음 신고한 내용에 이어서 저장돼요. 밭 정보는 다시 입력하지 않아도 돼요.
                    </p>
                  </div>
                </div>

                <Link
                  href={`/reports/${activeReport.id}/observations/new`}
                  className="design-button primary mt-auto"
                >
                  추가 피해 기록하기
                </Link>
              </section>
            )}
          </div>
        </>
      ) : (
        <div className="farmer-page-card">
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
        </div>
      )}

      <p className="demo-notice">예정된 관찰 날짜에 맞춰 피해 변화를 이어서 기록하세요.</p>

      <details className="demo-clock">
        <summary>관찰 날짜 이동 · 현재 {formatDate(clock.today)}</summary>
        <ClockControls />
      </details>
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
      <FarmerPcFooter />
      <FarmerNav active="schedule" />
    </>
  );
}
