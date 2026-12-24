import type { AdminStats, WardStat } from "@/types";
import { percent } from "@/lib/format";
import { request, USE_MOCKS } from "./apiClient";
import { delay } from "./mock/delay";
import * as fixtures from "./mock/fixtures";

export const adminService = {
  async stats(): Promise<AdminStats> {
    if (USE_MOCKS) return delay(fixtures.adminStats);
    const { data } = await request<AdminStats>("/admin/stats");
    return data;
  },

  async wards(): Promise<WardStat[]> {
    if (USE_MOCKS) {
      return delay(
        fixtures.wards.map((ward) => {
          const list = fixtures.voters.filter((v) => v.ward.id === ward.id);
          const counts = {
            green: list.filter((v) => v.tag === "GREEN").length,
            red: list.filter((v) => v.tag === "RED").length,
            yellow: list.filter((v) => v.tag === "YELLOW").length,
            untagged: list.filter((v) => v.tag === "UNTAGGED").length,
          };
          return {
            id: ward.id,
            number: ward.number,
            name: ward.name,
            voterCount: list.length,
            counts,
            percentages: {
              green: percent(counts.green, list.length),
              red: percent(counts.red, list.length),
              yellow: percent(counts.yellow, list.length),
              untagged: percent(counts.untagged, list.length),
            },
          };
        }),
      );
    }
    const { data } = await request<WardStat[]>("/admin/wards");
    return data;
  },
};
