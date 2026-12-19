export type AgencyId = "mydata" | "nongupez" | "farmland-ledger";

/**
 * 대한민국 정부상징(태극 문양, 2016년 제정) 원본 심볼.
 * 정부24·토스 공공기관 연동 화면처럼 흰 원형 배경 + 미세 테두리 위에 표시한다.
 * 원본: 「대한민국 정부상징체계 디자인 가이드」(정부청색 #003764, 정부적색 #E4032E).
 */
export function GovTaegeukIcon({ size = 56 }: { size?: number }) {
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-full border border-[#E5E8EB] bg-white"
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/figma/gov-emblem.svg"
        alt=""
        width={Math.round(size * 0.78)}
        height={Math.round(size * 0.78)}
        className="block"
      />
    </span>
  );
}

/** DESIGN.md 2-2 기준: 폰트 글리프(U+2713) 대신 사용하는 SVG 체크 아이콘 */
export function CheckMarkSvg({
  size = 13,
  strokeWidth = 2.6,
}: {
  size?: number;
  strokeWidth?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M3.2 8.4L6.5 11.7L12.8 4.8"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function AgencyEmblem({
  agency,
  size = 40,
}: {
  agency: AgencyId;
  size?: number;
}) {
  void agency;
  return <GovTaegeukIcon size={size} />;
}
