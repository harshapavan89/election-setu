"use client";

import { useEffect, useRef, useState } from "react";
import { Send } from "lucide-react";
import { AppBar } from "@/components/layout/AppBar";
import { Skeleton } from "@/components/common";
import { useConversations, useMessages, useSendMessage } from "@/hooks/queries";
import { useAuth } from "@/context/AuthProvider";
import { useLocale } from "@/context/LocaleProvider";
import { teamService } from "@/services/team.service";
import { cn } from "@/lib/cn";

export function ConversationScreen({ id }: { id: string }) {
  const { t, locale } = useLocale();
  const { session } = useAuth();

  const conversations = useConversations();
  const messages = useMessages(id);
  const send = useSendMessage(id, session?.user.id ?? "");

  const [draft, setDraft] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  const conversation = conversations.data?.find((c) => c.id === id);

  useEffect(() => {
    void teamService.markRead(id);
  }, [id]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.data?.length]);

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const body = draft.trim();
    if (!body) return;
    setDraft("");
    send.mutate(body);
  };

  const time = (iso: string) =>
    new Intl.DateTimeFormat(locale === "hi" ? "hi-IN" : "en-IN", {
      hour: "numeric",
      minute: "2-digit",
    }).format(new Date(iso));

  return (
    <div className="flex min-h-dvh flex-col">
      <AppBar
        title={conversation?.member.fullName ?? t("team", "queries")}
        subtitle={t("team", "queriesCard")}
        backHref="/team/queries"
      />

      <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-4 py-4">
        <div className="flex-1 space-y-3">
          {messages.isLoading ? (
            <>
              <Skeleton className="h-12 w-2/3" />
              <Skeleton className="ml-auto h-12 w-1/2" />
            </>
          ) : (
            messages.data?.map((message) => {
              const mine = message.senderId === session?.user.id;
              return (
                <div key={message.id} className={cn("flex", mine ? "justify-end" : "justify-start")}>
                  <div
                    className={cn(
                      "max-w-[78%] rounded-card px-4 py-2.5",
                      mine ? "bg-navy text-white" : "bg-surface text-navy border border-line",
                    )}
                  >
                    <p className="text-[15px] leading-snug">{message.body}</p>
                    <p
                      className={cn(
                        "mt-1 text-right text-[11px]",
                        mine ? "text-white/60" : "text-muted",
                      )}
                    >
                      {time(message.createdAt)}
                    </p>
                  </div>
                </div>
              );
            })
          )}
          <div ref={endRef} />
        </div>

        <form
          onSubmit={submit}
          className="safe-bottom sticky bottom-[72px] mt-4 flex items-center gap-2 rounded-card border border-line bg-surface p-2 lg:bottom-2"
        >
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={t("team", "messagePlaceholder")}
            aria-label={t("team", "messagePlaceholder")}
            className="h-11 flex-1 bg-transparent px-2 text-[16px] text-navy outline-none placeholder:text-muted/70"
          />
          <button
            type="submit"
            disabled={!draft.trim() || send.isPending}
            aria-label="Send"
            className="tap grid size-11 shrink-0 place-items-center rounded-card bg-accent text-white disabled:opacity-50"
          >
            <Send size={18} />
          </button>
        </form>

        <p className="pt-2 text-center text-[12px] text-muted">
          {t("team", "chatDemoNote")}
        </p>
      </div>
    </div>
  );
}
