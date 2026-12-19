import Link from "next/link";

import { FigmaIcon } from "./figma-icon";
import { AiCameraGuideButton } from "./photo-tips-sheet";

export function FarmerAppHeader({
  region,
  resetAction,
}: {
  region?: string | null;
  resetAction?: () => Promise<void>;
}) {
  const label = region ? `서귀포시 ${region}` : "서귀포시 남원읍";
  const locationClass = "inline-flex min-h-11 min-w-0 items-center gap-1.5 whitespace-nowrap text-[15px] font-bold text-[var(--foreground)] transition hover:opacity-75";
  const location = <><FigmaIcon name="icon-pin-dark" size={18} />{label}</>;

  return (
    <header className="mobile-app-bar border-b border-[var(--line)]" aria-label="신고자 공통 헤더">
      <div className="mobile-app-bar-inner px-5">
        {resetAction ? (
          <form action={resetAction}>
            <button type="submit" className={`${locationClass} cursor-pointer`}
              title="등록한 농가 정보를 비우고 처음부터 다시 테스트합니다">
              {location}
            </button>
          </form>
        ) : (
          <Link href="/farmer" className={locationClass} aria-label={`${label} · 홈으로`}>{location}</Link>
        )}
        <AiCameraGuideButton />
      </div>
    </header>
  );
}
