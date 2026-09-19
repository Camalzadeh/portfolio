#!/usr/bin/env node
// db/migrations/*.sql fayllarını sıra ilə tətbiq edir.
//
// Niyə hazır alət yox: tətbiqin özündə ORM işlənmir (`pg` + əl ilə yazılmış
// SQL), ona görə miqrasiya aləti gətirmək yeganə səbəbi bu iş olan bir asılılıq
// əlavə etmək olardı. Lazım olan davranış qırx sətirdir və hamısı buradadır.
//
// Qaydalar:
//   * hər fayl ÖZ tranzaksiyasındadır — yarımçıq tətbiq olunmuş miqrasiya
//     qalmır;
//   * tətbiq olunmuş fayl bir daha işlədilmir (schema_migrations);
//   * fayl adı sıralamanı təyin edir, ona görə 0001_, 0002_ formatı;
//   * artıq tətbiq olunmuş faylın MƏZMUNU dəyişibsə DAYANIR. Səssizcə keçmək
//     "mən onu redaktə etdim, niyə işləmir?" sualını doğurur — o sual gecə
//     saat ikidə verilir.

import { readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import pg from 'pg';

const MIGRATIONS_DIR = path.join(process.cwd(), 'db', 'migrations');

// Checksum SƏTIR SONLARINDAN ASILI OLMAMALIDIR.
//
// Ölçüldü: eyni commit-dəki `0001_init.sql` Windows iş nüsxəsində CRLF,
// Linux-da LF idi (git `core.autocrlf` ilə çevirir), yəni eyni fayl iki
// fərqli hash verdi — `ebdb94f418cbeb3b` və `9176022151431c5e`. Nəticədə
// runner heç kimin dəyişmədiyi miqrasiyanı "məzmunu dəyişib" deyə rədd etdi
// və yeni miqrasiyalar tətbiq olunmadı.
//
// Səbəb SQL-in özündə deyil — PostgreSQL üçün CRLF və LF eynidir. Ona görə
// müqayisə normallaşdırılmış mətnin üzərindədir. (`.gitattributes` `*.sql`
// üçün LF-i məcbur edir; bu isə ikinci sıra müdafiədir, çünki fayl repoya
// başqa yolla da düşə bilər.)
function sha256(s) {
    return createHash('sha256').update(s.replace(/\r\n/g, '\n')).digest('hex').slice(0, 16);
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

    await client.query(`
        CREATE TABLE IF NOT EXISTS schema_migrations (
            version    text PRIMARY KEY,
            checksum   text NOT NULL,
            applied_at timestamptz NOT NULL DEFAULT now()
        )
    `);

    const { rows } = await client.query('SELECT version, checksum FROM schema_migrations');
    const applied = new Map(rows.map((r) => [r.version, r.checksum]));

    const files = readdirSync(MIGRATIONS_DIR).filter((f) => f.endsWith('.sql')).sort();

    let ran = 0;
    for (const file of files) {
        const sql = readFileSync(path.join(MIGRATIONS_DIR, file), 'utf8');
        const sum = sha256(sql);

        if (applied.has(file)) {
            if (applied.get(file) !== sum) {
                throw new Error(
                    `${file} artıq tətbiq olunub, amma məzmunu dəyişib ` +
                    `(${applied.get(file)} -> ${sum}). Tətbiq olunmuş miqrasiyanı ` +
                    `redaktə etmək əvəzinə yeni fayl əlavə et.`,
                );
            }
            continue;
        }

        process.stdout.write(`  tətbiq olunur: ${file} ... `);
        try {
            await client.query('BEGIN');
            await client.query(sql);
            await client.query(
                'INSERT INTO schema_migrations (version, checksum) VALUES ($1, $2)',
                [file, sum],
            );
            await client.query('COMMIT');
            console.log('ok');
            ran++;
        } catch (err) {
            await client.query('ROLLBACK');
            console.log('UĞURSUZ');
            throw err;
        }
    }

    console.log(ran === 0 ? '  yeni miqrasiya yoxdur' : `  ${ran} miqrasiya tətbiq olundu`);
    await client.end();
}

main().catch((err) => {
    console.error('\nmigrate: ' + err.message);
    process.exit(1);
});
