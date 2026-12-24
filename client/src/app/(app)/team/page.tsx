"use client";

import { Users, User, Mail } from "lucide-react";
import { AppBar } from "@/components/layout/AppBar";
import { PageBody } from "@/components/layout/AppShell";
import { ListRow, SectionHeading } from "@/components/common";
import { useLocale } from "@/context/LocaleProvider";

export default function TeamPage() {
  const { t } = useLocale();

  return (
    <>
      <AppBar title={t("team", "title")} subtitle={t("team", "subtitle")} backHref="/dashboard" />

      <PageBody wide className="space-y-5 lg:grid lg:grid-cols-2 lg:gap-5 lg:space-y-0">
        <section className="space-y-3">
          <SectionHeading className="text-[22px]">{t("team", "subIds")}</SectionHeading>
          <ListRow
            icon={Users}
            iconClassName="bg-red"
            title={t("team", "subIds")}
            subtitle={t("team", "subIdsCard")}
            href="/team/sub-ids"
          />
        </section>

        <section className="space-y-3">
          <SectionHeading className="text-[22px]">{t("team", "managers")}</SectionHeading>
          <ListRow
            icon={User}
            iconClassName="bg-navy"
            title={t("team", "managers")}
            subtitle={t("team", "managersCard")}
            href="/team/managers"
          />
        </section>

        <section className="space-y-3">
          <SectionHeading className="text-[22px]">{t("team", "queriesHeading")}</SectionHeading>
          <ListRow
            icon={Mail}
            iconClassName="bg-red"
            title={t("team", "queries")}
            subtitle={t("team", "queriesCard")}
            href="/team/queries"
          />
        </section>
      </PageBody>
    </>
  );
}
