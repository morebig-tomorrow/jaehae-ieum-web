import Link from "next/link";
import { api } from "../lib/api";
import { formatArea, formatDateTime } from "../lib/format";
import type { Observation, ReportDetail, Timeline } from "../lib/types";
import { EvidenceGrid, photoLabels } from "../ui/evidence-grid";
import { Notice } from "../ui/parts";
import { TemporalResultView } from "../ui/temporal-result";
import { KrdsStepper } from "./krds-stepper";
import { SupplementDecision } from "./supplement-decision";

const REVIEW_LABELS = {
  PENDING: "담당자 검토 대기",
  NEEDS_REVIEW: "추가 확인을 기록했습니다",
  ACCEPTED: "자료를 수용했습니다",
  DEFERRED: "검토를 보류했습니다",
};

function ComparisonCard({ label, observation }: { label: string; observation: Observation }) {
  return (
    <section className="kpi-card">
      <h2 className="section-heading">{label}</h2>
      <p className="support-text">{formatDateTime(observation.observedAt ?? observation.submittedAt)} · 신고인 추정 {formatArea(observation.estimatedDamageAreaM2)}</p>
      <p>{observation.symptoms.join(" · ") || observation.description || "관찰 설명 없음"}</p>
      <EvidenceGrid evidences={observation.evidences} />
    </section>
  );
}

export async function CaseWorkflow({ detail, timeline, view, supplementId, observationId }: {
  detail: ReportDetail;
  timeline: Timeline | null;
  view: "compare" | "review" | "result" | "plan";
  supplementId?: string;
  observationId?: string;
}) {
  const base = `/official/reports/${detail.report.id}`;
  if (view === "plan") {
    const plan = await api.inspectionPlan(detail.report.id).catch(() => null);
    const checklist = plan?.source === "LIVE" ? plan.plan?.checklist : null;
    return (
      <>
        <header className="official-title-block"><h1>현장조사 계획</h1><p>{detail.report.reportNumber} · 방문 예상 {plan?.estimatedMinutes ?? "미확인"}분</p></header>
        <KrdsStepper activeStep={3} />
        {plan?.changeRequired && <Notice>새 자료가 들어왔습니다. 방문 계획을 다시 확인해 주세요.</Notice>}
        {plan?.afterDeadlineEvidence && <Notice>신고 기한 이후에 등록된 자료가 있습니다.</Notice>}
        {plan?.reviewRequiredAfterInspection && <Notice>현장조사 이후 추가 자료가 들어왔습니다.</Notice>}
        {checklist?.length ? (
          <div className="krds-table-wrap">
            <table className="krds-table">
              <thead><tr><th>번호</th><th>확인 항목</th><th>피해 항목</th><th>현장 확인 이유</th></tr></thead>
              <tbody>{checklist.map((item) => (
                <tr key={item.item_id}>
                  <td>{item.item_id}</td><td>{item.label}</td>
                  <td>{detail.report.damageItems?.find(({ itemNo }) => itemNo === item.damage_item_no)?.facilityName ?? "신고 전체"}</td>
                  <td>{item.reason || "미확인"}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        ) : <Notice>이 신고에 표시할 현장조사 체크리스트가 없습니다.</Notice>}
        <div className="flex flex-wrap gap-2">
          <Link href="/official?view=allocation" className="design-button blue-primary">조사팀 배치안 보기</Link>
          <Link href={`${base}?view=compare`} className="design-button">사진 비교로 돌아가기</Link>
        </div>
      </>
    );
  }

  const followUps = timeline?.entries.filter(({ observation }) => observation.observationType === "FOLLOW_UP") ?? [];
  const supplements = await api.supplements(detail.report.id).catch(() => []);
  const selectedSupplement = supplements.find(({ id }) => String(id) === supplementId);
  const current = followUps.find(({ observation }) => observation.id === selectedSupplement?.observationId || String(observation.id) === observationId) ?? followUps.at(-1);
  const supplement = selectedSupplement ?? supplements.findLast((item) => item.observationId === current?.observation.id);
  const selection = current ? `&observationId=${current.observation.id}` : "";
  const labels = photoLabels([{ prefix: "최초 신고", evidences: detail.initialObservation.evidences }, { prefix: "추가 관찰", evidences: current?.observation.evidences ?? [] }]);
  const temporal = current?.analyses.findLast(({ agentType }) => agentType === "TEMPORAL");
  const opinion = supplement?.document?.aiSource === "LIVE" ? supplement.document.aiOpinion : null;

  if (view === "review" || view === "result") {
    const heading = view === "review" ? "추가 자료 검토 결정" : supplement && REVIEW_LABELS[supplement.reviewStatus];
    return (
      <>
        <header className="official-title-block"><h1>{heading || "보완 검토 결과"}</h1><p>{detail.report.reportNumber} · {current && formatDateTime(current.observation.observedAt)}</p></header>
        <KrdsStepper activeStep={2} />
        <section className="kpi-card">
          <h2 className="section-heading">보완 요청서 초안</h2>
          {supplement && <p className="krds-pill neutral w-fit">{REVIEW_LABELS[supplement.reviewStatus]}</p>}
          {opinion?.change_summary && <p>{opinion.change_summary}</p>}
          <p>{opinion?.recommendation || "저장된 AI 요청 문구가 없습니다. 제출된 사진과 기록을 검토해 주세요."}</p>
          {opinion?.disclaimer && <p className="support-text">{opinion.disclaimer}</p>}
        </section>
        {view === "review" && supplement && <SupplementDecision reportId={detail.report.id} supplementId={supplement.id} />}
        {view === "review" && !supplement && <Notice>검토 결과를 저장할 보완 요청이 없습니다.</Notice>}
        <div className="flex flex-wrap gap-2">
          {view === "result" && <Link href={`${base}?view=review${selection}`} className="design-button">보완 요청서 다시 보기</Link>}
          <Link href={`${base}?view=compare${selection}`} className="design-button">사진 비교로 돌아가기</Link>
          <Link href={`${base}?view=plan`} className="design-button blue-outline">현장조사 계획 열기</Link>
        </div>
      </>
    );
  }

  return (
    <>
      <header className="official-title-block"><h1>최초 신고와 추가 관찰 비교</h1><p>같은 신고번호에 연결된 두 시점의 촬영 대상과 피해 범위를 확인하세요.</p></header>
      <KrdsStepper activeStep={2} />
      {followUps.length > 1 && (
        <nav className="flex flex-wrap gap-2" aria-label="비교할 추가 관찰 선택">
          {followUps.map(({ observation }) => (
            <Link key={observation.id} aria-current={observation.id === current?.observation.id ? "page" : undefined}
              href={`${base}?view=compare&observationId=${observation.id}`} className={`design-button ${observation.id === current?.observation.id ? "blue-primary" : ""}`}>
              {formatDateTime(observation.observedAt ?? observation.submittedAt)}
            </Link>
          ))}
        </nav>
      )}
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <ComparisonCard label="최초 신고" observation={detail.initialObservation} />
        {current ? <ComparisonCard label="추가 관찰" observation={current.observation} /> : <Notice>아직 추가 관찰이 없습니다.</Notice>}
      </div>
      <section className="space-y-2">
        <h2 className="section-heading">AI 비교 근거</h2>
        {temporal ? <TemporalResultView analysis={temporal} labels={labels} /> : <p className="support-text">저장된 AI 비교 결과가 없습니다.</p>}
      </section>
      <div className="flex flex-wrap gap-2">
        {supplement && <Link href={`${base}?view=review&supplementId=${supplement.id}`} className="design-button blue-primary">보완 요청서 검토하기</Link>}
        <Link href={base} className="design-button">신고 원본 보기</Link>
      </div>
    </>
  );
}
