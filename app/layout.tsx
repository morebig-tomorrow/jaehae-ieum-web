import type { Metadata, Viewport } from "next";
import { ThemePreference } from "./ui/theme-toggle";
import "@fontsource-variable/noto-sans-kr";
import "./globals.css";

export const metadata: Metadata = {
  title: "재해이음 | 농업재해 피해 신고",
  description: "농업재해 피해 신고와 추가 관찰 기록",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "재해이음",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#16171b" },
  ],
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
