# Database

PostgreSQL 18. Schema in [`migrations/`](migrations/), applied by
[`../scripts/migrate.mjs`](../scripts/migrate.mjs).

## Tables

| Table | Holds |
|---|---|
| `items` | projects, experience and academic entries — one row each |
| `item_tags` | which tags an item carries |
| `tags` / `tag_categories` | the tag vocabulary and its groupings |
| `media` | files and links attached to an item |
| `item_translations` | per-language title and description |
| `ui_translations` | interface strings |
| `settings` | odds and ends: socials, the portrait, CV metadata |
| `cv_versions` | every generated CV plus the owner's own CV files |
| `sites` | the live sites listed at `/sites` |

## Three decisions that will look odd later

**`items.details` is `jsonb`.** The item schema is not fixed: thirty keys appear across the
set and which ones apply depends on the item. A game carries `gameplay_features`, a
cryptography project carries `cryptographic_blueprint`, a backend project carries
`api_endpoints`. A table with forty columns, half of them null on every row, would be the
wrong model. Columns are for fields that are sorted, filtered or joined on; everything else
lives in `details` behind a GIN index.

**There is no `count` column on `tags`.** It is computed. The JSON this data came from stored
a count, which meant deleting an item left every count it touched wrong. For a vocabulary this
size the aggregate costs nothing.

**`media` splits `storage_path` from `external_url`, and a CHECK keeps them apart.** A media
row is either a file or a link, never both and never neither. The source data mixed three
different fields for this (`path`, `url`, `url_text`), which is exactly the ambiguity the
constraint removes.

## Dates are three columns, not a `date`

Plenty of entries know the year but not the month, or the month but not the day. A `date`
column would force inventing a day. `date_year`, `date_month` and `date_day` are each
nullable, with CHECK constraints on the ranges.

## Migrations

```bash
npm run db:migrate
```

Rules the runner enforces:

- each file runs in its own transaction, so a failure leaves nothing half-applied
- a file that has been applied is never run again
- **a file that has been applied and then edited stops the run.** The runner stores a
  checksum and compares it. Skipping quietly would leave a schema that does not match the
  file, and that gets discovered at the worst possible time.

So: to change the schema, add a new numbered file. Never edit one that has shipped.

The checksum is taken over text with line endings normalised, and `.gitattributes` pins
`*.sql` to LF. Both are needed: the same commit checks out with CRLF on Windows and LF on
Linux, so an un-normalised checksum makes the runner reject a file nobody touched. That is
not hypothetical — it stopped `0002` from applying until it was fixed.

### 0002_admin.sql

It adds no tables. The admin panel keeps its one user in environment variables and its
session in a signed cookie, so there is nothing to store. What it does add is `ON UPDATE
CASCADE` on the four foreign keys pointing at `items(id)` and `tags(id)`.

The reason is that **an id is also a URL** (`/projects/guardian-x`), and fixing a mistyped
slug in the panel is a real need. Without it the rename fails on the foreign key, and
deleting the row to recreate it under a new id would take the item's tags, media and
translations with it.

### 0003_site_v2.sql

It adds no tables either — three things on `items`:

| | |
|---|---|
| `featured` | which projects the front page shows. The front page used to show everything; it now shows a selection, and **which** items are selected is a content decision, so it cannot live in code. |
| `summary` | one line for a card. `description` is the full text — 1400+ characters on one entry, with markdown headings — and cutting it at a character count breaks a sentence mid-word, which is what the old cards did. |
| `search_text`, `search_tsv` | generated columns for search. |

The search columns flatten **every leaf value of `details`** into one text field via
`items_search_text()`, a small `IMMUTABLE` SQL function. Without that, search saw only
`title`, `description` and `details->>'topics'` — one of the thirty keys that exist.

Tag names, translations and media titles cannot go into a generated column, because a
generated expression may only read its own row. The search query joins them instead.

`string_agg` inside the function is given an explicit `ORDER BY`. A function declared
`IMMUTABLE` must return the same answer for the same input, and an unordered aggregate has
no such guarantee.

**`pg_trgm` is deliberately absent, so search does not tolerate typos.** It requires
`CREATE EXTENSION`. On the host the `portfolio` role owns its database but is not a
superuser; the local container runs as `POSTGRES_USER`, which is. The migration would pass
locally and fail on the host — inside `backup → migrate → up -d`, where a failure stops the
release. This is the exact shape of a local test that lies.

### 0004_cv.sql

One table, `cv_versions`, and two decisions worth keeping.

**`snapshot` holds the content itself, not a reference.** A CV is a document you send; the one
you sent in March must not change because a project description was edited in April. The cost is
that versions go stale, which is the correct trade: a fresh one is a button away and the old one
survives.

**"One active version per language" is enforced here, not in code:**

```sql
CREATE UNIQUE INDEX cv_versions_one_active_per_lang
    ON cv_versions (lang) WHERE is_active;
```

Activating is two updates — old off, new on. A failure between them would leave two active rows
or none, and the site reads exactly one. The updates run in a transaction and in that order;
reversed, they hit the index.

`pdf_path` is checked to start with `media/`. Rows under `fixed_data/` are repository files and
the panel must never point a deletable record at one. **0005 widened that check** — see below.

### 0005_cv_files.sql

0004 answered one question: *which version is live in this language*. 2026-09-22 added a second
one that turned out to be larger: the owner kept **seventeen** CVs, one per role — Flutter,
Backend, Java, AI, and so on — and all of them belonged on the site, each as both PDF and Word.
(Since 0019 there are three; the columns below still carry them.)

Three columns carry it:

| Column | Why |
|---|---|
| `kind` | `generated` (content in `snapshot`, documents rendered on request) or `file` (content is the uploaded document, `snapshot` holds only name and role) |
| `is_public` | appears in the `/cv` archive — **any number of rows** |
| `docx_path` | the Word file, same rules as `pdf_path` |

**`is_active` and `is_public` are different questions** and one column cannot answer both.
`is_active` is "this is *the* CV in this language" and is capped at one row by 0004's partial
index; `is_public` is "show it in the archive". The owner wants ten CVs listed and one of them
treated as the main one.

**The path check now also accepts `cv/…`.** The second source of documents is `public/cv/` —
files that ship inside the image. Putting them in the media volume instead would mean every
fresh environment (local development, a restored host) starts with an archive of dead links.
The deletion guard was never the CHECK anyway: `isManagedPath()` in `media-store.ts` only ever
deletes `media/…`, so widening the constraint does not make repository files deletable.

`cv_versions_file_has_document` rejects a `file` row with neither document. A row with a label
and nothing behind it looks like a CV on the site and 404s when clicked.

### 0006_sites.sql

One table, `sites`, behind `/sites`.

**Not a new `items.type`.** `items` carries tags, translations, media, a detail page and a
search index; a site is an address, one sentence and a list of technologies. As an item, every
row would have ten empty columns and a detail page nobody opens.

**Not a `settings` key either.** A JSON array is edited in the panel as raw JSON, and that is
exactly the failure 0003 fixed with structured forms.

**The description is two columns (`tagline_en`, `tagline_az`), not a `translations` join.** One
sentence per row does not justify a join and three queries.

`sort_order` exists because the order is the owner's ("inmytime first, then maktap, then kdc"),
and neither a date nor a name can express that. Seed rows are spaced 10 apart so a new site can
be slotted between two existing ones without renumbering.

### 0007_site_routes.sql

`site_routes` — one row per address inside a site, behind the tree on `/sites`.

**No `parent_id`.** The tree is derived from the path itself: the parent of `/polls/create` is
`/polls`, the longest stored prefix. A parent column would hold the same fact a second time, and
the copies would drift — rename a path and the link goes stale with nothing to catch it.

An intermediate path that is not stored is **not** invented. Only rows that exist are shown,
because only they have been checked: `research-assistant` has `/api/ask` while `/api` itself
returns 404.

`kind` is one of `page`, `auth`, `dynamic`, `api`, and it decides whether the page renders a link
at all. `auth` means the address exists but redirects to a login form — measured, not assumed:
every KDC route answered `302 → /auth` when it was requested.

`path LIKE '/%'` is a CHECK because otherwise `about` and `/about` would be two rows and the tree
would not treat them as related. The panel prepends the slash before it gets here, so the CHECK is
the second line of defence rather than the error the owner sees.

`ON DELETE CASCADE` on `site_id`: a route with no site belongs to nothing.

### 0010_domain_move.sql

The sites moved to new domains on 2026-11-27, this one included (`jamalzadeh.inmytime.me` →
`jamalzadeh.me`). `0006` and `0009` wrote the old addresses into `sites.url` and into
`items.details.web_url`, and they cannot be edited — they have shipped and the runner checks
their checksum. So a fresh database still writes the old addresses first, and `0010` corrects
them.

**Only a row that still holds the old value changes.** Both columns are edited in the panel; if
the owner has already typed something else, `WHERE rtrim(url, '/') = <old>` does not match and
the edit survives. A trailing slash on the old value counts as the old value.

It is only `UPDATE … WHERE`, so an empty database (CI runs migrations before any import) matches
nothing and passes, and a second run finds nothing to change. Measured on PostgreSQL 18, both
orders: all ten files on an empty database, and `0001`+`0002` → import → `0003`…`0009` → a
hand-edited `kdc` row → `0010`, where the hand edit was left alone.

`inmytime.me` and `astem.inmytime.me` did not move and are not in the list.

### 0011_icpc_2027.sql

Two new achievements, `icpc-2027-qualification` (11 Oct 2026) and `icpc-2027-regional`
(8 Nov 2026), with their six certificates under `public/fixed_data/academic/extra_activities/`,
plus a Play Store link on `azira-mobile`.

**The year in the id is the ICPC season, not the contest year.** The file `2027-ICPC …` says
"The 2026 ICPC Azerbaijan Qualification, 11 October 2026" inside, and the older items follow the
same naming (`icpc-2026-qualification` is October 2025). The id and title keep the season; the
date columns hold the contest day read from the certificate.

Items are `ON CONFLICT DO NOTHING`, translations and tags go through `WHERE EXISTS`, and media has
no unique key, so `NOT EXISTS` on `(item_id, storage_path)` keeps a second run from duplicating a
file. The AZira link is written only while `play_store_url` is empty. Measured on PostgreSQL 18:
all eleven files on an empty database (no tags, so no `item_tags` — passes), and `0001`+`0002` →
import → `0003`…`0011` → `0011` again: 4 + 2 media, 11 tags each, no duplicates.

### 0012_content_cleanup.sql

A content pass the owner asked for on 2026-11-28 ("too much irrelevant material, many mistakes").
Four parts:

1. **Eight items hidden, not deleted** (`published = false`): `oracle` (it published two failed
   exam scores, 54/100 and 20/100 against a pass mark of 60), HackerRank Basic, TestDome PHP,
   Turkcell Web 101, and four one-day participation certificates. The panel can publish them again.
2. **Eighteen descriptions corrected.** Facts: the 2024–2026 job is "Freelance Full Stack
   Engineer"; Cryptography was 17.0, not 18.675 (that was Network Algorithms); the sign-language
   paper was presented in April 2025, was not peer-reviewed or published, and its PDF is not an
   IEEE paper; the recommendation letter no longer claims a top rank. Tone: "mastery",
   "record-breaking" and similar were removed.
3. **Eight items added** that the site lacked: eiGroup, the guardrail context-compression research,
   the Springer CCIS paper, AI Academy, Maktap (as a project), the Baku Metro hackathon, IsDB
   volunteering, IELTS.
4. **An `az` translation for every published item** — before this, 2 of 45 had one, so the
   Azerbaijani site showed English.

**A panel edit survives.** A correction applies only while the description still has its old text:
`WHERE md5(description) = '<md5 of the old text>'`. If the owner rewrote it in the panel, the row
does not match. The `en` translation row is updated under the same condition and before `items`,
because the condition stops matching once `items` changes. `az` rows are `ON CONFLICT DO NOTHING`.

The SQL was generated by a script so that the 43 translations could be dollar-quoted without
escaping mistakes; the file is the source of truth, the script was not kept. Measured on PostgreSQL
18: all twelve files on an empty database (16 items, passes), and `0001`+`0002` → import →
`0003`…`0012` → `0012` again: no old description left in `items` or `en`, every published item has
an `az` row, no duplicate `az` rows or media.

### 0013_headline_experience.sql

The owner's correction of 2026-12-07: the site said "Mobile & Backend Engineer" (the headline is
now *Full Stack Engineer & Researcher*, in `site-copy.ts`), and Experience listed things that are
not jobs. Experience now holds exactly four entries — Digital Research Lab (eiGroup), Maktap,
the freelance work, Buta Group.

1. **Four entries moved, not hidden:** the two hackathons, Startup School and IsDB volunteering
   become `academic` / `extra_activities`. They stay published under *Achievements & Activities*.
   The `/experience/<id>` page redirects a moved entry to its new address.
2. **Maktap gets a second row, `maktap-founder` (type `experience`).** `items.type` is one value
   per row, and `maktap` is a project with a product description, store links and tags; turning it
   into experience would take it off `/projects`. The two rows say different things — the product,
   and the role — so the cost of two rows is one short description, not duplicated content.
3. **eiGroup is "Digital Research Lab (eiGroup)"** (title and `organization`; the description is
   unchanged). The freelance description is rewritten from the owner's facts and still names no
   client; `whisper-ai` and `unsplash` tags are dropped because the facts do not include them.
   Buta Group gets its full name and dates.
4. **The guardrail research is a published preprint** (Zenodo, 5 Dec 2026, DOI
   10.5281/zenodo.24845443): real title, text from the v1 abstract, DOI link. Three papers get
   `authors` and `venue`, which the front page's publication list reads.
5. **`settings.socials.scholar` and `.orcid`** — Google Scholar and ORCID — each only if the key is absent.
6. **Featured projects:** Maktap, AZira, InMyTime, Signa, the CLI benchmark and this site, in that
   order, each with a `summary` — written only where `summary` is still empty.

Same guard as 0012: a text changes only while it still has its 0012 value (`md5(description)`,
`title = …`, the old `details` value), `en` before `items`. Measured on PostgreSQL 18: all
thirteen files on an empty database (passes; 0012's items are updated, `maktap-founder` is
created), and `0001`+`0002` → import → `0003`…`0012` → `0013` → the file again by hand: four
experience entries in order, no duplicate translations, media or tags.

### 0014_cv_full_stack_academic.sql

After 0013 shipped, the new CV files were in the image but their `cv_versions` rows were waiting
for the panel's import button, so the site's main CV was still the old "Kompakt — Elachi". The owner
asked for the site to show two CVs and nothing else, so this one step is a migration rather than
the button:

1. Creates the `file` rows **Full Stack** and **Academic** (en) if absent — same key as
   `cv-import.ts` (kind + label + lang), so pressing the button later updates instead of
   duplicating — and points them at `cv/humbat-jamalov-full-stack.pdf` / `-academic.pdf`.
2. Hides and deactivates **every other version** (nothing is deleted; the panel shows them again).
3. Makes Full Stack the active English CV. No Azerbaijani CV stays active; the front page falls back
   to English.

Measured on PostgreSQL 18: all fourteen files on an empty database (two public rows, Full Stack
active), and on a database with the 2026-09 archive imported and Elachi active (same result; the
file run again by hand changes nothing).

### 0015_cv_no_word_files.sql

The owner dropped Word copies of the ready CVs (2026-12-08). The `.docx` files left `public/cv/`
and `db/cv-archive.json`; this sets `docx_path = NULL` where it pointed at `cv/…`, so
`/cv/download/<id>/docx` answers 404 instead of redirecting to a missing file. Uploaded `media/…`
documents are not touched. Every `file` row keeps its PDF, so `cv_versions_file_has_document`
holds.

### 0016_icpc_2027_nef.sql

The team that 0011's regional item sent "to the next stage" competed in the ICPC Northern Eurasia
Finals (Tbilisi site, 13 December 2026) and received an Honorable Mention. New item
`icpc-2027-nef` (same season naming as 0011), `en` + `az` translations, the eleven ICPC tags. No
media yet — the certificate has not arrived. The regional item's text (`items` and both
translations) now names the finals instead of "the next stage", but only while it is still
0011's exact text, so an edit made in the panel survives.

Measured on PostgreSQL 18: all sixteen files on an empty database (no tags — passes, regional
text updated), and `0001`+`0002` → import → `0003`…`0016`: 11 tags on the new item, like the
regional one. Running the file again by hand adds nothing.

### 0019_cv_three.sql

The owner asked for three CVs on the site and the old ones **gone**, not hidden (2026-12-26):
*"köhnə cvlerimin tamam basin burax … delete ele"*. 0014 only hid them; this one deletes.

1. Deletes every `cv_versions` row except the `file` rows **Full Stack**, **AI Engineer** and
   **Academic** (en): the seventeen 2026-09 archive files and the panel's test builds ("123",
   "Humbat123"). Their PDFs left `public/cv/` in the same commit, and `db/cv-archive.json` lists
   only the three, so the import button cannot bring them back.
2. Creates **AI Engineer** if absent (same key as `cv-import.ts`), points all three at their
   `cv/humbat-jamalov-*.pdf` and makes them public.
3. Full Stack stays the active English CV.

Deleting is the point, so the only way back is the database backup the deploy takes before
migrating. Old `/cv/download/<id>/pdf` links and the old file URLs now answer 404.

Measured on PostgreSQL 18: a copy of the production database (23 rows → 3, Full Stack active; the
file run again by hand changes nothing), and all nineteen files on an empty database + `db:seed`
(three public rows). The production image, run against the copy: `/cv` lists exactly the three,
each `/cv/download/<id>/pdf` redirects to a file byte-identical to `public/cv/`, the old ids 404.

## Filling an empty database

```bash
npm run db:migrate
npm run db:seed          # db/seed.sql — replaces the content tables
```

`db/seed.sql` is exported from the database (`npm run db:seed:export`) and holds only
published content; see the README's *Content* section for what it leaves out and why. It
replaced the JSON import (`scripts/import-json.mjs`, `src/data/portfolio.json`,
`public/fixed_data/**/about.json`) on 2026-12-21: that chain no longer matched the site.

### The CV archive

**This is a button in the panel, not a command.** `/admin/cv` → *Hazır CV arxivi* → *Yoxla* then
*Arxivi idxal et*. The logic is `src/lib/cv-import.ts`.

⚠️ It used to be `npm run db:import-cvs`, run by hand on the host. On 2026-09-22 that was measured
and found to be the wrong place: the release shipped, nobody ran the command, and the panel showed
no CVs at all. A step that is invisible from the only surface the owner uses does not happen. The
script was removed rather than kept alongside the button — two implementations of one import would
eventually disagree.

It reads `db/cv-archive.json`, which maps each of the owner's existing CVs to its PDF and DOCX
under `public/cv/`. Both files ship inside the image, so the import touches no network.

It is **re-runnable**: a `file` row with the same label and language is updated, not duplicated,
because renaming a file means running the import again and that must not produce a second
"Backend" row. Verified against this database: 17 inserted from empty, then 17 updated / 0 inserted
on a second and third run.

It checks that every listed file exists **before** writing anything — a missing file would
otherwise become a row that looks fine in the panel and 404s on the site.

`is_public` is only set when the row is created. Once the owner has chosen to show a CV, a later
import must not hide it again: that choice belongs to the owner, not to the manifest. Also
verified: a row switched to public by hand stayed public across a re-import.

Historical — the traps the removed JSON import had to handle, kept because the data still
carries their marks:

- **items are not one-per-folder.** Academic and experience entries are, but all six projects
  live in a single array file. Counting `about.json` files undercounts.
- **`type` is plural for projects** and singular everywhere else. Normalised on import.
- **media uses three different fields** for its target, and seven different `type` values of
  which only four are actually media. `icon_set`, `3d_model` and `external_folder` describe
  something rather than linking to it, so they are moved into `details.tech_notes` instead of
  becoming rows that could never render.
- **GitHub `blob/` URLs do not return images** — they return an HTML page. The import rewrites
  them to `raw.githubusercontent.com`.
- **items referenced tags that were never declared.** The import refuses to run rather than
  dropping them, which is what the previous aggregation did silently. Pass
  `--create-missing-tags` to create them in an `uncategorized` category instead.

## Verifying the seed

The seed was checked the same way the parity script used to check the import: a production
copy and a fresh database (`0001`…`0017` + `db:seed`) were hashed over every published item,
tag, media, translation, site, route and setting — identical (2026-12-21). Loading it twice
gives the same result, and the identity sequences continue after the highest seeded id.

One thing the old parity check had to learn still applies to any comparison: **`jsonb` does not
preserve key order**, so compare parsed values, not strings.
