"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Field, Input, Select } from "@/components/common";
import { AuthError, AuthShell } from "@/components/auth/AuthShell";
import { useAuth } from "@/context/AuthProvider";
import { useLocale } from "@/context/LocaleProvider";
import { authService, type SignupDraft } from "@/services/auth.service";
import { OTHER, states } from "@/services/mock/geography";
import { DEMO_OTP } from "@/services/mock/accounts";
import { USE_MOCKS } from "@/services/apiClient";

type Post = "SARPANCH" | "WARD_MEMBER" | "MPTC" | "ZPTC";

const POSTS: { value: Post; labelKey: "postSarpanch" | "postWardMember" | "postMptc" | "postZptc" }[] = [
  { value: "SARPANCH", labelKey: "postSarpanch" },
  { value: "WARD_MEMBER", labelKey: "postWardMember" },
  { value: "MPTC", labelKey: "postMptc" },
  { value: "ZPTC", labelKey: "postZptc" },
];

/** Which step-2 fields a post needs. Taken from the app's own help screen. */
function fieldsFor(post: Post) {
  return {
    mandal: post === "SARPANCH" || post === "WARD_MEMBER" || post === "MPTC",
    village: post === "SARPANCH" || post === "WARD_MEMBER",
    totalWards: post === "SARPANCH" || post === "WARD_MEMBER",
    ownWard: post === "WARD_MEMBER",
    constituencyNo: post === "MPTC" || post === "ZPTC",
  };
}

export default function SignupPage() {
  const router = useRouter();
  const { adopt } = useAuth();
  const { t } = useLocale();

  const [step, setStep] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Step 1
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [mobile, setMobile] = useState("");
  const [post, setPost] = useState<Post>("SARPANCH");

  // Step 2
  const [stateName, setStateName] = useState("");
  const [district, setDistrict] = useState("");
  const [mandal, setMandal] = useState("");
  const [village, setVillage] = useState("");
  const [villageOther, setVillageOther] = useState("");
  const [totalWards, setTotalWards] = useState("");
  const [ownWard, setOwnWard] = useState("");
  const [constituencyNo, setConstituencyNo] = useState("");

  // Step 3
  const [otp, setOtp] = useState("");
  const [mpin, setMpin] = useState("");
  const [confirm, setConfirm] = useState("");
  const [accepted, setAccepted] = useState(false);

  const need = fieldsFor(post);

  const districts = useMemo(
    () => states.find((s) => s.name === stateName)?.districts ?? [],
    [stateName],
  );
  const mandals = useMemo(
    () => districts.find((d) => d.name === district)?.mandals ?? [],
    [districts, district],
  );
  const villages = useMemo(
    () => mandals.find((m) => m.name === mandal)?.villages ?? [],
    [mandals, mandal],
  );
  const constituencies = useMemo(
    () => districts.find((d) => d.name === district)?.constituencies ?? [],
    [districts, district],
  );

  const submitStep1 = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    if (!/^[6-9]\d{9}$/.test(mobile)) {
      setError("Enter a valid 10-digit mobile number.");
      return;
    }
    setStep(2);
  };

  const submitStep2 = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const draft: SignupDraft = {
        fullName,
        email,
        mobile,
        post,
        state: stateName,
        district,
        ...(need.mandal ? { mandal } : {}),
        ...(need.village ? { village: village === OTHER ? villageOther : village } : {}),
        ...(need.totalWards ? { totalWards } : {}),
        ...(need.ownWard ? { ownWard } : {}),
        ...(need.constituencyNo ? { constituencyNo } : {}),
      };
      await authService.signup(draft);
      await authService.requestOtp(mobile);
      setStep(3);
    } catch (err) {
      setError(err instanceof Error ? err.message : "We could not create that account.");
    } finally {
      setBusy(false);
    }
  };

  const submitStep3 = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    if (mpin !== confirm) {
      setError(t("authflow", "mpinMismatch"));
      return;
    }
    if (!accepted) {
      setError(t("authflow", "mustAccept"));
      return;
    }
    setBusy(true);
    try {
      adopt(await authService.completeSignup(mobile, otp, mpin));
      router.replace("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "We could not finish that sign-up.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell
      title={t("authflow", "signupTitle")}
      subtitle={t("authflow", "step", { n: String(step), total: "3" })}
      onBack={() => (step === 1 ? router.push("/login/admin") : setStep(step - 1))}
    >
      {step === 1 && (
        <form onSubmit={submitStep1} className="space-y-4" noValidate>
          <Field label={t("authflow", "fullName")} required>
            {(id) => (
              <Input id={id} value={fullName} onChange={(e) => setFullName(e.target.value)} required />
            )}
          </Field>

          <Field label={t("authflow", "email")} required>
            {(id) => (
              <Input
                id={id}
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            )}
          </Field>

          <Field label={t("authflow", "mobileNumber")} required>
            {(id) => (
              <Input
                id={id}
                type="tel"
                inputMode="numeric"
                maxLength={10}
                value={mobile}
                onChange={(e) => setMobile(e.target.value.replace(/\D/g, ""))}
                required
              />
            )}
          </Field>

          <Field label={t("authflow", "post")} required>
            {(id) => (
              <Select id={id} value={post} onChange={(e) => setPost(e.target.value as Post)}>
                {POSTS.map((p) => (
                  <option key={p.value} value={p.value}>
                    {t("authflow", p.labelKey)}
                  </option>
                ))}
              </Select>
            )}
          </Field>

          <AuthError>{error}</AuthError>

          <Button type="submit" fullWidth size="lg">
            {t("authflow", "continue")}
          </Button>
        </form>
      )}

      {step === 2 && (
        <form onSubmit={submitStep2} className="space-y-4" noValidate>
          <Field label={t("authflow", "state")} required>
            {(id) => (
              <Select
                id={id}
                value={stateName}
                onChange={(e) => {
                  setStateName(e.target.value);
                  setDistrict("");
                  setMandal("");
                  setVillage("");
                  setConstituencyNo("");
                }}
                required
              >
                <option value="">—</option>
                {states.map((s) => (
                  <option key={s.name} value={s.name}>
                    {s.name}
                  </option>
                ))}
              </Select>
            )}
          </Field>

          <Field label={t("authflow", "district")} required>
            {(id) => (
              <Select
                id={id}
                value={district}
                onChange={(e) => {
                  setDistrict(e.target.value);
                  setMandal("");
                  setVillage("");
                  setConstituencyNo("");
                }}
                disabled={!stateName}
                required
              >
                <option value="">—</option>
                {districts.map((d) => (
                  <option key={d.name} value={d.name}>
                    {d.name}
                  </option>
                ))}
              </Select>
            )}
          </Field>

          {need.mandal && (
            <Field label={t("authflow", "mandal")} required>
              {(id) => (
                <Select
                  id={id}
                  value={mandal}
                  onChange={(e) => {
                    setMandal(e.target.value);
                    setVillage("");
                  }}
                  disabled={!district}
                  required
                >
                  <option value="">—</option>
                  {mandals.map((m) => (
                    <option key={m.name} value={m.name}>
                      {m.name}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
          )}

          {need.village && (
            <>
              <Field label={t("authflow", "village")} required>
                {(id) => (
                  <Select
                    id={id}
                    value={village}
                    onChange={(e) => setVillage(e.target.value)}
                    disabled={!mandal}
                    required
                  >
                    <option value="">—</option>
                    {villages.map((v) => (
                      <option key={v} value={v}>
                        {v}
                      </option>
                    ))}
                    <option value={OTHER}>{t("authflow", "villageMissing")}</option>
                  </Select>
                )}
              </Field>

              {village === OTHER && (
                <Field label={t("authflow", "typeVillage")} required>
                  {(id) => (
                    <Input
                      id={id}
                      value={villageOther}
                      onChange={(e) => setVillageOther(e.target.value)}
                      required
                    />
                  )}
                </Field>
              )}
            </>
          )}

          {need.totalWards && (
            <Field label={t("authflow", "totalWards")} hint={t("authflow", "wardsLocked")} required>
              {(id) => (
                <Input
                  id={id}
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={200}
                  value={totalWards}
                  onChange={(e) => setTotalWards(e.target.value)}
                  required
                />
              )}
            </Field>
          )}

          {need.ownWard && (
            <Field label={t("authflow", "ownWard")} required>
              {(id) => (
                <Input
                  id={id}
                  type="number"
                  inputMode="numeric"
                  min={1}
                  value={ownWard}
                  onChange={(e) => setOwnWard(e.target.value)}
                  required
                />
              )}
            </Field>
          )}

          {need.constituencyNo && (
            <Field label={t("authflow", "constituencyNo")} required>
              {(id) => (
                <Select
                  id={id}
                  value={constituencyNo}
                  onChange={(e) => setConstituencyNo(e.target.value)}
                  disabled={!district}
                  required
                >
                  <option value="">—</option>
                  {constituencies.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                  <option value={OTHER}>{t("authflow", "constituencyMissing")}</option>
                </Select>
              )}
            </Field>
          )}

          <AuthError>{error}</AuthError>

          <Button type="submit" fullWidth size="lg" loading={busy}>
            {t("authflow", "continue")}
          </Button>
        </form>
      )}

      {step === 3 && (
        <form onSubmit={submitStep3} className="space-y-4" noValidate>
          <Field label={t("authflow", "otpTitle")} hint={t("authflow", "otpSentTo", { mobile })} required>
            {(id) => (
              <Input
                id={id}
                type="tel"
                inputMode="numeric"
                maxLength={6}
                className="text-center text-xl tracking-[0.4em]"
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                required
                autoFocus
              />
            )}
          </Field>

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

          <label className="flex items-start gap-2.5 text-sm text-navy">
            <input
              type="checkbox"
              checked={accepted}
              onChange={(e) => setAccepted(e.target.checked)}
              className="mt-0.5 size-5 shrink-0 accent-navy"
            />
            <span>{t("authflow", "acceptTerms")}</span>
          </label>

          <AuthError>{error}</AuthError>

          <Button type="submit" fullWidth size="lg" loading={busy}>
            {t("authflow", "createAccount")}
          </Button>

          {USE_MOCKS && (
            <p className="text-center text-xs text-muted">
              {t("authflow", "otpDemo", { otp: DEMO_OTP })}
            </p>
          )}
        </form>
      )}
    </AuthShell>
  );
}
