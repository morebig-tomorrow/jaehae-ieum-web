import { io } from "next/cache";
import { Suspense } from "react";
import { api } from "@/app/lib/api";
import { DEMO_FARMER_ID } from "@/app/lib/demo";
import { getFarmlandDirectory } from "@/app/lib/farmland";
import { toLocalInput } from "@/app/lib/format";
import { Notice, Skeleton } from "@/app/ui/parts";
import { DemoNotice, DesignHeader } from "@/app/ui/design-shell";
import { ReportForm } from "@/app/ui/report-form";

async function NewReport() {
  const [disasters, clock, farmland] = await Promise.all([
    api.disasters(),
    api.clock(),
    getFarmlandDirectory(DEMO_FARMER_ID).catch(() => null),
  ]);
  if (!disasters.length) return <Notice>선택할 재해 사건이 없습니다.</Notice>;
  await io();
  return (
    <ReportForm
      farmland={farmland}
      disasters={disasters}
      defaultObservedAt={toLocalInput(clock.now)}
      idempotencyKey={crypto.randomUUID()}
    />
  );
}

export default function Page() {
  return (
    <>
      <DesignHeader back="/farmer" title="새 피해 신고" borderless farmerNavActive="reports" />
      <div className="farmer-home-surface">
        <main className="farmer-width farmer-responsive-width farmer-main farmer-responsive-main form-main">
          <Suspense fallback={<Skeleton />}>
            <NewReport />
          </Suspense>
          <DemoNotice />
        </main>
      </div>
    </>
  );
}
