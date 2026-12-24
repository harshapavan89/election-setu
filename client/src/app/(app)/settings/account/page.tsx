"use client";

import { useState } from "react";
import { AppBar } from "@/components/layout/AppBar";
import { PageBody } from "@/components/layout/AppShell";
import { Button, Card, Field, Input } from "@/components/common";
import { useAuth } from "@/context/AuthProvider";
import { useLocale } from "@/context/LocaleProvider";
import { useToast } from "@/context/ToastProvider";
import { settingsService } from "@/services/settings.service";

export default function AccountPage() {
  const { t } = useLocale();
  const { session, refresh } = useAuth();
  const { toast } = useToast();

  const [fullName, setFullName] = useState(session?.user.fullName ?? "");
  const [email, setEmail] = useState(session?.user.email ?? "");
  const [busy, setBusy] = useState(false);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    try {
      await settingsService.updateProfile({ fullName, email });
      await refresh();
      toast(t("common", "save"), "success");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <AppBar
        title={t("settings", "myAccount")}
        subtitle={t("settings", "myAccountSub")}
        backHref="/settings"
      />

      <PageBody>
        <form onSubmit={submit} className="space-y-4">
          <Card className="space-y-4 px-4 py-4">
            <Field label={t("common", "name")} required>
              {(id) => (
                <Input id={id} value={fullName} onChange={(e) => setFullName(e.target.value)} required />
              )}
            </Field>

            <Field label={t("common", "email")}>
              {(id) => (
                <Input id={id} type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
              )}
            </Field>

            {/* The mobile number is the login identity, so it is shown but not
                editable here — changing it needs OTP verification. */}
            <Field label={t("common", "mobile")} hint={t("settings", "mobileLocked")}>
              {(id) => <Input id={id} value={session?.user.mobile ?? ""} readOnly disabled />}
            </Field>
          </Card>

          <Button type="submit" fullWidth size="lg" loading={busy}>
            {t("common", "save")}
          </Button>
        </form>
      </PageBody>
    </>
  );
}
