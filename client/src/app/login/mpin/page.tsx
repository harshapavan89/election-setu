"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button, Field, Input } from "@/components/common";
import { AuthBrand, AuthError, AuthShell } from "@/components/auth/AuthShell";
import { useAuth } from "@/context/AuthProvider";
import { useLocale } from "@/context/LocaleProvider";
import { authService } from "@/services/auth.service";

function MpinForm() {
  const router = useRouter();
  const params = useSearchParams();
  const { adopt } = useAuth();
  const { t } = useLocale();

  const mobile = params.get("mobile") ?? "";
  const [mpin, setMpin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setBusy(true);
    try {
      adopt(await authService.loginWithMpin(mobile, mpin));
      router.replace(params.get("next") ?? "/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : t("auth", "signInFailed"));
    } finally {
      setBusy(false);
    }
  };

  const sendOtp = async () => {
    setError(null);
    try {
      await authService.requestOtp(mobile);
      router.push(`/login/otp/?mobile=${mobile}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("auth", "signInFailed"));
    }
  };

  return (
    <AuthShell title={t("authflow", "enterMpin")}>
      <AuthBrand className="mb-8 mt-4" tag={t("authflow", "mpinFor", { mobile })} />

      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <Field>
          {(id) => (
            <Input
              id={id}
              name="mpin"
              type="password"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              placeholder="••••"
              className="text-center text-xl tracking-[0.5em]"
              value={mpin}
              onChange={(e) => setMpin(e.target.value.replace(/\D/g, ""))}
              required
              autoFocus
            />
          )}
        </Field>

        <AuthError>{error}</AuthError>

        <Button type="submit" fullWidth size="lg" loading={busy}>
          {t("authflow", "logIn")}
        </Button>
      </form>

      <button
        type="button"
        onClick={sendOtp}
        className="tap mt-6 w-full text-center text-sm font-semibold text-navy underline"
      >
        {t("authflow", "forgotMpin")}
      </button>
    </AuthShell>
  );
}

export default function MpinPage() {
  return (
    <Suspense fallback={null}>
      <MpinForm />
    </Suspense>
  );
}
