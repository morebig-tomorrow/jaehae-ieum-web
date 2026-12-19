import Link from "next/link";
import { Suspense } from "react";
import { api } from "../lib/api";
import { DEMO_FARMER_ID } from "../lib/demo";
import {
  getDisasterFormConfig,
  getReportingPeriodStatus,
} from "../lib/disaster-forms";
import { formatArea, formatDate, formatShortDate } from "../lib/format";
import { ClockControls } from "../ui/clock-controls";
import { DesignHeader, FarmerNav, FarmerPcFooter } from "../ui/design-shell";
import { FigmaIcon } from "../ui/figma-icon";
import { Skeleton } from "../ui/parts";
import { ReportList } from "../ui/report-list";

async function FarmerHome() {
  const [reports, clock, disasters] = await Promise.all([
    api.myReports(DEMO_FARMER_ID),
    api.clock(),
    api.disasters(),
  ]);
  const report = reports.find(({ status }) => status !== "DRAFT");
  const timeline = report ? await api.timeline(report.id) : null;
  const due = timeline?.checkpoints.findLast(({ state }) => state === "DUE");
  const checkpoints = timeline?.checkpoints ?? [];
  const citrus = !report || report.cropType?.includes("감귤");
  const regionLabel = report?.region ? `서귀포시 ${report.region}` : "서귀포시 남원읍";

  const disasterItems = disasters.map((disaster) => ({
    disaster,
    form: getDisasterFormConfig(disaster.disasterType),
    period: getReportingPeriodStatus(disaster, clock.today),
  }));
  const openDisasters = disasterItems.filter(({ period }) => period.isOpen);
  const primaryOpen = openDisasters[0] ?? null;
  const latestClosed = !primaryOpen ? disasterItems[0] ?? null : null;
  const newReportHref = primaryOpen
    ? `/reports/new?disasterId=${primaryOpen.disaster.id}`
    : "/reports/new";

  const latestArea =
    timeline?.entries
      .toReversed()
      .find(({ observation }) => observation.estimatedDamageAreaM2 != null)
      ?.observation.estimatedDamageAreaM2 ?? report?.initialDamageAreaM2 ?? null;
  const cultivation = report?.cultivationAreaM2 ?? null;
  const damagePct =
    cultivation && latestArea ? Math.min(100, Math.round((latestArea / cultivation) * 100)) : null;

  return (
    <>
      <div className="farmer-location-bar farmer-mobile-only">
        <span className="farmer-location">
          <FigmaIcon name="icon-pin-dark" size={20} />
          {regionLabel}
        </span>
        <Link href="/" className="farmer-role-chip" title="역할 선택 화면으로 이동">
          농민용
        </Link>
      </div>

      {/* 현재 진행 중인 피해 신고기간 안내 배너 */}
      {openDisasters.length === 1 && primaryOpen ? (
        <section className="farmer-page-card" aria-label="현재 피해 신고기간 안내">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex min-w-0 flex-1 items-start gap-3.5">
              <FigmaIcon name="2d-report" size={44} />
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="day-pill">신고기간 진행 중 · {primaryOpen.period.badgeText}</span>
                  <span className="text-[12px] font-medium text-[var(--muted)]">
                    {formatShortDate(primaryOpen.disaster.occurredAt)} 발생 ·{" "}
                    {formatShortDate(primaryOpen.disaster.reportingDeadline)}까지
                  </span>
                </div>
                <h1 className="text-[20px] font-bold tracking-tight text-[var(--foreground)]">
                  지금은 {primaryOpen.form.label} 피해 신고기간이에요
                </h1>
                <p className="text-[13px] leading-relaxed text-[var(--muted)]">
                  {primaryOpen.form.formTitle}가 자동으로 열려요. {primaryOpen.form.summary}
                </p>
              </div>
            </div>
            <Link
              href={newReportHref}
              className="design-button primary max-[899px]:w-full min-[900px]:w-auto min-[900px]:px-6"
            >
              <FigmaIcon name="icon-file-white" size={18} />
              {primaryOpen.form.label} 피해 신고하기
            </Link>
          </div>
        </section>
      ) : openDisasters.length > 1 ? (
        <section className="farmer-page-card" aria-label="진행 중인 피해 신고기간 목록">
          <div className="flex items-start gap-3">
            <FigmaIcon name="2d-report" size={40} />
            <div>
              <span className="day-pill">신고기간 진행 중 · {openDisasters.length}건</span>
              <h1 className="mt-1 text-[20px] font-bold tracking-tight text-[var(--foreground)]">
                지금 신고할 수 있는 재해가 {openDisasters.length}건 있어요
              </h1>
              <p className="mt-0.5 text-[13px] text-[var(--muted)]">
                해당 피해를 선택하면 그 재해에 맞는 신고 서식이 바로 열려요.
              </p>
            </div>
          </div>
          <ul className="grid gap-2.5 sm:grid-cols-2">
            {openDisasters.map(({ disaster, form, period }) => (
              <li key={disaster.id}>
                <Link
                  href={`/reports/new?disasterId=${disaster.id}`}
                  className="flex items-center justify-between gap-3 rounded-2xl bg-[var(--fill)] p-3.5 transition hover:bg-[var(--peach-soft)]"
                >
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      <strong className="text-[15px] font-bold text-[var(--foreground)]">
                        {form.formTitle}
                      </strong>
                      <span className="rounded-full bg-[var(--peach-soft)] px-2 py-0.5 text-[11px] font-bold text-[var(--active)]">
                        {period.badgeText}
                      </span>
                    </span>
                    <span className="mt-0.5 block text-[12px] text-[var(--muted)]">
                      {formatShortDate(disaster.reportingDeadline)}까지 · {form.summary}
                    </span>
                  </span>
                  <FigmaIcon name="icon-chevron-muted" size={18} />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : latestClosed ? (
        <section className="callout-amber" aria-label="신고기간 마감 안내">
          <div className="callout-amber-title">
            <FigmaIcon name="2d-notice-warn" size={24} />
            {latestClosed.form.label} 최초 신고기간이 지났어요 (
            {formatShortDate(latestClosed.disaster.reportingDeadline)} 마감)
          </div>
          <p>
            이미 접수한 신고가 있다면 아래 &lsquo;추가 피해 기록하기&rsquo;로 기한 후 관찰 기록을 이어서 남길 수 있어요. 공식 보완 접수 여부는 담당자가 검토해요.
          </p>
        </section>
      ) : null}

      <div className="farmer-home-grid space-y-4 lg:space-y-0">
        {/* Left main column (Mobile: stacked, PC: left 1fr) */}
        <div className="flex flex-col gap-4">
          <section className="monitor-card">
            <div className="monitor-card-top">
              <div className="monitor-card-copy">
                <p className="day-pill">
                  <FigmaIcon name="icon-calendar-orange" size={16} />
                  {due
                    ? `${formatShortDate(clock.now)} · ${due.dayNumber}일 차 관찰`
                    : `${formatShortDate(clock.now)} · 관찰 안내`}
                </p>
                <h2>
                  {citrus ? (
                    <>
                      감귤이 더{" "}
                      <br className="farmer-mobile-only" />
                      상했나요?
                    </>
                  ) : (
                    <>
                      피해가 더{" "}
                      <br className="farmer-mobile-only" />
                      달라졌나요?
                    </>
                  )}
                </h2>
                <p>
                  {report
                    ? "새 증상을 간단히 남기면 기존 신고번호에 이어서 자동으로 기록돼요."
                    : "새 피해 신고를 남기면 이어서 관찰할 수 있어요."}
                </p>
              </div>
              <div className="monitor-photo" aria-hidden="true">
                <div className="monitor-photo-crop" />
              </div>
            </div>

            <div className="monitor-actions">
              {report ? (
                <Link
                  className="design-button primary"
                  href={`/reports/${report.id}/observations/new`}
                >
                  <FigmaIcon name="icon-plus-white" size={20} />
                  추가 피해 기록하기
                </Link>
              ) : (
                <Link className="design-button primary" href={newReportHref}>
                  <FigmaIcon name="icon-plus-white" size={20} />
                  {primaryOpen ? `${primaryOpen.form.label} 피해 신고하기` : "첫 피해 신고하기"}
                </Link>
              )}
              <Link href={newReportHref} className="design-button farmer-pc-only">
                {primaryOpen ? `${primaryOpen.form.label} 새 신고` : "새 피해 신고하기"}
              </Link>
            </div>
          </section>

          <Link
            href={newReportHref}
            className="design-button full farmer-secondary-cta farmer-mobile-only"
          >
            <FigmaIcon name="icon-file-dark" size={20} />
            {primaryOpen ? `${primaryOpen.form.label} 새 피해 신고하기` : "새 피해 신고하기"}
          </Link>

          <div className="farmer-divider farmer-mobile-only" />

          <section className="farmer-page-card farmer-card-mobile-plain">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="section-heading">내 신고 ({reports.length} / 10건)</h2>
              <p className="support-text text-[13px]">최대 10건까지 계속 추가할 수 있어요.</p>
            </div>
            <ReportList reports={reports.slice(0, 3)} />
            {cultivation != null && latestArea != null && damagePct != null && (
              <div className="damage-meter">
                <div className="damage-meter-head">
                  <span className="damage-meter-label">
                    전체 {formatArea(cultivation)} 대비 누적 추정 피해
                  </span>
                  <span className="damage-meter-value">
                    {formatArea(latestArea)} (약 {damagePct}%)
                  </span>
                </div>
                <div className="damage-meter-track">
                  <div className="damage-meter-fill" style={{ width: `${Math.max(4, damagePct)}%` }} />
                </div>
              </div>
            )}
          </section>

          {/* AX 빠른 안내: 예상 피해보상·지원금 & AI 촬영 가이드 (모바일/PC 공통) */}
          <section className="grid gap-3 sm:grid-cols-2" aria-label="AI 촬영 및 보상 안내 바로가기">
            <Link
              href="/benefits"
              className="flex items-center justify-between gap-3 rounded-[18px] border border-[#ffd8bf] bg-[#fff8f3] p-4 transition hover:brightness-[0.98]"
            >
              <div className="min-w-0 flex-1">
                <span className="inline-block rounded-full bg-[var(--accent)] px-2 py-0.5 text-[10.5px] font-bold text-white">
                  2026 농식품부 기준
                </span>
                <strong className="mt-1.5 block text-[15px] font-bold text-[var(--foreground)]">
                  예상 피해보상 · 지원 안내
                </strong>
                <p className="mt-0.5 text-[12px] text-[var(--muted)]">
                  농약대·정책자금 감면과 제외 사례를 한눈에 확인해요.
                </p>
              </div>
              <FigmaIcon name="icon-chevron-dark" size={18} />
            </Link>
            <Link
              href="/reports/new#guided-photos"
              className="flex items-center justify-between gap-3 rounded-[18px] border border-[var(--line)] bg-white p-4 transition hover:bg-[var(--fill)]"
            >
              <div className="flex min-w-0 flex-1 items-start gap-3">
                <FigmaIcon name="2d-ai-scan" size={38} />
                <div className="min-w-0 flex-1">
                  <strong className="block text-[15px] font-bold text-[var(--foreground)]">
                    AI 촬영 가이드 · 즉시 분석
                  </strong>
                  <p className="mt-0.5 text-[12px] text-[var(--muted)]">
                    부위별로 사진을 올리고 다시 찍어야 하는지 확인해요.
                  </p>
                </div>
              </div>
              <FigmaIcon name="icon-chevron-muted" size={18} />
            </Link>
          </section>
        </div>

        {/* Right sidebar column on PC (Figma 134:98) */}
        <aside className="farmer-pc-only flex flex-col gap-4">
          <section className="farmer-page-card">
            <h2 className="section-heading">다시 살펴볼 날짜</h2>
            {report && checkpoints.length > 0 ? (
              <ul className="space-y-2.5">
                {checkpoints.map((cp) => {
                  const isDue = cp.state === "DUE";
                  return (
                    <li key={cp.dayNumber}>
                      <Link
                        href={`/reports/${report.id}/observations/new`}
                        className={
                          isDue
                            ? "flex items-center gap-3 rounded-2xl bg-[var(--peach-soft)] p-3.5 transition hover:brightness-[0.98]"
                            : "flex items-center gap-3 rounded-2xl bg-[var(--fill)] p-3.5 transition hover:bg-[var(--fill-soft)]"
                        }
                      >
                        <FigmaIcon name="2d-calendar" size={38} />
                        <span className="min-w-0 flex-1">
                          <strong
                            className={`block text-[15px] font-bold ${
                              isDue ? "text-[var(--active)]" : "text-[var(--foreground)]"
                            }`}
                          >
                            {formatShortDate(cp.dueDate)} · {cp.dayNumber}일 차
                          </strong>
                          <span className="block text-[13px] text-[var(--muted)]">{cp.tasks}</span>
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="support-text">신고를 제출하면 3일·5일 관찰 일정이 표시돼요.</p>
            )}
          </section>

          <section className="farmer-page-card">
            <div className="flex items-center justify-between gap-2">
              <h2 className="section-heading">다건 신고 · 진행 안내</h2>
              <Link
                href="/benefits"
                className="text-[12.5px] font-bold text-[var(--accent)] hover:underline"
              >
                보상·지원 보기 →
              </Link>
            </div>
            <div className="space-y-2.5">
              <div className="flex items-start gap-3 rounded-2xl bg-[var(--fill)] p-3.5">
                <FigmaIcon name="2d-citrus" size={34} />
                <div className="min-w-0 flex-1">
                  <strong className="block text-[14px] font-bold text-[var(--foreground)]">
                    최대 10건까지 계속 추가해요
                  </strong>
                  <p className="mt-0.5 text-[12px] leading-relaxed text-[var(--muted)]">
                    피해 1건만 먼저 등록해도 다른 밭·작물 피해를 10개까지 이어서 추가할 수 있어요.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3 rounded-2xl bg-[var(--fill)] p-3.5">
                <FigmaIcon name="2d-report" size={34} />
                <div className="min-w-0 flex-1">
                  <strong className="block text-[14px] font-bold text-[var(--foreground)]">
                    현장조사에서 최종 확인해요
                  </strong>
                  <p className="mt-0.5 text-[12px] leading-relaxed text-[var(--muted)]">
                    정확한 피해 면적과 인정 범위는 담당자 현장조사로 확정됩니다.
                  </p>
                </div>
              </div>
            </div>
          </section>

          <details className="demo-clock px-2">
            <summary>시연 날짜 제어 · 현재 {formatDate(clock.today)}</summary>
            <ClockControls />
          </details>
        </aside>
      </div>

      <details className="demo-clock farmer-mobile-only">
        <summary>시연 날짜 제어 · 현재 {formatDate(clock.today)}</summary>
        <ClockControls />
      </details>
    </>
  );
}

export default function Page() {
  return (
    <>
      <DesignHeader borderless farmerNavActive="home" />
      <div className="farmer-home-surface">
        <main className="farmer-width farmer-responsive-width farmer-main farmer-responsive-main">
          <Suspense fallback={<Skeleton />}>
            <FarmerHome />
          </Suspense>
        </main>
      </div>
      <FarmerPcFooter />
      <FarmerNav active="home" />
    </>
  );
}
