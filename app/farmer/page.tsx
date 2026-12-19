import Link from "next/link";
import { Suspense } from "react";
import { resetFarmerProfile } from "../actions";
import { api } from "../lib/api";
import { DEMO_FARMER_ID } from "../lib/demo";
import {
  getDisasterFormConfig,
  getReportingPeriodStatus,
} from "../lib/disaster-forms";
import { getFarmerProfile } from "../lib/farmer-session";
import { formatArea, formatDate, formatShortDate } from "../lib/format";
import { ClockControls } from "../ui/clock-controls";
import { FarmerNav } from "../ui/design-shell";
import { FarmerOnboarding } from "../ui/farmer-onboarding";
import { FarmerParcelSlider } from "../ui/farmer-parcel-slider";
import { FigmaIcon } from "../ui/figma-icon";
import { Skeleton } from "../ui/parts";
import { PwaInstallBanner } from "../ui/pwa-install-banner";
import { ReportList } from "../ui/report-list";

async function FarmerHome({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const [{ next }, profile, reports, clock, disasters] = await Promise.all([
    searchParams,
    getFarmerProfile(),
    api.myReports(DEMO_FARMER_ID),
    api.clock(),
    api.disasters(),
  ]);

  const disasterItems = disasters.map((disaster) => ({
    disaster,
    form: getDisasterFormConfig(disaster.disasterType),
    period: getReportingPeriodStatus(disaster, clock.today),
  }));
  const openDisasters = disasterItems.filter(({ period }) => period.isOpen);
  const primaryOpen = openDisasters[0] ?? null;
  const activeDisaster = primaryOpen ?? disasterItems[0] ?? null;

  // 최초 방문 또는 초기화 직후: 웹 헤더·하단 탭 바 없는 풀블리드 토스 온보딩 화면
  if (!profile) {
    const safeNext = next && next.startsWith("/") && !next.startsWith("//") ? next : "/farmer";
    return (
      <FarmerOnboarding
        nextPath={safeNext}
        openDisasterLabel={primaryOpen?.form.label}
        openDisasterBadge={primaryOpen?.period.badgeText}
      />
    );
  }

  const report = reports.find(({ status }) => status !== "DRAFT");
  const timeline = report ? await api.timeline(report.id) : null;
  const primaryRegion = profile.parcels[0]?.region || report?.region;
  const regionLabel = primaryRegion ? `서귀포시 ${primaryRegion}` : "서귀포시 남원읍";

  const newReportBase = activeDisaster
    ? `/reports/new?disasterId=${activeDisaster.disaster.id}`
    : "/reports/new";
  const parcels = profile.parcels;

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
      {/* 네이티브 모바일 앱 상단 바 (웹 브랜드 헤더 없이 위치·사용자 중심 1줄) */}
      <div className="mobile-app-bar border-b border-[var(--line)]">
        <div className="mobile-app-bar-inner px-5">
          <span className="inline-flex items-center gap-1.5 text-[15px] font-bold text-[var(--foreground)]">
            <FigmaIcon name="icon-pin-dark" size={18} />
            {regionLabel}
          </span>
          <div className="flex items-center gap-1.5">
            <form action={resetFarmerProfile}>
              <button
                type="submit"
                className="cursor-pointer rounded-full bg-[var(--fill)] px-2.5 py-1 text-[11.5px] font-bold text-[var(--muted)] transition hover:text-[var(--accent)]"
                title="등록한 농가 정보를 비우고 처음 정보 기입 화면부터 다시 테스트합니다"
              >
                처음부터 다시 테스트
              </button>
            </form>
            <Link
              href="/"
              className="rounded-full bg-[var(--fill)] px-2.5 py-1 text-[11.5px] font-bold text-[var(--foreground-2)]"
              title="역할 선택 화면으로 이동"
            >
              농민용
            </Link>
          </div>
        </div>
      </div>

      <main className="mobile-app-body with-nav">
        <div className="px-5 pt-4">
          <PwaInstallBanner />
        </div>

        {/* 풀블리드 시작 섹션: 바로 내 밭 선택해 피해 신고 */}
        <section className="space-y-4 bg-white px-5 py-5" aria-label="바로 피해 신고 시작">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              {primaryOpen ? (
                <>
                  <span className="day-pill">
                    {primaryOpen.form.label} 신고기간 진행 중 · {primaryOpen.period.badgeText}
                  </span>
                  <span className="text-[12px] font-medium text-[var(--muted)]">
                    {formatShortDate(primaryOpen.disaster.occurredAt)} 발생 ·{" "}
                    {formatShortDate(primaryOpen.disaster.reportingDeadline)}까지
                  </span>
                </>
              ) : activeDisaster ? (
                <span className="day-pill day-pill-amber">
                  {activeDisaster.form.label} 최초 신고기간 마감 (
                  {formatShortDate(activeDisaster.disaster.reportingDeadline)})
                </span>
              ) : null}
            </div>
            <h1 className="text-[23px] font-bold leading-[1.35] tracking-tight text-[var(--foreground)]">
              {profile.name}님, 피해가 있나요?
            </h1>
            <p className="text-[13.5px] leading-relaxed text-[var(--muted)]">
              {profile.bankName} {profile.accountNumber} · 본인 확인이 완료됐어요. 등록된 내 농지를
              확인하고 피해 신고를 시작해 보세요.
            </p>
          </div>

          <FarmerParcelSlider parcels={parcels} />

          <div className="flex flex-col gap-2">
            <Link href={newReportBase} className="design-button primary">
              <FigmaIcon name="icon-file-white" size={18} />
              {primaryOpen
                ? `${primaryOpen.form.label} 피해 신고 처음부터 시작하기`
                : "새 피해 신고 시작하기"}
            </Link>
            <Link
              href={`${newReportBase}${newReportBase.includes("?") ? "&" : "?"}step=farmland&mode=manual`}
              className="design-button full"
            >
              다른 밭 직접 입력
            </Link>
          </div>

          {openDisasters.length > 1 && (
            <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[12px]">
              <span className="font-semibold text-[var(--muted)]">진행 중인 재해:</span>
              {openDisasters.map(({ disaster, form, period }) => (
                <Link
                  key={disaster.id}
                  href={`/reports/new?disasterId=${disaster.id}`}
                  className="rounded-full bg-[var(--peach-soft)] px-2.5 py-1 font-bold text-[var(--active)] transition hover:brightness-[0.96]"
                >
                  {form.label} ({period.badgeText})
                </Link>
              ))}
            </div>
          )}
        </section>

        <div className="mobile-app-divider" />

        <section className="space-y-3.5 bg-white px-5 py-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="section-heading">내 신고</h2>
            <Link
              href="/reports"
              className="text-[13px] font-bold text-[var(--accent)] hover:underline"
            >
              전체 보기 →
            </Link>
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
                <div
                  className="damage-meter-fill"
                  style={{ width: `${Math.max(4, damagePct)}%` }}
                />
              </div>
            </div>
          )}
        </section>

        <div className="mobile-app-divider" />

        <section className="grid gap-3 bg-white px-5 py-5" aria-label="AI 촬영 및 보상 안내 바로가기">
          <Link
            href="/benefits"
            className="flex items-center justify-between gap-3 rounded-2xl border border-[#ffd8bf] bg-[#fff8f3] p-4 transition hover:brightness-[0.98]"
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
            href="/camera-guide?returnTo=/reports/new"
            className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--line)] bg-[var(--fill)] p-4 transition hover:bg-[var(--fill-soft)]"
          >
            <div className="flex min-w-0 flex-1 items-start gap-3">
              <FigmaIcon name="2d-ai-scan" size={38} />
              <div className="min-w-0 flex-1">
                <strong className="block text-[15px] font-bold text-[var(--foreground)]">
                  AI 촬영 가이드 · 즉시 분석
                </strong>
                <p className="mt-0.5 text-[12px] text-[var(--muted)]">
                  음성 안내로 거리·각도를 맞추고 손상률을 확인해요.
                </p>
              </div>
            </div>
            <FigmaIcon name="icon-chevron-muted" size={18} />
          </Link>
        </section>

        <div className="px-5 py-3">
          <details className="demo-clock">
            <summary>시연 날짜 제어 · 현재 {formatDate(clock.today)}</summary>
            <ClockControls />
          </details>
        </div>
      </main>

      <FarmerNav active="home" />
    </>
  );
}

export default function Page({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  return (
    <div className="mobile-app-viewport">
      <div className="mobile-app-shell">
        <Suspense
          fallback={
            <div className="p-5">
              <Skeleton />
            </div>
          }
        >
          <FarmerHome searchParams={searchParams} />
        </Suspense>
      </div>
    </div>
  );
}
