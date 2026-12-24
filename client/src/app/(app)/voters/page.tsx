"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { SearchX } from "lucide-react";
import { AppBar } from "@/components/layout/AppBar";
import { PageBody } from "@/components/layout/AppShell";
import { EmptyState, ErrorState, SkeletonList } from "@/components/common";
import { FilterBar } from "@/components/voters/FilterBar";
import { Pagination } from "@/components/voters/Pagination";
import { VoterCard } from "@/components/voters/VoterCard";
import { useVoters } from "@/hooks/queries";
import { useLocale } from "@/context/LocaleProvider";
import { formatCount } from "@/lib/format";
import type { Gender, VoterQuery, VoterTag } from "@/types";

const LIMIT = 20;

function VoterSearch() {
  const { t, locale } = useLocale();
  const router = useRouter();
  const params = useSearchParams();

  const [moreOpen, setMoreOpen] = useState(false);

  // The filters live in the URL, so a search can be shared, bookmarked and
  // survives the back button.
  const query = useMemo<VoterQuery>(
    () => ({
      q: params.get("q") ?? undefined,
      father: params.get("father") ?? undefined,
      wardId: params.get("ward") ?? undefined,
      mohallaId: params.get("mohalla") ?? undefined,
      tag: (params.get("tag") as VoterTag | null) ?? "",
      gender: (params.get("gender") as Gender | null) ?? "",
      ageMin: params.get("ageMin") ? Number(params.get("ageMin")) : undefined,
      ageMax: params.get("ageMax") ? Number(params.get("ageMax")) : undefined,
      page: Number(params.get("page") ?? 1),
      limit: LIMIT,
    }),
    [params],
  );

  // Typing updates local state immediately and the URL after a pause, so a
  // request does not go out on every keystroke.
  const [draft, setDraft] = useState(query);
  useEffect(() => setDraft(query), [query]);

  const commit = useCallback(
    (next: VoterQuery) => {
      const search = new URLSearchParams();
      if (next.q) search.set("q", next.q);
      if (next.father) search.set("father", next.father);
      if (next.wardId) search.set("ward", next.wardId);
      if (next.mohallaId) search.set("mohalla", next.mohallaId);
      if (next.tag) search.set("tag", next.tag);
      if (next.gender) search.set("gender", next.gender);
      if (next.ageMin) search.set("ageMin", String(next.ageMin));
      if (next.ageMax) search.set("ageMax", String(next.ageMax));
      if (next.page && next.page > 1) search.set("page", String(next.page));
      router.replace(search.toString() ? `/voters?${search}` : "/voters", { scroll: false });
    },
    [router],
  );

  const onChange = useCallback(
    (patch: Partial<VoterQuery>) => setDraft((current) => ({ ...current, ...patch })),
    [],
  );

  useEffect(() => {
    const id = window.setTimeout(() => commit(draft), 300);
    return () => window.clearTimeout(id);
  }, [draft, commit]);

  const result = useVoters(draft);

  return (
    <>
      <AppBar title={t("voters", "title")} subtitle={t("voters", "subtitle")} backHref="/dashboard" />

      <PageBody wide className="space-y-4">
        <FilterBar value={draft} onChange={onChange} moreOpen={moreOpen} setMoreOpen={setMoreOpen} />

        {result.isError ? (
          <ErrorState
            title={t("common", "errorTitle")}
            body={t("common", "errorBody")}
            retryLabel={t("common", "retry")}
            onRetry={() => void result.refetch()}
          />
        ) : (
          <>
            <p className="text-[20px] font-bold text-navy" aria-live="polite">
              {result.isLoading
                ? t("common", "loading")
                : t("voters", "resultCount", {
                    count: formatCount(result.data?.meta.total ?? 0, locale),
                  })}
            </p>

            {result.isLoading ? (
              <SkeletonList rows={5} />
            ) : result.data && result.data.data.length > 0 ? (
              <>
                <ul className="grid gap-3 lg:grid-cols-2 2xl:grid-cols-3">
                  {result.data.data.map((voter) => (
                    <li key={voter.id}>
                      <VoterCard
                        voter={voter}
                        tagLabel={t("tags", `short${voter.tag}` as "shortGREEN")}
                      />
                    </li>
                  ))}
                </ul>

                <Pagination
                  page={result.data.meta.page}
                  totalPages={result.data.meta.totalPages}
                  onChange={(page) => {
                    onChange({ page });
                    window.scrollTo({ top: 0 });
                  }}
                />
              </>
            ) : (
              <EmptyState
                icon={SearchX}
                title={t("voters", "empty")}
                body={t("voters", "emptyBody")}
              />
            )}
          </>
        )}
      </PageBody>
    </>
  );
}

export default function VotersPage() {
  return (
    <Suspense fallback={null}>
      <VoterSearch />
    </Suspense>
  );
}
