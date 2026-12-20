# The 2026-09-23 content pass

> Moved out of the README on 2026-12-21. Section names and references are as written then;
> the JSON importer it mentions was replaced by `db/seed.sql` (see the README's *Content*).

Six things the owner asked for in one round. The code half is in the README; this is what happened to
the **data**, and what is still open.

## Admin URLs are gone from `/sites`, twice over

The 0007 seed carried two: `maktap` `/admin/` and `portfolio` `/admin`. `0008_data_cleanup.sql`
deletes them, and `isAdminPath()` in `src/lib/sites-data.ts` filters them **at read time** as
well. Deleting is a one-off; the route map is edited from the panel, so tomorrow's new site
would bring its own `/admin` and nothing would object.

⚠️ **This is not a security measure and must not be read as one.** `/admin` is not a secret and
hiding it protects nothing — the password does. This is only about not drawing the service door
on the map you hand to visitors. The panel still shows every route, because the owner needs the
whole map.

## 45 uncategorised tags → 0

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

## Items

Titles that named the platform instead of the achievement were rewritten — "Oracle",
"Coursera", "Turkcell", "Testdome" — plus one typo (`HackerRank Certiffications`) and one
import artefact (`Udemy: Udemy`). Seventeen `""` values were removed from `details`: an empty
string is not "absent", it is "present and blank", and every template then has to know the
difference.

⚠️ **Four items have no month** (`codestar`, `math-competition-bhos`, `extracker`,
`shhyrinth`). Left alone deliberately — the month is not recorded anywhere, and inventing one
would put a fact on the site that nobody can check. The schema allows year-only for exactly
this reason.

## Six projects from GitHub

`0009_github_projects.sql` adds AZira (on-device pest recognition), C++ Pro Builder (a
published VS Code extension), MSSS (a hardened static portal), an Odoo 19 module, **this site**
and a CLI latency benchmark. Every field comes from the repository — README, topics, licence,
creation date. Forks and the "Java Lessons, task N" coursework series were left out.

The site was not in its own project list, which is the kind of omission you only see from
outside.

## Still open

* **`item_translations` is never read by the site.** `src/lib/site-data.ts` selects
  `items.title` and `items.description` and nothing else, so switching to Azerbaijani cannot
  change an item's text no matter what the table holds. The panel writes the table and search
  reads it; the display layer does not. This is a **wiring gap, not a content gap** — the
  earlier note that "there are no Azerbaijani rows" described a symptom one level down.
* The four missing months above.
* `AZira_mobile`'s README says personal/educational use while its GitHub licence field says
  MIT. One of the two is wrong, in that repository.
