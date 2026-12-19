import Link from "next/link";
import { Suspense } from "react";
import { api } from "../lib/api";
import { DEMO_FARMER_ID } from "../lib/demo";
import { formatDate, formatShortDate } from "../lib/format";
import { ClockControls } from "../ui/clock-controls";
import { DesignHeader, FarmerNav } from "../ui/design-shell";
import { FigmaIcon } from "../ui/figma-icon";
import { Skeleton } from "../ui/parts";
import { ReportList } from "../ui/report-list";

async function FarmerHome() {
  const [reports, clock] = await Promise.all([api.myReports(DEMO_FARMER_ID), api.clock()]);
  const report = reports.find(({ status }) => status !== "DRAFT");
  const timeline = report ? await api.timeline(report.id) : null;
  const due = timeline?.checkpoints.findLast(({ state }) => state === "DUE");
  const citrus = report?.cropType?.includes("감귤");
  return (
    <>
      <div>
        <h1 className="screen-title">오늘 확인할 피해</h1>
        {report && <p className="support-text">{[report.region, report.cropType].filter(Boolean).join(" ")}</p>}
      </div>
      <section className="monitor-card">
        {due && <p className="day-pill">{formatShortDate(clock.now)} · {due.dayNumber}일 차 재관찰</p>}
        <h2>{citrus ? "감귤 피해가 달라졌나요?" : report ? "피해가 달라졌나요?" : "농지 피해를 남겨주세요"}</h2>
        {report ? (
          <>
            <p>{citrus ? "색이 변하거나 열매가 떨어졌다면" : "새로 보이는 증상이 있으면"}<br />{formatShortDate(report.reportedAt)} 신고에 이어서 남겨주세요.</p>
            <Link className="design-button primary" href={`/reports/${report.id}/observations/new`}>
              <FigmaIcon name="plus" darkName="plus-dark" size={20} />추가 피해 기록하기
            </Link>
          </>
        ) : <p>새 피해 신고를 작성하면 이곳에서 추가 관찰을 기록할 수 있어요.</p>}
      </section>
      <Link href="/reports/new" className="design-button full">
        <FigmaIcon name="camera" darkName="camera-dark" size={20} />새 피해 신고하기
      </Link>
      <section className="space-y-3">
        <h2>내 신고</h2>
        <ReportList reports={reports.slice(0, 3)} />
      </section>
      <details className="demo-clock">
        <summary>시연 날짜 {formatDate(clock.today)}</summary>
        <ClockControls />
      </details>
    </>
  );
}

export default function Page() {
  return (
    <>
      <DesignHeader />
      <main className="farmer-width farmer-main">
        <Suspense fallback={<Skeleton />}><FarmerHome /></Suspense>
      </main>
      <FarmerNav active="home" />
    </>
  );
}
