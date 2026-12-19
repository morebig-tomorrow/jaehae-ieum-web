import { io } from "next/cache";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { api } from "@/app/lib/api";
import { getReportingPeriodStatus } from "@/app/lib/disaster-forms";
import { getFarmerProfile } from "@/app/lib/farmer-session";
import { Notice, Skeleton } from "@/app/ui/parts";
import { DesignHeader } from "@/app/ui/design-shell";
import { ReportForm, type WizardStep } from "@/app/ui/report-form";
import { TextReportForm } from "@/app/ui/text-report-form";
import { DisasterChoice } from "./disaster-choice";

function parseStep(value?: string): WizardStep {
  if (value === "farmland" || value === "details" || value === "photos") return value;
  return "applicant";
}

async function NewReport({
  searchParams,
}: {
  searchParams: Promise<{ disasterId?: string; step?: string; parcelId?: string; mode?: string }>;
}) {
  const [{ disasterId, step, parcelId, mode }, profile, disasters, clock] = await Promise.all([
    searchParams,
    getFarmerProfile(),
    api.disasters(),
    api.clock(),
  ]);

  if (!profile) {
    const query = new URLSearchParams();
    if (disasterId) query.set("disasterId", disasterId);
    if (step) query.set("step", step);
    if (parcelId) query.set("parcelId", parcelId);
    if (mode) query.set("mode", mode);
    const target = query.toString() ? `/reports/new?${query.toString()}` : "/reports/new";
    redirect(`/farmer?next=${encodeURIComponent(target)}`);
  }

  if (!disasters.length) return <Notice>선택할 재해 사건이 없습니다.</Notice>;

  const requested = disasterId ? disasters.find((d) => String(d.id) === disasterId) : undefined;
  const openDisasters = disasters.filter((d) => getReportingPeriodStatus(d, clock.today).isOpen);
  const firstOpen = openDisasters[0];

  // 신고 기간이 열린 재해가 둘 이상이면 신고서 앞에서 하나를 고르게 한다.
  if (!requested && openDisasters.length > 1 && mode !== "text") {
    return (
      <DisasterChoice
        disasters={openDisasters}
        todayYmd={clock.today}
        carry={{ step, parcelId, mode }}
      />
    );
  }
  const initialDisaster = requested ?? firstOpen ?? disasters[0];

  await io();
  if (mode === "text") {
    return (
      <>
        <DesignHeader back="/reports/new" title="사진 없이 글로 신고" farmerNavActive="reports" />
        <div className="p-5">
          <TextReportForm disaster={initialDisaster} idempotencyKey={crypto.randomUUID()} />
        </div>
      </>
    );
  }
  return (
    <ReportForm
      disasters={disasters}
      farmland={{ source: "demo", parcels: profile.parcels }}
      profile={profile}
      defaultDisasterId={initialDisaster.id}
      backHref={openDisasters.length > 1 ? "/reports/new" : "/farmer"}
      initialStep={parseStep(step)}
      initialParcelId={parcelId}
      initialFarmlandMode={mode === "manual" ? "manual" : undefined}
      todayYmd={clock.today}
      idempotencyKey={crypto.randomUUID()}
    />
  );
}

export default function Page({
  searchParams,
}: {
  searchParams: Promise<{ disasterId?: string; step?: string; parcelId?: string; mode?: string }>;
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
          <NewReport searchParams={searchParams} />
        </Suspense>
      </div>
    </div>
  );
}
