import "server-only";

import { cookies } from "next/headers";
import { api } from "./api";
import { DEMO_FARMER_ID } from "./demo";
import {
  FARMER_PROFILE_COOKIE,
  parseFarmerProfileCookie,
  type FarmerProfile,
} from "./farmer-profile";

/**
 * 신고자 프로필·등록 농지(밭 이름 포함)를 백엔드 DB에서 우선 조회한다.
 * - 백엔드 DB에 저장돼 있으면 DB 값을 반환(ngrok 등 모든 기기 공유).
 * - 백엔드가 아직 재시작되지 않아 404/미연결인 경우 로컬 쿠키를 폴백으로 읽어
 *   온보딩 완료 직후 초기화면으로 되돌아가는 문제를 막는다.
 * - 초기화(clearFarmerProfileCookie) 시 DB와 쿠키를 함께 지운다.
 */
export async function getFarmerProfile(): Promise<FarmerProfile | null> {
  try {
    return await api.farmerProfile(DEMO_FARMER_ID);
  } catch {
    const store = await cookies();
    const raw = store.get(FARMER_PROFILE_COOKIE)?.value;
    return parseFarmerProfileCookie(raw);
  }
}

export async function setFarmerProfileCookie(profile: FarmerProfile): Promise<void> {
  let saved = profile;
  try {
    saved = await api.saveFarmerProfile(DEMO_FARMER_ID, profile);
  } catch {
    // 백엔드 미재시작/미연결 시에도 로컬 쿠키 저장을 유지한다.
  }
  const store = await cookies();
  store.set(FARMER_PROFILE_COOKIE, JSON.stringify(saved), {
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function clearFarmerProfileCookie(): Promise<void> {
  try {
    await api.deleteFarmerProfile(DEMO_FARMER_ID);
  } catch {
    // ignore if already absent or unreachable
  }
  const store = await cookies();
  store.delete(FARMER_PROFILE_COOKIE);
}
