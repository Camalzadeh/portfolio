# Portfolio

Personal portfolio site — projects, work experience and academic record, with tags, attached
documents and an EN/AZ interface.

The site is written for one reader: someone deciding whether to hire. The front page leads with
the role, the shipped work and the CV; the twenty-seven academic entries are evidence and live
in a filterable archive rather than on the landing page.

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
docker compose run --rm tools npm run db:import      # load content (see below)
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
    └── media-store.ts      # uploaded files on disk
db/migrations/      # numbered .sql files, applied in order
scripts/            # migrate, import, verify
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
builds the object; an empty field is *omitted*, which is how a link is removed. Every other key
keeps the raw `jsonb` editor, because that is the only way to reach a key the form does not know
about.

**The translations page lists the defaults that live in `lib/site-copy.ts` and have no database
row.** The site renders those correctly already — the fallback layer sees to that — but without
the list they would be text you can change and cannot find.

⚠️ **The item form does not work without JavaScript.** It uses `useActionState` so that a
validation error does not wipe twenty filled fields, and that means it posts through the client
runtime rather than as a native form. Every other form in the panel is native.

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
the same fix the importer makes: `blob/` returns an HTML page, not an image, and four images
in the source data had never rendered because of it.

## CV

`/admin/cv` builds a CV from the database, keeps every build as a **version**, and puts one
version per language on the site at `/cv/en` and `/cv/az`.

**A version stores the content, not a reference to it.** A CV is a document you send. The one
you sent in March must not change silently in April because a project description was edited —
otherwise "the CV I sent you" and "the CV at that link" stop being the same document and nobody
notices. The price is that a version goes stale; making a fresh one is a button, and the old one
stays.

**The server does not produce the PDF.** The CV page is HTML and the browser's print dialog
writes the PDF. `@react-pdf/renderer` would have worked (~20 MB) but would be a second runtime
dependency after `pg`; Puppeteer adds 300 MB to the image and ~200 MB at render time against a
192 MB ceiling. So the owner prints, then uploads the file back to the version — the site links
it directly, and Caddy serves it from the media volume. With no file attached the site offers
the print page instead.

**One active version per language is a database rule**, a partial unique index on
`(lang) WHERE is_active`, not application code. Activating is two updates — turn the old one
off, turn the new one on — and a failure between them would otherwise leave two active versions
or none, while the site expects exactly one row.

**Skills are counted from the selected items, not globally.** Counting globally put
`Algorithms · Data Structures · Olympiad · UFAZ · Math` at the top with Flutter sixteenth,
because 27 of the 37 items are academic. A CV for a backend role should not open with
"Olympiad".

⚠️ `public/cv/` and the `/cv/[lang]` route share an address space. Next serves the static file
first, so `/cv/Humbat Jamalov.pdf` is a file and `/cv/en` is a page. Dropping a file named
`en.pdf` in there would hide the page.

## Content

Content lives in PostgreSQL and is edited in the panel. The JSON import remains for
re-seeding a fresh database:

1. edit the JSON under `public/fixed_data/`
2. `npm run data:aggregate` — rebuilds `src/data/portfolio.json` from it
3. `npm run db:import -- --dry-run` — reports what would change, touches nothing
4. `npm run db:import` — writes it

**The import overwrites what the panel wrote.** It is a seeding tool, not a sync.

`data:aggregate` used to run on every `dev` and `build`. It no longer does: the application
reads the database, not those files, and a production build has no reason to regenerate them.

**Always run the dry run first.** It reports items whose tags do not exist, media entries that
cannot be rendered, and URLs it rewrites. The import refuses to run when an item references a
tag that was never declared, rather than dropping the reference silently.

`npm run db:verify` compares the database against the old `src/data/portfolio.json` and fails
on any difference it was not told to expect.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | development server |
| `npm run build` | production build (no database needed) |
| `npm run db:migrate` | apply pending migrations |
| `npm run db:import` | load content from JSON; `--dry-run` to preview |
| `npm run db:verify` | check the database against the legacy JSON |
| `npm run data:aggregate` | regenerate `src/data/*.json` from `public/fixed_data/` |
| `npm run admin:hash` | hash an admin password for `ADMIN_PASSWORD_HASH` |
| `npm run lint` | eslint |

## Adding a migration

Add a numbered file to `db/migrations/` and run `db:migrate`. **Do not edit a migration that
has already been applied** — the runner stores a checksum and stops if one changes, because
silently skipping it produces a schema that does not match the file.

The checksum is taken over text with line endings normalised, and `.gitattributes` pins
`*.sql` to LF. Without both, the same commit hashes differently on a Windows checkout than on
Linux, and the runner refuses a migration nobody edited — which is exactly what happened
once.
