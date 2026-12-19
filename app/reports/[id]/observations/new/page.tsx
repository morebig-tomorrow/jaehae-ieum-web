import { io } from "next/cache";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { addObservation } from "@/app/actions";
import { api } from "@/app/lib/api";
import { formatArea, formatShortDate, toLocalInput } from "@/app/lib/format";
import { getDemoReport } from "@/app/lib/report-page";
import { DemoNotice, DesignHeader } from "@/app/ui/design-shell";
import { ObservationForm } from "@/app/ui/observation-form";
import { Skeleton } from "@/app/ui/parts";

async function NewObservation({ params }: Pick<PageProps<"/reports/[id]/observations/new">, "params">) {
  const { id } = await params;
  const { report } = await getDemoReport(id);
  if (report.status === "DRAFT") redirect(`/reports/${report.id}`);
  const clock = await api.clock();
  await io();
  return (
    <>
      <DesignHeader back={`/reports/${report.id}`} title="추가 피해 기록" />
      <main className="farmer-width farmer-main form-main">
        <div>
          <h1 className="screen-title">오늘 달라진 점</h1>
          <p className="support-text">{[report.region, report.cropType].filter(Boolean).join(" ")} · {formatShortDate(report.reportedAt)} 신고에 추가</p>
        </div>
        <ObservationForm
          action={addObservation.bind(null, report.id)}
          defaultObservedAt={toLocalInput(clock.now)}
          idempotencyKey={crypto.randomUUID()}
          initialArea={report.initialDamageAreaM2 == null ? undefined : formatArea(report.initialDamageAreaM2)}
        />
        <DemoNotice />
      </main>
    </>
  );
}

export default function Page({ params }: PageProps<"/reports/[id]/observations/new">) {
  return <Suspense fallback={<main className="farmer-width farmer-main"><Skeleton /></main>}><NewObservation params={params} /></Suspense>;
}
