# Phase 5 — The Android app

The seven screens in `ElectionSetu app screens.pdf` were built in Phase 3 as a
Next.js app zone. Phase 5 ships that same zone as an installable Android
package. No screen was redrawn and no component was forked: the APK and the
website are two builds of one source tree.

## Two targets, one tree

`client/next.config.ts` reads `BUILD_TARGET`.

| | Website (`npm run build`) | Android (`npm run build:mobile`) |
|---|---|---|
| Output | Next.js server | Static export in `client/mobile-out/` |
| Marketing pages | Included | Excluded |
| Entry route `/` | Marketing home | Redirect into `/dashboard` |
| Voter record | `/voters/[id]` | `/voters/detail/?id=` |
| Conversation | `/team/queries/[id]` | `/team/queries/thread/?id=` |
| Poster composer | `/studio/posters/[template]` | `/studio/posters/compose/?template=` |

The split is `pageExtensions`, not a second copy of the app:

* `page.dyn.tsx` — website only. The marketing pages, and the three dynamic
  segments.
* `page.mob.tsx` — Android only. Currently one file, the entry redirect.
* `page.tsx` — both.

### Why the dynamic segments are not in the APK

A static export writes one directory per route it knows about at build time.
`/voters/ward-14-v10/index.html` was never written, so a cold start on that
path inside the WebView has no file to open. The query-string twin
`/voters/detail/?id=ward-14-v10` is one real directory that works from a cold
start and from an in-app tap alike.

The screens themselves are shared, not duplicated: `src/screens/` holds
`VoterDetailScreen`, `ConversationScreen` and `PosterComposerScreen`, each
taking a plain `id`/`slug` string, and the four route files are thin wrappers
that read it from params or from the query string.

Nothing hand-writes either URL shape. `src/lib/routes.ts` exports
`voterHref`, `conversationHref` and `posterTemplateHref`, which switch on
`NEXT_PUBLIC_BUILD_TARGET`.

## Three languages, one switch

Hindi, English and **Telugu**, switchable from anywhere.

`src/components/common/LanguagePicker.tsx` holds both halves: `LanguageButton`
(the globe in every app bar and on the login screen) and `LanguageSheet` (the
list). Settings → Language opens the same sheet, so there is one list to keep
right. Choosing a language calls `setLocale`, every string re-renders through
`useLocale`, and the choice is stored under `electionsetu.locale` — no reload,
no per-screen setting, and it survives restarting the app.

Telugu was a stub covering the marketing site and a handful of labels;
everything else fell back to English mid-screen. It is now typed as the full
`Translations` rather than `PartialTranslations`, so **TypeScript fails the
build if a key is added to the app without a Telugu string**. Hindi and
English carry the same guarantee through the shared `Dictionary` type.

Getting there meant moving roughly sixty hardcoded Hindi strings out of the
screens and into the dictionaries — the whole login form, the importer, booths,
subscription, ballot paper, bulk SMS, additional people, member permissions and
the gender filter. Those screens used to stay Hindi whatever the setting.

The design's unwired display-toggle icon in the dashboard app bar is where the
language button now sits, rather than adding a third control to a 375px bar.
Voter names and other roll data are not translated: they are records, printed
in the script the electoral roll used.

## The native shell

Capacitor 7, configured in `client/capacitor.config.ts` as
`com.electionsetu.app`. The web bundle lives inside the APK, so the app opens
with no network round-trip; on the Phase 3 demo data it is fully offline.

`src/components/native/NativeBridge.tsx` adds the four things a browser gives
for free, and no-ops entirely on the website:

* Status bar painted navy `#1b2a4b`, matching the app bar.
* Splash screen hidden when React has mounted, not on a timer that can uncover
  a blank WebView.
* Hardware **back** walks history; on a bottom-nav tab it exits rather than
  dropping the user onto a blank page.
* Plugins are dynamically imported, so the website bundle does not carry them.

Launcher icons and splash images are generated from the PWA icons the site
already ships — `node scripts/make-assets.mjs` then `npm run assets:generate`.

`AndroidManifest.xml` is locked to portrait, matching the design, and carries
`network_security_config.xml`: cleartext HTTP is refused except for
`localhost`, `127.0.0.1` and `10.0.2.2` (the emulator's view of the host), so
the dev API is reachable without weakening the shipped build.

## Matching the published app, and the desktop view

The design PDF was the brief; the app now on Google Play
(`com.electionapp.election_app_mobile`) is the finished article, and its eight
store screenshots settle the details the PDF left open. The differences that
were closed:

| | Was | Now |
|---|---|---|
| App bar | Bell + an unwired display toggle | Bell + **settings gear** + language, wordmark at 22px so three controls fit a 360px phone |
| Greeting | "Welcome" | Greets by name — `नमस्ते, ABC जी` — when the summary has one |
| Banners | Two, 16px bold | Three, including **Social Media Champion**, at 15px with a green tick on the subscription strip |
| Ward / Mohalla filters | Flat pills, label inline | Outlined boxes with the label **notched into the top border** and the value in bold |
| Name search | Plain input | Magnifier inside the field |
| More Filter | Wide single-line button | Narrow two-line button, as published |
| Row icons | Circles | **Rounded squares**, matching Studio, Team and Settings |

Two things the published app does that look like bugs but are not, so they
were left alone: the Hindi screens keep `All`, `All mohallas` and
`722 voters` in English, and the inner app bars carry no bell.

### Desktop

Below `lg` nothing changed — it is the phone app, bottom bar and all. From
`lg` the same screens become a desktop app:

* A sticky **sidebar** carries the brand, the role's destinations, and the
  three controls that live in the mobile app bar: notifications, settings and
  language. Nothing is reachable on a phone but not on a desktop.
* The brand app bar hides, because the sidebar already says all of it. Inner
  pages keep their bar — that one is the page heading.
* Screens opt into the width rather than being stretched: stat cards go four
  across, ward cards and Studio rows two, the voter list two and three from
  `2xl`. Settings and the account form stay narrow, because a 1200px-wide
  text input is worse than a narrow one.

`PageBody` takes a `wide` prop; that is the whole switch.

## Building

```
cd client
npm install
npm run build:mobile     # static export -> client/mobile-out/
npm run apk:debug        # export + cap sync + gradle -> client/dist-apk/
```

`npm run apk:debug` needs **JDK 21** and the **Android SDK** (`ANDROID_HOME`
set, platform 35, build-tools 35). `scripts/build-apk.mjs` checks for both and
says what is missing rather than letting Gradle fail with a stack trace.

Without a local SDK, `.github/workflows/android-apk.yml` builds the same APK on
every push and uploads it as a workflow artifact.

To review the Android bundle in a desktop browser exactly as the WebView serves
it — plain files, directory paths resolved to `index.html`:

```
node scripts/serve-mobile-out.mjs mobile-out 4173
```

## Honest gaps

| Thing | State |
|---|---|
| Signing | Debug only. A release APK needs a keystore; the CI job skips release until the secrets exist. |
| iOS | Not added. `npx cap add ios` would work from the same export, but needs a Mac to build. |
| Push notifications | Not wired. The in-app notification screen reads the API, as on the website. |
| Telugu review | Translated here, not reviewed by a Telugu-speaking campaign worker. The loan words (Sub-ID, MPIN, SMS) are transliterated rather than invented. |
| Offline writes | Tag and note edits go to the API when it is configured; there is no local queue yet. |
| Play Store | Nothing is submitted. The APK is a sideload build. |

The demo data is the same Phase 3 fixture set, so the APK runs with
`NEXT_PUBLIC_USE_MOCKS` on and needs no backend to be demonstrated.
