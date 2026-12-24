"use client";

import { AppBar } from "@/components/layout/AppBar";
import { PageBody } from "@/components/layout/AppShell";
import { Card, EmptyState, SkeletonList } from "@/components/common";
import { useBooths, useWards } from "@/hooks/queries";
import { useLocale } from "@/context/LocaleProvider";
import { formatDate } from "@/lib/format";

export default function BoothsPage() {
  const { t, locale } = useLocale();
  const booths = useBooths();
  const wards = useWards();

  return (
    <>
      <AppBar
        title={t("settings", "booths")}
        subtitle={t("settings", "boothsSub")}
        backHref="/settings"
      />

      <PageBody className="space-y-3">
        {booths.isLoading ? (
          <SkeletonList rows={2} />
        ) : booths.data && booths.data.length > 0 ? (
          booths.data.map((booth) => {
            const ward = wards.data?.find((w) => w.id === booth.wardId);
            return (
              <Card key={booth.id} className="space-y-3 px-4 py-4">
                <div className="flex items-start justify-between gap-3">
                  <p className="text-[17px] font-bold leading-snug text-navy">{booth.name}</p>
                  <span className="shrink-0 rounded-pill bg-subtle px-3 py-1 text-[13px] font-semibold text-navy">
                    {t("common", "ward")} {ward?.number ?? "—"}
                  </span>
                </div>

                <dl className="grid grid-cols-2 gap-3 border-t border-line pt-3 text-[15px]">
                  <div>
                    <dt className="text-muted">{t("settings", "boothRoom")}</dt>
                    <dd className="font-semibold text-navy">{booth.roomNo ?? "—"}</dd>
                  </div>
                  <div>
                    <dt className="text-muted">{t("common", "date")}</dt>
                    <dd className="font-semibold text-navy">
                      {formatDate(booth.pollingDate, locale)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted">{t("common", "time")}</dt>
                    <dd className="font-semibold text-navy">
                      {booth.startTime ?? "—"} – {booth.endTime ?? "—"}
                    </dd>
                  </div>
                </dl>
              </Card>
            );
          })
        ) : (
          <EmptyState title={t("settings", "boothsEmpty")} />
        )}
      </PageBody>
    </>
  );
}
