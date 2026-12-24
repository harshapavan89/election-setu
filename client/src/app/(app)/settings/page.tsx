"use client";

import { useState } from "react";
import {
  Bell,
  Fingerprint,
  Languages,
  Lock,
  Mail,
  RefreshCw,
  User,
  Users,
  Vote,
} from "lucide-react";
import { AppBar } from "@/components/layout/AppBar";
import { PageBody } from "@/components/layout/AppShell";
import {
  Button,
  LanguageSheet,
  ListRow,
  Sheet,
  Switch,
} from "@/components/common";
import { useLocale } from "@/context/LocaleProvider";
import { useAuth } from "@/context/AuthProvider";
import { useToast } from "@/context/ToastProvider";
import { useSyncNow } from "@/hooks/queries";
import { LOCALES } from "@/i18n";

export default function SettingsPage() {
  const { t, locale, setLocale } = useLocale();
  const { session, logout } = useAuth();
  const { toast } = useToast();
  const sync = useSyncNow();

  const [languageOpen, setLanguageOpen] = useState(false);
  const [biometric, setBiometric] = useState(session?.user.biometricEnabled ?? false);
  const [notifications, setNotifications] = useState(session?.user.notificationsEnabled ?? true);

  // WebAuthn is the mechanism behind the biometric toggle; where the browser
  // has no platform authenticator the control is disabled rather than shown
  // as something that will work.
  const biometricSupported =
    typeof window !== "undefined" && typeof window.PublicKeyCredential !== "undefined";

  return (
    <>
      <AppBar title={t("settings", "title")} subtitle={t("settings", "subtitle")} backHref="/dashboard" />

      <PageBody className="space-y-5">
        <section className="space-y-3">
          <h2 className="text-[20px] font-extrabold tracking-wide text-navy">
            {t("settings", "accountSection")}
          </h2>

          <ListRow
            icon={User}
            iconClassName="bg-navy"
            title={t("settings", "myAccount")}
            subtitle={t("settings", "myAccountSub")}
            href="/settings/account"
          />

          <ListRow
            icon={Lock}
            iconClassName="bg-accent-dark"
            title={t("settings", "subscription")}
            subtitle={t("settings", "subscriptionSub")}
            href="/settings/subscription"
          />

          <ListRow
            icon={Users}
            iconClassName="bg-navy"
            title={t("settings", "team")}
            subtitle={t("settings", "teamSub")}
            href="/team/sub-ids"
          />

          <ListRow
            icon={Mail}
            iconClassName="bg-red"
            title={t("settings", "queries")}
            subtitle={t("settings", "queriesSub")}
            href="/team/queries"
          />

          <ListRow
            icon={RefreshCw}
            iconClassName="bg-navy-500"
            title={t("settings", "sync")}
            subtitle={t("settings", "syncSub")}
            onClick={() =>
              sync.mutate(undefined, {
                onSuccess: () => toast(t("settings", "syncDone"), "success"),
              })
            }
            trailing={
              sync.isPending ? (
                <RefreshCw size={20} className="animate-spin text-navy-500" />
              ) : undefined
            }
          />

          <ListRow
            icon={Fingerprint}
            iconClassName="bg-accent-dark"
            title={t("settings", "biometric")}
            subtitle={
              biometricSupported && biometric
                ? t("settings", "biometricOn")
                : t("settings", "biometricOff")
            }
            trailing={
              <Switch
                checked={biometricSupported && biometric}
                disabled={!biometricSupported}
                onChange={setBiometric}
                label={t("settings", "biometric")}
              />
            }
          />

          <ListRow
            icon={Languages}
            iconClassName="bg-navy-500"
            title={t("settings", "language")}
            subtitle={LOCALES.find((item) => item.code === locale)?.native ?? "English"}
            onClick={() => setLanguageOpen(true)}
          />

          <ListRow
            icon={Bell}
            iconClassName="bg-navy-500"
            title={t("settings", "notifications")}
            subtitle={t("settings", "notificationsSub")}
            trailing={
              <Switch
                checked={notifications}
                onChange={setNotifications}
                label={t("settings", "notifications")}
              />
            }
          />
        </section>

        <section className="space-y-3">
          <h2 className="text-[20px] font-extrabold tracking-wide text-navy">
            {t("settings", "electionSection")}
          </h2>

          <ListRow
            icon={Vote}
            iconClassName="bg-red"
            title={t("settings", "booths")}
            subtitle={t("settings", "boothsSub")}
            href="/settings/booths"
          />
        </section>

        <Button variant="ghost" fullWidth onClick={() => void logout()}>
          {t("settings", "logout")}
        </Button>
      </PageBody>

      <LanguageSheet open={languageOpen} onClose={() => setLanguageOpen(false)} />
    </>
  );
}
