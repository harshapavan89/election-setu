"use client";

import { Users, Image as ImageIcon, FileText, Vote, MessageSquare } from "lucide-react";
import { AppBar } from "@/components/layout/AppBar";
import { PageBody } from "@/components/layout/AppShell";
import { ListRow } from "@/components/common";
import { useLocale } from "@/context/LocaleProvider";
import { usePosterTemplates } from "@/hooks/queries";

export default function StudioPage() {
  const { t } = useLocale();
  const templates = usePosterTemplates();

  return (
    <>
      <AppBar title={t("studio", "title")} subtitle={t("studio", "subtitle")} backHref="/dashboard" />

      <PageBody wide className="grid gap-3 lg:grid-cols-2">
        <ListRow
          icon={Users}
          iconClassName="bg-green"
          title={t("studio", "people")}
          subtitle={t("studio", "peopleSub")}
          href="/studio/people"
        />

        <ListRow
          icon={ImageIcon}
          iconClassName="bg-accent-dark"
          title={t("studio", "poster")}
          subtitle={t("studio", "posterSub", { count: templates.data?.length ?? 4 })}
          href="/studio/posters"
        />

        <ListRow
          icon={FileText}
          iconClassName="bg-navy"
          title={t("studio", "slip")}
          subtitle={t("studio", "slipSub")}
          href="/studio/voter-slips"
        />

        <ListRow
          icon={Vote}
          iconClassName="bg-green"
          title={t("studio", "ballot")}
          subtitle={t("studio", "ballotSub")}
          href="/studio/ballot-paper"
        />

        <ListRow
          icon={MessageSquare}
          iconClassName="bg-red"
          title={t("studio", "sms")}
          subtitle={t("studio", "smsSub")}
          href="/studio/bulk-sms"
        />
      </PageBody>
    </>
  );
}
