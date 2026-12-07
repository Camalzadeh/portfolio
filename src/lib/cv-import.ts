// `db/cv-archive.json`-dakı hazır CV fayllarını `cv_versions` cədvəlinə salır.
//
// ---------------------------------------------------------------------------
// NİYƏ SKRIPT DEYİL, PANEL DÜYMƏSİ
// ---------------------------------------------------------------------------
//
// Əvvəl bu iş `scripts/import-cvs.mjs` idi və hostda ƏL İLƏ işlədilməli idi.
// Nəticəsi 2026-09-22-də ölçüldü: deploy getdi, əmr işlədilmədi, paneldə isə
// bir dənə də CV görünmədi. Sahibin sözü: «bckde cv lerimi demisdim qoyasan
// orda hec biri yox idi».
//
// Qüsur skriptdə deyil, YERİNDƏ idi. Sahibin gördüyü yeganə idarə səthi
// paneldir; oradan görünməyən addım, olmayan addımdır. İndi idxal bir
// düymədir və skript silinib — iki icra yolu saxlamaq onların bir-birindən
// ayrılması demək olardı.
//
// ⚠️ `is_public` TƏKRAR İDXALDA YENİLƏNMİR. Bir dəfə saytda göstərilməsi
// seçilmiş CV, idxal ikinci dəfə işləyəndə gizlənməməlidir — o seçim
// sahibindir, manifestin deyil. Yalnız YENİ sətirdə manifest dəyəri işlənir.

import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import path from 'node:path';

import { transaction } from '@/lib/db';
import type { Lang } from '@/lib/lang-shared';
import { normaliseLang } from '@/lib/lang-shared';

import type { CvSnapshot } from '@/lib/cv-data';

export interface ArchiveEntry {
    label: string;
    lang: Lang;
    pdf?: string | null;
    docx?: string | null;
    active?: boolean;
    public?: boolean;
}

export interface ImportResult {
    /** Manifestdəki sətir sayı. */
    total: number;
    inserted: number;
    updated: number;
    /** Aktiv edilmiş sətirlərin nömrələri — hər dildə ən çoxu bir. */
    activated: number[];
    /** `public/` altında tapılmayan fayllar. Boş deyilsə heç nə yazılmayıb. */
    missing: string[];
}

/**
 * `file` növündəki sətir üçün minimal snapshot.
 *
 * `snapshot` NOT NULL-dur və bu, qəsdəndir (bax `0004_cv.sql`): generasiya
 * edilmiş versiyanın məzmunu orada donur. Hazır fayl üçün donduracaq məzmun
 * yoxdur — məzmun faylın özündədir — ona görə burada yalnız ad və rol qalır.
 */
function fileSnapshot(lang: Lang): CvSnapshot {
    return {
        generatedAt: new Date().toISOString(),
        lang,
        name: 'Humbat Jamalov',
        role: lang === 'az' ? 'Full Stack mühəndis və tədqiqatçı' : 'Full Stack Engineer & Researcher',
        contact: [],
        summary: '',
        sections: [],
        skills: [],
    };
}

function manifestPath(): string {
    return path.join(process.cwd(), 'db', 'cv-archive.json');
}

/** Manifest oxunur və normallaşdırılır. Fayl yoxdursa boş siyahı. */
export async function readArchiveManifest(): Promise<ArchiveEntry[]> {
    const file = manifestPath();
    if (!existsSync(file)) return [];

    const raw: unknown = JSON.parse(await readFile(file, 'utf8'));
    if (!Array.isArray(raw)) return [];

    return raw.map((row) => {
        const e = row as Record<string, unknown>;
        return {
            label: String(e.label ?? '').trim(),
            lang: normaliseLang(String(e.lang ?? 'en')),
            pdf: e.pdf ? String(e.pdf) : null,
            docx: e.docx ? String(e.docx) : null,
            active: Boolean(e.active),
            public: Boolean(e.public),
        };
    }).filter((e) => e.label && (e.pdf || e.docx));
}

/**
 * Arxivi bazaya salır.
 *
 * `dryRun` ilə heç nə yazılmır — yalnız faylların mövcudluğu yoxlanılır.
 * Fayl yoxlaması BAZADAN ƏVVƏLDİR: olmayan fayla istinad edən sətir, saytda
 * adı görünən, amma açılmayan CV deməkdir — və bu, yalnız kimsə düyməyə
 * basanda bilinir.
 */
export async function importCvArchive(dryRun = false): Promise<ImportResult> {
    const entries = await readArchiveManifest();

    const publicDir = path.join(process.cwd(), 'public');
    const missing: string[] = [];
    for (const e of entries) {
        for (const rel of [e.pdf, e.docx].filter(Boolean) as string[]) {
            if (!existsSync(path.join(publicDir, rel))) missing.push(rel);
        }
    }

    const result: ImportResult = {
        total: entries.length,
        inserted: 0,
        updated: 0,
        activated: [],
        missing,
    };

    if (dryRun || missing.length > 0 || entries.length === 0) return result;

    // Aktivləşdirmə SONDA və AYRICA: «hər dildə bir aktiv» qismi unikal
    // indeksi var, yəni əvvəl köhnəsi söndürülməlidir. Döngənin içində
    // etsək, eyni dildə iki manifest sətri bir-birini ləğv edərdi.
    const toActivate = new Map<Lang, number>();

    await transaction(async (q) => {
        for (const e of entries) {
            const existing = await q<{ id: string }>(
                `SELECT id FROM cv_versions WHERE kind = 'file' AND label = $1 AND lang = $2`,
                [e.label, e.lang],
            );

            let id: number;
            if (existing[0]) {
                id = Number(existing[0].id);
                await q(
                    'UPDATE cv_versions SET pdf_path = $2, docx_path = $3 WHERE id = $1',
                    [id, e.pdf ?? null, e.docx ?? null],
                );
                result.updated += 1;
            } else {
                const rows = await q<{ id: string }>(`
                    INSERT INTO cv_versions
                        (label, lang, kind, options, snapshot, pdf_path, docx_path, is_public)
                    VALUES ($1, $2, 'file', '{}'::jsonb, $3, $4, $5, $6)
                    RETURNING id
                `, [
                    e.label, e.lang, JSON.stringify(fileSnapshot(e.lang)),
                    e.pdf ?? null, e.docx ?? null, Boolean(e.public),
                ]);
                id = Number(rows[0].id);
                result.inserted += 1;
            }

            if (e.active) toActivate.set(e.lang, id);
        }

        for (const [lang, id] of toActivate) {
            await q(
                'UPDATE cv_versions SET is_active = false WHERE lang = $1 AND is_active',
                [lang],
            );
            await q(
                'UPDATE cv_versions SET is_active = true, is_public = true WHERE id = $1',
                [id],
            );
            result.activated.push(id);
        }
    });

    return result;
}
