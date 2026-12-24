"use client";

import { Mail, Phone } from "lucide-react";
import { Card } from "@/components/common";
import { AuthShell } from "@/components/auth/AuthShell";
import { useLocale } from "@/context/LocaleProvider";

const SUPPORT_PHONE = "+91 94038 92700";
const SUPPORT_EMAIL = "support@electionsetu.com";

/** A bordered block of explanatory text, as the published help screen uses. */
function Note({ title, children }: { title?: string; children: React.ReactNode }) {
  return (
    <Card className="space-y-1.5 px-4 py-3.5">
      {title && <p className="text-[15px] font-bold text-navy">{title}</p>}
      <p className="text-[15px] leading-relaxed text-navy/80">{children}</p>
    </Card>
  );
}

export default function LoginHelpPage() {
  const { t } = useLocale();

  return (
    <AuthShell title={t("authflow", "helpTitle")} subtitle={t("authflow", "helpSubtitle")} help={false}>
      <div className="space-y-6">
        <section className="space-y-3">
          <h2 className="text-[15px] font-bold text-navy">{t("authflow", "helpWho")}</h2>
          <Note title={t("authflow", "admin")}>{t("authflow", "helpAdminBody")}</Note>
          <Note title={t("authflow", "volunteer")}>{t("authflow", "helpVolunteerBody")}</Note>
        </section>

        <section className="space-y-3">
          <h2 className="text-[15px] font-bold text-navy">{t("authflow", "helpNewAccount")}</h2>
          <p className="text-[15px] leading-relaxed text-navy/80">{t("authflow", "helpStep1")}</p>

          <Note title={t("authflow", "postSarpanch")}>{t("authflow", "helpSarpanch")}</Note>
          <Note title={t("authflow", "postWardMember")}>{t("authflow", "helpWardMember")}</Note>
          <Note title={t("authflow", "postMptc")}>{t("authflow", "helpMptc")}</Note>
          <Note title={t("authflow", "postZptc")}>{t("authflow", "helpZptc")}</Note>

          <p className="text-[15px] leading-relaxed text-navy/80">{t("authflow", "helpThen")}</p>

          <ul className="space-y-2 text-[15px] leading-relaxed text-navy/80">
            {(["helpNote1", "helpNote2", "helpNote3"] as const).map((key) => (
              <li key={key} className="flex gap-2">
                <span aria-hidden>•</span>
                <span>{t("authflow", key)}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="text-[15px] font-bold text-navy">{t("authflow", "contactUs")}</h2>

          <a
            href={`tel:${SUPPORT_PHONE.replace(/\s/g, "")}`}
            className="tap flex items-center gap-3 rounded-card border border-line bg-surface px-3 py-3"
          >
            <span className="grid size-11 shrink-0 place-items-center rounded-full bg-green text-white">
              <Phone size={20} />
            </span>
            <span className="min-w-0">
              <span className="block truncate font-semibold text-navy">{SUPPORT_PHONE}</span>
              <span className="block text-sm text-muted">{t("authflow", "call")}</span>
            </span>
          </a>

          <a
            href={`mailto:${SUPPORT_EMAIL}`}
            className="tap flex items-center gap-3 rounded-card border border-line bg-surface px-3 py-3"
          >
            <span className="grid size-11 shrink-0 place-items-center rounded-full bg-accent text-white">
              <Mail size={20} />
            </span>
            <span className="min-w-0">
              <span className="block truncate font-semibold text-navy">{SUPPORT_EMAIL}</span>
              <span className="block text-sm text-muted">{t("authflow", "sendEmail")}</span>
            </span>
          </a>
        </section>
      </div>
    </AuthShell>
  );
}
