import type { ElectionBooth, Session } from "@/types";
import { request, USE_MOCKS } from "./apiClient";
import { delay } from "./mock/delay";
import * as fixtures from "./mock/fixtures";

export const settingsService = {
  async booths(): Promise<ElectionBooth[]> {
    if (USE_MOCKS) return delay(fixtures.booths, 120);
    const { data } = await request<ElectionBooth[]>("/booths");
    return data;
  },

  async updateProfile(patch: Partial<Session["user"]>): Promise<Session["user"]> {
    if (USE_MOCKS) {
      Object.assign(fixtures.session.user, patch);
      return delay(fixtures.session.user, 200);
    }
    const { data } = await request<Session["user"]>("/settings/profile", {
      method: "PUT",
      body: patch,
    });
    return data;
  },

  async sync(): Promise<{ syncedAt: string }> {
    if (USE_MOCKS) return delay({ syncedAt: new Date().toISOString() }, 700);
    const { data } = await request<{ syncedAt: string }>("/settings/sync", { method: "POST" });
    return data;
  },
};
