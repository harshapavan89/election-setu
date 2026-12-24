/**
 * Route helpers for the two build targets.
 *
 * The website ships Next.js dynamic segments (`/voters/<id>`). The Android
 * build is a static export loaded from the APK's own asset folder, where a
 * path segment that was never written to disk cannot be opened on a cold
 * start, so the same screens are addressed by query string instead
 * (`/voters/detail/?id=<id>`).
 *
 * Components link through these helpers and never hand-write either shape.
 */

export const IS_MOBILE_BUILD = process.env.NEXT_PUBLIC_BUILD_TARGET === "mobile";

/** Voter record detail. */
export function voterHref(id: string): string {
  return IS_MOBILE_BUILD
    ? `/voters/detail/?id=${encodeURIComponent(id)}`
    : `/voters/${encodeURIComponent(id)}`;
}

/** One Sub-ID conversation in Team → Queries. */
export function conversationHref(id: string): string {
  return IS_MOBILE_BUILD
    ? `/team/queries/thread/?id=${encodeURIComponent(id)}`
    : `/team/queries/${encodeURIComponent(id)}`;
}

/** The poster composer for one template slug. */
export function posterTemplateHref(slug: string): string {
  return IS_MOBILE_BUILD
    ? `/studio/posters/compose/?template=${encodeURIComponent(slug)}`
    : `/studio/posters/${encodeURIComponent(slug)}`;
}
