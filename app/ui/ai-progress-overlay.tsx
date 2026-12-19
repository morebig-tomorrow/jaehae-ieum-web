"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useFormStatus } from "react-dom";

import { FigmaIcon } from "./figma-icon";

export type AiProgressPreset =
  | "report-create"
  | "observation-compare"
  | "photo-review"
  | "draft-update"
  | "allocation";

interface ProgressStep {
  title: string;
  sub: string;
  label: string;
}

interface PresetConfig {
  badge: string;
  icon: string;
  scanBeam: boolean;
  tone: "farmer" | "official";
  footnote: string;
  intervalMs: number;
  steps: ProgressStep[];
}

const PRESETS: Record<AiProgressPreset, PresetConfig> = {
  "report-create": {
    badge: "AI 분석 중",
    icon: "2d-ai-scan",
    scanBeam: true,
    tone: "farmer",
    footnote: "AI 분석 결과는 참고용이며, 최종 피해 확인은 담당자가 해요.",
    intervalMs: 2000,
    steps: [
      {
        title: "피해 사진을 안전하게 올리고 있어요",
        sub: "원본 사진은 훼손 없이 그대로 보관해요",
        label: "사진 올리기",
      },
      {
        title: "AI가 사진 속 피해 흔적을 살펴보고 있어요",
        sub: "과피 상처, 낙과, 잎 손상 등을 꼼꼼히 확인하고 있어요",
        label: "AI 사진 분석",
      },
      {
        title: "등록된 농지 정보로 신고 초안을 만들고 있어요",
        sub: "제출 전에 모든 내용을 직접 확인하고 고칠 수 있어요",
        label: "신고 초안 정리",
      },
    ],
  },
  "observation-compare": {
    badge: "AI 변화 비교 중",
    icon: "2d-ai-scan",
    scanBeam: true,
    tone: "farmer",
    footnote: "AI 비교 결과는 참고용이며, 현장조사 때 함께 확인해요.",
    intervalMs: 2000,
    steps: [
      {
        title: "새로 찍은 피해 사진을 올리고 있어요",
        sub: "날짜별 관찰 기록으로 차곡차곡 저장하고 있어요",
        label: "추가 기록 저장",
      },
      {
        title: "AI가 이전 사진과 달라진 점을 비교하고 있어요",
        sub: "피해가 번졌거나 새로 생긴 흔적이 있는지 살펴보고 있어요",
        label: "이전 기록과 비교",
      },
      {
        title: "변화 내용을 보기 쉽게 정리하고 있어요",
        sub: "잠시만 기다리면 비교 결과를 바로 볼 수 있어요",
        label: "비교 결과 정리",
      },
    ],
  },
  "photo-review": {
    badge: "AI 사진 검토 중",
    icon: "2d-ai-scan",
    scanBeam: true,
    tone: "farmer",
    footnote: "AI 검토는 제출 전 확인을 돕는 안내이며, 신고를 막지 않아요.",
    intervalMs: 1900,
    steps: [
      {
        title: "올려주신 사진을 확인하고 있어요",
        sub: "기존 사진과 함께 빠진 각도가 없는지 보고 있어요",
        label: "사진 확인",
      },
      {
        title: "AI가 피해 흔적을 다시 분석하고 있어요",
        sub: "사진에서 관찰되는 피해 현상을 정리하고 있어요",
        label: "AI 재분석",
      },
      {
        title: "사전검토 결과를 정리하고 있어요",
        sub: "곧 업데이트된 안내를 보여드릴게요",
        label: "검토 결과 반영",
      },
    ],
  },
  "draft-update": {
    badge: "AI 다시 확인 중",
    icon: "2d-ai-scan",
    scanBeam: true,
    tone: "farmer",
    footnote: "제출 전까지는 언제든 내용을 다시 고칠 수 있어요.",
    intervalMs: 1900,
    steps: [
      {
        title: "입력하신 농지·피해 정보를 저장하고 있어요",
        sub: "작물과 면적 정보를 신고 초안에 반영하고 있어요",
        label: "정보 저장",
      },
      {
        title: "AI가 바뀐 내용에 맞춰 사진을 다시 확인하고 있어요",
        sub: "잠시만 기다리면 확인 화면으로 이동해요",
        label: "AI 다시 확인",
      },
    ],
  },
  allocation: {
    badge: "배치안 계산 중",
    icon: "2d-inspector",
    scanBeam: false,
    tone: "official",
    footnote: "배치안은 초안으로 생성되며, 담당자 승인 전에는 확정되지 않아요.",
    intervalMs: 1800,
    steps: [
      {
        title: "미배정 피해 신고를 권역별로 모으고 있어요",
        sub: "읍·면별 접수 건수와 피해 규모를 확인하고 있어요",
        label: "신고 현황 집계",
      },
      {
        title: "조사팀 인원과 방문 순서를 계산하고 있어요",
        sub: "효율적인 현장 방문 동선을 정리하고 있어요",
        label: "배치안 계산",
      },
    ],
  },
};

function AiProgressStage({ preset }: { preset: AiProgressPreset }) {
  const config = PRESETS[preset];
  const [stepIndex, setStepIndex] = useState(0);

  useEffect(() => {
    if (config.steps.length <= 1) return;
    const timer = window.setInterval(() => {
      setStepIndex((prev) => (prev < config.steps.length - 1 ? prev + 1 : prev));
    }, config.intervalMs);
    return () => window.clearInterval(timer);
  }, [config.intervalMs, config.steps.length]);

  const current = config.steps[stepIndex] ?? config.steps[0];
  const progressPct =
    config.steps.length === 1
      ? 72
      : Math.min(92, Math.round(((stepIndex + 1) / config.steps.length) * 86 + 6));

  return (
    <div
      className={`ai-progress-overlay ${config.tone === "official" ? "official" : ""}`}
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <div className="ai-progress-card">
        <div className="ai-progress-hero" aria-hidden="true">
          <span className="ai-progress-halo" />
          <div className="ai-progress-icon-box">
            <FigmaIcon name={config.icon} size={46} />
            {config.scanBeam && <span className="ai-progress-scan-beam" />}
          </div>
        </div>

        <span className="ai-progress-badge">
          <span className="ai-progress-dot" aria-hidden="true" />
          {config.badge}
        </span>

        <div key={stepIndex} className="ai-progress-copy">
          <h2 className="ai-progress-title">{current.title}</h2>
          <p className="ai-progress-sub">{current.sub}</p>
        </div>

        <div className="ai-progress-bar" aria-hidden="true">
          <div className="ai-progress-bar-fill" style={{ width: `${progressPct}%` }} />
        </div>

        {config.steps.length > 1 && (
          <ol className="ai-progress-steps" aria-label="진행 단계">
            {config.steps.map((step, index) => {
              const state =
                index < stepIndex ? "done" : index === stepIndex ? "active" : "upcoming";
              return (
                <li key={step.label} className={`ai-progress-step ${state}`}>
                  <span className="ai-progress-step-indicator" aria-hidden="true">
                    {state === "done" ? (
                      <svg viewBox="0 0 16 16" width="12" height="12" fill="none">
                        <path
                          d="M3.5 8.2L6.6 11.3L12.5 5.2"
                          stroke="currentColor"
                          strokeWidth="2.2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    ) : state === "active" ? (
                      <span className="ai-progress-spinner" />
                    ) : (
                      <span className="ai-progress-step-dot" />
                    )}
                  </span>
                  <span className="ai-progress-step-label">{step.label}</span>
                  <span className="ai-progress-step-state">
                    {state === "done" ? "완료" : state === "active" ? "진행 중" : "대기"}
                  </span>
                </li>
              );
            })}
          </ol>
        )}

        <p className="ai-progress-footnote">{config.footnote}</p>
      </div>
    </div>
  );
}

/** 토스 스타일 전체 화면 AI 분석 진행 오버레이. */
export function AiAnalysisOverlay({
  open,
  preset,
}: {
  open: boolean;
  preset: AiProgressPreset;
}) {
  if (!open || typeof document === "undefined") return null;
  return createPortal(<AiProgressStage preset={preset} />, document.body);
}

/** `<form>` 내부에 두면 Server Action 실행(pending) 동안 AI 분석 진행 화면을 자동으로 띄운다. */
export function FormAiProgress({ preset }: { preset: AiProgressPreset }) {
  const { pending } = useFormStatus();
  return <AiAnalysisOverlay open={pending} preset={preset} />;
}

/** 분석 상태가 PENDING/PROCESSING일 때 카드 자리에 보여주는 인라인 진행 안내. */
export function AiInlineProgress({
  title,
  sub,
}: {
  title: string;
  sub: string;
}) {
  return (
    <div className="ai-inline-progress" role="status" aria-live="polite" aria-busy="true">
      <div className="ai-inline-icon" aria-hidden="true">
        <FigmaIcon name="2d-ai-scan" size={32} />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="ai-progress-spinner inline" aria-hidden="true" />
          <p className="text-[15px] font-bold text-[var(--foreground)]">{title}</p>
        </div>
        <p className="mt-1 text-[13px] leading-relaxed text-[var(--muted)]">{sub}</p>
      </div>
    </div>
  );
}
