import { SYMPTOM_OPTIONS } from "../lib/labels";
import { inputClass } from "./parts";

/** 증상 선택. 선택지에 없는 증상은 쉼표로 나눠 직접 적는다. */
export function SymptomFields({ checked, other }: { checked: string[]; other?: string }) {
  return (
    <fieldset>
      <legend className="text-sm font-medium text-stone-800">새로 발견한 증상</legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {SYMPTOM_OPTIONS.map((symptom) => (
          <label
            key={symptom}
            className="flex cursor-pointer items-center gap-2 rounded-full border border-stone-300 bg-white px-3 py-2 text-sm has-checked:border-emerald-600 has-checked:bg-emerald-50"
          >
            <input type="checkbox" name="symptoms" value={symptom} defaultChecked={checked.includes(symptom)} className="accent-emerald-700" />
            {symptom}
          </label>
        ))}
      </div>
      <input
        name="otherSymptoms"
        defaultValue={other}
        placeholder="그 밖의 증상 (쉼표로 구분)"
        className={`${inputClass} mt-2`}
      />
    </fieldset>
  );
}
