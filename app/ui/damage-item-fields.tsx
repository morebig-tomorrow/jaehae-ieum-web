"use client";

import { useState } from "react";
import type { DamageItem } from "../lib/types";
import { Field, inputClass } from "./parts";

export function DamageItemFields({
  items,
  values,
}: {
  items: DamageItem[];
  values?: Record<string, string>;
}) {
  const [numbers, setNumbers] = useState(() => items.length ? items.map(({ itemNo }) => itemNo) : [1]);

  function addItem() {
    const next = Array.from({ length: 10 }, (_, index) => index + 1).find((no) => !numbers.includes(no));
    if (next) setNumbers([...numbers, next].sort((a, b) => a - b));
  }

  return (
    <fieldset id="damage-items" className="space-y-3">
      <legend className="section-heading">피해 내용 · {numbers.length} / 10건</legend>
      <input type="hidden" name="damageItemsPresent" value="true" />
      {numbers.map((no) => {
        const item = items.find(({ itemNo }) => itemNo === no);
        return (
          <fieldset key={no} className="space-y-3 rounded-xl border border-[var(--line)] bg-white p-3">
            <legend className="px-1.5 font-bold">피해 {no}{item?.facilityName && ` · ${item.facilityName}`}</legend>
            <Field label="시설명">
              <input name={`facilityName${no}`} maxLength={100} required
                defaultValue={values?.[`facilityName${no}`] ?? item?.facilityName} className={inputClass} />
            </Field>
            <Field label="총면적(㎡)">
              <input name={`totalArea${no}`} type="number" min={0} step="any"
                defaultValue={values?.[`totalArea${no}`] ?? item?.totalAreaM2 ?? ""} className={inputClass} />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="신고 피해물량">
                <input name={`reportedValue${no}`} type="number" min={0} step="any"
                  defaultValue={values?.[`reportedValue${no}`] ?? item?.reportedQuantity?.value ?? ""} className={inputClass} />
              </Field>
              <Field label="피해물량 단위">
                <input name={`reportedUnit${no}`} maxLength={30} placeholder="㎡, 주, 동"
                  defaultValue={values?.[`reportedUnit${no}`] ?? item?.reportedQuantity?.unit ?? ""} className={inputClass} />
              </Field>
            </div>
            {numbers.length > 1 && (
              <button className="design-button ghost" type="button" onClick={() => setNumbers(numbers.filter((n) => n !== no))}>
                피해 항목 {no} 삭제
              </button>
            )}
          </fieldset>
        );
      })}
      {numbers.length < 10 && (
        <button className="design-button full" type="button" onClick={addItem}>피해 항목 추가</button>
      )}
    </fieldset>
  );
}
