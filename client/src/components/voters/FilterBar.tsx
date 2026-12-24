"use client";

import { ChevronDown, Search } from "lucide-react";
import { Button, Input, Sheet } from "@/components/common";
import { useLocale } from "@/context/LocaleProvider";
import { useMohallas, useWards } from "@/hooks/queries";
import { useLocalizedName } from "@/hooks/useLocalizedName";
import type { Gender, VoterQuery, VoterTag } from "@/types";

/**
 * The filters at the top of Voter Search, plus the "More Filter" sheet for
 * the fields that do not fit on a phone.
 *
 * The two selects are outlined boxes with the label notched into the top
 * border, matching the published app: the label stays readable once a value
 * is chosen, which a placeholder-style pill loses.
 */
export function FilterBar({
  value,
  onChange,
  moreOpen,
  setMoreOpen,
}: {
  value: VoterQuery;
  onChange: (patch: Partial<VoterQuery>) => void;
  moreOpen: boolean;
  setMoreOpen: (open: boolean) => void;
}) {
  const { t } = useLocale();
  const name = useLocalizedName();
  const wards = useWards();
  const mohallas = useMohallas(value.wardId);

  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <OutlinedSelect
          label={t("common", "ward")}
          display={
            value.wardId
              ? (wards.data?.find((w) => w.id === value.wardId)?.number ?? t("common", "all"))
              : t("common", "all")
          }
          value={value.wardId ?? ""}
          onChange={(next) =>
            onChange({ wardId: next || undefined, mohallaId: undefined, page: 1 })
          }
        >
          <option value="">{t("common", "all")}</option>
          {wards.data?.map((ward) => (
            <option key={ward.id} value={ward.id}>
              {ward.number} — {name(ward.name)}
            </option>
          ))}
        </OutlinedSelect>

        <OutlinedSelect
          label={t("common", "mohalla")}
          display={
            value.mohallaId
              ? name(
                  mohallas.data?.find((m) => m.id === value.mohallaId)?.name ??
                    t("voters", "allMohallas"),
                )
              : t("voters", "allMohallas")
          }
          value={value.mohallaId ?? ""}
          onChange={(next) => onChange({ mohallaId: next || undefined, page: 1 })}
        >
          <option value="">{t("voters", "allMohallas")}</option>
          {mohallas.data?.map((mohalla) => (
            <option key={mohalla.id} value={mohalla.id}>
              {name(mohalla.name)}
            </option>
          ))}
        </OutlinedSelect>
      </div>

      <div className="relative">
        <Search
          size={20}
          aria-hidden
          className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted"
        />
        <Input
          className="h-14 pl-12 text-[17px]"
          placeholder={t("voters", "name")}
          value={value.q ?? ""}
          onChange={(e) => onChange({ q: e.target.value, page: 1 })}
          aria-label={t("voters", "name")}
        />
      </div>

      <div className="flex gap-3">
        <Input
          className="h-14 flex-1 text-[17px]"
          placeholder={t("voters", "fatherName")}
          value={value.father ?? ""}
          onChange={(e) => onChange({ father: e.target.value, page: 1 })}
          aria-label={t("voters", "fatherName")}
        />
        <button
          type="button"
          onClick={() => setMoreOpen(true)}
          className="tap h-14 w-[86px] shrink-0 rounded-card border border-line bg-cream px-2 text-[15px] font-semibold leading-tight text-navy"
        >
          {t("voters", "moreFilter")}
        </button>
      </div>

      <Sheet
        open={moreOpen}
        onClose={() => setMoreOpen(false)}
        title={t("voters", "moreFilter")}
        footer={
          <div className="flex gap-3">
            <Button
              variant="ghost"
              fullWidth
              onClick={() => {
                onChange({ tag: "", gender: "", ageMin: undefined, ageMax: undefined, page: 1 });
                setMoreOpen(false);
              }}
            >
              {t("common", "cancel")}
            </Button>
            <Button fullWidth onClick={() => setMoreOpen(false)}>
              {t("common", "search")}
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          <fieldset>
            <legend className="mb-2 text-sm font-semibold text-navy">Tag</legend>
            <div className="grid grid-cols-2 gap-2">
              {(["", "GREEN", "RED", "YELLOW", "UNTAGGED"] as const).map((tag) => (
                <button
                  key={tag || "all"}
                  type="button"
                  onClick={() => onChange({ tag: tag as VoterTag | "", page: 1 })}
                  className={`tap rounded-card border px-3 py-2.5 text-[15px] font-semibold ${
                    (value.tag ?? "") === tag
                      ? "border-navy bg-navy text-white"
                      : "border-line bg-cream text-navy"
                  }`}
                >
                  {tag ? t("tags", `short${tag}` as "shortGREEN") : t("common", "all")}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="mb-2 text-sm font-semibold text-navy">{t("voters", "gender")}</legend>
            <div className="grid grid-cols-3 gap-2">
              {(["", "MALE", "FEMALE"] as const).map((gender) => (
                <button
                  key={gender || "all"}
                  type="button"
                  onClick={() => onChange({ gender: gender as Gender | "", page: 1 })}
                  className={`tap rounded-card border px-3 py-2.5 text-[15px] font-semibold ${
                    (value.gender ?? "") === gender
                      ? "border-navy bg-navy text-white"
                      : "border-line bg-cream text-navy"
                  }`}
                >
                  {gender === "MALE"
                    ? t("common", "male")
                    : gender === "FEMALE"
                      ? t("common", "female")
                      : t("common", "all")}
                </button>
              ))}
            </div>
          </fieldset>

          <div className="flex gap-3">
            <Input
              type="number"
              inputMode="numeric"
              placeholder="Min age"
              value={value.ageMin ?? ""}
              onChange={(e) =>
                onChange({ ageMin: e.target.value ? Number(e.target.value) : undefined, page: 1 })
              }
              aria-label="Minimum age"
            />
            <Input
              type="number"
              inputMode="numeric"
              placeholder="Max age"
              value={value.ageMax ?? ""}
              onChange={(e) =>
                onChange({ ageMax: e.target.value ? Number(e.target.value) : undefined, page: 1 })
              }
              aria-label="Maximum age"
            />
          </div>
        </div>
      </Sheet>
    </div>
  );
}

/**
 * A native `<select>` under a visible, bold value, with the label notched
 * into the top border. The real control is kept full-size and transparent on
 * top so the phone's own picker opens and keyboard focus still works.
 */
function OutlinedSelect({
  label,
  display,
  value,
  onChange,
  children,
}: {
  label: string;
  display: string;
  value: string;
  onChange: (value: string) => void;
  children: React.ReactNode;
}) {
  return (
    <div className="relative">
      <span className="absolute -top-2 left-3 z-10 bg-cream px-1.5 text-[12px] font-semibold text-muted">
        {label}
      </span>
      <div className="flex h-14 w-full items-center justify-between gap-2 rounded-card border-2 border-line bg-cream px-4">
        <span className="truncate text-[17px] font-bold text-navy">{display}</span>
        <ChevronDown size={20} className="shrink-0 text-navy-500" aria-hidden />
      </div>
      <select
        aria-label={label}
        className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        {children}
      </select>
    </div>
  );
}
