"use client";

import { useEffect } from "react";
import { FigmaIcon } from "./figma-icon";

const key = "jaehae-theme";

export function ThemePreference() {
  useEffect(() => {
    const theme = window.localStorage.getItem(key);
    if (theme === "dark") document.documentElement.dataset.theme = theme;
  }, []);
  return null;
}

export function ThemeToggle() {
  function toggle() {
    const theme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = theme;
    window.localStorage.setItem(key, theme);
  }

  return (
    <button type="button" className="design-button theme-toggle" onClick={toggle}>
      <FigmaIcon name="moon" darkName="sun" size={20} />
      <span className="light-icon">다크</span>
      <span className="dark-icon">라이트</span>
    </button>
  );
}
