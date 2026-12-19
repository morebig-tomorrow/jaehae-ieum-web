import Link from "next/link";

import { formatDate } from "../lib/format";
import { CHECKPOINT_LABEL } from "../lib/labels";
import type { Checkpoint } from "../lib/types";
import { Badge } from "./parts";

/** 재관찰 안내. 시연 시계 기준 날짜가 되면 확인할 차례로 바뀐다. */
export function Checkpoints({ reportId, checkpoints }: { reportId: number; checkpoints: Checkpoint[] }) {
  if (checkpoints.length === 0) return <p className="text-sm text-stone-500">재관찰 일정이 없습니다.</p>;
  return (
    <ol className="space-y-2">
      {checkpoints.map((c) => (
        <li
          key={c.dayNumber}
          className={`rounded-xl border px-4 py-3 ${c.state === "DUE" ? "border-amber-300 bg-amber-50" : "border-stone-200 bg-white"}`}
        >
          <div className="flex items-center justify-between gap-2">
            <p className="font-medium">
              {c.dayNumber}일 차 <span className="text-sm font-normal text-stone-500">{formatDate(c.dueDate)}</span>
            </p>
            <Badge tone={c.state === "DUE" ? "amber" : c.state === "RECORDED" ? "green" : "neutral"}>{CHECKPOINT_LABEL[c.state]}</Badge>
          </div>
          <p className="mt-1 text-sm text-stone-700">{c.tasks}</p>
          {c.state === "DUE" && (
            <Link href={`/reports/${reportId}/observations/new`} className="mt-2 inline-block text-sm font-semibold text-emerald-800 underline underline-offset-4">
              지금 기록하기
            </Link>
          )}
        </li>
      ))}
    </ol>
  );
}
