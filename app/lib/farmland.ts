import "server-only";

import { DEMO_FARMER_ID } from "./demo";
import type { FarmlandDirectory } from "./types";

const demoDirectory: FarmlandDirectory = {
  source: "demo",
  parcels: [
    {
      id: "demo-namwon",
      name: "남원읍 감귤밭",
      address: "제주특별자치도 서귀포시 남원읍 가상 농지 1",
      region: "남원읍",
      cropType: "노지감귤",
      cultivationAreaM2: 3300,
    },
    {
      id: "demo-pyoseon",
      name: "표선면 무밭",
      address: "제주특별자치도 서귀포시 표선면 가상 농지 2",
      region: "표선면",
      cropType: "월동무",
      cultivationAreaM2: 2400,
    },
  ],
};

/** 농민별 농지 조회 경계. 실제 연계에서는 서버에서 확인한 사용자로 조회하고 같은 형식으로 변환한다. */
export async function getFarmlandDirectory(farmerId: string): Promise<FarmlandDirectory> {
  return farmerId === DEMO_FARMER_ID ? demoDirectory : { source: "demo", parcels: [] };
}
