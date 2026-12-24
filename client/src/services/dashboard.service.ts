import type { DashboardSummary, WardStat } from "@/types";
import { percent } from "@/lib/format";
import { request, USE_MOCKS } from "./apiClient";
import { delay } from "./mock/delay";
import * as fixtures from "./mock/fixtures";

function wardStats(): WardStat[] {
  return fixtures.wards.map((ward) => {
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
      mohallas: fixtures.mohallas
        .filter((m) => m.wardId === ward.id)
        .map((m) => ({ id: m.id, name: m.name, voterCount: m.voterCount })),
    };
  });
}

export const dashboardService = {
  async summary(): Promise<DashboardSummary> {
    if (USE_MOCKS) {
      const stats = wardStats();
      const totals = stats.reduce(
        (acc, w) => ({
          wards: acc.wards + 1,
          voters: acc.voters + w.voterCount,
          green: acc.green + w.counts.green,
          red: acc.red + w.counts.red,
          yellow: acc.yellow + w.counts.yellow,
          untagged: acc.untagged + w.counts.untagged,
        }),
        { wards: 0, voters: 0, green: 0, red: 0, yellow: 0, untagged: 0 },
      );
      return delay({
        greeting: { name: fixtures.session.user.fullName },
        totals,
        subscription: {
          planLabel: fixtures.session.subscription.planLabel,
          expiresAt: fixtures.session.subscription.expiresAt,
          status: fixtures.session.subscription.status,
        },
        lastImportAt: "2026-12-01T06:30:00.000Z",
      });
    }
    const { data } = await request<DashboardSummary>("/dashboard/summary");
    return data;
  },

  async wards(): Promise<WardStat[]> {
    if (USE_MOCKS) return delay(wardStats());
    const { data } = await request<WardStat[]>("/dashboard/wards");
    return data;
  },
};
