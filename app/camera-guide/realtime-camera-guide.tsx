"use client";
/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import { useEffect, useRef, useState, type ChangeEvent } from "react";

import { FigmaIcon } from "../ui/figma-icon";

type ShotMode = "closeup" | "overview";

const SHOT_GUIDE: Record<
  ShotMode,
  {
    voiceText: string;
    shortVoice: string;
    sampleSrc: string;
    tag1: string;
    tag2: string;
    chips: { label: string; ok: boolean }[];
    sizeValue: string;
    sizeSub: string;
    damageValue: string;
    damageSub: string;
    leafValue: string;
    leafSub: string;
    detail1: string;
    detail2: string;
    detail3: string;
  }
> = {
  closeup: {
    voiceText:
      "“조금 뒤로 물러서세요 (현재 18cm → 권장 35cm) · 잎과 과실이 함께 나오게 맞춰주세요”",
    shortVoice: "“조금 뒤로 물러서세요 (현재 18cm → 권장 35cm)”",
    sampleSrc: "/figma/ai-camera-sample.png",
    tag1: "과실 직경 6.4cm · 표피 손상 약 22%",
    tag2: "타박 상처 4개소 · 주변 잎 3장 감지",
    chips: [
      { label: "과실·주변 잎 3장 확인", ok: true },
      { label: "각도 45° 양호", ok: true },
      { label: "15cm 뒤로 권장", ok: false },
    ],
    sizeValue: "6.4 cm",
    sizeSub: "표준 노지감귤 M~L",
    damageValue: "약 22%",
    damageSub: "우박 타박 4개소",
    leafValue: "양호",
    leafSub: "주변 잎 3장 감지",
    detail1: "과실 상단·중앙 4개소 (직경 0.7~1.3cm)",
    detail2: "잎 가장자리 찢어짐 2개소 확인 (우박 충격 흔적)",
    detail3: "밭 전체 범위 확인을 위해 2~3m 뒤 전경 1장 추가 권장",
  },
  overview: {
    voiceText:
      "“아주 좋아요 (거리 약 2.6m) · 감귤나무 3그루와 돌담·바닥 낙과가 함께 보여요”",
    shortVoice: "“좋아요 · 나무 3그루와 낙과 범위가 확인돼요”",
    sampleSrc: "/figma/citrus-day5-drop.png",
    tag1: "밭 전경 확보 · 낙과 밀집 구역 감지",
    tag2: "감귤나무 3그루+ · 제주 돌담 확인",
    chips: [
      { label: "나무 3그루 이상 확인", ok: true },
      { label: "거리 2.6m 적정", ok: true },
      { label: "자연광 초점 양호", ok: true },
    ],
    sizeValue: "2.6 m",
    sizeSub: "권장 전경 촬영 거리",
    damageValue: "낙과 다수",
    damageSub: "바닥 낙과 분포 확인",
    leafValue: "전경 확보",
    leafSub: "돌담·수관 전체 포함",
    detail1: "나무 하단 및 고랑 바닥 낙과 다수 분포 확인",
    detail2: "주변 감귤나무 3그루 이상·제주 돌담 경계 식별 가능",
    detail3: "근접·전경 사진이 모두 준비되어 AI 사전검토에 적합해요",
  },
};

/** Figma 모바일 21 (214:373) & 농민 PC 09 (215:292) — AI 촬영 가이드 · 즉시 손상 분석 */
export function RealtimeCameraGuide({ returnTo = "/reports/new#guided-photos" }: { returnTo?: string }) {
  const [mode, setMode] = useState<ShotMode>("closeup");
  const [voiceOn, setVoiceOn] = useState(true);
  const [customPhoto, setCustomPhoto] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const guide = SHOT_GUIDE[mode];

  useEffect(() => {
    return () => {
      if (customPhoto) URL.revokeObjectURL(customPhoto);
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [customPhoto]);

  function speak(text: string) {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text.replaceAll("“", "").replaceAll("”", ""));
    utter.lang = "ko-KR";
    utter.rate = 1.02;
    window.speechSynthesis.speak(utter);
  }

  function toggleVoice() {
    const next = !voiceOn;
    setVoiceOn(next);
    if (next) speak(guide.shortVoice);
    else if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  }

  function switchMode(next: ShotMode) {
    setMode(next);
    setCustomPhoto(null);
    if (voiceOn) speak(SHOT_GUIDE[next].shortVoice);
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (customPhoto) URL.revokeObjectURL(customPhoto);
    setCustomPhoto(URL.createObjectURL(file));
    if (voiceOn) speak("사진이 확인됐어요. 측정 결과를 확인한 뒤 신고에 첨부해 주세요.");
  }

  return (
    <div className="ax-two-col">
      {/* 좌측 / 상단: 실시간 촬영 가이드라인 · 음성 안내 */}
      <section className="ax-panel" aria-label="실시간 촬영 가이드라인 및 음성 안내">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-[17.5px] font-bold tracking-tight text-[var(--foreground)] min-[900px]:text-[19px]">
            실시간 촬영 가이드라인 · 음성 안내
          </h1>
          <button
            type="button"
            onClick={toggleVoice}
            aria-pressed={voiceOn}
            className={`cursor-pointer rounded-full px-3 py-1 text-[11.5px] font-bold transition ${
              voiceOn
                ? "bg-[var(--peach-soft)] text-[var(--accent)]"
                : "bg-[var(--fill)] text-[var(--muted)]"
            }`}
          >
            {voiceOn ? "음성 안내 ON" : "음성 안내 OFF"}
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex gap-1.5" role="tablist" aria-label="촬영 각도 가이드">
            <button
              type="button"
              role="tab"
              aria-selected={mode === "closeup"}
              onClick={() => switchMode("closeup")}
              className={`cursor-pointer rounded-full border px-3 py-1 text-[12px] font-semibold transition ${
                mode === "closeup"
                  ? "border-[var(--accent)] bg-[var(--peach-soft)] text-[var(--active)]"
                  : "border-[var(--line-strong)] bg-white text-[var(--muted)]"
              }`}
            >
              1. 근접 샷 (30~40cm)
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "overview"}
              onClick={() => switchMode("overview")}
              className={`cursor-pointer rounded-full border px-3 py-1 text-[12px] font-semibold transition ${
                mode === "overview"
                  ? "border-[var(--accent)] bg-[var(--peach-soft)] text-[var(--active)]"
                  : "border-[var(--line-strong)] bg-white text-[var(--muted)]"
              }`}
            >
              2. 전경 샷 (2~3m)
            </button>
          </div>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="cursor-pointer rounded-full border border-[var(--line-strong)] bg-[var(--fill)] px-3 py-1 text-[12px] font-semibold text-[var(--foreground-2)] transition hover:bg-[var(--fill-soft)]"
          >
            내 사진으로 테스트
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="sr-only"
            onChange={handleFileChange}
          />
        </div>

        <div className="flex flex-col gap-2.5 rounded-[18px] bg-[#191f28] p-3.5">
          <div className="flex items-center gap-2 rounded-xl bg-[#ff6600] px-3 py-2 text-white">
            <span className="shrink-0 text-[11px] font-bold text-[#fff2e8]">
              {voiceOn ? "실시간 음성 피드백" : "음성 안내 꺼짐"}
            </span>
            <p className="min-w-0 flex-1 text-[12px] font-bold leading-snug">
              {guide.shortVoice}
            </p>
          </div>

          <div className="relative h-[236px] w-full overflow-hidden rounded-[14px] bg-black">
            <img
              src={customPhoto ?? guide.sampleSrc}
              alt={mode === "closeup" ? "감귤 우박 피해 근접 촬영 예시" : "감귤밭 낙과 전경 촬영 예시"}
              className="h-full w-full object-cover"
            />
            {mode === "closeup" && !customPhoto && (
              <img
                src="/figma/ai-camera-overlay-mobile.svg"
                alt=""
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 h-full w-full object-fill"
              />
            )}
            <div className="pointer-events-none absolute left-4 top-4 rounded-lg bg-[#191f28]/85 px-2.5 py-1 text-[11px] font-bold text-[#34d399]">
              {guide.tag1}
            </div>
            <div className="pointer-events-none absolute bottom-4 right-4 rounded-lg bg-[#191f28]/85 px-2.5 py-1 text-[11px] font-bold text-[#ffd166]">
              {guide.tag2}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {guide.chips.map((chip) => (
              <span
                key={chip.label}
                className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                  chip.ok ? "bg-[#1f3a2e] text-[#4ade80]" : "bg-[#4a2c12] text-[#ffa94d]"
                }`}
              >
                {chip.label}
              </span>
            ))}
          </div>
        </div>

        <div className="rounded-xl bg-[#f9fafb] px-4 py-3.5">
          <h2 className="text-[13.5px] font-bold text-[var(--foreground)]">
            정확한 AI 판독을 위한 현장 촬영 3원칙 (Plantix·FAO 기준)
          </h2>
          <ol className="mt-2 space-y-1.5 text-[12px] leading-relaxed text-[#4e5968]">
            <li>
              1. 근접 샷 (30~40cm · 45°~90°): 피해 과실 1~2개 + 주변 잎 2~3장이 프레임 안에 함께 나오게 촬영
            </li>
            <li>
              2. 전경 샷 (2~3m 뒤로): 감귤나무 3그루 이상과 제주 돌담·하우스 아치가 함께 나오게 촬영
            </li>
            <li>
              3. 조명·흔들림: 직사광선·플래시는 끄고 자연광(그늘)에서 음성 가이드에 맞춰 흔들리지 않게 촬영
            </li>
          </ol>
        </div>
      </section>

      {/* 우측 / 하단: 촬영 즉시 AI 분석 결과 */}
      <section className="ax-panel" aria-label="촬영 즉시 AI 분석 결과">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-[17.5px] font-bold tracking-tight text-[var(--foreground)] min-[900px]:text-[19px]">
            촬영 즉시 AI 분석 결과
          </h2>
          <span className="rounded-full bg-[#eef4ff] px-2.5 py-1 text-[11px] font-bold text-[#256ef4]">
            참고용 자동측정
          </span>
        </div>

        <p className="text-[13px] leading-relaxed text-[var(--muted)]">
          사진을 찍는 즉시 과실 크기, 표피 손상 면적 비율(%), 감지 증상을 자동 표시해 누락 없는 신고를
          도와줘요.
        </p>

        <div className="grid grid-cols-3 gap-2.5">
          <div className="rounded-xl bg-[#f9fafb] px-3 py-3">
            <p className="text-[11px] font-medium text-[#6b7684]">
              {mode === "closeup" ? "추정 과실 크기" : "촬영 거리"}
            </p>
            <p className="mt-1 text-[15px] font-bold text-[var(--foreground)] min-[900px]:text-[18px]">
              {guide.sizeValue}
            </p>
            <p className="mt-0.5 text-[11px] text-[#6b7684]">{guide.sizeSub}</p>
          </div>
          <div className="rounded-xl bg-[#f9fafb] px-3 py-3">
            <p className="text-[11px] font-medium text-[#6b7684]">
              {mode === "closeup" ? "표피 손상 면적" : "전경 피해 감지"}
            </p>
            <p className="mt-1 text-[15px] font-bold text-[#ff6600] min-[900px]:text-[18px]">
              {guide.damageValue}
            </p>
            <p className="mt-0.5 text-[11px] text-[#6b7684]">{guide.damageSub}</p>
          </div>
          <div className="rounded-xl bg-[#f9fafb] px-3 py-3">
            <p className="text-[11px] font-medium text-[#6b7684]">잎·전경 확보</p>
            <p className="mt-1 text-[15px] font-bold text-[#1b7a3e] min-[900px]:text-[18px]">
              {guide.leafValue}
            </p>
            <p className="mt-0.5 text-[11px] text-[#6b7684]">{guide.leafSub}</p>
          </div>
        </div>

        <div className="space-y-2.5 rounded-xl bg-[#f9fafb] px-4 py-3.5">
          <h3 className="text-[13.5px] font-bold text-[var(--foreground)]">AI 시각 측정 세부 항목</h3>
          <dl className="space-y-2 text-[12.5px]">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <dt className="font-medium text-[#6b7684]">과실 타박·함몰 흔적</dt>
              <dd className="font-semibold text-[var(--foreground)]">{guide.detail1}</dd>
            </div>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <dt className="font-medium text-[#6b7684]">주변 잎·전경 확인</dt>
              <dd className="font-semibold text-[var(--foreground)]">{guide.detail2}</dd>
            </div>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <dt className="font-medium text-[#6b7684]">권장 추가 촬영</dt>
              <dd className="font-semibold text-[var(--foreground)]">{guide.detail3}</dd>
            </div>
          </dl>
        </div>

        <div className="flex items-center gap-2.5 rounded-xl bg-[#fff8e1] px-3.5 py-3">
          <FigmaIcon name="2d-notice-warn" size={24} />
          <p className="min-w-0 flex-1 text-[12px] font-medium leading-relaxed text-[#5d4600]">
            AI 크기·손상률(%)은 촬영 품질 확인 및 현장조사 참고용이며, 최종 피해율과 재해 인정 여부는
            관할 담당자의 현장조사로 확정됩니다.
          </p>
        </div>

        <div className="ax-actions">
          <Link href={returnTo} className="design-button primary">
            이 사진과 AI 측정값 신고에 첨부하기
          </Link>
          <button
            type="button"
            onClick={() => switchMode(mode === "closeup" ? "overview" : "closeup")}
            className="design-button full"
          >
            {mode === "closeup" ? "전경 사진 이어서 찍기" : "근접 샷 다시 보기"}
          </button>
        </div>
      </section>
    </div>
  );
}
