import { useState } from "react";
import { formatArea, formatDate, formatShortDate } from "../lib/format";
import { type Case, type Ledger, type Summary, type Survey } from "./model";
import { Alert, Button, Facts, Screen } from "./parts";

type Disaster = { name?: string; occurredAt?: string };

const period = (disaster: Disaster) => (disaster.occurredAt ? formatShortDate(disaster.occurredAt) : "미확인");
const rateText = (rate: number | null) => (rate == null ? "미확인" : `${rate}%`);

function Field({ label, value, placeholder, numeric, onChange }: {
  label: string;
  value: string;
  placeholder?: string;
  numeric?: boolean;
  onChange?: (value: string) => void;
}) {
  return (
    <label className="ins-field">
      {label}
      <input value={value} placeholder={placeholder} readOnly={!onChange} maxLength={200} inputMode={numeric ? "numeric" : undefined}
        onChange={(event) => onChange?.(event.target.value)} />
    </label>
  );
}

/** 15 · 조사대장 작성 (91:729). 조사원 이름 말고는 이 기기에만 남는다. */
export function LedgerScreen({ visit, survey, summary, disaster, onChange, onInspector, onPreview, onReview }: {
  visit: Case;
  survey: Survey;
  summary: Summary;
  disaster: Disaster;
  onChange: (patch: Partial<Ledger>) => void;
  onInspector: (name: string) => void;
  onPreview: () => void;
  onReview: () => void;
}) {
  const ledger = survey.ledger;
  const ready = Boolean(survey.inspectorName.trim()) && ledger.consentAdmin && ledger.consentPrivacy && ledger.signature;
  const consent = (key: "consentAdmin" | "consentPrivacy" | "signature", label: string) => (
    <label className="ins-check">
      <input type="checkbox" checked={ledger[key]} onChange={(event) => onChange({ [key]: event.target.checked })} />
      {label}
    </label>
  );

  return (
    <Screen step={3} actions={<>
      <Button disabled={!ready} onClick={onPreview}>작성 완료 · 조사대장 서류 생성하기</Button>
      {!ready && <p className="ins-caption text-center">조사원 이름과 동의·서명 확인 3건이 필요해요.</p>}
      <Button tone="ghost" onClick={onReview}>이전 현장 결과 다시 보기</Button>
    </>}>
      <div>
        <h1 className="ins-title">조사대장 작성</h1>
        <p className="ins-sub">현장조사반이 실측 피해율·시설 피해·동의 서명을 입력해 농가별 조사대장을 작성·전달해요.</p>
      </div>
      <p className="ins-card tint">성명·가족·융자·서명 정보는 이 기기에만 보관하고 서버로 보내지 않아요.</p>

      <section className="ins-card">
        <h3 className="!text-[15px]">1. 피해개요 · 인적사항</h3>
        <Field label="재해명 · 기간 (자동)" value={`${disaster.name ?? visit.disaster} · ${period(disaster)}`} />
        <label className="ins-field">
          조사일자
          <input type="date" value={ledger.surveyDate} onChange={(event) => onChange({ surveyDate: event.target.value })} />
        </label>
        <Field label="조사원 이름 (필수)" value={survey.inspectorName} onChange={onInspector} />
        <Field label="피해농가 성명" value={ledger.farmerName} onChange={(farmerName) => onChange({ farmerName })} />
        <Field label="주소" value={ledger.address} onChange={(address) => onChange({ address })} />
        <div className="ins-stats">
          <Field label="가족 (명)" numeric value={ledger.family} onChange={(family) => onChange({ family })} />
          <Field label="고등학생" numeric value={ledger.students} onChange={(students) => onChange({ students })} />
          <Field label="공직자" numeric value={ledger.officials} onChange={(officials) => onChange({ officials })} />
        </div>
      </section>

      <section className="ins-card">
        <h3 className="!text-[15px]">2. 농지 소유규모 · 피해율 · 융자</h3>
        <div className="ins-stats">
          <Field label="경작면적 (A)" value={formatArea(summary.totalAreaM2)} />
          <Field label="환산면적 (B)" value={formatArea(summary.convertedM2)} />
          <Field label="피해율 (B/A)" value={rateText(summary.farmRate)} />
        </div>
        <div className="ins-pair">
          <Field label="소유 / 임차" placeholder="예: 자가 4,950㎡" value={ledger.tenure} onChange={(tenure) => onChange({ tenure })} />
          <Field label="정책자금 융자" placeholder="없으면 '없음'" value={ledger.loan} onChange={(loan) => onChange({ loan })} />
        </div>
      </section>

      <section className="ins-card">
        <h3 className="!text-[15px]">3. 경작지별 피해상황</h3>
        {summary.parcels.map((parcel, index) => (
          <div key={parcel.itemNo} className="rounded-[9px] border border-[#e2e8f0] px-3">
            <Facts rows={[
              [`필지 ${index + 1}`, parcel.name],
              ["경작 / 환산면적", `${formatArea(parcel.area)} / ${formatArea(parcel.convertedM2)}`],
              ["피해율", rateText(parcel.rate)],
            ]} />
          </div>
        ))}
      </section>

      <section className="ins-card">
        <h3 className="!text-[15px]">4. 가축 · 5. 농업시설</h3>
        <Field label="가축 피해" placeholder="해당 없으면 비워두세요" value={ledger.livestock} onChange={(livestock) => onChange({ livestock })} />
        <Field label="농업시설 피해" placeholder="예: 비닐하우스 피복 파손 1동" value={ledger.facility} onChange={(facility) => onChange({ facility })} />
      </section>

      <section className="ins-card">
        <h3 className="!text-[15px]">6. 필수 동의서 · 서명</h3>
        {consent("consentAdmin", "행정정보 공동이용 동의서 (전자정부법 제36조)")}
        {consent("consentPrivacy", "개인정보 수집·이용 및 제3자 제공·활용 동의")}
        {consent("signature", "피해농가 연명 서명 확인")}
      </section>
    </Screen>
  );
}

const PAGES = ["1쪽 피해개요·농지", "2쪽 가축·농업시설", "3쪽 동의서"];

/** 16 · 조사대장 확인 (354:1267, 416:564, 416:689) */
export function PreviewScreen({ visit, survey, summary, disaster, pending, error, onEdit, onDeliver }: {
  visit: Case;
  survey: Survey;
  summary: Summary;
  disaster: Disaster;
  pending: boolean;
  error: string;
  onEdit: () => void;
  onDeliver: () => void;
}) {
  const [page, setPage] = useState(0);
  const ledger = survey.ledger;
  const blank = (value: string) => value.trim() || "-";
  const agreed = (value: boolean) => (value ? "동의함" : "미확인");
  const signature = (
    <p className="mt-2 text-right">
      {formatDate(ledger.surveyDate)}<br />
      동의자 <b>{blank(ledger.farmerName)}</b> (서명 {ledger.signature ? "확인" : "대기"})
    </p>
  );

  return (
    <Screen step={3} row actions={<>
      <Button tone="line" disabled={pending} onClick={onEdit}>입력 내용 수정</Button>
      <Button disabled={pending} onClick={onDeliver}>{pending ? "전달하는 중" : "확인 · 결과 전달"}</Button>
    </>}>
      <div>
        <h1 className="ins-title">조사대장 확인</h1>
        <p className="ins-sub">조사대장 1~3쪽을 확인한 뒤 공무원에게 전달해요.</p>
      </div>
      <div className="ins-tabs" role="group" aria-label="조사대장 쪽">
        {PAGES.map((name, index) => (
          <button key={name} type="button" aria-pressed={page === index} onClick={() => setPage(index)}>{name}</button>
        ))}
      </div>
      <div className="ins-card-head ins-caption">
        <span>쪽 탭을 눌러 1~3쪽을 확인하세요.</span>
        <span>{page + 1} / 3쪽</span>
      </div>

      <div className="ins-paper-frame">
        <div className="ins-paper">
          {page === 0 && (
            <>
              <p>■ 농업재해 피해조사 보고요령 [별지 제4호서식]</p>
              <h3>농가별 농업피해 조사대장(읍·면·동 보관용)</h3>
              <h4>1. 피해개요</h4>
              <table>
                <tbody>
                  <tr><th>재해명</th><td>{disaster.name ?? visit.disaster}</td><th>재해기간</th><td>{period(disaster)}</td></tr>
                  <tr><th>조사일자</th><td>{formatDate(ledger.surveyDate)}</td><th>조사원</th><td><b>{blank(survey.inspectorName)}</b></td></tr>
                  <tr><th>성명</th><td><b>{blank(ledger.farmerName)}</b></td><th>주소</th><td>{blank(ledger.address)}</td></tr>
                  <tr><th>가족</th><td>{blank(ledger.family)}</td><th>고교생 / 공직자</th><td>{blank(ledger.students)} / {blank(ledger.officials)}</td></tr>
                </tbody>
              </table>
              <h4>2. 농지소유규모 · 피해율 · 융자</h4>
              <table>
                <tbody>
                  <tr><th>경작면적(A)</th><th>환산면적(B)</th><th>피해율(B/A)</th><th>소유/임차</th><th>융자</th></tr>
                  <tr>
                    <td>{formatArea(summary.totalAreaM2)}</td><td><b>{formatArea(summary.convertedM2)}</b></td><td><b>{rateText(summary.farmRate)}</b></td>
                    <td>{blank(ledger.tenure)}</td><td>{blank(ledger.loan)}</td>
                  </tr>
                </tbody>
              </table>
              <h4>3. 경작지별 피해상황</h4>
              <table>
                <tbody>
                  <tr><th>경작지</th><th>작물·시설</th><th>면적</th><th>피해율</th><th>환산면적</th></tr>
                  {summary.parcels.map((parcel, index) => (
                    <tr key={parcel.itemNo}>
                      <td>필지 {index + 1}</td><td>{parcel.name}</td><td>{formatArea(parcel.area)}</td><td>{rateText(parcel.rate)}</td><td>{formatArea(parcel.convertedM2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}
          {page === 1 && (
            <>
              <h4>4. 가축 피해상황</h4>
              <table>
                <tbody>
                  <tr><th>내용</th></tr>
                  <tr><td>{ledger.livestock.trim() || "해당 없음"}</td></tr>
                </tbody>
              </table>
              <h4>5. 농업시설 피해상황</h4>
              <table>
                <tbody>
                  <tr><th>내용</th></tr>
                  <tr><td>{ledger.facility.trim() || "해당 없음"}</td></tr>
                </tbody>
              </table>
            </>
          )}
          {page === 2 && (
            <>
              <h4>행정정보 공동이용 동의서</h4>
              <p>「전자정부법」 제36조에 따라 재해 피해 지원 업무 처리를 위해 담당 공무원이 행정정보를 공동이용해 확인하는 것에 {agreed(ledger.consentAdmin)}.</p>
              {signature}
              <h4>개인정보 수집·이용 동의</h4>
              <p>수집 항목: 성명, 주소, 가족 사항, 농지·피해 정보. 이용 목적: 농업재해 피해조사와 지원. 동의 여부: {agreed(ledger.consentPrivacy)}.</p>
              <h4>개인정보 제3자 제공·활용 동의</h4>
              <p>제공 대상: 재해 지원 관계 기관. 제공 목적: 지원 대상 확인과 중복 지원 확인. 동의 여부: {agreed(ledger.consentPrivacy)}.</p>
              {signature}
            </>
          )}
        </div>
      </div>
      <Alert>{error}</Alert>
    </Screen>
  );
}
