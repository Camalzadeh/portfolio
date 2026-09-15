#!/usr/bin/env node
// Bazadakı datanı KÖHNƏ `src/data/portfolio.json` faylı ilə müqayisə edir.
//
//   node scripts/verify-data-parity.mjs
//
// Niyə bu skript `src/lib/portfolio-data.ts`-i İŞLƏTMİR: yoxlayıcı yoxladığı
// kodu təkrar işlədirsə, heç nə yoxlamır — hər ikisində eyni səhv olsa,
// müqayisə yenə "uyğundur" deyər. Ona görə buradakı sorğular müstəqil yazılıb.
//
// Gözlənilən fərqlər (qüsur deyil, düzəlişdir):
//   * TEQLƏR ÇOXALIR. Köhnə aqreqasiya tanımadığı teqi səssizcə atırdı, ona
//     görə JSON-da 234 bağ var, bazada 304. Fərq 70-dir və hamısı əlavədir.
//   * MEDİA AZALIR. Üç yazının (icon_set, 3d_model, external_folder) açılacaq
//     heç nəyi yoxdur, ona görə media cədvəlinə salınmayıb.
//   * MEDİA LİNKLƏRİ DƏYİŞİR. GitHub `blob/` ünvanları `raw...`-a çevrilib,
//     çünki blob HTML səhifə qaytarır, şəkil yox.
//
// Bunlardan BAŞQA hər fərq problemdir və skript 1 ilə çıxır.

import { readFileSync } from 'node:fs';
import pg from 'pg';

const client = new pg.Client({
    host: process.env.DB_HOST ?? 'localhost',
    port: Number(process.env.DB_PORT ?? 5432),
    database: process.env.DB_NAME ?? 'portfolio',
    user: process.env.DB_USER ?? 'portfolio',
    password: process.env.DB_PASSWORD,
});

const problems = [];
const expected = { tagsAdded: [], mediaDropped: [], urlRewritten: [] };

// `jsonb` AÇAR SIRASINI SAXLAMIR. Tip dəyəri parse edib öz daxili formatında
// saxlayır və açarları normallaşdırır (əvvəl uzunluğa, sonra bayta görə), ona
// görə JSON-da `{language, engine, ...}` olan obyekt bazadan
// `{engine, language, ...}` kimi qayıdır. Məzmun eynidir.
//
// Ölçüldü: sadə `JSON.stringify` müqayisəsi 15 yalançı fərq verirdi; kanonik
// müqayisə sıfır. Sıra doğrudan əhəmiyyətli olsaydı, sütun `json` olmalı idi,
// `jsonb` yox — amma burada əhəmiyyətli deyil və `jsonb`-nin indekslənməsi
// lazımdır.
function canon(v) {
    if (Array.isArray(v)) return v.map(canon);
    if (v && typeof v === 'object') {
        return Object.fromEntries(Object.keys(v).sort().map((k) => [k, canon(v[k])]));
    }
    return v;
}

const sameJson = (a, b) => JSON.stringify(canon(a)) === JSON.stringify(canon(b));

function flattenJson(data) {
    const out = [];
    for (const it of data.experience.items) out.push(it);
    for (const it of data.projects.items) out.push(it);
    for (const c of data.academic.categories) for (const it of c.items) out.push(it);
    return out;
}

async function main() {
    await client.connect();

    const json = JSON.parse(readFileSync('src/data/portfolio.json', 'utf8'));
    const jsonItems = flattenJson(json);
    const jsonById = new Map(jsonItems.map((i) => [i.id, i]));

    const { rows: dbItems } = await client.query(`
        SELECT id, type, subtype, title, description,
               date_year, date_month, date_day, details, legacy_folder
        FROM items ORDER BY id
    `);
    const dbById = new Map(dbItems.map((r) => [r.id, r]));

    // --- 1. element dəsti ---------------------------------------------------
    for (const id of jsonById.keys()) {
        if (!dbById.has(id)) problems.push(`element bazada YOXDUR: ${id}`);
    }
    for (const id of dbById.keys()) {
        if (!jsonById.has(id)) problems.push(`element JSON-da yoxdur, bazada var: ${id}`);
    }

    // --- 2. skalyar sahələr -------------------------------------------------
    for (const [id, j] of jsonById) {
        const d = dbById.get(id);
        if (!d) continue;

        if (j.title !== d.title) problems.push(`${id}: title fərqlidir`);
        if ((j.description ?? null) !== d.description) problems.push(`${id}: description fərqlidir`);
        if ((j.subtype ?? null) !== d.subtype) problems.push(`${id}: subtype ${j.subtype} != ${d.subtype}`);

        const jt = j.type === 'projects' ? 'project' : j.type;
        if (jt !== d.type) problems.push(`${id}: type ${jt} != ${d.type}`);

        const jd = j.date ?? {};
        if ((jd.year ?? null) !== d.date_year) problems.push(`${id}: date.year fərqlidir`);
        if ((jd.month ?? null) !== d.date_month) problems.push(`${id}: date.month fərqlidir`);
        if ((jd.day ?? null) !== d.date_day) problems.push(`${id}: date.day fərqlidir`);
    }

    // --- 3. details: JSON-dakı hər əlavə açar bazada olmalıdır --------------
    const COLUMN_KEYS = new Set([
        'id', 'type', 'subtype', 'title', 'description', 'date',
        'media', 'tagIds', 'data_folder', 'path', 'tags',
    ]);
    for (const [id, j] of jsonById) {
        const d = dbById.get(id);
        if (!d) continue;
        for (const [k, v] of Object.entries(j)) {
            if (COLUMN_KEYS.has(k)) continue;
            if (v === null || v === undefined) continue;
            if (Array.isArray(v) && v.length === 0) continue;

            if (!(k in d.details)) {
                problems.push(`${id}: details-də "${k}" açarı ITIB`);
                continue;
            }
            if (!sameJson(d.details[k], v)) {
                problems.push(`${id}: details["${k}"] dəyəri fərqlidir`);
            }
        }
    }

    // --- 4. teqlər ----------------------------------------------------------
    const { rows: tagRows } = await client.query(
        'SELECT item_id, tag_id FROM item_tags ORDER BY item_id, tag_id',
    );
    const dbTags = new Map();
    for (const r of tagRows) {
        if (!dbTags.has(r.item_id)) dbTags.set(r.item_id, new Set());
        dbTags.get(r.item_id).add(r.tag_id);
    }

    for (const [id, j] of jsonById) {
        const db = dbTags.get(id) ?? new Set();
        // Müqayisə JSON-un ELAN ETDİYİ tagIds ilə aparılır, göstərdiyi `tags`
        // ilə yox — məhz o ikisinin fərqi köhnə səssiz itki idi.
        for (const t of j.tagIds ?? []) {
            if (!db.has(t)) problems.push(`${id}: teq bazada YOXDUR: ${t}`);
        }
        const shown = new Set((j.tags ?? []).map((t) => t.id));
        for (const t of db) {
            if (!shown.has(t)) expected.tagsAdded.push(`${id} -> ${t}`);
        }
    }

    // --- 5. media -----------------------------------------------------------
    const { rows: mediaRows } = await client.query(
        'SELECT item_id, kind, storage_path, external_url FROM media ORDER BY item_id, sort_index',
    );
    const dbMedia = new Map();
    for (const r of mediaRows) {
        if (!dbMedia.has(r.item_id)) dbMedia.set(r.item_id, []);
        dbMedia.get(r.item_id).push(r);
    }

    const NON_MEDIA = new Set(['icon_set', '3d_model', 'external_folder']);
    for (const [id, j] of jsonById) {
        const db = dbMedia.get(id) ?? [];
        for (const m of j.media ?? []) {
            if (NON_MEDIA.has(m.type)) { expected.mediaDropped.push(`${id} [${m.type}]`); continue; }

            if (m.path) {
                if (!db.some((r) => r.storage_path === m.path)) {
                    problems.push(`${id}: media faylı bazada yoxdur: ${m.path}`);
                }
                continue;
            }
            const link = m.url_text ?? m.url;
            if (!link || !/^https?:\/\//.test(link)) { expected.mediaDropped.push(`${id} [${m.type}] linksiz`); continue; }

            const hit = db.some((r) => r.external_url === link);
            if (hit) continue;

            const raw = link.replace(
                /^https:\/\/github\.com\/([^/]+)\/([^/]+)\/blob\/(.+)$/,
                'https://raw.githubusercontent.com/$1/$2/$3',
            );
            if (raw !== link && db.some((r) => r.external_url === raw)) {
                expected.urlRewritten.push(`${id}: ${link}`);
            } else {
                problems.push(`${id}: media linki bazada yoxdur: ${link}`);
            }
        }
    }

    // --- hesabat ------------------------------------------------------------
    console.log('\n=== DATA BƏRABƏRLİYİ ===\n');
    console.log(`  JSON elementləri : ${jsonItems.length}`);
    console.log(`  Baza elementləri : ${dbItems.length}`);
    console.log(`  Baza teq bağları : ${tagRows.length}`);
    console.log(`  Baza media       : ${mediaRows.length}`);

    console.log(`\n  --- gözlənilən fərqlər ---`);
    console.log(`  bərpa olunmuş teq bağı : ${expected.tagsAdded.length}`);
    console.log(`  media-dan çıxarılan    : ${expected.mediaDropped.length}`);
    console.log(`  blob -> raw çevrilən   : ${expected.urlRewritten.length}`);

    if (problems.length) {
        console.log(`\n  ⛔ GÖZLƏNİLMƏYƏN FƏRQ: ${problems.length}\n`);
        for (const p of problems.slice(0, 40)) console.log(`    ${p}`);
        if (problems.length > 40) console.log(`    ... və daha ${problems.length - 40}`);
        console.log('');
        await client.end();
        process.exit(1);
    }

    console.log('\n  ✅ Gözlənilməyən fərq yoxdur — heç nə itməyib.\n');
    await client.end();
}

main().catch((err) => {
    console.error('\nverify: ' + (err.stack ?? err.message));
    process.exit(1);
});
