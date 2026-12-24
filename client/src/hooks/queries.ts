"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { dashboardService } from "@/services/dashboard.service";
import { votersService } from "@/services/voters.service";
import { teamService, type NewMemberInput } from "@/services/team.service";
import { studioService } from "@/services/studio.service";
import { settingsService } from "@/services/settings.service";
import { adminService } from "@/services/admin.service";
import type { VoterQuery, VoterTag } from "@/types";

/* ------------------------------------------------------------- dashboard */

export const useDashboardSummary = () =>
  useQuery({ queryKey: ["dashboard", "summary"], queryFn: dashboardService.summary });

export const useDashboardWards = () =>
  useQuery({ queryKey: ["dashboard", "wards"], queryFn: dashboardService.wards });

/* ---------------------------------------------------------------- voters */

export const useVoters = (query: VoterQuery) =>
  useQuery({
    queryKey: ["voters", query],
    queryFn: () => votersService.list(query),
    placeholderData: (previous) => previous,
  });

export const useVoter = (id: string) =>
  useQuery({ queryKey: ["voter", id], queryFn: () => votersService.get(id), enabled: Boolean(id) });

export const useWards = () => useQuery({ queryKey: ["wards"], queryFn: votersService.wards });

export const useMohallas = (wardId?: string) =>
  useQuery({ queryKey: ["mohallas", wardId ?? "all"], queryFn: () => votersService.mohallas(wardId) });

export function useSetVoterTag() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, tag }: { id: string; tag: VoterTag }) => votersService.setTag(id, tag),
    onSuccess: (voter) => {
      void client.invalidateQueries({ queryKey: ["voters"] });
      void client.invalidateQueries({ queryKey: ["voter", voter.id] });
      // The ward counters move with the tag, so the dashboard is stale too.
      void client.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useSetVoterNote() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, note }: { id: string; note: string }) => votersService.setNote(id, note),
    onSuccess: (voter) => {
      void client.invalidateQueries({ queryKey: ["voter", voter.id] });
    },
  });
}

/* ------------------------------------------------------------------ team */

export const useTeamMembers = (role?: "SUB_ID" | "MANAGER") =>
  useQuery({ queryKey: ["team", role ?? "all"], queryFn: () => teamService.members(role) });

export function useCreateMember() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: NewMemberInput) => teamService.create(input),
    onSuccess: () => void client.invalidateQueries({ queryKey: ["team"] }),
  });
}

export function useRevokeMember() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => teamService.revoke(id),
    onSuccess: () => void client.invalidateQueries({ queryKey: ["team"] }),
  });
}

export const useConversations = () =>
  useQuery({ queryKey: ["conversations"], queryFn: teamService.conversations });

export const useMessages = (conversationId: string) =>
  useQuery({
    queryKey: ["messages", conversationId],
    queryFn: () => teamService.messages(conversationId),
    enabled: Boolean(conversationId),
  });

export function useSendMessage(conversationId: string, senderId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (body: string) => teamService.sendMessage(conversationId, body, senderId),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ["messages", conversationId] });
      void client.invalidateQueries({ queryKey: ["conversations"] });
    },
  });
}

/* ---------------------------------------------------------------- studio */

export const usePosterTemplates = () =>
  useQuery({ queryKey: ["poster-templates"], queryFn: studioService.templates });

export const usePosters = () => useQuery({ queryKey: ["posters"], queryFn: studioService.posters });

export function useCreatePoster() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: studioService.createPoster,
    onSuccess: () => void client.invalidateQueries({ queryKey: ["posters"] }),
  });
}

export const usePeople = () => useQuery({ queryKey: ["people"], queryFn: studioService.people });

export function useAddPerson() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: studioService.addPerson,
    onSuccess: () => void client.invalidateQueries({ queryKey: ["people"] }),
  });
}

export function useRevokeConsent() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: studioService.revokeConsent,
    onSuccess: () => void client.invalidateQueries({ queryKey: ["people"] }),
  });
}

export const useSlipBatches = () =>
  useQuery({ queryKey: ["slip-batches"], queryFn: studioService.slipBatches });

export function useCreateSlipBatch() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: studioService.createSlipBatch,
    onSuccess: () => void client.invalidateQueries({ queryKey: ["slip-batches"] }),
  });
}

/* -------------------------------------------------------------- settings */

export const useBooths = () => useQuery({ queryKey: ["booths"], queryFn: settingsService.booths });

export const useSyncNow = () => useMutation({ mutationFn: settingsService.sync });

/* ----------------------------------------------------------------- admin */

export const useAdminStats = () =>
  useQuery({ queryKey: ["admin", "stats"], queryFn: adminService.stats });

export const useAdminWards = () =>
  useQuery({ queryKey: ["admin", "wards"], queryFn: adminService.wards });
