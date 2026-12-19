import { io } from "next/cache";
import { Suspense } from "react";
import { api } from "@/app/lib/api";
import { DEMO_FARMER_ID } from "@/app/lib/demo";
import { getReportingPeriodStatus } from "@/app/lib/disaster-forms";
import { getFarmlandDirectory } from "@/app/lib/farmland";
import { toLocalInput } from "@/app/lib/format";
import { Notice, Skeleton } from "@/app/ui/parts";
import { DemoNotice, DesignHeader } from "@/app/ui/design-shell";
import { ReportForm } from "@/app/ui/report-form";

async function NewReport({
  searchParams,
}: {
  searchParams: Promise<{ disasterId?: string }>;
}) {
  const [{ disasterId }, disasters, clock, farmland] = await Promise.all([
    searchParams,
    api.disasters(),
    api.clock(),
    getFarmlandDirectory(DEMO_FARMER_ID).catch(() => null),
  ]);
  if (!disasters.length) return <Notice>선택할 재해 사건이 없습니다.</Notice>;

  const requested = disasterId ? disasters.find((d) => String(d.id) === disasterId) : undefined;
  const firstOpen = disasters.find((d) => getReportingPeriodStatus(d, clock.today).isOpen);
  const initialDisaster = requested ?? firstOpen ?? disasters[0];

  await io();
  return (
    <ReportForm
      farmland={farmland}
      disasters={disasters}
      defaultDisasterId={String(initialDisaster.id)}
      todayYmd={clock.today}
      defaultObservedAt={toLocalInput(clock.now)}
      idempotencyKey={crypto.randomUUID()}
    />
  );
}

export default function Page({
  searchParams,
}: {
  searchParams: Promise<{ disasterId?: string }>;
}) {
  return (
    <>
      <DesignHeader back="/farmer" title="새 피해 신고" borderless farmerNavActive="reports" />
      <div className="farmer-home-surface">
        <main className="farmer-width farmer-responsive-width farmer-main farmer-responsive-main form-main">
          <Suspense fallback={<Skeleton />}>
            <NewReport searchParams={searchParams} />
          </Suspense>
          <DemoNotice />
        </main>
      </div>
    </>
  );
}
