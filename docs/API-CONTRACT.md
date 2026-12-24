# ElectionSetu — API Contract (v1)

Base URL `/api` · all JSON · all authenticated routes take `Authorization: Bearer <accessToken>`.
Envelope, error codes and pagination rules: [PHASE-2-ARCHITECTURE.md §2](./PHASE-2-ARCHITECTURE.md).

Legend — **Access**: `public` · `auth` (any signed-in user) · `OWNER` · `MANAGER` · `SUB_ID` ·
`SUPER_ADMIN`. `A` in the audit column means the call writes an `audit_logs` row.

---

## Auth

| Method | Path | Access | Audit |
|---|---|---|---|
| POST | `/auth/register` | public | A |
| POST | `/auth/login` | public | A |
| POST | `/auth/login/mpin` | public | A |
| POST | `/auth/refresh` | cookie | |
| POST | `/auth/logout` | auth | A |
| GET | `/auth/me` | auth | |
| POST | `/auth/invite/:token/accept` | public | A |
| POST | `/auth/mpin` | auth | A |
| POST | `/auth/password` | auth | A |
| POST | `/auth/webauthn/register` · `/auth/webauthn/verify` | auth | A |

```jsonc
// POST /auth/register  — creates the organization and its ORG_OWNER together
{ "fullName": "…", "mobile": "9876543210", "password": "…",
  "organizationName": "…", "state": "…", "district": "…" }
→ 201 { "success": true, "data": { "user": {…}, "organization": {…}, "accessToken": "…" } }
   Set-Cookie: refreshToken=…; HttpOnly; Secure; SameSite=Lax; Path=/api/auth

// POST /auth/login
{ "mobile": "9876543210", "password": "…" }
→ 200 { "success": true, "data": { "user": {…}, "accessToken": "…", "expiresIn": 900 } }
→ 401 UNAUTHENTICATED  — identical body and timing for unknown mobile and wrong password
→ 423 ACCOUNT_LOCKED   { "lockedUntil": "…" }

// POST /auth/login/mpin   { "mobile": "…", "mpin": "123456" }
// POST /auth/refresh      — body empty; reads the cookie, rotates, returns a new access token
// GET  /auth/me
→ { "user": { "id","fullName","mobile","locale","avatarUrl","biometricEnabled" },
    "organization": { "id","name","constituency" },
    "roles": [ { "role":"SUB_ID","wardId":"…","permissions":{…} } ],
    "subscription": { "plan":"SARPANCH","planLabel":"Sarpanch Testing",
                      "status":"ACTIVE","expiresAt":"2027-01-23","wardLimit":2 } }
```

Never returned by any endpoint: `passwordHash`, `mpinHash`, `tokenHash`.

---

## Dashboard — PDF p.1 / p.7

| Method | Path | Access |
|---|---|---|
| GET | `/dashboard/summary` | auth |
| GET | `/dashboard/wards` | auth |
| GET | `/dashboard/wards/:id` | auth |

```jsonc
// GET /dashboard/summary
→ { "greeting": { "name": "ABC" },
    "totals": { "wards": 2, "voters": 722,
                "green": 0, "red": 0, "yellow": 0, "untagged": 722 },
    "subscription": { "planLabel": "Sarpanch Testing",
                      "expiresAt": "2027-01-23", "status": "ACTIVE" },
    "lastImportAt": "2026-12-01T…" }

// GET /dashboard/wards        — the expandable "वार्ड-वार स्थिति" list
→ [ { "id":"…", "number":"14", "name":"xyz xyz",
      "voterCount":311,
      "counts":{ "green":0,"red":0,"yellow":0,"untagged":311 },
      "percentages":{ "green":0,"red":0,"yellow":0,"untagged":100 } } ]

// GET /dashboard/wards/:id    — the expanded card: per-mohalla breakdown
```

Every number comes from `wards.*_count`, which the tag transaction keeps in step. Nothing on this
screen is computed in the client and nothing is hardcoded.

A `MANAGER` or `SUB_ID` receives only their assigned wards, and `totals` is the sum over those
wards — not the organization total.

---

## Voters — PDF p.2

| Method | Path | Access | Audit |
|---|---|---|---|
| GET | `/voters` | auth (scoped) | A if `limit>100` or export |
| GET | `/voters/:id` | auth (scoped) | |
| POST | `/voters` | OWNER, MANAGER | A |
| PUT | `/voters/:id` | OWNER, MANAGER | A |
| DELETE | `/voters/:id` | OWNER | A (soft) |
| PATCH | `/voters/:id/tag` | auth (scoped) | A |
| PATCH | `/voters/:id/note` | auth (scoped) | A |
| POST | `/voters/export` | OWNER | A |
| GET | `/voters/filters` | auth | |

```
GET /voters?q=रमेश&father=सुरेश&wardId=…&mohallaId=…&tag=GREEN&gender=&ageMin=&ageMax=
           &page=1&limit=20&sort=serialNo
```

```jsonc
→ { "success": true,
    "data": [ { "id":"…", "serialNo":2, "name":"रमेश", "relationName":"सुरेश",
                "relationType":"पिता", "age":42, "gender":"MALE",
                "houseNo":"12", "ward":{"id":"…","number":"14"},
                "mohalla":{"id":"…","name":"मोहल्ला A"},
                "tag":"GREEN",
                "mobile":null,          // omitted entirely without voters.viewMobile
                "note":null } ],
    "meta": { "page":1, "limit":20, "total":5000, "totalPages":250 } }
```

`q` matches `name`; `father` matches `relationName`; both case-insensitive substring, served by
the `pg_trgm` GIN index. `limit` max 100. A request outside the caller's ward scope returns
`200` with an empty page, not `403` — a 403 would confirm the ward exists.

```jsonc
// PATCH /voters/:id/tag   { "tag": "GREEN" }
→ { "data": { "id":"…", "tag":"GREEN", "taggedAt":"…", "taggedBy":{"id","fullName"} } }
```

One transaction: write `voter_records.tag`, adjust the ward counters, insert the audit row.

```jsonc
// POST /voters/export   { "wardId":"…", "format":"csv", "reason":"booth slips" }
→ 202 { "data": { "jobId":"…" } }     // OWNER only; audited with filters and row count
```

---

## Wards, mohallas, booths

| Method | Path | Access |
|---|---|---|
| GET POST | `/wards` · `/wards/:id` (GET PUT DELETE) | GET auth · write OWNER |
| GET POST | `/wards/:wardId/mohallas` | GET auth · write OWNER |
| PUT DELETE | `/mohallas/:id` | OWNER |
| GET POST | `/booths` · `/booths/:id` (PUT DELETE) | GET auth · write OWNER |

`POST /wards` returns `402 SUBSCRIPTION_REQUIRED` once `wardLimit` is reached — PDF page 7 shows
"Wardpanch Active (1 वार्ड)", so the limit is a real constraint, enforced server-side.

---

## PDF import — Module 6

| Method | Path | Access | Audit |
|---|---|---|---|
| POST | `/imports` (multipart) | OWNER | A |
| GET | `/imports` · `/imports/:id` | OWNER | |
| GET | `/imports/:id/rows` | OWNER | |
| PATCH | `/imports/:id/rows/:rowId` | OWNER | |
| POST | `/imports/:id/commit` | OWNER | A |
| POST | `/imports/:id/cancel` | OWNER | A |

```jsonc
// POST /imports     multipart: file=<pdf>, wardNumber=14
→ 202 { "data": { "id":"…", "status":"PARSING" } }

// GET /imports/:id   — poll, or listen on the socket
→ { "data": { "id":"…", "status":"AWAITING_REVIEW",
              "totalRows":311, "validRows":298, "invalidRows":6, "duplicateRows":7 } }

// GET /imports/:id/rows?status=INVALID&page=1
→ { "data":[ { "rowNumber":44, "status":"INVALID",
               "rawData":{ "serialNo":"4a", "name":"मोहन", "relationName":"" },
               "errors":[ { "field":"serialNo","message":"Not a number." },
                          { "field":"relationName","message":"Required." } ] } ] }

// PATCH /imports/:id/rows/:rowId   { "correctedData": { "serialNo": 44, "relationName": "सुरेश" } }
→ re-validates that row and returns its new status

// POST /imports/:id/commit   { "skipInvalid": true, "skipDuplicates": true }
→ { "data": { "imported":298, "skipped":13,
              "failures":[ { "rowNumber":44, "reason":"Serial 44 already exists in Ward 14." } ] } }
```

`commit` is rejected unless the import is `AWAITING_REVIEW`, so nothing is imported before the
user has seen the preview.

---

## Team — PDF p.5

| Method | Path | Access | Audit |
|---|---|---|---|
| GET POST | `/team/sub-ids` | OWNER, MANAGER | A on POST |
| GET PUT DELETE | `/team/sub-ids/:id` | OWNER, MANAGER | A |
| POST | `/team/sub-ids/:id/revoke` | OWNER | A |
| POST | `/team/sub-ids/:id/resend-invite` | OWNER | A |
| PUT | `/team/sub-ids/:id/permissions` | OWNER | A |
| GET POST | `/team/managers` | OWNER | A on POST |
| GET PUT DELETE | `/team/managers/:id` | OWNER | A |
| PUT | `/team/managers/:id/wards` | OWNER | A |
| GET POST | `/teams` · `/teams/:id` | OWNER | A |

```jsonc
// POST /team/sub-ids
{ "fullName":"…", "mobile":"9876543210",
  "wardIds":["…"], "mohallaIds":["…"],
  "duty":"बूथ 4 — door to door",
  "permissions":{ "voters.tag":true, "voters.viewMobile":false } }
→ 201 { "data": { "id":"…", "status":"INVITED", "inviteSentTo":"98*****210" } }
```

The MPIN is generated server-side, hashed with argon2id, and sent by SMS. It is **not** in the
response, not in the logs and not in the audit metadata. `inviteSentTo` is masked.

`DELETE` is a soft delete; `revoke` additionally kills every refresh-token family for that user,
so a revoked worker is signed out of their phone within one access-token lifetime (15 min).

---

## Queries / chat — Module 6c

| Method | Path | Access |
|---|---|---|
| GET | `/conversations` | auth |
| POST | `/conversations` | OWNER, MANAGER |
| GET | `/conversations/:id` | participant |
| GET | `/conversations/:id/messages` | participant |
| POST | `/conversations/:id/messages` | participant |
| POST | `/conversations/:id/read` | participant |

```jsonc
// GET /conversations
→ [ { "id":"…", "member":{ "id","fullName","avatarUrl" },
      "lastMessageText":"ward 14 done", "lastMessageAt":"…", "unreadCount":3 } ]

// GET /conversations/:id/messages?cursor=<messageId>&limit=30   (newest first)
→ { "data":[ { "id","senderId","body","createdAt","attachment":null } ],
    "meta": { "nextCursor":"…" } }

// POST /conversations/:id/messages
{ "body":"…", "clientNonce":"uuid-v4" }
→ 201 — then broadcast as `message:new`. Re-posting the same nonce returns the original 201.
```

Socket events: [PHASE-2-ARCHITECTURE.md §7](./PHASE-2-ARCHITECTURE.md).

---

## Creative studio — Modules 3, 4, 5

### Additional people + consent

| Method | Path | Access | Audit |
|---|---|---|---|
| GET POST | `/people` | OWNER, MANAGER | A |
| GET PUT DELETE | `/people/:id` | OWNER, MANAGER | A |
| GET POST | `/people/:id/consents` | OWNER, MANAGER | A |
| POST | `/people/:id/consents/:consentId/revoke` | OWNER, MANAGER | A |

`mobile` and `photoUrl` are omitted from every response unless a `GRANTED`, unexpired
`ConsentRecord` exists for the matching purpose. The filter is in the serializer, so an endpoint
cannot leak them by forgetting to check.

### Posters

| Method | Path | Access |
|---|---|---|
| GET | `/poster-templates` | auth |
| GET POST | `/posters` | OWNER, MANAGER |
| GET DELETE | `/posters/:id` | OWNER, MANAGER |
| POST | `/posters/:id/regenerate` | OWNER, MANAGER |

```jsonc
// POST /posters
{ "templateId":"…", "title":"…",
  "inputs": { "candidateName":"…", "designation":"…", "message":"…", "eventDate":"…" },
  "sourceFileId":"…" }
→ 202 { "data": { "id":"…", "status":"GENERATING" } }
→ poll GET /posters/:id until "READY", then outputFileId → GET /files/:id/url
```

The renderer composes only the values in `inputs`. It does not write achievements, endorsements
or event details that the user did not supply, and the provider prompt is built from those
fields alone.

### Voter slips and ballot paper

| Method | Path | Access | Audit |
|---|---|---|---|
| GET POST | `/slip-batches` | OWNER, MANAGER | A |
| GET | `/slip-batches/:id` · `/slip-batches/:id/slips` | OWNER, MANAGER | |
| GET | `/slip-batches/:id/pdf` | OWNER, MANAGER | A |
| POST | `/ballot-paper/preview` | OWNER, MANAGER | |

```jsonc
// POST /slip-batches
{ "name":"Ward 14 slips", "wardId":"…",
  "filters": { "mohallaId":"…", "tag":"GREEN" },
  "branding": { "candidateName":"…", "partyName":"…", "symbolFileId":"…", "slogan":"…" } }
→ 202 { "data": { "id":"…", "status":"GENERATING", "slipCount":311 } }
```

Generating a batch is authorized against the caller's ward scope, and the download is audited —
a slip run is a bulk export of personal data in print form.

---

## Settings — PDF p.6

| Method | Path | Access |
|---|---|---|
| GET PUT | `/settings` | auth |
| GET PUT | `/settings/profile` | auth |
| PUT | `/settings/language` | auth |
| PUT | `/settings/notifications` | auth |
| GET PUT | `/settings/election` | OWNER |
| POST | `/settings/sync` | auth |
| GET | `/subscription` | OWNER |
| GET | `/subscription/plans` | auth |
| POST | `/subscription/checkout` | OWNER |
| GET | `/notifications` · POST `/notifications/:id/read` | auth |

`PUT /settings` accepts only the caller's own preferences (locale, notifications, biometric).
Election-wide settings are a separate OWNER-only route, so a Sub-ID cannot change the polling
date from their own settings screen.

---

## Files

| Method | Path | Access |
|---|---|---|
| POST | `/files` (multipart) | auth |
| GET | `/files/:id/url` | auth + ownership | A |
| DELETE | `/files/:id` | uploader or OWNER | A |

Limits: PDF 25 MB, image 8 MB. Type is decided by magic bytes, not by extension or by the
client's `Content-Type`. `GET /files/:id/url` returns `{ "url": "…", "expiresIn": 300 }`.

---

## Admin — PDF p.7, Module 8

All `SUPER_ADMIN`, all audited.

| Method | Path |
|---|---|
| GET | `/admin/stats` |
| GET | `/admin/organizations` · `/admin/organizations/:id` |
| GET POST PUT | `/admin/users` · `/admin/users/:id` |
| POST | `/admin/users/:id/suspend` · `/restore` |
| GET PUT | `/admin/subscriptions` · `/admin/subscriptions/:id` |
| GET | `/admin/wards` |
| GET | `/admin/audit-logs?organizationId=&actorId=&action=&from=&to=` |
| GET | `/admin/system/health` |
| GET PUT | `/admin/inquiries` ← **replaces the current public `GET /api/`** |

```jsonc
// GET /admin/stats
→ { "users":{"total":0,"active":0}, "organizations":{"total":0},
    "wards":{"total":0}, "voters":{"total":0},
    "subscriptions":{"active":0,"expiringIn30Days":0},
    "imports":{"last30Days":0} }
```

`/admin/*` is the only place where a query may name an `organizationId`, and the role check for
it runs before the tenant middleware is bypassed.

---

## Rate limits

| Route | Limit |
|---|---|
| `/auth/login`, `/auth/login/mpin` | 5 / 15 min per IP + per mobile |
| `/auth/refresh` | 30 / 15 min |
| `/voters` (GET) | 20 / min |
| `/imports` (POST) | 10 / hour |
| `/posters` (POST) | 20 / hour |
| `/conversations/:id/messages` | 60 / min |
| everything else | 100 / min |

---

## Not in v1

Bulk SMS (PDF page 3 shows "Coming soon" — the screen ships with that state and no endpoint),
payment webhooks beyond a stub, and push notifications. Each is listed here so that "it is
missing" is a decision on the record rather than an oversight.
