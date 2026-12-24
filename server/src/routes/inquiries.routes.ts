import { Router } from "express";
import { z } from "zod";
import { prisma } from "@/config/db";
import { validate } from "@/middleware/validate";
import { authenticate } from "@/middleware/auth";
import { requireRole } from "@/middleware/rbac";
import { defaultLimiter } from "@/middleware/rateLimit";
import { paginationQuery } from "@/validators/common";
import { toMeta, toSkipTake } from "@/utils/pagination";
import { created, ok } from "@/utils/response";
import { recordAudit } from "@/utils/audit";

const inquirySchema = z.object({
  name: z.string().trim().min(2).max(120),
  mobile: z.string().regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit mobile number."),
  email: z.string().email().max(160).optional(),
  city: z.string().trim().max(120).optional(),
  message: z.string().trim().max(1000).optional(),
  source: z.string().trim().max(60).optional(),
});

export const inquiriesRoutes = Router();

/**
 * Public: the marketing site's demo form posts here. Write only.
 *
 * The old Express app mounted `router.get("/")` at `/api/`, so the whole
 * enquiry table — every lead's name and mobile number — was readable by
 * anyone with the URL and no credentials. Reading has moved to
 * `/api/admin/inquiries` behind SUPER_ADMIN, below.
 */
inquiriesRoutes.post("/", defaultLimiter, validate({ body: inquirySchema }), async (req, res) => {
  const inquiry = await prisma.inquiry.create({ data: req.body });
  // The response confirms receipt and nothing else: echoing the row back
  // would turn a public endpoint into a way to read what was stored.
  return created(res, { id: inquiry.id, received: true });
});

export const adminInquiriesRoutes = Router();

adminInquiriesRoutes.use(authenticate, requireRole("SUPER_ADMIN"));

adminInquiriesRoutes.get("/", validate({ query: paginationQuery }), async (req, res) => {
  const { page, limit } = req.query as unknown as { page: number; limit: number };
  const { skip, take } = toSkipTake(page, limit);

  const [rows, total] = await Promise.all([
    prisma.inquiry.findMany({ orderBy: { createdAt: "desc" }, skip, take }),
    prisma.inquiry.count(),
  ]);

  await recordAudit(req, { action: "admin.inquiries.list", metadata: { page, limit } });

  return ok(res, rows, toMeta(total, page, limit));
});
