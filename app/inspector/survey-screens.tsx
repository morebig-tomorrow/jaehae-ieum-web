import { formatArea } from "../lib/format";
import { FigmaIcon } from "../ui/figma-icon";
import {
  ANGLES, ELIGIBILITY, LEAF_SIDES, percent, symptomItems, toNumber, zoneFallenRate, zoneLeafRate,
  type Angle, type Case, type Eligibility, type Survey, type Zone,
} from "./model";
import { Alert, Button, Pill, Screen } from "./parts";

const MARKS = ["있음", "없음", "확인 어려움"] as const;

/** 06 · 증상 체크와 지원 적격 확인 (91:357) */
export function SymptomsScreen({ visit, survey, onChange, onStart, onSave, usesFruitSampling }: {
  visit: Case;
  survey: Survey;
  onChange: (patch: Partial<Survey>) => void;
  onStart: () => void;
  onSave: () => void;
  usesFruitSampling: boolean;
}) {
  const passed = ELIGIBILITY.filter(({ id }) => survey.eligibility[id] === "ok").length;
  // 누를 때마다 미확인 → 정상 → 문제 있음 순으로 바뀐다.
  const next = (state: Eligibility | undefined): Eligibility => (state === "ok" ? "issue" : state === "issue" ? null : "ok");

  return (
    <Screen step={2} actions={<>
      <Button onClick={onStart}>{usesFruitSampling ? "조사 시작하기" : "피해율 입력하기"}</Button>
      <Button tone="ghost" onClick={onSave}>임시저장 보기</Button>
    </>}>
      <div>
        <h1 className="ins-title">증상 체크</h1>
        <p className="ins-sub">피해 항목과 지원 적격 여부를 현장에서 확인해 주세요. {usesFruitSampling ? "다음 단계에서 구역별 사진 촬영으로 실측해요." : "다음 단계에서 필지별 피해율을 입력해요."}</p>
      </div>

      {symptomItems(visit.parcels, usesFruitSampling).map(({ id, label }, index) => (
        <section key={id} className="ins-card">
          <h3 className="!text-[15px]">{"①②③④"[index]} {label}</h3>
          <div className="ins-options">
            {MARKS.map((mark) => (
              <button key={mark} type="button" aria-pressed={survey.symptoms[id] === mark}
                onClick={() => onChange({ symptoms: { ...survey.symptoms, [id]: mark } })}>
                {mark}
              </button>
            ))}
          </div>
        </section>
      ))}

      <section className="ins-card tint">
        <div className="ins-card-head">
          <h3 className="!text-[14px]">현장 지원 적격 필수 확인</h3>
          <Pill tone="plain">{passed}/{ELIGIBILITY.length} 적격</Pill>
        </div>
        {ELIGIBILITY.map(({ id, label, ok, issue }) => {
          const state = survey.eligibility[id];
          return (
            <div key={id} className="flex items-center justify-between gap-2 rounded-[9px] bg-white px-3 py-2">
              <span className="text-[13px] font-semibold">{label}</span>
              <button type="button" className={`ins-pill ${state === "ok" ? "ok" : state === "issue" ? "issue" : "plain"}`}
                aria-label={`${label}: ${state === "ok" ? ok : state === "issue" ? issue : "미확인"}`}
                onClick={() => onChange({ eligibility: { ...survey.eligibility, [id]: next(state) } })}>
                {state === "ok" ? ok : state === "issue" ? issue : "미확인"}
              </button>
            </div>
          );
        })}
      </section>
    </Screen>
  );
}

const VARIETY = [
  ["group", "품종 그룹", "예: 조생온주"],
  ["age", "수령", "예: 15년"],
  ["standardYield", "표준수확량", "예: 3,000kg"],
] as const;

/** 07 · 표본 구역 선정 (91:422) */
export function ZonesScreen({ visit, survey, onChange, onNext, onSave }: {
  visit: Case;
  survey: Survey;
  onChange: (patch: Partial<Survey>) => void;
  onNext: () => void;
  onSave: () => void;
}) {
  const parcel = visit.parcels[0];
  return (
    <Screen step={2} actions={<>
      <Button onClick={onNext}>조사 항목 확인하기</Button>
      <Button tone="ghost" onClick={onSave}>임시저장 보기</Button>
    </>}>
      <div>
        <h1 className="ins-title">표본 구역 선정</h1>
        <p className="ins-sub">필지 1 · {visit.location} {parcel.name} ({formatArea(parcel.areaM2)})</p>
        <p className="ins-caption">재해 원인 · {visit.disaster}</p>
      </div>

      <section className="ins-card">
        <div className="ins-card-head">
          <h3 className="!text-[15px]">품종 · 수령 · 표준수확량</h3>
          <Pill tone="plain">선택 입력</Pill>
        </div>
        <div className="ins-stats">
          {VARIETY.map(([key, label, hint]) => (
            <label key={key} className="ins-field">
              {label}
              <input maxLength={40} placeholder={hint} value={survey.variety[key]}
                onChange={(event) => onChange({ variety: { ...survey.variety, [key]: event.target.value } })} />
            </label>
          ))}
        </div>
      </section>

      <section className="ins-card">
        <div className="ins-card-head">
          <h3 className="!text-[15px]">필지 5등분 배치도 (대표 5주)</h3>
          <Pill tone="ok">5/5 구역 선정</Pill>
        </div>
        <div className="ins-plot" role="img" aria-label="필지를 네 모서리와 중앙 다섯 구역으로 나눠 한 주씩 조사합니다.">
          {["구역1 · 1주", "구역2 · 2주", "구역3 · 중앙", "구역4 · 4주", "구역5 · 5주"].map((name) => <span key={name}>{name}</span>)}
        </div>
        <p>구역마다 생육이 평균인 나무 한 주를 골라 조사해요.</p>
      </section>
    </Screen>
  );
}

/** 08-1 · 조사 항목 확인 (406:466) */
export function ItemsScreen({ pending, error, onStart, onSave }: {
  pending: boolean;
  error: string;
  onStart: () => void;
  onSave: () => void;
}) {
  return (
    <Screen step={2} actions={<>
      <Button disabled={pending} onClick={onStart}>{pending ? "조사를 시작하는 중" : "조사 시작하기"}</Button>
      <Button tone="ghost" onClick={onSave}>임시저장 보기</Button>
    </>}>
      <div>
        <h1 className="ins-title">조사 항목</h1>
        <p className="ins-sub">5개 구역에서 대표주를 선정해 조사해요.</p>
      </div>
      <section className="ins-card">
        <h3>낙과 · 착과</h3>
        <p>나무마다 앞면·뒷면·바닥 사진 3장을 찍고 낙과수와 착과수를 확인해요. AI로 먼저 세고 직접 고칠 수 있어요.</p>
      </section>
      <section className="ins-card">
        <h3>낙엽 · 파엽</h3>
        <p>곁가지 4방위의 낙엽·파엽 비율을 눈으로 확인해 직접 입력해요. 옆면 사진을 근거로 남겨요.</p>
      </section>
      <section className="ins-card tint">
        <h3 className="!text-[14px]">표본 5주 · 이렇게 순서대로 진행해요</h3>
        <ol className="ins-stats text-center">
          {["구역 선택", "촬영·보정", "피해율 계산"].map((name, index) => (
            <li key={name} className="rounded-[9px] bg-white py-2.5">
              <strong className="block text-[18px] text-[var(--krds-blue)]">{index + 1}</strong>
              <span className="text-[12px] font-semibold">{name}</span>
            </li>
          ))}
        </ol>
      </section>
      <Alert>{error}</Alert>
    </Screen>
  );
}

function Meter({ rate, limit, tone, label }: { rate: number | null; limit: number; tone: "orange" | "green"; label: string }) {
  return (
    <div className={`ins-meter ${tone}`} role="img" aria-label={`${label} ${percent(rate)}, 기준 ${limit}%`}>
      <span style={{ width: `${(rate ?? 0) * 100}%` }} />
      <i style={{ left: `${limit}%` }} />
    </div>
  );
}

function RateBox({ label, rate, limit, tone, detail, appliedNote }: {
  label: string;
  rate: number | null;
  limit: number;
  tone: "orange" | "green";
  detail: string;
  appliedNote: string;
}) {
  const applied = rate != null && rate * 100 > limit;
  return (
    <div className={`ins-card !gap-2 ${tone === "orange" ? "tint" : "ok"}`}>
      <div className="ins-card-head">
        <span className="text-[13px] font-semibold">{label} <Pill tone="plain">자동 계산</Pill></span>
        <strong className={`text-[18px] ${tone === "orange" ? "text-[var(--krds-blue)]" : "text-[#15803d]"}`}>{percent(rate)}</strong>
      </div>
      <div className="ins-card-head ins-caption">
        <span>{detail}</span>
        {rate != null && (
          applied
            ? <span className="flex items-center gap-1 font-semibold text-[#15803d]"><FigmaIcon name="ins-done" size={12} />{limit}% 기준 초과{appliedNote}</span>
            : <span className="font-semibold">{limit}% 이하 · 미반영</span>
        )}
      </div>
      <Meter rate={rate} limit={limit} tone={tone} label={label} />
    </div>
  );
}

function Counter({ label, value, tone, onChange }: { label: string; value: string; tone?: "fallen"; onChange: (value: string) => void }) {
  const number = toNumber(value) ?? 0;
  return (
    <div className={`ins-counter${tone ? ` ${tone}` : ""}`}>
      <span>{label}<small>직접 수정</small></span>
      <div>
        <button type="button" aria-label={`${label} 1개 줄이기`} onClick={() => onChange(String(Math.max(0, number - 1)))}>−</button>
        <label>
          <input type="number" min={0} step={1} inputMode="numeric" aria-label={label} placeholder="0" value={value}
            onChange={(event) => onChange(event.target.value.replace(/\D/g, "").slice(0, 4))} />
          개
        </label>
        <button type="button" aria-label={`${label} 1개 늘리기`} onClick={() => onChange(String(number + 1))}>+</button>
      </div>
    </div>
  );
}

/** 08-2 · 표본 실측 기록 (422:472) */
export function SampleScreen({ survey, index, angle, busy, error, onZone, onAngle, onChange, onCapture, onCount, onNext, onSave, onDemoPhotos }: {
  survey: Survey;
  index: number;
  angle: Angle;
  /** AI가 세는 중 */
  busy: boolean;
  error: string;
  onZone: (index: number) => void;
  onAngle: (angle: Angle) => void;
  onChange: (change: (zone: Zone) => Partial<Zone>) => void;
  onCapture: (target: Angle | "leaf", camera: boolean) => void;
  onCount: () => void;
  onNext: () => void;
  onSave: () => void;
  /** 시연용 사진이 준비돼 있을 때만 넘어온다. 앞면·뒷면·바닥 칸을 한 번에 채운다 */
  onDemoPhotos?: () => void;
}) {
  const zone = survey.zones[index];
  const current = ANGLES.find(({ key }) => key === angle)!;
  const photo = zone.photos[angle];
  const fallen = toNumber(zone.fallen);
  const attached = toNumber(zone.attached);
  const complete = zoneFallenRate(zone) != null && zoneLeafRate(zone) != null;
  const last = index === survey.zones.length - 1;
  const hasAll = ANGLES.every(({ key }) => zone.photos[key]);
  const recorded = survey.zones.filter(({ saved }) => saved).length;

  return (
    <Screen step={2} actions={<>
      <Button disabled={!complete || busy} onClick={onNext}>
        {last ? "실측 완료 · 피해율 계산 보기" : `${index + 1}구역 저장 · ${index + 2}구역으로`}
      </Button>
      {!complete && <p className="ins-caption text-center">낙과·착과 수와 4방위 낙엽률을 모두 입력해 주세요.</p>}
      <Button tone="line" onClick={onSave}>임시저장</Button>
    </>}>
      <div>
        <h1 className="ins-title">표본 실측 기록</h1>
        <div className="ins-card-head">
          <p className="ins-sub">필지 1 · 5개 구역 표본 실측</p>
          <span className="ins-caption flex items-center gap-1">
            <span aria-hidden="true" className="h-[7px] w-[7px] rounded-full bg-[#176345]" />기록 완료 {recorded}
          </span>
        </div>
      </div>

      <div className="ins-tabs" role="group" aria-label="표본 구역">
        {survey.zones.map((item, number) => (
          <button key={number} type="button" aria-pressed={number === index} data-done={item.saved} onClick={() => onZone(number)}>
            {number + 1}구역
          </button>
        ))}
      </div>

      <section className="ins-card">
        <div className="ins-card-head">
          <h3>낙과 · 착과 <span className="ins-caption">{index + 1}구역</span></h3>
          {zone.countState === "ai" && <Pill tone="ok" done>AI 제안 반영</Pill>}
        </div>

        <div className="ins-stage">
          {photo
            // eslint-disable-next-line @next/next/no-img-element
            ? <img src={photo.url} alt={`${index + 1}구역 ${current.label}`} />
            : <p className="ins-caption">{current.hint} 사진을 올려주세요.</p>}
          <span className="ins-stage-label">{current.label}</span>
        </div>

        <div className="ins-thumbs">
          {ANGLES.map(({ key, short }) => (
            <button key={key} type="button" aria-pressed={key === angle} onClick={() => onAngle(key)}>
              <span>
                {zone.photos[key]
                  // eslint-disable-next-line @next/next/no-img-element
                  && <img src={zone.photos[key].url} alt="" />}
              </span>
              {short}
            </button>
          ))}
        </div>

        <div className="ins-pair">
          <Button tone="soft" small disabled={busy} onClick={() => onCapture(angle, true)}>
            <FigmaIcon name="ins-camera" size={15} />사진 촬영
          </Button>
          <Button tone="line" small disabled={busy} onClick={() => onCapture(angle, false)}>
            <FigmaIcon name="ins-image" size={15} />파일 불러오기
          </Button>
        </div>
        {onDemoPhotos && (
          <Button tone="line" small disabled={busy} onClick={onDemoPhotos}>시연용 사진 넣기</Button>
        )}
        {hasAll && (
          <Button tone="soft" small disabled={busy} onClick={onCount}>
            {busy ? "AI가 세는 중" : "AI로 낙과·착과 세기"}
          </Button>
        )}
        {zone.note && <p role="status" className="!font-semibold !text-[#8a5a00]">{zone.note}</p>}

        <div className="ins-pair">
          <Counter label="낙과수" tone="fallen" value={zone.fallen} onChange={(value) => onChange(() => ({ fallen: value, saved: false }))} />
          <Counter label="착과수" value={zone.attached} onChange={(value) => onChange(() => ({ attached: value, saved: false }))} />
        </div>

        <RateBox label="낙과율" rate={zoneFallenRate(zone)} limit={10} tone="orange" appliedNote=""
          detail={fallen != null && attached != null ? `낙과 ${fallen}개 / 전체 ${fallen + attached}개` : "개수를 입력하면 계산해요."} />
      </section>

      <section className="ins-card">
        <div className="ins-card-head">
          <h3>낙엽 · 파엽 <span className="ins-caption">4방위 곁가지</span></h3>
          <Pill tone="plain">직접 입력</Pill>
        </div>

        <div className="flex items-center gap-3 rounded-xl bg-[#f8fafc] p-2.5">
          <span className="grid h-16 w-16 flex-none place-items-center overflow-hidden rounded-lg bg-[#e2e8f0]">
            {zone.photos.leaf
              // eslint-disable-next-line @next/next/no-img-element
              ? <img className="h-full w-full object-cover" src={zone.photos.leaf.url} alt={`${index + 1}구역 옆면 사진`} />
              : <FigmaIcon name="ins-image" size={18} />}
          </span>
          <span className="ins-caption">옆면 사진을 근거로 남기고 비율은 눈으로 확인해 주세요.</span>
        </div>
        <div className="ins-pair">
          <Button tone="soft" small onClick={() => onCapture("leaf", true)}>
            <FigmaIcon name="ins-camera" size={15} />옆면 촬영
          </Button>
          <Button tone="line" small onClick={() => onCapture("leaf", false)}>
            <FigmaIcon name="ins-image" size={15} />파일 불러오기
          </Button>
        </div>

        <div className="ins-pair">
          {LEAF_SIDES.map((side, sideIndex) => {
            const value = zone.leaf[sideIndex];
            const set = (next: string) => onChange((previous) => ({
              leaf: previous.leaf.map((item, i) => (i === sideIndex ? next : item)) as Zone["leaf"],
              saved: false,
            }));
            const number = toNumber(value, 100) ?? 0;
            return (
              <div key={side} className="ins-counter">
                <span>{side}</span>
                <div>
                  <button type="button" aria-label={`${side} 낙엽률 5% 줄이기`} onClick={() => set(String(Math.max(0, number - 5)))}>−</button>
                  <label>
                    <input type="number" min={0} max={100} inputMode="numeric" aria-label={`${side} 낙엽·파엽율`} placeholder="0" value={value}
                      onChange={(event) => {
                        const digits = event.target.value.replace(/\D/g, "").slice(0, 3);
                        set(digits && Number(digits) > 100 ? "100" : digits);
                      }} />
                    %
                  </label>
                  <button type="button" aria-label={`${side} 낙엽률 5% 늘리기`} onClick={() => set(String(Math.min(100, number + 5)))}>+</button>
                </div>
              </div>
            );
          })}
        </div>

        <RateBox label="4방위 평균" rate={zoneLeafRate(zone)} limit={20} tone="green" detail="동·서·남·북 평균" appliedNote=" · 감귤 기준 적용" />
      </section>

      <Alert>{error}</Alert>
    </Screen>
  );
}
