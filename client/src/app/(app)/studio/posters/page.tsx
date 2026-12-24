"use client";

import { User, Hammer, Users, Megaphone, type LucideIcon } from "lucide-react";
import { AppBar } from "@/components/layout/AppBar";
import { PageBody } from "@/components/layout/AppShell";
import { Card, ListRow, SectionHeading, SkeletonList } from "@/components/common";
import { usePosters, usePosterTemplates } from "@/hooks/queries";
import { useLocale } from "@/context/LocaleProvider";
import { formatDate } from "@/lib/format";
import type { PosterTemplate } from "@/types";
import { posterTemplateHref } from "@/lib/routes";

const ICONS: Record<PosterTemplate["kind"], LucideIcon> = {
  CANDIDATE_PROFILE: User,
  DEVELOPMENT_WORK: Hammer,
  FAMILY_SUPPORTERS: Users,
  EVENT: Megaphone,
};

export default function PostersPage() {
  const { t, locale } = useLocale();
  const templates = usePosterTemplates();
  const posters = usePosters();

  return (
    <>
      <AppBar title={t("posters", "title")} subtitle={t("posters", "subtitle")} backHref="/studio" />

      <PageBody className="space-y-5">
        <div className="space-y-3">
          {templates.isLoading ? (
            <SkeletonList rows={4} />
          ) : (
            templates.data?.map((template) => (
              <ListRow
                key={template.id}
                icon={ICONS[template.kind]}
                iconClassName="bg-accent-dark"
                title={`${template.nameHi} / ${template.nameEn}`}
                subtitle={template.descriptionHi}
                href={posterTemplateHref(template.slug)}
              />
            ))
          )}
        </div>

        <section className="space-y-3">
          <SectionHeading className="text-[22px]">{t("posters", "recent")}</SectionHeading>

          {posters.isLoading ? (
            <SkeletonList rows={1} />
          ) : posters.data && posters.data.length > 0 ? (
            <ul className="space-y-3">
              {posters.data.map((poster) => (
                <li key={poster.id}>
                  <Card className="flex items-center justify-between px-4 py-3.5">
                    <span className="min-w-0">
                      <span className="block truncate text-[16px] font-bold text-navy">
                        {poster.title ?? t("posters", "title")}
                      </span>
                      <span className="block text-[14px] text-muted">
                        {formatDate(poster.createdAt, locale)}
                      </span>
                    </span>
                    <span className="shrink-0 rounded-pill bg-subtle px-3 py-1 text-[13px] font-semibold text-muted">
                      {poster.status}
                    </span>
                  </Card>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[17px] text-muted">{t("posters", "empty")}</p>
          )}
        </section>
      </PageBody>
    </>
  );
}
