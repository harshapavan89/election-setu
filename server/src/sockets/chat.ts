import type { Server as HttpServer } from "node:http";
import { Server, type Socket } from "socket.io";
import { env } from "@/config/env";
import { logger } from "@/config/logger";
import { verifyAccessToken } from "@/utils/tokens";
import { chatService } from "@/services/chat.service";

let io: Server | null = null;

interface SocketData {
  userId: string;
  organizationId: string;
}

/** A user may have several devices open; each joins a room of their own. */
function userRoom(userId: string) {
  return `user:${userId}`;
}

export function initChatSockets(server: HttpServer) {
  io = new Server(server, {
    path: "/socket.io",
    cors: { origin: env.corsOrigins, credentials: true },
  });

  const chat = io.of("/chat");

  /**
   * The handshake carries the same access token as the REST calls. An
   * unauthenticated socket is refused at connect, not filtered later.
   */
  chat.use((socket, next) => {
    const token =
      (socket.handshake.auth?.token as string | undefined) ??
      socket.handshake.headers.authorization?.replace(/^Bearer /, "");

    if (!token) return next(new Error("UNAUTHENTICATED"));

    try {
      const claims = verifyAccessToken(token);
      if (!claims.organizationId) return next(new Error("FORBIDDEN"));
      (socket.data as SocketData) = {
        userId: claims.sub,
        organizationId: claims.organizationId,
      };
      next();
    } catch {
      next(new Error("UNAUTHENTICATED"));
    }
  });

  chat.on("connection", (socket: Socket) => {
    const { userId } = socket.data as SocketData;
    void socket.join(userRoom(userId));

    socket.on("conversation:typing", async (payload: { conversationId?: string }) => {
      if (!payload?.conversationId) return;
      // Membership is re-checked here: a socket cannot announce itself into
      // a conversation it does not belong to.
      const participants = await chatService.participantIds(payload.conversationId);
      if (!participants.includes(userId)) return;

      for (const participantId of participants) {
        if (participantId === userId) continue;
        chat.to(userRoom(participantId)).emit("conversation:typing", {
          conversationId: payload.conversationId,
          userId,
        });
      }
    });

    socket.on("disconnect", () => {
      logger.debug({ userId }, "chat socket disconnected");
    });
  });

  logger.info("Socket.IO /chat namespace ready");
  return io;
}

/**
 * Pushes an event to every participant of a conversation.
 *
 * Called from the REST handler after the message is committed, so the
 * database is the source of truth and the socket is only delivery. With no
 * socket server running — tests, a worker process — this is a no-op rather
 * than an error.
 */
export async function emitToConversation(conversationId: string, event: string, payload: unknown) {
  if (!io) return;
  const participants = await chatService.participantIds(conversationId);
  const chat = io.of("/chat");
  for (const userId of participants) {
    chat.to(userRoom(userId)).emit(event, payload);
  }
}

/** Used by the notification service to reach one person's open tabs. */
export function emitToUser(userId: string, event: string, payload: unknown) {
  if (!io) return;
  io.of("/chat").to(userRoom(userId)).emit(event, payload);
}
