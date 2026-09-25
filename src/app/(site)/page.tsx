import Link from 'next/link';

import ItemCard from '@/components/site/ItemCard';
import SectionHead from '@/components/site/SectionHead';
import { getActiveCvVersion } from '@/lib/cv-data';
import { getTranslator } from '@/lib/lang';
import { getSettings } from '@/lib/portfolio-data';
import { cardText, detailString, formatDate, getCredentials, getHomeData } from '@/lib/site-data';
import { profilePhoto, readSettings } from '@/lib/site-settings';

// Ana səhifə. SERVER komponentidir — brauzerə bu səhifədən heç bir JS getmir.
//
// NƏ DƏYİŞDİ VƏ NİYƏ
//
// Köhnə ana səhifə otuz yeddi elementin hamısını bir yerə yığırdı: hero,
// "identity" mətni, bacarıq matrisi, CV, və saytın tam xəritəsi. Bu səhifənin
// oxucusu isə bəllidir — işə götürən adam, ilk otuz saniyə. Ona lazım olan
// sıra budur:
//
//   1. kimdir, nə edir, işə hazırdırmı        -> giriş
//   2. nə qurub                                -> seçilmiş işlər
//   3. harada işləyib                          -> xronologiya
//   4. nə bilir və SÜBUTU nədir                -> bacarıqlar (həqiqi sayğacla)
//   5. sənədlər                                -> akademik qeydlər (link)
//   6. CV                                      -> yükləmə
//
// Akademik 27 element bu səhifədən ÇIXARILDI. Onlar sübutdur, giriş deyil —
// yeri filtrlənən arxivdir (`/academic`).

export default async function HomePage() {
    // Dil əvvəlcə oxunur, çünki element mətnləri dilə görə gəlir (AZ tərcümə).
    const { lang, t } = await getTranslator();
    const [home, credentials, rawSettings, cvEn, cvAz] = await Promise.all([
        getHomeData(lang),
        getCredentials(lang),
        getSettings(),
        getActiveCvVersion('en'),
        getActiveCvVersion('az'),
    ]);

    const settings = readSettings(rawSettings);

    // Ən son rol — giriş bloku onu adla göstərir.
    const current = home.experience[0];
    const currentOrg = current ? detailString(current.details, 'organization') : null;
    const currentRole = current ? detailString(current.details, 'position') : null;

    // Sayğaclar BAZADAN gəlir, əl ilə yazılmır. Köhnə saytda bu rəqəmlər
    // komponentin içində sabit idi və data dəyişəndə köhnəlirdi.
    const stats = [
        { value: home.counts.projects,   label: t('stats.projects') },
        { value: home.counts.experience, label: t('stats.experience') },
        { value: home.counts.academic,   label: t('stats.academic') },
        { value: home.counts.skills,     label: t('stats.skills') },
    ];

    // CV üç mənbədən gələ bilər və sıra vacibdir:
    //
    //   1. paneldə AKTİV edilmiş versiya  -> `/cv/<dil>` (HTML, çap oluna bilir)
    //   2. həmin versiyaya bağlanmış PDF  -> birbaşa yükləmə
    //   3. heç biri yoxdursa, `settings.cv`-dəki köhnə fayl adları
    //
    // Üçüncü pillə GERİ UYĞUNLUQ üçündür: versiya sistemi yeni gəldi, o vaxta
    // qədər saytda `public/cv/*.pdf` faylları göstərilirdi və onlar bir gün
    // birdən yox olmamalıdır.
    // PDF və Word ÜNVANLARI ARTIQ ŞƏRTLİ DEYİL.
    //
    // Əvvəl yükləmə düyməsi yalnız sahib faylı əl ilə yükləmişdisə çıxırdı
    // (`pdf_path`), yoxsa sayt ziyarətçiyə səhifəni özü çap etməyi təklif
    // edirdi. 2026-09-22-dən hər iki format serverdə yaradılır, yəni aktiv
    // versiya varsa, fayl da var.
    const cvLinks = [
        cvEn && {
            code: 'EN',
            label: cvEn.label,
            view: '/cv/en',
            pdf: `/cv/download/${cvEn.id}/pdf`,
            docx: `/cv/download/${cvEn.id}/docx`,
        },
        cvAz && {
            code: 'AZ',
            label: cvAz.label,
            view: '/cv/az',
            pdf: `/cv/download/${cvAz.id}/pdf`,
            docx: `/cv/download/${cvAz.id}/docx`,
        },
    ].filter((v): v is { code: string; label: string; view: string; pdf: string; docx: string } => Boolean(v));

    const legacyCv = [
        { code: 'EN', file: settings.cv.en },
        { code: 'AZ', file: settings.cv.az },
    ].filter((c): c is { code: string; file: string } => Boolean(c.file));

    /** Girişdəki "CV yüklə" düyməsinin hədəfi. */
    const primaryCv =
        cvLinks[0]?.pdf
        ?? (legacyCv[0] ? encodeURI(`/cv/${legacyCv[0].file}`) : null);

    return (
        <>
            {/* ---------------------------------------------------------- giriş */}
            <section className="wrap pb-16 pt-16 sm:pt-24">
                {/* Mətn + portret. Şəkil HTML-də MƏTNDƏN SONRA gəlir: ekran
                    oxuyucu və axtarış motoru sənədin sırası ilə oxuyur, orada
                    birinci deyiləsi şey kimliyindir, şəkil yox. Geniş ekranda
                    yan-yana durur, dar ekranda alt-alta. */}
                <div className="flex flex-col gap-10 md:flex-row md:items-start md:justify-between">
                    <div className="max-w-measure">
                        <p className="meta mb-6 flex items-center gap-2">
                            <span className="inline-block h-1.5 w-1.5 rounded-full bg-ok" aria-hidden />
                            {t('hero.available')}
                        </p>

                        <h1 className="display text-display text-ink">
                            {t('hero.role')}
                        </h1>

                        {current && (
                            <p className="mt-5 text-base text-ink-muted">
                                {currentRole ?? current.title}
                                {currentOrg && <> · <span className="text-ink">{currentOrg}</span></>}
                                {current.date.year && <> · {formatDate(current.date, lang)}</>}
                            </p>
                        )}

                        <p className="mt-6 text-lg leading-relaxed text-ink-muted">
                            {t('hero.lede')}
                        </p>

                        <div className="mt-8 flex flex-wrap gap-3">
                            <Link href="/projects" className="btn btn-primary">
                                {t('hero.cta_work')}
                            </Link>
                            {primaryCv && (
                                <a href={primaryCv} className="btn">
                                    {t('hero.cta_cv')}
                                </a>
                            )}
                            {settings.socials.email && (
                                <a href={`mailto:${settings.socials.email}`} className="btn">
                                    {t('hero.cta_email')}
                                </a>
                            )}
                        </div>
                    </div>

                    {/* Portret. Yolu BAZADAN gəlir (`settings.profile`) və
                        paneldən dəyişdirilir; baza boş olsa image-dəki
                        `public/profile.jpg` işlənir, yəni şəkil HEÇ VAXT
                        yoxa çıxmır.

                        ⚠️ `next/image` İŞLƏNMİR. Optimallaşdırıcı şəkli işləyən
                        prosesdə açır; hostda konteynerin tavanı 192 MB-dır və bir
                        neçə meqabaytlıq JPEG orada ölçülə bilən piklər yaradır.
                        Fayl onsuz da Caddy-dən gəlir (`/media/…`), Node-dan yox.
                        Ölçüləri burada verilir ki, şəkil yüklənənə qədər yer
                        tutsun — düzülüş sıçramasın. */}
                    <div className="md:shrink-0">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                            src={`/${profilePhoto(settings)}`}
                            alt={settings.profile.alt || 'Humbat Jamalov'}
                            width={240}
                            height={240}
                            // `fetchPriority` ilk ekranda görünən şəkil üçündür:
                            // brauzer onu digər sorğulardan qabağa keçirir.
                            fetchPriority="high"
                            decoding="async"
                            className="h-40 w-40 rounded-lg border border-rule object-cover shadow-card sm:h-48 sm:w-48 md:h-60 md:w-60"
                        />
                    </div>
                </div>

                {/* Rəqəm sətri. Dekorativ deyil: hər rəqəm bazadan sayılır və
                    aşağıdakı bölmələrin ölçüsünü əvvəlcədən bildirir. */}
                <dl className="mt-14 grid grid-cols-2 gap-px overflow-hidden rounded border border-rule bg-rule sm:grid-cols-4">
                    {stats.map((stat) => (
                        <div key={stat.label} className="bg-paper px-4 py-5">
                            <dt className="meta">{stat.label}</dt>
                            <dd className="display mt-1 text-3xl text-ink">{stat.value}</dd>
                        </div>
                    ))}
                </dl>
            </section>

            {/* --------------------------------------------------- seçilmiş işlər */}
            {home.featured.length > 0 && (
                <section className="rule-top wrap py-16 sm:py-20">
                    <SectionHead
                        eyebrow="01"
                        title={t('featured.title')}
                        lede={t('featured.lede')}
                        action={{ href: '/projects', label: t('featured.all') }}
                    />

                    {/* Kartlar BİRBAŞA grid-in uşağıdır. Aralarına sarğı
                        `div` qoyulsa, grid onu uzadır, içindəki kartı yox —
                        yəni qonşu kartlar fərqli hündürlükdə qalır. */}
                    <div className="grid gap-4 sm:grid-cols-2">
                        {home.featured.map((item, i) => (
                            <ItemCard key={item.id} item={item} lang={lang} featured={i < 2} />
                        ))}
                    </div>
                </section>
            )}

            {/* ------------------------------------------------------ xronologiya */}
            {home.experience.length > 0 && (
                <section className="rule-top wrap py-16 sm:py-20">
                    <SectionHead
                        eyebrow="02"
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
                                        {formatDate(item.date, lang)}
                                        {duration && <div className="mt-1 normal-case">{duration}</div>}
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
                                        {item.tags.length > 0 && (
                                            <div className="mt-3 flex flex-wrap gap-1.5">
                                                {item.tags.slice(0, 6).map((tag) => (
                                                    <span key={tag.id} className="chip">{tag.name}</span>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                </li>
                            );
                        })}
                    </ol>
                </section>
            )}

            {/* -------------------------------------------------------- bacarıqlar */}
            {home.topSkills.length > 0 && (
                <section className="rule-top wrap py-16 sm:py-20">
                    <SectionHead
                        eyebrow="03"
                        title={t('skills.title')}
                        lede={t('skills.lede')}
                    />

                    {/* Hər teqin yanındakı rəqəm HƏQİQİ elementdir. Köhnə
                        saytdakı bacarıq matrisi `tags.json`-dakı saxlanan
                        sayğacı göstərirdi və o, element silinəndə köhnəlirdi;
                        üstəlik elan olunmayan teqlər (məsələn 13 elementdə
                        işlənən `algorithms`) matrisə ümumiyyətlə düşmürdü. */}
                    <ul className="flex flex-wrap gap-2">
                        {home.topSkills.map((skill) => (
                            <li key={skill.id}>
                                <span className="chip">
                                    {skill.name}
                                    <span className="text-ink-faint">{skill.count}</span>
                                </span>
                            </li>
                        ))}
                    </ul>
                </section>
            )}

            {/* --------------------------------------------------- akademik qeydlər */}
            {credentials.items.length > 0 && (
                <section className="rule-top wrap py-16 sm:py-20">
                    <SectionHead
                        eyebrow="04"
                        title={t('credentials.title')}
                        lede={t('credentials.lede')}
                        action={{ href: '/academic', label: t('credentials.browse') }}
                    />

                    <div className="grid gap-px overflow-hidden rounded border border-rule bg-rule sm:grid-cols-2 lg:grid-cols-3">
                        {credentials.facets.categories.map((category) => (
                            <Link
                                key={category.id}
                                href={`/academic?cat=${category.id}`}
                                className="group bg-paper px-5 py-6 transition-colors hover:bg-paper-sunken"
                            >
                                <p className="display text-2xl text-ink transition-colors group-hover:text-accent">
                                    {category.count}
                                </p>
                                <p className="meta mt-1">{category.title}</p>
                            </Link>
                        ))}
                    </div>
                </section>
            )}

            {/* ---------------------------------------------------------------- CV */}
            <section id="cv" className="rule-top wrap py-16 sm:py-20">
                <SectionHead
                    eyebrow="05"
                    title={t('cv.title')}
                    lede={t('cv.lede')}
                    action={{ href: '/cv', label: t('cv.archive') }}
                />

                {cvLinks.length > 0 ? (
                    <div className="grid gap-4 sm:grid-cols-2">
                        {cvLinks.map((cv) => (
                            <div key={cv.code} className="card flex items-center justify-between gap-4 p-5">
                                <div className="min-w-0">
                                    <p className="meta">{cv.code}</p>
                                    <p className="mt-1 truncate text-sm text-ink">{cv.label}</p>
                                </div>
                                <div className="flex shrink-0 flex-wrap gap-2">
                                    <a href={cv.view} target="_blank" className="btn">
                                        {t('cv.view')}
                                    </a>
                                    <a href={cv.pdf} className="btn btn-primary">
                                        {t('cv.pdf')}
                                    </a>
                                    <a href={cv.docx} className="btn">
                                        {t('cv.docx')}
                                    </a>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : legacyCv.length > 0 ? (
                    <div className="grid gap-4 sm:grid-cols-2">
                        {legacyCv.map((cv) => (
                            <div key={cv.code} className="card flex items-center justify-between gap-4 p-5">
                                <div className="min-w-0">
                                    <p className="meta">{cv.code}</p>
                                    <p className="mt-1 truncate text-sm text-ink">{cv.file}</p>
                                </div>
                                <div className="flex shrink-0 gap-2">
                                    <a href={encodeURI(`/cv/${cv.file}`)} target="_blank" className="btn">
                                        {t('cv.view')}
                                    </a>
                                    <a href={encodeURI(`/cv/${cv.file}`)} download className="btn btn-primary">
                                        {t('cv.download')}
                                    </a>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <p className="text-sm text-ink-faint">{t('cv.missing')}</p>
                )}
            </section>

            {/* ------------------------------------------------------------- əlaqə */}
            {settings.socials.email && (
                <section className="rule-top wrap py-16 sm:py-20">
                    <div className="max-w-measure">
                        <h2 className="display text-section text-ink">{t('contact.title')}</h2>
                        <p className="mt-3 text-base text-ink-muted">{t('contact.lede')}</p>
                        <a
                            href={`mailto:${settings.socials.email}`}
                            className="display mt-6 inline-block text-2xl text-ink underline decoration-accent underline-offset-4 transition-colors hover:text-accent sm:text-3xl"
                        >
                            {settings.socials.email}
                        </a>
                    </div>
                </section>
            )}
        </>
    );
}
