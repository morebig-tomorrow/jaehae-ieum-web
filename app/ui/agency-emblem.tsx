export type AgencyId = "mydata" | "nongupez" | "farmland-ledger";

/**
 * 토스 정부24/공공기관 연동 화면과 동일한 진남색 원형 배경의 대한민국 정부 태극 심볼.
 * 행정안전부·국립농산물품질관리원·농림축산식품부 공통 정부상징(GI) 색상 적용:
 * 정부청색(#0B3A75), 정부적색(#E4032E), 백색(#FFFFFF).
 */
export function GovTaegeukIcon({ size = 56 }: { size?: number }) {
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-full bg-[#0B3A75]"
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <svg
        width={Math.round(size * 0.62)}
        height={Math.round(size * 0.62)}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* 흰색 외곽 회전 호 (진남색 바탕 위에서 태극 회전 실루엣 형성) */}
        <path
          d="M45.5 46.8C39.2 54.6 27.6 56.8 18.6 51.6C9.1 46.1 5.4 33.9 10.2 23.6C14.7 13.9 25.4 8.8 35.8 10.7C25.9 11.4 18.2 18.9 18.0 27.9C17.8 34.4 22.5 39.4 28.9 39.4C33.4 39.4 36.8 36.8 39.8 33.5C43.2 29.8 48.2 31.4 48.9 36.9C49.4 40.5 48.1 43.9 45.5 46.8Z"
          fill="#FFFFFF"
        />
        {/* 정부적색(#E4032E): 상단 우측 회전 호 */}
        <path
          d="M19.8 17.6C25.6 10.2 36.8 7.8 45.8 13.1C55.0 18.6 58.3 30.6 53.3 40.5C49.6 47.9 42.3 52.6 33.9 53.3C43.1 50.6 49.3 42.5 48.5 33.0C47.7 24.1 40.2 17.4 31.4 17.9C27.0 18.2 23.1 20.0 19.8 17.6Z"
          fill="#E4032E"
        />
        {/* 중앙 진남색 태극 코어 */}
        <circle cx="31.5" cy="34.5" r="7.2" fill="#0B3A75" />
      </svg>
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
