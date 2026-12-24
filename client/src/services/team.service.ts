import type { ConversationSummary, Message, TeamMemberSummary } from "@/types";
import { request, USE_MOCKS } from "./apiClient";
import { delay } from "./mock/delay";
import * as fixtures from "./mock/fixtures";

export interface NewMemberInput {
  fullName: string;
  mobile: string;
  role: "SUB_ID" | "MANAGER";
  wardIds: string[];
  mohallaIds: string[];
  duty?: string;
  permissions: Record<string, boolean>;
}

export const teamService = {
  async members(role?: "SUB_ID" | "MANAGER"): Promise<TeamMemberSummary[]> {
    if (USE_MOCKS) {
      return delay(role ? fixtures.teamMembers.filter((m) => m.role === role) : fixtures.teamMembers);
    }
    const path = role === "MANAGER" ? "/team/managers" : "/team/sub-ids";
    const { data } = await request<TeamMemberSummary[]>(path);
    return data;
  },

  async create(input: NewMemberInput): Promise<TeamMemberSummary> {
    if (USE_MOCKS) {
      const member: TeamMemberSummary = {
        id: `user-${Date.now()}`,
        fullName: input.fullName,
        mobile: input.mobile,
        role: input.role,
        status: "INVITED",
        wards: input.wardIds.map((id) => ({
          id,
          number: fixtures.wards.find((w) => w.id === id)?.number ?? "—",
        })),
        mohallas: input.mohallaIds.map((id) => ({
          id,
          name: fixtures.mohallas.find((m) => m.id === id)?.name ?? "—",
        })),
        duty: input.duty ?? null,
        permissions: input.permissions,
      };
      fixtures.teamMembers.push(member);
      return delay(member, 300);
    }
    const path = input.role === "MANAGER" ? "/team/managers" : "/team/sub-ids";
    const { data } = await request<TeamMemberSummary>(path, { method: "POST", body: input });
    return data;
  },

  async update(id: string, patch: Partial<NewMemberInput>): Promise<TeamMemberSummary> {
    if (USE_MOCKS) {
      const member = fixtures.teamMembers.find((m) => m.id === id);
      if (!member) throw new Error("Member not found.");
      if (patch.fullName) member.fullName = patch.fullName;
      if (patch.duty !== undefined) member.duty = patch.duty ?? null;
      if (patch.permissions) member.permissions = patch.permissions;
      if (patch.wardIds) {
        member.wards = patch.wardIds.map((wid) => ({
          id: wid,
          number: fixtures.wards.find((w) => w.id === wid)?.number ?? "—",
        }));
      }
      return delay(member, 200);
    }
    const base = patch.role === "MANAGER" ? "/team/managers" : "/team/sub-ids";
    const { data } = await request<TeamMemberSummary>(`${base}/${id}`, { method: "PUT", body: patch });
    return data;
  },

  async revoke(id: string): Promise<void> {
    if (USE_MOCKS) {
      const member = fixtures.teamMembers.find((m) => m.id === id);
      if (member) member.status = "REVOKED";
      return delay(undefined, 200);
    }
    await request(`/team/sub-ids/${id}/revoke`, { method: "POST" });
  },

  async conversations(): Promise<ConversationSummary[]> {
    if (USE_MOCKS) return delay(fixtures.conversations);
    const { data } = await request<ConversationSummary[]>("/conversations");
    return data;
  },

  async messages(conversationId: string): Promise<Message[]> {
    if (USE_MOCKS) return delay(fixtures.messages[conversationId] ?? []);
    const { data } = await request<Message[]>(`/conversations/${conversationId}/messages`);
    return data;
  },

  async sendMessage(conversationId: string, body: string, senderId: string): Promise<Message> {
    if (USE_MOCKS) {
      const message: Message = {
        id: `m${Date.now()}`,
        conversationId,
        senderId,
        body,
        createdAt: new Date().toISOString(),
      };
      fixtures.messages[conversationId] = [...(fixtures.messages[conversationId] ?? []), message];
      const conv = fixtures.conversations.find((c) => c.id === conversationId);
      if (conv) {
        conv.lastMessageText = body;
        conv.lastMessageAt = message.createdAt;
      }
      return delay(message, 120);
    }
    const { data } = await request<Message>(`/conversations/${conversationId}/messages`, {
      method: "POST",
      body: { body, clientNonce: crypto.randomUUID() },
    });
    return data;
  },

  async markRead(conversationId: string): Promise<void> {
    if (USE_MOCKS) {
      const conv = fixtures.conversations.find((c) => c.id === conversationId);
      if (conv) conv.unreadCount = 0;
      return delay(undefined, 80);
    }
    await request(`/conversations/${conversationId}/read`, { method: "POST" });
  },
};
