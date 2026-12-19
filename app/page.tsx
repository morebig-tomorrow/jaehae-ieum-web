import Link from "next/link";
import { Suspense } from "react";
import { api } from "./lib/api";
import { DEMO_FARMER_ID, DEMO_FARMER_LABEL } from "./lib/demo";
import { formatArea, formatDateTime } from "./lib/format";
import { STATUS_LABEL } from "./lib/labels";
import { Badge, Section, Skeleton } from "./ui/parts";

async function ReportList() {
  const reports = await api.myReports(DEMO_FARMER_ID);
  return reports.length ? (
    <ul className="divide-y divide-stone-200">
      {reports.map((report) => (
        <li key={report.id}>
          <Link href={`/reports/${report.id}`} className="block rounded-lg px-2 py-4 hover:bg-emerald-50">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold">{report.reportNumber ?? `신고 초안 #${report.id}`}</span>
              <Badge tone={report.status === "DRAFT" ? "amber" : "green"}>{STATUS_LABEL[report.status]}</Badge>
            </div>
            <p className="mt-1 text-sm text-stone-600">{report.region ?? "권역 미입력"} · {report.cropType ?? "작물 미입력"} · {formatArea(report.initialDamageAreaM2)}</p>
            <p className="mt-1 text-xs text-stone-600">{formatDateTime(report.reportedAt ?? report.createdAt)}</p>
          </Link>
        </li>
      ))}
    </ul>
  ) : <p className="text-sm text-stone-600">작성한 신고가 없습니다.</p>;
}

export default function Home() {
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-stone-600">{DEMO_FARMER_LABEL}</p>
          <h1 className="mt-1 text-3xl font-bold">내 피해 신고</h1>
        </div>
        <Link href="/reports/new" className="rounded-xl bg-emerald-700 px-4 py-3 font-semibold text-white hover:bg-emerald-800">새 신고 작성</Link>
      </div>
      <Section title="신고 목록"><Suspense fallback={<Skeleton />}><ReportList /></Suspense></Section>
    </>
  );
}
