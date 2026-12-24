"use client";

import { BellOff } from "lucide-react";
import { AppBar } from "@/components/layout/AppBar";
import { PageBody } from "@/components/layout/AppShell";
import { EmptyState } from "@/components/common";
import { useLocale } from "@/context/LocaleProvider";

export default function NotificationsPage() {
  const { t } = useLocale();

  return (
    <>
      <AppBar title={t("settings", "notifications")} backHref="/dashboard" />
      <PageBody>
        <EmptyState
          icon={BellOff}
          title={t("notifications", "emptyTitle")}
          body={t("notifications", "emptyBody")}
        />
      </PageBody>
    </>
  );
}
