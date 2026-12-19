import { Suspense } from "react";
import { api } from "../lib/api";
import { DEMO_FARMER_ID } from "../lib/demo";
import { getFarmerProfile } from "../lib/farmer-session";
import { disasterLabel } from "../lib/labels";
import { FarmerNav, FarmerPcFooter } from "../ui/design-shell";
import { FarmerAppHeader } from "../ui/farmer-app-header";
import { Skeleton } from "../ui/parts";
import { ReportsWorkspace, type ReportWithTimeline } from "./reports-workspace";

async function Reports() {
  const [reports, disasters, profile] = await Promise.all([api.myReports(DEMO_FARMER_ID), api.disasters(), getFarmerProfile()]);
  const disasterById = new Map(disasters.map((d) => [d.id, disasterLabel(d.disasterType)]));
  const items: ReportWithTimeline[] = await Promise.all(
    reports.map(async (report) => ({
      report,
      timeline:
        report.status === "DRAFT" ? null : await api.timeline(report.id).catch(() => null),
      disasterName: disasterById.get(report.disasterEventId),
    })),
  );
  const defaultDisasterName = reports[0] ? disasterById.get(reports[0].disasterEventId) : undefined;
  const region = profile?.parcels[0]?.region || reports.find(({ status }) => status !== "DRAFT")?.region;
  return (
    <>
      <FarmerAppHeader region={region} />
      <div className="farmer-home-surface">
        <main className="farmer-width farmer-responsive-width farmer-main farmer-responsive-main">
          <ReportsWorkspace items={items} defaultDisasterName={defaultDisasterName} />
        </main>
      </div>
    </>
  );
}

export default function Page() {
  return (
    <>
      <Suspense fallback={
        <>
          <FarmerAppHeader />
          <main className="farmer-width farmer-responsive-width farmer-main farmer-responsive-main"><Skeleton /></main>
        </>
      }>
        <Reports />
      </Suspense>
      <FarmerPcFooter />
      <FarmerNav active="reports" />
    </>
  );
}
