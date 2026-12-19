import { SUBJECT_LABEL, SUBJECT_OPTIONS } from "../lib/labels";
import type { PhotoSubject } from "../lib/types";
import { inputClass } from "./parts";

/** 사진 칸. 칸마다 무엇을 찍었는지 고르면 AI가 증거가 충분한지 판단하는 데 쓴다. */
export function PhotoSlots({ defaults }: { defaults: PhotoSubject[] }) {
  return (
    <div className="space-y-3">
      {defaults.map((subject, i) => (
        <div key={i} className="rounded-xl border border-dashed border-stone-300 bg-stone-50 p-3">
          <p className="text-sm font-medium text-stone-700">사진 {i + 1}</p>
          <input
            type="file"
            name={`photo${i}`}
            aria-label={`사진 ${i + 1} 파일`}
            accept="image/jpeg,image/png"
            className="mt-2 block w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-emerald-700 file:px-3 file:py-2 file:text-white"
          />
          <select name={`photoSubject${i}`} aria-label={`사진 ${i + 1} 촬영 대상`} defaultValue={subject} className={`${inputClass} mt-2 py-2 text-sm`}>
            {SUBJECT_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {SUBJECT_LABEL[option]}
              </option>
            ))}
          </select>
        </div>
      ))}
      <p className="text-xs text-stone-500">JPEG, PNG만 올릴 수 있습니다. 한 장에 10MB까지입니다.</p>
    </div>
  );
}
