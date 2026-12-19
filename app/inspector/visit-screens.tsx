import Link from "next/link";
import { formatArea, formatShortDate } from "../lib/format";
import type { InspectionChecklistResult, Observation, Report } from "../lib/types";
import { EvidenceImage } from "../ui/evidence-image";
import { FigmaIcon } from "../ui/figma-icon";
import type { Case, Survey } from "./model";
import { Button, Facts, Pill, Screen } from "./parts";

/** 01 · 현장조사 홈 (91:88) */
export function HomeScreen({ today, region, total, finished, current, estimatedMinutes, others, onOpen }: {
  today: string;
  region: string;
  total: number;
  finished: number;
  current: Case | null;
  estimatedMinutes?: number;
  others: Report[];
  onOpen: () => void;
}) {
  return (
    <Screen>
      <div className="flex items-center justify-between gap-2">
        <span className="ins-eyebrow">{formatShortDate(today)} · 배정 현황</span>
        <Link href="/" className="farmer-role-chip" title="역할 선택으로 이동">조사원</Link>
      </div>
      <div>
        <h1 className="ins-title">오늘의 방문</h1>
        <p className="ins-sub">{region} · 오늘 조사 일정</p>
      </div>

      <div className="ins-card">
        <div className="flex items-center gap-2.5">
          <FigmaIcon name="icon-checklist-dark" size={22} />
          <strong className="text-[18px]">{total}건 중 {finished}건 완료</strong>
        </div>
        <div className="ins-meter" role="img" aria-label={`${total}건 중 ${finished}건 완료`}>
          <span style={{ width: `${total ? (finished / total) * 100 : 0}%` }} />
        </div>
      </div>

      {current ? (
        <section className="ins-card">
          <div className="ins-card-head">
            <Pill><FigmaIcon name="icon-pin-blue" size={14} />다음 방문</Pill>
            <span className="text-[13px] font-semibold text-[var(--krds-text-2)]">
              예상 {estimatedMinutes == null ? "미확인" : `${estimatedMinutes}분`}
            </span>
          </div>
          <h2 className="text-[22px] font-bold">{current.name}</h2>
          <p className="!text-[15px] font-semibold !text-[var(--krds-blue-dark)]">{current.region} · {current.crop} · {current.disaster}</p>
          <p className="ins-caption">{current.number}</p>
          <Button onClick={onOpen}>방문 정보 확인하기</Button>
        </section>
      ) : (
        <p className="ins-card">지금 방문할 신고가 없어요.</p>
      )}

      {others.map((visit) => (
        <Link key={visit.id} href={`/inspector?reportId=${visit.id}`} className="ins-card">
          <FigmaIcon name="2d-location-pin" size={32} />
          <span className="ins-row-text">
            <strong>그다음 · {visit.region} {visit.cropType}</strong>
            <span>{visit.reportNumber} · 방문 대기</span>
          </span>
          <FigmaIcon name="icon-chevron-muted" size={18} />
        </Link>
      ))}
    </Screen>
  );
}

/** 02 · 방문 농가 정보 (91:167) */
export function VisitScreen({ visit, today, estimatedMinutes, onEvidence, onStart, onHome }: {
  visit: Case;
  today: string;
  estimatedMinutes?: number;
  onEvidence: () => void;
  onStart: () => void;
  onHome: () => void;
}) {
  return (
    <Screen step={1} actions={<>
      <Button onClick={onStart}>현장조사 시작하기</Button>
      <Button tone="ghost" onClick={onHome}>방문 목록 보기</Button>
    </>}>
      <div>
        <p className="ins-eyebrow">{visit.number}</p>
        <h1 className="ins-title">{visit.name}</h1>
        <p className="ins-sub">{visit.region} {visit.crop} · {visit.disaster}</p>
      </div>

      <div className="ins-card tint">
        <div className="flex items-center gap-2">
          <FigmaIcon name="ins-calendar" size={18} />
          <strong className="text-[14px] text-[var(--krds-blue-dark)]">
            {formatShortDate(today)} · 예상 {estimatedMinutes == null ? "미확인" : `${estimatedMinutes}분`}
          </strong>
        </div>
        <p>농지와 작물이 일치하는지 확인한 뒤 신고한 피해 증상을 살펴봐 주세요.</p>
      </div>

      <h2 className="text-[15px] font-bold">방문 전 확인할 기록</h2>
      <button type="button" className="ins-card" onClick={onEvidence}>
        <FigmaIcon name="ins-photo" size={40} />
        <span className="ins-row-text">
          <strong>신고 내용 확인</strong>
          <span>신고 사진 · 추정치 ({visit.parcels.length}필지)</span>
          <span className="!font-semibold !text-[var(--krds-blue-dark)]">신고자 제출 자료</span>
        </span>
        <FigmaIcon name="icon-chevron-muted" size={18} />
      </button>

      <div className="ins-card warn">
        <h3 className="!text-[14px]">신고 면적은 참고용이에요</h3>
        <p>최초 신고 추정 {formatArea(visit.report.initialDamageAreaM2)}입니다. 현장에서 실제 피해율을 산정해 주세요.</p>
      </div>
    </Screen>
  );
}

/** 03 · 방문 전 신고 자료 (91:221) */
export function EvidenceScreen({ visit, observations, onStart }: { visit: Case; observations: Observation[]; onStart: () => void }) {
  return (
    <Screen step={1} actions={<Button onClick={onStart}>현장조사 시작하기</Button>}>
      <div>
        <h1 className="ins-title">방문 전 사진을 확인해요</h1>
        <p className="ins-sub">{visit.name} 농가 · 신고에 첨부한 사진 ({visit.parcels.length}필지)</p>
      </div>

      {observations.filter(({ observationType }) => observationType === "INITIAL").map((observation) => (
        <section key={observation.id} className="ins-card">
          <h3>{formatShortDate(observation.observedAt ?? observation.submittedAt)} · 최초 신고</h3>
          <p>신고자 추정 {formatArea(observation.estimatedDamageAreaM2)}</p>
          {observation.evidences.length ? (
            <ul className="ins-photos">
              {observation.evidences.map((evidence, index) => (
                <li key={evidence.id}>
                  <figure>
                    <div className="frame"><EvidenceImage src={evidence.url} alt={`신고 사진 ${index + 1}`} /></div>
                    <figcaption>
                      {evidence.damageItemNo != null
                        ? `필지 ${evidence.damageItemNo} · ${visit.parcels.find(({ itemNo }) => itemNo === evidence.damageItemNo)?.name ?? ""}`
                        : `사진 ${index + 1}`}
                    </figcaption>
                  </figure>
                </li>
              ))}
            </ul>
          ) : <p>첨부한 사진이 없어요.</p>}
        </section>
      ))}

      <div className="ins-card warn">
        <h3 className="!text-[14px]">현장 실측으로 피해 면적을 확정해요</h3>
        <p>신고자가 올린 사진은 참고 자료예요. 현장에서 필지·작물 일치 여부와 5개 구역 표본조사를 직접 진행해 주세요.</p>
      </div>
    </Screen>
  );
}

/** 04 · 농지와 작물 확인 (91:260) */
export function FarmlandScreen({ visit, onMatch, onMismatch, onSave }: {
  visit: Case;
  onMatch: () => void;
  onMismatch: () => void;
  onSave: () => void;
}) {
  return (
    <Screen step={1} actions={<Button tone="soft" onClick={onSave}>임시저장</Button>}>
      <div>
        <h1 className="ins-title">신고한 농지가 맞나요?</h1>
        <p className="ins-sub">{visit.name}</p>
      </div>

      <div className="ins-card">
        <Facts rows={[
          ["작물", <span key="crop" className="text-[18px]">{visit.crop}</span>],
          ["재해 유형", <span key="disaster" className="text-[18px]">{visit.disaster}</span>],
          ["전체 경작 면적", <span key="area" className="text-[18px]">{formatArea(visit.report.cultivationAreaM2)}</span>],
          ["지번 주소", visit.location],
          ["농업경영체 · 실경작", "미확인"],
          ["생육 단계", "미확인"],
        ]} />
      </div>

      <button type="button" className="ins-card tint" onClick={onMatch}>
        <FigmaIcon name="ins-check" size={40} />
        <span className="ins-row-text">
          <strong>농지와 작물이 일치해요</strong>
          <span>증상 확인으로 이동합니다.</span>
        </span>
        <FigmaIcon name="icon-chevron-muted" size={18} />
      </button>
      <button type="button" className="ins-card" onClick={onMismatch}>
        <FigmaIcon name="ins-warn" size={40} />
        <span className="ins-row-text">
          <strong>다르거나 확인이 어려워요</strong>
          <span>확인할 내용을 기록합니다.</span>
        </span>
        <FigmaIcon name="icon-chevron-muted" size={18} />
      </button>
    </Screen>
  );
}

const MISMATCH = ["확인 어려움", "위치 불일치", "작물 상이"];

/** 05 · 농지 불일치 또는 확인 어려움 (91:324) */
export function MismatchScreen({ survey, onChange, onBack, onContinue, onSave }: {
  survey: Survey;
  onChange: (patch: Partial<Survey>) => void;
  onBack: (landCheck: InspectionChecklistResult["value"]) => void;
  /** 다시 확인해도 다를 때는 기록한 상태 그대로 조사를 이어간다. */
  onContinue: (landCheck: InspectionChecklistResult["value"]) => void;
  onSave: () => void;
}) {
  const value = survey.mismatchStatus === "확인 어려움" ? "UNABLE_TO_CONFIRM" : "MISMATCH";
  return (
    <Screen step={1} actions={<>
      <Button onClick={() => onBack(value)}>농지 다시 확인하기</Button>
      <Button tone="line" onClick={() => onContinue(value)}>기록한 상태로 조사 계속하기</Button>
      <Button tone="soft" onClick={onSave}>임시저장</Button>
    </>}>
      <div>
        <h1 className="ins-title">다른 점을 기록해요</h1>
        <p className="ins-sub">일치 여부를 판단하기 어려울 수 있어요.</p>
      </div>

      <h2 className="text-[14px] font-bold">선택한 상태</h2>
      <div className="ins-options">
        {MISMATCH.map((item) => (
          <button key={item} type="button" aria-pressed={survey.mismatchStatus === item} onClick={() => onChange({ mismatchStatus: item })}>
            {item}
          </button>
        ))}
      </div>

      <label className="ins-field">
        현장 확인 메모
        <textarea rows={4} maxLength={1000} value={survey.mismatchMemo} onChange={(event) => onChange({ mismatchMemo: event.target.value })} />
      </label>

      <div className="ins-card warn">
        <h3 className="!text-[14px]">미확인으로 남겨요</h3>
        <p>신고 위치나 재해 관련성을 임의로 확정하지 않아요.</p>
      </div>
    </Screen>
  );
}

/** 13 · 내 작업(임시저장) (91:625) */
export function DraftsScreen({ visit, savedStep, onResume, onHome }: {
  visit: Case | null;
  /** 저장된 단계 이름. 저장한 작업이 없으면 null */
  savedStep: string | null;
  onResume: () => void;
  onHome: () => void;
}) {
  return (
    <Screen actions={<>
      <Button disabled={!savedStep} onClick={onResume}>조사 이어하기</Button>
      <Button tone="ghost" onClick={onHome}>방문 목록으로</Button>
    </>}>
      <div>
        <h1 className="ins-title">이어서 조사할 수 있어요</h1>
        <p className="ins-sub">{visit?.name ?? "방문 없음"} · 현장조사 임시저장</p>
      </div>
      <div className="ins-card">
        <Facts rows={[
          ["신고번호", visit?.number ?? "-"],
          ["저장 단계", savedStep ?? "저장된 작업 없음"],
        ]} />
      </div>
      <p className="ins-card fill">임시저장한 표본주와 기록을 이어서 확인할 수 있어요. 임시저장은 이 기기에만 남아요.</p>
    </Screen>
  );
}
