/**
 * 진행 중인 재해의 신고 기간 안내.
 * - 중첩 박스·장식 보더·아이콘 상자를 모두 걷어내고,
 *   단일 중립 표면(#F7F8F9) 위에 22px·6px 라운드 배지(D-9) + 제목 + 날짜 한 줄로 구성한다.
 * - 브랜드 색은 D-day 배지에만 절제해서 쓰고, 클릭 버튼으로 오인되지 않게 틴트 톤을 사용한다.
 */
export function DisasterPeriodBanner({
  label,
  badgeText,
  daysRemaining,
  occurredText,
  deadlineText,
  closed = false,
}: {
  label: string;
  badgeText: string;
  daysRemaining?: number;
  occurredText?: string;
  deadlineText?: string;
  closed?: boolean;
}) {
  const title = closed
    ? `${label} 최초 신고 기간이 끝났어요`
    : `${label} 피해 신고 기간`;

  const sub = closed
    ? "추가 피해 기록은 계속 남길 수 있어요"
    : occurredText && deadlineText
      ? `${occurredText} 발생 · ${deadlineText}까지`
      : deadlineText
        ? `${deadlineText}까지 신고할 수 있어요`
        : daysRemaining === 0
          ? "오늘 자정까지 신고할 수 있어요"
          : "기간 안에 피해 사진과 면적을 남겨 주세요";

  const pillLabel = closed
    ? "마감"
    : daysRemaining === 0
      ? "오늘 마감"
      : badgeText;

  return (
    <div
      role="status"
      className="rounded-xl bg-[#F7F8F9] px-4 py-3"
    >
      <div className="flex items-center gap-2">
        <span
          className={`inline-flex h-[22px] shrink-0 items-center rounded-[6px] px-1.5 text-[12px] font-bold tabular-nums ${
            closed
              ? "bg-[#E5E8EB] text-[#6B7684]"
              : "bg-[#FFEBE0] text-[#E14D00]"
          }`}
        >
          {pillLabel}
        </span>
        <p className="min-w-0 truncate text-[14.5px] font-bold leading-snug tracking-[-0.015em] text-[#191F28]">
          {title}
        </p>
      </div>
      <p className="mt-1 truncate text-[13px] text-[#6B7684]">{sub}</p>
    </div>
  );
}
