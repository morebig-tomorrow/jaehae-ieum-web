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
import { formatArea, formatShortDate } from "../lib/format";
import { FarmerNav } from "../ui/design-shell";
import { DisasterPeriodBanner } from "../ui/disaster-period-banner";
import { AiCameraGuideButton } from "../ui/photo-tips-sheet";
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
        openDisasterDays={primaryOpen?.period.daysRemaining}
        openDisasterDeadline={primaryOpen ? formatShortDate(primaryOpen.disaster.reportingDeadline) : undefined}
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
          <form action={resetFarmerProfile}>
            <button
              type="submit"
              className="inline-flex min-w-0 cursor-pointer items-center gap-1.5 whitespace-nowrap text-[15px] font-bold text-[var(--foreground)] transition hover:opacity-75"
              title="등록한 농가 정보를 비우고 처음부터 다시 테스트합니다"
            >
              <FigmaIcon name="icon-pin-dark" size={18} />
              {regionLabel}
            </button>
          </form>
          <div className="flex items-center gap-1.5">
            <AiCameraGuideButton />
          </div>
        </div>
      </div>

      <main className="mobile-app-body with-nav">
        <div className="px-5 pt-4">
          <PwaInstallBanner />
        </div>

        {/* 인사와 진행 중인 재해 신고기간 */}
        <section className="space-y-5 bg-white px-5 py-5" aria-label="내 시설과 피해 신고">
          <div className="space-y-4">
            {primaryOpen ? (
              <DisasterPeriodBanner
                label={primaryOpen.form.label}
                badgeText={primaryOpen.period.badgeText}
                daysRemaining={primaryOpen.period.daysRemaining}
                occurredText={formatShortDate(primaryOpen.disaster.occurredAt)}
                deadlineText={formatShortDate(primaryOpen.disaster.reportingDeadline)}
              />
            ) : activeDisaster ? (
              <DisasterPeriodBanner
                label={activeDisaster.form.label}
                badgeText={activeDisaster.period.badgeText}
                deadlineText={formatShortDate(activeDisaster.disaster.reportingDeadline)}
                closed
              />
            ) : null}
            <h1 className="text-[23px] font-bold leading-[1.35] tracking-tight text-[var(--foreground)]">
              {profile.name}님, 피해가 있나요?
            </h1>
          </div>

          <div className="space-y-3">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="section-heading">내 시설 {parcels.length}곳</h2>
            </div>
            <p className="text-[13px] leading-relaxed text-[var(--muted)]">
              등록한 농지와 시설이에요. 피해가 생긴 곳을 골라 바로 신고하세요.
            </p>
            <FarmerParcelSlider
              parcels={parcels}
              reports={reports.filter((r) => !activeDisaster || r.disasterEventId === activeDisaster.disaster.id)}
              newReportBase={newReportBase}
            />
            <Link
              href={`${newReportBase}${newReportBase.includes("?") ? "&" : "?"}step=farmland&mode=manual`}
              className="flex items-center justify-center gap-1 py-1.5 text-[13.5px] font-bold text-[var(--foreground-2)] hover:text-[var(--accent)]"
            >
              목록에 없는 곳 신고하기
              <FigmaIcon name="icon-chevron-muted" size={16} />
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
            <h2 className="section-heading">
              내 신고 <span className="text-[var(--muted)]">{reports.length}</span>
            </h2>
            {reports.length > 3 && (
              <Link
                href="/reports"
                className="inline-flex items-center gap-0.5 text-[13.5px] font-semibold text-[var(--muted)] hover:text-[var(--foreground)]"
              >
                전체 보기
                <FigmaIcon name="icon-chevron-muted" size={16} />
              </Link>
            )}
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
