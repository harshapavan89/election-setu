import { Router } from "express";
import { chatService } from "@/services/chat.service";
import { validate } from "@/middleware/validate";
import { messageLimiter } from "@/middleware/rateLimit";
import { created, noContent, ok } from "@/utils/response";
import { paginationQuery, uuidParam } from "@/validators/common";
import { messageSchema, openConversationSchema } from "@/validators/team.validator";
import { emitToConversation } from "@/sockets/chat";

export const conversationsRoutes = Router();

conversationsRoutes.get("/", async (req, res) => {
  return ok(res, await chatService.listConversations(req.ctx.organizationId!, req.ctx.userId!));
});

conversationsRoutes.post("/", validate({ body: openConversationSchema }), async (req, res) => {
  const conversation = await chatService.openDirect(
    req.ctx.organizationId!,
    req.ctx.userId!,
    (req.body as { memberId: string }).memberId,
  );
  return created(res, { id: conversation.id });
});

conversationsRoutes.get(
  "/:id/messages",
  validate({ params: uuidParam(), query: paginationQuery }),
  async (req, res) => {
    const { page, limit } = req.query as unknown as { page: number; limit: number };
    const result = await chatService.listMessages(
      String(req.params.id),
      req.ctx.userId!,
      req.ctx.organizationId!,
      page,
      limit,
    );
    return ok(res, result.data, result.meta);
  },
);

conversationsRoutes.post(
  "/:id/messages",
  messageLimiter,
  validate({ params: uuidParam(), body: messageSchema }),
  async (req, res) => {
    const conversationId = String(req.params.id);
    const message = await chatService.sendMessage({
      conversationId,
      userId: req.ctx.userId!,
      organizationId: req.ctx.organizationId!,
      ...(req.body as { body: string; clientNonce?: string }),
    });

    // Push to anyone with the thread open. A retry that hit the nonce guard
    // is not re-broadcast, so a reconnect cannot duplicate a bubble.
    if (!message.duplicate) {
      await emitToConversation(conversationId, "message:new", message);
    }

    return created(res, message);
  },
);

conversationsRoutes.post("/:id/read", validate({ params: uuidParam() }), async (req, res) => {
  await chatService.markRead(String(req.params.id), req.ctx.userId!, req.ctx.organizationId!);
  return noContent(res);
});
