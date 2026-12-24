"use client";

import { useState } from "react";
import { FileText } from "lucide-react";
import { AppBar } from "@/components/layout/AppBar";
import { PageBody } from "@/components/layout/AppShell";
import {
  Button,
  Card,
  EmptyState,
  Field,
  Input,
  SectionHeading,
  Select,
  SkeletonList,
} from "@/components/common";
import { useCreateSlipBatch, useSlipBatches, useWards } from "@/hooks/queries";
import { useLocale } from "@/context/LocaleProvider";
import { useToast } from "@/context/ToastProvider";
import { formatCount, formatDate } from "@/lib/format";
import { useLocalizedName } from "@/hooks/useLocalizedName";

export default function VoterSlipsPage() {
  const { t, locale } = useLocale();
  const rollName = useLocalizedName();
  const { toast } = useToast();

  const wards = useWards();
  const batches = useSlipBatches();
  const create = useCreateSlipBatch();

  const [name, setName] = useState("");
  const [wardId, setWardId] = useState("");
  const [candidateName, setCandidateName] = useState("");
  const [partyName, setPartyName] = useState("");
  const [slogan, setSlogan] = useState("");

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    create.mutate(
      { name, wardId: wardId || null, candidateName, partyName, slogan },
      {
        onSuccess: (batch) => {
          toast(`${formatCount(batch.slipCount, locale)} ${t("common", "voters")}`, "success");
          setName("");
        },
      },
    );
  };

  return (
    <>
      <AppBar title={t("slips", "title")} subtitle={t("slips", "subtitle")} backHref="/studio" />

      <PageBody className="space-y-5">
        <form onSubmit={submit} className="space-y-4">
          <Card className="space-y-4 px-4 py-4">
            <Field label={t("slips", "batchName")} required>
              {(id) => (
                <Input id={id} value={name} onChange={(e) => setName(e.target.value)} required />
              )}
            </Field>

            <Field label={t("common", "ward")}>
              {(id) => (
                <Select id={id} value={wardId} onChange={(e) => setWardId(e.target.value)}>
                  <option value="">{t("common", "all")}</option>
                  {wards.data?.map((ward) => (
                    <option key={ward.id} value={ward.id}>
                      {ward.number} — {rollName(ward.name)}
                    </option>
                  ))}
                </Select>
              )}
            </Field>

            <Field label={t("slips", "candidateName")}>
              {(id) => (
                <Input
                  id={id}
                  value={candidateName}
                  onChange={(e) => setCandidateName(e.target.value)}
                />
              )}
            </Field>

            <Field label={t("slips", "partyName")}>
              {(id) => (
                <Input id={id} value={partyName} onChange={(e) => setPartyName(e.target.value)} />
              )}
            </Field>

            <Field label={t("slips", "slogan")}>
              {(id) => (
                <Input id={id} value={slogan} onChange={(e) => setSlogan(e.target.value)} maxLength={200} />
              )}
            </Field>
          </Card>

          <Button type="submit" fullWidth size="lg" loading={create.isPending} disabled={!name.trim()}>
            {t("slips", "generate")}
          </Button>
        </form>

        <section className="space-y-3">
          <SectionHeading>{t("slips", "batches")}</SectionHeading>

          {batches.isLoading ? (
            <SkeletonList rows={1} />
          ) : batches.data && batches.data.length > 0 ? (
            <ul className="space-y-3">
              {batches.data.map((batch) => (
                <li key={batch.id}>
                  <Card className="flex items-center gap-3 px-4 py-3.5">
                    <span className="grid size-11 shrink-0 place-items-center rounded-full bg-navy text-white">
                      <FileText size={20} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[16px] font-bold text-navy">
                        {batch.name}
                      </span>
                      <span className="block text-[14px] text-muted">
                        {formatCount(batch.slipCount, locale)} · {formatDate(batch.createdAt, locale)}
                      </span>
                    </span>
                    <span className="shrink-0 rounded-pill bg-subtle px-3 py-1 text-[13px] font-semibold text-muted">
                      {batch.status}
                    </span>
                  </Card>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title={t("slips", "emptyBatches")} />
          )}
        </section>
      </PageBody>
    </>
  );
}
