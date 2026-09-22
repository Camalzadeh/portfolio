// CV-nin neçə səhifə tutacağının TƏXMİNİ — şrift faylı olmadan.
//
// ---------------------------------------------------------------------------
// NİYƏ TƏXMİN, NİYƏ ÖLÇÜ DEYİL
// ---------------------------------------------------------------------------
//
// 2026-09-22-yə qədər burada həqiqi ölçü vardı: `cv-pdf.ts` sənədi `pdf-lib`
// ilə quru rejimdə yığır, hər sətrin enini EMBED edilmiş Inter-dən soruşur və
// səhifələri sayırdı. O fayl 2026-09-23-də silindi — PDF artıq serverdə
// yaranmır, brauzerin çap funksiyası yaradır (səbəb: sahibin qərarı, «keç
// brauzerə, çap düyməsinə»).
//
// Şrift metrikası ilə birlikdə ÖLÇMƏ imkanı da getdi. Qalan iki yer isə hələ
// bir rəqəm istəyir:
//
//   1. DOCX-in `compact` rejimi — nə qədər kiçildiləcəyi (`cv-docx.ts`)
//   2. Panelin «bir səhifəyə sığacaq?» sətri
//
// Bu fayl həmin rəqəmi verir və ADI İLƏ ÇAĞIRIR: bu, ölçü deyil, təxmindir.
// Sətirlər orta qlif eni ilə sayılır, şriftin özü ilə yox.
//
// ⚠️ PANEL BUNU «TƏXMİN» KİMİ YAZMALIDIR. Əvvəlki rəqəm ölçü idi və panel onu
// fakt kimi göstərirdi; eyni cümləni təxminin üstündə saxlamaq, dəqiqliyi
// uydurmaq olardı.
//
// ---------------------------------------------------------------------------
// DƏQİQLİYİ NƏ QƏDƏRDİR
// ---------------------------------------------------------------------------
//
// Köhnə mühərrik silinməzdən ƏVVƏL onun cavabları yazıya alındı (sahibin real
// CV-si və ondan süni şəkildə böyüdülmüş/kiçildilmiş yeddi variant, hər biri
// iki rejimdə — səkkiz hal, on altı cavab). Fikstura
// `scripts/fixtures/cv-fit-known-answers.json`-dadır və yoxlama:
//
//     node scripts/cv-fit-check.mjs
//
// 2026-09-23-də nəticə: **16/16 tam üst-üstə düşdü** — həm səhifə sayı, həm
// seçilmiş miqyas.
//
// ⚠️ BU RƏQƏM GÖRÜNDÜYÜNDƏN AZ ŞEY SÜBUT EDİR. Səkkiz halın hamısı EYNİ
// CV-nin yazılarından qurulub (sadəcə sayı dəyişdirilib), yəni sınanan şey
// mətn sıxlığının BİR növüdür. Tamam başqa uzunluqda yazılar bir pillə
// sürüşə bilər — və bu, qəbul edilir: bir pillə 4-5% şrift ölçüsüdür, Word
// sənədi bir az böyük və ya kiçik çıxar, məzmun nə kəsilir, nə itir.

import type { CvMode, CvSnapshot } from '@/lib/cv-data';

const A4 = { width: 595.28, height: 841.89 };

// Kənarlar `cv-pdf.ts`-dən gəlirdi; fayl silindiyinə görə burada təkrarlanır.
// DOCX öz kənarlarını ayrıca saxlayır (`cv-docx.ts`), amma nisbət eynidir.
const MARGINS: Record<CvMode, { top: number; bottom: number; left: number; right: number }> = {
    full: { top: 40, bottom: 40, left: 42, right: 42 },
    compact: { top: 32, bottom: 28, left: 36, right: 36 },
};

const BASE_SIZE = {
    name: 17,
    role: 9.5,
    contact: 8.5,
    section: 9.5,
    title: 9.5,
    meta: 8,
    body: 8.5,
};

const BASE_LEAD = 1.32;

/**
 * Inter-in orta qlif eni — şrift ölçüsünə nisbətdə.
 *
 * ⚠️ BU RƏQƏM KALİBRLƏNİB, seçilməyib — və bantın MƏRKƏZİDİR, kənarı yox.
 *
 * `scripts/cv-fit-check.mjs --sweep` 0.30-dan 0.60-a qədər süpürüldü. Köhnə
 * mühərrikin 16 cavabının hamısını tutan aralıq **0.36 … 0.50**-dir; ondan
 * kənarda bir hal bir pillə sürüşür. Mərkəz 0.43 götürüldü, çünki bant kənarı
 * (məsələn 0.50) fikstura qədər «keçir», amma başqa mətn sıxlığında ilk
 * sürüşən nöqtədir.
 *
 * Inter-in fiziki orta hərf eni ~0.5 em-dir; burada rəqəmin daha kiçik
 * olmasının səbəbi `lineCount`-dakı 0.95 əmsalıdır — ikisi birlikdə işləyir.
 * Birini dəyişən o biri ilə birlikdə yenidən kalibrləməlidir.
 */
const AVG_CHAR = 0.43;

// Sınanan miqyaslar — köhnə mühərrikdəki ilə EYNİ siyahı, eyni səbəbdən:
// 0.78-dən aşağı mətn 6.63 pt-dan kiçik olur və çapda oxunmur.
const SCALES = [1, 0.95, 0.91, 0.87, 0.83, 0.78];

function leadFor(scale: number): number {
    return Math.max(1.18, BASE_LEAD * (0.55 + 0.45 * scale));
}

/** Verilən enə neçə sətir sığar. Söz qırılması yox, orta en ilə. */
function lineCount(text: string, size: number, width: number): number {
    if (!text) return 0;
    const perLine = Math.max(1, Math.floor(width / (size * AVG_CHAR)));
    // Sözlər sətrin sonunda qırılmadığına görə həqiqi sətir sayı bir az çox
    // olur; 0.95 əmsalı həmin boşluğu təxmin edir.
    return Math.max(1, Math.ceil(text.length / (perLine * 0.95)));
}

/**
 * Bir miqyasda sənədin ümumi hündürlüyü (punktla).
 *
 * Quruluş `cv-pdf.ts`-dəki `layout()` funksiyasının ardıcıllığını təkrarlayır:
 * ad, rol, əlaqə, giriş abzası, sonra bölmələr. Sıra dəyişsə bu da dəyişməlidir
 * — yoxsa təxmin səssizcə başqa sənədi ölçər.
 */
function heightAt(snapshot: CvSnapshot, mode: CvMode, scale: number): number {
    const margin = MARGINS[mode];
    const contentWidth = A4.width - margin.left - margin.right;
    const lead = leadFor(scale);
    const size = Object.fromEntries(
        Object.entries(BASE_SIZE).map(([k, v]) => [k, v * scale]),
    ) as typeof BASE_SIZE;
    const step = (value: number) => value * scale;

    let h = 0;

    h += size.name * lead;
    h += size.role * lead;

    if (snapshot.contact.length > 0) {
        h += step(4);
        const text = snapshot.contact.map((c) => c.value).join('  ·  ');
        h += lineCount(text, size.contact, contentWidth) * size.contact * lead;
    }

    if (snapshot.summary) {
        h += step(8);
        h += lineCount(snapshot.summary, size.body, contentWidth) * size.body * lead;
    }

    for (const section of snapshot.sections) {
        // `section()`: yuxarıdan boşluq, başlıq sətri, xətt, altdan boşluq.
        h += step(10) + size.section * lead + step(3) + step(6);

        for (const entry of section.entries) {
            // Başlıq və tarix EYNİ sətirdədir — bir sətir sayılır.
            h += size.title * lead;
            h += step(1.5);

            const second = [entry.org, entry.note].filter(Boolean).join(' · ');
            if (second) h += lineCount(second, size.meta, contentWidth) * size.meta * lead;

            const indent = step(10);
            for (const line of entry.lines) {
                h += lineCount(line, size.body, contentWidth - indent) * size.body * lead;
            }

            // Linklər bir sətirdədir (sığmayan link ümumiyyətlə çəkilmir).
            if (entry.links.length > 0) h += size.meta * lead;

            if (entry.tags.length > 0) {
                const text = entry.tags.join(' · ');
                h += lineCount(text, size.meta, contentWidth) * size.meta * lead;
            }

            h += step(7);
        }
    }

    if (snapshot.skills.length > 0) {
        h += step(10) + size.section * lead + step(3) + step(6);
        const text = snapshot.skills.join(' · ');
        h += lineCount(text, size.body, contentWidth) * size.body * lead;
    }

    return h;
}

function pagesAt(snapshot: CvSnapshot, mode: CvMode, scale: number): number {
    const margin = MARGINS[mode];
    const usable = A4.height - margin.top - margin.bottom;
    return Math.max(1, Math.ceil(heightAt(snapshot, mode, scale) / usable));
}

export interface CvFitEstimate {
    /** Təxmin edilən səhifə sayı. */
    pages: number;
    /** Seçilmiş miqyas — `full`-da həmişə 1. */
    scale: number;
    /** `compact` istənilib, amma ən kiçik miqyasda da bir səhifə çıxmır. */
    overflowed: boolean;
}

/**
 * Bir səhifəyə sığacağı təxmin edilən ən böyük miqyas.
 *
 * `full`-da axtarış yoxdur: ölçü sabitdir, səhifə sayı nə olursa olsun.
 */
export function estimateCvFit(snapshot: CvSnapshot, mode: CvMode): CvFitEstimate {
    if (mode !== 'compact') {
        return { pages: pagesAt(snapshot, mode, 1), scale: 1, overflowed: false };
    }

    let scale = 1;
    for (const candidate of SCALES) {
        scale = candidate;
        if (pagesAt(snapshot, mode, candidate) === 1) {
            return { pages: 1, scale, overflowed: false };
        }
    }

    return { pages: pagesAt(snapshot, mode, scale), scale, overflowed: true };
}

/** DOCX tərəfinin istədiyi tək rəqəm. */
export function estimateCvScale(snapshot: CvSnapshot, mode: CvMode): number {
    return estimateCvFit(snapshot, mode).scale;
}

// ---------------------------------------------------------------------------
// ÇAP SƏHİFƏSİ ÜÇÜN BAŞLANĞIC ÖLÇÜSÜ
// ---------------------------------------------------------------------------
//
// ⚠️ YUXARIDAKI TƏXMİN BRAUZERƏ AİD DEYİL — VƏ BU, ÖLÇÜLDÜ.
//
// `estimateCvFit` silinmiş pdf-lib düzülüşünü modelləşdirir. PDF-i isə artıq
// brauzer çap edir və onun düzülüşü başqadır: sətir aralığı CSS-dən gəlir
// (1.45), boşluqlar `rem` ilədir, kənarları `@page` verir.
//
// ÖLÇÜLDÜ (2026-09-23, Edge headless `--print-to-pdf`, A4, sahibin real
// CV-si — 6 yazı, `pymupdf` ilə səhifə sayıldı):
//
//     miqyas   səhifə   ən kiçik mətn
//     1.00       2        7.82 pt
//     0.90       2        7.05 pt
//     0.85       2        6.65 pt
//     0.80     **1**      6.26 pt      <- sığma nöqtəsi
//     0.78       1        6.11 pt
//
// Yəni köhnə mühərrikin «bir səhifə» dediyi 0.95 brauzerdə İKİ səhifə verir.
// Səbəb: o rəqəm pdf-lib düzülüşü üçün tapılmışdı — başqa sətir aralığı,
// başqa boşluqlar.
//
// ⚠️ BU CƏDVƏL `cv.css` SIXLAŞDIRILANDAN SONRAKIDIR. Əvvəlki boşluqlarla
// sığma nöqtəsi 0.75 idi və orada ən kiçik mətn 5.87 pt olurdu — çapda
// oxunmur. `line-height` 1.45-dən 1.32-yə salındı və bölmə/yazı aralıqları
// daraldıldı; sığma nöqtəsi 0.80-ə, mətn isə 6.26 pt-a qalxdı.
//
// `BROWSER_FIT` həmin nöqtəni verir: təxmin bu CV üçün 0.95 deyir,
// 0.95 × 0.84 = 0.80. Məzmun artdıqca təxmin özü kiçilir, yəni əmsal
// nisbəti saxlayır.
//
// ⚠️ ZƏMANƏT DEYİL və olmaq iddiasında deyil — bir CV üzərində ölçülüb.
// Səhifə sayını yalnız çap önizləməsi bilir; ona görə çap zolağında −/+
// düymələri var və mətn insana «önizləməyə bax» deyir.
const BROWSER_FIT = 0.84;

/** Çap səhifəsinin başlanğıc miqyası. `full` toxunulmur. */
export function printScaleFor(snapshot: CvSnapshot, mode: CvMode): number {
    if (mode !== 'compact') return 1;
    const estimated = estimateCvFit(snapshot, 'compact').scale;
    return Math.min(1, Math.max(0.6, Math.round(estimated * BROWSER_FIT * 100) / 100));
}
