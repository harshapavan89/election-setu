import express from "express";
import cors from "cors";
import helmet from "helmet";
import compression from "compression";
import cookieParser from "cookie-parser";
import pinoHttp from "pino-http";
import { env } from "@/config/env";
import { logger } from "@/config/logger";
import { apiRoutes } from "@/routes";
import { requestContext } from "@/middleware/requestContext";
import { errorHandler, notFoundHandler } from "@/middleware/errorHandler";
import { uploadErrors } from "@/middleware/upload";
import { defaultLimiter } from "@/middleware/rateLimit";

export function createApp() {
  const app = express();

  // Behind a load balancer, req.ip must be the client's, not the proxy's —
  // the login rate limit keys on it.
  app.set("trust proxy", 1);
  app.disable("x-powered-by");

  app.use(helmet({ crossOriginResourcePolicy: { policy: "same-site" } }));

  app.use(
    cors({
      origin(origin, callback) {
        // Same-origin and server-to-server requests send no Origin header.
        if (!origin || env.corsOrigins.includes(origin)) return callback(null, true);
        callback(new Error("Origin not allowed"));
      },
      credentials: true, // the refresh cookie needs this
    }),
  );

  app.use(compression());
  app.use(express.json({ limit: "1mb" }));
  app.use(express.urlencoded({ extended: true, limit: "1mb" }));
  app.use(cookieParser());
  app.use(requestContext);

  app.use(
    pinoHttp({
      logger,
      genReqId: (req) => (req as express.Request).ctx?.requestId ?? "",
      customProps: (req) => ({
        userId: (req as express.Request).ctx?.userId,
        organizationId: (req as express.Request).ctx?.organizationId,
      }),
    }),
  );

  app.use("/api", defaultLimiter, apiRoutes);

  app.use(uploadErrors);
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
