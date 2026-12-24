# ElectionSetu — Phase 2: Architecture

Follows [PHASE-1-AUDIT.md](./PHASE-1-AUDIT.md). No application code yet; this phase fixes the
shape of the system so Phases 3–5 are assembly rather than invention.

Deliverables in this phase:

* this document — system architecture, routing, auth, RBAC, realtime, files, conventions
* [`server/prisma/schema.prisma`](../server/prisma/schema.prisma) — the complete database design
* [API-CONTRACT.md](./API-CONTRACT.md) — every endpoint, with request and response shapes

---

## 1. System shape

```
┌───────────────────────────────────────────────────────────┐
│  client/  ·  Next.js (App Router) + TypeScript + Tailwind │
│                                                           │
│   (marketing)  public, SSR, your existing site            │
│   (app)        candidate + field worker, mobile-first PWA │
│   (admin)      platform staff                             │
│                                                           │
│   Route Handlers under /api/bff  ← only for: setting the  │
│   refresh-token cookie, and proxying file downloads.      │
└──────────────┬────────────────────────────────────────────┘
               │ HTTPS  (JSON, Bearer access token)
               │ WSS    (Socket.IO, same token)
┌──────────────▼────────────────────────────────────────────┐
│  server/  ·  Express 5 + TypeScript                       │
│   routes → validators → controllers → services → Prisma   │
│   middleware: auth, rbac, tenant, rateLimit, audit, error │
│   sockets/: Socket.IO namespace /chat                     │
│   jobs/: pdf-parse, poster-generate, slip-render          │
└──────────────┬──────────────────┬─────────────────────────┘
               │                  │
      ┌────────▼───────┐   ┌──────▼──────────────────────┐
      │  PostgreSQL 16 │   │ Storage (disk dev / S3 prod)│
      └────────────────┘   └─────────────────────────────┘
```

**Why Express stays, rather than folding the API into Next.js route handlers.** Socket.IO needs a
long-lived Node process, which serverless Next.js does not give you. PDF parsing and poster
rendering are multi-second jobs that would fight function timeouts. And an API separate from the
web app is the one that a future native Android app can call unchanged.

**Why the BFF layer is deliberately thin.** The refresh token is an `HttpOnly` cookie, which
browser JavaScript must not read; one Next.js route handler sets and clears it. Everything else
goes browser → Express directly, so there is no second place where business rules can drift.

---

## 2. Request path and conventions

Every request passes the same chain:

```
helmet → cors → requestId → logger → rateLimit → bodyParser
      → authenticate → resolveTenant → authorize → validate
      → controller → service → prisma
      → auditLog → responseEnvelope → errorHandler
```

`resolveTenant` reads `organizationId` off the verified token and puts it on
`req.ctx`. **Services never accept an `organizationId` from the request body or query.** Every
Prisma call takes it from `req.ctx`, which is what makes cross-tenant reads structurally
impossible rather than merely unlikely.

### Response envelope

Every response, success or failure, has the same top-level shape.

```jsonc
// success
{ "success": true, "data": { }, "meta": { "page": 1, "limit": 20, "total": 722 } }

// failure
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid input.",            // safe to show a user
    "fields": { "mobile": "Enter a valid 10-digit number." },
    "requestId": "01HQ…"                    // matches the server log line
  }
}
```

Error codes: `VALIDATION_ERROR` 400, `UNAUTHENTICATED` 401, `TOKEN_EXPIRED` 401,
`FORBIDDEN` 403, `NOT_FOUND` 404, `CONFLICT` 409, `PAYLOAD_TOO_LARGE` 413,
`UNSUPPORTED_MEDIA_TYPE` 415, `RATE_LIMITED` 429, `SUBSCRIPTION_REQUIRED` 402,
`INTERNAL_ERROR` 500.

`message` is always a sentence written for the end user. Stack traces, Prisma error text and
constraint names are logged against `requestId` and never sent to the client.

### Pagination

Offset pagination for voter search (the UI shows a page count), cursor pagination for messages
(an infinite upward scroll). `?page=1&limit=20`, max `limit` 100.

### Validation

Zod schemas in `server/src/validators/`. The same schemas are published to the client as types,
so a form and its endpoint cannot disagree about a field.

---

## 3. Authentication

Two credential types, because the PDF has two kinds of user.

| User | Credential | Why |
|---|---|---|
| Candidate / Admin | mobile + password | Long-lived, full-access account |
| Sub-ID / Manager | mobile + 6-digit MPIN, sent by SMS on invite | Field workers on shared cheap phones |

Both hash with **argon2id**. The MPIN is never stored, logged, echoed in an API response, or
included in an audit metadata blob. An invite SMS contains a one-time token; the worker sets
their own MPIN on first open.

**Tokens.** Access token: JWT, 15 minutes, held in memory by the client (never `localStorage`,
which any XSS can read). Refresh token: opaque 32-byte random, 30 days, `HttpOnly` +
`Secure` + `SameSite=Lax` cookie, stored server-side as a SHA-256 hash.

**Rotation with reuse detection.** Each refresh issues a new token and marks the old one
replaced. All tokens descending from one login share a `familyId`. If a token that was already
replaced is presented, the entire family is revoked and the user must sign in again — that is the
signature of a stolen token being replayed.

**Biometric login** (Settings screen) is WebAuthn on supported devices. The biometric unlocks a
device-bound credential that completes the refresh; the fingerprint never leaves the phone and
is not a second factor on the server. On a device without it, the toggle is hidden rather than
shown broken.

**Lockout.** Five failed attempts locks the account for 15 minutes (`failedLoginCount`,
`lockedUntil`), on top of the IP rate limit.

---

## 4. Authorization

Four roles. `UserRole` rows carry an optional `wardId`/`mohallaId`, so "Sub-ID for Ward 14" is one
row and "Sub-ID for Wards 14 and 23" is two.

| | SUPER_ADMIN | ORG_OWNER | MANAGER | SUB_ID |
|---|---|---|---|---|
| Scope | platform | whole org | assigned wards | assigned ward/mohalla |
| Dashboard | all orgs | own org | assigned wards only | assigned ward only |
| Voter search | — | all | assigned wards | assigned ward/mohalla |
| View voter tag | — | ✓ | ✓ | ✓ |
| Change voter tag | — | ✓ | ✓ | ✓ (own scope) |
| Voter mobile number | — | ✓ | ✓ | permission flag |
| Bulk export | — | ✓ (audited) | ✗ | ✗ |
| PDF import | — | ✓ | ✗ | ✗ |
| Create Sub-ID / Manager | — | ✓ | Sub-ID only | ✗ |
| Posters / slips | — | ✓ | ✓ | view only |
| Settings | — | ✓ | ✗ | own profile |
| Subscription | manage all | view + pay | ✗ | ✗ |
| Audit logs | all | own org | ✗ | ✗ |

Two middlewares express this:

* `requireRole("ORG_OWNER", "MANAGER")` — coarse gate on the route.
* `scopeToAssignedWards()` — injects `wardId: { in: [...] }` into the Prisma `where` for anyone
  below ORG_OWNER. This runs in the service layer, not the controller, so no endpoint can
  accidentally skip it.

`permissions` JSON on `UserRole` carries the per-Sub-ID overrides the PDF's "Manage permissions"
screen sets (e.g. `{"voters.viewMobile": false}`), checked by a `can()` helper.

---

## 5. Client routing map

```
app/
  layout.tsx                      fonts, <html lang>, providers
  manifest.ts                     PWA
  (marketing)/                    PUBLIC — ported as-is from the Vite app
    layout.tsx                      Navbar + Footer
    page.tsx                        Hero → Updates → VoterSlipBanner → Categories
                                    → Features → Workflow → Demo → CTA → FAQ
    how-it-works/page.tsx
    features/page.tsx               CatalogPage
    features/[slug]/page.tsx        FeatureDetail (generateStaticParams)
    solutions/page.tsx
    solutions/[slug]/page.tsx
    not-found.tsx

  login/page.tsx                  PUBLIC — mobile + password / MPIN
  invite/[token]/page.tsx         PUBLIC — set your MPIN

  (app)/                          AUTH — AppBar + BottomNav, mobile-first
    layout.tsx                      guard + nav + <Fab/>
    dashboard/page.tsx              PDF p.1
    voters/page.tsx                 PDF p.2  (?ward=&mohalla=&q=&father=&tag=&page=)
    voters/[id]/page.tsx            detail + tag + note
    import/page.tsx                 upload
    import/[id]/review/page.tsx     the preview-and-correct step
    studio/page.tsx                 PDF p.3
    studio/people/page.tsx
    studio/people/[id]/page.tsx     + consent
    studio/posters/page.tsx         PDF p.4
    studio/posters/[template]/page.tsx
    studio/posters/result/[id]/page.tsx
    studio/voter-slips/page.tsx
    studio/voter-slips/[batchId]/page.tsx
    studio/ballot-paper/page.tsx
    studio/bulk-sms/page.tsx        coming-soon state
    team/page.tsx                   PDF p.5
    team/sub-ids/page.tsx           list · add · edit · revoke
    team/managers/page.tsx
    team/queries/page.tsx           conversation list
    team/queries/[id]/page.tsx      thread (Socket.IO)
    settings/page.tsx               PDF p.6
    settings/account/page.tsx
    settings/subscription/page.tsx
    settings/booths/page.tsx
    settings/election/page.tsx
    notifications/page.tsx

  (admin)/admin/                  AUTH + SUPER_ADMIN
    page.tsx                        PDF p.7
    users/ organizations/ wards/ subscriptions/ audit-logs/ system/
```

**Bottom navigation is role-driven data, not two hardcoded bars.** PDF page 1 shows
Home / Search / Studio / Team; page 7 shows Home / Search / **Slips** / Team. One
`navConfig[role]` array feeds `<BottomNav/>`, which is why the admin shell can differ by one item
without a second component.

### Responsive strategy

Tailwind, mobile-first, two breakpoints that matter: `md` (768) and `lg` (1024).

| | Mobile (<768) | Tablet | Desktop (≥1024) |
|---|---|---|---|
| Navigation | bottom bar | bottom bar | left sidebar, bottom bar hidden |
| App bar | navy, back arrow + title | navy | navy, full width |
| Dashboard stats | 2×2 grid | 4 across | 4 across + ward table beside |
| Voter list | cards | cards, 2 columns | table with sticky filter rail |
| Forms | full width, 16px inputs | centred 640px | centred 640px |

The marketing zone keeps its existing CSS and its existing desktop appearance. The two styling
systems are kept apart: Tailwind's preflight is scoped so it cannot restyle the ported marketing
components.

### State

* **Server state** — TanStack Query. Cache keys are `[resource, orgId, filters]`.
* **Client state** — React Context for `auth`, `locale`, `toast`. Nothing else is global.
* **Forms** — React Hook Form + the shared Zod schemas.
* **API calls live in `src/services/`**, one module per resource, returning typed data. Components
  call hooks; hooks call services; components never call `fetch`.

### i18n

Your existing `LanguageContext` pattern, widened: typed keys, namespaced files
(`i18n/hi/dashboard.ts`), `localStorage` persistence, and `hi` as the default because the PDF is
Hindi-first. Strings must allow mixed script in one sentence — "Sub-IDs add/remove करें" is one
string, not two.

---

## 6. Database design — the relationships that matter

Full schema: [`server/prisma/schema.prisma`](../server/prisma/schema.prisma). 27 models covering
all 23 entities you listed, plus four the workflows require (`RefreshToken`, `Invitation`,
`VoterImport`/`VoterImportRow`, `ManagerWard`, `ConversationParticipant`).

**`Organization` is the tenant root.** Every tenant-owned table carries `organizationId` with
`onDelete: Cascade`. There is no shared voter pool: two campaigns covering the same ward hold
their own rows. This is the price of correct isolation, and it is the right price — one
campaign's classification of a person must never be visible to another.

**`Voter` vs `VoterRecord` — the most important split in the schema.** `Voter` is the electoral
roll fact (serial no, name, father's name, house, age, booth). `VoterRecord` is what *your
campaign believes* about that person (green/red/yellow, a note, a mobile number you collected).
One-to-one. Three reasons:

1. Re-importing a corrected roll rewrites `voters` and leaves every tag intact.
2. The sensitive column lives in one table, so `voters.viewTag` can be permission-gated and
   audited without wrapping every voter read.
3. "Do not duplicate voter data" — the roll is stored once; the campaign layer adds, never copies.

**Tag counters are denormalised onto `Ward`.** The dashboard shows per-ward green/red/yellow/
untagged percentages for every ward. Computing that with `GROUP BY` across 5,000-row wards on
every dashboard open is the obvious first thing to go slow. The counters are updated in the same
transaction that writes a tag, so they cannot drift; a nightly job re-derives them as a check.

**`AdditionalPerson` → `ConsentRecord` is one-to-many and append-only.** A revocation inserts a
new row rather than updating the old one, so "what were we permitted to do on 3 March" is always
answerable. A person's contact detail is only returned by the API when a `GRANTED`, unexpired
consent row exists for the purpose being requested — the check is in the serializer, so no
endpoint can leak it by forgetting.

**`VoterImport` → `VoterImportRow` → `Voter`.** Parsed rows land in `voter_import_rows` with a
per-row status (`VALID` / `INVALID` / `DUPLICATE` / `CORRECTED`). Nothing touches `voters` until
the user confirms. Duplicates are found by `dedupeHash` = SHA-256 of
`wardId|serialNo|name|relationName`, which also gives the unique constraint that makes a
double-submitted import a no-op.

**`Conversation` carries `adminId` and `memberId` as well as a participants table.** The
denormalised pair plus `@@unique([organizationId, adminId, memberId])` makes "open the thread with
this Sub-ID" a single indexed lookup and makes a duplicate thread impossible.
`ConversationParticipant.lastReadAt` gives the read/unread state; unread count is
`messages where createdAt > lastReadAt`, so marking read is one UPDATE rather than N.

**`PosterTemplate` is the one shared, non-tenant table.** Four seeded rows matching PDF page 4.
Its `fieldSchema` JSON declares the form fields, so a fifth template is a seed change, not a
frontend release. `GeneratedPoster.inputs` stores exactly what the user typed — the renderer
composes only those values, and never generates claims about work done or events held.

**`VoterSlip.printedData` is a deliberate snapshot.** A printed slip must keep saying what the
paper says even after the roll is corrected, so the printed fields are frozen onto the row.

**`AuditLog` is append-only** — no `updatedAt`, no `deletedAt`, `onDelete: SetNull` on both
foreign keys so deleting a user can never erase what they did. Written for: every tag change,
every voter export, every Sub-ID create/revoke, every permission change, every import commit,
every file download, every admin action.

**Soft deletion** (`deletedAt`) is on orgs, users, wards, mohallas, voters, voter records, people,
teams, managers, posters and files. It is *not* on `audit_logs`, `messages`, `payments` or
`consent_records`, which are append-only by design. Every query filters `deletedAt: null`
through a Prisma extension, so forgetting the filter is not possible.

**Indexing.** Beyond the declared `@@index` lines, Phase 5 adds a raw migration enabling
`pg_trgm` with GIN indexes on `voters.name` and `voters.relation_name`, because the PDF's search
is substring matching on Devanagari names and `LIKE '%…%'` cannot use a B-tree.

**Money** is `Int` paise. Never `Float`.

---

## 7. Realtime

Socket.IO, namespace `/chat`, authenticated with the same access token in the handshake. A socket
joins `org:{organizationId}` and one room per conversation it participates in; room membership is
checked against the database on join, not trusted from the client.

| Event | Direction | Payload |
|---|---|---|
| `message:send` | client → server | `{ conversationId, body, clientNonce }` |
| `message:new` | server → room | the created message |
| `message:read` | client → server | `{ conversationId, readAt }` |
| `conversation:updated` | server → room | unread counts, last message |
| `typing:start` / `typing:stop` | both | `{ conversationId, userId }` |

Messages are written to Postgres first and emitted after commit, so a socket drop never loses a
message — the thread reloads identically over REST. `clientNonce` plus
`@@unique([conversationId, clientNonce])` makes a retried send idempotent.

---

## 8. Files and the PDF import

**Upload.** Multer to a temp path → extension *and* magic-byte check (a renamed `.exe` fails) →
size cap (PDF 25 MB, image 8 MB) → checksum → move to storage → `UploadedFile` row. Files are
never written under a web root and never served by a static handler; download is
`GET /api/files/:id/url`, which authorizes and then returns a 5-minute signed URL.

**Import pipeline** — the eleven steps from your brief, as states on `VoterImport`:

```
UPLOADED → PARSING → AWAITING_REVIEW → (user corrects) → COMMITTING → COMPLETED
                 ↘ FAILED                              ↘ CANCELLED
```

1. `pdf-parse` extracts text per page.
2. A `RollParser` strategy turns text into candidate rows. Roll layouts differ by state, so the
   parser is an interface with a registry — a new layout is a new strategy, not a rewrite.
3. Each row is validated (serial no numeric and unique in ward, name non-empty, age 18–120).
4. `dedupeHash` is computed and checked against existing voters → `DUPLICATE`.
5. Everything is written to `voter_import_rows`. **No voter row is created yet.**
6. The review screen shows valid / invalid / duplicate counts and lets the user fix invalid rows
   inline (`correctedData`) or skip them.
7. On confirm, one transaction inserts the accepted rows, creates their `VoterRecord` at
   `UNTAGGED`, recomputes ward counters and writes an audit entry.
8. The response is an honest report: imported, skipped, failed, with reasons.

Nothing is imported silently, and an invalid row is never "best-guessed" into the database.

---

## 9. Security checklist carried into Phases 3–5

* `helmet` with a CSP that does not need `unsafe-inline`
* CORS allow-list from env, credentials on, no wildcard
* rate limits: 5/15 min on login, 20/min on search, 100/min default, 10/hour on import
* argon2id for passwords and MPINs; constant-time compare everywhere
* every mutating route validated by Zod before it reaches a controller
* Prisma only — no raw SQL except the two index migrations, both parameterless
* file type checked by magic bytes, not extension
* `.env` never committed; `.env.example` committed with empty values
* **the two Phase 1 findings fixed as the first commits of Phase 4:** the public `GET /api/`
  inquiry listing is closed behind SUPER_ADMIN auth, and the leaked `MONGODB_URL` is rotated
* no personal data in URLs, logs or error messages
* audit entry on every read of a tag set, every export and every file download

---

## 10. Target folder structure

```
election-setu/
├── client/                      Next.js + TS + Tailwind
│   ├── public/ icons/ manifest assets
│   ├── src/app/                 routes exactly as §5
│   ├── src/components/          marketing · layout · dashboard · voters ·
│   │                            studio · team · settings · common
│   ├── src/hooks/               useAuth, useVoters, useDashboard, useSocket…
│   ├── src/services/            api client + one module per resource
│   ├── src/lib/                 fetcher, formatters, permissions, cn()
│   ├── src/types/               shared DTO types
│   ├── src/context/             AuthProvider, LocaleProvider, ToastProvider
│   ├── src/i18n/                en/ hi/ te/
│   └── tailwind.config.ts       brand tokens (§11)
│
├── server/                      Express + TS
│   ├── prisma/schema.prisma ✓   migrations/  seed.ts
│   └── src/
│       ├── config/              env (zod-validated), db, storage, logger
│       ├── routes/              one router per resource
│       ├── controllers/         HTTP only — no business logic
│       ├── services/            business logic — all tenant-scoped
│       ├── middleware/          auth, rbac, tenant, validate, rateLimit,
│       │                        audit, upload, error
│       ├── validators/          zod schemas (shared with the client)
│       ├── sockets/             chat namespace
│       ├── jobs/                pdfImport, posterGenerate, slipRender
│       ├── utils/               hash, token, pagination, apiError
│       ├── app.ts  server.ts
│
├── docs/                        audit · architecture · API contract
├── frontend/  backend/          the current apps — retired only once the
│                                ported marketing site is verified identical
└── .env.example  .gitignore  README.md
```

## 11. Brand tokens (Tailwind theme)

Read off the PDF screens and your current CSS.

```ts
colors: {
  navy:   { DEFAULT: '#17244a', 900: '#101a36', 700: '#2a3a67' },      // header, headings
  cream:  '#fdf6e9',                                                   // page background
  card:   '#ffffff',
  accent: { DEFAULT: '#e8912a', dark: '#c2740f' },                     // logo, FAB, banners
  status: { green: '#1f9d55', red: '#c8372d', yellow: '#e3a008', grey: '#9aa5b1' },
  muted:  '#5b6b84',
}
borderRadius: { card: '16px', pill: '9999px' }
fontFamily:   { sans: ['Poppins', 'system-ui', 'sans-serif'] }
spacing:      { row: '56px' }   // minimum touch-target row height
```

(These are read off the screenshots by eye; Phase 3 samples them at full size and corrects any
that are off.)

---

## 12. What Phase 3 does

Scaffold `client/`, configure Tailwind with these tokens, port the marketing zone page-for-page
and diff it against the current Vite build, then build the app shell — AppBar, BottomNav, the
eight screens from the PDF — against typed mock services that are swapped for real ones in
Phase 6.

**Phase 2 ends here. Approve, or tell me what to change in the schema or the API contract.**
