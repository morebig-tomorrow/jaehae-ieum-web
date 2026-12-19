import Link from "next/link";
import { formatShortDate } from "../lib/format";
import { STATUS_LABEL } from "../lib/labels";
import type { Report } from "../lib/types";
import { FigmaIcon } from "./figma-icon";

export function ReportList({
  reports,
  statusTone = "orange",
}: {
  reports: Report[];
  statusTone?: "orange" | "green";
}) {
  if (!reports.length) {
    return (
      <div className="callout-neutral">
        <p>작성한 신고가 아직 없습니다. 새 피해 신고하기를 눌러 시작해 보세요.</p>
      </div>
    );
  }

  return (
    <ul className="report-list">
      {reports.map((report) => {
        const title =
          report.region && report.cropType
            ? `${report.region} ${report.cropType.includes("감귤") ? "감귤밭" : report.cropType}`
            : [report.region, report.cropType].filter(Boolean).join(" ") || `신고 초안 #${report.id}`;
        const statusText =
          report.status === "SUBMITTED"
            ? statusTone === "green"
              ? "보완 자료 검토 대기"
              : "자료 검토 대기 · 조사 배정별로 안내"
            : STATUS_LABEL[report.status];
        const dateLine = [
          report.reportNumber ? `신고번호 ${report.reportNumber}` : null,
          `${formatShortDate(report.reportedAt ?? report.createdAt)} 최초 신고`,
        ]
          .filter(Boolean)
          .join(" · ");

        return (
          <li key={report.id}>
            <Link className="report-row" href={`/reports/${report.id}`}>
              <span className="report-thumb">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/figma/citrus-stone.png" alt="" />
              </span>
              <span className="report-row-copy">
                <strong>
                  {title}
                  {report.cropType?.includes("감귤") ? ` · ${report.cropType}` : ""}
                </strong>
                <span>{dateLine}</span>
                <span className={statusTone === "green" ? "report-row-status green" : "report-row-status"}>
                  {statusText}
                </span>
              </span>
              <FigmaIcon name="icon-chevron-muted" darkName="chevron-dark" size={20} />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
