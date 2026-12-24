# ElectionSetu — Phase 4: Backend

Express 5 + TypeScript + Prisma, in `server/`. 46 endpoints across 11 routers.
The original `backend/` (Mongo) is untouched and still runs; Phase 5 migrates its
one real table and Phase 8 retires it.

## Running it

```powershell
cd server; npm install; Copy-Item .env.example .env
```

Fill in `.env` — `DATABASE_URL`, and two secrets of at least 32 characters:

```powershell
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

```powershell
cd server; npm run dev
```

`npm run smoke` boots the app with no database and checks the envelope, the 404
handler, the auth rejections, per-field validation, malformed JSON and the login
rate limit. All nine pass. It is a wiring check, not Phase 7.

Endpoints that touch Postgres cannot run until Phase 5 creates the schema.

## Structure

```
server/src/
  config/      env (validated at boot), logger (redacting), db (Prisma + soft delete)
  middleware/  requestContext, auth, rbac, validate, rateLimit, upload, errorHandler
  services/    auth, dashboard, voters, wards, import, voterRollParser, team,
               chat, poster, people, slips, settings, storage, sms
  controllers/ auth, dashboard, voters
  routes/      auth, dashboard, voters, imports, team, conversations, studio,
               settings, files, admin, inquiries
  validators/  common, auth, voters, team
  sockets/     chat (/chat namespace)
  utils/       apiError, response, pagination, hash, tokens, audit
```

## Decisions worth knowing

**Config fails loudly.** `config/env.ts` validates every variable with Zod and
exits with a readable list. A short `JWT_ACCESS_SECRET` stops the process at
boot instead of weakening every token silently.

**Tenancy is structural.** `organizationId`, roles and ward scope are read only
from the verified access token into `req.ctx`. No service accepts them from a
body or query, so a cross-tenant read is not something a handler can forget to
prevent. Ward scope is returned as a Prisma `where` fragment that a service has
to spread in — a value, not a side effect.

**Out-of-scope reads return empty, not 403.** A Sub-ID asking for a ward they
are not assigned gets an empty page. A 403 would confirm the ward exists.

**Permission absence is invisible.** A voter's `mobile` is omitted from the
response object when the caller lacks `voters.viewMobile`. Returning `null`
would still say one exists.

**Tokens.** argon2id (19 MiB, OWASP minimum) for passwords and MPINs. Access
tokens 15 minutes; refresh tokens stored as SHA-256 digests in `HttpOnly`
cookies scoped to `/api/auth`, rotated on every use. Presenting a token that was
already replaced revokes the entire family — that is what a replayed stolen
cookie looks like. Changing a password, changing a member's ward scope, or
suspending an account all revoke sessions, because scope lives in the token and
would otherwise stay stale for up to 15 minutes.

**Login does not leak accounts.** Unknown mobile and wrong password run the same
work, take comparable time and return the same message. Five failures lock the
account for fifteen minutes; the limiter is keyed on IP *and* mobile so neither
masks the other.

**Counters move inside the transaction.** Tagging a voter writes the record,
decrements the old ward counter, increments the new one and writes the audit row
in one transaction. `dashboardService.reconcileWardCounters` re-derives them from
the records as a nightly check — if it ever changes a number, that is a bug.

**Uploads are sniffed, not trusted.** `requireFileType` reads magic bytes and
overwrites the browser's claimed Content-Type. Files are stored outside any web
root and served only through a five-minute HMAC-signed link issued after an
ownership check, always as `attachment` with `nosniff`.

**Audit is append-only and inside the transaction** where the action is
transactional. Searching voters is itself audited — terms and result count, not
results.

## The import pipeline

Upload → store → parse → preview → correct → commit. Nothing reaches `voters`
until the user commits.

The parser (`services/voterRollParser.ts`) reads the Hindi and English label
forms it recognises. Rolls are not standardised across states, so:

* A block it cannot read becomes an **INVALID row carrying the raw text**, never
  a dropped row. The count shown is the count the PDF contained.
* If under 20% of blocks carry a name, the import **fails with a plain message**
  rather than presenting a page of empty corrections.
* A scanned PDF with no text layer fails and says so.

Duplicates are caught by `dedupeHash` — SHA-256 of ward + serial + name +
relation — against both the database and the rest of the same file, and the hash
is a unique constraint, so a race at commit time is skipped rather than
duplicated. Commit returns `{ imported, skippedDuplicates, invalid, total }`.
Editing a row re-runs validation; a DUPLICATE stays a duplicate.

## Honest gaps

These are stated in the code and in the API responses, not hidden:

| Feature | State |
|---|---|
| SMS / MPIN delivery | No provider configured. `POST /team/sub-ids` returns `mpinDelivered: false` and the MPIN is never logged or returned. |
| Poster image generation | No provider. The poster is saved as `DRAFT` with the user's text stored verbatim, and the response carries the reason. Nothing about a candidate is generated or inferred. |
| Voter slips | Output is print-ready data, not a server PDF. Devanagari needs an embedded font for correct conjuncts; the browser already has one. Bundling a font is a Phase 8 call. |
| S3 storage | Interface exists, only the local driver is implemented. |
| Bulk SMS | Not built. |

`Payment` has a model but no endpoints; subscriptions are set by an admin.

## Phase 1 findings

**Closed.** `GET /api/` returned every lead's name and mobile number
unauthenticated. `POST /api/inquiries` is now public and write-only, responding
`{ id, received: true }` rather than echoing the row. Reading moved to
`GET /api/admin/inquiries` behind `SUPER_ADMIN`, audited.

**Still open, and yours:** the live `MONGODB_URL` in `backend/.env` needs
rotating at Atlas. The working copy is also still not a git repository.

## Next

Phase 5: `prisma migrate dev`, the raw `pg_trgm` migration for Devanagari
substring search, seed data, and the Mongo→Postgres inquiry import.
