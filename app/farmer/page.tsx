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
import {
  FarmerHomeBannerCarousel,
  type HomeBannerSlide,
} from "../ui/farmer-home-banner-carousel";
import { FarmerAppHeader } from "../ui/farmer-app-header";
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
    return <FarmerOnboarding nextPath={safeNext} />;
  }

  const report = reports.find(({ status }) => status !== "DRAFT");
  const timeline = report ? await api.timeline(report.id) : null;
  const primaryRegion = profile.parcels[0]?.region || report?.region;

  // 열린 재해가 둘 이상이면 신고서 앞의 재해 선택 화면으로 보낸다.
  const newReportBase =
    openDisasters.length > 1 || !activeDisaster
      ? "/reports/new"
      : `/reports/new?disasterId=${activeDisaster.disaster.id}`;
  const parcels = profile.parcels;

  const latestArea =
    timeline?.entries
      .toReversed()
      .find(({ observation }) => observation.estimatedDamageAreaM2 != null)
      ?.observation.estimatedDamageAreaM2 ?? report?.initialDamageAreaM2 ?? null;
  const cultivation = report?.cultivationAreaM2 ?? null;
  const damagePct =
    cultivation && latestArea ? Math.min(100, Math.round((latestArea / cultivation) * 100)) : null;

  const bannerSlides: HomeBannerSlide[] = [
    ...(openDisasters.length > 0
      ? openDisasters.map(({ disaster, form, period }) => ({
          id: `disaster-${disaster.id}`,
          tone: "dark" as const,
          eyebrow:
            period.daysRemaining === 0
              ? `오늘 마감 · ${formatShortDate(disaster.reportingDeadline)}까지`
              : `${period.badgeText} · ${formatShortDate(disaster.reportingDeadline)}까지`,
          title: `${form.label} 피해 신고를 받고 있어요`,
          subtitle: `${formatShortDate(disaster.occurredAt)} 발생 · 지금 바로 신고하기`,
          icon: form.icon,
          href: `/reports/new?disasterId=${disaster.id}`,
        }))
      : activeDisaster
        ? [
            {
              id: `disaster-closed-${activeDisaster.disaster.id}`,
              tone: "neutral" as const,
              eyebrow: `${formatShortDate(activeDisaster.disaster.reportingDeadline)} 마감`,
              title: `${activeDisaster.form.label} 최초 신고 기간이 끝났어요`,
              subtitle: "기존 신고 내역에서 추가 기록을 확인할 수 있어요",
              icon: activeDisaster.form.icon,
              href: "/reports",
            },
          ]
        : []),
    {
      id: "photo-guide",
      tone: "neutral",
      eyebrow: "촬영 가이드",
      title: "피해 사진 3장, 이렇게 찍어 보세요",
      subtitle: "피해 부위 · 나무 전체 · 밭 전경 예시 보기",
      icon: "2d-camera",
      action: "photo-guide",
    },
    {
      id: "reports-status",
      tone: "blue",
      eyebrow: "내 신고 현황",
      title: "접수부터 현장조사까지 한눈에",
      subtitle: "신고서 진행 상태와 처리 내역 확인하기",
      icon: "2d-report",
      href: "/reports",
    },
  ];

  return (
    <>
      <FarmerAppHeader region={primaryRegion} resetAction={resetFarmerProfile} />

      <main className="mobile-app-body with-nav">
        <div className="px-5 pt-4">
          <PwaInstallBanner />
        </div>

        {/* 인사와 자동 슬라이드 안내 배너 */}
        <section className="space-y-5 bg-white px-5 py-5" aria-label="내 시설과 피해 신고">
          <div className="space-y-4">
            <FarmerHomeBannerCarousel slides={bannerSlides} />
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
            <div className="space-y-2.5 pt-1">
              <h2 className="text-[15px] font-bold text-[var(--foreground)]">
                지금 신고를 받는 재해 <span className="text-[var(--accent)]">{openDisasters.length}</span>
              </h2>
              <ul className="-mx-5 flex snap-x gap-2.5 overflow-x-auto px-5 pb-1 [scrollbar-width:none]">
                {openDisasters.map(({ disaster, form, period }) => {
                  const urgent = period.daysRemaining <= 3;
                  return (
                    <li key={disaster.id} className="shrink-0 snap-start">
                      <Link
                        href={`/reports/new?disasterId=${disaster.id}`}
                        className="flex w-[148px] flex-col gap-2 rounded-2xl border border-[var(--line)] bg-white p-3.5 transition hover:bg-[var(--fill)] active:scale-[0.98]"
                      >
                        <span className="flex items-center justify-between">
                          <FigmaIcon name={form.icon} size={36} />
                          <span
                            className={`rounded-full px-2 py-0.5 text-[12px] font-bold tabular-nums ${
                              urgent ? "bg-[#fdecec] text-[#d93025]" : "bg-[var(--fill)] text-[var(--foreground-2)]"
                            }`}
                          >
                            {period.badgeText}
                          </span>
                        </span>
                        <span>
                          <strong className="block text-[16px] font-bold text-[var(--foreground)]">{form.label}</strong>
                          <span className="mt-0.5 block text-[12.5px] text-[var(--muted)]">
                            {formatShortDate(disaster.reportingDeadline)}까지 신고
                          </span>
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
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
