export const MAX_DAMAGE_ITEMS = 10;
export const DAMAGE_ITEM_NUMBERS = Array.from({ length: MAX_DAMAGE_ITEMS }, (_, index) => index + 1);

export function nextDamageItemNumber(used: readonly number[]) {
  return DAMAGE_ITEM_NUMBERS.find((number) => !used.includes(number));
}
