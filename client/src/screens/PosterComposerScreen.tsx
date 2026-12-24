"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ImagePlus, Info } from "lucide-react";
import { AppBar } from "@/components/layout/AppBar";
import { PageBody } from "@/components/layout/AppShell";
import { Button, Card, EmptyState, Field, Input, Skeleton, Textarea } from "@/components/common";
import { useCreatePoster, usePosterTemplates } from "@/hooks/queries";
import { useLocale } from "@/context/LocaleProvider";
import { useToast } from "@/context/ToastProvider";

export function PosterComposerScreen({ slug }: { slug: string }) {
  const { t } = useLocale();
  const { toast } = useToast();
  const router = useRouter();

  const templates = usePosterTemplates();
  const create = useCreatePoster();

  const template = templates.data?.find((item) => item.slug === slug);

  const [values, setValues] = useState<Record<string, string>>({});
  const [photoName, setPhotoName] = useState<string | null>(null);

  const onSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!template) return;
    create.mutate(
      { templateId: template.id, title: template.nameHi, inputs: values },
      {
        onSuccess: () => {
          toast("Poster request saved.", "success");
          router.push("/studio/posters");
        },
      },
    );
  };

  if (templates.isLoading) {
    return (
      <>
        <AppBar title={t("posters", "title")} backHref="/studio/posters" />
        <PageBody>
          <Skeleton className="h-64" />
        </PageBody>
      </>
    );
  }

  if (!template) {
    return (
      <>
        <AppBar title={t("posters", "title")} backHref="/studio/posters" />
        <PageBody>
          <EmptyState title={t("posters", "templateNotFound")} />
        </PageBody>
      </>
    );
  }

  return (
    <>
      <AppBar title={template.nameHi} subtitle={template.nameEn} backHref="/studio/posters" />

      <PageBody className="space-y-5">
        {/* Stated on the screen, not just in the code: the generator composes
            only what the user types. */}
        <p className="flex gap-2 rounded-card bg-accent-soft px-4 py-3 text-[14px] leading-snug text-accent-dark">
          <Info size={18} className="mt-0.5 shrink-0" />
          {t("posters", "disclaimer")}
        </p>

        <form onSubmit={onSubmit} className="space-y-4">
          <Card className="space-y-4 px-4 py-4">
            <Field label={t("posters", "chooseImage")}>
              {(id) => (
                <label
                  htmlFor={id}
                  className="tap flex h-28 cursor-pointer flex-col items-center justify-center gap-2 rounded-card border border-dashed border-line bg-cream text-muted"
                >
                  <ImagePlus size={24} />
                  <span className="text-[14px]">{photoName ?? t("posters", "chooseImage")}</span>
                  <input
                    id={id}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="sr-only"
                    onChange={(e) => setPhotoName(e.target.files?.[0]?.name ?? null)}
                  />
                </label>
              )}
            </Field>

            {template.fields.map((field) => (
              <Field key={field.name} label={field.label} required={field.required}>
                {(id) =>
                  field.type === "textarea" ? (
                    <Textarea
                      id={id}
                      required={field.required}
                      value={values[field.name] ?? ""}
                      onChange={(e) =>
                        setValues((current) => ({ ...current, [field.name]: e.target.value }))
                      }
                    />
                  ) : (
                    <Input
                      id={id}
                      type={field.type === "date" ? "date" : "text"}
                      required={field.required}
                      value={values[field.name] ?? ""}
                      onChange={(e) =>
                        setValues((current) => ({ ...current, [field.name]: e.target.value }))
                      }
                    />
                  )
                }
              </Field>
            ))}
          </Card>

          <Button type="submit" fullWidth size="lg" loading={create.isPending}>
            {t("posters", "generate")}
          </Button>

          <p className="text-center text-[13px] text-muted">
            {t("posters", "providerNote")}
          </p>
        </form>
      </PageBody>
    </>
  );
}
