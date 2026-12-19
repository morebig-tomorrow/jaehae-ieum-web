import { Suspense } from "react";

import { api } from "../lib/api";
import { photoDamageFindings, photoDamageStatus } from "../lib/photo-damage";
import { DEMO_FARMER_ID } from "../lib/demo";
import { DesignHeader, FarmerNav, FarmerPcFooter } from "../ui/design-shell";
import { Skeleton } from "../ui/parts";
import { type BenefitReportOption, BenefitsView } from "./benefits-view";

async function BenefitsContent() {
  const reports = await api.myReports(DEMO_FARMER_ID).catch(() => []);
  const submitted = reports.filter(({ status }) => status !== "DRAFT");
  const options: BenefitReportOption[] = await Promise.all(submitted.slice(0, 10).map(async (report, index) => {
    const [timeline, detail] = await Promise.all([
      api.timeline(report.id).catch(() => null),
      api.report(report.id).catch(() => null),
    ]);
    const evidence = detail?.initialObservation.evidences ?? [];
    return {
      id: report.id,
      label: `피해 ${index + 1}`,
      region: report.region ?? "권역 미확인",
      cropType: report.cropType ?? "작물 미확인",
      damageAreaM2: timeline?.entries.findLast(({ observation }) => observation.estimatedDamageAreaM2 != null)?.observation.estimatedDamageAreaM2 ?? report.initialDamageAreaM2,
      cultivationAreaM2: report.cultivationAreaM2,
      photoStatus: photoDamageStatus(photoDamageFindings(detail?.latestReview ?? null, evidence)),
    };
  }));

  return <BenefitsView options={options} />;
}

export default function Page() {
  return (
    <>
      <DesignHeader back="/farmer" title="피해 규모와 지원 기준" farmerNavActive="benefits" />
      <div className="farmer-home-surface">
        <main className="farmer-width farmer-responsive-width farmer-main farmer-responsive-main">
          <Suspense fallback={<Skeleton />}>
            <BenefitsContent />
          </Suspense>
        </main>
      </div>
      <FarmerPcFooter />
      <FarmerNav active="benefits" />
    </>
  );
}
