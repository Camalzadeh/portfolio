#!/usr/bin/env node
// Mövcud JSON datasını bazaya köçürür. BİR DƏFƏLİK addımdır — bundan sonra
// mənbə bazadır, admin paneli oranı redaktə edir.
//
//   node scripts/import-json.mjs --dry-run    # bazaya toxunmur, hesabat verir
//   node scripts/import-json.mjs              # köçürür
//
// --dry-run bazasız işləyir və çevrilmənin bütün hesabatını verir. İdxaldan
// əvvəl ONU işlətmək lazımdır: mənbə datası göründüyündən qarışıqdır və
// hesabat nəyin köçürülmədiyini açıq sadalayır.
//
// ---------------------------------------------------------------------------
// Mənbə datasının üç tələsi — hamısı ölçülüb təsdiqləndi (2026-09-15)
// ---------------------------------------------------------------------------
//
// 1. LAYIHƏLƏR AYRI QOVLUQDA DEYİL. academic və experience elementlərinin hər
//    biri öz qovluğundadır, amma altı layihənin hamısı TƏK bir massiv faylında:
//    public/fixed_data/projects/about.json. about.json sayı 32-dir, element
//    sayı isə 37. Yalnız faylları saymaq altı layihəni gözdən qaçırır.
//
// 2. `type` LAYİHƏLƏRDƏ CƏMDİR. academic/experience təkdir, layihələrdə isə
//    "projects" yazılıb. Normallaşdırılır.
//
// 3. MEDİA SAHƏLƏRİ ÜÇ CÜRDÜR və üçü də eyni massivdədir:
//       path      -> diskdəki fayl
//       url_text  -> xarici link (type:"url" yazılarında)
//       url       -> XARİCİ LİNK ÜÇÜN İKİNCİ SAHƏ (layihələrin şəkillərində)
//    Üstəlik yeddi fərqli `type` dəyəri var, yalnız dördü həqiqətən mediadır.
//
// ---------------------------------------------------------------------------
// Köçürülərkən düzəldilən iki qüsur
// ---------------------------------------------------------------------------
//
// GITHUB `blob/` LİNKLƏRİ ŞƏKİL QAYTARMIR. Mənbədə şəkillər belə yazılıb:
//    https://github.com/<o>/<r>/blob/main/docs/logo.png
// Ölçüldü: bu ünvan 200 qaytarır, amma `text/html`, 226 KB — yəni GitHub-ın
// səhifəsidir, şəkil deyil. Həmin şəkillər saytda HEÇ VAXT görünməyib.
// Düzgünü `raw.githubusercontent.com`-dur; ölçüldü: `image/png`, 185 KB.
// Importer çevirir. (Eyni səhv in_my_time repo-sunda da vardı və orada
// düzəldilmişdi — infra/inmytime/miqrasiya-google-cixisi.md. Bu, həmin
// səhvin ikinci nüsxəsidir.)
//
// MEDİA OLMAYAN "MEDİA" YAZILARI. Üç yazının açılacaq heç nəyi yoxdur:
//    icon_set        {library: "Ionicons"}          -> təsvirdir
//    3d_model        {library: "Three.js", ...}     -> təsvirdir
//    external_folder {url: "Google Drive Folder Link"} -> linkin ADIdır, link deyil
// Bunlar `media` cədvəlinə salınsaydı, heç vaxt render oluna bilməyən sətirlər
// olardı. details.tech_notes-a köçürülür və hesabatda göstərilir.

import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import path from 'node:path';

const DRY_RUN = process.argv.includes('--dry-run');
// Mənbə datasında 45 teq istifadə olunur, amma HEÇ YERDƏ elan olunmayıb.
// Detallar üçün aşağıdakı "İTİRİLƏN TEQLƏR" qeydinə bax. Bu bayraq onları
// `uncategorized` kateqoriyasında yaradır ki, idxal dayanmasın; kateqoriya və
// ikon sonradan admin panelindən verilir.
const CREATE_MISSING_TAGS = process.argv.includes('--create-missing-tags');
const ROOT = process.cwd();

const FIXED_DATA = path.join(ROOT, 'public', 'fixed_data');
const TAGS_DIR = path.join(ROOT, 'public', 'tags');

// items cədvəlində öz sütunu olan açarlar. Qalan hər şey details-ə gedir.
const COLUMN_KEYS = new Set([
    'id', 'type', 'subtype', 'title', 'description', 'date',
    'media', 'tagIds', 'data_folder', 'path', 'tags',
]);

// Həqiqətən açıla bilən media növləri.
const REAL_MEDIA = new Set(['pdf', 'image', 'video', 'url']);

const report = {
    items: 0,
    media: 0,
    mediaSkipped: [],
    blobRewritten: [],
    unknownMedia: [],
    missingTags: [],
    emptyDetails: 0,
};

// --- kömkçilər -------------------------------------------------------------

function readJson(file) {
    return JSON.parse(readFileSync(file, 'utf8'));
}

function walk(dir, out = []) {
    if (!existsSync(dir)) return out;
    for (const name of readdirSync(dir)) {
        const full = path.join(dir, name);
        if (statSync(full).isDirectory()) walk(full, out);
        else if (name === 'about.json') out.push(full);
    }
    return out;
}

// github.com/<o>/<r>/blob/<ref>/<yol>  ->  raw.githubusercontent.com/<o>/<r>/<ref>/<yol>
function rewriteGithubBlob(url) {
    const m = /^https:\/\/github\.com\/([^/]+)\/([^/]+)\/blob\/(.+)$/.exec(url);
    if (!m) return null;
    return `https://raw.githubusercontent.com/${m[1]}/${m[2]}/${m[3]}`;
}

function isHttpUrl(s) {
    return typeof s === 'string' && /^https?:\/\//.test(s);
}

// --- elementlər ------------------------------------------------------------

function collectItems() {
    const out = [];
    for (const file of walk(FIXED_DATA)) {
        const raw = readJson(file);
        // Layihələr massivdir, qalanları tək obyekt — tələ 1.
        for (const entry of Array.isArray(raw) ? raw : [raw]) {
            out.push({ file: path.relative(ROOT, file).split(path.sep).join('/'), entry });
        }
    }
    return out;
}

function normalizeType(t) {
    if (t === 'projects') return 'project';   // tələ 2
    return t;
}

function normalizeMedia(itemId, list) {
    const media = [];
    const techNotes = [];

    (list ?? []).forEach((m, i) => {
        const kind = m.type;

        // Media olmayan yazılar -> details.tech_notes
        if (kind === 'icon_set' || kind === '3d_model' || kind === 'external_folder') {
            const note = {
                kind,
                ...(m.library ? { library: m.library } : {}),
                ...(m.name ? { name: m.name } : {}),
                ...(m.description ? { description: m.description } : {}),
                ...(m.alt ? { alt: m.alt } : {}),
                // "Google Drive Folder Link" kimi link OLMAYAN dəyərlər də
                // burada qalır — atılmır, amma media kimi göstərilmir.
                ...(m.url && !isHttpUrl(m.url) ? { url_label: m.url } : {}),
                ...(isHttpUrl(m.url) ? { url: m.url } : {}),
            };
            techNotes.push(note);
            report.mediaSkipped.push({ itemId, kind, reason: 'açıla bilən media deyil' });
            return;
        }

        if (!REAL_MEDIA.has(kind)) {
            report.unknownMedia.push({ itemId, kind });
            return;
        }

        const title = m.title ?? m.alt ?? m.name ?? null;
        const row = { kind, title, storage_path: null, external_url: null, sort_index: i };

        if (m.path) {
            // Yol mənbədəki kimi saxlanılır ("fixed_data/..."). Media volume-u
            // eyni quruluşu daşıyacaq, ona görə çevirməyə ehtiyac yoxdur —
            // çevirmək köhnə və yeni yolları uyğunlaşdırmaq işi yaradardı.
            row.storage_path = m.path;
        } else if (isHttpUrl(m.url_text)) {
            row.external_url = m.url_text;
        } else if (isHttpUrl(m.url)) {
            const raw = rewriteGithubBlob(m.url);
            if (raw) {
                report.blobRewritten.push({ itemId, from: m.url, to: raw });
                row.external_url = raw;
            } else {
                row.external_url = m.url;
            }
        } else {
            report.mediaSkipped.push({ itemId, kind, reason: 'nə fayl yolu, nə etibarlı link var' });
            return;
        }

        media.push(row);
    });

    return { media, techNotes };
}

function normalizeItem({ file, entry }) {
    const id = entry.id;
    const type = normalizeType(entry.type);
    const { media, techNotes } = normalizeMedia(id, entry.media);

    const details = {};
    for (const [k, v] of Object.entries(entry)) {
        if (COLUMN_KEYS.has(k)) continue;
        if (v === null || v === undefined) continue;
        if (Array.isArray(v) && v.length === 0) continue;
        details[k] = v;
    }
    if (techNotes.length) details.tech_notes = techNotes;
    if (Object.keys(details).length === 0) report.emptyDetails++;

    const d = entry.date ?? {};

    return {
        id,
        type,
        subtype: entry.subtype ?? null,
        title: entry.title,
        description: entry.description ?? null,
        date_year: d.year ?? null,
        date_month: d.month ?? null,
        date_day: d.day ?? null,
        details,
        legacy_folder: entry.data_folder ?? entry.path ?? null,
        tagIds: entry.tagIds ?? [],
        media,
        sourceFile: file,
    };
}

// --- teqlər ----------------------------------------------------------------

function collectTags() {
    const categories = readJson(path.join(TAGS_DIR, 'about.json')).tagTypes.map((t, i) => ({
        id: t.id, name: t.name, icon: t.icon ?? null, color: t.color ?? null, sort_index: i,
    }));

    const tags = [];
    const seen = new Set();
    for (const file of walk(TAGS_DIR)) {
        const raw = readJson(file);
        for (const t of raw.tags ?? []) {
            if (seen.has(t.id)) continue;      // eyni teq iki faylda ola bilər
            seen.add(t.id);
            // `count` QƏSDƏN GÖTÜRÜLMÜR — baza onu hesablayır, saxlamır.
            tags.push({ id: t.id, name: t.name, category_id: t.type, icon_path: t.path ?? null });
        }
    }
    return { categories, tags };
}

// --- interfeys tərcümələri və parametrlər ----------------------------------

function collectUiTranslations() {
    const file = path.join(ROOT, 'src', 'data', 'translations.json');
    if (!existsSync(file)) return [];
    const data = readJson(file);
    const out = [];
    for (const [lang, pairs] of Object.entries(data)) {
        for (const [key, value] of Object.entries(pairs)) out.push({ key, lang, value });
    }
    return out;
}

function collectSettings() {
    const out = [];
    const socials = path.join(ROOT, 'src', 'data', 'socials.json');
    if (existsSync(socials)) out.push({ key: 'socials', value: readJson(socials) });
    const cv = path.join(ROOT, 'public', 'cv', 'about.json');
    if (existsSync(cv)) out.push({ key: 'cv', value: readJson(cv) });
    return out;
}

// --- hesabat ---------------------------------------------------------------

function printReport(items, tagData, ui, settings) {
    const byType = {};
    for (const i of items) byType[i.type] = (byType[i.type] ?? 0) + 1;

    console.log('\n=== İDXAL HESABATI ===\n');
    console.log(`  elementlər      : ${items.length}  ${JSON.stringify(byType)}`);
    console.log(`  teq kateqoriyası: ${tagData.categories.length}`);
    console.log(`  teqlər          : ${tagData.tags.length}`);
    console.log(`  media sətirləri : ${report.media}`);
    console.log(`  interfeys mətni : ${ui.length}`);
    console.log(`  parametrlər     : ${settings.length}`);

    if (report.blobRewritten.length) {
        console.log(`\n  --- GitHub blob -> raw çevrildi (${report.blobRewritten.length}) ---`);
        console.log('  Bu linklər mənbədə şəkil yox, HTML səhifə qaytarırdı.');
        for (const r of report.blobRewritten) console.log(`    ${r.itemId}: ${r.to}`);
    }

    if (report.mediaSkipped.length) {
        console.log(`\n  --- media cədvəlinə SALINMADI (${report.mediaSkipped.length}) ---`);
        console.log('  Bunlar details.tech_notes-a köçürüldü, atılmadı.');
        for (const r of report.mediaSkipped) console.log(`    ${r.itemId} [${r.kind}]: ${r.reason}`);
    }

    if (report.unknownMedia.length) {
        console.log(`\n  --- TANIMADIĞIM media növü (${report.unknownMedia.length}) ---`);
        for (const r of report.unknownMedia) console.log(`    ${r.itemId}: ${r.kind}`);
    }

    if (report.createdTags?.length) {
        console.log(`
  --- YENİ yaradılan teqlər (${report.createdTags.length}) ---`);
        console.log('  Elementlər bunlara istinad edirdi, amma heç yerdə elan olunmamışdı.');
        console.log('  `uncategorized` kateqoriyasına salındı — kateqoriya və ikon');
        console.log('  admin panelindən verilməlidir.');
        console.log('    ' + report.createdTags.join(', '));
    }

    if (report.missingTags.length) {
        console.log(`\n  --- ⛔ MÖVCUD OLMAYAN TEQ-ə istinad (${report.missingTags.length}) ---`);
        for (const r of report.missingTags) console.log(`    ${r.itemId} -> ${r.tagId}`);
    }

    console.log('');
}

// --- yazma -----------------------------------------------------------------

async function write(items, tagData, ui, settings) {
    const pg = (await import('pg')).default;
    const client = new pg.Client({
        host: process.env.DB_HOST ?? 'localhost',
        port: Number(process.env.DB_PORT ?? 5432),
        database: process.env.DB_NAME ?? 'portfolio',
        user: process.env.DB_USER ?? 'portfolio',
        password: process.env.DB_PASSWORD,
    });
    await client.connect();

    try {
        await client.query('BEGIN');

        for (const c of tagData.categories) {
            await client.query(
                `INSERT INTO tag_categories (id, name, icon, color, sort_index)
                 VALUES ($1,$2,$3,$4,$5)
                 ON CONFLICT (id) DO UPDATE SET
                   name=EXCLUDED.name, icon=EXCLUDED.icon,
                   color=EXCLUDED.color, sort_index=EXCLUDED.sort_index`,
                [c.id, c.name, c.icon, c.color, c.sort_index],
            );
        }

        for (const t of tagData.tags) {
            await client.query(
                `INSERT INTO tags (id, name, category_id, icon_path)
                 VALUES ($1,$2,$3,$4)
                 ON CONFLICT (id) DO UPDATE SET
                   name=EXCLUDED.name, category_id=EXCLUDED.category_id,
                   icon_path=EXCLUDED.icon_path`,
                [t.id, t.name, t.category_id, t.icon_path],
            );
        }

        for (const [idx, it] of items.entries()) {
            await client.query(
                `INSERT INTO items (id, type, subtype, title, description,
                                    date_year, date_month, date_day,
                                    published, sort_index, details, legacy_folder)
                 VALUES ($1,$2,$3,$4,$5,$6,$7,$8,true,$9,$10,$11)
                 ON CONFLICT (id) DO UPDATE SET
                   type=EXCLUDED.type, subtype=EXCLUDED.subtype,
                   title=EXCLUDED.title, description=EXCLUDED.description,
                   date_year=EXCLUDED.date_year, date_month=EXCLUDED.date_month,
                   date_day=EXCLUDED.date_day, details=EXCLUDED.details,
                   legacy_folder=EXCLUDED.legacy_folder`,
                [it.id, it.type, it.subtype, it.title, it.description,
                 it.date_year, it.date_month, it.date_day, idx,
                 JSON.stringify(it.details), it.legacy_folder],
            );

            // İngilis mətni tərcümə cədvəlinə də yazılır ki, oxuma sorğusu
            // dilə görə şaxələnməsin.
            await client.query(
                `INSERT INTO item_translations (item_id, lang, title, description)
                 VALUES ($1,'en',$2,$3)
                 ON CONFLICT (item_id, lang) DO UPDATE SET
                   title=EXCLUDED.title, description=EXCLUDED.description`,
                [it.id, it.title, it.description],
            );

            await client.query('DELETE FROM item_tags WHERE item_id = $1', [it.id]);
            for (const tagId of it.tagIds) {
                await client.query(
                    'INSERT INTO item_tags (item_id, tag_id) VALUES ($1,$2) ON CONFLICT DO NOTHING',
                    [it.id, tagId],
                );
            }

            await client.query('DELETE FROM media WHERE item_id = $1', [it.id]);
            for (const m of it.media) {
                await client.query(
                    `INSERT INTO media (item_id, kind, title, storage_path, external_url, sort_index)
                     VALUES ($1,$2,$3,$4,$5,$6)`,
                    [it.id, m.kind, m.title, m.storage_path, m.external_url, m.sort_index],
                );
            }
        }

        for (const t of ui) {
            await client.query(
                `INSERT INTO ui_translations (key, lang, value) VALUES ($1,$2,$3)
                 ON CONFLICT (key, lang) DO UPDATE SET value=EXCLUDED.value`,
                [t.key, t.lang, t.value],
            );
        }

        for (const s of settings) {
            await client.query(
                `INSERT INTO settings (key, value) VALUES ($1,$2)
                 ON CONFLICT (key) DO UPDATE SET value=EXCLUDED.value`,
                [s.key, JSON.stringify(s.value)],
            );
        }

        await client.query('COMMIT');
        console.log('  idxal tamamlandı (COMMIT)');
    } catch (err) {
        await client.query('ROLLBACK');
        console.error('  idxal UĞURSUZ, geri qaytarıldı (ROLLBACK)');
        throw err;
    } finally {
        await client.end();
    }
}

// --- əsas ------------------------------------------------------------------

async function main() {
    const raw = collectItems();
    const items = raw.map(normalizeItem);
    const tagData = collectTags();
    const ui = collectUiTranslations();
    const settings = collectSettings();

    report.media = items.reduce((n, i) => n + i.media.length, 0);

    // Mövcud olmayan teqə istinad FK pozuntusu verərdi — əvvəlcədən tutulur.
    const known = new Set(tagData.tags.map((t) => t.id));
    for (const it of items) {
        for (const tagId of it.tagIds) {
            if (!known.has(tagId)) report.missingTags.push({ itemId: it.id, tagId });
        }
    }

    if (report.missingTags.length && CREATE_MISSING_TAGS) {
        const ids = [...new Set(report.missingTags.map((m) => m.tagId))];
        tagData.categories.push({
            id: 'uncategorized',
            name: 'Uncategorized',
            icon: 'tag',
            color: '#94a3b8',
            sort_index: tagData.categories.length,
        });
        for (const id of ids) {
            tagData.tags.push({
                id,
                // "tailwind-css" -> "Tailwind Css". Təxmin etmir, sadəcə oxunaqlı
                // edir; düzgün adı sahib admin panelindən verir.
                name: id.replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
                category_id: 'uncategorized',
                icon_path: null,
            });
        }
        report.createdTags = ids;
        report.missingTags = [];
    }

    printReport(items, tagData, ui, settings);

    if (report.missingTags.length) {
        console.error('  ⛔ Mövcud olmayan teqlər var — idxal dayandırıldı.');
        console.error('     İki yol var:');
        console.error('       --create-missing-tags  onları `uncategorized`-də yaradır');
        console.error('       ya da teqi public/tags altında əl ilə elan et.');
        process.exit(1);
    }

    if (DRY_RUN) {
        console.log('  --dry-run: bazaya heç nə yazılmadı.\n');
        return;
    }

    await write(items, tagData, ui, settings);
}

main().catch((err) => {
    console.error('\nimport: ' + (err.stack ?? err.message));
    process.exit(1);
});
