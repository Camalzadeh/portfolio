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
| `settings` | odds and ends: socials, CV metadata |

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

## Importing content

```bash
npm run db:import -- --dry-run   # report only, no database needed
npm run db:import                # write
```

The dry run is not optional in spirit. The source JSON has several traps and the report names
each one:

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

## Verifying

```bash
npm run db:verify
```

Compares the database against the legacy `src/data/portfolio.json` and exits non-zero on any
difference it was not told to expect. It runs its own queries rather than calling the
application's data layer — a check that reuses the code it is checking cannot catch a bug they
share.

One thing it had to learn: **`jsonb` does not preserve key order.** It parses the value and
normalises the keys, so a plain `JSON.stringify` comparison reports differences that are not
there. The comparison canonicalises both sides first.
