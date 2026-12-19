import { redirect } from "next/navigation";
import { Suspense } from "react";
import { updateReport } from "@/app/actions";
import { api } from "@/app/lib/api";
import { getDemoReport } from "@/app/lib/report-page";
import { DesignHeader, FarmerPcFooter } from "@/app/ui/design-shell";
import { DraftEditForm, type DraftEditSection } from "@/app/ui/draft-edit-form";
import { Skeleton } from "@/app/ui/parts";

const SECTION_COPY: Record<DraftEditSection, { title: string; heading: string; sub: string }> = {
  basic: {
    title: "기본 정보 수정",
    heading: "기본 정보를 고쳐 주세요",
    sub: "피해 장소, 작물, 면적, 피해를 본 날짜를 바꿀 수 있어요.",
  },
  damage: {
    title: "피해 내용 수정",
    heading: "피해 내용을 고쳐 주세요",
    sub: "추정 피해 면적, 증상, 설명과 피해 항목을 바꿀 수 있어요.",
  },
  item: {
    title: "피해 항목 수정",
    heading: "피해 항목을 고쳐 주세요",
    sub: "저장하면 신고 내용 확인 화면으로 돌아가요.",
  },
};

async function EditReport({ params, searchParams }: PageProps<"/reports/[id]/edit">) {
  const { id } = await params;
  const query = await searchParams;
  const { report, initialObservation } = await getDemoReport(id);
  if (report.status !== "DRAFT") redirect(`/reports/${report.id}`);
  const disasters = await api.disasters().catch(() => []);
  const disaster = disasters.find((d) => d.id === report.disasterEventId);

  const rawSection = typeof query.section === "string" ? query.section : undefined;
  const section = rawSection === "basic" || rawSection === "damage" || rawSection === "item" ? rawSection : undefined;
  const rawItem = typeof query.item === "string" ? query.item : undefined;
  const itemNo = rawItem && /^\d+$/.test(rawItem) ? Number(rawItem) : undefined;
  const focusItem: number | "new" | undefined =
    rawItem === "new"
      ? "new"
      : itemNo != null && (report.damageItems ?? []).some((item) => item.itemNo === itemNo)
        ? itemNo
        : undefined;
  const effectiveSection = section === "item" && focusItem == null ? "damage" : section;
  const focusedItem = typeof focusItem === "number" ? report.damageItems?.find((item) => item.itemNo === focusItem) : undefined;

  const copy = effectiveSection ? SECTION_COPY[effectiveSection] : undefined;
  const heading =
    effectiveSection === "item"
      ? focusItem === "new"
        ? "추가할 피해 항목을 적어 주세요"
        : `피해 ${focusItem}${focusedItem?.facilityName ? ` · ${focusedItem.facilityName}` : ""}`
      : copy?.heading ?? "피해 정보를 고쳐 주세요";

  return (
    <>
      <DesignHeader
        back={`/reports/${report.id}?step=confirm`}
        title={copy?.title ?? "피해 정보 수정"}
        borderless
        farmerNavActive="reports"
      />
      <div className="farmer-home-surface farmer-plain with-fixed-actions">
        <main className="farmer-width farmer-responsive-width farmer-main farmer-responsive-main form-main">
          <section className="farmer-page-card farmer-card-mobile-plain draft-step-card space-y-6">
            <div>
              <h1 className="screen-title">{heading}</h1>
              <p className="support-text mt-1">{copy?.sub ?? "저장하면 신고 내용 확인 화면으로 돌아가요."}</p>
            </div>
            <DraftEditForm
              action={updateReport.bind(null, report.id)}
              report={report}
              initial={initialObservation}
              disasterType={disaster?.disasterType}
              section={effectiveSection}
              focusItem={effectiveSection === "item" ? focusItem : undefined}
            />
          </section>
        </main>
      </div>
      <FarmerPcFooter />
    </>
  );
}

export default function Page({ params, searchParams }: PageProps<"/reports/[id]/edit">) {
  return (
    <Suspense
      fallback={
        <main className="farmer-width farmer-main">
          <Skeleton />
        </main>
      }
    >
      <EditReport params={params} searchParams={searchParams} />
    </Suspense>
  );
}
