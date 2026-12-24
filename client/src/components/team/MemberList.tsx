"use client";

import { useState } from "react";
import { UserPlus } from "lucide-react";
import {
  Button,
  Card,
  EmptyState,
  Field,
  Input,
  Select,
  Sheet,
  SkeletonList,
  Switch,
} from "@/components/common";
import { useCreateMember, useRevokeMember, useTeamMembers, useWards } from "@/hooks/queries";
import { useLocale } from "@/context/LocaleProvider";
import { useToast } from "@/context/ToastProvider";
import { maskMobile } from "@/lib/format";
import type { UserStatus } from "@/types";
import { useLocalizedName } from "@/hooks/useLocalizedName";

const STATUS_STYLE: Record<UserStatus, string> = {
  ACTIVE: "bg-green-soft text-green",
  INVITED: "bg-yellow-soft text-yellow",
  SUSPENDED: "bg-grey-soft text-muted",
  REVOKED: "bg-red-soft text-red",
};

/** Shared by the Sub-IDs and Managers screens — the two differ only by role. */
export function MemberList({ role }: { role: "SUB_ID" | "MANAGER" }) {
  const { t } = useLocale();
  const name = useLocalizedName();
  const { toast } = useToast();

  const members = useTeamMembers(role);
  const wards = useWards();
  const create = useCreateMember();
  const revoke = useRevokeMember();

  const [open, setOpen] = useState(false);
  const [fullName, setFullName] = useState("");
  const [mobile, setMobile] = useState("");
  const [wardId, setWardId] = useState("");
  const [duty, setDuty] = useState("");
  const [canTag, setCanTag] = useState(true);
  const [canViewMobile, setCanViewMobile] = useState(false);

  const submit = () => {
    create.mutate(
      {
        fullName,
        mobile,
        role,
        wardIds: wardId ? [wardId] : [],
        mohallaIds: [],
        duty: duty || undefined,
        permissions: { "voters.tag": canTag, "voters.viewMobile": canViewMobile },
      },
      {
        onSuccess: () => {
          toast(t("team", "mpinNote"), "success");
          setOpen(false);
          setFullName("");
          setMobile("");
          setDuty("");
        },
      },
    );
  };

  return (
    <>
      <Button fullWidth size="lg" onClick={() => setOpen(true)}>
        <UserPlus size={18} />
        {role === "MANAGER" ? t("team", "addManager") : t("team", "addSubId")}
      </Button>

      {members.isLoading ? (
        <SkeletonList rows={2} />
      ) : members.data && members.data.length > 0 ? (
        <ul className="space-y-3">
          {members.data.map((member) => (
            <li key={member.id}>
              <Card className="space-y-3 px-4 py-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-[18px] font-bold text-navy">{member.fullName}</p>
                    {/* The number is masked in the list: a team roster is not
                        a reason to display full contact details. */}
                    <p className="text-[15px] text-muted">{maskMobile(member.mobile)}</p>
                  </div>
                  <span
                    className={`shrink-0 rounded-pill px-3 py-1.5 text-[13px] font-semibold ${STATUS_STYLE[member.status]}`}
                  >
                    {t("team", `status${member.status}` as "statusACTIVE")}
                  </span>
                </div>

                <div className="flex flex-wrap gap-2">
                  {member.wards.map((ward) => (
                    <span
                      key={ward.id}
                      className="rounded-pill bg-subtle px-3 py-1 text-[13px] font-semibold text-navy"
                    >
                      {t("common", "ward")} {ward.number}
                    </span>
                  ))}
                  {member.mohallas.map((mohalla) => (
                    <span
                      key={mohalla.id}
                      className="rounded-pill bg-subtle px-3 py-1 text-[13px] text-muted"
                    >
                      {name(mohalla.name)}
                    </span>
                  ))}
                </div>

                {member.duty && (
                  <p className="text-[15px] text-navy">
                    <span className="text-muted">{t("team", "duty")}: </span>
                    {member.duty}
                  </p>
                )}

                {member.status !== "REVOKED" && (
                  <Button
                    variant="ghost"
                    size="sm"
                    loading={revoke.isPending}
                    onClick={() =>
                      revoke.mutate(member.id, {
                        onSuccess: () => toast(t("team", "revokeAccess"), "info"),
                      })
                    }
                  >
                    {t("team", "revokeAccess")}
                  </Button>
                )}
              </Card>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState title={t("team", "emptyMembers")} />
      )}

      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title={role === "MANAGER" ? t("team", "addManager") : t("team", "addSubId")}
        footer={
          <Button
            fullWidth
            size="lg"
            loading={create.isPending}
            disabled={!fullName.trim() || !/^[6-9]\d{9}$/.test(mobile)}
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

          <Field label={t("common", "mobile")} hint={t("team", "mpinNote")} required>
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

          <Field label={t("team", "assignWard")}>
            {(id) => (
              <Select id={id} value={wardId} onChange={(e) => setWardId(e.target.value)}>
                <option value="">{t("common", "none")}</option>
                {wards.data?.map((ward) => (
                  <option key={ward.id} value={ward.id}>
                    {ward.number} — {name(ward.name)}
                  </option>
                ))}
              </Select>
            )}
          </Field>

          <Field label={t("team", "duty")}>
            {(id) => <Input id={id} value={duty} onChange={(e) => setDuty(e.target.value)} />}
          </Field>

          <fieldset className="space-y-3 rounded-card bg-cream px-4 py-3">
            <legend className="text-sm font-semibold text-navy">{t("team", "permissions")}</legend>

            <div className="flex items-center justify-between gap-3">
              <span className="text-[15px] text-navy">{t("team", "permTag")}</span>
              <Switch checked={canTag} onChange={setCanTag} label="Allow tagging" />
            </div>

            <div className="flex items-center justify-between gap-3">
              <span className="text-[15px] text-navy">{t("team", "permMobile")}</span>
              <Switch
                checked={canViewMobile}
                onChange={setCanViewMobile}
                label="Allow viewing mobile numbers"
              />
            </div>
          </fieldset>
        </div>
      </Sheet>
    </>
  );
}
