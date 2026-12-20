#!/usr/bin/env node
// Bazanın MƏZMUNUNU `db/seed.sql`-ə yazır.
//
//   DB_HOST=… DB_PORT=… DB_PASSWORD=… node scripts/seed-export.mjs
//
// NİYƏ VAR. Əvvəl boş bazanı doldurmağın yolu `public/fixed_data/**/about.json`
// → `src/data/portfolio.json` → `import-json.mjs` zənciri idi. Sayt bazaya
// keçəndən sonra məzmun paneldə və miqrasiyalarda dəyişdi, JSON-lar isə
// dəyişmədi — idxal artıq köhnə saytı yazırdı və panelin yazdıqlarını silirdi.
// İndi mənbə bazanın özüdür: bu skript onu oxuyur, `seed.mjs` geri yazır.
//
// NƏ DÜŞMÜR (repo public-dir):
//   * dərc olunmamış elementlər (`items.published = false`) və onlara bağlı
//     teq/tərcümə/media sətirləri — sahib onları saytdan bilərəkdən gizlədib;
//   * `cv_versions` — CV-lər paneldəki idxal düyməsi ilə `db/cv-archive.json`-dan
//     gəlir, bazadakı variantlar isə sahibin iş nüsxələridir;
//   * `schema_migrations` — o, miqrasiyaların özünə aiddir.
//
// Generated sütunlar (`items.search_tsv`, `search_text`) yazılmır — baza onları
// özü hesablayır və INSERT-də verilsələr səhv qaytarır.

import { writeFileSync } from 'node:fs';
import path from 'node:path';
import pg from 'pg';

const OUT = path.join(process.cwd(), 'db', 'seed.sql');

// Sıra FK-lərə görədir: valideyn uşaqdan əvvəl.
const PUBLISHED = 'item_id IN (SELECT id FROM items WHERE published)';
const TABLES = [
    { name: 'tag_categories' },
    { name: 'tags' },
    { name: 'items', where: 'published' },
    { name: 'item_tags', where: PUBLISHED },
    { name: 'item_translations', where: PUBLISHED },
    { name: 'media', where: PUBLISHED },
    { name: 'sites' },
    { name: 'site_routes' },
    { name: 'ui_translations' },
    { name: 'settings' },
];

const QUOTE = '$seed$';

async function columnsOf(client, table) {
    const { rows } = await client.query(`
        SELECT column_name, is_identity = 'YES' AND identity_generation = 'ALWAYS' AS always_identity
        FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = $1 AND is_generated = 'NEVER'
        ORDER BY ordinal_position
    `, [table]);
    if (rows.length === 0) throw new Error(`${table} cədvəli yoxdur`);
    return rows;
}

async function primaryKeyOf(client, table) {
    const { rows } = await client.query(`
        SELECT a.attname
        FROM pg_index i
        JOIN LATERAL unnest(i.indkey) WITH ORDINALITY AS k(attnum, ord) ON true
        JOIN pg_attribute a ON a.attrelid = i.indrelid AND a.attnum = k.attnum
        WHERE i.indrelid = $1::regclass AND i.indisprimary
        ORDER BY k.ord
    `, [table]);
    return rows.map((r) => r.attname);
}

async function sequencesOf(client, table, columns) {
    const out = [];
    for (const c of columns) {
        const { rows } = await client.query('SELECT pg_get_serial_sequence($1, $2) AS seq', [table, c]);
        if (rows[0].seq) out.push(c);
    }
    return out;
}

async function main() {
    const client = new pg.Client({
        host: process.env.DB_HOST ?? 'localhost',
        port: Number(process.env.DB_PORT ?? 5432),
        database: process.env.DB_NAME ?? 'portfolio',
        user: process.env.DB_USER ?? 'portfolio',
        password: process.env.DB_PASSWORD,
    });
    await client.connect();

    // `seed.mjs` bu dəyəri yoxlayır: seed başqa sxem üçün yazılıbsa yükləmir.
    const { rows: [last] } = await client.query(
        'SELECT max(version) AS version FROM schema_migrations',
    );

    const parts = [
        '-- db/seed.sql — bazanın dərc olunmuş məzmunu.',
        '--',
        '-- ƏL İLƏ REDAKTƏ ETMƏ. `npm run db:seed:export` yazır, `npm run db:seed` yükləyir.',
        '-- Yükləmə aşağıdakı cədvəlləri TAMAMİLƏ əvəzləyir (TRUNCATE).',
        '--',
        `-- schema: ${last.version}`,
        '',
        `TRUNCATE ${TABLES.map((t) => t.name).join(', ')} RESTART IDENTITY CASCADE;`,
        '',
    ];
    const counts = [];

    for (const t of TABLES) {
        const cols = await columnsOf(client, t.name);
        const names = cols.map((c) => c.column_name);
        const pk = await primaryKeyOf(client, t.name);
        const list = names.map((n) => `"${n}"`).join(', ');

        const { rows } = await client.query(`
            SELECT row_to_json(r)::text AS j
            FROM (SELECT ${list} FROM ${t.name} ${t.where ? `WHERE ${t.where}` : ''}
                  ORDER BY ${pk.map((n) => `"${n}"`).join(', ')}) r
        `);
        counts.push(`${t.name}: ${rows.length}`);
        if (rows.length === 0) continue;

        const body = rows.map((r) => r.j).join(',\n');
        if (body.includes(QUOTE)) throw new Error(`${t.name} məzmununda ${QUOTE} var`);

        const overriding = cols.some((c) => c.always_identity) ? ' OVERRIDING SYSTEM VALUE' : '';
        parts.push(
            `INSERT INTO ${t.name} (${list})${overriding}`,
            `SELECT ${list} FROM json_populate_recordset(NULL::${t.name}, ${QUOTE}[`,
            body,
            `]${QUOTE});`,
            '',
        );

        for (const c of await sequencesOf(client, t.name, names)) {
            parts.push(
                `SELECT setval(pg_get_serial_sequence('${t.name}', '${c}'), ` +
                `(SELECT coalesce(max("${c}"), 0) + 1 FROM ${t.name}), false);`,
                '',
            );
        }
    }

    writeFileSync(OUT, parts.join('\n'));
    await client.end();
    console.log(`db/seed.sql yazıldı (schema ${last.version})\n  ${counts.join('\n  ')}`);
}

main().catch((err) => {
    console.error('\nseed-export: ' + err.message);
    process.exit(1);
});
