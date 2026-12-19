import { io } from "next/cache";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { addObservation } from "@/app/actions";
import { api } from "@/app/lib/api";
import { toLocalInput } from "@/app/lib/format";
import { getDemoReport } from "@/app/lib/report-page";
import { ObservationForm } from "@/app/ui/observation-form";
import { Section, Skeleton } from "@/app/ui/parts";

async function NewObservation({ params }: Pick<PageProps<"/reports/[id]/observations/new">, "params">) {
  const { id } = await params;
  const { report } = await getDemoReport(id);
  if (report.status === "DRAFT") redirect(`/reports/${report.id}`);
  const clock = await api.clock();
  await io();
  return (
    <>
      <Link href={`/reports/${report.id}`} className="text-sm font-semibold text-emerald-800 underline">신고 상세로 돌아가기</Link>
      <Section title={report.reportNumber ?? "피해 신고"} description={report.location}>
        <ObservationForm action={addObservation.bind(null, report.id)} defaultObservedAt={toLocalInput(clock.now)} idempotencyKey={crypto.randomUUID()} />
      </Section>
    </>
  );
}

export default function Page({ params }: PageProps<"/reports/[id]/observations/new">) {
  return (
    <>
      <h1 className="text-3xl font-bold">추가 피해 기록</h1>
      <Suspense fallback={<Skeleton />}><NewObservation params={params} /></Suspense>
    </>
  );
}
