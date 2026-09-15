# Portfolio

Personal portfolio site — projects, work experience and academic record, with tags, media
previews and an EN/AZ interface.

Built with **Next.js 16** (App Router), **React 19**, **TypeScript**, **Tailwind CSS** and
**PostgreSQL**.

> **Migration in progress.** The site is moving from file-based JSON to a database with an
> admin panel. The data layer and all pages are done; the admin panel is not written yet, so
> content is still edited by changing the JSON under `public/fixed_data/` and re-running the
> import. See [Content](#content) below.

## Requirements

Docker only. Node, npm and PostgreSQL all run in containers — nothing is installed on the
machine.

## Running it

```bash
docker compose up -d db                              # PostgreSQL
docker compose run --rm tools npm install
docker compose run --rm tools npm run db:migrate     # apply the schema
docker compose run --rm tools npm run db:import      # load content (see below)
docker compose run --rm tools npm run dev
```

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
│   ├── api/        # search and tag lookup endpoints
│   └── */          # *Client.tsx holds the interactive half
├── components/     # UI
├── context/        # theme and language
└── lib/
    ├── db.ts               # pg connection pool
    └── portfolio-data.ts   # every read query lives here
db/migrations/      # numbered .sql files, applied in order
scripts/            # migrate, import, verify
```

**Pages are server components; the interactive parts are separate client components.** Each
route has a `page.tsx` that reads from the database and a `*Client.tsx` that receives exactly
the fields it renders. The dataset is never bundled into the browser payload.

**Search and tag lookup are server endpoints** (`/api/search`, `/api/items?tag=`), not
client-side filtering. Both used to load the entire dataset into the browser to filter it
locally, which cost every visitor 86 KB of JavaScript on every page — including visitors who
never opened them.

**No ORM.** Queries are hand-written SQL through `pg`. The application is meant to run in a
small memory budget, and a query engine binary is a large fraction of that budget.

### Reads are cached, not the render

Every read in `lib/portfolio-data.ts` is wrapped in `unstable_cache` under the `portfolio`
tag, so the database is touched when the cache expires (one hour) rather than per request.
When the admin panel lands it will call `revalidateTag('portfolio')` after a save.

Routes are `force-dynamic`, set once in `app/layout.tsx`. **This is deliberate and should not
be removed:** the default behaviour prerenders pages at build time, and the build machine has
no database, so the build fails with `ECONNREFUSED`.

### Schema

Eight tables: `tag_categories`, `tags`, `items`, `item_tags`, `media`, `item_translations`,
`ui_translations`, `settings`. Full commentary is in
[`db/migrations/0001_init.sql`](db/migrations/0001_init.sql) and [`db/README.md`](db/README.md).

The one choice worth knowing up front: **`items.details` is `jsonb`**, because the item schema
is not fixed. A game project carries `gameplay_features`, a cryptography project carries
`cryptographic_blueprint`, a backend project carries `api_endpoints` — thirty such keys across
the set. Fields that are sorted or filtered on are real columns; the rest live in `details`
behind a GIN index.

## Content

Content lives in PostgreSQL. Until the admin panel exists, the flow is:

1. edit the JSON under `public/fixed_data/`
2. `npm run data:aggregate` — rebuilds `src/data/portfolio.json` from it
3. `npm run db:import -- --dry-run` — reports what would change, touches nothing
4. `npm run db:import` — writes it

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
| `npm run lint` | eslint |

## Adding a migration

Add a numbered file to `db/migrations/` and run `db:migrate`. **Do not edit a migration that
has already been applied** — the runner stores a checksum and stops if one changes, because
silently skipping it produces a schema that does not match the file.
