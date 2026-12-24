# ElectionSetu — Phase 3: Frontend

Built against [PHASE-2-ARCHITECTURE.md](./PHASE-2-ARCHITECTURE.md). Everything in this phase
lives in `client/`. The original `frontend/` and `backend/` folders are untouched and still run.

## Running it

```powershell
cd client; npm install; npm run dev
```

Then open <http://localhost:3000>. Sign in at `/login` with any valid 10-digit mobile and any
password of 4+ characters. `9999999999` signs in as the platform admin, which is how to reach
`/admin`.

`npm run build` and `npm run typecheck` both pass; the production build renders 40 routes.

## What is real and what is not

**Real:** every screen, component, route, filter, form, validation, loading state, error state,
empty state, the i18n layer, the permission helpers, the PWA manifest and the responsive
behaviour.

**Not real:** the data. `client/src/services/mock/` holds invented fixtures and every service
branches on `USE_MOCKS`. The branch is inside the service, so Phase 6 flips
`NEXT_PUBLIC_USE_MOCKS=false` and deletes the mock folder — no component changes.

Three places say so on screen rather than pretending:

* **AI poster** — no image provider is wired up. Submitting records a `DRAFT`; it does not
  return a placeholder image that would read as a working generator.
* **PDF import** — the file is validated in the browser and goes nowhere. Parsing is a server
  job that Phase 4 builds. The screen says the file has not been sent.
* **Team chat** — messages are held in the demo fixtures. Socket.IO arrives in Phase 6.

Bulk SMS ships as the "Coming soon" state the design specifies, with no form behind it.

## Marketing site

Ported page for page into `app/(marketing)/`, keeping the original markup and the original CSS
files (`client/src/components/marketing/*.css`). Tailwind is imported **without preflight**, so
its reset cannot restyle those pages — `globals.css` carries the original reset from
`frontend/src/index.css` instead, and list bullets are only suppressed inside `[data-zone="app"]`.

`LanguageCompat.tsx` keeps the old flat `t()` dictionary verbatim and binds it to the single
`LocaleProvider`, so the navbar's language switcher and the app share one setting without
rewriting 14 marketing components.

Four Phase 1 defects were fixed in the port:

| Phase 1 finding | Fix |
|---|---|
| `DemoForm` hardcoded `http://localhost:5000` | Reads `NEXT_PUBLIC_API_URL` |
| Navbar hash anchors broke on inner routes | Real `<Link>` routes |
| No mobile navigation below 900px | Hamburger drawer (`NavbarMobile.css`) |
| `t("categorySubtitles")[index]` rendered one letter per card | `tList()` returns a list; `t()` returns a string, so the two cannot be confused |

Empty files `AppPromotion.jsx` and `FeatureCarousel.jsx` were not carried over.

## Design fidelity

The brand tokens in `globals.css` were sampled from the PDF pixels, not guessed:
navy `#1b2a4b`, cream `#faf7f0`, accent `#e6891f`, banner `#fcf0da`, strip `#eff0f2`,
green `#207a46`, red `#b3372f`, yellow `#c58f13`, grey `#9aa1b1`.

All seven screens were rendered at 375×812 and compared against the PDF. Two differences are
deliberate:

* **Inner app bars carry no bell or display toggle.** The design shows those only on the two
  dashboard screens; rendering them on inner pages also stole the width the title needs.
* **The demo data is partly tagged** (58 green / 18 red / 34 yellow / 612 untagged of 722).
  The PDF screenshot is a fresh account at 0/0/0/722, which would leave the progress bars and
  status pills impossible to review.

Bottom navigation is `NAV_BY_ROLE` in `components/layout/navConfig.ts` — the admin's Slips slot
is one entry in a config, not a second component.

## What Phase 4 does

Scaffold `server/`, run the Prisma migrations against Postgres, and build the API in
[API-CONTRACT.md](./API-CONTRACT.md) — starting with closing the public `GET /api/` inquiry
listing and rotating the leaked MongoDB credential.
