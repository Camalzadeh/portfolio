# Portfolio

Personal portfolio site — projects, work experience and academic record, with tags, attached
documents and an EN/AZ interface.

The site is written for two readers: someone deciding whether to hire, and someone reading a
research application. Since 2026-12-07 the front page is laid out like a researcher's page: name,
one-line title (*Full Stack Engineer & Researcher*), a short bio, research interests and a row of
profile links (email, CV, Google Scholar, ORCID, GitHub, LinkedIn), then **publications**, **experience**
and **selected projects**. The counters and the skill-tag cloud were removed — they changed with
every new entry and answered no question a reader has. The academic entries are evidence and live
in a filterable archive rather than on the landing page.

**Publications** are academic items whose `details` carry `venue` (and `authors`, where the
owner's name `H. Jamalov` is set in bold). Adding a paper in the panel without `venue` puts it in
the archive but not on the front page. **Experience** holds jobs only — hackathons, accelerators
and volunteering are `academic` / `extra_activities` (*Achievements & Activities*); an old
`/experience/<id>` address of a moved entry answers 308 to its new place.

Built with **Next.js 16** (App Router), **React 19**, **TypeScript**, **Tailwind CSS** and
**PostgreSQL**.

Content is edited in the built-in admin panel at `/admin`. The JSON under
`public/fixed_data/` is the original import source and is no longer the way content changes.

## Requirements

Docker only. Node, npm and PostgreSQL all run in containers — nothing is installed on the
machine.

## Running it

```bash
docker compose up -d db                              # PostgreSQL
docker compose run --rm tools npm install
docker compose run --rm tools npm run db:migrate     # apply the schema
docker compose run --rm tools npm run db:seed        # load content (see below)
docker compose --profile dev up web                  # http://localhost:3000
```

The dev server runs as its own service because the admin panel needs environment variables
that a one-off `tools` container does not carry. Local credentials are in
`docker-compose.yml` and are not secret: **admin / devonly-admin**.

The database publishes on `127.0.0.1:55442`. If that port is taken, override it:

```bash
PORTFOLIO_DB_PORT=55500 docker compose up -d db
```

Environment variables are documented in `.env.example`. In local development
`docker-compose.yml` supplies them; nothing needs to be created by hand.

## Architecture

```
src/
├── app/            # routes — every page.tsx is a SERVER component
│   ├── (site)/     # the public site — carries the navbar and footer
│   ├── admin/      # the panel — carries neither
│   ├── api/        # search and tag lookup endpoints
│   └── media/      # uploaded files, LOCAL DEVELOPMENT ONLY (see below)
├── components/
│   ├── site/       # the public site
│   └── admin/      # the panel
└── lib/
    ├── db.ts               # pg connection pool and transaction helper
    ├── site-data.ts        # every read the SITE makes
    ├── site-search.ts      # the search query, and what it does not cover
    ├── site-copy.ts        # default UI strings (the database overrides them)
    ├── lang.ts             # language, resolved on the SERVER — imports pg
    ├── lang-shared.ts      # the parts a client component may import
    ├── portfolio-data.ts   # legacy read layer, still used by the panel
    ├── admin-data.ts       # every read and write the PANEL makes
    ├── auth.ts             # password hashing and the session cookie
    ├── media-store.ts      # uploaded files on disk
    ├── sites-data.ts       # the `/sites` list
    ├── cv-fit.ts           # how many pages, estimated (no font metrics)
    ├── cv-docx.ts          # CV -> Word
    └── text-case.ts        # uppercase that knows about `i` -> `İ`
src/fonts/          # Inter, subset — embedded in generated PDFs
db/migrations/      # numbered .sql files, applied in order
scripts/            # migrate, import, verify; plus two Python one-shots
```

**The public site ships two client components: the header and the search panel.** Everything
else renders on the server.

That is a change. Every page used to have a `page.tsx` that read the database and a
`*Client.tsx` that rendered it, and the reason was the language switch: `t()` lived in a React
context, so anything that displayed text had to run in the browser. Language is now resolved on
the server from a cookie (`lib/lang.ts`), so the pages are server components again. The visible
consequence is that a search engine — and a recruiter with JavaScript disabled — now sees the
Azerbaijani content, which was never in the first render before.

**Search is a server endpoint** (`/api/search`), not client-side filtering. It used to load the
entire dataset into the browser to filter it locally, which cost every visitor 86 KB of
JavaScript on every page — including visitors who never opened it. `/api/items?tag=` is gone
with the component that called it.

**No ORM.** Queries are hand-written SQL through `pg`. The application is meant to run in a
small memory budget, and a query engine binary is a large fraction of that budget.

**Four runtime dependencies**, and three of them arrived together on 2026-09-22 when generated
CVs had to exist as files: `pg`, and `docx` (Word). The PDF side was removed again on
2026-09-23 — the browser prints it.
All four are plain JavaScript — no native module, no wasm, nothing that has to be compiled for
the image's architecture. The reasoning, including what was turned down, is under [CV](#cv).

### Reads are cached, not the render

Every read in `lib/portfolio-data.ts` is wrapped in `unstable_cache` under the `portfolio`
tag, so the database is touched when the cache expires (one hour) rather than per request.
Every write in the panel calls `updateTag('portfolio')`, which drops the cache immediately —
so a save is visible on the site on the next request, not an hour later.

`updateTag`, not `revalidateTag`: in Next 16 the latter takes a cache-life profile and
refreshes on the following request, while the former expires the entry at once and can only
be called from a Server Action. Every write here is one.

Routes are `force-dynamic`, set once in `app/layout.tsx`. **This is deliberate and should not
be removed:** the default behaviour prerenders pages at build time, and the build machine has
no database, so the build fails with `ECONNREFUSED`.

### URLs

Every item has a real page. That was not true before:

| | Before | Now |
|---|---|---|
| project | `/projects/<id>` | unchanged |
| experience | `/experience?id=<id>` | `/experience/<id>` |
| academic | `/academic/<category>?id=<id>` | `/academic/<category>/<id>` |

A query parameter is not a page: it could not be shared, a search result landed on the list
instead of the entry, and the back button behaved unexpectedly. The recommendation letter and
the certificates are exactly the things somebody would want to send a link to.

Two redirects keep the old shapes honest. `/academic/<category>` is a 308 to
`/academic?cat=<category>`, so the archive has one canonical URL instead of two renderings of
the same list. `/academic/<wrong-category>/<id>` is a 308 to the right category, so an item
cannot appear at several addresses.

**A missing page now returns 404.** It used to render "Project Not Found" with status 200,
which means a search engine treated every mistyped URL as a real page.

### The site's own address

**2026-11-27:** the site moved from `jamalzadeh.inmytime.me` to **`jamalzadeh.me`** (the apex is
canonical, `www.` redirects to it, and the old name answers with a 301 to the new one). The
address lives in one place, `src/lib/site-url.ts`, and `metadataBase`, `sitemap.xml`,
`robots.txt` and the Word document's metadata all read it. Before, it was written out in four
files, and the move meant finding all four by hand.

The address also lives in **data** — the `/sites` rows and this site's own project entry — and
in the **published CV files**. Those were changed separately: migration `0010` for the rows (see
`db/README.md`), and the links inside `public/cv/*.pdf` (and the `*.docx` copies, since removed) were rewritten in place (see
[the archive](#the-archive)).

### Design

Ink on paper, one accent, light by default — the opposite of what was here before (teal on near
black). Tokens live in `globals.css` and Tailwind maps names to them, so dark mode redefines
variables rather than repeating `dark:` on every class.

Three things were removed and each had a measured cost:

- **`framer-motion` and `lucide-react`** — the bulk of a 730 KB JavaScript payload. The six
  icons the site needs are inline `<svg>` now, and the animation is CSS.
- **`@import` to Google Fonts inside CSS** — render-blocking. Fonts come through `next/font`,
  self-hosted, with `latin-ext` subsets, which is what carries `ə`.
- **The Ysabeau TTFs** — 18 files, 3.2 MB in `public/`, two of them referenced.

`button { all: unset }` is also gone. Tailwind's preflight already neutralises button styling;
the reset additionally removed focus outlines, so keyboard users had no visible focus anywhere
on the site. `:focus-visible` now draws one.

The wordmark is preceded by the **HJ monogram** (`components/site/Logo.tsx`): the "H" in text
colour, the "J" in the accent, so it needs no dark variant. It is drawn as paths, not `<text>` —
a tab icon, a home-screen icon and an `og:image` are rendered outside the browser's font system,
where `<text>` gets whatever font is lying around, or nothing.

#### The timeline overlapped its own dates on desktop

Found 2026-09-22, and the cause is worth recording because it is a shape that recurs. One
measurement lived in three places:

| | |
|---|---|
| column width | `md:grid-cols-[8.5rem_1fr]` in two page files |
| the vertical rule | `left: 8.5rem` in `globals.css` |
| the dot | `md:left-[8.25rem]` in the same two page files |

The column is 0–8.5rem and its text is right-aligned, so a date ended on exactly the pixel the
rule occupied, and the dot (0.5rem wide) sat on the last characters. On mobile the rule is at
`left: 0`, which is why the page looked correct on a phone and broken on a laptop — the reported
symptom exactly.

The three numbers are now one: `.timeline` declares `--tl-col` and `--tl-gap`, derives
`--tl-line` as the **middle of the gutter**, and `.timeline-row` / `.timeline-dot` read them.
Changing the column width is now one edit, and the date has a full 1rem of clearance.

### Language

Two languages, one URL, decided by a `lang` cookie read in `lib/lang.ts`. UI strings resolve in
this order: **database row → default in `lib/site-copy.ts` → the key itself.** The middle step
is new; before it, a key missing from `ui_translations` rendered as `hero.cta_work` on the page.
The panel can still override any string, which is the point of keeping the table.

⚠️ `lib/lang.ts` pulls in `pg`. A client component that needs the cookie name imports
`lib/lang-shared.ts` instead. This is not theoretical — importing one constant from `lang.ts`
in `SiteHeader` dragged the whole `pg` tree into the browser bundle and broke the production
build. The import chain is the boundary, not the type.

### Schema

Eight tables: `tag_categories`, `tags`, `items`, `item_tags`, `media`, `item_translations`,
`ui_translations`, `settings`. Full commentary is in
[`db/migrations/0001_init.sql`](db/migrations/0001_init.sql) and [`db/README.md`](db/README.md).

`0003_site_v2.sql` adds no tables. It adds three things to `items`:

| Column | Why |
|---|---|
| `featured` | which projects the front page shows — a content decision, so not hard-coded |
| `summary` | one line for a card; `description` runs past 1400 characters on one entry, and cutting it mid-sentence is what the old cards did |
| `search_text` / `search_tsv` | generated columns that flatten **every** leaf value of `details` into the search index |

Search used to read `title`, `description` and `details->>'topics'` only. Tag names were not
searched at all, so `flutter` matched two items when four carry the tag. It now also joins tags,
translations and media titles — measured, `flutter` went 2 → 4.

**`pg_trgm` is deliberately not used**, so typos are not tolerated. It needs `CREATE EXTENSION`,
and on the host the `portfolio` role owns its database but is not a superuser, while the local
container runs as `POSTGRES_USER` and is. The migration would pass here and fail there — inside
the deploy chain, where the failure stops the release.

The one choice worth knowing up front: **`items.details` is `jsonb`**, because the item schema
is not fixed. A game project carries `gameplay_features`, a cryptography project carries
`cryptographic_blueprint`, a backend project carries `api_endpoints` — thirty such keys across
the set. Fields that are sorted or filtered on are real columns; the rest live in `details`
behind a GIN index.

## Admin panel

`/admin`. One user, defined by environment variables — there is no `admin_users` table and no
`sessions` table.

| Variable | What it is |
|---|---|
| `ADMIN_USERNAME` | the one account |
| `ADMIN_PASSWORD_HASH` | `scrypt.N.r.p.salt.hash` — produced by `npm run admin:hash` |
| `SESSION_SECRET` | signs the session cookie; at least 32 characters |
| `MEDIA_DIR` | where uploads are written |

```bash
docker compose run --rm tools npm run admin:hash    # prompts, prints the hash
```

The password is hashed with scrypt from `node:crypto`; the session is an HMAC-signed cookie
that carries its own expiry.

**The hash is dot-separated, not `$`-separated, and that is not cosmetic.** Docker Compose
interpolates `$` inside `env_file` values, so a `$`-separated hash arrives at the container
with half of it replaced by empty strings — measured on the host. The failure shows up as
"wrong password" with nothing in the logs. `base64url` avoids `+`, `/` and `=` for the same
family of reasons. No auth library is pulled in for one account. Changing
`SESSION_SECRET` invalidates every session, which is the only way to revoke one.

**The session check is repeated in every page and every action, on purpose.** A check in the
layout does not protect Server Actions — an action arrives as its own POST and the layout
never runs for it. Middleware is not used as the boundary either; it has been bypassed with a
header trick before (CVE-2025-29927). The check belongs next to the data.

Six sections: overview, items, tags, translations, settings, and a search across all of them.
Items carry their tags, media, dates, `details` JSON and per-language title and description.
Tags can be recategorised in bulk, which is what the 45 tags sitting in `uncategorized` after
the import need.

**Navigation carries pending-work counts** — drafts, uncategorised tags, keys with no Azerbaijani
value. They come from one query in the layout, and a count of zero renders nothing: a badge that
is always there stops being read.

**`/admin/search` searches items, tags, UI strings and settings at once.** Each section already
had its own filter, but "where did I write that word?" had no answer — a tag name, an interface
string and an item title were three separate screens. Unlike the site's search this one shows
drafts, because the panel exists to manage unpublished content. It is a plain GET form, so the
result lives in the URL and no JavaScript is involved.

**Settings no longer ask for JSON.** `socials` and `cv` have ordinary fields and the server
builds the object; an empty field is *omitted*, which is how a link is removed. `socials` also
holds the research profiles — `scholar`, `orcid`, `researchgate` — and each has a field: the save
replaces the whole object, so a key without a field would be deleted by the first save. Every other key
keeps the raw `jsonb` editor, because that is the only way to reach a key the form does not know
about.

**The translations page lists the defaults that live in `lib/site-copy.ts` and have no database
row.** The site renders those correctly already — the fallback layer sees to that — but without
the list they would be text you can change and cannot find.

⚠️ **The item form does not work without JavaScript.** It uses `useActionState` so that a
validation error does not wipe twenty filled fields, and that means it posts through the client
runtime rather than as a native form. Every other form in the panel is native.

### One CSS rule was making every form four times too tall

Found 2026-09-22, from the owner's complaint about the tags page: *"sade tagler ucun div boyda
entity qoymusan"*.

`admin.css` cannot use `@layer` — it is a separate CSS entry with no `@tailwind` directives, so
PostCSS rejects `@layer components` there. Its rules therefore sit unlayered, **after** Tailwind's
utilities. `.adm-input` carried `w-full`; `.adm-input` and `.w-36` have identical specificity
`(0,1,0)`; when specificity ties, source order wins. So **every width utility in the entire panel
was silently ignored** and every field rendered full width — five inline fields that were meant to
sit side by side stacked into five rows, on the tags page, the new-tag form, the category rows,
the media panel, everywhere.

The fix is one selector: `:where(.adm-input)` has **zero** specificity, so any utility beats it
while the `w-full` default still applies where nothing overrides it. `/admin/tags` went from
5445 px tall to 3620 px, unchanged markup.

The `:focus` rules are deliberately left outside `:where()`; wrapping them would zero their
specificity too and the base rule would win.

**Tags are chips now, not table rows.** Each tag used to be a table row containing four inputs, a
select and a button — sixty forms rendered to show sixty tags. A tag is a name and a count; it is
now a chip that shows both, with a checkbox for bulk-move and a `×`. Editing opens for **one** tag
at a time via `?edit=<id>`, as a single form above the list. The filter state rides along in the
URL so saving returns to the same view.

### Media

Uploads are written to `MEDIA_DIR` and the database stores the path only. **In production
Caddy serves `/media/*` from that directory, read-only; Node never reads those files back.**
Streaming a 2.7 MB PDF through Node costs memory that a static file server spends nothing on.

`app/media/[...path]` exists for local development, where there is no Caddy, and **returns 404
in production** — if the Caddy rule is ever dropped the site should show a broken image rather
than quietly start serving files from Node.

Uploads are capped at 16 MB and limited to PDF, PNG/JPEG/WebP/GIF/AVIF and MP4/WebM. Large
video belongs in an external link, not in the volume.

A GitHub `blob/` URL entered as an external link is rewritten to `raw.githubusercontent.com`,
the same fix the old JSON importer made: `blob/` returns an HTML page, not an image, and four
images in the source data had never rendered because of it.

#### `public/fixed_data/` — names and old addresses

The certificates and photos that predate the panel live in `public/fixed_data/` and ship inside
the image; `media.storage_path` points at them as `fixed_data/…`. Since `0018` (2026-12-21)
the names follow one rule: **folders `snake_case`, files lowercase `kebab-case`, ASCII only**,
no spaces, no brackets, no owner's name repeated inside the file name. Two folder typos went
with it (`icsc_2025_qulification`, `researchs`).

The old addresses were shared outside the site — in sent CVs and application forms — so they
are not dropped: `src/proxy.ts` answers them with a **308** to the new name, from the map in
`src/lib/legacy-paths.ts` (the same pairs as the migration). The map is matched on the decoded
path, not through `next.config` `redirects()`, because the old names contain `(`, which is
pattern syntax there.

⚠️ **Only the real image showed the first version was broken.** It returned a hand-built
`NextResponse` with a relative `Location`; in the built image every old address answered 500
(`ERR_INVALID_URL` — Next parses a proxy response's `Location` as an absolute URL). It now uses
`nextUrl.clone()` + `NextResponse.redirect()`, and Next writes the same-origin target back as a
relative `location: /fixed_data/…` — measured directly and with Caddy's `Host` /
`X-Forwarded-Proto`, query string kept.

A file added here needs a `media` row (panel or migration) to appear on the site; renaming one
needs a migration for the row **and** an entry in the redirect map.

#### Attachments are shown, not listed

Both the public item page (`MediaLinks`) and the panel (`MediaPanel`) used to print a list of
URLs. Knowing what a logo looked like meant opening it; knowing what a certificate was meant
downloading it. The owner asked for the obvious thing: *"logolar filan olar altda gerek fayl kimi
girsin baxsin, pdfleri preview etmirik, etsek yaxsi olar"*.

Images now render as thumbnails in a grid. PDFs get an expandable inline preview built on
`<details>` — **no JavaScript**, and the `<iframe>` only loads when it is opened, because a
closed `<details>` is not fetched. One academic item carries six certificates; loading all of
them up front would be megabytes for a page nobody scrolled to.

⚠️ **The PDF preview is the browser's viewer, and it is not universal.** iOS Safari and some
mobile browsers show the first page or nothing at all. The download link therefore stays visible
next to every preview — the preview is extra, never the only way in. `#view=Fit` fits the whole
page in the frame; `#view=FitH` was tried first and left wide certificates cut off at the edge.

## CV

`/admin/cv` builds a CV from the database, keeps every build as a **version**, and puts one
version per language on the site at `/cv/en` and `/cv/az`.

**A version stores the content, not a reference to it.** A CV is a document you send. The one
you sent in March must not change silently in April because a project description was edited —
otherwise "the CV I sent you" and "the CV at that link" stop being the same document and nobody
notices. The price is that a version goes stale; making a fresh one is a button, and the old one
stays.

**The browser produces the PDF; the server produces the Word file.**
`/cv/<id>` is the document itself — a print-styled page with a *Print as PDF* button — and
`/cv/download/<id>/docx` renders Word from the frozen snapshot on request, stored nowhere.
`/cv/download/<id>/pdf` still answers, and redirects to the print page, so older links keep
working.

This is the third position on the same question, and all three are worth keeping:

| When | PDF made by | Why it changed |
|---|---|---|
| `0004_cv.sql` | the owner, printing the page and uploading the result | two manual steps per CV; the forgotten step left a half-published CV |
| 2026-09-22 | the server, `pdf-lib` | "every generated CV must exist in both formats" cannot be met by a manual step |
| **2026-09-23** | the browser, again — but with the button on the page | the owner's call: *"keç brauzerə, çap düyməsinə, DOCX qalsın"* |

What the third move actually buys, beyond the owner's preference: the document had **two
definitions** — this CSS and the hand-written `pdf-lib` layout — and they could drift apart
without anything failing. Now `src/app/cv/cv.css` is the only definition. The image also loses
`pdf-lib`, `@pdf-lib/fontkit` and 130 KB of subset font.

What it costs, stated plainly: **the server can no longer count pages.** `cv-pdf.ts` measured;
nothing measures now. See [Compact and full](#compact-and-full).

Puppeteer is still rejected for the same reason as before — 300 MB in the image and ~200 MB at
render time against a 192 MB ceiling. `docx` stays, because a browser cannot write a .docx.

⚠️ **The font subset went with it.** `src/fonts/` and `scripts/fonts.py` are deleted. They
existed because the standard PDF fonts are WinAnsi-encoded and have no `ə`, `ğ`, `ı`, `ş`, so a
`pdf-lib` document needed Inter embedded. The browser has no such problem: it uses the same
webfont the site already loads. If a server-side PDF ever comes back, this trap comes back
with it.
the directory. That is a heuristic, not a contract, so the Dockerfile still copies the directory
explicitly. If the heuristic ever changes, PDFs fail with ENOENT **in production only** and
development keeps working, which is the worst shape a failure can have.

**Measured in the published image**, against a real version and the dev database (2026-09-22):

| | |
|---|---|
| idle | 54.6 MiB |
| after serving pages | 76.7 MiB |
| after 20 documents (10 PDF + 10 DOCX) | 107.1 MiB |
| after 60 PDFs, then 40 at once | 109.6 → 113.7 MiB |

It plateaus; there is no leak, and the ceiling on the host is 192 MB. The numbers come from a
container with **no memory limit**, so they show what the process wants, not what it would be
squeezed into — under a 192 MB cgroup the collector runs harder and the figures would be lower.

The Word file names Calibri and embeds nothing: DOCX resolves fonts on the machine that opens it,
every Word install has Calibri, and none has Inter. The source CVs are set in Calibri too.

Uploading a PDF or DOCX to a version still works and now means *replace*: if a file is attached,
the site serves it instead of the generated one.

**Section headings go through `upperCase(text, lang)`, not `toUpperCase()`.** Measured on Node 24:
`'Təhsil'.toUpperCase()` is `TƏHSIL`, which is wrong in Azerbaijani; `toLocaleUpperCase('az')`
gives `TƏHSİL`. The site hits the same trap in CSS and solves it with `<html lang>`; a generated
document has no CSS.

**One active version per language is a database rule**, a partial unique index on
`(lang) WHERE is_active`, not application code. Activating is two updates — turn the old one
off, turn the new one on — and a failure between them would otherwise leave two active versions
or none, while the site expects exactly one row.

**Skills are counted from the selected items, not globally.** Counting globally put
`Algorithms · Data Structures · Olympiad · UFAZ · Math` at the top with Flutter sixteenth,
because 27 of the 37 items are academic. A CV for a backend role should not open with
"Olympiad".

### The archive

**2026-11-27 — links inside the ready files point at the new address.** The PDFs and Word
files in `public/cv/` were made by the owner in Word / LibreOffice, so there is no generator to
re-run. The hyperlinks were rewritten in place instead: in each PDF only the `/URI` of the link
annotations changed (every page rendered before and after and compared — identical), in each
DOCX only the relationship targets and field codes. The address was never visible text, only
link targets. ⚠️ The Word **originals** the owner keeps outside the repository still carry the
old links, so the next export from them brings the old address back — fix the hyperlinks there
before exporting again. The old name redirects to the new one, so a stale link is not dead.

**2026-12-08 — no Word files.** The owner's call: *"word saxlamağa heç ehtiyac yox, sil hamısını"*.
The `.docx` copies were removed from `public/cv/` and from `db/cv-archive.json`, and migration
`0015` clears `docx_path` on rows that pointed at them; every ready CV is PDF only. Generated
versions can still be downloaded as Word (`/cv/download/<id>/docx`, rendered on request).

`/cv` lists every CV marked public. It exists because the owner does not keep one CV — there are
seventeen, one per role, and a Flutter team and a backend team do not read the same page. They
live in the same table as generated versions (`kind = 'file'`), so the site sorts and renders one
list instead of merging two.

**Which ones appear is a database decision, not a code one.** The *Hazır CV arxivi* button on
`/admin/cv` loads all seventeen with `is_public = false` except the one the owner named best, and
the panel toggles the rest. See `db/README.md` for why `is_active` and `is_public` are separate
columns.

⚠️ **That import used to be a script run on the host, and that was the wrong place.** It was
`scripts/import-cvs.mjs`, to be run once by hand after a deploy. On 2026-09-22 the result was
measured: the deploy went out, the command was never run, and the panel showed no CVs at all.
The owner's report was *"bckde cv lerimi demisdim qoyasan orda hec biri yox idi"*. A step that is
invisible from the only surface the owner uses is a step that does not happen. The script is gone;
the logic lives in `src/lib/cv-import.ts` and the panel calls it. Re-running it is safe — a `file`
row with the same label and language is updated rather than duplicated, and `is_public` is only
written when a row is **created**, so a CV the owner chose to show is never hidden again by an
import.

`/cv/download/<id>/<format>` takes either a language code (`en`, `az` → the active version) or a
version number. A numbered request is refused unless that version is public or active — otherwise
counting upwards would hand out CVs still being prepared in the panel.

⚠️ **…with one exception, and it was a bug before it was an exception.** A version that is neither
active nor public is still served **to a signed-in owner**. Without that, every freshly generated
version 404'd on its own panel page — *"pdf kimi bax basiram olmur docx kimide olmur nedense"* —
because a new version starts neither active nor public. The check exists to stop visitors
enumerating drafts, and the owner is not a visitor: they are already looking at the full content
of that version one page up. Those responses carry `Cache-Control: private, no-store` so no
intermediate cache can hand a draft to anyone else.

### Compact and full

Every generated version carries a **mode** (`options.mode`), chosen when it is created:

| Mode | What it does |
|---|---|
| `compact` | fits the document onto **one page** — font sizes, leading and spacing shrink together until it fits |
| `full` | fixed size; however much there is, that is how many pages |

⚠️ **`compact` no longer measures — it estimates, and the human closes the loop.**

The old engine laid the document out at six scales in a dry run and took the largest that
produced one page. That engine is gone with the server PDF. Two things replaced it:

1. `src/lib/cv-fit.ts` — the same arithmetic without font metrics, using an average glyph
   width. It was calibrated against the deleted engine's answers before deletion
   (`scripts/fixtures/cv-fit-known-answers.json`, 16 cases): `node scripts/cv-fit-check.mjs`
   reports **16/16**. That proves less than it looks — all eight cases are built from one CV's
   entries — and it models the *pdf-lib* layout, not the browser's.
2. A **size control on the print page** (`−` / `+`, and `?scale=` in the URL). The browser's
   print preview shows the real page count, so the person adjusting it can see the answer the
   server cannot compute.

Measured on 2026-09-23 with headless Edge (`--print-to-pdf`, A4, the owner's real CV, pages
counted with PyMuPDF):

| scale | pages | smallest text |
|---|---|---|
| 1.00 | 2 | 7.82 pt |
| 0.90 | 2 | 7.05 pt |
| 0.85 | 2 | 6.65 pt |
| **0.80** | **1** | 6.26 pt |
| 0.78 | 1 | 6.11 pt |

So the old engine's answer for this CV — 0.95, one page — gives **two** pages in a browser.
Handing a dead layout's number to a live one would have been inventing precision.

⚠️ **That table is what `cv.css` looks like *after* it was tightened.** With the original
spacing the fit point was 0.75, where the smallest text is 5.87 pt — under the 6 pt floor the
old engine deliberately refused to cross. `line-height` went 1.45 → 1.32 (the old engine's
leading) and the section/entry margins narrowed, which moved the fit point up to 0.80 and the
text to 6.26 pt. The page was styled like a web page; it is a document.

`printScaleFor()` turns the estimate into that starting point (`× 0.84`, from the table above).
It is a starting point, not a promise, and the page says so.

⚠️ **Nothing is ever dropped to make it fit.** Sizes shrink; entries do not disappear. Silently
cutting content where the owner cannot see it would be worse than a second page.

⚠️ **Word still cannot be promised one page** — Word paginates when it opens the file and the
server never sees the result. `cv-docx.ts` shrinks by the ratio `cv-fit.ts` estimates. The panel
says "shrunk by the same ratio", not "fits".

`?mode=compact` or `?mode=full` on the download URL overrides the stored mode. It changes
**layout only** — the snapshot stays frozen, so the words are identical — which is how the panel
offers both without regenerating the version.

⚠️ `public/cv/` and the `/cv/[ref]` route share an address space. Next serves the static file
first, so `/cv/humbat-jamalov-backend.pdf` is a file and `/cv/en` is a page. Dropping a file named
`en.pdf` in there would hide the page. `/cv` itself is a page and lives in the `(site)` group, so
it carries the site chrome; `/cv/[ref]` deliberately does not, because it is a document meant for
printing.

## Live sites

`/sites` lists what is running: InMyTime, Maktap, KDC, Research Assistant, AstemLab and this
site. Rows come from the `sites` table and are edited at `/admin/sites` — order, description in
both languages, stack, and whether the row is shown at all.

**The animation is CSS.** The page is a server component and ships no JavaScript; cards fade up
one after another using `animation-delay` set inline, because the number of rows comes from the
database and Tailwind's arbitrary values have to be known at build time.

`prefers-reduced-motion` switches all of it off — the global rule in `globals.css` shortens
animations, and the block next to `.site-card` also stops the pulsing dot from looping and the
card from moving on hover.

Two rows carry a `note`: `upstream` (the engine under Research Assistant is not ours) and
`vercel` (AstemLab left this server). Those two strings are translated; anything else written in
the panel is shown as typed, because a page that breaks on an unknown note is worse than one that
shows it untranslated.

### The route map

Each card carries a **tree of that site's routes** — what pages exist and which sits under which.
The first version of this page was only cards (name, address, one sentence); what the owner asked
for was the inside of each site: *"tree kimi her sitein mapi kimi olsun yeni hansi roputelari var
hardan hara getmek olur"*.

Rows live in `site_routes` and are edited per site at `/admin/sites`.

**There is no `parent_id` column.** The tree is derived from the path: the parent of
`/polls/create` is `/polls`, because that is the longest stored prefix. A parent column would
store the same fact twice, and the two would eventually disagree — rename a path and the parent
link goes stale with nothing to notice it.

⚠️ **Intermediate nodes are never invented.** If only `/a/b/c` is stored, only `/a/b/c` appears;
`/a` and `/a/b` are not synthesised. They have not been checked, and inventing them shows sections
that may not exist — `research-assistant` has `/api/ask`, while `/api` itself is a 404. The tree
builder is covered by four known-answer cases (nesting, a lone deep path, trailing slashes,
`sort_order` beating alphabetical order).

`kind` decides whether a node is a link:

| `kind` | On the page |
|---|---|
| `page` | a link |
| `auth` | a link, labelled "sign-in required" — so a visitor landing on a login form does not read it as a fault |
| `api` | **not** a link; a JSON response is nothing to open in a browser, and one of them is `POST` |
| `dynamic` | **not** a link; `/polls/<id>` has no concrete address to point at |

**Every seeded route was requested over HTTP before being written down.** The KDC rows are marked
`auth` because they answered `302 → /auth`; AstemLab's came from its own `sitemap.xml`; Maktap's
from its navigation, since that repository is not on this machine.

The connector lines are CSS borders, not `├─` characters — a screen reader would otherwise read
the box-drawing as text, and the alignment would drift with the font.

**The card is no longer one big link.** It could not stay one: a link inside a link is invalid
HTML and browsers each repair it differently. The title is the link now, and so is every branch.

## Installable on a phone

The site is a minimal PWA. Chrome shows "Install app" only when all of these hold, and before
2026-09-22 the first two were missing — which is why the owner tried and saw nothing:

| | |
|---|---|
| `manifest.webmanifest` | `src/app/manifest.ts` — name, `start_url`, `display: standalone` |
| icons ≥ 192 and 512 px, PNG | `public/icons/` — **SVG does not count** for this check |
| a service worker with a `fetch` handler | `public/sw.js` |
| HTTPS | Caddy |

**It does not work offline, on purpose.** Pages are rendered per request from the database, so a
cached page starts lying within hours — a stale CV, a project that no longer exists. The worker
serves `/offline` when navigation fails and caches nothing else except `/_next/static/`, whose
filenames are content-hashed and therefore cannot go stale. `/admin`, `/api` and `/media` are
never cached: the panel is one person's login, and media is megabytes of PDF.

The worker registers **in production only** — under `next dev`, cache-first on `/_next/static/`
would serve stale modules after every edit. Testing it means building the image and running it,
not `npm run dev`.

Icons are generated by `scripts/icons.py` from the same geometry as `src/components/site/Logo.tsx`
and `src/app/icon.svg`. Three files, one shape: a browser tab cannot call a React component and a
manifest will not take an SVG, so the monogram is written out three times and the script keeps
them identical. The maskable icon is a fourth rendering at 62% — Android crops to a mask and
anything near the edge is lost.

## The portrait

The photo on the home page comes from `settings.profile` in the database and is uploaded at
`/admin/settings`. When the key is empty the site falls back to `public/profile.jpg`, so a fresh
database is never a missing face, and "Revert to default" in the panel deletes the upload and
brings that file back.

It was worth doing because of how it broke: the photo used to be `public/IMG_8616.jpg`, hard-coded
in the old home page. The 2026-09-21 rebuild dropped the hero that used it and nothing else
referenced it, so a 2.7 MB file sat in every image for a day doing nothing. The replacement is
640×640 and 83 KB.

`next/image` is not used, here or in the panel. The optimiser decodes images inside the serving
process and the container ceiling is 192 MB; the file is served by Caddy from `/media/…` anyway.
Width and height are set on the tag so the layout does not jump while it loads.

## Content

Content lives in PostgreSQL and is edited in the panel. A fresh database (local development,
CI, a new host) is filled from **`db/seed.sql`** — the live site's published content, exported
from the database itself:

```bash
npm run db:migrate && npm run db:seed     # fill an empty database
npm run db:seed:export                    # rewrite db/seed.sql from the database it points at
```

**Loading the seed replaces the content tables** (`TRUNCATE` first). It is for filling a
database from nothing, not a sync. `cv_versions` is left alone — CVs come from the archive
button in the panel.

The seed records the migration it was exported at and `db:seed` refuses a database on any other
one: an old seed would leave new columns empty, a new seed would break on an old schema. After
adding a migration, re-export.

What the export leaves out, because this repository is public: items with
`published = false` and every tag, translation and media row attached to them; `cv_versions`.
Generated columns (`items.search_tsv`, `search_text`) are not written — the database computes
them.

Until 2026-12-21 the source was a chain of JSON files — `public/fixed_data/**/about.json` →
`src/data/portfolio.json` → `import-json.mjs`. Once the panel and the data migrations started
changing content, those files stopped matching the site, and running the import would have
overwritten the panel's work with an older site. The chain was removed; git history has it.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | development server |
| `npm run build` | production build (no database needed) |
| `npm run db:migrate` | apply pending migrations |
| `npm run db:seed` | replace the content tables with `db/seed.sql` |
| `npm run db:seed:export` | write `db/seed.sql` from the database |
| `npm run admin:hash` | hash an admin password for `ADMIN_PASSWORD_HASH` |
| `npm run lint` | eslint |
| `python scripts/icons.py` | regenerate the PNG icons from the monogram |
| `npm run cv:fit-check` | measure the CV page-fit estimator against known answers |

The icon script is Python because it needs Pillow and runs **once, by hand**, when the logo
changes. Its output is committed; the image has no Python in it.

## Adding a migration

Add a numbered file to `db/migrations/` and run `db:migrate`. **Do not edit a migration that
has already been applied** — the runner stores a checksum and stops if one changes, because
silently skipping it produces a schema that does not match the file.

The checksum is taken over text with line endings normalised, and `.gitattributes` pins
`*.sql` to LF. Without both, the same commit hashes differently on a Windows checkout than on
Linux, and the runner refuses a migration nobody edited — which is exactly what happened
once.

## The 2026-09-23 content pass

Six things the owner asked for in one round. The code half is above; this is what happened to
the **data**, and what is still open.

### Admin URLs are gone from `/sites`, twice over

The 0007 seed carried two: `maktap` `/admin/` and `portfolio` `/admin`. `0008_data_cleanup.sql`
deletes them, and `isAdminPath()` in `src/lib/sites-data.ts` filters them **at read time** as
well. Deleting is a one-off; the route map is edited from the panel, so tomorrow's new site
would bring its own `/admin` and nothing would object.

⚠️ **This is not a security measure and must not be read as one.** `/admin` is not a secret and
hiding it protects nothing — the password does. This is only about not drawing the service door
on the map you hand to visitors. The panel still shows every route, because the owner needs the
whole map.

### 45 uncategorised tags → 0

`scripts/import-json.mjs --create-missing-tags` (since removed — see *Content*) created any
tag an item referenced but `public/tags/about.json` never defined, and put it in
`uncategorized`. That had accumulated 45
rows — and eleven of them were a **second spelling of a tag that already existed**:

    tag                      items    duplicate of
    algorithms                 13     algorithm (0 items)
    graphs                      7     graph (0)
    dynamic-programming         6     dp (0)
    tailwind-css                2     tailwind (0)
    mongodb / nextjs / …        1     mongo / next-js / …

Note which side held the items. The site was showing an empty "Algorithm" tag next to a
13-item "Algorithms" one. `0008` keeps whichever id is actually used unless the unused one is
better written (`worldskills` → `world-skills`), moves references with `ON CONFLICT DO NOTHING`,
and deletes the loser. Measured after: **0 uncategorised, 304 item–tag links unchanged, no item
left tagless.**

Names were fixed in the same pass, and this is not cosmetics: they are generated from the id at
import (`tailwind-css` → "Tailwind Css"), and they appear in the **Skills line of a generated
CV**. "Mongodb · Aes · Github" is what a hiring manager reads as carelessness.

⚠️ **A CV generated before this pass still shows the old names**, because its snapshot is
frozen — that is the whole point of a snapshot. Regenerate to pick them up.

Two category names were wrong too: `academic` was called "Academic Institutions" while holding
subjects (cryptography, geometry, number theory); the institutions are in `organizations`.

### Items

Titles that named the platform instead of the achievement were rewritten — "Oracle",
"Coursera", "Turkcell", "Testdome" — plus one typo (`HackerRank Certiffications`) and one
import artefact (`Udemy: Udemy`). Seventeen `""` values were removed from `details`: an empty
string is not "absent", it is "present and blank", and every template then has to know the
difference.

⚠️ **Four items have no month** (`codestar`, `math-competition-bhos`, `extracker`,
`shhyrinth`). Left alone deliberately — the month is not recorded anywhere, and inventing one
would put a fact on the site that nobody can check. The schema allows year-only for exactly
this reason.

### Six projects from GitHub

`0009_github_projects.sql` adds AZira (on-device pest recognition), C++ Pro Builder (a
published VS Code extension), MSSS (a hardened static portal), an Odoo 19 module, **this site**
and a CLI latency benchmark. Every field comes from the repository — README, topics, licence,
creation date. Forks and the "Java Lessons, task N" coursework series were left out.

The site was not in its own project list, which is the kind of omission you only see from
outside.

### Still open

* **`item_translations` is never read by the site.** `src/lib/site-data.ts` selects
  `items.title` and `items.description` and nothing else, so switching to Azerbaijani cannot
  change an item's text no matter what the table holds. The panel writes the table and search
  reads it; the display layer does not. This is a **wiring gap, not a content gap** — the
  earlier note that "there are no Azerbaijani rows" described a symptom one level down.
* The four missing months above.
* `AZira_mobile`'s README says personal/educational use while its GitHub licence field says
  MIT. One of the two is wrong, in that repository.
