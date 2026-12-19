import Link from "next/link";
import { FigmaIcon } from "../ui/figma-icon";

export const officialNavItems = [
  {
    key: "dashboard",
    label: "대시보드",
    target: "dashboard",
    icon: "icon-clock-muted",
    activeIcon: "icon-clock-blue",
  },
  {
    key: "map",
    label: "피해 지도 현황",
    target: "map",
    icon: "icon-pin-slate",
    activeIcon: "icon-pin-blue",
  },
  {
    key: "reports",
    label: "신고 목록",
    target: "reports",
    icon: "icon-file-muted",
    activeIcon: "icon-file-blue",
  },
  {
    key: "allocation",
    label: "조사팀 배치",
    target: "allocation",
    icon: "icon-calendar-muted",
    activeIcon: "icon-calendar-blue",
  },
  {
    key: "ledger",
    label: "조사대장",
    target: "ledger-draft",
    icon: "icon-checklist-muted",
    activeIcon: "icon-checklist-blue",
  },
] as const;

export type OfficialNavTarget = (typeof officialNavItems)[number]["target"];
export type OfficialNavKey = (typeof officialNavItems)[number]["key"];

export function OfficialSidebar({
  activeNav,
  onNavigate,
}: {
  activeNav: OfficialNavKey;
  onNavigate?: (target: OfficialNavTarget) => void;
}) {
  return (
    <aside className="official-sidebar" aria-label="공무원 행정 업무 메뉴">
      <Link href="/" className="official-sidebar-brand">
        <FigmaIcon name="brand" size={30} />
        <span>재해이음</span>
      </Link>
      <p className="official-sidebar-label">행정 업무 시스템</p>
      <nav className="official-nav-list flex flex-col gap-1">
        {officialNavItems.map((item) => {
          const isActive = activeNav === item.key;
          const className = isActive ? "official-nav-item active" : "official-nav-item";
          const content = (
            <>
              <FigmaIcon name={isActive ? item.activeIcon : item.icon} size={18} />
              <span>{item.label}</span>
            </>
          );
          return onNavigate ? (
            <button
              key={item.key}
              type="button"
              onClick={() => onNavigate(item.target)}
              className={className}
              aria-current={isActive ? "page" : undefined}
            >
              {content}
            </button>
          ) : (
            <Link
              key={item.key}
              href={`/official?view=${item.target}`}
              className={className}
              aria-current={isActive ? "page" : undefined}
            >
              {content}
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto hidden pt-6 md:flex md:flex-col md:gap-1.5">
        <Link
          href="/inspector"
          className="official-nav-item text-[13px] text-[var(--krds-muted)]"
        >
          <FigmaIcon name="icon-pin-slate" size={16} />
          현장조사 모바일 보기
        </Link>
        <Link href="/" className="official-nav-item text-[13px] text-[var(--krds-muted)]">
          <FigmaIcon name="icon-arrow-left" size={16} />
          역할 선택으로 이동
        </Link>
      </div>
    </aside>
  );
}
