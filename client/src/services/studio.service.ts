import type { AdditionalPerson, GeneratedPoster, PosterTemplate, SlipBatch } from "@/types";
import { request, USE_MOCKS } from "./apiClient";
import { delay } from "./mock/delay";
import * as fixtures from "./mock/fixtures";

export const studioService = {
  async templates(): Promise<PosterTemplate[]> {
    if (USE_MOCKS) return delay(fixtures.posterTemplates, 120);
    const { data } = await request<PosterTemplate[]>("/poster-templates");
    return data;
  },

  async posters(): Promise<GeneratedPoster[]> {
    if (USE_MOCKS) return delay(fixtures.generatedPosters, 120);
    const { data } = await request<GeneratedPoster[]>("/posters");
    return data;
  },

  /**
   * Phase 3 has no image provider wired up, so this records the request and
   * returns a DRAFT. It deliberately does not fake a finished poster — a
   * placeholder image would read as a working generator.
   */
  async createPoster(input: {
    templateId: string;
    title?: string;
    inputs: Record<string, string>;
  }): Promise<GeneratedPoster> {
    if (USE_MOCKS) {
      const poster: GeneratedPoster = {
        id: `poster-${Date.now()}`,
        templateId: input.templateId,
        title: input.title ?? null,
        status: "DRAFT",
        outputUrl: null,
        createdAt: new Date().toISOString(),
      };
      fixtures.generatedPosters.unshift(poster);
      return delay(poster, 400);
    }
    const { data } = await request<GeneratedPoster>("/posters", { method: "POST", body: input });
    return data;
  },

  async people(): Promise<AdditionalPerson[]> {
    if (USE_MOCKS) return delay(fixtures.additionalPeople, 120);
    const { data } = await request<AdditionalPerson[]>("/people");
    return data;
  },

  async addPerson(input: {
    fullName: string;
    relation: AdditionalPerson["relation"];
    mobile?: string;
    consentGranted: boolean;
    consentMethod?: string;
  }): Promise<AdditionalPerson> {
    if (USE_MOCKS) {
      const person: AdditionalPerson = {
        id: `person-${Date.now()}`,
        fullName: input.fullName,
        relation: input.relation,
        // Contact detail is withheld unless consent was recorded — the same
        // rule the API applies in its serializer.
        mobile: input.consentGranted ? (input.mobile ?? null) : null,
        consent: input.consentGranted
          ? [
              {
                purpose: "DISPLAY_ON_POSTER",
                status: "GRANTED",
                grantedAt: new Date().toISOString().slice(0, 10),
              },
            ]
          : [],
      };
      fixtures.additionalPeople.push(person);
      return delay(person, 260);
    }
    const { data } = await request<AdditionalPerson>("/people", { method: "POST", body: input });
    return data;
  },

  async revokeConsent(personId: string): Promise<void> {
    if (USE_MOCKS) {
      const person = fixtures.additionalPeople.find((p) => p.id === personId);
      if (person) {
        person.consent = person.consent.map((c) => ({ ...c, status: "REVOKED" as const }));
        person.mobile = null;
      }
      return delay(undefined, 200);
    }
    await request(`/people/${personId}/consents/all/revoke`, { method: "POST" });
  },

  async slipBatches(): Promise<SlipBatch[]> {
    if (USE_MOCKS) return delay(fixtures.slipBatches, 120);
    const { data } = await request<SlipBatch[]>("/slip-batches");
    return data;
  },

  async createSlipBatch(input: {
    name: string;
    wardId: string | null;
    candidateName: string;
    partyName: string;
    slogan: string;
  }): Promise<SlipBatch> {
    if (USE_MOCKS) {
      const count = fixtures.voters.filter((v) => !input.wardId || v.ward.id === input.wardId).length;
      const batch: SlipBatch = {
        id: `batch-${Date.now()}`,
        name: input.name,
        wardId: input.wardId,
        slipCount: count,
        status: "QUEUED",
        createdAt: new Date().toISOString(),
      };
      fixtures.slipBatches.unshift(batch);
      return delay(batch, 320);
    }
    const { data } = await request<SlipBatch>("/slip-batches", { method: "POST", body: input });
    return data;
  },
};
