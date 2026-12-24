# ElectionSetu — Phase 1: Existing Project Audit & Migration Plan

Audit date: 2026-12-23
Audited source: `C:\Users\91903\Downloads\election-setu-main\election-setu-main`
Design reference: `ElectionSetu app screens.pdf` (7 screens)

---

## 1. Existing project architecture

Two independent apps in one folder, no monorepo tooling, no workspace config, no Docker, no CI.

```
election-setu-main/
├── .github/modernize/...      (tooling runtime only, no workflows)
├── backend/                   Express 5 + Mongoose, CommonJS
└── frontend/                  Vite 8 + React 19, plain JSX
```

**Frontend** — a *public marketing website* (single-page, scroll sections + a few detail routes).
Client-side routing with `react-router-dom` v7. No data fetching anywhere except the demo
enquiry form. All page content is hardcoded in `src/data/*.js`.

**Backend** — ~150 lines total. One resource (`Inquiry`), two endpoints, MongoDB Atlas via
Mongoose. No auth, no validation layer, no error middleware, no logging, no tests.

**Important finding:** the repository does **not** contain a desktop version of the product in
the PDF. There is no login, no dashboard, no voter data, no wards, no team management, no
posters, no slips, no admin. What exists is the *brochure site that sells* ElectionSetu. The PDF
shows a different, authenticated product. So this is not a "make the existing app responsive"
job — it is "build the product, and keep the existing marketing site as its public front door".
Everything below is written on that basis.

---

## 2. Existing technologies

| Layer | Current | Target (from your brief) |
|---|---|---|
| Framework | Vite 8 + React 19, **JSX only** | Next.js App Router + React + **TypeScript** |
| Styling | 14 hand-written `.css` files, Poppins via Google Fonts | Tailwind CSS |
| Routing | `react-router-dom` 7 (`BrowserRouter`) | Next.js file-system routing |
| Icons | `lucide-react`, `react-icons` | `lucide-react` (keep) |
| State | `useState` + one `LanguageContext` | Context + server state layer |
| i18n | Custom dictionary, 3 languages (en/hi/te) | Same approach, expanded |
| Backend | Express 5, CommonJS, Mongoose 9 | Express + TypeScript, ESM |
| Database | **MongoDB Atlas** | **PostgreSQL + Prisma** |
| Auth | None | JWT + refresh rotation + RBAC |
| Realtime | None | Socket.IO |
| Files | None | PDF + image upload |
| Lint | `oxlint` | keep, add `tsc --noEmit` |
| Tests | None | Needed |

React 19 / Vite 8 / Express 5 are all current — nothing here is legacy. The gap is scope and
type-safety, not age.

---

## 3. Current folder structure

```
backend/
  .env                      ⚠ committed, contains MongoDB credentials
  server.js                 app bootstrap + CORS + one route mount
  config/db.js              mongoose.connect
  models/Inquiry.js         name, mobile, electionLevel, state, district, message, status
  controllers/inquiryController.js   createInquiry, getInquiries
  routes/inquiryRoutes.js   POST /api/inquiries, GET /api/

frontend/
  index.html                title still "frontend", no PWA manifest, no meta
  vite.config.js            default, no proxy, no alias
  public/                   logo.png, elections.png, image.png, icons.svg, favicon.svg
  src/
    main.jsx                LanguageProvider → App
    App.jsx                 all routes declared here
    index.css / App.css     globals (App.css is empty)
    assets/hero.png
    context/LanguageContext.jsx        en / hi / te dictionary
    data/                   categories.js, elections.js, features.js,
                            featurePages.js, solutionPages.js
    components/ (2,253 lines of JSX across 22 files, 14 paired CSS files)
      Navbar, Footer, Hero, ElectionUpdates, VoterSlipBanner, ElectionCategories,
      FeaturesSection, WorkflowSection, CampaignCTA, FAQ, DemoSection, DemoForm,
      FeaturesDropdown, SolutionsDropdown,
      AppPromotion.jsx      ← empty file (0 lines)
      FeatureCarousel.jsx   ← empty file (0 lines)
    pages/
      HomePage, HowItWorks, CatalogPage, FeatureDetail, SolutionDetail, NotFound
```

### Defects found while reading the code

| # | File | Issue |
|---|---|---|
| 1 | `backend/.env` | Present on disk with a live `MONGODB_URL`. Rotate that credential before this ever reaches a public repo. |
| 2 | `backend/.env` | Key is `Port=` but the code reads `process.env.PORT` — the configured port is silently ignored. |
| 3 | `backend/routes/inquiryRoutes.js` | `router.get("/")` mounted at `/api/` exposes **every lead's name and mobile number, unauthenticated**, at `GET /api/`. This must be closed in Phase 4. |
| 4 | `frontend/src/components/DemoForm.jsx` | API base URL hardcoded to `http://localhost:5000` — breaks in any deployment. |
| 5 | `frontend/src/components/Navbar.jsx` | Nav uses `<a href="#home">` hash anchors while the app uses react-router — from `/features/x` those links go nowhere. |
| 6 | `AppPromotion.jsx`, `FeatureCarousel.jsx` | Empty files; imported nowhere. Safe to delete. |
| 7 | `frontend/index.html` | `<title>frontend</title>`, no description, no OG tags, no manifest. |
| 8 | `backend` | No `helmet`, no rate limiting, CORS origin from a single env var. |

---

## 4. Components that can be reused as-is

These carry your brand and your copy, and the new app should not throw them away:

* **`context/LanguageContext.jsx`** — the pattern is sound and already covers English, Hindi and
  Telugu. It becomes the base of the app-wide i18n (the PDF is Hindi-first, so this is directly
  on-target). Needs: typed keys, `localStorage` persistence, nested namespaces.
* **`public/logo.png`, `favicon.svg`, `icons.svg`, `assets/hero.png`, `elections.png`** — reused
  unchanged; `logo.png` is the mark in the PDF's navy header.
* **`data/features.js`, `solutionPages.js`, `featurePages.js`, `categories.js`, `elections.js`** —
  marketing copy, reused as-is (converted to `.ts` with types).
* **Brand tokens** extracted from the PDF + current CSS (these become the Tailwind theme):
  * navy header `#17244a`-ish, cream page `#fdf6e9`-ish, white cards, radius ~16px
  * orange accent `#e8912a` (logo, "Help" FAB, PDF-upload banner)
  * status: green `#1f9d55`, red `#c8372d`, yellow `#e3a008`, grey `#9aa5b1`
  * Poppins; the PDF uses a slightly wider UI face but Poppins is close and already loaded
* **`Footer`, `FAQ`, `CampaignCTA`, `Hero`, `WorkflowSection`, `FeaturesSection`,
  `ElectionCategories`, `ElectionUpdates`, `VoterSlipBanner`, `DemoSection`, `HowItWorks`,
  `CatalogPage`, `FeatureDetail`, `SolutionDetail`** — the entire public site. Ported to Next.js
  with **no redesign**: same markup, same CSS files imported per-component. This satisfies
  "preserve the existing desktop design".

## 5. Components that need modification

* **`App.jsx`** — deleted as a router; its route table becomes the `app/(marketing)/` file tree.
* **`main.jsx` / `index.html`** — replaced by `app/layout.tsx` + `app/manifest.ts`.
* **`Navbar.jsx`** — hash anchors → `<Link>`; add a "Login / डैशबोर्ड" entry; add the mobile
  hamburger it currently lacks.
* **`DemoForm.jsx`** — move the URL to `NEXT_PUBLIC_API_URL`, add a shared `apiClient`, keep the
  mobile-number validation, surface server field errors.
* **`index.css`** — keep the font import and resets; the rest moves into Tailwind's layer so the
  two styling systems do not fight. Marketing CSS files stay scoped per component.
* **Backend `Inquiry`** — the one piece of real data you have. It must be migrated Mongo →
  Postgres (`inquiries` table) with an export/import script, not dropped.

## 6. Missing functionality

Measured against the PDF and your module list, **none of the product exists yet**. Nothing in
modules 1–8 is present: no auth, no users/roles/organizations, no wards, no mohallas, no voters,
no tagging, no voter search, no PDF import, no creative studio, no poster templates, no voter
slips, no ballot paper, no sub-IDs, no managers, no queries/chat, no settings, no subscriptions,
no booths, no admin dashboard, no audit logs, no consent records, no file storage, no PWA.

Also missing as infrastructure: TypeScript, Tailwind, PostgreSQL, Prisma, JWT, RBAC, Socket.IO,
validation, error handling, rate limiting, security headers, logging, tests, env management,
deployment config.

---

## 7. Desktop site vs. the uploaded mobile PDF

I read all 7 screens. They describe a different application from the one in the repo.

| PDF page | Screen | Exists today? |
|---|---|---|
| 1 | **Home Dashboard** — navy header w/ logo + bell + theme toggle; "नमस्ते"; "कुल 2 वार्ड • 722 मतदाता"; 2×2 stat cards (Green / Red / Yellow / Untagged); amber "नई PDF अपलोड करें" banner; grey subscription strip ("Sarpanch Testing — 23 Jan 2027 तक मान्य"); "वार्ड-वार स्थिति" expandable ward cards with a 4-colour progress bar and % legend; orange "Help" FAB; bottom nav Home/Search/Studio/Team | ✗ |
| 2 | **Voter Search** — back arrow + title + Hindi subtitle; Ward and Mohalla dropdowns; Name and Father's-name inputs; "More Filter"; result count ("5000 voters"); voter cards with Devanagari initial avatar, name, father · S.No., and a Green/Red/Yellow/Untagged pill | ✗ |
| 3 | **Creative Studio** — 5 rows with coloured circular icons: Additional People Manage (consent के साथ), AI पोस्टर बनाएं (4 Templates), वोटर पर्ची बनाएं, Ballot Paper, Bulk SMS (Coming soon) | ✗ |
| 4 | **AI Poster** — 4 template rows (Candidate Profile / Development Work / Family & Supporters / Event) + "Recent posts" with an empty state | ✗ |
| 5 | **Team** — three sections: Sub-IDs, Managers, Queries ("Chat with each Sub-ID"), each a single card with icon and chevron | ✗ |
| 6 | **Settings** — ACCOUNT group (मेरा Account, Subscription, Team/Sub-IDs, Queries, Sync now, Biometric Login *with a toggle*, Language, Notifications) + ELECTION group (मतदान केंद्र और तारीख) | ✗ |
| 7 | **Admin Dashboard** — same shell, title "डेमो विधानसभा / Admin Dashboard", bell with unread badge "1", stats 39/20/19/20, PDF banner, "Social Media Champion" banner, subscription strip, ward card with a **stacked** multi-colour bar (40/20/19%), bottom nav where Studio is replaced by **Slips** | ✗ |

Key differences in kind, not degree:

1. **Audience.** Current site is anonymous and public; every PDF screen is behind a login and
   scoped to one candidate's organization.
2. **Language.** Current site defaults to English; the PDF is Hindi-first with English mixed into
   the same sentence ("Sub-IDs add/remove करें"). Translation strings must allow that mixing.
3. **Navigation.** Current: top navbar + footer. PDF: persistent 4-item bottom nav + a back-arrow
   app bar per screen. The bottom-nav items differ by role (Studio for a candidate, Slips for the
   admin) — that is a role-driven nav config, not two hardcoded bars.
4. **Data.** Current: everything hardcoded. PDF: every number on screen is a database aggregate.
5. **Density.** PDF is a touch UI — ~56px rows, 16px radius, large tap targets, one column.

---

## 8. Recommended migration strategy

**Strategy: additive, not a rewrite.** One Next.js app with two zones; a new Express API beside it.

* **Zone A — `(marketing)`**: your current site, ported page-for-page into the App Router with its
  existing CSS files intact. Public, server-rendered, unchanged visually on desktop.
* **Zone B — `(app)`**: the PDF product. New Tailwind components, mobile-first, bottom nav,
  auth-guarded, PWA-installable.
* **Zone C — `(admin)`**: PDF page 7, separate authorization.

Why one app and not two: shared brand, shared i18n, shared logo/assets, one deploy, and the
marketing site's "Start Now" button lands in the app without a cross-domain hop.

Order of work, each step shippable:

1. **Scaffold** `client/` (Next.js + TS + Tailwind) and `server/` (Express + TS + Prisma) next to
   the existing folders. Nothing is deleted yet; the old app keeps running.
2. **Port the marketing site** into `(marketing)`, visually diffed against the Vite build. Only
   when it matches does `frontend/` get retired.
3. **Database first** — `schema.prisma`, migrations, seed, and the Mongo→Postgres inquiry import.
4. **Auth + RBAC + org isolation** before any voter endpoint exists, so no data route is ever
   written unguarded.
5. **Modules in dependency order**: Wards/Mohallas → Voters + search → Dashboard aggregates →
   PDF import → Team + Socket.IO → Studio/Posters/Slips → Settings → Admin.
6. **PWA + deployment** last.

Decisions I need from you before Phase 2 (defaults I will assume if you don't say otherwise):

* **Mongo data** — I will write an export/import script for the existing inquiries. *(assume: yes)*
* **Image generation provider** for AI posters — kept behind a `PosterImageProvider` interface so
  no vendor is baked in; you plug in a key later. *(assume: interface + a stub provider)*
* **SMS/MPIN delivery** — the PDF mentions "MPIN SMS". Needs a provider (MSG91 / Twilio). PINs are
  hashed with argon2, never stored or logged in plain text. *(assume: interface + stub)*
* **File storage** — local disk in dev behind a `StorageService`, S3-compatible in prod.
* **Repo** — your working copy is not a git repo. I'd recommend `git init` + a `.gitignore`
  covering `.env` before we write any more code.

One thing I want to flag rather than quietly build: the voter tagging in these screens classifies
named individuals by inferred political support. That is sensitive personal data. I'll build it as
specified, and I'll build it with organization-scoped access, per-record audit logging, consent
records for the "Additional People" module, and no bulk export without an audit entry — but the
lawful basis for collecting and holding it is yours to establish, not something the code can
supply.

---

## 9. Final proposed folder structure

```
election-setu/
├── client/                              Next.js 15 App Router + TS + Tailwind
│   ├── public/                          logo.png, icons/, manifest assets
│   ├── src/
│   │   ├── app/
│   │   │   ├── layout.tsx               html, fonts, providers
│   │   │   ├── manifest.ts              PWA manifest
│   │   │   ├── (marketing)/             ← ported from today's site
│   │   │   │   ├── layout.tsx           Navbar + Footer
│   │   │   │   ├── page.tsx             HomePage sections
│   │   │   │   ├── how-it-works/
│   │   │   │   ├── features/[slug]/
│   │   │   │   └── solutions/[slug]/
│   │   │   ├── login/
│   │   │   ├── (app)/                   ← the PDF product
│   │   │   │   ├── layout.tsx           AppBar + BottomNav + auth guard
│   │   │   │   ├── dashboard/
│   │   │   │   ├── voters/              list + [id]
│   │   │   │   ├── studio/
│   │   │   │   │   ├── people/
│   │   │   │   │   ├── posters/         + [template]
│   │   │   │   │   ├── voter-slips/
│   │   │   │   │   ├── ballot-paper/
│   │   │   │   │   └── bulk-sms/
│   │   │   │   ├── team/                sub-ids, managers, queries/[id]
│   │   │   │   └── settings/            account, subscription, booths, language…
│   │   │   └── (admin)/admin/           users, wards, subscriptions, audit-logs
│   │   ├── components/
│   │   │   ├── marketing/               existing components + their .css
│   │   │   ├── layout/                  AppBar, BottomNav, PageHeader, Fab
│   │   │   ├── dashboard/               StatCard, WardCard, ProgressLegend, UploadBanner
│   │   │   ├── voters/                  VoterCard, StatusPill, FilterBar, Pagination
│   │   │   ├── studio/                  TemplateRow, PosterPreview, SlipPreview
│   │   │   ├── team/                    MemberRow, ChatThread, MessageBubble
│   │   │   └── common/                  Button, Input, Select, Sheet, Toast, Empty, Skeleton
│   │   ├── hooks/  services/  lib/  types/  context/  i18n/
│   └── tailwind.config.ts               brand tokens from §4
│
├── server/                              Express + TS
│   ├── prisma/schema.prisma  migrations/  seed.ts
│   ├── src/
│   │   ├── config/ controllers/ middleware/ routes/ services/
│   │   ├── validators/ utils/ sockets/ jobs/
│   │   ├── app.ts  server.ts
│   └── uploads/                         dev only, gitignored
│
├── docs/                                this audit, architecture, API contract
└── .gitignore / .env.example / README.md
```

---

**Phase 1 ends here.** No implementation code has been written. On your approval I move to
Phase 2: architecture, routing map, full `schema.prisma` with every relationship explained, and
the API contract.
