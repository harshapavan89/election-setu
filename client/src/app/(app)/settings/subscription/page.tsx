"use client";

import { AppBar } from "@/components/layout/AppBar";
import { PageBody } from "@/components/layout/AppShell";
import { Card } from "@/components/common";
import { useAuth } from "@/context/AuthProvider";
import { useLocale } from "@/context/LocaleProvider";
import { formatDate } from "@/lib/format";

export default function SubscriptionPage() {
  const { t, locale } = useLocale();
  const { session } = useAuth();
  const subscription = session?.subscription;

  return (
    <>
      <AppBar
        title={t("settings", "subscription")}
        subtitle={t("settings", "subscriptionSub")}
        backHref="/settings"
      />

      <PageBody className="space-y-4">
        <Card className="space-y-4 px-5 py-5">
          <div>
            <p className="text-[15px] text-muted">{t("settings", "plan")}</p>
            <p className="text-[24px] font-extrabold text-navy">{subscription?.planLabel ?? "—"}</p>
          </div>

          <dl className="grid grid-cols-2 gap-4 border-t border-line pt-4 text-[15px]">
            <div>
              <dt className="text-muted">{t("common", "status")}</dt>
              <dd className="font-semibold text-navy">{subscription?.status ?? "—"}</dd>
            </div>
            <div>
              <dt className="text-muted">{t("settings", "validUntil")}</dt>
              <dd className="font-semibold text-navy">
                {formatDate(subscription?.expiresAt, locale)}
              </dd>
            </div>
            <div>
              <dt className="text-muted">{t("settings", "wardLimit")}</dt>
              <dd className="font-semibold text-navy">{subscription?.wardLimit ?? "—"}</dd>
            </div>
          </dl>
        </Card>

        <p className="text-[13px] leading-relaxed text-muted">
          {t("settings", "planNote")}
        </p>
      </PageBody>
    </>
  );
}
