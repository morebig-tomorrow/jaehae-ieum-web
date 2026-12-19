import { io } from "next/cache";
import { Suspense } from "react";
import { api } from "@/app/lib/api";
import { DEMO_FARMER_ID } from "@/app/lib/demo";
import { getFarmlandDirectory } from "@/app/lib/farmland";
import { toLocalInput } from "@/app/lib/format";
import { Notice, Skeleton } from "@/app/ui/parts";
import { DemoNotice, DesignHeader } from "@/app/ui/design-shell";
import { ReportSteps } from "@/app/ui/report-steps";
import { ReportForm } from "@/app/ui/report-form";

async function NewReport() {
  const [disasters, clock, farmland] = await Promise.all([
    api.disasters(),
    api.clock(),
    getFarmlandDirectory(DEMO_FARMER_ID).catch(() => null),
  ]);
  if (!disasters.length) return <Notice>선택할 재해 사건이 없습니다.</Notice>;
  await io();
  return <ReportForm farmland={farmland} disasters={disasters} defaultObservedAt={toLocalInput(clock.now)} idempotencyKey={crypto.randomUUID()} />;
}

export default function Page() {
  return (
    <>
      <DesignHeader back="/farmer" title="새 피해 신고" />
      <main className="farmer-width farmer-main form-main">
        <div>
          <h1 className="screen-title">피해 정보를 입력해요</h1>
          <p className="support-text">예시 값을 참고해 신고 절차를 살펴보세요.</p>
        </div>
        <ReportSteps step={1} />
        <Suspense fallback={<Skeleton />}><NewReport /></Suspense>
        <DemoNotice />
      </main>
    </>
  );
}
