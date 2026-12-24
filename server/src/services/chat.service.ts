import { prisma } from "@/config/db";
import { ApiError } from "@/utils/apiError";
import { toMeta, toSkipTake } from "@/utils/pagination";

/**
 * Queries: one conversation between the campaign admin and each team member.
 *
 * Membership is checked against `conversation_participants` on every read
 * and every write. Holding a conversation id is not access.
 */
async function assertParticipant(conversationId: string, userId: string, organizationId: string) {
  const participant = await prisma.conversationParticipant.findFirst({
    where: { conversationId, userId, conversation: { organizationId } },
    include: { conversation: true },
  });
  if (!participant) throw ApiError.notFound("We could not find that conversation.");
  return participant;
}

export const chatService = {
  async listConversations(organizationId: string, userId: string) {
    const participations = await prisma.conversationParticipant.findMany({
      where: { userId, conversation: { organizationId } },
      include: {
        conversation: {
          include: {
            admin: { select: { id: true, fullName: true } },
            member: { select: { id: true, fullName: true } },
          },
        },
      },
      orderBy: { conversation: { lastMessageAt: "desc" } },
    });

    // Unread is derived from lastReadAt rather than stored, so it cannot
    // drift out of step with the messages themselves.
    const unreadCounts = await Promise.all(
      participations.map((p) =>
        prisma.message.count({
          where: {
            conversationId: p.conversationId,
            isDeleted: false,
            senderId: { not: userId },
            ...(p.lastReadAt ? { createdAt: { gt: p.lastReadAt } } : {}),
          },
        }),
      ),
    );

    return participations.map((p, index) => {
      const other = p.conversation.adminId === userId ? p.conversation.member : p.conversation.admin;
      return {
        id: p.conversationId,
        title: p.conversation.title ?? other?.fullName ?? "Conversation",
        counterpart: other ? { id: other.id, fullName: other.fullName } : null,
        lastMessageAt: p.conversation.lastMessageAt,
        lastMessageText: p.conversation.lastMessageText,
        unreadCount: unreadCounts[index],
      };
    });
  },

  /** Opens the admin↔member thread, creating it the first time. */
  async openDirect(organizationId: string, adminId: string, memberId: string) {
    const member = await prisma.user.findFirst({
      where: { id: memberId, organizationId, deletedAt: null },
    });
    if (!member) throw ApiError.notFound("We could not find that team member.");

    const existing = await prisma.conversation.findFirst({
      where: { organizationId, adminId, memberId },
    });
    if (existing) return existing;

    return prisma.conversation.create({
      data: {
        organizationId,
        type: "DIRECT",
        adminId,
        memberId,
        participants: { create: [{ userId: adminId }, { userId: memberId }] },
      },
    });
  },

  async listMessages(
    conversationId: string,
    userId: string,
    organizationId: string,
    page: number,
    limit: number,
  ) {
    await assertParticipant(conversationId, userId, organizationId);
    const { skip, take, page: safePage, limit: safeLimit } = toSkipTake(page, limit);

    const where = { conversationId, isDeleted: false };
    const [messages, total] = await Promise.all([
      prisma.message.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip,
        take,
        include: { sender: { select: { id: true, fullName: true } } },
      }),
      prisma.message.count({ where }),
    ]);

    return {
      // Newest first off the index, oldest first for the bubble list.
      data: messages.reverse().map((message) => ({
        id: message.id,
        body: message.body,
        senderId: message.senderId,
        senderName: message.sender.fullName,
        clientNonce: message.clientNonce,
        createdAt: message.createdAt,
        mine: message.senderId === userId,
      })),
      meta: toMeta(total, safePage, safeLimit),
    };
  },

  /**
   * Sending is idempotent on `clientNonce`: a retry after a dropped
   * connection returns the message already stored instead of a second copy.
   */
  async sendMessage(params: {
    conversationId: string;
    userId: string;
    organizationId: string;
    body: string;
    clientNonce?: string;
  }) {
    await assertParticipant(params.conversationId, params.userId, params.organizationId);

    if (params.clientNonce) {
      const existing = await prisma.message.findFirst({
        where: { conversationId: params.conversationId, clientNonce: params.clientNonce },
        include: { sender: { select: { fullName: true } } },
      });
      if (existing) {
        return {
          id: existing.id,
          body: existing.body,
          senderId: existing.senderId,
          senderName: existing.sender.fullName,
          clientNonce: existing.clientNonce,
          createdAt: existing.createdAt,
          duplicate: true,
        };
      }
    }

    const message = await prisma.$transaction(async (tx) => {
      const created = await tx.message.create({
        data: {
          organizationId: params.organizationId,
          conversationId: params.conversationId,
          senderId: params.userId,
          body: params.body,
          clientNonce: params.clientNonce ?? null,
          deliveredAt: new Date(),
        },
        include: { sender: { select: { fullName: true } } },
      });

      await tx.conversation.update({
        where: { id: params.conversationId },
        data: {
          lastMessageAt: created.createdAt,
          lastMessageText: params.body.slice(0, 200),
        },
      });

      // The sender has read their own message by definition.
      await tx.conversationParticipant.updateMany({
        where: { conversationId: params.conversationId, userId: params.userId },
        data: { lastReadAt: created.createdAt },
      });

      return created;
    });

    return {
      id: message.id,
      body: message.body,
      senderId: message.senderId,
      senderName: message.sender.fullName,
      clientNonce: message.clientNonce,
      createdAt: message.createdAt,
      duplicate: false,
    };
  },

  async markRead(conversationId: string, userId: string, organizationId: string) {
    await assertParticipant(conversationId, userId, organizationId);
    await prisma.conversationParticipant.updateMany({
      where: { conversationId, userId },
      data: { lastReadAt: new Date() },
    });
  },

  /** Used by the socket layer to decide who should receive an event. */
  async participantIds(conversationId: string) {
    const participants = await prisma.conversationParticipant.findMany({
      where: { conversationId },
      select: { userId: true },
    });
    return participants.map((p) => p.userId);
  },
};
