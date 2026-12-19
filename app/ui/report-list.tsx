import Link from "next/link";
import { formatShortDate } from "../lib/format";
import { STATUS_LABEL } from "../lib/labels";
import type { Report } from "../lib/types";
import { FigmaIcon } from "./figma-icon";

export function ReportList({ reports }: { reports: Report[] }) {
  if (!reports.length) return <p className="support-text">작성한 신고가 없습니다.</p>;
  return (
    <ul className="report-list">
      {reports.map((report) => (
        <li key={report.id}>
          <Link className="report-row" href={`/reports/${report.id}`}>
            <span className="role-icon office"><FigmaIcon name="report-mark" darkName="report-mark-dark" /></span>
            <span className="report-row-copy">
              <strong>{[report.region, report.cropType].filter(Boolean).join(" ") || `신고 초안 #${report.id}`}</strong>
              <span>{formatShortDate(report.reportedAt ?? report.createdAt)} 신고 · {STATUS_LABEL[report.status]}</span>
            </span>
            <FigmaIcon name="chevron" darkName="chevron-dark" size={20} />
          </Link>
        </li>
      ))}
    </ul>
  );
}
