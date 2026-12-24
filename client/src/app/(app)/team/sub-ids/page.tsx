"use client";

import { AppBar } from "@/components/layout/AppBar";
import { PageBody } from "@/components/layout/AppShell";
import { MemberList } from "@/components/team/MemberList";
import { useLocale } from "@/context/LocaleProvider";

export default function SubIdsPage() {
  const { t } = useLocale();
  return (
    <>
      <AppBar title={t("team", "subIds")} subtitle={t("team", "subtitle")} backHref="/team" />
      <PageBody className="space-y-4">
        <MemberList role="SUB_ID" />
      </PageBody>
    </>
  );
}
