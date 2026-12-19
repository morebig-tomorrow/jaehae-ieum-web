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
  return null;
}
