"use client";

import type { Dispatch, SetStateAction } from "react";

import { M2_PER_PYEONG, formatArea, toPyeong } from "../lib/format";
import { CheckMarkSvg } from "./agency-emblem";
import { VoiceDescriptionField } from "./voice-description-field";

export type AreaChoice = "r30" | "r50" | "r70" | "custom" | "unknown";

/** 피해 상태 입력값. 새 신고와 초안 수정이 같은 모양을 쓴다. */
export type DamageDetailsValue = {
  symptoms: string[];
  otherOpen: boolean;
  otherSymptom: string;
  /** 폼에 보내는 ㎡ 값. 비어 있으면 미확인 */
  areaM2: string;
  areaChoice: AreaChoice | null;
  customUnit: "pyeong" | "m2";
  customValue: string;
  description: string;
};

export const EMPTY_DAMAGE_DETAILS: DamageDetailsValue = {
  symptoms: [],
  otherOpen: false,
  otherSymptom: "",
  areaM2: "",
  areaChoice: null,
  customUnit: "pyeong",
  customValue: "",
  description: "",
};

const RATIOS = [
  { id: "r30" as const, label: "30% 정도", ratio: 0.3 },
  { id: "r50" as const, label: "절반 정도", ratio: 0.5 },
  { id: "r70" as const, label: "70% 정도", ratio: 0.7 },
];

function ratioArea(cultivationM2: number, ratio: number) {
  return Math.round((cultivationM2 * ratio) / 10) * 10;
}

/** 저장된 값으로 입력 상태를 만든다. 비율 칸과 같은 값이면 그 칸을, 아니면 직접 입력을 고른다. */
export function damageDetailsFrom({
  symptoms,
  options,
  areaM2,
  description,
  cultivationM2,
}: {
  symptoms: string[];
  options: readonly string[];
  areaM2: number | null | undefined;
  description: string | null | undefined;
  cultivationM2: number | null | undefined;
}): DamageDetailsValue {
  const known = symptoms.filter((s) => options.includes(s));
  const other = symptoms.filter((s) => s.trim() && !options.includes(s));
  const base: DamageDetailsValue = {
    ...EMPTY_DAMAGE_DETAILS,
    symptoms: known,
    otherOpen: other.length > 0,
    otherSymptom: other.join(", "),
    description: description ?? "",
  };
  if (areaM2 == null) return base;
  const ratio =
    cultivationM2 && cultivationM2 > 0
      ? RATIOS.find((item) => ratioArea(cultivationM2, item.ratio) === areaM2)
      : undefined;
  if (ratio) return { ...base, areaM2: String(areaM2), areaChoice: ratio.id };
  return { ...base, areaM2: String(areaM2), areaChoice: "custom", customUnit: "m2", customValue: String(areaM2) };
}

export function hasDamageDetails(value: DamageDetailsValue) {
  return Boolean(
    value.symptoms.length > 0 ||
      (value.otherOpen && value.otherSymptom.trim()) ||
      value.areaM2.trim() ||
      value.description.trim(),
  );
}

/** 화면에 보이지 않아도 폼에 실려 가도록 숨은 입력으로 내보낸다. */
export function DamageDetailsHiddenInputs({ value, includeEmptyDescription = false }: { value: DamageDetailsValue; includeEmptyDescription?: boolean }) {
  return (
    <>
      {value.areaM2.trim() !== "" && <input type="hidden" name="initialDamageAreaM2" value={value.areaM2.trim()} />}
      {(includeEmptyDescription || value.description.trim() !== "") && <input type="hidden" name="description" value={value.description.trim()} />}
      {value.symptoms.map((symptom) => (
        <input key={symptom} type="hidden" name="symptoms" value={symptom} />
      ))}
      {value.otherOpen && value.otherSymptom.trim() && (
        <input type="hidden" name="otherSymptoms" value={value.otherSymptom.trim()} />
      )}
    </>
  );
}

const chipClass = (active: boolean) =>
  `inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-2.5 text-[15px] font-semibold transition ${
    active ? "bg-[var(--foreground)] text-white" : "bg-[var(--fill)] text-[var(--foreground-2)] hover:bg-[var(--fill-soft)]"
  }`;

/** 증상 칩, 피해 범위 목록, 말로 적는 설명. 입력 칸 없이 고르는 방식으로 맞춘다. */
export function DamageDetailsFields({
  value,
  onChange,
  symptomOptions,
  voicePlaceholder,
  descriptionLabel = "더 알려 주실 내용",
  descriptionHint = "선택 입력이에요. 사진을 올리면 AI가 이 설명도 함께 참고해요. 마이크로 말해도 돼요.",
  cultivationM2,
}: {
  value: DamageDetailsValue;
  onChange: Dispatch<SetStateAction<DamageDetailsValue>>;
  symptomOptions: readonly string[];
  voicePlaceholder: string;
  descriptionLabel?: string;
  descriptionHint?: string;
  cultivationM2: number | null | undefined;
}) {
  const set = (patch: Partial<DamageDetailsValue>) => onChange((prev) => ({ ...prev, ...patch }));
  const hasCultivation = cultivationM2 != null && cultivationM2 > 0;

  const areaOptions: { id: AreaChoice; label: string; sub?: string; ratio?: number }[] = [
    ...(hasCultivation
      ? RATIOS.map((item) => {
          const m2 = ratioArea(cultivationM2!, item.ratio);
          return { ...item, sub: `약 ${m2.toLocaleString("ko-KR")}㎡ (${toPyeong(m2)!.toLocaleString("ko-KR")}평)` };
        })
      : []),
    { id: "custom", label: "면적을 직접 적을게요" },
    { id: "unknown", label: "잘 모르겠어요", sub: "현장조사에서 확인해요" },
  ];

  function toggleSymptom(symptom: string) {
    onChange((prev) => ({
      ...prev,
      symptoms: prev.symptoms.includes(symptom)
        ? prev.symptoms.filter((item) => item !== symptom)
        : [...prev.symptoms, symptom],
    }));
  }

  function applyCustom(raw: string, unit: "pyeong" | "m2") {
    const n = Number(raw);
    const valid = raw.trim() && Number.isFinite(n) && n > 0;
    set({
      customValue: raw,
      areaM2: valid ? String(unit === "pyeong" ? Math.round(n * M2_PER_PYEONG) : n) : "",
    });
  }

  function switchUnit(unit: "pyeong" | "m2") {
    if (unit === value.customUnit) return;
    // 이미 적은 값은 같은 면적이 되도록 새 단위로 바꿔 보여 준다
    const m2 = Number(value.areaM2);
    set({
      customUnit: unit,
      ...(value.areaM2 && Number.isFinite(m2) && m2 > 0
        ? { customValue: String(unit === "pyeong" ? Math.round(m2 / M2_PER_PYEONG) : m2) }
        : {}),
    });
  }

  function chooseArea(id: AreaChoice) {
    const option = areaOptions.find((item) => item.id === id);
    if (option?.ratio != null) set({ areaChoice: id, areaM2: String(ratioArea(cultivationM2!, option.ratio)) });
    else if (id === "unknown") set({ areaChoice: id, areaM2: "" });
    else if (id === "custom" && value.areaChoice !== "custom") set({ areaChoice: id, customValue: "", areaM2: "" });
    else set({ areaChoice: id });
  }

  const customM2 = Number(value.areaM2) || 0;
  const customOverTotal = hasCultivation && customM2 > cultivationM2!;

  return (
    <>
      <section className="space-y-3" aria-labelledby="symptom-heading">
        <h2 id="symptom-heading" className="text-[17px] font-bold text-[var(--foreground)]">
          보이는 증상
          <span className="ml-1.5 text-[13px] font-medium text-[var(--subtle)]">여러 개 선택</span>
        </h2>
        <div className="flex flex-wrap gap-2">
          {symptomOptions.map((symptom) => {
            const active = value.symptoms.includes(symptom);
            return (
              <button key={symptom} type="button" aria-pressed={active} onClick={() => toggleSymptom(symptom)} className={chipClass(active)}>
                {active && <CheckMarkSvg size={14} />}
                {symptom}
              </button>
            );
          })}
          <button
            type="button"
            aria-pressed={value.otherOpen}
            aria-expanded={value.otherOpen}
            onClick={() => set({ otherOpen: !value.otherOpen })}
            className={chipClass(value.otherOpen)}
          >
            {value.otherOpen && <CheckMarkSvg size={14} />}
            기타
          </button>
        </div>
        {value.otherOpen && (
          <label className="block pt-1">
            <span className="sr-only">기타 증상</span>
            <input
              type="text"
              value={value.otherSymptom}
              onChange={(e) => set({ otherSymptom: e.target.value })}
              placeholder="어떤 증상인지 적어 주세요 (예: 열매 갈라짐)"
              className="block w-full border-0 border-b-2 border-[var(--line-strong)] bg-transparent px-0 py-2 text-[17px] font-semibold text-[var(--foreground)] outline-none transition placeholder:font-normal placeholder:text-[#c9cfd6] focus:border-[var(--accent)]"
            />
          </label>
        )}
      </section>

      <section className="space-y-3" aria-labelledby="area-heading">
        <h2 id="area-heading" className="text-[17px] font-bold text-[var(--foreground)]">
          전체 중 얼마나 상했나요?
        </h2>
        <div className="overflow-hidden rounded-2xl border border-[var(--line)]" role="radiogroup" aria-labelledby="area-heading">
          {areaOptions.map((option, index) => {
            const active = value.areaChoice === option.id;
            return (
              <div key={option.id} className={index > 0 ? "border-t border-[var(--line)]" : ""}>
                <button
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => chooseArea(option.id)}
                  className={`flex w-full cursor-pointer items-center gap-3 px-4 py-4 text-left transition ${
                    active ? "bg-[var(--peach-bg)]" : "bg-white hover:bg-[var(--fill)]"
                  }`}
                >
                  <span className="min-w-0 flex-1">
                    <span className="block text-[16px] font-bold text-[var(--foreground)]">{option.label}</span>
                    {option.sub && <span className="mt-0.5 block text-[13px] text-[var(--muted)]">{option.sub}</span>}
                  </span>
                  <span
                    aria-hidden="true"
                    className={`flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full border-2 ${
                      active ? "border-[var(--accent)]" : "border-[#c9cfd6]"
                    }`}
                  >
                    {active && <span className="h-2.5 w-2.5 rounded-full bg-[var(--accent)]" />}
                  </span>
                </button>
                {option.id === "custom" && active && (
                  <div className="bg-[var(--peach-bg)] px-4 pb-4">
                    <div className="flex items-center gap-2 border-b-2 border-[var(--accent)] pb-1.5">
                      <input
                        type="number"
                        min={0}
                        step="any"
                        inputMode="decimal"
                        aria-label={`피해 면적 (${value.customUnit === "pyeong" ? "평" : "제곱미터"})`}
                        value={value.customValue}
                        onChange={(e) => applyCustom(e.target.value, value.customUnit)}
                        placeholder="0"
                        className="min-w-0 flex-1 bg-transparent text-[26px] font-bold text-[var(--foreground)] outline-none placeholder:text-[#c9cfd6]"
                      />
                      <div className="inline-flex shrink-0 self-center rounded-xl bg-white p-1 shadow-[0_0_0_1px_var(--line)]" role="radiogroup" aria-label="면적 단위">
                        {(["pyeong", "m2"] as const).map((unit) => (
                          <button
                            key={unit}
                            type="button"
                            role="radio"
                            aria-checked={value.customUnit === unit}
                            onClick={() => switchUnit(unit)}
                            className={`cursor-pointer rounded-lg px-3 py-1 text-[15px] font-bold transition ${
                              value.customUnit === unit ? "bg-[var(--foreground)] text-white" : "text-[var(--muted)]"
                            }`}
                          >
                            {unit === "pyeong" ? "평" : "㎡"}
                          </button>
                        ))}
                      </div>
                    </div>
                    <p
                      className={`mt-2 text-[13.5px] font-semibold ${customOverTotal ? "text-[#c2410c]" : "text-[var(--foreground-2)]"}`}
                      aria-live="polite"
                    >
                      {customM2 > 0
                        ? value.customUnit === "pyeong"
                          ? `약 ${customM2.toLocaleString("ko-KR")}㎡`
                          : `약 ${toPyeong(customM2)!.toLocaleString("ko-KR")}평`
                        : "1평은 약 3.3㎡예요"}
                      {customOverTotal && ` · 전체 면적(${formatArea(cultivationM2!)})보다 커요`}
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
        <p className="text-[13px] leading-relaxed text-[var(--subtle)]">
          {hasCultivation
            ? `전체 ${formatArea(cultivationM2!)} (${toPyeong(cultivationM2)!.toLocaleString("ko-KR")}평) 기준이에요. `
            : ""}
          신고자 추정으로 따로 남고, 정확한 면적은 현장조사에서 확인해요.
        </p>
      </section>

      <VoiceDescriptionField
        label={descriptionLabel}
        hint={descriptionHint}
        rows={3}
        value={value.description}
        onValueChange={(description) => set({ description })}
        includeName={false}
        placeholder={voicePlaceholder}
        allowedSymptoms={symptomOptions}
        onAutoSymptoms={(matched) =>
          onChange((prev) => ({ ...prev, symptoms: Array.from(new Set([...prev.symptoms, ...matched])) }))
        }
      />
    </>
  );
}
