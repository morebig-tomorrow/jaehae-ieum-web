"use client";

import { useState } from "react";
import { MAX_DAMAGE_ITEMS, nextDamageItemNumber } from "../lib/damage-items";
import type { DamageItem } from "../lib/types";
import { LineField, lineInputClass } from "./parts";

export function DamageItemFields({
  items,
  values,
  focusItem,
}: {
  items: DamageItem[];
  values?: Record<string, string>;
  /** 한 항목만 고칠 때 그 번호. "new"면 빈 항목을 하나 더해 그것만 보여 준다. 나머지 항목은 숨긴 채 그대로 함께 저장한다. */
  focusItem?: number | "new";
}) {
  const existingNumbers = items.map(({ itemNo }) => itemNo);
  const [numbers, setNumbers] = useState(() =>
    items.length || focusItem === "new" ? existingNumbers : [1],
  );
  const newNo = focusItem === "new" ? nextDamageItemNumber(existingNumbers) : undefined;
  const shownNo = focusItem === "new" ? newNo : focusItem;
  const renderedNumbers = newNo == null ? numbers : [...new Set([...numbers, newNo])].sort((a, b) => a - b);
  const focused = focusItem != null;

  function addItem() {
    const next = nextDamageItemNumber(numbers);
    if (next) setNumbers([...numbers, next].sort((a, b) => a - b));
  }

  return (
    <fieldset id="damage-items" className="space-y-3">
      <legend className={focused ? "sr-only" : "section-heading"}>피해 내용 · {renderedNumbers.length} / {MAX_DAMAGE_ITEMS}건</legend>
      <input type="hidden" name="damageItemsPresent" value="true" />
      {renderedNumbers.map((no) => {
        const item = items.find(({ itemNo }) => itemNo === no);
        return (
          <fieldset
            key={no}
            id={`damage-item-${no}`}
            hidden={focused && no !== shownNo}
            className={focused ? "space-y-4" : "space-y-6 rounded-2xl border border-[var(--line)] bg-white p-4"}
          >
            <legend className={focused ? "sr-only" : "px-1.5 font-bold"}>피해 {no}{item?.facilityName && ` · ${item.facilityName}`}</legend>
            <ItemInputs no={no} item={item} values={values} />
            {numbers.length > 1 && !(focusItem === "new") && (
              <button className="design-button ghost" type="button" onClick={() => setNumbers(numbers.filter((n) => n !== no))}>
                피해 항목 {no} 삭제
              </button>
            )}
          </fieldset>
        );
      })}
      {typeof focusItem === "number" && !numbers.includes(focusItem) && (
        <div className="rounded-xl bg-[var(--fill)] p-4">
          <p role="status" className="support-text">저장하면 이 피해 항목이 초안에서 삭제돼요.</p>
          <button type="button" className="design-button ghost mt-1"
            onClick={() => setNumbers((current) => [...current, focusItem].sort((a, b) => a - b))}>
            삭제 취소
          </button>
        </div>
      )}
      {numbers.length < MAX_DAMAGE_ITEMS && !focused && (
        <button className="design-button full" type="button" onClick={addItem}>피해 항목 추가</button>
      )}
    </fieldset>
  );
}

// 면적, 나무 수(주), 하우스 수(동), 가축 수(마리)
const UNIT_CHOICES = ["㎡", "주", "동", "마리"] as const;

/** 한 피해 항목의 입력칸. 단위는 자주 쓰는 것을 골라 누르고, 없으면 직접 적는다. */
function ItemInputs({
  no,
  item,
  values,
}: {
  no: number;
  item?: DamageItem;
  values?: Record<string, string>;
}) {
  const initialUnit = values?.[`reportedUnit${no}`] ?? item?.reportedQuantity?.unit ?? "㎡";
  const [unit, setUnit] = useState(initialUnit);
  const [customUnit, setCustomUnit] = useState(
    () => !(UNIT_CHOICES as readonly string[]).includes(initialUnit),
  );

  const chip = (active: boolean) =>
    `min-h-11 cursor-pointer rounded-full px-3.5 py-2 text-sm font-semibold transition ${
      active ? "bg-[var(--foreground)] text-white" : "bg-[var(--fill)] text-[var(--foreground-2)] hover:bg-[var(--fill-soft)]"
    }`;

  return (
    <>
      <LineField label="작물·시설 이름" hint="예: 노지감귤, 비닐하우스">
        <input
          name={`facilityName${no}`}
          maxLength={100}
          required
          placeholder="노지감귤"
          defaultValue={values?.[`facilityName${no}`] ?? item?.facilityName}
          className={lineInputClass}
        />
      </LineField>

      <LineField label="전체 면적">
        <span className="flex items-center gap-2">
          <input
            name={`totalArea${no}`}
            type="number"
            inputMode="decimal"
            min={0}
            step="any"
            placeholder="0"
            defaultValue={values?.[`totalArea${no}`] ?? item?.totalAreaM2 ?? ""}
            className={lineInputClass}
          />
          <span className="shrink-0 text-[17px] font-bold text-[var(--foreground-2)]">㎡</span>
        </span>
      </LineField>

      <div className="space-y-3">
        <LineField label="피해를 입은 양" hint="모르면 비워 두세요. 미확인으로 남아요.">
          <span className="flex items-center gap-2">
            <input
              name={`reportedValue${no}`}
              type="number"
              inputMode="decimal"
              min={0}
              step="any"
              placeholder="미확인"
              defaultValue={values?.[`reportedValue${no}`] ?? item?.reportedQuantity?.value ?? ""}
              className={lineInputClass}
            />
            {!customUnit && <span className="shrink-0 text-[17px] font-bold text-[var(--foreground-2)]">{unit}</span>}
          </span>
        </LineField>
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="피해 양의 단위">
          {UNIT_CHOICES.map((choice) => (
            <button
              key={choice}
              type="button"
              role="radio"
              aria-checked={!customUnit && unit === choice}
              onClick={() => {
                setCustomUnit(false);
                setUnit(choice);
              }}
              className={chip(!customUnit && unit === choice)}
            >
              {choice}
            </button>
          ))}
          <button
            type="button"
            role="radio"
            aria-checked={customUnit}
            onClick={() => {
              setCustomUnit(true);
              setUnit("");
            }}
            className={chip(customUnit)}
          >
            직접 입력
          </button>
        </div>
        {customUnit ? (
          <input
            name={`reportedUnit${no}`}
            maxLength={30}
            value={unit}
            onChange={(e) => setUnit(e.target.value)}
            placeholder="단위를 적어 주세요 (예: 상자)"
            aria-label="피해 양의 단위"
            className={lineInputClass}
          />
        ) : (
          <input type="hidden" name={`reportedUnit${no}`} value={unit} />
        )}
      </div>
    </>
  );
}
