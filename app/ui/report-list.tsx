"use client";

import Link from "next/link";
import { formatArea, formatShortDate } from "../lib/format";
import { STATUS_LABEL } from "../lib/labels";
import type { Report } from "../lib/types";
import { FigmaIcon } from "./figma-icon";
import { ReportManageActions, useWithdrawnReportIds } from "./report-manage-actions";

export function ReportList({
  reports,
  statusTone = "orange",
  disasterName,
  showManageActions = false,
}: {
  reports: Report[];
  statusTone?: "orange" | "green";
  /** 내 신고 화면(Figma 12)은 "12월 7일 · 우박 피해"처럼 재해 이름을 함께 쓴다. */
  disasterName?: string;
  showManageActions?: boolean;
}) {
  const withdrawnIds = useWithdrawnReportIds();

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
        const isWithdrawn = withdrawnIds.includes(report.id);
        const title =
          report.region && report.cropType
            ? `${report.region} ${report.cropType.includes("감귤") ? "감귤밭" : report.cropType}`
            : [report.region, report.cropType].filter(Boolean).join(" ") || `신고 초안 #${report.id}`;
        const statusText = isWithdrawn
          ? "신고 취하됨"
          : report.status === "SUBMITTED"
            ? statusTone === "green"
              ? "보완 자료 검토 대기"
              : "자료 검토 대기 · 조사 배정별로 안내"
            : STATUS_LABEL[report.status];
        const date = formatShortDate(report.reportedAt ?? report.createdAt);
        const dateLine =
          report.status === "DRAFT"
            ? `${date} 작성 시작`
            : disasterName
              ? `${date} · ${disasterName} 피해`
              : `${date} 최초 신고`;
        const canManage =
          showManageActions &&
          !isWithdrawn &&
          (report.status === "DRAFT" || report.status === "SUBMITTED");

        return (
          <li key={report.id} className="rounded-2xl bg-white">
            <Link className="report-row" href={`/reports/${report.id}`}>
              <span className="report-thumb">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/figma/citrus-stone.png" alt="" />
              </span>
              <span className="report-row-copy">
                <strong>{title}</strong>
                <span>{dateLine}</span>
                <span
                  className={
                    isWithdrawn
                      ? "report-row-status text-[#d93025]!"
                      : statusTone === "green"
                        ? "report-row-status green"
                        : "report-row-status"
                  }
                >
                  {statusText}
                </span>
              </span>
              <FigmaIcon name="icon-chevron-muted" size={20} />
            </Link>
            {canManage && (
              <div className="px-3 pb-3">
                <ReportManageActions
                  reportId={report.id}
                  reportNumber={report.reportNumber}
                  title={title}
                  summary={`최초 신고 ${formatArea(report.initialDamageAreaM2)}`}
                  canManage
                  compact
                />
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
