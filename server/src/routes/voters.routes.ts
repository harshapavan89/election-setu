import { Router } from "express";
import { votersController, wardsController } from "@/controllers/voters.controller";
import { validate } from "@/middleware/validate";
import { requireAtLeast, requirePermission } from "@/middleware/rbac";
import { searchLimiter } from "@/middleware/rateLimit";
import { uuidParam } from "@/validators/common";
import {
  mohallaCreateSchema,
  noteSchema,
  tagSchema,
  voterListQuery,
  wardCreateSchema,
  wardUpdateSchema,
} from "@/validators/voters.validator";

export const votersRoutes = Router();

votersRoutes.get("/", searchLimiter, validate({ query: voterListQuery }), votersController.list);
votersRoutes.get("/:id", validate({ params: uuidParam() }), votersController.get);

votersRoutes.patch(
  "/:id/tag",
  requirePermission("voters.tag"),
  validate({ params: uuidParam(), body: tagSchema }),
  votersController.setTag,
);

votersRoutes.patch(
  "/:id/note",
  requirePermission("voters.tag"),
  validate({ params: uuidParam(), body: noteSchema }),
  votersController.setNote,
);

// Removing a voter is an owner's decision, never a field worker's.
votersRoutes.delete(
  "/:id",
  requireAtLeast("ORG_OWNER"),
  validate({ params: uuidParam() }),
  votersController.remove,
);

export const wardsRoutes = Router();

wardsRoutes.get("/", wardsController.list);
wardsRoutes.post(
  "/",
  requireAtLeast("ORG_OWNER"),
  validate({ body: wardCreateSchema }),
  wardsController.create,
);
wardsRoutes.put(
  "/:id",
  requireAtLeast("ORG_OWNER"),
  validate({ params: uuidParam(), body: wardUpdateSchema }),
  wardsController.update,
);
wardsRoutes.get("/:id/mohallas", validate({ params: uuidParam() }), wardsController.listMohallas);
wardsRoutes.post(
  "/:id/mohallas",
  requireAtLeast("MANAGER"),
  validate({ params: uuidParam(), body: mohallaCreateSchema }),
  wardsController.createMohalla,
);
