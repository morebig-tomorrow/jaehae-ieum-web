import { io } from "next/cache";
import Link from "next/link";
import { updateInspectionDocument } from "../actions";
import { api } from "../lib/api";
import { formatArea, formatDamageQuantity, formatDateTime, formatShortDate } from "../lib/format";
import type { InspectionDocument, Report } from "../lib/types";
import { Notice } from "../ui/parts";
import { DocumentForm } from "./document-form";
import { KrdsStepper } from "./krds-stepper";

export async function InspectionDocumentView({ report, view }: { report: Report; view: "ledger" | "ledger-edit" | "ledger-confirm" }) {
  const base = `/official/reports/${report.id}`;
  const documents = await api.inspectionDocuments(report.id);
  const document = documents[0] as InspectionDocument | undefined;
  const canEdit = report.status === "INSPECTED" && !document?.confirmedAt;
  const action = updateInspectionDocument.bind(null, report.id, document?.id ?? null);
  const content = document?.content;
  const confirmation = canEdit && document && view === "ledger-confirm";
  const editing = canEdit && document && view === "ledger-edit";
  const saved = !!document?.confirmedAt;
  await io();

  return (
    <>
      <header className="official-title-block">
        <h1>{saved ? "조사대장 검토 내용을 저장했습니다" : editing ? "조사 의견 검토" : confirmation ? "조사대장 검토 내용을 저장할까요?" : "농가별 농업피해 조사대장"}</h1>
        <p>{report.reportNumber} · {report.region} {report.cropType} {document && `· 버전 ${document.version}`}</p>
      </header>
      <KrdsStepper activeStep={4} />
      {!document && (
        <Notice>{canEdit ? "현장 결과를 바탕으로 조사대장 초안을 만들 수 있습니다." : "현장조사 결과가 등록된 뒤 조사대장을 작성할 수 있습니다."}</Notice>
      )}
      {!document && canEdit && <DocumentForm action={action} intent="create" />}
      {content && (
        <>
          <div className="kpi-grid kpi-grid-3">
            <div className="kpi-card"><span className="kpi-label">신고인 최초 추정</span><strong className="kpi-value">{formatArea(report.initialDamageAreaM2)}</strong></div>
            <div className="kpi-card"><span className="kpi-label">신고인 추가 추정</span><strong className="kpi-value">{formatArea(content.farmerEstimates?.at(-1)?.estimatedDamageAreaM2)}</strong></div>
            <div className="kpi-card"><span className="kpi-label">현장 측정 면적</span><strong className="kpi-value">{formatArea(content.inspection?.inspectedDamageAreaM2)}</strong></div>
          </div>
          <section className="kpi-card">
            <h2 className="section-heading">별지 제4호서식 · 조사 근거</h2>
            <dl className="grid gap-2 text-sm sm:grid-cols-2">
              <div><dt className="font-bold">1. 피해개요</dt><dd>{report.location ?? "미확인"}</dd></div>
              <div><dt className="font-bold">2. 경작면적·농가 단위 피해율</dt><dd>{formatArea(report.cultivationAreaM2)} · 공식 피해율 산정 대기</dd></div>
              <div><dt className="font-bold">4. 가축 / 5. 농업시설</dt><dd>해당 여부 확인 대기</dd></div>
              <div><dt className="font-bold">서명·행정 반영</dt><dd>현장 연명과 관할 기관 확인 대기</dd></div>
            </dl>
          </section>
          <section className="kpi-card">
            <h2 className="section-heading">3. 경작지별 피해상황</h2>
            <ul className="space-y-1">
              {(report.damageItems ?? []).map((item) => {
                const measured = content.inspection?.itemResults?.find(({ damageItemNo }) => damageItemNo === item.itemNo);
                return <li key={item.itemNo}>피해 {item.itemNo} · {item.facilityName} · 현장 실측 {formatDamageQuantity(measured?.inspectedQuantity)}</li>;
              })}
            </ul>
            <p className="support-text">연결된 현장 사진 {content.inspection?.evidenceIds?.length ?? 0}장</p>
          </section>
          <section className="kpi-card">
            <h2 className="section-heading">남은 확인 사항</h2>
            {content.unconfirmedItems?.length ? <ul className="space-y-1">
              {content.unconfirmedItems.map((item, index) => (
                <li key={`${item.item_id}-${index}`}>{item.damage_item_no != null && `피해 ${item.damage_item_no} · `}{item.label}{item.reason && ` · ${item.reason}`}</li>
              ))}
            </ul> : <p className="support-text">기록된 미확인 항목이 없습니다.</p>}
          </section>
          <section className="kpi-card">
            <h2 className="section-heading">조사 의견</h2>
            {content.aiSource === "LIVE" && content.opinion?.map((opinion, index) => (
              <p key={index}>{opinion.text}{opinion.evidence_ids?.length ? ` (근거 사진 ${opinion.evidence_ids.join(", ")})` : ""}</p>
            ))}
            {content.officerOpinion?.length ? <ul className="space-y-1">{content.officerOpinion.map((opinion, index) => <li key={index}>{opinion}</li>)}</ul>
              : <p className="support-text">담당자가 입력한 의견은 아직 없습니다.</p>}
          </section>
          {editing && <DocumentForm action={action} intent="revise" defaultOpinion={content.officerOpinion?.join("\n")} />}
          {confirmation && <DocumentForm action={action} intent="confirm" />}
          {canEdit && (
            <div className="flex flex-wrap gap-2">
              {!editing && <Link href={`${base}?view=ledger-edit`} className="design-button blue-outline">조사 의견 검토·수정</Link>}
              {!confirmation && <Link href={`${base}?view=ledger-confirm`} className="design-button blue-primary">조사대장 검토 확인</Link>}
            </div>
          )}
          {saved && <Notice tone="green">담당자 확인 시각 {formatDateTime(document.confirmedAt)}</Notice>}
          {documents.length > 1 && <details className="kpi-card">
            <summary className="cursor-pointer font-bold">저장된 버전 이력</summary>
            <ul>{documents.map(({ id, version, confirmedAt }) => <li key={id}>버전 {version}{confirmedAt ? ` · ${formatShortDate(confirmedAt)} 확인` : ""}</li>)}</ul>
          </details>}
        </>
      )}
      <Link href={base} className="design-button self-start">신고 상세 보기</Link>
    </>
  );
}
