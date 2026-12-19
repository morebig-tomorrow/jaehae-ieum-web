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
  void farmerNavActive;
  return (
    <header className={borderless || outcome ? "design-header borderless" : "design-header"}>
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
              <Link className="back-link" href="/farmer" aria-label="신고자 홈으로">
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
  );
}

export function FarmerNav({ active }: { active: "home" | "new" | "reports" }) {
  return (
    <nav aria-label="신고자 화면 메뉴" className="farmer-nav">
      <div className="farmer-width">
        <Link href="/farmer" aria-current={active === "home" ? "page" : undefined}>
          <FigmaIcon
            name={active === "home" ? "icon-home-active" : "icon-home-muted"}
            size={24}
          />
          홈
        </Link>
        <Link
          href="/reports/new"
          className="farmer-nav-primary"
          aria-current={active === "new" ? "page" : undefined}
        >
          <span className="farmer-nav-primary-mark">
            {/* 신고서 작성: 문서 위에 연필 */}
            <svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="white" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
              <path d="M13 3H7a2 2 0 00-2 2v14a2 2 0 002 2h5" />
              <path d="M13 3l5 5v2" />
              <path d="M8.5 9.5h4M8.5 13h3" />
              <path d="M19.4 13.6a1.4 1.4 0 012 2L16 21l-2.8.7.7-2.8z" />
            </svg>
          </span>
          신고하기
        </Link>
        <Link href="/reports" aria-current={active === "reports" ? "page" : undefined}>
          <FigmaIcon
            name={active === "reports" ? "icon-file-dark" : "icon-file-muted"}
            size={24}
          />
          내 신고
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
  return null;
}
