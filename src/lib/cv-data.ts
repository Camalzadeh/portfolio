// CV generasiyası.
//
// NƏ EDİR: panelə seçim verir, seçimə görə bazadan bir CV yığır, və yığdığını
// DONDURUR. Dondurulmuş nüsxə `cv_versions.snapshot`-dadır.
//
// ⚠️ NİYƏ DONDURULUR (0004 miqrasiyasında da yazılıb, burada təkrarlanır,
// çünki bu faylı oxuyan adam sualı burada verəcək):
//
// CV göndərilən sənəddir. Mart ayında bir işə göndərilən CV, aprel ayında
// panelə girib bir layihənin təsvirini dəyişəndə SƏSSİZCƏ dəyişməməlidir —
// əks halda "sənə göndərdiyim CV" ilə "linkdə duran CV" bir-birini tutmaz və
// bunu heç kim fərq etməz.
//
// Qiyməti: versiya köhnəlir. Təzə məzmun istəyən yeni versiya yaradır — bir
// düymədir və köhnəsi yerində qalır.
//
// PDF BURADA YARANMIR. Səhifə HTML-dir və brauzerin çap funksiyası ilə PDF-ə
// yazılır; səbəb 0004-ün başındadır.

import { query, transaction } from '@/lib/db';
import type { Lang } from '@/lib/lang-shared';
import { detailList, detailString, formatDate, type SiteItem } from '@/lib/site-data';

// ---------------------------------------------------------------------------
// formalar
// ---------------------------------------------------------------------------

/**
 * Sənədin YIĞILMA rejimi — məzmun deyil, ÖLÇÜ.
 *
 *   compact — bir səhifəyə SIĞDIRILIR. Şrift və aralıqlar addım-addım
 *             kiçildilir, ta ki sənəd bir səhifə olsun. Mənbə CV
 *             (`Compact - Elachi`) məhz belədir və sahibin ən bəyəndiyi odur.
 *   full    — SABİT ölçü. Nə qədər yazı varsa, o qədər səhifə. Heç nə
 *             kiçilmir, heç nə kəsilmir.
 *
 * ⚠️ Rejim MƏZMUNU dəyişmir, yalnız düzülüşü. `snapshot` dondurulmuş qalır
 * (bax `0004_cv.sql`), yəni eyni versiyadan eyni sözlər çıxır — sadəcə
 * `compact` onları daha kiçik yazır. Ona görə rejimi sorğuda da dəyişmək olur
 * (`?mode=`), məzmunu isə yox.
 */
export type CvMode = 'compact' | 'full';

export const CV_MODES: CvMode[] = ['compact', 'full'];

export function normaliseMode(value: unknown): CvMode {
    return value === 'full' ? 'full' : 'compact';
}

/** Generasiya zamanı seçilənlər. Formadan gəlir, versiya ilə birlikdə saxlanılır. */
export interface CvOptions {
    /** Yığılma rejimi. Köhnə sətirlərdə yoxdur — `DEFAULT_OPTIONS` onu doldurur. */
    mode: CvMode;
    /** Hansı elementlər daxil edilsin. BOŞ massiv "heç biri" deməkdir, "hamısı" yox. */
    itemIds: string[];
    /** Bacarıqlar bölməsi. */
    includeSkills: boolean;
    /** Neçə bacarıq göstərilsin — CV bir səhifə olmalıdır. */
    skillLimit: number;
    /** Element başlıqlarının altında teqlər. */
    showTags: boolean;
    /** GitHub/veb linkləri. */
    showLinks: boolean;
    /** Nəticə və mükafat sətirləri (akademik üçün). */
    showScores: boolean;
    /** Yuxarıdakı bir abzaslıq mətn. Boşdursa bölmə çıxmır. */
    summary: string;
}

export const DEFAULT_OPTIONS: CvOptions = {
    // Defolt `compact`-dır, çünki sahibin nümunə göstərdiyi CV birsəhifəlikdir
    // və müraciətlərin çoxu bir səhifə gözləyir.
    mode: 'compact',
    itemIds: [],
    includeSkills: true,
    skillLimit: 18,
    showTags: true,
    showLinks: true,
    showScores: true,
    summary: '',
};

export interface CvEntry {
    id: string;
    title: string;
    org: string | null;
    meta: string | null;      // tarix · yer · müddət
    lines: string[];          // maddələr
    tags: string[];
    links: { label: string; url: string }[];
    note: string | null;      // nəticə / mükafat
}

export interface CvSection {
    key: string;
    title: string;
    entries: CvEntry[];
}

export interface CvSnapshot {
    generatedAt: string;
    lang: Lang;
    name: string;
    role: string;
    contact: { label: string; value: string; href: string | null }[];
    summary: string;
    sections: CvSection[];
    skills: string[];
}

/**
 * Versiyanın MƏNBƏYİ.
 *
 *   generated — paneldə bazadan qurulub; məzmunu `snapshot`-dadır və PDF/DOCX
 *               PDF-i brauzer çap edir (`/cv/<id>`), Word-ü isə server
 *               sorğu anında qurur (`cv-docx.ts`). 2026-09-23-ə qədər
 *               PDF də serverdə yaranırdı.
 *   file      — sahibin əvvəlcədən yazdığı CV; məzmun `pdf_path`/`docx_path`
 *               fayllarındadır, `snapshot` yalnız ad və rolu daşıyır.
 */
export type CvKind = 'generated' | 'file';

export interface CvVersion {
    id: number;
    label: string;
    lang: Lang;
    kind: CvKind;
    options: CvOptions;
    snapshot: CvSnapshot;
    pdf_path: string | null;
    docx_path: string | null;
    /** Hər dildə bir dənə: ana səhifədəki "CV yüklə" düyməsinin hədəfi. */
    is_active: boolean;
    /** `/cv` arxiv siyahısında görünürmü. İstənilən sayda ola bilər. */
    is_public: boolean;
    created_at: string;
}

// ---------------------------------------------------------------------------
// maddələrin çıxarılması
// ---------------------------------------------------------------------------

/**
 * Təsvirdən CV maddələri çıxarır.
 *
 * Mənbə mətni markdown daşıyır (`* **Başlıq:** izah`). CV-də ulduz və ikiqat
 * ulduz görünməməlidir, ona görə işarələr təmizlənir — `RichText` kimi
 * elementlərə çevrilmir, çünki burada nəticə düz mətndir və `snapshot`-a
 * JSON kimi yazılır.
 *
 * Maddə yoxdursa, mətn cümlələrə bölünür və ilk ikisi götürülür: tam abzas
 * CV sətrində çox uzundur.
 */
function toBullets(text: string | null, limit = 4): string[] {
    if (!text) return [];
    const clean = (s: string) =>
        s.replace(/\*\*(.+?)\*\*/g, '$1').replace(/`([^`]+)`/g, '$1').trim();

    const bullets = text
        .split('\n')
        .map((l) => l.trim())
        .filter((l) => /^[*-]\s+/.test(l))
        .map((l) => clean(l.replace(/^[*-]\s+/, '')))
        .filter(Boolean);

    if (bullets.length > 0) return bullets.slice(0, limit);

    const flat = clean(text.replace(/\s+/g, ' '));
    if (!flat) return [];
    return flat
        .split(/(?<=[.!?])\s+/)
        .filter((s) => s.length > 30)
        .slice(0, 2);
}

function entryFor(item: SiteItem, lang: Lang, options: CvOptions): CvEntry {
    const d = item.details;

    const org = detailString(d, 'organization')
        ?? detailString(d, 'deployed_organization');

    const metaParts = [
        formatDate(item.date, lang),
        detailString(d, 'duration'),
        detailString(d, 'place'),
    ].filter(Boolean);

    // Layihələrdə `key_features` təsvirdən daha yaxşı maddə mənbəyidir:
    // təsvir bir abzasdır, `key_features` isə onsuz da siyahıdır.
    const features = detailList(d, 'key_features');
    const lines = features.length > 0
        ? features.slice(0, 4)
        : toBullets(item.description);

    const links: { label: string; url: string }[] = [];
    if (options.showLinks) {
        for (const [key, label] of [['github_url', 'GitHub'], ['web_url', 'Live']] as const) {
            const url = detailString(d, key);
            if (url) links.push({ label, url });
        }
    }

    const note = options.showScores
        ? detailString(d, 'award') ?? detailString(d, 'score') ?? null
        : null;

    return {
        id: item.id,
        title: detailString(d, 'position') ?? item.title,
        org,
        meta: metaParts.length > 0 ? metaParts.join(' · ') : null,
        lines,
        tags: options.showTags ? item.tags.slice(0, 8).map((t) => t.name) : [],
        links,
        note,
    };
}

// ---------------------------------------------------------------------------
// snapshot qurulması
// ---------------------------------------------------------------------------

const SECTION_TITLES: Record<string, Record<Lang, string>> = {
    experience: { en: 'Experience', az: 'Təcrübə' },
    project:    { en: 'Projects',   az: 'Layihələr' },
    academic:   { en: 'Education & credentials', az: 'Təhsil və akademik qeydlər' },
};

/**
 * Seçilmiş elementlərdən CV qurur.
 *
 * Sıra sabitdir: təcrübə → layihə → akademik. Bu, CV-nin oxunma sırasıdır və
 * seçimə buraxılmır — işə götürən adam əvvəlcə "harada işləyib" sualına cavab
 * axtarır.
 */
export function buildSnapshot(
    items: SiteItem[],
    profile: { name: string; role: string; email?: string; github?: string; linkedin?: string },
    options: CvOptions,
    lang: Lang,
): CvSnapshot {
    const chosen = new Set(options.itemIds);
    const selected = items.filter((i) => chosen.has(i.id));

    const order: SiteItem['type'][] = ['experience', 'project', 'academic'];
    const sections: CvSection[] = [];

    for (const type of order) {
        const entries = selected
            .filter((i) => i.type === type)
            .map((i) => entryFor(i, lang, options));
        if (entries.length > 0) {
            sections.push({ key: type, title: SECTION_TITLES[type][lang], entries });
        }
    }

    const contact = [
        profile.email && { label: 'Email', value: profile.email, href: `mailto:${profile.email}` },
        profile.github && { label: 'GitHub', value: profile.github.replace(/^https?:\/\//, ''), href: profile.github },
        profile.linkedin && { label: 'LinkedIn', value: profile.linkedin.replace(/^https?:\/\//, ''), href: profile.linkedin },
    ].filter((v): v is { label: string; value: string; href: string } => Boolean(v));

    return {
        // Tarix snapshot-un İÇİNDƏDİR, yalnız sətirdə yox: sənəd özü nə vaxt
        // yarandığını daşımalıdır, çünki çap olunub əldən-ələ gedə bilər.
        generatedAt: new Date().toISOString(),
        lang,
        name: profile.name,
        role: profile.role,
        contact,
        summary: options.summary.trim(),
        sections,
        skills: options.includeSkills ? skillsFrom(selected, options.skillLimit) : [],
    };
}

/**
 * Bacarıqlar SEÇİLMİŞ elementlərdən sayılır, bütün bazadan yox.
 *
 * ⚠️ BU, ÖLÇÜLMÜŞ BİR SƏHVİN DÜZƏLİŞİDİR. Əvvəl sayğac qlobal idi
 * (`getSkillMatrix`) və nəticə belə çıxırdı:
 *
 *     Algorithms · Data Structures · Olympiad · UFAZ · Math ·
 *     Competitive Programming · C++ · Graphs … · Flutter (16-cı)
 *
 * Səbəb aydındır: bazadakı 37 elementin 27-si akademikdir, yəni qlobal sayğac
 * yarış və universitet teqlərinə baxır. Backend vəzifəsinə göndərilən CV-də
 * isə birinci sətir "Olympiad" olmamalıdır.
 *
 * İndi sayğac yalnız CV-yə DAXİL EDİLƏN elementlərə baxır — yəni seçim
 * dəyişəndə bacarıq siyahısı da özü-özünə uyğunlaşır.
 */
function skillsFrom(selected: SiteItem[], limit: number): string[] {
    const counts = new Map<string, { name: string; n: number }>();

    for (const item of selected) {
        for (const tag of item.tags) {
            const cur = counts.get(tag.id) ?? { name: tag.name, n: 0 };
            cur.n += 1;
            counts.set(tag.id, cur);
        }
    }

    return [...counts.values()]
        .sort((a, b) => b.n - a.n || a.name.localeCompare(b.name))
        .slice(0, Math.max(0, limit))
        .map((t) => t.name);
}

// ---------------------------------------------------------------------------
// baza
// ---------------------------------------------------------------------------

const VERSION_COLUMNS = `
    id, label, lang, kind, options, snapshot, pdf_path, docx_path,
    is_active, is_public,
    to_char(created_at, 'YYYY-MM-DD HH24:MI') AS created_at
`;

function toVersion(row: Record<string, unknown>): CvVersion {
    return {
        id: Number(row.id),
        label: String(row.label),
        lang: row.lang === 'az' ? 'az' : 'en',
        kind: row.kind === 'file' ? 'file' : 'generated',
        // Köhnə sətirlərdə `mode` yoxdur və `{}` da ola bilər (idxal edilmiş
        // hazır fayllar). Birləşdirmə defoltu verir, `normaliseMode` isə
        // bazaya əl ilə yazılmış naməlum dəyəri kəsir.
        options: (() => {
            const merged = { ...DEFAULT_OPTIONS, ...(row.options as Partial<CvOptions>) };
            return { ...merged, mode: normaliseMode(merged.mode) };
        })(),
        snapshot: row.snapshot as CvSnapshot,
        pdf_path: (row.pdf_path as string | null) ?? null,
        docx_path: (row.docx_path as string | null) ?? null,
        is_active: Boolean(row.is_active),
        is_public: Boolean(row.is_public),
        created_at: String(row.created_at),
    };
}

export async function listCvVersions(): Promise<CvVersion[]> {
    const rows = await query<Record<string, unknown>>(`
        SELECT ${VERSION_COLUMNS} FROM cv_versions
        ORDER BY lang, is_active DESC, created_at DESC
    `);
    return rows.map(toVersion);
}

export async function getCvVersion(id: number): Promise<CvVersion | null> {
    const rows = await query<Record<string, unknown>>(
        `SELECT ${VERSION_COLUMNS} FROM cv_versions WHERE id = $1`, [id],
    );
    return rows[0] ? toVersion(rows[0]) : null;
}

/** Saytın göstərdiyi versiya. Aktiv yoxdursa `null` — sayt o dili gizlədir. */
export async function getActiveCvVersion(lang: Lang): Promise<CvVersion | null> {
    const rows = await query<Record<string, unknown>>(
        `SELECT ${VERSION_COLUMNS} FROM cv_versions WHERE lang = $1 AND is_active`, [lang],
    );
    return rows[0] ? toVersion(rows[0]) : null;
}

export async function insertCvVersion(input: {
    label: string;
    lang: Lang;
    options: CvOptions;
    snapshot: CvSnapshot;
    kind?: CvKind;
    pdfPath?: string | null;
    docxPath?: string | null;
    isPublic?: boolean;
}): Promise<number> {
    const rows = await query<{ id: string }>(`
        INSERT INTO cv_versions (label, lang, kind, options, snapshot, pdf_path, docx_path, is_public)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        RETURNING id
    `, [
        input.label,
        input.lang,
        input.kind ?? 'generated',
        JSON.stringify(input.options),
        JSON.stringify(input.snapshot),
        input.pdfPath ?? null,
        input.docxPath ?? null,
        input.isPublic ?? false,
    ]);

    return Number(rows[0].id);
}

/**
 * `/cv` arxivi: saytda göstərilməsi seçilmiş bütün versiyalar.
 *
 * Sıra SƏHİFƏNİN oxunma sırasıdır: əvvəl dil, sonra "əsas" CV, sonra ad.
 * `created_at` ilə sıralamaq səhv olardı — on CV eyni gün idxal olunub, yəni
 * tarix onları ayırd etmir, ad isə məqsədi deyir ("Backend", "Flutter").
 */
export async function listPublicCvVersions(): Promise<CvVersion[]> {
    const rows = await query<Record<string, unknown>>(`
        SELECT ${VERSION_COLUMNS} FROM cv_versions
        WHERE is_public
        ORDER BY lang, is_active DESC, label
    `);
    return rows.map(toVersion);
}

/**
 * Bir versiyanı aktiv edir.
 *
 * İKİ UPDATE BİR TRANZAKSİYADADIR və bu şərtdir: `cv_versions` üzərində
 * "hər dildə bir aktiv" qismi unikal indeksi var. Əvvəlcə köhnəsi söndürülür,
 * sonra yenisi yandırılır — tərsi indeksi pozar və ikinci UPDATE düşər.
 */
export async function activateCvVersion(id: number): Promise<void> {
    await transaction(async (q) => {
        const rows = await q<{ lang: string }>('SELECT lang FROM cv_versions WHERE id = $1', [id]);
        const lang = rows[0]?.lang;
        if (!lang) return;

        await q('UPDATE cv_versions SET is_active = false WHERE lang = $1 AND is_active', [lang]);
        await q('UPDATE cv_versions SET is_active = true WHERE id = $1', [id]);
    });
}

export async function deactivateCvVersion(id: number): Promise<void> {
    await query('UPDATE cv_versions SET is_active = false WHERE id = $1', [id]);
}

export async function deleteCvVersion(id: number): Promise<void> {
    await query('DELETE FROM cv_versions WHERE id = $1', [id]);
}

export async function setCvPdfPath(id: number, pdfPath: string | null): Promise<void> {
    await query('UPDATE cv_versions SET pdf_path = $2 WHERE id = $1', [id, pdfPath]);
}

export async function setCvDocxPath(id: number, docxPath: string | null): Promise<void> {
    await query('UPDATE cv_versions SET docx_path = $2 WHERE id = $1', [id, docxPath]);
}

/** Arxivdə görünmə. `is_active`-dən ASILI DEYİL — izah `0005_cv_files.sql`-dədir. */
export async function setCvPublic(id: number, isPublic: boolean): Promise<void> {
    await query('UPDATE cv_versions SET is_public = $2 WHERE id = $1', [id, isPublic]);
}

/**
 * Bir neçə sətrin arxivdə görünməsini BİR sorğuda dəyişir.
 *
 * ⚠️ NİYƏ TOPLU ƏMƏLİYYAT LAZIM OLDU (2026-09-23). Arxiv idxalı 17 CV-nin
 * yalnız birini publik edir (manifestdə belədir), qalan 16-sı isə sahibin
 * seçimini gözləyir. Tək-tək düymə ilə bu, `/admin/cv/<id>` səhifəsinə 16
 * dəfə girmək demək idi — sahibin şikayəti də elə bu oldu: «cvler
 * gorsenmelidi hansi harda gorunsun kimi».
 *
 * Boş siyahı heç nə etmir: `WHERE id = ANY('{}')` sıfır sətir tutur, yəni
 * "hamısını dəyiş" kimi TƏRS oxunmur.
 */
export async function setCvPublicMany(ids: number[], isPublic: boolean): Promise<number> {
    if (ids.length === 0) return 0;
    const rows = await query<{ id: string }>(
        'UPDATE cv_versions SET is_public = $2 WHERE id = ANY($1::int[]) RETURNING id',
        [ids, isPublic],
    );
    return rows.length;
}
