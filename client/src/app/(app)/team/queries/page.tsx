"use client";

import Link from "next/link";
import { AppBar } from "@/components/layout/AppBar";
import { PageBody } from "@/components/layout/AppShell";
import { Card, EmptyState, SkeletonList } from "@/components/common";
import { useConversations } from "@/hooks/queries";
import { useLocale } from "@/context/LocaleProvider";
import { initial } from "@/lib/format";
import { conversationHref } from "@/lib/routes";

export default function QueriesPage() {
  const { t, locale } = useLocale();
  const conversations = useConversations();

  const time = (iso: string | null) =>
    iso
      ? new Intl.DateTimeFormat(locale === "hi" ? "hi-IN" : "en-IN", {
          hour: "numeric",
          minute: "2-digit",
        }).format(new Date(iso))
      : "";

  return (
    <>
      <AppBar title={t("team", "queries")} subtitle={t("team", "queriesCard")} backHref="/team" />

      <PageBody className="space-y-3">
        {conversations.isLoading ? (
          <SkeletonList rows={3} />
        ) : conversations.data && conversations.data.length > 0 ? (
          <ul className="space-y-3">
            {conversations.data.map((conversation) => (
              <li key={conversation.id}>
                <Card>
                  <Link
                    href={conversationHref(conversation.id)}
                    className="tap flex items-center gap-3 px-4 py-3.5"
                  >
                    <span
                      className="grid size-12 shrink-0 place-items-center rounded-full bg-navy text-[18px] font-bold text-white"
                      aria-hidden
                    >
                      {initial(conversation.member.fullName)}
                    </span>

                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[17px] font-bold text-navy">
                        {conversation.member.fullName}
                      </span>
                      <span className="block truncate text-[15px] text-muted">
                        {conversation.lastMessageText ?? "—"}
                      </span>
                    </span>

                    <span className="flex shrink-0 flex-col items-end gap-1">
                      <span className="text-[13px] text-muted">
                        {time(conversation.lastMessageAt)}
                      </span>
                      {conversation.unreadCount > 0 && (
                        <span className="grid min-w-6 place-items-center rounded-full bg-accent px-1.5 py-0.5 text-[12px] font-bold text-white">
                          {conversation.unreadCount}
                        </span>
                      )}
                    </span>
                  </Link>
                </Card>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState title={t("team", "emptyChat")} />
        )}
      </PageBody>
    </>
  );
}
