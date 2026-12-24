import { Router } from "express";
import { authRoutes } from "./auth.routes";
import { dashboardRoutes } from "./dashboard.routes";
import { votersRoutes, wardsRoutes } from "./voters.routes";
import { importsRoutes } from "./imports.routes";
import { teamRoutes } from "./team.routes";
import { conversationsRoutes } from "./conversations.routes";
import { studioRoutes } from "./studio.routes";
import { notificationsRoutes, settingsRoutes } from "./settings.routes";
import { filesRoutes } from "./files.routes";
import { adminRoutes } from "./admin.routes";
import { adminInquiriesRoutes, inquiriesRoutes } from "./inquiries.routes";
import { authenticate, requireOrganization } from "@/middleware/auth";

export const apiRoutes = Router();

apiRoutes.get("/health", (_req, res) => {
  res.json({ success: true, data: { status: "ok", time: new Date().toISOString() } });
});

// Public
apiRoutes.use("/auth", authRoutes);
apiRoutes.use("/inquiries", inquiriesRoutes);

// Mixed: the signed download verifies its own signature, the rest
// authenticate inside the router.
apiRoutes.use("/files", filesRoutes);

/**
 * Everything below needs a signed-in user inside a campaign.
 *
 * The guard is mounted per path rather than as a bare `use`, which would
 * have made it run for every unmatched /api/* URL too — turning a plain
 * typo into a 401 and sending unauthenticated garbage through the auth
 * middleware before the 404 handler ever saw it.
 */
const guard = [authenticate, requireOrganization];

apiRoutes.use("/dashboard", guard, dashboardRoutes);
apiRoutes.use("/voters", guard, votersRoutes);
apiRoutes.use("/wards", guard, wardsRoutes);
apiRoutes.use("/imports", guard, importsRoutes);
apiRoutes.use("/team", guard, teamRoutes);
apiRoutes.use("/conversations", guard, conversationsRoutes);
apiRoutes.use("/studio", guard, studioRoutes);
apiRoutes.use("/settings", guard, settingsRoutes);
apiRoutes.use("/notifications", guard, notificationsRoutes);

// Platform administration, separately authorized.
apiRoutes.use("/admin/inquiries", adminInquiriesRoutes);
apiRoutes.use("/admin", adminRoutes);
