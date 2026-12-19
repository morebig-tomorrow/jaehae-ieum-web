import { formatShortDate } from "../lib/format";
import type { Checkpoint } from "../lib/types";
import { FigmaIcon } from "../ui/figma-icon";

function SamplePhoto({ label, position }: { label: string; position: string }) {
  return (
    <figure>
      <span className="obs-photo">
        <span
          role="img"
          aria-label={label}
          className="sample-photo-crop block"
          style={{ backgroundPositionX: position }}
        />
      </span>
      <figcaption>{label}</figcaption>
    </figure>
  );
}

/** 3일 차 관찰 안내 본문 (Figma 16, PC 152:1859 왼쪽) */
export function Day3Guide({
  checkpoint,
  cropLine,
  reportedAt,
  heading = "h2",
}: {
  checkpoint: Checkpoint;
  cropLine: string;
  reportedAt: string | null;
  heading?: "h1" | "h2";
}) {
  const Title = heading;
  return (
    <>
      <div>
        <Title
          className={
            heading === "h1"
              ? "screen-title"
              : "text-[22px] font-bold text-[var(--foreground)]"
          }
        >
          같은 감귤을 다시 봐주세요
        </Title>
        <p className="support-text">
          {formatShortDate(checkpoint.dueDate)} · {cropLine}
        </p>
      </div>
      <div className="callout-neutral">
        <div className="callout-neutral-title">
          <FigmaIcon name="2d-citrus" size={26} />
          오늘 확인할 것
        </div>
        <p>
          {formatShortDate(reportedAt)}에 찍은 과실의 상처가 그대로인지
          살펴보세요. 같은 대상인지 알기 어려우면 메모에 남겨주세요.
        </p>
      </div>
      <div className="obs-photos two">
        <SamplePhoto label="과실 상처" position="0%" />
        <SamplePhoto label="농지 참고" position="50%" />
      </div>
      <div className="callout-success">
        <div className="callout-success-title">
          <FigmaIcon name="2d-check-complete" size={26} />
          관찰 기록 · 상처 재확인
        </div>
        <p>
          {checkpoint.state === "RECORDED"
            ? "기존 상처를 재확인했고 사진을 남겼어요."
            : "3일 차 관찰을 남기면 같은 신고번호에 연결돼요."}
        </p>
      </div>
    </>
  );
}

/** 5일 차 관찰 안내 본문 (Figma 17, PC 152:1859 오른쪽) */
export function Day5Guide({
  checkpoint,
  cropLine,
  heading = "h2",
}: {
  checkpoint: Checkpoint;
  cropLine: string;
  heading?: "h1" | "h2";
}) {
  const Title = heading;
  return (
    <>
      <div>
        <Title
          className={
            heading === "h1"
              ? "screen-title"
              : "text-[22px] font-bold text-[var(--foreground)]"
          }
        >
          변색과 낙과를 확인해요
        </Title>
        <p className="support-text">
          {formatShortDate(checkpoint.dueDate)} · {cropLine}
        </p>
      </div>
      <div className="obs-photos three">
        <SamplePhoto label="과실 상태" position="0%" />
        <SamplePhoto label="밭 전경" position="50%" />
        <SamplePhoto label="떨어진 감귤" position="100%" />
      </div>
      <div className="callout-neutral">
        <div className="callout-neutral-title">
          <FigmaIcon name="2d-report" size={26} />
          사진과 추정 면적을 함께 기록해요
        </div>
        <p>
          처음 신고한 내용에 이어서 저장돼요. 밭 정보는 다시 입력하지 않아도
          돼요.
        </p>
      </div>
    </>
  );
}
