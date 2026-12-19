import { BANKS } from "./banks";
import type { Farmland } from "./types";

export interface FarmerProfile {
  name: string;
  phone: string;
  birthDate: string;
  verified: boolean;
  bankName: string;
  accountNumber: string;
  agreedPrivacy: boolean;
  agreedRegistry: boolean;
  agreedBank: boolean;
  registryLinked: boolean;
  parcels: Farmland[];
  completedAt: string;
}

export const FARMER_PROFILE_COOKIE = "jaehae_farmer_profile";

export const BANK_OPTIONS = BANKS.map((bank) => bank.name);

export const REGISTRY_DEMO_PARCELS: Farmland[] = [
  {
    id: "demo-namwon",
    name: "남원읍 밭",
    address: "제주특별자치도 서귀포시 남원읍 가상 농지 1",
    region: "남원읍",
    cropType: "노지감귤",
    cultivationAreaM2: 3300,
  },
  {
    id: "demo-pyoseon",
    name: "표선면 밭",
    address: "제주특별자치도 서귀포시 표선면 가상 농지 2",
    region: "표선면",
    cropType: "월동무",
    cultivationAreaM2: 2400,
  },
];

/** 시연을 빠르게 진행하기 위한 가상 신고자 데이터. 실제 사용자 정보가 아니다. */
export const DEMO_PROFILE_PRESET: Omit<FarmerProfile, "completedAt"> = {
  name: "홍길동",
  phone: "010-1234-5678",
  birthDate: "680514",
  verified: true,
  bankName: "NH농협은행",
  accountNumber: "302-0123-4567-81",
  agreedPrivacy: true,
  agreedRegistry: true,
  agreedBank: true,
  registryLinked: true,
  parcels: REGISTRY_DEMO_PARCELS,
};

export const PARCEL_NAME_MAX = 30;

/**
 * 공공 기록에는 농가가 부르는 이름이 없어 "{지역} 밭"으로 기본 이름을 짓는다.
 * 같은 지역 이름이 이미 있으면 "남원읍 밭 2"처럼 번호를 붙인다. 농가가 나중에 바꿀 수 있다.
 */
export function defaultParcelName(region: string, takenNames: readonly string[]): string {
  const base = region.trim() ? `${region.trim()} 밭` : "내 밭";
  if (!takenNames.includes(base)) return base;
  let n = 2;
  while (takenNames.includes(`${base} ${n}`)) n += 1;
  return `${base} ${n}`;
}

export function formatPhoneInput(raw: string): string {
  const digits = raw.replace(/\D/g, "").slice(0, 11);
  if (digits.length <= 3) return digits;
  if (digits.length <= 7) return `${digits.slice(0, 3)}-${digits.slice(3)}`;
  return `${digits.slice(0, 3)}-${digits.slice(3, 7)}-${digits.slice(7)}`;
}

export function maskAccountNumber(account: string): string {
  const trimmed = account.trim();
  if (trimmed.length <= 6) return trimmed;
  return trimmed;
}

export function parseFarmerProfileCookie(raw: string | undefined): FarmerProfile | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<FarmerProfile>;
    if (
      typeof parsed.name !== "string" ||
      !parsed.name.trim() ||
      typeof parsed.phone !== "string" ||
      !parsed.phone.trim() ||
      typeof parsed.bankName !== "string" ||
      !parsed.bankName.trim() ||
      typeof parsed.accountNumber !== "string" ||
      !parsed.accountNumber.trim() ||
      !Array.isArray(parsed.parcels) ||
      parsed.parcels.length === 0
    ) {
      return null;
    }
    const parcels: Farmland[] = parsed.parcels
      .filter(
        (item): item is Farmland =>
          Boolean(item) &&
          typeof item.id === "string" &&
          typeof item.name === "string" &&
          typeof item.address === "string" &&
          typeof item.cropType === "string",
      )
      .map((item) => ({
        id: item.id,
        name: item.name,
        address: item.address,
        region: typeof item.region === "string" ? item.region : "",
        cropType: item.cropType,
        cultivationAreaM2:
          typeof item.cultivationAreaM2 === "number" && Number.isFinite(item.cultivationAreaM2)
            ? item.cultivationAreaM2
            : null,
      }));
    if (parcels.length === 0) return null;
    return {
      name: parsed.name.trim(),
      phone: parsed.phone.trim(),
      birthDate: typeof parsed.birthDate === "string" ? parsed.birthDate.trim() : "",
      verified: Boolean(parsed.verified),
      bankName: parsed.bankName.trim(),
      accountNumber: parsed.accountNumber.trim(),
      agreedPrivacy: Boolean(parsed.agreedPrivacy),
      agreedRegistry: Boolean(parsed.agreedRegistry),
      agreedBank: Boolean(parsed.agreedBank),
      registryLinked: Boolean(parsed.registryLinked),
      parcels,
      completedAt:
        typeof parsed.completedAt === "string" ? parsed.completedAt : new Date().toISOString(),
    };
  } catch {
    return null;
  }
}
