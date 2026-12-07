// Yeni saytın oxuma qatı.
//
// ⚠️ NİYƏ `portfolio-data.ts` İŞLƏNMİR
//
// O fayl KÖHNƏ `portfolio.json` formasını qaytarır və bunu qəsdən edir:
// mərhələ 2-də data mənbəyi dəyişdi, komponentlər isə olduğu kimi qaldı, yəni
// nəticə sətir-sətir köhnə fayla qarşı yoxlana bildi (`verify-data-parity`).
// Həmin faylın öz şərhi bunu deyir: "komponentlərin sadələşdirilməsi ayrıca
// addımdır".
//
// Bu, həmin addımdır. Burada forma dataya uyğundur, köhnə JSON-a yox:
//
//   * `details` açarları üst səviyyəyə YAYILMIR — `item.details.organization`
//     yazılır. Köhnə formada yayılırdı və nəticədə `item.title` ilə
//     `item.team` eyni səviyyədə görünürdü, halbuki biri sütun, digəri
//     JSONB-nin içindəki naməlum açardır. Kompilyator ikisini ayırd edə
//     bilmirdi.
//   * `type` bazadakı kimidir — `project`, cəm `projects` YOX. Köhnə qat
//     cəmə çevirirdi, çünki JSON belə idi; burada çevirmək lazım deyil.
//   * Hər elementin HƏQİQİ URL-i var. Köhnə naviqasiya akademik və təcrübə
//     elementlərini sorğu parametri ilə açırdı (`/experience?id=…`) — yəni o
//     səhifələr paylaşıla bilmirdi və axtarış nəticəsi düz səhifəyə düşmürdü.
//
// Köhnə qat SİLİNMİR: admin paneli və köhnə komponentlər hələ ondan asılıdır.
// İkisi bir müddət yan-yana yaşayır.

import { unstable_cache } from 'next/cache';

import { ACADEMIC_CATEGORIES } from '@/lib/academic-categories';
import { query } from '@/lib/db';
import type { Lang } from '@/lib/lang-shared';
import { PORTFOLIO_TAG } from '@/lib/portfolio-data';

// Keş açarı KÖHNƏ QAT İLƏ EYNİDİR və bu vacibdir: admin paneli nəyisə
// dəyişəndə `updateTag('portfolio')` çağırır. Yeni qat öz teqini işlətsəydi,
// panel dəyişikliyi köhnə səhifələrdə görünər, yenilərində görünməzdi — və
// bu, "bəzən işləyir" sinfindən bir qüsur olardı.
const CACHE = { tags: [PORTFOLIO_TAG], revalidate: 3600 };

// ---------------------------------------------------------------------------
// formalar
// ---------------------------------------------------------------------------

export type ItemType = 'project' | 'experience' | 'academic';

export interface SiteTag {
    id: string;
    name: string;
    categoryId: string;
}

export interface SiteMedia {
    id: number;
    kind: 'pdf' | 'image' | 'video' | 'url';
    title: string | null;
    /** Diskdəki fayl — Caddy `/media/…` altında verir. */
    storagePath: string | null;
    /** Xarici link. `storagePath` ilə eyni anda dolu ola bilməz (CHECK). */
    externalUrl: string | null;
}

export interface SiteDate {
    year: number | null;
    month: number | null;
    day: number | null;
}

export interface SiteItem {
    id: string;
    type: ItemType;
    subtype: string | null;
    title: string;
    /** Kart üçün bir sətir. Yoxdursa `description`-dan cümlə kəsilir. */
    summary: string | null;
    description: string | null;
    date: SiteDate;
    featured: boolean;
    /** Sxemi sabit olmayan hər şey. Üst səviyyəyə YAYILMIR. */
    details: Record<string, unknown>;
    tags: SiteTag[];
    media: SiteMedia[];
    /** Səhifənin həqiqi URL-i. */
    href: string;
}

export interface SkillCategory {
    id: string;
    name: string;
    icon: string | null;
    color: string | null;
    tags: { id: string; name: string; count: number }[];
}

// ---------------------------------------------------------------------------
// köməkçilər
// ---------------------------------------------------------------------------

/**
 * Elementin səhifə ünvanı.
 *
 * Üç növün üçü də İNDİ həqiqi səhifədir. Əvvəl belə deyildi: təcrübə
 * `/experience?id=…`, akademik isə `/academic/<subtype>?id=…` idi, yəni o
 * səhifələrin öz ünvanı yox idi — paylaşıla bilmirdi, axtarış nəticəsi
 * siyahıya düşürdü və brauzerin "geri" düyməsi gözlənilməz işləyirdi.
 */
export function itemHref(type: ItemType, id: string, subtype: string | null): string {
    if (type === 'project') return `/projects/${id}`;
    if (type === 'experience') return `/experience/${id}`;
    // Akademik elementin kateqoriyası URL-in bir hissəsidir. `subtype` NULL
    // ola bilər (sxem icazə verir), ona görə ehtiyat dəyər var — yoxsa ünvan
    // `/academic/null/…` olardı.
    return `/academic/${subtype ?? 'other'}/${id}`;
}

/** `details`-dən sətir oxuyur. Açar yoxdursa və ya sətir deyilsə `null`. */
export function detailString(details: Record<string, unknown>, key: string): string | null {
    const v = details[key];
    return typeof v === 'string' && v.trim() !== '' ? v : null;
}

/** `details`-dən sətir massivi oxuyur. Qarışıq massivdən yalnız sətirlər qalır. */
export function detailList(details: Record<string, unknown>, key: string): string[] {
    const v = details[key];
    if (!Array.isArray(v)) return [];
    return v.filter((x): x is string => typeof x === 'string' && x.trim() !== '');
}

/**
 * Kart mətni: `summary` varsa o, yoxdursa `description`-ın İLK CÜMLƏSİ.
 *
 * Sadəcə kəsmək olmur — ölçüldü, `private_company` elementinin təsviri 1400
 * simvoldan uzundur və markdown başlıqları var, yəni 140-cı simvolda kəsmək
 * cümləni ortadan qırır. Cümlə sərhədi isə heç olmasa tam fikir verir.
 */
export function cardText(item: Pick<SiteItem, 'summary' | 'description'>): string {
    if (item.summary) return item.summary;
    const d = (item.description ?? '').replace(/\s+/g, ' ').trim();
    if (!d) return '';
    const stop = d.search(/[.!?](\s|$)/);
    // Bir cümlə 40 simvoldan qısadırsa, çox güman ki başlıqdır ("Key
    // Technical Contributions:") — belə halda ikinci cümləyə keçilir.
    if (stop > 40) return d.slice(0, stop + 1);
    return d.length > 180 ? d.slice(0, 177).trimEnd() + '…' : d;
}

/** `2024-04` -> `Apr 2024`; gün varsa günlə. Ay yoxdursa yalnız il. */
export function formatDate(date: SiteDate, lang: 'en' | 'az' = 'en'): string {
    if (!date.year) return '';
    if (!date.month) return String(date.year);
    const months = lang === 'az'
        ? ['yan', 'fev', 'mar', 'apr', 'may', 'iyn', 'iyl', 'avq', 'sen', 'okt', 'noy', 'dek']
        : ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const m = months[date.month - 1] ?? '';
    return date.day ? `${date.day} ${m} ${date.year}` : `${m} ${date.year}`;
}

// ---------------------------------------------------------------------------
// xam sorğular
// ---------------------------------------------------------------------------

interface Row {
    id: string;
    type: ItemType;
    subtype: string | null;
    title: string;
    summary: string | null;
    description: string | null;
    date_year: number | null;
    date_month: number | null;
    date_day: number | null;
    featured: boolean;
    details: Record<string, unknown>;
}

const ITEM_COLUMNS = `
    id, type, subtype, title, summary, description,
    date_year, date_month, date_day, featured, details
`;

function toItem(row: Row, tags: SiteTag[], media: SiteMedia[]): SiteItem {
    return {
        id: row.id,
        type: row.type,
        subtype: row.subtype,
        title: row.title,
        summary: row.summary,
        description: row.description,
        date: { year: row.date_year, month: row.date_month, day: row.date_day },
        featured: row.featured,
        details: row.details ?? {},
        tags,
        media,
        href: itemHref(row.type, row.id, row.subtype),
    };
}

interface TranslationRow {
    item_id: string;
    title: string | null;
    description: string | null;
}

/**
 * Tərcüməni elementin üstünə qoyur — sahə-sahə, boş olan sahə İNGİLİSCƏ qalır.
 *
 * ⚠️ 2026-09-25-ə qədər bu qat `item_translations`-a ümumiyyətlə baxmırdı:
 * panel cədvəli yazırdı, axtarış oxuyurdu, sayt isə göstərmirdi. Yəni AZ-a
 * keçəndə element mətni cədvəldə nə olursa olsun ingiliscə qalırdı.
 *
 * Qərarlar:
 *   * YALNIZ AZ oxunur. `items.title` ingiliscə mətnin mənbəyidir; `en`
 *     sətri varsa belə ona baxılmır — yoxsa bu dəyişiklik ingiliscə canlı
 *     saytın mətnini də səssizcə dəyişə bilərdi, və hostdakı `en` sətirləri
 *     sayılmadan bunu deməyə əsas yoxdur.
 *   * `summary`-nin tərcümə sütunu YOXDUR. AZ təsviri varsa ingiliscə
 *     `summary` atılır və kart mətni AZ təsvirin ilk cümləsindən gəlir —
 *     AZ səhifədə ingiliscə kart mətni iki dilin qarışığı olardı.
 *   * Başlığı olan, təsviri olmayan tərcümə qismən keçir: başlıq AZ,
 *     təsvir və `summary` ingiliscə. Mətni olmayan yerə mətn uydurulmur.
 */
function translate(row: Row, t: TranslationRow | undefined): Row {
    if (!t) return row;
    const title = t.title?.trim() ? t.title : null;
    const description = t.description?.trim() ? t.description : null;
    return {
        ...row,
        title: title ?? row.title,
        description: description ?? row.description,
        summary: description ? null : row.summary,
    };
}

/**
 * Bir neçə elementin teqlərini və mediasını İKİ sorğu ilə gətirir.
 *
 * Element başına ayrıca sorğu vurmaq (N+1) otuz yeddi element üçün otuz səkkiz
 * sorğu deməkdir. Hovuzda cəmi dörd bağlantı var (klaster büdcəsi), yəni bu,
 * yalnız yavaş deyil — yüklənmə altında bağlantı gözləməsi yaradır.
 */
async function attach(rows: Row[], lang: Lang): Promise<SiteItem[]> {
    if (rows.length === 0) return [];
    const ids = rows.map((r) => r.id);

    const [tagRows, mediaRows, translationRows] = await Promise.all([
        query<{ item_id: string; id: string; name: string; category_id: string }>(`
            SELECT it.item_id, t.id, t.name, t.category_id
            FROM item_tags it
            JOIN tags t ON t.id = it.tag_id
            WHERE it.item_id = ANY($1)
            ORDER BY it.item_id, t.name
        `, [ids]),
        query<{
            item_id: string; id: string; kind: SiteMedia['kind']; title: string | null;
            storage_path: string | null; external_url: string | null;
        }>(`
            SELECT item_id, id, kind, title, storage_path, external_url
            FROM media
            WHERE item_id = ANY($1)
            ORDER BY item_id, sort_index, id
        `, [ids]),
        // Üçüncü sorğu yalnız AZ üçün — bax `translate`.
        lang === 'en' ? Promise.resolve([]) : query<TranslationRow>(`
            SELECT item_id, title, description
            FROM item_translations
            WHERE item_id = ANY($1) AND lang = $2
        `, [ids, lang]),
    ]);

    const tagsBy = new Map<string, SiteTag[]>();
    for (const r of tagRows) {
        const list = tagsBy.get(r.item_id) ?? [];
        list.push({ id: r.id, name: r.name, categoryId: r.category_id });
        tagsBy.set(r.item_id, list);
    }

    const mediaBy = new Map<string, SiteMedia[]>();
    for (const r of mediaRows) {
        const list = mediaBy.get(r.item_id) ?? [];
        list.push({
            id: Number(r.id),
            kind: r.kind,
            title: r.title,
            storagePath: r.storage_path,
            externalUrl: r.external_url,
        });
        mediaBy.set(r.item_id, list);
    }

    const translationBy = new Map(translationRows.map((r) => [r.item_id, r]));

    return rows.map((r) => toItem(
        translate(r, translationBy.get(r.id)),
        tagsBy.get(r.id) ?? [],
        mediaBy.get(r.id) ?? [],
    ));
}

// ---------------------------------------------------------------------------
// ana səhifə
// ---------------------------------------------------------------------------

export interface HomeData {
    featured: SiteItem[];
    experience: SiteItem[];
    /**
     * Nəşrlər — `details.venue` olan tədqiqat qeydləri, ən yenisi əvvəldə.
     *
     * Şərt `venue`-dur, `subtype = 'research'` yox: o kateqoriyada məktəb
     * konfransının çıxışı da var və o, məqalə deyil. `venue` + `authors`
     * 0013-də yazıldı; paneldən yeni məqalə əlavə edəndə bu iki açar
     * yazılmalıdır, yoxsa ana səhifədə görünmür (akademik arxivdə görünür).
     */
    publications: SiteItem[];
    topSkills: { id: string; name: string; categoryId: string; count: number }[];
    counts: { projects: number; experience: number; academic: number; skills: number };
    latestYear: number | null;
}

async function getHomeDataUncached(lang: Lang = 'en'): Promise<HomeData> {
    const [featuredRows, experienceRows, skillRows, countRows, publicationRows] = await Promise.all([
        query<Row>(`
            SELECT ${ITEM_COLUMNS} FROM items
            WHERE published AND featured
            ORDER BY sort_index, date_year DESC NULLS LAST, id
        `),
        query<Row>(`
            SELECT ${ITEM_COLUMNS} FROM items
            WHERE published AND type = 'experience'
            ORDER BY date_year DESC NULLS LAST, date_month DESC NULLS LAST, sort_index
        `),
        // Ən çox işlənən bacarıqlar. Rəqəm SAXLANMIR, hesablanır — `tags`
        // cədvəlində `count` sütunu qəsdən yoxdur (0001-in şərhi).
        //
        // `HAVING count(*) > 1`: bir dəfə işlənən teq bacarıq deyil, sadəcə
        // etiketdir. 182 teqin 20-si heç bir elementdə işlənmir və çoxu
        // birdəfəlikdir; onları ana səhifəyə çıxarmaq siyahını mənasız edir.
        query<{ id: string; name: string; category_id: string; count: string }>(`
            SELECT t.id, t.name, t.category_id, count(*)::text AS count
            FROM item_tags it
            JOIN tags  t ON t.id = it.tag_id
            JOIN items i ON i.id = it.item_id AND i.published
            GROUP BY t.id, t.name, t.category_id
            HAVING count(*) > 1
            ORDER BY count(*) DESC, t.name
            LIMIT 24
        `),
        query<{ type: string; n: string }>(`
            SELECT type, count(*)::text AS n FROM items WHERE published GROUP BY type
        `),
        query<Row>(`
            SELECT ${ITEM_COLUMNS} FROM items
            WHERE published AND type = 'academic' AND details ? 'venue'
            ORDER BY date_year DESC NULLS LAST, date_month DESC NULLS LAST, sort_index, id
        `),
    ]);

    const [featured, experience, publications] = await Promise.all([
        attach(featuredRows, lang), attach(experienceRows, lang), attach(publicationRows, lang),
    ]);

    const byType = new Map(countRows.map((r) => [r.type, Number(r.n)]));
    const skillCount = await query<{ n: string }>(
        `SELECT count(DISTINCT tag_id)::text AS n FROM item_tags`,
    );

    const latestYear = experienceRows.find((r) => r.date_year)?.date_year ?? null;

    return {
        featured,
        experience,
        publications,
        topSkills: skillRows.map((r) => ({
            id: r.id, name: r.name, categoryId: r.category_id, count: Number(r.count),
        })),
        counts: {
            projects: byType.get('project') ?? 0,
            experience: byType.get('experience') ?? 0,
            academic: byType.get('academic') ?? 0,
            skills: Number(skillCount[0]?.n ?? 0),
        },
        latestYear,
    };
}

export const getHomeData = unstable_cache(getHomeDataUncached, ['site-home'], CACHE);

// ---------------------------------------------------------------------------
// siyahılar
// ---------------------------------------------------------------------------

async function getByTypeUncached(type: ItemType, lang: Lang): Promise<SiteItem[]> {
    const rows = await query<Row>(`
        SELECT ${ITEM_COLUMNS} FROM items
        WHERE published AND type = $1
        ORDER BY date_year DESC NULLS LAST, date_month DESC NULLS LAST, sort_index, id
    `, [type]);
    return attach(rows, lang);
}

// `lang` arqumentdir, yəni `unstable_cache` onu keş açarına özü qatır —
// EN və AZ siyahıları ayrı saxlanılır.
export const getProjects = unstable_cache(
    (lang: Lang = 'en') => getByTypeUncached('project', lang), ['site-projects'], CACHE,
);
export const getExperience = unstable_cache(
    (lang: Lang = 'en') => getByTypeUncached('experience', lang), ['site-experience'], CACHE,
);

// ---------------------------------------------------------------------------
// akademik arxiv
// ---------------------------------------------------------------------------

export interface CredentialArchive {
    items: SiteItem[];
    /** Filtr düymələri üçün — hər dəyərin yanındakı rəqəm həqiqi saydır. */
    facets: {
        categories: { id: string; title: string; count: number }[];
        years: { year: number; count: number }[];
        tags: { id: string; name: string; count: number }[];
    };
}

/**
 * Akademik elementlərin hamısı + faset sayğacları.
 *
 * Filtrləmə BURADA edilmir, brauzerdə edilir — və səbəb ölçüdür: cəmi 27
 * element var, hamısı bir yerdə 40 KB-dan azdır. Hər filtr dəyişikliyində
 * serverə getmək, o datanı onsuz da göndərdikdən sonra, mənasız gecikmədir.
 *
 * Element sayı yüzlərlə olsaydı, doğru cavab sorğu parametrləri ilə serverdə
 * səhifələmək olardı.
 */
async function getCredentialsUncached(lang: Lang = 'en'): Promise<CredentialArchive> {
    const rows = await query<Row>(`
        SELECT ${ITEM_COLUMNS} FROM items
        WHERE published AND type = 'academic'
        ORDER BY date_year DESC NULLS LAST, date_month DESC NULLS LAST, sort_index, id
    `);
    const items = await attach(rows, lang);

    const catCount = new Map<string, number>();
    const yearCount = new Map<number, number>();
    const tagCount = new Map<string, { name: string; count: number }>();

    for (const item of items) {
        if (item.subtype) catCount.set(item.subtype, (catCount.get(item.subtype) ?? 0) + 1);
        if (item.date.year) yearCount.set(item.date.year, (yearCount.get(item.date.year) ?? 0) + 1);
        for (const tag of item.tags) {
            const cur = tagCount.get(tag.id) ?? { name: tag.name, count: 0 };
            cur.count += 1;
            tagCount.set(tag.id, cur);
        }
    }

    return {
        items,
        facets: {
            // Sıra ACADEMIC_CATEGORIES-dəndir, sayğaca görə yox: menyu hər
            // yenilənmədə yerini dəyişməməlidir.
            categories: ACADEMIC_CATEGORIES
                .map((c) => ({ id: c.id, title: c.title, count: catCount.get(c.id) ?? 0 }))
                .filter((c) => c.count > 0),
            years: [...yearCount.entries()]
                .map(([year, count]) => ({ year, count }))
                .sort((a, b) => b.year - a.year),
            tags: [...tagCount.entries()]
                .map(([id, v]) => ({ id, name: v.name, count: v.count }))
                .filter((t) => t.count > 1)
                .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)),
        },
    };
}

export const getCredentials = unstable_cache(getCredentialsUncached, ['site-credentials'], CACHE);

// ---------------------------------------------------------------------------
// tək element
// ---------------------------------------------------------------------------

async function getItemUncached(id: string, lang: Lang): Promise<SiteItem | null> {
    const rows = await query<Row>(
        `SELECT ${ITEM_COLUMNS} FROM items WHERE id = $1 AND published`, [id],
    );
    if (rows.length === 0) return null;
    const [item] = await attach(rows, lang);
    return item ?? null;
}

// Keş açarında `id` VAR — `unstable_cache` arqumentləri açarın bir hissəsi
// kimi götürür, amma açar massivinə də yazılır ki, keş açarı oxunaqlı olsun
// və eyni funksiya iki fərqli element üçün eyni sətri qaytarmasın.
export function getItem(id: string, lang: Lang = 'en'): Promise<SiteItem | null> {
    return unstable_cache(() => getItemUncached(id, lang), ['site-item', id, lang], CACHE)();
}

/** Eyni növdən qonşu elementlər — detal səhifəsinin altındakı "daha nə var". */
async function getSiblingsUncached(type: ItemType, excludeId: string, lang: Lang): Promise<SiteItem[]> {
    const rows = await query<Row>(`
        SELECT ${ITEM_COLUMNS} FROM items
        WHERE published AND type = $1 AND id <> $2
        ORDER BY date_year DESC NULLS LAST, sort_index, id
        LIMIT 3
    `, [type, excludeId]);
    return attach(rows, lang);
}

export function getSiblings(type: ItemType, excludeId: string, lang: Lang = 'en'): Promise<SiteItem[]> {
    return unstable_cache(
        () => getSiblingsUncached(type, excludeId, lang), ['site-siblings', type, excludeId, lang], CACHE,
    )();
}

// ---------------------------------------------------------------------------
// bacarıq matrisi
// ---------------------------------------------------------------------------

async function getSkillMatrixUncached(): Promise<SkillCategory[]> {
    const [categories, tags] = await Promise.all([
        query<{ id: string; name: string; icon: string | null; color: string | null }>(
            `SELECT id, name, icon, color FROM tag_categories ORDER BY sort_index, id`,
        ),
        query<{ id: string; name: string; category_id: string; count: string }>(`
            SELECT t.id, t.name, t.category_id, count(it.item_id)::text AS count
            FROM tags t
            LEFT JOIN item_tags it ON it.tag_id = t.id
            LEFT JOIN items i ON i.id = it.item_id AND i.published
            GROUP BY t.id, t.name, t.category_id
            ORDER BY count(it.item_id) DESC, t.name
        `),
    ]);

    return categories.map((c) => ({
        ...c,
        tags: tags
            .filter((t) => t.category_id === c.id)
            // İşlənməyən teq göstərilmir. 182 teqin 20-si heç bir elementə
            // bağlı deyil; onları göstərmək "bu adam bunu bilir" deyil,
            // "bu sətir bazada qalıb" deməkdir.
            .filter((t) => Number(t.count) > 0)
            .map((t) => ({ id: t.id, name: t.name, count: Number(t.count) })),
    })).filter((c) => c.tags.length > 0);
}

export const getSkillMatrix = unstable_cache(getSkillMatrixUncached, ['site-skills'], CACHE);

/** Bir teqə bağlı bütün elementlər — teq səhifəsi və `TagExplorer` üçün. */
async function getItemsByTagUncached(tagId: string, lang: Lang): Promise<SiteItem[]> {
    const rows = await query<Row>(`
        SELECT ${ITEM_COLUMNS} FROM items i
        WHERE i.published AND EXISTS (
            SELECT 1 FROM item_tags it WHERE it.item_id = i.id AND it.tag_id = $1
        )
        ORDER BY i.date_year DESC NULLS LAST, i.sort_index, i.id
    `, [tagId]);
    return attach(rows, lang);
}

export function getItemsByTag(tagId: string, lang: Lang = 'en'): Promise<SiteItem[]> {
    return unstable_cache(
        () => getItemsByTagUncached(tagId, lang), ['site-tag-items', tagId, lang], CACHE,
    )();
}
