import type { Dictionary } from "./hi";

/** Same shape as the Hindi dictionary, but every leaf is a plain string. */
export type Translations = {
  [K in keyof Dictionary]: { [P in keyof Dictionary[K]]: string };
};

/** A locale may translate only part of the app; missing keys fall back. */
export type PartialTranslations = {
  [K in keyof Dictionary]?: Partial<{ [P in keyof Dictionary[K]]: string }>;
};
