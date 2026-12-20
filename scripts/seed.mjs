#!/usr/bin/env node
// `db/seed.sql`-i bazaya yükləyir — yerli inkişaf və ya yeni qurulan baza üçün.
//
//   npm run db:migrate && npm run db:seed
//
// ⚠️ MƏZMUN CƏDVƏLLƏRİNİ ƏVƏZLƏYİR. Seed `TRUNCATE` ilə başlayır: paneldə
// yazılmış hər şey (elementlər, teqlər, tərcümələr, ayarlar) silinir və seed-dəki
// vəziyyət qalır. Bu, sinxronizasiya deyil, sıfırdan doldurmaqdır.
// `cv_versions` toxunulmur.
//
// Seed müəyyən bir sxem üçün yazılır (faylın başındakı `-- schema:` sətri).
// Baza başqa miqrasiyadadırsa yükləmə DAYANIR: köhnə seed yeni sütunları
// boş qoyar, yeni seed köhnə sxemdə sınar — ikisi də səssiz səhvdir.
//
// Bu skript image-ə DÜŞMÜR (Dockerfile yalnız `migrate.mjs`-i köçürür), yəni
// produksiya bazasında təsadüfən işlədilə bilməz.

import { readFileSync } from 'node:fs';
import path from 'node:path';
import pg from 'pg';

const SEED = path.join(process.cwd(), 'db', 'seed.sql');

async function main() {
    const sql = readFileSync(SEED, 'utf8');
    const want = sql.match(/^-- schema: (\S+)$/m)?.[1];
    if (!want) throw new Error('db/seed.sql-də "-- schema:" sətri yoxdur');

    const client = new pg.Client({
        host: process.env.DB_HOST ?? 'localhost',
        port: Number(process.env.DB_PORT ?? 5432),
        database: process.env.DB_NAME ?? 'portfolio',
        user: process.env.DB_USER ?? 'portfolio',
        password: process.env.DB_PASSWORD,
    });
    await client.connect();

    const { rows: [last] } = await client.query(
        'SELECT max(version) AS version FROM schema_migrations',
    );
    if (last.version !== want) {
        throw new Error(
            `seed ${want} üçündür, baza isə ${last.version ?? 'boşdur'}. ` +
            (last.version && last.version < want
                ? 'Əvvəl `npm run db:migrate`.'
                : 'Seed köhnədir: `npm run db:seed:export` ilə yenisini yaz.'),
        );
    }

    try {
        await client.query('BEGIN');
        await client.query(sql);
        await client.query('COMMIT');
    } catch (err) {
        await client.query('ROLLBACK');
        throw err;
    }

    const { rows } = await client.query(`
        SELECT 'items' AS t, count(*) FROM items
        UNION ALL SELECT 'tags', count(*) FROM tags
        UNION ALL SELECT 'media', count(*) FROM media
    `);
    console.log('seed yükləndi: ' + rows.map((r) => `${r.t} ${r.count}`).join(', '));
    await client.end();
}

main().catch((err) => {
    console.error('\nseed: ' + err.message);
    process.exit(1);
});
