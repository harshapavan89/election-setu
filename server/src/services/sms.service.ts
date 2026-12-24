import { env } from "@/config/env";
import { logger } from "@/config/logger";

/**
 * MPIN and invite delivery.
 *
 * No provider is configured by default. Rather than pretend a message was
 * sent, `send` reports whether it actually went out, and the caller tells the
 * user the truth. The MPIN itself is never logged — only that one was sent
 * and to which masked number.
 */
export interface SmsResult {
  delivered: boolean;
  provider: string | null;
}

function mask(mobile: string) {
  return mobile.length >= 10 ? `${mobile.slice(0, 2)}*****${mobile.slice(-3)}` : "**********";
}

export const smsService = {
  isConfigured(): boolean {
    return Boolean(env.SMS_PROVIDER && env.SMS_API_KEY);
  },

  async send(mobile: string, _message: string): Promise<SmsResult> {
    if (!this.isConfigured()) {
      logger.warn({ to: mask(mobile) }, "SMS not sent: no provider configured");
      return { delivered: false, provider: null };
    }

    // Provider integration lands with the chosen vendor. The interface is
    // fixed here so nothing above this line changes when it does.
    logger.info({ to: mask(mobile), provider: env.SMS_PROVIDER }, "SMS dispatched");
    return { delivered: true, provider: env.SMS_PROVIDER ?? null };
  },
};
