# Sign-in, sign-up and name search

Built from the five screenshots of the published app (`com.electionapp.
election_app_mobile`) and the text of its own Help screen, which is the
specification for who may create an account and how.

## Who are you?

Sign-in starts at `/welcome`, not at a form. An Admin and a Volunteer need
different screens, because **a Volunteer cannot create an account** — only
their Admin can add them. One combined form with a "Create account" button
would be wrong for half the people who open the app.

```
/welcome ─┬─ /login/admin     ── mobile ─┬─ /login/mpin ── MPIN ──────────┐
          │                              └─ /login/otp ── OTP ── MPIN ────┤
          │        └─ /signup ── 3 steps ── OTP + MPIN + terms ───────────┤
          │                                                               ├─ /dashboard
          └─ /login/volunteer ── mobile ─┬─ /login/mpin ── MPIN ──────────┤
                                         └─ /login/otp ── OTP ── MPIN ────┘
/help/login  (reachable from every screen in the flow)
```

The mobile-number step is one component, `components/auth/MobileStep.tsx`.
Admin and Volunteer differ only in the title, what an unknown number means,
and whether "Create account" is offered.

An account with no MPIN yet is sent through the OTP first and then chooses
one, which is exactly what the Help screen promises a new Volunteer.
"Forgot your MPIN?" uses the same two screens to set a new one.

## Sign-up

Three steps, matching the Help screen:

1. Name, email, mobile, post.
2. Depends on the post — `fieldsFor()` in `app/signup/page.tsx` is the whole
   rule:

   | Post | Step 2 |
   |---|---|
   | Sarpanch | state, district, mandal, village, total wards |
   | Ward Member | the same, plus your own ward |
   | MPTC Member | state, district, mandal, constituency number |
   | ZPTC Member | state, district, constituency number |

3. OTP, a 4–6 digit MPIN entered twice, and the terms.

The state → district → mandal → village selects cascade, and both escape
hatches the Help screen promises are there: "My village is not in the list"
reveals a free-text field, and "My number is not listed" is an option on the
constituency select. Total wards carries the warning that it cannot be
changed later.

## Demo credentials

`services/mock/accounts.ts`. They exist because the Android build ships with
no server; each is a fixed demo value that grants nothing outside the bundle.
The sign-in screens list them on screen while the mock layer is on, so there
is nothing to look up.

| Who | Mobile | MPIN |
|---|---|---|
| Admin (campaign owner) | 9876543210 | 1234 |
| Platform admin | 9999999999 | 9999 |
| Volunteer — Manager | 9876500001 | 1111 |
| Volunteer — Sub-ID | 9876500002 | 2222 |
| Volunteer — never signed in | 9876500003 | none; OTP `123456`, then choose one |

The OTP is always `123456`.

## Searching a name across scripts

The roll is in Devanagari or Telugu; campaign workers type on a Latin
keyboard. `v.name.toLowerCase().includes(q)` could never match "Ramesh"
against "रमेश", so a search for any name returned nothing.

`lib/translit.ts` reduces both sides to one key: transliterate to Latin,
then fold. The fold is deliberately lossy — "Geeta", "Gita" and "Geetha" are
one person to a search box:

* doubled Latin long vowels (`ee` → `i`, `oo` → `u`), so Geeta = Gita;
* aspirates to their base (`th` → `t`, `bh` → `b`, `sh` → `s`, …), so
  Geetha = Gita;
* letters that stand in for one another (`w`/`v`, `z`/`j`, `y`/`i`);
* **every "a" but an initial one**. Hindi deletes medial schwas in speech
  but not in script, so कमला is typed "Kamla" as often as "Kamala" and
  रामप्रसाद comes out "Ramprasad". An initial vowel is never dropped, which
  is what keeps Anita from matching Sunita.

Telugu ఏ and ఓ are long *e* and *o*, not the English "ee" and "oo" — getting
that wrong made రమేష్ fold to "rmis" instead of "rmes".

The raw text is still tried first, so typing in the roll's own script stays
exact, and a serial number typed into the name box is found.

`npm run check:translit` holds it to 28 match cases and checks that the 25
demo names keep 25 distinct keys and that each Latin probe hits exactly one
of them.

### On the server

SQL `contains` cannot transliterate, so the key is stored. Migration
`20261223_voter_search_keys` adds `nameKey` and `relationNameKey` with
B-tree and pg_trgm indexes; `utils/translit.ts` is a byte-identical copy of
the client module and writes them on import; `npm run backfill:search-keys`
fills rows that predate the migration.

**Not verified.** There is no Postgres on this machine, so the server
changes are written and typechecked but have never been run. The client fix
is verified in the browser: typing "Ramesh" returns 32 रमेश voters.

## Showing a name in the chosen language

Searching across scripts was only half the problem. Picking Telugu still
left the voter list itself in Devanagari, because the names come from the
roll rather than from a dictionary.

`localizeName(value, locale)` in `lib/translit.ts` renders one in the
script the user picked, through `useLocalizedName()`. It is applied to
every name the roll supplies — voter, father or husband, mohalla, ward —
on the voter list, the voter detail, the dashboard ward cards, the team
screens, the importer and the slip builder.

| | Hindi | English | Telugu |
|---|---|---|---|
| रमेश | रमेश | Ramesh | రమేశ |
| कमला | कमला | Kamala | కమలా |
| संतोष | संतोष | Santosh | సంతోష |
| मोहल्ला A | मोहल्ला A | Mohalla A | మొహల్లా A |

Two pieces do the work:

- **`toReadableLatin`** differs from the `toLatin` used for searching,
  which is lossy on purpose. It tracks which "a"s came from a consonant's
  inherent vowel rather than from a matra and drops the one at the end of
  a word, so रमेश is *Ramesh*, not *Ramesha*, while कमला keeps its real
  final matra and stays *Kamala*. Doubled long vowels are then written
  singly: सीता is *Sita*, not *Siitaa*.
- **`toTelugu`** exploits the two blocks sharing a Brahmic order — क
  U+0915 against క U+0C15 — so all but a handful of letters are a fixed
  +0x300 apart. The range starts at U+0901 so the anusvara travels too;
  संतोष needs its ं.

Three rules this follows:

1. **A name is transliterated, never translated.** A relation *is* a word,
   so `relationType` is stored as `FATHER`/`HUSBAND` and translated; it
   used to be the literal string "पिता", which transliterated to the
   meaningless "Pita".
2. **The original stays reachable.** The roll a booth worker is holding is
   printed in its own script, so the voter detail screen shows
   "Name on the roll: रमेश" underneath whenever the rendering differs.
   The list does not — a third line per row costs more than it gives.
3. **Whatever is displayed must search back.** `check:translit` asserts
   this for all 25 demo names in all three languages: 75 round trips,
   every one of which must find its voter again.

### Not done

Ward names in the fixtures are the placeholder `xyz xyz` carried over from
the screen designs. They render as-is in all three languages because there
is nothing there to render.
