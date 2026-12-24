"use client";

import { FileText, Lock, Palette } from "lucide-react";
import { AdminAppBar } from "@/components/layout/AppBar";
import { PageBody } from "@/components/layout/AppShell";
import { Banner } from "@/components/dashboard/Banner";
import { StatCard } from "@/components/dashboard/StatCard";
import { WardCard } from "@/components/dashboard/WardCard";
import { Card, EmptyState, ErrorState, SectionHeading, Skeleton, SkeletonList } from "@/components/common";
import { useAdminStats, useAdminWards, useDashboardSummary } from "@/hooks/queries";
import { useAuth } from "@/context/AuthProvider";
import { useLocale } from "@/context/LocaleProvider";
import { formatCount, formatDate } from "@/lib/format";

export default function AdminDashboardPage() {
  const { t, locale } = useLocale();
  const { session } = useAuth();

  const summary = useDashboardSummary();
  const wards = useAdminWards();
  const stats = useAdminStats();

  return (
    <>
      <AdminAppBar
        organizationName={session?.organization.name ?? "—"}
        subtitle={t("dashboard", "adminTitle")}
        unreadCount={1}
      />

      <PageBody wide className="space-y-5">
        {summary.isLoading ? (
          <Skeleton className="h-9 w-56" />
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
              <h1 className="text-[34px] font-extrabold leading-tight text-navy">
                {t("dashboard", "greetingNamed", { name: summary.data.greeting.name })}
              </h1>
              <p className="mt-1 text-[17px] text-muted">
                {t("dashboard", "subtitle", {
                  wards: formatCount(summary.data.totals.wards, locale),
                  voters: formatCount(summary.data.totals.voters, locale),
                })}
              </p>
            </header>

            <div className="grid grid-cols-2 gap-3">
              <StatCard tag="GREEN" value={formatCount(summary.data.totals.green, locale)} label={t("tags", "GREEN")} />
              <StatCard tag="RED" value={formatCount(summary.data.totals.red, locale)} label={t("tags", "RED")} />
              <StatCard tag="YELLOW" value={formatCount(summary.data.totals.yellow, locale)} label={t("tags", "YELLOW")} />
              <StatCard tag="UNTAGGED" value={formatCount(summary.data.totals.untagged, locale)} label={t("tags", "UNTAGGED")} />
            </div>

            <Banner icon={FileText} href="/import">
              {t("dashboard", "uploadPdf")}
            </Banner>

            <Banner icon={Palette} href="/studio">
              {t("dashboard", "socialChampion")}
            </Banner>

            <Banner icon={Lock} tone="muted">
              {t("dashboard", "subscription", {
                plan: summary.data.subscription.planLabel,
                date: formatDate(summary.data.subscription.expiresAt, locale),
              })}
            </Banner>
          </>
        ) : null}

        <section className="space-y-3">
          <SectionHeading className="text-[22px]">
            {t("dashboard", "wardPosition").toUpperCase()}
          </SectionHeading>

          {wards.isLoading ? (
            <SkeletonList rows={2} />
          ) : wards.data && wards.data.length > 0 ? (
            wards.data.map((ward) => <WardCard key={ward.id} ward={ward} />)
          ) : (
            <EmptyState title={t("dashboard", "noWards")} />
          )}
        </section>

        {/* Module 8: platform-wide figures, which only a SUPER_ADMIN sees. */}
        <section className="space-y-3">
          <SectionHeading className="text-[22px]">Platform</SectionHeading>

          {stats.isLoading ? (
            <Skeleton className="h-40" />
          ) : stats.data ? (
            <Card className="grid grid-cols-2 gap-y-5 px-5 py-5">
              {[
                ["Registered users", formatCount(stats.data.users.total, locale)],
                ["Active users", formatCount(stats.data.users.active, locale)],
                ["Organizations", formatCount(stats.data.organizations.total, locale)],
                ["Wards", formatCount(stats.data.wards.total, locale)],
                ["Voters", formatCount(stats.data.voters.total, locale)],
                ["Active subscriptions", formatCount(stats.data.subscriptions.active, locale)],
                ["Expiring in 30 days", formatCount(stats.data.subscriptions.expiringIn30Days, locale)],
                ["Imports, last 30 days", formatCount(stats.data.imports.last30Days, locale)],
              ].map(([label, value]) => (
                <div key={label}>
                  <p className="text-[26px] font-extrabold leading-none text-navy">{value}</p>
                  <p className="mt-1 text-[14px] text-muted">{label}</p>
                </div>
              ))}
            </Card>
          ) : null}

          <p className="text-[13px] leading-relaxed text-muted">
            {t("dashboard", "adminPendingNote")}
          </p>
        </section>
      </PageBody>
    </>
  );
}
