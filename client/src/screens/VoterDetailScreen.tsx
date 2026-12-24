"use client";

import { useEffect, useState } from "react";
import { AppBar } from "@/components/layout/AppBar";
import { PageBody } from "@/components/layout/AppShell";
import {
  Button,
  Card,
  EmptyState,
  Field,
  SectionHeading,
  Skeleton,
  StatusPill,
  Textarea,
} from "@/components/common";
import { useSetVoterNote, useSetVoterTag, useVoter } from "@/hooks/queries";
import { useLocalizedName } from "@/hooks/useLocalizedName";
import { useLocale } from "@/context/LocaleProvider";
import { useToast } from "@/context/ToastProvider";
import { useAuth } from "@/context/AuthProvider";
import { cn } from "@/lib/cn";
import type { VoterTag } from "@/types";

const TAGS: VoterTag[] = ["GREEN", "RED", "YELLOW", "UNTAGGED"];

export function VoterDetailScreen({ id }: { id: string }) {
  const { t } = useLocale();
  const name = useLocalizedName();
  const { toast } = useToast();
  const { can } = useAuth();

  const voter = useVoter(id);
  const setTag = useSetVoterTag();
  const setNote = useSetVoterNote();

  const [note, setNoteDraft] = useState("");
  useEffect(() => setNoteDraft(voter.data?.note ?? ""), [voter.data?.note]);

  return (
    <>
      <AppBar title={t("voters", "detailTitle")} backHref="/voters" />

      <PageBody className="space-y-5">
        {voter.isLoading ? (
          <Skeleton className="h-40" />
        ) : !voter.data ? (
          <EmptyState title={t("voters", "empty")} />
        ) : (
          <>
            <Card className="space-y-3 px-5 py-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h1 className="text-[26px] font-extrabold leading-tight text-navy">
                    {name(voter.data.name)}
                  </h1>
                  <p className="mt-0.5 text-[16px] text-muted">
                    {voter.data.relationType === "HUSBAND"
                      ? t("voters", "relHusband")
                      : t("voters", "relFather")}{" "}
                    {name(voter.data.relationName)} · {t("voters", "serial")}{" "}
                    {voter.data.serialNo}
                  </p>
                  {/* The roll a worker is holding is printed in its own
                      script, so the original stays on screen to match
                      against whenever the rendering differs. */}
                  {name(voter.data.name) !== voter.data.name && (
                    <p className="mt-1 text-[14px] text-muted/80">
                      {t("voters", "rollName")}: {voter.data.name}
                    </p>
                  )}
                </div>
                <StatusPill
                  tag={voter.data.tag}
                  label={t("tags", `short${voter.data.tag}` as "shortGREEN")}
                />
              </div>

              <dl className="grid grid-cols-2 gap-x-4 gap-y-3 border-t border-line pt-4 text-[15px]">
                <div>
                  <dt className="text-muted">{t("common", "ward")}</dt>
                  <dd className="font-semibold text-navy">{voter.data.ward.number}</dd>
                </div>
                <div>
                  <dt className="text-muted">{t("common", "mohalla")}</dt>
                  <dd className="font-semibold text-navy">{voter.data.mohalla ? name(voter.data.mohalla.name) : "—"}</dd>
                </div>
                <div>
                  <dt className="text-muted">{t("voters", "age")}</dt>
                  <dd className="font-semibold text-navy">{voter.data.age ?? "—"}</dd>
                </div>
                <div>
                  <dt className="text-muted">{t("voters", "house")}</dt>
                  <dd className="font-semibold text-navy">{voter.data.houseNo ?? "—"}</dd>
                </div>
              </dl>

              {/* The API omits `mobile` entirely without the permission, so an
                  absent field is the signal — we never render a masked value
                  that implies we hold one. */}
              {!can("voters.viewMobile") && (
                <p className="rounded-card bg-subtle px-3 py-2 text-[13px] text-muted">
                  {t("voters", "mobileHidden")}
                </p>
              )}
            </Card>

            <section className="space-y-3">
              <SectionHeading>{t("voters", "changeTag")}</SectionHeading>
              <div className="grid grid-cols-2 gap-3">
                {TAGS.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    disabled={setTag.isPending}
                    onClick={() =>
                      setTag.mutate(
                        { id, tag },
                        { onSuccess: () => toast(t("tags", tag), "success") },
                      )
                    }
                    className={cn(
                      "tap rounded-card border px-4 py-3.5 text-left text-[15px] font-semibold transition",
                      voter.data?.tag === tag
                        ? "border-navy bg-navy text-white"
                        : "border-line bg-surface text-navy",
                      setTag.isPending && "opacity-60",
                    )}
                  >
                    {t("tags", tag)}
                  </button>
                ))}
              </div>
            </section>

            <section className="space-y-3">
              <SectionHeading>{t("voters", "note")}</SectionHeading>
              <Field>
                {(fieldId) => (
                  <Textarea
                    id={fieldId}
                    value={note}
                    maxLength={1000}
                    placeholder={t("voters", "notePlaceholder")}
                    onChange={(e) => setNoteDraft(e.target.value)}
                  />
                )}
              </Field>
              <Button
                loading={setNote.isPending}
                onClick={() =>
                  setNote.mutate(
                    { id, note },
                    { onSuccess: () => toast(t("common", "save"), "success") },
                  )
                }
              >
                {t("common", "save")}
              </Button>
            </section>
          </>
        )}
      </PageBody>
    </>
  );
}
