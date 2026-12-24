import { env } from "@/config/env";
import { prisma } from "@/config/db";
import { ApiError } from "@/utils/apiError";
import { toMeta, toSkipTake } from "@/utils/pagination";

/**
 * Poster generation.
 *
 * No image provider is configured by default, and this service does not
 * invent one. A poster is saved as a DRAFT holding exactly the text and
 * image the user supplied, and the response says plainly that no image was
 * rendered. Nothing about the candidate — achievements, endorsements, event
 * details — is generated, filled in or inferred: `inputs` is stored verbatim.
 */
export interface PosterProvider {
  readonly name: string;
  render(input: { templateSlug: string; inputs: Record<string, unknown>; sourceKey?: string }): Promise<{
    buffer: Buffer;
    extension: string;
  }>;
}

let provider: PosterProvider | null = null;

/** Lets a deployment register a provider at boot without touching callers. */
export function registerPosterProvider(next: PosterProvider) {
  provider = next;
}

export function posterProviderConfigured(): boolean {
  return Boolean(provider && env.POSTER_IMAGE_PROVIDER);
}

export const posterService = {
  async listTemplates() {
    return prisma.posterTemplate.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
    });
  },

  async list(organizationId: string, page: number, limit: number) {
    const { skip, take, page: safePage, limit: safeLimit } = toSkipTake(page, limit);
    const where = { organizationId, deletedAt: null };

    const [rows, total] = await Promise.all([
      prisma.generatedPoster.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip,
        take,
        include: { template: { select: { slug: true, nameHi: true, nameEn: true } } },
      }),
      prisma.generatedPoster.count({ where }),
    ]);

    return { data: rows, meta: toMeta(total, safePage, safeLimit) };
  },

  async get(id: string, organizationId: string) {
    const poster = await prisma.generatedPoster.findFirst({
      where: { id, organizationId, deletedAt: null },
      include: { template: true },
    });
    if (!poster) throw ApiError.notFound("We could not find that poster.");
    return poster;
  },

  async create(params: {
    organizationId: string;
    userId: string;
    templateSlug: string;
    title?: string;
    inputs: Record<string, unknown>;
    sourceFileId?: string | null;
  }) {
    const template = await prisma.posterTemplate.findUnique({
      where: { slug: params.templateSlug },
    });
    if (!template || !template.isActive) throw ApiError.notFound("We could not find that template.");

    const poster = await prisma.generatedPoster.create({
      data: {
        organizationId: params.organizationId,
        templateId: template.id,
        createdById: params.userId,
        title: params.title ?? null,
        inputs: params.inputs as object,
        sourceFileId: params.sourceFileId ?? null,
        status: "DRAFT",
        provider: env.POSTER_IMAGE_PROVIDER ?? null,
      },
    });

    if (!posterProviderConfigured()) {
      return {
        poster,
        rendered: false,
        // The client shows this; it is not a silent failure.
        reason: "No image provider is connected, so the poster was saved as a draft.",
      };
    }

    try {
      await prisma.generatedPoster.update({
        where: { id: poster.id },
        data: { status: "GENERATING" },
      });

      const output = await provider!.render({
        templateSlug: template.slug,
        inputs: params.inputs,
      });

      const { storageService } = await import("./storage.service");
      const stored = await storageService.put(
        params.organizationId,
        "poster_output",
        output.buffer,
        output.extension,
      );

      const file = await prisma.uploadedFile.create({
        data: {
          organizationId: params.organizationId,
          uploadedById: params.userId,
          kind: "POSTER_OUTPUT",
          originalName: `${template.slug}.png`,
          storageKey: stored.storageKey,
          mimeType: "image/png",
          sizeBytes: stored.sizeBytes,
          checksum: stored.checksum,
          status: "READY",
        },
      });

      const done = await prisma.generatedPoster.update({
        where: { id: poster.id },
        data: { status: "READY", outputFileId: file.id },
      });

      return { poster: done, rendered: true, reason: null };
    } catch (error) {
      await prisma.generatedPoster.update({
        where: { id: poster.id },
        data: {
          status: "FAILED",
          errorMessage: error instanceof Error ? error.message.slice(0, 500) : "Generation failed.",
        },
      });
      throw new ApiError("INTERNAL_ERROR", "The poster could not be generated. Please try again.");
    }
  },

  async remove(id: string, organizationId: string) {
    await this.get(id, organizationId);
    await prisma.generatedPoster.update({ where: { id }, data: { deletedAt: new Date() } });
  },
};
