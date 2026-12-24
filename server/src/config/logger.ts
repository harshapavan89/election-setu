import pino from "pino";
import { env } from "./env";

/**
 * Structured logging. `redact` is not decoration: these paths carry
 * credentials and personal data and must never reach a log file.
 */
export const logger = pino({
  level: env.isProduction ? "info" : "debug",
  redact: {
    paths: [
      "req.headers.authorization",
      "req.headers.cookie",
      "res.headers['set-cookie']",
      "*.password",
      "*.mpin",
      "*.passwordHash",
      "*.mpinHash",
      "*.token",
      "*.refreshToken",
      "*.tokenHash",
      "*.mobile",
      "*.email",
    ],
    censor: "[redacted]",
  },
  transport: env.isDevelopment
    ? { target: "pino-pretty", options: { colorize: true, translateTime: "HH:MM:ss" } }
    : undefined,
});
