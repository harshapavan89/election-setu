"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, Field, Input } from "@/components/common";
import { AuthBrand, AuthError, AuthShell } from "./AuthShell";
import { useLocale } from "@/context/LocaleProvider";
import { authService, type LoginRole } from "@/services/auth.service";
import { DEMO_OTP, demoAccounts } from "@/services/mock/accounts";
import { USE_MOCKS } from "@/services/apiClient";

/**
 * The mobile-number step, shared by the Admin and Volunteer sign-ins. They
 * differ only in the title, what an unknown number means, and whether
 * "Create account" is offered.
 */
export function MobileStep({ role }: { role: LoginRole }) {
  const router = useRouter();
  const { t } = useLocale();

  const [mobile, setMobile] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const isAdmin = role === "ADMIN";

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const { known, needsSetup } = await authService.lookupMobile(mobile, role);
      if (!known) {
        setError(t("authflow", isAdmin ? "unknownAdmin" : "unknownVolunteer"));
        return;
      }
      // An account with no MPIN yet has to go through the OTP first, which
      // is exactly what the app's own help text promises a new Volunteer.
      if (needsSetup) {
        await authService.requestOtp(mobile);
        router.push(`/login/otp/?mobile=${mobile}`);
        return;
      }
      router.push(`/login/mpin/?mobile=${mobile}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("auth", "signInFailed"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell
      title={t("authflow", isAdmin ? "adminLogin" : "volunteerLogin")}
      onBack={() => router.push("/welcome")}
    >
      <AuthBrand
        className="mb-8 mt-4"
        tag={t("authflow", isAdmin ? "admin" : "volunteerTag")}
      />

      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <Field>
          {(id) => (
            <Input
              id={id}
              name="mobile"
              type="tel"
              inputMode="numeric"
              autoComplete="username"
              maxLength={10}
              placeholder={t("authflow", "mobileNumber")}
              value={mobile}
              onChange={(e) => setMobile(e.target.value.replace(/\D/g, ""))}
              required
            />
          )}
        </Field>

        <AuthError>{error}</AuthError>

        <Button type="submit" fullWidth size="lg" loading={busy}>
          {t("authflow", "logIn")}
        </Button>

        {isAdmin && (
          <Button
            type="button"
            variant="secondary"
            fullWidth
            size="lg"
            onClick={() => router.push("/signup")}
          >
            {t("authflow", "createAccount")}
          </Button>
        )}
      </form>

      {USE_MOCKS && <DemoHint role={role} />}

      <p className="mt-6 text-center text-sm">
        <Link href="/help/login" className="font-semibold text-navy underline">
          {t("authflow", "needHelp")}
        </Link>
      </p>
    </AuthShell>
  );
}

/**
 * The demo runs with no server, so the numbers that work have to be on
 * screen. Shown only when the mock layer is on.
 */
function DemoHint({ role }: { role: LoginRole }) {
  const { t } = useLocale();
  const shown = demoAccounts.filter((a) => a.role === role);

  return (
    <div className="mt-7 rounded-card border border-line bg-surface px-4 py-3">
      <p className="mb-1.5 text-xs font-bold uppercase tracking-wide text-muted">
        {t("authflow", "demoAccounts")}
      </p>
      <ul className="space-y-1 text-[13px] text-navy">
        {shown.map((a) => (
          <li key={a.mobile}>
            {a.needsSetup
              ? t("authflow", "demoNewLine", { mobile: a.mobile, otp: DEMO_OTP })
              : t("authflow", a.kind === "admin" ? "demoSuperLine" : a.kind === "owner" ? "demoAdminLine" : a.kind === "manager" ? "demoManagerLine" : "demoSubIdLine", { mobile: a.mobile, mpin: a.mpin })}
          </li>
        ))}
      </ul>
    </div>
  );
}
