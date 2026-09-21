import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import CvDocument from '@/components/cv/CvDocument';
import { getActiveCvVersion } from '@/lib/cv-data';
import { normaliseLang, LANGS } from '@/lib/lang-shared';

import '../cv.css';

// Publik CV səhifəsi — AKTİV versiya.
//
// NİYƏ `(site)` QRUPUNUN XARİCİNDƏDİR: bu səhifə çap üçündür. Saytın başlığı,
// naviqasiyası və altbilgisi burada yükə çevrilir — çapda onsuz da gizlədilir,
// ekranda isə diqqəti yayındırır.
//
// ⚠️ ÜNVAN TOQQUŞMASI QEYDİ. `public/cv/` qovluğunda PDF faylları var və
// onlar da `/cv/…` altında verilir. Next statik faylı route-dan ÜSTÜN tutur,
// yəni `/cv/Humbat Jamalov.pdf` fayldır, `/cv/en` isə bu səhifədir. Dil kodu
// heç vaxt fayl adı ilə toqquşmur, amma ora yeni fayl əlavə edən adam bunu
// bilməlidir.
//
// Aktiv versiya yoxdursa 404 — "boş CV" göstərmək, olmayan sənədi varmış kimi
// təqdim etməkdir.

export async function generateMetadata({
    params,
}: {
    params: Promise<{ lang: string }>;
}): Promise<Metadata> {
    const { lang } = await params;
    const version = await getActiveCvVersion(normaliseLang(lang));

    if (!version) return { title: 'CV', robots: { index: false } };

    return {
        title: `CV — ${version.snapshot.name}`,
        description: version.snapshot.role,
    };
}

export default async function PublicCvPage({
    params,
}: {
    params: Promise<{ lang: string }>;
}) {
    const { lang } = await params;

    // Tanınmayan dil kodu 404 verir, səssizcə ingiliscəyə DÜŞMÜR: `/cv/de`
    // ünvanı ingiliscə CV göstərsəydi, axtarış motoru eyni sənədi sonsuz
    // sayda ünvanda görərdi.
    if (!LANGS.includes(lang as (typeof LANGS)[number])) notFound();

    const version = await getActiveCvVersion(lang as (typeof LANGS)[number]);
    if (!version) notFound();

    return (
        <>
            <CvDocument snapshot={version.snapshot} />

            {/* Çapda görünmür (`cv.css` -> `@media print`). */}
            <div className="cv-toolbar">
                {version.pdf_path ? (
                    <a
                        href={encodeURI(`/${version.pdf_path}`)}
                        download
                        className="underline underline-offset-4"
                    >
                        {lang === 'az' ? 'PDF yüklə' : 'Download PDF'}
                    </a>
                ) : (
                    <span className="text-ink-faint">
                        {lang === 'az'
                            ? 'PDF üçün bu səhifəni çap et (Ctrl+P → PDF-ə yaz).'
                            : 'For a PDF, print this page (Ctrl+P → Save as PDF).'}
                    </span>
                )}
            </div>
        </>
    );
}
