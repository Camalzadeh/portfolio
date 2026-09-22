import type { Metadata } from 'next';
import Link from 'next/link';

import SectionHead from '@/components/site/SectionHead';
import { listPublicCvVersions, type CvVersion } from '@/lib/cv-data';
import { getTranslator } from '@/lib/lang';
import type { Lang } from '@/lib/lang-shared';

// CV arxivi.
//
// TƏLƏB (2026-09-22): "men db den sece bilmeli olmaliyam hansi cvler dussun …
// olarin hamisi sayta dusmelidi".
//
// Sahibin arxivində on yeddi CV var və onlar bir-birinin versiyası deyil —
// hərəsi başqa sahə üçündür (Flutter, Backend, Java, AI…). Bu səhifə onların
// hamısını göstərir, amma HANSILARININ görünəcəyini baza deyir (`is_public`),
// kod yox.
//
// ⚠️ BU SƏHİFƏ `/cv/[lang]`-DAN FƏRQLİDİR. O, çap üçün qurulmuş sənəd
// səhifəsidir və saytın çərçivəsini daşımır; bura isə adi sayt səhifəsidir,
// ona görə `(site)` qrupundadır.

export async function generateMetadata(): Promise<Metadata> {
    const { t } = await getTranslator();
    return { title: t('cv.archive_title'), description: t('cv.archive_lede') };
}

const LANG_ORDER: Lang[] = ['en', 'az'];

function CvRow({
    version,
    t,
}: {
    version: CvVersion;
    t: (key: string) => string;
}) {
    return (
        <li className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 border-b border-rule py-4 last:border-0">
            <div className="min-w-0">
                <p className="flex items-baseline gap-2">
                    <span className="text-base text-ink">{version.label}</span>
                    {version.is_active && (
                        <span className="chip">{t('cv.primary')}</span>
                    )}
                </p>
                <p className="meta mt-1">{version.created_at}</p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
                {/* Generasiya edilmiş versiyanın HTML variantı var — hazır
                    fayl üçün yoxdur, ona görə düymə şərtlidir. */}
                {version.kind === 'generated' && version.is_active && (
                    <Link href={`/cv/${version.lang}`} className="btn">
                        {t('cv.view')}
                    </Link>
                )}

                {/* Hər iki format eyni ünvan sxemindən keçir: hazır fayl
                    yönləndirilir, generasiya edilən sorğu anında yaradılır. */}
                <a href={`/cv/download/${version.id}/pdf`} className="btn btn-primary">
                    {t('cv.pdf')}
                </a>
                {(version.kind === 'generated' || version.docx_path) && (
                    <a href={`/cv/download/${version.id}/docx`} className="btn">
                        {t('cv.docx')}
                    </a>
                )}
            </div>
        </li>
    );
}

export default async function CvArchivePage() {
    const [{ t }, versions] = await Promise.all([getTranslator(), listPublicCvVersions()]);

    return (
        <section className="wrap py-16 sm:py-20">
            <SectionHead
                eyebrow={`${versions.length}`}
                title={t('cv.archive_title')}
                lede={t('cv.archive_lede')}
            />

            {versions.length === 0 ? (
                <p className="text-sm text-ink-muted">{t('cv.empty')}</p>
            ) : (
                <div className="space-y-12">
                    {LANG_ORDER.map((lang) => {
                        const group = versions.filter((v) => v.lang === lang);
                        if (group.length === 0) return null;

                        return (
                            <div key={lang}>
                                <h2 className="meta mb-2">
                                    {t(lang === 'az' ? 'cv.lang_az' : 'cv.lang_en')}
                                    {' · '}
                                    {group.length}
                                </h2>

                                <ul className="rule-top">
                                    {group.map((version) => (
                                        <CvRow key={version.id} version={version} t={t} />
                                    ))}
                                </ul>
                            </div>
                        );
                    })}
                </div>
            )}
        </section>
    );
}
