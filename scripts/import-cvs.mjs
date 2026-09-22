#!/usr/bin/env node
// `db/cv-archive.json`-dakı hazır CV fayllarını `cv_versions` cədvəlinə salır.
//
//   node scripts/import-cvs.mjs --dry-run   # bazaya toxunmur, nə olacağını yazır
//   node scripts/import-cvs.mjs             # salır
//
// TƏKRAR İŞLƏDİLƏ BİLƏR. Eyni (etiket, dil) cütü olan `file` sətri varsa,
// sətir yenidən yaradılmır — yolları yenilənir. Səbəb: fayl adı dəyişəndə
// (yeni versiya yüklənəndə) idxalı təkrar işlətmək lazım gəlir və o, saytda
// ikinci "Backend" sətri yaratmamalıdır.
//
// ---------------------------------------------------------------------------
// NİYƏ SKRIPT, NİYƏ PANELDƏN YÜKLƏMƏ
// ---------------------------------------------------------------------------
//
// Panel bir faylı bir sətirə bağlayır — on yeddi CV üçün otuz dörd yükləmə
// deməkdir və birinin unudulması gözlə görünmür. Fayllar onsuz da repodadır
// (`public/cv/`), yəni image ilə gəlir; bazaya lazım olan yalnız onlara
// istinaddır.
//
// ⚠️ `is_public` İDXALDA YENİLƏNMİR. Bir dəfə saytda göstərilməsi seçilmiş
// CV, idxal təkrar işləyəndə gizlənməməlidir — o seçim sahibindir, faylın
// deyil. Yeni sətirdə isə manifestdəki dəyər işlənir.

import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';

import pg from 'pg';

const DRY_RUN = process.argv.includes('--dry-run');
const ROOT = process.cwd();
const MANIFEST = path.join(ROOT, 'db', 'cv-archive.json');

/**
 * `file` növündəki sətir üçün minimal snapshot.
 *
 * `snapshot` NOT NULL-dur və bu, qəsdəndir (bax `0004_cv.sql`): generasiya
 * edilmiş versiyanın məzmunu orada donur. Hazır fayl üçün donduracaq məzmun
 * yoxdur — məzmun faylın özündədir — ona görə burada yalnız ad və rol qalır.
 * Sayt bu sətirdə bölmə render etmir, yalnız yükləmə düymələrini göstərir.
 */
function fileSnapshot(lang) {
    return {
        generatedAt: new Date().toISOString(),
        lang,
        name: 'Humbat Jamalov',
        role: lang === 'az' ? 'Mobil və Backend mühəndisi' : 'Mobile & Backend Engineer',
        contact: [],
        summary: '',
        sections: [],
        skills: [],
    };
}

async function main() {
    const entries = JSON.parse(readFileSync(MANIFEST, 'utf8'));

    // Fayllar BAZADAN ƏVVƏL yoxlanılır. Olmayan fayla istinad edən sətir
    // saytda adı görünən, amma açılmayan CV deməkdir — və bu, yalnız kimsə
    // düyməyə basanda bilinir.
    const missing = [];
    for (const e of entries) {
        for (const rel of [e.pdf, e.docx].filter(Boolean)) {
            if (!existsSync(path.join(ROOT, 'public', rel))) missing.push(rel);
        }
    }
    if (missing.length > 0) {
        console.error(`public/ içində ${missing.length} fayl yoxdur:`);
        for (const m of missing) console.error(`  ${m}`);
        process.exit(1);
    }

    console.log(`${entries.length} CV, ${entries.filter((e) => e.active).length} aktiv`);

    if (DRY_RUN) {
        for (const e of entries) {
            console.log(`  [${e.lang}] ${e.label}  pdf=${e.pdf ?? '—'}  docx=${e.docx ?? '—'}`);
        }
        console.log('--dry-run: bazaya toxunulmadı.');
        return;
    }

    const client = new pg.Client({
        host: process.env.DB_HOST ?? 'localhost',
        port: Number(process.env.DB_PORT ?? 5432),
        database: process.env.DB_NAME ?? 'portfolio',
        user: process.env.DB_USER ?? 'portfolio',
        password: process.env.DB_PASSWORD,
    });

    await client.connect();

    let inserted = 0;
    let updated = 0;
    let activeId = null;

    try {
        await client.query('BEGIN');

        for (const e of entries) {
            const existing = await client.query(
                `SELECT id FROM cv_versions WHERE kind = 'file' AND label = $1 AND lang = $2`,
                [e.label, e.lang],
            );

            let id;
            if (existing.rows[0]) {
                id = Number(existing.rows[0].id);
                await client.query(
                    'UPDATE cv_versions SET pdf_path = $2, docx_path = $3 WHERE id = $1',
                    [id, e.pdf ?? null, e.docx ?? null],
                );
                updated += 1;
            } else {
                const res = await client.query(`
                    INSERT INTO cv_versions
                        (label, lang, kind, options, snapshot, pdf_path, docx_path, is_public)
                    VALUES ($1, $2, 'file', '{}'::jsonb, $3, $4, $5, $6)
                    RETURNING id
                `, [
                    e.label, e.lang, JSON.stringify(fileSnapshot(e.lang)),
                    e.pdf ?? null, e.docx ?? null, Boolean(e.public),
                ]);
                id = Number(res.rows[0].id);
                inserted += 1;
            }

            if (e.active) activeId = { id, lang: e.lang };
        }

        // Aktivləşdirmə SONDA və AYRICA: "hər dildə bir aktiv" qismi unikal
        // indeksi var, yəni əvvəl köhnəsi söndürülməlidir. Döngənin içində
        // etsək, eyni dildə iki manifest sətri bir-birini ləğv edərdi.
        if (activeId) {
            await client.query(
                'UPDATE cv_versions SET is_active = false WHERE lang = $1 AND is_active',
                [activeId.lang],
            );
            await client.query(
                'UPDATE cv_versions SET is_active = true, is_public = true WHERE id = $1',
                [activeId.id],
            );
        }

        await client.query('COMMIT');
    } catch (err) {
        await client.query('ROLLBACK');
        throw err;
    } finally {
        await client.end();
    }

    console.log(`yeni: ${inserted}, yenilənən: ${updated}` + (activeId ? `, aktiv: #${activeId.id}` : ''));
}

main().catch((err) => {
    console.error(err.message);
    process.exit(1);
});
