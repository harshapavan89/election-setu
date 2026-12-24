"use client";

import Image from "next/image";
import Link from "next/link";
import { HelpCircle, User, Users } from "lucide-react";
import { LanguageButton, ListRow } from "@/components/common";
import { useLocale } from "@/context/LocaleProvider";

/**
 * The first screen of the app: Admin or Volunteer. The two go to different
 * sign-ins because a Volunteer cannot create an account — only an Admin can
 * add them — so offering one sign-in with a "Create account" button would be
 * wrong for half the people who open this.
 */
export default function WelcomePage() {
  const { t } = useLocale();

  return (
    <div data-zone="app" className="flex min-h-dvh flex-col bg-cream px-5 py-6">
      <div className="flex justify-end">
        <LanguageButton tone="onCream" showCode />
      </div>

      <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center pb-16">
        <div className="mb-8 flex flex-col items-center gap-4 text-center">
          {/* The mark carries its own white ground, so the tile is white too:
              on an orange one it reads as a white box, not a logo. */}
          <span className="grid size-[72px] place-items-center overflow-hidden rounded-[20px] bg-white shadow-[0_2px_10px_rgba(27,42,75,0.10)]">
            <Image src="/logo-mark.png" alt="" width={72} height={72} className="size-[72px] object-contain" />
          </span>
          <h1 className="text-[22px] font-extrabold text-navy">{t("authflow", "whoAreYou")}</h1>
        </div>

        <div className="space-y-3">
          <ListRow
            icon={User}
            iconClassName="bg-navy"
            title={t("authflow", "admin")}
            subtitle={t("authflow", "adminSub")}
            href="/login/admin"
          />
          <ListRow
            icon={Users}
            iconClassName="bg-accent"
            title={t("authflow", "volunteer")}
            subtitle={t("authflow", "volunteerSub")}
            href="/login/volunteer"
          />
        </div>

        <Link
          href="/help/login"
          className="tap mt-7 inline-flex items-center justify-center gap-2 text-sm font-semibold text-navy"
        >
          <HelpCircle size={18} />
          {t("authflow", "needHelp")}
        </Link>
      </div>
    </div>
  );
}
