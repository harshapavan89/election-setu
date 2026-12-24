"use client";

import { useState } from "react";
import { FileUp, Info } from "lucide-react";
import { AppBar } from "@/components/layout/AppBar";
import { PageBody } from "@/components/layout/AppShell";
import { Button, Card, Field, SectionHeading, Select } from "@/components/common";
import { useLocale } from "@/context/LocaleProvider";
import { useWards } from "@/hooks/queries";
import { useLocalizedName } from "@/hooks/useLocalizedName";

const MAX_BYTES = 25 * 1024 * 1024;

export default function ImportPage() {
  const { t } = useLocale();
  const name = useLocalizedName();
  const wards = useWards();

  const [file, setFile] = useState<File | null>(null);
  const [wardNumber, setWardNumber] = useState("");
  const [error, setError] = useState<string | null>(null);

  const onPick = (picked: File | null) => {
    setError(null);
    if (!picked) {
      setFile(null);
      return;
    }
    // Client-side checks are for fast feedback only. The server re-checks the
    // type by magic bytes, because an extension proves nothing.
    if (picked.type !== "application/pdf" && !picked.name.toLowerCase().endsWith(".pdf")) {
      setError(t("importer", "errNotPdf"));
      setFile(null);
      return;
    }
    if (picked.size > MAX_BYTES) {
      setError(t("importer", "errTooBig"));
      setFile(null);
      return;
    }
    setFile(picked);
  };

  return (
    <>
      <AppBar title={t("importer", "title")} subtitle={t("importer", "subtitle")} backHref="/dashboard" />

      <PageBody className="space-y-5">
        <Card className="space-y-4 px-4 py-4">
          <Field label={t("common", "ward")}>
            {(id) => (
              <Select id={id} value={wardNumber} onChange={(e) => setWardNumber(e.target.value)}>
                <option value="">{t("importer", "newWard")}</option>
                {wards.data?.map((ward) => (
                  <option key={ward.id} value={ward.number}>
                    {ward.number} — {name(ward.name)}
                  </option>
                ))}
              </Select>
            )}
          </Field>

          <Field label={t("importer", "choose")} hint={t("importer", "maxSize")} error={error ?? undefined}>
            {(id) => (
              <label
                htmlFor={id}
                className="tap flex h-36 cursor-pointer flex-col items-center justify-center gap-2 rounded-card border border-dashed border-line bg-cream text-muted"
              >
                <FileUp size={28} />
                <span className="px-4 text-center text-[15px]">
                  {file ? file.name : t("importer", "choose")}
                </span>
                {file && (
                  <span className="text-[13px]">{(file.size / 1024 / 1024).toFixed(1)} MB</span>
                )}
                <input
                  id={id}
                  type="file"
                  accept="application/pdf"
                  className="sr-only"
                  onChange={(e) => onPick(e.target.files?.[0] ?? null)}
                />
              </label>
            )}
          </Field>
        </Card>

        <p className="flex gap-2 rounded-card bg-accent-soft px-4 py-3 text-[14px] leading-snug text-accent-dark">
          <Info size={18} className="mt-0.5 shrink-0" />
          {t("importer", "note")}
        </p>

        <Button fullWidth size="lg" disabled>
          {t("importer", "commit")}
        </Button>

        <section className="space-y-3">
          <SectionHeading>{t("importer", "review")}</SectionHeading>

          <Card className="px-4 py-4">
            <p className="text-[15px] leading-relaxed text-muted">
              {t("importer", "pipelineNote")}
            </p>
            <p className="mt-3 text-[14px] text-muted">
              {t("importer", "nothingSent")}
            </p>
          </Card>
        </section>
      </PageBody>
    </>
  );
}
