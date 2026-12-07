// Axtarış.
//
// KÖHNƏ HALI VƏ ONUN DƏQİQ ÇATIŞMAZLIĞI
//
// Köhnə sorğu bu idi:
//
//     WHERE title ILIKE $1 OR description ILIKE $1 OR details->>'topics' ILIKE $1
//
// Yəni axtarılan yerlər üç idi. Bazada olan, amma axtarılmayan yerlər:
//
//   * TEQ ADLARI — "flutter" yazanda Flutter ilə yazılmış layihələr
//     tapılmırdı, çünki "flutter" sözü təsvirdə keçmirsə, teq bağı sorğuya
//     ümumiyyətlə girmirdi. 304 teq bağının hamısı axtarışdan kənarda idi.
//   * `details`-in QALAN AÇARLARI — `key_features`, `technical_details`,
//     `cryptographic_blueprint`, `gameplay_features` və sairə. Otuz fərqli
//     açar ölçülüb; yalnız biri (`topics`) axtarılırdı.
//   * AZƏRBAYCANCA TƏRCÜMƏLƏR — `item_translations` cədvəli ümumiyyətlə
//     oxunmurdu, yəni sayt AZ dilində olanda axtarış yenə ingiliscə mətnə
//     baxırdı.
//   * MEDİA BAŞLIQLARI — "recommendation letter" kimi sənəd adları.
//
// İNDİ
//
// `items.search_tsv` generated sütundur (0003) və `details`-in BÜTÜN yarpaq
// dəyərlərini içinə alır. Teqlər, tərcümələr və media isə ayrı cədvəllərdə
// olduğu üçün generated sütuna girə bilmir — onlar sorğuda JOIN ilə gəlir.
//
// Dörd üsul eyni anda işlədilir və birincisi tutan kifayət edir:
//
//   1. `websearch_to_tsquery` — tam söz uyğunluğu, "flutter riverpod" kimi
//      çoxsözlü sorğular və dırnaq işləyir.
//   2. prefiks sorğusu (`flut:*`) — natamam yazılmış söz.
//   3. `ILIKE %…%` — sözün ORTASINDA keçən hissə ("crypt" -> "WeCrypt").
//      Tam-mətn indeksi bunu tuta bilmir, çünki o, sözlərlə işləyir.
//   4. teq adı / tərcümə / media başlığı üzrə birbaşa uyğunluq.
//
// YAZI SƏHVİ TUTULMUR. "fluter" heç bir üsulla tapılmayacaq. Bunun düzgün
// aləti `pg_trgm`-dir və niyə işlənmədiyi 0003 miqrasiyasının başında
// yazılıb (qısası: hostda `CREATE EXTENSION` icazəsi yoxdur, yerli maşında
// isə var — yəni sınaq yalan danışardı).

import { query } from '@/lib/db';
import { itemHref, type ItemType } from '@/lib/site-data';

export interface SearchHit {
    id: string;
    title: string;
    /** Nəticə sətrində göstərilən qısa mətn. */
    snippet: string;
    type: ItemType;
    subtype: string | null;
    href: string;
    /** Uyğun gələn teqlərin adları — nəticənin NİYƏ gəldiyini göstərir. */
    matchedTags: string[];
}

/**
 * `to_tsquery` üçün prefiks sorğusu qurur.
 *
 * ⚠️ `to_tsquery` istifadəçi mətnini BİRBAŞA qəbul edə bilməz — o, öz
 * sintaksisi olan bir dildir və `&`, `|`, `!`, `(`, `:` simvolları operator
 * kimi oxunur. "c++" yazmaq kifayətdir ki, sorğu sintaksis xətası ilə düşsün
 * və axtarış qutusu boş qalsın.
 *
 * Ona görə mətndən YALNIZ hərf və rəqəm saxlanılır, qalanı ayırıcı sayılır.
 * Heç nə qalmasa boş sətir qayıdır və çağıran tərəf bu üsulu atlayır.
 */
function prefixQuery(term: string): string {
    const words = term
        .toLowerCase()
        .split(/[^\p{L}\p{N}]+/u)
        .filter((w) => w.length > 0);
    if (words.length === 0) return '';
    return words.map((w) => `${w}:*`).join(' & ');
}

/** ILIKE üçün `%` və `_` simvollarını neytrallaşdırır. */
function likePattern(term: string): string {
    return `%${term.replace(/[%_\\]/g, (m) => '\\' + m)}%`;
}

export async function searchSite(rawQuery: string, limit = 10): Promise<SearchHit[]> {
    const term = rawQuery.trim();
    // İki simvoldan qısa sorğu bazaya ÇATMIR: `%a%` praktiki olaraq bütün
    // cədvəli qaytarır və hər klaviş basılışı bir sorğu olardı.
    if (term.length < 2) return [];

    const like = likePattern(term);
    const prefix = prefixQuery(term);

    const rows = await query<{
        id: string;
        type: ItemType;
        subtype: string | null;
        title: string;
        summary: string | null;
        description: string | null;
        matched_tags: string[] | null;
        rank: number;
    }>(`
        SELECT
            i.id, i.type, i.subtype, i.title, i.summary, i.description,
            mt.names AS matched_tags,
            -- Sıralama üçün çəki. ts_rank YALNIZ tam-mətn uyğunluğu üçün
            -- mənalıdır; digər üsullarla tapılanlar 0 alır və aşağıda qalır.
            -- (Qeyd: bu sətirlərdə geri-dırnaq işlənə bilməz — sorğu JS
            --  şablon sətridir və dırnaq onu vaxtından əvvəl bağlayar.)
            ts_rank(i.search_tsv, websearch_to_tsquery('simple', $1)) AS rank
        FROM items i
        LEFT JOIN LATERAL (
            SELECT array_agg(t.name ORDER BY t.name) AS names
            FROM item_tags it
            JOIN tags t ON t.id = it.tag_id
            WHERE it.item_id = i.id AND t.name ILIKE $2
        ) mt ON true
        WHERE i.published AND (
                i.search_tsv @@ websearch_to_tsquery('simple', $1)
            OR ($3 <> '' AND i.search_tsv @@ to_tsquery('simple', $3))
            OR  i.search_text ILIKE $2
            OR  mt.names IS NOT NULL
            OR  EXISTS (
                    SELECT 1 FROM item_translations tr
                    WHERE tr.item_id = i.id
                      AND (tr.title ILIKE $2 OR tr.description ILIKE $2)
                )
            OR  EXISTS (
                    SELECT 1 FROM media m
                    WHERE m.item_id = i.id AND m.title ILIKE $2
                )
        )
        ORDER BY
            -- 1. Başlıqda keçən həmişə üstdədir. İnsan "signa" yazanda Signa
            --    layihəsini gözləyir, Signa sözü keçən başqa elementi yox.
            (i.title ILIKE $2) DESC,

            -- 2. Növ çəkisi: layihə -> təcrübə -> akademik.
            --
            --    Bu, ts_rank-dan ÖNCƏ gəlir və səbəbi ölçüldü: "flutter"
            --    sorğusunda birinci nəticə "Udemy" sertifikatı idi, həqiqi
            --    iş təcrübəsi (o vaxt "Middle Mobile & Backend Developer", indi
            --    "Freelance Full Stack Engineer") isə
            --    ikinci. Səbəb ts_rank-ın sənəd uzunluğuna görə
            --    normallaşdırmasıdır — qısa mətndə bir söz daha ağır çəkir.
            --    Bu, ümumi axtarış üçün doğrudur, amma burada yox: saytın
            --    oxucusu iş axtaran adamdır və onun üçün iş təcrübəsi
            --    sertifikatdan üstündür.
            CASE i.type WHEN 'project' THEN 0 WHEN 'experience' THEN 1 ELSE 2 END,

            -- 3. Yalnız bundan sonra mətn uyğunluğunun çəkisi.
            rank DESC,
            i.sort_index, i.id
        LIMIT $4
    `, [term, like, prefix, limit]);

    return rows.map((r) => ({
        id: r.id,
        title: r.title,
        snippet: (r.summary ?? r.description ?? '').replace(/\s+/g, ' ').slice(0, 160),
        type: r.type,
        subtype: r.subtype,
        href: itemHref(r.type, r.id, r.subtype),
        matchedTags: r.matched_tags ?? [],
    }));
}
