import type { Request } from "express";
import { prisma } from "@/config/db";
import { logger } from "@/config/logger";
import type { Tx } from "@/config/db";

export interface AuditInput {
  action: string;
  entityType?: string;
  entityId?: string;
  metadata?: Record<string, unknown>;
}

/**
 * Writes one append-only audit row.
 *
 * Pass `tx` when the action is part of a transaction, so the record and its
 * audit entry commit or fail together. Outside a transaction a failure to
 * write the audit row is logged loudly but does not fail the user's request —
 * the alternative is losing their work to a logging problem.
 */
export async function recordAudit(req: Request, input: AuditInput, tx?: Tx) {
  const data = {
    organizationId: req.ctx.organizationId ?? null,
    actorId: req.ctx.userId ?? null,
    action: input.action,
    entityType: input.entityType ?? null,
    entityId: input.entityId ?? null,
    metadata: (input.metadata ?? {}) as object,
    ipAddress: req.ip ?? null,
    userAgent: req.headers["user-agent"]?.slice(0, 255) ?? null,
  };

  if (tx) {
    await tx.auditLog.create({ data });
    return;
  }

  try {
    await prisma.auditLog.create({ data });
  } catch (error) {
    logger.error({ err: error, action: input.action, requestId: req.ctx.requestId }, "audit write failed");
  }
}
