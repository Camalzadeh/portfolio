import type { Metadata } from 'next';

import SectionHead from '@/components/site/SectionHead';
import { getTranslator } from '@/lib/lang';
import { getPublicSites, tagline } from '@/lib/sites-data';

// "Canlı saytlar".
//
// TƏLƏB: "menim saytlarimi filan gostermey olsa ela olar … animasiyali modern
// qesey sekilde butun seyler gorsensin".
//
// ---------------------------------------------------------------------------
// ANİMASİYA CSS-DƏDİR, JAVASCRIPT-DƏ YOX
// ---------------------------------------------------------------------------
//
// Bu səhifə SERVER komponentidir və brauzerə ondan bir bayt JS getmir.
// Animasiya `globals.css`-dəki `.reveal` sinfidir: hər kart bir az gecikmə ilə
// yuxarı qalxır. Gecikmə inline `style` ilə verilir, çünki Tailwind-in
// arbitrary dəyərləri qurma zamanı sabit olmalıdır — sətir sayı isə bazadan
// gəlir.
//
// `prefers-reduced-motion` ilə animasiya TAM SÖNÜR (qayda `globals.css`-də).
// Hərəkət bəzi adamlarda başgicəllənmə yaradır və bu, dizayn seçimi deyil.
//
// ---------------------------------------------------------------------------
// `note` SÜTUNU
// ---------------------------------------------------------------------------
//
// İki tanınan dəyəri var (`upstream`, `vercel`) və onlar tərcümə lüğətindən
// oxunur. Naməlum dəyər OLDUĞU KİMİ göstərilir — paneldən yeni qeyd yazan
// adam üçün səhifənin sınmaması, mətnin tərcüməsiz çıxmasından vacibdir.

export async function generateMetadata(): Promise<Metadata> {
    const { t } = await getTranslator();
    return { title: t('sites.title'), description: t('sites.lede') };
}

const KNOWN_NOTES: Record<string, string> = {
    upstream: 'sites.note_upstream',
    vercel: 'sites.note_vercel',
};

/** `https://kdc.inmytime.me` -> `kdc.inmytime.me`. Ekranda sxem lazım deyil. */
function host(url: string): string {
    return url.replace(/^https?:\/\//, '').replace(/\/$/, '');
}

export default async function SitesPage() {
    const [{ lang, t }, sites] = await Promise.all([getTranslator(), getPublicSites()]);

    return (
        <section className="wrap py-16 sm:py-20">
            <SectionHead
                eyebrow={`${sites.length}`}
                title={t('sites.title')}
                lede={t('sites.lede')}
            />

            <ul className="grid gap-4 sm:grid-cols-2">
                {sites.map((site, i) => (
                    <li
                        key={site.id}
                        className="reveal"
                        // Kartlar bir-bir görünür. 60 ms kifayət qədər kiçikdir
                        // ki, son kart gözlədilməsin: altı kartda cəmi 300 ms.
                        style={{ animationDelay: `${i * 60}ms` }}
                    >
                        <a
                            href={site.url}
                            target="_blank"
                            rel="noreferrer"
                            className="site-card group flex h-full flex-col p-5"
                        >
                            <div className="flex items-start justify-between gap-3">
                                <div className="min-w-0">
                                    <h2 className="display text-xl text-ink transition-colors group-hover:text-accent">
                                        {site.title}
                                    </h2>
                                    <p className="meta mt-1 flex items-center gap-1.5 normal-case">
                                        <span className="live-dot" aria-hidden />
                                        {host(site.url)}
                                    </p>
                                </div>

                                {/* Ox kursor üstünə gələndə sağa sürüşür —
                                    linkin klik oluna biləcəyini bildirən
                                    yeganə hərəkət. */}
                                <span
                                    aria-hidden
                                    className="shrink-0 text-ink-faint transition-transform duration-200 group-hover:translate-x-1 group-hover:text-accent"
                                >
                                    ↗
                                </span>
                            </div>

                            <p className="mt-3 flex-1 text-sm leading-relaxed text-ink-muted">
                                {tagline(site, lang)}
                            </p>

                            {(site.stack.length > 0 || site.note) && (
                                <div className="mt-4 flex flex-wrap items-center gap-1.5">
                                    {site.stack.map((tech) => (
                                        <span key={tech} className="chip">{tech}</span>
                                    ))}
                                    {site.note && (
                                        <span className="meta normal-case text-ink-faint">
                                            {KNOWN_NOTES[site.note] ? t(KNOWN_NOTES[site.note]) : site.note}
                                        </span>
                                    )}
                                </div>
                            )}
                        </a>
                    </li>
                ))}
            </ul>
        </section>
    );
}
