// Bazadan oxuyur və KÖHNƏ `portfolio.json` FORMASINI qaytarır.
//
// Niyə forma dəyişmir: mövcud iyirmi komponent həmin formanı birbaşa oxuyur —
// `project.technical_details`, `item.media[].url_text`, `tag.path` və sairə.
// Data mənbəyini dəyişmək ilə komponentləri yenidən yazmaq İKİ AYRI işdir;
// eyni vaxtda edilsə, nəyin sındığını ayırd etmək mümkün olmur.
//
// Ona görə bu qat köhnə formanı dəqiq təkrarlayır və nəticə köhnə JSON faylına
// qarşı sətir-sətir müqayisə oluna bilir (`scripts/verify-data-parity.mjs`).
// Komponentlərin sadələşdirilməsi ayrıca addımdır.
//
// Bilərəkdən buraxılan bir fərq var: JSON-da elementlərin teqlərinin bir hissəsi
// İTİRDİLİRDİ, çünki aqreqasiya tanımadığı teqi səssizcə atırdı (37 elementin
// 24-ündə, cəmi 70 bağ). Bazada onlar var, ona görə müqayisə orada fərq
// göstərəcək — bu, qüsur deyil, düzəlişdir.

import { unstable_cache } from 'next/cache';

import { query } from '@/lib/db';

// Bütün oxuma funksiyaları bu teqlə keşlənir. Admin paneli nəyisə dəyişəndə
// `revalidateTag(PORTFOLIO_TAG)` çağırır və saytın hər səhifəsi növbəti
// sorğuda təzələnir. Bu olmasa, hər ziyarətçi üçün bazaya gedilərdi.
export const PORTFOLIO_TAG = 'portfolio';

// Keşin öz vaxtı da var: admin revalidate çağırışı hər hansı səbəbdən
// itsə, sayt bir saat sonra yenə də özü təzələnir. Yalnız teqə güvənmək,
// bir səhv çağırışın məzmunu qeyri-müəyyən müddətə dondurması deməkdir.
const CACHE = { tags: [PORTFOLIO_TAG], revalidate: 3600 };

export interface LegacyTag {
    id: string;
    name: string;
    type: string;
    path: string | null;
}

export interface LegacyMedia {
    type: string;
    title: string | null;
    path: string | null;
    url_text: string | null;
}

export interface LegacyItem {
    id: string;
    title: string;
    description: string | null;
    type: string;
    subtype: string | null;
    date: { year: number | null; month: number | null; day: number | null };
    media: LegacyMedia[];
    tagIds: string[];
    tags: LegacyTag[];
    path: string | null;
    data_folder: string | null;
    [extra: string]: unknown;   // details açarları üst səviyyəyə yayılır
}

interface ItemRow {
    id: string;
    type: string;
    subtype: string | null;
    title: string;
    description: string | null;
    date_year: number | null;
    date_month: number | null;
    date_day: number | null;
    details: Record<string, unknown>;
    legacy_folder: string | null;
}

const ACADEMIC_CATEGORIES = [
    { id: 'university', title: 'University' },
    { id: 'courses', title: 'Courses' },
    { id: 'certifications', title: 'Certifications' },
    { id: 'extra_activities', title: 'Achievements & Activities' },
    { id: 'research', title: 'Research' },
];

function buildItem(
    row: ItemRow,
    tagsById: Map<string, LegacyTag>,
    tagIdsByItem: Map<string, string[]>,
    mediaByItem: Map<string, LegacyMedia[]>,
): LegacyItem {
    const tagIds = tagIdsByItem.get(row.id) ?? [];

    return {
        // details ƏVVƏLƏ yayılır ki, sabit sütunlar onu ÜSTƏLƏYƏ bilsin.
        // Tərsi olsaydı, details-də təsadüfən "title" açarı olan bir element
        // öz başlığını əvəz edərdi.
        ...row.details,

        id: row.id,
        title: row.title,
        description: row.description,
        // Köhnə JSON layihələrdə "projects" (cəm) yazırdı; baza "project"
        // saxlayır. Komponentlər bu sahəni oxumur (konteyner açarına baxırlar),
        // amma forma bərabərliyi üçün köhnə dəyər qaytarılır.
        type: row.type === 'project' ? 'projects' : row.type,
        subtype: row.subtype,
        date: { year: row.date_year, month: row.date_month, day: row.date_day },
        media: mediaByItem.get(row.id) ?? [],
        tagIds,
        tags: tagIds.map((id) => tagsById.get(id)).filter((t): t is LegacyTag => Boolean(t)),
        // IntegratedPreview `item.path || item.data_folder` oxuyur, ona görə
        // hər ikisi verilir. Köhnə JSON-da layihələrdə `path` null idi.
        path: row.type === 'project' ? null : row.legacy_folder,
        data_folder: row.legacy_folder,
    };
}

async function getPortfolioDataUncached() {
    const [itemRows, tagRows, itemTagRows, mediaRows] = await Promise.all([
        query<ItemRow>(`
            SELECT id, type, subtype, title, description,
                   date_year, date_month, date_day, details, legacy_folder
            FROM items
            WHERE published
            ORDER BY sort_index, id
        `),
        query<{ id: string; name: string; category_id: string; icon_path: string | null }>(`
            SELECT id, name, category_id, icon_path FROM tags ORDER BY id
        `),
        query<{ item_id: string; tag_id: string }>(`
            SELECT it.item_id, it.tag_id
            FROM item_tags it
            JOIN tags t ON t.id = it.tag_id
            ORDER BY it.item_id, t.id
        `),
        query<{
            item_id: string; kind: string; title: string | null;
            storage_path: string | null; external_url: string | null;
        }>(`
            SELECT item_id, kind, title, storage_path, external_url
            FROM media ORDER BY item_id, sort_index, id
        `),
    ]);

    const tagsById = new Map<string, LegacyTag>(
        tagRows.map((t) => [t.id, { id: t.id, name: t.name, type: t.category_id, path: t.icon_path }]),
    );

    const tagIdsByItem = new Map<string, string[]>();
    for (const r of itemTagRows) {
        const list = tagIdsByItem.get(r.item_id);
        if (list) list.push(r.tag_id);
        else tagIdsByItem.set(r.item_id, [r.tag_id]);
    }

    const mediaByItem = new Map<string, LegacyMedia[]>();
    for (const r of mediaRows) {
        const entry: LegacyMedia = {
            type: r.kind,
            title: r.title,
            path: r.storage_path,
            url_text: r.external_url,
        };
        const list = mediaByItem.get(r.item_id);
        if (list) list.push(entry);
        else mediaByItem.set(r.item_id, [entry]);
    }

    const items = itemRows.map((r) => buildItem(r, tagsById, tagIdsByItem, mediaByItem));

    return {
        experience: { items: items.filter((i) => i.type === 'experience') },
        projects: { items: items.filter((i) => i.type === 'projects') },
        academic: {
            categories: ACADEMIC_CATEGORIES.map((c) => ({
                ...c,
                items: items.filter((i) => i.type === 'academic' && i.subtype === c.id),
            })),
        },
    };
}

async function getTagDataUncached() {
    const [categories, tags] = await Promise.all([
        query<{ id: string; name: string; icon: string | null; color: string | null }>(`
            SELECT id, name, icon, color FROM tag_categories ORDER BY sort_index, id
        `),
        // `count` cədvəldə SAXLANMIR — burada hesablanır. Saxlanan sayğac
        // element silinəndə köhnəlir; 182 teq üçün bu sorğunun qiyməti sıfıra
        // yaxındır və nəticə həmişə doğrudur.
        query<{ id: string; name: string; category_id: string; icon_path: string | null; count: string }>(`
            SELECT t.id, t.name, t.category_id, t.icon_path, count(it.item_id)::text AS count
            FROM tags t
            LEFT JOIN item_tags it ON it.tag_id = t.id
            LEFT JOIN items i ON i.id = it.item_id AND i.published
            GROUP BY t.id, t.name, t.category_id, t.icon_path
            ORDER BY t.id
        `),
    ]);

    const flat = tags.map((t) => ({
        id: t.id, name: t.name, type: t.category_id,
        path: t.icon_path, count: Number(t.count),
    }));

    return {
        tags: flat,
        skillCategories: categories.map((c) => ({
            ...c,
            tags: flat.filter((t) => t.type === c.id),
        })),
    };
}

async function getUiTranslationsUncached() {
    const rows = await query<{ key: string; lang: string; value: string }>(
        'SELECT key, lang, value FROM ui_translations',
    );
    const out: Record<string, Record<string, string>> = { en: {}, az: {} };
    for (const r of rows) (out[r.lang] ??= {})[r.key] = r.value;
    return out;
}

async function getSettingsUncached() {
    const rows = await query<{ key: string; value: unknown }>('SELECT key, value FROM settings');
    return Object.fromEntries(rows.map((r) => [r.key, r.value]));
}

// --- naviqasiya -------------------------------------------------------------

// Naviqasiya hər səhifədədir (Navbar `layout.tsx`-dədir), ona görə buradan
// qayıdan hər bayt HƏR səhifədə ödənilir. Yalnız id və başlıq götürülür —
// təsvirlər, teqlər və media buraya düşməməlidir.
//
// Sayğaclar `useNavConfig`-in kəsdiyi yerlərlə eynidir: təcrübədən 5, layihədən
// 7. Kəsimi SQL-də etmək, otuz yeddi başlığı göndərib brauzerdə kəsməkdən
// ucuzdur.
export interface NavData {
    academic: { categories: { id: string; title: string }[] };
    experience: { items: { id: string; title: string }[] };
    projects: { items: { id: string; title: string }[] };
}

async function getNavDataUncached(): Promise<NavData> {
    const rows = await query<{ id: string; type: string; subtype: string | null; title: string }>(`
        (SELECT id, type, subtype, title FROM items
         WHERE published AND type = 'experience' ORDER BY sort_index, id LIMIT 5)
        UNION ALL
        (SELECT id, type, subtype, title FROM items
         WHERE published AND type = 'project' ORDER BY sort_index, id LIMIT 7)
    `);

    return {
        academic: {
            categories: ACADEMIC_CATEGORIES.map((c) => ({ id: c.id, title: c.title })),
        },
        experience: { items: rows.filter((r) => r.type === 'experience').map(({ id, title }) => ({ id, title })) },
        projects: { items: rows.filter((r) => r.type === 'project').map(({ id, title }) => ({ id, title })) },
    };
}

// --- axtarış ----------------------------------------------------------------

export interface SearchHit {
    id: string;
    title: string;
    description: string | null;
    category: 'experience' | 'projects' | 'academic';
    path: string;
    topics: string[] | null;
}

// Axtarış SERVERDƏ aparılır və bunun səbəbi ölçüdür.
//
// Köhnə `SearchModal` bütün `portfolio.json`-u import edirdi və brauzerdə
// süzürdü. Otuz yeddi elementin TAM TƏSVİRLƏRİ o səbəbdən hər ziyarətçiyə
// gedirdi — ölçüldü, 86 KB-lıq bir JS chunk-ı, saytın hər səhifəsində, hətta
// axtarış heç açılmasa da.
//
// Burada nəticə yalnız yazı yazılanda və yalnız uyğun gələnlər üçün gəlir.
export async function searchItems(q: string, limit = 20): Promise<SearchHit[]> {
    const term = q.trim();
    if (term.length < 2) return [];

    // ILIKE + `%` işlənir, çünki data kiçikdir (37 element) və bu, indeksiz də
    // bir neçə millisaniyədir. Element sayı yüzlərlə olsa, `pg_trgm` GIN
    // indeksi və ya `tsvector` düzgün addımdır — indi onu qurmaq erkən
    // optimallaşdırma olardı.
    const like = `%${term.replace(/[%_]/g, (m) => '\\' + m)}%`;

    const rows = await query<{
        id: string; title: string; description: string | null;
        type: string; subtype: string | null; topics: unknown;
    }>(`
        SELECT id, title, description, type, subtype, details->'topics' AS topics
        FROM items
        WHERE published
          AND (title ILIKE $1 OR description ILIKE $1 OR details->>'topics' ILIKE $1)
        ORDER BY
          -- Başlıqda tapılan həmişə təsvirdə tapılandan üstdə olsun.
          (title ILIKE $1) DESC,
          sort_index, id
        LIMIT $2
    `, [like, limit]);

    return rows.map((r) => {
        const category = r.type === 'project' ? 'projects' : (r.type as 'experience' | 'academic');

        // Yollar köhnə `SearchModal`-dakı ilə EYNİ saxlanılır. Üçü üç cürdür və
        // bu təsadüfi görünür, amma səhifələrin quruluşundan gəlir: layihənin
        // öz route-u var, təcrübə və akademik isə siyahı səhifəsində sorğu
        // parametri ilə açılır. Data mənbəyini dəyişərkən naviqasiyanı da
        // dəyişsək, sınanın hansı olduğu bilinməzdi.
        const path =
            category === 'projects' ? `/projects/${r.id}`
            : category === 'experience' ? `/experience?id=${r.id}`
            : `/academic/${r.subtype}?id=${r.id}`;

        return {
            id: r.id,
            title: r.title,
            description: r.description,
            category,
            path,
            topics: Array.isArray(r.topics) ? (r.topics as string[]) : null,
        };
    });
}

// --- teq üzrə elementlər ----------------------------------------------------

export interface TaggedItem {
    id: string;
    title: string;
    category: 'experience' | 'projects' | 'academic';
    catSubtype: string | null;
}

// `TagExplorer` teqə vurulanda "bu teqi daşıyan hər şeyi" göstərir. Əvvəl bunun
// üçün BÜTÜN dataset komponentə ötürülürdü — halbuki panel yalnız teq
// seçiləndə açılır və yalnız dörd sahə göstərir.
export async function getItemsByTag(tagId: string): Promise<TaggedItem[]> {
    const rows = await query<{ id: string; title: string; type: string; subtype: string | null }>(`
        SELECT i.id, i.title, i.type, i.subtype
        FROM items i
        JOIN item_tags it ON it.item_id = i.id
        WHERE it.tag_id = $1 AND i.published
        ORDER BY i.sort_index, i.id
    `, [tagId]);

    return rows.map((r) => ({
        id: r.id,
        title: r.title,
        category: r.type === 'project' ? 'projects' : (r.type as 'experience' | 'academic'),
        // Köhnə kod bunu `item.path`-i bölərək çıxarırdı
        // (`fixed_data/academic/<subtype>/...`). Bazada sahə onsuz da var.
        catSubtype: r.type === 'academic' ? (r.subtype ?? 'university') : null,
    }));
}

// --- tək element ------------------------------------------------------------

export async function getItemById(id: string): Promise<LegacyItem | null> {
    const data = await getPortfolioData();
    const all = [
        ...data.experience.items,
        ...data.projects.items,
        ...data.academic.categories.flatMap((c) => c.items),
    ];
    return all.find((i) => i.id === id) ?? null;
}


// --- keşlənmiş ixraclar -----------------------------------------------------
//
// Funksiyaların özü yuxarıda `...Uncached` adı ilə qalır; ixrac olunan
// variantlar keşdən keçir. Admin panelində YAZMA yollarında keşlənməmiş
// variantlar lazım ola bilər, ona görə onlar silinmir.

export const getPortfolioData = unstable_cache(getPortfolioDataUncached, ['portfolio-data'], CACHE);
export const getTagData       = unstable_cache(getTagDataUncached,       ['tag-data'],       CACHE);
export const getUiTranslations= unstable_cache(getUiTranslationsUncached,['ui-translations'],CACHE);
export const getSettings      = unstable_cache(getSettingsUncached,      ['settings'],       CACHE);
export const getNavData       = unstable_cache(getNavDataUncached,       ['nav-data'],       CACHE);
