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

// ---------------------------------------------------------------------------
// YOL XƏRİTƏSİ
// ---------------------------------------------------------------------------
//
// TƏLƏB: «tree kimi her sitein mapi kimi olsun, hansi roputelari var hardan
// hara getmek olur».
//
// Cədvəl sıravidir (`site_routes`), ağac BURADA qurulur — səbəbi
// `0007_site_routes.sql`-in başındadır: `parent_id` sütunu eyni məlumatın
// ikinci nüsxəsi olardı.

export type RouteKind = 'page' | 'auth' | 'dynamic' | 'api';

export interface SiteRoute {
    id: number;
    site_id: string;
    path: string;
    label_en: string;
    label_az: string;
    kind: RouteKind;
    sort_order: number;
}

export interface RouteNode {
    route: SiteRoute;
    path: string;
    children: RouteNode[];
}

const ROUTE_COLUMNS = 'id, site_id, path, label_en, label_az, kind, sort_order';

function toRoute(row: Record<string, unknown>): SiteRoute {
    return {
        id: Number(row.id),
        site_id: String(row.site_id),
        path: String(row.path),
        label_en: String(row.label_en ?? ''),
        label_az: String(row.label_az ?? ''),
        kind: (row.kind as RouteKind) ?? 'page',
        sort_order: Number(row.sort_order ?? 100),
    };
}

/** Yolun dilə uyğun adı. Boşdursa o biri dil, o da boşdursa yolun özü. */
export function routeLabel(route: SiteRoute, lang: Lang): string {
    const picked = lang === 'az'
        ? route.label_az || route.label_en
        : route.label_en || route.label_az;
    return picked || route.path;
}

/**
 * Sıravi sətirlərdən ağac qurur.
 *
 * Valideyn = ən uzun SAXLANILAN prefiks. `/en/technology` üçün `/en` varsa o,
 * yoxdursa kök.
 *
 * ⚠️ ARALIQ DÜYÜN UYDURULMUR. `/a/b/c` tək gəlsə, ağacda yalnız `/a/b/c`
 * görünür — `/a` və `/a/b` düzəldilmir. Səbəb: onlar YOXLANMAYIB. Məsələn
 * `research-assistant`-da `/api/ask` var, amma `/api` özü 404 verir; uydurulan
 * düyün saytda mövcud olmayan bir bölmə göstərərdi.
 *
 * Sınandı (cavabı əvvəlcədən bilinən dörd giriş): `/en` + `/en/*` yuvalanır,
 * `/a/b/c` tək qalır, `/about/` ilə `/about/team` qohum sayılır, sıralamada
 * `sort_order` əlifbanı üstələyir.
 */
export function buildRouteTree(routes: SiteRoute[]): RouteNode[] {
    const nodes = new Map<string, RouteNode>();
    const order = new Map<string, number>();

    for (const route of routes) {
        nodes.set(route.path, { route, path: route.path, children: [] });
        order.set(route.path, route.sort_order);
    }

    // Valideynləri tap. Uzunluğa görə sıralamaq şərtdir: `/a/b` qurulmamış
    // `/a/b/c`-nin valideyni axtarılsa, cavab səhv olardı.
    const roots: RouteNode[] = [];
    const paths = [...nodes.keys()].sort((a, b) => a.length - b.length || a.localeCompare(b));

    for (const path of paths) {
        const node = nodes.get(path) as RouteNode;

        // `/` heç kimin uşağı deyil. Qalanlar üçün öz prefikslərinə baxılır.
        if (path === '/') { roots.push(node); continue; }

        const trimmed = path.replace(/\/$/, '');
        const segments = trimmed.split('/').filter(Boolean);

        let parent: RouteNode | null = null;
        for (let depth = segments.length - 1; depth >= 1; depth -= 1) {
            const candidate = '/' + segments.slice(0, depth).join('/');
            // Yollar həm `/about`, həm `/about/` formasında ola bilər.
            const found = nodes.get(candidate) ?? nodes.get(`${candidate}/`);
            if (found && found !== node) { parent = found; break; }
        }

        if (parent) parent.children.push(node);
        else roots.push(node);
    }

    const sortTree = (list: RouteNode[]) => {
        list.sort((a, b) => {
            const sa = order.get(a.path) ?? 1000;
            const sb = order.get(b.path) ?? 1000;
            return sa - sb || a.path.localeCompare(b.path);
        });
        for (const child of list) sortTree(child.children);
    };
    sortTree(roots);

    return roots;
}

/**
 * İdarə paneli ünvanıdırmı.
 *
 * ---------------------------------------------------------------------------
 * ⚠️ NİYƏ SÜZGƏC KODDADIR, HALBUKİ SƏTİRLƏR ONSUZ DA SİLİNİB
 * ---------------------------------------------------------------------------
 *
 * TƏLƏB (2026-09-23): «sitelar gosterirsen orda admin urlin qetiyyen hec kimi
 * gosterme».
 *
 * `0008_data_cleanup.sql` mövcud iki sətri (`maktap` `/admin/`, `portfolio`
 * `/admin`) bazadan silir. Amma silmək BİR DƏFƏLİK hadisədir: yol xəritəsi
 * paneldən redaktə olunur, yəni sabah kimsə — sahibin özü də ola bilər —
 * yeni bir sayt əlavə edəndə onun `/admin` ünvanını yazar və heç nə etiraz
 * etməz.
 *
 * Ona görə yoxlama OXUMA ANINDADIR: publik səhifə belə bir sətri görsə də
 * göstərmir. Panel isə göstərir — sahib öz yol xəritəsini tam görməlidir,
 * gizlədilən yalnız ZİYARƏTÇİDƏN gizlədilir.
 *
 * ⚠️ BU, TƏHLÜKƏSİZLİK TƏDBİRİ DEYİL. `/admin` ünvanı sirr deyil və onu
 * gizlətmək paneli qorumur — paroldan başqa heç nə qorumur. Bu, sadəcə
 * ziyarətçiyə göstərilən xəritədə idarə qapısının yerini yazmamaqdır.
 */
export function isAdminPath(path: string): boolean {
    const lower = path.toLowerCase();
    return /^\/(admin|wp-admin|adminer|phpmyadmin|manage|dashboard-admin)(\/|$)/.test(lower);
}

async function getPublicRoutesUncached(): Promise<SiteRoute[]> {
    const rows = await query<Record<string, unknown>>(`
        SELECT r.id, r.site_id, r.path, r.label_en, r.label_az, r.kind, r.sort_order
        FROM site_routes r
        JOIN sites s ON s.id = r.site_id
        WHERE s.is_public
        ORDER BY r.site_id, r.sort_order, r.path
    `);
    return rows.map(toRoute).filter((r) => !isAdminPath(r.path));
}

export const getPublicRoutes = unstable_cache(getPublicRoutesUncached, ['site-routes'], CACHE);

// --- panel ------------------------------------------------------------------

export async function listRoutes(siteId: string): Promise<SiteRoute[]> {
    const rows = await query<Record<string, unknown>>(
        `SELECT ${ROUTE_COLUMNS} FROM site_routes WHERE site_id = $1 ORDER BY sort_order, path`,
        [siteId],
    );
    return rows.map(toRoute);
}

export async function upsertRoute(input: Omit<SiteRoute, 'id'> & { id?: number }): Promise<void> {
    if (input.id) {
        await query(`
            UPDATE site_routes
            SET path = $2, label_en = $3, label_az = $4, kind = $5, sort_order = $6
            WHERE id = $1
        `, [input.id, input.path, input.label_en, input.label_az, input.kind, input.sort_order]);
        return;
    }

    // Yeni sətir. Eyni yol varsa yenilənir — panel səssizcə dublikat
    // düzəltməməlidir, və unikal indeks onsuz da icazə verməzdi.
    await query(`
        INSERT INTO site_routes (site_id, path, label_en, label_az, kind, sort_order)
        VALUES ($1, $2, $3, $4, $5, $6)
        ON CONFLICT (site_id, path) DO UPDATE SET
            label_en = excluded.label_en,
            label_az = excluded.label_az,
            kind = excluded.kind,
            sort_order = excluded.sort_order
    `, [input.site_id, input.path, input.label_en, input.label_az, input.kind, input.sort_order]);
}

export async function deleteRoute(id: number): Promise<void> {
    await query('DELETE FROM site_routes WHERE id = $1', [id]);
}
