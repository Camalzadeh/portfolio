// Admin panelinin data qatı — bütün oxuma və yazma sorğuları burada.
//
// `portfolio-data.ts`-dən İKİ fərqi var və hər ikisi vacibdir:
//
// 1. BURADA KEŞ YOXDUR. Sayt `unstable_cache` ilə oxuyur, çünki ziyarətçi bir
//    saat köhnə məzmunu görsə heç nə olmur. Panel isə redaktə edənin özünə
//    baxır: "yadda saxla" düyməsindən sonra köhnə dəyəri göstərən forma
//    istifadəçini eyni redaktəni iki dəfə etməyə məcbur edir.
//
// 2. Burada DƏRC OLUNMAMIŞ elementlər də görünür (`published = false`).
//    Saytın sorğularında `WHERE published` var; panel onsuzdur, yoxsa qaralama
//    yaradan kimi itərdi.
//
// Yazma funksiyaları bitəndə `revalidatePortfolio()` çağırır — bu, saytın
// keşini teqə görə ləğv edir. Çağırmasa, dəyişiklik bazada olar, saytda bir
// saata qədər görünməz.

import { updateTag } from 'next/cache';

import { query, transaction } from '@/lib/db';
import { PORTFOLIO_TAG } from '@/lib/portfolio-data';

export const ITEM_TYPES = ['project', 'experience', 'academic'] as const;
export type ItemType = (typeof ITEM_TYPES)[number];

export const LANGS = ['en', 'az'] as const;
export type Lang = (typeof LANGS)[number];

export const MEDIA_KINDS = ['pdf', 'image', 'video', 'url'] as const;
export type MediaKind = (typeof MEDIA_KINDS)[number];

/**
 * Saytın bütün keşlənmiş oxunuşlarını dərhal köhnəlmiş elan edir.
 *
 * `revalidateTag` YOX, `updateTag`. Next 16-da ikisi fərqlidir: `revalidateTag`
 * ikinci arqument — keş profili — istəyir və keşi növbəti sorğuda təzələyir,
 * `updateTag` isə dərhal ləğv edir və "öz yazdığını oxu" davranışını verir.
 * Fərq paneldə görünür: yadda saxladıqdan sonra sayta baxanda dəyişiklik ORADA
 * olmalıdır, bir sorğu sonra yox.
 *
 * `updateTag` YALNIZ server action-dan çağırıla bilər. Bu faylın bütün yazma
 * funksiyaları action-dan çağırılır; route handler-dən çağırılsa, Next özü
 * aydın səhv atır.
 */
export function revalidatePortfolio(): void {
    updateTag(PORTFOLIO_TAG);
}

// --- səhvlər ----------------------------------------------------------------

/**
 * İstifadəçiyə göstərilməsi nəzərdə tutulan səhv. Formalar yalnız bunun
 * mətnini göstərir; başqa hər şey ümumi mesaja çevrilir, çünki `pg`-nin öz
 * mətni cədvəl və məhdudiyyət adlarını brauzerə çıxarır.
 */
export class AdminError extends Error {}

interface PgErrorLike { code?: string; constraint?: string; detail?: string }

/** `pg` səhvini oxunaqlı mesaja çevirir. Tanımadığını olduğu kimi ötürmür. */
export function describeDbError(err: unknown): string {
    if (err instanceof AdminError) return err.message;

    const e = err as PgErrorLike;
    switch (e?.code) {
        case '23505':
            return 'Bu id artıq mövcuddur.';
        case '23503':
            return 'İstinad olunan sətir yoxdur (silinmiş teq və ya element).';
        case '23514':
            return e.constraint === 'media_target_ck'
                ? 'Media ya fayl, ya link olmalıdır — ikisi birdən və ya heç biri olmaz.'
                : 'Dəyər məhdudiyyətə uyğun gəlmir.';
        default:
            console.error('[admin-data] gözlənilməyən baza səhvi:', err);
            return 'Baza əməliyyatı alınmadı. Server jurnalına bax.';
    }
}

// --- yoxlama ----------------------------------------------------------------

// id həm də URL-dir (`/projects/guardian-x`), ona görə forma bunu qəbul
// etməzdən əvvəl kəsir. Boşluq və böyük hərf keçsə, link ya kodlanmış, ya da
// iki fərqli yazılışda mövcud olardı.
const SLUG = /^[a-z0-9][a-z0-9_-]*$/;

export function requireSlug(value: string, field = 'id'): string {
    const v = value.trim();
    if (!SLUG.test(v)) {
        throw new AdminError(
            `${field}: yalnız kiçik hərf, rəqəm, "-" və "_" olmalıdır və hərf/rəqəmlə başlamalıdır.`,
        );
    }
    return v;
}

export function requireText(value: FormDataEntryValue | null, field: string): string {
    const v = String(value ?? '').trim();
    if (!v) throw new AdminError(`${field} boş ola bilməz.`);
    return v;
}

export function optionalText(value: FormDataEntryValue | null): string | null {
    const v = String(value ?? '').trim();
    return v === '' ? null : v;
}

export function optionalInt(value: FormDataEntryValue | null, field: string): number | null {
    const v = String(value ?? '').trim();
    if (v === '') return null;
    const n = Number(v);
    if (!Number.isInteger(n)) throw new AdminError(`${field} tam ədəd olmalıdır.`);
    return n;
}

/**
 * `details` sahəsi formada mətn kimi redaktə olunur. Burada parse edilir ki,
 * səhv JSON bazaya çatmasın — jsonb sütunu onu onsuz da rədd edərdi, amma
 * səhv mesajı "invalid input syntax for type json" olardı və hansı sətirdə
 * olduğunu göstərməzdi.
 */
export function parseDetails(value: FormDataEntryValue | null): Record<string, unknown> {
    const raw = String(value ?? '').trim();
    if (raw === '') return {};

    let parsed: unknown;
    try {
        parsed = JSON.parse(raw);
    } catch (err) {
        throw new AdminError(`details düzgün JSON deyil: ${(err as Error).message}`);
    }

    if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
        throw new AdminError('details obyekt olmalıdır — massiv və ya sadə dəyər yox.');
    }
    return parsed as Record<string, unknown>;
}

// --- icmal ------------------------------------------------------------------

export interface Stats {
    items: { type: string; published: number; draft: number }[];
    /** Ana səhifədəki "Seçilmiş işlər" bölməsində görünən element sayı. */
    featured: number;
    /** Kart mətni (`summary`) yazılmamış, dərc olunmuş elementlər. */
    missingSummary: number;
    tags: number;
    uncategorizedTags: number;
    orphanTags: number;
    media: number;
    uiKeys: number;
    missingAz: number;
    recent: { id: string; title: string; type: string; updated_at: string }[];
}

export async function getStats(): Promise<Stats> {
    const [byType, tagCounts, media, extra, ui, missingAz, recent] = await Promise.all([
        query<{ type: string; published: string; draft: string }>(`
            SELECT type,
                   count(*) FILTER (WHERE published)::text     AS published,
                   count(*) FILTER (WHERE NOT published)::text AS draft
            FROM items GROUP BY type ORDER BY type
        `),
        query<{ total: string; uncategorized: string; orphan: string }>(`
            SELECT count(*)::text AS total,
                   count(*) FILTER (WHERE category_id = 'uncategorized')::text AS uncategorized,
                   count(*) FILTER (WHERE NOT EXISTS (
                       SELECT 1 FROM item_tags it WHERE it.tag_id = t.id
                   ))::text AS orphan
            FROM tags t
        `),
        query<{ count: string }>('SELECT count(*)::text FROM media'),
        // İki yeni sayğac bir sorğuda: ana səhifədə neçə iş görünür, və
        // neçə dərc olunmuş elementin kart mətni yoxdur. İkincisi görünən
        // qüsurdur — kartda təsvirin kəsilmiş ilk cümləsi çıxır.
        query<{ featured: string; missing_summary: string }>(`
            SELECT count(*) FILTER (WHERE featured AND published)::text AS featured,
                   count(*) FILTER (WHERE published AND coalesce(summary, '') = '')::text
                       AS missing_summary
            FROM items
        `),
        query<{ count: string }>("SELECT count(DISTINCT key)::text FROM ui_translations"),
        // Azərbaycanca başlığı olmayan elementlər. i18n boşluğu budur: menyu
        // tərcümə olunur, məzmun ingiliscə qalır.
        query<{ count: string }>(`
            SELECT count(*)::text FROM items i
            WHERE NOT EXISTS (
                SELECT 1 FROM item_translations t
                WHERE t.item_id = i.id AND t.lang = 'az' AND coalesce(t.title, '') <> ''
            )
        `),
        query<{ id: string; title: string; type: string; updated_at: string }>(`
            SELECT id, title, type, to_char(updated_at, 'YYYY-MM-DD HH24:MI') AS updated_at
            FROM items ORDER BY updated_at DESC LIMIT 8
        `),
    ]);

    return {
        items: byType.map((r) => ({
            type: r.type,
            published: Number(r.published),
            draft: Number(r.draft),
        })),
        featured: Number(extra[0]?.featured ?? 0),
        missingSummary: Number(extra[0]?.missing_summary ?? 0),
        tags: Number(tagCounts[0]?.total ?? 0),
        uncategorizedTags: Number(tagCounts[0]?.uncategorized ?? 0),
        orphanTags: Number(tagCounts[0]?.orphan ?? 0),
        media: Number(media[0]?.count ?? 0),
        uiKeys: Number(ui[0]?.count ?? 0),
        missingAz: Number(missingAz[0]?.count ?? 0),
        recent,
    };
}

// --- naviqasiya sayğacları ---------------------------------------------------

export interface NavCounts {
    drafts: number;
    uncategorizedTags: number;
    itemsMissingAz: number;
    keysMissingAz: number;
}

/**
 * Yan menyudakı nişanlar üçün dörd rəqəm — BİR sorğuda.
 *
 * `getStats()` işlədilmir, çünki o, altı sorğu atır və `recent` siyahısını da
 * gətirir. Bu funksiya HƏR admin səhifəsində çağırılır (layout-dadır), yəni
 * qiyməti mümkün qədər kiçik olmalıdır. Dörd skalyar alt-sorğu bir gedişdədir.
 *
 * Nişanların mənası: "burada gözləyən iş var". Sıfırdırsa nişan GÖSTƏRİLMİR —
 * həmişə görünən boş sayğac oxunmamağa öyrədir.
 */
export async function getNavCounts(): Promise<NavCounts> {
    const rows = await query<{
        drafts: string; uncategorized: string; items_missing_az: string; keys_missing_az: string;
    }>(`
        SELECT
            (SELECT count(*) FROM items WHERE NOT published)::text AS drafts,
            (SELECT count(*) FROM tags WHERE category_id = 'uncategorized')::text AS uncategorized,
            (SELECT count(*) FROM items i WHERE NOT EXISTS (
                SELECT 1 FROM item_translations t
                WHERE t.item_id = i.id AND t.lang = 'az' AND coalesce(t.title, '') <> ''
            ))::text AS items_missing_az,
            (SELECT count(*) FROM (
                SELECT key FROM ui_translations GROUP BY key
                HAVING count(*) FILTER (WHERE lang = 'az' AND coalesce(value, '') <> '') = 0
            ) x)::text AS keys_missing_az
    `);

    const r = rows[0];
    return {
        drafts: Number(r?.drafts ?? 0),
        uncategorizedTags: Number(r?.uncategorized ?? 0),
        itemsMissingAz: Number(r?.items_missing_az ?? 0),
        keysMissingAz: Number(r?.keys_missing_az ?? 0),
    };
}

// --- kodda olan, bazada olmayan interfeys açarları ----------------------------

/**
 * `site-copy.ts`-dəki hansı açarların BAZADA sətri yoxdur.
 *
 * Bu, mərhələ 6-nın gətirdiyi qatın nəticəsidir: mətn əvvəlcə bazada axtarılır,
 * tapılmasa koddakı defolt işlənir. Yəni sayt bu açarlar üçün onsuz da düzgün
 * mətn göstərir — ekranda heç nə sınmır.
 *
 * Panelin onları GÖSTƏRMƏSİ isə vacibdir, çünki əks halda redaktə edilə bilən,
 * amma mövcudluğu bilinməyən mətnlər olardı: "bu yazını haradan dəyişim?"
 * sualının cavabı heç yerdə görünməzdi.
 */
export async function listUnoverriddenCopyKeys(
    keys: string[],
): Promise<string[]> {
    if (keys.length === 0) return [];

    const rows = await query<{ key: string }>(
        'SELECT DISTINCT key FROM ui_translations WHERE key = ANY($1)',
        [keys],
    );
    const inDb = new Set(rows.map((r) => r.key));
    return keys.filter((k) => !inDb.has(k));
}

// --- panel üzrə ümumi axtarış ------------------------------------------------

export interface AdminHit {
    kind: 'item' | 'tag' | 'ui' | 'setting';
    id: string;
    label: string;
    detail: string | null;
    href: string;
}

/**
 * Panelin bütün bölmələrində axtarır.
 *
 * NİYƏ LAZIM İDİ: hər bölmənin öz süzgəci vardı, amma "bu sözü harada
 * yazmışam?" sualının cavabı yox idi — teq adı, interfeys mətni və element
 * başlığı üç ayrı ekranda axtarılırdı. Redaktə edən adam çox vaxt tam olaraq
 * bunu soruşur.
 *
 * Sayt axtarışından (`site-search.ts`) FƏRQLİ olaraq burada QARALAMALAR da
 * görünür — panel dərc olunmamış məzmunu idarə etmək üçündür.
 */
export async function searchAdmin(rawQuery: string, perKind = 6): Promise<AdminHit[]> {
    const term = rawQuery.trim();
    if (term.length < 2) return [];
    const like = `%${term.replace(/[%_\\]/g, (m) => '\\' + m)}%`;

    const [items, tags, ui, settings] = await Promise.all([
        query<{ id: string; title: string; type: string; published: boolean }>(`
            SELECT id, title, type, published FROM items
            WHERE id ILIKE $1 OR title ILIKE $1 OR coalesce(summary, '') ILIKE $1
               OR coalesce(description, '') ILIKE $1
            ORDER BY (title ILIKE $1) DESC, title
            LIMIT $2
        `, [like, perKind]),
        query<{ id: string; name: string; category_id: string; usage: string }>(`
            SELECT t.id, t.name, t.category_id,
                   (SELECT count(*) FROM item_tags it WHERE it.tag_id = t.id)::text AS usage
            FROM tags t
            WHERE t.id ILIKE $1 OR t.name ILIKE $1
            ORDER BY t.name
            LIMIT $2
        `, [like, perKind]),
        query<{ key: string; value: string; lang: string }>(`
            SELECT key, value, lang FROM ui_translations
            WHERE key ILIKE $1 OR value ILIKE $1
            ORDER BY key
            LIMIT $2
        `, [like, perKind]),
        query<{ key: string }>(`
            SELECT key FROM settings
            WHERE key ILIKE $1 OR value::text ILIKE $1
            ORDER BY key
            LIMIT $2
        `, [like, perKind]),
    ]);

    return [
        ...items.map((r): AdminHit => ({
            kind: 'item',
            id: r.id,
            label: r.title,
            detail: r.published ? r.type : `${r.type} · qaralama`,
            href: `/admin/items/${r.id}`,
        })),
        ...tags.map((r): AdminHit => ({
            kind: 'tag',
            id: r.id,
            label: r.name,
            detail: `${r.category_id} · ${r.usage} elementdə`,
            // Teqin öz səhifəsi yoxdur; siyahı onun kateqoriyası ilə açılır.
            href: `/admin/tags?q=${encodeURIComponent(r.id)}`,
        })),
        ...ui.map((r): AdminHit => ({
            kind: 'ui',
            id: `${r.key}:${r.lang}`,
            label: r.key,
            detail: `${r.lang.toUpperCase()} · ${r.value}`,
            href: `/admin/translations?q=${encodeURIComponent(r.key)}`,
        })),
        ...settings.map((r): AdminHit => ({
            kind: 'setting',
            id: r.key,
            label: r.key,
            detail: null,
            href: '/admin/settings',
        })),
    ];
}

// --- elementlər -------------------------------------------------------------

// --- səhifələmə -------------------------------------------------------------

// Siyahılar SERVERDƏ kəsilir, brauzerdə yox.
//
// Hazırda 37 element var və hamısını bir səhifədə vermək işləyərdi. Bu, elə
// belə "gələcək üçün" deyil: dataset bu panel vasitəsilə böyüyəcək, və sərhəd
// keçiləndə səhifə səssizcə yavaşlamır — o vaxta qədər yüz element hər açılışda
// yüz `count(*)` alt-sorğusu və yüz sətirlik HTML deməkdir.
//
// Ümumi say AYRICA sorğu ilə alınmır: `count(*) OVER ()` eyni gedişdə gəlir.
// İki sorğu olsaydı, onların arasında yazılan sətir "12 nəticə" deyib 11 sətir
// göstərməyə imkan verərdi.
export interface Page<T> {
    rows: T[];
    total: number;
    page: number;
    perPage: number;
    pages: number;
}

// ILIKE-da `%`, `_` və `\` xüsusi mənalıdır. Qaçırılmasa, başlığında `_` olan
// elementi axtarmaq istənilən bir simvola uyğun gələn nümunə verər — yəni
// axtarış nəticəsi səssizcə yanlış olar.
export function likePattern(value: string): string {
    return '%' + value.replace(/[%_\\]/g, (m) => '\\' + m) + '%';
}

/** Səhifə nömrəsini təhlükəsiz oxuyur — `?page=abc` və `?page=-3` 1-ə düşür. */
export function readPage(value: string | undefined): number {
    const n = Number(value);
    return Number.isInteger(n) && n > 0 ? n : 1;
}

function buildPage<T>(rows: (T & { total?: string })[], page: number, perPage: number): Page<T> {
    // Say `count(*) OVER ()`-dən gəlir, yəni HƏR sətirdə təkrarlanır. Boş
    // nəticədə heç bir sətir yoxdur və say da yoxdur — sıfır doğru cavabdır.
    const total = Number(rows[0]?.total ?? 0);

    // `total` sütunu sətirlərdən çıxarılır: o, sorğunun texniki əlavəsidir,
    // sətrin öz sahəsi deyil, və komponentlərə sızsa "hər elementin total-ı
    // var" kimi görünərdi.
    const clean = rows.map((row) => {
        const copy = { ...row };
        delete copy.total;
        return copy as unknown as T;
    });

    return {
        rows: clean,
        total,
        page,
        perPage,
        pages: Math.max(1, Math.ceil(total / perPage)),
    };
}

export interface ItemListRow {
    id: string;
    type: string;
    subtype: string | null;
    title: string;
    published: boolean;
    /** Ana səhifədəki "Seçilmiş işlər" bölməsində görünürmü. */
    featured: boolean;
    /** Kart mətni yazılıbmı. Yoxdursa sayt təsvirin ilk cümləsini kəsir. */
    has_summary: boolean;
    sort_index: number;
    date_year: number | null;
    date_month: number | null;
    tag_count: number;
    media_count: number;
    has_az: boolean;
}

export interface ItemFilter {
    type?: string;
    subtype?: string;
    q?: string;
    /** 'published' | 'draft' — boş: hamısı */
    state?: string;
    /** yalnız bu teqi daşıyanlar */
    tag?: string;
    /** '1' — yalnız azərbaycanca başlığı olmayanlar */
    missingAz?: string;
    /** 'title' | 'updated' — boş: növ + sıra (saytdakı sıra) */
    sort?: string;
    page?: number;
}

export const ITEMS_PER_PAGE = 25;

export async function listItems(filter: ItemFilter = {}): Promise<Page<ItemListRow>> {
    const where: string[] = [];
    const params: unknown[] = [];

    if (filter.type && (ITEM_TYPES as readonly string[]).includes(filter.type)) {
        params.push(filter.type);
        where.push(`i.type = $${params.length}`);
    }
    if (filter.subtype?.trim()) {
        params.push(filter.subtype.trim());
        where.push(`i.subtype = $${params.length}`);
    }
    if (filter.q?.trim()) {
        // Başlıq, id VƏ təsvir. Əvvəl yalnız ilk ikisi idi; elementi çox olan
        // siyahıda adamın yadında qalan tez-tez təsvirdəki sözdür.
        params.push(likePattern(filter.q.trim()));
        where.push(`(i.title ILIKE $${params.length} OR i.id ILIKE $${params.length}
                     OR i.description ILIKE $${params.length})`);
    }
    if (filter.state === 'published') where.push('i.published');
    if (filter.state === 'draft') where.push('NOT i.published');

    if (filter.tag?.trim()) {
        params.push(filter.tag.trim());
        where.push(`EXISTS (SELECT 1 FROM item_tags it
                            WHERE it.item_id = i.id AND it.tag_id = $${params.length})`);
    }
    if (filter.missingAz === '1') {
        where.push(`NOT EXISTS (SELECT 1 FROM item_translations t
                                WHERE t.item_id = i.id AND t.lang = 'az'
                                  AND coalesce(t.title, '') <> '')`);
    }

    // Sıralama istifadəçinin seçimidir, amma SQL-ə birbaşa qoyulmur — seçim
    // sabit siyahıdandır. Formadan gələn mətni ORDER BY-a yapışdırmaq inyeksiya
    // yoludur və parametr kimi ötürmək də işləmir.
    const order =
        filter.sort === 'title'   ? 'i.title, i.id'
      : filter.sort === 'updated' ? 'i.updated_at DESC, i.id'
      : 'i.type, i.sort_index, i.id';

    const page = filter.page && filter.page > 0 ? filter.page : 1;
    params.push(ITEMS_PER_PAGE, (page - 1) * ITEMS_PER_PAGE);

    const rows = await query<ItemListRow & { tag_count: string; media_count: string; total: string }>(`
        SELECT i.id, i.type, i.subtype, i.title, i.published, i.featured, i.sort_index,
               i.date_year, i.date_month,
               (coalesce(i.summary, '') <> '') AS has_summary,
               (SELECT count(*) FROM item_tags it WHERE it.item_id = i.id)::text AS tag_count,
               (SELECT count(*) FROM media m WHERE m.item_id = i.id)::text       AS media_count,
               EXISTS (
                   SELECT 1 FROM item_translations t
                   WHERE t.item_id = i.id AND t.lang = 'az' AND coalesce(t.title, '') <> ''
               ) AS has_az,
               count(*) OVER ()::text AS total
        FROM items i
        ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
        ORDER BY ${order}
        LIMIT $${params.length - 1} OFFSET $${params.length}
    `, params);

    const result = buildPage<ItemListRow>(
        rows.map((r) => ({
            ...r,
            tag_count: Number(r.tag_count),
            media_count: Number(r.media_count),
        })),
        page,
        ITEMS_PER_PAGE,
    );
    return result;
}

/** Süzgəc siyahısı üçün mövcud alt-kateqoriyalar — sabit siyahı deyil, bazadakılar. */
export async function listSubtypes(): Promise<{ type: string; subtype: string; count: number }[]> {
    const rows = await query<{ type: string; subtype: string; count: string }>(`
        SELECT type, subtype, count(*)::text AS count
        FROM items WHERE subtype IS NOT NULL
        GROUP BY type, subtype ORDER BY type, subtype
    `);
    return rows.map((r) => ({ ...r, count: Number(r.count) }));
}

export interface ItemDetail {
    id: string;
    type: ItemType;
    subtype: string | null;
    title: string;
    summary: string | null;
    description: string | null;
    date_year: number | null;
    date_month: number | null;
    date_day: number | null;
    published: boolean;
    featured: boolean;
    sort_index: number;
    details: Record<string, unknown>;
    legacy_folder: string | null;
    tagIds: string[];
    translations: Record<Lang, { title: string | null; description: string | null }>;
}

export async function getItem(id: string): Promise<ItemDetail | null> {
    const rows = await query<Omit<ItemDetail, 'tagIds' | 'translations'>>(`
        SELECT id, type, subtype, title, summary, description,
               date_year, date_month, date_day, published, featured, sort_index,
               details, legacy_folder
        FROM items WHERE id = $1
    `, [id]);

    const item = rows[0];
    if (!item) return null;

    const [tagRows, translationRows] = await Promise.all([
        query<{ tag_id: string }>('SELECT tag_id FROM item_tags WHERE item_id = $1 ORDER BY tag_id', [id]),
        query<{ lang: Lang; title: string | null; description: string | null }>(
            'SELECT lang, title, description FROM item_translations WHERE item_id = $1', [id],
        ),
    ]);

    const translations = {
        en: { title: null, description: null },
        az: { title: null, description: null },
    } as ItemDetail['translations'];
    for (const t of translationRows) translations[t.lang] = { title: t.title, description: t.description };

    return { ...item, tagIds: tagRows.map((r) => r.tag_id), translations };
}

export interface ItemInput {
    id: string;
    type: ItemType;
    subtype: string | null;
    title: string;
    summary: string | null;
    description: string | null;
    dateYear: number | null;
    dateMonth: number | null;
    dateDay: number | null;
    published: boolean;
    featured: boolean;
    sortIndex: number;
    details: Record<string, unknown>;
    legacyFolder: string | null;
    tagIds: string[];
    translations: Record<Lang, { title: string | null; description: string | null }>;
}

// Tarix sütunlarının CHECK-ləri bazada var, amma səhvi formada tutmaq daha
// yaxşı mesaj verir. Bir qayda bazada YOXDUR və yalnız burada yoxlanılır:
// günü bilib ayı bilməmək mənasızdır.
function validateDate(input: ItemInput): void {
    if (input.dateMonth !== null && (input.dateMonth < 1 || input.dateMonth > 12)) {
        throw new AdminError('Ay 1–12 aralığında olmalıdır.');
    }
    if (input.dateDay !== null && (input.dateDay < 1 || input.dateDay > 31)) {
        throw new AdminError('Gün 1–31 aralığında olmalıdır.');
    }
    if (input.dateDay !== null && input.dateMonth === null) {
        throw new AdminError('Gün verilibsə, ay da verilməlidir.');
    }
    if (input.dateMonth !== null && input.dateYear === null) {
        throw new AdminError('Ay verilibsə, il də verilməlidir.');
    }
}

async function writeTagsAndTranslations(
    q: <R = unknown>(text: string, params?: unknown[]) => Promise<R[]>,
    id: string,
    input: ItemInput,
): Promise<void> {
    // Teqlər tam əvəz olunur. Fərqi hesablamaq (hansı əlavə olundu, hansı
    // çıxarıldı) bu ölçüdə heç nə qazandırmır — bir elementdə ən çoxu on
    // teq var.
    await q('DELETE FROM item_tags WHERE item_id = $1', [id]);
    if (input.tagIds.length) {
        await q(
            `INSERT INTO item_tags (item_id, tag_id)
             SELECT $1, unnest($2::text[])`,
            [id, input.tagIds],
        );
    }

    for (const lang of LANGS) {
        const t = input.translations[lang];
        const empty = !t.title && !t.description;
        if (empty) {
            // Boş tərcümə sətri SAXLANILMIR. Əks halda "az tərcüməsi var"
            // sorğusu boş sətri də sayardı və icmaldakı sayğac yalan danışardı.
            await q('DELETE FROM item_translations WHERE item_id = $1 AND lang = $2', [id, lang]);
            continue;
        }
        await q(`
            INSERT INTO item_translations (item_id, lang, title, description)
            VALUES ($1, $2, $3, $4)
            ON CONFLICT (item_id, lang) DO UPDATE
                SET title = excluded.title, description = excluded.description
        `, [id, lang, t.title, t.description]);
    }
}

export async function createItem(input: ItemInput): Promise<void> {
    validateDate(input);

    await transaction(async (q) => {
        await q(`
            INSERT INTO items (id, type, subtype, title, summary, description,
                               date_year, date_month, date_day,
                               published, featured, sort_index, details, legacy_folder)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
        `, [
            input.id, input.type, input.subtype, input.title, input.summary, input.description,
            input.dateYear, input.dateMonth, input.dateDay,
            input.published, input.featured, input.sortIndex,
            JSON.stringify(input.details), input.legacyFolder,
        ]);

        await writeTagsAndTranslations(q, input.id, input);
    });

    revalidatePortfolio();
}

/**
 * Elementi yeniləyir. `currentId` ilə `input.id` fərqlidirsə slug dəyişir və
 * teqlər, media, tərcümələr xarici açarla birlikdə köçür (bax `0002_admin.sql`).
 */
export async function updateItem(currentId: string, input: ItemInput): Promise<void> {
    validateDate(input);

    await transaction(async (q) => {
        const updated = await q<{ id: string }>(`
            UPDATE items SET
                id = $2, type = $3, subtype = $4, title = $5, summary = $6, description = $7,
                date_year = $8, date_month = $9, date_day = $10,
                published = $11, featured = $12, sort_index = $13,
                details = $14, legacy_folder = $15
            WHERE id = $1
            RETURNING id
        `, [
            currentId,
            input.id, input.type, input.subtype, input.title, input.summary, input.description,
            input.dateYear, input.dateMonth, input.dateDay,
            input.published, input.featured, input.sortIndex,
            JSON.stringify(input.details), input.legacyFolder,
        ]);

        if (!updated.length) throw new AdminError('Element tapılmadı — silinib?');

        await writeTagsAndTranslations(q, input.id, input);
    });

    revalidatePortfolio();
}

/** Elementi silir. Teqləri, mediası və tərcümələri kaskadla gedir. */
export async function deleteItem(id: string): Promise<void> {
    await query('DELETE FROM items WHERE id = $1', [id]);
    revalidatePortfolio();
}

export async function setItemPublished(id: string, published: boolean): Promise<void> {
    await query('UPDATE items SET published = $2 WHERE id = $1', [id, published]);
    revalidatePortfolio();
}

// --- teqlər -----------------------------------------------------------------

export interface TagRow {
    id: string;
    name: string;
    category_id: string;
    icon_path: string | null;
    usage: number;
}

export interface CategoryRow {
    id: string;
    name: string;
    icon: string | null;
    color: string | null;
    sort_index: number;
    tag_count: number;
}

export const TAGS_PER_PAGE = 60;

export interface TagFilter {
    category?: string;
    q?: string;
    /** '1' — yalnız heç bir elementdə işlənməyənlər */
    unused?: string;
    page?: number;
}

/**
 * Teqlər — süzülmüş və səhifələnmiş.
 *
 * Süzgəc SQL-dədir, brauzerdə yox. Əvvəl bütün 182 teq gətirilib səhifədə
 * `filter()` ilə kəsilirdi; o, sayğacı da yanıldırdı — "182 teq" yazıb 12
 * sətir göstərmək olardı.
 */
export async function listTags(filter: TagFilter = {}): Promise<Page<TagRow>> {
    const where: string[] = [];
    const params: unknown[] = [];

    if (filter.category?.trim()) {
        params.push(filter.category.trim());
        where.push(`t.category_id = $${params.length}`);
    }
    if (filter.q?.trim()) {
        params.push(likePattern(filter.q.trim()));
        where.push(`(t.id ILIKE $${params.length} OR t.name ILIKE $${params.length})`);
    }
    if (filter.unused === '1') {
        where.push('NOT EXISTS (SELECT 1 FROM item_tags it2 WHERE it2.tag_id = t.id)');
    }

    const page = filter.page && filter.page > 0 ? filter.page : 1;
    params.push(TAGS_PER_PAGE, (page - 1) * TAGS_PER_PAGE);

    const rows = await query<Omit<TagRow, 'usage'> & { usage: string; total: string }>(`
        SELECT t.id, t.name, t.category_id, t.icon_path,
               count(it.item_id)::text AS usage,
               count(*) OVER ()::text  AS total
        FROM tags t
        LEFT JOIN item_tags it ON it.tag_id = t.id
        ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
        GROUP BY t.id, t.name, t.category_id, t.icon_path
        ORDER BY t.category_id, t.id
        LIMIT $${params.length - 1} OFFSET $${params.length}
    `, params);

    return buildPage<TagRow>(rows.map((r) => ({ ...r, usage: Number(r.usage) })), page, TAGS_PER_PAGE);
}

/**
 * Bir teq, id-yə görə.
 *
 * Panel teqləri SIX çiplər kimi göstərir və redaktə yalnız seçilən teq üçün
 * açılır (`?edit=<id>`). Həmin teq süzgəcdən kənarda qala bilər — məsələn
 * adı dəyişdirildikdən sonra axtarışa uyğun gəlmir — ona görə siyahıdan
 * tapmaq kifayət deyil, ayrıca sorğu lazımdır.
 */
export async function getTag(id: string): Promise<TagRow | null> {
    const rows = await query<Omit<TagRow, 'usage'> & { usage: string }>(`
        SELECT t.id, t.name, t.category_id, t.icon_path,
               count(it.item_id)::text AS usage
        FROM tags t
        LEFT JOIN item_tags it ON it.tag_id = t.id
        WHERE t.id = $1
        GROUP BY t.id, t.name, t.category_id, t.icon_path
    `, [id]);

    return rows[0] ? { ...rows[0], usage: Number(rows[0].usage) } : null;
}

/** Element formasının teq seçicisi üçün — orada hamısı lazımdır, səhifələnmir. */
export async function listAllTags(): Promise<TagRow[]> {
    const rows = await query<Omit<TagRow, 'usage'> & { usage: string }>(`
        SELECT t.id, t.name, t.category_id, t.icon_path,
               count(it.item_id)::text AS usage
        FROM tags t
        LEFT JOIN item_tags it ON it.tag_id = t.id
        GROUP BY t.id, t.name, t.category_id, t.icon_path
        ORDER BY t.category_id, t.id
    `);
    return rows.map((r) => ({ ...r, usage: Number(r.usage) }));
}

export async function listCategories(): Promise<CategoryRow[]> {
    const rows = await query<Omit<CategoryRow, 'tag_count'> & { tag_count: string }>(`
        SELECT c.id, c.name, c.icon, c.color, c.sort_index,
               (SELECT count(*) FROM tags t WHERE t.category_id = c.id)::text AS tag_count
        FROM tag_categories c
        ORDER BY c.sort_index, c.id
    `);
    return rows.map((r) => ({ ...r, tag_count: Number(r.tag_count) }));
}

export async function upsertTag(
    currentId: string | null,
    input: { id: string; name: string; categoryId: string; iconPath: string | null },
): Promise<void> {
    if (currentId) {
        const rows = await query<{ id: string }>(`
            UPDATE tags SET id = $2, name = $3, category_id = $4, icon_path = $5
            WHERE id = $1 RETURNING id
        `, [currentId, input.id, input.name, input.categoryId, input.iconPath]);
        if (!rows.length) throw new AdminError('Teq tapılmadı.');
    } else {
        await query(`
            INSERT INTO tags (id, name, category_id, icon_path) VALUES ($1, $2, $3, $4)
        `, [input.id, input.name, input.categoryId, input.iconPath]);
    }
    revalidatePortfolio();
}

/** Bir neçə teqi bir kateqoriyaya köçürür — 45 `uncategorized` teq üçün. */
export async function moveTags(tagIds: string[], categoryId: string): Promise<void> {
    if (!tagIds.length) throw new AdminError('Heç bir teq seçilməyib.');
    await query('UPDATE tags SET category_id = $2 WHERE id = ANY($1::text[])', [tagIds, categoryId]);
    revalidatePortfolio();
}

export async function deleteTag(id: string): Promise<void> {
    // Teqi silmək onu daşıyan elementlərdən də silir (ON DELETE CASCADE).
    // Sayğac formada göstərilir ki, silən adam bunu bilsin.
    await query('DELETE FROM tags WHERE id = $1', [id]);
    revalidatePortfolio();
}

export async function upsertCategory(
    currentId: string | null,
    input: { id: string; name: string; icon: string | null; color: string | null; sortIndex: number },
): Promise<void> {
    if (currentId) {
        const rows = await query<{ id: string }>(`
            UPDATE tag_categories SET id = $2, name = $3, icon = $4, color = $5, sort_index = $6
            WHERE id = $1 RETURNING id
        `, [currentId, input.id, input.name, input.icon, input.color, input.sortIndex]);
        if (!rows.length) throw new AdminError('Kateqoriya tapılmadı.');
    } else {
        await query(`
            INSERT INTO tag_categories (id, name, icon, color, sort_index)
            VALUES ($1, $2, $3, $4, $5)
        `, [input.id, input.name, input.icon, input.color, input.sortIndex]);
    }
    revalidatePortfolio();
}

export async function deleteCategory(id: string): Promise<void> {
    // `tags.category_id`-də ON DELETE yoxdur, yəni içində teq varsa baza
    // özü rədd edir. Mesaj burada daha aydın olur.
    const rows = await query<{ count: string }>(
        'SELECT count(*)::text FROM tags WHERE category_id = $1', [id],
    );
    if (Number(rows[0]?.count ?? 0) > 0) {
        throw new AdminError('Kateqoriyada teq var — əvvəlcə onları başqa kateqoriyaya köçür.');
    }
    await query('DELETE FROM tag_categories WHERE id = $1', [id]);
    revalidatePortfolio();
}

// --- media ------------------------------------------------------------------

export interface MediaRow {
    id: string;
    item_id: string;
    kind: MediaKind;
    title: string | null;
    storage_path: string | null;
    external_url: string | null;
    sort_index: number;
}

export async function listMedia(itemId: string): Promise<MediaRow[]> {
    // `id` bigint-dir; `::text` ona görədir ki, JS böyük tam ədədi itirməsin.
    return query<MediaRow>(`
        SELECT id::text, item_id, kind, title, storage_path, external_url, sort_index
        FROM media WHERE item_id = $1 ORDER BY sort_index, id
    `, [itemId]);
}

export async function addMedia(input: {
    itemId: string;
    kind: MediaKind;
    title: string | null;
    storagePath: string | null;
    externalUrl: string | null;
}): Promise<void> {
    await query(`
        INSERT INTO media (item_id, kind, title, storage_path, external_url, sort_index)
        VALUES ($1, $2, $3, $4, $5,
                coalesce((SELECT max(sort_index) + 1 FROM media WHERE item_id = $1), 0))
    `, [input.itemId, input.kind, input.title, input.storagePath, input.externalUrl]);
    revalidatePortfolio();
}

export async function updateMedia(
    id: string,
    input: { title: string | null; sortIndex: number },
): Promise<void> {
    await query('UPDATE media SET title = $2, sort_index = $3 WHERE id = $1',
        [id, input.title, input.sortIndex]);
    revalidatePortfolio();
}

/** Sətri silir və silinmiş sətrin fayl yolunu qaytarır (fayl ayrıca silinir). */
export async function deleteMedia(id: string): Promise<{ storage_path: string | null } | null> {
    const rows = await query<{ storage_path: string | null }>(
        'DELETE FROM media WHERE id = $1 RETURNING storage_path', [id],
    );
    revalidatePortfolio();
    return rows[0] ?? null;
}

// --- interfeys tərcümələri --------------------------------------------------

export interface UiTranslationRow {
    key: string;
    en: string | null;
    az: string | null;
}

export const UI_PER_PAGE = 40;

export interface UiFilter {
    q?: string;
    /** '1' — yalnız AZ qarşılığı olmayanlar */
    missing?: string;
    page?: number;
}

export async function listUiTranslations(filter: UiFilter = {}): Promise<Page<UiTranslationRow>> {
    // Sətirlər açara görə birləşdirilir ki, forma hər dil üçün ayrı sətir
    // göstərməsin — tərcümə edən adam ikisini yan-yana görməlidir.
    //
    // Süzgəc HAVING-dədir, WHERE-də yox: "AZ-ı yoxdur" şərti qruplaşdırmadan
    // SONRA bilinir. WHERE-ə `lang <> 'az'` yazmaq açarın EN sətrini də
    // gizlədərdi və nəticə hər dəfə boş sütun olardı.
    const having: string[] = [];
    const params: unknown[] = [];

    if (filter.q?.trim()) {
        params.push(likePattern(filter.q.trim()));
        // Açarın özündə DƏ, mətnlərin içində DƏ axtarır. Tərcümə edən adam
        // çox vaxt açarın adını yox, saytda gördüyü sözü yadda saxlayır.
        having.push(`(key ILIKE $${params.length}
                      OR max(value) FILTER (WHERE lang = 'en') ILIKE $${params.length}
                      OR max(value) FILTER (WHERE lang = 'az') ILIKE $${params.length})`);
    }
    if (filter.missing === '1') {
        having.push(`coalesce(max(value) FILTER (WHERE lang = 'az'), '') = ''`);
    }

    const page = filter.page && filter.page > 0 ? filter.page : 1;
    params.push(UI_PER_PAGE, (page - 1) * UI_PER_PAGE);

    const rows = await query<UiTranslationRow & { total: string }>(`
        SELECT key,
               max(value) FILTER (WHERE lang = 'en') AS en,
               max(value) FILTER (WHERE lang = 'az') AS az,
               count(*) OVER ()::text AS total
        FROM ui_translations
        GROUP BY key
        ${having.length ? 'HAVING ' + having.join(' AND ') : ''}
        ORDER BY key
        LIMIT $${params.length - 1} OFFSET $${params.length}
    `, params);

    return buildPage<UiTranslationRow>(rows, page, UI_PER_PAGE);
}

/** Neçə açarın AZ qarşılığı yoxdur — səhifədəki xəbərdarlıq üçün. */
export async function countMissingAzKeys(): Promise<number> {
    const rows = await query<{ count: string }>(`
        SELECT count(*)::text FROM (
            SELECT key FROM ui_translations GROUP BY key
            HAVING coalesce(max(value) FILTER (WHERE lang = 'az'), '') = ''
        ) x
    `);
    return Number(rows[0]?.count ?? 0);
}

export async function setUiTranslation(key: string, values: Record<Lang, string | null>): Promise<void> {
    await transaction(async (q) => {
        for (const lang of LANGS) {
            const value = values[lang];
            if (value === null || value === '') {
                await q('DELETE FROM ui_translations WHERE key = $1 AND lang = $2', [key, lang]);
                continue;
            }
            await q(`
                INSERT INTO ui_translations (key, lang, value) VALUES ($1, $2, $3)
                ON CONFLICT (key, lang) DO UPDATE SET value = excluded.value
            `, [key, lang, value]);
        }
    });
    revalidatePortfolio();
}

export async function deleteUiTranslation(key: string): Promise<void> {
    await query('DELETE FROM ui_translations WHERE key = $1', [key]);
    revalidatePortfolio();
}

// --- parametrlər ------------------------------------------------------------

export interface SettingRow {
    key: string;
    value: unknown;
    updated_at: string;
}

export async function listSettings(): Promise<SettingRow[]> {
    return query<SettingRow>(`
        SELECT key, value, to_char(updated_at, 'YYYY-MM-DD HH24:MI') AS updated_at
        FROM settings ORDER BY key
    `);
}

export async function setSetting(key: string, value: unknown): Promise<void> {
    await query(`
        INSERT INTO settings (key, value) VALUES ($1, $2)
        ON CONFLICT (key) DO UPDATE SET value = excluded.value
    `, [key, JSON.stringify(value)]);
    revalidatePortfolio();
}

export async function deleteSetting(key: string): Promise<void> {
    await query('DELETE FROM settings WHERE key = $1', [key]);
    revalidatePortfolio();
}
