import type { RoleName } from "@prisma/client";

declare global {
  namespace Express {
    interface RequestContext {
      requestId: string;
      /** Present once `authenticate` has run. */
      userId?: string;
      organizationId?: string | null;
      roles: RoleName[];
      /** Empty means "every ward in the organization". */
      wardIds: string[];
      permissions: Record<string, boolean>;
    }

    interface Request {
      ctx: RequestContext;
    }
  }
}

export {};
