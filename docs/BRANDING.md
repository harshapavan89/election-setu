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

## Unresolved

**The marketing website still says ElectionSetu** — about fifteen places
across the FAQ, footer, CTA and feature pages, plus `backToSite`, which
points at the real electionsetu.com domain. Renaming public marketing
copy is an editorial decision, so none of it was touched.

**Legal review has not happened.** The badge uses the Ashoka Chakra and
the national tricolour. The Emblems and Names (Prevention of Improper
Use) Act, 1950 restricts use of the national flag and emblems for trade
or business purposes, and the Parliament building alongside "Verify Voter
ID", "Find Your Polling Booth" and "Voter Helpdesk" sits close to how the
Election Commission's own Voter Helpline app presents itself. Worth a
lawyer's view before this is published anywhere.
