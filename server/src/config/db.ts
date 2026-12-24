import { PrismaClient, Prisma } from "@prisma/client";
import { env } from "./env";
import { logger } from "./logger";

/** Models that carry `deletedAt`, so a soft-deleted row must stay hidden. */
const SOFT_DELETE_MODELS = new Set<string>([
  "Organization",
  "User",
  "Ward",
  "Mohalla",
  "Voter",
  "VoterRecord",
  "AdditionalPerson",
  "Team",
  "Manager",
  "GeneratedPoster",
  "UploadedFile",
]);

/**
 * Prisma types `args.where` as the union of every model's WhereInput, which
 * shares no `deletedAt`. The narrowing that matters is the model-name check,
 * done here at runtime; the cast only tells the compiler so.
 */
function applySoftDeleteFilter(model: string, args: { where?: Record<string, unknown> }) {
  if (!SOFT_DELETE_MODELS.has(model)) return;
  if (args.where?.deletedAt !== undefined) return;
  args.where = { ...args.where, deletedAt: null };
}

const base = new PrismaClient({
  log: env.isDevelopment ? ["warn", "error"] : ["error"],
});

/**
 * Soft-delete filter.
 *
 * Applied to the list-shaped reads, where forgetting `deletedAt: null` is
 * both easy and invisible. It is deliberately NOT applied to findUnique:
 * Prisma restricts that call to unique fields, so a filter cannot be added
 * there. Services that fetch by id check `deletedAt` themselves, and
 * `assertAlive` below exists for exactly that.
 */
export const prisma = base.$extends({
  query: {
    $allModels: {
      async findMany({ model, args, query }) {
        applySoftDeleteFilter(model, args as { where?: Record<string, unknown> });
        return query(args);
      },
      async findFirst({ model, args, query }) {
        applySoftDeleteFilter(model, args as { where?: Record<string, unknown> });
        return query(args);
      },
      async count({ model, args, query }) {
        applySoftDeleteFilter(model, args as { where?: Record<string, unknown> });
        return query(args);
      },
    },
  },
});

export type Db = typeof prisma;
export type Tx = Prisma.TransactionClient;

/** Narrows a findUnique result that the soft-delete filter cannot cover. */
export function assertAlive<T extends { deletedAt: Date | null } | null>(row: T): T {
  if (row && row.deletedAt !== null) return null as T;
  return row;
}

export async function connectDatabase() {
  await base.$connect();
  logger.info("PostgreSQL connected");
}

export async function disconnectDatabase() {
  await base.$disconnect();
}
