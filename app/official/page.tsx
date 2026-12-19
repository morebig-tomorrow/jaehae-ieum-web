import { Suspense } from "react";
import { api } from "../lib/api";
import { photoDamageFindings, photoDamageStatus } from "../lib/photo-damage";
import { Skeleton } from "../ui/parts";
import { officialNavItems } from "./official-sidebar";
import { OfficialWorkspace, VIRTUAL_FARMER_PREFIX } from "./official-workspace";

async function OfficialLoader({ searchParams }: Pick<PageProps<"/official">, "searchParams">) {
  const [reports, teams, disasters, { view }] = await Promise.all([
    api.reports().catch(() => []),
    api.teams().catch(() => []),
    api.disasters().catch(() => []),
    searchParams,
  ]);
  const initialView = officialNavItems.find(({ target }) => target === view)?.target;
  // 가상 신고(seed)에는 보완 요청이 없으므로 실제로 들어온 신고만 상세·표본·조사대장을 조회한다.
  const real = reports.filter((r) => !r.farmerId.startsWith(VIRTUAL_FARMER_PREFIX));
  const cases = await Promise.all(
    real.map(async (report) => {
      const [supplements, detail, plan, fruitCounts, documents] = await Promise.all([
        api.supplements(report.id).catch(() => []),
        api.report(report.id).catch(() => null),
        api.inspectionPlan(report.id).catch(() => null),
        api.fruitCounts(report.id).catch(() => []),
        api.inspectionDocuments(report.id).catch(() => []),
      ]);
      const findings = detail
        ? photoDamageFindings(detail.latestReview, detail.initialObservation.evidences)
        : [];
      return {
        reportId: report.id,
        pending: supplements.some((item) => item.reviewStatus === "PENDING"),
        photoDamage: {
          status: photoDamageStatus(findings),
          symptoms: Array.from(new Set(findings.map(({ phenomenon }) => phenomenon))).join(" · "),
        },
        detail,
        plan,
        fruitCounts,
        documents,
      };
    }),
  );
  const pendingSupplementReportIds = cases
    .filter(({ pending }) => pending)
    .map(({ reportId }) => reportId);
  const photoDamageByReport = Object.fromEntries(
    cases.map(({ reportId, photoDamage }) => [reportId, photoDamage]),
  );
  const detailsByReport = Object.fromEntries(
    cases.filter(({ detail }) => detail != null).map(({ reportId, detail }) => [reportId, detail!]),
  );
  const plansByReport = Object.fromEntries(
    cases.filter(({ plan }) => plan != null).map(({ reportId, plan }) => [reportId, plan!]),
  );
  const fruitCountsByReport = Object.fromEntries(
    cases.map(({ reportId, fruitCounts }) => [reportId, fruitCounts]),
  );
  const documentsByReport = Object.fromEntries(
    cases.map(({ reportId, documents }) => [reportId, documents]),
  );

  return (
    <OfficialWorkspace
      key={initialView}
      initialView={initialView}
      liveReports={reports}
      teams={teams}
      disasters={disasters}
      photoDamageByReport={photoDamageByReport}
      pendingSupplementReportIds={pendingSupplementReportIds}
      detailsByReport={detailsByReport}
      plansByReport={plansByReport}
      fruitCountsByReport={fruitCountsByReport}
      documentsByReport={documentsByReport}
    />
  );
}

export default function Page({ searchParams }: PageProps<"/official">) {
  return (
    <Suspense
      fallback={
        <div className="p-8">
          <Skeleton lines={5} />
        </div>
      }
    >
      <OfficialLoader searchParams={searchParams} />
    </Suspense>
  );
}
