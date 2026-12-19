import Link from "next/link";

export default function NotFound() {
  return (
    <main className="farmer-width farmer-main">
      <h1 className="text-2xl font-bold">신고를 찾을 수 없습니다</h1>
      <Link href="/reports" className="font-semibold text-emerald-800 underline">내 신고 목록</Link>
    </main>
  );
}
