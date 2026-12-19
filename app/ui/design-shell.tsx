import Link from "next/link";
import type { ReactNode } from "react";
import { FigmaIcon } from "./figma-icon";

export function DesignHeader({
  back,
  title,
  wide,
  children,
  outcome,
  borderless,
  farmerNavActive,
  regionLabel = "서귀포시 남원읍",
}: {
  back?: string;
  title?: string;
  wide?: boolean;
  children?: ReactNode;
  outcome?: boolean;
  borderless?: boolean;
  farmerNavActive?: "home" | "reports" | "schedule" | "benefits";
  regionLabel?: string;
}) {
  return (
    <>
      {farmerNavActive && (
        <header className="farmer-pc-header">
          <div className="farmer-pc-header-inner">
            <div className="flex items-center">
              <Link href="/" className="brand-line">
                <span className="brand-symbol"><FigmaIcon name="brand" size={34} /></span>
                <span>재해이음</span>
              </Link>
              <nav aria-label="농민 PC 메뉴" className="farmer-pc-nav">
                <Link
                  href="/farmer"
                  aria-current={farmerNavActive === "home" ? "page" : undefined}
                >
                  홈
                </Link>
                <Link
                  href="/reports"
                  aria-current={farmerNavActive === "reports" ? "page" : undefined}
                >
                  내 신고
                </Link>
                <Link
                  href="/schedule"
                  aria-current={farmerNavActive === "schedule" ? "page" : undefined}
                >
                  관찰 일정
                </Link>
                <Link
                  href="/benefits"
                  aria-current={farmerNavActive === "benefits" ? "page" : undefined}
                >
                  보상·지원 안내
                </Link>
              </nav>
            </div>
            <div className="header-actions">
              <Link href="/" className="farmer-pc-pill" title="역할 선택으로 이동">
                {regionLabel} · 농민용
              </Link>
              <Link href="/reports/new" className="farmer-pc-cta">
                + 새 피해 신고
              </Link>
            </div>
          </div>
        </header>
      )}

      <header
        className={`${borderless || outcome ? "design-header borderless" : "design-header"}${
          farmerNavActive ? " farmer-mobile-only-header" : ""
        }`}
      >
        <div className={wide ? "landing-width" : "farmer-width"}>
          {back ? (
            <div className="flex w-full items-center justify-between gap-2">
              <div className="brand-line">
                <Link className="back-link" href={back} aria-label="뒤로 가기">
                  <FigmaIcon name="icon-arrow-left" size={22} />
                </Link>
                <span className="text-[17px] font-semibold">{title}</span>
              </div>
              {children && <div className="header-actions">{children}</div>}
            </div>
          ) : outcome ? (
            <div className="flex w-full items-center justify-between gap-2">
              <div className="brand-line">
                <Link className="back-link" href="/farmer" aria-label="농민 홈으로">
                  <FigmaIcon name="icon-arrow-left" size={22} />
                </Link>
                <span className="text-[17px] font-semibold">{title}</span>
              </div>
            </div>
          ) : (
            <>
              <Link href="/" className="brand-line">
                <span className="brand-symbol"><FigmaIcon name="brand" size={34} /></span>
                <span>{title ?? "재해이음"}</span>
              </Link>
              {children && <div className="header-actions">{children}</div>}
            </>
          )}
        </div>
      </header>
    </>
  );
}

export function FarmerNav({ active }: { active: "home" | "reports" | "schedule" | "benefits" }) {
  return (
    <nav aria-label="농민 화면 메뉴" className="farmer-nav">
      <div className="farmer-width">
        <Link href="/farmer" aria-current={active === "home" ? "page" : undefined}>
          <FigmaIcon
            name={active === "home" ? "icon-home-active" : "icon-home-muted"}
            size={24}
          />
          홈
        </Link>
        <Link href="/reports" aria-current={active === "reports" ? "page" : undefined}>
          <FigmaIcon
            name={active === "reports" ? "icon-file-dark" : "icon-file-muted"}
            size={24}
          />
          내 신고
        </Link>
        <Link href="/schedule" aria-current={active === "schedule" ? "page" : undefined}>
          <FigmaIcon
            name={active === "schedule" ? "icon-calendar-dark" : "icon-calendar-muted"}
            size={24}
          />
          관찰 일정
        </Link>
        <Link href="/benefits" aria-current={active === "benefits" ? "page" : undefined}>
          <FigmaIcon
            name={active === "benefits" ? "icon-checklist-dark" : "icon-checklist-muted"}
            size={24}
          />
          보상 안내
        </Link>
      </div>
    </nav>
  );
}

export function DemoNotice({ text }: { text?: string }) {
  return (
    <p className="demo-notice">
      {text ?? "제출된 신고는 관할 담당자 확인 후 현장조사가 진행됩니다."}
    </p>
  );
}

export function FarmerPcFooter() {
  return (
    <footer className="farmer-pc-footer">
      <div className="farmer-pc-footer-inner">
        <span>재해이음 · 제주 농업재해 AX 피해 신고·분석·보상 안내 서비스</span>
        <span>AI 측정 및 예상 지원금은 참고 정보이며, 최종 판정은 관할 담당자 현장조사로 확정됩니다</span>
      </div>
    </footer>
  );
}
