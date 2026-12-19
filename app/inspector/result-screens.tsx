import { formatArea, formatShortDate } from "../lib/format";
import { FigmaIcon } from "../ui/figma-icon";
import { allPhotos, ANGLES, percent, symptomItems, type Case, type Photo, type Summary, type Survey } from "./model";
import { Alert, Button, Facts, Pill, Screen } from "./parts";

const rateText = (rate: number | null) => (rate == null ? "미확인" : `${rate}%`);
/** 계산식에 넣는 소수. 0.30처럼 두 자리를 기본으로 하되 0.296은 그대로 보여준다. */
const decimal = (value: number) => value.toFixed(3).replace(/0$/, "");

/** 09-1 · 피해율 계산 (387:996) */
export function RateScreen({ visit, survey, summary, onChange, onNext }: {
  visit: Case;
  survey: Survey;
  summary: Summary;
  onChange: (patch: Partial<Survey>) => void;
  onNext: () => void;
}) {
  const { usesFruitSampling, fallenRate, leafRate, sampleRate, parcels, farmRate, convertedM2, totalAreaM2 } = summary;
  const fallen = fallenRate != null && fallenRate > 0.1 ? fallenRate : 0;
  const leaf = leafRate != null && leafRate > 0.2 ? leafRate : 0;
  const applied = (name: string, rate: number | null, limit: number) => (
    <div>
      <div className="ins-card-head text-[13px]">
        <span className="font-semibold">{name}</span>
        <span className="font-bold">{percent(rate)} <span className="ins-caption">{rate != null && rate > limit ? "반영" : "미반영"}</span></span>
      </div>
      <div className="ins-meter mt-1"><span style={{ width: `${(rate ?? 0) * 100}%` }} /></div>
    </div>
  );

  return (
    <Screen step={2} actions={<Button disabled={farmRate == null} onClick={onNext}>{usesFruitSampling ? "지원 기준 보기" : "현장 사진 확인하기"}</Button>}>
      <div>
        <h1 className="ins-title">{usesFruitSampling ? "피해율 계산 결과" : "필지별 피해율을 입력해 주세요"}</h1>
        <p className="ins-sub">{usesFruitSampling ? "5개 구역 표본 평균으로 계산했어요." : "현장에서 확인한 피해율을 0~100%로 입력해요."}</p>
      </div>

      {usesFruitSampling && <>
        <section className="ins-card tint">
          <div className="ins-card-head">
            <h3 className="!text-[14px]">필지 1 · {visit.parcels[0].name} 최종 동시 피해율</h3>
            <Pill tone="plain">소수점 반올림</Pill>
          </div>
          <strong className="ins-big text-[var(--krds-blue)]">{rateText(sampleRate)}</strong>
          <div className="rounded-[9px] bg-white p-3 text-[12px] leading-5">
            <p>계산식: [낙과율 + (1 − 낙과율) × 낙엽율] × 100</p>
            <p className="font-bold !text-[var(--krds-text)]">
              [{decimal(fallen)} + (1 − {decimal(fallen)}) × {decimal(leaf)}] × 100 = {((fallen + (1 - fallen) * leaf) * 100).toFixed(1)}% → {rateText(sampleRate)}
            </p>
          </div>
        </section>

        <section className="ins-card">
          <h3 className="!text-[15px]">항목별 실측 반영값</h3>
          {applied("낙과율 (10% 초과 시)", fallenRate, 0.1)}
          {applied("낙엽·파엽율 (20% 초과 시)", leafRate, 0.2)}
        </section>
      </>}

      <section className="ins-card">
        <div className="ins-card-head">
          <h3 className="!text-[15px]">농가 전체 환산면적 (B) 합산</h3>
          <Pill>피해율 {rateText(farmRate)}</Pill>
        </div>
        {parcels.map((parcel, index) => {
          const measured = usesFruitSampling && index === 0;
          return (
            <div key={parcel.itemNo} className="rounded-[9px] border border-[#e2e8f0] p-3">
              <div className="ins-card-head text-[13px]">
                <span className="font-semibold">필지 {index + 1} · {parcel.name} ({formatArea(parcel.area)})</span>
                <strong>{formatArea(parcel.convertedM2)}</strong>
              </div>
              <p className="ins-caption">{measured ? "표본 실측 " : "직접 산정 "}{rateText(parcel.rate)}</p>
              {(!measured || parcel.areaM2 == null) && (
                <div className="ins-pair mt-2">
                  {!measured && (
                    <label className="ins-field">
                      피해율 (%)
                      <input type="number" min={0} max={100} step="any" inputMode="decimal" value={survey.rates[parcel.itemNo] ?? ""}
                        onChange={(event) => onChange({ rates: { ...survey.rates, [parcel.itemNo]: event.target.value } })} />
                    </label>
                  )}
                  {parcel.areaM2 == null && (
                    <label className="ins-field">
                      경작 면적 (㎡)
                      <input type="number" min={0} inputMode="decimal" value={survey.areas[parcel.itemNo] ?? ""}
                        onChange={(event) => onChange({ areas: { ...survey.areas, [parcel.itemNo]: event.target.value } })} />
                    </label>
                  )}
                </div>
              )}
            </div>
          );
        })}
        <div className="ins-meter" role="img" aria-label={`농가 피해율 ${rateText(farmRate)}`}>
          <span style={{ width: `${farmRate ?? 0}%` }} />
        </div>
        <p className="!font-semibold">
          {farmRate == null ? "필지별 피해율과 경작 면적을 확인해 주세요." : `환산 합계 ${formatArea(convertedM2)} ÷ 경작 ${formatArea(totalAreaM2)} = ${farmRate}%`}
        </p>
      </section>
    </Screen>
  );
}

const BANDS = [
  { from: 0, to: 20, name: "20% 미만 구간" },
  { from: 20, to: 30, name: "20~29% 구간" },
  { from: 30, to: 50, name: "30~49% 구간" },
  { from: 50, to: 70, name: "50~69% 구간" },
  { from: 70, to: 101, name: "70% 이상 구간" },
];

/** 09-2 · 지원 기준 안내 (422:614) */
export function SupportScreen({ summary, onNext }: { summary: Summary; onNext: () => void }) {
  const rate = summary.farmRate ?? 0;
  const band = BANDS.find(({ from, to }) => rate >= from && rate < to) ?? BANDS[0];
  const pesticide = rate >= 20 && rate < 70;

  return (
    <Screen step={2} actions={<Button onClick={onNext}>현장 사진 확인하기</Button>}>
      <h1 className="sr-only">지원 기준 안내</h1>
      <section className="ins-hero">
        <div className="ins-card-head">
          <span className="text-[13px] font-semibold">농가단위 피해율 산정값</span>
          <Pill tone="plain">현장 산정</Pill>
        </div>
        <strong className="ins-big">{rateText(summary.farmRate)}</strong>
        <p>수확불가 환산면적 {formatArea(summary.convertedM2)}<br />전체 경작면적 {formatArea(summary.totalAreaM2)}</p>
      </section>

      <section className="ins-card">
        <div className="ins-card-head">
          <h3 className="!text-[15px]">피해율 구간 참고</h3>
          <Pill>{band.name}</Pill>
        </div>
        <p>현재 {rateText(summary.farmRate)}</p>
        <div className="ins-meter" role="img" aria-label={`현재 ${rate}%`}>
          <span style={{ width: `${rate}%` }} />
        </div>
        <div className="ins-scale relative h-4" aria-hidden="true">
          {[0, 20, 30, 50, 70, 100].map((tick) => (
            <span key={tick} className="absolute whitespace-nowrap" style={{ left: `${tick}%`, transform: `translateX(-${tick}%)` }}>{tick}%</span>
          ))}
        </div>
      </section>

      <section className={`ins-card${pesticide ? " ok" : ""}`}>
        <div className="ins-card-head">
          <h3 className="!text-[14px]">농약대 검토 (20% 이상 ~ 70% 미만)</h3>
          <Pill tone={pesticide ? "ok" : "plain"}>{pesticide ? "요건 확인" : "구간 밖"}</Pill>
        </div>
        <p>농약 살포가 필요한 피해에 적용해요.</p>
      </section>
      <section className="ins-card">
        <div className="ins-card-head">
          <h3 className="!text-[14px]">농업정책자금 이자감면 · 상환연기</h3>
          <Pill tone="plain">별도 확인</Pill>
        </div>
        <p>기존 융자와 감면·연기 요건을 확인해요.</p>
      </section>
      <section className="ins-card">
        <div className="ins-card-head">
          <h3 className="!text-[14px]">생계비·정책자금 추가 지원 검토</h3>
          <Pill tone="plain">요건 확인</Pill>
        </div>
        <p>지원 대상과 지급 여부는 관할 기관에서 확인해요.</p>
      </section>
    </Screen>
  );
}

function Thumb({ photo, name, onRemove }: { photo: Photo; name: string; onRemove?: () => void }) {
  return (
    <figure>
      <div className="frame">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={photo.url} alt={name} />
        {onRemove && (
          <button type="button" className="ins-remove" aria-label={`${name} 삭제`} onClick={onRemove}>
            <FigmaIcon name="remove" size={14} />
          </button>
        )}
      </div>
      <figcaption>{name}</figcaption>
    </figure>
  );
}

/** 10·12 · 현장 사진 확인 (91:469, 91:566) */
export function PhotosScreen({ survey, usesFruitSampling, error, onCapture, onRemove, onNext, onSave }: {
  survey: Survey;
  usesFruitSampling: boolean;
  error: string;
  onCapture: (camera: boolean) => void;
  onRemove: (photo: Photo) => void;
  onNext: () => void;
  onSave: () => void;
}) {
  const { sample, extra } = allPhotos(survey, usesFruitSampling);
  const leaves = survey.zones.filter(({ photos }) => photos.leaf).length;
  const fruit = sample.length - leaves;
  const preview = survey.zones.flatMap((zone) => ANGLES.flatMap(({ key }) => {
    const photo = zone.photos[key];
    return photo ? [{ photo, name: { front: "앞면 수관", back: "뒷면 수관", ground: "바닥 낙과" }[key] }] : [];
  })).slice(0, 3);

  return (
    <Screen step={2} actions={extra.length ? <Button onClick={onNext}>조사 결과 확인</Button> : <>
      {usesFruitSampling && <Button onClick={onNext} disabled={!sample.length}>추가 없이 다음으로</Button>}
      <Button tone="ghost" onClick={onSave}>임시저장 보기</Button>
    </>}>
      <div>
        <h1 className="ins-title">{!usesFruitSampling ? "현장 사진을 올려 주세요" : extra.length ? `추가 사진 ${extra.length}장이 더해졌어요` : "추가로 올릴 사진이 있나요?"}</h1>
        <p className="ins-sub">
          {extra.length
            ? `현장 사진 ${sample.length + extra.length}장이 조사 결과에 저장돼요.`
            : sample.length ? "표본 실측에서 찍은 사진이 이미 자동으로 연결됐어요." : "현장 근거 사진을 한 장 이상 올려주세요."}
        </p>
      </div>

      {usesFruitSampling && <section className="ins-card ok">
        <div className="ins-card-head">
          <h3 className="!text-[14px]">표본 실측 사진 자동 연동됨</h3>
          <Pill tone="ok" done>{sample.length}장 연결</Pill>
        </div>
        <p>5개 구역 낙과·착과 {fruit}장 · 낙엽·파엽 {leaves}장이 자동 포함돼요.</p>
        {!extra.length && preview.length > 0 && (
          <div className="ins-photos">
            {preview.map(({ photo, name }) => <Thumb key={photo.revision} photo={photo} name={name} />)}
          </div>
        )}
        {!extra.length && sample.length > preview.length && <p className="text-right">외 +{sample.length - preview.length}장</p>}
      </section>}

      <section className="ins-card">
        <div className="ins-card-head">
          <h3 className="!text-[15px]">{sample.length ? "추가 현장 사진" : "현장 근거 사진"}</h3>
          <Pill tone="plain">{sample.length ? "선택" : "필수"}</Pill>
        </div>
        {extra.length ? (
          <div className="ins-photos">
            {extra.map((photo, index) => <Thumb key={photo.revision} photo={photo} name={`추가 ${index + 1}`} onRemove={() => onRemove(photo)} />)}
          </div>
        ) : (
          <p>농지 전경이나 피해 부위가 보이는 사진을 올려 주세요.</p>
        )}
        <div className="ins-pair">
          <Button tone="soft" small onClick={() => onCapture(true)}>
            <FigmaIcon name="ins-camera" size={15} />{extra.length ? "더 촬영하기" : "카메라로 촬영"}
          </Button>
          <Button tone="line" small onClick={() => onCapture(false)}>
            <FigmaIcon name="ins-image" size={15} />{extra.length ? "앨범에서 추가" : "앨범에서 선택"}
          </Button>
        </div>
      </section>

      {sample.length > 0 && extra.length > 0 && (
        <p className="ins-card fill">
          실측 {sample.length}장과 추가 {extra.length}장(총 {sample.length + extra.length}장)이 조사대장 근거로 함께 저장돼요. 신고자가 올린 사진은 별도로 보관돼요.
        </p>
      )}
      <Alert>{error}</Alert>
    </Screen>
  );
}

/** 14 · 제출 전 결과 확인 (91:682) */
export function ReviewScreen({ visit, survey, summary, onLedger, onSample }: {
  visit: Case;
  survey: Survey;
  summary: Summary;
  onLedger: () => void;
  onSample: () => void;
}) {
  const { usesFruitSampling } = summary;
  const { sample, extra } = allPhotos(survey, usesFruitSampling);
  const symptoms = symptomItems(visit.parcels, usesFruitSampling);
  const detail = { fruit: summary.fallenRate, leaf: summary.leafRate, branch: null, facility: null, damage: null };

  return (
    <Screen step={3} actions={<>
      <Button onClick={onLedger}>조사대장 작성</Button>
      <Button tone="ghost" onClick={onSample}>{usesFruitSampling ? "측정값 다시 보기" : "피해율 수정하기"}</Button>
    </>}>
      <div>
        <h1 className="ins-title">조사 결과 확인</h1>
        <p className="ins-sub">{visit.name} · 현장 실측과 신고 추정을 비교해요.</p>
      </div>

      <section className="ins-card fill">
        <span className="ins-caption">현장에서 직접 측정</span>
        <strong className="text-[28px]">{formatArea(summary.convertedM2)} ({rateText(summary.farmRate)})</strong>
        <p>최초 신고 추정 · {formatArea(visit.report.initialDamageAreaM2)}</p>
      </section>

      <div className="ins-card">
        <Facts rows={[
          ...symptoms.map(({ id, label }): [string, string] => {
            const mark = survey.symptoms[id] ?? "미확인";
            const rate = detail[id];
            return [label, rate == null ? mark : `${mark} (${percent(rate)})`];
          }),
          ["현장 근거 사진", `총 ${sample.length + extra.length}장`],
        ]} />
      </div>

      <p className="ins-caption">현장 실측 결과로 농가별 농업피해 조사대장 초안을 만듭니다.</p>
      <div className="ins-card ok !flex-row items-center justify-between">
        <span className="text-[13px] font-bold text-[#15803d]">연명 확인: 조사원 · 피해 농업인</span>
        <Pill tone="ok">{survey.ledger.signature ? "서명 확인" : "서명 확인 대기"}</Pill>
      </div>
    </Screen>
  );
}

/** 17 · 전달 완료 (91:762) */
export function SubmittedScreen({ visit, summary, onResults, onHome }: {
  visit: Case;
  summary: Summary;
  onResults: () => void;
  onHome: () => void;
}) {
  return (
    <Screen step={3} actions={<>
      <Button onClick={onResults}>조사 결과 확인하기</Button>
      <Button tone="ghost" onClick={onHome}>방문 목록 보기</Button>
    </>}>
      <div className="flex flex-col items-center gap-3 py-6 text-center">
        <FigmaIcon name="ins-check" size={56} />
        <h1 className="ins-title">조사 결과를 전달했어요</h1>
        <p className="ins-sub">담당 공무원 화면에서 조사대장을 최종 검토·확정할 수 있어요.</p>
      </div>
      <div className="ins-card">
        <Facts rows={[
          ["신고번호", visit.number],
          ["수확불가 환산면적", `${formatArea(summary.convertedM2)} (농가 피해율 ${rateText(summary.farmRate)})`],
          ["다음 상태", "담당자 검토 대기"],
        ]} />
      </div>
    </Screen>
  );
}

/** 18 · 내 조사 결과 (91:798) */
export function ResultsScreen({ today, visit, summary, delivered, onOpen }: {
  today: string;
  visit: Case | null;
  summary: Summary | null;
  delivered: boolean;
  onOpen: () => void;
}) {
  return (
    <Screen>
      <div>
        <h1 className="ins-title">내 조사 결과</h1>
        <p className="ins-sub">{formatShortDate(today)} 현장 방문 결과</p>
      </div>
      {delivered && visit && summary ? (
        <button type="button" className="ins-card" onClick={onOpen}>
          <span className="ins-row-text">
            <strong>{visit.name}</strong>
            <span>현장 {formatArea(summary.convertedM2)} ({rateText(summary.farmRate)})</span>
            <span>{visit.number}</span>
          </span>
          <Pill>검토 대기</Pill>
        </button>
      ) : (
        <p className="ins-card">아직 이번 방문에서 전달한 결과가 없어요.</p>
      )}
      <div className="ins-card tint">
        <h3 className="!text-[14px]">검토 후 확정됩니다</h3>
        <p>담당자가 근거와 결과를 확인하고 조사대장을 확정해요.</p>
      </div>
    </Screen>
  );
}
