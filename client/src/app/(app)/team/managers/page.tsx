"use client";

import { AppBar } from "@/components/layout/AppBar";
import { PageBody } from "@/components/layout/AppShell";
import { MemberList } from "@/components/team/MemberList";
import { useLocale } from "@/context/LocaleProvider";

export default function ManagersPage() {
  const { t } = useLocale();
  return (
    <>
      <AppBar title={t("team", "managers")} subtitle={t("team", "subtitle")} backHref="/team" />
      <PageBody className="space-y-4">
        <MemberList role="MANAGER" />
      </PageBody>
    </>
  );
}
