"use client";

import { MessageSquare } from "lucide-react";
import { AppBar } from "@/components/layout/AppBar";
import { PageBody } from "@/components/layout/AppShell";
import { EmptyState } from "@/components/common";
import { useLocale } from "@/context/LocaleProvider";

/**
 * Bulk SMS is marked "Coming soon" in the design and has no endpoint in the
 * v1 API contract. The screen says so plainly rather than showing a form
 * that would not send anything.
 */
export default function BulkSmsPage() {
  const { t } = useLocale();

  return (
    <>
      <AppBar title={t("studio", "sms")} subtitle={t("studio", "smsSub")} backHref="/studio" />
      <PageBody>
        <EmptyState
          icon={MessageSquare}
          title={t("common", "comingSoon")}
          body={t("studio", "smsUnavailable")}
        />
      </PageBody>
    </>
  );
}
