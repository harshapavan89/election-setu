# Branding — Voter Mitra

The app is called **Voter Mitra**. It was ElectionSetu until the logo
below replaced it; the marketing website still reads ElectionSetu.

## The mark

`client/public/logo-mark.png` — a round badge, supplied as a 1254×1254
JPEG, carrying the name and the tagline "My Vote · My Right" inside the
artwork.

That it contains its own wordmark drives every placement decision:

| Where | Size | Wordmark beside it? |
|---|---|---|
| Welcome, login, sign-up | 156–168 px | No — the badge is the lockup |
| App bar, bottom nav | 40 px | Yes — its own text is illegible there, so it reads as a roundel |
| Launcher icon, splash | — | n/a |

Printing a wordmark next to the badge at a readable size would show the
name twice, which is the same trap the old `logo.png` lockup fell into.

The source is a square JPEG: a round badge on a blue ground. Used as-is
it drew a blue box on the cream background, so the served PNG is masked
to a circle and carries transparency.

The wordmark in the app bar is translated, like every other label —
Voter Mitra / वोटर मित्र / ఓటర్ మిత్ర. The badge itself stays Latin.

## Generated assets

`client/assets/` holds the capacitor-assets sources; `npx capacitor-assets
generate --android` produces the 136 Android files from them.

- `icon.png` — 1024², the badge
- `icon-foreground.png` — the badge inset to 700/1024, so Android's
  circle and squircle masks cannot clip it
- `icon-background.png` — flat `#022873`, sampled from the artwork's own
  corner rather than picked by eye
- `splash.png` / `splash-dark.png` — 2732², badge centred on that blue

The previous ElectionSetu sources are kept in
`client/assets/electionsetu-backup/`.

## What was renamed

Launcher label (`strings.xml`), `capacitor.config.ts`, the PWA manifest,
page titles in `layout.tsx`, `common.appName` in all three dictionaries,
and the one sentence in `AuthGuard`.

The Android **package id stays `com.electionsetu.app`**. It is the app's
identity to Android and to the Play Store: changing it would make this a
different app, so anyone with the old one installed would not be offered
an update.

## Two websites

There are two, and only one ships:

- **`frontend/`** — the Vite app the Website workflow builds and uploads
  to Hostinger. **This is the live site.**
- **`client/src/app/(marketing)/`** — a marketing zone inside the Next.js
  app, sharing its layout and metadata. Not deployed anywhere.

Both are renamed. Anyone touching site branding needs to know the live
one is `frontend/`, which is easy to miss because `client/` looks like
the newer code.

## Asset weight

The badge is a detailed JPEG, so the PNGs built from it are heavy
compared to the flat mark they replaced. Everything web-served is
quantised to a 256-colour palette, which on this artwork is visually
indistinguishable at the sizes used:

| | Before | After |
|---|---|---|
| `logo-mark.png` | 426 KB | 101 KB |
| `favicon.png` | 77 KB | 21 KB |
| `public/icons/` (5 files) | ~820 KB | 217 KB |
| Android splash (each) | 2.19 MB | 0.30 MB |

Kept at 512px rather than shrinking further: the auth screens show it at
168px, which a 3x phone renders at just over 500.

## Unresolved

**`favicon.svg` is still on the Hostinger server.** The deploy mirrors
`dist` up but does not delete, so the old ElectionSetu icon lingers at
`/favicon.svg`. Nothing references it, so no browser fetches it, but it
is still there. Adding `--delete` to the lftp mirror would clear it and
would also delete anything else on the server that is not in `dist` —
not a change to make blind.

**`support@electionsetu.com` and the `backToSite` label keep the old
domain.** Those are an address and a URL, not brand names; a guessed
replacement would be worse than a stale one. `backToSite` is in any case
a dead dictionary key that nothing renders.

**Legal review has not happened.** The badge uses the Ashoka Chakra and
the national tricolour. The Emblems and Names (Prevention of Improper
Use) Act, 1950 restricts use of the national flag and emblems for trade
or business purposes, and the Parliament building alongside "Verify Voter
ID", "Find Your Polling Booth" and "Voter Helpdesk" sits close to how the
Election Commission's own Voter Helpline app presents itself. Worth a
lawyer's view before this is published anywhere.
