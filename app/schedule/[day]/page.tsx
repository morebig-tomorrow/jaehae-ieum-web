import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { api } from "../../lib/api";
import { DEMO_FARMER_ID } from "../../lib/demo";
import { DesignHeader } from "../../ui/design-shell";
import { Skeleton } from "../../ui/parts";
import { Day3Guide, Day5Guide } from "../day-guides";

type DayPageProps = PageProps<"/schedule/[day]">;

/** 날짜별 관찰 안내: 3일 차는 Figma 16, 5일 차는 Figma 17. */
async function DayGuide({ params, searchParams }: DayPageProps) {
  const [{ day }, { reportId }] = await Promise.all([params, searchParams]);
  const dayNumber = Number(day);
  const reports = await api.myReports(DEMO_FARMER_ID);
  const submitted = reports.filter(({ status }) => status !== "DRAFT");
  const report = reportId ? submitted.find(({ id }) => String(id) === reportId) : submitted[0];
  if (!report) notFound();
  const timeline = await api.timeline(report.id);
  const checkpoint = timeline.checkpoints.find(
    (cp) => cp.dayNumber === dayNumber,
  );
  if (!checkpoint) notFound();

  const cropLine = [report.region ?? "", report.cropType ?? "작물 미입력"]
    .join(" ")
    .trim();
  const next = timeline.checkpoints.find((cp) => cp.dayNumber > dayNumber);
  const isLast = !next;

  return (
    <>
      <DesignHeader
        back={`/schedule?reportId=${report.id}`}
        title={`${dayNumber}일 차 다시 살펴보기`}
        borderless
        farmerNavActive="schedule"
      />
      <div className="farmer-home-surface farmer-plain with-fixed-actions">
        <main className="farmer-width farmer-responsive-width farmer-main farmer-responsive-main">
          <div className="mx-auto w-full max-w-[560px]">
            <section className="farmer-page-card farmer-card-mobile-plain">
              {dayNumber === 3 ? (
                <Day3Guide
                  checkpoint={checkpoint}
                  cropLine={cropLine}
                  reportedAt={report.reportedAt}
                  heading="h1"
                />
              ) : (
                <Day5Guide
                  checkpoint={checkpoint}
                  cropLine={cropLine}
                  heading="h1"
                />
              )}
              <div className="fixed-actions">
                {isLast ? (
                  <Link href="/reports" className="design-button primary">
                    내 신고 보기
                  </Link>
                ) : (
                  <>
                    <Link
                      href={`/schedule/${next.dayNumber}?reportId=${report.id}`}
                      className="design-button primary"
                    >
                      {next.dayNumber}일 차 안내 보기
                    </Link>
                    <Link
                      href={`/reports/${report.id}`}
                      className="design-button ghost"
                    >
                      신고 상세 보기
                    </Link>
                  </>
                )}
              </div>
            </section>
          </div>
        </main>
      </div>
    </>
  );
}

export default function Page({ params, searchParams }: DayPageProps) {
  return (
    <Suspense
      fallback={
        <main className="farmer-width farmer-main">
          <Skeleton />
        </main>
      }
    >
      <DayGuide params={params} searchParams={searchParams} />
    </Suspense>
  );
}
