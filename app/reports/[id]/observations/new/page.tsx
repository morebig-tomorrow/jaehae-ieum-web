import { io } from "next/cache";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { addObservation } from "@/app/actions";
import { api } from "@/app/lib/api";
import { formatArea, formatShortDate, toLocalInput } from "@/app/lib/format";
import { getDemoReport } from "@/app/lib/report-page";
import { DemoNotice, DesignHeader } from "@/app/ui/design-shell";
import { FigmaIcon } from "@/app/ui/figma-icon";
import { ObservationForm } from "@/app/ui/observation-form";
import { Skeleton } from "@/app/ui/parts";

async function NewObservation({
  params,
}: Pick<PageProps<"/reports/[id]/observations/new">, "params">) {
  const { id } = await params;
  const { report } = await getDemoReport(id);
  if (report.status === "DRAFT") redirect(`/reports/${report.id}`);
  const [clock, disasters] = await Promise.all([api.clock(), api.disasters()]);
  const disaster = disasters.find((d) => d.id === report.disasterEventId);
  await io();
  return (
    <>
      <DesignHeader
        back={`/reports/${report.id}`}
        title="추가 피해 기록"
        borderless
        farmerNavActive="schedule"
      />
      <div className="farmer-home-surface farmer-plain with-fixed-actions">
        <main className="farmer-width farmer-responsive-width farmer-main farmer-responsive-main form-main">
          <div className="farmer-home-grid space-y-4 lg:space-y-0">
            <section className="farmer-page-card farmer-card-mobile-plain">
              <div>
                <h1 className="screen-title">오늘 달라진 점을 남겨요</h1>
                <p className="support-text">
                  {[report.region, report.cropType].filter(Boolean).join(" ")} ·{" "}
                  {formatShortDate(report.reportedAt)} 신고
                  {report.reportNumber ? `(${report.reportNumber})` : ""}에 이어서 저장됩니다.
                </p>
              </div>
              <ObservationForm
                action={addObservation.bind(null, report.id)}
                disasterType={disaster?.disasterType}
                damageItems={report.damageItems}
                defaultObservedAt={toLocalInput(clock.now)}
                idempotencyKey={crypto.randomUUID()}
                initialArea={
                  report.initialDamageAreaM2 == null
                    ? undefined
                    : formatArea(report.initialDamageAreaM2)
                }
                cultivationAreaM2={report.cultivationAreaM2}
              />
              <DemoNotice />
            </section>

            <aside className="farmer-pc-only flex flex-col gap-4">
              <div className="farmer-page-card">
                <FigmaIcon name="2d-citrus" size={42} />
                <strong className="text-[17px] font-bold">원본 신고에 이어서 기록돼요</strong>
                <p className="support-text">
                  최초 신고한{" "}
                  {report.initialDamageAreaM2 != null
                    ? formatArea(report.initialDamageAreaM2)
                    : "기록"}
                  은 수정되지 않고 그대로 보존되며, 오늘 남긴 관찰 내용과 사진이 새 타임라인 항목으로 연결됩니다.
                </p>
              </div>
            </aside>
          </div>
        </main>
      </div>
    </>
  );
}

export default function Page({
  params,
}: PageProps<"/reports/[id]/observations/new">) {
  return (
    <Suspense
      fallback={
        <main className="farmer-width farmer-main">
          <Skeleton />
        </main>
      }
    >
      <NewObservation params={params} />
    </Suspense>
  );
}
