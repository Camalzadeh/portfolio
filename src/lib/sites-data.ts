import { unstable_cache } from 'next/cache';

import { query } from '@/lib/db';
import type { Lang } from '@/lib/lang-shared';
import { PORTFOLIO_TAG } from '@/lib/portfolio-data';

// "Canlı saytlar" bölməsinin data qatı.
//
// Cədvəlin özü və niyə ayrı olduğu: `db/migrations/0006_sites.sql`.
//
// Keş teqi saytın qalanı ilə EYNİDİR (`PORTFOLIO_TAG`) — panel bir sətri
// dəyişəndə həm `/sites`, həm də ana səhifə təzələnməlidir; iki ayrı teq
// olsaydı, biri təzələnib digəri köhnə qalardı.

const CACHE = { tags: [PORTFOLIO_TAG], revalidate: 3600 };

export interface Site {
    id: string;
    title: string;
    url: string;
    tagline_en: string;
    tagline_az: string;
    stack: string[];
    sort_order: number;
    is_public: boolean;
    note: string | null;
}

const COLUMNS = 'id, title, url, tagline_en, tagline_az, stack, sort_order, is_public, note';

function toSite(row: Record<string, unknown>): Site {
    return {
        id: String(row.id),
        title: String(row.title),
        url: String(row.url),
        tagline_en: String(row.tagline_en ?? ''),
        tagline_az: String(row.tagline_az ?? ''),
        // `text[]` sütunu `pg` tərəfindən massiv kimi gəlir, amma NULL ola
        // bilməz deyə güvənmək düzgün deyil: sütun sonradan dəyişə bilər.
        stack: Array.isArray(row.stack) ? (row.stack as string[]) : [],
        sort_order: Number(row.sort_order ?? 100),
        is_public: Boolean(row.is_public),
        note: (row.note as string | null) ?? null,
    };
}

/** Saytda göstərilən sətir üçün dilə uyğun təsvir. Boşdursa o biri dil. */
export function tagline(site: Site, lang: Lang): string {
    return lang === 'az'
        ? site.tagline_az || site.tagline_en
        : site.tagline_en || site.tagline_az;
}

async function getPublicSitesUncached(): Promise<Site[]> {
    const rows = await query<Record<string, unknown>>(
        `SELECT ${COLUMNS} FROM sites WHERE is_public ORDER BY sort_order, title`,
    );
    return rows.map(toSite);
}

export const getPublicSites = unstable_cache(getPublicSitesUncached, ['sites'], CACHE);

// --- panel ------------------------------------------------------------------
//
// Aşağıdakılar KEŞLƏNMİR: panel öz yazdığını dərhal görməlidir.

export async function listSites(): Promise<Site[]> {
    const rows = await query<Record<string, unknown>>(
        `SELECT ${COLUMNS} FROM sites ORDER BY sort_order, title`,
    );
    return rows.map(toSite);
}

export async function getSite(id: string): Promise<Site | null> {
    const rows = await query<Record<string, unknown>>(
        `SELECT ${COLUMNS} FROM sites WHERE id = $1`, [id],
    );
    return rows[0] ? toSite(rows[0]) : null;
}

/**
 * Sətri yazır — varsa yeniləyir, yoxsa yaradır.
 *
 * `id` sahibin verdiyi slug-dır və DƏYİŞDİRİLMİR: dəyişsəydi, sətir köhnə
 * id ilə qalıb yenisi yaranardı, yəni panel səssizcə dublikat düzəldərdi.
 */
export async function upsertSite(site: Site): Promise<void> {
    await query(`
        INSERT INTO sites (id, title, url, tagline_en, tagline_az, stack, sort_order, is_public, note)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
        ON CONFLICT (id) DO UPDATE SET
            title      = excluded.title,
            url        = excluded.url,
            tagline_en = excluded.tagline_en,
            tagline_az = excluded.tagline_az,
            stack      = excluded.stack,
            sort_order = excluded.sort_order,
            is_public  = excluded.is_public,
            note       = excluded.note
    `, [
        site.id, site.title, site.url, site.tagline_en, site.tagline_az,
        site.stack, site.sort_order, site.is_public, site.note,
    ]);
}

export async function deleteSite(id: string): Promise<void> {
    await query('DELETE FROM sites WHERE id = $1', [id]);
}
