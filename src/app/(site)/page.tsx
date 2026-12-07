import Link from 'next/link';

import ItemCard from '@/components/site/ItemCard';
import SectionHead from '@/components/site/SectionHead';
import { getActiveCvVersion } from '@/lib/cv-data';
import { getTranslator } from '@/lib/lang';
import { getSettings } from '@/lib/portfolio-data';
import { cardText, detailString, formatDate, getHomeData, type SiteItem } from '@/lib/site-data';
import { profilePhoto, readSettings } from '@/lib/site-settings';

// Ana səhifə. SERVER komponentidir — brauzerə bu səhifədən heç bir JS getmir.
//
// NƏ DƏYİŞDİ VƏ NİYƏ (2026-12-07)
//
// Sahib: «tədqiqatçıların portfoliosuna bənzəsin, sadə olsun». Tədqiqatçı
// səhifəsinin forması məlumdur — ad, bir sətir başlıq, qısa bio, profil
// linkləri (e-poçt, CV, Google Scholar, GitHub…), sonra nəşrlər, təcrübə və
// layihələr. Sıra budur:
//
//   1. kimdir, nə edir, haradan tapılır   -> giriş + profil linkləri
//   2. nə yazıb                            -> nəşrlər (`details.venue` olanlar)
//   3. harada işləyib                      -> təcrübə (dörd iş)
//   4. nə qurub                            -> seçilmiş layihələr
//   5. qalanı                              -> akademik arxiv və CV arxivi (link)
//
// ÇIXARILANLAR: rəqəm sətri (layihə/qeyd/bacarıq sayı), bacarıq teqləri və
// kateqoriya sayğacları. Onlar hər yeni qeyddə dəyişən rəqəmlərdir və heç biri
// «bu adam nə edir» sualına cavab vermir; sübut elə qeydlərin özüdür və
// `/academic`-də filtrlənir.

/** Müəllif sətrində sahibin adını qalın edir — nəşr siyahılarının adəti. */
function Authors({ text }: { text: string }) {
    const parts = text.split(/(H\. Jamalov)/);
    return (
        <>
            {parts.map((part, i) =>
                part === 'H. Jamalov'
                    ? <strong key={i} className="font-semibold text-ink">{part}</strong>
                    : <span key={i}>{part}</span>,
            )}
        </>
    );
}

/** Nəşrin linkləri: DOI/xarici səhifə və PDF. Hər media sətri bir link. */
function publicationLinks(item: SiteItem): { label: string; href: string }[] {
    return item.media.flatMap((m) => {
        if (m.externalUrl) {
            const label = /doi\.org|springer|zenodo/i.test(m.externalUrl) ? 'DOI' : (m.title ?? 'Link');
            return [{ label, href: m.externalUrl }];
        }
        if (m.kind === 'pdf' && m.storagePath) {
            return [{ label: 'PDF', href: encodeURI(`/${m.storagePath}`) }];
        }
        return [];
    });
}

export default async function HomePage() {
    // Dil əvvəlcə oxunur, çünki element mətnləri dilə görə gəlir (AZ tərcümə).
    const { lang, t } = await getTranslator();
    const [home, rawSettings, cvEn, cvAz] = await Promise.all([
        getHomeData(lang),
        getSettings(),
        getActiveCvVersion('en'),
        getActiveCvVersion('az'),
    ]);

    const settings = readSettings(rawSettings);

    // Ən son rol — giriş bloku onu adla göstərir.
    const current = home.experience[0];
    const currentOrg = current ? detailString(current.details, 'organization') : null;
    const currentRole = current ? detailString(current.details, 'position') : null;

    // CV: paneldə AKTİV edilmiş versiya (saytın dilində, yoxsa ingiliscə), o da
    // yoxdursa `settings.cv`-dəki köhnə fayl. Üçüncü pillə geri uyğunluq
    // üçündür — versiya sistemindən əvvəl sayt `public/cv/*.pdf` göstərirdi.
    const cv = (lang === 'az' ? cvAz ?? cvEn : cvEn ?? cvAz) ?? null;
    const legacyFile = settings.cv.en ?? settings.cv.az;
    const cvHref = cv
        ? `/cv/download/${cv.id}/pdf`
        : legacyFile ? encodeURI(`/cv/${legacyFile}`) : null;

    // Profil linkləri — tədqiqatçı səhifəsinin «əlaqə» sətri. Hər biri
    // İSTƏYƏ BAĞLIDIR: paneldə boş qalan sahə burada görünmür.
    const s = settings.socials;
    const profileLinks = [
        s.email && { label: s.email, href: `mailto:${s.email}`, external: false },
        cvHref && { label: t('links.cv'), href: cvHref, external: false },
        s.scholar && { label: t('links.scholar'), href: s.scholar, external: true },
        s.orcid && { label: t('links.orcid'), href: s.orcid, external: true },
        s.researchgate && { label: t('links.researchgate'), href: s.researchgate, external: true },
        s.github && { label: 'GitHub', href: s.github, external: true },
        s.linkedin && { label: 'LinkedIn', href: s.linkedin, external: true },
    ].filter((v): v is { label: string; href: string; external: boolean } => Boolean(v));

    let section = 0;
    const eyebrow = () => String(++section).padStart(2, '0');

    return (
        <>
            {/* ---------------------------------------------------------- giriş */}
            <section className="wrap pb-14 pt-16 sm:pt-20">
                {/* Mətn + portret. Şəkil HTML-də MƏTNDƏN SONRA gəlir: ekran
                    oxuyucu və axtarış motoru sənədin sırası ilə oxuyur, orada
                    birinci deyiləsi şey kimliyindir, şəkil yox. */}
                <div className="flex flex-col gap-10 md:flex-row md:items-start md:justify-between">
                    <div className="max-w-measure">
                        <h1 className="display text-display text-ink">Humbat Jamalov</h1>
                        <p className="mt-3 text-xl text-accent">{t('hero.role')}</p>

                        {current && (
                            <p className="mt-4 text-base text-ink-muted">
                                {currentRole ?? current.title}
                                {currentOrg && <> · <span className="text-ink">{currentOrg}</span></>}
                            </p>
                        )}

                        <p className="mt-6 text-base leading-relaxed text-ink-muted">
                            {t('hero.lede')}
                        </p>

                        <p className="mt-4 text-sm leading-relaxed text-ink-muted">
                            <span className="text-ink">{t('hero.interests_label')}:</span>{' '}
                            {t('hero.interests')}
                        </p>

                        {profileLinks.length > 0 && (
                            <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm">
                                {profileLinks.map((link) => (
                                    <li key={link.href}>
                                        <a
                                            href={link.href}
                                            {...(link.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                                            className="text-ink underline decoration-rule underline-offset-4 transition-colors hover:text-accent hover:decoration-accent"
                                        >
                                            {link.label}
                                        </a>
                                    </li>
                                ))}
                            </ul>
                        )}

                        <p className="meta mt-6 flex items-center gap-2">
                            <span className="inline-block h-1.5 w-1.5 rounded-full bg-ok" aria-hidden />
                            {t('hero.available')}
                        </p>
                    </div>

                    {/* Portret. Yolu BAZADAN gəlir (`settings.profile`) və
                        paneldən dəyişdirilir; baza boş olsa image-dəki
                        `public/profile.jpg` işlənir.

                        ⚠️ `next/image` İŞLƏNMİR — hostda konteynerin tavanı
                        192 MB-dır və optimallaşdırıcı şəkli işləyən prosesdə
                        açır. Ölçülər verilir ki, düzülüş sıçramasın. */}
                    <div className="md:shrink-0">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                            src={`/${profilePhoto(settings)}`}
                            alt={settings.profile.alt || 'Humbat Jamalov'}
                            width={200}
                            height={200}
                            fetchPriority="high"
                            decoding="async"
                            className="h-36 w-36 rounded-lg border border-rule object-cover shadow-card sm:h-44 sm:w-44 md:h-52 md:w-52"
                        />
                    </div>
                </div>
            </section>

            {/* ---------------------------------------------------------- nəşrlər */}
            {home.publications.length > 0 && (
                <section className="rule-top wrap py-14 sm:py-16">
                    <SectionHead
                        eyebrow={eyebrow()}
                        title={t('pubs.title')}
                        lede={t('pubs.lede')}
                        action={{ href: '/academic?cat=research', label: t('pubs.all') }}
                    />

                    <ol className="space-y-7">
                        {home.publications.map((item) => {
                            const authors = detailString(item.details, 'authors');
                            const venue = detailString(item.details, 'venue');
                            const links = publicationLinks(item);

                            return (
                                <li key={item.id} className="grid gap-1 md:grid-cols-[6rem_1fr] md:gap-6">
                                    <p className="meta pt-1">{item.date.year ?? ''}</p>
                                    <div className="max-w-measure">
                                        <Link
                                            href={item.href}
                                            className="text-base font-medium leading-snug text-ink transition-colors hover:text-accent"
                                        >
                                            {item.title}
                                        </Link>
                                        {authors && (
                                            <p className="mt-1 text-sm text-ink-muted"><Authors text={authors} /></p>
                                        )}
                                        {venue && <p className="mt-0.5 text-sm italic text-ink-muted">{venue}</p>}
                                        <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                                            {links.map((link) => (
                                                <a
                                                    key={link.href}
                                                    href={link.href}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="text-ink-muted underline decoration-rule underline-offset-4 transition-colors hover:text-accent"
                                                >
                                                    {link.label}
                                                </a>
                                            ))}
                                            <Link
                                                href={item.href}
                                                className="text-ink-muted underline decoration-rule underline-offset-4 transition-colors hover:text-accent"
                                            >
                                                {t('pubs.details')}
                                            </Link>
                                        </p>
                                    </div>
                                </li>
                            );
                        })}
                    </ol>
                </section>
            )}

            {/* ------------------------------------------------------- təcrübə */}
            {home.experience.length > 0 && (
                <section className="rule-top wrap py-14 sm:py-16">
                    <SectionHead
                        eyebrow={eyebrow()}
                        title={t('timeline.title')}
                        lede={t('timeline.lede')}
                        action={{ href: '/experience', label: t('timeline.all') }}
                    />

                    <ol className="timeline space-y-8 pl-6 md:pl-0">
                        {home.experience.map((item) => {
                            const org = detailString(item.details, 'organization');
                            const role = detailString(item.details, 'position');
                            const duration = detailString(item.details, 'duration');

                            return (
                                <li key={item.id} className="timeline-row">
                                    {/* Xətt, nöqtə və sütun eni — üçü də
                                        `globals.css`-dəki `.timeline` dəyişənlərindən. */}
                                    <span aria-hidden className="timeline-dot" />

                                    <div className="meta pt-1 md:text-right">
                                        {duration ?? formatDate(item.date, lang)}
                                    </div>

                                    <div>
                                        <Link href={item.href} className="group">
                                            <h3 className="display text-xl text-ink transition-colors group-hover:text-accent">
                                                {role ?? item.title}
                                            </h3>
                                        </Link>
                                        {org && <p className="mt-1 text-sm text-ink">{org}</p>}
                                        <p className="mt-2 max-w-measure text-sm leading-relaxed text-ink-muted">
                                            {cardText(item)}
                                        </p>
                                    </div>
                                </li>
                            );
                        })}
                    </ol>
                </section>
            )}

            {/* --------------------------------------------------- seçilmiş layihələr */}
            {home.featured.length > 0 && (
                <section className="rule-top wrap py-14 sm:py-16">
                    <SectionHead
                        eyebrow={eyebrow()}
                        title={t('featured.title')}
                        lede={t('featured.lede')}
                        action={{ href: '/projects', label: t('featured.all') }}
                    />

                    {/* Kartlar BİRBAŞA grid-in uşağıdır. Aralarına sarğı
                        `div` qoyulsa, grid onu uzadır, içindəki kartı yox —
                        yəni qonşu kartlar fərqli hündürlükdə qalır. */}
                    <div className="grid gap-4 sm:grid-cols-2">
                        {home.featured.map((item) => (
                            <ItemCard key={item.id} item={item} lang={lang} />
                        ))}
                    </div>
                </section>
            )}

            {/* ------------------------------------------------------- daha çox */}
            <section className="rule-top wrap py-14 sm:py-16">
                <h2 className="display text-section text-ink">{t('more.title')}</h2>
                <ul className="mt-6 grid gap-px overflow-hidden rounded border border-rule bg-rule sm:grid-cols-2">
                    <li className="bg-paper">
                        <Link href="/academic" className="group block px-5 py-6 transition-colors hover:bg-paper-sunken">
                            <p className="display text-xl text-ink transition-colors group-hover:text-accent">
                                {t('credentials.title')} →
                            </p>
                            <p className="mt-2 text-sm text-ink-muted">{t('credentials.lede')}</p>
                        </Link>
                    </li>
                    <li className="bg-paper">
                        <Link href="/cv" className="group block px-5 py-6 transition-colors hover:bg-paper-sunken">
                            <p className="display text-xl text-ink transition-colors group-hover:text-accent">
                                {t('cv.title')} →
                            </p>
                            <p className="mt-2 text-sm text-ink-muted">{t('cv.lede')}</p>
                        </Link>
                    </li>
                </ul>
            </section>
        </>
    );
}
