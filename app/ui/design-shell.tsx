import Link from "next/link";
import type { ReactNode } from "react";
import { FigmaIcon } from "./figma-icon";
import { ThemeToggle } from "./theme-toggle";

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
  farmerNavActive?: "home" | "reports" | "schedule";
  regionLabel?: string;
}) {
  return (
    <>
      {farmerNavActive && (
        <header className="farmer-pc-header">
          <div className="farmer-pc-header-inner">
            <div className="flex items-center">
              <Link href="/" className="brand-line text-[21px]">
                <FigmaIcon name="brand" size={34} />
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
              </nav>
            </div>
            <div className="header-actions">
              <Link href="/" className="farmer-pc-pill" title="역할 선택으로 이동">
                {regionLabel} · 농민용
              </Link>
              <Link href="/reports/new" className="farmer-pc-cta">
                새 피해 신고
              </Link>
              <ThemeToggle />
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
                  <FigmaIcon name="icon-arrow-left" darkName="back-dark" size={22} />
                </Link>
                <span className="text-[17px] font-semibold">{title}</span>
              </div>
              {children && <div className="header-actions">{children}</div>}
            </div>
          ) : outcome ? (
            <div className="flex w-full items-center justify-between gap-2">
              <div className="brand-line">
                <Link className="back-link" href="/farmer" aria-label="농민 홈으로">
                  <FigmaIcon name="icon-arrow-left" darkName="back-dark" size={22} />
                </Link>
                <span className="text-[17px] font-semibold">{title}</span>
              </div>
            </div>
          ) : (
            <>
              <Link href="/" className="brand-line">
                <FigmaIcon name="brand" size={wide ? 38 : 30} />
                <span>{title ?? "재해이음"}</span>
              </Link>
              <div className="header-actions">
                {children}
                {!wide && <ThemeToggle />}
              </div>
            </>
          )}
        </div>
      </header>
    </>
  );
}

export function FarmerNav({ active }: { active: "home" | "reports" | "schedule" }) {
  return (
    <nav aria-label="농민 화면 메뉴" className="farmer-nav">
      <div className="farmer-width">
        <Link href="/farmer" aria-current={active === "home" ? "page" : undefined}>
          <FigmaIcon
            name={active === "home" ? "icon-home-active" : "icon-home-muted"}
            darkName={active === "home" ? "home-active-dark" : "home-dark"}
            size={24}
          />
          홈
        </Link>
        <Link href="/reports" aria-current={active === "reports" ? "page" : undefined}>
          <FigmaIcon
            name={active === "reports" ? "icon-file-dark" : "icon-file-muted"}
            darkName={active === "reports" ? "report-active-dark" : "report-tab-dark"}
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
        <span>재해이음 · 제주 농업재해 피해 신고 및 추적 서비스</span>
        <span>제출된 신고는 관할 담당자 확인 후 현장조사가 진행됩니다</span>
      </div>
    </footer>
  );
}
