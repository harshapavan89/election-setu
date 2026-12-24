/**
 * Backfills Voter.nameKey and Voter.relationNameKey for rows that predate the
 * 20261223_voter_search_keys migration. Safe to run more than once.
 *
 *   npm run backfill:search-keys
 */
import { PrismaClient } from "@prisma/client";
import { searchKey } from "../utils/translit";

const prisma = new PrismaClient();
const BATCH = 500;

async function main(): Promise<void> {
  let done = 0;

  for (;;) {
    const rows = await prisma.voter.findMany({
      where: { nameKey: "" },
      select: { id: true, name: true, relationName: true },
      take: BATCH,
    });
    if (rows.length === 0) break;

    await prisma.$transaction(
      rows.map((r) =>
        prisma.voter.update({
          where: { id: r.id },
          data: {
            nameKey: searchKey(r.name),
            relationNameKey: searchKey(r.relationName),
          },
        }),
      ),
    );

    done += rows.length;
    console.log(`backfilled ${done}`);
  }

  console.log(done === 0 ? "nothing to backfill" : `done: ${done} voters`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
