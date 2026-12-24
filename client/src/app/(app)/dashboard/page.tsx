"use client";

import { BadgeCheck, FileText, Megaphone } from "lucide-react";
import { AppBar } from "@/components/layout/AppBar";
import { PageBody } from "@/components/layout/AppShell";
import { Fab } from "@/components/layout/Fab";
import { Banner } from "@/components/dashboard/Banner";
import { StatCard } from "@/components/dashboard/StatCard";
import { WardCard } from "@/components/dashboard/WardCard";
import { EmptyState, ErrorState, SectionHeading, Skeleton, SkeletonList } from "@/components/common";
import { useDashboardSummary, useDashboardWards } from "@/hooks/queries";
import { useLocale } from "@/context/LocaleProvider";
import { formatCount, formatDate } from "@/lib/format";

export default function DashboardPage() {
  const { t, locale } = useLocale();
  const summary = useDashboardSummary();
  const wards = useDashboardWards();

  return (
    <>
      <AppBar variant="brand" />

      <PageBody wide className="space-y-5">
        {/* greeting */}
        {summary.isLoading ? (
          <div className="space-y-2">
            <Skeleton className="h-9 w-40" />
            <Skeleton className="h-5 w-56" />
          </div>
        ) : summary.isError ? (
          <ErrorState
            title={t("common", "errorTitle")}
            body={t("common", "errorBody")}
            retryLabel={t("common", "retry")}
            onRetry={() => void summary.refetch()}
          />
        ) : summary.data ? (
          <>
            <header>
              {/* The published app greets by name when it has one. */}
              <h1 className="text-[34px] font-extrabold leading-tight text-navy">
                {summary.data.greeting.name
                  ? t("dashboard", "greetingNamed", { name: summary.data.greeting.name })
                  : t("dashboard", "greeting")}
              </h1>
              <p className="mt-1 text-[17px] text-muted">
                {t("dashboard", "subtitle", {
                  wards: formatCount(summary.data.totals.wards, locale),
                  voters: formatCount(summary.data.totals.voters, locale),
                })}
              </p>
            </header>

            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              <StatCard
                tag="GREEN"
                value={formatCount(summary.data.totals.green, locale)}
                label={t("tags", "GREEN")}
              />
              <StatCard
                tag="RED"
                value={formatCount(summary.data.totals.red, locale)}
                label={t("tags", "RED")}
              />
              <StatCard
                tag="YELLOW"
                value={formatCount(summary.data.totals.yellow, locale)}
                label={t("tags", "YELLOW")}
              />
              <StatCard
                tag="UNTAGGED"
                value={formatCount(summary.data.totals.untagged, locale)}
                label={t("tags", "UNTAGGED")}
              />
            </div>

            <div className="space-y-2.5">
              <Banner icon={FileText} href="/import">
                {t("dashboard", "uploadPdf")}
              </Banner>

              <Banner icon={Megaphone} href="/studio">
                {t("dashboard", "socialChampion")}
              </Banner>

              <Banner icon={BadgeCheck} tone="muted" iconClassName="text-green">
                {t("dashboard", "subscription", {
                  plan: summary.data.subscription.planLabel,
                  date: formatDate(summary.data.subscription.expiresAt, locale),
                })}
              </Banner>
            </div>
          </>
        ) : null}

        {/* ward-wise position */}
        <section className="space-y-3">
          <SectionHeading className="text-[22px]">
            {t("dashboard", "wardPosition")}
          </SectionHeading>

          {wards.isLoading ? (
            <SkeletonList rows={2} />
          ) : wards.isError ? (
            <ErrorState
              title={t("common", "errorTitle")}
              body={t("common", "errorBody")}
              retryLabel={t("common", "retry")}
              onRetry={() => void wards.refetch()}
            />
          ) : wards.data && wards.data.length > 0 ? (
            <div className="grid gap-3 xl:grid-cols-2">
              {wards.data.map((ward) => (
                <WardCard key={ward.id} ward={ward} />
              ))}
            </div>
          ) : (
            <EmptyState
              title={t("dashboard", "noWards")}
              body={t("dashboard", "noWardsBody")}
            />
          )}
        </section>
      </PageBody>

      <Fab label={t("common", "help")} />
    </>
  );
}
