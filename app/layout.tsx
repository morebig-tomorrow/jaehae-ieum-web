import type { Metadata } from "next";
import { ThemePreference } from "./ui/theme-toggle";
import "@fontsource-variable/noto-sans-kr";
import "./globals.css";

export const metadata: Metadata = {
  title: "재해이음 | 농업재해 피해 신고",
  description: "농업재해 피해 신고와 추가 관찰 기록",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko">
      <body>
        <ThemePreference />
        {children}
      </body>
    </html>
  );
}
