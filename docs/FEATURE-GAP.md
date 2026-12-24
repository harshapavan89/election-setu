# Feature gap against the published app

Measured against the Google Play listing for `com.electionapp.election_app_mobile`
(ElectionSetu, Bhaskar Jangid) as of 23 Dec 2026, and its eight store
screenshots.

The **UI** now matches — see [PHASE-5-MOBILE-APP.md](./PHASE-5-MOBILE-APP.md).
This is the functional remainder, in the order I would build it.

## Missing outright

### 1. Voting-day mode
The listing's own heading: *"a dedicated voting-day workflow … including
offline voter search and real-time marking of voting status."*

Nothing of this exists here. It is the largest single gap and the one that
matters most on the day. It needs:

* A `hasVoted` flag per voter, separate from the campaign tag.
* A booth-scoped screen a Sub-ID opens and works from all day.
* Marking that works with no signal and reconciles later — which means a
  write queue, not just cached reads.
* A live count per booth for the admin, and conflict rules for two workers
  marking the same voter.

### 2. EPIC / Voter ID and photographs
The listing promises voter name, father's/husband's name, **EPIC number**,
serial, house number, age, gender, part/ward, locality **and photograph**.

Our `Voter` type has no `epic` and no photo. Both need a schema change, a
parser change in the PDF importer, and new fields on the voter card and
detail screen.

### 3. Search by EPIC
Follows from 2. Serial-number search now works — typing a serial into the
name box finds that voter — but EPIC cannot be searched because the client
has no such field. Note the server's `Voter` model already has
`epicNumber`; it is the import parser and the client that are missing.

### 4. Offline write queue
Mock data makes the app *look* offline-capable, and the bundle genuinely
loads with no network. But a tag change made on a dead connection is lost.
Real offline-first means IndexedDB, an outbox, and a sync with conflict
rules.

## Partly there

| Feature | State |
|---|---|
| Champion management | We have Sub-IDs and Managers. The listing names "Champion" as its own role with its own permissions. |
| Part / locality | Ward and mohalla exist; "part" (the roll's own subdivision) does not. |
| Analytics | The dashboard shows totals and per-ward bars. The listing promises area-wise analytics over field activity and contact progress. |
| A4 voter slips | The screen collects the batch; it produces print-ready data, not a paginated A4 layout with candidate photo and symbol. |
| Election scales | Ward → Panchayat → Municipal → Assembly → Parliamentary is a plan-level concept the data model does not carry. |
| Bulk SMS | Screen exists and says "coming soon". No provider. |
| Poster generation | Saves the request; no image provider connected. |

## Done since this was written

* **Cross-script name search** — the roll is in Devanagari or Telugu and
  workers type Latin, so no name search worked at all. Fixed on both the
  client and the server; see [AUTH-FLOW.md](./AUTH-FLOW.md).
* **The real sign-in flow** — role chooser, separate Admin and Volunteer
  logins, OTP, MPIN, the four-post sign-up wizard, and the Help screen.

## Already matching

Voter list digitisation (PDF upload → review → commit), the four-way survey
tagging, ward/mohalla views, the campaign dashboard, role-based access,
team chat, settings and subscription display.

## Note on sequencing

1 and 2 both touch the `Voter` schema. Doing them in one migration is
cheaper than two, and 3 then costs almost nothing. 4 is independent and can
run alongside.
