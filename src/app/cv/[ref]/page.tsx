import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';

import CvDocument from '@/components/cv/CvDocument';
import PrintBar from '@/components/cv/PrintBar';
import { getSession } from '@/lib/auth';
import { printScaleFor } from '@/lib/cv-fit';
import {
    getActiveCvVersion, getCvVersion, normaliseMode,
    type CvMode, type CvVersion,
} from '@/lib/cv-data';
import { normaliseLang, LANGS } from '@/lib/lang-shared';

import '../cv.css';

// Publik CV səhifəsi — VƏ ARTIQ PDF-İN ÖZÜ.
//
// ---------------------------------------------------------------------------
// 2026-09-23: PDF-İ SERVER DEYİL, BRAUZER YARADIR
// ---------------------------------------------------------------------------
//
// Sahibin qərarı: «keç brauzerə, çap düyməsinə, DOCX qalsın». `src/lib/cv-pdf.ts`
// (pdf-lib, embed edilmiş Inter, miqyas axtarışı) silindi; PDF bu səhifənin
// Ctrl+P ilə çapından çıxır. Word tərəfi olduğu kimi qalır, çünki brauzer
// .docx yarada bilmir.
//
// Qazanc: image-dən 130 KB şrift və iki asılılıq getdi, sənədin görünüşü isə
// artıq BİR yerdə təsvir olunur (`cv.css`) — əvvəl iki idi (CSS və pdf-lib
// düzülüşü) və ikisi bir-birindən sürüşə bilərdi.
//
// İtki, açıq yazılır: səhifə sayını server artıq SAYA bilmir. `compact` indi
// təxmin edilmiş miqyasla kiçildir (`cv-fit.ts`) — sığacağının SÖZÜ VERİLMİR,
// çünki sığdığını görən yeganə yer brauzerin çap önizləməsidir.
//
// ---------------------------------------------------------------------------
// `[ref]` HƏM DİL, HƏM NÖMRƏDİR
// ---------------------------------------------------------------------------
//
//   /cv/en      -> ingiliscə AKTİV versiya
//   /cv/12      -> konkret versiya (arxivdəki sətirlər üçün)
//
// Yükləmə ünvanı (`/cv/download/<id>/<format>`) ilə eyni sxemdir, qəsdən:
// arxiv səhifəsi hər iki növ üçün eyni nömrəni işlədir.
//
// NİYƏ `(site)` QRUPUNUN XARİCİNDƏDİR: bu səhifə çap üçündür. Saytın başlığı,
// naviqasiyası və altbilgisi kağıza düşməməlidir.
//
// ⚠️ ÜNVAN TOQQUŞMASI QEYDİ. `public/cv/` qovluğunda PDF faylları var və
// onlar da `/cv/…` altında verilir. Next statik faylı route-dan ÜSTÜN tutur,
// yəni `/cv/humbat-jamalov-ai.pdf` fayldır, `/cv/en` isə bu səhifədir. Nə dil
// kodu, nə də rəqəm fayl adı ilə toqquşur.

/**
 * Ünvandakı `?scale=` dəyəri — yoxdursa və ya mənasızdırsa `null`.
 *
 * Hədlər `PrintBar`-dakı düymələrlə EYNİdir: 0.60 … 1.00. Kənar dəyər
 * sakitcə kəsilir, çünki ünvanı əl ilə yazan adam səhifəni sındırmamalıdır.
 */
function clampScale(value: string | undefined): number | null {
    if (!value) return null;
    const n = Number(value);
    if (!Number.isFinite(n)) return null;
    return Math.min(1, Math.max(0.6, Math.round(n * 100) / 100));
}

function isLang(ref: string): boolean {
    return LANGS.includes(ref as (typeof LANGS)[number]);
}

/**
 * Ünvandakı `ref`-dən versiyanı tapır.
 *
 * ⚠️ GÖRÜNMƏ YOXLAMASI `download` ROUTE-U İLƏ EYNİDİR və eyni səbəbdəndir:
 * nömrəni bir-bir artırmaqla paneldə hazırlanan CV-ləri oxumaq mümkün
 * olmamalıdır. Sessiyası olan sahib istisnadır — o, onsuz da panelin
 * önizləməsində eyni məzmunu görür.
 */
async function resolveVersion(ref: string): Promise<CvVersion | null> {
    if (isLang(ref)) return getActiveCvVersion(normaliseLang(ref));

    const numeric = Number(ref);
    if (!Number.isInteger(numeric) || numeric <= 0) return null;

    const version = await getCvVersion(numeric);
    if (!version) return null;

    if (!version.is_public && !version.is_active) {
        if (!(await getSession())) return null;
    }

    return version;
}

export async function generateMetadata({
    params,
}: {
    params: Promise<{ ref: string }>;
}): Promise<Metadata> {
    const { ref } = await params;
    const version = await resolveVersion(ref);

    if (!version) return { title: 'CV', robots: { index: false } };

    return {
        title: `CV — ${version.snapshot.name}`,
        description: version.snapshot.role,
        // Konkret nömrə ilə açılan variant indekslənmir: eyni sənəd həm
        // `/cv/en`, həm `/cv/12` ünvanında görünər və axtarış motoru onu iki
        // ayrı səhifə sayardı.
        robots: isLang(ref) ? undefined : { index: false },
    };
}

export default async function PublicCvPage({
    params,
    searchParams,
}: {
    params: Promise<{ ref: string }>;
    searchParams: Promise<{ mode?: string; scale?: string }>;
}) {
    const [{ ref }, query] = await Promise.all([params, searchParams]);

    // Tanınmayan dil kodu 404 verir, səssizcə ingiliscəyə DÜŞMÜR: `/cv/de`
    // ünvanı ingiliscə CV göstərsəydi, axtarış motoru eyni sənədi sonsuz
    // sayda ünvanda görərdi.
    if (!isLang(ref) && !/^\d+$/.test(ref)) notFound();

    const version = await resolveVersion(ref);
    if (!version) notFound();

    // HAZIR FAYLIN ÇAP SƏHİFƏSİ YOXDUR — məzmunu bazada deyil, faylın
    // içindədir. Boş sənəd göstərmək əvəzinə faylın özünə göndərilir.
    //
    // ⚠️ BU, SAHİBİN GÖRDÜYÜ BİR QÜSURUN DÜZƏLİŞİDİR (2026-09-23): aktiv
    // versiya hazır fayl olduğu üçün `/cv/en` canlı saytda yalnız ad, rol və
    // tarix göstərirdi — ana səhifədəki «CV» linki boş səhifəyə aparırdı.
    if (version.kind === 'file') {
        const target = version.pdf_path ?? version.docx_path;
        if (!target) notFound();
        redirect(encodeURI(`/${target}`));
    }

    const mode: CvMode = query.mode ? normaliseMode(query.mode) : version.options.mode;

    // BAŞLANĞIC ölçüsü. Ünvanda `?scale=` varsa o, yoxdursa məzmunun həcminə
    // görə təxmin (`cv-fit.ts`). Son sözü isə insan deyir — zolaqdakı −/+
    // düymələri sənədi dərhal kiçildir və çap önizləməsi nəticəni göstərir.
    const initialScale = clampScale(query.scale) ?? printScaleFor(version.snapshot, mode);

    const az = version.snapshot.lang === 'az';
    const other: CvMode = mode === 'compact' ? 'full' : 'compact';

    return (
        <>
            {/* `id` KLİENT ÜÇÜNDÜR: çap zolağı ölçünü birbaşa bu elementin
                CSS dəyişəninə yazır, səhifəni yeniləmədən. */}
            <div
                id="cv-scope"
                className={mode === 'compact' ? 'cv-scope cv-scope--compact' : 'cv-scope'}
                style={{ ['--cv-scale' as string]: initialScale }}
            >
                <CvDocument snapshot={version.snapshot} />
            </div>

            {/* Çapda görünmür (`cv.css` → `@media print`). */}
            <div className="cv-toolbar">
                <PrintBar initialScale={initialScale} az={az} />

                <p className="cv-toolbar-note">
                    {az
                        ? 'Brauzerin çap pəncərəsində «Hədəf: PDF olaraq saxla» seç. '
                          + 'Səhifə sayını orada görürsən — bir səhifə istəyirsənsə, '
                          + '− düyməsi ilə kiçilt və önizləməyə bax.'
                        : 'In the print dialog choose “Destination: Save as PDF”. '
                          + 'The preview shows the page count — if you want one page, '
                          + 'use − and watch it.'}
                    {' '}
                    {mode === 'compact'
                        ? (az
                            ? 'Kompakt rejim dar kənarlarla çap edir.'
                            : 'Compact prints with tighter margins.')
                        : (az
                            ? 'Tam rejim: geniş kənar, nə qədər yazı varsa o qədər səhifə.'
                            : 'Full: wide margins, as many pages as the content needs.')}
                </p>

                <p className="cv-toolbar-note">
                    <a href={`?mode=${other}`}>
                        {other === 'compact'
                            ? (az ? 'Kompakt rejimdə bax' : 'View compact')
                            : (az ? 'Tam rejimdə bax' : 'View full')}
                    </a>
                    {' · '}
                    <a href={`/cv/download/${version.id}/docx?mode=${mode}`}>
                        {az ? 'Word olaraq yüklə' : 'Download as Word'}
                    </a>
                </p>
            </div>
        </>
    );
}
