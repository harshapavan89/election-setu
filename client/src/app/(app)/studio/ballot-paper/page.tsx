"use client";

import { AppBar } from "@/components/layout/AppBar";
import { PageBody } from "@/components/layout/AppShell";
import { Card, SectionHeading } from "@/components/common";
import { useLocale } from "@/context/LocaleProvider";
import { useAuth } from "@/context/AuthProvider";

const SAMPLE_ROWS = [
  { serial: 1, name: "—", symbol: "—" },
  { serial: 2, name: "—", symbol: "—" },
  { serial: 3, name: "—", symbol: "—" },
];

export default function BallotPaperPage() {
  const { t } = useLocale();
  const { session } = useAuth();

  return (
    <>
      <AppBar title={t("ballot", "title")} subtitle={t("ballot", "subtitle")} backHref="/studio" />

      <PageBody className="space-y-4">
        <p className="rounded-card bg-accent-soft px-4 py-3 text-[15px] font-semibold text-accent-dark">
          {t("ballot", "note")}
        </p>

        <SectionHeading>{t("ballot", "subtitle")}</SectionHeading>

        {/* Candidate rows are blank until real candidates are entered —
            inventing names on a ballot mock-up would be misleading. */}
        <Card className="overflow-hidden">
          <div className="border-b border-line bg-cream px-4 py-3 text-center">
            <p className="text-[13px] font-semibold uppercase tracking-wide text-muted">
              {t("ballot", "sample")}
            </p>
            <p className="text-[17px] font-bold text-navy">
              {session?.organization.name ?? "—"}
            </p>
          </div>

          <table className="w-full text-[15px]">
            <thead>
              <tr className="border-b border-line text-left text-muted">
                <th className="px-4 py-2 font-semibold">{t("ballot", "colSerial")}</th>
                <th className="px-4 py-2 font-semibold">{t("ballot", "colCandidate")}</th>
                <th className="px-4 py-2 font-semibold">{t("ballot", "colSymbol")}</th>
              </tr>
            </thead>
            <tbody>
              {SAMPLE_ROWS.map((row) => (
                <tr key={row.serial} className="border-b border-line last:border-0">
                  <td className="px-4 py-4 font-bold text-navy">{row.serial}</td>
                  <td className="px-4 py-4 text-navy">{row.name}</td>
                  <td className="px-4 py-4 text-navy">{row.symbol}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>

        <p className="text-[13px] leading-relaxed text-muted">
          {t("ballot", "dataNote")}
        </p>
      </PageBody>
    </>
  );
}
