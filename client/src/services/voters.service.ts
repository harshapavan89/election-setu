import type { Mohalla, Paginated, Voter, VoterQuery, VoterTag, Ward } from "@/types";
import { matchesQuery } from "@/lib/translit";
import { request, USE_MOCKS } from "./apiClient";
import { delay } from "./mock/delay";
import * as fixtures from "./mock/fixtures";

export const votersService = {
  async list(query: VoterQuery): Promise<Paginated<Voter>> {
    if (USE_MOCKS) {
      const page = query.page ?? 1;
      const limit = Math.min(query.limit ?? 20, 100);

      const filtered = fixtures.voters.filter((v) => {
        if (query.wardId && v.ward.id !== query.wardId) return false;
        if (query.mohallaId && v.mohalla?.id !== query.mohallaId) return false;
        if (query.tag && v.tag !== query.tag) return false;
        if (query.gender && v.gender !== query.gender) return false;
        if (query.ageMin && (v.age ?? 0) < query.ageMin) return false;
        if (query.ageMax && (v.age ?? 999) > query.ageMax) return false;
        // Names are held in the roll's own script, so a Latin query has to be
        // matched across scripts rather than by substring. The serial number
        // is searchable too: it is what a worker reads off a printed slip.
        if (query.q && !matchesQuery(v.name, query.q) && String(v.serialNo) !== query.q.trim())
          return false;
        if (query.father && !matchesQuery(v.relationName, query.father)) return false;
        return true;
      });

      const start = (page - 1) * limit;
      return delay({
        data: filtered.slice(start, start + limit),
        meta: {
          page,
          limit,
          total: filtered.length,
          totalPages: Math.max(1, Math.ceil(filtered.length / limit)),
        },
      });
    }

    const { data, meta } = await request<Voter[]>("/voters", {
      query: { ...query } as Record<string, string | number | undefined>,
    });
    return { data, meta: meta! };
  },

  async get(id: string): Promise<Voter | null> {
    if (USE_MOCKS) return delay(fixtures.voters.find((v) => v.id === id) ?? null);
    const { data } = await request<Voter>(`/voters/${id}`);
    return data;
  },

  async setTag(id: string, tag: VoterTag): Promise<Voter> {
    if (USE_MOCKS) {
      const voter = fixtures.voters.find((v) => v.id === id);
      if (!voter) throw new Error("Voter not found.");
      voter.tag = tag;
      return delay(voter, 160);
    }
    const { data } = await request<Voter>(`/voters/${id}/tag`, { method: "PATCH", body: { tag } });
    return data;
  },

  async setNote(id: string, note: string): Promise<Voter> {
    if (USE_MOCKS) {
      const voter = fixtures.voters.find((v) => v.id === id);
      if (!voter) throw new Error("Voter not found.");
      voter.note = note;
      return delay(voter, 160);
    }
    const { data } = await request<Voter>(`/voters/${id}/note`, { method: "PATCH", body: { note } });
    return data;
  },

  async wards(): Promise<Ward[]> {
    if (USE_MOCKS) return delay(fixtures.wards, 80);
    const { data } = await request<Ward[]>("/wards");
    return data;
  },

  async mohallas(wardId?: string): Promise<Mohalla[]> {
    if (USE_MOCKS) {
      return delay(wardId ? fixtures.mohallas.filter((m) => m.wardId === wardId) : fixtures.mohallas, 80);
    }
    const { data } = await request<Mohalla[]>("/mohallas", { query: { wardId } });
    return data;
  },
};
