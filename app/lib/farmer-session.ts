import "server-only";

import { cookies } from "next/headers";
import {
  FARMER_PROFILE_COOKIE,
  parseFarmerProfileCookie,
  type FarmerProfile,
} from "./farmer-profile";

export async function getFarmerProfile(): Promise<FarmerProfile | null> {
  const store = await cookies();
  const raw = store.get(FARMER_PROFILE_COOKIE)?.value;
  return parseFarmerProfileCookie(raw);
}

export async function setFarmerProfileCookie(profile: FarmerProfile): Promise<void> {
  const store = await cookies();
  store.set(FARMER_PROFILE_COOKIE, JSON.stringify(profile), {
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function clearFarmerProfileCookie(): Promise<void> {
  const store = await cookies();
  store.delete(FARMER_PROFILE_COOKIE);
}
