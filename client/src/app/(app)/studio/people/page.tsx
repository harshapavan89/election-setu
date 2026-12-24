"use client";

import { useState } from "react";
import { ShieldCheck, ShieldOff, UserPlus } from "lucide-react";
import { AppBar } from "@/components/layout/AppBar";
import { PageBody } from "@/components/layout/AppShell";
import {
  Button,
  Card,
  EmptyState,
  Field,
  Input,
  Select,
  Sheet,
  SkeletonList,
} from "@/components/common";
import { useAddPerson, usePeople, useRevokeConsent } from "@/hooks/queries";
import { useLocale } from "@/context/LocaleProvider";
import { useToast } from "@/context/ToastProvider";
import type { AdditionalPerson } from "@/types";
import type { Key } from "@/i18n";

/** The label is a translation key, not a string: the relation list has to
 *  follow the language the user picked, like every other label. */
const RELATIONS: { value: AdditionalPerson["relation"]; labelKey: Key<"people"> }[] = [
  { value: "SPOUSE", labelKey: "relSPOUSE" },
  { value: "PARENT", labelKey: "relPARENT" },
  { value: "CHILD", labelKey: "relCHILD" },
  { value: "SIBLING", labelKey: "relSIBLING" },
  { value: "SUPPORTER", labelKey: "relSUPPORTER" },
  { value: "OTHER", labelKey: "relOTHER" },
];

export default function PeoplePage() {
  const { t } = useLocale();
  const { toast } = useToast();
  const people = usePeople();
  const addPerson = useAddPerson();
  const revoke = useRevokeConsent();

  const [open, setOpen] = useState(false);
  const [fullName, setFullName] = useState("");
  const [relation, setRelation] = useState<AdditionalPerson["relation"]>("SUPPORTER");
  const [mobile, setMobile] = useState("");
  const [consent, setConsent] = useState(false);

  const reset = () => {
    setFullName("");
    setRelation("SUPPORTER");
    setMobile("");
    setConsent(false);
  };

  const submit = () => {
    addPerson.mutate(
      { fullName, relation, mobile: mobile || undefined, consentGranted: consent },
      {
        onSuccess: () => {
          toast(t("common", "save"), "success");
          setOpen(false);
          reset();
        },
      },
    );
  };

  return (
    <>
      <AppBar title={t("people", "title")} subtitle={t("people", "subtitle")} backHref="/studio" />

      <PageBody className="space-y-4">
        <Button fullWidth size="lg" onClick={() => setOpen(true)}>
          <UserPlus size={18} />
          {t("people", "addPerson")}
        </Button>

        {people.isLoading ? (
          <SkeletonList rows={2} />
        ) : people.data && people.data.length > 0 ? (
          <ul className="space-y-3">
            {people.data.map((person) => {
              const granted = person.consent.some((c) => c.status === "GRANTED");
              return (
                <li key={person.id}>
                  <Card className="space-y-3 px-4 py-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-[18px] font-bold text-navy">
                          {person.fullName}
                        </p>
                        <p className="text-[15px] text-muted">
                          {(() => {
                            const key = RELATIONS.find((r) => r.value === person.relation)?.labelKey;
                            return key ? t("people", key) : person.relation;
                          })()}
                        </p>
                      </div>
                      <span
                        className={`inline-flex shrink-0 items-center gap-1.5 rounded-pill px-3 py-1.5 text-[13px] font-semibold ${
                          granted ? "bg-green-soft text-green" : "bg-grey-soft text-muted"
                        }`}
                      >
                        {granted ? <ShieldCheck size={15} /> : <ShieldOff size={15} />}
                        {granted ? t("people", "consentGranted") : t("people", "consentMissing")}
                      </span>
                    </div>

                    <p className="text-[15px] text-navy">
                      {person.mobile ?? (
                        <span className="text-muted">{t("people", "consentMissing")}</span>
                      )}
                    </p>

                    {granted && (
                      <Button
                        variant="ghost"
                        size="sm"
                        loading={revoke.isPending}
                        onClick={() =>
                          revoke.mutate(person.id, {
                            onSuccess: () => toast(t("people", "revoke"), "info"),
                          })
                        }
                      >
                        {t("people", "revoke")}
                      </Button>
                    )}
                  </Card>
                </li>
              );
            })}
          </ul>
        ) : (
          <EmptyState title={t("people", "empty")} />
        )}
      </PageBody>

      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title={t("people", "addPerson")}
        footer={
          <Button
            fullWidth
            size="lg"
            loading={addPerson.isPending}
            disabled={!fullName.trim()}
            onClick={submit}
          >
            {t("common", "save")}
          </Button>
        }
      >
        <div className="space-y-4">
          <Field label={t("common", "name")} required>
            {(id) => (
              <Input id={id} value={fullName} onChange={(e) => setFullName(e.target.value)} required />
            )}
          </Field>

          <Field label={t("people", "relation")}>
            {(id) => (
              <Select
                id={id}
                value={relation}
                onChange={(e) => setRelation(e.target.value as AdditionalPerson["relation"])}
              >
                {RELATIONS.map((item) => (
                  <option key={item.value} value={item.value}>
                    {t("people", item.labelKey)}
                  </option>
                ))}
              </Select>
            )}
          </Field>

          <Field
            label={t("common", "mobile")}
            hint={t("people", "mobileHint")}
          >
            {(id) => (
              <Input
                id={id}
                type="tel"
                inputMode="numeric"
                maxLength={10}
                value={mobile}
                onChange={(e) => setMobile(e.target.value.replace(/\D/g, ""))}
              />
            )}
          </Field>

          {/* Consent is an explicit, unchecked box. It is never pre-ticked,
              and the API drops contact details when it is absent. */}
          <label className="flex items-start gap-3 rounded-card bg-cream px-4 py-3">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              className="mt-1 size-5 shrink-0 accent-[#1b2a4b]"
            />
            <span className="text-[14px] leading-snug text-navy">
              {t("people", "consentExplainer")}
            </span>
          </label>
        </div>
      </Sheet>
    </>
  );
}
