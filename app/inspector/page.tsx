import { io } from "next/cache";
import { Suspense } from "react";
import { api } from "../lib/api";
import { Skeleton } from "../ui/parts";
import { InspectorWorkspace } from "./inspector-workspace";
import "./inspector.css";

async function AssignedVisits({ searchParams }: Pick<PageProps<"/inspector">, "searchParams">) {
  const [reports, disasters, clock, { reportId }] = await Promise.all([api.reports(), api.disasters(), api.clock(), searchParams]);
  const visits = reports.filter(({ status }) => status === "ASSIGNED" || status === "IN_PROGRESS");
  const report = visits.find(({ id }) => String(id) === reportId) ?? visits[0];
  const finishedCount = reports.filter(({ status }) => status === "INSPECTED" || status === "CONFIRMED").length;
  if (!report) {
    return <InspectorWorkspace report={null} observations={[]} visits={[]} finishedCount={finishedCount} today={clock.today} idempotencyKey="" />;
  }
  const [timeline, plan] = await Promise.all([api.timeline(report.id), api.inspectionPlan(report.id).catch(() => null)]);
  await io();
  return (
    <InspectorWorkspace key={report.id} report={report} observations={timeline.entries.map(({ observation }) => observation)}
      disaster={disasters.find(({ id }) => id === report.disasterEventId)}
      visits={visits} finishedCount={finishedCount} today={clock.today}
      estimatedMinutes={plan?.estimatedMinutes} idempotencyKey={crypto.randomUUID()} />
  );
}

export default function Page({ searchParams }: PageProps<"/inspector">) {
  return (
    <Suspense fallback={<main className="farmer-width farmer-main"><Skeleton /></main>}>
      <AssignedVisits searchParams={searchParams} />
    </Suspense>
  );
}
