"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button, Field, Input } from "@/components/common";
import { AuthBrand, AuthError, AuthShell } from "@/components/auth/AuthShell";
import { useAuth } from "@/context/AuthProvider";
import { useLocale } from "@/context/LocaleProvider";
import { authService } from "@/services/auth.service";
import { DEMO_OTP } from "@/services/mock/accounts";
import { USE_MOCKS } from "@/services/apiClient";

/**
 * The OTP, and — when the account has no MPIN yet — choosing one, on the
 * same screen. The published app's help text describes these as one step:
 * "enter the OTP, then choose your own MPIN".
 */
function OtpForm() {
  const router = useRouter();
  const params = useSearchParams();
  const { adopt } = useAuth();
  const { t } = useLocale();

  const mobile = params.get("mobile") ?? "";
  const [otp, setOtp] = useState("");
  const [stage, setStage] = useState<"otp" | "mpin">("otp");
  const [mpin, setMpin] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const verify = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setBusy(true);
    try {
      // Choosing an MPIN follows the OTP either way: for a new account it is
      // the first one, and for "forgot my MPIN" it replaces the old one.
      await authService.verifyOtp(mobile, otp);
      setStage("mpin");
    } catch (err) {
      setError(err instanceof Error ? err.message : t("auth", "signInFailed"));
    } finally {
      setBusy(false);
    }
  };

  const save = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    if (mpin !== confirm) {
      setError(t("authflow", "mpinMismatch"));
      return;
    }
    setBusy(true);
    try {
      adopt(await authService.setMpin(mobile, mpin));
      router.replace("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : t("auth", "signInFailed"));
    } finally {
      setBusy(false);
    }
  };

  if (stage === "mpin") {
    return (
      <AuthShell title={t("authflow", "chooseMpin")} onBack={() => setStage("otp")}>
        <AuthBrand className="mb-8 mt-4" tag={t("authflow", "mpinFor", { mobile })} />

        <form onSubmit={save} className="space-y-4" noValidate>
          <Field label={t("authflow", "chooseMpin")} hint={t("authflow", "chooseMpinHint")} required>
            {(id) => (
              <Input
                id={id}
                type="password"
                inputMode="numeric"
                maxLength={6}
                className="text-center text-xl tracking-[0.5em]"
                value={mpin}
                onChange={(e) => setMpin(e.target.value.replace(/\D/g, ""))}
                required
                autoFocus
              />
            )}
          </Field>

          <Field label={t("authflow", "confirmMpin")} required>
            {(id) => (
              <Input
                id={id}
                type="password"
                inputMode="numeric"
                maxLength={6}
                className="text-center text-xl tracking-[0.5em]"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value.replace(/\D/g, ""))}
                required
              />
            )}
          </Field>

          <AuthError>{error}</AuthError>

          <Button type="submit" fullWidth size="lg" loading={busy}>
            {t("authflow", "save")}
          </Button>
        </form>
      </AuthShell>
    );
  }

  return (
    <AuthShell title={t("authflow", "otpTitle")}>
      <AuthBrand className="mb-8 mt-4" tag={t("authflow", "otpSentTo", { mobile })} />

      <form onSubmit={verify} className="space-y-4" noValidate>
        <Field>
          {(id) => (
            <Input
              id={id}
              name="otp"
              type="tel"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              placeholder="••••••"
              className="text-center text-xl tracking-[0.4em]"
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
              required
              autoFocus
            />
          )}
        </Field>

        <AuthError>{error}</AuthError>

        <Button type="submit" fullWidth size="lg" loading={busy}>
          {t("authflow", "verify")}
        </Button>
      </form>

      <button
        type="button"
        onClick={() => void authService.requestOtp(mobile)}
        className="tap mt-5 w-full text-center text-sm font-semibold text-navy underline"
      >
        {t("authflow", "otpResend")}
      </button>

      {USE_MOCKS && (
        <p className="mt-6 text-center text-xs text-muted">
          {t("authflow", "otpDemo", { otp: DEMO_OTP })}
        </p>
      )}
    </AuthShell>
  );
}

export default function OtpPage() {
  return (
    <Suspense fallback={null}>
      <OtpForm />
    </Suspense>
  );
}
