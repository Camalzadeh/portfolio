import type { Metadata } from 'next';
import Link from 'next/link';

import SectionHead from '@/components/site/SectionHead';
import { getTranslator } from '@/lib/lang';
import { cardText, detailString, formatDate, getExperience } from '@/lib/site-data';

// Təcrübə səhifəsi.
//
// ⚠️ BU SƏHİFƏNİN SIRALANMASI ƏVVƏL HEÇ VAXT İŞLƏMİRDİ. Köhnə kod
// `sort_date` adlı sahəyə görə sıralayırdı; o sahə nə `portfolio.json`-da,
// nə də `fixed_data`-da vardı (yoxlanıldı: sıfır uyğunluq), yəni müqayisə
// həmişə `''.localeCompare('')` = 0 idi və elementlər fayl sistemindən gələn
// təsadüfi sıra ilə görünürdü.
//
// İndi sıralama SQL-dədir və `date_year`/`date_month` sütunlarına baxır.

export async function generateMetadata(): Promise<Metadata> {
    const { t } = await getTranslator();
    return { title: t('exp.title'), description: t('exp.lede') };
}

export default async function ExperiencePage() {
    const { lang, t } = await getTranslator();
    const items = await getExperience(lang);

    return (
        <section className="wrap py-16 sm:py-20">
            <SectionHead eyebrow={`${items.length}`} title={t('exp.title')} lede={t('exp.lede')} />

            <ol className="timeline space-y-10 pl-6 md:pl-0">
                {items.map((item) => {
                    const org = detailString(item.details, 'organization');
                    const role = detailString(item.details, 'position');
                    const duration = detailString(item.details, 'duration');
                    const place = detailString(item.details, 'place');

                    // Sətrin həndəsəsi `globals.css`-dəki `.timeline-*` siniflərindədir.
                    // Ölçülər BURADA YAZILMIR — əvvəl yazılırdı və xəttin yeri ilə
                    // sütunun eni bir-birindən ayrılıb tarixləri xəttin altına salmışdı.
                    return (
                        <li key={item.id} className="timeline-row">
                            <span aria-hidden className="timeline-dot" />

                            <div className="meta pt-1 md:text-right">
                                {formatDate(item.date, lang)}
                                {duration && <div className="mt-1 normal-case">{duration}</div>}
                                {place && <div className="mt-1 normal-case">{place}</div>}
                            </div>

                            <div>
                                <Link href={item.href} className="group">
                                    <h2 className="display text-2xl text-ink transition-colors group-hover:text-accent">
                                        {role ?? item.title}
                                    </h2>
                                </Link>
                                {org && <p className="mt-1 text-sm text-ink">{org}</p>}
                                <p className="mt-3 max-w-measure text-sm leading-relaxed text-ink-muted">
                                    {cardText(item)}
                                </p>

                                {item.tags.length > 0 && (
                                    <div className="mt-4 flex flex-wrap gap-1.5">
                                        {item.tags.map((tag) => (
                                            <span key={tag.id} className="chip">{tag.name}</span>
                                        ))}
                                    </div>
                                )}

                                <Link
                                    href={item.href}
                                    className="mt-4 inline-flex items-center gap-2 text-sm text-ink-muted transition-colors hover:text-accent"
                                >
                                    {item.title} <span aria-hidden>→</span>
                                </Link>
                            </div>
                        </li>
                    );
                })}
            </ol>
        </section>
    );
}
