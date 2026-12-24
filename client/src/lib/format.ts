/** Formatting helpers shared by the app zone. */

const DEVANAGARI_DIGITS = "०१२३४५६७८९";

export function toLocaleDigits(value: number | string, locale: string): string {
  const s = String(value);
  if (locale !== "hi") return s;
  return s.replace(/\d/g, (d) => DEVANAGARI_DIGITS[Number(d)]);
}

export function formatCount(value: number, locale = "en"): string {
  return new Intl.NumberFormat(locale === "hi" ? "hi-IN" : "en-IN").format(value);
}

export function formatDate(iso: string | null | undefined, locale = "en"): string {
  if (!iso) return "—";
  return new Intl.DateTimeFormat(locale === "hi" ? "hi-IN" : "en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(iso));
}

/** Percentage of `part` within `total`, rounded, never NaN. */
export function percent(part: number, total: number): number {
  if (!total) return 0;
  return Math.round((part / total) * 100);
}

/** First grapheme of a name, for the avatar circle on voter cards. */
export function initial(name: string): string {
  return Array.from(name.trim())[0] ?? "?";
}

/** 9876543210 -> 98*****210 */
export function maskMobile(mobile: string): string {
  if (mobile.length < 10) return mobile;
  return `${mobile.slice(0, 2)}*****${mobile.slice(-3)}`;
}
